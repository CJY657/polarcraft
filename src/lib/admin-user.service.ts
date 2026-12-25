import { api, unwrapApiData } from './api';
import type { UserType } from './auth.service';

export type AdminUserRoleFilter = 'all' | 'user' | 'admin';
export type AdminUserStatusFilter = 'all' | 'active' | 'inactive';
export type AdminUserTypeFilter = 'all' | UserType | 'unclassified';
export type AdminUserSortField = 'created_at' | 'last_login_at';
export type AdminUserSortOrder = 'asc' | 'desc';

export interface AdminUserListItem {
  id: string;
  username: string;
  nickname: string | null;
  real_name: string | null;
  show_real_name_publicly: boolean;
  role: 'user' | 'admin';
  user_type: UserType | null;
  avatar_url: string | null;
  email: string | null;
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface AdminUserListResult {
  items: AdminUserListItem[];
  total: number;
}

export interface AdminUserStats {
  total_registered: number;
  active_users: number;
  new_users_7d: number;
  recent_logins_7d: number;
  unverified_emails: number;
}

export interface AdminUserEducationItem {
  id: string;
  organization: string;
  major: string;
  degree_level: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
}

export interface AdminUserResearchMembershipItem {
  project_id: string;
  project_name: string | null;
  role: 'owner' | 'member';
  joined_at: string | null;
}

export interface AdminUserResearchApplicationItem {
  id: string;
  project_id: string;
  project_name: string | null;
  display_name: string;
  organization: string;
  major: string | null;
  grade: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  created_at: string;
  reviewed_at: string | null;
}

export interface AdminUserDetail {
  user: AdminUserListItem;
  educations: AdminUserEducationItem[];
  research: {
    memberships: AdminUserResearchMembershipItem[];
    applications: AdminUserResearchApplicationItem[];
  };
}

export interface AdminUserPostHogPerson {
  id: string;
  uuid: string | null;
  created_at: string | null;
  last_seen_at: string | null;
}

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
  /** Dense day-by-day series for the summary window (absent on older payloads). */
  daily?: AdminUserPostHogDailyActivity[];
}

export interface AdminUserPostHogAnalyticsResponse {
  status: 'ok' | 'not_found' | 'disabled';
  person: AdminUserPostHogPerson | null;
  summary: AdminUserPostHogSummary | null;
}

export type AdminActivityLimit = 10 | 50 | 100 | 'all';
export type AdminActivityUserType = UserType | 'all';

export interface AdminActivityQuery {
  start: string;
  end: string;
  userType: AdminActivityUserType;
  limit: AdminActivityLimit;
}

export interface AdminActivityModuleBreakdown {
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

export interface AdminActivityDay {
  date: string;
  active_users: number;
  /** Meaningful events (absent on older payloads). */
  events?: number;
  pageviews: number;
  learning_actions: number;
}

export interface AdminActivityAudience {
  new_users: number;
  retained_users: number;
  returning_users: number;
  lapsed_users: number;
  previous_new_users: number;
  average_active_days: number;
  previous_average_active_days: number;
  /** `max_days` null means open-ended. */
  active_day_buckets: Array<{
    min_days: number;
    max_days: number | null;
    users: number;
  }>;
}

export interface AdminActivitySessions {
  count: number;
  median_seconds: number;
}

export interface AdminActivityProgress {
  experiment_users: number;
  completion_users: number;
  quiz_started_users: number;
  quiz_completed_users: number;
  average_quiz_percent: number | null;
}

export interface AdminActivityCohort {
  /** Monday the cohort's week starts on. */
  week_start: string;
  size: number;
  /** Active people by week offset; index 0 is the first week itself. */
  active: number[];
}

export interface AdminActivityHour {
  /** 1 = 周一 … 7 = 周日，hour 0-23，均为中国时区。 */
  weekday: number;
  hour: number;
  count: number;
}

export interface AdminActivityDevice {
  device: 'desktop' | 'mobile' | 'tablet' | 'other';
  sessions: number;
  unique_users: number;
}

export interface AdminActivityExperiment {
  experiment_id: string;
  title: string | null;
  opens: number;
  unique_users: number;
  completed_users: number;
}

export interface AdminActivityLapsedUser {
  user_id: string;
  username: string;
  display_name: string;
  user_type: UserType | null;
  previous_events: number;
  last_activity: string | null;
}

/** Optional fields are absent on older payloads; their panels stay hidden then. */
export interface AdminActivityResponse {
  status: 'ok' | 'disabled';
  segment: AdminActivityUserType;
  range: {
    start: string;
    end: string;
    days: number;
  };
  generated_at: string;
  summary: {
    active_users: number;
    meaningful_events: number;
    pageviews: number;
    learning_actions: number;
  } | null;
  /** Same totals over the preceding equal-length window (absent on older payloads). */
  previous_summary?: {
    range: {
      start: string;
      end: string;
      days: number;
    };
    active_users: number;
    meaningful_events: number;
    pageviews: number;
    learning_actions: number;
  } | null;
  daily: AdminActivityDay[];
  /** The preceding window, day by day. */
  previous_daily?: AdminActivityDay[];
  audience?: AdminActivityAudience | null;
  sessions?: AdminActivitySessions | null;
  previous_sessions?: AdminActivitySessions | null;
  progress?: AdminActivityProgress | null;
  previous_progress?: AdminActivityProgress | null;
  retention?: AdminActivityCohort[];
  hourly?: AdminActivityHour[];
  devices?: AdminActivityDevice[];
  top_experiments?: AdminActivityExperiment[];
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
  module_breakdown: AdminActivityModuleBreakdown[];
  top_users: Array<{
    user_id: string;
    username: string;
    display_name: string;
    user_type: UserType | null;
    events: number;
    pageviews: number;
    learning_actions: number;
    active_days?: number;
    last_activity: string | null;
  }>;
  /** Most active first, capped; `audience.lapsed_users` is the full count. */
  lapsed_users?: AdminActivityLapsedUser[];
}

export interface AdminUserActivitySummary {
  meaningful_events: number;
  pageviews: number;
  learning_actions: number;
  active_days: number;
  average_meaningful_events_per_active_day: number;
  learning_action_rate: number;
}

export interface AdminUserActivityProgressSummary {
  experiments_opened: number;
  experiments_completed: number;
  quizzes_started: number;
  quizzes_completed: number;
  average_quiz_percent: number | null;
  best_quiz_percent: number | null;
  research_actions: number;
}

export interface AdminUserActivityExperimentItem {
  experiment_id: string;
  title: string | null;
  opens: number;
  completed: boolean;
  last_interacted_at: string | null;
}

export interface AdminUserActivityBreakdownItem {
  event: string;
  count: number;
  last_at: string | null;
}

export interface AdminUserActivityDeviceItem {
  device: 'desktop' | 'mobile' | 'tablet' | 'other';
  sessions: number;
  events: number;
}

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

export interface AdminUserActivityAccountMeta {
  id: string;
  role: 'user' | 'admin';
  avatar_url: string | null;
  email: string | null;
  email_verified: boolean;
  is_active: boolean;
  created_at: string | null;
  last_login_at: string | null;
}

export interface AdminUserActivityResponse {
  status: 'ok' | 'disabled';
  username: string;
  display_name: string;
  user_type: UserType | null;
  account?: AdminUserActivityAccountMeta;
  range: {
    start: string;
    end: string;
    days: number;
  };
  previous_range: {
    start: string;
    end: string;
    days: number;
  };
  generated_at: string;
  last_activity: string | null;
  summary: AdminUserActivitySummary | null;
  previous_summary: AdminUserActivitySummary | null;
  daily: Array<{
    date: string;
    events: number;
    pageviews: number;
    learning_actions: number;
  }>;
  previous_daily?: Array<{
    date: string;
    events: number;
    pageviews: number;
    learning_actions: number;
  }>;
  sessions?: (AdminActivitySessions & { total_seconds: number }) | null;
  previous_sessions?: (AdminActivitySessions & { total_seconds: number }) | null;
  learning_progress?: AdminUserActivityProgressSummary | null;
  devices?: AdminUserActivityDeviceItem[];
  experiments?: AdminUserActivityExperimentItem[];
  activity_breakdown?: AdminUserActivityBreakdownItem[];
  recent_events?: AdminUserActivityRecentEventItem[];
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
  /** weekday: 1 = 周一 … 7 = 周日, hour: 0-23，均为中国时区。 */
  hourly: Array<{
    weekday: number;
    hour: number;
    count: number;
  }>;
}

export const adminUserApi = {
  async getStats(): Promise<AdminUserStats> {
    const response = await api.get<AdminUserStats>('/api/users/stats');
    return unwrapApiData(response, '获取用户统计失败');
  },

  async list(params: {
    search?: string;
    role?: AdminUserRoleFilter;
    status?: AdminUserStatusFilter;
    userType?: AdminUserTypeFilter;
    limit?: number;
    offset?: number;
    sortBy?: AdminUserSortField;
    sortOrder?: AdminUserSortOrder;
  } = {}): Promise<AdminUserListResult> {
    const search = new URLSearchParams();

    if (params.search?.trim()) {
      search.set('search', params.search.trim());
    }

    if (params.userType && params.userType !== 'all') {
      search.set('user_type', params.userType);
    }

    if (params.role && params.role !== 'all') {
      search.set('role', params.role);
    }

    if (params.status && params.status !== 'all') {
      search.set('status', params.status);
    }

    if (typeof params.limit === 'number') {
      search.set('limit', String(params.limit));
    }

    if (typeof params.offset === 'number') {
      search.set('offset', String(params.offset));
    }

    if (params.sortBy) {
      search.set('sort_by', params.sortBy);
    }

    if (params.sortOrder) {
      search.set('sort_order', params.sortOrder);
    }

    const query = search.toString();
    const response = await api.get<AdminUserListResult>(
      `/api/users${query ? `?${query}` : ''}`
    );
    return unwrapApiData(response, '获取用户列表失败');
  },

  async getDetail(userId: string): Promise<AdminUserDetail> {
    const response = await api.get<AdminUserDetail>(`/api/users/${userId}/details`);
    return unwrapApiData(response, '获取用户详情失败');
  },

  async getPostHogAnalytics(
    userId: string
  ): Promise<AdminUserPostHogAnalyticsResponse> {
    const response = await api.get<AdminUserPostHogAnalyticsResponse>(
      `/api/users/${userId}/posthog-analytics`
    );
    return unwrapApiData(response, '获取行为数据失败');
  },

  async getActivity(query: AdminActivityQuery): Promise<AdminActivityResponse> {
    const search = new URLSearchParams({
      start: query.start,
      end: query.end,
      user_type: query.userType,
      limit: String(query.limit),
    });
    const response = await api.get<AdminActivityResponse>(
      `/api/users/activity?${search.toString()}`
    );
    return unwrapApiData(response, '获取用户活动失败');
  },

  async getActivityDetail(
    userId: string,
    range: { start: string; end: string }
  ): Promise<AdminUserActivityResponse> {
    const search = new URLSearchParams({ start: range.start, end: range.end });
    const response = await api.get<AdminUserActivityResponse>(
      `/api/users/${userId}/activity?${search.toString()}`
    );
    return unwrapApiData(response, '获取用户活动详情失败');
  },
};
