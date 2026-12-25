import { Panel } from '@/feature/admin/components/activity/ActivityPrimitives';
import {
  HEAT_LEVELS,
  heatLevel,
  heatStyle,
} from '@/feature/admin/components/activity/heat-scale';
import {
  buildLearnerInsights,
  computeActivityStreaks,
} from '@/lib/activity-insights';
import type { AdminUserActivityResponse } from '@/lib/admin-user.service';
import { formatAxisDay } from '@/lib/chart-axis';

interface ConsistencyCell {
  key: string;
  label: string;
  count: number;
}

function buildConsistencyCells(
  daily: AdminUserActivityResponse['daily'],
): { cells: ConsistencyCell[]; groupedWeekly: boolean } {
  if (daily.length <= 90) {
    return {
      groupedWeekly: false,
      cells: daily.map((day) => ({
        key: day.date,
        label: `${day.date} · ${day.events} 次有效活动`,
        count: day.events,
      })),
    };
  }

  const cells: ConsistencyCell[] = [];
  for (let index = 0; index < daily.length; index += 7) {
    const slice = daily.slice(index, index + 7);
    const total = slice.reduce((sum, day) => sum + day.events, 0);
    const start = slice[0].date;
    const end = slice[slice.length - 1].date;
    cells.push({
      key: start,
      label: `${start} 至 ${end} · ${total} 次有效活动`,
      count: total,
    });
  }
  return { groupedWeekly: true, cells };
}

export function LearnerInsightsPanel({
  detail,
}: {
  detail: AdminUserActivityResponse;
}) {
  const insights = buildLearnerInsights(detail);
  const { longestStreak, currentStreak, peakDay } = computeActivityStreaks(
    detail.daily,
  );
  const { cells, groupedWeekly } = buildConsistencyCells(detail.daily);
  const maxCell = Math.max(1, ...cells.map((cell) => cell.count));

  return (
    <Panel title="本期行为画像">
      {insights.length > 0 ? (
        <ul className="-mt-2 divide-y divide-clay-surface-strong">
          {insights.map((insight) => (
            <li
              key={insight.id}
              className="py-3 text-[14px] leading-6 text-clay-body"
            >
              {insight.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-clay-muted">暂无足够数据生成行为画像。</p>
      )}

      {cells.length > 0 ? (
        <div className="mt-5 border-t border-clay-surface-strong pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-medium text-clay-ink">
              {groupedWeekly ? '每周活跃节奏' : '每日活跃节奏'}
            </h4>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs tabular-nums text-clay-muted">
              <span>最长连续 {longestStreak} 天</span>
              <span>末尾连续 {currentStreak} 天</span>
            </div>
          </div>

          <div
            role="list"
            aria-label={groupedWeekly ? '每周活跃节奏热力条' : '每日活跃节奏热力条'}
            className="mt-3 flex flex-wrap gap-1"
          >
            {cells.map((cell) => (
              <span
                key={cell.key}
                role="listitem"
                title={cell.label}
                aria-label={cell.label}
                className="h-3.5 w-3.5 rounded-[4px]"
                style={heatStyle(heatLevel(cell.count, maxCell))}
              />
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-clay-muted">
            <span className="tabular-nums">
              {peakDay
                ? `峰值 ${formatAxisDay(peakDay.date)}（${peakDay.events.toLocaleString('zh-CN')} 次）`
                : '本期暂无峰值'}
            </span>
            <span aria-hidden="true" className="inline-flex items-center gap-1">
              <span>少</span>
              {HEAT_LEVELS.map((level) => (
                <span
                  key={level}
                  className="h-2.5 w-2.5 rounded-[3px]"
                  style={heatStyle(level)}
                />
              ))}
              <span>多</span>
            </span>
          </div>
        </div>
      ) : null}
    </Panel>
  );
}
