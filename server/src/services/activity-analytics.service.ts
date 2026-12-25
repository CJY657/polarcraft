/**
 * Activity Analytics
 * 学习活动分析
 *
 * Learner activity read from PostHog: the 10-day summary in the admin user
 * drawer, the admin dashboard, one learner's detail, and the snapshot behind
 * the public 学习热度 page. Every read goes through a PostHogReadPort. Built
 * without one (PostHog not configured), each read reports `disabled` and
 * queries nothing.
 */

import { config } from '../config/index.js';
import type { PublicActivitySnapshot } from '../types/stats.types.js';
import type {
  AdminUserActivityAudience,
  AdminUserActivityCohort,
  AdminUserActivityDashboardResponse,
  AdminUserActivityDateRange,
  AdminUserActivityDetailResponse,
  AdminUserActivityModuleBreakdown,
  AdminUserActivityProgress,
  AdminUserActivitySegment,
  AdminUserActivitySessions,
  AdminUserPostHogAnalyticsResponse,
  AdminUserPostHogSummary,
} from '../types/user.types.js';
import { createPostHogHttpPort, type PostHogReadPort } from './posthog-read.port.js';

export type LearnerActivityDetail = Omit<
  AdminUserActivityDetailResponse,
  'username' | 'display_name' | 'user_type' | 'account'
>;

export interface ActivityAnalytics {
  getUserAnalytics(userId: string): Promise<AdminUserPostHogAnalyticsResponse>;
  getActivityDashboard(
    start: string,
    end: string,
    userLimit: number | null,
    segment?: AdminUserActivitySegment
  ): Promise<AdminUserActivityDashboardResponse>;
  /**
   * Returns the *full* learner list keyed by user id; the caller anonymizes
   * it before anything reaches the public page.
   */
  getPublicActivitySnapshot(start: string, end: string): Promise<PublicActivitySnapshot>;
  /**
   * One account over a range plus the preceding equal-length window. Scoped by
   * distinct id with no role check, so admins can inspect any account.
   */
  getLearnerActivityDetail(userId: string, start: string, end: string): Promise<LearnerActivityDetail>;
}

/** Learning modules (学习模块) by route prefix; keep in step with src/App.tsx. */
const LEARNING_MODULES: Array<{ module: string; label: string; prefixes: string[] }> = [
  {
    module: 'module1',
    label: '实验内容',
    prefixes: ['/experiments', '/applications', '/units', '/courses', '/timeline', '/chronicles'],
  },
  { module: 'module2', label: '偏振挑战', prefixes: ['/devices', '/quiz'] },
  { module: 'module3', label: '理论模拟', prefixes: ['/demos'] },
  { module: 'module4', label: '游戏挑战', prefixes: ['/games'] },
  { module: 'module5', label: '成果展示', prefixes: ['/gallery'] },
  { module: 'module6', label: '虚拟课题', prefixes: ['/lab'] },
];

const OTHER_MODULE = { module: 'other', label: '其他页面' };

/**
 * Learning actions (学习行为): opening or completing an experiment, finishing a
 * quiz, plus taking part in a research group. Browsing is not one; it already
 * counts as a page view. Experiment completion is added in LEARNING_ACTION.
 */
const LEARNING_EVENTS = [
  'experiment_opened',
  'quiz_completed',
  'project_application_submitted',
  'research_project_created',
  'research_discussion_posted',
  'research_evidence_submitted',
  'research_task_completed',
];

/**
 * Without a LIMIT, PostHog returns at most 100 rows and does not say it cut
 * the rest, so every query that could exceed that states its own. 50k is the
 * most PostHog returns for one query.
 */
const MAX_ROWS = 50_000;
const WEEK_HOURS = 7 * 24;
const SUMMARY_WINDOW_DAYS = 10;
const RETENTION_WEEKS = 8;
const LAPSED_USERS_LIMIT = 20;
const TIMEZONE = 'Asia/Shanghai';
const DAY_MS = 86_400_000;

/** Un-marking an experiment sends the same event with `completed: false`. */
const EXPERIMENT_COMPLETED = `event = 'experiment_completion_toggled' AND properties.completed = true`;

const LEARNING_ACTION = `(event IN (${LEARNING_EVENTS.map((event) => `'${event}'`).join(', ')}) OR (${EXPERIMENT_COMPLETED}))`;

/** Events the PostHog SDK sends by itself; nobody chose to do them. */
const SYSTEM_EVENTS = ['$autocapture', '$pageleave', '$identify', '$set', '$web_vitals', '$rageclick'];

const NOT_SYSTEM_EVENT = `event NOT IN (${SYSTEM_EVENTS.map((event) => `'${event}'`).join(', ')})`;

/** Meaningful events (有效事件): identified visitors, minus system events. */
const MEANINGFUL_EVENT = `properties.$is_identified = true
        AND ${NOT_SYSTEM_EVENT}`;

/** Prefer the SPA-reported path, fall back to the raw URL. */
const PAGE = `coalesce(
          nullIf(toString(properties.pathname), ''),
          nullIf(toString(properties.route), ''),
          toString(properties.$current_url)
        )`;

/**
 * Legacy learners (旧学习者) predate user_type: plain accounts that never chose
 * an identity count as learners. Teacher accounts never do.
 */
const LEGACY_LEARNER = `(
          (person.properties.user_type IS NULL OR person.properties.user_type = '')
          AND person.properties.role = 'user'
        )`;

const SEGMENT_PREDICATES: Record<AdminUserActivitySegment, string> = {
  student: `(person.properties.user_type = 'student' OR ${LEGACY_LEARNER})`,
  teacher: `person.properties.user_type = 'teacher'`,
  all: `(person.properties.user_type IN ('student', 'teacher') OR ${LEGACY_LEARNER})`,
};

type WindowStart = 'start' | 'previous_start';

/** Identified people of one segment, from `{start}` or `{previous_start}` through `{end}`. */
function cohortFilter(from: WindowStart, segment: AdminUserActivitySegment): string {
  return `timestamp >= toDate({${from}})
        AND timestamp < toDate({end}) + INTERVAL 1 DAY
        AND person_id IS NOT NULL
        AND ${SEGMENT_PREDICATES[segment]}
        AND ${MEANINGFUL_EVENT}`;
}

/** One account (`{user_id}`), from `{start}` or `{previous_start}` through `{end}`. */
function learnerFilter(from: WindowStart): string {
  return `timestamp >= toDate({${from}})
        AND timestamp < toDate({end}) + INTERVAL 1 DAY
        AND distinct_id = {user_id}
        AND ${MEANINGFUL_EVENT}`;
}

/** Row limits are written into the query text, so they must be plain integers. */
function rowLimit(value: number): number {
  return Math.min(Math.max(1, Math.trunc(value)), MAX_ROWS);
}

/**
 * The learning module a page belongs to. Takes a bare path or a full URL,
 * with or without query and hash.
 * 页面所属的学习模块；接受相对路径或完整 URL。
 */
export function classifyModule(page: string): { module: string; label: string } {
  let path = page;
  try {
    path = new URL(page, 'http://relative.invalid').pathname;
  } catch {
    // keep the raw value; it simply matches no module
  }

  const entry = LEARNING_MODULES.find(({ prefixes }) =>
    prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
  );
  return entry ? { module: entry.module, label: entry.label } : OTHER_MODULE;
}

/** Full URLs are shown as their path; relative paths as recorded. */
function displayPath(page: string): string {
  try {
    return new URL(page).pathname;
  } catch {
    return page;
  }
}

function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function dateOffset(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Every YYYY-MM-DD from start to end, inclusive. */
function denseDates(start: string, end: string): string[] {
  const dates: string[] = [];
  for (let date = start; date <= end; date = dateOffset(date, 1)) {
    dates.push(date);
  }
  return dates;
}

function computeRange(start: string, end: string): AdminUserActivityDateRange {
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS) + 1;
  return { start, end, days };
}

/** The equal-length window immediately before `range`. */
function previousRange(range: AdminUserActivityDateRange): AdminUserActivityDateRange {
  return {
    start: dateOffset(range.start, -range.days),
    end: dateOffset(range.start, -1),
    days: range.days,
  };
}

/** The Monday of the week `date` falls in, as `toStartOfWeek(…, 1)` reports it. */
function weekStart(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return dateOffset(date, -((weekday + 6) % 7));
}

/** Active-day groups that stay meaningful for the range length. */
function activeDayBuckets(rangeDays: number): Array<{ min_days: number; max_days: number | null }> {
  const lowerBounds = rangeDays <= 7 ? [1, 2, 3, 5] : rangeDays <= 31 ? [1, 2, 4, 8] : [1, 2, 6, 16];
  return lowerBounds
    .filter((min) => min <= rangeDays)
    .map((min, index, bounds) => ({
      min_days: min,
      max_days: index === bounds.length - 1 ? null : bounds[index + 1] - 1,
    }));
}

type AudienceMember = {
  user_id: string;
  username: string;
  user_type: 'student' | 'teacher' | null;
  first_day: string;
  active_days: number;
  previous_active_days: number;
  previous_events: number;
  last_activity: string | null;
  active_weeks: string[];
};

function parseAudience(rows: unknown[][]): AudienceMember[] {
  return rows
    .filter((row) => typeof row[0] === 'string' && typeof row[3] === 'string')
    .map((row) => {
      const userId = row[0] as string;
      return {
        user_id: userId,
        username: typeof row[1] === 'string' && row[1] ? row[1] : userId,
        user_type: row[2] === 'student' || row[2] === 'teacher' ? row[2] : null,
        first_day: row[3] as string,
        active_days: numberOrZero(row[4]),
        previous_active_days: numberOrZero(row[5]),
        previous_events: numberOrZero(row[6]),
        last_activity: stringOrNull(row[7]),
        active_weeks: Array.isArray(row[8])
          ? row[8].filter((week): week is string => typeof week === 'string')
          : [],
      };
    });
}

function averageDays(days: number[]): number {
  return days.length === 0
    ? 0
    : roundOneDecimal(days.reduce((total, count) => total + count, 0) / days.length);
}

function buildAudience(
  members: AudienceMember[],
  range: AdminUserActivityDateRange
): AdminUserActivityAudience {
  const active = members.filter((member) => member.active_days > 0);
  const previouslyActive = members.filter((member) => member.previous_active_days > 0);
  const newUsers = active.filter((member) => member.first_day >= range.start).length;
  const retained = active.filter((member) => member.previous_active_days > 0).length;
  const previous = previousRange(range);

  return {
    new_users: newUsers,
    retained_users: retained,
    returning_users: active.length - newUsers - retained,
    lapsed_users: previouslyActive.length - retained,
    previous_new_users: previouslyActive.filter((member) => member.first_day >= previous.start).length,
    average_active_days: averageDays(active.map((member) => member.active_days)),
    previous_average_active_days: averageDays(
      previouslyActive.map((member) => member.previous_active_days)
    ),
    active_day_buckets: activeDayBuckets(range.days).map((bucket) => ({
      ...bucket,
      users: active.filter(
        ({ active_days: days }) =>
          days >= bucket.min_days && (bucket.max_days === null || days <= bucket.max_days)
      ).length,
    })),
  };
}

/** Weekly cohorts by first activity. Weeks after `end` are left out, not reported as zero. */
function buildRetention(members: AudienceMember[], end: string): AdminUserActivityCohort[] {
  const lastWeek = weekStart(end);
  return Array.from({ length: RETENTION_WEEKS }, (_, index) => {
    const cohortWeek = dateOffset(lastWeek, (index - RETENTION_WEEKS + 1) * 7);
    const cohort = members.filter((member) => weekStart(member.first_day) === cohortWeek);
    return {
      week_start: cohortWeek,
      size: cohort.length,
      active: Array.from({ length: RETENTION_WEEKS - index }, (_week, offset) => {
        const week = dateOffset(cohortWeek, offset * 7);
        return cohort.filter((member) => member.active_weeks.includes(week)).length;
      }),
    };
  }).filter((cohort) => cohort.size > 0);
}

function buildLapsedUsers(
  members: AudienceMember[]
): AdminUserActivityDashboardResponse['lapsed_users'] {
  return members
    .filter((member) => member.previous_active_days > 0 && member.active_days === 0)
    .sort((a, b) => b.previous_events - a.previous_events)
    .slice(0, LAPSED_USERS_LIMIT)
    .map((member) => ({
      user_id: member.user_id,
      username: member.username,
      display_name: member.username,
      user_type: member.user_type,
      previous_events: member.previous_events,
      last_activity: member.last_activity,
    }));
}

function parseProgress(row: unknown[]): AdminUserActivityProgress {
  return {
    experiment_users: numberOrZero(row[5]),
    completion_users: numberOrZero(row[6]),
    quiz_started_users: numberOrZero(row[7]),
    quiz_completed_users: numberOrZero(row[8]),
    average_quiz_percent:
      typeof row[9] === 'number' && Number.isFinite(row[9]) ? roundOneDecimal(row[9]) : null,
  };
}

function parseSessions(row: unknown[] | undefined): AdminUserActivitySessions {
  return { count: numberOrZero(row?.[1]), median_seconds: Math.round(numberOrZero(row?.[2])) };
}

function parseDetailSessions(
  row: unknown[] | undefined
): AdminUserActivitySessions & { total_seconds: number } {
  return {
    count: numberOrZero(row?.[1]),
    median_seconds: Math.round(numberOrZero(row?.[2])),
    total_seconds: Math.round(numberOrZero(row?.[3])),
  };
}

function nullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function nullableFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseDeviceOrNull(
  value: unknown
): 'desktop' | 'mobile' | 'tablet' | 'other' | null {
  const raw = nullableString(value);
  if (!raw) return null;
  return DEVICES[raw] ?? 'other';
}

function parseCompletedFlag(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}

function parseHourly(rows: unknown[][]): Array<{ weekday: number; hour: number; count: number }> {
  return rows
    .map((row) => ({
      weekday: numberOrZero(row[0]),
      hour: numberOrZero(row[1]),
      count: numberOrZero(row[2]),
    }))
    .filter((cell) => cell.weekday >= 1 && cell.weekday <= 7 && cell.count > 0);
}

const DEVICES: Record<string, 'desktop' | 'mobile' | 'tablet'> = {
  Desktop: 'desktop',
  Mobile: 'mobile',
  Tablet: 'tablet',
};

function summarizeLearnerDays(
  daily: LearnerActivityDetail['daily']
): NonNullable<LearnerActivityDetail['summary']> {
  const totals = daily.reduce(
    (summary, day) => ({
      meaningful_events: summary.meaningful_events + day.events,
      pageviews: summary.pageviews + day.pageviews,
      learning_actions: summary.learning_actions + day.learning_actions,
    }),
    { meaningful_events: 0, pageviews: 0, learning_actions: 0 }
  );
  const activeDays = daily.filter((day) => day.events > 0).length;

  return {
    ...totals,
    active_days: activeDays,
    average_meaningful_events_per_active_day:
      activeDays === 0 ? 0 : roundOneDecimal(totals.meaningful_events / activeDays),
    learning_action_rate:
      totals.meaningful_events === 0
        ? 0
        : roundOneDecimal((totals.learning_actions / totals.meaningful_events) * 100),
  };
}

/** Per-(page, user) page view rows → per-module totals with the users who visited each. */
function buildModuleBreakdown(rows: unknown[][]): AdminUserActivityModuleBreakdown[] {
  const modules = new Map<
    string,
    {
      module: string;
      label: string;
      pageviews: number;
      users: Map<string, { user_id: string; username: string; pageviews: number }>;
    }
  >();

  for (const row of rows) {
    if (typeof row[0] !== 'string' || typeof row[1] !== 'string') continue;
    const userId = row[1];
    const username = typeof row[2] === 'string' && row[2] ? row[2] : userId;
    const pageviews = numberOrZero(row[3]);
    const { module, label } = classifyModule(row[0]);

    let entry = modules.get(module);
    if (!entry) {
      entry = { module, label, pageviews: 0, users: new Map() };
      modules.set(module, entry);
    }
    entry.pageviews += pageviews;
    const user = entry.users.get(userId);
    if (user) {
      user.pageviews += pageviews;
    } else {
      entry.users.set(userId, { user_id: userId, username, pageviews });
    }
  }

  return [...LEARNING_MODULES, OTHER_MODULE]
    .map(({ module }) => modules.get(module))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .map((entry) => ({
      module: entry.module,
      label: entry.label,
      pageviews: entry.pageviews,
      unique_users: entry.users.size,
      users: [...entry.users.values()].sort((a, b) => b.pageviews - a.pageviews),
    }));
}

/** Ten calendar days ending today, in the PostHog project timezone. */
async function getRecentSummary(port: PostHogReadPort, userId: string): Promise<AdminUserPostHogSummary> {
  const rows = (
    await port.query({
      name: 'admin user analytics summary',
      query: `
        SELECT
          toDate(timestamp) AS day,
          toString(max(timestamp)) AS last_activity,
          count() AS meaningful_events,
          countIf(event = '$pageview') AS pageviews,
          countIf(${LEARNING_ACTION}) AS learning_actions
        FROM events
        WHERE distinct_id = {user_id}
          AND timestamp >= toStartOfDay(now()) - INTERVAL ${SUMMARY_WINDOW_DAYS - 1} DAY
          AND timestamp < toStartOfDay(now()) + INTERVAL 1 DAY
          AND ${MEANINGFUL_EVENT}
        GROUP BY day
        ORDER BY day
      `,
      values: { user_id: userId },
    })
  ).filter((row) => typeof row[0] === 'string');

  const eventsByDate = new Map<string, number>();
  let lastActivity: string | null = null;
  let meaningfulEvents = 0;
  let pageviews = 0;
  let learningActions = 0;
  for (const row of rows) {
    eventsByDate.set(row[0] as string, numberOrZero(row[2]));
    // rows are ordered by day, so the last row carries the newest timestamp
    lastActivity = stringOrNull(row[1]) ?? lastActivity;
    meaningfulEvents += numberOrZero(row[2]);
    pageviews += numberOrZero(row[3]);
    learningActions += numberOrZero(row[4]);
  }

  // Day boundaries follow the PostHog project timezone; if that runs ahead of
  // the server's UTC date, end the window on PostHog's day so it stays visible.
  const lastRowDate = rows.length > 0 ? (rows[rows.length - 1][0] as string) : null;
  const todayUtc = new Date().toISOString().slice(0, 10);
  const endDate = lastRowDate && lastRowDate > todayUtc ? lastRowDate : todayUtc;

  return {
    window_days: SUMMARY_WINDOW_DAYS,
    last_activity: meaningfulEvents === 0 ? null : lastActivity,
    meaningful_events: meaningfulEvents,
    pageviews,
    learning_actions: learningActions,
    daily: denseDates(dateOffset(endDate, -(SUMMARY_WINDOW_DAYS - 1)), endDate).map((date) => ({
      date,
      events: eventsByDate.get(date) ?? 0,
    })),
  };
}

export function createActivityAnalytics(port: PostHogReadPort | null): ActivityAnalytics {
  return {
    async getUserAnalytics(userId) {
      if (!port) {
        return { status: 'disabled', person: null, summary: null };
      }

      const person = await port.findPerson(userId);
      if (!person) {
        return { status: 'not_found', person: null, summary: null };
      }

      return { status: 'ok', person, summary: await getRecentSummary(port, userId) };
    },

    async getActivityDashboard(start, end, userLimit, segment = 'student') {
      const generatedAt = new Date().toISOString();
      const range = computeRange(start, end);
      const previous = previousRange(range);
      if (!port) {
        return {
          status: 'disabled',
          segment,
          range,
          generated_at: generatedAt,
          summary: null,
          previous_summary: null,
          daily: [],
          previous_daily: [],
          audience: null,
          sessions: null,
          previous_sessions: null,
          progress: null,
          previous_progress: null,
          retention: [],
          hourly: [],
          devices: [],
          top_experiments: [],
          top_pages: [],
          activity_breakdown: [],
          module_breakdown: [],
          top_users: [],
          lapsed_users: [],
        };
      }

      const window = { start, end };
      const comparisonWindow = { start, previous_start: previous.start, end };
      const filter = cohortFilter('start', segment);
      const [
        comparisonRows,
        dailyRows,
        pageRows,
        breakdownRows,
        userRows,
        moduleRows,
        audienceRows,
        sessionRows,
        deviceRows,
        hourlyRows,
        experimentRows,
      ] = await Promise.all([
        port.query({
          name: 'admin user activity comparison',
          query: `
            SELECT
              if(timestamp >= toDate({start}), 'current', 'previous') AS period,
              count(DISTINCT person_id),
              count(),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION}),
              uniqExactIf(person_id, event = 'experiment_opened'),
              uniqExactIf(person_id, ${EXPERIMENT_COMPLETED}),
              uniqExactIf(person_id, event = 'quiz_started'),
              uniqExactIf(person_id, event = 'quiz_completed'),
              avgIf(toFloat(properties.percent), event = 'quiz_completed')
            FROM events
            WHERE ${cohortFilter('previous_start', segment)}
            GROUP BY period
          `,
          values: comparisonWindow,
        }),
        port.query({
          name: 'admin user activity daily',
          query: `
            SELECT
              toDate(timestamp) AS day,
              count(DISTINCT person_id),
              count(),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION})
            FROM events
            WHERE ${cohortFilter('previous_start', segment)}
            GROUP BY day
            ORDER BY day
            LIMIT ${rowLimit(range.days * 2)}
          `,
          values: { previous_start: previous.start, end },
        }),
        port.query({
          name: 'admin user activity top pages',
          query: `
            SELECT
              ${PAGE},
              count(),
              count(DISTINCT person_id)
            FROM events
            WHERE ${filter}
              AND event = '$pageview'
            GROUP BY 1
            ORDER BY count() DESC
            LIMIT 10
          `,
          values: window,
        }),
        port.query({
          name: 'admin user activity breakdown',
          query: `
            SELECT event, count(), count(DISTINCT person_id)
            FROM events
            WHERE ${filter}
            GROUP BY event
            ORDER BY count() DESC
            LIMIT 10
          `,
          values: window,
        }),
        port.query({
          name: 'admin user activity top users',
          query: `
            SELECT
              argMax(distinct_id, timestamp),
              any(person.properties.username),
              any(person.properties.user_type),
              count(),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION}),
              toString(max(timestamp)),
              uniqExact(toDate(timestamp))
            FROM events
            WHERE ${filter}
            GROUP BY person_id
            ORDER BY count() DESC
            LIMIT ${rowLimit(userLimit ?? MAX_ROWS)}
          `,
          values: window,
        }),
        port.query({
          name: 'admin user activity module usage',
          query: `
            SELECT
              ${PAGE},
              argMax(distinct_id, timestamp),
              any(person.properties.username),
              count()
            FROM events
            WHERE ${filter}
              AND event = '$pageview'
            GROUP BY 1, person_id
            LIMIT ${MAX_ROWS}
          `,
          values: window,
        }),
        // Reads the whole history: whether someone is new depends on every
        // event they ever sent, not only the ones in the window.
        port.query({
          name: 'admin user activity audience',
          query: `
            SELECT
              argMax(distinct_id, timestamp),
              any(person.properties.username),
              any(person.properties.user_type),
              toString(toDate(min(timestamp))),
              uniqExactIf(toDate(timestamp), timestamp >= toDate({start})),
              uniqExactIf(toDate(timestamp), timestamp >= toDate({previous_start}) AND timestamp < toDate({start})),
              countIf(timestamp >= toDate({previous_start}) AND timestamp < toDate({start})),
              toString(max(timestamp)),
              groupUniqArrayIf(toString(toStartOfWeek(timestamp, 1)), timestamp >= toDate({retention_start}))
            FROM events
            WHERE timestamp < toDate({end}) + INTERVAL 1 DAY
              AND person_id IS NOT NULL
              AND ${SEGMENT_PREDICATES[segment]}
              AND ${MEANINGFUL_EVENT}
            GROUP BY person_id
            LIMIT ${MAX_ROWS}
          `,
          values: {
            ...comparisonWindow,
            retention_start: dateOffset(weekStart(end), -(RETENTION_WEEKS - 1) * 7),
          },
        }),
        // System events count towards the duration: leaving a page is what
        // closes the last one a person read.
        port.query({
          name: 'admin user activity sessions',
          query: `
            SELECT
              if(started >= toDate({start}), 'current', 'previous') AS period,
              count(),
              quantile(0.5)(seconds)
            FROM (
              SELECT
                $session_id AS session,
                min(timestamp) AS started,
                dateDiff('second', min(timestamp), max(timestamp)) AS seconds
              FROM events
              WHERE timestamp >= toDate({previous_start})
                AND timestamp < toDate({end}) + INTERVAL 1 DAY
                AND person_id IS NOT NULL
                AND ${SEGMENT_PREDICATES[segment]}
                AND properties.$is_identified = true
                AND notEmpty($session_id)
              GROUP BY session
              HAVING countIf(${NOT_SYSTEM_EVENT}) > 0
            )
            GROUP BY period
          `,
          values: comparisonWindow,
        }),
        port.query({
          name: 'admin user activity devices',
          query: `
            SELECT
              toString(properties.$device_type),
              count(DISTINCT $session_id),
              count(DISTINCT person_id)
            FROM events
            WHERE ${filter}
              AND notEmpty($session_id)
            GROUP BY 1
            ORDER BY 2 DESC
          `,
          values: window,
        }),
        port.query({
          name: 'admin user activity hourly',
          query: `
            SELECT
              toDayOfWeek(toTimeZone(timestamp, '${TIMEZONE}')),
              toHour(toTimeZone(timestamp, '${TIMEZONE}')),
              count()
            FROM events
            WHERE ${filter}
            GROUP BY 1, 2
            LIMIT ${WEEK_HOURS}
          `,
          values: window,
        }),
        port.query({
          name: 'admin user activity top experiments',
          query: `
            SELECT
              toString(properties.experiment_id),
              argMaxIf(
                toString(properties.experiment_title_zh),
                timestamp,
                notEmpty(toString(properties.experiment_title_zh))
              ),
              countIf(event = 'experiment_opened') AS opens,
              uniqExactIf(person_id, event = 'experiment_opened') AS openers,
              uniqExactIf(person_id, ${EXPERIMENT_COMPLETED})
            FROM events
            WHERE ${filter}
              AND event IN ('experiment_opened', 'experiment_completion_toggled')
              AND notEmpty(toString(properties.experiment_id))
            GROUP BY 1
            HAVING openers > 0
            ORDER BY openers DESC, opens DESC
            LIMIT 10
          `,
          values: window,
        }),
      ]);

      const current = comparisonRows.find((row) => row[0] === 'current') ?? [];
      const before = comparisonRows.find((row) => row[0] === 'previous') ?? [];
      const dailyByDate = new Map(
        dailyRows
          .filter((row) => typeof row[0] === 'string')
          .map((row) => [
            row[0] as string,
            {
              date: row[0] as string,
              active_users: numberOrZero(row[1]),
              events: numberOrZero(row[2]),
              pageviews: numberOrZero(row[3]),
              learning_actions: numberOrZero(row[4]),
            },
          ])
      );
      const dailySeries = (from: string, to: string) =>
        denseDates(from, to).map(
          (date) =>
            dailyByDate.get(date) ?? {
              date,
              active_users: 0,
              events: 0,
              pageviews: 0,
              learning_actions: 0,
            }
        );
      const members = parseAudience(audienceRows);

      return {
        status: 'ok',
        segment,
        range,
        generated_at: generatedAt,
        summary: {
          active_users: numberOrZero(current[1]),
          meaningful_events: numberOrZero(current[2]),
          pageviews: numberOrZero(current[3]),
          learning_actions: numberOrZero(current[4]),
        },
        previous_summary: {
          range: previous,
          active_users: numberOrZero(before[1]),
          meaningful_events: numberOrZero(before[2]),
          pageviews: numberOrZero(before[3]),
          learning_actions: numberOrZero(before[4]),
        },
        daily: dailySeries(start, end),
        previous_daily: dailySeries(previous.start, previous.end),
        audience: buildAudience(members, range),
        sessions: parseSessions(sessionRows.find((row) => row[0] === 'current')),
        previous_sessions: parseSessions(sessionRows.find((row) => row[0] === 'previous')),
        progress: parseProgress(current),
        previous_progress: parseProgress(before),
        retention: buildRetention(members, end),
        hourly: parseHourly(hourlyRows),
        devices: deviceRows.map((row) => ({
          device: (typeof row[0] === 'string' && DEVICES[row[0]]) || 'other',
          sessions: numberOrZero(row[1]),
          unique_users: numberOrZero(row[2]),
        })),
        top_experiments: experimentRows
          .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
          .map((row) => ({
            experiment_id: row[0] as string,
            title: typeof row[1] === 'string' && row[1] ? row[1] : null,
            opens: numberOrZero(row[2]),
            unique_users: numberOrZero(row[3]),
            completed_users: numberOrZero(row[4]),
          })),
        top_pages: pageRows
          .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
          .map((row) => ({
            path: displayPath(row[0] as string),
            pageviews: numberOrZero(row[1]),
            unique_users: numberOrZero(row[2]),
          })),
        activity_breakdown: breakdownRows
          .filter((row) => typeof row[0] === 'string')
          .map((row) => ({
            event: row[0] as string,
            count: numberOrZero(row[1]),
            unique_users: numberOrZero(row[2]),
          })),
        module_breakdown: buildModuleBreakdown(moduleRows),
        top_users: userRows
          .filter((row) => typeof row[0] === 'string')
          .map((row) => {
            const userId = row[0] as string;
            const username = typeof row[1] === 'string' && row[1] ? row[1] : userId;
            return {
              user_id: userId,
              username,
              display_name: username,
              user_type: row[2] === 'student' || row[2] === 'teacher' ? row[2] : null,
              events: numberOrZero(row[3]),
              pageviews: numberOrZero(row[4]),
              learning_actions: numberOrZero(row[5]),
              active_days: numberOrZero(row[7]),
              last_activity: stringOrNull(row[6]),
            };
          }),
        lapsed_users: buildLapsedUsers(members),
      };
    },

    async getPublicActivitySnapshot(start, end) {
      const generatedAt = new Date().toISOString();
      const range = computeRange(start, end);
      if (!port) {
        return {
          status: 'disabled',
          range,
          generated_at: generatedAt,
          summary: null,
          daily: [],
          top_pages: [],
          learners: [],
        };
      }

      const window = { start, end };
      const filter = cohortFilter('start', 'student');
      const [dailyRows, pageRows, learnerRows] = await Promise.all([
        port.query({
          name: 'public activity daily',
          query: `
            SELECT
              toDate(timestamp) AS day,
              count(DISTINCT person_id),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION})
            FROM events
            WHERE ${filter}
            GROUP BY day
            ORDER BY day
            LIMIT ${rowLimit(range.days)}
          `,
          values: window,
        }),
        port.query({
          name: 'public activity top pages',
          query: `
            SELECT
              ${PAGE},
              count()
            FROM events
            WHERE ${filter}
              AND event = '$pageview'
            GROUP BY 1
            ORDER BY count() DESC
            LIMIT 10
          `,
          values: window,
        }),
        port.query({
          name: 'public activity learners',
          query: `
            SELECT
              argMax(distinct_id, timestamp),
              count(),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION})
            FROM events
            WHERE ${filter}
            GROUP BY person_id
            ORDER BY count() DESC
            LIMIT ${MAX_ROWS}
          `,
          values: window,
        }),
      ]);

      const learners = learnerRows
        .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
        .map((row) => ({
          user_id: row[0] as string,
          events: numberOrZero(row[1]),
          pageviews: numberOrZero(row[2]),
          learning_actions: numberOrZero(row[3]),
        }));
      const dailyByDate = new Map(
        dailyRows
          .filter((row) => typeof row[0] === 'string')
          .map((row) => [
            row[0] as string,
            {
              date: row[0] as string,
              active_learners: numberOrZero(row[1]),
              pageviews: numberOrZero(row[2]),
              learning_actions: numberOrZero(row[3]),
            },
          ])
      );

      return {
        status: 'ok',
        range,
        generated_at: generatedAt,
        // One row per learner already, so the totals need no extra query.
        summary: {
          active_learners: learners.length,
          pageviews: learners.reduce((total, learner) => total + learner.pageviews, 0),
          learning_actions: learners.reduce((total, learner) => total + learner.learning_actions, 0),
        },
        daily: denseDates(start, end).map(
          (date) => dailyByDate.get(date) ?? { date, active_learners: 0, pageviews: 0, learning_actions: 0 }
        ),
        top_pages: pageRows
          .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
          .map((row) => ({
            path: displayPath(row[0] as string),
            pageviews: numberOrZero(row[1]),
          })),
        learners,
      };
    },

    async getLearnerActivityDetail(userId, start, end) {
      const generatedAt = new Date().toISOString();
      const range = computeRange(start, end);
      const previous = previousRange(range);
      if (!port) {
        return {
          status: 'disabled',
          range,
          previous_range: previous,
          generated_at: generatedAt,
          last_activity: null,
          summary: null,
          previous_summary: null,
          daily: [],
          previous_daily: [],
          sessions: null,
          previous_sessions: null,
          learning_progress: null,
          devices: [],
          experiments: [],
          activity_breakdown: [],
          recent_events: [],
          top_pages: [],
          module_breakdown: [],
          hourly: [],
        };
      }

      const window = { user_id: userId, start, end };
      const comparisonWindow = { user_id: userId, start, previous_start: previous.start, end };
      const filter = learnerFilter('start');
      const [
        dayPageRows,
        pageRows,
        hourlyRows,
        sessionRows,
        deviceRows,
        breakdownRows,
        progressRows,
        experimentRows,
        recentEventRows,
      ] = await Promise.all([
        // One row per (day, page) across both windows: daily totals sum the
        // pages, and the module split classifies them with classifyModule.
        port.query({
          name: 'admin learner detail daily',
          query: `
            SELECT
              toDate(timestamp) AS day,
              ${PAGE},
              toString(max(timestamp)),
              count(),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION})
            FROM events
            WHERE ${learnerFilter('previous_start')}
            GROUP BY 1, 2
            ORDER BY 1
            LIMIT ${MAX_ROWS}
          `,
          values: { user_id: userId, previous_start: previous.start, end },
        }),
        port.query({
          name: 'admin learner detail pages',
          query: `
            SELECT
              ${PAGE},
              count()
            FROM events
            WHERE ${filter}
              AND event = '$pageview'
            GROUP BY 1
            ORDER BY count() DESC
            LIMIT 10
          `,
          values: window,
        }),
        port.query({
          name: 'admin learner detail hourly',
          query: `
            SELECT
              toDayOfWeek(toTimeZone(timestamp, '${TIMEZONE}')),
              toHour(toTimeZone(timestamp, '${TIMEZONE}')),
              count()
            FROM events
            WHERE ${filter}
            GROUP BY 1, 2
            LIMIT ${WEEK_HOURS}
          `,
          values: window,
        }),
        port.query({
          name: 'admin learner detail sessions',
          query: `
            SELECT
              if(started >= toDate({start}), 'current', 'previous') AS period,
              count(),
              quantile(0.5)(seconds),
              sum(seconds)
            FROM (
              SELECT
                $session_id AS session,
                min(timestamp) AS started,
                dateDiff('second', min(timestamp), max(timestamp)) AS seconds
              FROM events
              WHERE timestamp >= toDate({previous_start})
                AND timestamp < toDate({end}) + INTERVAL 1 DAY
                AND distinct_id = {user_id}
                AND properties.$is_identified = true
                AND notEmpty($session_id)
              GROUP BY session
              HAVING countIf(${NOT_SYSTEM_EVENT}) > 0
            )
            GROUP BY period
          `,
          values: comparisonWindow,
        }),
        port.query({
          name: 'admin learner detail devices',
          query: `
            SELECT
              toString(properties.$device_type),
              count(DISTINCT $session_id),
              count()
            FROM events
            WHERE ${filter}
            GROUP BY 1
            ORDER BY 2 DESC, 3 DESC
            LIMIT 10
          `,
          values: window,
        }),
        port.query({
          name: 'admin learner detail breakdown',
          query: `
            SELECT
              event,
              count(),
              toString(max(timestamp))
            FROM events
            WHERE ${filter}
            GROUP BY event
            ORDER BY count() DESC, event ASC
            LIMIT 25
          `,
          values: window,
        }),
        port.query({
          name: 'admin learner detail progress',
          query: `
            SELECT
              uniqExactIf(toString(properties.experiment_id), event = 'experiment_opened' AND notEmpty(toString(properties.experiment_id))),
              uniqExactIf(toString(properties.experiment_id), ${EXPERIMENT_COMPLETED} AND notEmpty(toString(properties.experiment_id))),
              countIf(event = 'quiz_started'),
              countIf(event = 'quiz_completed'),
              avgIf(toFloat(properties.percent), event = 'quiz_completed'),
              maxIf(toFloat(properties.percent), event = 'quiz_completed'),
              countIf(event IN ('project_application_submitted', 'research_project_created', 'research_discussion_posted', 'research_evidence_submitted', 'research_task_completed'))
            FROM events
            WHERE ${filter}
          `,
          values: window,
        }),
        port.query({
          name: 'admin learner detail experiments',
          query: `
            SELECT
              toString(properties.experiment_id),
              argMaxIf(
                toString(properties.experiment_title_zh),
                timestamp,
                notEmpty(toString(properties.experiment_title_zh))
              ),
              countIf(event = 'experiment_opened') AS opens,
              countIf(${EXPERIMENT_COMPLETED}) AS completions,
              toString(max(timestamp))
            FROM events
            WHERE ${filter}
              AND event IN ('experiment_opened', 'experiment_completion_toggled')
              AND notEmpty(toString(properties.experiment_id))
            GROUP BY 1
            ORDER BY completions DESC, opens DESC, 5 DESC
            LIMIT 15
          `,
          values: window,
        }),
        port.query({
          name: 'admin learner detail recent events',
          query: `
            SELECT
              toString(timestamp),
              event,
              ${PAGE},
              toString(properties.experiment_id),
              toString(properties.experiment_title_zh),
              if(event = 'quiz_completed', toFloat(properties.score), NULL),
              if(event = 'quiz_completed', toFloat(properties.percent), NULL),
              toString(properties.tier),
              toString(properties.project_id),
              toString(properties.project_name_zh),
              toString(properties.$device_type),
              if(event = 'experiment_completion_toggled', toString(properties.completed), '')
            FROM events
            WHERE ${filter}
            ORDER BY timestamp DESC
            LIMIT 50
          `,
          values: window,
        }),
      ]);

      const days = new Map<string, { events: number; pageviews: number; learning_actions: number; last: string | null }>();
      const modulePageviewsByDate = new Map<string, Map<string, number>>();
      for (const row of dayPageRows) {
        if (typeof row[0] !== 'string') continue;
        const date = row[0];
        const day = days.get(date) ?? { events: 0, pageviews: 0, learning_actions: 0, last: null };
        const last = stringOrNull(row[2]);
        if (last && (!day.last || last > day.last)) day.last = last;
        day.events += numberOrZero(row[3]);
        day.pageviews += numberOrZero(row[4]);
        day.learning_actions += numberOrZero(row[5]);
        days.set(date, day);

        const pageviews = numberOrZero(row[4]);
        if (pageviews > 0 && typeof row[1] === 'string') {
          const { module } = classifyModule(row[1]);
          const byDate = modulePageviewsByDate.get(module) ?? new Map<string, number>();
          byDate.set(date, (byDate.get(date) ?? 0) + pageviews);
          modulePageviewsByDate.set(module, byDate);
        }
      }

      const totalsOn = (date: string) => {
        const day = days.get(date);
        return {
          date,
          events: day?.events ?? 0,
          pageviews: day?.pageviews ?? 0,
          learning_actions: day?.learning_actions ?? 0,
        };
      };
      const inRange = (date: string) => date >= start && date <= end;
      const daily = denseDates(start, end).map(totalsOn);
      const previousDaily = denseDates(previous.start, previous.end).map(totalsOn);
      const summary = summarizeLearnerDays(daily);
      const lastActivity = summary.meaningful_events === 0
        ? null
        : [...days.entries()]
          .filter(([date]) => inRange(date))
          .reduce<string | null>((latest, [, day]) => (day.last && (!latest || day.last > latest) ? day.last : latest), null);

      const progressRow = progressRows[0] ?? [];
      const quizzesCompleted = numberOrZero(progressRow[3]);
      const avgQuizRaw = nullableFiniteNumber(progressRow[4]);
      const bestQuizRaw = nullableFiniteNumber(progressRow[5]);

      return {
        status: 'ok',
        range,
        previous_range: previous,
        generated_at: generatedAt,
        last_activity: lastActivity,
        summary,
        previous_summary: summarizeLearnerDays(previousDaily),
        daily,
        previous_daily: previousDaily,
        sessions: parseDetailSessions(sessionRows.find((row) => row[0] === 'current')),
        previous_sessions: parseDetailSessions(sessionRows.find((row) => row[0] === 'previous')),
        learning_progress: {
          experiments_opened: numberOrZero(progressRow[0]),
          experiments_completed: numberOrZero(progressRow[1]),
          quizzes_started: numberOrZero(progressRow[2]),
          quizzes_completed: quizzesCompleted,
          average_quiz_percent: quizzesCompleted > 0 && avgQuizRaw !== null ? roundOneDecimal(avgQuizRaw) : null,
          best_quiz_percent: quizzesCompleted > 0 && bestQuizRaw !== null ? roundOneDecimal(bestQuizRaw) : null,
          research_actions: numberOrZero(progressRow[6]),
        },
        devices: deviceRows.map((row) => ({
          device: (typeof row[0] === 'string' && DEVICES[row[0]]) || 'other',
          sessions: numberOrZero(row[1]),
          events: numberOrZero(row[2]),
        })),
        experiments: experimentRows
          .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
          .map((row) => ({
            experiment_id: row[0] as string,
            title: nullableString(row[1]),
            opens: numberOrZero(row[2]),
            completed: numberOrZero(row[3]) > 0,
            last_interacted_at: stringOrNull(row[4]),
          })),
        activity_breakdown: breakdownRows
          .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
          .map((row) => ({
            event: row[0] as string,
            count: numberOrZero(row[1]),
            last_at: stringOrNull(row[2]),
          })),
        recent_events: recentEventRows
          .filter((row) => typeof row[0] === 'string' && typeof row[1] === 'string')
          .map((row) => ({
            timestamp: row[0] as string,
            event: row[1] as string,
            path: typeof row[2] === 'string' ? displayPath(row[2]) : '',
            experiment_id: nullableString(row[3]),
            experiment_title: nullableString(row[4]),
            quiz_score: nullableFiniteNumber(row[5]),
            quiz_percent: nullableFiniteNumber(row[6]) !== null ? roundOneDecimal(row[6] as number) : null,
            quiz_tier: nullableString(row[7]),
            project_id: nullableString(row[8]),
            project_name: nullableString(row[9]),
            device: parseDeviceOrNull(row[10]),
            completed: parseCompletedFlag(row[11]),
          })),
        top_pages: pageRows
          .filter((row) => typeof row[0] === 'string' && row[0].length > 0)
          .map((row) => ({
            path: displayPath(row[0] as string),
            pageviews: numberOrZero(row[1]),
          })),
        module_breakdown: LEARNING_MODULES.map(({ module, label }) => {
          const counts = [...(modulePageviewsByDate.get(module) ?? new Map<string, number>()).entries()]
            .filter(([date]) => inRange(date))
            .map(([, count]) => count);
          return {
            module,
            label,
            pageviews: counts.reduce((total, count) => total + count, 0),
            active_days: counts.filter((count) => count > 0).length,
          };
        }),
        hourly: parseHourly(hourlyRows),
      };
    },
  };
}

/** The HTTP port when PostHog is fully configured, otherwise none. */
function postHogPortFromConfig(): PostHogReadPort | null {
  const { appHost, environmentId, personalApiKey, queryTimeoutMs } = config.posthog;
  return appHost && environmentId && personalApiKey
    ? createPostHogHttpPort({ appHost, environmentId, personalApiKey, timeoutMs: queryTimeoutMs })
    : null;
}

export const ActivityAnalyticsService = createActivityAnalytics(postHogPortFromConfig());
