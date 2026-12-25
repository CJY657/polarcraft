// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getActivity, getActivityDetail, getDetail } = vi.hoisted(() => ({
  getActivity: vi.fn(),
  getActivityDetail: vi.fn(),
  getDetail: vi.fn(),
}))

vi.mock('@/lib/admin-user.service', () => ({
  adminUserApi: { getActivity, getActivityDetail, getDetail },
}))

vi.mock('@/components/shared/PersistentHeader', () => ({
  PersistentHeader: ({ moduleName }: { moduleName?: string }) => <div>{moduleName}</div>,
}))

import AdminUserActivityPage from './AdminUserActivityPage'

function toDateInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function presetRange(days: number) {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - (days - 1))
  return { start: toDateInput(start), end: toDateInput(end) }
}

const detail = {
  status: 'ok' as const,
  username: 'learner-account',
  display_name: '林晓光',
  user_type: 'student' as const,
  range: { ...presetRange(30), days: 30 },
  previous_range: { start: '2026-06-07', end: '2026-07-06', days: 30 },
  generated_at: '2026-08-05T08:00:00.000Z',
  last_activity: '2026-08-05T07:30:00.000Z',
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
    learning_actions: 8,
    active_days: 1,
    average_meaningful_events_per_active_day: 16,
    learning_action_rate: 50,
  },
  daily: [
    { date: '2026-08-04', events: 12, pageviews: 5, learning_actions: 7 },
    { date: '2026-08-05', events: 20, pageviews: 7, learning_actions: 13 },
  ],
  top_pages: [{ path: '/experiments/calcite', pageviews: 9 }],
  module_breakdown: [
    { module: 'module1', label: '实验内容', pageviews: 9, active_days: 2 },
    { module: 'module2', label: '偏振挑战', pageviews: 0, active_days: 0 },
    { module: 'module3', label: '理论模拟', pageviews: 0, active_days: 0 },
    { module: 'module4', label: '游戏挑战', pageviews: 0, active_days: 0 },
    { module: 'module5', label: '成果展示', pageviews: 0, active_days: 0 },
    { module: 'module6', label: '虚拟课题', pageviews: 0, active_days: 0 },
  ],
  hourly: [{ weekday: 3, hour: 15, count: 6 }],
}

const richDetail = {
  ...detail,
  account: {
    id: 'learner-1',
    role: 'user' as const,
    avatar_url: null,
    email: 'lin@example.com',
    email_verified: true,
    is_active: true,
    created_at: '2026-05-01T00:00:00.000Z',
    last_login_at: '2026-08-05T07:00:00.000Z',
  },
  previous_daily: [
    { date: '2026-07-05', events: 6, pageviews: 4, learning_actions: 2 },
    { date: '2026-07-06', events: 10, pageviews: 6, learning_actions: 4 },
  ],
  sessions: { count: 4, median_seconds: 125, total_seconds: 600 },
  previous_sessions: { count: 2, median_seconds: 100, total_seconds: 200 },
  learning_progress: {
    experiments_opened: 3,
    experiments_completed: 2,
    quizzes_started: 2,
    quizzes_completed: 1,
    average_quiz_percent: 85,
    best_quiz_percent: 92,
    research_actions: 4,
  },
  devices: [
    { device: 'desktop' as const, sessions: 3, events: 24 },
    { device: 'mobile' as const, sessions: 1, events: 8 },
  ],
  experiments: [
    {
      experiment_id: 'calcite',
      title: '冰洲石双折射实验',
      opens: 5,
      completed: true,
      last_interacted_at: '2026-08-05T07:20:00.000Z',
    },
  ],
  activity_breakdown: [
    { event: 'experiment_opened', count: 10, last_at: '2026-08-05T07:20:00.000Z' },
    { event: '$pageview', count: 12, last_at: '2026-08-05T07:30:00.000Z' },
  ],
  recent_events: [
    {
      timestamp: '2026-08-05T07:30:00.000Z',
      event: '$pageview',
      path: '/experiments/calcite',
      experiment_id: null,
      experiment_title: null,
      quiz_score: null,
      quiz_percent: null,
      quiz_tier: null,
      project_id: null,
      project_name: null,
      device: 'desktop' as const,
      completed: null,
    },
    {
      timestamp: '2026-08-05T07:10:00.000Z',
      event: 'quiz_completed',
      path: '/quiz',
      experiment_id: null,
      experiment_title: null,
      quiz_score: 18,
      quiz_percent: 92,
      quiz_tier: 'master',
      project_id: null,
      project_name: null,
      device: 'desktop' as const,
      completed: null,
    },
    {
      timestamp: '2026-08-04T09:15:00.000Z',
      event: 'experiment_completion_toggled',
      path: '/experiments/calcite',
      experiment_id: 'calcite',
      experiment_title: '冰洲石双折射实验',
      quiz_score: null,
      quiz_percent: null,
      quiz_tier: null,
      project_id: null,
      project_name: null,
      device: 'mobile' as const,
      completed: false,
    },
  ],
}

const profile = {
  user: {
    id: 'learner-1',
    username: 'learner-account',
    nickname: '小光',
    real_name: '林晓光',
    show_real_name_publicly: false,
    role: 'user' as const,
    user_type: 'student' as const,
    avatar_url: null,
    email: 'lin@example.com',
    email_verified: true,
    is_active: true,
    created_at: '2026-05-01T00:00:00.000Z',
    last_login_at: '2026-08-05T07:00:00.000Z',
  },
  educations: [
    {
      id: 'edu-1',
      organization: '零一学院',
      major: '物理学',
      degree_level: '本科',
      start_date: '2024-09-01',
      end_date: null,
      is_current: true,
    },
  ],
  research: {
    memberships: [
      {
        project_id: 'proj-1',
        project_name: '偏振成像研究',
        role: 'owner' as const,
        joined_at: '2026-05-10T00:00:00.000Z',
      },
    ],
    applications: [],
  },
}

function renderPage(
  initialEntries: string[] = ['/admin/activity/user/learner-1'],
  initialIndex = initialEntries.length - 1
) {
  return render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
      <Routes>
        <Route path="/admin/users" element={<div>用户管理返回目标</div>} />
        <Route path="/admin/activity/user/:userId" element={<ActivityTestRoute />} />
      </Routes>
    </MemoryRouter>
  )
}

function ActivityTestRoute() {
  const navigate = useNavigate()
  return (
    <>
      <AdminUserActivityPage />
      <button
        type="button"
        onClick={() => navigate('/admin/activity/user/learner-2')}
      >
        切换测试用户
      </button>
    </>
  )
}

describe('AdminUserActivityPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-08-05T12:00:00'))
    vi.clearAllMocks()
    getActivityDetail.mockResolvedValue(detail)
    getDetail.mockResolvedValue(profile)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('loads only the 30-day user detail and renders identity, KPIs, module shares and active days', async () => {
    renderPage()

    await waitFor(() =>
      expect(getActivityDetail).toHaveBeenCalledWith('learner-1', presetRange(30))
    )
    expect(getActivity).not.toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: '林晓光' })).toBeDefined()
    expect(screen.getByText(/账号 learner-account/)).toBeDefined()
    expect(screen.getByText('学生')).toBeDefined()
    expect(screen.getByRole('button', { name: '30 天' }).getAttribute('aria-pressed')).toBe('true')
    for (const days of [7, 30, 90, 180, 365]) {
      expect(screen.getByRole('button', { name: `${days} 天` })).toBeDefined()
    }

    const metrics = screen.getByLabelText('账号活动指标')
    expect(within(metrics).getByText('2 天')).toBeDefined()
    expect(within(metrics).getAllByText('16 次').length).toBeGreaterThanOrEqual(1)
    expect(within(metrics).getByText('62.5%')).toBeDefined()
    expect(screen.getByText(/六大模块覆盖 9 \/ 12 次页面访问（75%）/)).toBeDefined()
    expect(screen.getByText('9 次 · 2 天 · 75%')).toBeDefined()
  })

  it('renders rich dossier, session KPIs, mastery panels, devices, timeline filter, and CSV export', async () => {
    getActivityDetail.mockResolvedValue(richDetail)
    const createObjectUrlSpy = vi.fn(() => 'blob:learner-csv')
    const revokeObjectUrlSpy = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    })
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    renderPage(['/admin/activity/user/learner-1?start=2026-07-01&end=2026-07-31'])

    await waitFor(() =>
      expect(getActivityDetail).toHaveBeenCalledWith('learner-1', {
        start: '2026-07-01',
        end: '2026-07-31',
      })
    )

    expect(await screen.findByText(/零一学院 · 物理学 · 本科/)).toBeDefined()
    expect(screen.getByText('偏振成像研究')).toBeDefined()
    expect(screen.getByText('组长')).toBeDefined()

    const metrics = screen.getByLabelText('账号活动指标')
    expect(within(metrics).getByText('4 次')).toBeDefined()
    expect(within(metrics).getByText('2 分 5 秒')).toBeDefined()

    expect(screen.getByRole('heading', { name: '本期行为画像' })).toBeDefined()
    expect(screen.getByRole('heading', { name: '学习里程碑' })).toBeDefined()
    expect(screen.getByText('92%')).toBeDefined()
    expect(screen.getByRole('heading', { name: '实验学习记录' })).toBeDefined()
    expect(screen.getAllByText('冰洲石双折射实验').length).toBeGreaterThanOrEqual(1)

    const mixPanel = screen.getByRole('heading', { name: '行为构成与设备' }).closest('section')!
    expect(within(mixPanel).getByText('电脑')).toBeDefined()
    expect(within(mixPanel).getByText('75%')).toBeDefined()

    const timeline = screen.getByRole('heading', { name: '最近行为轨迹' }).closest('section')!
    expect(within(timeline).getByText('取消实验完成标记')).toBeDefined()
    fireEvent.click(within(timeline).getByRole('button', { name: '学习行为' }))
    expect(within(timeline).getByText('得分 92% · 18 分')).toBeDefined()
    expect(within(timeline).queryByText('实验内容 · 课程详情')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '导出 CSV' }))
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1)
    expect(anchorClickSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:learner-csv')

    const metricTabs = screen.getByRole('group', { name: '趋势指标' })
    fireEvent.click(within(metricTabs).getByRole('button', { name: '有效活动' }))
    expect(screen.getByRole('img', { name: '每日有效活动趋势' })).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: '柱状图' }))
    expect(screen.getByTestId('learner-histogram-bars').querySelectorAll('rect')).toHaveLength(2)

    anchorClickSpy.mockRestore()
  })

  it('normalizes three different metric peaks independently', async () => {
    getActivityDetail.mockResolvedValue({
      ...detail,
      daily: [
        { date: '2026-08-03', events: 10, pageviews: 9, learning_actions: 2 },
        { date: '2026-08-04', events: 20, pageviews: 3, learning_actions: 4 },
        { date: '2026-08-05', events: 5, pageviews: 6, learning_actions: 8 },
      ],
    })
    renderPage()

    const chart = await screen.findByRole('img', { name: '每日三指标相对趋势' })
    const events = chart.querySelector('[data-series="events"]')
    const pageviews = chart.querySelector('[data-series="pageviews"]')
    const learning = chart.querySelector('[data-series="learning_actions"]')

    expect(events?.getAttribute('data-peak')).toBe('20')
    expect(pageviews?.getAttribute('data-peak')).toBe('9')
    expect(learning?.getAttribute('data-peak')).toBe('8')
    expect(events?.getAttribute('points')?.split(' ')[1]?.split(',')[1]).toBe('18')
    expect(pageviews?.getAttribute('points')?.split(' ')[0]?.split(',')[1]).toBe('18')
    expect(learning?.getAttribute('points')?.split(' ')[2]?.split(',')[1]).toBe('18')
    expect(chart.outerHTML).not.toContain('NaN')
  })

  it('keeps an all-zero metric on the zero baseline', async () => {
    getActivityDetail.mockResolvedValue({
      ...detail,
      daily: detail.daily.map((day) => ({ ...day, learning_actions: 0 })),
    })
    renderPage()

    const chart = await screen.findByRole('img', { name: '每日三指标相对趋势' })
    const learning = chart.querySelector('[data-series="learning_actions"]')
    expect(learning?.getAttribute('data-peak')).toBe('0')
    expect(
      learning
        ?.getAttribute('points')
        ?.split(' ')
        .every((point) => point.endsWith(',228'))
    ).toBe(true)
    expect(chart.outerHTML).not.toContain('NaN')
  })

  it('shows raw daily counts for pointer, touch and keyboard interaction without refetching', async () => {
    renderPage()

    const chart = await screen.findByRole('img', { name: '每日三指标相对趋势' })
    const status = screen.getByRole('status')
    fireEvent.focus(chart)
    expect(status.textContent).toContain('2026-08-04，有效活动 12 次，页面访问 5 次，学习行为 7 次')

    fireEvent.keyDown(chart, { key: 'ArrowRight' })
    expect(status.textContent).toContain('2026-08-05，有效活动 20 次，页面访问 7 次，学习行为 13 次')

    fireEvent.pointerEnter(chart.querySelector('[data-day-index="0"]')!)
    expect(status.textContent).toContain('2026-08-04')
    fireEvent.pointerDown(chart.querySelector('[data-day-index="1"]')!, {
      pointerType: 'touch',
    })
    expect(status.textContent).toContain('2026-08-05')

    fireEvent.pointerLeave(chart)
    expect(status.textContent).toBe('')
    fireEvent.focus(chart)
    fireEvent.keyDown(chart, { key: 'Escape' })
    expect(status.textContent).toBe('')
    fireEvent.blur(chart)
    expect(getActivityDetail).toHaveBeenCalledTimes(1)
  })

  it('keeps single-day and 366-day trends finite with at most six date ticks', async () => {
    const longDaily = Array.from({ length: 366 }, (_, index) => {
      const date = new Date('2025-08-05T00:00:00Z')
      date.setUTCDate(date.getUTCDate() + index)
      return {
        date: date.toISOString().slice(0, 10),
        events: index % 11,
        pageviews: index % 7,
        learning_actions: index % 5,
      }
    })
    getActivityDetail.mockResolvedValueOnce({ ...detail, daily: longDaily })
    const longRange = renderPage()

    const longChart = await screen.findByRole('img', { name: '每日三指标相对趋势' })
    expect(longChart.querySelectorAll('[data-axis-date]')).toHaveLength(6)
    expect(longChart.outerHTML).not.toContain('NaN')
    longRange.unmount()

    getActivityDetail.mockResolvedValueOnce({ ...detail, daily: [detail.daily[0]] })
    renderPage()
    const singleChart = await screen.findByRole('img', { name: '每日三指标相对趋势' })
    expect(singleChart.querySelector('[data-series="events"]')?.getAttribute('points')).toMatch(/^379,/)
    expect(singleChart.outerHTML).not.toContain('NaN')
  })

  it('uses distinct dash patterns and white outlines in the warm-paper light theme', async () => {
    renderPage()

    const chart = await screen.findByRole('img', { name: '每日三指标相对趋势' })
    expect(chart.querySelector('[data-series-outline="events"]')?.getAttribute('stroke')).toBe('#ffffff')
    expect(chart.querySelector('[data-series="events"]')?.getAttribute('stroke-dasharray')).toBeNull()
    expect(chart.querySelector('[data-series="pageviews"]')?.getAttribute('stroke-dasharray')).toBe('12 6')
    expect(chart.querySelector('[data-series="learning_actions"]')?.getAttribute('stroke-dasharray')).toBe('3 6')
    expect(chart.outerHTML).not.toContain('NaN')
  })

  it('applies preset ranges immediately', async () => {
    renderPage()
    await waitFor(() => expect(getActivityDetail).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: '90 天' }))

    await waitFor(() =>
      expect(getActivityDetail).toHaveBeenLastCalledWith('learner-1', presetRange(90))
    )
  })

  it('keeps custom edits as draft state until 查询 is clicked', async () => {
    renderPage()
    await waitFor(() => expect(getActivityDetail).toHaveBeenCalledTimes(1))
    getActivityDetail.mockClear()

    fireEvent.change(screen.getByLabelText('开始日期'), {
      target: { value: '2026-07-01' },
    })
    fireEvent.change(screen.getByLabelText('结束日期'), {
      target: { value: '2026-07-31' },
    })

    expect(getActivityDetail).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '查询自定义日期' }))

    await waitFor(() =>
      expect(getActivityDetail).toHaveBeenCalledWith('learner-1', {
        start: '2026-07-01',
        end: '2026-07-31',
      })
    )
  })

  it('rejects inverted and over-366-day draft ranges without requesting data', async () => {
    renderPage()
    await waitFor(() => expect(getActivityDetail).toHaveBeenCalledTimes(1))
    getActivityDetail.mockClear()

    fireEvent.change(screen.getByLabelText('开始日期'), {
      target: { value: '2026-07-31' },
    })
    fireEvent.change(screen.getByLabelText('结束日期'), {
      target: { value: '2026-07-01' },
    })
    expect(screen.getByRole('alert').textContent).toContain('开始日期不能晚于结束日期')
    expect(
      screen.getByRole('button', { name: '查询自定义日期' }).hasAttribute('disabled')
    ).toBe(true)

    fireEvent.change(screen.getByLabelText('开始日期'), {
      target: { value: '2025-01-01' },
    })
    fireEvent.change(screen.getByLabelText('结束日期'), {
      target: { value: '2026-08-05' },
    })
    expect(screen.getByRole('alert').textContent).toContain('时间跨度不能超过 366 天')
    expect(getActivityDetail).not.toHaveBeenCalled()
    expect(screen.getByLabelText('结束日期').getAttribute('max')).toBe('2026-08-05')

    fireEvent.change(screen.getByLabelText('开始日期'), {
      target: { value: '2026-08-05' },
    })
    fireEvent.change(screen.getByLabelText('结束日期'), {
      target: { value: '2026-08-06' },
    })
    expect(screen.getByRole('alert').textContent).toContain('日期不能晚于今天')
    expect(getActivityDetail).not.toHaveBeenCalled()
  })

  it('shows loading, disabled and zero-activity states', async () => {
    getActivityDetail.mockReturnValueOnce(new Promise(() => undefined))
    const loading = renderPage()
    expect(screen.getByLabelText('正在加载账号活动详情')).toBeDefined()
    loading.unmount()

    getActivityDetail.mockResolvedValueOnce({ ...detail, status: 'disabled', summary: null })
    const disabled = renderPage()
    expect(await screen.findByText('行为统计暂未启用')).toBeDefined()
    disabled.unmount()

    getActivityDetail.mockResolvedValueOnce({
      ...detail,
      summary: {
        meaningful_events: 0,
        pageviews: 0,
        learning_actions: 0,
        active_days: 0,
        average_meaningful_events_per_active_day: 0,
        learning_action_rate: 0,
      },
    })
    renderPage()
    expect(await screen.findByText('这段时间没有活动')).toBeDefined()
  })

  it('retries a failed detail request', async () => {
    getActivityDetail
      .mockRejectedValueOnce(new Error('行为数据查询失败，请稍后重试'))
      .mockResolvedValueOnce(detail)
    renderPage()

    expect(await screen.findByText('加载账号活动详情失败')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))

    await waitFor(() => expect(getActivityDetail).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('heading', { name: '林晓光' })).toBeDefined()
  })

  it('returns to the previous admin view', async () => {
    renderPage(['/admin/users', '/admin/activity/user/learner-1'])
    await screen.findByRole('heading', { name: '林晓光' })

    fireEvent.click(screen.getByRole('button', { name: '返回上一页' }))

    expect(await screen.findByText('用户管理返回目标')).toBeDefined()
  })

  it('clears the previous identity while a different route user is loading', async () => {
    getActivityDetail
      .mockResolvedValueOnce(detail)
      .mockReturnValueOnce(new Promise(() => undefined))
    renderPage()
    await screen.findByRole('heading', { name: '林晓光' })

    fireEvent.click(screen.getByRole('button', { name: '切换测试用户' }))

    await waitFor(() =>
      expect(getActivityDetail).toHaveBeenLastCalledWith('learner-2', presetRange(30))
    )
    expect(screen.getByLabelText('正在加载账号活动详情')).toBeDefined()
    expect(screen.queryByRole('heading', { name: '林晓光' })).toBeNull()
    expect(screen.queryByText(/账号 learner-account/)).toBeNull()
  })
})
