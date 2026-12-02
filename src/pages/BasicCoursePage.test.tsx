// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockNavigate = vi.fn();
const mockUseOptionalAuth = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/contexts/AuthContext', () => ({
  useOptionalAuth: () => mockUseOptionalAuth(),
}));

vi.mock('@/components/shared', () => ({
  PersistentHeader: ({ moduleKey }: { moduleKey?: string }) => (
    <header data-testid="persistent-header" data-module-key={moduleKey} />
  ),
}));

import BasicCoursePage from './BasicCoursePage';

describe('BasicCoursePage', () => {
  beforeEach(() => {
    localStorage.clear();
    mockNavigate.mockReset();
    mockUseOptionalAuth.mockReturnValue({ user: null });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ patches: [] }),
      }),
    );
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('mounts BasicCourseModule in embedded mode for visitors without admin tab and forwards sprout to virtual lab', async () => {
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('persistent-header').getAttribute('data-module-key')).toBe('basicCourse');

    const root = container.querySelector('.polarcraft-basic-course-root');
    expect(root).not.toBeNull();
    expect(root?.className).toContain('polarcraft-basic-course-root--embedded');

    // Embedded mode hides standalone header & offline role bar
    expect(container.querySelector('.pc-topbar')).toBeNull();
    expect(container.querySelector('.offline-role-bar')).toBeNull();

    // Renders primary studio sub-navigation tabs and hides admin tab for non-admin visitors
    expect(container.querySelector('[data-goto-tab="workbench"]')).not.toBeNull();
    expect(container.querySelector('[data-goto-tab="sandbox"]')).not.toBeNull();
    expect(container.querySelector('[data-goto-tab="growth"]')).not.toBeNull();
    expect(container.querySelector('[data-goto-tab="guide"]')).not.toBeNull();
    expect(container.querySelector('[data-goto-tab="admin"]')).toBeNull();

    // Switch audience interactively
    const beginnerBtn = container.querySelector('[data-set-audience-stay="beginner"]') as HTMLButtonElement | null;
    expect(beginnerBtn).not.toBeNull();
    fireEvent.click(beginnerBtn!);

    await waitFor(() => {
      expect(container.querySelector('[data-set-audience-stay="beginner"]')?.className).toContain('is-active');
    });

    // Switch to sandbox tab
    const sandboxTab = container.querySelector('[data-goto-tab="sandbox"]') as HTMLButtonElement | null;
    fireEvent.click(sandboxTab!);
    expect(container.querySelector('#calcite-sandbox-root')).not.toBeNull();

    // Switch to growth tab, submit a new experiment sprout, then return to growth tab and forward to virtual lab
    fireEvent.click(container.querySelector('[data-goto-tab="growth"]')!);
    (container.querySelector('#sp-title') as HTMLInputElement).value = '水浸双折射界面反射测量';
    (container.querySelector('#sp-trigger') as HTMLTextAreaElement).value = '水中边界鬼影明显变弱';
    (container.querySelector('#sp-question') as HTMLTextAreaElement).value = '折射率匹配后表面反射如何定量降低';
    fireEvent.submit(container.querySelector('#sprout-form')!);

    fireEvent.click(container.querySelector('[data-goto-tab="growth"]')!);
    const publishBtn = container.querySelector('[data-sync-vlab]') as HTMLButtonElement | null;
    expect(publishBtn).not.toBeNull();
    fireEvent.click(publishBtn!);

    expect(mockNavigate).toHaveBeenCalledWith(
      '/lab/explore',
      expect.objectContaining({
        state: expect.objectContaining({
          sproutProposal: expect.objectContaining({
            title: '水浸双折射界面反射测量',
          }),
        }),
      }),
    );

    unmount();
    expect(container.innerHTML).toBe('');
  });

  it('reveals teacher review tab when logged-in user is admin', () => {
    mockUseOptionalAuth.mockReturnValue({
      user: {
        id: 'u-admin',
        username: 'teacher_ma',
        nickname: '马老师',
        real_name: '马老师',
        show_real_name_publicly: true,
        role: 'admin',
        user_type: 'teacher',
        avatar_url: null,
        email: null,
        email_verified: true,
        created_at: '2024-09-01T00:00:00.000Z',
        updated_at: '2024-09-01T00:00:00.000Z',
        last_login_at: null,
      },
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    const adminTab = container.querySelector('[data-goto-tab="admin"]') as HTMLButtonElement | null;
    expect(adminTab).not.toBeNull();
    fireEvent.click(adminTab!);
    expect(container.textContent).toContain('教师审阅');
  });
});
