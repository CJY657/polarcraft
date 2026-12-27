/**
 * Gallery Page - Student Works Showcase
 * 学生作品与课程成果展示画廊
 *
 * 遵循 DESIGN.md 与 src/feature/gallery/design.md 暖纸墨色（Clay Warm Paper & Ink）规范：
 * - 浏览全部 / 我的作品 双视角切换（44px 触控目标）
 * - 「全部成果」顶部精选展陈 + 按类型分行的策展式陈列（带 tabular-nums 数量与查看全部入口）
 * - 互斥的加载骨架、友好中文错误重试与空状态
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Compass,
  Eye,
  FileText,
  Film,
  FolderKanban,
  Heart,
  ImageIcon,
  Presentation,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/utils/classNames';
import { useAuth } from '@/contexts/AuthContext';
import type { UserProfile } from '@/lib/auth.service';
import { formatUserIdentity } from '@/lib/identity';
import { useAuthDialogStore } from '@/stores/authDialogStore';
import { PersistentHeader, Tabs, type TabItem } from '@/components/shared';
import { WorksGrid } from '@/feature/gallery/WorksGrid';
import { WorkCover } from '@/feature/gallery/card/WorkCover';
import { CulturalShowcase, SeriesCard } from '@/feature/gallery/CulturalShowcase';
import { CULTURAL_SERIES } from '@/data/cultural-creations';
import { getPublicWorks, type GalleryWork } from '@/data/gallery';
import { courseApi, type Course } from '@/lib/course.service';
import {
  GALLERY_RESULT_LABELS,
  GALLERY_RESULT_TAGS,
  getWorkTypeMeta,
  isGalleryResultCourse,
  mapCourseToGalleryWork,
  type GalleryResultTag,
} from '@/feature/gallery/courseResults';

type TabId = 'gallery' | GalleryResultTag | 'showcase';
type GalleryScope = 'all' | 'mine';

const VALID_TABS: TabId[] = ['gallery', ...GALLERY_RESULT_TAGS, 'showcase'];

function resolveTabFromParam(tabId?: string): TabId {
  if (tabId && VALID_TABS.includes(tabId as TabId)) {
    return tabId as TabId;
  }
  return 'gallery';
}

function normalizeToken(value?: string | null): string {
  return (value ?? '').trim().toLowerCase();
}

export function doesWorkMatchUser(work: GalleryWork, user: UserProfile | null): boolean {
  if (!user) {
    return false;
  }

  const candidateNames = [user.real_name, user.nickname, user.username]
    .map(normalizeToken)
    .filter((token) => token.length > 0);

  if (candidateNames.length === 0) {
    return false;
  }

  const authorTokens = work.authors.flatMap((author) =>
    Object.values(author.name)
      .filter((v): v is string => typeof v === 'string')
      .map(normalizeToken)
  );

  if (candidateNames.some((candidate) => authorTokens.includes(candidate))) {
    return true;
  }

  const multiCharCandidates = candidateNames.filter((candidate) => candidate.length >= 2);
  if (multiCharCandidates.length === 0) {
    return false;
  }

  const searchableMeta = [
    work.title['zh-CN'],
    work.title['en-US'],
    work.subtitle?.['zh-CN'],
    work.subtitle?.['en-US'],
    work.description['zh-CN'],
  ]
    .filter((v): v is string => typeof v === 'string')
    .map(normalizeToken)
    .join(' ');

  return multiCharCandidates.some((candidate) => searchableMeta.includes(candidate));
}

function doesWorkMatchQuery(work: GalleryWork, rawQuery: string): boolean {
  const query = normalizeToken(rawQuery);
  if (!query) {
    return true;
  }

  const fields = [
    work.title['zh-CN'],
    work.title['en-US'],
    work.subtitle?.['zh-CN'],
    work.subtitle?.['en-US'],
    work.description['zh-CN'],
    work.description['en-US'],
    ...work.authors.flatMap((author) => [author.name['zh-CN'], author.name['en-US']]),
  ]
    .filter((v): v is string => typeof v === 'string')
    .map(normalizeToken);

  return fields.some((field) => field.includes(query));
}

function FeaturedSpotlightCard({
  work,
  singleSpotlight,
  onClick,
}: {
  work: GalleryWork;
  singleSpotlight: boolean;
  onClick: () => void;
}) {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const meta = getWorkTypeMeta(work, isZh);
  const title = work.title[i18n.language] || work.title['zh-CN'];
  const subtitle = work.subtitle?.[i18n.language] || work.subtitle?.['zh-CN'] || '';
  const hasDistinctSubtitle = Boolean(subtitle && subtitle !== meta.label);
  const description = work.description[i18n.language] || work.description['zh-CN'];
  const authorText = work.authors
    .map((author) => author.name[i18n.language] || author.name['zh-CN'])
    .filter(Boolean)
    .join('、');

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        'glass-panel-strong group cursor-pointer overflow-hidden rounded-2xl border border-[var(--glass-stroke)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--glass-stroke-strong)] hover:shadow-[var(--clay-shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--paper-link)] motion-reduce:transition-none',
        singleSpotlight ? 'grid md:grid-cols-[1.15fr_1fr]' : 'flex flex-col'
      )}
    >
      <WorkCover
        work={work}
        className={cn(
          'w-full',
          singleSpotlight
            ? 'aspect-[16/10] border-b border-[var(--paper-border)] md:aspect-auto md:min-h-[16rem] md:border-b-0 md:border-r'
            : 'aspect-[16/10] border-b border-[var(--paper-border)]'
        )}
      />

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded-full border border-[var(--glass-stroke)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--paper-foreground)]"
              style={{
                background: `color-mix(in srgb, var(${meta.tintVar}) 20%, var(--paper-bg))`,
              }}
            >
              {meta.label}
            </span>
            {hasDistinctSubtitle && (
              <span className="text-[12px] font-medium text-[var(--glass-text-muted)]">
                {subtitle}
              </span>
            )}
            {work.mediaResources.length > 0 && (
              <span className="rounded-full bg-[var(--glass-chip)] px-2.5 py-0.5 text-[12px] tabular-nums text-[var(--glass-text-muted)]">
                {work.mediaResources.length} 份附件
              </span>
            )}
          </div>

          <h3
            className="mb-2 line-clamp-2 text-xl font-semibold leading-snug text-[var(--paper-foreground)]"
            style={{ fontFamily: 'var(--font-ui-display)' }}
          >
            {title}
          </h3>

          <p className="mb-4 line-clamp-3 text-sm leading-6 text-[var(--glass-text-muted)]">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--paper-border)] pt-3.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-[var(--paper-foreground)]">
            <Users className="h-4 w-4 shrink-0 text-[var(--glass-text-muted)]" strokeWidth={1.6} aria-hidden="true" />
            <span className="truncate" title={authorText}>
              {authorText || '课程成果'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-[12px] tabular-nums text-[var(--glass-text-muted)]">
            <span className="inline-flex items-center gap-1" aria-label={`${work.views} 次浏览`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{work.views}</span>
            </span>
            <span className="inline-flex items-center gap-1" aria-label={`${work.likes} 次喜欢`}>
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{work.likes}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--paper-link)]">
              <span>查看详情</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

function SectionRowHeader({
  id,
  title,
  count,
  unit = '项',
  onViewAll,
  viewAllLabel = '查看全部',
}: {
  id: string;
  title: string;
  count: number;
  unit?: string;
  onViewAll?: () => void;
  viewAllLabel?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <h2
          id={id}
          className="text-xl font-semibold text-[var(--paper-foreground)]"
          style={{ fontFamily: 'var(--font-ui-display)' }}
        >
          {title}
        </h2>
        <span className="inline-flex items-center rounded-full border border-[var(--glass-stroke)] bg-[var(--glass-chip)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-[var(--glass-text-muted)]">
          {count} {unit}
        </span>
      </div>

      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="glass-button inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium"
        >
          <span>{viewAllLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function GallerySkeletonGrid() {
  return (
    <div
      aria-busy="true"
      aria-label="正在加载作品成果"
      data-testid="gallery-loading-skeleton"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="glass-panel overflow-hidden rounded-2xl border border-[var(--glass-stroke)]"
        >
          <div className="aspect-[16/10] animate-pulse bg-[var(--glass-chip)] motion-reduce:animate-none" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-20 animate-pulse rounded-full bg-[var(--glass-chip)] motion-reduce:animate-none" />
            <div className="h-6 w-4/5 animate-pulse rounded-lg bg-[var(--glass-chip)] motion-reduce:animate-none" />
            <div className="h-4 w-full animate-pulse rounded-lg bg-[var(--glass-chip)] motion-reduce:animate-none" />
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-[var(--glass-chip)] motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExperimentsPage() {
  const { t } = useTranslation();
  const { tabId } = useParams<{ tabId?: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const openAuthDialog = useAuthDialogStore((state) => state.openDialog);

  const [activeTab, setActiveTab] = useState<TabId>(() => resolveTabFromParam(tabId));
  const [scope, setScope] = useState<GalleryScope>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resultCourses, setResultCourses] = useState<Course[]>([]);
  const [isResultsLoading, setIsResultsLoading] = useState(true);
  const [resultsError, setResultsError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(resolveTabFromParam(tabId));
  }, [tabId]);

  const loadPublicResults = useCallback(async () => {
    setIsResultsLoading(true);
    setResultsError(null);

    try {
      const courses = await courseApi.getPublicCourses({ scope: 'gallery-results' });
      setResultCourses(courses);
    } catch {
      setResultCourses([]);
      setResultsError('课程成果暂时无法加载，请检查网络连接后重试。');
    } finally {
      setIsResultsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicResults();
  }, [loadPublicResults]);

  const staticWorks = useMemo(() => getPublicWorks(), []);
  const resultWorks = useMemo(
    () =>
      resultCourses
        .filter(isGalleryResultCourse)
        .sort(
          (left, right) =>
            (left.sortOrder ?? 0) - (right.sortOrder ?? 0) ||
            new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
        )
        .map(mapCourseToGalleryWork),
    [resultCourses]
  );

  const allAcademicWorks = useMemo(
    () => [...resultWorks, ...staticWorks],
    [resultWorks, staticWorks]
  );

  const myWorks = useMemo(
    () => allAcademicWorks.filter((work) => doesWorkMatchUser(work, user)),
    [allAcademicWorks, user]
  );

  const pptWorks = useMemo(
    () => resultWorks.filter((work) => work.id.startsWith('course:student_ppt:')),
    [resultWorks]
  );
  const posterWorks = useMemo(
    () => resultWorks.filter((work) => work.id.startsWith('course:student_poster:')),
    [resultWorks]
  );
  const projectWorks = useMemo(
    () => [
      ...resultWorks.filter((work) => work.id.startsWith('course:student_project:')),
      ...staticWorks,
    ],
    [resultWorks, staticWorks]
  );

  // 顶部精选：优先挑选含完整研究记录的课题作品与各类型代表成果（最多 2 项展陈卡）
  const featuredWorks = useMemo(() => {
    const picked: GalleryWork[] = [];
    const seen = new Set<string>();
    const addWork = (candidate?: GalleryWork) => {
      if (candidate && !seen.has(candidate.id) && picked.length < 2) {
        seen.add(candidate.id);
        picked.push(candidate);
      }
    };

    addWork(staticWorks[0]);
    addWork(projectWorks.find((item) => !seen.has(item.id)));
    addWork(posterWorks[0]);
    addWork(pptWorks[0]);

    return picked;
  }, [staticWorks, projectWorks, posterWorks, pptWorks]);

  const subModuleTabs: TabItem[] = useMemo(
    () => [
      {
        id: 'gallery',
        label: { 'zh-CN': '全部成果' },
        icon: <ImageIcon className="h-4 w-4" aria-hidden="true" />,
        count: allAcademicWorks.length + CULTURAL_SERIES.length,
      },
      {
        id: 'student_ppt',
        label: GALLERY_RESULT_LABELS.student_ppt,
        icon: <Presentation className="h-4 w-4" aria-hidden="true" />,
        count: pptWorks.length,
      },
      {
        id: 'student_poster',
        label: GALLERY_RESULT_LABELS.student_poster,
        icon: <FileText className="h-4 w-4" aria-hidden="true" />,
        count: posterWorks.length,
      },
      {
        id: 'student_project',
        label: GALLERY_RESULT_LABELS.student_project,
        icon: <FolderKanban className="h-4 w-4" aria-hidden="true" />,
        count: projectWorks.length,
      },
      {
        id: 'showcase',
        label: { 'zh-CN': '创意作品' },
        icon: <Film className="h-4 w-4" aria-hidden="true" />,
        count: CULTURAL_SERIES.length,
      },
    ],
    [allAcademicWorks.length, pptWorks.length, posterWorks.length, projectWorks.length]
  );

  const handleTabChange = (newTabId: string) => {
    const tab = newTabId as TabId;
    setActiveTab(tab);
    if (tab === 'showcase' && scope === 'mine') {
      setScope('all');
    }
    navigate(`/gallery/${tab}`);
  };

  const handleScopeChange = (nextScope: GalleryScope) => {
    setScope(nextScope);
    if (nextScope === 'mine' && activeTab === 'showcase') {
      setActiveTab('gallery');
      navigate('/gallery/gallery');
    }
  };

  const handleWorkClick = (work: GalleryWork) => {
    navigate(`/gallery/work/${work.id}`, { state: { from: 'gallery', work } });
  };

  const baseTabWorks = useMemo((): GalleryWork[] => {
    const pool = scope === 'mine' ? myWorks : allAcademicWorks;
    if (activeTab === 'gallery') {
      return pool;
    }
    if (activeTab === 'student_project') {
      return pool.filter(
        (work) =>
          work.id.startsWith('course:student_project:') || !work.id.startsWith('course:')
      );
    }
    if (activeTab === 'student_ppt' || activeTab === 'student_poster') {
      return pool.filter((work) => work.id.startsWith(`course:${activeTab}:`));
    }
    return [];
  }, [scope, myWorks, allAcademicWorks, activeTab]);

  const trimmedQuery = searchQuery.trim();
  const visibleWorks = useMemo(
    () => baseTabWorks.filter((work) => doesWorkMatchQuery(work, trimmedQuery)),
    [baseTabWorks, trimmedQuery]
  );

  const isCuratedOverview =
    scope === 'all' && activeTab === 'gallery' && trimmedQuery.length === 0;
  const userDisplayName = user ? formatUserIdentity(user, '当前账号') : '';

  const activeCategoryHeading =
    activeTab === 'student_ppt'
      ? '学生PPT'
      : activeTab === 'student_poster'
        ? '学生海报'
        : activeTab === 'student_project'
          ? '学生项目'
          : scope === 'mine'
            ? '我的参展作品'
            : '检索结果';

  // 严格互斥的加载态与错误态判定
  const isBlockingLoading = isResultsLoading && visibleWorks.length === 0;
  const isBlockingError = !isResultsLoading && Boolean(resultsError) && visibleWorks.length === 0;

  return (
    <div className="glass-page min-h-screen">
      <PersistentHeader
        moduleKey="gallery"
        moduleNameKey={t('page.gallery.title')}
        variant="glass"
        className="sticky top-0 z-40"
      />

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* 页面主视觉与「浏览全部 / 我的作品」切换 */}
        <section className="glass-panel-strong relative mb-6 overflow-hidden rounded-3xl border border-[var(--glass-stroke)] px-6 py-7 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1
                className="mb-2 text-3xl font-bold text-[var(--paper-foreground)]"
                style={{ fontFamily: 'var(--font-ui-display)' }}
              >
                {t('works.title')}
              </h1>
              <p className="text-base leading-7 text-[var(--glass-text-muted)] sm:text-lg">
                {t('works.description')}
              </p>
            </div>

            {/* 浏览全部 / 我的作品 分段切换（44px 触控高度） */}
            <div
              role="tablist"
              aria-label="作品范围切换"
              className="glass-panel inline-flex self-start rounded-2xl p-1 sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                onClick={() => handleScopeChange('all')}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors',
                  scope === 'all'
                    ? 'glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)] shadow-[var(--clay-shadow-soft)]'
                    : 'border-transparent text-[var(--glass-text-muted)] hover:text-[var(--paper-foreground)]'
                )}
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>浏览全部</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={scope === 'mine'}
                onClick={() => handleScopeChange('mine')}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors',
                  scope === 'mine'
                    ? 'glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)] shadow-[var(--clay-shadow-soft)]'
                    : 'border-transparent text-[var(--glass-text-muted)] hover:text-[var(--paper-foreground)]'
                )}
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>我的作品</span>
                {isAuthenticated && (
                  <span className="rounded-full bg-[var(--glass-chip)] px-2 py-0.5 text-[12px] font-medium tabular-nums text-[var(--glass-text-muted)]">
                    {myWorks.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* 分类页签与检索工具栏 */}
        <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={subModuleTabs}
            activeTab={activeTab}
            onChange={handleTabChange}
            ariaLabel="成果分类切换"
            className="flex-1"
          />

          {activeTab !== 'showcase' && (
            <div className="relative w-full lg:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--glass-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="搜索标题、作者或关键词…"
                aria-label="搜索作品"
                className="glass-input h-[44px] w-full rounded-2xl pl-10 pr-10 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="清空搜索词"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--glass-text-muted)] hover:text-[var(--paper-foreground)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* 创意作品独立页签 */}
        {activeTab === 'showcase' && <CulturalShowcase />}

        {/* 学术与课程成果主视图 */}
        {activeTab !== 'showcase' && (
          <div>
            {/* 我的作品：未登录提示态 */}
            {scope === 'mine' && !isAuthLoading && !isAuthenticated ? (
              <section
                data-testid="gallery-mine-guest"
                className="glass-panel rounded-2xl border border-[var(--glass-stroke)] px-6 py-12 text-center"
              >
                <UserCheck
                  className="mx-auto mb-3.5 h-11 w-11 text-[var(--paper-accent)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h2 className="text-xl font-semibold text-[var(--paper-foreground)]">
                  登录后查看你的参展作品
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--glass-text-muted)]">
                  登录后系统会根据你的用户名、昵称或真实姓名，自动筛选你参与署名的课程海报、汇报课件与研究课题成果。
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openAuthDialog('login')}
                    className="glass-button glass-button-primary inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-medium"
                  >
                    登录账号
                  </button>
                  <button
                    type="button"
                    onClick={() => handleScopeChange('all')}
                    className="glass-button inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-medium"
                  >
                    浏览全部成果
                  </button>
                </div>
              </section>
            ) : isBlockingLoading ? (
              /* 互斥态 1：加载骨架 */
              <GallerySkeletonGrid />
            ) : isBlockingError ? (
              /* 互斥态 2：友好中文错误提示 + 重试按钮（替代空状态） */
              <section
                role="alert"
                data-testid="gallery-error-state"
                className="glass-panel rounded-2xl border border-[var(--glass-stroke-strong)] px-6 py-12 text-center"
              >
                <p className="text-base font-medium text-[var(--paper-foreground)]">
                  {resultsError}
                </p>
                <p className="mt-1.5 text-sm text-[var(--glass-text-muted)]">
                  你可以立即重新请求课程成果列表，或切换查看本地馆藏作品。
                </p>
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => void loadPublicResults()}
                    className="glass-button glass-button-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-medium"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>重试</span>
                  </button>
                </div>
              </section>
            ) : (
              <>
                {/* 当已有静态作品可看但远端课程成果加载失败时，提供温和的非阻断重试提示 */}
                {!isResultsLoading && resultsError && (
                  <div
                    role="status"
                    className="glass-panel mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--glass-stroke)] px-4 py-3 text-sm text-[var(--glass-text-muted)]"
                  >
                    <span>{resultsError}（当前仅展示本地收录成果）</span>
                    <button
                      type="button"
                      onClick={() => void loadPublicResults()}
                      className="glass-button inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      <span>重试</span>
                    </button>
                  </div>
                )}

                {scope === 'mine' && visibleWorks.length === 0 ? (
                  /* 我的作品：已登录但暂无匹配署名作品 */
                  <section
                    data-testid="gallery-mine-empty"
                    className="rounded-2xl border border-dashed border-[var(--glass-stroke-strong)] bg-[var(--glass-chip)] px-6 py-14 text-center"
                  >
                    <FolderKanban
                      className="mx-auto mb-3.5 h-11 w-11 text-[var(--glass-text-muted)]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold text-[var(--paper-foreground)]">
                      暂未找到署名为「{userDisplayName}」的参展成果
                    </h2>
                    <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[var(--glass-text-muted)]">
                      若你已在个人中心填写真实姓名，课程成果收录后会自动关联到此处；你也可以前往虚拟课题组推进研究议题。
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <Link
                        to="/lab/explore"
                        className="glass-button glass-button-primary inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-medium"
                      >
                        前往虚拟课题组
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleScopeChange('all')}
                        className="glass-button inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-medium"
                      >
                        浏览全部成果
                      </button>
                    </div>
                  </section>
                ) : isCuratedOverview ? (
                  /* 全部成果策展总览：顶部精选展陈行 + 按类型分行的馆藏陈列 */
                  <div className="space-y-12">
                    {featuredWorks.length > 0 && (
                      <section
                        aria-labelledby="gallery-featured-heading"
                        data-testid="gallery-featured-section"
                      >
                        <div className="mb-4 flex items-center gap-2.5">
                          <Sparkles
                            className="h-5 w-5 text-[var(--paper-accent)]"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <h2
                            id="gallery-featured-heading"
                            className="text-xl font-semibold text-[var(--paper-foreground)]"
                            style={{ fontFamily: 'var(--font-ui-display)' }}
                          >
                            精选成果
                          </h2>
                          <span className="inline-flex items-center rounded-full border border-[var(--glass-stroke)] bg-[var(--glass-chip)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-[var(--glass-text-muted)]">
                            {featuredWorks.length} 项
                          </span>
                        </div>

                        <div
                          className={cn(
                            'grid gap-6',
                            featuredWorks.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
                          )}
                        >
                          {featuredWorks.map((work) => (
                            <FeaturedSpotlightCard
                              key={work.id}
                              work={work}
                              singleSpotlight={featuredWorks.length === 1}
                              onClick={() => handleWorkClick(work)}
                            />
                          ))}
                        </div>
                      </section>
                    )}

                    <div className="space-y-12" data-testid="gallery-category-rows">
                      {projectWorks.length > 0 && (
                        <section aria-labelledby="gallery-row-projects">
                          <SectionRowHeader
                            id="gallery-row-projects"
                            title="学生项目"
                            count={projectWorks.length}
                            onViewAll={() => handleTabChange('student_project')}
                            viewAllLabel="查看全部项目"
                          />
                          <WorksGrid
                            works={projectWorks.slice(0, 3)}
                            from="gallery"
                            eagerCount={featuredWorks.length ? 0 : 3}
                            onWorkClick={handleWorkClick}
                          />
                        </section>
                      )}

                      {pptWorks.length > 0 && (
                        <section aria-labelledby="gallery-row-ppts">
                          <SectionRowHeader
                            id="gallery-row-ppts"
                            title="学生PPT"
                            count={pptWorks.length}
                            onViewAll={() => handleTabChange('student_ppt')}
                            viewAllLabel="查看全部PPT"
                          />
                          <WorksGrid
                            works={pptWorks.slice(0, 3)}
                            from="gallery"
                            eagerCount={0}
                            onWorkClick={handleWorkClick}
                          />
                        </section>
                      )}

                      {posterWorks.length > 0 && (
                        <section aria-labelledby="gallery-row-posters">
                          <SectionRowHeader
                            id="gallery-row-posters"
                            title="学生海报"
                            count={posterWorks.length}
                            onViewAll={() => handleTabChange('student_poster')}
                            viewAllLabel="查看全部海报"
                          />
                          <WorksGrid
                            works={posterWorks.slice(0, 3)}
                            from="gallery"
                            eagerCount={0}
                            onWorkClick={handleWorkClick}
                          />
                        </section>
                      )}

                      {CULTURAL_SERIES.length > 0 && (
                        <section aria-labelledby="gallery-row-creative">
                          <SectionRowHeader
                            id="gallery-row-creative"
                            title="创意作品"
                            count={CULTURAL_SERIES.length}
                            unit="个系列"
                            onViewAll={() => handleTabChange('showcase')}
                            viewAllLabel="浏览全部文创系列"
                          />
                          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {CULTURAL_SERIES.slice(0, 3).map((series) => (
                              <SeriesCard
                                key={series.id}
                                series={series}
                                onClick={() => handleTabChange('showcase')}
                              />
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  </div>
                ) : (
                  /* 单一分类页签 / 搜索态 / 我的作品列表态 */
                  <section aria-labelledby="gallery-filtered-heading">
                    <SectionRowHeader
                      id="gallery-filtered-heading"
                      title={activeCategoryHeading}
                      count={visibleWorks.length}
                    />
                    <WorksGrid
                      works={visibleWorks}
                      emptyMessage={
                        trimmedQuery
                          ? `未找到与「${trimmedQuery}」匹配的作品`
                          : t('works.noWorks')
                      }
                      emptyHint={
                        trimmedQuery
                          ? '请尝试更换关键词，或切换至「全部成果」查看其他分类。'
                          : undefined
                      }
                      from="gallery"
                      eagerCount={3}
                      onWorkClick={handleWorkClick}
                    />
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export { ExperimentsPage as GalleryPage };
export default ExperimentsPage;
