import { useMemo, useState } from 'react';

import {
  InlineEmpty,
  Panel,
  SegmentedControl,
} from '@/feature/admin/components/activity/ActivityPrimitives';
import {
  HEAT_LEVELS,
  heatLevel,
  heatStyle,
} from '@/feature/admin/components/activity/heat-scale';
import {
  buildHourlyGrid,
  DEVICE_TYPE_LABELS,
  findBusiestSlot,
  formatSlot,
  HOURS_PER_SLOT,
  summarizeTimeOfDay,
  WEEKDAY_LABELS,
  weekdayLabel,
} from '@/lib/activity-insights';
import { formatEventName, formatPagePath } from '@/lib/activity-labels';
import type {
  AdminUserActivityRecentEventItem,
  AdminUserActivityResponse,
} from '@/lib/admin-user.service';
import { cn } from '@/utils/classNames';

const TIMELINE_PREVIEW_LIMIT = 12;

type TimelineFilter = 'all' | 'learning' | 'pageview';

const LEARNING_EVENT_NAMES = new Set([
  'experiment_opened',
  'experiment_completion_toggled',
  'quiz_started',
  'quiz_completed',
  'project_application_submitted',
  'research_project_created',
  'research_discussion_posted',
  'research_evidence_submitted',
  'research_task_completed',
]);

function formatClock(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function eventDateKey(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp.slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function describeEventAction(item: AdminUserActivityRecentEventItem): string {
  if (item.event === 'experiment_completion_toggled' && item.completed === false) {
    return '取消实验完成标记';
  }
  return formatEventName(item.event);
}

function describeEventTarget(item: AdminUserActivityRecentEventItem): string | null {
  if (item.event === 'quiz_completed' && item.quiz_percent !== null) {
    const scorePart = item.quiz_score !== null ? ` · ${item.quiz_score} 分` : '';
    return `得分 ${item.quiz_percent}%${scorePart}`;
  }
  if (item.experiment_title) return item.experiment_title;
  if (item.project_name) return item.project_name;
  if (item.path) return formatPagePath(item.path);
  return null;
}

export function LearnerHourlyPanel({
  hourly,
}: {
  hourly: AdminUserActivityResponse['hourly'];
}) {
  const grid = buildHourlyGrid(hourly);
  const max = Math.max(...grid.flat());
  const busiest = findBusiestSlot(hourly);
  const tod = summarizeTimeOfDay(hourly);
  const slots = grid[0].map((_, slot) => slot);

  return (
    <Panel
      title="活跃时段"
      description={
        busiest
          ? `北京时间，每格 ${HOURS_PER_SLOT} 小时。${busiest.label}最集中，共 ${busiest.count} 次活动。`
          : `北京时间，每格 ${HOURS_PER_SLOT} 小时。`
      }
    >
      {max === 0 ? (
        <InlineEmpty>暂无时段数据</InlineEmpty>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[26rem] table-fixed border-separate border-spacing-[2px] text-center text-xs tabular-nums sm:border-spacing-[3px]">
              <caption className="sr-only">按星期与时段统计的活动次数</caption>
              <thead className="text-clay-muted">
                <tr>
                  <th className="w-9">
                    <span className="sr-only">星期</span>
                  </th>
                  {slots.map((slot) => (
                    <th key={slot} scope="col" className="pb-1 font-medium">
                      <span aria-hidden="true">{slot * HOURS_PER_SLOT}</span>
                      <span className="sr-only">{formatSlot(slot)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.map((row, day) => (
                  <tr key={WEEKDAY_LABELS[day]}>
                    <th
                      scope="row"
                      className="text-left font-medium text-clay-body"
                    >
                      {WEEKDAY_LABELS[day]}
                    </th>
                    {row.map((count, slot) => (
                      <td
                        key={slot}
                        title={`${WEEKDAY_LABELS[day]} ${formatSlot(slot)}，${count} 次`}
                        className="h-8 rounded-md font-medium"
                        style={heatStyle(heatLevel(count, max))}
                      >
                        {count > 0 ? count : <span className="sr-only">0</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            aria-hidden="true"
            className="mt-3 flex items-center justify-end gap-1 text-xs text-clay-muted"
          >
            <span className="mr-1">少</span>
            {HEAT_LEVELS.map((level) => (
              <span
                key={level}
                className="h-3 w-4 rounded-sm"
                style={heatStyle(level)}
              />
            ))}
            <span className="ml-1">多</span>
          </div>

          {tod.total > 0 ? (
            <div className="mt-5 border-t border-clay-surface-strong pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-clay-muted">
                <span className="font-medium text-clay-ink">时段偏好</span>
                <span className="tabular-nums">
                  工作日 {tod.weekdayShare}% · 周末 {tod.weekendShare}%
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {tod.buckets.map((bucket) => (
                  <div
                    key={bucket.id}
                    className="rounded-xl bg-clay-surface-soft px-3 py-2.5"
                  >
                    <dt className="text-xs text-clay-muted">
                      {bucket.label}
                    </dt>
                    <dd className="mt-1 text-base font-semibold tabular-nums text-clay-ink">
                      {bucket.share}%
                    </dd>
                    <dd className="text-xs tabular-nums text-clay-muted">
                      {bucket.count} 次
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}

export function LearnerTimelinePanel({
  events,
}: {
  events: AdminUserActivityRecentEventItem[];
}) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'pageview') {
      return events.filter((item) => item.event === '$pageview');
    }
    if (filter === 'learning') {
      return events.filter((item) => LEARNING_EVENT_NAMES.has(item.event));
    }
    return events;
  }, [events, filter]);

  const visible = expanded ? filtered : filtered.slice(0, TIMELINE_PREVIEW_LIMIT);
  const grouped = useMemo(() => {
    const map = new Map<string, AdminUserActivityRecentEventItem[]>();
    for (const item of visible) {
      const key = eventDateKey(item.timestamp);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [visible]);

  return (
    <Panel
      title="最近行为轨迹"
      description="按时间倒序展示最近 50 条有效活动记录，支持按类型筛选。"
      action={
        <SegmentedControl
          quiet
          label="轨迹筛选"
          options={[
            { value: 'all', label: '全部' },
            { value: 'learning', label: '学习行为' },
            { value: 'pageview', label: '页面访问' },
          ]}
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setExpanded(false);
          }}
        />
      }
    >
      {filtered.length === 0 ? (
        <InlineEmpty>当前筛选条件下暂无行为记录</InlineEmpty>
      ) : (
        <>
          <div className="space-y-5">
            {grouped.map(([dateKey, items]) => (
              <div key={dateKey}>
                <h4 className="mb-2 text-xs font-semibold tabular-nums text-clay-muted">
                  {dateKey} {weekdayLabel(dateKey)}
                </h4>
                <ol className="divide-y divide-clay-surface-strong rounded-xl bg-clay-surface-soft px-3.5">
                  {items.map((item, idx) => {
                    const isLearning =
                      LEARNING_EVENT_NAMES.has(item.event) &&
                      !(item.event === 'experiment_completion_toggled' && item.completed === false);
                    const target = describeEventTarget(item);
                    return (
                      <li
                        key={`${item.timestamp}-${item.event}-${idx}`}
                        className="flex items-start gap-3 py-2.5 text-sm"
                      >
                        <span className="w-11 shrink-0 pt-0.5 text-xs tabular-nums text-clay-muted">
                          {formatClock(item.timestamp)}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                            isLearning ? 'bg-clay-teal' : 'bg-clay-muted/60',
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-medium text-clay-ink">
                              {describeEventAction(item)}
                            </span>
                            {target ? (
                              <span className="truncate rounded-md bg-white px-2 py-0.5 text-xs text-clay-body">
                                {target}
                              </span>
                            ) : null}
                          </div>
                          {item.device ? (
                            <span className="mt-0.5 block text-xs text-clay-muted">
                              {DEVICE_TYPE_LABELS[item.device]}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>

          {filtered.length > TIMELINE_PREVIEW_LIMIT ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((current) => !current)}
              className="mt-4 h-11 w-full rounded-xl border border-clay-surface-strong text-sm font-medium text-clay-ink transition-colors duration-150 hover:bg-clay-surface-soft focus-visible:outline-2 focus-visible:outline-clay-teal"
            >
              {expanded
                ? '收起部分记录'
                : `显示其余 ${filtered.length - TIMELINE_PREVIEW_LIMIT} 条记录`}
            </button>
          ) : null}
        </>
      )}
    </Panel>
  );
}
