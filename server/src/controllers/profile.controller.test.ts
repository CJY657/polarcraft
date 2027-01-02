import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockProfileModel, mockResearchModel, mockTopicViewService } = vi.hoisted(() => ({
  mockProfileModel: {
    getPublicProjectById: vi.fn(),
  },
  mockResearchModel: {
    getProjectEvidence: vi.fn(),
  },
  mockTopicViewService: {
    listPublicProjects: vi.fn(),
    getPublicDetail: vi.fn(),
  },
}));

vi.mock('../models/profile.model.js', () => ({
  ProfileModel: mockProfileModel,
}));

vi.mock('../models/research.model.js', () => ({
  ResearchModel: mockResearchModel,
}));

vi.mock('../services/topic-view.service.js', () => ({
  TopicViewService: mockTopicViewService,
}));

vi.mock('../utils/logger.js', () => ({
  logger: {
    error: vi.fn(),
  },
}));

import { ProfileController } from './profile.controller.js';

function createResponse() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
}

describe('ProfileController.getPublicProjectEvidence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns evidence only after the project is publicly visible', async () => {
    mockProfileModel.getPublicProjectById.mockResolvedValue({
      id: 'project-1',
      name_zh: '公开课题',
    });
    mockResearchModel.getProjectEvidence.mockResolvedValue([
      { id: 'evidence-1', title: '公开证据' },
    ]);

    const req = {
      params: { projectId: 'project-1' },
      user: undefined,
    };
    const res = createResponse();

    await ProfileController.getPublicProjectEvidence(req as unknown as Request, res as unknown as Response);

    expect(mockProfileModel.getPublicProjectById).toHaveBeenCalledWith('project-1', undefined);
    expect(mockResearchModel.getProjectEvidence).toHaveBeenCalledWith('project-1');
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: [{ id: 'evidence-1', title: '公开证据' }],
    });
  });

  it('does not return evidence for private or hidden projects', async () => {
    mockProfileModel.getPublicProjectById.mockResolvedValue(null);

    const req = {
      params: { projectId: 'project-1' },
      user: undefined,
    };
    const res = createResponse();

    await ProfileController.getPublicProjectEvidence(req as unknown as Request, res as unknown as Response);

    expect(mockResearchModel.getProjectEvidence).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: { code: 'PROJECT_NOT_FOUND', message: '公开课题不存在或暂未开放' },
    });
  });
});

describe('ProfileController.getPublicProjects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes only allowlisted filters and the viewer to the topic view module', async () => {
    const cards = [{ id: 'project-1', name_zh: '公开课题' }];
    mockTopicViewService.listPublicProjects.mockResolvedValue(cards);
    const res = createResponse();

    await ProfileController.getPublicProjects({
      query: { recruiting: 'true', status: 'active', limit: '500', search: '偏振' },
      user: undefined,
    } as unknown as Request, res as unknown as Response);

    expect(mockTopicViewService.listPublicProjects).toHaveBeenCalledWith(
      { recruiting: true, search: '偏振', limit: 100 },
      { userId: undefined, role: 'user' }
    );
    expect(res.json).toHaveBeenCalledWith({ success: true, data: cards });
  });
});

describe('ProfileController.getPublicProject', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('answers 404 when the topic view module denies the public detail', async () => {
    mockTopicViewService.getPublicDetail.mockResolvedValue({ ok: false, denial: 'not_found' });
    const res = createResponse();

    await ProfileController.getPublicProject({
      params: { id: 'project-1' },
      user: { sub: 'member-1', role: 'user' },
    } as unknown as Request, res as unknown as Response);

    expect(mockTopicViewService.getPublicDetail).toHaveBeenCalledWith('project-1', {
      userId: 'member-1',
      role: 'user',
    });
    expect(res.status).toHaveBeenCalledWith(404);
  });
});
