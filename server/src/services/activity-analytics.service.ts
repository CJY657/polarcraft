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
  AdminUserActivityDashboardResponse,
  AdminUserActivityDateRange,
  AdminUserActivityDetailResponse,
  AdminUserActivityModuleBreakdown,
  AdminUserActivitySegment,
  AdminUserPostHogAnalyticsResponse,
  AdminUserPostHogSummary,
} from '../types/user.types.js';
import { createPostHogHttpPort, type PostHogReadPort } from './posthog-read.port.js';

export type LearnerActivityDetail = Omit<
  AdminUserActivityDetailResponse,
  'username' | 'display_name' | 'user_type'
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
 * Learning actions (学习行为): opening an experiment, plus taking part in a
 * research group. Browsing is not one; it already counts as a page view.
 */
const LEARNING_EVENTS = [
  'experiment_opened',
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
const TIMEZONE = 'Asia/Shanghai';
const DAY_MS = 86_400_000;

const LEARNING_ACTION = `event IN (${LEARNING_EVENTS.map((event) => `'${event}'`).join(', ')})`;

/** Meaningful events (有效事件): identified visitors, minus system events. */
const MEANINGFUL_EVENT = `properties.$is_identified = true
        AND event NOT IN ('$autocapture', '$pageleave', '$identify', '$set')`;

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
          top_pages: [],
          activity_breakdown: [],
          module_breakdown: [],
          top_users: [],
        };
      }

      const window = { start, end };
      const filter = cohortFilter('start', segment);
      const [comparisonRows, dailyRows, pageRows, breakdownRows, userRows, moduleRows] = await Promise.all([
        port.query({
          name: 'admin user activity comparison',
          query: `
            SELECT
              if(timestamp >= toDate({start}), 'current', 'previous') AS period,
              count(DISTINCT person_id),
              count(),
              countIf(event = '$pageview'),
              countIf(${LEARNING_ACTION})
            FROM events
            WHERE ${cohortFilter('previous_start', segment)}
            GROUP BY period
          `,
          values: { start, previous_start: previous.start, end },
        }),
        port.query({
          name: 'admin user activity daily',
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
              toString(max(timestamp))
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
              pageviews: numberOrZero(row[2]),
              learning_actions: numberOrZero(row[3]),
            },
          ])
      );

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
        daily: denseDates(start, end).map(
          (date) => dailyByDate.get(date) ?? { date, active_users: 0, pageviews: 0, learning_actions: 0 }
        ),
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
              last_activity: stringOrNull(row[6]),
            };
          }),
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
          top_pages: [],
          module_breakdown: [],
          hourly: [],
        };
      }

      const window = { user_id: userId, start, end };
      const filter = learnerFilter('start');
      const [dayPageRows, pageRows, hourlyRows] = await Promise.all([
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
      const summary = summarizeLearnerDays(daily);
      const lastActivity = summary.meaningful_events === 0
        ? null
        : [...days.entries()]
          .filter(([date]) => inRange(date))
          .reduce<string | null>((latest, [, day]) => (day.last && (!latest || day.last > latest) ? day.last : latest), null);

      return {
        status: 'ok',
        range,
        previous_range: previous,
        generated_at: generatedAt,
        last_activity: lastActivity,
        summary,
        previous_summary: summarizeLearnerDays(denseDates(previous.start, previous.end).map(totalsOn)),
        daily,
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
        hourly: hourlyRows
          .map((row) => ({
            weekday: numberOrZero(row[0]),
            hour: numberOrZero(row[1]),
            count: numberOrZero(row[2]),
          }))
          .filter((cell) => cell.weekday >= 1 && cell.weekday <= 7 && cell.count > 0),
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
