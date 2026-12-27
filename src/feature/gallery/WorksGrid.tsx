/**
 * WorksGrid - Shared component for displaying work cards
 * 作品网格 - 共享组件，用于展示作品卡片
 */

import { useNavigate } from 'react-router-dom';
import { ImageIcon } from 'lucide-react';
import { WorkCard } from './card/WorkCard';
import type { GalleryWork } from '@/data/gallery';

interface WorksGridProps {
  works: GalleryWork[];
  emptyMessage?: string;
  emptyHint?: string;
  showCta?: boolean;
  from?: 'gallery' | 'lab';
  /** Number of leading covers to load immediately. Defaults to the whole grid. */
  eagerCount?: number;
  onWorkClick?: (work: GalleryWork) => void;
  cta?: {
    title: string;
    description: string;
    buttonText: string;
    onButtonClick: () => void;
  };
}

export function WorksGrid({
  works,
  emptyMessage,
  emptyHint,
  showCta = false,
  from = 'gallery',
  eagerCount = works.length,
  onWorkClick,
  cta,
}: WorksGridProps) {
  const navigate = useNavigate();

  const handleCardClick = (work: GalleryWork) => {
    if (onWorkClick) {
      onWorkClick(work);
      return;
    }

    navigate(`/gallery/work/${work.id}`, { state: { from } });
  };

  return (
    <>
      {works.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--glass-stroke-strong)] bg-[var(--glass-chip)] px-6 py-14 text-center">
          <ImageIcon
            className="mx-auto mb-3.5 h-12 w-12 text-[var(--glass-text-muted)]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-base font-medium text-[var(--paper-foreground)]">
            {emptyMessage || '暂无作品展示'}
          </p>
          {emptyHint && (
            <p className="mt-1.5 text-sm text-[var(--glass-text-muted)]">
              {emptyHint}
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {works.map((work, index) => (
            <WorkCard
              key={work.id}
              work={work}
              coverLoading={index < eagerCount ? undefined : 'lazy'}
              onClick={() => handleCardClick(work)}
            />
          ))}
        </div>
      )}

      {showCta && cta && works.length === 0 && (
        <div className="glass-panel mt-6 rounded-2xl border border-[var(--glass-stroke)] p-6 text-center">
          <h3 className="mb-1.5 text-lg font-semibold text-[var(--paper-foreground)]">
            {cta.title}
          </h3>
          <p className="mb-4 text-sm text-[var(--glass-text-muted)]">
            {cta.description}
          </p>
          <button
            type="button"
            onClick={cta.onButtonClick}
            className="glass-button glass-button-primary inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-sm font-medium"
          >
            {cta.buttonText}
          </button>
        </div>
      )}
    </>
  );
}
