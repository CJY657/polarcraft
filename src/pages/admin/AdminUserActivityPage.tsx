import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Download,
  RefreshCw,
} from 'lucide-react';

import { PersistentHeader } from '@/components/shared/PersistentHeader';
import { StatePanel } from '@/feature/admin/components/activity/ActivityPrimitives';
import {
  LearnerIdentityHeader,
  type ActivityDateRange,
} from '@/feature/admin/components/user-activity/LearnerIdentityHeader';
import { buildLearnerActivityCsv } from '@/lib/activity-insights';
import {
  adminUserApi,
  type AdminUserActivityResponse,
  type AdminUserDetail,
} from '@/lib/admin-user.service';
import { formatShortDateTime, lastDaysRange, toDateInput } from '@/lib/datetime.util';
import { UserActivityDetail } from '@/pages/admin/AdminLearnerActivityDrawer';

const MAX_RANGE_DAYS = 366;

const PRIMARY_BUTTON =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-clay-ink px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-clay-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal disabled:cursor-not-allowed disabled:bg-clay-surface-strong disabled:text-clay-muted';
const SECONDARY_BUTTON =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-clay-surface-strong bg-white px-4 text-sm font-semibold text-clay-ink transition-colors duration-150 hover:bg-clay-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal disabled:cursor-not-allowed disabled:text-clay-muted';

function rangeError(range: ActivityDateRange, today: string): string | null {
  if (!range.start || !range.end) return '请选择完整的起止日期';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(range.start) || !/^\d{4}-\d{2}-\d{2}$/.test(range.end)) {
    return '起止日期无效';
  }
  if (range.start > range.end) return '开始日期不能晚于结束日期';
  if (range.start > today || range.end > today) return '日期不能晚于今天';

  const start = Date.parse(`${range.start}T00:00:00Z`);
  const end = Date.parse(`${range.end}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return '起止日期无效';
  if ((end - start) / 86_400_000 + 1 > MAX_RANGE_DAYS) {
    return `时间跨度不能超过 ${MAX_RANGE_DAYS} 天`;
  }

  return null;
}

function resolveInitialRange(searchParams: URLSearchParams, today: string): ActivityDateRange {
  const start = searchParams.get('start');
  const end = searchParams.get('end');
  if (start && end && rangeError({ start, end }, today) === null) {
    return { start, end };
  }
  return lastDaysRange(30);
}

function downloadLearnerCsv(detail: AdminUserActivityResponse) {
  const csvContent = buildLearnerActivityCsv(detail);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (detail.username || 'user').replace(/[^a-zA-Z0-9_-]/g, '_');
  link.href = url;
  link.download = `user-activity-${safeName}-${detail.range.start}-to-${detail.range.end}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function AdminUserActivityPage() {
  const { userId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const today = toDateInput(new Date());

  const [range, setRange] = useState<ActivityDateRange>(() =>
    resolveInitialRange(searchParams, today),
  );
  const [draftRange, setDraftRange] = useState<ActivityDateRange>(range);
  const [detail, setDetail] = useState<AdminUserActivityResponse | null>(null);
  const [profile, setProfile] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  const validationError = useMemo(
    () => rangeError(draftRange, today),
    [draftRange, today],
  );
  const draftUnchanged =
    draftRange.start === range.start && draftRange.end === range.end;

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
            loadError instanceof Error
              ? loadError.message
              : '用户活动详情暂时无法加载',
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
    let cancelled = false;
    setProfile(null);

    if (!userId || typeof adminUserApi.getDetail !== 'function') {
      return undefined;
    }

    void adminUserApi
      .getDetail(userId)
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch(() => {
        // 档案信息仅作上下文补充，失败不阻断行为看板
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const selectPreset = (days: number) => {
    const nextRange = lastDaysRange(days);
    setDraftRange(nextRange);
    setRange(nextRange);
  };

  const applyCustomRange = () => {
    if (validationError || draftUnchanged) return;
    setRange({ ...draftRange });
  };

  return (
    <div className="min-h-screen bg-clay-canvas text-clay-body">
      <PersistentHeader
        moduleName="用户活动详情"
        variant="glass"
        className="sticky top-0 z-40"
      />

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <button
          type="button"
          aria-label="返回上一页"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-clay-body transition-colors hover:bg-clay-surface-soft hover:text-clay-ink focus-visible:outline-2 focus-visible:outline-clay-teal"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回
        </button>

        <LearnerIdentityHeader
          userId={userId}
          detail={detail}
          profile={profile}
          range={range}
          draftRange={draftRange}
          today={today}
          validationError={validationError}
          draftUnchanged={draftUnchanged}
          isLoading={isLoading}
          presetRangeForDays={lastDaysRange}
          onSelectPreset={selectPreset}
          onDraftChange={setDraftRange}
          onApplyCustomRange={applyCustomRange}
        />

        <div className="mt-6">
          {isLoading ? (
            <DetailSkeleton />
          ) : error ? (
            <StatePanel
              icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
              title="加载账号活动详情失败"
              description={error}
              action={
                <button
                  type="button"
                  onClick={() => setRetryKey((current) => current + 1)}
                  className={PRIMARY_BUTTON}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  重试
                </button>
              }
            />
          ) : detail?.status === 'disabled' ? (
            <StatePanel
              icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
              title="行为统计暂未启用"
              description="当前环境尚未启用行为统计，完成服务器配置后即可查看。"
            />
          ) : detail?.summary?.meaningful_events === 0 ? (
            <StatePanel
              icon={<Activity className="h-6 w-6" aria-hidden="true" />}
              title="这段时间没有活动"
              description={`${range.start} 至 ${range.end} 该账号没有留下活动记录。`}
            />
          ) : detail?.summary ? (
            <>
              <div
                data-testid="user-activity-meta-bar"
                className="mb-4 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] tabular-nums text-clay-muted">
                  <span>
                    统计窗口 {detail.range.start} 至 {detail.range.end}（{detail.range.days} 天）
                  </span>
                  <span>
                    数据更新时间：{formatShortDateTime(detail.generated_at)}
                  </span>
                  <span>相同账号与日期范围 20 分钟内直接复用</span>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRetryKey((current) => current + 1)}
                    aria-label="刷新数据"
                    className={SECONDARY_BUTTON}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    刷新
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadLearnerCsv(detail)}
                    disabled={detail.daily.length === 0}
                    className={SECONDARY_BUTTON}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    导出 CSV
                  </button>
                </div>
              </div>

              <UserActivityDetail detail={detail} />
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="正在加载账号活动详情"
      className="animate-pulse space-y-6 motion-reduce:animate-none"
    >
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-clay-surface-strong bg-clay-surface-strong lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-28 bg-white p-5">
            <div className="h-4 w-20 rounded bg-clay-surface-card" />
            <div className="mt-3 h-7 w-16 rounded bg-clay-surface-card" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="h-80 rounded-2xl border border-clay-surface-strong bg-white" />
        <div className="h-80 rounded-2xl border border-clay-surface-strong bg-white" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-64 rounded-2xl border border-clay-surface-strong bg-white"
          />
        ))}
      </div>
      <span className="sr-only">正在加载账号活动详情</span>
    </div>
  );
}
