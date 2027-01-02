export const PROJECT_LIFECYCLE_STATUSES = [
  'draft',
  'recruiting',
  'forming',
  'active',
  'review_pending',
  'showcased',
  'relay_open',
  'archived',
] as const;

export type ProjectStatus = (typeof PROJECT_LIFECYCLE_STATUSES)[number];

interface ProjectStatusMeta {
  label: string;
  /** Colour of the small status dot; the label itself stays in the text colour. */
  dot: string;
}

export const UNKNOWN_STATUS_DOT = 'var(--research-muted)';

const PROJECT_STATUS_META: Record<ProjectStatus, ProjectStatusMeta> = {
  draft: { label: '草稿', dot: 'var(--research-muted)' },
  recruiting: { label: '招募中', dot: 'var(--research-accent)' },
  forming: { label: '组队中', dot: '#8b74d9' },
  active: { label: '进行中', dot: '#2f9e7f' },
  review_pending: { label: '待评审', dot: '#d9a21b' },
  showcased: { label: '已展示', dot: '#f08a4b' },
  relay_open: { label: '接力开放', dot: '#2b7a78' },
  archived: { label: '已归档', dot: 'var(--research-muted)' },
};

export function getProjectStatusMeta(status: string): ProjectStatusMeta {
  if (status === 'completed') {
    return {
      ...PROJECT_STATUS_META.review_pending,
      label: '待评审（旧状态）',
    };
  }

  if (PROJECT_LIFECYCLE_STATUSES.includes(status as ProjectStatus)) {
    return PROJECT_STATUS_META[status as ProjectStatus];
  }

  return {
    label: `状态：${status || '未知'}`,
    dot: UNKNOWN_STATUS_DOT,
  };
}

export function getProjectStatusControlOptions(status: ProjectStatus, canRollback = false) {
  const currentIndex = PROJECT_LIFECYCLE_STATUSES.indexOf(status);
  return PROJECT_LIFECYCLE_STATUSES.map((value, index) => {
    const isCurrent = index === currentIndex;
    const isNext = index === currentIndex + 1;
    const isPrevious = canRollback && index < currentIndex;

    return {
      value,
      label: PROJECT_STATUS_META[value].label,
      disabled: canRollback ? false : !(isCurrent || isNext || isPrevious),
    };
  });
}
