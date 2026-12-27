import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, FolderKanban, Presentation } from 'lucide-react';
import { cn } from '@/utils/classNames';
import type { GalleryWork } from '@/data/gallery';
import { getWorkTypeMeta, isPlaceholderWorkCover, type GalleryResultTag } from '../courseResults';

interface WorkCoverProps {
  work: GalleryWork;
  className?: string;
  imgClassName?: string;
  /** Hide the repeated title text when rendered directly beside the detail page H1. */
  hideTitleText?: boolean;
  loading?: 'lazy' | 'eager';
}

function TypeIcon({ tag, className }: { tag: GalleryResultTag; className?: string }) {
  if (tag === 'student_ppt') {
    return <Presentation className={className} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (tag === 'student_poster') {
    return <FileText className={className} strokeWidth={1.6} aria-hidden="true" />;
  }
  return <FolderKanban className={className} strokeWidth={1.6} aria-hidden="true" />;
}

export function WorkCover({
  work,
  className,
  imgClassName,
  hideTitleText = false,
  loading,
}: WorkCoverProps) {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [work.coverImage]);

  const title = work.title[i18n.language] || work.title['zh-CN'];
  const authorSummary = work.authors
    .map((author) => author.name[i18n.language] || author.name['zh-CN'])
    .filter(Boolean)
    .slice(0, 3)
    .join('、');
  const meta = getWorkTypeMeta(work, isZh);
  const showGeneratedCover = isPlaceholderWorkCover(work.coverImage) || imgFailed;

  if (showGeneratedCover) {
    return (
      <div
        data-testid="generated-work-cover"
        data-work-type={meta.tag}
        className={cn('relative overflow-hidden select-none', className)}
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, var(${meta.tintVar}) 24%, var(--paper-bg)), color-mix(in srgb, var(${meta.tintVar}) 8%, var(--paper-bg)))`,
        }}
      >
        {/* 偏振干涉同心弧装饰线 */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 200"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full text-[var(--paper-foreground)] opacity-[0.08]"
        >
          <circle cx="272" cy="36" r="52" stroke="currentColor" strokeWidth="1.25" />
          <circle cx="272" cy="36" r="88" stroke="currentColor" strokeWidth="1" />
          <circle cx="272" cy="36" r="128" stroke="currentColor" strokeWidth="0.85" strokeDasharray="4 4" />
          <line x1="24" y1="168" x2="296" y2="168" stroke="currentColor" strokeWidth="0.75" />
        </svg>

        <div aria-hidden="true" className="relative flex h-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--glass-text-muted)]">
            <span className="inline-flex items-center gap-1.5 text-[var(--paper-foreground)]">
              <TypeIcon tag={meta.tag} className="h-3.5 w-3.5" />
              <span>{meta.motifLabel}</span>
            </span>
            <span>PolariScope</span>
          </div>

          {!hideTitleText && (
            <div className="mt-3">
              <p
                className="line-clamp-2 text-base font-semibold leading-snug text-[var(--paper-foreground)] sm:text-lg"
                style={{ fontFamily: 'var(--font-ui-display)' }}
              >
                {title}
              </p>
              {authorSummary && (
                <p className="mt-1.5 truncate text-[12px] text-[var(--glass-text-muted)]">
                  {authorSummary}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-[var(--glass-chip)]', className)}>
      <img
        src={work.coverImage}
        alt={title}
        loading={loading}
        onError={() => setImgFailed(true)}
        className={cn(
          'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none',
          imgClassName
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
      />
    </div>
  );
}
