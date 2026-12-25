import { describe, expect, it } from 'vitest';

import {
  averageRetention,
  buildActivityInsights,
  buildLearnerActivityCsv,
  buildLearnerInsights,
  computeActivityStreaks,
  findBusiestSlot,
  formatDayBucket,
  formatDuration,
  percentOf,
  summarizeTimeOfDay,
  weekdayLabel,
} from './activity-insights';
import type { AdminActivityResponse, AdminUserActivityResponse } from './admin-user.service';

const base: AdminActivityResponse = {
  status: 'ok',
  segment: 'student',
  range: { start: '2026-11-26', end: '2026-12-25', days: 30 },
  generated_at: '2026-12-25T08:00:00.000Z',
  summary: { active_users: 50, meaningful_events: 1410, pageviews: 857, learning_actions: 417 },
  daily: [],
  top_pages: [],
  activity_breakdown: [],
  module_breakdown: [],
  top_users: [],
};
const previous = {
  range: { start: '2026-10-27', end: '2026-11-25', days: 30 },
  active_users: 29,
  meaningful_events: 1089,
  pageviews: 861,
  learning_actions: 158,
};
const audience = {
  new_users: 30,
  retained_users: 15,
  returning_users: 5,
  lapsed_users: 14,
  previous_new_users: 12,
  average_active_days: 2.1,
  previous_average_active_days: 3,
  active_day_buckets: [
    { min_days: 1, max_days: 1, users: 27 },
    { min_days: 2, max_days: null, users: 23 },
  ],
};

describe('activity insights', () => {
  it('states changes in people rather than bare percentages', () => {
    const insights = buildActivityInsights(
      { ...base, previous_summary: previous, audience },
      '学生'
    );

    expect(insights.map((insight) => insight.text)).toEqual([
      '活跃学生 50 人，比上期多 21 人，其中 30 人是首次活跃。',
      '上期活跃的 29 名学生中，14 人本期没有再来（48%）。',
      '27 人整个时间段只来过 1 天，占活跃学生的 54%。',
    ]);
  });

  it('says nothing it cannot support from the payload', () => {
    expect(buildActivityInsights(base, '学生')).toEqual([]);
    expect(buildActivityInsights({ ...base, summary: null }, '学生')).toEqual([]);
  });

  it('words a full return and a drop correctly', () => {
    const insights = buildActivityInsights(
      {
        ...base,
        previous_summary: { ...previous, active_users: 60 },
        audience: { ...audience, new_users: 0, lapsed_users: 0, active_day_buckets: [] },
      },
      '教师'
    );

    expect(insights.map((insight) => insight.text)).toEqual([
      '活跃教师 50 人，比上期少 10 人。',
      '上期活跃的 15 名教师本期都回来了。',
    ]);
  });

  it('keeps at most five insights', () => {
    const insights = buildActivityInsights(
      {
        ...base,
        previous_summary: previous,
        audience,
        progress: {
          experiment_users: 36,
          completion_users: 15,
          quiz_started_users: 8,
          quiz_completed_users: 7,
          average_quiz_percent: 98.6,
        },
        retention: [{ week_start: '2026-11-23', size: 11, active: [11, 1, 0, 0, 0] }],
        hourly: [{ weekday: 3, hour: 20, count: 9 }],
      },
      '学生'
    );

    expect(insights).toHaveLength(5);
    expect(insights[2].text).toBe('近 8 周首次活跃的 11 名学生中，1 人在第二周回来（9%）。');
  });

  it('weights retention by cohort size and skips weeks that are not over', () => {
    const cohorts = [
      { week_start: '2026-12-07', size: 6, active: [6, 3, 2] },
      { week_start: '2026-12-14', size: 12, active: [12, 9] },
    ];

    // 12/21 当周到 12/27 才结束。
    expect(averageRetention(cohorts, '2026-12-25', '2026-12-25T08:00:00.000Z')).toEqual([
      { active: 18, size: 18 },
      { active: 3, size: 6 },
      null,
    ]);
    // 当天恰好是周日时，这一周仍在累积。
    expect(averageRetention(cohorts, '2026-12-27', '2026-12-27T08:00:00.000Z')[2]).toBeNull();
    expect(averageRetention(cohorts, '2026-12-27', '2026-12-28T08:00:00.000Z')[2]).toEqual({
      active: 2,
      size: 6,
    });
    expect(averageRetention([], '2026-12-25', '2026-12-25T08:00:00.000Z')).toEqual([]);
  });

  it('finds the busiest two-hour slot', () => {
    expect(
      findBusiestSlot([
        { weekday: 1, hour: 9, count: 10 },
        { weekday: 7, hour: 22, count: 6 },
        { weekday: 7, hour: 23, count: 5 },
      ])
    ).toEqual({ label: '周日 22–24 点', count: 11 });
    expect(findBusiestSlot([])).toBeNull();
  });

  it('formats durations, day groups, weekdays and shares', () => {
    expect(formatDuration(45)).toBe('45 秒');
    expect(formatDuration(123)).toBe('2 分 3 秒');
    expect(formatDuration(3725)).toBe('1 小时 2 分');
    expect(formatDayBucket(1, 1)).toBe('1 天');
    expect(formatDayBucket(2, 3)).toBe('2–3 天');
    expect(formatDayBucket(8, null)).toBe('8 天及以上');
    expect(weekdayLabel('2026-12-25')).toBe('周五');
    expect(percentOf(1, 0)).toBe(0);
  });

  it('computes activity streaks and peak day', () => {
    expect(
      computeActivityStreaks([
        { date: '2026-08-01', events: 2 },
        { date: '2026-08-02', events: 5 },
        { date: '2026-08-03', events: 3 },
        { date: '2026-08-04', events: 0 },
        { date: '2026-08-05', events: 4 },
        { date: '2026-08-06', events: 1 },
      ]),
    ).toEqual({
      longestStreak: 3,
      currentStreak: 2,
      peakDay: { date: '2026-08-02', events: 5 },
    });
  });

  it('summarizes time-of-day buckets and weekday/weekend share', () => {
    const summary = summarizeTimeOfDay([
      { weekday: 1, hour: 9, count: 4 },
      { weekday: 3, hour: 15, count: 2 },
      { weekday: 5, hour: 21, count: 2 },
      { weekday: 7, hour: 1, count: 2 },
    ]);

    expect(summary.total).toBe(10);
    expect(summary.weekdayShare).toBe(80);
    expect(summary.weekendShare).toBe(20);
    expect(summary.buckets.map((b) => [b.id, b.count, b.share])).toEqual([
      ['morning', 4, 40],
      ['afternoon', 2, 20],
      ['evening', 2, 20],
      ['night', 2, 20],
    ]);
  });

  it('builds learner portrait insights and CSV export with BOM', () => {
    const learner: AdminUserActivityResponse = {
      status: 'ok',
      username: 'alice',
      display_name: '林晓光',
      user_type: 'student',
      range: { start: '2026-08-04', end: '2026-08-05', days: 2 },
      previous_range: { start: '2026-08-02', end: '2026-08-03', days: 2 },
      generated_at: '2026-08-05T08:00:00.000Z',
      last_activity: '2026-08-05T07:30:00.000Z',
      summary: {
        meaningful_events: 20,
        pageviews: 8,
        learning_actions: 12,
        active_days: 2,
        average_meaningful_events_per_active_day: 10,
        learning_action_rate: 60,
      },
      previous_summary: {
        meaningful_events: 10,
        pageviews: 5,
        learning_actions: 5,
        active_days: 1,
        average_meaningful_events_per_active_day: 10,
        learning_action_rate: 50,
      },
      daily: [
        { date: '2026-08-04', events: 8, pageviews: 3, learning_actions: 5 },
        { date: '2026-08-05', events: 12, pageviews: 5, learning_actions: 7 },
      ],
      previous_daily: [
        { date: '2026-08-02', events: 4, pageviews: 2, learning_actions: 2 },
        { date: '2026-08-03', events: 6, pageviews: 3, learning_actions: 3 },
      ],
      learning_progress: {
        experiments_opened: 2,
        experiments_completed: 1,
        quizzes_started: 1,
        quizzes_completed: 1,
        average_quiz_percent: 90,
        best_quiz_percent: 90,
        research_actions: 2,
      },
      devices: [{ device: 'desktop', sessions: 2, events: 20 }],
      top_pages: [],
      module_breakdown: [
        { module: 'module1', label: '实验内容', pageviews: 6, active_days: 2 },
        { module: 'module2', label: '偏振挑战', pageviews: 2, active_days: 1 },
      ],
      hourly: [{ weekday: 3, hour: 20, count: 10 }],
    };

    const insights = buildLearnerInsights(learner);
    expect(insights).toHaveLength(5);
    expect(insights[0].text).toContain('最长连续活跃 2 天');
    expect(insights[0].text).toContain('较上期增长 100%');
    expect(insights[3].text).toContain('最高 90%');
    expect(insights[4].text).toContain('主要使用电脑');

    const csv = buildLearnerActivityCsv(learner);
    expect(csv.startsWith('\uFEFF日期,有效活动,页面访问,学习行为,上期对应日日期,上期对应日有效活动')).toBe(true);
    expect(csv).toContain('2026-08-04,8,3,5,2026-08-02,4');
  });
});
