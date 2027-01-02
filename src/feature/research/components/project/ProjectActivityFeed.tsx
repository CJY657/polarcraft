/**
 * Project Activity Feed
 * 课题最近动态
 *
 * 在右侧栏展示活动日志的最近若干条记录（阶段推进、讨论留言、任务完成、添加课题产出、
 * 成员入组、同伴评审、会议安排与组长交接），使用单层竖向时间线连接事件节点，
 * 让成员与登录访客快速读清课题组的演化脉络。
 */

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

import { formatUserIdentity, getUserIdentityInitial } from '@/lib/identity';
import { researchApi, type ProjectActivityItem } from '@/lib/research.service';
import { getProjectStatusMeta } from '../../projectLifecycle';
import { ResearchSectionCard } from '../shared/ResearchSectionCard';

const DEFAULT_ACTIVITY_LIMIT = 15;

interface ProjectActivityFeedProps {
  projectId: string;
  limit?: number;
}

export function getActivityLabel(item: ProjectActivityItem): string {
  const changes = (item.changes ?? {}) as Record<string, unknown>;

  switch (item.action) {
    case 'project_status_changed': {
      const from = getProjectStatusMeta(String(changes.from_status ?? '')).label;
      const to = getProjectStatusMeta(String(changes.to_status ?? '')).label;
      return `把课题阶段从「${from}」推进到「${to}」`;
    }
    case 'add_comment':
      return changes.parent_comment_id ? '回复了讨论留言' : '发布了讨论留言';
    case 'task_created':
      return typeof changes.title === 'string' && changes.title
        ? `创建了任务「${changes.title}」`
        : '创建了任务';
    case 'task_completed':
      return typeof changes.title === 'string' && changes.title
        ? `完成了任务「${changes.title}」`
        : '完成了任务';
    case 'evidence_created':
      return typeof changes.title === 'string' && changes.title
        ? `添加了课题产出「${changes.title}」`
        : '添加了课题产出';
    case 'evidence_updated':
      return typeof changes.title === 'string' && changes.title
        ? `更新了课题产出「${changes.title}」`
        : '更新了课题产出';
    case 'member_joined': {
      const desiredRole =
        typeof changes.desired_role === 'string' && changes.desired_role.trim()
          ? `（分工：${changes.desired_role.trim()}）`
          : '';
      return changes.added_by ? `重返了课题组${desiredRole}` : `加入了课题组${desiredRole}`;
    }
    case 'review_submitted':
      return '提交了同伴评审';
    case 'meeting_scheduled':
      return typeof changes.title === 'string' && changes.title
        ? `安排了会议「${changes.title}」`
        : '安排了会议';
    case 'meeting_minutes_archived':
      return typeof changes.title === 'string' && changes.title
        ? `归档了会议纪要「${changes.title}」`
        : '归档了会议纪要';
    case 'project_leadership_transferred':
      return '接受邀请，接任组长';
    case 'create_node':
      return '添加了画布节点';
    case 'delete_node':
      return '移除了画布节点';
    case 'create_edge':
      return '添加了画布关联';
    default:
      return '更新了课题内容';
  }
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
  const [activities, setActivities] = useState<ProjectActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadActivities = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const items = await researchApi.getProjectActivity(projectId, limit);
      setActivities(items);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '加载最近动态失败');
    } finally {
      setIsLoading(false);
    }
  }, [projectId, limit]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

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
