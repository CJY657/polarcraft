import { useTranslation } from 'react-i18next';
import { Eye, Heart, Users } from 'lucide-react';
import { cn } from '@/utils/classNames';
import type { GalleryWork } from '@/data/gallery';
import { getWorkTypeMeta } from '../courseResults';
import { WorkCover } from './WorkCover';

interface WorkCardProps {
  work: GalleryWork;
  onClick: () => void;
  coverLoading?: 'lazy' | 'eager';
}

export function WorkCard({ work, onClick, coverLoading }: WorkCardProps) {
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
        'glass-panel group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--glass-stroke)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--glass-stroke-strong)] hover:shadow-[var(--clay-shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--paper-link)] motion-reduce:transition-none'
      )}
    >
      {/* 16:10 比例封面：有图展示实拍封面，无图或失败展示专属暖色版式封面 */}
      <WorkCover
        work={work}
        loading={coverLoading}
        className="aspect-[16/10] w-full border-b border-[var(--paper-border)]"
      />

      {/* 卡片主体 */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <span
            data-testid="work-type-badge"
            className="inline-flex items-center rounded-full border border-[var(--glass-stroke)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--paper-foreground)]"
            style={{
              background: `color-mix(in srgb, var(${meta.tintVar}) 18%, var(--paper-bg))`,
            }}
          >
            {meta.label}
          </span>
          {hasDistinctSubtitle && (
            <span className="truncate text-[12px] text-[var(--glass-text-muted)]">
              {subtitle}
            </span>
          )}
        </div>

        <h3 className="mb-1.5 line-clamp-2 text-lg font-semibold leading-snug text-[var(--paper-foreground)]">
          {title}
        </h3>

        <p className="mb-4 line-clamp-2 text-sm leading-6 text-[var(--glass-text-muted)]">
          {description}
        </p>

        {/* 底部栏：作者（≥12px–13px）与唯一一处统计（tabular-nums） */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--paper-border)] pt-3.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-[var(--paper-foreground)]">
            <Users className="h-4 w-4 shrink-0 text-[var(--glass-text-muted)]" strokeWidth={1.6} aria-hidden="true" />
            <span className="truncate" title={authorText}>
              {authorText || '课程成果'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3 text-[12px] tabular-nums text-[var(--glass-text-muted)]">
            <span className="inline-flex items-center gap-1" aria-label={`${work.views} 次浏览`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{work.views}</span>
            </span>
            <span className="inline-flex items-center gap-1" aria-label={`${work.likes} 次喜欢`}>
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{work.likes}</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
