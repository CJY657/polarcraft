// @vitest-environment jsdom

import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockOpenDialog = vi.fn();

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    user: null,
  }),
}));

vi.mock('@/contexts/SystemContext', () => ({
  useSystem: () => ({
    isSystemHealthy: true,
  }),
}));

vi.mock('@/stores/authDialogStore', () => ({
  useAuthDialogStore: (selector: (state: { openDialog: typeof mockOpenDialog }) => unknown) =>
    selector({ openDialog: mockOpenDialog }),
}));

vi.mock('@/stores/notificationStore', () => ({
  useNotificationStore: (selector: (state: { fetchUnreadCount: () => void }) => unknown) =>
    selector({ fetchUnreadCount: vi.fn() }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

import { PersistentHeader } from './PersistentHeader';

function renderHeader(initialEntry = '/', props: Parameters<typeof PersistentHeader>[0] = {}) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PersistentHeader {...props} />
    </MemoryRouter>,
  );
}

describe('PersistentHeader', () => {
  beforeEach(() => {
    mockOpenDialog.mockReset();
  });

  it('always displays PolariScope and 偏振实验平台 linking to home, even in compact mode', () => {
    renderHeader('/devices', {
      moduleKey: 'devices',
      moduleName: '偏振挑战',
      compact: true,
    });

    const brandLink = screen.getByRole('link', { name: /PolariScope.*偏振实验平台/i });
    expect(brandLink.getAttribute('href')).toBe('/');
    expect(brandLink.textContent).toContain('PolariScope');
    expect(brandLink.textContent).toContain('偏振实验平台');
    // Redundant module breadcrumb pill is gone
    expect(screen.queryByText('偏振挑战')).toBeNull();
  });

  it('renders grouped desktop navigation (学习 · 探索 · 社区 · 测验) without standalone 首页/反馈/关于', () => {
    renderHeader('/');

    const desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('button', { name: '学习' })).toBeDefined();
    expect(within(desktopNav).getByRole('button', { name: '探索' })).toBeDefined();
    expect(within(desktopNav).getByRole('button', { name: '社区' })).toBeDefined();
    expect(within(desktopNav).getByRole('link', { name: '基础课' }).getAttribute('href')).toBe('/basic-course');
    expect(within(desktopNav).getByRole('link', { name: '测验' }).getAttribute('href')).toBe('/quiz');

    expect(within(desktopNav).queryByText('首页')).toBeNull();
    expect(within(desktopNav).queryByText('反馈')).toBeNull();
    expect(within(desktopNav).queryByText('意见反馈')).toBeNull();
    expect(within(desktopNav).queryByText('关于')).toBeNull();
  });

  it('reveals canonical module links in each desktop dropdown and closes on Escape', () => {
    renderHeader('/');
    const desktopNav = screen.getByRole('navigation', { name: '主导航' });

    fireEvent.click(within(desktopNav).getByRole('button', { name: '学习' }));
    const learnMenu = screen.getByLabelText('学习菜单');
    expect(within(learnMenu).getByRole('link', { name: /经典实验/ }).getAttribute('href')).toBe('/experiments');
    expect(within(learnMenu).getByRole('link', { name: /实验单元/ }).getAttribute('href')).toBe('/units');
    expect(within(learnMenu).getByRole('link', { name: /前沿应用/ }).getAttribute('href')).toBe('/applications');
    expect(within(learnMenu).getByRole('link', { name: /历史时间线/ }).getAttribute('href')).toBe('/chronicles');

    fireEvent.click(within(desktopNav).getByRole('button', { name: '探索' }));
    const exploreMenu = screen.getByLabelText('探索菜单');
    expect(within(exploreMenu).getByRole('link', { name: /计算模拟/ }).getAttribute('href')).toBe('/demos');
    expect(within(exploreMenu).getByRole('link', { name: /偏振挑战/ }).getAttribute('href')).toBe('/devices');

    fireEvent.click(within(desktopNav).getByRole('button', { name: '社区' }));
    const communityMenu = screen.getByLabelText('社区菜单');
    expect(within(communityMenu).getByRole('link', { name: /成果展示/ }).getAttribute('href')).toBe('/gallery');
    expect(within(communityMenu).getByRole('link', { name: /虚拟课题组/ }).getAttribute('href')).toBe('/lab/explore');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByLabelText('社区菜单')).toBeNull();

    // Mouse pointerEnter followed immediately by click keeps the dropdown open instead of closing it
    const learnTrigger = within(desktopNav).getByRole('button', { name: '学习' });
    fireEvent.pointerEnter(learnTrigger.parentElement!, { pointerType: 'mouse' });
    fireEvent.click(learnTrigger);
    expect(screen.getByLabelText('学习菜单')).toBeDefined();

    // A second deliberate click toggles it closed
    fireEvent.click(learnTrigger);
    expect(screen.queryByLabelText('学习菜单')).toBeNull();
  });

  it('marks the active desktop group or direct link via data-active underline state', () => {
    const { unmount } = renderHeader('/experiments/malus-law');
    let desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('button', { name: '学习' }).getAttribute('data-active')).toBe('true');
    expect(within(desktopNav).getByRole('button', { name: '探索' }).getAttribute('data-active')).toBe('false');
    expect(within(desktopNav).getByRole('button', { name: '社区' }).getAttribute('data-active')).toBe('false');
    expect(within(desktopNav).getByRole('link', { name: '测验' }).getAttribute('data-active')).toBe('false');
    unmount();

    const second = renderHeader('/devices/calcite-case');
    desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('button', { name: '探索' }).getAttribute('data-active')).toBe('true');
    second.unmount();

    const third = renderHeader('/lab/projects/p1');
    desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('button', { name: '社区' }).getAttribute('data-active')).toBe('true');
    third.unmount();

    const fourth = renderHeader('/basic-course');
    desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('link', { name: '基础课' }).getAttribute('data-active')).toBe('true');
    fourth.unmount();

    renderHeader('/quiz');
    desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('link', { name: '测验' }).getAttribute('data-active')).toBe('true');
  });

  it('exposes grouped modules, 意见反馈, 关于, and guest auth actions inside the mobile drawer', () => {
    renderHeader('/applications/mueller-microscopy');

    fireEvent.click(screen.getByRole('button', { name: '打开菜单' }));
    const mobileNav = screen.getByRole('navigation', { name: '移动端主导航' });

    expect(within(mobileNav).getByRole('link', { name: '前沿应用' }).getAttribute('aria-current')).toBe('page');
    expect(within(mobileNav).getByRole('link', { name: '偏振挑战' }).getAttribute('href')).toBe('/devices');
    expect(within(mobileNav).getByRole('link', { name: '意见反馈' }).getAttribute('href')).toBe('/feedback');
    expect(within(mobileNav).getByRole('link', { name: '关于' }).getAttribute('href')).toBe('/about');

    fireEvent.click(within(mobileNav).getByRole('button', { name: '注册' }));
    expect(mockOpenDialog).toHaveBeenCalledWith('register');
  });
});
