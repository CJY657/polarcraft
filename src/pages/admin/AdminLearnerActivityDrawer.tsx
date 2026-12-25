/**
 * 用户活动详情抽屉 — slide-over opened from the activity dashboard.
 * 同时导出全页与抽屉共用的 UserActivityDetail 与 UserTypeBadge。
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  RefreshCw,
  X,
} from 'lucide-react';

import {
  PanelGroup,
  UserTypeTag,
} from '@/feature/admin/components/activity/ActivityPrimitives';
import { LearnerInsightsPanel } from '@/feature/admin/components/user-activity/LearnerInsightsPanel';
import {
  LearnerExperimentsPanel,
  LearnerProgressPanel,
} from '@/feature/admin/components/user-activity/LearnerMasteryPanels';
import { LearnerOverviewStrip } from '@/feature/admin/components/user-activity/LearnerOverviewStrip';
import {
  LearnerHourlyPanel,
  LearnerTimelinePanel,
} from '@/feature/admin/components/user-activity/LearnerRhythmAndTimelinePanels';
import { LearnerTrendPanel } from '@/feature/admin/components/user-activity/LearnerTrendPanel';
import {
  LearnerMixAndDevicePanel,
  LearnerModulesPanel,
  LearnerPagesPanel,
} from '@/feature/admin/components/user-activity/LearnerUsagePanels';
import {
  adminUserApi,
  type AdminUserActivityResponse,
} from '@/lib/admin-user.service';
import type { UserType } from '@/lib/auth.service';
import { formatShortDateTime } from '@/lib/datetime.util';
import { cn } from '@/utils/classNames';

export function UserTypeBadge({
  userType,
}: {
  userType: UserType | null;
  isDark?: boolean;
}) {
  return <UserTypeTag userType={userType} />;
}

export default function AdminLearnerActivityDrawer({
  userId,
  userName,
  userType,
  range,
  onClose,
}: {
  userId: string;
  userName: string;
  userType: UserType | null | undefined;
  range: { start: string; end: string };
  isDark?: boolean;
  onClose: () => void;
}) {
  const [retryKey, setRetryKey] = useState(0);
  const [detail, setDetail] = useState<AdminUserActivityResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setDetail(null);

    void adminUserApi
      .getActivityDetail(userId, range)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : '用户活动详情暂时无法加载',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, range.start, range.end, retryKey]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const hasResolvedUserType = detail !== null || userType !== undefined;
  const selectedUserType = detail ? detail.user_type : userType;
  const selectedUserName = detail?.display_name || userName;
  const fullBoardUrl = `/admin/activity/user/${encodeURIComponent(userId)}?start=${encodeURIComponent(range.start)}&end=${encodeURIComponent(range.end)}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-clay-ink/35"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${selectedUserName} 的活动详情`}
        className="relative flex h-full w-full max-w-3xl flex-col border-l border-clay-surface-strong bg-clay-canvas text-clay-body shadow-2xl"
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-clay-surface-strong bg-white px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-2xl font-semibold text-clay-ink">
                {selectedUserName}
              </h2>
              {hasResolvedUserType ? (
                <UserTypeTag userType={selectedUserType ?? null} />
              ) : null}
            </div>
            <p className="mt-1 text-sm tabular-nums text-clay-muted">
              {detail?.username && detail.username !== selectedUserName
                ? `账号 ${detail.username} · `
                : ''}
              账号活动详情 · {range.start} 至 {range.end}
              {detail?.last_activity
                ? ` · 最近活动 ${formatShortDateTime(detail.last_activity)}`
                : ''}
              {detail
                ? ` · 数据更新时间 ${formatShortDateTime(detail.generated_at)}`
                : ''}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={fullBoardUrl}
              className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border border-clay-surface-strong bg-clay-surface-soft px-3.5 text-sm font-medium text-clay-ink transition-colors hover:bg-clay-surface-strong focus-visible:outline-2 focus-visible:outline-clay-teal"
            >
              <span>完整行为看板</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              aria-label="关闭账号活动详情"
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-clay-muted transition-colors hover:bg-clay-surface-soft hover:text-clay-ink focus-visible:outline-2 focus-visible:outline-clay-teal"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
          {isLoading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="正在加载账号活动详情"
              className="animate-pulse space-y-5 motion-reduce:animate-none"
            >
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-clay-surface-strong bg-clay-surface-strong">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="h-24 bg-white p-4">
                    <div className="h-3.5 w-16 rounded bg-clay-surface-card" />
                    <div className="mt-3 h-7 w-20 rounded bg-clay-surface-card" />
                  </div>
                ))}
              </div>
              <div className="h-72 rounded-2xl border border-clay-surface-strong bg-white" />
              <span className="sr-only">正在加载账号活动详情</span>
            </div>
          ) : error ? (
            <DrawerState
              icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
              title="加载账号活动详情失败"
              description={error}
              action={
                <button
                  type="button"
                  onClick={() => setRetryKey((current) => current + 1)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-clay-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-clay-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  重试
                </button>
              }
            />
          ) : detail?.status === 'disabled' ? (
            <DrawerState
              icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
              title="行为统计暂未启用"
              description="当前环境尚未启用行为统计，完成服务器配置后即可查看。"
            />
          ) : detail && detail.summary && detail.summary.meaningful_events === 0 ? (
            <DrawerState
              icon={<Activity className="h-6 w-6" aria-hidden="true" />}
              title="这段时间没有活动"
              description={`${range.start} 至 ${range.end} 该账号没有留下活动记录。`}
            />
          ) : detail && detail.summary ? (
            <UserActivityDetail detail={detail} compact />
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export function UserActivityDetail({
  detail,
  compact = false,
}: {
  detail: AdminUserActivityResponse;
  isDark?: boolean;
  compact?: boolean;
}) {
  const hasMastery = Boolean(
    detail.learning_progress ||
      (detail.experiments && detail.experiments.length > 0),
  );
  const hasMixOrDevices = Boolean(
    (detail.activity_breakdown && detail.activity_breakdown.length > 0) ||
      (detail.devices && detail.devices.length > 0),
  );
  const hasTimeline = Boolean(
    detail.recent_events && detail.recent_events.length > 0,
  );

  if (compact) {
    return (
      <div className="space-y-6">
        <LearnerOverviewStrip detail={detail} compact />
        <LearnerTrendPanel detail={detail} />
        <LearnerInsightsPanel detail={detail} />
        {detail.learning_progress ? (
          <LearnerProgressPanel progress={detail.learning_progress} />
        ) : null}
        {detail.experiments && detail.experiments.length > 0 ? (
          <LearnerExperimentsPanel experiments={detail.experiments} />
        ) : null}
        <LearnerModulesPanel detail={detail} />
        <LearnerPagesPanel detail={detail} />
        {hasMixOrDevices ? <LearnerMixAndDevicePanel detail={detail} /> : null}
        <LearnerHourlyPanel hourly={detail.hourly} />
        {hasTimeline ? (
          <LearnerTimelinePanel events={detail.recent_events ?? []} />
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <LearnerOverviewStrip detail={detail} />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <LearnerTrendPanel detail={detail} />
        <LearnerInsightsPanel detail={detail} />
      </div>

      {hasMastery ? (
        <PanelGroup title="学习足迹与掌握度">
          <div
            className={cn(
              'grid items-start gap-6',
              detail.learning_progress && detail.experiments
                ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]'
                : 'grid-cols-1',
            )}
          >
            {detail.learning_progress ? (
              <LearnerProgressPanel progress={detail.learning_progress} />
            ) : null}
            {detail.experiments ? (
              <LearnerExperimentsPanel experiments={detail.experiments} />
            ) : null}
          </div>
        </PanelGroup>
      ) : null}

      <PanelGroup title="访问偏好与行为构成">
        <div
          className={cn(
            'grid items-start gap-6',
            hasMixOrDevices
              ? 'md:grid-cols-2 xl:grid-cols-3'
              : 'md:grid-cols-2',
          )}
        >
          <LearnerModulesPanel detail={detail} />
          <LearnerPagesPanel detail={detail} />
          {hasMixOrDevices ? <LearnerMixAndDevicePanel detail={detail} /> : null}
        </div>
      </PanelGroup>

      <PanelGroup title={hasTimeline ? '活跃时段与行为轨迹' : '活跃时段'}>
        <div
          className={cn(
            'grid items-start gap-6',
            hasTimeline
              ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]'
              : 'grid-cols-1',
          )}
        >
          <LearnerHourlyPanel hourly={detail.hourly} />
          {hasTimeline ? (
            <LearnerTimelinePanel events={detail.recent_events ?? []} />
          ) : null}
        </div>
      </PanelGroup>
    </div>
  );
}

function DrawerState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-clay-surface-strong bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-clay-surface-card text-clay-teal">
        {icon}
      </div>
      <h3 className="mt-5 text-xl font-semibold text-clay-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-clay-muted">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
