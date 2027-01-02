import { ChevronDown } from "lucide-react";

import type { AdminActivityResponse } from "@/lib/admin-user.service";
import { formatDuration } from "@/lib/activity-insights";
import { DeltaText } from "./ActivityPrimitives";

type Cell = {
  label: string;
  value: number;
  previous?: number;
  format?: (value: number) => string;
  definition: string;
};

function buildCells(result: AdminActivityResponse, noun: string): Cell[] {
  const summary = result.summary!;
  const {
    previous_summary: previous,
    audience,
    sessions,
    previous_sessions: previousSessions,
    progress,
    previous_progress: previousProgress,
  } = result;
  const cells: Array<Cell | null> = [
    {
      label: `活跃${noun}`,
      value: summary.active_users,
      previous: previous?.active_users,
      definition: `至少有 1 次有效活动的已识别${noun}人数，按账号去重。`,
    },
    audience
      ? {
          label: "首次活跃",
          value: audience.new_users,
          previous: audience.previous_new_users,
          definition: `第一次有效活动就落在所选时间内的${noun}人数。注册时间不影响这个数字。`,
        }
      : null,
    audience
      ? {
          label: "人均活跃天数",
          value: audience.average_active_days,
          previous: audience.previous_average_active_days || undefined,
          format: (value) => `${value} 天`,
          definition: `活跃${noun}平均有几天留下过有效活动。`,
        }
      : null,
    sessions
      ? {
          label: "单次停留（中位数）",
          value: sessions.median_seconds,
          previous: previousSessions?.count ? previousSessions.median_seconds : undefined,
          format: formatDuration,
          definition: `一次连续使用从第一个到最后一个记录的时长，取全部 ${sessions.count} 次的中位数，个别挂机不会拉高它。`,
        }
      : null,
    {
      label: "有效活动",
      value: summary.meaningful_events,
      previous: previous?.meaningful_events,
      definition: `${noun}主动产生的活动总次数，不含自动采集、离开页面、性能上报、身份识别和属性设置。`,
    },
    {
      label: "页面访问",
      value: summary.pageviews,
      previous: previous?.pageviews,
      definition: `已识别${noun}打开页面的次数。`,
    },
    {
      label: "学习行为",
      value: summary.learning_actions,
      previous: previous?.learning_actions,
      definition: `进入实验、标记实验完成、完成测验，以及在虚拟课题组创建议题、提交申请、参与讨论、添加课题产出和完成任务的合计次数。`,
    },
    progress
      ? {
          label: "完成实验人数",
          value: progress.completion_users,
          previous: previousProgress?.completion_users,
          definition: `把至少一个实验标记为已完成的${noun}人数。`,
        }
      : null,
  ];
  return cells.filter((cell): cell is Cell => cell !== null);
}

export function OverviewStrip({ result, noun }: { result: AdminActivityResponse; noun: string }) {
  const cells = buildCells(result, noun);
  const previousRange = result.previous_summary?.range;

  return (
    <section
      aria-label="活动概览"
      className="overflow-hidden rounded-2xl border border-clay-surface-strong bg-white"
    >
      <dl className="grid grid-cols-2 gap-px bg-clay-surface-strong lg:grid-cols-4">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="bg-white px-4 py-4 sm:px-6 sm:py-5"
          >
            <dt className="text-sm text-clay-body">{cell.label}</dt>
            <dd className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-clay-ink sm:text-3xl">
              {cell.format ? cell.format(cell.value) : cell.value.toLocaleString("zh-CN")}
            </dd>
            <dd className="mt-1 min-h-5 leading-5">
              <DeltaText
                current={cell.value}
                previous={cell.previous}
              />
            </dd>
          </div>
        ))}
      </dl>
      <details className="group border-t border-clay-surface-strong bg-clay-surface-soft">
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 text-[13px] text-clay-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1 font-medium text-clay-body">
            指标说明
            <ChevronDown
              className="h-4 w-4 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </span>
          {previousRange ? (
            <span className="tabular-nums">
              对比区间 {previousRange.start} 至 {previousRange.end}
            </span>
          ) : null}
        </summary>
        <dl className="grid gap-x-10 gap-y-3 px-4 pb-5 pt-1 text-[13px] leading-5 sm:px-6 lg:grid-cols-2">
          {cells.map((cell) => (
            <div
              key={cell.label}
              className="flex flex-col gap-0.5"
            >
              <dt className="font-medium text-clay-ink">{cell.label}</dt>
              <dd className="text-clay-muted">{cell.definition}</dd>
            </div>
          ))}
        </dl>
        <p className="px-4 pb-5 text-[13px] leading-5 text-clay-muted sm:px-6">
          起止日期均计入。只统计已登录{noun}，未登录的访问不在其中。
        </p>
      </details>
    </section>
  );
}
