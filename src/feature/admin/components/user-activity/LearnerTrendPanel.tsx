import { useId, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';

import {
  InlineEmpty,
  Panel,
  SegmentedControl,
} from '@/feature/admin/components/activity/ActivityPrimitives';
import { useElementWidth } from '@/feature/admin/components/activity/useElementWidth';
import { weekdayLabel } from '@/lib/activity-insights';
import type { AdminUserActivityResponse } from '@/lib/admin-user.service';
import {
  buildValueAxis,
  formatAxisDay,
  formatAxisValue,
  pickTickIndices,
} from '@/lib/chart-axis';

type TrendTab = 'relative' | 'events' | 'pageviews' | 'learning_actions';
type ChartMode = 'line' | 'histogram';
type SeriesKey = 'events' | 'pageviews' | 'learning_actions';

const TAB_OPTIONS: ReadonlyArray<{ value: TrendTab; label: string }> = [
  { value: 'relative', label: '三指标同步' },
  { value: 'events', label: '有效活动' },
  { value: 'pageviews', label: '页面访问' },
  { value: 'learning_actions', label: '学习行为' },
];

const METRIC_LABELS: Record<SeriesKey, string> = {
  events: '有效活动',
  pageviews: '页面访问',
  learning_actions: '学习行为',
};

const RELATIVE_SERIES = [
  { key: 'events', label: '有效活动', color: '#2f8f83', dash: undefined },
  { key: 'pageviews', label: '页面访问', color: '#6d5cae', dash: '12 6' },
  { key: 'learning_actions', label: '学习行为', color: '#c58b2b', dash: '3 6' },
] as const;

export function LearnerTrendPanel({
  detail,
}: {
  detail: AdminUserActivityResponse;
}) {
  const [tab, setTab] = useState<TrendTab>('relative');
  const [mode, setMode] = useState<ChartMode>('line');
  const daily = detail.daily;
  const previousDaily = detail.previous_daily ?? [];

  return (
    <Panel
      title="每日活动趋势"
      description={
        tab === 'relative'
          ? '三条曲线分别按各指标在当前日期范围内的自身峰值归一化，用于观察同步变化与峰值日期。'
          : '查看单项指标的真实每日次数，并与上一个等长时间段逐日对照。'
      }
      action={
        tab === 'relative' ? undefined : (
          <SegmentedControl
            quiet
            label="趋势图视图"
            options={[
              { value: 'line', label: '折线图' },
              { value: 'histogram', label: '柱状图' },
            ]}
            value={mode}
            onChange={setMode}
          />
        )
      }
    >
      <SegmentedControl
        quiet
        label="趋势指标"
        options={TAB_OPTIONS}
        value={tab}
        onChange={setTab}
        className="flex w-full"
      />

      {daily.length === 0 ? (
        <InlineEmpty>暂无每日趋势</InlineEmpty>
      ) : tab === 'relative' ? (
        <div className="mt-4">
          <NormalizedThreeSeriesChart daily={daily} />
        </div>
      ) : (
        <SingleMetricComparisonChart
          daily={daily}
          previousDaily={previousDaily}
          metricKey={tab}
          mode={mode}
        />
      )}
    </Panel>
  );
}

function NormalizedThreeSeriesChart({
  daily,
}: {
  daily: AdminUserActivityResponse['daily'];
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const dataTableId = useId();
  const helpId = useId();

  const width = 720;
  const height = 270;
  const marginLeft = 54;
  const marginRight = 16;
  const marginTop = 18;
  const marginBottom = 42;
  const plotWidth = width - marginLeft - marginRight;
  const plotHeight = height - marginTop - marginBottom;
  const baseline = marginTop + plotHeight;
  const yTicks = [0, 25, 50, 75, 100];
  const dayTicks = pickTickIndices(daily.length, 6);

  const safeValue = (value: number) =>
    Number.isFinite(value) ? Math.max(0, value) : 0;
  const peaks = Object.fromEntries(
    RELATIVE_SERIES.map((item) => [
      item.key,
      Math.max(0, ...daily.map((day) => safeValue(day[item.key]))),
    ]),
  ) as Record<SeriesKey, number>;
  const normalizedValue = (key: SeriesKey, value: number) =>
    peaks[key] === 0 ? 0 : (safeValue(value) / peaks[key]) * 100;

  const x = (index: number) =>
    daily.length === 1
      ? marginLeft + plotWidth / 2
      : marginLeft + (index * plotWidth) / (daily.length - 1);
  const y = (percent: number) => baseline - (percent / 100) * plotHeight;
  const points = (key: SeriesKey) =>
    daily
      .map((day, index) => `${x(index)},${y(normalizedValue(key, day[key]))}`)
      .join(' ');

  const outlineColor = '#ffffff';
  const gridColor = '#ebe6d6';
  const axisColor = '#cdc5ae';
  const tickColor = '#6a6a6a';
  const guideColor = '#3a3a3a';
  const tooltipSurface = '#fffdf7';
  const tooltipText = '#0a0a0a';

  const selectedDay = selectedIndex === null ? null : daily[selectedIndex];
  const selectedX = selectedIndex === null ? 0 : x(selectedIndex);
  const tooltipWidth = 216;
  const tooltipX = Math.min(
    width - marginRight - tooltipWidth,
    Math.max(marginLeft + 4, selectedX - tooltipWidth / 2),
  );

  const onKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setSelectedIndex(null);
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    setSelectedIndex((current) => {
      const index = current ?? 0;
      return event.key === 'ArrowLeft'
        ? Math.max(0, index - 1)
        : Math.min(daily.length - 1, index + 1);
    });
  };

  return (
    <figure>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs" aria-label="趋势图例">
        {RELATIVE_SERIES.map((item) => (
          <span
            key={item.key}
            className="inline-flex items-center gap-2 text-clay-body"
          >
            <svg viewBox="0 0 20 6" className="h-1.5 w-5" aria-hidden="true">
              <line
                x1="0"
                x2="20"
                y1="3"
                y2="3"
                stroke={outlineColor}
                strokeWidth="5"
                strokeDasharray={item.dash}
              />
              <line
                x1="0"
                x2="20"
                y1="3"
                y2="3"
                stroke={item.color}
                strokeWidth="3"
                strokeDasharray={item.dash}
              />
            </svg>
            <span className="font-medium text-clay-ink">{item.label}</span>
            <span className="tabular-nums text-clay-muted">
              峰值 {peaks[item.key].toLocaleString('zh-CN')}
            </span>
          </span>
        ))}
      </div>

      <svg
        role="img"
        aria-label="每日三指标相对趋势"
        aria-describedby={`${helpId} ${dataTableId}`}
        viewBox={`0 0 ${width} ${height}`}
        tabIndex={0}
        onFocus={() => setSelectedIndex((current) => current ?? 0)}
        onBlur={() => setSelectedIndex(null)}
        onKeyDown={onKeyDown}
        onPointerLeave={() => setSelectedIndex(null)}
        className="mt-4 h-auto w-full touch-pan-y overflow-visible rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal"
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={marginLeft}
              x2={width - marginRight}
              y1={y(tick)}
              y2={y(tick)}
              stroke={tick === 0 ? axisColor : gridColor}
              strokeWidth="1"
              strokeDasharray={tick === 0 ? undefined : '4 4'}
            />
            <text
              x={marginLeft - 10}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill={tickColor}
              fontSize="12"
            >
              {tick}%
            </text>
          </g>
        ))}
        <line
          x1={marginLeft}
          x2={marginLeft}
          y1={marginTop}
          y2={baseline}
          stroke={axisColor}
          strokeWidth="1"
        />
        {dayTicks.map((index) => (
          <g key={daily[index].date} data-axis-date={daily[index].date}>
            <line
              x1={x(index)}
              x2={x(index)}
              y1={baseline}
              y2={baseline + 5}
              stroke={axisColor}
              strokeWidth="1"
            />
            <text
              x={x(index)}
              y={baseline + 23}
              textAnchor={
                index === 0 ? 'start' : index === daily.length - 1 ? 'end' : 'middle'
              }
              fill={tickColor}
              fontSize="12"
            >
              {formatAxisDay(daily[index].date)}
            </text>
          </g>
        ))}

        {RELATIVE_SERIES.map((item) => (
          <polyline
            key={`${item.key}-outline`}
            data-series-outline={item.key}
            points={points(item.key)}
            fill="none"
            stroke={outlineColor}
            strokeWidth="6"
            strokeDasharray={item.dash}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          />
        ))}
        {RELATIVE_SERIES.map((item) => (
          <polyline
            key={item.key}
            data-series={item.key}
            data-peak={peaks[item.key]}
            points={points(item.key)}
            fill="none"
            stroke={item.color}
            strokeWidth="2.75"
            strokeDasharray={item.dash}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          />
        ))}

        {daily.map((day, index) => (
          <rect
            key={day.date}
            data-day-index={index}
            x={marginLeft + (index * plotWidth) / daily.length}
            y={marginTop}
            width={plotWidth / daily.length}
            height={plotHeight}
            fill="transparent"
            onPointerEnter={() => setSelectedIndex(index)}
            onPointerDown={() => setSelectedIndex(index)}
          />
        ))}

        {selectedDay ? (
          <g aria-hidden="true" pointerEvents="none">
            <line
              x1={selectedX}
              x2={selectedX}
              y1={marginTop}
              y2={baseline}
              stroke={guideColor}
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <rect
              x={tooltipX}
              y={marginTop + 6}
              width={tooltipWidth}
              height="94"
              rx="10"
              fill={tooltipSurface}
              stroke={axisColor}
            />
            <text
              x={tooltipX + 12}
              y={marginTop + 26}
              fill={tooltipText}
              fontSize="12"
              fontWeight="600"
            >
              {selectedDay.date} {weekdayLabel(selectedDay.date)}
            </text>
            <text x={tooltipX + 12} y={marginTop + 47} fill={tooltipText} fontSize="12">
              有效活动 {selectedDay.events.toLocaleString('zh-CN')} 次
            </text>
            <text x={tooltipX + 12} y={marginTop + 66} fill={tooltipText} fontSize="12">
              页面访问 {selectedDay.pageviews.toLocaleString('zh-CN')} 次
            </text>
            <text x={tooltipX + 12} y={marginTop + 85} fill={tooltipText} fontSize="12">
              学习行为 {selectedDay.learning_actions.toLocaleString('zh-CN')} 次
            </text>
          </g>
        ) : null}
      </svg>

      <figcaption
        id={helpId}
        className="mt-2 text-xs leading-5 text-clay-muted"
      >
        纵轴：各指标相对自身峰值（%）· 横轴：日期（月/日）。曲线高度不可用于比较三项绝对数量；聚焦图表后可用左右方向键查看真实次数。
      </figcaption>

      <p className="sr-only" role="status" aria-live="polite">
        {selectedDay
          ? `${selectedDay.date}，有效活动 ${selectedDay.events} 次，页面访问 ${selectedDay.pageviews} 次，学习行为 ${selectedDay.learning_actions} 次`
          : ''}
      </p>

      <table id={dataTableId} className="sr-only">
        <caption>每日活动数据</caption>
        <thead>
          <tr>
            <th>日期</th>
            <th>有效活动</th>
            <th>页面访问</th>
            <th>学习行为</th>
          </tr>
        </thead>
        <tbody>
          {daily.map((day) => (
            <tr key={day.date}>
              <td>{day.date}</td>
              <td>{day.events}</td>
              <td>{day.pageviews}</td>
              <td>{day.learning_actions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function SingleMetricComparisonChart({
  daily,
  previousDaily,
  metricKey,
  mode,
}: {
  daily: AdminUserActivityResponse['daily'];
  previousDaily: AdminUserActivityResponse['daily'];
  metricKey: SeriesKey;
  mode: ChartMode;
}) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>(720);
  const [selected, setSelected] = useState<number | null>(null);
  const tableId = useId();
  const label = METRIC_LABELS[metricKey];

  const height = 258;
  const margin = { top: 14, right: 16, bottom: 34, left: 48 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const baseline = margin.top + plotHeight;
  const slot = plotWidth / daily.length;

  const values = daily.map((day) => day[metricKey]);
  const prevValues = previousDaily
    .slice(0, daily.length)
    .map((day) => day[metricKey]);
  const hasPrevious = prevValues.length > 0;
  const axis = buildValueAxis(Math.max(0, ...values, ...prevValues));
  const x = (index: number) => margin.left + slot * (index + 0.5);
  const y = (value: number) => baseline - (value / axis.max) * plotHeight;
  const points = (series: number[]) =>
    series.map((value, index) => `${x(index)},${y(value)}`).join(' ');
  const barWidth = Math.max(2, Math.min(26, slot * 0.56));
  const total = values.reduce((sum, value) => sum + value, 0);
  const peakIndex = values.indexOf(Math.max(...values));
  const selectedIndex =
    selected !== null && selected < daily.length ? selected : null;

  const readout =
    selectedIndex === null
      ? {
          title: '日均',
          value: `${(Math.round((total / daily.length) * 10) / 10).toLocaleString('zh-CN')} 次`,
          note: `最高 ${values[peakIndex].toLocaleString('zh-CN')} 次（${formatAxisDay(
            daily[peakIndex].date,
          )}）`,
        }
      : {
          title: `${formatAxisDay(daily[selectedIndex].date)} ${weekdayLabel(
            daily[selectedIndex].date,
          )}`,
          value: `${values[selectedIndex].toLocaleString('zh-CN')} 次`,
          note: hasPrevious
            ? `上期对应日（${formatAxisDay(previousDaily[selectedIndex].date)}）${prevValues[
                selectedIndex
              ].toLocaleString('zh-CN')} 次`
            : '',
        };

  const onKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setSelected(null);
      return;
    }
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (step === 0) return;
    event.preventDefault();
    setSelected((current) =>
      Math.min(
        daily.length - 1,
        Math.max(0, (current ?? (step > 0 ? -1 : daily.length)) + step),
      ),
    );
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="flex min-h-7 flex-wrap items-baseline gap-x-2 text-sm text-clay-muted">
          <span>{readout.title}</span>
          <span className="text-lg font-semibold tabular-nums text-clay-ink">
            {readout.value}
          </span>
          <span className="tabular-nums">{readout.note}</span>
        </p>
        {hasPrevious ? (
          <div className="flex gap-4 text-[13px] text-clay-body">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={mode === 'histogram' ? 'h-2.5 w-2.5 rounded-sm bg-clay-teal' : 'h-0.5 w-5 bg-clay-teal'}
              />
              本期
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={
                  mode === 'histogram'
                    ? 'h-2.5 w-2.5 rounded-sm bg-clay-mint'
                    : 'h-0 w-5 border-t-2 border-dashed border-clay-muted'
                }
              />
              上期
            </span>
          </div>
        ) : null}
      </div>

      <div ref={containerRef} className="mt-3 overflow-hidden">
        <svg
          role="img"
          aria-label={`每日${label}趋势`}
          aria-describedby={tableId}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setSelected(null)}
          onPointerLeave={() => setSelected(null)}
          className="block touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal"
        >
          {axis.ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y(tick)}
                y2={y(tick)}
                className={tick === 0 ? 'stroke-clay-muted' : 'stroke-clay-surface-strong'}
              />
              <text
                x={margin.left - 10}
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
              y={margin.top}
              width={Math.max(slot, 2)}
              height={plotHeight}
              className="fill-clay-surface-card"
            />
          ) : null}

          {mode === 'histogram' ? (
            <>
              {hasPrevious ? (
                <g>
                  {prevValues.map((value, index) => (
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
              <g data-testid="learner-histogram-bars">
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
                  points={points(prevValues)}
                  fill="none"
                  strokeWidth="1.75"
                  strokeDasharray="5 4"
                  strokeLinejoin="round"
                  className="stroke-clay-muted opacity-75"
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
                x={margin.left + slot * index}
                y={0}
                width={slot}
                height={height}
                fill="transparent"
                onPointerEnter={() => setSelected(index)}
                onPointerDown={() => setSelected(index)}
              />
            ))}
          </g>
        </svg>
      </div>

      <p className="mt-1 text-xs text-clay-muted">
        纵轴：当日{label}（次）· 横轴：日期
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {selectedIndex === null ? '' : `${readout.title}，${label} ${readout.value}`}
      </p>
      <table id={tableId} className="sr-only">
        <caption>每日{label}对比数据</caption>
        <thead>
          <tr>
            <th>日期</th>
            <th>{label}</th>
            {hasPrevious ? <th>上期对应日</th> : null}
          </tr>
        </thead>
        <tbody>
          {daily.map((day, index) => (
            <tr key={day.date}>
              <td>{day.date}</td>
              <td>{day[metricKey]}</td>
              {hasPrevious ? <td>{prevValues[index]}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
