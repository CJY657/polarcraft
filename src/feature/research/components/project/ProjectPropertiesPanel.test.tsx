// @vitest-environment jsdom

import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectPropertiesPanel } from './ProjectPropertiesPanel';

const mockGetProjectBacklinks = vi.fn();
const mockGetPublicProjectBacklinks = vi.fn();

vi.mock('@/lib/research.service', () => ({
  researchApi: {
    getProjectBacklinks: (...args: unknown[]) => mockGetProjectBacklinks(...args),
  },
}));

vi.mock('@/lib/profile.service', () => ({
  profileApi: {
    getPublicProjectBacklinks: (...args: unknown[]) => mockGetPublicProjectBacklinks(...args),
  },
}));

describe('ProjectPropertiesPanel', () => {
  beforeEach(() => {
    mockGetProjectBacklinks.mockReset();
    mockGetPublicProjectBacklinks.mockReset();
    mockGetProjectBacklinks.mockResolvedValue({ items: [], total: 0 });
    mockGetPublicProjectBacklinks.mockResolvedValue({ items: [], total: 0 });
  });

  it('renders structured key-value properties and embedded backlinks without nested cards', async () => {
    mockGetProjectBacklinks.mockResolvedValue({
      items: [
        {
          project_id: 'source-project',
          issue_number: 18,
          name_zh: '偏振图像去雾对照课题',
          locations: [{ type: 'comment', comment_id: 'c-42' }],
        },
      ],
      total: 1,
    });

    render(
      <MemoryRouter>
        <ProjectPropertiesPanel
          projectId="project-1"
          status="recruiting"
          isPublic
          isRecruiting
          requireApproval
          difficulty="intermediate"
          ownerDisplayName="阿组"
          memberCount={3}
          maxMembers={6}
          createdAt="2026-03-01T00:00:00.000Z"
          updatedAt="2026-03-10T00:00:00.000Z"
        />
      </MemoryRouter>
    );

    expect(screen.getByText('议题属性')).toBeTruthy();
    expect(screen.getByText('公开课题')).toBeTruthy();
    expect(screen.getByText('开放招募 · 需审批')).toBeTruthy();
    expect(screen.getByText(/进阶难度/)).toBeTruthy();
    expect(screen.getByText('阿组 · 3 / 6 人')).toBeTruthy();

    await waitFor(() => {
      expect(mockGetProjectBacklinks).toHaveBeenCalledWith('project-1', 1);
    });
    expect(await screen.findByText('偏振图像去雾对照课题')).toBeTruthy();
    expect(screen.getByText('#18')).toBeTruthy();
    expect(screen.getByText('讨论区')).toBeTruthy();
  });
});
