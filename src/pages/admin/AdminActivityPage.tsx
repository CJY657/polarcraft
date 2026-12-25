import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, BookOpenCheck, Download, RefreshCw } from 'lucide-react';

import { PersistentHeader } from '@/components/shared/PersistentHeader';
import {
  PanelGroup,
  SegmentedControl,
  StatePanel,
} from '@/feature/admin/components/activity/ActivityPrimitives';
import {
  ActiveDaysPanel,
  CompositionPanel,
  DevicePanel,
  HourlyPanel,
  RetentionPanel,
} from '@/feature/admin/components/activity/AudiencePanels';
import { InsightsPanel } from '@/feature/admin/components/activity/InsightsPanel';
import {
  ExperimentsPanel,
  ProgressPanel,
} from '@/feature/admin/components/activity/LearningPanels';
import { OverviewStrip } from '@/feature/admin/components/activity/OverviewStrip';
import { LapsedPanel, RankingPanel } from '@/feature/admin/components/activity/PeoplePanels';
import { TrendPanel } from '@/feature/admin/components/activity/TrendPanel';
import {
  ActivityMixPanel,
  ModulesPanel,
  PagesPanel,
} from '@/feature/admin/components/activity/UsagePanels';
import {
  adminUserApi,
  type AdminActivityLimit,
  type AdminActivityResponse,
  type AdminActivityUserType,
} from '@/lib/admin-user.service';
import type { UserType } from '@/lib/auth.service';
import AdminLearnerActivityDrawer from '@/pages/admin/AdminLearnerActivityDrawer';
import { cn } from '@/utils/classNames';
import { formatShortDateTime, lastDaysRange, toDateInput } from '@/lib/datetime.util';

const RANGE_OPTIONS = [
  { value: 7, label: '近 7 天' },
  { value: 30, label: '近 30 天' },
  { value: 90, label: '近 90 天' },
];

const USER_TYPE_OPTIONS: Array<{ value: AdminActivityUserType; label: string }> = [
  { value: 'student', label: '学生' },
  { value: 'teacher', label: '教师' },
  { value: 'all', label: '全部' },
];

const USER_TYPE_NOUNS: Record<AdminActivityUserType, string> = {
  student: '学生',
  teacher: '教师',
  all: '用户',
};

const DATE_INPUT =
  'h-11 min-w-0 rounded-xl border border-clay-surface-strong bg-white px-3 text-sm tabular-nums text-clay-ink focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-clay-teal';
const PRIMARY_BUTTON =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-clay-ink px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-clay-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal disabled:cursor-not-allowed disabled:bg-clay-surface-strong disabled:text-clay-muted';
const SECONDARY_BUTTON =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-clay-surface-strong bg-white px-4 text-sm font-semibold text-clay-ink transition-colors duration-150 hover:bg-clay-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal disabled:cursor-not-allowed disabled:text-clay-muted';

type DateRange = { start: string; end: string };

function formatUserTypeLabel(userType: UserType | null): string {
  if (userType === 'student') return '学生';
  if (userType === 'teacher') return '教师';
  return '未分类';
}

function escapeCsvCell(value: string | number | null | undefined, guardFormula = false): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = guardFormula && /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildActivityReportCsv(result: AdminActivityResponse): string {
  const headers = [
    '排名',
    '姓名',
    '账号',
    '身份',
    '有效活动',
    '页面访问',
    '学习行为',
    '最近活动',
    '统计开始日期',
    '统计结束日期',
    '活跃天数',
  ];

  const rows = result.top_users.map((user, index) => [
    escapeCsvCell(index + 1),
    escapeCsvCell(user.display_name, true),
    escapeCsvCell(user.username, true),
    escapeCsvCell(formatUserTypeLabel(user.user_type)),
    escapeCsvCell(user.events),
    escapeCsvCell(user.pageviews),
    escapeCsvCell(user.learning_actions),
    escapeCsvCell(user.last_activity ? formatShortDateTime(user.last_activity) : '暂无记录'),
    escapeCsvCell(result.range.start),
    escapeCsvCell(result.range.end),
    escapeCsvCell(user.active_days),
  ]);

  return `\uFEFF${[headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n')}`;
}

function downloadActivityCsv(result: AdminActivityResponse) {
  const csvContent = buildActivityReportCsv(result);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `learning-activity-${result.segment}-${result.range.start}-to-${result.range.end}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function AdminActivityPage() {
  const [range, setRange] = useState<DateRange>(() => lastDaysRange(7));
  const [customRange, setCustomRange] = useState(range);
  const [userType, setUserType] = useState<AdminActivityUserType>('student');
  const [limit, setLimit] = useState<AdminActivityLimit>(10);
  const [retryKey, setRetryKey] = useState(0);
  const [result, setResult] = useState<AdminActivityResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selection, setSelection] = useState<{ userId: string; range: DateRange } | null>(null);
  const customRangeInvalid =
    !customRange.start || !customRange.end || customRange.start > customRange.end;
  const customRangeUnchanged = customRange.start === range.start && customRange.end === range.end;
  const noun = USER_TYPE_NOUNS[userType];
  const selectedPreset =
    RANGE_OPTIONS.find(({ value }) => {
      const preset = lastDaysRange(value);
      return preset.start === range.start && preset.end === range.end;
    })?.value ?? null;

  const selectedUser = useMemo<{
    name: string;
    userType: UserType | null | undefined;
  }>(() => {
    const userId = selection?.userId;
    const listed =
      result?.top_users.find((user) => user.user_id === userId) ??
      result?.lapsed_users?.find((user) => user.user_id === userId);
    if (listed) return { name: listed.display_name, userType: listed.user_type };
    for (const entry of result?.module_breakdown ?? []) {
      const user = entry.users.find((item) => item.user_id === userId);
      if (user) return { name: user.username, userType: undefined };
    }
    return { name: noun, userType: undefined };
  }, [noun, selection, result]);

  const selectUserType = (nextUserType: AdminActivityUserType) => {
    if (nextUserType === userType) return;
    setSelection(null);
    setUserType(nextUserType);
  };

  const selectPresetRange = (days: number) => {
    const nextRange = lastDaysRange(days);
    setCustomRange(nextRange);
    setRange(nextRange);
  };

  const applyCustomRange = () => {
    if (customRangeInvalid || customRangeUnchanged) return;
    setRange({ ...customRange });
  };

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    void adminUserApi
      .getActivity({ start: range.start, end: range.end, userType, limit })
      .then((data) => {
        if (!cancelled) {
          setResult(data);
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : '用户活动暂时无法加载');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [range.start, range.end, userType, limit, retryKey]);

  const isEmpty =
    result?.status === 'ok' && (!result.summary || result.summary.meaningful_events === 0);

  return (
    <div className="min-h-screen bg-clay-canvas text-clay-body">
      <PersistentHeader
        moduleName="用户活动"
        variant="glass"
        className="sticky top-0 z-40"
      />

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-clay-ink sm:text-4xl">
          用户活动
        </h1>
        <p className="mt-2 text-[15px] leading-7">
          已登录{noun}最近有多少人在用、学到了哪一步、还有谁没再回来。
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <SegmentedControl
            label="活动账号类型"
            options={USER_TYPE_OPTIONS}
            value={userType}
            onChange={selectUserType}
            className="w-full sm:w-auto"
          />
          <SegmentedControl
            label="统计时间范围"
            options={RANGE_OPTIONS}
            value={selectedPreset}
            onChange={selectPresetRange}
            className="w-full sm:w-auto"
          />
          <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm sm:flex sm:w-auto">
            <input
              type="date"
              value={customRange.start}
              max={toDateInput(new Date())}
              onChange={(event) =>
                setCustomRange((current) => ({ ...current, start: event.target.value }))
              }
              aria-label="开始日期"
              className={DATE_INPUT}
            />
            <span aria-hidden="true">至</span>
            <input
              type="date"
              value={customRange.end}
              max={toDateInput(new Date())}
              onChange={(event) =>
                setCustomRange((current) => ({ ...current, end: event.target.value }))
              }
              aria-label="结束日期"
              className={DATE_INPUT}
            />
            <button
              type="button"
              aria-label="查询自定义日期"
              disabled={customRangeInvalid || customRangeUnchanged}
              onClick={applyCustomRange}
              className={cn(PRIMARY_BUTTON, 'col-span-3')}
            >
              查询
            </button>
          </div>
          {customRangeInvalid ? (
            <p
              role="alert"
              className="text-sm font-medium text-exp-danger"
            >
              {!customRange.start || !customRange.end
                ? '请选择完整的起止日期'
                : '开始日期不能晚于结束日期'}
            </p>
          ) : null}
        </div>

        <div className="mt-6">
          {isLoading ? (
            <ActivitySkeleton noun={noun} />
          ) : error ? (
            <StatePanel
              icon={<AlertTriangle className="h-6 w-6" />}
              title={`加载${noun}活动失败`}
              description={error}
              action={
                <button
                  type="button"
                  onClick={() => setRetryKey((current) => current + 1)}
                  className={PRIMARY_BUTTON}
                >
                  <RefreshCw
                    className="h-4 w-4"
                    aria-hidden="true"
                  />
                  重试
                </button>
              }
            />
          ) : result?.status === 'disabled' ? (
            <StatePanel
              icon={<BarChart3 className="h-6 w-6" />}
              title="行为统计暂未启用"
              description="当前环境尚未启用行为统计，完成服务器配置后即可查看。"
            />
          ) : isEmpty ? (
            <StatePanel
              icon={<BookOpenCheck className="h-6 w-6" />}
              title="暂无活动数据"
              description={`${range.start} 至 ${range.end} 还没有已登录${noun}的活动。`}
            />
          ) : result?.summary ? (
            <Dashboard
              result={result}
              limit={limit}
              onLimitChange={setLimit}
              onRefresh={() => setRetryKey((current) => current + 1)}
              onUserSelect={(userId) => setSelection({ userId, range })}
              onLapsedUserSelect={(userId) =>
                setSelection({ userId, range: result.previous_summary?.range ?? range })
              }
            />
          ) : null}
        </div>
      </main>

      {selection ? (
        <AdminLearnerActivityDrawer
          userId={selection.userId}
          userName={selectedUser.name}
          userType={selectedUser.userType}
          range={selection.range}
          isDark={false}
          onClose={() => setSelection(null)}
        />
      ) : null}
    </div>
  );
}

function Dashboard({
  result,
  limit,
  onLimitChange,
  onRefresh,
  onUserSelect,
  onLapsedUserSelect,
}: {
  result: AdminActivityResponse;
  limit: AdminActivityLimit;
  onLimitChange: (limit: AdminActivityLimit) => void;
  onRefresh: () => void;
  onUserSelect: (userId: string) => void;
  onLapsedUserSelect: (userId: string) => void;
}) {
  const noun = USER_TYPE_NOUNS[result.segment];
  const { summary, audience, progress, devices, retention, hourly } = result;
  const lapsedUsers = result.lapsed_users;

  return (
    <>
      <div
        data-testid="activity-meta-bar"
        className="mb-4 flex flex-wrap items-center justify-between gap-3"
      >
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] tabular-nums text-clay-muted">
          <span>
            统计窗口 {result.range.start} 至 {result.range.end}
          </span>
          <span>数据更新时间：{formatShortDateTime(result.generated_at)}</span>
          <span>相同条件 20 分钟内直接复用</span>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            aria-label="刷新数据"
            className={SECONDARY_BUTTON}
          >
            <RefreshCw
              className="h-4 w-4"
              aria-hidden="true"
            />
            刷新
          </button>
          <button
            type="button"
            onClick={() => downloadActivityCsv(result)}
            disabled={result.top_users.length === 0}
            className={SECONDARY_BUTTON}
          >
            <Download
              className="h-4 w-4"
              aria-hidden="true"
            />
            导出 CSV
          </button>
        </div>
      </div>

      <h2 className="sr-only">总览</h2>

      <OverviewStrip
        result={result}
        noun={noun}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <TrendPanel
          result={result}
          noun={noun}
        />
        <InsightsPanel
          result={result}
          noun={noun}
        />
      </div>

      {audience || retention || hourly ? (
        <PanelGroup title="谁在用，什么时候用">
          {audience ? (
            <div className="mb-6 grid gap-6 lg:grid-cols-2">
              <CompositionPanel
                audience={audience}
                noun={noun}
              />
              <ActiveDaysPanel
                audience={audience}
                noun={noun}
              />
            </div>
          ) : null}
          <div className="grid gap-6 xl:grid-cols-2">
            {retention ? (
              <RetentionPanel
                cohorts={retention}
                rangeEnd={result.range.end}
                generatedAt={result.generated_at}
                noun={noun}
              />
            ) : null}
            {hourly ? <HourlyPanel hourly={hourly} /> : null}
          </div>
        </PanelGroup>
      ) : null}

      {progress && summary ? (
        <PanelGroup title="学到了哪一步">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
            <ProgressPanel
              progress={progress}
              previous={result.previous_progress}
              activeUsers={summary.active_users}
              noun={noun}
            />
            <ExperimentsPanel
              experiments={result.top_experiments ?? []}
              noun={noun}
            />
          </div>
        </PanelGroup>
      ) : null}

      <PanelGroup title={devices ? '用了哪些内容和设备' : '用了哪些内容'}>
        <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
          <div className="grid gap-6">
            <ModulesPanel
              modules={result.module_breakdown}
              noun={noun}
              onUserSelect={onUserSelect}
            />
            {devices ? <DevicePanel devices={devices} /> : null}
          </div>
          <PagesPanel
            pages={result.top_pages}
            experiments={result.top_experiments ?? []}
            noun={noun}
          />
          <ActivityMixPanel items={result.activity_breakdown} />
        </div>
      </PanelGroup>

      <PanelGroup title={`${noun}名单`}>
        <div
          className={cn(
            'grid items-start gap-6',
            lapsedUsers && 'xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
          )}
        >
          <RankingPanel
            users={result.top_users}
            noun={noun}
            limit={limit}
            onLimitChange={onLimitChange}
            onUserSelect={onUserSelect}
          />
          {lapsedUsers ? (
            <LapsedPanel
              users={lapsedUsers}
              total={audience?.lapsed_users ?? lapsedUsers.length}
              noun={noun}
              onUserSelect={onLapsedUserSelect}
            />
          ) : null}
        </div>
      </PanelGroup>
    </>
  );
}

function ActivitySkeleton({ noun }: { noun: string }) {
  const block = 'rounded-md bg-clay-surface-card';

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={`正在加载${noun}活动`}
      className="animate-pulse motion-reduce:animate-none"
    >
      <div className="mb-4 flex h-11 items-center justify-between">
        <div className={cn(block, 'h-4 w-64')} />
        <div className={cn(block, 'hidden h-11 w-52 rounded-xl sm:block')} />
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-clay-surface-strong bg-clay-surface-strong lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="h-32 bg-white p-4 sm:px-6 sm:py-5"
          >
            <div className={cn(block, 'h-4 w-20')} />
            <div className={cn(block, 'mt-3 h-8 w-16')} />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="h-[30rem] rounded-2xl border border-clay-surface-strong bg-white" />
        <div className="h-[30rem] rounded-2xl border border-clay-surface-strong bg-white" />
      </div>
      <span className="sr-only">正在加载{noun}活动</span>
    </div>
  );
}
