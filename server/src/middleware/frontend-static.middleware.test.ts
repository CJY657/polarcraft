import express from 'express';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { frontendStatic } from './frontend-static.middleware.js';

it('only serves fingerprinted Vite assets as immutable', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'frontend-cache-'));
  const app = express();
  app.use(frontendStatic(dir));
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Missing test port');
    const files = {
      'assets/main-Cq37_sYd.js': true,
      'assets/pdf.worker.min-A2-b5BNn.mjs': true,
      'assets/main-12345678.css': true,
      'assets/KaTeX_Main-Regular-ABCD1234.woff2': true,
      'assets/main.js': false,
      'index.html': false,
      'images/polariscope-navbar-logo.webp': false,
      'optics-book/assets/main-12345678.js': false,
    };
    for (const [file, immutable] of Object.entries(files)) {
      const target = path.join(dir, file);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, 'test');
      const response = await fetch(`http://127.0.0.1:${address.port}/${file}`, { method: 'HEAD' });
      expect(response.status).toBe(200);
      expect(response.headers.get('etag')).toBeTruthy();
      expect(response.headers.get('cache-control')).toBe(
        immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'
      );
    }
  } finally {
    server.close();
    await rm(dir, { recursive: true, force: true });
  }
});
