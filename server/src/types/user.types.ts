/**
 * User API Type Definitions
 * 用户 API 类型定义
 */

import { UserRole, UserType } from './auth.types.js';

// =====================================================
// Admin User Management Types / 管理员用户管理类型
// =====================================================

/** Admin list status filter / 管理员用户列表状态筛选 */
export type AdminUserStatusFilter = 'active' | 'inactive';

/** Admin list identity filter / 管理员用户列表身份筛选 */
export type AdminUserTypeFilter = UserType | 'unclassified';

/** Admin list sortable fields / 管理员用户列表可排序字段 */
export type AdminUserSortField = 'created_at' | 'last_login_at';

/** Admin list sort order / 管理员用户列表排序方向 */
export type AdminUserSortOrder = 'asc' | 'desc';

/** Safe admin-facing user list item / 管理员可见的安全用户列表项 */
export interface AdminUserListItem {
  id: string;
  username: string;
  nickname: string | null;
  real_name: string | null;
  show_real_name_publicly: boolean;
  role: UserRole;
  user_type: UserType | null;
  avatar_url: string | null;
  email: string | null;
  email_verified: boolean;
  is_active: boolean;
  created_at: Date;
  last_login_at: Date | null;
}

/** Admin user list options / 管理员用户列表查询参数 */
export interface ListAdminUsersOptions {
  search?: string;
  role?: UserRole;
  userType?: AdminUserTypeFilter;
  status?: AdminUserStatusFilter;
  limit?: number;
  offset?: number;
  sortBy?: AdminUserSortField;
  sortOrder?: AdminUserSortOrder;
}

/** Admin user list response / 管理员用户列表响应 */
export interface AdminUserListResponse {
  items: AdminUserListItem[];
  total: number;
}

/** Admin user statistics response / 管理员用户统计响应 */
export interface AdminUserStatsResponse {
  total_registered: number;
  active_users: number;
  new_users_7d: number;
  recent_logins_7d: number;
  unverified_emails: number;
}

/** Admin-visible education record / 管理员可见的教育经历 */
export interface AdminUserEducationItem {
  id: string;
  organization: string;
  major: string;
  degree_level: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
}

/** Admin-visible research project membership / 管理员可见的课题组成员关系 */
export interface AdminUserResearchMembershipItem {
  project_id: string;
  project_name: string | null;
  role: 'owner' | 'member';
  joined_at: Date | string | null;
}

/** Admin-visible research project application / 管理员可见的课题申请 */
export interface AdminUserResearchApplicationItem {
  id: string;
  project_id: string;
  project_name: string | null;
  display_name: string;
  organization: string;
  major: string | null;
  grade: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  created_at: Date | string;
  reviewed_at: Date | string | null;
}

/** Admin user detail response / 管理员用户详情响应 */
export interface AdminUserDetailResponse {
  user: AdminUserListItem;
  educations: AdminUserEducationItem[];
  research: {
    memberships: AdminUserResearchMembershipItem[];
    applications: AdminUserResearchApplicationItem[];
  };
}

/** Admin PostHog person summary / 管理员可见的 PostHog 用户摘要 */
export interface AdminUserPostHogPerson {
  id: string;
  uuid: string | null;
  created_at: string | null;
  last_seen_at: string | null;
}

/** Admin PostHog 10-day summary / 管理员可见的 PostHog 10 天摘要 */
/** One day of meaningful events inside the summary window / 概览窗口内单日有效活动 */
export interface AdminUserPostHogDailyActivity {
  date: string;
  events: number;
}

export interface AdminUserPostHogSummary {
  window_days: 10;
  last_activity: string | null;
  meaningful_events: number;
  pageviews: number;
  learning_actions: number;
  daily: AdminUserPostHogDailyActivity[];
}

/** Admin user PostHog analytics response / 管理员用户 PostHog 行为响应 */
export interface AdminUserPostHogAnalyticsResponse {
  status: 'ok' | 'not_found' | 'disabled';
  person: AdminUserPostHogPerson | null;
  summary: AdminUserPostHogSummary | null;
}

/** Administrator activity date range / 管理员活动看板时间范围 */
export interface AdminUserActivityDateRange {
  start: string;
  end: string;
  days: number;
}

/** Administrator activity identity segment / 管理员活动看板身份分组 */
export type AdminUserActivitySegment = UserType | 'all';

/** Per-module user interest / 各模块用户兴趣统计 */
export interface AdminUserActivityModuleBreakdown {
  module: string;
  label: string;
  pageviews: number;
  unique_users: number;
  users: Array<{
    user_id: string;
    username: string;
    pageviews: number;
  }>;
}

/** Who made up the active users, and who dropped off / 活跃用户构成与流失 */
export interface AdminUserActivityAudience {
  /** First meaningful event ever falls inside the range / 首次活跃落在本期 */
  new_users: number;
  /** Also active in the preceding window / 上期也活跃 */
  retained_users: number;
  /** Active before, but not in the preceding window / 更早活跃过、上期没来、本期回来 */
  returning_users: number;
  /** Active in the preceding window, not in this one / 上期活跃、本期没来 */
  lapsed_users: number;
  previous_new_users: number;
  average_active_days: number;
  previous_average_active_days: number;
  /** Active users by number of active days; `max_days` null means open-ended. */
  active_day_buckets: Array<{
    min_days: number;
    max_days: number | null;
    users: number;
  }>;
}

/**
 * Browser sessions / 浏览器会话。Server-side events carry no session, so they
 * are not counted here.
 */
export interface AdminUserActivitySessions {
  count: number;
  median_seconds: number;
}

/** How many people reached each learning step / 各学习环节的人数 */
export interface AdminUserActivityProgress {
  experiment_users: number;
  completion_users: number;
  quiz_started_users: number;
  quiz_completed_users: number;
  /** Mean quiz score in percent, null when nobody finished one. */
  average_quiz_percent: number | null;
}

/** People first active in one week, and how many were active N weeks later / 每周新用户的后续活跃 */
export interface AdminUserActivityCohort {
  /** Monday the cohort's week starts on / 所在周的周一 */
  week_start: string;
  size: number;
  /** Active people by week offset; index 0 is the first week itself. */
  active: number[];
}

/** Administrator user activity dashboard / 管理员用户行为看板 */
export interface AdminUserActivityDashboardResponse {
  status: 'ok' | 'disabled';
  segment: AdminUserActivitySegment;
  range: AdminUserActivityDateRange;
  generated_at: string;
  summary: {
    active_users: number;
    meaningful_events: number;
    pageviews: number;
    learning_actions: number;
  } | null;
  /** Same totals over the preceding equal-length window / 上一周期同长度窗口的同类汇总 */
  previous_summary: {
    range: AdminUserActivityDateRange;
    active_users: number;
    meaningful_events: number;
    pageviews: number;
    learning_actions: number;
  } | null;
  daily: Array<{
    date: string;
    active_users: number;
    events: number;
    pageviews: number;
    learning_actions: number;
  }>;
  /** Day-by-day series of the preceding window / 上一周期的逐日数据 */
  previous_daily: AdminUserActivityDashboardResponse['daily'];
  audience: AdminUserActivityAudience | null;
  sessions: AdminUserActivitySessions | null;
  previous_sessions: AdminUserActivitySessions | null;
  progress: AdminUserActivityProgress | null;
  previous_progress: AdminUserActivityProgress | null;
  /** Oldest cohort first; the last eight weeks up to `range.end`. */
  retention: AdminUserActivityCohort[];
  /** weekday: 1 = Monday … 7 = Sunday, hour: 0-23, both in Asia/Shanghai. */
  hourly: Array<{
    weekday: number;
    hour: number;
    count: number;
  }>;
  devices: Array<{
    device: 'desktop' | 'mobile' | 'tablet' | 'other';
    sessions: number;
    unique_users: number;
  }>;
  top_experiments: Array<{
    experiment_id: string;
    title: string | null;
    opens: number;
    unique_users: number;
    completed_users: number;
  }>;
  top_pages: Array<{
    path: string;
    pageviews: number;
    unique_users: number;
  }>;
  activity_breakdown: Array<{
    event: string;
    count: number;
    unique_users: number;
  }>;
  module_breakdown: AdminUserActivityModuleBreakdown[];
  top_users: Array<{
    user_id: string;
    username: string;
    display_name: string;
    user_type: UserType | null;
    events: number;
    pageviews: number;
    learning_actions: number;
    active_days: number;
    last_activity: string | null;
  }>;
  /** Most active first, capped; `audience.lapsed_users` is the full count. */
  lapsed_users: Array<{
    user_id: string;
    username: string;
    display_name: string;
    user_type: UserType | null;
    previous_events: number;
    last_activity: string | null;
  }>;
}

/** Totals for a single learner over one window / 单个学生在某窗口内的汇总 */
export interface AdminUserActivityDetailSummary {
  meaningful_events: number;
  pageviews: number;
  learning_actions: number;
  active_days: number;
  average_meaningful_events_per_active_day: number;
  learning_action_rate: number;
}

/** Per-user learning progress & milestone counts / 单个学习者的实验、测验与课题里程碑 */
export interface AdminUserActivityProgressSummary {
  experiments_opened: number;
  experiments_completed: number;
  quizzes_started: number;
  quizzes_completed: number;
  average_quiz_percent: number | null;
  best_quiz_percent: number | null;
  research_actions: number;
}

/** Per-user interacted experiment / 单个学习者交互过的实验 */
export interface AdminUserActivityExperimentItem {
  experiment_id: string;
  title: string | null;
  opens: number;
  completed: boolean;
  last_interacted_at: string | null;
}

/** Per-user event breakdown / 单个学习者的行为构成 */
export interface AdminUserActivityBreakdownItem {
  event: string;
  count: number;
  last_at: string | null;
}

/** Per-user device breakdown / 单个学习者的设备分布 */
export interface AdminUserActivityDeviceItem {
  device: 'desktop' | 'mobile' | 'tablet' | 'other';
  sessions: number;
  events: number;
}

/** Per-user recent event timeline entry / 单个学习者的最近行为轨迹 */
export interface AdminUserActivityRecentEventItem {
  timestamp: string;
  event: string;
  path: string;
  experiment_id: string | null;
  experiment_title: string | null;
  quiz_score: number | null;
  quiz_percent: number | null;
  quiz_tier: string | null;
  project_id: string | null;
  project_name: string | null;
  device: 'desktop' | 'mobile' | 'tablet' | 'other' | null;
  completed: boolean | null;
}

/** Account metadata attached to single-learner activity detail / 账号基础信息 */
export interface AdminUserActivityAccountMeta {
  id: string;
  role: UserRole;
  avatar_url: string | null;
  email: string | null;
  email_verified: boolean;
  is_active: boolean;
  created_at: Date | string | null;
  last_login_at: Date | string | null;
}

/** Single-learner activity detail / 管理员查看的单个学生活动详情 */
export interface AdminUserActivityDetailResponse {
  status: 'ok' | 'disabled';
  username: string;
  display_name: string;
  user_type: UserType | null;
  account?: AdminUserActivityAccountMeta;
  range: AdminUserActivityDateRange;
  previous_range: AdminUserActivityDateRange;
  generated_at: string;
  last_activity: string | null;
  summary: AdminUserActivityDetailSummary | null;
  previous_summary: AdminUserActivityDetailSummary | null;
  daily: Array<{
    date: string;
    events: number;
    pageviews: number;
    learning_actions: number;
  }>;
  previous_daily: Array<{
    date: string;
    events: number;
    pageviews: number;
    learning_actions: number;
  }>;
  sessions: (AdminUserActivitySessions & { total_seconds: number }) | null;
  previous_sessions: (AdminUserActivitySessions & { total_seconds: number }) | null;
  learning_progress: AdminUserActivityProgressSummary | null;
  devices: AdminUserActivityDeviceItem[];
  experiments: AdminUserActivityExperimentItem[];
  activity_breakdown: AdminUserActivityBreakdownItem[];
  recent_events: AdminUserActivityRecentEventItem[];
  top_pages: Array<{
    path: string;
    pageviews: number;
  }>;
  module_breakdown: Array<{
    module: string;
    label: string;
    pageviews: number;
    active_days: number;
  }>;
  /** weekday: 1 = Monday … 7 = Sunday, hour: 0-23, both in Asia/Shanghai. */
  hourly: Array<{
    weekday: number;
    hour: number;
    count: number;
  }>;
}
