// @vitest-environment jsdom

import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { KnowledgeTag } from "@/lib/course.service";

import CourseViewerPage from "./CourseViewerPage";

const fetchCourse = vi.fn();
const reset = vi.fn();
const authState = vi.hoisted(() => ({
  user: null as null | { id?: string; role: "user" | "admin" },
}));

import { useLearningProgressStore } from "@/stores/learningProgressStore";

const {
  mockGetPublicDirectory,
  mockGetProgress,
  mockRecordVisitApi,
  mockUpdateItemStatusApi,
  mockCoursesByUnit,
} = vi.hoisted(() => ({
  mockGetPublicDirectory: vi.fn(),
  mockGetProgress: vi.fn(),
  mockRecordVisitApi: vi.fn(),
  mockUpdateItemStatusApi: vi.fn(),
  mockCoursesByUnit: {
    unit1: [
      {
        id: "device1",
        title: { "zh-CN": "缪勒显微镜" },
        description: { "zh-CN": "光学设备" },
        color: "#0ea5e9",
        knowledgeTag: "optical_device",
      },
      {
        id: "course1",
        title: { "zh-CN": "冰洲石实验" },
        description: { "zh-CN": "观察双折射" },
        color: "#0ea5e9",
        knowledgeTag: "foundation",
      },
    ],
    unit2: [
      {
        id: "course3",
        title: { "zh-CN": "色偏振" },
        description: { "zh-CN": "观察应力色彩" },
        color: "#f97316",
        knowledgeTag: "foundation",
      },
      {
        id: "device2",
        title: { "zh-CN": "偏振散射仪" },
        description: { "zh-CN": "前沿检测设备" },
        color: "#f97316",
        knowledgeTag: "optical_device",
      },
    ],
  },
}));

const defaultCourse = {
  id: "course1",
  unitId: "unit1",
  title: { "zh-CN": "冰洲石实验" },
  description: { "zh-CN": "观察双折射与偏振现象" },
  color: "#0ea5e9",
  knowledgeTag: "foundation" as KnowledgeTag,
  updatedAt: "2026-03-14T00:00:00.000Z",
};

const courseStoreState: {
  course: typeof defaultCourse | null;
  mainSlide: unknown;
  media: unknown[];
  hyperlinks: unknown[];
  isLoading: boolean;
  error: string | null;
  fetchCourse: typeof fetchCourse;
  reset: typeof reset;
} = {
  course: { ...defaultCourse },
  mainSlide: {
    id: "slide-1",
    url: "/slides/course1.pdf",
    title: { "zh-CN": "主课件" },
    knowledgeTag: "foundation" as const,
  },
  media: [
    {
      id: "ppt-1",
      type: "pptx" as const,
      url: "/media/course1-extra.pptx",
      title: { "zh-CN": "补充课件" },
      knowledgeTag: "foundation" as const,
    },
    {
      id: "video-1",
      type: "video" as const,
      url: "/media/course1-video.mp4",
      title: { "zh-CN": "实验视频" },
      knowledgeTag: "foundation" as const,
      duration: 28,
    },
  ],
  hyperlinks: [],
  isLoading: false,
  error: null,
  fetchCourse,
  reset,
};

vi.mock("@/contexts/ThemeContext", () => ({
  useTheme: () => ({ theme: "light" as const }),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: authState.user }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "zh-CN" },
    t: (key: string) => key,
  }),
}));

vi.mock("@/stores/courseStore", () => ({
  useCourseDetailStore: () => courseStoreState,
}));

vi.mock("@/lib/unit.service", () => ({
  unitApi: {
    getPublicDirectory: mockGetPublicDirectory,
  },
}));

vi.mock("@/lib/learning-progress.service", () => ({
  learningProgressApi: {
    getProgress: mockGetProgress,
    recordVisit: mockRecordVisitApi,
    updateItemStatus: mockUpdateItemStatusApi,
  },
}));

vi.mock("@/components/shared", () => ({
  PersistentHeader: ({
    moduleName,
    rightContent,
  }: {
    moduleName?: string;
    rightContent?: unknown;
  }) => (
    <div>
      <div>{moduleName}</div>
      <div>{rightContent}</div>
    </div>
  ),
}));

vi.mock("@/feature/course/CourseViewer", () => ({
  CourseViewer: ({
      course,
      canDownloadResources,
      backPath,
      navigation,
    }: {
      course: { id: string };
      canDownloadResources?: boolean;
      backPath?: string;
      navigation?: {
        units: Array<{ id: string; experiments: Array<{ id: string; title: Record<string, string> }> }>;
        activeExperimentId: string | null;
        onSelectExperiment: (experimentId: string) => void;
        contentKind?: "experiment" | "application";
        progress?: {
          statuses: Record<string, string>;
          onToggleComplete?: () => void;
        };
      };
    }) => (
      <div>
        <div>
          mock-viewer-{course.id}-download-{String(canDownloadResources)}-back-{backPath}
        </div>
        {navigation ? (
          <div>
            <div data-testid="nav-active">{navigation.activeExperimentId}</div>
            <div data-testid="nav-units">{navigation.units.length}</div>
            <div data-testid="nav-kind">{navigation.contentKind || "experiment"}</div>
            {navigation.progress ? (
              <div data-testid="nav-progress">
                {JSON.stringify(navigation.progress.statuses)}
              </div>
            ) : null}
            {navigation.progress?.onToggleComplete ? (
              <button onClick={() => navigation.progress?.onToggleComplete?.()}>
                toggle-complete
              </button>
            ) : null}
            {navigation.units.flatMap((unit) =>
              unit.experiments.map((experiment) => (
                <button
                  key={experiment.id}
                  onClick={() => navigation.onSelectExperiment(experiment.id)}
                >
                  select-{experiment.id}
                </button>
              ))
            )}
          </div>
        ) : (
          <div data-testid="nav-absent">no-navigation</div>
        )}
      </div>
    ),
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderPage(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <Routes>
        <Route path="/experiments" element={<CourseViewerPage />} />
        <Route path="/experiments/:experimentId" element={<CourseViewerPage />} />
        <Route path="/applications" element={<CourseViewerPage />} />
        <Route path="/applications/:applicationId" element={<CourseViewerPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("CourseViewerPage", () => {
  beforeEach(() => {
    fetchCourse.mockReset();
    reset.mockReset();
    authState.user = null;
    courseStoreState.course = { ...defaultCourse };
    courseStoreState.error = null;
    courseStoreState.isLoading = false;
    useLearningProgressStore.getState().resetScopeForTests(null);
    mockGetProgress.mockReset();
    mockRecordVisitApi.mockReset();
    mockUpdateItemStatusApi.mockReset();
    mockGetProgress.mockResolvedValue({
      version: 1,
      items: {},
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
      updatedAt: null,
    });
    mockRecordVisitApi.mockImplementation(async (input: { experimentId: string; contentKind?: string }) => ({
      version: 1,
      items: {
        [input.experimentId]: {
          experimentId: input.experimentId,
          contentKind: input.contentKind === "application" ? "application" : "experiment",
          status: "in_progress",
          visitedAt: "2026-11-24T12:00:00.000Z",
        },
      },
      lastVisitedExperimentId: input.contentKind === "application" ? null : input.experimentId,
      lastVisitedContentId: input.experimentId,
      updatedAt: "2026-11-24T12:00:00.000Z",
    }));
    mockUpdateItemStatusApi.mockImplementation(
      async (experimentId: string, payload: { status: "in_progress" | "completed"; contentKind?: string }) => ({
        version: 1,
        items: {
          [experimentId]: {
            experimentId,
            contentKind: payload.contentKind === "application" ? "application" : "experiment",
            status: payload.status,
            visitedAt: "2026-11-24T12:05:00.000Z",
            ...(payload.status === "completed" ? { completedAt: "2026-11-24T12:05:00.000Z" } : {}),
          },
        },
        lastVisitedExperimentId: payload.contentKind === "application" ? null : experimentId,
        lastVisitedContentId: experimentId,
        updatedAt: "2026-11-24T12:05:00.000Z",
      }),
    );
    mockGetPublicDirectory.mockReset().mockResolvedValue([
      { id: "unit1", title: { "zh-CN": "第一单元" }, color: "#0ea5e9", courses: mockCoursesByUnit.unit1 },
      { id: "unit2", title: { "zh-CN": "第二单元" }, color: "#f97316", courses: mockCoursesByUnit.unit2 },
    ]);
  });

  it("shares an in-flight directory but refreshes it when re-entering the workspace", async () => {
    const renderStrict = () => render(
      <StrictMode>
        <MemoryRouter initialEntries={["/experiments/course1"]}>
          <Routes>
            <Route path="/experiments/:experimentId" element={<CourseViewerPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>
    );
    const first = renderStrict();
    await screen.findByText("select-course3");
    expect(mockGetPublicDirectory).toHaveBeenCalledTimes(1);
    first.unmount();
    renderStrict();
    await screen.findByText("select-course3");
    expect(mockGetPublicDirectory).toHaveBeenCalledTimes(2);
  });

  it("loads the experiment viewer page with the current course context", async () => {
    renderPage("/experiments/course1");

    expect(fetchCourse).toHaveBeenCalledWith("course1");
    expect(screen.getByText("冰洲石实验")).toBeDefined();
    expect(
      await screen.findByText("mock-viewer-course1-download-false-back-/experiments")
    ).toBeDefined();
  });

  it("allows only admin users to receive download-enabled viewer props", async () => {
    authState.user = { role: "admin" };

    renderPage("/experiments/course1");

    expect(
      await screen.findByText("mock-viewer-course1-download-true-back-/experiments")
    ).toBeDefined();
  });

  it("sends /experiments to the first foundation experiment", async () => {
    courseStoreState.course = null;

    renderPage("/experiments");

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/experiments/course1");
    });
    expect(fetchCourse).toHaveBeenCalledWith("course1");
    expect(mockGetPublicDirectory).toHaveBeenCalledTimes(1);
  });

  it("opens a deep link with the matching active experiment in the hierarchy", async () => {
    courseStoreState.course = { ...defaultCourse, id: "course3", unitId: "unit2" };
    renderPage("/experiments/course3");

    expect(fetchCourse).toHaveBeenCalledWith("course3");
    await waitFor(() => {
      expect(screen.getByTestId("nav-active").textContent).toBe("course3");
    });
    expect(screen.getByTestId("nav-units").textContent).toBe("2");
    expect(screen.getByTestId("nav-kind").textContent).toBe("experiment");
    expect(screen.queryByRole("button", { name: "select-device1" })).toBeNull();
    expect(screen.queryByRole("button", { name: "select-device2" })).toBeNull();
  });

  it("navigates and fetches details when another experiment is selected", async () => {
    renderPage("/experiments/course1");

    const selectButton = await screen.findByRole("button", { name: "select-course3" });
    fetchCourse.mockClear();

    fireEvent.click(selectButton);

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/experiments/course3");
    });
    expect(fetchCourse).toHaveBeenCalledWith("course3");
    expect(mockGetPublicDirectory).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/mock-viewer-course1/)).toBeNull();
  });

  it("still redirects optical-device content to the applications viewer", async () => {
    courseStoreState.course = {
      ...defaultCourse,
      id: "device1",
      title: { "zh-CN": "缪勒显微镜" },
      knowledgeTag: "optical_device",
    };

    renderPage("/experiments/device1");

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/applications/device1");
    });
    expect((await screen.findByTestId("nav-kind")).textContent).toBe("application");
    expect(screen.queryByRole("button", { name: "select-course1" })).toBeNull();
  });

  it("sends /applications to the first optical-device application", async () => {
    courseStoreState.course = null;

    renderPage("/applications");

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/applications/device1");
    });
    expect(fetchCourse).toHaveBeenCalledWith("device1");
  });

  it("shows only optical-device content in the applications hierarchy", async () => {
    courseStoreState.course = {
      ...defaultCourse,
      id: "device1",
      title: { "zh-CN": "缪勒显微镜" },
      knowledgeTag: "optical_device",
    };

    renderPage("/applications/device1");

    expect(
      await screen.findByText("mock-viewer-device1-download-false-back-/applications")
    ).toBeDefined();
    expect(screen.getByTestId("nav-kind").textContent).toBe("application");
    expect(screen.getByRole("button", { name: "select-device2" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "select-course1" })).toBeNull();
    expect(screen.queryByRole("button", { name: "select-course3" })).toBeNull();

    fetchCourse.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "select-device2" }));

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/applications/device2");
    });
    expect(fetchCourse).toHaveBeenCalledWith("device2");
  });

  it("redirects foundation content back to the experiments workspace", async () => {
    renderPage("/applications/course1");

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/experiments/course1");
    });
    expect((await screen.findByTestId("nav-kind")).textContent).toBe("experiment");
    expect(screen.queryByRole("button", { name: "select-device1" })).toBeNull();
  });

  it("shows an inline retry when the curriculum fails to load", async () => {
    courseStoreState.course = null;
    mockGetPublicDirectory.mockRejectedValue(new Error("网络异常"));

    renderPage("/experiments");

    expect(await screen.findByTestId("curriculum-error")).toBeDefined();
    expect(screen.getByRole("alert").textContent).toContain("网络异常");
    expect(screen.getByTestId("location").textContent).toBe("/experiments");

    mockGetPublicDirectory.mockResolvedValue([
      { id: "unit2", title: { "zh-CN": "第二单元" }, color: "#f97316", courses: mockCoursesByUnit.unit2 },
    ]);
    fireEvent.click(screen.getByRole("button", { name: /重新加载/ }));

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/experiments/course3");
    });
  });

  it("shows an empty state when no foundation experiments exist", async () => {
    courseStoreState.course = null;
    mockGetPublicDirectory.mockResolvedValue([]);

    renderPage("/experiments");

    expect(await screen.findByTestId("curriculum-empty")).toBeDefined();
    expect(screen.getByText("暂时还没有可进入的实验内容")).toBeDefined();
    expect(screen.getByTestId("location").textContent).toBe("/experiments");
  });

it("shows an application-specific empty state when no optical-device content exists", async () => {
    courseStoreState.course = null;
    mockGetPublicDirectory.mockResolvedValue([]);

    renderPage("/applications");

    expect(await screen.findByTestId("curriculum-empty")).toBeDefined();
    expect(screen.getByText("暂时还没有可进入的前沿应用")).toBeDefined();
    expect(screen.getByTestId("location").textContent).toBe("/applications");
  });

  it("syncs and persists visited and completed status per user via MongoDB API", async () => {
    authState.user = { id: "learner-1", role: "user" };

    renderPage("/experiments/course1");

    await waitFor(() => {
      const statuses = JSON.parse(screen.getByTestId("nav-progress").textContent || "{}");
      expect(statuses.course1).toBe("in_progress");
      expect(statuses.course3).toBe("not_started");
    });
    expect(mockGetProgress).toHaveBeenCalledTimes(1);
    expect(mockRecordVisitApi).toHaveBeenCalledWith(
      expect.objectContaining({
        experimentId: "course1",
        unitId: "unit1",
        contentKind: "experiment",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "toggle-complete" }));

    await waitFor(() => {
      const statuses = JSON.parse(screen.getByTestId("nav-progress").textContent || "{}");
      expect(statuses.course1).toBe("completed");
    });
    expect(mockUpdateItemStatusApi).toHaveBeenCalledWith(
      "course1",
      expect.objectContaining({
        status: "completed",
        unitId: "unit1",
        contentKind: "experiment",
      }),
    );
  });
});
