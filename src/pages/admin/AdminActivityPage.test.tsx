// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getActivity, getActivityDetail } = vi.hoisted(() => ({
  getActivity: vi.fn(),
  getActivityDetail: vi.fn(),
}));

vi.mock('@/lib/admin-user.service', () => ({
  adminUserApi: { getActivity, getActivityDetail },
}));

vi.mock('@/components/shared/PersistentHeader', () => ({
  PersistentHeader: ({ moduleName }: { moduleName?: string }) => <div>{moduleName}</div>,
}));

import AdminActivityPage from './AdminActivityPage';
import { buildActivityReportCsv } from './activityReportCsv';

function toDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function presetRange(days: number): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return { start: toDateInput(start), end: toDateInput(end) };
}

const activity = {
  status: 'ok' as const,
  segment: 'student' as const,
  range: { ...presetRange(7), days: 30 },
  generated_at: '2026-07-10T08:00:00.000Z',
  summary: {
    active_users: 18,
    meaningful_events: 146,
    pageviews: 62,
    learning_actions: 84,
  },
  previous_summary: {
    range: { start: '2026-05-11', end: '2026-06-09', days: 30 },
    active_users: 12,
    meaningful_events: 146,
    pageviews: 124,
    learning_actions: 0,
  },
  daily: [
    { date: '2026-07-09', active_users: 7, pageviews: 24, learning_actions: 31 },
    { date: '2026-07-10', active_users: 9, pageviews: 38, learning_actions: 53 },
  ],
  top_pages: [
    { path: '/experiments/calcite', pageviews: 21, unique_users: 8 },
  ],
  activity_breakdown: [
    { event: 'experiment_opened', count: 42, unique_users: 11 },
    { event: '$pageview', count: 21, unique_users: 8 },
  ],
  module_breakdown: [
    {
      module: 'module1',
      label: '实验内容',
      pageviews: 21,
      unique_users: 8,
      users: [{ user_id: 'learner-1', username: '林晓光', pageviews: 12 }],
    },
    {
      module: 'module6',
      label: '虚拟课题',
      pageviews: 6,
      unique_users: 2,
      users: [{ user_id: 'learner-2', username: '王小雨', pageviews: 6 }],
    },
  ],
  top_users: [
    {
      user_id: 'learner-1',
      username: 'learner-account',
      display_name: '林晓光',
      user_type: 'student' as const,
      events: 32,
      pageviews: 12,
      learning_actions: 20,
      last_activity: '2026-07-10T07:30:00.000Z',
    },
  ],
};

const learnerDetail = {
  status: 'ok' as const,
  username: 'learner-account',
  display_name: '林晓光',
  user_type: 'student' as const,
  range: { ...presetRange(7), days: 30 },
  previous_range: { start: '2026-05-11', end: '2026-06-09', days: 30 },
  generated_at: '2026-07-10T08:00:00.000Z',
  last_activity: '2026-07-10T07:30:00.000Z',
  summary: {
    meaningful_events: 32,
    pageviews: 12,
    learning_actions: 20,
    active_days: 2,
    average_meaningful_events_per_active_day: 16,
    learning_action_rate: 62.5,
  },
  previous_summary: {
    meaningful_events: 16,
    pageviews: 10,
    learning_actions: 20,
    active_days: 1,
    average_meaningful_events_per_active_day: 16,
    learning_action_rate: 125,
  },
  daily: [
    { date: '2026-07-09', events: 12, pageviews: 5, learning_actions: 7 },
    { date: '2026-07-10', events: 20, pageviews: 7, learning_actions: 13 },
  ],
  top_pages: [{ path: '/experiments/calcite', pageviews: 9 }],
  module_breakdown: [
    { module: 'module1', label: '实验内容', pageviews: 9, active_days: 2 },
  ],
  hourly: [{ weekday: 4, hour: 20, count: 6 }],
};

function renderPage(initialPath = '/admin/activity') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AdminActivityPage />
    </MemoryRouter>
  );
}

describe('AdminActivityPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getActivity.mockResolvedValue(activity);
    getActivityDetail.mockResolvedValue(learnerDetail);
  });

  it('loads the last 7 days by default and renders the dashboard data', async () => {
    renderPage();

    await waitFor(() =>
      expect(getActivity).toHaveBeenCalledWith({
        ...presetRange(7),
        userType: 'student',
        limit: 10,
      })
    );
    expect(await screen.findByRole('heading', { name: '用户活动' })).toBeDefined();
    expect(screen.getAllByText('活跃学生').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('18')).toBeDefined();
    expect(screen.getByText('146')).toBeDefined();
    expect(screen.getByText('62')).toBeDefined();
    expect(screen.getByText('84')).toBeDefined();
    expect(screen.getByText('至少有 1 次有效活动的已识别学生人数，按账号去重。')).toBeDefined();
    expect(screen.getByText('学生主动产生的活动总次数，不含自动采集、离开页面、性能上报、身份识别和属性设置。')).toBeDefined();
    expect(screen.getByText('已识别学生打开页面的次数。')).toBeDefined();
    expect(screen.getByText('进入实验、标记实验完成、完成测验，以及在虚拟课题组创建议题、提交申请、参与讨论、添加课题产出和完成任务的合计次数。')).toBeDefined();
    expect(screen.getByText('起止日期均计入。只统计已登录学生，未登录的访问不在其中。')).toBeDefined();
    expect(screen.getByRole('img', { name: '每日活动趋势' })).toBeDefined();
    expect(screen.getByRole('table', { name: '每日活动趋势数据' })).toBeDefined();
    expect(screen.getByText('实验内容 · 课程详情')).toBeDefined();
    expect(screen.getByText(/\/experiments\/calcite/)).toBeDefined();
    expect(screen.getByText('进入实验')).toBeDefined();
    const mixPanel = screen.getByRole('heading', { name: '活动构成' }).closest('section');
    expect(mixPanel).not.toBeNull();
    expect(within(mixPanel!).getByText('页面访问')).toBeDefined();
    expect(screen.getAllByText('林晓光').length).toBeGreaterThanOrEqual(1);
  });

  it('renders the module breakdown with per-module learners', async () => {
    renderPage();

    const modulePanel = (
      await screen.findByRole('heading', { name: '模块热度' })
    ).closest('section');
    expect(modulePanel).not.toBeNull();
    expect(within(modulePanel!).getByText('实验内容')).toBeDefined();
    expect(within(modulePanel!).getByText('虚拟课题')).toBeDefined();
    expect(within(modulePanel!).getByText('21 次 / 8 人')).toBeDefined();
    expect(within(modulePanel!).getByText('王小雨')).toBeDefined();
  });

  it('renders the admin-resolved learner name instead of the account username', async () => {
    renderPage();

    const rankingPanel = (
      await screen.findByRole('heading', { name: '活跃学生排行' })
    ).closest('section');
    expect(rankingPanel).not.toBeNull();
    expect(within(rankingPanel!).getByText('林晓光')).toBeDefined();
    expect(within(rankingPanel!).queryByText('learner-account')).toBeNull();
  });

  it('keeps a legacy account visible and labels its missing identity', async () => {
    getActivity.mockResolvedValue({
      ...activity,
      top_users: [
        ...activity.top_users,
        {
          user_id: 'legacy-user',
          username: 'legacy-account',
          display_name: '旧账号',
          user_type: null,
          events: 8,
          pageviews: 5,
          learning_actions: 3,
          last_activity: '2026-07-09T07:30:00.000Z',
        },
      ],
    });
    renderPage();

    const rankingPanel = (
      await screen.findByRole('heading', { name: '活跃学生排行' })
    ).closest('section');
    expect(rankingPanel).not.toBeNull();
    expect(within(rankingPanel!).getByText('旧账号')).toBeDefined();
    expect(within(rankingPanel!).getByText('未分类')).toBeDefined();
  });

  it('defaults to students and makes one request when the activity segment changes', async () => {
    getActivity.mockImplementation(({ userType }: { userType: 'student' | 'teacher' | 'all' }) =>
      Promise.resolve({ ...activity, segment: userType })
    );
    renderPage();

    await waitFor(() => expect(getActivity).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: '学生' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: '教师' }));

    await waitFor(() => {
      expect(getActivity).toHaveBeenCalledTimes(2);
      expect(getActivity).toHaveBeenLastCalledWith({
        ...presetRange(7),
        userType: 'teacher',
        limit: 10,
      });
    });
    expect(screen.getByRole('button', { name: '教师' }).getAttribute('aria-pressed')).toBe('true');
    expect(await screen.findByRole('heading', { name: '活跃教师排行' })).toBeDefined();
  });

  it('closes the activity drawer when the segment changes', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: '查看 林晓光 的活动详情' }));
    const drawer = await screen.findByRole('dialog', { name: '林晓光 的活动详情' });
    expect(within(drawer).getByText('学生')).toBeDefined();

    getActivity.mockClear();
    getActivity.mockResolvedValue({ ...activity, segment: 'teacher' });
    fireEvent.click(screen.getByRole('button', { name: '教师' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(getActivity).toHaveBeenCalledTimes(1));
  });

  it('does not label an unresolved module user as unclassified in the all segment', async () => {
    getActivity.mockImplementation(({ userType }: { userType: 'student' | 'teacher' | 'all' }) =>
      Promise.resolve({ ...activity, segment: userType })
    );
    getActivityDetail.mockReturnValue(new Promise(() => undefined));
    renderPage();

    await waitFor(() => expect(getActivity).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: '全部' }));
    await waitFor(() => expect(getActivity).toHaveBeenCalledTimes(2));

    const modulePanel = (
      await screen.findByRole('heading', { name: '模块热度' })
    ).closest('section');
    expect(modulePanel).not.toBeNull();
    fireEvent.click(within(modulePanel!).getByText('虚拟课题'));
    fireEvent.click(within(modulePanel!).getByRole('button', { name: /王小雨/ }));

    const drawer = await screen.findByRole('dialog', { name: '王小雨 的活动详情' });
    expect(within(drawer).queryByText('未分类')).toBeNull();
    expect(within(drawer).getByLabelText('正在加载账号活动详情')).toBeDefined();
  });

  it('does not infer a student identity for an unresolved legacy module user', async () => {
    getActivityDetail.mockReturnValue(new Promise(() => undefined));
    renderPage();

    const modulePanel = (
      await screen.findByRole('heading', { name: '模块热度' })
    ).closest('section');
    expect(modulePanel).not.toBeNull();
    fireEvent.click(within(modulePanel!).getByText('虚拟课题'));
    fireEvent.click(within(modulePanel!).getByRole('button', { name: /王小雨/ }));

    const drawer = await screen.findByRole('dialog', { name: '王小雨 的活动详情' });
    expect(within(drawer).queryByText('学生')).toBeNull();
    expect(within(drawer).queryByText('未分类')).toBeNull();
    expect(within(drawer).getByLabelText('正在加载账号活动详情')).toBeDefined();
  });

  it('reloads when a preset range is selected', async () => {
    renderPage();
    await waitFor(() =>
      expect(getActivity).toHaveBeenCalledWith({
        ...presetRange(7),
        userType: 'student',
        limit: 10,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: '近 30 天' }));

    await waitFor(() =>
      expect(getActivity).toHaveBeenLastCalledWith({
        ...presetRange(30),
        userType: 'student',
        limit: 10,
      })
    );
    expect(screen.getByRole('button', { name: '近 30 天' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
  });

  it('queries only the final custom date range after it is applied', async () => {
    renderPage();
    await waitFor(() => expect(getActivity).toHaveBeenCalled());
    getActivity.mockClear();

    fireEvent.change(screen.getByLabelText('开始日期'), {
      target: { value: '2026-06-01' },
    });
    fireEvent.change(screen.getByLabelText('结束日期'), {
      target: { value: '2026-06-30' },
    });

    expect(getActivity).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '查询自定义日期' }));

    await waitFor(() =>
      expect(getActivity).toHaveBeenCalledTimes(1)
    );
    expect(getActivity).toHaveBeenLastCalledWith({
      start: '2026-06-01',
      end: '2026-06-30',
      userType: 'student',
      limit: 10,
    });
  });

  it('flags an inverted custom range instead of querying', async () => {
    renderPage();
    await waitFor(() => expect(getActivity).toHaveBeenCalled());
    getActivity.mockClear();

    fireEvent.change(screen.getByLabelText('开始日期'), {
      target: { value: '2026-06-30' },
    });
    fireEvent.change(screen.getByLabelText('结束日期'), {
      target: { value: '2026-06-01' },
    });

    expect(await screen.findByRole('alert')).toBeDefined();
    expect(getActivity).not.toHaveBeenCalledWith(
      expect.objectContaining({ start: '2026-06-30', end: '2026-06-01' })
    );
  });

  it('reloads when the learner list size changes', async () => {
    renderPage();
    await waitFor(() => expect(getActivity).toHaveBeenCalled());

    fireEvent.change(await screen.findByLabelText(/显示人数/), {
      target: { value: 'all' },
    });

    await waitFor(() =>
      expect(getActivity).toHaveBeenLastCalledWith(
        expect.objectContaining({ limit: 'all' })
      )
    );
  });

  it('shows a dashboard-shaped loading skeleton', () => {
    getActivity.mockReturnValue(new Promise(() => undefined));

    renderPage();

    expect(screen.getByLabelText('正在加载学生活动')).toBeDefined();
  });

  it('uses the selected segment in loading and error copy', async () => {
    let rejectTeacher: ((reason: Error) => void) | undefined;
    getActivity
      .mockResolvedValueOnce(activity)
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectTeacher = reject;
          })
      );
    renderPage();

    await screen.findByRole('heading', { name: '活跃学生排行' });
    fireEvent.click(screen.getByRole('button', { name: '教师' }));
    expect(screen.getByLabelText('正在加载教师活动')).toBeDefined();

    await act(async () => {
      rejectTeacher?.(new Error('行为统计服务暂时不可用'));
    });
    expect(await screen.findByText('加载教师活动失败')).toBeDefined();
  });

  it('shows an empty state when the selected range has no activity', async () => {
    getActivity.mockResolvedValue({
      ...activity,
      summary: {
        active_users: 0,
        meaningful_events: 0,
        pageviews: 0,
        learning_actions: 0,
      },
      daily: [
        { date: '2026-07-09', active_users: 0, pageviews: 0, learning_actions: 0 },
        { date: '2026-07-10', active_users: 0, pageviews: 0, learning_actions: 0 },
      ],
      top_pages: [],
      activity_breakdown: [],
      module_breakdown: [],
      top_users: [],
    });

    renderPage();

    expect(await screen.findByText('暂无活动数据')).toBeDefined();
    expect(screen.getByText(/还没有已登录学生的活动/)).toBeDefined();
  });

  it('shows a teacher-friendly disabled state', async () => {
    getActivity.mockResolvedValue({
      status: 'disabled',
      segment: 'student',
      range: { ...presetRange(7), days: 30 },
      generated_at: '2026-07-10T08:00:00.000Z',
      summary: null,
      daily: [],
      top_pages: [],
      activity_breakdown: [],
      module_breakdown: [],
      top_users: [],
    });

    renderPage();

    expect(await screen.findByText('行为统计暂未启用')).toBeDefined();
    expect(screen.queryByText(/PostHog/i)).toBeNull();
  });

  it('renders a missing last activity without inventing a date', async () => {
    getActivity.mockResolvedValue({
      ...activity,
      top_users: [{ ...activity.top_users[0], last_activity: null }],
    });

    renderPage();

    expect(await screen.findByText('暂无记录')).toBeDefined();
  });

  it('keeps a single-point trend finite', async () => {
    getActivity.mockResolvedValue({
      ...activity,
      daily: [activity.daily[0]],
    });

    renderPage();

    const chart = await screen.findByRole('img', { name: '每日活动趋势' });
    expect(chart.outerHTML).not.toContain('NaN');
  });

  it('marks both trend axes with scale ticks and units', async () => {
    renderPage();

    const chart = await screen.findByRole('img', { name: '每日活动趋势' });
    const metrics = screen.getByRole('group', { name: '趋势指标' });
    fireEvent.click(within(metrics).getByRole('button', { name: '学习行为' }));
    // 学习行为峰值 53 → 纵轴取整到 0/20/40/60。
    for (const tick of ['0', '20', '40', '60']) {
      expect(within(chart).getByText(tick)).toBeDefined();
    }
    // 横轴标出日期刻度（两天全标）。
    expect(within(chart).getAllByText(/月|\//).length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText(/纵轴：当日学习行为（次） · 横轴：日期/)
    ).toBeDefined();
  });

  it('renders the learner drawer normalized three-series trend', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: '查看 林晓光 的活动详情' }));

    const drawer = await screen.findByRole('dialog', { name: '林晓光 的活动详情' });
    const chart = within(drawer).getByRole('img', { name: '每日三指标相对趋势' });
    const legend = within(drawer).getByLabelText('趋势图例');
    for (const label of ['有效活动', '页面访问', '学习行为']) {
      expect(within(legend).getByText(label)).toBeDefined();
    }
    for (const tick of ['0%', '25%', '50%', '75%', '100%']) {
      expect(within(chart).getByText(tick)).toBeDefined();
    }
    expect(
      within(drawer).getByText(/曲线高度不可用于比较三项绝对数量/)
    ).toBeDefined();
    expect(within(drawer).getByRole('table', { name: '每日活动数据' })).toBeDefined();
    expect(chart.outerHTML).not.toContain('NaN');

    fireEvent.focus(chart);
    expect(within(drawer).getByRole('status').textContent).toContain('2026-07-09');
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(within(drawer).getByRole('status').textContent).toBe('');
    expect(screen.getByRole('dialog', { name: '林晓光 的活动详情' })).toBeDefined();
  });

  it('retries after an upstream error', async () => {
    getActivity
      .mockRejectedValueOnce(new Error('行为统计服务暂时不可用'))
      .mockResolvedValueOnce(activity);

    renderPage();

    expect(await screen.findByText('加载学生活动失败')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: '重试' }));

    await waitFor(() => expect(getActivity).toHaveBeenCalledTimes(2));
    expect((await screen.findAllByText('林晓光')).length).toBeGreaterThanOrEqual(1);
  });

  it('compares each metric against the preceding window', async () => {
    renderPage();

    const overview = (await screen.findByLabelText('活动概览')) as HTMLElement;
    // 18 vs 12 学生, 146 vs 146 活动, 62 vs 124 访问, 84 vs 0 行为
    expect(within(overview).getByText(/较上期 \+50%/)).toBeDefined();
    expect(within(overview).getByText(/较上期持平/)).toBeDefined();
    expect(within(overview).getByText(/较上期 -50%/)).toBeDefined();
    expect(within(overview).getByText(/较上期新增 84/)).toBeDefined();
  });

  it('omits the comparison when the payload has no previous window', async () => {
    getActivity.mockResolvedValue({ ...activity, previous_summary: null });

    renderPage();

    const overview = (await screen.findByLabelText('活动概览')) as HTMLElement;
    expect(within(overview).queryByText(/较上期/)).toBeNull();
  });

  it('opens the learner drawer from a ranking row', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: '查看 林晓光 的活动详情' }));

    const drawer = await screen.findByRole('dialog', { name: '林晓光 的活动详情' });
    await waitFor(() =>
      expect(getActivityDetail).toHaveBeenCalledWith('learner-1', presetRange(7))
    );
    expect(within(drawer).getByText('32')).toBeDefined();
    expect(within(drawer).getAllByText(/较上期 \+100%/).length).toBeGreaterThanOrEqual(1);
    expect(within(drawer).getByText('实验内容 · 课程详情')).toBeDefined();
    expect(within(drawer).getByRole('table', { name: /按星期与时段统计的活动次数/ })).toBeDefined();
  });

  it('closes the learner drawer without losing the dashboard', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: '查看 林晓光 的活动详情' }));
    await screen.findByRole('dialog', { name: '林晓光 的活动详情' });
    fireEvent.click(screen.getByRole('button', { name: '关闭账号活动详情' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { name: '用户活动' })).toBeDefined();
  });

  it('surfaces a drawer-level failure without breaking the dashboard', async () => {
    getActivityDetail.mockRejectedValue(new Error('行为数据查询失败，请稍后重试'));

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: '查看 林晓光 的活动详情' }));

    expect(await screen.findByText('加载账号活动详情失败')).toBeDefined();
    expect(screen.getByRole('heading', { name: '用户活动' })).toBeDefined();
  });

  it('supports the 90-day period preset and manual refresh from the last-updated bar', async () => {
    renderPage();

    const metaBar = await screen.findByTestId('activity-meta-bar');
    expect(within(metaBar).getByText(/数据更新时间：/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: '近 90 天' }));
    await waitFor(() =>
      expect(getActivity).toHaveBeenLastCalledWith({
        ...presetRange(90),
        userType: 'student',
        limit: 10,
      })
    );
    expect(screen.getByRole('button', { name: '近 90 天' }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    const callsBeforeRefresh = getActivity.mock.calls.length;
    fireEvent.click(await screen.findByRole('button', { name: '刷新数据' }));
    await waitFor(() => expect(getActivity).toHaveBeenCalledTimes(callsBeforeRefresh + 1));
  });

  it('toggles between line trend and daily activity histogram without NaN coordinates', async () => {
    getActivity.mockResolvedValue({
      ...activity,
      daily: [activity.daily[0]],
    });

    renderPage();

    const chartGroup = await screen.findByRole('group', { name: '趋势图视图' });
    const lineBtn = within(chartGroup).getByRole('button', { name: '折线图' });
    const histogramBtn = within(chartGroup).getByRole('button', { name: '柱状图' });
    expect(lineBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId('daily-histogram-bars')).toBeNull();

    fireEvent.click(histogramBtn);
    expect(histogramBtn.getAttribute('aria-pressed')).toBe('true');
    const bars = screen.getByTestId('daily-histogram-bars');
    expect(bars.querySelectorAll('rect').length).toBe(1);
    const chart = screen.getByRole('img', { name: '每日活动趋势' });
    expect(chart.outerHTML).not.toContain('NaN');
  });

  it('renders leaderboard inline progress bars, role column, and member search filter', async () => {
    getActivity.mockResolvedValue({
      ...activity,
      top_users: [
        ...activity.top_users,
        {
          user_id: 'learner-2',
          username: 'rain-account',
          display_name: '王小雨',
          user_type: 'student' as const,
          events: 8,
          pageviews: 3,
          learning_actions: 5,
          last_activity: '2026-07-09T09:00:00.000Z',
        },
      ],
    });

    renderPage();

    const rankingPanel = (
      await screen.findByRole('heading', { name: '活跃学生排行' })
    ).closest('section')!;
    expect(within(rankingPanel).getByRole('columnheader', { name: '身份' })).toBeDefined();
    expect(within(rankingPanel).getByRole('columnheader', { name: '最近活动' })).toBeDefined();
    expect(within(rankingPanel).getByText('#1')).toBeDefined();
    expect(within(rankingPanel).getByText('#2')).toBeDefined();

    const eventBars = within(rankingPanel).getAllByTestId('leaderboard-events-bar');
    expect((eventBars[0] as HTMLElement).style.width).toBe('100%');
    expect((eventBars[1] as HTMLElement).style.width).toBe('25%');

    const filterInput = within(rankingPanel).getByLabelText('筛选排行成员');
    fireEvent.change(filterInput, { target: { value: '王小雨' } });
    expect(within(rankingPanel).queryByText('林晓光')).toBeNull();
    expect(within(rankingPanel).getByText('王小雨')).toBeDefined();
    expect(within(rankingPanel).getByText('#2')).toBeDefined();
  });

  it('builds a UTF-8 BOM CSV with formula-injection protection and triggers download', async () => {
    const csv = buildActivityReportCsv({
      ...activity,
      top_users: [
        activity.top_users[0],
        {
          user_id: 'formula-user',
          username: '=HYPERLINK("http://evil")',
          display_name: '+危险名称,含逗号',
          user_type: 'teacher',
          events: 10,
          pageviews: 4,
          learning_actions: 6,
          last_activity: null,
        },
      ],
    });

    expect(csv.startsWith('\uFEFF排名,姓名,账号,身份,有效活动,页面访问,学习行为,最近活动')).toBe(true);
    expect(csv).toContain('1,林晓光,learner-account,学生,32,12,20');
    expect(csv).toContain('2,"\'+危险名称,含逗号","\'=HYPERLINK(""http://evil"")",教师,10,4,6,暂无记录');

    const createObjectUrlSpy = vi.fn(() => 'blob:activity-csv');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    });
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    renderPage();
    const exportBtn = await screen.findByRole('button', { name: '导出 CSV' });
    fireEvent.click(exportBtn);

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:activity-csv');

    anchorClickSpy.mockRestore();
  });

  describe('with the extended payload', () => {
    const extended = {
      ...activity,
      range: { start: '2026-07-01', end: '2026-07-10', days: 10 },
      previous_summary: {
        ...activity.previous_summary,
        range: { start: '2026-06-21', end: '2026-06-30', days: 10 },
      },
      daily: activity.daily.map((day, index) => ({ ...day, events: 60 + index })),
      previous_daily: [
        { date: '2026-06-29', active_users: 5, events: 40, pageviews: 20, learning_actions: 9 },
        { date: '2026-06-30', active_users: 14, events: 41, pageviews: 21, learning_actions: 8 },
      ],
      audience: {
        new_users: 10,
        retained_users: 5,
        returning_users: 3,
        lapsed_users: 7,
        previous_new_users: 5,
        average_active_days: 2.4,
        previous_average_active_days: 3,
        active_day_buckets: [
          { min_days: 1, max_days: 1, users: 9 },
          { min_days: 2, max_days: 3, users: 6 },
          { min_days: 4, max_days: null, users: 3 },
        ],
      },
      sessions: { count: 40, median_seconds: 123 },
      previous_sessions: { count: 0, median_seconds: 0 },
      progress: {
        experiment_users: 9,
        completion_users: 4,
        quiz_started_users: 3,
        quiz_completed_users: 2,
        average_quiz_percent: 87.5,
      },
      previous_progress: {
        experiment_users: 6,
        completion_users: 4,
        quiz_started_users: 0,
        quiz_completed_users: 0,
        average_quiz_percent: null,
      },
      retention: [
        { week_start: '2026-06-22', size: 4, active: [4, 1, 2] },
        { week_start: '2026-06-29', size: 6, active: [6, 3] },
      ],
      hourly: [
        { weekday: 3, hour: 20, count: 11 },
        { weekday: 3, hour: 21, count: 8 },
        { weekday: 5, hour: 9, count: 4 },
      ],
      devices: [
        { device: 'desktop' as const, sessions: 30, unique_users: 9 },
        { device: 'mobile' as const, sessions: 10, unique_users: 4 },
      ],
      top_experiments: [
        {
          experiment_id: 'exp-1',
          title: '冰洲石双折射',
          opens: 25,
          unique_users: 8,
          completed_users: 4,
        },
        {
          experiment_id: 'abcdefgh-1234',
          title: null,
          opens: 3,
          unique_users: 2,
          completed_users: 0,
        },
      ],
      top_users: [{ ...activity.top_users[0], active_days: 6 }],
      lapsed_users: Array.from({ length: 9 }, (_, index) => ({
        user_id: `lapsed-${index}`,
        username: `lapsed-account-${index}`,
        display_name: `未访学生${index}`,
        user_type: 'student' as const,
        previous_events: 30 - index,
        last_activity: '2026-06-28T07:30:00.000Z',
      })),
    };
    const panelOf = async (name: string) =>
      within((await screen.findByRole('heading', { name })).closest('section')!);

    beforeEach(() => {
      getActivity.mockResolvedValue(extended);
    });

    it('adds the people and depth figures to the overview', async () => {
      renderPage();

      const overview = within(await screen.findByLabelText('活动概览'));
      expect(overview.getAllByText('首次活跃').length).toBeGreaterThan(0);
      expect(overview.getByText('2.4 天')).toBeDefined();
      expect(overview.getByText('2 分 3 秒')).toBeDefined();
      expect(overview.getByText('较上期 +100%')).toBeDefined();
      expect(overview.getByText('较上期 -20%')).toBeDefined();
      // 上期没有会话记录时不能写成「新增 123」。
      expect(overview.queryByText(/新增 123/)).toBeNull();
    });

    it('shows composition, active days, devices and learning progress as shares', async () => {
      renderPage();

      const composition = await panelOf('学生构成');
      expect(composition.getByText('10 人 / 56%')).toBeDefined();
      expect(composition.getByText('7 人本期没来')).toBeDefined();
      expect((await panelOf('活跃天数')).getByText('4 天及以上')).toBeDefined();
      expect((await panelOf('使用设备')).getByText('75%')).toBeDefined();
      const progress = await panelOf('学习进展');
      expect(progress.getByText('9 人 / 50%')).toBeDefined();
      expect(progress.getByText('87.5%')).toBeDefined();
      const experiments = await panelOf('热门实验');
      expect(experiments.getByText('冰洲石双折射')).toBeDefined();
      expect(experiments.getByText('4 人完成，共进入 25 次')).toBeDefined();
      expect(experiments.getByText('未命名实验 abcdefgh')).toBeDefined();
    });

    it('names an experiment page by the experiment title', async () => {
      getActivity.mockResolvedValue({
        ...extended,
        top_pages: [
          { path: '/experiments/exp-1', pageviews: 30, unique_users: 8 },
          { path: '/experiments/unknown', pageviews: 5, unique_users: 2 },
        ],
      });
      renderPage();

      const pages = await panelOf('热门页面');
      expect(pages.getByText('冰洲石双折射')).toBeDefined();
      expect(pages.getByText('实验内容 · 课程详情')).toBeDefined();
    });

    it('marks unfinished retention weeks and leaves them out of the average', async () => {
      renderPage();

      const table = within(await screen.findByRole('table', { name: '按首次活跃周统计的每周留存' }));
      const average = within(table.getByRole('row', { name: /^平均/ }));
      // 7/6 当周未结束：第 2 周平均只剩 6/22 那组的 1/4，第 3 周还算不出来。
      expect(average.getByText('25%')).toBeDefined();
      expect(average.getByText('—')).toBeDefined();
      expect(table.getByTitle('6 人中有 3 人回来（该周尚未结束）')).toBeDefined();
      expect(table.getByTitle('4 人中有 1 人回来')).toBeDefined();
    });

    it('groups activity into two-hour slots and names the busiest one', async () => {
      renderPage();

      const hours = await panelOf('活跃时段');
      expect(hours.getByText(/周三 20–22 点最集中，共 19 次活动/)).toBeDefined();
      expect(hours.getByTitle('周三 20–22 点，19 次')).toBeDefined();
    });

    it('compares the hovered day with the matching day of the previous window', async () => {
      renderPage();

      const chart = await screen.findByRole('img', { name: '每日活动趋势' });
      expect(screen.getByText('最高 9 人（7/10）')).toBeDefined();
      fireEvent.pointerEnter(chart.querySelector('[data-day-index="1"]')!);
      expect(screen.getByText('7/10 周五')).toBeDefined();
      expect(screen.getByText('上期对应日（6/30）14 人')).toBeDefined();

      fireEvent.keyDown(chart, { key: 'ArrowLeft' });
      expect(screen.getByText('上期对应日（6/29）5 人')).toBeDefined();
      fireEvent.keyDown(chart, { key: 'Escape' });
      expect(screen.getByText('最高 9 人（7/10）')).toBeDefined();

      fireEvent.click(screen.getByRole('button', { name: '有效活动' }));
      expect(screen.getByText('最高 61 次（7/10）')).toBeDefined();
    });

    it('opens a lapsed learner on the previous window, where their activity is', async () => {
      renderPage();

      const lapsed = await panelOf('未再活跃的学生');
      expect(lapsed.queryByText('未访学生8')).toBeNull();
      fireEvent.click(lapsed.getByRole('button', { name: '再显示 1 人' }));
      expect(lapsed.getByText('未访学生8')).toBeDefined();

      fireEvent.click(lapsed.getByRole('button', { name: '查看 未访学生0 上期的活动详情' }));
      await waitFor(() =>
        expect(getActivityDetail).toHaveBeenCalledWith('lapsed-0', {
          start: '2026-06-21',
          end: '2026-06-30',
          days: 10,
        })
      );
    });

    it('lists active days in the ranking and at the end of the CSV', async () => {
      renderPage();

      expect((await panelOf('活跃学生排行')).getByText('6 天')).toBeDefined();
      const [header, row] = buildActivityReportCsv(extended).split('\r\n');
      expect(header.endsWith('统计结束日期,活跃天数')).toBe(true);
      expect(row.endsWith('2026-07-10,6')).toBe(true);
    });
  });

  it('hides the new panels when an older payload has no data for them', async () => {
    renderPage();

    await screen.findByRole('heading', { name: '活跃学生排行' });
    for (const name of ['学生构成', '每周留存', '活跃时段', '学习进展', '热门实验', '未再活跃的学生']) {
      expect(screen.queryByRole('heading', { name })).toBeNull();
    }
  });
});
