import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";

import type {
  AdminActivityLapsedUser,
  AdminActivityLimit,
  AdminActivityResponse,
} from "@/lib/admin-user.service";
import { formatShortDateTime } from "@/lib/datetime.util";
import { InlineEmpty, Meter, Panel, UserTypeTag } from "./ActivityPrimitives";
import { LAPSED_PANEL_ID } from "./InsightsPanel";

const LIMIT_OPTIONS: AdminActivityLimit[] = [10, 50, 100, "all"];
const LAPSED_PREVIEW = 8;

export function RankingPanel({
  users,
  noun,
  limit,
  onLimitChange,
  onUserSelect,
}: {
  users: AdminActivityResponse["top_users"];
  noun: string;
  limit: AdminActivityLimit;
  onLimitChange: (limit: AdminActivityLimit) => void;
  onUserSelect: (userId: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const ranked = users
    .map((user, index) => ({ user, rank: index + 1 }))
    .filter(({ user }) => user.display_name.toLowerCase().includes(query));
  const maxEvents = Math.max(1, ...users.map((user) => user.events));
  const maxLearningActions = Math.max(1, ...users.map((user) => user.learning_actions));
  const showActiveDays = users.some((user) => user.active_days !== undefined);

  return (
    <Panel
      title={`活跃${noun}排行`}
      description={`按有效活动次数排序，点击姓名查看完整活动分析。`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-clay-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder={`筛选${noun}`}
              aria-label="筛选排行成员"
              className="h-11 w-36 rounded-xl border border-clay-surface-strong bg-white pl-9 pr-3 text-sm text-clay-ink placeholder:text-clay-muted focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-clay-teal"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-clay-body">
            显示人数
            <select
              value={String(limit)}
              onChange={(event) =>
                onLimitChange(
                  event.target.value === "all"
                    ? "all"
                    : (Number(event.target.value) as AdminActivityLimit),
                )
              }
              className="h-11 rounded-xl border border-clay-surface-strong bg-white px-3 text-clay-ink focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-clay-teal"
            >
              {LIMIT_OPTIONS.map((option) => (
                <option
                  key={String(option)}
                  value={String(option)}
                >
                  {option === "all" ? "全部" : `前 ${option} 名`}
                </option>
              ))}
            </select>
          </label>
        </div>
      }
    >
      {users.length === 0 ? (
        <InlineEmpty>暂无活跃{noun}</InlineEmpty>
      ) : ranked.length === 0 ? (
        <InlineEmpty>没有匹配的{noun}</InlineEmpty>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[13px] text-clay-muted">
              <tr>
                <th
                  scope="col"
                  className="pb-2 pr-3 font-medium"
                >
                  {noun}
                </th>
                <th
                  scope="col"
                  className="hidden pb-2 pr-3 font-medium md:table-cell"
                >
                  身份
                </th>
                {showActiveDays ? (
                  <th
                    scope="col"
                    className="whitespace-nowrap pb-2 pr-4 text-right font-medium"
                  >
                    活跃天数
                  </th>
                ) : null}
                <th
                  scope="col"
                  className="whitespace-nowrap pb-2 pr-4 text-right font-medium"
                >
                  有效活动
                </th>
                <th
                  scope="col"
                  className="hidden whitespace-nowrap pb-2 pr-4 text-right font-medium md:table-cell"
                >
                  页面访问
                </th>
                <th
                  scope="col"
                  className="hidden whitespace-nowrap pb-2 pr-4 text-right font-medium sm:table-cell"
                >
                  学习行为
                </th>
                <th
                  scope="col"
                  className="whitespace-nowrap pb-2 text-right font-medium"
                >
                  最近活动
                </th>
              </tr>
            </thead>
            <tbody className="text-clay-ink">
              {ranked.map(({ user, rank }) => (
                <tr
                  key={user.user_id}
                  className="relative border-t border-clay-surface-strong transition-colors duration-150 hover:bg-clay-surface-soft"
                >
                  <td className="h-13 max-w-40 pr-3">
                    <button
                      type="button"
                      aria-label={`查看 ${user.display_name} 的活动详情`}
                      onClick={() => onUserSelect(user.user_id)}
                      className="flex min-h-11 w-full min-w-0 items-center gap-2 text-left font-medium after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-clay-teal"
                    >
                      <span className="w-7 shrink-0 tabular-nums text-clay-muted">#{rank}</span>
                      <span className="min-w-0 truncate">{user.display_name}</span>
                    </button>
                  </td>
                  <td className="hidden pr-3 md:table-cell">
                    <UserTypeTag userType={user.user_type} />
                  </td>
                  {showActiveDays ? (
                    <td className="whitespace-nowrap pr-4 text-right tabular-nums">
                      {user.active_days ?? 0} 天
                    </td>
                  ) : null}
                  <td className="pr-4 text-right tabular-nums">
                    <div className="ml-auto w-14 sm:w-20">
                      {user.events}
                      <Meter
                        testId="leaderboard-events-bar"
                        ratio={user.events / maxEvents}
                        className="mt-1 h-1.5"
                      />
                    </div>
                  </td>
                  <td className="hidden pr-4 text-right tabular-nums md:table-cell">
                    {user.pageviews}
                  </td>
                  <td className="hidden pr-4 text-right tabular-nums sm:table-cell">
                    <div className="ml-auto w-20">
                      {user.learning_actions}
                      <Meter
                        testId="leaderboard-learning-bar"
                        ratio={user.learning_actions / maxLearningActions}
                        className="mt-1 h-1.5"
                      />
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-right text-[13px] tabular-nums text-clay-muted">
                    {user.last_activity ? formatShortDateTime(user.last_activity) : "暂无记录"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

export function LapsedPanel({
  users,
  total,
  noun,
  onUserSelect,
}: {
  users: AdminActivityLapsedUser[];
  total: number;
  noun: string;
  onUserSelect: (userId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? users : users.slice(0, LAPSED_PREVIEW);

  return (
    <Panel
      id={LAPSED_PANEL_ID}
      title={`未再活跃的${noun}`}
      description={
        total > users.length
          ? `上期活跃、本期没有记录，共 ${total} 人，这里列出上期活动最多的 ${users.length} 人。`
          : `上期活跃、本期没有记录，共 ${total} 人，按上期活动次数排序。`
      }
    >
      {users.length === 0 ? (
        <InlineEmpty>上期活跃的{noun}本期都来过</InlineEmpty>
      ) : (
        <>
          <ul className="divide-y divide-clay-surface-strong">
            {shown.map((user) => (
              <li key={user.user_id}>
                <button
                  type="button"
                  aria-label={`查看 ${user.display_name} 上期的活动详情`}
                  onClick={() => onUserSelect(user.user_id)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-lg py-2 text-left transition-colors duration-150 hover:bg-clay-surface-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-clay-ink">
                      {user.display_name}
                    </span>
                    <span className="block text-[13px] tabular-nums text-clay-muted">
                      最近活动{" "}
                      {user.last_activity ? formatShortDateTime(user.last_activity) : "暂无记录"}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums text-clay-body">
                    上期 {user.previous_events} 次
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-clay-muted"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
          {users.length > LAPSED_PREVIEW ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((current) => !current)}
              className="mt-3 h-11 w-full rounded-xl border border-clay-surface-strong text-sm font-medium text-clay-ink transition-colors duration-150 hover:bg-clay-surface-soft focus-visible:outline-2 focus-visible:outline-clay-teal"
            >
              {expanded ? "收起" : `再显示 ${users.length - LAPSED_PREVIEW} 人`}
            </button>
          ) : null}
        </>
      )}
    </Panel>
  );
}
