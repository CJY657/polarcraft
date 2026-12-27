/**
 * Unit Controller
 * 单元控制器
 *
 * Handles unit system HTTP requests
 * 处理单元系统的 HTTP 请求
 */

import { Request, Response } from "express";
import { UnitModel } from "../models/unit.model.js";
import { CourseModel } from "../models/course.model.js";
import { asyncHandler } from "../middleware/error.middleware.js";
import { ManagedUploadCleanupService } from "../services/managed-upload-cleanup.service.js";
import { logger } from "../utils/logger.js";
import type {
  UnitRow,
  UnitMainSlideRow,
  CreateUnitInput,
  UpdateUnitInput,
  UpsertUnitMainSlideInput,
  ExperimentCategory,
  ExperimentCategoryInput,
} from "../types/unit.types.js";
import type {
  CourseRow,
  MediaRow,
  KnowledgeTag,
} from "../types/course.types.js";

// ============================================================
// Helper Functions / 辅助函数
// ============================================================

const DEFAULT_KNOWLEDGE_TAG: KnowledgeTag = "foundation";
const KNOWLEDGE_TAGS = new Set<KnowledgeTag>([
  "foundation",
  "optical_device",
  "student_ppt",
  "student_poster",
  "student_project",
]);

function normalizeKnowledgeTag(
  value: unknown,
  fallback: KnowledgeTag = DEFAULT_KNOWLEDGE_TAG
): KnowledgeTag {
  return typeof value === "string" && KNOWLEDGE_TAGS.has(value as KnowledgeTag)
    ? (value as KnowledgeTag)
    : fallback;
}

function transformExperimentCategory(category: ExperimentCategory) {
  return {
    id: category.id,
    name: {
      "zh-CN": category.name_zh,
      "en-US": category.name_en || undefined,
    },
  };
}

/** 校验分类输入：中文名必填，英文名可选 */
function parseExperimentCategoryInput(body: unknown): ExperimentCategoryInput | null {
  const record = (body ?? {}) as Record<string, unknown>;
  const nameZh = typeof record.name_zh === "string" ? record.name_zh.trim() : "";
  if (!nameZh) {
    return null;
  }
  const nameEn = typeof record.name_en === "string" ? record.name_en.trim() : "";
  return { name_zh: nameZh, name_en: nameEn || undefined };
}

/**
 * Transform unit row to API response format
 */
function transformUnitRow(row: UnitRow) {
  return {
    id: row.id,
    title: {
      "zh-CN": row.title_zh,
      "en-US": row.title_en || undefined,
    },
    description: {
      "zh-CN": row.description_zh || undefined,
      "en-US": row.description_en || undefined,
    },
    coverImage: row.cover_image || undefined,
    color: row.color,
    sortOrder: row.sort_order,
    experimentCategories: (row.experiment_categories ?? []).map(transformExperimentCategory),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Transform unit main slide row to API response format
 */
function transformUnitMainSlideRow(row: UnitMainSlideRow) {
  return {
    id: row.id,
    url: row.url,
    title: {
      "zh-CN": row.title_zh || undefined,
      "en-US": row.title_en || undefined,
    },
  };
}

/**
 * Transform course row to API response format (for unit courses)
 */
function transformCourseRowSimple(row: CourseRow) {
  const knowledgeTag = normalizeKnowledgeTag(row.knowledge_tag);

  return {
    id: row.id,
    title: {
      "zh-CN": row.title_zh,
      "en-US": row.title_en || undefined,
    },
    description: {
      "zh-CN": row.description_zh || undefined,
      "en-US": row.description_en || undefined,
    },
    coverImage: row.cover_image || undefined,
    color: row.color,
    knowledgeTag,
    // 分类只对经典实验有效；其它模块或失效引用一律视为未分类
    experimentCategoryId:
      knowledgeTag === "foundation" ? row.experiment_category_id ?? null : null,
    sortOrder: row.sort_order,
  };
}

function resolveCourseThumbnail(row: CourseRow, media: MediaRow[]) {
  if (row.cover_image) {
    return row.cover_image;
  }

  return media.find((item) => item.type === "image" && item.url)?.url;
}

async function buildUnitCourseSummary(course: CourseRow) {
  const [mainSlide, media] = await Promise.all([
    CourseModel.getMainSlide(course.id),
    CourseModel.getMediaByCourse(course.id),
  ]);

  return {
    ...transformCourseRowSimple(course),
    thumbnailImage: resolveCourseThumbnail(course, media),
    mainSlide: mainSlide
      ? {
          id: mainSlide.id,
          url: mainSlide.url,
          title: {
            "zh-CN": mainSlide.title_zh || undefined,
            "en-US": mainSlide.title_en || undefined,
          },
          knowledgeTag: normalizeKnowledgeTag(
            mainSlide.knowledge_tag,
            normalizeKnowledgeTag(course.knowledge_tag)
          ),
        }
      : undefined,
    mediaCount: media.length,
  };
}

export class UnitController {
  // ============================================================
  // Public API / 公开接口
  // ============================================================

  /**
   * Get lightweight public directory of units and courses
   * 获取轻量公开单元与课程目录
   */
  static getPublicDirectory = asyncHandler(async (_req: Request, res: Response) => {
    const { units, courses } = await UnitModel.getPublicDirectoryRows();
    const label = (row: Pick<UnitRow, "id" | "title_zh" | "title_en" | "color">) => ({
      id: row.id,
      title: { "zh-CN": row.title_zh, "en-US": row.title_en || undefined },
      color: row.color,
    });
    const coursesByUnit = new Map<string, typeof courses>();
    for (const unit of units) coursesByUnit.set(unit.id, []);
    for (const course of courses) coursesByUnit.get(course.unit_id)?.push(course);

    res.success(units.map((unit) => ({
      ...label(unit),
      courses: (coursesByUnit.get(unit.id) ?? []).map((course) => ({
        ...label(course),
        knowledgeTag: normalizeKnowledgeTag(course.knowledge_tag),
      })),
    })));
  });

  /**
   * Get all public units
   * 获取所有公开单元
   */
  static getPublicUnits = asyncHandler(async (req: Request, res: Response) => {
    const units = await UnitModel.getAllUnits();

    // Get main slides for each unit
    const unitsWithData = await Promise.all(
      units.map(async (unit) => {
        const mainSlide = await UnitModel.getMainSlide(unit.id);
        const courses = await UnitModel.getCoursesByUnit(unit.id);

        return {
          ...transformUnitRow(unit),
          mainSlide: mainSlide ? transformUnitMainSlideRow(mainSlide) : undefined,
          courseCount: courses.length,
        };
      })
    );

    res.success(unitsWithData);
  });

  /**
   * Get public unit by ID
   * 获取单个公开单元
   */
  static getPublicUnit = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const mainSlide = await UnitModel.getMainSlide(id);
    const courses = await UnitModel.getCoursesByUnit(id);

    res.success({
      ...transformUnitRow(unit),
      mainSlide: mainSlide ? transformUnitMainSlideRow(mainSlide) : undefined,
      courses: courses.map(transformCourseRowSimple),
    });
  });

  /**
   * Get public unit main slide
   * 获取公开单元主课件
   */
  static getPublicMainSlide = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const mainSlide = await UnitModel.getMainSlide(id);
    if (!mainSlide) {
      return res.success(null);
    }

    res.success(transformUnitMainSlideRow(mainSlide));
  });

  /**
   * Get public unit courses
   * 获取公开单元课程列表
   */
  static getPublicUnitCourses = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const courses = await UnitModel.getCoursesByUnit(id);

    // Get additional data for each course
    const coursesWithData = await Promise.all(courses.map(buildUnitCourseSummary));

    res.success(coursesWithData);
  });

  // ============================================================
  // Admin API / 管理接口
  // ============================================================

  /**
   * Get all units (admin)
   * 获取所有单元（管理）
   */
  static getAllUnits = asyncHandler(async (req: Request, res: Response) => {
    const units = await UnitModel.getAllUnits();

    // Get main slides and course counts for each unit
    const unitsWithData = await Promise.all(
      units.map(async (unit) => {
        const mainSlide = await UnitModel.getMainSlide(unit.id);
        const courses = await UnitModel.getCoursesByUnit(unit.id);

        return {
          ...transformUnitRow(unit),
          mainSlide: mainSlide ? transformUnitMainSlideRow(mainSlide) : undefined,
          courseCount: courses.length,
        };
      })
    );

    res.success(unitsWithData);
  });

  /**
   * Get unit by ID (admin)
   * 获取单个单元（管理）
   */
  static getUnit = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const mainSlide = await UnitModel.getMainSlide(id);
    const courses = await UnitModel.getCoursesByUnit(id);

    const coursesWithData = await Promise.all(courses.map(buildUnitCourseSummary));

    res.success({
      ...transformUnitRow(unit),
      mainSlide: mainSlide ? transformUnitMainSlideRow(mainSlide) : undefined,
      courses: coursesWithData,
    });
  });

  /**
   * Create unit
   * 创建单元
   */
  static createUnit = asyncHandler(async (req: Request, res: Response) => {
    const data: CreateUnitInput = req.body;

    if (!data.title_zh) {
      return res.error("缺少单元标题", "VALIDATION_ERROR", 400);
    }

    const unitId = await UnitModel.createUnit(data);
    const unit = await UnitModel.getUnitById(unitId);

    logger.info(`Unit created by ${req.user!.username}: ${unitId}`);
    res.success(transformUnitRow(unit!), "单元创建成功", 201);
  });

  /**
   * Update unit
   * 更新单元
   */
  static updateUnit = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data: UpdateUnitInput = req.body;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    await UnitModel.updateUnit(id, data);
    await ManagedUploadCleanupService.cleanupUrls([unit.cover_image], {
      reason: `unit.update:${id}`,
    });
    const updatedUnit = await UnitModel.getUnitById(id);

    logger.info(`Unit updated by ${req.user!.username}: ${id}`);
    res.success(transformUnitRow(updatedUnit!));
  });

  /**
   * Delete unit
   * 删除单元
   */
  static deleteUnit = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const cleanupUrls = await ManagedUploadCleanupService.collectUnitResourceUrls(id);
    await UnitModel.deleteUnit(id);
    await ManagedUploadCleanupService.cleanupUrls(cleanupUrls, {
      reason: `unit.delete:${id}`,
    });

    logger.info(`Unit deleted by ${req.user!.username}: ${id}`);
    res.success(null, "单元删除成功");
  });

  /**
   * Reorder units
   * 重新排序单元
   */
  static reorderUnits = asyncHandler(async (req: Request, res: Response) => {
    const { unitIds } = req.body;

    if (!Array.isArray(unitIds)) {
      return res.error("无效的排序数据", "VALIDATION_ERROR", 400);
    }

    await UnitModel.reorderUnits(unitIds);

    logger.info(`Units reordered by ${req.user!.username}`);
    res.success(null, "排序更新成功");
  });

  // ============================================================
  // Main Slide / 主课件
  // ============================================================

  /**
   * Get main slide
   * 获取主课件
   */
  static getMainSlide = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const mainSlide = await UnitModel.getMainSlide(id);
    if (!mainSlide) {
      return res.success(null);
    }

    res.success(transformUnitMainSlideRow(mainSlide));
  });

  /**
   * Upsert main slide
   * 创建或更新主课件
   */
  static upsertMainSlide = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data: UpsertUnitMainSlideInput = req.body;

    if (!data.url) {
      return res.error("缺少 PDF URL", "VALIDATION_ERROR", 400);
    }

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const existingMainSlide = await UnitModel.getMainSlide(id);
    await UnitModel.upsertMainSlide(id, data);
    await ManagedUploadCleanupService.cleanupUrls([existingMainSlide?.url], {
      reason: `unit.main-slide.upsert:${id}`,
    });
    const mainSlide = await UnitModel.getMainSlide(id);

    logger.info(`Unit main slide upserted by ${req.user!.username} for unit: ${id}`);
    res.success(transformUnitMainSlideRow(mainSlide!));
  });

  /**
   * Delete main slide
   * 删除主课件
   */
  static deleteMainSlide = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const existingMainSlide = await UnitModel.getMainSlide(id);
    await UnitModel.deleteMainSlide(id);
    await ManagedUploadCleanupService.cleanupUrls([existingMainSlide?.url], {
      reason: `unit.main-slide.delete:${id}`,
    });

    logger.info(`Unit main slide deleted by ${req.user!.username} for unit: ${id}`);
    res.success(null, "主课件删除成功");
  });

  // ============================================================
  // Experiment Categories / 经典实验子分类
  // ============================================================

  static createExperimentCategory = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const input = parseExperimentCategoryInput(req.body);
    if (!input) {
      return res.error("缺少分类名称", "VALIDATION_ERROR", 400);
    }

    const category = await UnitModel.createExperimentCategory(id, input);
    if (!category) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    logger.info(`Experiment category created by ${req.user!.username}: ${id}/${category.id}`);
    res.success(transformExperimentCategory(category), "分类创建成功", 201);
  });

  static updateExperimentCategory = asyncHandler(async (req: Request, res: Response) => {
    const { id, categoryId } = req.params;
    const input = parseExperimentCategoryInput(req.body);
    if (!input) {
      return res.error("缺少分类名称", "VALIDATION_ERROR", 400);
    }

    const category = await UnitModel.updateExperimentCategory(id, categoryId, input);
    if (!category) {
      return res.error("分类不存在", "NOT_FOUND", 404);
    }

    logger.info(`Experiment category updated by ${req.user!.username}: ${id}/${categoryId}`);
    res.success(transformExperimentCategory(category));
  });

  static deleteExperimentCategory = asyncHandler(async (req: Request, res: Response) => {
    const { id, categoryId } = req.params;

    const deleted = await UnitModel.deleteExperimentCategory(id, categoryId);
    if (!deleted) {
      return res.error("分类不存在", "NOT_FOUND", 404);
    }

    logger.info(`Experiment category deleted by ${req.user!.username}: ${id}/${categoryId}`);
    res.success(null, "分类删除成功");
  });

  static reorderExperimentCategories = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { categoryIds } = req.body;

    if (!Array.isArray(categoryIds) || categoryIds.some((item) => typeof item !== "string")) {
      return res.error("无效的排序数据", "VALIDATION_ERROR", 400);
    }

    const categories = await UnitModel.reorderExperimentCategories(id, categoryIds);
    if (!categories) {
      return res.error("排序数据与现有分类不匹配", "VALIDATION_ERROR", 400);
    }

    logger.info(`Experiment categories reordered by ${req.user!.username}: ${id}`);
    res.success(categories.map(transformExperimentCategory), "排序更新成功");
  });

  // ============================================================
  // Courses / 关联课程
  // ============================================================

  /**
   * Get unit courses (admin)
   * 获取单元课程列表（管理）
   */
  static getUnitCourses = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const unit = await UnitModel.getUnitById(id);
    if (!unit) {
      return res.error("单元不存在", "NOT_FOUND", 404);
    }

    const courses = await UnitModel.getCoursesByUnit(id);

    // Get additional data for each course
    const coursesWithData = await Promise.all(
      courses.map(async (course) => {
        const [mainSlide, media, hyperlinks] = await Promise.all([
          CourseModel.getMainSlide(course.id),
          CourseModel.getMediaByCourse(course.id),
          CourseModel.getHyperlinksByCourse(course.id),
        ]);

        return {
          ...transformCourseRowSimple(course),
          mainSlide: mainSlide
            ? {
                id: mainSlide.id,
                url: mainSlide.url,
                title: {
                  "zh-CN": mainSlide.title_zh || undefined,
                  "en-US": mainSlide.title_en || undefined,
                },
                knowledgeTag: normalizeKnowledgeTag(
                  mainSlide.knowledge_tag,
                  normalizeKnowledgeTag(course.knowledge_tag)
                ),
              }
            : undefined,
          mediaCount: media.length,
          hyperlinkCount: hyperlinks.length,
        };
      })
    );

    res.success(coursesWithData);
  });
}
