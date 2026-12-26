/**
 * ExperimentCurriculumTree - 实验目录层级导航
 *
 * 固定层级：单元 → 实验 → (子分类) → 文件
 * 子分类只在经典实验模块里出现；未分类文件直接挂在实验下。
 * 使用嵌套列表 + 展开按钮（aria-expanded / aria-controls），而不是自定义 tree 控件，
 * 以便键盘与读屏行为保持原生语义。
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  CircleDot,
  FileText,
  Globe,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import {
  countExperiments,
  findUnitIdForExperiment,
  listUnitExperiments,
  summarizeUnitProgress,
  type CurriculumItemStatus,
  type ExperimentFile,
  type ExperimentSummary,
  type HierarchyUnit,
} from "./experimentHierarchy";
import type { ExperimentCategory } from "@/lib/unit.service";

const EMPTY_CATEGORIES: ExperimentCategory[] = [];

export type CurriculumContentKind = "experiment" | "application";

export interface ExperimentCurriculumProgress {
  statuses: Record<string, CurriculumItemStatus>;
  onToggleComplete?: () => void;
}

export interface ExperimentCurriculumNavigation {
  /** 单元 → 内容条目（按当前模块分类过滤，保持接口排序） */
  units: HierarchyUnit[];
  activeExperimentId: string | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectExperiment: (experimentId: string) => void;
  contentKind?: CurriculumContentKind;
  progress?: ExperimentCurriculumProgress;
}

interface ExperimentCurriculumTreeProps {
  navigation: ExperimentCurriculumNavigation;
  categories?: ExperimentCategory[];
  /** 当前实验的课件材料（PPT，没有 PPT 时是主课件） */
  presentationFiles: ExperimentFile[];
  /** 当前实验的视频、图片与补充 PDF */
  experimentalDataFiles: ExperimentFile[];
  activePresentationFileId: string | null;
  activeExperimentalDataFileId: string | null;
  onSelectFile: (file: ExperimentFile) => void;
  theme?: "dark" | "light";
  isZh: boolean;
  /** 桌面侧栏与移动端抽屉同时挂载时保持 DOM id 唯一 */
  idPrefix?: string;
  /** 选择后的回调（移动端抽屉用于关闭） */
  onAfterSelect?: () => void;
}

export function ExperimentCurriculumTree({
  navigation,
  categories = EMPTY_CATEGORIES,
  presentationFiles,
  experimentalDataFiles,
  activePresentationFileId,
  activeExperimentalDataFileId,
  onSelectFile,
  isZh,
  idPrefix = "curriculum",
  onAfterSelect,
}: ExperimentCurriculumTreeProps) {
  const {
    units,
    activeExperimentId,
    isLoading,
    error,
    onRetry,
    onSelectExperiment,
    contentKind = "experiment",
    progress,
  } = navigation;
  const activeUnitId = findUnitIdForExperiment(units, activeExperimentId);
  const visibleCategories = contentKind === 'application' ? EMPTY_CATEGORIES : categories;
  const activeExperimentFiles = [...presentationFiles, ...experimentalDataFiles];
  const categoryIds = new Set(visibleCategories.map((category) => category.id));
  const activePresentationCategoryId = presentationFiles.find((file) => file.id === activePresentationFileId)?.experimentCategoryId;
  const activeDataCategoryId = experimentalDataFiles.find((file) => file.id === activeExperimentalDataFileId)?.experimentCategoryId;
  const presentationCategoryId = activePresentationCategoryId && categoryIds.has(activePresentationCategoryId) ? activePresentationCategoryId : null;
  const dataCategoryId = activeDataCategoryId && categoryIds.has(activeDataCategoryId) ? activeDataCategoryId : null;
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(activeUnitId);
  const [expandedCategories, setExpandedCategories] = useState(() => ({
    experimentId: activeExperimentId,
    ids: new Set([presentationCategoryId, dataCategoryId].filter((id): id is string => Boolean(id))),
  }));
  const [isActiveExperimentExpanded, setIsActiveExperimentExpanded] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const treeListRef = useRef<HTMLUListElement>(null);
  const activeExperimentButtonRef = useRef<HTMLButtonElement>(null);
  const filterInputRef = useRef<HTMLInputElement>(null);
  const filterToggleRef = useRef<HTMLButtonElement>(null);
  const prevStatusesRef = useRef<Record<string, CurriculumItemStatus> | undefined>(
    progress?.statuses,
  );
  const [justCompletedIds, setJustCompletedIds] = useState<Set<string>>(() => new Set());
  const hasInitialScrolledRef = useRef(false);
  const lastScrolledExperimentIdRef = useRef<string | null>(null);
  const trimmedFilterQuery = filterQuery.trim();
  const normalizedFilterQuery = trimmedFilterQuery.toLowerCase();
  const isFiltering = normalizedFilterQuery.length > 0;
  const [slotFocusState, setSlotFocusState] = useState<{
    experimentId: string | null;
    presentationId: string | null;
    dataId: string | null;
    slot: "presentation" | "data";
  }>({
    experimentId: activeExperimentId,
    presentationId: activePresentationFileId,
    dataId: activeExperimentalDataFileId,
    slot: activePresentationFileId ? "presentation" : "data",
  });

  let effectiveFocusedSlot: "presentation" | "data" = slotFocusState.slot;
  if (slotFocusState.experimentId !== activeExperimentId) {
    effectiveFocusedSlot = activePresentationFileId ? "presentation" : "data";
  } else if (
    slotFocusState.dataId !== activeExperimentalDataFileId &&
    activeExperimentalDataFileId !== null
  ) {
    effectiveFocusedSlot = "data";
  } else if (
    slotFocusState.presentationId !== activePresentationFileId &&
    activePresentationFileId !== null
  ) {
    effectiveFocusedSlot = "presentation";
  }

  if (
    slotFocusState.experimentId !== activeExperimentId ||
    slotFocusState.presentationId !== activePresentationFileId ||
    slotFocusState.dataId !== activeExperimentalDataFileId ||
    slotFocusState.slot !== effectiveFocusedSlot
  ) {
    setSlotFocusState({
      experimentId: activeExperimentId,
      presentationId: activePresentationFileId,
      dataId: activeExperimentalDataFileId,
      slot: effectiveFocusedSlot,
    });
  }

  // 只保持激活路径展开：单元与实验跟随当前实验同步
  useEffect(() => {
    setExpandedUnitId(activeUnitId);
  }, [activeUnitId]);

  // 文件选择变化时展开其分类；切换实验不继承旧实验的展开状态。
  useEffect(() => {
    setExpandedCategories((current) => {
      const ids = new Set(current.experimentId === activeExperimentId ? current.ids : []);
      if (presentationCategoryId) ids.add(presentationCategoryId);
      if (dataCategoryId) ids.add(dataCategoryId);
      return { experimentId: activeExperimentId, ids };
    });
  }, [activeExperimentId, presentationCategoryId, dataCategoryId]);

  useEffect(() => {
    setIsActiveExperimentExpanded(true);
  }, [activeExperimentId]);

  useEffect(() => {
    if (isFilterOpen) {
      filterInputRef.current?.focus();
    }
  }, [isFilterOpen]);

  useEffect(() => {
    const currentStatuses = progress?.statuses;
    const prevStatuses = prevStatusesRef.current;
    prevStatusesRef.current = currentStatuses;
    if (!currentStatuses || !prevStatuses) {
      return;
    }
    const newlyCompleted: string[] = [];
    for (const [id, status] of Object.entries(currentStatuses)) {
      const previous = prevStatuses[id] ?? "not_started";
      if (status === "completed" && previous !== "completed") {
        newlyCompleted.push(id);
      }
    }
    if (newlyCompleted.length > 0) {
      setJustCompletedIds(new Set(newlyCompleted));
    }
  }, [progress?.statuses]);

  useEffect(() => {
    if (!activeExperimentId) {
      lastScrolledExperimentIdRef.current = null;
      return;
    }
    if (activeUnitId && expandedUnitId !== activeUnitId) {
      return;
    }
    if (lastScrolledExperimentIdRef.current === activeExperimentId) {
      return;
    }
    const isInitial = !hasInitialScrolledRef.current;
    hasInitialScrolledRef.current = true;
    lastScrolledExperimentIdRef.current = activeExperimentId;

    const activeButton = activeExperimentButtonRef.current;
    if (!activeButton || typeof activeButton.scrollIntoView !== "function") {
      return;
    }
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeButton.scrollIntoView({
      block: "nearest",
      behavior: isInitial || prefersReducedMotion ? "auto" : "smooth",
    });
  }, [activeExperimentId, activeUnitId, expandedUnitId]);

  const toggleUnit = useCallback((unitId: string) => {
    setExpandedUnitId((currentUnitId) => (currentUnitId === unitId ? null : unitId));
  }, []);

  const toggleCategory = useCallback((categoryId: string) => {
    setExpandedCategories((current) => {
      const next = new Set(current.ids);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return { ...current, ids: next };
    });
  }, []);

  const handleTreeKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLUListElement>) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement) || !target.dataset.treeItem) {
        return;
      }

      const listEl = treeListRef.current;
      if (!listEl) {
        return;
      }

      const visibleButtons = Array.from(
        listEl.querySelectorAll<HTMLButtonElement>("button[data-tree-item]"),
      ).filter((btn) => !btn.closest("[hidden]"));
      const currentIndex = visibleButtons.indexOf(target);
      if (currentIndex === -1) {
        return;
      }

      const itemType = target.dataset.treeItem;
      const isExpanded = target.getAttribute("aria-expanded") === "true";
      const parentId = target.dataset.parentTreeId;

      switch (event.key) {
        case "ArrowDown": {
          const next = visibleButtons[currentIndex + 1];
          if (next) {
            event.preventDefault();
            next.focus();
          }
          break;
        }
        case "ArrowUp": {
          const prev = visibleButtons[currentIndex - 1];
          if (prev) {
            event.preventDefault();
            prev.focus();
          }
          break;
        }
        case "Home": {
          const first = visibleButtons[0];
          if (first) {
            event.preventDefault();
            first.focus();
          }
          break;
        }
        case "End": {
          const last = visibleButtons[visibleButtons.length - 1];
          if (last) {
            event.preventDefault();
            last.focus();
          }
          break;
        }
        case "ArrowRight": {
          if (itemType === "unit") {
            const unitId = target.dataset.unitId;
            if (!unitId) return;
            event.preventDefault();
            if (!isExpanded && !isFiltering) {
              toggleUnit(unitId);
            } else {
              const next = visibleButtons[currentIndex + 1];
              if (next && next.dataset.parentTreeId === target.id) {
                next.focus();
              }
            }
          } else if (itemType === "experiment") {
            if (target.dataset.experimentId !== activeExperimentId) {
              return;
            }
            event.preventDefault();
            if (!isExpanded && !isFiltering) {
              setIsActiveExperimentExpanded(true);
            } else {
              const next = visibleButtons[currentIndex + 1];
              if (next && next.dataset.parentTreeId === target.id) {
                next.focus();
              }
            }
          } else if (itemType === "category") {
            const categoryId = target.dataset.categoryId;
            if (categoryId === undefined) return;
            event.preventDefault();
            if (!isExpanded && !isFiltering) {
              toggleCategory(categoryId);
            } else {
              const next = visibleButtons[currentIndex + 1];
              if (next && next.dataset.parentTreeId === target.id) {
                next.focus();
              }
            }
          }
          break;
        }
        case "ArrowLeft": {
          if (itemType === "unit") {
            const unitId = target.dataset.unitId;
            if (isExpanded && !isFiltering && unitId) {
              event.preventDefault();
              toggleUnit(unitId);
            }
          } else if (itemType === "experiment") {
            if (isExpanded && !isFiltering && target.dataset.experimentId === activeExperimentId) {
              event.preventDefault();
              setIsActiveExperimentExpanded(false);
            } else if (parentId) {
              event.preventDefault();
              document.getElementById(parentId)?.focus();
            }
          } else if (itemType === "category") {
            const categoryId = target.dataset.categoryId;
            if (isExpanded && !isFiltering && categoryId !== undefined) {
              event.preventDefault();
              toggleCategory(categoryId);
            } else if (parentId) {
              event.preventDefault();
              document.getElementById(parentId)?.focus();
            }
          } else if (itemType === "file" && parentId) {
            event.preventDefault();
            document.getElementById(parentId)?.focus();
          }
          break;
        }
        default:
          break;
      }
    },
    [activeExperimentId, isFiltering, toggleCategory, toggleUnit],
  );

  const focusRingClass =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-ink";
  const rowBaseClass = `relative flex w-full items-center gap-2 rounded-lg px-2 text-left transition-colors duration-150 ease-exp ${focusRingClass}`;
  const nestedRowClass = `${rowBaseClass} min-h-8 py-1.5`;
  const iconClass = "h-4 w-4 shrink-0 text-exp-muted";
  const chevronClass = `${iconClass} transition-transform duration-200 ease-exp`;
  const chevronMotionClass = "h-4 w-4 shrink-0 transition-transform duration-200 ease-exp";
  const countClass = "shrink-0 font-mono text-xs tabular-nums text-exp-muted";
  const noteClass = "px-2 py-1.5 text-xs text-exp-muted";

  // 缩进 ml-4 让竖向引导线正好落在上一层折叠箭头的中心（px-2 + 半个 h-4 图标）。
  // 引导线沿用所属层级的颜色，看线就知道当前处在哪个单元、哪个实验里。
  const nestedListBaseClass = "mt-0.5 ml-4 space-y-0.5 border-l pl-2";
  const nestedListClass = `${nestedListBaseClass} border-exp-line`;
  const unitListClass = `${nestedListBaseClass} border-exp-level-1/25`;
  const experimentListClass = `${nestedListBaseClass} border-exp-level-2/30`;
  // 当前文件的墨色标记压在引导线上：按钮左缘距离引导线 pl-2 + 1px 线宽。
  const activeMarkerClass =
    "before:absolute before:inset-y-1.5 before:-left-[9px] before:w-0.5 before:rounded-full before:bg-exp-ink";
  const restingRowClass = "font-medium text-exp-body hover:bg-exp-ink/5 hover:text-exp-ink";
  const primaryActiveRowClass = `bg-exp-raised ring-1 ring-inset ring-exp-line-strong font-semibold text-exp-ink ${activeMarkerClass}`;
  const secondaryActiveRowClass =
    "bg-exp-ink/[0.04] ring-1 ring-inset ring-exp-line font-medium text-exp-ink hover:bg-exp-ink/[0.07] before:absolute before:inset-y-2 before:-left-[9px] before:w-0.5 before:rounded-full before:bg-exp-ink/35";

  const isApplication = contentKind === "application";
  const headingLabel = isZh
    ? isApplication
      ? "应用目录"
      : "实验目录"
    : isApplication
      ? "Applications"
      : "Curriculum";
  const loadingLabel = isZh
    ? isApplication
      ? "应用目录加载中"
      : "实验目录加载中"
    : isApplication
      ? "Loading applications"
      : "Loading curriculum";
  const emptyTitle = isZh
    ? isApplication
      ? "暂无前沿应用"
      : "暂无实验内容"
    : isApplication
      ? "No applications yet"
      : "No experiments yet";
  const emptyDescription = isZh
    ? isApplication
      ? "还没有可进入的光学设备应用，稍后再来看看"
      : "还没有可进入的基础知识实验，稍后再来看看"
    : isApplication
      ? "No optical-device applications are available yet"
      : "No foundation experiments are available yet";
  const emptyUnitLabel = isZh
    ? isApplication
      ? "该单元暂无应用"
      : "该单元暂无实验"
    : isApplication
      ? "No applications in this unit"
      : "No experiments in this unit";

  const getStatusLabel = (status: CurriculumItemStatus) => {
    if (status === "completed") {
      return isZh ? "已完成" : "Completed";
    }
    if (status === "in_progress") {
      return isZh ? "进行中" : "In progress";
    }
    return isZh ? "未开始" : "Not started";
  };

  if (isLoading) {
    return (
      <div
        data-testid="curriculum-skeleton"
        className="space-y-0.5 px-3 py-4"
        aria-busy="true"
        aria-live="polite"
      >
        <p className="px-2 pb-2 text-xs font-medium text-exp-muted">{headingLabel}</p>
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="h-8 animate-pulse rounded-lg bg-exp-ink/5"
            style={{ marginLeft: row % 3 === 0 ? 0 : row % 3 === 1 ? 16 : 32 }}
          />
        ))}
        <span className="sr-only">{loadingLabel}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        data-testid="curriculum-error"
        className="space-y-3 p-4"
        role="alert"
      >
        <p className="text-sm text-exp-danger">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex h-8 items-center gap-2 rounded-lg border border-exp-line-strong px-3 text-[13px] font-medium text-exp-ink transition-colors duration-150 ease-exp hover:bg-exp-ink/5 ${focusRingClass}`}
        >
          <RotateCcw className={iconClass} />
          {isZh ? "重新加载" : "Retry"}
        </button>
      </div>
    );
  }

  const emptyCategoryLabel = isZh ? "该分类暂无资源" : "No resources in this category";

  // 层级构建阶段已过滤掉无实验的单元。
  if (units.length === 0) {
    return (
      <div
        data-testid="curriculum-empty"
        className="px-5 py-6"
      >
        <p className="text-sm font-semibold text-exp-ink">{emptyTitle}</p>
        <p className="mt-1 text-[13px] leading-5 text-exp-muted">{emptyDescription}</p>
      </div>
    );
  }

  const matchesFilter = (label: { "zh-CN"?: string; "en-US"?: string }) => {
    if (!isFiltering) return true;
    return [label["zh-CN"], label["en-US"]].some(
      (text) => Boolean(text && text.toLowerCase().includes(normalizedFilterQuery)),
    );
  };

  const uncategorizedFiles = activeExperimentFiles.filter((file) =>
    !file.experimentCategoryId || !categoryIds.has(file.experimentCategoryId));
  const filesByCategory = new Map<ExperimentFile['experimentCategoryId'], ExperimentFile[]>(
    visibleCategories.map((category) => [category.id, []]));
  if (filesByCategory.size) {
    for (const file of activeExperimentFiles) {
      filesByCategory.get(file.experimentCategoryId)?.push(file);
    }
  }
  const categoryEntries = visibleCategories.map((category, categoryIndex) => {
    const files = filesByCategory.get(category.id)!;
    const categorySelfMatches = matchesFilter(category.name);
    const matchingFiles = isFiltering
      ? files.filter((file) => matchesFilter(file.title))
      : files;
    return { category, categoryIndex, files, categorySelfMatches, matchingFiles };
  });
  const matchingUncategorizedFiles = isFiltering
    ? uncategorizedFiles.filter((file) => matchesFilter(file.title))
    : uncategorizedFiles;
  const activeExperimentHasChildMatch =
    isFiltering &&
    (categoryEntries.some((entry) => entry.categorySelfMatches || entry.matchingFiles.length > 0) ||
      matchingUncategorizedFiles.length > 0);

  const displayedUnits = isFiltering
    ? units
        .map((unit) => {
          const unitSelfMatches = matchesFilter(unit.title);
          const filteredExperiments = unit.experiments.filter(
            (experiment) =>
              unitSelfMatches ||
              matchesFilter(experiment.title) ||
              (experiment.id === activeExperimentId && activeExperimentHasChildMatch),
          );
          if (filteredExperiments.length === 0 && !(unitSelfMatches && unit.experiments.length === 0)) {
            return null;
          }
          return { unit, unitSelfMatches, experiments: filteredExperiments };
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    : units.map((unit) => ({ unit, unitSelfMatches: false, experiments: unit.experiments }));

  const totalExperimentCount = countExperiments(units);
  const totalCompletedCount = progress
    ? units.reduce((sum, unit) => sum + summarizeUnitProgress(unit, progress.statuses).completed, 0)
    : 0;
  const overallPercent =
    totalExperimentCount > 0 ? Math.round((totalCompletedCount / totalExperimentCount) * 100) : 0;

  const hasDualActiveFiles = Boolean(
    activePresentationFileId &&
      activeExperimentalDataFileId &&
      activePresentationFileId !== activeExperimentalDataFileId,
  );

  const renderFile = (file: ExperimentFile, index: number, parentBtnId: string) => {
    const isActivePresentation = file.id === activePresentationFileId;
    const isActiveData = file.id === activeExperimentalDataFileId;
    const isActiveFile = isActivePresentation || isActiveData;
    const isPrimaryActive =
      isActiveFile &&
      (!hasDualActiveFiles ||
        (effectiveFocusedSlot === "data" ? isActiveData : isActivePresentation));
    const isSecondaryActive = isActiveFile && !isPrimaryActive;
    const FileIcon =
      file.type === "video" ? Play : file.type === "image" ? ImageIcon : file.type === "html" ? Globe : FileText;
    const fileLabel =
      file.title[isZh ? "zh-CN" : "en-US"] || file.title["zh-CN"] || file.title["en-US"] || "";
    const fileTitle = isActivePresentation
      ? `${fileLabel} · ${isZh ? "当前课件" : "Active courseware"}`
      : isActiveData
        ? `${fileLabel} · ${isZh ? "当前预览" : "Active preview"}`
        : fileLabel;
    const fileIconColor = isPrimaryActive
      ? "text-exp-ink"
      : isSecondaryActive
        ? "text-exp-body"
        : "text-exp-muted";

    return (
      <li key={`${file.id}-${index}`}>
        <button
          type="button"
          data-tree-item="file"
          data-parent-tree-id={parentBtnId}
          onClick={() => {
            const isInDataOnly =
              experimentalDataFiles.includes(file) && !presentationFiles.includes(file);
            const isInPresentationOnly =
              presentationFiles.includes(file) && !experimentalDataFiles.includes(file);
            const nextSlot: "presentation" | "data" = isInDataOnly
              ? "data"
              : isInPresentationOnly
                ? "presentation"
                : file.id === activeExperimentalDataFileId &&
                    file.id !== activePresentationFileId
                  ? "data"
                  : "presentation";
            setSlotFocusState({
              experimentId: activeExperimentId,
              presentationId: activePresentationFileId,
              dataId: activeExperimentalDataFileId,
              slot: nextSlot,
            });
            onSelectFile(file);
            onAfterSelect?.();
          }}
          aria-current={isActiveFile ? "true" : undefined}
          data-active-slot={
            isActivePresentation ? "presentation" : isActiveData ? "data" : undefined
          }
          data-active-priority={
            isPrimaryActive ? "primary" : isSecondaryActive ? "secondary" : undefined
          }
          title={fileTitle}
          className={`${nestedRowClass} text-[13px] ${
            isPrimaryActive
              ? primaryActiveRowClass
              : isSecondaryActive
                ? secondaryActiveRowClass
                : restingRowClass
          }`}
        >
          <FileIcon
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 ${fileIconColor}`}
          />
          <span className="min-w-0 flex-1 truncate" title={fileLabel}>
            {fileLabel}
          </span>
          {isPrimaryActive ? (
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-exp-ink" />
          ) : isSecondaryActive ? (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-inset ring-exp-ink/45"
            />
          ) : null}
        </button>
      </li>
    );
  };

  const renderExperimentStatusMarker = (experimentId: string) => {
    if (!progress) {
      return null;
    }

    const status: CurriculumItemStatus = progress.statuses[experimentId] ?? "not_started";
    const statusLabel = getStatusLabel(status);
    const isJustCompleted = status === "completed" && justCompletedIds.has(experimentId);

    return (
      <span
        data-testid={`${idPrefix}-status-${experimentId}`}
        data-status={status}
        data-just-completed={isJustCompleted ? "true" : undefined}
        title={statusLabel}
        className="inline-flex shrink-0 items-center"
      >
        {status === "completed" ? (
          <CheckCircle2
            aria-hidden="true"
            className={`h-4 w-4 text-exp-success ${isJustCompleted ? "exp-status-complete-pop" : ""}`}
          />
        ) : status === "in_progress" ? (
          <CircleDot aria-hidden="true" className="h-4 w-4 text-exp-level-2" />
        ) : (
          <Circle aria-hidden="true" className="h-3.5 w-3.5 text-exp-muted/75" />
        )}
        <span className="sr-only"> · {statusLabel}</span>
      </span>
    );
  };

  const renderExperiment = (
    experiment: ExperimentSummary,
    unitBtnId: string,
    currentUnitSelfMatches: boolean,
  ) => {
    const isActiveExperiment = experiment.id === activeExperimentId;
    const isExpanded = isActiveExperiment && (isFiltering || isActiveExperimentExpanded);
    const experimentBtnId = `${idPrefix}-exp-btn-${experiment.id}`;
    const experimentPanelId = `${idPrefix}-experiment-${experiment.id}`;
    const experimentLabel =
      experiment.title[isZh ? "zh-CN" : "en-US"] ||
      experiment.title["zh-CN"] ||
      experiment.title["en-US"] ||
      "";
    const filterChildrenNarrowly =
      isFiltering &&
      isActiveExperiment &&
      activeExperimentHasChildMatch &&
      !matchesFilter(experiment.title) &&
      !currentUnitSelfMatches;
    const visibleCategoryEntries = filterChildrenNarrowly
      ? categoryEntries.filter(
          (entry) => entry.categorySelfMatches || entry.matchingFiles.length > 0,
        )
      : categoryEntries;
    const renderedUncategorizedFiles = filterChildrenNarrowly
      ? matchingUncategorizedFiles
      : uncategorizedFiles;

    return (
      <li key={experiment.id}>
        <button
          id={experimentBtnId}
          ref={isActiveExperiment ? activeExperimentButtonRef : undefined}
          type="button"
          data-tree-item="experiment"
          data-experiment-id={experiment.id}
          data-parent-tree-id={unitBtnId}
          onClick={() => {
            if (isActiveExperiment) {
              setIsActiveExperimentExpanded((current) => !current);
              return;
            }

            onSelectExperiment(experiment.id);
            onAfterSelect?.();
          }}
          aria-expanded={isExpanded}
          aria-controls={isActiveExperiment ? experimentPanelId : undefined}
          aria-current={isActiveExperiment ? "true" : undefined}
          className={`${nestedRowClass} text-sm text-exp-level-2 ${
            isActiveExperiment
              ? "bg-exp-level-2/10 font-semibold hover:bg-exp-level-2/14 before:absolute before:inset-y-1.5 before:-left-[9px] before:w-0.5 before:rounded-full before:bg-exp-level-2"
              : "font-medium hover:bg-exp-level-2/10"
          }`}
        >
          <ChevronRight
            aria-hidden="true"
            className={`${chevronMotionClass} text-exp-level-2/85 ${isExpanded ? "rotate-90" : ""}`}
          />
          <span className="min-w-0 flex-1 truncate" title={experimentLabel}>
            {experimentLabel}
          </span>
          {renderExperimentStatusMarker(experiment.id)}
        </button>

        {isActiveExperiment ? (
          <div className="exp-tree-collapse" data-open={isExpanded ? "true" : "false"}>
            <div className="exp-tree-collapse-inner">
              <ul
                id={experimentPanelId}
                hidden={!isExpanded}
                className={`exp-tree-panel ${experimentListClass} py-0.5`}
              >
                {visibleCategoryEntries.map(
                  ({ category, categoryIndex, files, categorySelfMatches, matchingFiles }) => {
                    const expanded =
                      (filterChildrenNarrowly &&
                        (categorySelfMatches || matchingFiles.length > 0)) ||
                      expandedCategories.ids.has(category.id);
                    const catBtnId = `${idPrefix}-cat-btn-${experiment.id}-${categoryIndex}`;
                    const panelId = `${idPrefix}-experiment-${experiment.id}-category-${category.id || categoryIndex}-${categoryIndex}`;
                    const holdsActiveFile =
                      category.id === presentationCategoryId || category.id === dataCategoryId;
                    const categoryLabel =
                      category.name[isZh ? "zh-CN" : "en-US"] ||
                      category.name["zh-CN"] ||
                      category.name["en-US"] ||
                      "";
                    const filesToRender =
                      filterChildrenNarrowly && !categorySelfMatches ? matchingFiles : files;
                    return (
                      <li key={`${category.id}-${categoryIndex}`}>
                        <button
                          id={catBtnId}
                          type="button"
                          data-tree-item="category"
                          data-category-id={category.id}
                          data-parent-tree-id={experimentBtnId}
                          onClick={() => toggleCategory(category.id)}
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          className={`${nestedRowClass} text-[13px] ${holdsActiveFile ? "font-semibold text-exp-ink hover:bg-exp-ink/5" : restingRowClass}`}
                        >
                          <ChevronRight
                            aria-hidden="true"
                            className={`${chevronClass} ${expanded ? "rotate-90" : ""}`}
                          />
                          <span className="min-w-0 flex-1 truncate" title={categoryLabel}>
                            {categoryLabel}
                          </span>
                          <span className={countClass}>{filesToRender.length}</span>
                        </button>
                        <div
                          className="exp-tree-collapse"
                          data-open={expanded ? "true" : "false"}
                        >
                          <div className="exp-tree-collapse-inner">
                            <ul
                              id={panelId}
                              hidden={!expanded}
                              className={`exp-tree-panel ${nestedListClass} py-0.5`}
                            >
                              {filesToRender.length ? (
                                filesToRender.map((file, fileIndex) =>
                                  renderFile(file, fileIndex, catBtnId),
                                )
                              ) : (
                                <li className={noteClass}>{emptyCategoryLabel}</li>
                              )}
                            </ul>
                          </div>
                        </div>
                      </li>
                    );
                  },
                )}
                {activeExperimentFiles.length === 0 && visibleCategories.length === 0 ? (
                  <li className={noteClass}>
                    {isZh ? "暂无资源" : "No resources"}
                  </li>
                ) : (
                  renderedUncategorizedFiles.map((file, fileIndex) =>
                    renderFile(file, fileIndex, experimentBtnId),
                  )
                )}
              </ul>
            </div>
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <nav
      aria-label={headingLabel}
      data-testid="curriculum-tree"
      className="px-3 py-4"
    >
      <div className="px-2 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-exp-muted">{headingLabel}</p>
          <div className="flex items-center gap-1.5">
            {progress && totalExperimentCount > 0 ? (
              <span
                data-testid={`${idPrefix}-overall-progress`}
                className={countClass}
              >
                {isZh
                  ? `${totalCompletedCount} / ${totalExperimentCount} 已完成`
                  : `${totalCompletedCount} / ${totalExperimentCount} completed`}
              </span>
            ) : null}
            <button
              ref={filterToggleRef}
              type="button"
              data-testid={`${idPrefix}-filter-toggle`}
              aria-label={
                isZh
                  ? isFilterOpen
                    ? "收起目录筛选"
                    : "筛选目录"
                  : isFilterOpen
                    ? "Close curriculum filter"
                    : "Filter curriculum"
              }
              aria-expanded={isFilterOpen}
              aria-controls={`${idPrefix}-filter-panel`}
              onClick={() => {
                if (isFilterOpen) {
                  setFilterQuery("");
                  setIsFilterOpen(false);
                } else {
                  setIsFilterOpen(true);
                }
              }}
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors duration-150 ease-exp ${
                isFilterOpen
                  ? "bg-exp-raised text-exp-ink"
                  : "text-exp-muted hover:bg-exp-ink/5 hover:text-exp-ink"
              } ${focusRingClass}`}
            >
              <Search aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {progress && totalExperimentCount > 0 ? (
          <div
            role="progressbar"
            data-testid={`${idPrefix}-overall-progress-bar`}
            aria-label={
              isZh
                ? `${headingLabel}总完成进度`
                : `${headingLabel} overall completion progress`
            }
            aria-valuemin={0}
            aria-valuemax={totalExperimentCount}
            aria-valuenow={totalCompletedCount}
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-exp-ink/12 ring-1 ring-inset ring-exp-line-strong"
          >
            <div
              className="h-full rounded-full bg-exp-success transition-[width] duration-300 ease-exp"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        ) : null}
        <div className="exp-tree-collapse" data-open={isFilterOpen ? "true" : "false"}>
          <div className="exp-tree-collapse-inner">
            <div
              id={`${idPrefix}-filter-panel`}
              hidden={!isFilterOpen}
              className="exp-tree-panel pt-2"
            >
              <label htmlFor={`${idPrefix}-filter-input`} className="sr-only">
                {isZh ? "筛选目录内容" : "Filter curriculum items"}
              </label>
              <div className="relative">
                <input
                  ref={filterInputRef}
                  id={`${idPrefix}-filter-input`}
                  data-testid={`${idPrefix}-filter-input`}
                  type="text"
                  value={filterQuery}
                  onChange={(event) => setFilterQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      if (filterQuery) {
                        setFilterQuery("");
                      } else {
                        setIsFilterOpen(false);
                        filterToggleRef.current?.focus();
                      }
                    }
                  }}
                  placeholder={isZh ? "搜索实验或资源…" : "Filter lessons or files…"}
                  className={`h-8 w-full rounded-lg border border-exp-line-strong bg-exp-sheet pl-2.5 pr-7 text-base text-exp-ink placeholder:text-exp-muted/70 sm:text-[13px] ${focusRingClass}`}
                />
                {filterQuery.length > 0 ? (
                  <button
                    type="button"
                    data-testid={`${idPrefix}-filter-clear`}
                    aria-label={isZh ? "清除筛选词" : "Clear filter"}
                    onClick={() => {
                      setFilterQuery("");
                      filterInputRef.current?.focus();
                    }}
                    className={`absolute right-1 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-exp-muted transition-colors duration-150 ease-exp hover:bg-exp-ink/5 hover:text-exp-ink ${focusRingClass}`}
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isFiltering && displayedUnits.length === 0 ? (
        <div
          data-testid={`${idPrefix}-filter-empty`}
          className="px-2 py-6 text-center"
        >
          <p className="text-[13px] text-exp-muted">
            {isZh
              ? `未找到“${trimmedFilterQuery}”相关内容`
              : `No matches for “${trimmedFilterQuery}”`}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterQuery("");
              filterInputRef.current?.focus();
            }}
            className={`mt-2.5 inline-flex h-8 items-center rounded-lg border border-exp-line-strong px-3 text-[13px] font-medium text-exp-ink transition-colors duration-150 ease-exp hover:bg-exp-ink/5 ${focusRingClass}`}
          >
            {isZh ? "清除筛选" : "Clear filter"}
          </button>
        </div>
      ) : (
        <ul ref={treeListRef} onKeyDown={handleTreeKeyDown} className="space-y-1.5">
          {displayedUnits.map(({ unit, unitSelfMatches, experiments }) => {
            const isUnitExpanded = isFiltering || expandedUnitId === unit.id;
            const unitBtnId = `${idPrefix}-unit-btn-${unit.id}`;
            const unitPanelId = `${idPrefix}-unit-${unit.id}`;
            const unitTitle =
              unit.title[isZh ? "zh-CN" : "en-US"] ||
              unit.title["zh-CN"] ||
              unit.title["en-US"] ||
              "";
            const unitProgress = progress
              ? summarizeUnitProgress(unit, progress.statuses)
              : null;
            const isUnitCompleted = Boolean(
              unitProgress && unitProgress.total > 0 && unitProgress.completed === unitProgress.total,
            );

            return (
              <li key={unit.id}>
                <button
                  id={unitBtnId}
                  type="button"
                  data-tree-item="unit"
                  data-unit-id={unit.id}
                  onClick={() => toggleUnit(unit.id)}
                  aria-expanded={isUnitExpanded}
                  aria-controls={unitPanelId}
                  className={`${rowBaseClass} min-h-9 py-2 text-sm font-semibold text-exp-level-1 ${
                    isUnitExpanded
                      ? "bg-exp-level-1/8 hover:bg-exp-level-1/12"
                      : "hover:bg-exp-level-1/8"
                  }`}
                >
                  <ChevronRight
                    aria-hidden="true"
                    className={`${chevronMotionClass} text-exp-level-1/85 ${isUnitExpanded ? "rotate-90" : ""}`}
                  />
                  <span className="min-w-0 flex-1 line-clamp-2 break-words leading-5" title={unitTitle}>
                    {unitTitle}
                  </span>
                  {isUnitCompleted && unitProgress ? (
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold tabular-nums text-exp-success">
                      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-exp-success" />
                      {unitProgress.completed}/{unitProgress.total}
                    </span>
                  ) : (
                    <span className={countClass}>
                      {unitProgress
                        ? `${unitProgress.completed}/${unitProgress.total}`
                        : listUnitExperiments(unit).length}
                    </span>
                  )}
                </button>

                {unitProgress && isUnitExpanded ? (
                  <div
                    data-testid={`${idPrefix}-unit-progress-${unit.id}`}
                    className="mx-2 mt-1 mb-1.5 flex items-center gap-2"
                  >
                    <div
                      role="progressbar"
                      aria-label={
                        isZh
                          ? `${unitTitle}完成进度`
                          : `${unitTitle} completion progress`
                      }
                      aria-valuemin={0}
                      aria-valuemax={unitProgress.total}
                      aria-valuenow={unitProgress.completed}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-exp-ink/12 ring-1 ring-inset ring-exp-line-strong"
                    >
                      <div
                        className="h-full rounded-full bg-exp-success transition-[width] duration-300 ease-exp"
                        style={{ width: `${unitProgress.percent}%` }}
                      />
                    </div>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-exp-muted">
                      {unitProgress.percent}%
                    </span>
                    <span className="sr-only">
                      {isZh
                        ? `${unitProgress.completed} / ${unitProgress.total} 已完成`
                        : `${unitProgress.completed} / ${unitProgress.total} completed`}
                    </span>
                  </div>
                ) : null}

                <div className="exp-tree-collapse" data-open={isUnitExpanded ? "true" : "false"}>
                  <div className="exp-tree-collapse-inner">
                    <ul
                      id={unitPanelId}
                      hidden={!isUnitExpanded}
                      className={`exp-tree-panel ${unitListClass} py-0.5 mb-2`}
                    >
                      {experiments.length === 0 ? (
                        <li className={noteClass}>
                          {emptyUnitLabel}
                        </li>
                      ) : (
                        experiments.map((experiment) =>
                          renderExperiment(experiment, unitBtnId, unitSelfMatches),
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
