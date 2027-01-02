/**
 * Project Activity Feed
 * 课题最近动态
 *
 * 在右侧栏展示活动日志的最近若干条记录（阶段推进、讨论留言、任务完成、添加课题产出、
 * 成员入组、同伴评审、会议安排与组长交接），使用单层竖向时间线连接事件节点，
 * 让成员与登录访客快速读清课题组的演化脉络。
 */

import { useAsyncResource } from '@/hooks/useAsyncResource';
import { getActivityLabel } from './projectActivityLabel';
import { useCallback } from 'react';
import { RefreshCw } from 'lucide-react';

import { formatUserIdentity, getUserIdentityInitial } from '@/lib/identity';
import { researchApi } from '@/lib/research.service';
import { ResearchSectionCard } from '../shared/ResearchSectionCard';

const DEFAULT_ACTIVITY_LIMIT = 15;

interface ProjectActivityFeedProps {
  projectId: string;
  limit?: number;
}

function formatActivityTime(value: string): string {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) {
    return '';
  }

  const diffMinutes = Math.floor((Date.now() - time) / 60_000);
  if (diffMinutes < 1) {
    return '刚刚';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} 分钟前`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} 小时前`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} 天前`;
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

export function ProjectActivityFeed({ projectId, limit = DEFAULT_ACTIVITY_LIMIT }: ProjectActivityFeedProps) {
  const fetchActivities = useCallback(
    () => researchApi.getProjectActivity(projectId, limit),
    [projectId, limit],
  );
  const { data: activitiesData, error: loadError, isLoading, reload: loadActivities } =
    useAsyncResource(fetchActivities, '加载最近动态失败');
  const activities = activitiesData ?? [];

  return (
    <ResearchSectionCard
      title="最近动态"
      actions={
        <button
          type="button"
          onClick={() => void loadActivities()}
          disabled={isLoading}
          className="research-button inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg text-[var(--research-muted)] disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="刷新最近动态"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin motion-reduce:animate-none' : ''}`}
            strokeWidth={1.5}
          />
        </button>
      }
    >
      {isLoading && (
        <div aria-busy="true" className="grid gap-2.5">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-12 animate-pulse rounded-lg bg-[var(--research-head)] motion-reduce:animate-none"
            />
          ))}
        </div>
      )}

      {!isLoading && loadError && (
        <div className="research-panel-soft flex flex-col items-start gap-2.5 rounded-lg px-3.5 py-3 text-[14px] text-[var(--research-muted)]">
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => void loadActivities()}
            className="research-button inline-flex min-h-[44px] items-center justify-center rounded-lg px-3.5 text-sm font-medium"
          >
            重试
          </button>
        </div>
      )}

      {!isLoading && !loadError && activities.length === 0 && (
        <p className="research-panel-soft rounded-lg px-3.5 py-3 text-[14px] leading-6 text-[var(--research-muted)]">
          还没有动态记录
        </p>
      )}

      {!isLoading && !loadError && activities.length > 0 && (
        <ol className="relative ml-3.5 border-l border-[var(--research-line)] pl-5">
          {activities.map((item) => {
            const actorName = formatUserIdentity(item, '成员');

            return (
              <li
                key={item.id}
                className="relative pb-4 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[2.125rem] top-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--research-line)] bg-[var(--research-chip)] text-[13px] font-medium text-[var(--research-muted)]"
                >
                  {getUserIdentityInitial(item, '员')}
                </span>
                <div className="min-w-0">
                  <p className="break-words text-[0.9375rem] leading-6 text-[var(--paper-foreground)]">
                    <span className="font-medium">{actorName}</span>{' '}
                    <span className="text-[var(--research-muted)]">{getActivityLabel(item)}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] tabular-nums text-[var(--research-muted)]">
                    {formatActivityTime(item.created_at)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </ResearchSectionCard>
  );
}
