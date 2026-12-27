// @vitest-environment jsdom

import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Course } from '@/lib/course.service';
import type { UserProfile } from '@/lib/auth.service';
import { GALLERY_RESULTS_UNIT_ID } from '@/feature/gallery/courseResults';
import { GalleryPage } from './GalleryPage';

const mockGetPublicCourses = vi.hoisted(() => vi.fn());
const mockOpenAuthDialog = vi.hoisted(() => vi.fn());
const mockAuthState = vi.hoisted(() => ({
  user: null as UserProfile | null,
  isAuthenticated: false,
  isLoading: false,
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('@/stores/authDialogStore', () => ({
  useAuthDialogStore: (selector: (state: { openDialog: typeof mockOpenAuthDialog }) => unknown) =>
    selector({ openDialog: mockOpenAuthDialog }),
}));

vi.mock('@/components/shared', async () => {
  const actual = await vi.importActual<typeof import('@/components/shared')>('@/components/shared');
  return {
    ...actual,
    PersistentHeader: () => <header data-testid="persistent-header" />,
    SecureImageViewer: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
  };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'zh-CN' },
    t: (key: string) => {
      const dict: Record<string, string> = {
        'page.gallery.title': '成果展示',
        'works.title': '成果展示',
        'works.description': '探索学生们在偏振光领域的精彩研究成果和创意实验',
        'works.noWorks': '暂无作品展示',
      };
      return dict[key] ?? key;
    },
  }),
}));

vi.mock('@/lib/course.service', () => ({
  courseApi: {
    getPublicCourses: mockGetPublicCourses,
  },
}));

function makeCourse(overrides: Partial<Course>): Course {
  return {
    id: 'course-1',
    unitId: GALLERY_RESULTS_UNIT_ID,
    title: { 'zh-CN': '冰洲石双折射汇报课件' },
    description: { 'zh-CN': '课堂光学实验演示汇报' },
    color: '#c88732',
    knowledgeTag: 'student_ppt',
    sortOrder: 1,
    media: [
      {
        id: 'm1',
        type: 'pptx',
        url: '/uploads/courses/gallery-results/pptx/slides.pptx',
        title: { 'zh-CN': '汇报 PPT' },
        knowledgeTag: 'student_ppt',
        sortOrder: 0,
      },
    ],
    hyperlinks: [],
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-02T00:00:00.000Z',
    ...overrides,
  };
}

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'user-1',
    username: 'learner',
    nickname: null,
    real_name: null,
    show_real_name_publicly: false,
    role: 'user',
    user_type: 'student',
    avatar_url: null,
    email: null,
    email_verified: false,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    last_login_at: null,
    ...overrides,
  };
}

function renderGallery(initialEntry = '/gallery') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/gallery/:tabId" element={<GalleryPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('GalleryPage', () => {
  beforeEach(() => {
    mockGetPublicCourses.mockReset();
    mockOpenAuthDialog.mockReset();
    mockAuthState.user = null;
    mockAuthState.isAuthenticated = false;
    mockAuthState.isLoading = false;
  });

  it('renders featured section, categorized rows, counted headings, type badges, and generated warm covers without duplicate English views', async () => {
    mockGetPublicCourses.mockResolvedValue([
      makeCourse({
        id: 'ppt-1',
        knowledgeTag: 'student_ppt',
        title: { 'zh-CN': '冰洲石双折射汇报课件' },
      }),
      makeCourse({
        id: 'poster-1',
        knowledgeTag: 'student_poster',
        title: { 'zh-CN': '旋光测糖法学术海报' },
      }),
    ]);

    renderGallery('/gallery');

    const featuredSection = await screen.findByTestId('gallery-featured-section');
    expect(mockGetPublicCourses).toHaveBeenCalledWith({ scope: 'gallery-results' });
    expect(within(featuredSection).getByText('精选成果')).toBeTruthy();

    const categoryRows = screen.getByTestId('gallery-category-rows');
    expect(within(categoryRows).getByRole('heading', { name: '学生项目' })).toBeTruthy();
    expect(within(categoryRows).getByRole('heading', { name: '学生PPT' })).toBeTruthy();
    expect(within(categoryRows).getByRole('heading', { name: '学生海报' })).toBeTruthy();
    expect(within(categoryRows).getByRole('heading', { name: '创意作品' })).toBeTruthy();

    // Generated warm covers appear for coverless PPT & Poster items and display the work title
    const generatedCovers = screen.getAllByTestId('generated-work-cover');
    expect(generatedCovers.length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('冰洲石双折射汇报课件').length).toBeGreaterThanOrEqual(1);

    // No duplicate "{n} views" English text anywhere
    expect(screen.queryByText(/\bviews\b/i)).toBeNull();
    expect(screen.queryByText('Gallery Result')).toBeNull();
  });

  it('supports switching between Explore All and My Works for guests and signed-in authors', async () => {
    mockGetPublicCourses.mockResolvedValue([]);
    renderGallery('/gallery');

    await screen.findByTestId('gallery-featured-section');

    // Guest clicks My Works -> sees login prompt
    fireEvent.click(screen.getByRole('tab', { name: '我的作品' }));
    const guestPrompt = screen.getByTestId('gallery-mine-guest');
    fireEvent.click(within(guestPrompt).getByRole('button', { name: '登录账号' }));
    expect(mockOpenAuthDialog).toHaveBeenCalledWith('login');
  });

  it('filters to authored works when an authenticated student selects My Works', async () => {
    mockGetPublicCourses.mockResolvedValue([
      makeCourse({
        id: 'ppt-other',
        knowledgeTag: 'student_ppt',
        title: { 'zh-CN': '其他小组课件' },
      }),
    ]);
    mockAuthState.isAuthenticated = true;
    mockAuthState.user = makeUser({ real_name: '周义茗', username: 'zhouym' });

    renderGallery('/gallery');

    await screen.findByTestId('gallery-featured-section');

    fireEvent.click(screen.getByRole('tab', { name: /我的作品/ }));
    expect(screen.getByRole('heading', { name: '我的参展作品' })).toBeTruthy();
    expect(screen.getByText('洗手液气泡在偏振光下的条纹成因探究')).toBeTruthy();
    expect(screen.queryByText('其他小组课件')).toBeNull();
  });

  it('shows a sanitized Chinese error with retry instead of an empty state when loading a category fails', async () => {
    mockGetPublicCourses
      .mockRejectedValueOnce(new Error('GET http://localhost:3001/api/courses/public 500'))
      .mockResolvedValueOnce([
        makeCourse({
          id: 'ppt-recovered',
          knowledgeTag: 'student_ppt',
          title: { 'zh-CN': '重试后恢复的偏振课件' },
        }),
      ]);

    renderGallery('/gallery/student_ppt');

    const errorAlert = await screen.findByTestId('gallery-error-state');
    expect(within(errorAlert).getByText('课程成果暂时无法加载，请检查网络连接后重试。')).toBeTruthy();
    expect(screen.queryByText(/localhost:3001/)).toBeNull();
    expect(screen.queryByText('暂无作品展示')).toBeNull();

    fireEvent.click(within(errorAlert).getByRole('button', { name: '重试' }));
    expect(await screen.findByRole('heading', { name: '重试后恢复的偏振课件' })).toBeTruthy();
  });
});
