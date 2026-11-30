/**
 * Learning Progress Types
 * 实验与前沿应用学习进度类型定义
 */

export type LearningContentKind = 'experiment' | 'application';
export type PersistedProgressStatus = 'in_progress' | 'completed';

export interface LearningProgressItemRow {
  experiment_id: string;
  unit_id: string | null;
  title_zh: string | null;
  title_en: string | null;
  content_kind: LearningContentKind;
  status: PersistedProgressStatus;
  visited_at: Date;
  completed_at: Date | null;
}

export interface UserLearningProgressRow {
  id: string;
  user_id: string;
  items: Record<string, LearningProgressItemRow>;
  last_visited_experiment_id: string | null;
  last_visited_content_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface LearningProgressEntryResponse {
  experimentId: string;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind: LearningContentKind;
  status: PersistedProgressStatus;
  visitedAt: string;
  completedAt?: string;
}

export interface LearningProgressSnapshotResponse {
  version: 1;
  items: Record<string, LearningProgressEntryResponse>;
  lastVisitedExperimentId: string | null;
  lastVisitedContentId: string | null;
  updatedAt: string | null;
}

export interface RecordLearningProgressVisitInput {
  experimentId: string;
  unitId?: string | null;
  titleZh?: string | null;
  titleEn?: string | null;
  contentKind?: LearningContentKind;
}

export interface UpdateLearningProgressStatusInput extends RecordLearningProgressVisitInput {
  status: PersistedProgressStatus;
}
