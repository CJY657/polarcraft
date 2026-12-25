import { useId, useState, type KeyboardEvent } from "react";

import type { AdminActivityDay, AdminActivityResponse } from "@/lib/admin-user.service";
import { weekdayLabel } from "@/lib/activity-insights";
import { buildValueAxis, formatAxisDay, formatAxisValue, pickTickIndices } from "@/lib/chart-axis";
import { InlineEmpty, Panel, SegmentedControl } from "./ActivityPrimitives";
import { useElementWidth } from "./useElementWidth";

type ChartMode = "line" | "histogram";
type MetricKey = "active_users" | "events" | "pageviews" | "learning_actions";
type Metric = { value: MetricKey; label: string; unit: string };

const HEIGHT = 268;
const MARGIN = { top: 14, right: 16, bottom: 34, left: 48 };

export function TrendPanel({ result, noun }: { result: AdminActivityResponse; noun: string }) {
  const [mode, setMode] = useState<ChartMode>("line");
  const [metricKey, setMetricKey] = useState<MetricKey>("active_users");
  const { daily } = result;
  const hasEvents = daily.every((day) => day.events !== undefined);
  const metrics: Metric[] = [
    { value: "active_users", label: `活跃${noun}`, unit: "人" },
    ...(hasEvents ? [{ value: "events" as const, label: "有效活动", unit: "次" }] : []),
    { value: "pageviews", label: "页面访问", unit: "次" },
    { value: "learning_actions", label: "学习行为", unit: "次" },
  ];
  const metric = metrics.find((item) => item.value === metricKey) ?? metrics[0];
  const endsToday = result.range.end === result.generated_at.slice(0, 10);

  return (
    <Panel
      title="每日活动趋势"
      description={`一次看一个指标，与上一个等长时间段逐日对照。${endsToday ? "最后一天的数据还在累积。" : ""}`}
      action={
        <SegmentedControl
          quiet
          label="趋势图视图"
          options={[
            { value: "line", label: "折线图" },
            { value: "histogram", label: "柱状图" },
          ]}
          value={mode}
          onChange={setMode}
        />
      }
    >
      <SegmentedControl
        quiet
        label="趋势指标"
        options={metrics}
        value={metric.value}
        onChange={setMetricKey}
        className="flex w-full"
      />
      {daily.length === 0 ? (
        <InlineEmpty>暂无每日趋势</InlineEmpty>
      ) : (
        <TrendChart
          daily={daily}
          previousDaily={result.previous_daily ?? []}
          metrics={metrics}
          metric={metric}
          mode={mode}
        />
      )}
    </Panel>
  );
}

function TrendChart({
  daily,
  previousDaily,
  metrics,
  metric,
  mode,
}: {
  daily: AdminActivityDay[];
  previousDaily: AdminActivityDay[];
  metrics: Metric[];
  metric: Metric;
  mode: ChartMode;
}) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>(720);
  const [selected, setSelected] = useState<number | null>(null);
  const tableId = useId();

  const read = (day: AdminActivityDay | undefined) => day?.[metric.value] ?? 0;
  const values = daily.map(read);
  const previousValues = previousDaily.slice(0, daily.length).map(read);
  const hasPrevious = previousValues.length > 0;

  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const baseline = MARGIN.top + plotHeight;
  const slot = plotWidth / daily.length;
  const axis = buildValueAxis(Math.max(...values, ...previousValues));
  const x = (index: number) => MARGIN.left + slot * (index + 0.5);
  const y = (value: number) => baseline - (value / axis.max) * plotHeight;
  const points = (series: number[]) =>
    series.map((value, index) => `${x(index)},${y(value)}`).join(" ");
  const barWidth = Math.max(2, Math.min(28, slot * 0.56));

  const total = values.reduce((sum, value) => sum + value, 0);
  const peak = values.indexOf(Math.max(...values));
  const format = (value: number) => `${value.toLocaleString("zh-CN")} ${metric.unit}`;
  const selectedIndex = selected !== null && selected < daily.length ? selected : null;

  const readout =
    selectedIndex === null
      ? {
          title: "日均",
          value: format(Math.round((total / daily.length) * 10) / 10),
          note: `最高 ${format(values[peak])}（${formatAxisDay(daily[peak].date)}）`,
        }
      : {
          title: `${formatAxisDay(daily[selectedIndex].date)} ${weekdayLabel(daily[selectedIndex].date)}`,
          value: format(values[selectedIndex]),
          note: hasPrevious
            ? `上期对应日（${formatAxisDay(previousDaily[selectedIndex].date)}）${format(previousValues[selectedIndex])}`
            : "",
        };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key === "Escape") {
      setSelected(null);
      return;
    }
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (step === 0) return;
    event.preventDefault();
    setSelected((current) =>
      Math.min(daily.length - 1, Math.max(0, (current ?? (step > 0 ? -1 : daily.length)) + step)),
    );
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="flex min-h-7 flex-wrap items-baseline gap-x-2 text-sm text-clay-muted">
          <span>{readout.title}</span>
          <span className="text-lg font-semibold tabular-nums text-clay-ink">{readout.value}</span>
          <span className="tabular-nums">{readout.note}</span>
        </p>
        {hasPrevious ? (
          <div className="flex gap-4 text-[13px] text-clay-body">
            <span className="inline-flex items-center gap-1.5">
              <LegendMark mode={mode} />
              本期
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LegendMark
                mode={mode}
                previous
              />
              上期
            </span>
          </div>
        ) : null}
      </div>

      <div
        ref={containerRef}
        className="mt-3 overflow-hidden"
      >
        <svg
          role="img"
          aria-label="每日活动趋势"
          aria-describedby={tableId}
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setSelected(null)}
          onPointerLeave={() => setSelected(null)}
          className="block touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal"
        >
          {axis.ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                className={tick === 0 ? "stroke-clay-muted" : "stroke-clay-surface-strong"}
              />
              <text
                x={MARGIN.left - 10}
                y={y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-clay-muted text-xs tabular-nums"
              >
                {formatAxisValue(tick)}
              </text>
            </g>
          ))}
          {pickTickIndices(daily.length, width < 480 ? 4 : 7).map((index) => (
            <text
              key={daily[index].date}
              x={x(index)}
              y={baseline + 22}
              textAnchor="middle"
              className="fill-clay-muted text-xs tabular-nums"
            >
              {formatAxisDay(daily[index].date)}
            </text>
          ))}

          {selectedIndex !== null ? (
            <rect
              x={x(selectedIndex) - Math.max(slot, 2) / 2}
              y={MARGIN.top}
              width={Math.max(slot, 2)}
              height={plotHeight}
              className="fill-clay-surface-card"
            />
          ) : null}

          {mode === "histogram" ? (
            <>
              {hasPrevious ? (
                <g>
                  {previousValues.map((value, index) => (
                    <rect
                      key={previousDaily[index].date}
                      x={x(index) - barWidth * 0.75}
                      y={y(value)}
                      width={barWidth}
                      height={baseline - y(value)}
                      rx={Math.min(3, barWidth / 3)}
                      className="fill-clay-mint"
                    />
                  ))}
                </g>
              ) : null}
              <g data-testid="daily-histogram-bars">
                {values.map((value, index) => (
                  <rect
                    key={daily[index].date}
                    x={hasPrevious ? x(index) - barWidth * 0.25 : x(index) - barWidth / 2}
                    y={y(value)}
                    width={barWidth}
                    height={baseline - y(value)}
                    rx={Math.min(3, barWidth / 3)}
                    className="fill-clay-teal"
                  />
                ))}
              </g>
            </>
          ) : (
            <>
              {hasPrevious ? (
                <polyline
                  points={points(previousValues)}
                  fill="none"
                  strokeWidth="1.75"
                  strokeDasharray="5 4"
                  strokeLinejoin="round"
                  className="stroke-clay-muted opacity-70"
                />
              ) : null}
              <polygon
                points={`${x(0)},${baseline} ${points(values)} ${x(daily.length - 1)},${baseline}`}
                className="fill-clay-mint/25"
              />
              <polyline
                points={points(values)}
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-clay-teal"
              />
              {values.map((value, index) =>
                index === selectedIndex || daily.length <= 14 ? (
                  <circle
                    key={daily[index].date}
                    cx={x(index)}
                    cy={y(value)}
                    r={index === selectedIndex ? 5 : 3}
                    className="fill-clay-teal stroke-white"
                    strokeWidth="1.5"
                  />
                ) : null,
              )}
            </>
          )}

          <g>
            {daily.map((day, index) => (
              <rect
                key={day.date}
                data-day-index={index}
                x={MARGIN.left + slot * index}
                y={0}
                width={slot}
                height={HEIGHT}
                fill="transparent"
                onPointerEnter={() => setSelected(index)}
                onPointerDown={() => setSelected(index)}
              />
            ))}
          </g>
        </svg>
      </div>
      <p className="mt-1 text-[13px] text-clay-muted">
        纵轴：当日{metric.label}（{metric.unit}） · 横轴：日期
      </p>
      <p
        className="sr-only"
        role="status"
        aria-live="polite"
      >
        {selectedIndex === null ? "" : `${readout.title}，${metric.label} ${readout.value}`}
      </p>
      <div className="sr-only">
        <table id={tableId}>
          <caption>每日活动趋势数据</caption>
          <thead>
            <tr>
              <th scope="col">日期</th>
              {metrics.map((item) => (
                <th
                  key={item.value}
                  scope="col"
                >
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {daily.map((day) => (
              <tr key={day.date}>
                <th scope="row">{day.date}</th>
                {metrics.map((item) => (
                  <td key={item.value}>{day[item.value]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LegendMark({ mode, previous = false }: { mode: ChartMode; previous?: boolean }) {
  if (mode === "histogram") {
    return (
      <span
        aria-hidden="true"
        className={`h-2.5 w-2.5 rounded-sm ${previous ? "bg-clay-mint" : "bg-clay-teal"}`}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 20 4"
      className="h-1 w-5"
      aria-hidden="true"
    >
      <line
        x1="0"
        x2="20"
        y1="2"
        y2="2"
        strokeWidth={previous ? 1.75 : 2.5}
        strokeDasharray={previous ? "5 4" : undefined}
        className={previous ? "stroke-clay-muted" : "stroke-clay-teal"}
      />
    </svg>
  );
}
