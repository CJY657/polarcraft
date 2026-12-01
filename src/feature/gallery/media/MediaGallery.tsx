import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Image, Video, File, Download } from "lucide-react";
import { DiscussionImageLightbox } from "@/components/discussion/DiscussionImageLightbox";
import type { GalleryMedia, GalleryMediaType } from "@/data/gallery";

interface MediaGalleryProps {
  media: GalleryMedia[];
}

interface MediaTypeConfig {
  icon: React.ReactNode;
  tone: string;
  label: string;
}

function getMediaTypeConfig(t: (key: string) => string): Record<GalleryMediaType, MediaTypeConfig> {
  return {
    image: {
      icon: <Image className="h-5 w-5" />,
      tone: "bg-[var(--clay-mint)] text-[var(--clay-ink)]",
      label: t("works.media.types.image"),
    },
    video: {
      icon: <Video className="h-5 w-5" />,
      tone: "bg-[var(--clay-lavender)] text-[var(--clay-ink)]",
      label: t("works.media.types.video"),
    },
    pdf: {
      icon: <FileText className="h-5 w-5" />,
      tone: "bg-[var(--clay-coral)] text-[var(--clay-ink)]",
      label: t("works.media.types.pdf"),
    },
    pptx: {
      icon: <FileText className="h-5 w-5" />,
      tone: "bg-[var(--clay-ochre)] text-[var(--clay-ink)]",
      label: t("works.media.types.pptx"),
    },
    docx: {
      icon: <FileText className="h-5 w-5" />,
      tone: "bg-[var(--clay-peach)] text-[var(--clay-ink)]",
      label: t("works.media.types.docx"),
    },
    markdown: {
      icon: <FileText className="h-5 w-5" />,
      tone: "bg-[var(--clay-surface-strong)] text-[var(--clay-ink)]",
      label: t("works.media.types.markdown"),
    },
    matlab: {
      icon: <File className="h-5 w-5" />,
      tone: "bg-[var(--clay-ochre)] text-[var(--clay-ink)]",
      label: t("works.media.types.matlab"),
    },
    other: {
      icon: <File className="h-5 w-5" />,
      tone: "bg-[var(--glass-chip)] text-[var(--paper-foreground)]",
      label: t("works.media.types.other"),
    },
  };
}

export function MediaGallery({ media }: MediaGalleryProps) {
  const { t, i18n } = useTranslation();
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt: string } | null>(null);
  const mediaTypeConfig = getMediaTypeConfig(t);
  const isZh = i18n.language.startsWith("zh");

  const handleDownload = async (mediaItem: GalleryMedia) => {
    try {
      // 从 URL 中提取文件名
      const fileName = mediaItem.url.split("/").pop() || "download";

      // 创建一个隐藏的 <a> 标签来触发下载
      const link = document.createElement("a");
      link.href = mediaItem.url;
      link.download = fileName;
      link.style.display = "none";

      // 对于跨域资源，尝试使用 fetch 下载
      try {
        const response = await fetch(mediaItem.url);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        link.href = blobUrl;

        document.body.appendChild(link);
        link.click();

        // 清理
        setTimeout(() => {
          document.body.removeChild(link);
          URL.revokeObjectURL(blobUrl);
        }, 100);
      } catch {
        // 如果 fetch 失败，回退到直接打开链接
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error("下载失败:", error);
    }
  };

  return (
    <section className="glass-panel rounded-2xl border border-[var(--glass-stroke)] p-6">
      <h2 className="mb-6 text-xl font-bold text-[var(--paper-foreground)]">
        {t("works.media.title")}
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {media.map((mediaItem) => {
          const config = mediaTypeConfig[mediaItem.type];
          const title = mediaItem.title[i18n.language] || mediaItem.title["zh-CN"];
          const description =
            mediaItem.description?.[i18n.language] || mediaItem.description?.["zh-CN"];

          return (
            <article
              key={mediaItem.id}
              className="rounded-xl border border-[var(--glass-stroke)] bg-[var(--glass-chip)] p-4 transition-colors hover:border-[var(--glass-stroke-strong)]"
            >
              {/* 媒体预览/图标 */}
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${config.tone}`}
                >
                  {config.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 truncate font-semibold text-[var(--paper-foreground)]" title={title}>
                    {title}
                  </h3>

                  {description && (
                    <p className="mb-2 line-clamp-2 text-sm text-[var(--glass-text-muted)]">
                      {description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--glass-text-muted)]">
                    <span className={`rounded-full px-2 py-0.5 font-medium ${config.tone}`}>
                      {config.label}
                    </span>
                    {mediaItem.duration && (
                      <span className="tabular-nums">{formatDuration(mediaItem.duration)}</span>
                    )}
                    {mediaItem.fileSize && (
                      <span className="tabular-nums">{formatFileSize(mediaItem.fileSize)}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="mt-4 flex gap-2">
                {mediaItem.type === "image" ? (
                  <button
                    type="button"
                    className="glass-button glass-button-primary inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-medium"
                    onClick={() => setLightboxImage({ url: mediaItem.url, alt: title })}
                  >
                    {t("works.media.viewImage")}
                  </button>
                ) : mediaItem.type === "video" ? (
                  <button
                    type="button"
                    className="glass-button glass-button-primary inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-medium"
                    onClick={() => {
                      /* TODO: 播放视频 */
                    }}
                  >
                    {t("works.media.playVideo")}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="glass-button inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-medium"
                    onClick={() => window.open(mediaItem.url, "_blank")}
                  >
                    {t("works.media.openFile")}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={isZh ? "下载文件" : "Download file"}
                  className="glass-button inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl"
                  onClick={() => handleDownload(mediaItem)}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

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
    </section>
  );
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
