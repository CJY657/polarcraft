import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();

vi.mock('./api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      get: (...args: unknown[]) => mockGet(...args),
      post: (...args: unknown[]) => mockPost(...args),
      put: (...args: unknown[]) => mockPut(...args),
    },
  };
});

import { learningProgressApi } from './learning-progress.service';

const SAMPLE_SNAPSHOT = {
  version: 1 as const,
  items: {
    'exp-1': {
      experimentId: 'exp-1',
      contentKind: 'experiment' as const,
      status: 'completed' as const,
      visitedAt: '2026-11-24T10:00:00.000Z',
      completedAt: '2026-11-24T10:05:00.000Z',
    },
  },
  lastVisitedExperimentId: 'exp-1',
  lastVisitedContentId: 'exp-1',
  updatedAt: '2026-11-24T10:05:00.000Z',
};

describe('learningProgressApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches, records visits, and updates item completion status against /api/learning-progress', async () => {
    mockGet.mockResolvedValue({ success: true, data: SAMPLE_SNAPSHOT });
    mockPost.mockResolvedValue({ success: true, data: SAMPLE_SNAPSHOT });
    mockPut.mockResolvedValue({ success: true, data: SAMPLE_SNAPSHOT });

    await expect(learningProgressApi.getProgress()).resolves.toEqual(SAMPLE_SNAPSHOT);
    expect(mockGet).toHaveBeenCalledWith('/api/learning-progress');

    await expect(
      learningProgressApi.recordVisit({ experimentId: 'exp-1', contentKind: 'experiment' }),
    ).resolves.toEqual(SAMPLE_SNAPSHOT);
    expect(mockPost).toHaveBeenCalledWith('/api/learning-progress/visits', {
      experimentId: 'exp-1',
      contentKind: 'experiment',
    });

    await expect(
      learningProgressApi.updateItemStatus('exp-1', {
        status: 'completed',
        contentKind: 'experiment',
      }),
    ).resolves.toEqual(SAMPLE_SNAPSHOT);
    expect(mockPut).toHaveBeenCalledWith('/api/learning-progress/items/exp-1', {
      status: 'completed',
      contentKind: 'experiment',
    });
  });
});
