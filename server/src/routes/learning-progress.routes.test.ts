import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

const mocks = vi.hoisted(() => ({
  getByUserId: vi.fn(),
  recordVisit: vi.fn(),
  updateStatus: vi.fn(),
}));

vi.mock('../models/learning-progress.model.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../models/learning-progress.model.js')>();
  return {
    ...actual,
    LearningProgressModel: {
      getByUserId: mocks.getByUserId,
      recordVisit: mocks.recordVisit,
      updateStatus: mocks.updateStatus,
    },
  };
});

vi.mock('../utils/logger.js', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    error: vi.fn(),
  },
}));

import { LearningProgressController } from '../controllers/learning-progress.controller.js';
import learningProgressRoutes from './learning-progress.routes.js';

function createResponse() {
  return {
    locals: {},
    success: vi.fn(),
    error: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
}

describe('LearningProgressController & routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers GET /, POST /visits, and PUT /items/:experimentId behind authentication', () => {
    const routeLayers = learningProgressRoutes.stack
      .map((layer) => (layer as { route?: { path: string; methods: Record<string, boolean> } }).route)
      .filter((route): route is { path: string; methods: Record<string, boolean> } => Boolean(route));

    expect(routeLayers.map((r) => ({ path: r.path, methods: r.methods }))).toEqual([
      { path: '/', methods: { get: true } },
      { path: '/visits', methods: { post: true } },
      { path: '/items/:experimentId', methods: { put: true } },
    ]);

    const firstRouteIndex = learningProgressRoutes.stack.findIndex(
      (layer) => Boolean((layer as { route?: unknown }).route),
    );
    expect(firstRouteIndex).toBeGreaterThan(0);
  });

  it('returns the current user progress snapshot in getMyProgress', async () => {
    const snapshot = {
      version: 1 as const,
      items: {},
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
      updatedAt: null,
    };
    mocks.getByUserId.mockResolvedValue(snapshot);
    const res = createResponse();

    await LearningProgressController.getMyProgress(
      { user: { sub: 'learner-1', role: 'user' } } as unknown as Request,
      res as unknown as Response,
    );

    expect(mocks.getByUserId).toHaveBeenCalledWith('learner-1');
    expect(res.success).toHaveBeenCalledWith(snapshot);
  });

  it('records visits and updates completion status for the authenticated user', async () => {
    const updatedSnapshot = {
      version: 1 as const,
      items: {
        'exp-1': {
          experimentId: 'exp-1',
          contentKind: 'experiment' as const,
          status: 'completed' as const,
          visitedAt: '2026-11-24T12:00:00.000Z',
          completedAt: '2026-11-24T12:00:00.000Z',
        },
      },
      lastVisitedExperimentId: 'exp-1',
      lastVisitedContentId: 'exp-1',
      updatedAt: '2026-11-24T12:00:00.000Z',
    };
    mocks.recordVisit.mockResolvedValue(updatedSnapshot);
    mocks.updateStatus.mockResolvedValue(updatedSnapshot);

    const visitRes = createResponse();
    await LearningProgressController.recordVisit(
      {
        user: { sub: 'learner-1', role: 'user' },
        body: { experimentId: 'exp-1', unitId: 'unit-1', contentKind: 'experiment' },
      } as unknown as Request,
      visitRes as unknown as Response,
    );
    expect(mocks.recordVisit).toHaveBeenCalledWith('learner-1', {
      experimentId: 'exp-1',
      unitId: 'unit-1',
      titleZh: undefined,
      titleEn: undefined,
      contentKind: 'experiment',
    });
    expect(visitRes.success).toHaveBeenCalledWith(updatedSnapshot, '学习进度已更新');

    const statusRes = createResponse();
    await LearningProgressController.updateItemStatus(
      {
        user: { sub: 'learner-1', role: 'user' },
        params: { experimentId: 'exp-1' },
        body: { status: 'completed', contentKind: 'experiment' },
      } as unknown as Request,
      statusRes as unknown as Response,
    );
    expect(mocks.updateStatus).toHaveBeenCalledWith('learner-1', {
      experimentId: 'exp-1',
      status: 'completed',
      unitId: undefined,
      titleZh: undefined,
      titleEn: undefined,
      contentKind: 'experiment',
    });
    expect(statusRes.success).toHaveBeenCalledWith(updatedSnapshot, '学习完成状态已更新');
  });

  it('rejects invalid experimentId or status via route validation middleware', async () => {
    const postLayer = learningProgressRoutes.stack.find(
      (layer) => (layer as { route?: { path: string } }).route?.path === '/visits',
    ) as { route: { stack: Array<{ handle: (req: any, res: any, next: any) => unknown }> } };

    const reqInvalidVisit: Record<string, unknown> = {
      user: { sub: 'learner-1', role: 'user' },
      body: { experimentId: 'nested.key', contentKind: 'experiment' },
      params: {},
      query: {},
      headers: {},
    };
    const resInvalidVisit = createResponse();

    for (const item of postLayer.route.stack) {
      let advanced = false;
      await item.handle(reqInvalidVisit, resInvalidVisit, () => {
        advanced = true;
      });
      if (!advanced) {
        break;
      }
    }

    expect(resInvalidVisit.status).toHaveBeenCalledWith(400);
    expect(mocks.recordVisit).not.toHaveBeenCalled();

    const putLayer = learningProgressRoutes.stack.find(
      (layer) => (layer as { route?: { path: string } }).route?.path === '/items/:experimentId',
    ) as { route: { stack: Array<{ handle: (req: any, res: any, next: any) => unknown }> } };

    const reqInvalidStatus: Record<string, unknown> = {
      user: { sub: 'learner-1', role: 'user' },
      body: { status: 'not_a_valid_status' },
      params: { experimentId: 'exp-1' },
      query: {},
      headers: {},
    };
    const resInvalidStatus = createResponse();

    for (const item of putLayer.route.stack) {
      let advanced = false;
      await item.handle(reqInvalidStatus, resInvalidStatus, () => {
        advanced = true;
      });
      if (!advanced) {
        break;
      }
    }

    expect(resInvalidStatus.status).toHaveBeenCalledWith(400);
    expect(mocks.updateStatus).not.toHaveBeenCalled();
  });
});
