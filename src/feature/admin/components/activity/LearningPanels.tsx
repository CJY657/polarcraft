import type { AdminActivityExperiment, AdminActivityProgress } from "@/lib/admin-user.service";
import { percentOf } from "@/lib/activity-insights";
import { DeltaText, InlineEmpty, MeterRow, Panel } from "./ActivityPrimitives";

export function ProgressPanel({
  progress,
  previous,
  activeUsers,
  noun,
}: {
  progress: AdminActivityProgress;
  previous: AdminActivityProgress | null | undefined;
  activeUsers: number;
  noun: string;
}) {
  const steps = [
    {
      label: "进入实验",
      users: progress.experiment_users,
      previous: previous?.experiment_users,
    },
    {
      label: "标记实验完成",
      users: progress.completion_users,
      previous: previous?.completion_users,
    },
    {
      label: "开始测验",
      users: progress.quiz_started_users,
      previous: previous?.quiz_started_users,
    },
    {
      label: "完成测验",
      users: progress.quiz_completed_users,
      previous: previous?.quiz_completed_users,
    },
  ];

  return (
    <Panel
      title="学习进展"
      description={`走到每一步的${noun}人数，条长是占活跃${noun}的比例。`}
    >
      <div className="space-y-5">
        {steps.map((step) => (
          <MeterRow
            key={step.label}
            label={step.label}
            value={`${step.users} 人 / ${percentOf(step.users, activeUsers)}%`}
            ratio={activeUsers > 0 ? step.users / activeUsers : 0}
            note={
              <DeltaText
                current={step.users}
                previous={step.previous}
              />
            }
          />
        ))}
      </div>
      <p className="mt-5 flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-clay-surface-soft px-4 py-3 text-sm text-clay-body">
        <span>测验平均得分</span>
        {progress.average_quiz_percent === null ? (
          <span className="text-clay-muted">本期没有完成的测验</span>
        ) : (
          <span className="text-lg font-semibold tabular-nums text-clay-ink">
            {progress.average_quiz_percent}%
          </span>
        )}
      </p>
    </Panel>
  );
}

export function ExperimentsPanel({
  experiments,
  noun,
}: {
  experiments: AdminActivityExperiment[];
  noun: string;
}) {
  const max = Math.max(
    1,
    ...experiments.flatMap((item) => [item.unique_users, item.completed_users]),
  );

  return (
    <Panel
      title="热门实验"
      description="按进入人数排序的前 10 个实验；完成人数来自实验页的“标记为已完成”。"
      action={
        experiments.length > 0 ? (
          <div className="flex gap-4 text-[13px] text-clay-body">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-sm bg-clay-mint"
              />
              进入
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-sm bg-clay-teal"
              />
              完成
            </span>
          </div>
        ) : undefined
      }
    >
      {experiments.length === 0 ? (
        <InlineEmpty>本期没有{noun}进入实验</InlineEmpty>
      ) : (
        <ol className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {experiments.map((item) => (
            <li
              key={item.experiment_id}
              className="min-w-0"
            >
              <MeterRow
                label={
                  <span title={item.title ?? item.experiment_id}>
                    {item.title ?? `未命名实验 ${item.experiment_id.slice(0, 8)}`}
                  </span>
                }
                value={`${item.unique_users} 人`}
                note={`${item.completed_users} 人完成，共进入 ${item.opens} 次`}
                ratio={item.unique_users / max}
                overlay={item.completed_users / max}
              />
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
