import {
  InlineEmpty,
  MeterRow,
  Panel,
} from '@/feature/admin/components/activity/ActivityPrimitives';
import { DEVICE_TYPE_LABELS, percentOf } from '@/lib/activity-insights';
import { formatEventName, formatPagePath } from '@/lib/activity-labels';
import type { AdminUserActivityResponse } from '@/lib/admin-user.service';

const MODULE_COLORS: Record<string, string> = {
  module1: '#264653',
  module2: '#2a9d8f',
  module3: '#e9c46a',
  module4: '#f4a261',
  module5: '#e76f51',
  module6: '#1f4e79',
};

function formatOneDecimal(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 1 });
}

export function LearnerModulesPanel({
  detail,
}: {
  detail: AdminUserActivityResponse;
}) {
  const totalPageviews = detail.summary?.pageviews ?? 0;
  const modules = detail.module_breakdown;
  const modulePageviews = modules.reduce((total, entry) => total + entry.pageviews, 0);
  const coverage =
    totalPageviews === 0 ? 0 : Math.min(100, (modulePageviews / totalPageviews) * 100);
  const otherPageviews = Math.max(0, totalPageviews - modulePageviews);

  return (
    <Panel
      title="模块分布"
      description="按页面路径前缀归类的六大核心模块访问占比与活跃天数。"
    >
      {modules.length === 0 ? (
        <InlineEmpty>暂无模块访问数据</InlineEmpty>
      ) : (
        <div>
          <p className="text-[13px] tabular-nums text-clay-muted">
            六大模块覆盖 {modulePageviews.toLocaleString('zh-CN')} /{' '}
            {totalPageviews.toLocaleString('zh-CN')} 次页面访问（
            {formatOneDecimal(coverage)}%）
          </p>

          {totalPageviews > 0 ? (
            <div
              className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full bg-clay-surface-card"
              aria-hidden="true"
            >
              {modules
                .filter((entry) => entry.pageviews > 0)
                .map((entry) => (
                  <div
                    key={entry.module}
                    style={{
                      width: `${(entry.pageviews / totalPageviews) * 100}%`,
                      backgroundColor: MODULE_COLORS[entry.module] ?? '#1a3a3a',
                    }}
                  />
                ))}
              {otherPageviews > 0 ? (
                <div
                  className="bg-clay-surface-strong"
                  style={{ width: `${(otherPageviews / totalPageviews) * 100}%` }}
                />
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 space-y-3.5">
            {modules.map((entry) => {
              const share =
                totalPageviews === 0
                  ? 0
                  : Math.min(100, (entry.pageviews / totalPageviews) * 100);
              const swatch = MODULE_COLORS[entry.module] ?? '#1a3a3a';
              return (
                <div key={entry.module}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex min-w-0 items-center gap-2 font-medium text-clay-ink">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: swatch }}
                      />
                      <span className="truncate">{entry.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-clay-muted">
                      {entry.pageviews} 次 · {entry.active_days ?? 0} 天 ·{' '}
                      {formatOneDecimal(share)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded bg-clay-surface-card">
                    <div
                      className="h-full rounded"
                      style={{ width: `${share}%`, backgroundColor: swatch }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}

export function LearnerPagesPanel({
  detail,
}: {
  detail: AdminUserActivityResponse;
}) {
  const pages = detail.top_pages;
  const max = Math.max(1, ...pages.map((page) => page.pageviews));
  const titles = new Map(
    (detail.experiments ?? []).map((item) => [
      `/experiments/${item.experiment_id}`,
      item.title,
    ]),
  );

  return (
    <Panel title="常访页面" description="访问次数最多的前 10 个页面路径。">
      {pages.length === 0 ? (
        <InlineEmpty>暂无页面访问</InlineEmpty>
      ) : (
        <div className="space-y-4">
          {pages.map((page) => {
            const title = titles.get(page.path) ?? formatPagePath(page.path);
            return (
              <MeterRow
                key={page.path}
                label={title}
                value={`${page.pageviews} 次`}
                note={
                  <span className="block truncate" title={page.path || '/'}>
                    {page.path || '/'}
                  </span>
                }
                ratio={page.pageviews / max}
              />
            );
          })}
        </div>
      )}
    </Panel>
  );
}

export function LearnerMixAndDevicePanel({
  detail,
}: {
  detail: AdminUserActivityResponse;
}) {
  const breakdown = detail.activity_breakdown ?? [];
  const devices = detail.devices ?? [];
  const totalEvents = breakdown.reduce((sum, item) => sum + item.count, 0);
  const maxEvent = Math.max(1, ...breakdown.map((item) => item.count));
  const totalDeviceSessions = devices.reduce((sum, item) => sum + item.sessions, 0);
  const totalDeviceEvents = devices.reduce((sum, item) => sum + item.events, 0);
  const useSessions = totalDeviceSessions > 0;
  const deviceDenominator = useSessions ? totalDeviceSessions : totalDeviceEvents;

  return (
    <Panel
      title="行为构成与设备"
      description="按事件类型汇总操作分布，并统计使用的终端类型。"
    >
      {breakdown.length === 0 ? (
        <InlineEmpty>暂无行为构成数据</InlineEmpty>
      ) : (
        <div className="space-y-3.5">
          {breakdown.slice(0, 8).map((item) => (
            <MeterRow
              key={item.event}
              label={formatEventName(item.event)}
              value={`${percentOf(item.count, totalEvents)}%`}
              note={`${item.count} 次`}
              ratio={item.count / maxEvent}
            />
          ))}
        </div>
      )}

      {devices.length > 0 && deviceDenominator > 0 ? (
        <div className="mt-5 border-t border-clay-surface-strong pt-4">
          <h4 className="mb-3 text-sm font-semibold text-clay-ink">
            使用设备
          </h4>
          <div className="space-y-3">
            {devices.map((item) => {
              const count = useSessions ? item.sessions : item.events;
              return (
                <MeterRow
                  key={item.device}
                  label={DEVICE_TYPE_LABELS[item.device]}
                  value={`${percentOf(count, deviceDenominator)}%`}
                  note={
                    useSessions
                      ? `${item.sessions} 次会话 / ${item.events} 次活动`
                      : `${item.events} 次活动`
                  }
                  ratio={count / deviceDenominator}
                />
              );
            })}
          </div>
        </div>
      ) : null}
    </Panel>
  );
}
