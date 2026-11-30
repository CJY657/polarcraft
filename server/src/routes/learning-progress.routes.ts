/**
 * Learning Progress Routes
 * 实验与前沿应用学习进度路由
 */

import { Router } from 'express';
import { body, param } from 'express-validator';
import { LearningProgressController } from '../controllers/learning-progress.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireUser } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validation.middleware.js';
import { isValidLearningProgressId } from '../models/learning-progress.model.js';

const router = Router();

const optionalMetadataValidations = [
  body('unitId')
    .optional({ values: 'null' })
    .isString()
    .withMessage('unitId 必须是字符串')
    .trim()
    .isLength({ max: 128 })
    .withMessage('unitId 长度不能超过 128 个字符'),
  body('titleZh')
    .optional({ values: 'null' })
    .isString()
    .withMessage('titleZh 必须是字符串')
    .trim()
    .isLength({ max: 200 })
    .withMessage('titleZh 长度不能超过 200 个字符'),
  body('titleEn')
    .optional({ values: 'null' })
    .isString()
    .withMessage('titleEn 必须是字符串')
    .trim()
    .isLength({ max: 200 })
    .withMessage('titleEn 长度不能超过 200 个字符'),
  body('contentKind')
    .optional({ values: 'null' })
    .isIn(['experiment', 'application'])
    .withMessage('contentKind 必须是 experiment 或 application'),
];

router.use(authenticate);

/**
 * @route   GET /api/learning-progress
 * @desc    Get current user's learning progress snapshot
 * @access  Logged-in users
 */
router.get('/', requireUser, LearningProgressController.getMyProgress);

/**
 * @route   POST /api/learning-progress/visits
 * @desc    Record an experiment or application visit
 * @access  Logged-in users
 */
router.post(
  '/visits',
  requireUser,
  validate(
    body('experimentId')
      .isString()
      .withMessage('experimentId 必须是字符串')
      .trim()
      .custom((value) => isValidLearningProgressId(value))
      .withMessage('无效的内容标识'),
    ...optionalMetadataValidations,
  ),
  LearningProgressController.recordVisit,
);

/**
 * @route   PUT /api/learning-progress/items/:experimentId
 * @desc    Update completion status of an experiment or application
 * @access  Logged-in users
 */
router.put(
  '/items/:experimentId',
  requireUser,
  validate(
    param('experimentId')
      .isString()
      .trim()
      .custom((value) => isValidLearningProgressId(value))
      .withMessage('无效的内容标识'),
    body('status')
      .isIn(['in_progress', 'completed'])
      .withMessage('status 必须是 in_progress 或 completed'),
    ...optionalMetadataValidations,
  ),
  LearningProgressController.updateItemStatus,
);

export default router;
