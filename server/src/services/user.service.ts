/**
 * User Service
 * 用户服务
 *
 * Business logic for user management
 * 用户管理的业务逻辑
 */

import { UserModel } from '../models/user.model.js';
import { ProfileModel } from '../models/profile.model.js';
import {
  UserProfile,
  UpdateProfileInput,
  ChangePasswordInput,
  SessionsResponse,
  AuthError,
} from '../types/auth.types.js';
import {
  AdminUserActivityDashboardResponse,
  AdminUserActivityDetailResponse,
  AdminUserActivitySegment,
  AdminUserDetailResponse,
  AdminUserListResponse,
  AdminUserPostHogAnalyticsResponse,
  AdminUserStatsResponse,
  ListAdminUsersOptions,
} from '../types/user.types.js';
import { TokenService } from './token.service.js';
import { AuthService } from './auth.service.js';
import { EmailService } from './email.service.js';
import { ActivityAnalyticsService } from './activity-analytics.service.js';
import { logger } from '../utils/logger.js';
import { createSwrCache } from '../utils/swr-cache.js';

/** Analytics fan out to PostHog; admins share the snapshot for 20 minutes. */
const ACTIVITY_CACHE_TTL_MS = 20 * 60 * 1000;
/** Numeric display limits share one bounded snapshot instead of refetching every aggregate. */
const MAX_BOUNDED_ACTIVITY_USER_LIMIT = 100;

/** Raw PostHog aggregates only — display names stay a live MongoDB read. */
const activityDashboards = createSwrCache<AdminUserActivityDashboardResponse>(
  'admin activity dashboard',
  ACTIVITY_CACHE_TTL_MS,
  32
);
const learnerActivities = createSwrCache<
  Omit<AdminUserActivityDetailResponse, 'username' | 'display_name' | 'user_type' | 'account'>
>(
  'admin learner activity',
  ACTIVITY_CACHE_TTL_MS,
  128
);

/**
 * User Service Class
 * 用户服务类
 */
export class UserService {
  private static isClientPasswordHash(value: string): boolean {
    return /^[a-f0-9]{64}$/i.test(value);
  }

  /**
   * Get user profile by ID
 * 根据 ID 获取用户资料
   */
  static async getProfile(userId: string): Promise<UserProfile | null> {
    return await UserModel.findById(userId);
  }

  /**
   * Get admin user list
   * 获取管理员用户列表
   */
  static async listUsersForAdmin(
    options: ListAdminUsersOptions = {}
  ): Promise<AdminUserListResponse> {
    const limit = this.normalizeLimit(options.limit);
    const offset = this.normalizeOffset(options.offset);

    return UserModel.listForAdmin({
      search: options.search,
      role: options.role,
      userType: options.userType,
      status: options.status,
      limit,
      offset,
      sortBy: options.sortBy,
      sortOrder: options.sortOrder,
    });
  }

  /**
   * Get admin user detail (profile + educations + research involvement)
   * 获取管理员用户详情（资料 + 教育经历 + 课题组参与）
   */
  static async getUserDetailForAdmin(userId: string): Promise<AdminUserDetailResponse> {
    const user = await UserModel.findByIdForAdmin(userId);
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    const [educations, memberships, applications] = await Promise.all([
      ProfileModel.getUserEducations(userId),
      ProfileModel.getUserMemberships(userId),
      ProfileModel.getUserApplications(userId),
    ]);

    return {
      user,
      educations: educations.map((education) => ({
        id: education.id,
        organization: education.organization,
        major: education.major,
        degree_level: education.degree_level,
        start_date: education.start_date,
        end_date: education.end_date,
        is_current: education.is_current,
      })),
      research: {
        memberships,
        applications: applications.map((application) => ({
          id: application.id,
          project_id: application.project_id,
          project_name: application.project_name ?? null,
          display_name: application.display_name,
          organization: application.organization,
          major: application.major,
          grade: application.grade,
          status: application.status,
          created_at: application.created_at,
          reviewed_at: application.reviewed_at,
        })),
      },
    };
  }

  /**
   * Get admin user statistics
   * 获取管理员用户统计
   */
  static async getUserStatsForAdmin(): Promise<AdminUserStatsResponse> {
    return UserModel.getAdminStats();
  }

  /**
   * Get PostHog analytics for a single user in admin workflows
   * 管理员查询单个用户的 PostHog 行为数据
   */
  static async getPostHogAnalyticsForAdmin(
    userId: string
  ): Promise<AdminUserPostHogAnalyticsResponse> {
    const user = await UserModel.findByIdForAdmin(userId);
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    return ActivityAnalyticsService.getUserAnalytics(user.id);
  }

  /** Get aggregate user activity for the administrator dashboard. */
  static async getActivityDashboardForAdmin(
    start: string,
    end: string,
    userLimit: number | null,
    segment: AdminUserActivitySegment
  ): Promise<AdminUserActivityDashboardResponse> {
    const cachedUserLimit =
      userLimit === null ? null : MAX_BOUNDED_ACTIVITY_USER_LIMIT;
    const cachedDashboard = await activityDashboards(
      `${start}:${end}:${segment}:${cachedUserLimit ?? 'all'}`,
      () => ActivityAnalyticsService.getActivityDashboard(start, end, cachedUserLimit, segment)
    );
    const dashboard =
      userLimit === null
        ? cachedDashboard
        : {
            ...cachedDashboard,
            top_users: cachedDashboard.top_users.slice(0, userLimit),
          };
    const listedUserIds = [...dashboard.top_users, ...dashboard.lapsed_users].map(
      (user) => user.user_id
    );
    if (listedUserIds.length === 0) {
      return dashboard;
    }

    const identities = await UserModel.findIdentitiesByIdsForAdmin(listedUserIds);
    const identityById = new Map(identities.map((identity) => [identity.id, identity]));
    const withIdentity = <T extends (typeof dashboard.lapsed_users | typeof dashboard.top_users)[number]>(
      user: T
    ): T => {
      const identity = identityById.get(user.user_id);
      return {
        ...user,
        display_name:
          identity?.real_name?.trim() || identity?.nickname?.trim() || user.username,
        user_type: identity?.user_type ?? user.user_type,
      };
    };

    return {
      ...dashboard,
      top_users: dashboard.top_users.map(withIdentity),
      lapsed_users: dashboard.lapsed_users.map(withIdentity),
    };
  }

  /** Get one learner's activity detail for administrator workflows. */
  static async getLearnerActivityForAdmin(
    userId: string,
    start: string,
    end: string
  ): Promise<AdminUserActivityDetailResponse> {
    const user = await UserModel.findByIdForAdmin(userId);
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    const activity = await learnerActivities(`${user.id}:${start}:${end}`, () =>
      ActivityAnalyticsService.getLearnerActivityDetail(user.id, start, end)
    );
    return {
      ...activity,
      username: user.username,
      display_name:
        user.real_name?.trim() || user.nickname?.trim() || user.username,
      user_type: user.user_type,
      account: {
        id: user.id,
        role: user.role ?? 'user',
        avatar_url: user.avatar_url ?? null,
        email: user.email ?? null,
        email_verified: Boolean(user.email_verified),
        is_active: user.is_active ?? true,
        created_at: user.created_at ?? null,
        last_login_at: user.last_login_at ?? null,
      },
    };
  }

  /**
   * Update user profile
 * 更新用户资料
   */
  static async updateProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<UserProfile> {
    const { currentPassword, ...updates } = input;
    const previous = await UserModel.findById(userId);
    if (!previous) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    // Replacing a bound address is an account-takeover path (new email →
    // password reset), so a hijacked session alone must not be enough.
    // First-time binding stays password-free for the profile completion flow.
    // 替换已绑定邮箱可被用于接管账号（改邮箱→重置密码），必须验证当前密码；首次绑定不要求
    const previousEmail = previous.email?.trim() || null;
    const replacesBoundEmail =
      updates.email !== undefined && previousEmail !== null && updates.email !== previousEmail;
    if (replacesBoundEmail) {
      await this.assertCurrentPassword(previous.username, currentPassword);
    }

    const profile = await UserModel.updateProfile(userId, updates);
    if (!profile) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    // A changed address needs its own verification link; failures are logged,
    // never surfaced — the profile update itself already succeeded.
    // 邮箱变更后需要重新验证；发送失败只记录日志，不影响资料更新结果
    if (profile.email && profile.email !== previous.email) {
      await AuthService.sendEmailVerification(profile.id, profile.username, profile.email);
      if (previousEmail) {
        await EmailService.sendEmailChangedNotice(previousEmail, profile.username, profile.email);
      }
      logger.info(`Email changed for user: ${userId}`);
    }

    return profile;
  }

  private static async assertCurrentPassword(
    username: string,
    currentPassword: string | undefined
  ): Promise<void> {
    if (!currentPassword) {
      throw new AuthError('CURRENT_PASSWORD_REQUIRED', '修改邮箱需要输入当前密码', 400);
    }

    const user = await UserModel.findByUsername(username);
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    // 403 rather than 401: the client treats 401 as an expired session and refreshes.
    // 用 403 而非 401：前端会把 401 当作登录过期去刷新令牌
    if (!(await UserModel.verifyPassword(user, currentPassword))) {
      throw new AuthError('INVALID_CREDENTIALS', '当前密码错误', 403);
    }
  }

  /**
   * Change user password
 * 修改用户密码
   */
  static async changePassword(userId: string, input: ChangePasswordInput): Promise<boolean> {
    // Get user with password hash - need to get by username since we need the password hash
    // 获取包含密码哈希的用户 - 需要通过用户名获取，因为我们需要密码哈希
    // First get the user profile to get the username
    // 首先获取用户资料以获取用户名
    const profile = await UserModel.findById(userId);
    if (!profile) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    // Now get the full user with password hash
    // 现在获取包含密码哈希的完整用户
    const user = await UserModel.findByUsername(profile.username);
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', '用户未找到', 404);
    }

    // Verify current password
    // 验证当前密码
    const isValid = await UserModel.verifyPassword(user, input.currentPassword);
    if (!isValid) {
      throw new AuthError('INVALID_CREDENTIALS', '当前密码错误', 401);
    }

    if (!this.isClientPasswordHash(input.newPassword)) {
      throw new AuthError('WEAK_PASSWORD', '新密码格式无效，请重新输入', 400);
    }

    // Update password
    // 更新密码
    await UserModel.updatePasswordWithClientSalt(
      userId,
      input.newPassword,
      input.clientSalt
    );

    // Revoke all refresh tokens (force re-login on all devices)
    // 撤销所有刷新令牌（强制所有设备重新登录）
    await TokenService.revokeAllTokens(userId);

    logger.info(`Password changed for user: ${userId}`);
    return true;
  }

  /**
   * Get user sessions
 * 获取用户会话
   */
  static async getSessions(userId: string, currentTokenId?: string): Promise<SessionsResponse> {
    const sessions = await TokenService.getUserSessions(userId, currentTokenId);
    return {
      sessions,
      total: sessions.length,
    };
  }

  /**
   * Logout from a specific session
 * 从特定会话登出
   */
  static async logoutFromSession(userId: string, sessionId: string): Promise<boolean> {
    return await TokenService.deleteSession(sessionId, userId);
  }

  /**
   * Logout from all sessions
 * 从所有会话登出
   */
  static async logoutFromAllSessions(userId: string): Promise<number> {
    return await TokenService.revokeAllTokens(userId);
  }

  private static normalizeLimit(limit?: number): number {
    if (!Number.isFinite(limit)) {
      return 20;
    }

    return Math.min(Math.max(Math.trunc(limit as number), 1), 100);
  }

  private static normalizeOffset(offset?: number): number {
    if (!Number.isFinite(offset)) {
      return 0;
    }

    return Math.max(Math.trunc(offset as number), 0);
  }
}
