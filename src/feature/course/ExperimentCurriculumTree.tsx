/**
 * ExperimentCurriculumTree - 实验目录层级导航
 *
 * 固定层级：单元 → 实验 → (子分类) → 文件
 * 子分类只在经典实验模块里出现；未分类文件直接挂在实验下。
 * 使用嵌套列表 + 展开按钮（aria-expanded / aria-controls），而不是自定义 tree 控件，
 * 以便键盘与读屏行为保持原生语义。
 */

import { useCallback, useEffect, useState } from "react";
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
  theme: "dark" | "light";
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

  const focusRingClass =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-ink";
  const rowBaseClass = `relative flex w-full items-center gap-2 rounded-lg px-2 text-left transition-colors duration-150 ease-exp ${focusRingClass}`;
  const nestedRowClass = `${rowBaseClass} min-h-8 py-1.5`;
  const iconClass = "h-4 w-4 shrink-0 text-exp-muted";
  const chevronClass = `${iconClass} transition-transform duration-150 ease-exp`;
  const chevronMotionClass = "h-4 w-4 shrink-0 transition-transform duration-150 ease-exp";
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
  const activeRowClass = `bg-exp-raised font-semibold text-exp-ink ${activeMarkerClass}`;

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

  const uncategorizedFiles = activeExperimentFiles.filter((file) =>
    !file.experimentCategoryId || !categoryIds.has(file.experimentCategoryId));
  const filesByCategory = new Map<ExperimentFile['experimentCategoryId'], ExperimentFile[]>(
    visibleCategories.map((category) => [category.id, []]));
  if (filesByCategory.size) {
    for (const file of activeExperimentFiles) {
      filesByCategory.get(file.experimentCategoryId)?.push(file);
    }
  }
  const isActiveFileId = (fileId: string) =>
    fileId === activePresentationFileId || fileId === activeExperimentalDataFileId;

  const totalExperimentCount = countExperiments(units);
  const totalCompletedCount = progress
    ? units.reduce((sum, unit) => sum + summarizeUnitProgress(unit, progress.statuses).completed, 0)
    : 0;

  const renderFile = (file: ExperimentFile) => {
    const isActiveFile = isActiveFileId(file.id);
    const FileIcon =
      file.type === "video" ? Play : file.type === "image" ? ImageIcon : file.type === "html" ? Globe : FileText;
    const fileLabel =
      file.title[isZh ? "zh-CN" : "en-US"] || file.title["zh-CN"] || file.title["en-US"] || "";

    return (
      <li key={file.id}>
        <button
          type="button"
          onClick={() => {
            onSelectFile(file);
            onAfterSelect?.();
          }}
          aria-current={isActiveFile ? "true" : undefined}
          className={`${nestedRowClass} text-[13px] ${isActiveFile ? activeRowClass : restingRowClass}`}
        >
          <FileIcon
            aria-hidden="true"
            className={iconClass}
          />
          <span className="min-w-0 flex-1 truncate" title={fileLabel}>
            {fileLabel}
          </span>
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

    return (
      <span
        data-testid={`${idPrefix}-status-${experimentId}`}
        data-status={status}
        title={statusLabel}
        className="inline-flex shrink-0 items-center"
      >
        {status === "completed" ? (
          <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-exp-success" />
        ) : status === "in_progress" ? (
          <CircleDot aria-hidden="true" className="h-4 w-4 text-exp-level-2" />
        ) : (
          <Circle aria-hidden="true" className="h-3.5 w-3.5 text-exp-muted/45" />
        )}
        <span className="sr-only"> · {statusLabel}</span>
      </span>
    );
  };

  const renderExperiment = (experiment: ExperimentSummary) => {
    const isActiveExperiment = experiment.id === activeExperimentId;
    const isExpanded = isActiveExperiment && isActiveExperimentExpanded;
    const experimentPanelId = `${idPrefix}-experiment-${experiment.id}`;
    const experimentLabel =
      experiment.title[isZh ? "zh-CN" : "en-US"] ||
      experiment.title["zh-CN"] ||
      experiment.title["en-US"] ||
      "";

    return (
      <li key={experiment.id}>
        <button
          type="button"
          onClick={() => {
            if (isActiveExperiment) {
              setIsActiveExperimentExpanded((current) => !current);
              return;
            }

            onSelectExperiment(experiment.id);
            onAfterSelect?.();
          }}
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? experimentPanelId : undefined}
          aria-current={isActiveExperiment ? "true" : undefined}
          className={`${nestedRowClass} text-sm text-exp-level-2 ${
            isActiveExperiment
              ? "bg-exp-level-2/10 font-semibold hover:bg-exp-level-2/15"
              : "font-medium hover:bg-exp-level-2/10"
          }`}
        >
          <ChevronRight
            aria-hidden="true"
            className={`${chevronMotionClass} text-exp-level-2/60 ${isExpanded ? "rotate-90" : ""}`}
          />
          <span className="min-w-0 flex-1 truncate" title={experimentLabel}>
            {experimentLabel}
          </span>
          {renderExperimentStatusMarker(experiment.id)}
        </button>

        {isExpanded ? (
          <ul
            id={experimentPanelId}
            className={experimentListClass}
          >
            {visibleCategories.map((category) => {
              const files = filesByCategory.get(category.id)!;
              const expanded = expandedCategories.ids.has(category.id);
              const panelId = `${idPrefix}-experiment-${experiment.id}-category-${category.id}`;
              const holdsActiveFile = category.id === presentationCategoryId || category.id === dataCategoryId;
              return (
                <li key={category.id}>
                  <button type="button" onClick={() => toggleCategory(category.id)}
                    aria-expanded={expanded} aria-controls={panelId}
                    className={`${nestedRowClass} text-[13px] ${holdsActiveFile ? "font-semibold text-exp-ink hover:bg-exp-ink/5" : restingRowClass}`}>
                    <ChevronRight aria-hidden="true" className={`${chevronClass} ${expanded ? "rotate-90" : ""}`} />
                    <span className="min-w-0 flex-1 break-words">{category.name[isZh ? 'zh-CN' : 'en-US'] || category.name['zh-CN'] || category.name['en-US']}</span>
                    <span className={countClass}>{files.length}</span>
                  </button>
                  <ul id={panelId} hidden={!expanded} className={nestedListClass}>
                    {files.length ? files.map(renderFile) : <li className={noteClass}>{emptyCategoryLabel}</li>}
                  </ul>
                </li>
              );
            })}
            {activeExperimentFiles.length === 0 && visibleCategories.length === 0 ? (
              <li className={noteClass}>
                {isZh ? "暂无资源" : "No resources"}
              </li>
            ) : (
              uncategorizedFiles.map(renderFile)
            )}
          </ul>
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
        </div>
        {progress ? (
          <div
            aria-hidden="true"
            className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-exp-muted"
          >
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-exp-success" />
              {isZh ? "已完成" : "Done"}
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleDot className="h-3 w-3 text-exp-level-2" />
              {isZh ? "进行中" : "Active"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Circle className="h-2.5 w-2.5 text-exp-muted/50" />
              {isZh ? "未开始" : "Unstarted"}
            </span>
          </div>
        ) : null}
      </div>

      <ul className="space-y-1.5">
        {units.map((unit) => {
          const isUnitExpanded = expandedUnitId === unit.id;
          const unitPanelId = `${idPrefix}-unit-${unit.id}`;
          const unitTitle =
            unit.title[isZh ? "zh-CN" : "en-US"] ||
            unit.title["zh-CN"] ||
            unit.title["en-US"] ||
            "";
          const unitProgress = progress
            ? summarizeUnitProgress(unit, progress.statuses)
            : null;

          return (
            <li key={unit.id}>
              <button
                type="button"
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
                  className={`${chevronMotionClass} text-exp-level-1/60 ${isUnitExpanded ? "rotate-90" : ""}`}
                />
                <span className="min-w-0 flex-1 truncate">
                  {unitTitle}
                </span>
                <span className={countClass}>
                  {unitProgress
                    ? `${unitProgress.completed}/${unitProgress.total}`
                    : listUnitExperiments(unit).length}
                </span>
              </button>

              {unitProgress ? (
                <div
                  data-testid={`${idPrefix}-unit-progress-${unit.id}`}
                  className="mx-2 mt-1 mb-1.5 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-exp-muted">
                    <span className="font-mono tabular-nums">
                      {isZh
                        ? `${unitProgress.completed} / ${unitProgress.total} 已完成`
                        : `${unitProgress.completed} / ${unitProgress.total} completed`}
                    </span>
                    <span className="font-mono tabular-nums">{unitProgress.percent}%</span>
                  </div>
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
                    className="h-1.5 w-full overflow-hidden rounded-full bg-exp-ink/8"
                  >
                    <div
                      className="h-full rounded-full bg-exp-success transition-[width] duration-300 ease-exp"
                      style={{ width: `${unitProgress.percent}%` }}
                    />
                  </div>
                </div>
              ) : null}

              <ul
                id={unitPanelId}
                hidden={!isUnitExpanded}
                className={`${unitListClass} mb-2`}
              >
                {unit.experiments.length === 0 ? (
                  <li className={noteClass}>
                    {emptyUnitLabel}
                  </li>
                ) : (
                  unit.experiments.map(renderExperiment)
                )}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
