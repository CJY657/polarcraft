import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/classNames";
import { ChevronLeft, Eye, Heart, Share2, Calendar } from "lucide-react";
import { getWorkById, type GalleryWork } from "@/data/gallery";
import { courseApi } from "@/lib/course.service";
import {
  isGalleryResultCourse,
  mapCourseToGalleryWork,
  parseGalleryCourseWorkId,
} from "@/feature/gallery/courseResults";
import { DiscussionImageLightbox } from "@/components/discussion/DiscussionImageLightbox";
import { WorkCover } from "../card/WorkCover";
import { RecordSection } from "../record/RecordSection";
import { MediaGallery } from "../media/MediaGallery";
import { PersistentHeader } from "@/components/shared";

type DetailTab = "overview" | "record" | "media";
type WorkDetailLocationState = {
  from?: "gallery" | "lab";
  work?: GalleryWork;
};

export function WorkDetailPage() {
  const { t, i18n } = useTranslation();
  const { workId } = useParams<{ workId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [liked, setLiked] = useState(false);
  const [fetchedWork, setFetchedWork] = useState<GalleryWork | null>(null);
  const [isWorkLoading, setIsWorkLoading] = useState(false);
  const [workError, setWorkError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt: string } | null>(null);

  const routeState = location.state as WorkDetailLocationState | null;
  const localWork = workId ? getWorkById(workId) : undefined;
  const routeStateWork = routeState?.work;
  const stateWork = routeStateWork?.id === workId ? routeStateWork : undefined;
  const courseWorkId = workId ? parseGalleryCourseWorkId(workId) : null;
  const work = localWork ?? stateWork ?? fetchedWork;
  const isZh = i18n.language.startsWith("zh");

  useEffect(() => {
    if (localWork || stateWork || !courseWorkId) {
      setFetchedWork(null);
      setIsWorkLoading(false);
      setWorkError(null);
      return;
    }

    let isCancelled = false;

    setFetchedWork(null);
    setIsWorkLoading(true);
    setWorkError(null);

    courseApi
      .getPublicCourse(courseWorkId.courseId)
      .then((course) => {
        if (isCancelled) {
          return;
        }

        const nextWork = mapCourseToGalleryWork(course);
        if (!isGalleryResultCourse(course) || nextWork.id !== workId) {
          setWorkError("成果不存在");
          return;
        }

        setFetchedWork(nextWork);
      })
      .catch((error: unknown) => {
        if (isCancelled) {
          return;
        }

        setWorkError(error instanceof Error ? error.message : "成果加载失败");
      })
      .finally(() => {
        if (!isCancelled) {
          setIsWorkLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [courseWorkId?.courseId, localWork, stateWork, workId]);

  // Determine back route based on navigation state or work status
  const from =
    routeState?.from ??
    (work?.status === "public" ? "gallery" : "lab");
  const backRoute = from === "lab" ? "/lab" : "/gallery";

  if (!work) {
    return (
      <div className="glass-page flex min-h-screen items-center justify-center px-4">
        <div className="glass-panel rounded-2xl border border-[var(--glass-stroke)] p-8 text-center">
          <p
            className={cn(
              "text-lg text-[var(--glass-text-muted)]",
              !isWorkLoading && "mb-4",
            )}
          >
            {isWorkLoading ? "成果加载中" : workError ?? t("works.noWorks")}
          </p>
          {!isWorkLoading && (
            <button
              onClick={() => navigate(backRoute)}
              className="glass-button glass-button-primary inline-flex min-h-[44px] items-center justify-center rounded-xl px-6 text-sm font-medium"
            >
              {t("common.back")}
            </button>
          )}
        </div>
      </div>
    );
  }

  // 动态生成标签页
  const tabs = [
    { id: "overview" as const, label: { "zh-CN": t("works.tabs.overview") } },
    ...(work.recordEntries?.length
      ? [
          {
            id: "record" as const,
            label: { "zh-CN": t("works.tabs.recordCount", { count: work.recordEntries.length }) },
          },
        ]
      : []),
    ...(work.mediaResources?.length
      ? [
          {
            id: "media" as const,
            label: { "zh-CN": t("works.tabs.mediaCount", { count: work.mediaResources.length }) },
          },
        ]
      : []),
  ];

  const handleLike = () => {
    setLiked(!liked);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: work.title[i18n.language] || work.title["zh-CN"],
        text: work.description[i18n.language] || work.description["zh-CN"],
        url: window.location.href,
      });
    }
  };

  return (
    <div className="glass-page min-h-screen">
      <PersistentHeader className="sticky top-0 z-50" />

      {/* Sticky Header */}
      <div className="border-b border-[var(--paper-border)] bg-[var(--paper-bg)]">
        <div>
          <div className="mx-auto max-w-7xl px-4 py-4">
            {/* 返回按钮 */}
            <button
              type="button"
              onClick={() => navigate(backRoute)}
              className="glass-button mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-medium"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t("works.back")}</span>
            </button>

            {/* 作品头部信息 */}
            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              {/* 封面图 */}
              <WorkCover
                work={work}
                hideTitleText
                className="h-48 w-full flex-shrink-0 rounded-2xl border border-[var(--glass-stroke)] md:w-64"
              />

              {/* 作品信息 */}
              <div className="flex-1">
                {/* 标题和副标题 */}
                <h1
                  className="mb-2 text-2xl font-bold text-[var(--paper-foreground)] md:text-3xl"
                  style={{ fontFamily: "var(--font-ui-display)" }}
                >
                  {work.title[i18n.language] || work.title["zh-CN"]}
                </h1>

                {work.subtitle && (
                  <p className="mb-3 text-sm text-[var(--glass-text-muted)]">
                    {work.subtitle[i18n.language] || work.subtitle["zh-CN"]}
                  </p>
                )}

                {/* 作者信息 */}
                <div className="mb-4 flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--glass-text-muted)]">
                      {t("works.authors")}:
                    </span>
                    <span className="font-medium text-[var(--paper-foreground)]">
                      {work.authors.map((a) => a.name[i18n.language] || a.name["zh-CN"]).join(", ")}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[var(--glass-text-muted)]" aria-hidden="true" />
                    <span className="tabular-nums text-[var(--glass-text-muted)]">
                      {new Date(work.createdAt).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleLike}
                    className={cn(
                      "inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm transition-colors",
                      liked
                        ? "border-[var(--paper-accent)] bg-[var(--paper-accent-soft)] text-[var(--paper-foreground)]"
                        : "glass-button",
                    )}
                    aria-pressed={liked}
                  >
                    <Heart className={cn("h-4 w-4", liked && "fill-current")} aria-hidden="true" />
                    <span className="tabular-nums">{liked ? work.likes + 1 : work.likes}</span>
                  </button>

                  <button
                    onClick={handleShare}
                    className="glass-button inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t("works.actions.share")}</span>
                  </button>

                  <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--glass-chip)] px-4 text-sm text-[var(--glass-text-muted)]">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span className="tabular-nums">{t("works.actions.viewCount", { count: work.views })}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 标签页 */}
            <div className="mx-auto mt-6 max-w-7xl pb-4">
              <div role="tablist" aria-label="成果详情分类" className="glass-panel flex gap-1.5 overflow-x-auto rounded-2xl p-1.5">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm font-medium transition-colors",
                        isActive
                          ? "glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)] shadow-[var(--clay-shadow-soft)]"
                          : "border-transparent text-[var(--glass-text-muted)] hover:border-[var(--glass-stroke)] hover:bg-[var(--paper-accent-soft)] hover:text-[var(--paper-foreground)]",
                      )}
                    >
                      {(tab.label as Record<string, string>)[i18n.language] || tab.label["zh-CN"]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 内容区域 */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === "overview" && (
          <div className="glass-panel rounded-2xl border border-[var(--glass-stroke)] p-6">
            <h2 className="mb-4 text-xl font-bold text-[var(--paper-foreground)]">
              {t("works.overview.title")}
            </h2>
            <p className="mb-6 whitespace-pre-line leading-relaxed text-[var(--paper-foreground)]">
              {work.description[i18n.language] || work.description["zh-CN"]}
            </p>

            {/* 画廊预览 */}
            {work.gallery && work.gallery.length > 0 && (
              <div>
                <h3 className="mb-4 text-lg font-semibold text-[var(--paper-foreground)]">
                  {t("works.overview.projectShowcase")}
                </h3>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {work.gallery.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`Gallery ${idx + 1}`}
                      className="w-full cursor-pointer rounded-xl border border-[var(--glass-stroke)] object-contain transition-transform hover:scale-[1.02] motion-reduce:transition-none"
                      onClick={() => setLightboxImage({ url: img, alt: `Gallery ${idx + 1}` })}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "record" && work.recordEntries && (
          <RecordSection entries={work.recordEntries} />
        )}

        {activeTab === "media" && work.mediaResources && (
          <MediaGallery media={work.mediaResources} />
        )}
      </main>

      <DiscussionImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
        labels={{
          close: isZh ? "关闭大图预览" : "Close image preview",
          zoomIn: isZh ? "放大" : "Zoom",
          zoomOut: isZh ? "还原" : "Reset",
          zoomInAriaLabel: isZh ? "放大图片" : "Zoom in image",
          zoomOutAriaLabel: isZh ? "还原图片" : "Reset image",
          hint: isZh ? "点击图片可切换放大/还原" : "Click image to zoom in/out",
          zoomedHint: isZh ? "拖动查看细节，点击图片可还原" : "Drag to pan and click image to reset",
        }}
      />
    </div>
  );
}
