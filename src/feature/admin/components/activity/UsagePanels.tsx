import { ChevronDown } from "lucide-react";

import type { AdminActivityExperiment, AdminActivityResponse } from "@/lib/admin-user.service";
import { formatEventName, formatPagePath } from "@/lib/activity-labels";
import { percentOf } from "@/lib/activity-insights";
import { InlineEmpty, Meter, MeterRow, Panel } from "./ActivityPrimitives";

export function ModulesPanel({
  modules,
  noun,
  onUserSelect,
}: {
  modules: AdminActivityResponse["module_breakdown"];
  noun: string;
  onUserSelect: (userId: string) => void;
}) {
  const max = Math.max(1, ...modules.map((entry) => entry.pageviews));

  return (
    <Panel
      title="模块热度"
      description={`按页面所属模块汇总访问次数。展开可以看到是哪些${noun}。`}
    >
      {modules.length === 0 ? (
        <InlineEmpty>暂无模块访问数据</InlineEmpty>
      ) : (
        <div className="-my-3 divide-y divide-clay-surface-strong">
          {modules.map((entry) => (
            <details
              key={entry.module}
              className="group"
            >
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg py-3 focus-visible:outline-2 focus-visible:outline-clay-teal [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium text-clay-ink">{entry.label}</span>
                    <span className="shrink-0 tabular-nums text-clay-body">
                      {entry.pageviews} 次 / {entry.unique_users} 人
                    </span>
                  </div>
                  <Meter
                    ratio={entry.pageviews / max}
                    className="mt-1.5"
                  />
                </div>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-clay-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </summary>
              {entry.users.length === 0 ? (
                <p className="pb-4 text-sm text-clay-muted">暂无{noun}访问该模块</p>
              ) : (
                <ul className="max-h-72 overflow-y-auto pb-3">
                  {entry.users.map((user) => (
                    <li key={user.user_id}>
                      <button
                        type="button"
                        onClick={() => onUserSelect(user.user_id)}
                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm text-clay-body transition-colors duration-150 hover:bg-clay-surface-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal"
                      >
                        <span className="min-w-0 truncate">{user.username}</span>
                        <span className="shrink-0 tabular-nums text-clay-muted">
                          {user.pageviews} 次
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          ))}
        </div>
      )}
    </Panel>
  );
}

export function PagesPanel({
  pages,
  experiments,
  noun,
}: {
  pages: AdminActivityResponse["top_pages"];
  /** 用来把 /experiments/<id> 换成实验标题。 */
  experiments: AdminActivityExperiment[];
  noun: string;
}) {
  const max = Math.max(1, ...pages.map((page) => page.pageviews));
  const titles = new Map(
    experiments.map((item) => [`/experiments/${item.experiment_id}`, item.title]),
  );

  return (
    <Panel
      title="热门页面"
      description={`访问次数最多的前 10 个页面，每个页面的${noun}人数单独去重。`}
    >
      {pages.length === 0 ? (
        <InlineEmpty>暂无热门页面</InlineEmpty>
      ) : (
        <div className="space-y-4">
          {pages.map((page) => (
            <MeterRow
              key={page.path}
              label={titles.get(page.path) ?? formatPagePath(page.path)}
              value={`${page.pageviews} 次 / ${page.unique_users} 人`}
              note={
                <span
                  className="block truncate"
                  title={page.path || "/"}
                >
                  {page.path || "/"}
                </span>
              }
              ratio={page.pageviews / max}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

export function ActivityMixPanel({
  items,
}: {
  items: AdminActivityResponse["activity_breakdown"];
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <Panel
      title="活动构成"
      description="次数最多的前 10 类活动；占比按当前展示的次数计算。"
    >
      {items.length === 0 ? (
        <InlineEmpty>暂无学习行为</InlineEmpty>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <MeterRow
              key={item.event}
              label={formatEventName(item.event)}
              value={`${percentOf(item.count, total)}%`}
              note={`${item.count} 次 / ${item.unique_users} 人`}
              ratio={item.count / max}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}
