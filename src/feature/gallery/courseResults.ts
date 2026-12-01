import type { Course, CourseMedia, KnowledgeTag, LabelI18n as CourseLabelI18n } from '@/lib/course.service';
import type { GalleryMedia, GalleryMediaType, GalleryWork } from '@/data/gallery';

export const GALLERY_RESULTS_UNIT_ID = 'gallery-results';

export type GalleryResultTag = Extract<
  KnowledgeTag,
  'student_ppt' | 'student_poster' | 'student_project'
>;

export const GALLERY_RESULT_TAGS: readonly GalleryResultTag[] = [
  'student_ppt',
  'student_poster',
  'student_project',
];

export const GALLERY_RESULT_LABELS: Record<GalleryResultTag, LabelI18n> = {
  student_ppt: { 'zh-CN': '学生PPT', 'en-US': 'Student PPT' },
  student_poster: { 'zh-CN': '学生海报', 'en-US': 'Student Poster' },
  student_project: { 'zh-CN': '学生项目', 'en-US': 'Student Project' },
};

export interface WorkTypeMeta {
  tag: GalleryResultTag;
  label: string;
  motifLabel: string;
  tintVar: '--clay-ochre' | '--clay-coral' | '--clay-mint';
}

const WORK_TYPE_TINTS: Record<
  GalleryResultTag,
  { motifZh: string; motifEn: string; tintVar: WorkTypeMeta['tintVar'] }
> = {
  student_ppt: {
    motifZh: '演示汇报',
    motifEn: 'Slide Deck',
    tintVar: '--clay-ochre',
  },
  student_poster: {
    motifZh: '学术海报',
    motifEn: 'Academic Poster',
    tintVar: '--clay-coral',
  },
  student_project: {
    motifZh: '课题项目',
    motifEn: 'Research Project',
    tintVar: '--clay-mint',
  },
};

interface GalleryCourseWorkId {
  tag: GalleryResultTag;
  courseId: string;
}

function isGalleryResultTag(tag?: string | null): tag is GalleryResultTag {
  return Boolean(tag && GALLERY_RESULT_TAGS.includes(tag as GalleryResultTag));
}

export function isGalleryResultCourse(course: Pick<Course, 'unitId' | 'knowledgeTag'>): boolean {
  return course.unitId === GALLERY_RESULTS_UNIT_ID && isGalleryResultTag(course.knowledgeTag);
}

export function parseGalleryCourseWorkId(workId: string): GalleryCourseWorkId | null {
  const [prefix, tag, ...courseIdParts] = workId.split(':');
  const courseId = courseIdParts.join(':');

  if (prefix !== 'course' || !isGalleryResultTag(tag) || !courseId) {
    return null;
  }

  return { tag, courseId };
}

export function isPlaceholderWorkCover(coverUrl?: string | null): boolean {
  if (!coverUrl) {
    return true;
  }
  const trimmed = coverUrl.trim();
  return !trimmed || trimmed.startsWith('data:image/svg+xml');
}

export function getWorkTypeMeta(work: Pick<GalleryWork, 'id'>, isZh = true): WorkTypeMeta {
  const parsed = parseGalleryCourseWorkId(work.id);
  const tag: GalleryResultTag = parsed?.tag ?? 'student_project';
  const label = GALLERY_RESULT_LABELS[tag][isZh ? 'zh-CN' : 'en-US'] || GALLERY_RESULT_LABELS[tag]['zh-CN'];
  const tintConfig = WORK_TYPE_TINTS[tag];

  return {
    tag,
    label,
    motifLabel: isZh ? tintConfig.motifZh : tintConfig.motifEn,
    tintVar: tintConfig.tintVar,
  };
}

function getGalleryResultTagLabel(tag: GalleryResultTag, isZh: boolean): string {
  return GALLERY_RESULT_LABELS[tag][isZh ? 'zh-CN' : 'en-US'] || GALLERY_RESULT_LABELS[tag]['zh-CN'] || tag;
}

function getLabel(label: CourseLabelI18n | undefined, isZh = true): string {
  return label?.[isZh ? 'zh-CN' : 'en-US'] || label?.['zh-CN'] || label?.['en-US'] || '';
}

function toGalleryLabel(label: CourseLabelI18n, fallback: string): LabelI18n {
  return {
    'zh-CN': label['zh-CN'] || label['en-US'] || fallback,
    ...Object.fromEntries(
      Object.entries(label).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    ),
  };
}

function toGalleryMediaType(type: CourseMedia['type']): GalleryMediaType {
  return type === 'pptx' || type === 'pdf' || type === 'image' || type === 'video' ? type : 'other';
}

function mapCourseMediaToGalleryMedia(media: CourseMedia, uploadedAt: string): GalleryMedia {
  return {
    id: media.id,
    type: toGalleryMediaType(media.type),
    url: media.url,
    title: toGalleryLabel(media.title, media.url.split('/').pop() || '成果文件'),
    duration: media.duration,
    uploadedAt,
  };
}

export function mapCourseToGalleryWork(course: Course): GalleryWork {
  const tag = isGalleryResultTag(course.knowledgeTag) ? course.knowledgeTag : 'student_project';
  const mediaResources = course.media.map((media) =>
    mapCourseMediaToGalleryMedia(media, course.updatedAt || course.createdAt)
  );
  const imageUrls = course.media.filter((media) => media.type === 'image').map((media) => media.url);
  const coverImage = course.coverImage || imageUrls[0] || '';
  const gallery = [
    ...new Set([course.coverImage, ...imageUrls].filter((url): url is string => Boolean(url && url.trim()))),
  ];
  const titleZh = getLabel(course.title, true) || getGalleryResultTagLabel(tag, true);
  const titleEn = getLabel(course.title, false) || getGalleryResultTagLabel(tag, false);
  const descriptionZh = getLabel(course.description, true) || '学生成果展示';
  const descriptionEn = getLabel(course.description, false) || 'Student result display';

  return {
    id: `course:${tag}:${course.id}`,
    title: { 'zh-CN': titleZh, 'en-US': titleEn },
    subtitle: GALLERY_RESULT_LABELS[tag],
    description: { 'zh-CN': descriptionZh, 'en-US': descriptionEn },
    authors: [
      {
        id: 'gallery-results',
        name: { 'zh-CN': '课程成果', 'en-US': 'Course results' },
        role: GALLERY_RESULT_LABELS[tag],
      },
    ],
    coverImage,
    gallery,
    mediaResources,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
    status: 'public',
    views: 0,
    likes: 0,
  };
}
