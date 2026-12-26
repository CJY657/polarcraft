// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ExperimentCurriculumTree } from "./ExperimentCurriculumTree";
import type { ExperimentFile, HierarchyUnit } from "./experimentHierarchy";

const units: HierarchyUnit[] = [
  {
    id: "unit-1",
    title: { "zh-CN": "第一单元" },
    color: "#0ea5e9",
    experiments: [
      { id: "course-1", unitId: "unit-1", title: { "zh-CN": "冰洲石实验" } },
      { id: "course-2", unitId: "unit-1", title: { "zh-CN": "马吕斯定律" } },
    ],
  },
  {
    id: "unit-2",
    title: { "zh-CN": "第二单元" },
    color: "#f97316",
    experiments: [{ id: "course-3", unitId: "unit-2", title: { "zh-CN": "色偏振" } }],
  },
];

const presentationFiles: ExperimentFile[] = [
  { id: "ppt-1", title: { "zh-CN": "课件一" }, type: "pptx" },
  { id: "ppt-2", title: { "zh-CN": "课件二" }, type: "pptx" },
];

const experimentalDataFiles: ExperimentFile[] = [
  { id: "video-1", title: { "zh-CN": "实验视频" }, type: "video" },
  { id: "image-1", title: { "zh-CN": "实验图片" }, type: "image" },
  { id: "pdf-1", title: { "zh-CN": "补充资料" }, type: "pdf" },
];

type TreeProps = Parameters<typeof ExperimentCurriculumTree>[0];

function renderTree(
  overrides: Partial<Omit<TreeProps, "navigation">> & {
    navigation?: Partial<TreeProps["navigation"]>;
  } = {}
) {
  const { navigation: navigationOverrides, ...propOverrides } = overrides;
  const onSelectExperiment = vi.fn();
  const onSelectFile = vi.fn();
  const onRetry = vi.fn();

  const utils = render(
    <ExperimentCurriculumTree
      navigation={{
        units,
        activeExperimentId: "course-1",
        isLoading: false,
        error: null,
        onRetry,
        onSelectExperiment,
        ...navigationOverrides,
      }}
      presentationFiles={presentationFiles}
      experimentalDataFiles={experimentalDataFiles}
      activePresentationFileId="ppt-1"
      activeExperimentalDataFileId="video-1"
      onSelectFile={onSelectFile}
      theme="light"
      isZh
      {...propOverrides}
    />
  );

  return { ...utils, onSelectExperiment, onSelectFile, onRetry };
}

describe("ExperimentCurriculumTree", () => {
  it("expands only the active unit and experiment", () => {
    renderTree();

    const activeUnitToggle = screen.getByRole("button", { name: /第一单元/ });
    const otherUnitToggle = screen.getByRole("button", { name: /第二单元/ });
    expect(activeUnitToggle.getAttribute("aria-expanded")).toBe("true");
    expect(otherUnitToggle.getAttribute("aria-expanded")).toBe("false");

    const activeExperiment = screen.getByRole("button", { name: /冰洲石实验/ });
    const siblingExperiment = screen.getByRole("button", { name: /马吕斯定律/ });
    expect(activeExperiment.getAttribute("aria-expanded")).toBe("true");
    expect(activeExperiment.getAttribute("aria-current")).toBe("true");
    expect(siblingExperiment.getAttribute("aria-expanded")).toBe("false");
    expect(siblingExperiment.getAttribute("aria-current")).toBeNull();

    // 折叠的单元面板仍然存在于 DOM 中，供 aria-controls 引用
    const otherUnitPanel = document.getElementById(
      otherUnitToggle.getAttribute("aria-controls") || ""
    );
    expect(otherUnitPanel).toBeTruthy();
    expect((otherUnitPanel as HTMLElement).hidden).toBe(true);
  });

  it("lists every file of the active experiment directly under it, without group folders", () => {
    renderTree();

    // 课件材料 / 实验数据 两个分组不再出现
    expect(screen.queryByRole("button", { name: /课件材料/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /实验数据/ })).toBeNull();

    const panelId =
      screen.getByRole("button", { name: /冰洲石实验/ }).getAttribute("aria-controls") || "";
    const fileNames = Array.from(
      document.getElementById(panelId)?.querySelectorAll("button") ?? []
    ).map((button) => button.textContent);
    expect(fileNames).toEqual(["课件一", "课件二", "实验视频", "实验图片", "补充资料"]);
  });

  it("marks the active presentation and the active data file as current", () => {
    renderTree();

    expect(screen.getByRole("button", { name: /课件一/ }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: /课件二/ }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("button", { name: /实验视频/ }).getAttribute("aria-current")).toBe(
      "true"
    );
    expect(screen.getByRole("button", { name: /实验图片/ }).getAttribute("aria-current")).toBeNull();
  });

  it("colors the first two levels differently and leaves resources neutral", () => {
    renderTree();

    const unit = screen.getByRole("button", { name: /第一单元/ });
    const experiment = screen.getByRole("button", { name: /冰洲石实验/ });
    const file = screen.getByRole("button", { name: /课件一/ });

    // 第一层单元用普鲁士蓝、第二层实验用朱红，两级配色必须不同
    expect(unit.className).toMatch(/exp-level-1/);
    expect(unit.className).not.toMatch(/exp-level-2/);
    expect(experiment.className).toMatch(/exp-level-2/);
    expect(experiment.className).not.toMatch(/exp-level-1/);

    // 资源（文件）保持墨色，不带层级色
    const fileColorClasses = file.className
      .split(/\s+/)
      .filter((token) => !token.startsWith("focus-visible:"))
      .join(" ");
    expect(fileColorClasses).not.toMatch(/exp-level-|indigo|cyan|amber|rose|emerald/);
    expect(fileColorClasses).not.toMatch(/slate-/);
  });
  it("uses application terminology without changing the hierarchy", () => {
    renderTree({ navigation: { contentKind: "application" } });

    expect(screen.getByRole("navigation", { name: "应用目录" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /第一单元/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /冰洲石实验/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /课件一/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /实验视频/ })).toBeTruthy();
  });

  it("collapses the active experiment through its disclosure button", () => {
    renderTree();

    const activeExperiment = screen.getByRole("button", { name: /冰洲石实验/ });
    expect(screen.getByRole("button", { name: /课件一/ })).toBeTruthy();

    fireEvent.click(activeExperiment);

    expect(activeExperiment.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: /课件一/ })).toBeNull();
  });

  it("discloses another unit without changing the active experiment", () => {
    const { onSelectExperiment } = renderTree();

    fireEvent.click(screen.getByRole("button", { name: /第二单元/ }));

    expect(screen.getByRole("button", { name: /第二单元/ }).getAttribute("aria-expanded")).toBe(
      "true"
    );
    expect(screen.getByRole("button", { name: /第一单元/ }).getAttribute("aria-expanded")).toBe(
      "false"
    );
    expect(onSelectExperiment).not.toHaveBeenCalled();
  });

  it("selects another experiment and forwards file selections", () => {
    const { onSelectExperiment, onSelectFile } = renderTree();

    fireEvent.click(screen.getByRole("button", { name: /马吕斯定律/ }));
    expect(onSelectExperiment).toHaveBeenCalledWith("course-2");

    fireEvent.click(screen.getByRole("button", { name: /课件二/ }));
    expect(onSelectFile).toHaveBeenCalledWith(
      expect.objectContaining({ id: "ppt-2", type: "pptx" })
    );

    fireEvent.click(screen.getByRole("button", { name: /实验图片/ }));
    expect(onSelectFile).toHaveBeenCalledWith(
      expect.objectContaining({ id: "image-1", type: "image" })
    );
  });

  it("uses the same flat layout when the second unit is active", () => {
    renderTree({
      navigation: { activeExperimentId: "course-3" },
      activePresentationFileId: "ppt-2",
      activeExperimentalDataFileId: "image-1",
    });

    expect(screen.getByRole("button", { name: /第二单元/ }).getAttribute("aria-expanded")).toBe(
      "true"
    );
    expect(screen.getByRole("button", { name: /色偏振/ }).getAttribute("aria-expanded")).toBe(
      "true"
    );
    expect(screen.queryByRole("button", { name: /课件材料/ })).toBeNull();
    expect(screen.getByRole("button", { name: /课件二/ }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: /实验图片/ }).getAttribute("aria-current")).toBe(
      "true"
    );
  });

  it("closes the mobile drawer after a selection through onAfterSelect", () => {
    const onAfterSelect = vi.fn();
    renderTree({ onAfterSelect });

    fireEvent.click(screen.getByRole("button", { name: /课件二/ }));
    expect(onAfterSelect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /马吕斯定律/ }));
    expect(onAfterSelect).toHaveBeenCalledTimes(2);
  });

  it("shows a skeleton while the hierarchy loads", () => {
    renderTree({ navigation: { isLoading: true } });

    expect(screen.getByTestId("curriculum-skeleton")).toBeTruthy();
    expect(screen.queryByTestId("curriculum-tree")).toBeNull();
  });

  it("shows an inline retry action when the hierarchy fails", () => {
    const { onRetry } = renderTree({ navigation: { error: "实验目录加载失败" } });

    expect(screen.getByRole("alert").textContent).toContain("实验目录加载失败");
    fireEvent.click(screen.getByRole("button", { name: /重新加载/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows an empty state when no foundation experiments exist", () => {
    renderTree({ navigation: { units: [] } });

    expect(screen.getByTestId("curriculum-empty").textContent).toContain("暂无实验内容");
  });

  it("shows an application-specific empty state", () => {
    renderTree({
      navigation: {
        contentKind: "application",
        units: [],
      },
    });

    expect(screen.getByTestId("curriculum-empty").textContent).toContain("暂无前沿应用");
    expect(screen.getByTestId("curriculum-empty").textContent).toContain("光学设备应用");
  });

  it("renders custom categories inside each experiment before uncategorized files", () => {
    const { onSelectExperiment, onSelectFile } = renderTree({
      categories: [
        { id: 'cat-basic', name: { 'zh-CN': '基础实验' } },
        { id: 'cat-empty', name: { 'zh-CN': '拓展实验', 'en-US': 'Extended' } },
      ],
      presentationFiles: presentationFiles.map((file) => ({ ...file, experimentCategoryId: 'cat-basic' })),
    });

    const basic = screen.getByRole("button", { name: /基础实验/ });
    expect(basic.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: /冰洲石实验/ }).getAttribute("aria-current")).toBe("true");

    const experimentPanel = document.getElementById(screen.getByRole('button', { name: /冰洲石实验/ }).getAttribute('aria-controls')!);
    expect(experimentPanel?.contains(basic)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '课件二' }));
    expect(onSelectFile).toHaveBeenCalledWith(expect.objectContaining({ id: 'ppt-2' }));
    const rows = screen.getAllByRole("button").map((button) => button.textContent ?? "");
    expect(rows.findIndex((text) => text.includes("基础实验"))).toBeLessThan(
      rows.findIndex((text) => text.includes("实验视频"))
    );

    // 空分类默认收起，展开后显示空状态；折叠不导航
    const empty = screen.getByRole("button", { name: /拓展实验/ });
    expect(empty.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(empty);
    expect(empty.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("该分类暂无资源")).toBeTruthy();
    expect(onSelectExperiment).not.toHaveBeenCalled();

    // 未分类实验可直接选择
    fireEvent.click(screen.getByRole("button", { name: /马吕斯定律/ }));
    expect(onSelectExperiment).toHaveBeenCalledWith("course-2");
  });

  it('keeps stale file assignments visible and ignores categories for applications', () => {
    renderTree({
      navigation: { contentKind: 'application' },
      categories: [{ id: 'cat', name: { 'zh-CN': '自定义' } }],
      presentationFiles: [{ ...presentationFiles[0], experimentCategoryId: 'cat' }],
      experimentalDataFiles: [{ ...experimentalDataFiles[0], experimentCategoryId: 'deleted' }],
    });
    expect(screen.queryByRole('button', { name: /自定义/ })).toBeNull();
    expect(screen.getByRole('button', { name: '课件一' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '实验视频' })).toBeTruthy();
  });

  it('preserves category file order, duplicate entries, and original selection objects', () => {
    const presentation = { ...presentationFiles[0], experimentCategoryId: 'cat' };
    const data = { ...experimentalDataFiles[0], experimentCategoryId: 'cat' };
    const { onSelectFile } = renderTree({
      categories: [{ id: 'cat', name: { 'zh-CN': '分类' } }],
      presentationFiles: [presentation, presentation],
      experimentalDataFiles: [data, presentation],
    });
    const category = screen.getByRole('button', { name: /分类/ });
    expect(category.textContent).toBe('分类4');
    const panel = document.getElementById(category.getAttribute('aria-controls')!);
    const files = Array.from(panel!.querySelectorAll('button'));
    expect(files.map((file) => file.textContent)).toEqual(['课件一', '课件一', '实验视频', '课件一']);
    files.forEach((file) => fireEvent.click(file));
    [presentation, presentation, data, presentation].forEach((file, index) => {
      expect(onSelectFile.mock.calls[index][0]).toBe(file);
    });
  });

  it('retains duplicate category rows and empty-id files in both their folder and unclassified rows', () => {
    renderTree({
      categories: [
        { id: '', name: { 'zh-CN': '空标识分类' } },
        { id: '', name: { 'zh-CN': '重复分类' } },
      ],
      presentationFiles: [{ ...presentationFiles[0], experimentCategoryId: '' }],
      experimentalDataFiles: [
        { ...experimentalDataFiles[0], experimentCategoryId: null },
        { ...experimentalDataFiles[1], experimentCategoryId: 'deleted' },
        experimentalDataFiles[2],
      ],
    });
    const experiment = screen.getByRole('button', { name: '冰洲石实验' });
    const panel = document.getElementById(experiment.getAttribute('aria-controls')!);
    expect(Array.from(panel!.querySelectorAll('button')).map((button) => button.textContent)).toEqual([
      '空标识分类1', '课件一', '重复分类1', '课件一', '课件一', '实验视频', '实验图片', '补充资料',
    ]);
  });

  it('keeps stale file assignments directly under classic experiments', () => {
    renderTree({ categories: [{ id: 'cat', name: { 'zh-CN': '自定义' } }],
      experimentalDataFiles: [{ ...experimentalDataFiles[0], experimentCategoryId: 'deleted' }] });
    expect(screen.getByRole('button', { name: '实验视频' })).toBeTruthy();
  });

  it('keeps manually opened folders when selecting files and resets them for another experiment', () => {
    const props: TreeProps = {
      navigation: { units, activeExperimentId: 'course-1', isLoading: false, error: null, onRetry: vi.fn(), onSelectExperiment: vi.fn() },
      categories: [
        { id: 'manual', name: { 'zh-CN': 'Manual folder' } },
        { id: 'selected', name: { 'zh-CN': 'Selected folder' } },
      ],
      presentationFiles: [],
      experimentalDataFiles: [{ ...experimentalDataFiles[0], experimentCategoryId: 'selected' }],
      activePresentationFileId: null, activeExperimentalDataFileId: null,
      onSelectFile: vi.fn(), theme: 'light', isZh: true,
    };
    const { rerender } = render(<ExperimentCurriculumTree {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /Manual folder/ }));
    rerender(<ExperimentCurriculumTree {...props} activeExperimentalDataFileId="video-1" />);
    expect(screen.getByRole('button', { name: /Manual folder/ }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: /Selected folder/ }).getAttribute('aria-expanded')).toBe('true');
    rerender(<ExperimentCurriculumTree {...props} navigation={{ ...props.navigation, activeExperimentId: 'course-2' }} />);
    expect(screen.getByRole('button', { name: /Manual folder/ }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: /Selected folder/ }).getAttribute('aria-expanded')).toBe('false');
  });

it("shows a single empty hint when the active experiment has no files at all", () => {
    renderTree({ presentationFiles: [], experimentalDataFiles: [] });

    expect(screen.getByText("暂无资源")).toBeTruthy();
  });

  it("renders 已完成 / 进行中 / 未开始 markers, overall progress bar, and expanded-unit progress bar", () => {
    renderTree({
      navigation: {
        activeExperimentId: "course-2",
        progress: {
          statuses: {
            "course-1": "completed",
            "course-2": "in_progress",
            "course-3": "not_started",
          },
        },
      },
    });

    expect(screen.getByTestId("curriculum-overall-progress").textContent).toBe("1 / 3 已完成");
    const overallBar = screen.getByTestId("curriculum-overall-progress-bar");
    expect(overallBar.getAttribute("role")).toBe("progressbar");
    expect(overallBar.getAttribute("aria-label")).toBe("实验目录总完成进度");
    expect(overallBar.getAttribute("aria-valuenow")).toBe("1");
    expect(overallBar.getAttribute("aria-valuemax")).toBe("3");

    // 顶部静态图例已移除
    expect(screen.queryByText("未开始")).toBeNull();

    // 仅当前展开单元显示细进度条，折叠单元保持单行干净
    const unit1Progress = screen.getByTestId("curriculum-unit-progress-unit-1");
    expect(unit1Progress.textContent).toContain("50%");
    const unit1Bar = screen.getByRole("progressbar", { name: "第一单元完成进度" });
    expect(unit1Bar.getAttribute("aria-valuenow")).toBe("1");
    expect(unit1Bar.getAttribute("aria-valuemax")).toBe("2");
    expect(screen.queryByTestId("curriculum-unit-progress-unit-2")).toBeNull();

    expect(screen.getByTestId("curriculum-status-course-1").getAttribute("data-status")).toBe(
      "completed",
    );
    expect(screen.getByTestId("curriculum-status-course-1").getAttribute("title")).toBe("已完成");
    expect(screen.getByTestId("curriculum-status-course-2").getAttribute("data-status")).toBe(
      "in_progress",
    );
    expect(screen.getByTestId("curriculum-status-course-2").getAttribute("title")).toBe("进行中");

    // 展开第二单元后，进度条切换至第二单元，且未开始实验显示未开始标记
    fireEvent.click(screen.getByRole("button", { name: /第二单元/ }));
    expect(screen.queryByTestId("curriculum-unit-progress-unit-1")).toBeNull();
    const unit2Progress = screen.getByTestId("curriculum-unit-progress-unit-2");
    expect(unit2Progress.textContent).toContain("0%");
    expect(screen.getByTestId("curriculum-status-course-3").getAttribute("data-status")).toBe(
      "not_started",
    );
    expect(screen.getByTestId("curriculum-status-course-3").getAttribute("title")).toBe("未开始");
  });

  it("exposes title fallback on unit labels for truncation recovery", () => {
    renderTree();

    const unitButton = screen.getByRole("button", { name: /第一单元/ });
    const unitTitleSpan = unitButton.querySelector('[title="第一单元"]');
    expect(unitTitleSpan).toBeTruthy();
  });

  it("disambiguates primary and secondary active files across presentation and data slots", () => {
    renderTree();

    const pptButton = screen.getByRole("button", { name: /课件一/ });
    const videoButton = screen.getByRole("button", { name: /实验视频/ });

    expect(pptButton.getAttribute("aria-current")).toBe("true");
    expect(videoButton.getAttribute("aria-current")).toBe("true");
    expect(pptButton.getAttribute("data-active-slot")).toBe("presentation");
    expect(pptButton.getAttribute("data-active-priority")).toBe("primary");
    expect(videoButton.getAttribute("data-active-slot")).toBe("data");
    expect(videoButton.getAttribute("data-active-priority")).toBe("secondary");

    // 点击实验视频后，将其提升为主聚焦项，课件一降为次级驻留项
    fireEvent.click(videoButton);
    expect(videoButton.getAttribute("data-active-priority")).toBe("primary");
    expect(pptButton.getAttribute("data-active-priority")).toBe("secondary");
  });

  it("highlights a 100% completed unit count in exp-success", () => {
    renderTree({
      navigation: {
        progress: {
          statuses: {
            "course-1": "completed",
            "course-2": "completed",
            "course-3": "not_started",
          },
        },
      },
    });

    const unit1Button = screen.getByRole("button", { name: /第一单元/ });
    const unit2Button = screen.getByRole("button", { name: /第二单元/ });
    const completedBadge = unit1Button.querySelector(".text-exp-success");
    expect(completedBadge?.textContent).toBe("2/2");
    expect(unit2Button.querySelector(".text-exp-success")).toBeNull();
  });

  it("supports arrow-key navigation, expand/collapse, and parent traversal", () => {
    renderTree();

    const unit1 = screen.getByRole("button", { name: /第一单元/ });
    const unit2 = screen.getByRole("button", { name: /第二单元/ });
    const exp1 = screen.getByRole("button", { name: /冰洲石实验/ });
    const file1 = screen.getByRole("button", { name: /课件一/ });

    unit1.focus();
    fireEvent.keyDown(unit1, { key: "ArrowDown" });
    expect(document.activeElement).toBe(exp1);

    fireEvent.keyDown(exp1, { key: "ArrowRight" });
    expect(document.activeElement).toBe(file1);

    fireEvent.keyDown(file1, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(exp1);

    fireEvent.keyDown(exp1, { key: "ArrowLeft" });
    expect(exp1.getAttribute("aria-expanded")).toBe("false");

    fireEvent.keyDown(exp1, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(unit1);

    fireEvent.keyDown(unit1, { key: "End" });
    expect(document.activeElement).toBe(unit2);

    fireEvent.keyDown(unit2, { key: "ArrowRight" });
    expect(unit2.getAttribute("aria-expanded")).toBe("true");
  });

  it("filters curriculum on demand, auto-expands matching units, and restores on clear/Escape", () => {
    renderTree();

    const toggle = screen.getByTestId("curriculum-filter-toggle");
    fireEvent.click(toggle);

    const input = screen.getByTestId("curriculum-filter-input") as HTMLInputElement;
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "色偏振" } });
    expect(screen.getByRole("button", { name: /第二单元/ }).getAttribute("aria-expanded")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: /色偏振/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /第一单元/ })).toBeNull();

    fireEvent.change(input, { target: { value: "不存在的实验" } });
    expect(screen.getByTestId("curriculum-filter-empty").textContent).toContain("不存在的实验");

    fireEvent.click(screen.getByRole("button", { name: "清除筛选" }));
    expect(input.value).toBe("");
    expect(screen.getByRole("button", { name: /第一单元/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /第二单元/ })).toBeTruthy();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(document.getElementById("curriculum-filter-panel")?.hidden).toBe(true);
    expect(screen.queryByRole("textbox", { name: "筛选目录内容" })).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it("auto-scrolls the newly active experiment into view across unit changes", () => {
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    const scrollIntoViewMock = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;

    try {
      const baseProps: TreeProps = {
        navigation: {
          units,
          activeExperimentId: "course-1",
          isLoading: false,
          error: null,
          onRetry: vi.fn(),
          onSelectExperiment: vi.fn(),
        },
        presentationFiles,
        experimentalDataFiles,
        activePresentationFileId: "ppt-1",
        activeExperimentalDataFileId: "video-1",
        onSelectFile: vi.fn(),
        isZh: true,
      };

      const { rerender } = render(<ExperimentCurriculumTree {...baseProps} />);
      scrollIntoViewMock.mockClear();

      rerender(
        <ExperimentCurriculumTree
          {...baseProps}
          navigation={{ ...baseProps.navigation, activeExperimentId: "course-3" }}
        />,
      );

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
      expect(scrollIntoViewMock.mock.instances[0]).toBe(
        screen.getByRole("button", { name: /色偏振/ }),
      );
      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        block: "nearest",
        behavior: "smooth",
      });
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it("marks newly completed experiments for checkmark pop only on status transition", () => {
    const baseProps: TreeProps = {
      navigation: {
        units,
        activeExperimentId: "course-1",
        isLoading: false,
        error: null,
        onRetry: vi.fn(),
        onSelectExperiment: vi.fn(),
        progress: {
          statuses: {
            "course-1": "completed",
            "course-2": "in_progress",
            "course-3": "not_started",
          },
        },
      },
      presentationFiles,
      experimentalDataFiles,
      activePresentationFileId: "ppt-1",
      activeExperimentalDataFileId: "video-1",
      onSelectFile: vi.fn(),
      isZh: true,
    };

    const { rerender } = render(<ExperimentCurriculumTree {...baseProps} />);
    expect(screen.getByTestId("curriculum-status-course-1").getAttribute("data-just-completed")).toBeNull();
    expect(screen.getByTestId("curriculum-status-course-2").getAttribute("data-just-completed")).toBeNull();

    rerender(
      <ExperimentCurriculumTree
        {...baseProps}
        navigation={{
          ...baseProps.navigation,
          progress: {
            statuses: {
              "course-1": "completed",
              "course-2": "completed",
              "course-3": "not_started",
            },
          },
        }}
      />,
    );

    expect(screen.getByTestId("curriculum-status-course-1").getAttribute("data-just-completed")).toBeNull();
    expect(screen.getByTestId("curriculum-status-course-2").getAttribute("data-just-completed")).toBe("true");
  });
});
