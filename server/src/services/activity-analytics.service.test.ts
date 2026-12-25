import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/index.js', () => ({
  config: { posthog: { appHost: '', environmentId: '', personalApiKey: '', queryTimeoutMs: 15000 } },
}));

vi.mock('../utils/logger.js', () => ({
  logger: { error: vi.fn() },
}));

import { classifyModule, createActivityAnalytics } from './activity-analytics.service.js';
import type { HogQLRequest, PostHogReadPort } from './posthog-read.port.js';
import type { AdminUserPostHogPerson } from '../types/user.types.js';

const PERSON: AdminUserPostHogPerson = {
  id: '0',
  uuid: 'person-uuid',
  created_at: '2026-04-01T00:00:00.000Z',
  last_seen_at: '2026-05-14T12:00:00.000Z',
};

/** Answers each query by name with canned rows and records every request. */
function fakePort(
  rowsByName: Record<string, unknown[][]> = {},
  person: AdminUserPostHogPerson | null = PERSON
) {
  const requests: HogQLRequest[] = [];
  const port: PostHogReadPort = {
    async query(request) {
      requests.push(request);
      return rowsByName[request.name] ?? [];
    },
    async findPerson() {
      return person;
    },
  };
  return { analytics: createActivityAnalytics(port), requests };
}

/** Requests as reviewed in snapshots, with indentation stripped so layout changes don't churn them. */
function contract(requests: HogQLRequest[]) {
  return requests.map(({ name, query, values }) => ({
    name,
    values,
    query: query
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n'),
  }));
}

afterEach(() => {
  vi.useRealTimers();
});

// These pin the exact HogQL each read sends. The opt-in suite in
// activity-analytics.live.test.ts checks that the same queries run on PostHog.
describe('activity analytics query contract', () => {
  it('reads the 10-day summary for one account', async () => {
    const { analytics, requests } = fakePort();

    await analytics.getUserAnalytics('user-1');

    expect(contract(requests)).toMatchSnapshot();
  });

  it('reads the student dashboard and the window before it', async () => {
    const { analytics, requests } = fakePort();

    await analytics.getActivityDashboard('2026-07-07', '2026-07-09', 10);

    expect(contract(requests)).toMatchSnapshot();
  });

  it('lists every user of the other segments when no user limit is set', async () => {
    const topUsers = async (segment: 'all' | 'teacher') => {
      const { analytics, requests } = fakePort();
      await analytics.getActivityDashboard('2026-07-08', '2026-07-09', null, segment);
      return contract(requests.filter((request) => request.name === 'admin user activity top users'));
    };

    expect({ all: await topUsers('all'), teacher: await topUsers('teacher') }).toMatchSnapshot();
  });

  it('reads the public snapshot without usernames', async () => {
    const { analytics, requests } = fakePort();

    await analytics.getPublicActivitySnapshot('2026-07-08', '2026-07-09');

    expect(contract(requests)).toMatchSnapshot();
    expect(requests.some((request) => request.query.includes('username'))).toBe(false);
  });

  it('reads one learner across the range and the window before it', async () => {
    const { analytics, requests } = fakePort();

    await analytics.getLearnerActivityDetail('user-1', '2026-07-08', '2026-07-09');

    expect(contract(requests)).toMatchSnapshot();
  });

  it('sends caller-supplied ids only as values, never inside the query', async () => {
    const hostileId = "o'brien' OR 1=1 --";
    const { analytics, requests } = fakePort();

    await analytics.getUserAnalytics(hostileId);
    await analytics.getLearnerActivityDetail(hostileId, '2026-07-08', '2026-07-09');

    expect(requests).toHaveLength(10);
    for (const request of requests) {
      expect(request.values?.user_id).toBe(hostileId);
      expect(request.query).not.toContain('brien');
    }
  });
});

describe('meaningful events', () => {
  it('never count what the PostHog SDK sends by itself', async () => {
    const { analytics, requests } = fakePort();

    await analytics.getActivityDashboard('2026-07-07', '2026-07-09', 10);
    await analytics.getPublicActivitySnapshot('2026-07-07', '2026-07-09');

    for (const request of requests) {
      expect(request.query).toContain("'$web_vitals', '$rageclick'");
    }
  });
});

describe('learning actions', () => {
  it('count finished quizzes and completed experiments, but not un-marking one', async () => {
    const { analytics, requests } = fakePort();

    await analytics.getUserAnalytics('user-1');
    await analytics.getActivityDashboard('2026-07-07', '2026-07-09', 10);
    await analytics.getPublicActivitySnapshot('2026-07-07', '2026-07-09');
    await analytics.getLearnerActivityDetail('user-1', '2026-07-07', '2026-07-09');

    const counting = requests.filter(
      (request) =>
        request.name !== 'admin learner detail progress' &&
        request.query.includes('research_task_completed')
    );
    expect(counting).toHaveLength(7);
    for (const request of counting) {
      expect(request.query).toMatch(
        /\(event IN \('experiment_opened', 'quiz_completed', [^)]*\) OR \(event = 'experiment_completion_toggled' AND properties\.completed = true\)\)/
      );
    }
    const progressQuery = requests.find(
      (request) => request.name === 'admin learner detail progress'
    );
    expect(progressQuery?.query).toContain(
      "event = 'experiment_completion_toggled' AND properties.completed = true"
    );
  });
});

describe('activity analytics without PostHog', () => {
  it('reports every read as disabled', async () => {
    const analytics = createActivityAnalytics(null);

    await expect(analytics.getUserAnalytics('user-1')).resolves.toEqual({
      status: 'disabled',
      person: null,
      summary: null,
    });
    await expect(analytics.getActivityDashboard('2026-06-10', '2026-07-09', 10)).resolves.toEqual({
      status: 'disabled',
      segment: 'student',
      range: { start: '2026-06-10', end: '2026-07-09', days: 30 },
      generated_at: expect.any(String),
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
    });
    await expect(analytics.getPublicActivitySnapshot('2026-07-03', '2026-07-09')).resolves.toEqual({
      status: 'disabled',
      range: { start: '2026-07-03', end: '2026-07-09', days: 7 },
      generated_at: expect.any(String),
      summary: null,
      daily: [],
      top_pages: [],
      learners: [],
    });
    await expect(analytics.getLearnerActivityDetail('user-1', '2026-07-08', '2026-07-09')).resolves.toEqual({
      status: 'disabled',
      range: { start: '2026-07-08', end: '2026-07-09', days: 2 },
      previous_range: { start: '2026-07-06', end: '2026-07-07', days: 2 },
      generated_at: expect.any(String),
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
    });
  });
});

describe('activity analytics: user summary', () => {
  it('reports an account PostHog does not know as not found, without querying', async () => {
    const { analytics, requests } = fakePort({}, null);

    await expect(analytics.getUserAnalytics('user-1')).resolves.toEqual({
      status: 'not_found',
      person: null,
      summary: null,
    });
    expect(requests).toEqual([]);
  });

  it('fills the 10 calendar days ending today', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-14T15:00:00Z'));
    const { analytics } = fakePort({
      'admin user analytics summary': [
        ['2026-05-13', '2026-05-13T09:00:00.000Z', 12, 3, 2],
        ['2026-05-14', '2026-05-14T12:00:00.000Z', 30, 8, 5],
      ],
    });

    await expect(analytics.getUserAnalytics('user-1')).resolves.toEqual({
      status: 'ok',
      person: PERSON,
      summary: {
        window_days: 10,
        last_activity: '2026-05-14T12:00:00.000Z',
        meaningful_events: 42,
        pageviews: 11,
        learning_actions: 7,
        daily: [
          { date: '2026-05-05', events: 0 },
          { date: '2026-05-06', events: 0 },
          { date: '2026-05-07', events: 0 },
          { date: '2026-05-08', events: 0 },
          { date: '2026-05-09', events: 0 },
          { date: '2026-05-10', events: 0 },
          { date: '2026-05-11', events: 0 },
          { date: '2026-05-12', events: 0 },
          { date: '2026-05-13', events: 12 },
          { date: '2026-05-14', events: 30 },
        ],
      },
    });
  });

  it('has no last activity when the window is empty', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-14T15:00:00Z'));
    const { analytics } = fakePort();

    const { summary } = await analytics.getUserAnalytics('user-1');

    expect(summary?.last_activity).toBeNull();
    expect(summary?.meaningful_events).toBe(0);
    expect(summary?.daily.map((day) => day.date)).toEqual(
      Array.from({ length: 10 }, (_, index) => `2026-05-${String(5 + index).padStart(2, '0')}`)
    );
  });

  it('ends the window on PostHog’s day when it runs ahead of the server clock', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-14T20:00:00Z'));
    const { analytics } = fakePort({
      'admin user analytics summary': [['2026-05-15', '2026-05-15T02:00:00.000Z', 4, 1, 0]],
    });

    const { summary } = await analytics.getUserAnalytics('user-1');

    expect(summary?.daily).toHaveLength(10);
    expect(summary?.daily.at(0)).toEqual({ date: '2026-05-06', events: 0 });
    expect(summary?.daily.at(-1)).toEqual({ date: '2026-05-15', events: 4 });
  });
});

describe('activity analytics: dashboard', () => {
  it('assembles the dashboard from each query’s rows', async () => {
    const { analytics } = fakePort({
      'admin user activity comparison': [
        ['current', 3, 18, 8, 10, 2, 1, 2, 1, 86.666],
        ['previous', 2, 11, 6, 5, 1, 0, 0, 0, null],
      ],
      'admin user activity daily': [
        ['2026-07-05', 2, 11, 6, 5],
        ['2026-07-08', 2, 9, 5, 4],
        ['2026-07-09', 3, 9, 3, 6],
      ],
      'admin user activity audience': [
        // new this window
        ['user-1', 'alice', 'student', '2026-07-08', 2, 0, 0, '2026-07-09T12:00:00.000Z', ['2026-07-06']],
        // active in both windows
        ['user-2', null, 'student', '2026-06-30', 1, 1, 4, null, ['2026-07-06', '2026-06-29']],
        // came back after skipping the previous window
        ['legacy-user', 'legacy', null, '2026-05-01', 3, 0, 0, '2026-07-08T08:00:00.000Z', ['2026-07-06']],
        // only in the previous window
        ['user-4', 'dave', 'student', '2026-07-04', 0, 2, 7, '2026-07-05T08:00:00.000Z', ['2026-06-29']],
        // long gone
        ['user-5', 'erin', 'student', '2026-04-01', 0, 0, 0, '2026-04-02T08:00:00.000Z', []],
      ],
      'admin user activity sessions': [['current', 4, 95.5]],
      'admin user activity devices': [
        ['Desktop', 3, 2],
        ['Watch', 1, 1],
      ],
      'admin user activity hourly': [
        [3, 20, 6],
        [0, 1, 4],
      ],
      'admin user activity top experiments': [
        ['exp-1', '冰洲石实验', 5, 2, 1],
        ['exp-2', '', 1, 1, 0],
      ],
      'admin user activity top pages': [
        ['https://polariscope.fun/courses?unit=1', 5, 2],
        ['/projects/1', 3, 2],
      ],
      'admin user activity breakdown': [
        ['experiment_opened', 6, 3],
        ['project_application_submitted', 4, 2],
      ],
      'admin user activity top users': [
        ['user-1', 'alice', 'student', 9, 4, 5, '2026-07-09T12:00:00.000Z', 2],
        ['user-2', null, 'student', 6, 3, 3, null, 1],
        ['legacy-user', 'legacy', null, 4, 2, 1, '2026-07-08T08:00:00.000Z', 3],
      ],
      'admin user activity module usage': [
        ['/courses', 'user-1', 'alice', 3],
        ['https://polariscope.fun/courses/optics?step=2', 'user-1', 'alice', 2],
        ['/lab/projects/1#discussion', 'user-2', null, 4],
        ['/projects/1', 'user-2', null, 3],
      ],
    });

    await expect(analytics.getActivityDashboard('2026-07-07', '2026-07-09', 10)).resolves.toEqual({
      status: 'ok',
      segment: 'student',
      range: { start: '2026-07-07', end: '2026-07-09', days: 3 },
      generated_at: expect.any(String),
      summary: { active_users: 3, meaningful_events: 18, pageviews: 8, learning_actions: 10 },
      previous_summary: {
        range: { start: '2026-07-04', end: '2026-07-06', days: 3 },
        active_users: 2,
        meaningful_events: 11,
        pageviews: 6,
        learning_actions: 5,
      },
      daily: [
        { date: '2026-07-07', active_users: 0, events: 0, pageviews: 0, learning_actions: 0 },
        { date: '2026-07-08', active_users: 2, events: 9, pageviews: 5, learning_actions: 4 },
        { date: '2026-07-09', active_users: 3, events: 9, pageviews: 3, learning_actions: 6 },
      ],
      previous_daily: [
        { date: '2026-07-04', active_users: 0, events: 0, pageviews: 0, learning_actions: 0 },
        { date: '2026-07-05', active_users: 2, events: 11, pageviews: 6, learning_actions: 5 },
        { date: '2026-07-06', active_users: 0, events: 0, pageviews: 0, learning_actions: 0 },
      ],
      audience: {
        new_users: 1,
        retained_users: 1,
        returning_users: 1,
        lapsed_users: 1,
        previous_new_users: 1,
        average_active_days: 2,
        previous_average_active_days: 1.5,
        active_day_buckets: [
          { min_days: 1, max_days: 1, users: 1 },
          { min_days: 2, max_days: 2, users: 1 },
          { min_days: 3, max_days: null, users: 1 },
        ],
      },
      sessions: { count: 4, median_seconds: 96 },
      previous_sessions: { count: 0, median_seconds: 0 },
      progress: {
        experiment_users: 2,
        completion_users: 1,
        quiz_started_users: 2,
        quiz_completed_users: 1,
        average_quiz_percent: 86.7,
      },
      previous_progress: {
        experiment_users: 1,
        completion_users: 0,
        quiz_started_users: 0,
        quiz_completed_users: 0,
        average_quiz_percent: null,
      },
      // user-2 started the week before the range; nobody can be "week 1" of the
      // newest cohort yet, so that cohort stops at its own week.
      retention: [
        { week_start: '2026-06-29', size: 2, active: [2, 1] },
        { week_start: '2026-07-06', size: 1, active: [1] },
      ],
      hourly: [{ weekday: 3, hour: 20, count: 6 }],
      devices: [
        { device: 'desktop', sessions: 3, unique_users: 2 },
        { device: 'other', sessions: 1, unique_users: 1 },
      ],
      top_experiments: [
        { experiment_id: 'exp-1', title: '冰洲石实验', opens: 5, unique_users: 2, completed_users: 1 },
        { experiment_id: 'exp-2', title: null, opens: 1, unique_users: 1, completed_users: 0 },
      ],
      top_pages: [
        { path: '/courses', pageviews: 5, unique_users: 2 },
        { path: '/projects/1', pageviews: 3, unique_users: 2 },
      ],
      activity_breakdown: [
        { event: 'experiment_opened', count: 6, unique_users: 3 },
        { event: 'project_application_submitted', count: 4, unique_users: 2 },
      ],
      module_breakdown: [
        {
          module: 'module1',
          label: '实验内容',
          pageviews: 5,
          unique_users: 1,
          users: [{ user_id: 'user-1', username: 'alice', pageviews: 5 }],
        },
        {
          module: 'module6',
          label: '虚拟课题',
          pageviews: 4,
          unique_users: 1,
          users: [{ user_id: 'user-2', username: 'user-2', pageviews: 4 }],
        },
        {
          module: 'other',
          label: '其他页面',
          pageviews: 3,
          unique_users: 1,
          users: [{ user_id: 'user-2', username: 'user-2', pageviews: 3 }],
        },
      ],
      top_users: [
        {
          user_id: 'user-1',
          username: 'alice',
          display_name: 'alice',
          user_type: 'student',
          events: 9,
          pageviews: 4,
          learning_actions: 5,
          active_days: 2,
          last_activity: '2026-07-09T12:00:00.000Z',
        },
        {
          user_id: 'user-2',
          username: 'user-2',
          display_name: 'user-2',
          user_type: 'student',
          events: 6,
          pageviews: 3,
          learning_actions: 3,
          active_days: 1,
          last_activity: null,
        },
        {
          user_id: 'legacy-user',
          username: 'legacy',
          display_name: 'legacy',
          user_type: null,
          events: 4,
          pageviews: 2,
          learning_actions: 1,
          active_days: 3,
          last_activity: '2026-07-08T08:00:00.000Z',
        },
      ],
      lapsed_users: [
        {
          user_id: 'user-4',
          username: 'dave',
          display_name: 'dave',
          user_type: 'student',
          previous_events: 7,
          last_activity: '2026-07-05T08:00:00.000Z',
        },
      ],
    });
  });

  it('caps the lapsed list, most active first, but counts everyone', async () => {
    const { analytics } = fakePort({
      'admin user activity audience': Array.from({ length: 25 }, (_, index) => [
        `user-${index}`, null, 'student', '2026-07-04', 0, 1, index, null, [],
      ]),
    });

    const { audience, lapsed_users } = await analytics.getActivityDashboard('2026-07-07', '2026-07-09', 10);

    expect(audience?.lapsed_users).toBe(25);
    expect(lapsed_users).toHaveLength(20);
    expect(lapsed_users[0].previous_events).toBe(24);
  });

  it.each([
    [1, [[1, null]]],
    [7, [[1, 1], [2, 2], [3, 4], [5, null]]],
    [30, [[1, 1], [2, 3], [4, 7], [8, null]]],
    [90, [[1, 1], [2, 5], [6, 15], [16, null]]],
  ])('groups active days to fit a %i-day range', async (days, expected) => {
    const { analytics } = fakePort();
    const end = '2026-07-09';
    const start = new Date(Date.parse(`${end}T00:00:00Z`) - (days - 1) * 86_400_000)
      .toISOString()
      .slice(0, 10);

    const { audience } = await analytics.getActivityDashboard(start, end, 10);

    expect(audience?.active_day_buckets.map((bucket) => [bucket.min_days, bucket.max_days])).toEqual(expected);
  });
});

describe('activity analytics: public snapshot', () => {
  it('derives the summary from the full learner list', async () => {
    const { analytics } = fakePort({
      'public activity daily': [['2026-07-09', 2, 6, 3]],
      'public activity top pages': [
        ['https://polariscope.app/experiments', 7],
        ['/demos', 4],
      ],
      'public activity learners': [
        ['user-1', 12, 7, 4],
        ['user-2', 5, 3, 1],
        ['', 9, 9, 9],
      ],
    });

    await expect(analytics.getPublicActivitySnapshot('2026-07-08', '2026-07-09')).resolves.toEqual({
      status: 'ok',
      range: { start: '2026-07-08', end: '2026-07-09', days: 2 },
      generated_at: expect.any(String),
      summary: { active_learners: 2, pageviews: 10, learning_actions: 5 },
      daily: [
        { date: '2026-07-08', active_learners: 0, pageviews: 0, learning_actions: 0 },
        { date: '2026-07-09', active_learners: 2, pageviews: 6, learning_actions: 3 },
      ],
      top_pages: [
        { path: '/experiments', pageviews: 7 },
        { path: '/demos', pageviews: 4 },
      ],
      learners: [
        { user_id: 'user-1', events: 12, pageviews: 7, learning_actions: 4 },
        { user_id: 'user-2', events: 5, pageviews: 3, learning_actions: 1 },
      ],
    });
  });
});

describe('activity analytics: learner detail', () => {
  it('sums each day’s pages into totals, modules and deltas, with a China-local heatmap', async () => {
    const { analytics } = fakePort({
      'admin learner detail daily': [
        ['2026-07-07', '/experiments/calcite', '2026-07-07T10:00:00.000Z', 4, 2, 1],
        ['2026-07-09', 'https://polariscope.fun/experiments/calcite?lesson=1', '2026-07-09T09:00:00.000Z', 5, 3, 2],
        ['2026-07-09', '/lab/explore?tab=mine', '2026-07-09T11:30:00.000Z', 3, 2, 0],
        ['2026-07-09', '', '2026-07-09T08:00:00.000Z', 1, 0, 0],
      ],
      'admin learner detail pages': [
        ['https://polariscope.fun/experiments/calcite?lesson=1', 3],
        ['/lab/explore', 2],
      ],
      'admin learner detail hourly': [
        [4, 20, 6],
        [5, 9, 3],
        [0, 1, 4],
      ],
      'admin learner detail sessions': [
        ['current', 2, 180.4, 420.2],
        ['previous', 1, 90.2, 90.2],
      ],
      'admin learner detail devices': [
        ['Desktop', 2, 7],
        ['Watch', 0, 2],
      ],
      'admin learner detail breakdown': [
        ['$pageview', 5, '2026-07-09T11:30:00.000Z'],
        ['experiment_opened', 2, '2026-07-09T09:00:00.000Z'],
      ],
      'admin learner detail progress': [
        [2, 1, 1, 1, 86.666, 92.444, 3],
      ],
      'admin learner detail experiments': [
        ['exp-1', '冰洲石双折射', 3, 1, '2026-07-09T09:00:00.000Z'],
        ['exp-2', '', 1, 0, '2026-07-09T08:00:00.000Z'],
      ],
      'admin learner detail recent events': [
        [
          '2026-07-09T11:30:00.000Z',
          'experiment_completion_toggled',
          'https://polariscope.fun/experiments/exp-1?tab=1',
          'exp-1',
          '冰洲石双折射',
          null,
          null,
          '',
          '',
          '',
          'Desktop',
          'false',
        ],
        [
          '2026-07-09T10:00:00.000Z',
          'quiz_completed',
          '/quiz',
          '',
          '',
          18,
          90.123,
          'master',
          '',
          '',
          '',
          '',
        ],
      ],
    });

    await expect(analytics.getLearnerActivityDetail('user-1', '2026-07-08', '2026-07-09')).resolves.toEqual({
      status: 'ok',
      range: { start: '2026-07-08', end: '2026-07-09', days: 2 },
      previous_range: { start: '2026-07-06', end: '2026-07-07', days: 2 },
      generated_at: expect.any(String),
      last_activity: '2026-07-09T11:30:00.000Z',
      summary: {
        meaningful_events: 9,
        pageviews: 5,
        learning_actions: 2,
        active_days: 1,
        average_meaningful_events_per_active_day: 9,
        learning_action_rate: 22.2,
      },
      previous_summary: {
        meaningful_events: 4,
        pageviews: 2,
        learning_actions: 1,
        active_days: 1,
        average_meaningful_events_per_active_day: 4,
        learning_action_rate: 25,
      },
      daily: [
        { date: '2026-07-08', events: 0, pageviews: 0, learning_actions: 0 },
        { date: '2026-07-09', events: 9, pageviews: 5, learning_actions: 2 },
      ],
      previous_daily: [
        { date: '2026-07-06', events: 0, pageviews: 0, learning_actions: 0 },
        { date: '2026-07-07', events: 4, pageviews: 2, learning_actions: 1 },
      ],
      sessions: { count: 2, median_seconds: 180, total_seconds: 420 },
      previous_sessions: { count: 1, median_seconds: 90, total_seconds: 90 },
      learning_progress: {
        experiments_opened: 2,
        experiments_completed: 1,
        quizzes_started: 1,
        quizzes_completed: 1,
        average_quiz_percent: 86.7,
        best_quiz_percent: 92.4,
        research_actions: 3,
      },
      devices: [
        { device: 'desktop', sessions: 2, events: 7 },
        { device: 'other', sessions: 0, events: 2 },
      ],
      experiments: [
        {
          experiment_id: 'exp-1',
          title: '冰洲石双折射',
          opens: 3,
          completed: true,
          last_interacted_at: '2026-07-09T09:00:00.000Z',
        },
        {
          experiment_id: 'exp-2',
          title: null,
          opens: 1,
          completed: false,
          last_interacted_at: '2026-07-09T08:00:00.000Z',
        },
      ],
      activity_breakdown: [
        { event: '$pageview', count: 5, last_at: '2026-07-09T11:30:00.000Z' },
        { event: 'experiment_opened', count: 2, last_at: '2026-07-09T09:00:00.000Z' },
      ],
      recent_events: [
        {
          timestamp: '2026-07-09T11:30:00.000Z',
          event: 'experiment_completion_toggled',
          path: '/experiments/exp-1',
          experiment_id: 'exp-1',
          experiment_title: '冰洲石双折射',
          quiz_score: null,
          quiz_percent: null,
          quiz_tier: null,
          project_id: null,
          project_name: null,
          device: 'desktop',
          completed: false,
        },
        {
          timestamp: '2026-07-09T10:00:00.000Z',
          event: 'quiz_completed',
          path: '/quiz',
          experiment_id: null,
          experiment_title: null,
          quiz_score: 18,
          quiz_percent: 90.1,
          quiz_tier: 'master',
          project_id: null,
          project_name: null,
          device: null,
          completed: null,
        },
      ],
      top_pages: [
        { path: '/experiments/calcite', pageviews: 3 },
        { path: '/lab/explore', pageviews: 2 },
      ],
      // The previous window's experiment views stay out of the current split.
      module_breakdown: [
        { module: 'module1', label: '实验内容', pageviews: 3, active_days: 1 },
        { module: 'module2', label: '偏振挑战', pageviews: 0, active_days: 0 },
        { module: 'module3', label: '理论模拟', pageviews: 0, active_days: 0 },
        { module: 'module4', label: '游戏挑战', pageviews: 0, active_days: 0 },
        { module: 'module5', label: '成果展示', pageviews: 0, active_days: 0 },
        { module: 'module6', label: '虚拟课题', pageviews: 2, active_days: 1 },
      ],
      // weekday 0 is outside the 1-7 range PostHog reports, so it is dropped
      hourly: [
        { weekday: 4, hour: 20, count: 6 },
        { weekday: 5, hour: 9, count: 3 },
      ],
    });
  });

  it('returns null quiz scores when no quizzes were completed even if maxIf emits 0', async () => {
    const { analytics } = fakePort({
      'admin learner detail progress': [[1, 0, 2, 0, null, 0, 0]],
    });

    const detail = await analytics.getLearnerActivityDetail('user-1', '2026-07-08', '2026-07-09');

    expect(detail.learning_progress).toEqual({
      experiments_opened: 1,
      experiments_completed: 0,
      quizzes_started: 2,
      quizzes_completed: 0,
      average_quiz_percent: null,
      best_quiz_percent: null,
      research_actions: 0,
    });
  });

  it('has no last activity when the range is empty, even if the window before it is not', async () => {
    const { analytics } = fakePort({
      'admin learner detail daily': [
        ['2026-07-07', '/demos', '2026-07-07T10:00:00.000Z', 4, 2, 1],
      ],
    });

    const detail = await analytics.getLearnerActivityDetail('user-1', '2026-07-08', '2026-07-09');

    expect(detail.last_activity).toBeNull();
    expect(detail.summary).toMatchObject({ meaningful_events: 0, active_days: 0, learning_action_rate: 0 });
    expect(detail.previous_summary).toMatchObject({ meaningful_events: 4 });
  });
});

describe('classifyModule', () => {
  it.each([
    ['/experiments', 'module1'],
    ['/courses/optics?step=2', 'module1'],
    ['https://polariscope.fun/quiz/1#q3', 'module2'],
    ['/demos?unit=1', 'module3'],
    ['/games', 'module4'],
    ['/gallery/works', 'module5'],
    ['/lab/projects/1', 'module6'],
    ['/experimental', 'other'],
    ['/', 'other'],
    ['', 'other'],
  ])('puts %s in %s', (page, module) => {
    expect(classifyModule(page).module).toBe(module);
  });
});
