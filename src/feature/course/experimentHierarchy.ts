/**
 * Experiment Hierarchy - 实验层级模型
 *
 * 前端视图模型：单元 → 实验 → 文件
 * 后端没有存储"文件夹"，这里根据现有媒体类型推导目录分组。
 */

import type { CourseData, MediaType } from "@/data/courses";
import {
  normalizeKnowledgeTag,
  type KnowledgeTag,
  type LabelI18n,
} from "@/lib/course.service";
import type { PublicUnitDirectoryUnit } from "@/lib/unit.service";

/** 层级中的实验条目（仅展示所需字段） */
export interface ExperimentSummary {
  id: string;
  unitId: string;
  title: LabelI18n;
  color?: string;
}

/** 层级中的单元条目 */
export interface HierarchyUnit {
  id: string;
  title: LabelI18n;
  color: string;
  /** 实验直接挂在单元下，分类归属于实验内的文件。 */
  experiments: ExperimentSummary[];
}

/** 单元内的全部条目，保持接口排序。 */
export function listUnitExperiments(unit: HierarchyUnit): ExperimentSummary[] {
  return unit.experiments;
}

/** 实验目录中的单个文件 */
export interface ExperimentFile {
  id: string;
  title: LabelI18n;
  type: MediaType;
  experimentCategoryId?: string | null;
  /** 没有 PPT 时使用主课件（PDF）兜底 */
  isMainSlide?: boolean;
}

/**
 * 推导实验下的课件材料：按现有顺序排列的 PPT；没有 PPT 时回退到主课件。
 * 视频、图片与补充 PDF 由 buildExperimentalDataFiles 归入实验数据分组。
 */
export function buildPresentationFiles(
  course: Pick<CourseData, "media" | "mainSlide"> | null | undefined,
): ExperimentFile[] {
  const presentationFiles = (course?.media ?? [])
    .filter((media) => media.type === "pptx")
    .map((media) => ({ id: media.id, title: media.title, type: media.type, experimentCategoryId: media.experimentCategoryId }));

  if (presentationFiles.length === 0 && course?.mainSlide) {
    return [
      {
        id: course.mainSlide.id,
        title: course.mainSlide.title,
        type: "pdf",
        isMainSlide: true,
        experimentCategoryId: course.mainSlide.experimentCategoryId,
      },
    ];
  }

  return presentationFiles;
}

/**
 * 推导实验数据：保留现有顺序中的视频、图片与补充 PDF。
 * PPT 与主课件继续由课件材料分组承载。
 */
export function buildExperimentalDataFiles(
  course: Pick<CourseData, "media"> | null | undefined,
): ExperimentFile[] {
  return (course?.media ?? [])
    .filter((media) => media.type !== "pptx")
    .map((media) => ({ id: media.id, title: media.title, type: media.type, experimentCategoryId: media.experimentCategoryId }));
}

/** 把公开单元与其课程摘要转换成指定内容分类的层级视图模型 */
export function toHierarchyUnits(
  entries: Array<{
    unit: Omit<PublicUnitDirectoryUnit, "courses">;
    courses: PublicUnitDirectoryUnit["courses"];
  }>,
  knowledgeTag: KnowledgeTag = "foundation",
): HierarchyUnit[] {
  return entries
    .map(({ unit, courses }) => {
      const experiments = courses
        .filter((course) => normalizeKnowledgeTag(course.knowledgeTag) === knowledgeTag)
        .map((course) => ({
          id: course.id,
          unitId: unit.id,
          title: course.title,
          color: course.color,
        }));

      return {
        id: unit.id,
        title: unit.title,
        color: unit.color,
        experiments,
      };
    })
    .filter((unit) => unit.experiments.length > 0);
}

/** 首个可用实验（用于 /experiments 无 ID 时的落位） */
export function findFirstExperimentId(units: HierarchyUnit[]): string | null {
  for (const unit of units) {
    const [firstExperiment] = listUnitExperiments(unit);
    if (firstExperiment) {
      return firstExperiment.id;
    }
  }

  return null;
}

/** 当前实验所属单元，用于展开激活路径 */
export function findUnitIdForExperiment(
  units: HierarchyUnit[],
  experimentId: string | null,
): string | null {
  if (!experimentId) {
    return null;
  }

  return (
    units.find((unit) =>
      listUnitExperiments(unit).some((experiment) => experiment.id === experimentId),
    )?.id ?? null
  );
}

/** 层级中的实验总数 */
export function countExperiments(units: HierarchyUnit[]): number {
  return units.reduce((total, unit) => total + listUnitExperiments(unit).length, 0);
}

export type CurriculumItemStatus = "not_started" | "in_progress" | "completed";

/** 按目录展示顺序拍平所有实验/应用条目 */
export function flattenHierarchyExperiments(units: HierarchyUnit[]): ExperimentSummary[] {
  return units.flatMap((unit) => listUnitExperiments(unit));
}

export interface AdjacentExperimentsResult {
  previous: ExperimentSummary | null;
  next: ExperimentSummary | null;
  currentIndex: number;
  total: number;
}

/** 计算当前条目在整个目录中的上一个与下一个条目（跨单元衔接） */
export function findAdjacentExperiments(
  units: HierarchyUnit[],
  activeExperimentId: string | null,
): AdjacentExperimentsResult {
  const flat = flattenHierarchyExperiments(units);
  const total = flat.length;
  if (!activeExperimentId || total === 0) {
    return { previous: null, next: null, currentIndex: -1, total };
  }

  const currentIndex = flat.findIndex((item) => item.id === activeExperimentId);
  if (currentIndex === -1) {
    return { previous: null, next: null, currentIndex: -1, total };
  }

  return {
    previous: currentIndex > 0 ? flat[currentIndex - 1] : null,
    next: currentIndex < total - 1 ? flat[currentIndex + 1] : null,
    currentIndex,
    total,
  };
}

export interface UnitProgressSummary {
  completed: number;
  inProgress: number;
  total: number;
  percent: number;
}

/** 汇总单个单元内的完成进度（x / y 已完成） */
export function summarizeUnitProgress(
  unit: HierarchyUnit,
  statuses: Record<string, CurriculumItemStatus>,
): UnitProgressSummary {
  const experiments = listUnitExperiments(unit);
  const total = experiments.length;
  if (total === 0) {
    return { completed: 0, inProgress: 0, total: 0, percent: 0 };
  }

  let completed = 0;
  let inProgress = 0;
  for (const experiment of experiments) {
    const status = statuses[experiment.id];
    if (status === "completed") {
      completed += 1;
    } else if (status === "in_progress") {
      inProgress += 1;
    }
  }

  return {
    completed,
    inProgress,
    total,
    percent: Math.round((completed / total) * 100),
  };
}
