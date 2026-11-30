/**
 * Learning Progress Controller
 * 实验与前沿应用学习进度控制器
 */

import type { Request, Response } from 'express';
import { LearningProgressModel } from '../models/learning-progress.model.js';
import type {
  LearningContentKind,
  PersistedProgressStatus,
} from '../types/learning-progress.types.js';
import { logger } from '../utils/logger.js';

export class LearningProgressController {
  /**
   * GET /api/learning-progress
   * 获取当前登录用户的实验与前沿应用学习进度快照
   */
  static async getMyProgress(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.sub;
      const snapshot = await LearningProgressModel.getByUserId(userId);
      res.success(snapshot);
    } catch (error) {
      logger.error('Get learning progress error:', error);
      res.error('获取学习进度失败，请稍后再试', 'SERVER_ERROR', 500);
    }
  }

  /**
   * POST /api/learning-progress/visits
   * 记录实验或前沿应用访问进度（已完成的条目保持 completed 状态）
   */
  static async recordVisit(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.sub;
      const { experimentId, unitId, titleZh, titleEn, contentKind } = req.body as {
        experimentId: string;
        unitId?: string;
        titleZh?: string;
        titleEn?: string;
        contentKind?: LearningContentKind;
      };

      const snapshot = await LearningProgressModel.recordVisit(userId, {
        experimentId,
        unitId,
        titleZh,
        titleEn,
        contentKind,
      });

      res.success(snapshot, '学习进度已更新');
    } catch (error) {
      logger.error('Record learning visit error:', error);
      res.error('记录学习进度失败，请稍后再试', 'SERVER_ERROR', 500);
    }
  }

  /**
   * PUT /api/learning-progress/items/:experimentId
   * 更新单个实验或前沿应用的完成状态（in_progress / completed）
   */
  static async updateItemStatus(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.sub;
      const { experimentId } = req.params;
      const { status, unitId, titleZh, titleEn, contentKind } = req.body as {
        status: PersistedProgressStatus;
        unitId?: string;
        titleZh?: string;
        titleEn?: string;
        contentKind?: LearningContentKind;
      };

      const snapshot = await LearningProgressModel.updateStatus(userId, {
        experimentId,
        status,
        unitId,
        titleZh,
        titleEn,
        contentKind,
      });

      res.success(snapshot, '学习完成状态已更新');
    } catch (error) {
      logger.error('Update learning progress status error:', error);
      res.error('更新学习进度失败，请稍后再试', 'SERVER_ERROR', 500);
    }
  }
}
