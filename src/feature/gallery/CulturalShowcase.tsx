/**
 * Cultural Showcase Component (文创展示组件)
 * Displays cultural creative polarization art with secure video playback
 * 遵循 Clay Warm Paper & Ink 视觉规范
 */

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/classNames";
import { SecureImageViewer } from "@/components/shared";
import {
  CULTURAL_SERIES,
  getMediaBySeries,
  getFeaturedMedia,
  type CulturalMedia,
  type CulturalSeries,
} from "@/data/cultural-creations";
import {
  Play,
  Image as ImageIcon,
  Video,
  X,
  Palette,
  Star,
  Grid3X3,
  List,
  ArrowLeft,
} from "lucide-react";

// ===== Series Card Component =====
export interface SeriesCardProps {
  series: CulturalSeries;
  onClick: () => void;
}

export function SeriesCard({ series, onClick }: SeriesCardProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const isZh = lang.startsWith("zh");
  const title = series.name[lang] || series.name["zh-CN"];
  const description = series.description[lang] || series.description["zh-CN"];

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "glass-panel group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--glass-stroke)] transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-[var(--glass-stroke-strong)] hover:shadow-[var(--clay-shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--paper-link)] motion-reduce:transition-none",
      )}
    >
      {/* Thumbnail - 16:10 aspect ratio */}
      <div className="relative aspect-[16/10] overflow-hidden border-b border-[var(--paper-border)] bg-[var(--glass-chip)]">
        <SecureImageViewer
          src={series.thumbnail}
          alt={title}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/65 text-white backdrop-blur-sm"
          >
            <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
          </div>
        </div>
        <div className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[12px] font-medium tabular-nums text-white backdrop-blur-sm">
          {series.mediaCount} {isZh ? "项素材" : "items"}
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-2">
          <span
            className="inline-flex items-center rounded-full border border-[var(--glass-stroke)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--paper-foreground)]"
            style={{
              background: "color-mix(in srgb, var(--clay-lavender) 18%, var(--paper-bg))",
            }}
          >
            {isZh ? "偏振文创" : "Creative Art"}
          </span>
        </div>
        <h3 className="mb-1.5 text-lg font-semibold text-[var(--paper-foreground)]">
          {title}
        </h3>
        <p
          className="line-clamp-2 text-sm leading-6 text-[var(--glass-text-muted)]"
          title={description}
        >
          {description}
        </p>
      </div>
    </article>
  );
}

// ===== Media Item Card =====
interface MediaCardProps {
  media: CulturalMedia;
  onClick: () => void;
  viewMode?: "grid" | "list";
}

function MediaCard({ media, onClick, viewMode = "grid" }: MediaCardProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const isZh = lang.startsWith("zh");
  const isVideo = media.type === "video";
  const name = media.name[lang] || media.name["zh-CN"];
  const description = media.description[lang] || media.description["zh-CN"];

  if (viewMode === "list") {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onClick();
          }
        }}
        className="flex cursor-pointer items-center gap-4 p-3.5 transition-colors hover:bg-[var(--glass-chip)]"
      >
        <div className="relative aspect-video w-28 flex-shrink-0 overflow-hidden rounded-lg border border-[var(--paper-border)] bg-[var(--glass-chip)]">
          <SecureImageViewer
            src={isVideo ? media.thumbnail || "/images/video-placeholder.jpg" : media.path}
            alt={name}
            className="h-full w-full"
          />
          {isVideo && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <Play className="h-5 w-5 text-white" fill="currentColor" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="truncate font-medium text-[var(--paper-foreground)]">
            {name}
          </h4>
          <p className="truncate text-sm text-[var(--glass-text-muted)]">
            {description}
          </p>
        </div>

        <span className="glass-chip inline-flex flex-shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium text-[var(--paper-foreground)]">
          {isVideo ? <Video className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
          <span>{isZh ? (isVideo ? "视频" : "图片") : isVideo ? "Video" : "Image"}</span>
        </span>
      </div>
    );
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "glass-panel group relative cursor-pointer overflow-hidden rounded-2xl border border-[var(--glass-stroke)] transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-[var(--glass-stroke-strong)] hover:shadow-[var(--clay-shadow-card)] motion-reduce:transition-none",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden border-b border-[var(--paper-border)] bg-[var(--glass-chip)]">
        <SecureImageViewer
          src={isVideo ? media.thumbnail || "/images/video-placeholder.jpg" : media.path}
          alt={name}
          className="h-full w-full"
        />
        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors duration-200 group-hover:bg-black/30">
            <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[var(--paper-bg)] text-[var(--paper-foreground)] shadow-md">
              <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
            </div>
          </div>
        )}
        {media.featured && (
          <div className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[12px] font-medium text-[var(--clay-ochre)] backdrop-blur-sm">
            {isZh ? "精选" : "Featured"}
          </div>
        )}
        <div className="absolute right-2.5 top-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[12px] font-medium text-white backdrop-blur-sm">
          {isZh ? (isVideo ? "视频" : "图片") : isVideo ? "Video" : "Image"}
        </div>
      </div>

      <div className="p-3.5">
        <h4
          className="mb-1 text-sm font-semibold text-[var(--paper-foreground)]"
          title={name}
        >
          <span className="line-clamp-2">{name}</span>
        </h4>
        {description && (
          <p
            className="line-clamp-2 text-[12px] leading-5 text-[var(--glass-text-muted)]"
            title={description}
          >
            {description}
          </p>
        )}
      </div>
    </article>
  );
}

// ===== Media Modal =====
interface MediaModalProps {
  media: CulturalMedia | null;
  onClose: () => void;
  seriesMedia?: CulturalMedia[];
  onNavigate?: (media: CulturalMedia) => void;
}

function MediaModal({ media, onClose, seriesMedia, onNavigate }: MediaModalProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const isZh = lang.startsWith("zh");

  if (!media) return null;

  const isVideo = media.type === "video";
  const currentIndex = seriesMedia?.findIndex((m) => m.id === media.id) ?? -1;
  const canGoPrev = currentIndex > 0;
  const canGoNext = seriesMedia && currentIndex < seriesMedia.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label={isZh ? "关闭预览" : "Close preview"}
        onClick={onClose}
        className="absolute right-4 top-4 z-30 inline-flex h-[44px] w-[44px] items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>

      {canGoPrev && onNavigate && (
        <button
          type="button"
          aria-label={isZh ? "上一项" : "Previous"}
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(seriesMedia![currentIndex - 1]);
          }}
          className="absolute left-4 top-1/2 z-30 inline-flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}
      {canGoNext && onNavigate && (
        <button
          type="button"
          aria-label={isZh ? "下一项" : "Next"}
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(seriesMedia![currentIndex + 1]);
          }}
          className="absolute right-4 top-1/2 z-30 inline-flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      <div
        className="relative flex h-full w-full flex-col items-center justify-center p-4 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex min-h-0 w-full flex-1 items-center justify-center">
          {isVideo ? (
            <video
              src={media.path}
              poster={media.thumbnail}
              className="h-auto max-h-[calc(100vh-200px)] w-auto max-w-full rounded-lg shadow-2xl"
              autoPlay
              loop
              muted
              playsInline
              controls
              controlsList="nodownload"
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : (
            <img
              src={media.path}
              alt={media.name[lang] || media.name["zh-CN"]}
              className="h-auto max-h-[calc(100vh-200px)] w-auto max-w-full rounded-lg object-contain shadow-2xl"
              onContextMenu={(e) => e.preventDefault()}
              draggable={false}
            />
          )}
        </div>

        <div className="mt-4 w-full max-w-2xl rounded-2xl border border-white/15 bg-black/75 p-4 backdrop-blur-md">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-white">
                {media.name[lang] || media.name["zh-CN"]}
              </h3>
              <p className="mt-1 text-sm text-white/75">
                {media.description[lang] || media.description["zh-CN"]}
              </p>
            </div>
            <span className="flex-shrink-0 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white">
              {media.polarizationSystem === "crossed"
                ? isZh
                  ? "正交偏振"
                  : "Crossed"
                : media.polarizationSystem === "parallel"
                  ? isZh
                    ? "平行偏振"
                    : "Parallel"
                  : isZh
                    ? "正视图"
                    : "Front View"}
            </span>
          </div>

          {seriesMedia && seriesMedia.length > 1 && (
            <div className="mt-3 flex items-center justify-center border-t border-white/15 pt-3">
              <span className="text-sm tabular-nums text-white/70">
                {currentIndex + 1} / {seriesMedia.length}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== Series Detail View =====
interface SeriesDetailProps {
  series: CulturalSeries;
  onBack: () => void;
}

function SeriesDetail({ series, onBack }: SeriesDetailProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const isZh = lang.startsWith("zh");

  const [selectedMedia, setSelectedMedia] = useState<CulturalMedia | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterType, setFilterType] = useState<"all" | "image" | "video">("all");

  const allSeriesMedia = useMemo(() => getMediaBySeries(series.id), [series.id]);
  const media = useMemo(() => {
    if (filterType === "all") return allSeriesMedia;
    return allSeriesMedia.filter((m) => m.type === filterType);
  }, [allSeriesMedia, filterType]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className="glass-button inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isZh ? "返回系列列表" : "Back"}</span>
        </button>
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-xl font-bold text-[var(--paper-foreground)]">
            {series.name[lang] || series.name["zh-CN"]}
          </h2>
          <span className="text-sm tabular-nums text-[var(--glass-text-muted)]">
            {media.length} {isZh ? "项" : "items"}
          </span>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="媒体类型筛选">
          {(["all", "image", "video"] as const).map((type) => {
            const active = filterType === type;
            return (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterType(type)}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-colors",
                  active
                    ? "glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)]"
                    : "border-[var(--glass-stroke)] bg-transparent text-[var(--glass-text-muted)] hover:text-[var(--paper-foreground)]",
                )}
              >
                {type === "all" && <span>{isZh ? "全部" : "All"}</span>}
                {type === "image" && (
                  <>
                    <ImageIcon className="h-4 w-4" />
                    <span>{isZh ? "图片" : "Images"}</span>
                  </>
                )}
                {type === "video" && (
                  <>
                    <Video className="h-4 w-4" />
                    <span>{isZh ? "视频" : "Videos"}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={isZh ? "网格视图" : "Grid view"}
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={cn(
              "inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors",
              viewMode === "grid"
                ? "glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)]"
                : "border-transparent text-[var(--glass-text-muted)] hover:text-[var(--paper-foreground)]",
            )}
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={isZh ? "列表视图" : "List view"}
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors",
              viewMode === "list"
                ? "glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)]"
                : "border-transparent text-[var(--glass-text-muted)] hover:text-[var(--paper-foreground)]",
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((item) => (
            <MediaCard
              key={item.id}
              media={item}
              onClick={() => setSelectedMedia(item)}
              viewMode="grid"
            />
          ))}
        </div>
      ) : (
        <div className="glass-panel divide-y divide-[var(--paper-border)] overflow-hidden rounded-2xl border border-[var(--glass-stroke)]">
          {media.map((item) => (
            <MediaCard
              key={item.id}
              media={item}
              onClick={() => setSelectedMedia(item)}
              viewMode="list"
            />
          ))}
        </div>
      )}

      <MediaModal
        media={selectedMedia}
        onClose={() => setSelectedMedia(null)}
        seriesMedia={allSeriesMedia}
        onNavigate={setSelectedMedia}
      />
    </>
  );
}

// ===== Main Cultural Showcase Component =====
export function CulturalShowcase() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith("zh");

  const [selectedSeries, setSelectedSeries] = useState<CulturalSeries | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<CulturalMedia | null>(null);

  const featuredMedia = useMemo(() => getFeaturedMedia(), []);
  const displayedFeatured = useMemo(() => featuredMedia.slice(0, 8), [featuredMedia]);

  if (selectedSeries) {
    return (
      <SeriesDetail
        series={selectedSeries}
        onBack={() => setSelectedSeries(null)}
      />
    );
  }

  return (
    <div className="space-y-10">
      {/* Featured Media Section */}
      <section aria-labelledby="cultural-featured-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-[var(--paper-accent)]" strokeWidth={1.75} aria-hidden="true" />
            <h2 id="cultural-featured-heading" className="text-lg font-semibold text-[var(--paper-foreground)]">
              {isZh ? "精选作品" : "Featured Works"}
            </h2>
            <span className="rounded-full bg-[var(--glass-chip)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-[var(--glass-text-muted)]">
              {displayedFeatured.length}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {displayedFeatured.map((item) => (
            <MediaCard
              key={item.id}
              media={item}
              onClick={() => setSelectedMedia(item)}
              viewMode="grid"
            />
          ))}
        </div>
      </section>

      {/* Series Section */}
      <section aria-labelledby="cultural-series-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[var(--paper-accent)]" strokeWidth={1.75} aria-hidden="true" />
            <h2 id="cultural-series-heading" className="text-lg font-semibold text-[var(--paper-foreground)]">
              {isZh ? "作品系列" : "Art Series"}
            </h2>
            <span className="rounded-full bg-[var(--glass-chip)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-[var(--glass-text-muted)]">
              {CULTURAL_SERIES.length}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CULTURAL_SERIES.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              onClick={() => setSelectedSeries(series)}
            />
          ))}
        </div>
      </section>

      <MediaModal
        media={selectedMedia}
        onClose={() => setSelectedMedia(null)}
      />
    </div>
  );
}
