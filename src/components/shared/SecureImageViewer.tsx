import { useState, type ReactNode } from 'react'
import { Palette } from 'lucide-react'
import { cn } from '@/utils/classNames'

interface SecureImageViewerProps {
  src: string
  alt: string
  className?: string
  fallback?: ReactNode
}

export function SecureImageViewer(props: SecureImageViewerProps) {
  return <SecureImageViewerContent key={props.src} {...props} />;
}

function SecureImageViewerContent({ src, alt, className, fallback }: SecureImageViewerProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    return false
  }

  const handleDragStart = (e: React.DragEvent) => {
    e.preventDefault()
    return false
  }

  const handleLoad = () => {
    setIsLoading(false)
  }

  const handleError = () => {
    setIsLoading(false)
    setHasError(true)
  }

  return (
    <div
      className={cn('relative select-none overflow-hidden bg-[var(--glass-chip)]', className)}
      onContextMenu={handleContextMenu}
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {isLoading && !hasError && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-[var(--glass-chip)] motion-reduce:animate-none"
        />
      )}

      {hasError && (
        fallback ?? (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex flex-col justify-between p-4 sm:p-5"
            style={{
              background:
                'linear-gradient(135deg, color-mix(in srgb, var(--clay-lavender) 24%, var(--paper-bg)), color-mix(in srgb, var(--clay-lavender) 8%, var(--paper-bg)))',
            }}
          >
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
            <div className="relative flex items-center gap-1.5 text-[12px] font-medium text-[var(--paper-foreground)]">
              <Palette className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>偏振光影艺术</span>
            </div>
            <p className="relative text-[12px] font-medium uppercase tracking-[0.18em] text-[var(--glass-text-muted)]">
              PolariScope
            </p>
          </div>
        )
      )}

      <img
        src={src}
        alt={alt}
        className={cn(
          'absolute inset-0 block h-full w-full object-cover transition-opacity duration-300 motion-reduce:transition-none',
          isLoading || hasError ? 'opacity-0' : 'opacity-100'
        )}
        onContextMenu={handleContextMenu}
        onDragStart={handleDragStart}
        onLoad={handleLoad}
        onError={handleError}
        draggable={false}
        loading="lazy"
        decoding="async"
        style={{ pointerEvents: 'none' }}
      />
      <div
        className="absolute inset-0"
        onContextMenu={handleContextMenu}
        onDragStart={handleDragStart}
      />
      {!hasError && (
        <div className="pointer-events-none absolute bottom-2 right-2">
          <span className="rounded-full bg-black/35 px-2 py-0.5 text-[12px] text-white/80 backdrop-blur-xs">
            PolariScope
          </span>
        </div>
      )}
    </div>
  )
}
