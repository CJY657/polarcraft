import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  FlaskConical,
  GraduationCap,
  Mail,
} from 'lucide-react';

import { UserTypeTag } from '@/feature/admin/components/activity/ActivityPrimitives';
import type {
  AdminUserActivityResponse,
  AdminUserDetail,
} from '@/lib/admin-user.service';
import { formatDateTime, formatShortDateTime } from '@/lib/datetime.util';
import { cn } from '@/utils/classNames';

const RANGE_PRESETS = [7, 30, 90, 180, 365] as const;

export type ActivityDateRange = { start: string; end: string };

function formatMonth(value: string): string {
  const [year, month] = value.split('-');
  if (!year || !month) return value;
  return `${year}年${Number.parseInt(month, 10)}月`;
}

export function LearnerIdentityHeader({
  userId,
  detail,
  profile,
  range,
  draftRange,
  today,
  validationError,
  draftUnchanged,
  isLoading,
  presetRangeForDays,
  onSelectPreset,
  onDraftChange,
  onApplyCustomRange,
}: {
  userId: string;
  detail: AdminUserActivityResponse | null;
  profile: AdminUserDetail | null;
  range: ActivityDateRange;
  draftRange: ActivityDateRange;
  today: string;
  validationError: string | null;
  draftUnchanged: boolean;
  isLoading: boolean;
  presetRangeForDays: (days: number) => ActivityDateRange;
  onSelectPreset: (days: number) => void;
  onDraftChange: (next: ActivityDateRange) => void;
  onApplyCustomRange: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [userId]);

  const avatarUrl = detail?.account?.avatar_url ?? profile?.user.avatar_url ?? null;
  const displayName = detail?.display_name || '用户活动详情';
  const role = detail?.account?.role ?? profile?.user.role;
  const isActive = detail?.account?.is_active ?? profile?.user.is_active;
  const email = detail?.account?.email ?? profile?.user.email ?? null;
  const emailVerified = detail?.account?.email_verified ?? profile?.user.email_verified ?? false;
  const createdAt = detail?.account?.created_at ?? profile?.user.created_at ?? null;
  const lastLoginAt = detail?.account?.last_login_at ?? profile?.user.last_login_at ?? null;
  const latestEducation = profile?.educations[0] ?? null;
  const memberships = profile?.research.memberships ?? [];
  const monogram = displayName.trim().slice(0, 1).toUpperCase() || '用';

  const handleCopyId = async () => {
    if (!userId) return;
    try {
      await navigator.clipboard.writeText(userId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // 剪贴板不可用时静默降级
    }
  };

  const hasDossier = Boolean(
    detail && (email || createdAt || lastLoginAt || latestEducation || memberships.length > 0),
  );

  return (
    <header className="mt-4 overflow-hidden rounded-2xl border border-clay-surface-strong bg-white">
      <div className="flex flex-col gap-6 p-5 sm:p-6 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-clay-surface-card text-xl font-semibold text-clay-teal">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{monogram}</span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="break-words text-2xl font-semibold tracking-tight text-clay-ink sm:text-3xl">
                {displayName}
              </h1>
              {detail ? <UserTypeTag userType={detail.user_type} /> : null}
              {detail && role === 'admin' ? (
                <span className="inline-flex whitespace-nowrap rounded-md bg-clay-surface-card px-2 py-0.5 text-xs font-medium text-clay-ink">
                  管理员
                </span>
              ) : null}
              {detail && isActive === false ? (
                <span className="inline-flex whitespace-nowrap rounded-md bg-exp-danger/10 px-2 py-0.5 text-xs font-medium text-exp-danger">
                  已停用
                </span>
              ) : null}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-clay-muted">
              {detail?.username ? (
                <span>账号 {detail.username}</span>
              ) : null}
              {userId ? (
                <button
                  type="button"
                  onClick={() => void handleCopyId()}
                  aria-label="复制用户 ID"
                  className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 font-mono text-xs text-clay-muted transition-colors hover:bg-clay-surface-soft hover:text-clay-ink focus-visible:outline-2 focus-visible:outline-clay-teal"
                >
                  <span>ID {userId.slice(0, 8)}</span>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-exp-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              ) : null}
              <span className="tabular-nums">
                {range.start} 至 {range.end}
              </span>
              {detail?.last_activity ? (
                <span className="tabular-nums">
                  最近活动 {formatShortDateTime(detail.last_activity)}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2.5 xl:w-auto xl:items-end">
          <div
            role="group"
            aria-label="统计时间范围"
            className="grid grid-cols-3 gap-0.5 rounded-xl border border-clay-surface-strong bg-clay-surface-soft p-0.5 sm:grid-cols-5"
          >
            {RANGE_PRESETS.map((days) => {
              const dates = presetRangeForDays(days);
              const selected =
                range.start === dates.start && range.end === dates.end;
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectPreset(days)}
                  className={cn(
                    'h-11 whitespace-nowrap rounded-[10px] px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal',
                    selected
                      ? 'bg-clay-ink font-semibold text-white'
                      : 'text-clay-body hover:bg-clay-surface-strong hover:text-clay-ink',
                  )}
                >
                  {days} 天
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm xl:justify-end">
            <input
              type="date"
              aria-label="开始日期"
              value={draftRange.start}
              max={today}
              onChange={(event) =>
                onDraftChange({ ...draftRange, start: event.target.value })
              }
              className="h-11 min-w-0 rounded-xl border border-clay-surface-strong bg-white px-3 text-sm tabular-nums text-clay-ink focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-clay-teal"
            />
            <span className="text-clay-muted" aria-hidden="true">至</span>
            <input
              type="date"
              aria-label="结束日期"
              value={draftRange.end}
              max={today}
              onChange={(event) =>
                onDraftChange({ ...draftRange, end: event.target.value })
              }
              className="h-11 min-w-0 rounded-xl border border-clay-surface-strong bg-white px-3 text-sm tabular-nums text-clay-ink focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-clay-teal"
            />
            <button
              type="button"
              aria-label="查询自定义日期"
              disabled={Boolean(validationError) || draftUnchanged || isLoading}
              onClick={onApplyCustomRange}
              className="h-11 shrink-0 rounded-xl bg-clay-ink px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-clay-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-teal disabled:cursor-not-allowed disabled:bg-clay-surface-strong disabled:text-clay-muted"
            >
              查询
            </button>
          </div>

          {validationError ? (
            <p role="alert" className="text-sm font-medium text-exp-danger">
              {validationError}
            </p>
          ) : null}
        </div>
      </div>

      {hasDossier ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-clay-surface-strong bg-clay-surface-soft px-5 py-3 text-[13px] text-clay-body sm:px-6">
          {email ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Mail className="h-4 w-4 shrink-0 text-clay-muted" aria-hidden="true" />
              <span className="truncate">{email}</span>
              <span
                className={cn(
                  'shrink-0 rounded px-1.5 py-0.5 text-xs font-medium',
                  emailVerified
                    ? 'bg-clay-mint/35 text-clay-teal'
                    : 'bg-clay-ochre/30 text-clay-ink',
                )}
              >
                {emailVerified ? '已验证' : '待验证'}
              </span>
            </span>
          ) : null}

          {latestEducation ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <GraduationCap className="h-4 w-4 shrink-0 text-clay-muted" aria-hidden="true" />
              <span className="truncate">
                {latestEducation.organization} · {latestEducation.major}
                {latestEducation.degree_level ? ` · ${latestEducation.degree_level}` : ''}
                {latestEducation.start_date ? `（${formatMonth(latestEducation.start_date)}起）` : ''}
              </span>
            </span>
          ) : null}

          {createdAt ? (
            <span className="tabular-nums text-clay-muted">
              注册于 {formatDateTime(createdAt)}
            </span>
          ) : null}

          {lastLoginAt ? (
            <span className="tabular-nums text-clay-muted">
              最后登录 {formatShortDateTime(lastLoginAt)}
            </span>
          ) : null}

          {memberships.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0 text-clay-muted" aria-hidden="true" />
              <span className="text-clay-muted">虚拟课题组</span>
              {memberships.slice(0, 4).map((membership) => (
                <Link
                  key={membership.project_id}
                  to={`/lab/projects/${encodeURIComponent(membership.project_id)}`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-clay-ink ring-1 ring-inset ring-clay-surface-strong transition-colors hover:bg-clay-surface-card focus-visible:outline-2 focus-visible:outline-clay-teal"
                >
                  <span className="max-w-40 truncate">
                    {membership.project_name || '未命名议题'}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 rounded px-1.5 py-0.5 text-xs',
                      membership.role === 'owner'
                        ? 'bg-clay-ochre/35 text-clay-ink'
                        : 'bg-clay-surface-card text-clay-muted',
                    )}
                  >
                    {membership.role === 'owner' ? '组长' : '成员'}
                  </span>
                </Link>
              ))}
              {memberships.length > 4 ? (
                <span className="text-xs text-clay-muted">
                  等 {memberships.length} 个议题
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
