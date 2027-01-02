/**
 * File Upload Middleware
 * 文件上传中间件
 */

import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { NextFunction, Request, Response } from 'express';
import { generateId } from '../utils/crypto.util.js';
import { uploadConfig, FileCategory } from '../config/upload.config.js';
import { logger } from '../utils/logger.js';

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${Number(value.toFixed(value >= 10 || exponent === 0 ? 0 : 1))} ${units[exponent]}`;
}

// Ensure upload directory exists
// 确保上传目录存在
function ensureUploadDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    logger.info(`Created upload directory: ${dir}`);
  }
}

// Storage configuration
// 存储配置
interface UploadMiddlewareOptions {
  storageScope?: string;
  maxFileSize?: number;
  maxFields?: number;
  maxFieldSize?: number;
  maxFiles?: number;
  maxParts?: number;
  allowedMimeTypes?: readonly string[];
  allowedExtensions?: readonly string[];
  mimeExtensionPairs?: Readonly<Record<string, readonly string[]>>;
  requireMimeAndExtension?: boolean;
}

const createStorage = (category: FileCategory, storageScope?: string) => {
  return multer.diskStorage({
    destination: (req: Request, file: Express.Multer.File, cb) => {
      // Include unit ID in path if provided
      // 如果提供了 unit ID，则包含在路径中
      const unitId = storageScope || (req.body.unitId as string) || 'general';
      const uploadPath = path.join(uploadConfig.uploadDir, unitId, category);
      ensureUploadDir(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req: Request, file: Express.Multer.File, cb) => {
      // Generate unique filename with original extension
      // 生成带有原始扩展名的唯一文件名
      const ext = path.extname(file.originalname).toLowerCase() ||
                     uploadConfig.allowedExtensions[category]?.[0] || '';
      const uniqueName = `${generateId()}${ext}`;
      cb(null, uniqueName);
    },
  });
};

// File filter for validation
// 文件过滤器用于验证
const createFileFilter = (category: FileCategory, options: UploadMiddlewareOptions) => {
  return (
    req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ): void => {
    const allowedMimes = options.allowedMimeTypes ?? uploadConfig.allowedMimeTypes[category];
    const allowedExts = options.allowedExtensions ?? uploadConfig.allowedExtensions[category];

    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype;

    const allowedExtensionsForMime = options.mimeExtensionPairs?.[mime];
    // The stored file keeps the client's extension and static serving derives
    // Content-Type from it, so a non-empty extension must always be allowed;
    // otherwise "x.html" sent as image/png is served as same-origin HTML.
    const isAllowed = options.mimeExtensionPairs
      ? Boolean(allowedExtensionsForMime?.includes(ext))
      : options.requireMimeAndExtension
        ? allowedMimes.includes(mime) && allowedExts.includes(ext)
        : ext
          ? allowedExts.includes(ext)
          : allowedMimes.includes(mime);

    if (isAllowed) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed extensions: ${allowedExts.join(', ')}`));
    }
  };
};

// Create multer instance for each category
// 为每个类别创建 multer 实例
export const createUploadMiddleware = (
  category: FileCategory,
  options: UploadMiddlewareOptions = {},
) => {
  const maxSize =
    options.maxFileSize
    ?? uploadConfig.maxFileSize[category]
    ?? uploadConfig.maxFileSize.default;

  return multer({
    storage: createStorage(category, options.storageScope),
    fileFilter: createFileFilter(category, options),
    defParamCharset: 'utf8',
    limits: {
      fileSize: maxSize,
      ...(options.maxFields === undefined ? {} : { fields: options.maxFields }),
      ...(options.maxFieldSize === undefined ? {} : { fieldSize: options.maxFieldSize }),
      ...(options.maxFiles === undefined ? {} : { files: options.maxFiles }),
      ...(options.maxParts === undefined ? {} : { parts: options.maxParts }),
    },
  });
};

const IMAGE_EXTENSIONS: readonly string[] = uploadConfig.allowedExtensions.image;

export function hasImageSignature(bytes: Uint8Array): boolean {
  const ascii = (start: number, end: number) => Buffer.from(bytes.subarray(start, end)).toString('ascii');
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.length >= 8
    && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
  const isGif = bytes.length >= 6 && (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a');
  const isWebp = bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP';
  return isJpeg || isPng || isGif || isWebp;
}

/**
 * Reject an uploaded file stored under an image extension whose bytes are not
 * a real JPEG/PNG/GIF/WebP, deleting it before the response is sent.
 * 校验以图片扩展名保存的上传文件内容确实是图片，否则删除并返回 400。
 */
export async function validateUploadedImageContent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const file = req.file;
  if (!file || !IMAGE_EXTENSIONS.includes(path.extname(file.filename || file.path).toLowerCase())) {
    next();
    return;
  }

  try {
    const signature = Buffer.alloc(12);
    const handle = await fs.promises.open(file.path, 'r');
    let bytesRead = 0;
    try {
      ({ bytesRead } = await handle.read(signature, 0, signature.length, 0));
    } finally {
      await handle.close();
    }

    if (hasImageSignature(signature.subarray(0, bytesRead))) {
      next();
      return;
    }

    await fs.promises.rm(file.path, { force: true });
    req.file = undefined;
    logger.warn('Upload rejected: image content does not match an image format', {
      user: req.user?.username,
      ip: req.ip,
      originalName: file.originalname,
      mimeType: file.mimetype,
    });
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_IMAGE_CONTENT', message: '图片内容与文件格式不匹配' },
    });
  } catch (error) {
    next(error);
  }
}

// Error handling wrapper
// 错误处理包装器
export const handleUploadError = (err: Error, req: Request, res: Response, next: NextFunction) => {
  const durationMs =
    typeof res?.locals?.uploadStartedAt === 'number'
      ? Date.now() - res.locals.uploadStartedAt
      : undefined;
  const logContext = {
    category: req.params.category,
    unitId: typeof req.body?.unitId === 'string' ? req.body.unitId : undefined,
    user: req.user?.username,
    ip: req.ip,
    cfRay: req.headers['cf-ray'],
    contentLength: req.headers['content-length'],
    durationMs,
  };

  if (err instanceof multer.MulterError) {
    logger.warn(`Upload rejected by multer: ${err.code}`, logContext);
    if (err.code === 'LIMIT_FILE_SIZE') {
      const category = req.params.category as FileCategory;
      const limit =
        res?.locals?.uploadMaxFileSize
        || uploadConfig.maxFileSize[category]
        || uploadConfig.maxFileSize.default;
      return res.status(400).json({
        success: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: `文件大小超出限制，当前类别最大允许 ${formatFileSize(limit)}`,
        },
      });
    }
    return res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_ERROR', message: `上传错误: ${err.message}` },
    });
  }

  if (err) {
    logger.error('Upload request failed', {
      ...logContext,
      error: err.message,
    });
    return res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_ERROR', message: err.message },
    });
  }

  return next();
};
