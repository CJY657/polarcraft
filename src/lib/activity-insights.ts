/**
 * 用户活动看板的派生指标 / Figures the activity dashboard derives from its payload.
 *
 * 只做计算与措辞，不涉及渲染。所有结论都带上人数，避免小样本下百分比误导。
 */

import type {
  AdminActivityCohort,
  AdminActivityHour,
  AdminActivityResponse,
  AdminUserActivityResponse,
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

export interface ActivityStreakSummary {
  longestStreak: number;
  currentStreak: number;
  peakDay: { date: string; events: number } | null;
}

/** 计算区间内最长连续活跃天数、当前连续活跃天数与峰值日期。 */
export function computeActivityStreaks(
  daily: Array<{ date: string; events: number }>,
): ActivityStreakSummary {
  let longestStreak = 0;
  let running = 0;
  let peakDay: { date: string; events: number } | null = null;

  for (const day of daily) {
    if (day.events > 0) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
      if (!peakDay || day.events > peakDay.events) {
        peakDay = { date: day.date, events: day.events };
      }
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let index = daily.length - 1; index >= 0; index -= 1) {
    if (daily[index].events > 0) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  return { longestStreak, currentStreak, peakDay };
}

export interface TimeOfDayBucket {
  id: 'morning' | 'afternoon' | 'evening' | 'night';
  label: string;
  range: string;
  count: number;
  share: number;
}

export interface TimeOfDaySummary {
  buckets: TimeOfDayBucket[];
  weekdayShare: number;
  weekendShare: number;
  total: number;
}

/** 按上午 / 下午 / 晚间 / 深夜及工作日 / 周末汇总活跃时段分布。 */
export function summarizeTimeOfDay(hourly: AdminActivityHour[]): TimeOfDaySummary {
  const counts: Record<TimeOfDayBucket['id'], number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
    night: 0,
  };
  let weekdayCount = 0;
  let weekendCount = 0;

  for (const cell of hourly) {
    if (cell.count <= 0) continue;
    if (cell.hour >= 6 && cell.hour < 12) counts.morning += cell.count;
    else if (cell.hour >= 12 && cell.hour < 18) counts.afternoon += cell.count;
    else if (cell.hour >= 18 && cell.hour < 24) counts.evening += cell.count;
    else counts.night += cell.count;

    if (cell.weekday >= 1 && cell.weekday <= 5) weekdayCount += cell.count;
    else if (cell.weekday === 6 || cell.weekday === 7) weekendCount += cell.count;
  }

  const total = weekdayCount + weekendCount;
  const defs: Array<{ id: TimeOfDayBucket['id']; label: string; range: string }> = [
    { id: 'morning', label: '上午', range: '06–12 点' },
    { id: 'afternoon', label: '下午', range: '12–18 点' },
    { id: 'evening', label: '晚间', range: '18–24 点' },
    { id: 'night', label: '深夜', range: '00–06 点' },
  ];

  return {
    buckets: defs.map((def) => ({
      ...def,
      count: counts[def.id],
      share: percentOf(counts[def.id], total),
    })),
    weekdayShare: percentOf(weekdayCount, total),
    weekendShare: percentOf(weekendCount, total),
    total,
  };
}

export const DEVICE_TYPE_LABELS: Record<'desktop' | 'mobile' | 'tablet' | 'other', string> = {
  desktop: '电脑',
  mobile: '手机',
  tablet: '平板',
  other: '其他',
};

export interface LearnerInsight {
  id: 'engagement' | 'depth' | 'focus' | 'milestones' | 'rhythm';
  text: string;
}

/** 将单个账号的行为统计提炼为不超过 5 条简洁可读的中文画像结论。 */
export function buildLearnerInsights(detail: AdminUserActivityResponse): LearnerInsight[] {
  const summary = detail.summary;
  if (!summary || summary.meaningful_events === 0) return [];

  const insights: LearnerInsight[] = [];
  const activeDays =
    summary.active_days ?? detail.daily.filter((day) => day.events > 0).length;
  const { longestStreak } = computeActivityStreaks(detail.daily);
  const previous = detail.previous_summary;

  const deltaClause = (() => {
    if (!previous) return '';
    if (previous.meaningful_events === 0) {
      return `，较上期新增 ${summary.meaningful_events.toLocaleString('zh-CN')} 次`;
    }
    const diff = Math.round(
      ((summary.meaningful_events - previous.meaningful_events) /
        previous.meaningful_events) *
        100,
    );
    if (diff === 0) return '，与上期基本持平';
    return `，较上期${diff > 0 ? '增长' : '下降'} ${Math.abs(diff)}%`;
  })();

  const streakClause = longestStreak >= 2 ? `，最长连续活跃 ${longestStreak} 天` : '';
  insights.push({
    id: 'engagement',
    text: `在 ${detail.range.days} 天窗口内活跃 ${activeDays} 天（${percentOf(activeDays, detail.range.days)}%）${streakClause}${deltaClause}。`,
  });

  const learningRate =
    summary.learning_action_rate ??
    percentOf(summary.learning_actions, summary.meaningful_events);
  const roundedRate = Math.round(learningRate * 10) / 10;
  const depthNote =
    roundedRate >= 45
      ? '实操参与度高，主动操作占比突出。'
      : roundedRate >= 20
        ? '浏览与实操较为均衡。'
        : '以浏览查阅为主，可引导多参与实验与测验。';
  insights.push({
    id: 'depth',
    text: `学习行为占比 ${roundedRate.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}%（${summary.learning_actions} / ${summary.meaningful_events} 次），${depthNote}`,
  });

  const visitedModules = detail.module_breakdown.filter((entry) => entry.pageviews > 0);
  if (visitedModules.length > 0) {
    const totalModuleViews = visitedModules.reduce((sum, entry) => sum + entry.pageviews, 0);
    const topModule = [...visitedModules].sort((a, b) => b.pageviews - a.pageviews)[0];
    insights.push({
      id: 'focus',
      text: `覆盖 ${visitedModules.length} / ${detail.module_breakdown.length} 个核心模块，最常访问「${topModule.label}」（${percentOf(topModule.pageviews, totalModuleViews)}%，活跃 ${topModule.active_days} 天）。`,
    });
  }

  const progress = detail.learning_progress;
  if (progress) {
    const parts: string[] = [];
    if (progress.experiments_opened > 0 || progress.experiments_completed > 0) {
      parts.push(
        `进入 ${progress.experiments_opened} 个实验（完成 ${progress.experiments_completed} 个）`,
      );
    }
    if (progress.quizzes_completed > 0) {
      const scoreNote =
        progress.best_quiz_percent !== null ? `，最高 ${progress.best_quiz_percent}%` : '';
      parts.push(`完成 ${progress.quizzes_completed} 次测验${scoreNote}`);
    } else if (progress.quizzes_started > 0) {
      parts.push(`开始 ${progress.quizzes_started} 次测验但尚未提交`);
    }
    if (progress.research_actions > 0) {
      parts.push(`在虚拟课题组产生 ${progress.research_actions} 次协作记录`);
    }
    if (parts.length > 0) {
      insights.push({ id: 'milestones', text: `本期${parts.join('，')}。` });
    }
  }

  const busiest = findBusiestSlot(detail.hourly);
  const topDevice =
    detail.devices && detail.devices.length > 0
      ? [...detail.devices].sort((a, b) => b.sessions - a.sessions || b.events - a.events)[0]
      : null;
  if (busiest || topDevice) {
    const pieces: string[] = [];
    if (busiest) pieces.push(`最常在${busiest.label}活跃（${busiest.count} 次）`);
    if (topDevice) pieces.push(`主要使用${DEVICE_TYPE_LABELS[topDevice.device]}`);
    insights.push({ id: 'rhythm', text: `${pieces.join('，')}。` });
  }

  return insights.slice(0, 5);
}

function escapeCsvCell(value: string | number | null | undefined, guardFormula = false): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = guardFormula && /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** 导出单个用户的逐日活动记录 CSV（含 UTF-8 BOM 与公式注入转义）。 */
export function buildLearnerActivityCsv(detail: AdminUserActivityResponse): string {
  const headers = ['日期', '有效活动', '页面访问', '学习行为', '上期对应日日期', '上期对应日有效活动'];
  const previousDaily = detail.previous_daily ?? [];
  const rows = detail.daily.map((day, index) => {
    const prev = previousDaily[index];
    return [
      escapeCsvCell(day.date),
      escapeCsvCell(day.events),
      escapeCsvCell(day.pageviews),
      escapeCsvCell(day.learning_actions),
      escapeCsvCell(prev?.date ?? ''),
      escapeCsvCell(prev?.events ?? ''),
    ];
  });

  return `\uFEFF${[headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n')}`;
}
