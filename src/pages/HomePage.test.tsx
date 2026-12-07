// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UserProfile } from '@/lib/auth.service';
import type { ExperimentUnitNode } from '@/feature/course/experimentHierarchy';
import type { NotificationListResponse } from '@/lib/notification.service';
import type { LearningProgressSnapshot } from '@/lib/learning-progress.service';
import type { MyQuizAttemptsResult } from '@/lib/quiz.service';
import { useLearningProgressStore } from '@/stores/learningProgressStore';
import { HomePage } from './HomePage';

const mockNavigate = vi.fn();
const mockUseOptionalAuth = vi.fn();
const mockUseExperimentHierarchy = vi.fn();
const mockGetMyAttempts = vi.fn<() => Promise<MyQuizAttemptsResult>>();
const mockGetNotifications = vi.fn<() => Promise<NotificationListResponse>>();
const mockGetLearningProgress = vi.fn<() => Promise<LearningProgressSnapshot>>();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'home.hero.title': '偏振光下的新世界',
        'home.hero.subtitle': '聚焦偏振光学现象与实验探究',
        'home.hero.platformIntro': '让偏振光走进真实探索',
        'home.modules.basicCourse.title': '基础课',
        'home.modules.basicCourse.description': '研究型学习知识图谱工作台，联动光路沙盘、定量计算与课题孵化',
        'home.modules.courses.title': '经典实验',
        'home.modules.courses.description': '围绕偏振光学经典实验开展观察与记录',
        'home.modules.applications.title': '前沿应用',
        'home.modules.applications.description': '探索穆勒显微与原位检测等前沿方向',
        'home.modules.theory.title': '计算模拟',
        'home.modules.theory.description': '交互式操控偏振态与双折射光路',
        'home.modules.studio.title': '偏振挑战',
        'home.modules.studio.description': '在真实案件与器件任务中验证理解',
        'home.modules.gallery.title': '成果展示',
        'home.modules.gallery.description': '展示学生实验作品、海报与创意装置',
        'home.modules.lab.title': '虚拟课题组',
        'home.modules.lab.description': '加入开放议题开展协作研究与证据讨论',
      };

      return translations[key] ?? key;
    },
  }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useOptionalAuth: () => mockUseOptionalAuth(),
}));

vi.mock('@/contexts/ThemeContext', () => ({
  useTheme: () => ({
    theme: 'light' as const,
  }),
}));

vi.mock('@/feature/course/useExperimentHierarchy', () => ({
  useExperimentHierarchy: (options: unknown) => mockUseExperimentHierarchy(options),
}));

vi.mock('@/lib/quiz.service', () => ({
  quizApi: {
    getMyAttempts: () => mockGetMyAttempts(),
  },
}));

vi.mock('@/lib/notification.service', () => ({
  notificationApi: {
    getNotifications: () => mockGetNotifications(),
  },
}));

vi.mock('@/lib/learning-progress.service', () => ({
  learningProgressApi: {
    getProgress: () => mockGetLearningProgress(),
    recordVisit: vi.fn(),
    updateItemStatus: vi.fn(),
  },
}));

vi.mock('@/components/shared', () => ({
  PersistentHeader: () => <div data-testid="persistent-header" />,
}));

vi.mock('@/components/icons', () => {
  const StubIcon = () => <div aria-hidden="true" />;

  return {
    CoursesModuleIcon: StubIcon,
    DevicesModuleIcon: StubIcon,
    DemosModuleIcon: StubIcon,
    GamesModuleIcon: StubIcon,
    GalleryModuleIcon: StubIcon,
    LabModuleIcon: StubIcon,
  };
});

const SAMPLE_UNITS: ExperimentUnitNode[] = [
  {
    id: 'unit-1',
    title: { 'zh-CN': '单元一 · 双折射与偏振基础' },
    sortOrder: 1,
    experiments: [
      {
        id: 'exp-calcite',
        unitId: 'unit-1',
        title: { 'zh-CN': '冰洲石双影之谜' },
        difficulty: 'foundation',
        sortOrder: 1,
      },
      {
        id: 'exp-malus',
        unitId: 'unit-1',
        title: { 'zh-CN': '马吕斯定律定量测量' },
        difficulty: 'foundation',
        sortOrder: 2,
      },
    ],
  },
  {
    id: 'unit-2',
    title: { 'zh-CN': '单元二 · 显色偏振与旋光' },
    sortOrder: 2,
    experiments: [
      {
        id: 'exp-chromatic',
        unitId: 'unit-2',
        title: { 'zh-CN': '钢化玻璃应力双折射' },
        difficulty: 'research',
        sortOrder: 1,
      },
    ],
  },
];

const MOCK_STUDENT: UserProfile = {
  id: 'student-42',
  username: 'linxiao',
  nickname: '林晓',
  real_name: '林晓',
  email: 'linxiao@example.com',
  role: 'user',
  avatar_url: null,
  created_at: '2026-01-01T00:00:00.000Z',
};

describe('HomePage', () => {
  beforeEach(() => {
    useLearningProgressStore.getState().resetScopeForTests(null);

    mockGetLearningProgress.mockReset();
    mockGetLearningProgress.mockResolvedValue({
      version: 1,
      items: {},
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
      updatedAt: null,
    });

    mockNavigate.mockReset();
    mockUseOptionalAuth.mockReset();
    mockUseOptionalAuth.mockReturnValue(null);

    mockUseExperimentHierarchy.mockReset();
    mockUseExperimentHierarchy.mockReturnValue({
      units: SAMPLE_UNITS,
      isLoading: false,
      error: null,
      loadedKnowledgeTag: 'foundation',
    });

    mockGetMyAttempts.mockReset();
    mockGetMyAttempts.mockResolvedValue({ items: [], tiers: [] });

    mockGetNotifications.mockReset();
    mockGetNotifications.mockResolvedValue({
      notifications: [],
      total: 0,
      unread_count: 0,
    });
  });

  it('renders module quick links without duplicate key warnings', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<HomePage />);

    const duplicateKeyWarnings = consoleErrorSpy.mock.calls.filter(([message]) =>
      String(message).includes('Encountered two children with the same key')
    );

    expect(duplicateKeyWarnings).toHaveLength(0);

    consoleErrorSpy.mockRestore();
  });

  it('renders six modules in the requested order with Chinese and English names in a two-column grid', () => {
    render(<HomePage />);

    const grid = screen.getByLabelText('PolariScope 平台的六个模块');
    expect(grid.className).toContain('grid-cols-2');
    expect(screen.queryByText('进入探索')).toBeNull();

    const moduleIds = screen
      .getAllByTestId(/^home-module-/)
      .map((module) => module.getAttribute('data-testid'));

    expect(moduleIds).toEqual([
      'home-module-courses',
      'home-module-applications',
      'home-module-demos',
      'home-module-devices',
      'home-module-gallery',
      'home-module-lab',
    ]);

    const expectedNames = [
      ['home-module-courses', '经典实验', 'Classic Experiments'],
      ['home-module-applications', '前沿应用', 'Frontier Applications'],
      ['home-module-demos', '计算模拟', 'Computational Simulation'],
      ['home-module-devices', '偏振挑战', 'Polarization Challenge'],
      ['home-module-gallery', '成果展示', 'Achievement Showcase'],
      ['home-module-lab', '虚拟课题组', 'Virtual Research Group'],
    ];

    for (const [testId, chineseName, englishName] of expectedNames) {
      const cardText = screen.getByTestId(testId).textContent;

      expect(cardText).toContain(chineseName);
      expect(cardText).toContain(englishName);
    }
  });

  it('uses the requested Coolors palette for module cards', () => {
    render(<HomePage />);

    const expectedClasses = [
      ['courses', 'bg-[#264653]'],
      ['applications', 'bg-[#2a9d8f]'],
      ['demos', 'bg-[#e9c46a]'],
      ['devices', 'bg-[#f4a261]'],
      ['gallery', 'bg-[#e76f51]'],
      ['lab', 'bg-[#264653]'],
    ];

    for (const [moduleId, className] of expectedClasses) {
      expect(screen.getByTestId(`home-module-${moduleId}`).className).toContain(className);
    }
  });

  it('opens the frontier applications module', () => {
    render(<HomePage />);

    for (const moduleId of ['courses', 'applications', 'demos', 'devices', 'gallery', 'lab']) {
      expect(screen.getByTestId(`home-module-${moduleId}`).getAttribute('aria-disabled')).toBe('false');
    }

    expect(screen.queryByText('即将上线')).toBeNull();

    fireEvent.click(screen.getByTestId('home-module-applications'));
    expect(mockNavigate).toHaveBeenCalledWith('/applications');
  });

  it('does not expose learning pulse on the home page', () => {
    render(<HomePage />);

    expect(screen.queryByText('偏振光学知识测验')).toBeNull();
    expect(screen.queryByRole('button', { name: /去测验/ })).toBeNull();
    expect(screen.queryByTestId('home-pulse-teaser')).toBeNull();
    expect(screen.queryByText('平台热度')).toBeNull();
  });

  it('shows the six modules beside real optics photos as the visitor hero', () => {
    render(<HomePage />);

    expect(screen.queryByTestId('home-continue-dashboard')).toBeNull();
    const showcase = screen.getByTestId('home-modules-showcase');
    expect(within(showcase).getByRole('heading', { level: 1, name: '偏振光下的新世界' })).toBeTruthy();
    expect(within(showcase).getAllByTestId(/^home-module-/)).toHaveLength(6);
    expect(within(showcase).getByAltText('正交偏振下的钢化玻璃应力纹理')).toBeTruthy();
    expect(within(showcase).getByAltText('冰洲石双折射成像')).toBeTruthy();
    expect(within(showcase).getByAltText('旋光实验中的红绿激光')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '检偏镜透视' })).toBeNull();
  });

  it('features the basic course in its own band below the module hero', () => {
    render(<HomePage />);

    const band = screen.getByTestId('home-basic-course');
    expect(within(band).getByRole('heading', { level: 2, name: /基础课/ })).toBeTruthy();
    expect(band.textContent).toContain('需登录后使用');
    expect(
      screen.getByTestId('home-modules-showcase').compareDocumentPosition(band) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(within(band).getByRole('button', { name: /进入基础课/ }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/basic-course');
  });
  it('navigates to the module route when a card is clicked', () => {
    render(<HomePage />);

    fireEvent.click(screen.getByTestId('home-module-courses'));
    expect(mockNavigate).toHaveBeenLastCalledWith('/experiments');

    fireEvent.click(screen.getByTestId('home-module-applications'));
    expect(mockNavigate).toHaveBeenLastCalledWith('/applications');

    fireEvent.click(screen.getByTestId('home-module-demos'));
    expect(mockNavigate).toHaveBeenLastCalledWith('/demos');

    fireEvent.click(screen.getByTestId('home-module-devices'));
    expect(mockNavigate).toHaveBeenLastCalledWith('/devices');

    fireEvent.click(screen.getByTestId('home-module-lab'));
    expect(mockNavigate).toHaveBeenLastCalledWith('/lab/explore');

    fireEvent.click(screen.getByTestId('home-module-gallery'));
    expect(mockNavigate).toHaveBeenLastCalledWith('/gallery');
  });

  it('replaces the visitor hero with the continue-learning dashboard for logged-in users', async () => {
    mockGetLearningProgress.mockResolvedValue({
      version: 1,
      items: {
        'exp-calcite': {
          experimentId: 'exp-calcite',
          unitId: 'unit-1',
          titleZh: '冰洲石双影之谜',
          contentKind: 'experiment',
          status: 'completed',
          visitedAt: '2026-03-01T10:00:00.000Z',
          completedAt: '2026-03-01T10:05:00.000Z',
        },
        'exp-malus': {
          experimentId: 'exp-malus',
          unitId: 'unit-1',
          titleZh: '马吕斯定律定量测量',
          contentKind: 'experiment',
          status: 'in_progress',
          visitedAt: '2026-03-02T10:00:00.000Z',
        },
      },
      lastVisitedExperimentId: 'exp-malus',
      lastVisitedContentId: 'exp-malus',
      updatedAt: '2026-03-02T10:00:00.000Z',
    });

    mockUseOptionalAuth.mockReturnValue({
      user: MOCK_STUDENT,
      isAuthenticated: true,
      isLoading: false,
    });

    mockGetMyAttempts.mockResolvedValue({
      items: [
        {
          id: 'attempt-1',
          score: 14,
          total: 20,
          percent: 70,
          tier: 'explorer',
          status: 'completed',
          completed_at: '2026-03-01T10:00:00.000Z',
          created_at: '2026-03-01T09:50:00.000Z',
        },
        {
          id: 'attempt-2',
          score: 18,
          total: 20,
          percent: 90,
          tier: 'scholar',
          status: 'completed',
          completed_at: '2026-03-02T10:00:00.000Z',
          created_at: '2026-03-02T09:50:00.000Z',
        },
      ],
      tiers: [
        { id: 'explorer', label: { zh: '偏振探索者', en: 'Explorer' }, minPercent: 60 },
        { id: 'scholar', label: { zh: '偏振学者', en: 'Scholar' }, minPercent: 85 },
      ],
    });

    mockGetNotifications.mockResolvedValue({
      notifications: [
        {
          id: 'notif-system',
          user_id: MOCK_STUDENT.id,
          type: 'system',
          title: '系统维护公告',
          content: '今晚例行备份',
          data: null,
          is_read: false,
          action_url: '/about',
          created_at: '2026-03-03T08:00:00.000Z',
        },
        {
          id: 'notif-topic-1',
          user_id: MOCK_STUDENT.id,
          type: 'comment_reply',
          title: '导师回复了你的偏振散射证据',
          content: '请补充正交检偏角度记录',
          data: null,
          is_read: false,
          action_url: '/lab/projects/proj-9',
          created_at: '2026-03-03T09:00:00.000Z',
        },
      ],
      total: 2,
      unread_count: 2,
    });

    render(<HomePage />);

    expect(screen.queryByRole('heading', { level: 1, name: '偏振光下的新世界' })).toBeNull();
    expect(screen.getByLabelText('PolariScope 平台的六个模块')).toBeTruthy();
    expect(within(screen.getByTestId('home-basic-course')).queryByText('需登录后使用')).toBeNull();
    const dashboard = screen.getByTestId('home-continue-dashboard');
    expect(dashboard.textContent).toContain('欢迎回来，林晓');
    expect(
      within(dashboard).getByRole('heading', { level: 2, name: '欢迎回来，林晓' }),
    ).toBeTruthy();
    expect(
      screen.getByTestId('home-basic-course').compareDocumentPosition(dashboard) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getByTestId('home-modules-showcase').compareDocumentPosition(dashboard) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const continueCard = screen.getByTestId('home-continue-card');
    await waitFor(() => {
      expect(continueCard.textContent).toContain('继续上次 · 进行中');
      expect(continueCard.textContent).toContain('马吕斯定律定量测量');
      expect(continueCard.textContent).toContain('1 / 3 已完成 · 33%');
    });

    const progressBar = within(continueCard).getByRole('progressbar', {
      name: '经典实验学习进度',
    });
    expect(progressBar.getAttribute('aria-valuenow')).toBe('1');
    expect(progressBar.getAttribute('aria-valuemax')).toBe('3');

    fireEvent.click(within(continueCard).getByRole('button', { name: '继续学习' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/experiments/exp-malus');

    const quizCard = screen.getByTestId('home-quiz-summary-card');
    await waitFor(() => {
      expect(quizCard.textContent).toContain('90 分');
      expect(quizCard.textContent).toContain('偏振学者');
      expect(quizCard.textContent).toContain('已完成 2 次测验');
    });
    fireEvent.click(within(quizCard).getByRole('button', { name: '再次挑战' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/quiz');

    const topicCard = screen.getByTestId('home-topic-activity-card');
    await waitFor(() => {
      expect(topicCard.textContent).toContain('1 条未读');
      expect(topicCard.textContent).toContain('导师回复了你的偏振散射证据');
    });
    fireEvent.click(within(topicCard).getByRole('button', { name: '查看课题动态' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/lab/projects/proj-9');
  });

  it('suggests the next uncompleted experiment when the last visited experiment was completed', async () => {
    mockGetLearningProgress.mockResolvedValue({
      version: 1,
      items: {
        'exp-calcite': {
          experimentId: 'exp-calcite',
          unitId: 'unit-1',
          titleZh: '冰洲石双影之谜',
          contentKind: 'experiment',
          status: 'completed',
          visitedAt: '2026-03-01T10:00:00.000Z',
          completedAt: '2026-03-01T10:05:00.000Z',
        },
      },
      lastVisitedExperimentId: 'exp-calcite',
      lastVisitedContentId: 'exp-calcite',
      updatedAt: '2026-03-01T10:05:00.000Z',
    });

    mockUseOptionalAuth.mockReturnValue({
      user: MOCK_STUDENT,
      isAuthenticated: true,
      isLoading: false,
    });

    render(<HomePage />);

    const continueCard = screen.getByTestId('home-continue-card');
    await waitFor(() => {
      expect(continueCard.textContent).toContain('继续上次 · 上一节已完成');
      expect(continueCard.textContent).toContain('马吕斯定律定量测量');
      expect(continueCard.textContent).toContain('已完成「冰洲石双影之谜」，建议继续下一节实验');
    });

    fireEvent.click(within(continueCard).getByRole('button', { name: '继续下一节' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/experiments/exp-malus');

    fireEvent.click(within(continueCard).getByRole('button', { name: '回顾上一节' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/experiments/exp-calcite');
  });

  it('resumes a visited frontier application when no classic experiment has been started yet', async () => {
    mockGetLearningProgress.mockResolvedValue({
      version: 1,
      items: {
        'mueller-microscopy': {
          experimentId: 'mueller-microscopy',
          titleZh: '穆勒矩阵偏振显微术',
          contentKind: 'application',
          status: 'in_progress',
          visitedAt: '2026-03-01T10:00:00.000Z',
        },
      },
      lastVisitedExperimentId: null,
      lastVisitedContentId: 'mueller-microscopy',
      updatedAt: '2026-03-01T10:00:00.000Z',
    });

    mockUseOptionalAuth.mockReturnValue({
      user: MOCK_STUDENT,
      isAuthenticated: true,
      isLoading: false,
    });

    render(<HomePage />);

    const continueCard = screen.getByTestId('home-continue-card');
    await waitFor(() => {
      expect(continueCard.textContent).toContain('继续上次 · 前沿应用');
      expect(continueCard.textContent).toContain('穆勒矩阵偏振显微术');
    });

    fireEvent.click(within(continueCard).getByRole('button', { name: '继续前沿应用' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/applications/mueller-microscopy');

    fireEvent.click(within(continueCard).getByRole('button', { name: '开始第一个实验' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/experiments/exp-calcite');
  });
});
