import type {
  AdminActivityAudience,
  AdminActivityCohort,
  AdminActivityDevice,
  AdminActivityHour,
} from "@/lib/admin-user.service";
import {
  averageRetention,
  buildHourlyGrid,
  findBusiestSlot,
  formatDayBucket,
  formatSlot,
  HOURS_PER_SLOT,
  isCohortWeekPartial,
  percentOf,
  WEEKDAY_LABELS,
} from "@/lib/activity-insights";
import { formatAxisDay } from "@/lib/chart-axis";
import { cn } from "@/utils/classNames";
import { InlineEmpty, MeterRow, Panel } from "./ActivityPrimitives";
import { HEAT_LEVELS, heatLevel, heatStyle } from "./heat-scale";

export function CompositionPanel({
  audience,
  noun,
}: {
  audience: AdminActivityAudience;
  noun: string;
}) {
  const groups = [
    {
      label: "首次活跃",
      note: "本期第一次出现",
      users: audience.new_users,
      color: "bg-clay-ochre",
    },
    {
      label: "持续活跃",
      note: "上期也活跃",
      users: audience.retained_users,
      color: "bg-clay-teal",
    },
    {
      label: "重新回来",
      note: "更早来过，上期没来",
      users: audience.returning_users,
      color: "bg-clay-mint",
    },
  ];
  const active = groups.reduce((total, group) => total + group.users, 0);
  const previouslyActive = audience.retained_users + audience.lapsed_users;

  return (
    <Panel
      title={`${noun}构成`}
      description={`本期活跃的${noun}从哪里来，上期活跃的又走了多少。`}
    >
      {active === 0 ? (
        <InlineEmpty>暂无活跃{noun}</InlineEmpty>
      ) : (
        <>
          <div
            className="flex h-7 gap-0.5 overflow-hidden rounded-lg"
            aria-hidden="true"
          >
            {groups
              .filter((group) => group.users > 0)
              .map((group) => (
                <div
                  key={group.label}
                  className={group.color}
                  style={{ width: `${(group.users / active) * 100}%` }}
                />
              ))}
          </div>
          <dl className="mt-3 divide-y divide-clay-surface-strong text-sm">
            {groups.map((group) => (
              <div
                key={group.label}
                className="flex items-center gap-3 py-2.5"
              >
                <span
                  aria-hidden="true"
                  className={cn("h-3 w-3 shrink-0 rounded-sm", group.color)}
                />
                <dt className="min-w-0 flex-1">
                  <span className="font-medium text-clay-ink">{group.label}</span>
                  <span className="ml-2 text-[13px] text-clay-muted">{group.note}</span>
                </dt>
                <dd className="shrink-0 tabular-nums text-clay-body">
                  {group.users} 人 / {percentOf(group.users, active)}%
                </dd>
              </div>
            ))}
          </dl>
          {previouslyActive > 0 ? (
            <p className="mt-2 rounded-xl bg-clay-surface-soft px-4 py-3 text-sm leading-6 text-clay-body">
              上期活跃的 <span className="tabular-nums">{previouslyActive}</span> 人里，
              <span className="font-semibold tabular-nums text-clay-ink">
                {audience.lapsed_users} 人本期没来
              </span>
              ，留住了 {percentOf(audience.retained_users, previouslyActive)}%。
            </p>
          ) : null}
        </>
      )}
    </Panel>
  );
}

export function ActiveDaysPanel({
  audience,
  noun,
}: {
  audience: AdminActivityAudience;
  noun: string;
}) {
  const buckets = audience.active_day_buckets;
  const total = buckets.reduce((sum, bucket) => sum + bucket.users, 0);
  const max = Math.max(1, ...buckets.map((bucket) => bucket.users));

  return (
    <Panel
      title="活跃天数"
      description={`每名${noun}在本期有几天留下过活动。`}
    >
      {total === 0 ? (
        <InlineEmpty>暂无活跃{noun}</InlineEmpty>
      ) : (
        <div className="space-y-5">
          {buckets.map((bucket) => (
            <MeterRow
              key={bucket.min_days}
              label={formatDayBucket(bucket.min_days, bucket.max_days)}
              value={`${bucket.users} 人 / ${percentOf(bucket.users, total)}%`}
              ratio={bucket.users / max}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

const DEVICE_LABELS: Record<AdminActivityDevice["device"], string> = {
  desktop: "电脑",
  mobile: "手机",
  tablet: "平板",
  other: "其他",
};

export function DevicePanel({ devices }: { devices: AdminActivityDevice[] }) {
  const total = devices.reduce((sum, item) => sum + item.sessions, 0);

  return (
    <Panel
      title="使用设备"
      description="按连续使用次数统计；同一人换设备会分别计入。"
    >
      {total === 0 ? (
        <InlineEmpty>暂无设备数据</InlineEmpty>
      ) : (
        <div className="space-y-5">
          {devices.map((item) => (
            <MeterRow
              key={item.device}
              label={DEVICE_LABELS[item.device]}
              value={`${percentOf(item.sessions, total)}%`}
              note={`${item.sessions} 次 / ${item.unique_users} 人`}
              ratio={item.sessions / total}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

export function RetentionPanel({
  cohorts,
  rangeEnd,
  generatedAt,
  noun,
}: {
  cohorts: AdminActivityCohort[];
  rangeEnd: string;
  generatedAt: string;
  noun: string;
}) {
  const averages = averageRetention(cohorts, rangeEnd, generatedAt);
  const offsets = averages.map((_, offset) => offset).slice(1);
  const hasPartial = cohorts.some((cohort) =>
    cohort.active.some((_, offset) => isCohortWeekPartial(cohort, offset, rangeEnd, generatedAt)),
  );

  return (
    <Panel
      title="每周留存"
      description={`把首次活跃在同一周的${noun}归为一组，看之后每周还有多少人回来。首次活跃那周算第 1 周，固定显示截止日期前 8 周。`}
    >
      {offsets.length === 0 ? (
        <InlineEmpty>近 8 周没有足够的首次活跃{noun}</InlineEmpty>
      ) : (
        <>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[34rem] table-fixed border-separate border-spacing-[3px] text-center text-[13px] tabular-nums">
              <caption className="sr-only">按首次活跃周统计的每周留存</caption>
              <thead className="text-clay-muted">
                <tr>
                  <th
                    scope="col"
                    className="w-20 pb-1 text-left font-medium"
                  >
                    首次活跃周
                  </th>
                  <th
                    scope="col"
                    className="w-11 pb-1 text-right font-medium"
                  >
                    人数
                  </th>
                  {offsets.map((offset) => (
                    <th
                      key={offset}
                      scope="col"
                      className="whitespace-nowrap pb-1 font-medium"
                    >
                      第 {offset + 1} 周
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th
                    scope="row"
                    className="text-left font-semibold text-clay-ink"
                  >
                    平均
                  </th>
                  <td />
                  {offsets.map((offset) => {
                    const average = averages[offset];
                    return (
                      <td
                        key={offset}
                        className="h-9 font-semibold text-clay-ink"
                      >
                        {average ? `${percentOf(average.active, average.size)}%` : "—"}
                      </td>
                    );
                  })}
                </tr>
                {cohorts.map((cohort) => (
                  <tr key={cohort.week_start}>
                    <th
                      scope="row"
                      className="text-left font-medium text-clay-body"
                    >
                      {formatAxisDay(cohort.week_start)} 起
                    </th>
                    <td className="pr-1 text-right text-clay-body">{cohort.size}</td>
                    {offsets.map((offset) => {
                      const active = cohort.active[offset];
                      if (active === undefined) return <td key={offset} />;
                      const partial = isCohortWeekPartial(cohort, offset, rangeEnd, generatedAt);
                      return (
                        <td
                          key={offset}
                          title={`${cohort.size} 人中有 ${active} 人回来${partial ? "（该周尚未结束）" : ""}`}
                          className={cn(
                            "h-9 rounded-md font-medium",
                            partial &&
                              "outline outline-1 -outline-offset-1 outline-dashed outline-clay-muted",
                          )}
                          style={heatStyle(heatLevel(active, cohort.size))}
                        >
                          {percentOf(active, cohort.size)}%
                          <span className="sr-only">
                            ，{active} 人{partial ? "，该周尚未结束" : ""}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] leading-5 text-clay-muted">
            平均值按人数加权，只算已经结束的周。
            {hasPartial ? "虚线框表示该周尚未结束，数字还可能上升。" : ""}
          </p>
        </>
      )}
    </Panel>
  );
}

export function HourlyPanel({ hourly }: { hourly: AdminActivityHour[] }) {
  const grid = buildHourlyGrid(hourly);
  const max = Math.max(...grid.flat());
  const busiest = findBusiestSlot(hourly);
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
          <table className="w-full table-fixed border-separate border-spacing-[2px] text-center text-xs tabular-nums sm:border-spacing-[3px]">
            <caption className="sr-only">按星期与时段统计的活动次数</caption>
            <thead className="text-clay-muted">
              <tr>
                <th className="w-8 sm:w-10">
                  <span className="sr-only">星期</span>
                </th>
                {slots.map((slot) => (
                  <th
                    key={slot}
                    scope="col"
                    className="pb-1 font-medium"
                  >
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
                      className="h-9 rounded-md font-medium"
                      style={heatStyle(heatLevel(count, max))}
                    >
                      {count > 0 ? count : <span className="sr-only">0</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div
            aria-hidden="true"
            className="mt-3 flex items-center justify-end gap-1 text-[13px] text-clay-muted"
          >
            <span className="mr-1">少</span>
            {HEAT_LEVELS.map((level) => (
              <span
                key={level}
                className="h-3.5 w-5 rounded-sm"
                style={heatStyle(level)}
              />
            ))}
            <span className="ml-1">多</span>
          </div>
        </>
      )}
    </Panel>
  );
}
