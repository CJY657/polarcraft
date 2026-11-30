/**
 * Learning Progress Service
 * 实验与前沿应用学习进度 API 客户端（后端持久化至 MongoDB）
 */

import { api, unwrapApiData } from './api';

export type LearningContentKind = 'experiment' | 'application';
export type PersistedExperimentProgressStatus = 'in_progress' | 'completed';

export interface ExperimentProgressEntry {
  experimentId: string;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind: LearningContentKind;
  status: PersistedExperimentProgressStatus;
  visitedAt: string;
  completedAt?: string;
}

export interface LearningProgressSnapshot {
  version: 1;
  items: Record<string, ExperimentProgressEntry>;
  lastVisitedExperimentId: string | null;
  lastVisitedContentId: string | null;
  updatedAt?: string | null;
}

export interface RecordLearningProgressInput {
  experimentId: string;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind?: LearningContentKind;
}

export interface UpdateLearningProgressStatusPayload {
  status: PersistedExperimentProgressStatus;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind?: LearningContentKind;
}

export const learningProgressApi = {
  async getProgress(): Promise<LearningProgressSnapshot> {
    const response = await api.get<LearningProgressSnapshot>('/api/learning-progress');
    return unwrapApiData(response, '获取学习进度失败');
  },

  async recordVisit(input: RecordLearningProgressInput): Promise<LearningProgressSnapshot> {
    const response = await api.post<LearningProgressSnapshot>(
      '/api/learning-progress/visits',
      input,
    );
    return unwrapApiData(response, '记录学习访问进度失败');
  },

  async updateItemStatus(
    experimentId: string,
    payload: UpdateLearningProgressStatusPayload,
  ): Promise<LearningProgressSnapshot> {
    const response = await api.put<LearningProgressSnapshot>(
      `/api/learning-progress/items/${encodeURIComponent(experimentId)}`,
      payload,
    );
    return unwrapApiData(response, '更新学习完成状态失败');
  },
};
