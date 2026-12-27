import express from 'express';
import path from 'node:path';

// Vite emits content-hashed files directly under dist/assets. Copied public
// resources (including nested assets directories) can change at the same URL.
export function frontendStatic(distDir: string) {
  const assetsDir = path.resolve(distDir, 'assets');
  return express.static(distDir, {
    index: false,
    maxAge: '1h',
    etag: true,
    setHeaders(res, file) {
      if (path.dirname(file) === assetsDir && /-[\w-]{8}\.(?:m?js|css|woff2?|ttf)$/.test(file)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  });
}
