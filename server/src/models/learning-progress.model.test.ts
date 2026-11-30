import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getCollection } from '../database/connection.js';
import { startMemoryDatabase, type MemoryDatabase } from '../test/memory-database.js';
import { CourseModel } from './course.model.js';
import {
  LearningProgressModel,
  isValidLearningProgressId,
} from './learning-progress.model.js';

describe('LearningProgressModel (MongoDB)', () => {
  let database: MemoryDatabase;

  beforeAll(async () => {
    database = await startMemoryDatabase();
  }, 120_000);

  beforeEach(async () => {
    await database.clear();
  });

  afterAll(async () => {
    await database?.stop();
  });

  it('returns an empty snapshot without writing when user has no progress yet', async () => {
    const snapshot = await LearningProgressModel.getByUserId('user-empty');

    expect(snapshot).toEqual({
      version: 1,
      items: {},
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
      updatedAt: null,
    });
    expect(await getCollection('user_learning_progress').countDocuments({})).toBe(0);
  });

  it('persists visits, completion toggles, and revisit preservation in MongoDB', async () => {
    const visited = await LearningProgressModel.recordVisit('user-a', {
      experimentId: 'exp-1',
      unitId: 'unit-1',
      titleZh: '冰洲石实验',
      contentKind: 'experiment',
    });

    expect(visited.items['exp-1']?.status).toBe('in_progress');
    expect(visited.items['exp-1']?.completedAt).toBeUndefined();
    expect(visited.lastVisitedExperimentId).toBe('exp-1');
    expect(visited.lastVisitedContentId).toBe('exp-1');

    const completed = await LearningProgressModel.updateStatus('user-a', {
      experimentId: 'exp-1',
      status: 'completed',
      unitId: 'unit-1',
      titleZh: '冰洲石实验',
      contentKind: 'experiment',
    });

    expect(completed.items['exp-1']?.status).toBe('completed');
    const firstCompletedAt = completed.items['exp-1']?.completedAt;
    expect(firstCompletedAt).toBeTruthy();

    // Revisiting a completed item must preserve completed status and completedAt
    const revisited = await LearningProgressModel.recordVisit('user-a', {
      experimentId: 'exp-1',
      titleEn: 'Calcite Birefringence',
      contentKind: 'experiment',
    });

    expect(revisited.items['exp-1']?.status).toBe('completed');
    expect(revisited.items['exp-1']?.completedAt).toBe(firstCompletedAt);
    expect(revisited.items['exp-1']?.unitId).toBe('unit-1');
    expect(revisited.items['exp-1']?.titleZh).toBe('冰洲石实验');
    expect(revisited.items['exp-1']?.titleEn).toBe('Calcite Birefringence');

    // Marking back as in_progress clears completedAt
    const reopened = await LearningProgressModel.updateStatus('user-a', {
      experimentId: 'exp-1',
      status: 'in_progress',
      contentKind: 'experiment',
    });

    expect(reopened.items['exp-1']?.status).toBe('in_progress');
    expect(reopened.items['exp-1']?.completedAt).toBeUndefined();

    // Reading directly via getByUserId reflects the persisted state
    const reloaded = await LearningProgressModel.getByUserId('user-a');
    expect(reloaded.items['exp-1']?.status).toBe('in_progress');
    expect(await getCollection('user_learning_progress').countDocuments({ user_id: 'user-a' })).toBe(1);
  });

  it('keeps application visits separate from lastVisitedExperimentId and isolates users', async () => {
    await LearningProgressModel.recordVisit('user-a', {
      experimentId: 'exp-1',
      contentKind: 'experiment',
    });
    const afterApp = await LearningProgressModel.recordVisit('user-a', {
      experimentId: 'app-1',
      titleZh: '穆勒显微镜',
      contentKind: 'application',
    });

    expect(afterApp.lastVisitedExperimentId).toBe('exp-1');
    expect(afterApp.lastVisitedContentId).toBe('app-1');
    expect(afterApp.items['app-1']?.contentKind).toBe('application');

    const userBSnapshot = await LearningProgressModel.getByUserId('user-b');
    expect(userBSnapshot.items).toEqual({});
    expect(userBSnapshot.lastVisitedExperimentId).toBeNull();
  });

  it('handles concurrent updates for the same user without losing sibling items', async () => {
    await Promise.all([
      LearningProgressModel.recordVisit('user-concurrent', {
        experimentId: 'exp-1',
        contentKind: 'experiment',
      }),
      LearningProgressModel.updateStatus('user-concurrent', {
        experimentId: 'exp-2',
        status: 'completed',
        contentKind: 'experiment',
      }),
      LearningProgressModel.recordVisit('user-concurrent', {
        experimentId: 'app-1',
        contentKind: 'application',
      }),
    ]);

    const snapshot = await LearningProgressModel.getByUserId('user-concurrent');
    expect(snapshot.items['exp-1']?.status).toBe('in_progress');
    expect(snapshot.items['exp-2']?.status).toBe('completed');
    expect(snapshot.items['app-1']?.status).toBe('in_progress');
  });

  it('cleans up deleted courses and resets dangling lastVisited pointers when courses are deleted', async () => {
    await getCollection('courses').insertOne({
      id: 'exp-delete-me',
      unit_id: 'unit-1',
      title_zh: '待删除实验',
      title_en: null,
      description_zh: null,
      description_en: null,
      cover_image: null,
      color: '#0ea5e9',
      sort_order: 0,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await LearningProgressModel.updateStatus('user-a', {
      experimentId: 'exp-keep',
      status: 'completed',
      contentKind: 'experiment',
    });
    await LearningProgressModel.recordVisit('user-a', {
      experimentId: 'exp-delete-me',
      contentKind: 'experiment',
    });

    await CourseModel.deleteCoursesByIds(['exp-delete-me']);

    const snapshot = await LearningProgressModel.getByUserId('user-a');
    expect(snapshot.items['exp-delete-me']).toBeUndefined();
    expect(snapshot.items['exp-keep']?.status).toBe('completed');
    expect(snapshot.lastVisitedExperimentId).toBeNull();
    expect(snapshot.lastVisitedContentId).toBeNull();
  });

  it('rejects unsafe or malformed experiment identifiers', async () => {
    expect(isValidLearningProgressId('exp-1_ok')).toBe(true);
    expect(isValidLearningProgressId('__proto__')).toBe(false);
    expect(isValidLearningProgressId('nested.path')).toBe(false);
    expect(isValidLearningProgressId('$operator')).toBe(false);
    expect(isValidLearningProgressId('')).toBe(false);

    await expect(
      LearningProgressModel.recordVisit('user-a', { experimentId: 'nested.path' }),
    ).rejects.toThrow('Invalid experimentId');
  });
});
