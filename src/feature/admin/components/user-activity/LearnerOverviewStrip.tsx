import { ChevronDown } from 'lucide-react';

import { DeltaText } from '@/feature/admin/components/activity/ActivityPrimitives';
import {
  computeActivityStreaks,
  formatDuration,
  percentOf,
} from '@/lib/activity-insights';
import type { AdminUserActivityResponse } from '@/lib/admin-user.service';
import { cn } from '@/utils/classNames';

type MetricCell = {
  label: string;
  value: number;
  previous?: number;
  format?: (value: number) => string;
  hint?: string;
  definition: string;
};

function formatOneDecimal(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 1 });
}

export function LearnerOverviewStrip({
  detail,
  compact = false,
}: {
  detail: AdminUserActivityResponse;
  compact?: boolean;
}) {
  const summary = detail.summary!;
  const previous = detail.previous_summary;
  const activeDays =
    summary.active_days ?? detail.daily.filter((day) => day.events > 0).length;
  const averagePerActiveDay =
    summary.average_meaningful_events_per_active_day ??
    (activeDays === 0 ? 0 : summary.meaningful_events / activeDays);
  const learningActionRate =
    summary.learning_action_rate ??
    (summary.meaningful_events === 0
      ? 0
      : (summary.learning_actions / summary.meaningful_events) * 100);
  const previousLearningActionRate =
    previous?.learning_action_rate ??
    (previous
      ? previous.meaningful_events === 0
        ? 0
        : (previous.learning_actions / previous.meaningful_events) * 100
      : undefined);

  const { longestStreak } = computeActivityStreaks(detail.daily);
  const hasSessions = Boolean(detail.sessions);

  const cells: MetricCell[] = [
    {
      label: '有效活动',
      value: summary.meaningful_events,
      previous: previous?.meaningful_events,
      definition: '该账号主动产生的活动总次数，不含自动采集、离开页面、性能上报、身份识别和属性设置。',
    },
    {
      label: '页面访问',
      value: summary.pageviews,
      previous: previous?.pageviews,
      definition: '该账号打开并记录的页面总次数。',
    },
    {
      label: '学习行为',
      value: summary.learning_actions,
      previous: previous?.learning_actions,
      definition: '进入实验、标记实验完成、完成测验，以及在虚拟课题组创建议题、提交申请、参与讨论、添加课题产出和完成任务的合计次数。',
    },
    {
      label: '活跃天数',
      value: activeDays,
      previous: previous?.active_days,
      format: (value) => `${value.toLocaleString('zh-CN')} 天`,
      hint: `覆盖 ${percentOf(activeDays, detail.range.days)}%${
        longestStreak >= 2 ? ` · 最长连续 ${longestStreak} 天` : ''
      }`,
      definition: '统计窗口内至少产生过 1 次有效活动的自然日数量。',
    },
    {
      label: '活跃日均活动',
      value: averagePerActiveDay,
      previous: previous?.average_meaningful_events_per_active_day,
      format: (value) => `${formatOneDecimal(value)} 次`,
      definition: '有效活动总次数除以活跃天数，反映单次学习日的投入密度。',
    },
    {
      label: '学习行为占比',
      value: learningActionRate,
      previous: previousLearningActionRate,
      format: (value) => `${formatOneDecimal(value)}%`,
      definition: '学习行为占全部有效活动的比例，用于区分主动操作与浏览查阅。',
    },
    ...(hasSessions && detail.sessions
      ? [
          {
            label: '使用会话',
            value: detail.sessions.count,
            previous: detail.previous_sessions?.count,
            format: (value: number) => `${value.toLocaleString('zh-CN')} 次`,
            hint:
              detail.sessions.total_seconds > 0
                ? `累计停留 ${formatDuration(detail.sessions.total_seconds)}`
                : undefined,
            definition: '该账号的连续使用次数；服务端事件不携带浏览器会话标识，不计入此项。',
          },
          {
            label: '单次停留（中位数）',
            value: detail.sessions.median_seconds,
            previous: detail.previous_sessions?.count
              ? detail.previous_sessions.median_seconds
              : undefined,
            format: formatDuration,
            definition: '每次连续使用从首条事件到末条事件的时长中位数，避免个别长时间挂机拉高均值。',
          },
        ]
      : []),
  ];

  return (
    <section
      aria-label="账号活动指标"
      className="overflow-hidden rounded-2xl border border-clay-surface-strong bg-white"
    >
      <dl
        className={cn(
          'grid grid-cols-2 gap-px bg-clay-surface-strong',
          compact
            ? 'sm:grid-cols-2'
            : hasSessions
              ? 'lg:grid-cols-4'
              : 'lg:grid-cols-3',
        )}
      >
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="bg-white px-4 py-4 sm:px-5 sm:py-5"
          >
            <dt className="text-sm text-clay-body">{cell.label}</dt>
            <dd className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-clay-ink sm:text-[1.75rem]">
              {cell.format
                ? cell.format(cell.value)
                : cell.value.toLocaleString('zh-CN')}
            </dd>
            <dd className="mt-1 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-0.5 leading-5">
              <DeltaText current={cell.value} previous={cell.previous} />
              {cell.hint ? (
                <span className="text-xs tabular-nums text-clay-muted">{cell.hint}</span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>

      <details className="group border-t border-clay-surface-strong bg-clay-surface-soft">
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 text-[13px] text-clay-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1 font-medium text-clay-body">
            指标说明
            <ChevronDown
              className="h-4 w-4 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </span>
          <span className="tabular-nums">
            对比区间 {detail.previous_range.start} 至 {detail.previous_range.end}
          </span>
        </summary>
        <dl className="grid gap-x-8 gap-y-3 px-4 pb-5 pt-1 text-[13px] leading-5 sm:grid-cols-2 sm:px-5">
          {cells.map((cell) => (
            <div key={cell.label} className="flex flex-col gap-0.5">
              <dt className="font-medium text-clay-ink">{cell.label}</dt>
              <dd className="text-clay-muted">{cell.definition}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
