import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, CircleDot } from 'lucide-react';

import {
  InlineEmpty,
  Meter,
  MeterRow,
  Panel,
} from '@/feature/admin/components/activity/ActivityPrimitives';
import type {
  AdminUserActivityExperimentItem,
  AdminUserActivityProgressSummary,
} from '@/lib/admin-user.service';
import { formatShortDateTime } from '@/lib/datetime.util';
import { cn } from '@/utils/classNames';

export function LearnerProgressPanel({
  progress,
}: {
  progress: AdminUserActivityProgressSummary;
}) {
  const experimentBase = Math.max(1, progress.experiments_opened, progress.experiments_completed);
  const quizBase = Math.max(1, progress.quizzes_started, progress.quizzes_completed);
  const researchBase = Math.max(1, progress.research_actions);

  const steps = [
    {
      label: '进入实验',
      value: `${progress.experiments_opened} 个`,
      ratio: progress.experiments_opened / experimentBase,
    },
    {
      label: '标记实验完成',
      value: `${progress.experiments_completed} 个`,
      ratio: progress.experiments_completed / experimentBase,
    },
    {
      label: '开始测验',
      value: `${progress.quizzes_started} 次`,
      ratio: progress.quizzes_started / quizBase,
    },
    {
      label: '完成测验',
      value: `${progress.quizzes_completed} 次`,
      ratio: progress.quizzes_completed / quizBase,
    },
    {
      label: '课题组协作记录',
      value: `${progress.research_actions} 次`,
      ratio: progress.research_actions / researchBase,
    },
  ];

  return (
    <Panel
      title="学习里程碑"
      description="统计窗口内该账号在实验、测验与虚拟课题组中的关键节点进展。"
    >
      <div className="space-y-4">
        {steps.map((step) => (
          <MeterRow
            key={step.label}
            label={step.label}
            value={step.value}
            ratio={step.ratio}
          />
        ))}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-clay-surface-soft px-4 py-3 text-sm">
        <div>
          <dt className="text-xs text-clay-muted">测验平均得分</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-clay-ink">
            {progress.average_quiz_percent !== null
              ? `${progress.average_quiz_percent}%`
              : '暂无'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-clay-muted">测验最高得分</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-clay-ink">
            {progress.best_quiz_percent !== null
              ? `${progress.best_quiz_percent}%`
              : '暂无'}
          </dd>
        </div>
      </dl>
    </Panel>
  );
}

export function LearnerExperimentsPanel({
  experiments,
}: {
  experiments: AdminUserActivityExperimentItem[];
}) {
  const maxOpens = Math.max(1, ...experiments.map((item) => item.opens));

  return (
    <Panel
      title="实验学习记录"
      description="按完成状态与打开次数排序，点击可直达对应实验讲义。"
    >
      {experiments.length === 0 ? (
        <InlineEmpty>本期没有进入实验记录</InlineEmpty>
      ) : (
        <ul className="divide-y divide-clay-surface-strong">
          {experiments.map((item) => {
            const label =
              item.title || `未命名实验 ${item.experiment_id.slice(0, 8)}`;
            return (
              <li key={item.experiment_id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/experiments/${encodeURIComponent(item.experiment_id)}`}
                        className="group inline-flex min-w-0 items-center gap-1 text-sm font-medium text-clay-ink hover:underline focus-visible:outline-2 focus-visible:outline-clay-teal"
                      >
                        <span className="truncate">{label}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-clay-muted transition-colors group-hover:text-clay-ink"
                          aria-hidden="true"
                        />
                      </Link>
                      <span
                        className={cn(
                          'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium',
                          item.completed
                            ? 'bg-clay-mint/35 text-clay-teal'
                            : 'bg-clay-surface-card text-clay-muted',
                        )}
                      >
                        {item.completed ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <CircleDot className="h-3 w-3" aria-hidden="true" />
                        )}
                        {item.completed ? '已完成' : '进行中'}
                      </span>
                    </div>
                    <Meter
                      ratio={item.opens / maxOpens}
                      className="mt-2 h-1.5"
                    />
                  </div>
                  <div className="shrink-0 text-right text-xs tabular-nums text-clay-muted">
                    <p className="text-sm font-medium text-clay-body">
                      打开 {item.opens} 次
                    </p>
                    {item.last_interacted_at ? (
                      <p className="mt-0.5">
                        {formatShortDateTime(item.last_interacted_at)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
