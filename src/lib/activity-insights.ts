/**
 * 用户活动看板的派生指标 / Figures the activity dashboard derives from its payload.
 *
 * 只做计算与措辞，不涉及渲染。所有结论都带上人数，避免小样本下百分比误导。
 */

import type {
  AdminActivityCohort,
  AdminActivityHour,
  AdminActivityResponse,
} from './admin-user.service';

export const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

/** 时段热力图的列宽（小时）。 */
export const HOURS_PER_SLOT = 2;

const DAY_MS = 86_400_000;

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function weekdayLabel(date: string): string {
  return WEEKDAY_LABELS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
}

/** 占比，四舍五入到整数；分母为 0 时返回 0。 */
export function percentOf(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** 123 → 2 分 3 秒 */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total} 秒`;
  if (total < 3600) return `${Math.floor(total / 60)} 分 ${total % 60} 秒`;
  return `${Math.floor(total / 3600)} 小时 ${Math.floor((total % 3600) / 60)} 分`;
}

export function formatDayBucket(min: number, max: number | null): string {
  if (max === null) return `${min} 天及以上`;
  return min === max ? `${min} 天` : `${min}–${max} 天`;
}

export function formatSlot(slot: number): string {
  return `${slot * HOURS_PER_SLOT}–${(slot + 1) * HOURS_PER_SLOT} 点`;
}

/** 逐小时计数 → 周几（行）× 时段（列）矩阵。 */
export function buildHourlyGrid(hourly: AdminActivityHour[]): number[][] {
  const grid = WEEKDAY_LABELS.map(() => Array<number>(24 / HOURS_PER_SLOT).fill(0));
  for (const { weekday, hour, count } of hourly) {
    const row = grid[weekday - 1];
    const slot = Math.floor(hour / HOURS_PER_SLOT);
    if (row && row[slot] !== undefined) row[slot] += count;
  }
  return grid;
}

export function findBusiestSlot(
  hourly: AdminActivityHour[],
): { label: string; count: number } | null {
  let best: { label: string; count: number } | null = null;
  buildHourlyGrid(hourly).forEach((row, day) =>
    row.forEach((count, slot) => {
      if (count > (best?.count ?? 0)) {
        best = { label: `${WEEKDAY_LABELS[day]} ${formatSlot(slot)}`, count };
      }
    }),
  );
  return best;
}

/** 该周是否还没结束（或没被所选范围完整覆盖），其留存数还会上升。 */
export function isCohortWeekPartial(
  cohort: AdminActivityCohort,
  offset: number,
  rangeEnd: string,
  generatedAt: string,
): boolean {
  const weekEnd = addDays(cohort.week_start, offset * 7 + 6);
  return weekEnd > rangeEnd || weekEnd >= generatedAt.slice(0, 10);
}

/** 各周次的加权平均留存；只统计已经完整结束的周。 */
export function averageRetention(
  cohorts: AdminActivityCohort[],
  rangeEnd: string,
  generatedAt: string,
): Array<{ active: number; size: number } | null> {
  const weeks = Math.max(0, ...cohorts.map((cohort) => cohort.active.length));
  return Array.from({ length: weeks }, (_, offset) => {
    const complete = cohorts.filter(
      (cohort) =>
        offset < cohort.active.length &&
        !isCohortWeekPartial(cohort, offset, rangeEnd, generatedAt),
    );
    if (complete.length === 0) return null;
    return {
      active: complete.reduce((total, cohort) => total + cohort.active[offset], 0),
      size: complete.reduce((total, cohort) => total + cohort.size, 0),
    };
  });
}

export interface ActivityInsight {
  id: 'active' | 'lapsed' | 'retention' | 'one-day' | 'experiments' | 'busiest';
  text: string;
}

/** 把数字翻译成一句话结论，最多五条，按需要关注的程度排列。 */
export function buildActivityInsights(
  result: AdminActivityResponse,
  noun: string,
): ActivityInsight[] {
  const insights: ActivityInsight[] = [];
  const { summary, previous_summary: previous, audience, progress } = result;
  if (!summary) return insights;

  if (previous) {
    const change = summary.active_users - previous.active_users;
    const comparison =
      change === 0 ? '与上期相同' : `比上期${change > 0 ? '多' : '少'} ${Math.abs(change)} 人`;
    const newcomers = audience?.new_users ? `，其中 ${audience.new_users} 人是首次活跃` : '';
    insights.push({
      id: 'active',
      text: `活跃${noun} ${summary.active_users} 人，${comparison}${newcomers}。`,
    });
  }

  if (audience) {
    const previouslyActive = audience.retained_users + audience.lapsed_users;
    if (audience.lapsed_users > 0) {
      insights.push({
        id: 'lapsed',
        text: `上期活跃的 ${previouslyActive} 名${noun}中，${audience.lapsed_users} 人本期没有再来（${percentOf(audience.lapsed_users, previouslyActive)}%）。`,
      });
    } else if (previouslyActive > 0) {
      insights.push({
        id: 'lapsed',
        text: `上期活跃的 ${previouslyActive} 名${noun}本期都回来了。`,
      });
    }
  }

  const nextWeek = averageRetention(
    result.retention ?? [],
    result.range.end,
    result.generated_at,
  )[1];
  if (nextWeek) {
    insights.push({
      id: 'retention',
      text: `近 8 周首次活跃的 ${nextWeek.size} 名${noun}中，${nextWeek.active} 人在第二周回来（${percentOf(nextWeek.active, nextWeek.size)}%）。`,
    });
  }

  const oneDay = audience?.active_day_buckets.find((bucket) => bucket.max_days === 1);
  if (oneDay && result.range.days > 1 && percentOf(oneDay.users, summary.active_users) >= 50) {
    insights.push({
      id: 'one-day',
      text: `${oneDay.users} 人整个时间段只来过 1 天，占活跃${noun}的 ${percentOf(oneDay.users, summary.active_users)}%。`,
    });
  }

  if (progress && progress.experiment_users > 0) {
    insights.push({
      id: 'experiments',
      text: `${progress.experiment_users} 人进入过实验，${progress.completion_users} 人标记过实验完成。`,
    });
  }

  const busiest = findBusiestSlot(result.hourly ?? []);
  if (busiest) {
    insights.push({
      id: 'busiest',
      text: `活动最集中的时段是${busiest.label}，共 ${busiest.count} 次。`,
    });
  }

  return insights.slice(0, 5);
}
