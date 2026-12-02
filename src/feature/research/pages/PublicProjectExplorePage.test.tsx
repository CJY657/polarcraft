// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicProject } from "@/lib/profile.service";
import { PublicProjectExplorePage } from "./PublicProjectExplorePage";

const getPublicProjects = vi.fn();
const openDialog = vi.fn();
const mockUseAuth = vi.fn();
const mockUseSystem = vi.fn();

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("@/contexts/SystemContext", () => ({
  useSystem: () => mockUseSystem(),
}));

vi.mock("@/components/shared", () => ({
  PersistentHeader: () => <header />,
}));

vi.mock("@/stores/authDialogStore", () => ({
  useAuthDialogStore: () => openDialog,
}));

vi.mock("@/lib/profile.service", () => ({
  profileApi: {
    getPublicProjects: (...args: unknown[]) => getPublicProjects(...args),
  },
}));

vi.mock("../components/project/CreateProjectWizard", () => ({
  CreateProjectWizard: ({
    isOpen,
    initialDraft,
  }: {
    isOpen: boolean;
    initialDraft?: { name_zh?: string; research_questions_zh?: string } | null;
  }) =>
    isOpen ? (
      <div
        data-testid="create-project-wizard"
        data-draft-title={initialDraft?.name_zh ?? ""}
        data-draft-question={initialDraft?.research_questions_zh ?? ""}
      />
    ) : null,
}));

vi.mock("../components/project/ProjectApplicationForm", () => ({
  ProjectApplicationForm: ({
    isOpen,
    project,
  }: {
    isOpen: boolean;
    project: PublicProject | null;
  }) => (
    isOpen && project?.is_recruiting === false
      ? (
        <div role="dialog">
          <h2>招募已停止</h2>
          <p>该课题组已停止招募，暂时不能申请加入。</p>
        </div>
      )
      : null
  ),
}));

vi.mock("../components/shared/ProjectCoverImage", () => ({
  ProjectCoverImage: ({ alt }: { alt: string }) => <div data-testid={`project-cover-${alt}`} />,
}));

function createPublicProject(overrides: Partial<PublicProject>): PublicProject {
  return {
    id: overrides.id ?? "project-id",
    issue_number: overrides.issue_number ?? 12,
    name_zh: overrides.name_zh ?? "默认课题",
    name_en: null,
    description_zh: "公开课题简介",
    description_en: null,
    thumbnail: null,
    status: "active",
    visibility: "public",
    require_approval: true,
    recruitment_requirements: null,
    is_recruiting: false,
    max_members: null,
    member_count: 1,
    evidence_count: 0,
    discussion_count: 0,
    is_member: false,
    has_pending_application: false,
    owner_username: "owner",
    owner_avatar_url: null,
    members: [],
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function getCardIds(container: HTMLElement) {
  return Array.from(container.querySelectorAll("article[data-testid]")).map((card) =>
    card.getAttribute("data-testid")
  );
}

describe("PublicProjectExplorePage", () => {
  beforeEach(() => {
    getPublicProjects.mockReset();
    openDialog.mockReset();
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
    });
    mockUseSystem.mockReturnValue({
      isSystemHealthy: true,
    });
  });

  it("reorders rendered cards when switching display modes without refetching", async () => {
    getPublicProjects.mockResolvedValue([
      createPublicProject({
        id: "project-1",
        name_zh: "推荐更新课题",
        is_recruiting: true,
        challenge_roles_zh: "观察记录员\n数据整理员",
        challenge_missing_roles_zh: "缺数据整理 1 人",
        challenge_beginner_steps_zh: "先记录第一轮变量",
        member_count: 2,
        updated_at: "2026-06-20T00:00:00.000Z",
        created_at: "2026-02-01T00:00:00.000Z",
      }),
      createPublicProject({
        id: "project-2",
        name_zh: "成员最多课题",
        member_count: 9,
        updated_at: "2026-06-10T00:00:00.000Z",
        created_at: "2026-03-01T00:00:00.000Z",
      }),
      createPublicProject({
        id: "project-3",
        name_zh: "最新创建课题",
        member_count: 1,
        updated_at: "2026-06-01T00:00:00.000Z",
        created_at: "2026-06-10T00:00:00.000Z",
      }),
      createPublicProject({
        id: "project-4",
        name_zh: "招募旧课题",
        is_recruiting: true,
        member_count: 5,
        updated_at: "2026-06-01T00:00:00.000Z",
        created_at: "2026-01-01T00:00:00.000Z",
      }),
    ]);

    const { container } = render(
      <MemoryRouter>
        <PublicProjectExplorePage />
      </MemoryRouter>
    );

    await screen.findByTestId("project-card-project-1", {}, { timeout: 2000 });
    expect(screen.getByText("推荐更新课题")).toBeTruthy();
    expect(screen.queryByText("观察记录员")).toBeNull();
    expect(screen.queryByText("当前缺口")).toBeNull();
    expect(screen.queryByText("缺数据整理 1 人")).toBeNull();
    expect(screen.queryByText("先记录第一轮变量")).toBeNull();
    expect(getCardIds(container)).toEqual([
      "project-card-project-1",
      "project-card-project-2",
      "project-card-project-4",
      "project-card-project-3",
    ]);

    fireEvent.change(screen.getByLabelText("排序方式"), {
      target: { value: "member_count" },
    });

    expect(getCardIds(container)).toEqual([
      "project-card-project-2",
      "project-card-project-4",
      "project-card-project-1",
      "project-card-project-3",
    ]);

    fireEvent.change(screen.getByLabelText("排序方式"), {
      target: { value: "created_desc" },
    });

    expect(getCardIds(container)).toEqual([
      "project-card-project-3",
      "project-card-project-2",
      "project-card-project-1",
      "project-card-project-4",
    ]);
    await waitFor(() => {
      expect(getPublicProjects).toHaveBeenCalledTimes(1);
    });
  });

  it("renders search, status chips, and sort in one toolbar and refetches by status chip", async () => {
    getPublicProjects.mockResolvedValue([
      createPublicProject({
        id: "project-rich",
        issue_number: 27,
        name_zh: "方解石双折射成像",
        is_recruiting: true,
        max_members: 6,
        member_count: 5,
        evidence_count: 4,
        discussion_count: 3,
        owner_username: "linxg",
        owner_real_name: "林晓光",
        owner_show_real_name_publicly: true,
        members: [
          {
            username: "linxg",
            real_name: "林晓光",
            show_real_name_publicly: true,
            avatar_url: null,
            role: "owner",
          },
          {
            username: "chenyz",
            real_name: "陈一舟",
            show_real_name_publicly: true,
            avatar_url: null,
            role: "member",
          },
          {
            username: "zhoum",
            real_name: null,
            show_real_name_publicly: false,
            avatar_url: null,
            role: "member",
          },
          {
            username: "wangq",
            real_name: null,
            show_real_name_publicly: false,
            avatar_url: null,
            role: "member",
          },
        ],
        last_activity_at: "2026-06-21T08:30:00.000Z",
      }),
    ]);

    render(
      <MemoryRouter>
        <PublicProjectExplorePage />
      </MemoryRouter>
    );

    const card = await screen.findByTestId("project-card-project-rich");
    const toolbar = screen.getByTestId("explore-toolbar");
    expect(within(toolbar).getByLabelText("搜索课题")).toBeTruthy();
    expect(within(toolbar).getByLabelText("排序方式")).toBeTruthy();
    const statusGroup = within(toolbar).getByRole("group", { name: "课题状态筛选" });
    const allChip = within(statusGroup).getByRole("button", { name: "全部" });
    const recruitingChip = within(statusGroup).getByRole("button", { name: "招募中" });
    const reviewChip = within(statusGroup).getByRole("button", { name: "待评审" });
    expect(allChip.getAttribute("aria-pressed")).toBe("true");
    expect(recruitingChip.getAttribute("aria-pressed")).toBe("false");
    expect(reviewChip.getAttribute("aria-pressed")).toBe("false");

    // Card anatomy: cover, #27, 招募中 badge, 组长, stacked avatars (+1 overflow), counts, last update
    expect(within(card).getByTestId("project-cover-方解石双折射成像")).toBeTruthy();
    expect(within(card).getByText("#27")).toBeTruthy();
    expect(within(card).getByTestId("recruiting-badge-project-rich").textContent).toContain("招募中");
    expect(within(card).getByText("linxg（林晓光）")).toBeTruthy();
    const avatarStack = within(card).getByTestId("project-avatars-project-rich");
    expect(within(avatarStack).getByText("+1")).toBeTruthy();
    expect(within(card).getByText("5/6 人")).toBeTruthy();
    expect(within(card).getByText("证据 4")).toBeTruthy();
    expect(within(card).getByText("讨论 3")).toBeTruthy();
    expect(within(card).getByText("更新于 2026-06-21")).toBeTruthy();

    // Switch status chip -> 招募中 -> 待评审 -> 全部
    fireEvent.click(recruitingChip);
    await waitFor(() => {
      expect(getPublicProjects).toHaveBeenLastCalledWith({
        recruiting: true,
        search: undefined,
        status: undefined,
        limit: 24,
      });
    });
    expect(recruitingChip.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(reviewChip);
    await waitFor(() => {
      expect(getPublicProjects).toHaveBeenLastCalledWith({
        recruiting: undefined,
        search: undefined,
        status: "review_pending",
        limit: 24,
      });
    });
    expect(reviewChip.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(allChip);
    await waitFor(() => {
      expect(getPublicProjects).toHaveBeenLastCalledWith({
        recruiting: undefined,
        search: undefined,
        status: undefined,
        limit: 24,
      });
    });
  });

  it("keeps the research group guide text visible on mobile and opens the dialog", async () => {
    getPublicProjects.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <PublicProjectExplorePage />
      </MemoryRouter>
    );

    await screen.findByRole("heading", { name: "没有找到合适的课题" });

    const guideButton = screen.getByRole("button", {
      name: "打开研究小组指南 Research Group Guide",
    });
    const labelSpan = within(guideButton).getByText("研究小组指南");
    expect(labelSpan.className).not.toContain("hidden");

    fireEvent.click(guideButton);

    expect(screen.getByRole("heading", { name: "研究小组指南" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "虚拟课题组是什么" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "访客（未登录）" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "同伴评审者（课题组外）" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "课题成员" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "组长职责与权限" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "课题组如何运作" })).toBeTruthy();
    expect(screen.getByText("至少收到 2 份同伴评审后，组长才能将课题推进至「已展示」")).toBeTruthy();
  });

  it("does not show the empty-results card alongside an error or unhealthy banner", async () => {
    getPublicProjects.mockRejectedValueOnce(new Error("网络请求超时"));

    render(
      <MemoryRouter>
        <PublicProjectExplorePage />
      </MemoryRouter>
    );

    await screen.findByText("网络请求超时");
    expect(screen.queryByRole("heading", { name: "没有找到合适的课题" })).toBeNull();
  });

  it("opens login for guest create and join actions", async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });
    getPublicProjects.mockResolvedValue([
      createPublicProject({
        id: "project-closed",
        name_zh: "停止招募课题",
        is_recruiting: false,
      }),
      createPublicProject({
        id: "project-pending",
        name_zh: "待审核课题",
        is_recruiting: true,
        has_pending_application: true,
      }),
    ]);

    render(
      <MemoryRouter>
        <PublicProjectExplorePage />
      </MemoryRouter>
    );

    await screen.findByTestId("project-card-project-closed");
    expect((screen.getByRole("button", { name: "待审核" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "招募已停止" }));
    fireEvent.click(screen.getAllByRole("button", { name: "新建课题" })[0]);

    expect(openDialog).toHaveBeenNthCalledWith(1, "login");
    expect(openDialog).toHaveBeenNthCalledWith(2, "login");
    expect(screen.queryByText("该课题组已停止招募，暂时不能申请加入。")).toBeNull();
  });

  it("opens CreateProjectWizard prefilled when navigated with a basic-course sproutProposal", async () => {
    getPublicProjects.mockResolvedValue([]);

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/lab/explore",
            state: {
              sproutProposal: {
                id: "SP-101",
                parentStepId: "E08",
                title: "双温池水浸对照测温",
                triggerObservation: "水浸消散射后对比度提升",
                researchQuestion: "余晖变化究竟来源于寿命还是起始亮度",
                competingHypotheses: "单指数衰减 vs 亮阈值效应",
                controlOpticalPath: "串联恒温水池同框采集",
                lowCostGear: "532nm 激光笔 + 手机高速录像",
                linkedConcepts: ["birefringence"],
                proposer: "test_student",
                createdAt: "2026-01-01",
              },
            },
          },
        ]}
      >
        <PublicProjectExplorePage />
      </MemoryRouter>
    );

    const wizard = await screen.findByTestId("create-project-wizard");
    expect(wizard.getAttribute("data-draft-title")).toBe("双温池水浸对照测温");
    expect(wizard.getAttribute("data-draft-question")).toBe("余晖变化究竟来源于寿命还是起始亮度");
  });
});
