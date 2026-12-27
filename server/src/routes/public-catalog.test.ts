import { once } from 'node:events';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getCollection } from '../database/connection.js';
import { startMemoryDatabase, type MemoryDatabase } from '../test/memory-database.js';
import { setupResponseHelpers } from '../utils/response.util.js';
import courses from './course.routes.js';
import units from './unit.routes.js';

describe('Public catalog (MongoDB)', () => {
  let db: MemoryDatabase;
  const app = express();
  app.use((_req, res, next) => { setupResponseHelpers(res); next(); });
  app.use('/units', units);
  app.use('/courses', courses);
  let server: ReturnType<typeof app.listen>;
  let origin: string;

  beforeAll(async () => {
    db = await startMemoryDatabase();
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Missing test port');
    origin = `http://127.0.0.1:${address.port}`;
    const row = { color: '#123456', title_zh: '光', title_en: 'Light', sort_order: 1 };
    await getCollection('units').insertMany([
      { ...row, id: 'empty', created_at: new Date(1) },
      { ...row, id: 'lab', created_at: new Date(2), description_zh: 'Not in directory' },
    ]);
    await getCollection('courses').insertMany([
      { ...row, id: 'device', unit_id: 'lab', knowledge_tag: 'optical_device', created_at: new Date(2) },
      { ...row, id: 'legacy', unit_id: 'lab', created_at: new Date(1) },
      { ...row, id: 'other-unit', unit_id: 'lab', knowledge_tag: 'student_ppt', sort_order: 2 },
      { ...row, id: 'poster', unit_id: 'gallery-results', knowledge_tag: 'student_poster', created_at: new Date(2) },
      { ...row, id: 'project', unit_id: 'gallery-results', knowledge_tag: 'student_project', created_at: new Date(1) },
      { ...row, id: 'slides', unit_id: 'gallery-results', knowledge_tag: 'student_ppt', created_at: new Date(3) },
      { ...row, id: 'other-tag', unit_id: 'gallery-results', knowledge_tag: 'foundation' },
    ]);
    const image = { type: 'image', title_zh: '图片', url: '/photo.jpg', sort_order: 1 };
    await getCollection('course_media').insertMany([
      { ...image, id: 'second', course_id: 'poster', created_at: new Date(2) },
      { ...image, id: 'first', course_id: 'poster', created_at: new Date(1) },
      { ...image, id: 'other', course_id: 'project' },
    ]);
  }, 120_000);

  afterAll(async () => {
    server?.close();
    await db?.stop();
  });

  async function get<T = unknown>(path: string): Promise<T> {
    const response = await fetch(origin + path);
    expect(response.status).toBe(200);
    const body = await response.json() as { data: T };
    return body.data;
  }

  it('keeps unit and course ordering and legacy defaults without fetching full details', async () => {
    const directory = await get('/units/public/directory');
    const label = { color: '#123456', title: { 'zh-CN': '光', 'en-US': 'Light' } };
    expect(directory).toEqual([
      { ...label, id: 'lab', courses: [
        { ...label, id: 'legacy', knowledgeTag: 'foundation' },
        { ...label, id: 'device', knowledgeTag: 'optical_device' },
        { ...label, id: 'other-unit', knowledgeTag: 'student_ppt' },
      ] },
      { ...label, id: 'empty', courses: [] },
    ]);
    expect(await get('/units/public/lab')).toMatchObject({ description: { 'zh-CN': 'Not in directory' } });
  });

  it('filters gallery by unit AND tag, preserving media order and the unfiltered endpoint', async () => {
    const gallery: { id: string; media: { id: string }[] }[] = await get('/courses/public?scope=gallery-results');
    expect(gallery.map(c => c.id)).toEqual(['slides', 'poster', 'project']);
    expect(gallery.find(c => c.id === 'poster')?.media.map(m => m.id)).toEqual(['first', 'second']);
    expect(gallery.find(c => c.id === 'project')?.media.map(m => m.id)).toEqual(['other']);
    expect(gallery.find(c => c.id === 'slides')?.media).toEqual([]);
    expect(await get('/courses/public')).toHaveLength(7);
  });
});
