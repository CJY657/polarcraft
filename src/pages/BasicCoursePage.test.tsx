// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuthDialogStore } from '@/stores/authDialogStore';

const mockNavigate = vi.fn();
const mockUseOptionalAuth = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/contexts/AuthContext', () => ({
  useOptionalAuth: () => mockUseOptionalAuth(),
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/components/shared', () => ({
  PersistentHeader: ({ moduleKey }: { moduleKey?: string }) => (
    <header data-testid="persistent-header" data-module-key={moduleKey} />
  ),
}));

import BasicCoursePage from './BasicCoursePage';

const STUDENT_USER = {
  id: 'u-student',
  username: 'student_lin',
  nickname: '林同学',
  real_name: '林同学',
  show_real_name_publicly: true,
  role: 'user',
  user_type: 'student',
  avatar_url: null,
  email: null,
  email_verified: true,
  created_at: '2024-09-01T00:00:00.000Z',
  updated_at: '2024-09-01T00:00:00.000Z',
  last_login_at: null,
};

const ADMIN_USER = {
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
};

describe('BasicCoursePage', () => {
  beforeEach(() => {
    localStorage.clear();
    mockNavigate.mockReset();
    mockUseOptionalAuth.mockReturnValue({ user: STUDENT_USER, isAuthenticated: true, isLoading: false });
    mockUseAuth.mockReturnValue({ user: STUDENT_USER, isAuthenticated: true, isLoading: false });
    act(() => {
      useAuthDialogStore.setState({
        isOpen: false,
        mode: 'login',
        returnTo: null,
      });
    });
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

  it('blocks unauthenticated visitors and opens the login dialog with /basic-course returnTo', async () => {
    mockUseOptionalAuth.mockReturnValue({ user: null, isAuthenticated: false, isLoading: false });
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, isLoading: false });

    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    expect(container.querySelector('.polarcraft-basic-course-root')).toBeNull();
    expect(screen.getByTestId('basic-course-auth-gate')).toBeDefined();
    expect(screen.getByText('登录后查看基础课')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: '立即登录' }));
    expect(useAuthDialogStore.getState().isOpen).toBe(true);
    expect(useAuthDialogStore.getState().mode).toBe('login');
    expect(useAuthDialogStore.getState().returnTo).toBe('/basic-course');

    fireEvent.click(screen.getByRole('button', { name: '返回首页' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');

    unmount();
  });

  it('gates /basic-course inside ProtectedRoute for unauthenticated users', async () => {
    mockUseOptionalAuth.mockReturnValue({ user: null, isAuthenticated: false, isLoading: false });
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, isLoading: false });

    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <Routes>
          <Route path="/" element={<div>home</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/basic-course" element={<BasicCoursePage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(useAuthDialogStore.getState().isOpen).toBe(true);
    });
    expect(useAuthDialogStore.getState().returnTo).toBe('/basic-course');
    expect(container.querySelector('.polarcraft-basic-course-root')).toBeNull();

    unmount();
  });

  it('mounts BasicCourseModule in embedded mode for logged-in students without admin tab and forwards sprout to virtual lab', async () => {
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

    // Renders return-home button in sub-navigation and navigates to '/' when clicked
    const homeBtn = container.querySelector('[data-return-home]') as HTMLButtonElement | null;
    expect(homeBtn).not.toBeNull();
    expect(homeBtn?.textContent).toContain('返回首页');
    fireEvent.click(homeBtn!);
    expect(mockNavigate).toHaveBeenCalledWith('/');
    mockNavigate.mockClear();

    // Renders primary studio sub-navigation tabs and hides admin tab for non-admin users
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
      user: ADMIN_USER,
      isAuthenticated: true,
      isLoading: false,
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

  it('supports Obsidian graph settings panel (Filters, Groups, Display, Forces), theme switch, and workbench interactions', async () => {
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    const root = container.querySelector('.polarcraft-basic-course-root');
    expect(root?.getAttribute('data-active-tab')).toBe('workbench');

    // Clean Obsidian stage attribute
    const stage = container.querySelector('.wb-stage') as HTMLElement | null;
    expect(stage?.getAttribute('data-graph-view')).toBe('obsidian-galaxy');

    // Obsidian floating settings panel toggles open & closed cleanly
    const obsToggle = container.querySelector('#wb-obs-settings-toggle') as HTMLButtonElement | null;
    const obsPanel = container.querySelector('#wb-obs-settings-panel') as HTMLElement | null;
    expect(obsToggle).not.toBeNull();
    expect(obsPanel?.style.display).toBe('none');

    fireEvent.click(obsToggle!);
    expect(obsPanel?.style.display).toBe('');

    // Expand Display & Forces accordions and interact with Obsidian controls
    const displayToggle = container.querySelector('[data-obs-toggle-sec="display"]') as HTMLButtonElement | null;
    const forcesToggle = container.querySelector('[data-obs-toggle-sec="forces"]') as HTMLButtonElement | null;
    const groupsToggle = container.querySelector('[data-obs-toggle-sec="groups"]') as HTMLButtonElement | null;
    expect(displayToggle).not.toBeNull();
    expect(forcesToggle).not.toBeNull();
    expect(groupsToggle).not.toBeNull();

    fireEvent.click(displayToggle!);
    const arrowsToggle = container.querySelector('#wb-obs-arrows') as HTMLInputElement | null;
    expect(arrowsToggle?.checked).toBe(false);
    fireEvent.click(arrowsToggle!);
    expect(arrowsToggle?.checked).toBe(true);

    const nodeSizeSlider = container.querySelector('#wb-obs-node-size') as HTMLInputElement | null;
    fireEvent.input(nodeSizeSlider!, { target: { value: '1.6' } });
    expect(container.querySelector('[data-obs-val-for="wb-obs-node-size"]')?.textContent).toBe('1.60');

    fireEvent.click(forcesToggle!);
    const repelSlider = container.querySelector('#wb-obs-repel-force') as HTMLInputElement | null;
    fireEvent.input(repelSlider!, { target: { value: '1.5' } });
    expect(container.querySelector('[data-obs-val-for="wb-obs-repel-force"]')?.textContent).toBe('1.50');

    // Toggle dark Obsidian theme
    const themeBtn = container.querySelector('#wb-toggle-theme') as HTMLButtonElement | null;
    expect(themeBtn).not.toBeNull();
    fireEvent.click(themeBtn!);
    expect(container.querySelector('.wb-shell')?.getAttribute('data-canvas-theme')).toBe('dark');

    // Escape closes Obsidian settings panel
    fireEvent.keyDown(document, { key: 'Escape' });
    expect((container.querySelector('#wb-obs-settings-panel') as HTMLElement | null)?.style.display).toBe('none');

    // Retired top QuickSteps banner should not exist
    expect(container.querySelector('.bc-QuickSteps')).toBeNull();

    // Dismissible first-time tips card lives inside welcome inspector
    expect(container.querySelector('#wb-welcome-tips')).not.toBeNull();
    fireEvent.click(container.querySelector('#close-quick-steps')!);
    expect(container.querySelector('#wb-welcome-tips')).toBeNull();
    expect(localStorage.getItem('polarcraft_bc_tips_dismissed_v1')).toBe('1');

    // Always-visible click-path diagram is permanently docked inside .wb-stage below .wb-stage-main
    const trailSlot = container.querySelector('.wb-stage > #trail-bar-slot.wb-trail-dock') as HTMLElement | null;
    expect(trailSlot).not.toBeNull();
    expect(trailSlot?.hidden).toBe(false);
    expect(container.querySelector('#trail-dock-panel')).not.toBeNull();
    expect(container.querySelector('#trail-svg-viewport svg.bc-trail-svg')).not.toBeNull();

    // Dock height toggle expands and restores height cleanly without hiding the diagram
    const sizeBtn = container.querySelector('#trail-dock-size-btn') as HTMLButtonElement | null;
    expect(sizeBtn).not.toBeNull();
    fireEvent.click(sizeBtn!);
    expect((container.querySelector('.wb-shell') as HTMLElement | null)?.style.getPropertyValue('--wb-trail-dock-height')).toBe('236px');
    fireEvent.click(sizeBtn!);
    expect((container.querySelector('.wb-shell') as HTMLElement | null)?.style.getPropertyValue('--wb-trail-dock-height')).toBe('148px');

    fireEvent.click(container.querySelector('[data-goto-tab="growth"]')!);
    expect(root?.getAttribute('data-active-tab')).toBe('growth');
    expect(container.querySelector('#trail-bar-slot')).toBeNull();

    fireEvent.click(container.querySelector('[data-goto-tab="guide"]')!);
    expect(container.querySelector('#trail-bar-slot')).toBeNull();

    // Return to workbench and open help popover via ? button
    fireEvent.click(container.querySelector('[data-goto-tab="workbench"]')!);
    const helpBtn = container.querySelector('#wb-help-trigger') as HTMLButtonElement | null;
    const helpPop = container.querySelector('#wb-help-popover') as HTMLElement | null;
    expect(helpBtn).not.toBeNull();
    expect(helpPop?.style.display).toBe('none');
    fireEvent.click(helpBtn!);
    expect(helpPop?.style.display).toBe('');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(helpPop?.style.display).toBe('none');

    // Command search: Cmd+K focuses search and finds C05 simulator
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    const searchInput = container.querySelector('#global-quick-search') as HTMLInputElement | null;
    expect(searchInput).not.toBeNull();
    expect(document.activeElement).toBe(searchInput);

    fireEvent.input(searchInput!, { target: { value: 'C05' } });
    const searchResults = container.querySelector('#global-search-results') as HTMLElement | null;
    expect(searchResults?.style.display).toBe('block');
    expect(searchResults?.textContent).toContain('物理模拟器');
    expect(searchResults?.textContent).toContain('C05');

    // Clear button resets query value and keeps quick suggestions open
    const clearBtn = container.querySelector('#global-search-clear') as HTMLButtonElement | null;
    expect(clearBtn?.style.display).not.toBe('none');
    fireEvent.click(clearBtn!);
    expect(searchInput?.value).toBe('');
    expect(clearBtn?.style.display).toBe('none');

    // Create a second branch in trail by visiting one concept, rewinding to start, and visiting another
    fireEvent.input(searchInput!, { target: { value: '布儒斯特角' } });
    fireEvent.keyDown(searchInput!, { key: 'Enter' });
    const trailNodes = container.querySelectorAll('[data-trail-jump]');
    expect(trailNodes.length).toBeGreaterThanOrEqual(2);
    fireEvent.click(trailNodes[0]);
    const searchInput2 = container.querySelector('#global-quick-search') as HTMLInputElement | null;
    fireEvent.input(searchInput2!, { target: { value: '马吕斯' } });
    fireEvent.keyDown(searchInput2!, { key: 'Enter' });

    // Multi-branch path diagram remains permanently rendered without any popover toggle or Escape dismissal
    expect(container.querySelector('#trail-branch-popover-btn')).toBeNull();
    expect(container.querySelector('#trail-dock-panel')).not.toBeNull();
    expect(container.querySelector('#trail-dock-panel .bc-trail-count')?.textContent).toContain('2 分支');
    expect(container.querySelectorAll('#trail-svg-viewport [data-trail-jump]').length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector('#trail-prune-btn')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(container.querySelector('#trail-dock-panel')).not.toBeNull();
    expect(container.querySelector('#trail-svg-viewport svg.bc-trail-svg')).not.toBeNull();

    // Search for C05 and press Enter to jump to sandbox
    const searchInput3 = container.querySelector('#global-quick-search') as HTMLInputElement | null;
    fireEvent.input(searchInput3!, { target: { value: 'C05' } });
    fireEvent.keyDown(searchInput3!, { key: 'Enter' });
    expect(root?.getAttribute('data-active-tab')).toBe('sandbox');
    expect(container.querySelector('#calcite-sandbox-root')).not.toBeNull();

    // Sandbox shows slim return-to-graph-node pill in trail bar
    const returnPill = container.querySelector('.bc-trail-return-pill') as HTMLButtonElement | null;
    expect(returnPill).not.toBeNull();
    fireEvent.click(returnPill!);
    expect(root?.getAttribute('data-active-tab')).toBe('workbench');

    unmount();
  });

  it('renders Khan Academy structured lesson with KaTeX LaTeX formulas in right inspector and supports seamless 2-column pane resizing', async () => {
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    // Confirm exact 3-column layout (.wb-sidebar + .wb-stage + .wb-drawer) with invisible edge resizer inside .wb-drawer
    const shell = container.querySelector('.wb-shell') as HTMLElement | null;
    expect(shell).not.toBeNull();
    expect(shell?.children.length).toBe(3);
    expect(shell?.children[0].classList.contains('wb-sidebar')).toBe(true);
    expect(shell?.children[1].classList.contains('wb-stage')).toBe(true);
    expect(shell?.children[2].classList.contains('wb-drawer')).toBe(true);

    const resizer = container.querySelector('#wb-pane-resizer') as HTMLElement | null;
    expect(resizer).not.toBeNull();
    expect(resizer?.getAttribute('role')).toBe('separator');

    // Drag seam left by 120px to widen the right drawer from 432px to 552px
    fireEvent.mouseDown(resizer!, { button: 0, clientX: 800 });
    expect(shell?.classList.contains('is-resizing')).toBe(true);
    fireEvent.mouseMove(window, { clientX: 680 });
    fireEvent.mouseUp(window);

    expect(shell?.classList.contains('is-resizing')).toBe(false);
    expect(shell?.style.getPropertyValue('--wb-drawer-width')).toBe('552px');
    expect(localStorage.getItem('polarcraft_bc_drawer_width_v1')).toBe('552');

    // Keyboard ArrowLeft widens further by 24px; double-click resets back to default 432px
    fireEvent.keyDown(resizer!, { key: 'ArrowLeft' });
    expect(shell?.style.getPropertyValue('--wb-drawer-width')).toBe('576px');
    fireEvent.doubleClick(resizer!);
    expect(shell?.style.getPropertyValue('--wb-drawer-width')).toBe('432px');
    expect(localStorage.getItem('polarcraft_bc_drawer_width_v1')).toBe('432');

    // Open a concept (马吕斯定律) via command search and verify Khan Academy structured lesson + KaTeX
    const searchInput = container.querySelector('#global-quick-search') as HTMLInputElement | null;
    expect(searchInput).not.toBeNull();
    fireEvent.input(searchInput!, { target: { value: '马吕斯' } });
    fireEvent.keyDown(searchInput!, { key: 'Enter' });

    const drawerBody = container.querySelector('.wb-drawer-body') as HTMLElement | null;
    expect(drawerBody).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-lesson')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-lead-card')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-formula-card')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-symbol-list')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-step-list')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-example-card')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-misconception-card')).not.toBeNull();
    expect(drawerBody?.querySelector('.ka-lab-card')).not.toBeNull();

    // Verify genuine KaTeX rendering with zero katex-error nodes
    expect(drawerBody?.querySelectorAll('.katex').length).toBeGreaterThan(5);
    expect(drawerBody?.querySelectorAll('.katex-error').length).toBe(0);

    // Switch audience between 中学版 and 本科定量版 and confirm both render Khan Academy + KaTeX cleanly
    const beginnerBtn = container.querySelector('[data-set-audience-stay="beginner"]') as HTMLButtonElement | null;
    fireEvent.click(beginnerBtn!);
    await waitFor(() => {
      expect(container.querySelector('.ka-lead-kicker')?.textContent).toContain('中学版');
    });
    expect(container.querySelectorAll('.wb-drawer-body .katex').length).toBeGreaterThan(5);
    expect(container.querySelectorAll('.wb-drawer-body .katex-error').length).toBe(0);

    const undergradBtn = container.querySelector('[data-set-audience-stay="undergrad"]') as HTMLButtonElement | null;
    fireEvent.click(undergradBtn!);
    await waitFor(() => {
      expect(container.querySelector('.ka-lead-kicker')?.textContent).toContain('本科定量版');
    });
    expect(container.querySelectorAll('.wb-drawer-body .katex').length).toBeGreaterThan(5);

    unmount();
  });

  it('draws the six domain color blocks and zone titles in ObsidianGalaxyEngine without altering graph structure', async () => {
    const ellipseSpy = vi.fn();
    const fillTextSpy = vi.fn();
    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      ellipse: ellipseSpy,
      rect: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      measureText: vi.fn((txt: string) => ({ width: txt.length * 10 })),
      fillText: fillTextSpy,
      strokeText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineJoin: 'round',
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
      globalAlpha: 1,
    };

    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(ellipseSpy).toHaveBeenCalled();
    });

    // Six thematic domain color zones drawn
    expect(ellipseSpy.mock.calls.length).toBeGreaterThanOrEqual(6);
    const drawnTexts = fillTextSpy.mock.calls.map((c) => String(c[0]));
    expect(drawnTexts).toContain('冰洲石双折射与偏振');
    expect(drawnTexts).toContain('激发红光与 260ms 余晖');
    expect(drawnTexts).toContain('高速快门与对照方法');
    expect(drawnTexts).toContain('界面反射与折射匹配');
    expect(drawnTexts).toContain('色偏振与鲁伯特之泪');
    expect(drawnTexts).toContain('糖水旋光与天光散射');

    unmount();
    getCtxSpy.mockRestore();
  });

  it('provides a two-level left directory (大类→小类), keeps non-highlighted node labels visible, and clears highlight via blank canvas click, toggle, Esc, or pill', async () => {
    const labelAlphaRecords: Array<{ text: string; alpha: number }> = [];
    const mockCtx: Record<string, unknown> = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      rect: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      measureText: vi.fn((txt: string) => ({ width: txt.length * 10 })),
      strokeText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineJoin: 'round',
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
      globalAlpha: 1,
    };
    mockCtx.fillText = vi.fn((txt: string) => {
      labelAlphaRecords.push({ text: String(txt), alpha: Number(mockCtx.globalAlpha) });
    });

    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);

    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/basic-course']}>
        <BasicCoursePage />
      </MemoryRouter>,
    );

    // 1. Left two-level directory (6 大类 → 小类) renders immediately
    const sidebar = container.querySelector('#wb-directory-sidebar') as HTMLElement | null;
    expect(sidebar).not.toBeNull();
    const majorGroups = sidebar!.querySelectorAll('[data-dir-group]');
    const subgroups = sidebar!.querySelectorAll('[data-dir-subgroup]');
    expect(majorGroups.length).toBe(6);
    expect(subgroups.length).toBeGreaterThanOrEqual(14);

    // Expand/collapse a single 大类 via chevron toggle
    const calciteCaret = sidebar!.querySelector('[data-dir-toggle-group="calcite_optics"]') as HTMLButtonElement;
    expect(calciteCaret.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(calciteCaret);
    expect(sidebar!.querySelector('[data-dir-toggle-group="calcite_optics"]')?.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(sidebar!.querySelector('[data-dir-toggle-group="calcite_optics"]')!);
    expect(sidebar!.querySelector('[data-dir-toggle-group="calcite_optics"]')?.getAttribute('aria-expanded')).toBe('true');

    // Directory inline filter narrows to matching categories/subcategories
    const dirFilter = sidebar!.querySelector('#wb-dir-filter') as HTMLInputElement;
    fireEvent.input(dirFilter, { target: { value: '反射' } });
    expect(sidebar!.querySelectorAll('[data-dir-group]').length).toBe(1);
    fireEvent.click(sidebar!.querySelector('#wb-dir-filter-clear')!);
    expect(sidebar!.querySelectorAll('[data-dir-group]').length).toBe(6);

    // 2. Click a 大类 ("界面反射") -> highlights on graph + opens inspector + shows floating highlight chip
    fireEvent.click(sidebar!.querySelector('[data-dir-group="reflection"]')!);
    expect(container.querySelector('#wb-clear-highlight-btn')).not.toBeNull();
    expect(container.querySelector('.wb-highlight-text')?.textContent).toContain('界面反射');
    expect(container.querySelector('.wb-drawer-header')?.textContent).toContain('界面反射');

    // Wait for canvas draw frame while highlighted and verify OTHER groups' node names are STILL drawn with readable alpha!
    labelAlphaRecords.length = 0;
    await waitFor(() => {
      expect(labelAlphaRecords.length).toBeGreaterThan(20);
    });
    const otherNodeDraw = labelAlphaRecords.find((r) => r.text.includes('折射定律') || r.text.includes('双折射'));
    const highlightedNodeDraw = labelAlphaRecords.find((r) => r.text.includes('布儒斯特角'));
    expect(highlightedNodeDraw).toBeDefined();
    expect(highlightedNodeDraw!.alpha).toBeGreaterThanOrEqual(0.9);
    expect(otherNodeDraw).toBeDefined();
    expect(otherNodeDraw!.alpha).toBeGreaterThanOrEqual(0.4);

    // 3a. Re-clicking the active 大类 toggles highlight off (no need to click 返回)
    fireEvent.click(sidebar!.querySelector('[data-dir-group="reflection"]')!);
    expect(container.querySelector('#wb-clear-highlight-btn')).toBeNull();

    // 3b. Click a 小类 -> highlights subgroup; pressing Escape cancels highlight
    const firstSub = sidebar!.querySelector('[data-dir-subgroup^="calcite_optics::mod::"]') as HTMLButtonElement;
    expect(firstSub).not.toBeNull();
    fireEvent.click(firstSub);
    expect(container.querySelector('#wb-clear-highlight-btn')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(container.querySelector('#wb-clear-highlight-btn')).toBeNull();

    // 3c. Highlight again -> clicking blank canvas background cancels highlight immediately!
    fireEvent.click(sidebar!.querySelector('[data-dir-group="chromatic"]')!);
    expect(container.querySelector('#wb-clear-highlight-btn')).not.toBeNull();
    const canvas = container.querySelector('.wb-canvas-viewport canvas') as HTMLCanvasElement;
    expect(canvas).not.toBeNull();
    fireEvent.mouseDown(canvas, { clientX: 2, clientY: 2 });
    fireEvent.mouseUp(window, { clientX: 2, clientY: 2 });
    expect(container.querySelector('#wb-clear-highlight-btn')).toBeNull();

    // 3d. Highlight again -> clicking floating "取消高亮" chip clears highlight
    fireEvent.click(sidebar!.querySelector('[data-dir-group="luminescence"]')!);
    expect(container.querySelector('#wb-clear-highlight-btn')).not.toBeNull();
    fireEvent.click(container.querySelector('#wb-clear-highlight-btn')!);
    expect(container.querySelector('#wb-clear-highlight-btn')).toBeNull();

    // 4. Sidebar collapse & reopen toggle works cleanly
    fireEvent.click(sidebar!.querySelector('#wb-dir-collapse-btn')!);
    expect(container.querySelector('.wb-shell')?.classList.contains('is-dir-collapsed')).toBe(true);
    const reopenBtn = container.querySelector('#wb-dir-expand-btn') as HTMLButtonElement;
    expect(reopenBtn.style.display).not.toBe('none');
    fireEvent.click(reopenBtn);
    expect(container.querySelector('.wb-shell')?.classList.contains('is-dir-collapsed')).toBe(false);

    unmount();
    getCtxSpy.mockRestore();
  });
});
