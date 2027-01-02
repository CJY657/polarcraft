// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLearningProgressStore } from '@/stores/learningProgressStore';

const mocks = vi.hoisted(() => ({
  fetchEducations: vi.fn(),
  fetchApplications: vi.fn(),
  refreshUser: vi.fn(),
  getProgress: vi.fn(),
  getMyAttempts: vi.fn(),
  getUserProjects: vi.fn(),
  hierarchyUnits: [] as Record<string, unknown>[],
  currentUser: {
    id: 'teacher-1',
    username: 'teacher',
    nickname: null as string | null,
    real_name: 'Lin Chen',
    show_real_name_publicly: false,
    role: 'user' as 'user' | 'admin',
    user_type: 'teacher' as 'teacher' | 'student',
    avatar_url: null as string | null,
    email: 'teacher@example.com',
    email_verified: false,
    created_at: '2026-08-01T00:00:00.000Z',
    updated_at: '2026-08-01T00:00:00.000Z',
    last_login_at: null as string | null,
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
  }),
}));

vi.mock('@/contexts/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light' }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mocks.currentUser,
    refreshUser: mocks.refreshUser,
  }),
}));

vi.mock('@/components/shared/PersistentHeader', () => ({
  PersistentHeader: () => <header />,
}));

vi.mock('@/feature/profile/components/EducationTimeline', () => ({
  EducationTimeline: () => null,
}));

vi.mock('@/feature/profile/components/ProfileEditDialog', () => ({
  ProfileEditDialog: ({
    isOpen,
    onSuccess,
  }: {
    isOpen: boolean;
    onSuccess: () => Promise<void> | void;
  }) =>
    isOpen ? (
      <button type="button" onClick={() => void onSuccess()}>
        触发保存成功
      </button>
    ) : null,
}));

vi.mock('@/feature/profile/components/PasswordChangeDialog', () => ({
  PasswordChangeDialog: () => null,
}));

vi.mock('@/feature/course/useExperimentHierarchy', () => ({
  useExperimentHierarchy: () => ({
    units: mocks.hierarchyUnits,
    isLoading: false,
    error: null,
    loadedKnowledgeTag: 'foundation',
    retry: vi.fn(),
  }),
}));

vi.mock('@/lib/learning-progress.service', () => ({
  learningProgressApi: {
    getProgress: (...args: unknown[]) => mocks.getProgress(...args),
    recordVisit: vi.fn(),
    updateItemStatus: vi.fn(),
  },
}));

vi.mock('@/lib/quiz.service', () => ({
  quizApi: {
    getMyAttempts: (...args: unknown[]) => mocks.getMyAttempts(...args),
  },
}));

vi.mock('@/lib/research.service', () => ({
  researchApi: {
    getUserProjects: (...args: unknown[]) => mocks.getUserProjects(...args),
  },
}));

vi.mock('@/stores/profileStore', () => ({
  useProfileStore: () => ({
    educations: [],
    applications: [],
    isLoading: false,
    error: null,
    fetchEducations: mocks.fetchEducations,
    addEducation: vi.fn(),
    updateEducation: vi.fn(),
    deleteEducation: vi.fn(),
    fetchApplications: mocks.fetchApplications,
    withdrawApplication: vi.fn(),
    clearError: vi.fn(),
  }),
}));

import ProfilePage from './ProfilePage';

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useLearningProgressStore.getState().resetScopeForTests(null);
    mocks.currentUser = {
      id: 'teacher-1',
      username: 'teacher',
      nickname: null,
      real_name: 'Lin Chen',
      show_real_name_publicly: false,
      role: 'user',
      user_type: 'teacher',
      avatar_url: null,
      email: 'teacher@example.com',
      email_verified: false,
      created_at: '2026-08-01T00:00:00.000Z',
      updated_at: '2026-08-01T00:00:00.000Z',
      last_login_at: null,
    };
    mocks.hierarchyUnits = [];
    mocks.getProgress.mockResolvedValue({
      version: 1,
      items: {},
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
      updatedAt: null,
    });
    mocks.getMyAttempts.mockResolvedValue({ items: [], tiers: [] });
    mocks.getUserProjects.mockResolvedValue([]);
    mocks.refreshUser.mockResolvedValue(undefined);
  });

  it('displays the account user type separately from authorization role', async () => {
    render(<ProfilePage />);

    expect(screen.getByText('账号身份：教师')).toBeDefined();
    expect(await screen.findByRole('heading', { name: '学习记录' })).toBeDefined();
  });

  it('renders learning progress, best quiz score, joined topics and earned milestones', async () => {
    mocks.currentUser = {
      ...mocks.currentUser,
      id: 'student-1',
      username: 'student',
      user_type: 'student',
    };
    mocks.hierarchyUnits = [
      {
        id: 'unit-1',
        title: { 'zh-CN': '第一单元' },
        experiments: [
          { id: 'exp-1', unitId: 'unit-1', title: { 'zh-CN': '马吕斯定律' }, resources: [] },
          { id: 'exp-2', unitId: 'unit-1', title: { 'zh-CN': '双折射观察' }, resources: [] },
          { id: 'exp-3', unitId: 'unit-1', title: { 'zh-CN': '旋光测糖' }, resources: [] },
        ],
      },
    ];
    mocks.getProgress.mockResolvedValue({
      version: 1,
      items: {
        'exp-1': {
          experimentId: 'exp-1',
          unitId: 'unit-1',
          titleZh: '马吕斯定律',
          contentKind: 'experiment',
          status: 'completed',
          visitedAt: '2026-11-20T10:00:00.000Z',
          completedAt: '2026-11-20T10:30:00.000Z',
        },
        'exp-2': {
          experimentId: 'exp-2',
          unitId: 'unit-1',
          titleZh: '双折射观察',
          contentKind: 'experiment',
          status: 'in_progress',
          visitedAt: '2026-11-21T10:00:00.000Z',
        },
      },
      lastVisitedExperimentId: 'exp-2',
      lastVisitedContentId: 'exp-2',
      updatedAt: '2026-11-21T10:00:00.000Z',
    });
    mocks.getMyAttempts.mockResolvedValue({
      items: [
        {
          id: 'attempt-1',
          score: 7,
          total: 10,
          percent: 70,
          tier: 'apprentice',
          status: 'completed',
          completed_at: '2026-11-19T08:00:00.000Z',
          created_at: '2026-11-19T07:50:00.000Z',
        },
        {
          id: 'attempt-2',
          score: 9,
          total: 10,
          percent: 90,
          tier: 'expert',
          status: 'completed',
          completed_at: '2026-11-22T08:00:00.000Z',
          created_at: '2026-11-22T07:50:00.000Z',
        },
      ],
      tiers: [
        { id: 'apprentice', label: { zh: '初窥门径', en: 'Apprentice' }, minPercent: 60 },
        { id: 'expert', label: { zh: '登堂入室', en: 'Expert' }, minPercent: 85 },
      ],
    });
    mocks.getUserProjects.mockResolvedValue([
      {
        id: 'proj-1',
        issue_number: 12,
        name_zh: '冰洲石双折射定量测量',
        status: 'active',
        current_user_role: 'owner',
        member_count: 3,
      },
      {
        id: 'proj-2',
        issue_number: 18,
        name_zh: '液晶偏振态调制探究',
        status: 'recruiting',
        current_user_role: 'member',
        member_count: 2,
      },
    ]);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    const expCard = await screen.findByTestId('profile-stat-experiments');
    await waitFor(() => {
      expect(within(expCard).getByText('1 / 3')).toBeDefined();
    });
    expect(within(expCard).getByText(/进行中 1 节/)).toBeDefined();
    expect(within(expCard).getByRole('link', { name: /继续实验/ }).getAttribute('href')).toBe(
      '/experiments/exp-2',
    );

    const quizCard = screen.getByTestId('profile-stat-quiz');
    await waitFor(() => {
      expect(within(quizCard).getByText('90%')).toBeDefined();
    });
    expect(within(quizCard).getByText('登堂入室')).toBeDefined();
    expect(within(quizCard).getByText(/共 2 次完成/)).toBeDefined();

    const topicsCard = screen.getByTestId('profile-stat-topics');
    expect(within(topicsCard).getByText('2')).toBeDefined();
    expect(within(topicsCard).getByText(/担任组长 1 个/)).toBeDefined();
    expect(within(topicsCard).getByText('#12')).toBeDefined();
    expect(within(topicsCard).getByText('冰洲石双折射定量测量')).toBeDefined();

    expect(screen.getByText('已点亮 3 / 3 项')).toBeDefined();
    expect(
      screen.getByTestId('profile-milestone-experiments').getAttribute('data-earned'),
    ).toBe('true');
    expect(screen.getByTestId('profile-milestone-quiz').getAttribute('data-earned')).toBe('true');
    expect(screen.getByTestId('profile-milestone-topics').getAttribute('data-earned')).toBe(
      'true',
    );
  });

  it('excludes non-member topics from joined count when signed in as admin', async () => {
    mocks.currentUser = {
      ...mocks.currentUser,
      id: 'admin-1',
      role: 'admin',
    };
    mocks.getUserProjects.mockResolvedValue([
      {
        id: 'proj-member',
        issue_number: 5,
        name_zh: '管理员亲自参与的课题',
        status: 'active',
        current_user_role: 'member',
        member_count: 4,
      },
      {
        id: 'proj-unjoined',
        issue_number: 6,
        name_zh: '仅具备后台可见性的其他课题',
        status: 'active',
        current_user_role: null,
        member_count: 2,
      },
    ]);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    const topicsCard = await screen.findByTestId('profile-stat-topics');
    await waitFor(() => {
      expect(within(topicsCard).getByText('1')).toBeDefined();
    });
    expect(within(topicsCard).getByText('管理员亲自参与的课题')).toBeDefined();
    expect(within(topicsCard).queryByText('仅具备后台可见性的其他课题')).toBeNull();
  });

  it('shows a confirmation banner after saving profile changes', async () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'profile.editProfile.button' }));
    fireEvent.click(screen.getByRole('button', { name: '触发保存成功' }));

    expect(await screen.findByText('个人资料已更新')).toBeDefined();
    expect(mocks.refreshUser).toHaveBeenCalledTimes(1);
  });
});
