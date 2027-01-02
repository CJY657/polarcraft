import type { ProjectActivityItem } from '@/lib/research.service';
import { getProjectStatusMeta } from '../../projectStatus';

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
