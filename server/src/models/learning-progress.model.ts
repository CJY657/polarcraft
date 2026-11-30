/**
 * Learning Progress Model
 * 实验与前沿应用学习进度数据模型（集合：user_learning_progress，每位用户一条文档）
 */

import type { Document } from 'mongodb';
import { getCollection } from '../database/connection.js';
import { normalizeDocument } from '../database/mongo.util.js';
import { generateId } from '../utils/crypto.util.js';
import type {
  LearningContentKind,
  LearningProgressEntryResponse,
  LearningProgressSnapshotResponse,
  PersistedProgressStatus,
  RecordLearningProgressVisitInput,
  UpdateLearningProgressStatusInput,
  UserLearningProgressRow,
} from '../types/learning-progress.types.js';

const progressCollection = () => getCollection('user_learning_progress');

const EXPERIMENT_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isValidLearningProgressId(value: string): boolean {
  return EXPERIMENT_ID_PATTERN.test(value) && !FORBIDDEN_OBJECT_KEYS.has(value);
}

function cleanOptionalText(value: string | null | undefined, maxLength = 200): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

function toIsoDateString(value: unknown, fallback = new Date(0)): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return fallback.toISOString();
}

export function createEmptyLearningProgressSnapshot(): LearningProgressSnapshotResponse {
  return {
    version: 1,
    items: {},
    lastVisitedExperimentId: null,
    lastVisitedContentId: null,
    updatedAt: null,
  };
}

function toSnapshotResponse(doc: UserLearningProgressRow | null): LearningProgressSnapshotResponse {
  if (!doc) {
    return createEmptyLearningProgressSnapshot();
  }

  const items: Record<string, LearningProgressEntryResponse> = {};
  if (doc.items && typeof doc.items === 'object' && !Array.isArray(doc.items)) {
    for (const [key, raw] of Object.entries(doc.items)) {
      if (!isValidLearningProgressId(key) || !raw || typeof raw !== 'object') {
        continue;
      }

      const experimentId =
        typeof raw.experiment_id === 'string' && isValidLearningProgressId(raw.experiment_id)
          ? raw.experiment_id
          : key;
      const contentKind: LearningContentKind =
        raw.content_kind === 'application' ? 'application' : 'experiment';
      const status: PersistedProgressStatus =
        raw.status === 'completed' ? 'completed' : 'in_progress';
      const visitedAt = toIsoDateString(raw.visited_at);
      const completedAt =
        status === 'completed' && raw.completed_at
          ? toIsoDateString(raw.completed_at, new Date(visitedAt))
          : undefined;
      const unitId = cleanOptionalText(raw.unit_id, 128);
      const titleZh = cleanOptionalText(raw.title_zh, 200);
      const titleEn = cleanOptionalText(raw.title_en, 200);

      items[experimentId] = {
        experimentId,
        ...(unitId ? { unitId } : {}),
        ...(titleZh ? { titleZh } : {}),
        ...(titleEn ? { titleEn } : {}),
        contentKind,
        status,
        visitedAt,
        ...(completedAt ? { completedAt } : {}),
      };
    }
  }

  const lastVisitedExperimentId =
    typeof doc.last_visited_experiment_id === 'string' &&
    isValidLearningProgressId(doc.last_visited_experiment_id) &&
    Object.prototype.hasOwnProperty.call(items, doc.last_visited_experiment_id)
      ? doc.last_visited_experiment_id
      : null;

  const lastVisitedContentId =
    typeof doc.last_visited_content_id === 'string' &&
    isValidLearningProgressId(doc.last_visited_content_id) &&
    Object.prototype.hasOwnProperty.call(items, doc.last_visited_content_id)
      ? doc.last_visited_content_id
      : null;

  return {
    version: 1,
    items,
    lastVisitedExperimentId,
    lastVisitedContentId,
    updatedAt: doc.updated_at ? toIsoDateString(doc.updated_at) : null,
  };
}

function buildUpsertPipeline(params: {
  userId: string;
  experimentId: string;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind: LearningContentKind;
  mode: 'visit' | 'status';
  targetStatus?: PersistedProgressStatus;
  now: Date;
  generatedId: string;
}): Document[] {
  const {
    userId,
    experimentId,
    unitId,
    titleZh,
    titleEn,
    contentKind,
    mode,
    targetStatus = 'in_progress',
    now,
    generatedId,
  } = params;

  const statusExpr =
    mode === 'visit'
      ? {
          $cond: [{ $eq: ['$$existing.status', 'completed'] }, 'completed', 'in_progress'],
        }
      : targetStatus;

  const completedAtExpr =
    mode === 'visit'
      ? {
          $cond: [
            { $eq: ['$$existing.status', 'completed'] },
            { $ifNull: ['$$existing.completed_at', now] },
            null,
          ],
        }
      : targetStatus === 'completed'
        ? now
        : null;

  return [
    {
      $set: {
        id: { $ifNull: ['$id', generatedId] },
        user_id: { $literal: userId },
        items: {
          $let: {
            vars: {
              currentItems: { $ifNull: ['$items', {}] },
              existing: {
                $getField: {
                  field: { $literal: experimentId },
                  input: { $ifNull: ['$items', {}] },
                },
              },
            },
            in: {
              $setField: {
                field: { $literal: experimentId },
                input: '$$currentItems',
                value: {
                  experiment_id: { $literal: experimentId },
                  unit_id:
                    unitId !== undefined
                      ? { $literal: unitId }
                      : { $ifNull: ['$$existing.unit_id', null] },
                  title_zh:
                    titleZh !== undefined
                      ? { $literal: titleZh }
                      : { $ifNull: ['$$existing.title_zh', null] },
                  title_en:
                    titleEn !== undefined
                      ? { $literal: titleEn }
                      : { $ifNull: ['$$existing.title_en', null] },
                  content_kind: contentKind,
                  status: statusExpr,
                  visited_at: now,
                  completed_at: completedAtExpr,
                },
              },
            },
          },
        },
        last_visited_experiment_id:
          contentKind === 'experiment'
            ? { $literal: experimentId }
            : { $ifNull: ['$last_visited_experiment_id', null] },
        last_visited_content_id: { $literal: experimentId },
        created_at: { $ifNull: ['$created_at', now] },
        updated_at: now,
      },
    },
  ];
}

async function runAtomicUpsert(
  userId: string,
  buildPipeline: (now: Date, generatedId: string) => Document[],
): Promise<LearningProgressSnapshotResponse> {
  const execute = async () => {
    const pipeline = buildPipeline(new Date(), generateId());
    return normalizeDocument<UserLearningProgressRow>(
      await progressCollection().findOneAndUpdate({ user_id: userId }, pipeline, {
        upsert: true,
        returnDocument: 'after',
      }),
    );
  };

  try {
    return toSnapshotResponse(await execute());
  } catch (error) {
    // 并发首次写入同一用户时唯一索引可能触发 11000，重试即可命中已存在文档并原子更新
    if ((error as { code?: number })?.code === 11000) {
      return toSnapshotResponse(await execute());
    }
    throw error;
  }
}

export class LearningProgressModel {
  static async getByUserId(userId: string): Promise<LearningProgressSnapshotResponse> {
    const doc = normalizeDocument<UserLearningProgressRow>(
      await progressCollection().findOne({ user_id: userId }),
    );
    return toSnapshotResponse(doc);
  }

  static async recordVisit(
    userId: string,
    input: RecordLearningProgressVisitInput,
  ): Promise<LearningProgressSnapshotResponse> {
    const experimentId = input.experimentId.trim();
    if (!isValidLearningProgressId(experimentId)) {
      throw new Error('Invalid experimentId');
    }

    const contentKind: LearningContentKind =
      input.contentKind === 'application' ? 'application' : 'experiment';
    const unitId = cleanOptionalText(input.unitId, 128);
    const titleZh = cleanOptionalText(input.titleZh, 200);
    const titleEn = cleanOptionalText(input.titleEn, 200);

    return runAtomicUpsert(userId, (now, generatedId) =>
      buildUpsertPipeline({
        userId,
        experimentId,
        unitId,
        titleZh,
        titleEn,
        contentKind,
        mode: 'visit',
        now,
        generatedId,
      }),
    );
  }

  static async updateStatus(
    userId: string,
    input: UpdateLearningProgressStatusInput,
  ): Promise<LearningProgressSnapshotResponse> {
    const experimentId = input.experimentId.trim();
    if (!isValidLearningProgressId(experimentId)) {
      throw new Error('Invalid experimentId');
    }

    const contentKind: LearningContentKind =
      input.contentKind === 'application' ? 'application' : 'experiment';
    const targetStatus: PersistedProgressStatus =
      input.status === 'completed' ? 'completed' : 'in_progress';
    const unitId = cleanOptionalText(input.unitId, 128);
    const titleZh = cleanOptionalText(input.titleZh, 200);
    const titleEn = cleanOptionalText(input.titleEn, 200);

    return runAtomicUpsert(userId, (now, generatedId) =>
      buildUpsertPipeline({
        userId,
        experimentId,
        unitId,
        titleZh,
        titleEn,
        contentKind,
        mode: 'status',
        targetStatus,
        now,
        generatedId,
      }),
    );
  }

  static async removeCourses(courseIds: string[]): Promise<void> {
    const validIds = [
      ...new Set(courseIds.map((id) => id.trim()).filter(isValidLearningProgressId)),
    ];
    if (validIds.length === 0) {
      return;
    }

    let unsetItemsExpr: Document = { $ifNull: ['$items', {}] };
    for (const courseId of validIds) {
      unsetItemsExpr = {
        $unsetField: {
          field: { $literal: courseId },
          input: unsetItemsExpr,
        },
      };
    }

    const now = new Date();
    await progressCollection().updateMany(
      {
        $or: [
          { last_visited_experiment_id: { $in: validIds } },
          { last_visited_content_id: { $in: validIds } },
          ...validIds.map((courseId) => ({ [`items.${courseId}`]: { $exists: true } })),
        ],
      },
      [
        {
          $set: {
            items: unsetItemsExpr,
            last_visited_experiment_id: {
              $cond: [
                { $in: ['$last_visited_experiment_id', validIds] },
                null,
                '$last_visited_experiment_id',
              ],
            },
            last_visited_content_id: {
              $cond: [
                { $in: ['$last_visited_content_id', validIds] },
                null,
                '$last_visited_content_id',
              ],
            },
            updated_at: now,
          },
        },
      ],
    );
  }
}
