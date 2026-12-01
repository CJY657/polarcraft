import { describe, expect, it } from 'vitest';

import type { Course } from '@/lib/course.service';

import {
  GALLERY_RESULTS_UNIT_ID,
  getWorkTypeMeta,
  isGalleryResultCourse,
  isPlaceholderWorkCover,
  mapCourseToGalleryWork,
  parseGalleryCourseWorkId,
} from './courseResults';

const resultCourse: Course = {
  id: 'result-1',
  unitId: GALLERY_RESULTS_UNIT_ID,
  title: { 'zh-CN': '偏振海报' },
  description: { 'zh-CN': '学生海报成果' },
  color: '#264653',
  knowledgeTag: 'student_poster',
  sortOrder: 2,
  media: [
    {
      id: 'poster-pdf',
      type: 'pdf',
      url: '/uploads/courses/gallery-results/pdf/poster.pdf',
      title: { 'zh-CN': '海报 PDF' },
      knowledgeTag: 'student_poster',
      sortOrder: 0,
    },
  ],
  hyperlinks: [],
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-02T00:00:00.000Z',
};

describe('gallery course results', () => {
  it('detects managed gallery result courses only', () => {
    expect(isGalleryResultCourse(resultCourse)).toBe(true);
    expect(isGalleryResultCourse({ ...resultCourse, unitId: 'unit-1' })).toBe(false);
    expect(isGalleryResultCourse({ ...resultCourse, knowledgeTag: 'foundation' })).toBe(false);
  });

  it('maps a coverless PDF result course without injecting an English placeholder data URI', () => {
    const work = mapCourseToGalleryWork(resultCourse);

    expect(work.id).toBe('course:student_poster:result-1');
    expect(work.subtitle?.['zh-CN']).toBe('学生海报');
    expect(work.coverImage).toBe('');
    expect(work.gallery).toEqual([]);
    expect(isPlaceholderWorkCover(work.coverImage)).toBe(true);
    expect(work.mediaResources).toEqual([
      expect.objectContaining({
        id: 'poster-pdf',
        type: 'pdf',
        url: '/uploads/courses/gallery-results/pdf/poster.pdf',
      }),
    ]);
  });

  it('maps type metadata to warm Clay tint variables and Chinese labels', () => {
    expect(getWorkTypeMeta({ id: 'course:student_ppt:1' })).toMatchObject({
      tag: 'student_ppt',
      label: '学生PPT',
      tintVar: '--clay-ochre',
    });
    expect(getWorkTypeMeta({ id: 'course:student_poster:1' })).toMatchObject({
      tag: 'student_poster',
      label: '学生海报',
      tintVar: '--clay-coral',
    });
    expect(getWorkTypeMeta({ id: 'bubble-polarization' })).toMatchObject({
      tag: 'student_project',
      label: '学生项目',
      tintVar: '--clay-mint',
    });
  });

  it('parses gallery course work IDs', () => {
    expect(parseGalleryCourseWorkId('course:student_poster:result-1')).toEqual({
      tag: 'student_poster',
      courseId: 'result-1',
    });
    expect(parseGalleryCourseWorkId('bubble-polarization')).toBeNull();
    expect(parseGalleryCourseWorkId('course:foundation:result-1')).toBeNull();
    expect(parseGalleryCourseWorkId('course:student_poster:')).toBeNull();
  });
});
