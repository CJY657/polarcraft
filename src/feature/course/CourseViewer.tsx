/**
 * CourseViewer - 课程内容查看器
 *
 * 支持显示 PPTX、图片、视频等多种媒体类型
 */

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  Globe,
  Image as ImageIcon,
  FileText,
  Download,
  Maximize2,
  Minimize2,
  Clock,
  ListTree,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
} from "lucide-react";
import type { CourseData, MediaResource, MediaType, PdfHyperlink } from "@/data/courses";
import {
  buildMediaReferenceMap,
  extractReferenceKeysFromText,
  normalizeMediaReferenceText,
} from "./mediaReference";
import { ExperimentDiscussionSection } from "./ExperimentDiscussionSection";
import { ExperimentCurriculumDrawer } from "./ExperimentCurriculumDrawer";
import {
  ExperimentCurriculumTree,
  type ExperimentCurriculumNavigation,
} from "./ExperimentCurriculumTree";
import {
  buildExperimentalDataFiles,
  buildPresentationFiles,
  findAdjacentExperiments,
  type ExperimentFile,
  type ExperimentSummary,
} from "./experimentHierarchy";
import { getPptPdfFallbackUrl, hasPdfSidecar } from "./pptMedia";
import { resolveApiEndpoint } from "@/lib/api";
import { getKnowledgeTagLabel, normalizeKnowledgeTag } from "@/lib/course.service";

const PdfViewer = lazy(() => import("./PdfViewer"));

interface CourseViewerProps {
  course: CourseData;
  theme: "dark" | "light";
  canDownloadResources?: boolean;
  backPath?: string;
  backLabel?: string;
  /**
   * 实验或前沿应用工作台的层级导航；不传时保持独立查看器行为。
   */
  navigation?: ExperimentCurriculumNavigation;
  /** 交互课件独占工作区时通知父级（用于隐藏站点悬浮按钮，避免遮挡课件右下角） */
  onHtmlWorkspaceChange?: (active: boolean) => void;
  /** 实验反馈入口（层级导航模式下显示在课件标题行） */
  feedbackHref?: string;
}

// 媒体类型图标映射
const MEDIA_TYPE_ICONS: Record<MediaType, React.ReactNode> = {
  pptx: <FileText className="h-5 w-5" />,
  pdf: <FileText className="h-5 w-5" />,
  image: <ImageIcon className="h-5 w-5" />,
  video: <Play className="h-5 w-5" />,
  html: <Globe className="h-5 w-5" />,
};

// 媒体类型颜色
const MEDIA_TYPE_COLORS: Record<MediaType, string> = {
  pptx: "#F59E0B",
  pdf: "#DC2626",
  image: "#8B5CF6",
  video: "#EF4444",
  html: "#0EA5E9",
};

const FOCUS_RING_CLASS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-ink";
const ICON_BUTTON_CLASS = `inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-exp-muted transition-colors duration-150 ease-exp hover:bg-exp-ink/5 hover:text-exp-ink ${FOCUS_RING_CLASS}`;
const TEXT_ACTION_CLASS = `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-exp-body transition-colors duration-150 ease-exp hover:bg-exp-ink/5 hover:text-exp-ink ${FOCUS_RING_CLASS}`;
// 翻页控件可能压在幻灯片内容上，用墨色底保证在任何页面配色上都可读
const DECK_CONTROL_BUTTON_CLASS =
  "inline-flex h-7 w-7 items-center justify-center rounded text-white transition-colors duration-150 ease-exp hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent";
// 翻页条 h-9 加上与幻灯片之间的 gap-3，计算幻灯片尺寸时要先扣掉
const DECK_CONTROLS_SPACE = 48;
const OVERLAY_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-white transition-colors duration-150 ease-exp hover:bg-black/85";

function formatDuration(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// PPTX Previewer instance type
interface PptxPreviewerInstance {
  preview: (data: ArrayBuffer) => Promise<unknown>;
  load?: (data: ArrayBuffer) => Promise<unknown>;
  renderSingleSlide?: (pageIndex: number) => void;
  destroy?: () => void;
}

interface PptxSlide {
  nodes?: unknown[];
}

interface PptxDocument {
  width?: number;
  height?: number;
  slides?: PptxSlide[];
}

type PptRenderMode = "checking" | "pdf" | "pptx";

type PptxPreviewModule = typeof import("pptx-preview");

const DEFAULT_PPT_ASPECT_RATIO = 16 / 9;
const MOBILE_PRESENTATION_MAX_WIDTH = 767;
let pptxPreviewModulePromise: Promise<PptxPreviewModule> | null = null;
const OPTIMIZED_UNIT2_VIDEO_FILENAMES = new Set([
  "实验-保鲜膜拉伸-平行偏振系统-旋转样品视频.mp4",
  "实验-保鲜膜拉伸-正交偏振系统-旋转样品视频.mp4",
  "实验-打火机烧玻璃-正交偏振系统-长时间观察视频.mp4",
  "实验-透明胶条-平行偏振系统-旋转样品视频.mp4",
  "实验-透明胶条-正交偏振系统-旋转样品视频.mp4",
  "实验-透明胶条（重叠阵列）-正交偏振系统-旋转样品视频.mp4",
  "文创-学院logo-正交偏振系统-旋转样品视频.mp4",
  "文创-辛普森一家丽莎-正交偏振系统-旋转样品视频.mp4",
  "文创-辛普森一家巴特-正交偏振系统-旋转样品视频.mp4",
]);

function loadPptxPreviewModule() {
  if (!pptxPreviewModulePromise) {
    pptxPreviewModulePromise = import("pptx-preview");
  }

  return pptxPreviewModulePromise;
}

function getPreferredMediaUrl(media: MediaResource) {
  if (media.type !== "video") {
    return media.url;
  }

  const matchedFilename = media.url.match(/\/courses\/unit2\/([^/?#]+\.mp4)(?:[?#].*)?$/)?.[1];
  if (!matchedFilename) {
    return media.url;
  }

  let decodedFilename = matchedFilename;
  try {
    decodedFilename = decodeURIComponent(matchedFilename);
  } catch {
    decodedFilename = matchedFilename;
  }

  if (!OPTIMIZED_UNIT2_VIDEO_FILENAMES.has(decodedFilename)) {
    return media.url;
  }

  return `/videos/chromatic-polarization/${decodedFilename}`;
}

function fitPresentationSize(width: number, height: number, aspectRatio: number) {
  if (width <= 0 || height <= 0) {
    return { width: 0, height: 0 };
  }

  const widthFirstHeight = width / aspectRatio;

  // Prefer filling the available width so the slide doesn't leave a thin strip
  // on the right edge when the aspect-ratio mismatch is only slight.
  if (widthFirstHeight <= height * 1.1) {
    return {
      width: Math.max(0, Math.floor(width)),
      height: Math.max(0, Math.floor(widthFirstHeight)),
    };
  }

  const fittedWidth = Math.min(width, height * aspectRatio);
  const fittedHeight = fittedWidth / aspectRatio;

  return {
    width: Math.max(0, Math.floor(fittedWidth)),
    height: Math.max(0, Math.floor(fittedHeight)),
  };
}

function isMobilePresentationViewport() {
  return (
    typeof window !== "undefined" &&
    Math.min(window.innerWidth, window.innerHeight) <= MOBILE_PRESENTATION_MAX_WIDTH
  );
}

function collectReferenceKeysFromPptNode(
  node: unknown,
  referenceKeys: Set<string>,
  visited: WeakSet<object>,
) {
  if (typeof node === "string") {
    extractReferenceKeysFromText(node).forEach((referenceKey) => {
      referenceKeys.add(referenceKey);
    });
    return;
  }

  if (!node || typeof node !== "object") {
    return;
  }

  if (visited.has(node)) {
    return;
  }

  visited.add(node);

  if (Array.isArray(node)) {
    node.forEach((item) => collectReferenceKeysFromPptNode(item, referenceKeys, visited));
    return;
  }

  const record = node as Record<string, unknown>;

  collectReferenceKeysFromPptNode(record.text, referenceKeys, visited);
  collectReferenceKeysFromPptNode(record.textBody, referenceKeys, visited);
  collectReferenceKeysFromPptNode(record.paragraphs, referenceKeys, visited);
  collectReferenceKeysFromPptNode(record.rows, referenceKeys, visited);
  collectReferenceKeysFromPptNode(record.nodes, referenceKeys, visited);
  collectReferenceKeysFromPptNode(record.children, referenceKeys, visited);
}

function buildPptReferencePageMap(documentInfo: PptxDocument, mediaList: MediaResource[]) {
  const referenceMap = buildMediaReferenceMap(mediaList);
  if (Object.keys(referenceMap).length === 0) {
    return {};
  }

  const pageMap: Record<string, number> = {};

  documentInfo.slides?.forEach((slide, slideIndex) => {
    const foundReferenceKeys = new Set<string>();
    collectReferenceKeysFromPptNode(
      slide.nodes ?? slide,
      foundReferenceKeys,
      new WeakSet<object>(),
    );

    foundReferenceKeys.forEach((referenceKey) => {
      const targetMediaId = referenceMap[referenceKey];
      if (targetMediaId && pageMap[targetMediaId] == null) {
        pageMap[targetMediaId] = slideIndex + 1;
      }
    });
  });

  return pageMap;
}

async function detectPptReferencePageMap(arrayBuffer: ArrayBuffer, mediaList: MediaResource[]) {
  if (mediaList.length === 0) {
    return {};
  }

  const scratchHost = document.createElement("div");
  const { init } = await loadPptxPreviewModule();
  const scratchPreviewer = init(scratchHost, {
    width: 1,
    height: 1,
    mode: "slide",
  }) as PptxPreviewerInstance;

  try {
    const documentInfo = (await scratchPreviewer.load?.(arrayBuffer)) as PptxDocument | undefined;
    if (!documentInfo) {
      return {};
    }

    return buildPptReferencePageMap(documentInfo, mediaList);
  } finally {
    scratchPreviewer.destroy?.();
    scratchHost.remove();
  }
}

// PPTX Viewer Component
interface PptxViewerProps {
  url: string;
  downloadUrl?: string;
  canDownload?: boolean;
  preferredPdfUrl?: string;
  theme: "dark" | "light";
  hyperlinks?: PdfHyperlink[];
  onHyperlinkClick?: (targetMediaId: string) => void;
  getHyperlinkTitle?: (targetMediaId: string) => string;
  mediaList?: MediaResource[];
  linkedMediaId?: string | null;
  linkedMediaNonce?: number;
  activeMediaId?: string | null;
}

function PptxViewer({
  url,
  downloadUrl,
  canDownload = false,
  preferredPdfUrl,
  theme,
  hyperlinks = [],
  onHyperlinkClick,
  getHyperlinkTitle,
  mediaList = [],
  linkedMediaId = null,
  linkedMediaNonce = 0,
  activeMediaId = null,
}: PptxViewerProps) {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith("zh");
  const loadingLabel = isZh ? "正在加载课件" : "Loading presentation";
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const previewerRef = useRef<PptxPreviewerInstance | null>(null);
  const renderVersionRef = useRef(0);
  const renderPresentationRef = useRef<
    (arrayBuffer: ArrayBuffer, preferredPage?: number) => Promise<void>
  >(async () => {});
  const currentPageRef = useRef(1);
  const onHyperlinkClickRef = useRef(onHyperlinkClick);
  const getHyperlinkTitleRef = useRef(getHyperlinkTitle);
  const mediaReferenceMapRef = useRef<Record<string, string>>({});
  const [aspectRatio, setAspectRatio] = useState(DEFAULT_PPT_ASPECT_RATIO);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [renderMode, setRenderMode] = useState<PptRenderMode>("checking");
  const [pdfFallbackUrl, setPdfFallbackUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [detectedPageMap, setDetectedPageMap] = useState<Record<string, number>>({});
  const [isMobilePresentation, setIsMobilePresentation] = useState(isMobilePresentationViewport);
  const currentPageHyperlinks = hyperlinks.filter((hyperlink) => hyperlink.page === currentPage);
  const mediaReferenceSignature = mediaList
    .map(
      (media) =>
        `${media.id}:${media.url}:${media.title["zh-CN"] || ""}:${media.title["en-US"] || ""}`,
    )
    .join("|");

  const cachedDataRef = useRef<ArrayBuffer | null>(null);
  mediaReferenceMapRef.current = buildMediaReferenceMap(mediaList);
  currentPageRef.current = currentPage;

  const getLinkedMediaPage = (targetMediaId: string) => {
    const configuredHyperlink = hyperlinks.find(
      (hyperlink) => hyperlink.targetMediaId === targetMediaId,
    );
    if (configuredHyperlink) {
      return configuredHyperlink.page;
    }

    return detectedPageMap[targetMediaId] ?? null;
  };

  useEffect(() => {
    onHyperlinkClickRef.current = onHyperlinkClick;
    getHyperlinkTitleRef.current = getHyperlinkTitle;
  }, [onHyperlinkClick, getHyperlinkTitle]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobilePresentation(isMobilePresentationViewport());
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    const nextPdfFallbackUrl = preferredPdfUrl || getPptPdfFallbackUrl(url);

    cachedDataRef.current = null;
    renderVersionRef.current += 1;
    setAspectRatio(DEFAULT_PPT_ASPECT_RATIO);
    setStageSize({ width: 0, height: 0 });
    setCurrentPage(1);
    setTotalPages(0);
    setDetectedPageMap({});
    setError(null);
    setIsLoading(true);
    setPdfFallbackUrl(nextPdfFallbackUrl);
    setRenderMode("checking");

    const detectRenderMode = async () => {
      if (!nextPdfFallbackUrl) {
        if (!isCancelled) {
          setRenderMode("pptx");
        }
        return;
      }

      const hasPdfFallback = await hasPdfSidecar(nextPdfFallbackUrl);
      if (!isCancelled && hasPdfFallback) {
        setRenderMode("pdf");
        setIsLoading(false);
        return;
      }

      if (!isCancelled) {
        setRenderMode("pptx");
      }
    };

    void detectRenderMode();

    return () => {
      isCancelled = true;
    };
  }, [mediaReferenceSignature, preferredPdfUrl, url]);

  useEffect(() => {
    if (renderMode === "pptx") {
      return;
    }

    previewerRef.current?.destroy?.();
    previewerRef.current = null;

    if (containerRef.current) {
      containerRef.current.innerHTML = "";
    }
  }, [renderMode]);

  useEffect(() => {
    if (renderMode !== "pptx" || !containerRef.current) {
      return;
    }

    const container = containerRef.current;
    const handleNativeLinkClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a");
      if (!anchor || !container.contains(anchor)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const normalizedText = normalizeMediaReferenceText(anchor.textContent || "");
      const [referenceKey] = extractReferenceKeysFromText(normalizedText);
      const targetMediaId = referenceKey ? mediaReferenceMapRef.current[referenceKey] : null;

      if (targetMediaId) {
        onHyperlinkClickRef.current?.(targetMediaId);
      }
    };

    container.addEventListener("click", handleNativeLinkClick, true);

    return () => {
      container.removeEventListener("click", handleNativeLinkClick, true);
    };
  }, [mediaReferenceSignature, renderMode]);

  const decorateRenderedSlide = () => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const previewWrapper = container.querySelector<HTMLElement>(".pptx-preview-wrapper");
    if (previewWrapper) {
      previewWrapper.style.width = "100%";
      previewWrapper.style.height = "100%";
      previewWrapper.style.margin = "0";
      previewWrapper.style.background = "transparent";
      previewWrapper.style.overflow = "hidden";
      previewWrapper.style.padding = "0";
    }

    container
      .querySelectorAll<HTMLElement>(".pptx-preview-wrapper-next, .pptx-preview-wrapper-pagination")
      .forEach((element) => {
        element.style.display = "none";
      });

    container
      .querySelectorAll<HTMLElement>(".pptx-preview-slide-wrapper")
      .forEach((slideWrapper) => {
        slideWrapper.style.width = "100%";
        slideWrapper.style.height = "100%";
        slideWrapper.style.margin = "0";
        slideWrapper.style.background = "transparent";
        slideWrapper.style.overflow = "hidden";
        slideWrapper.style.borderRadius = "0";
        slideWrapper.style.boxShadow = "none";
      });

    container
      .querySelectorAll<HTMLElement>(".pptx-preview-slide-wrapper p")
      .forEach((paragraph) => {
        const normalizedText = (paragraph.textContent || "").replace(/\s+/g, "");
        const [referenceKey] = extractReferenceKeysFromText(normalizedText);
        const targetMediaId = referenceKey ? mediaReferenceMapRef.current[referenceKey] : null;

        if (!targetMediaId) {
          paragraph.classList.remove("pptx-linked-paragraph");
          paragraph.classList.remove("pptx-linked-paragraph-active");
          paragraph.onclick = null;
          paragraph.onkeydown = null;
          paragraph.removeAttribute("role");
          paragraph.removeAttribute("tabindex");
          paragraph.removeAttribute("title");
          paragraph.removeAttribute("data-target-media-id");
          return;
        }

        paragraph.classList.add("pptx-linked-paragraph");
        paragraph.classList.remove("pptx-linked-paragraph-active");
        paragraph.dataset.targetMediaId = targetMediaId;
        paragraph.setAttribute("role", "button");
        paragraph.setAttribute("tabindex", "0");
        paragraph.setAttribute(
          "title",
          getHyperlinkTitleRef.current?.(targetMediaId) || targetMediaId,
        );
        paragraph.onclick = (event) => {
          event.preventDefault();
          event.stopPropagation();
          onHyperlinkClickRef.current?.(targetMediaId);
        };
        paragraph.onkeydown = (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            onHyperlinkClickRef.current?.(targetMediaId);
          }
        };
      });
  };

  const syncRenderedPage = (page: number) => {
    previewerRef.current?.renderSingleSlide?.(page - 1);
    window.requestAnimationFrame(() => {
      decorateRenderedSlide();
    });
  };

  renderPresentationRef.current = async (arrayBuffer: ArrayBuffer, preferredPage = 1) => {
    const previewer = previewerRef.current;
    if (!previewer) {
      return;
    }

    const renderVersion = ++renderVersionRef.current;

    try {
      const documentInfo = (await previewer.preview(arrayBuffer)) as PptxDocument;

      if (renderVersion !== renderVersionRef.current) {
        return;
      }

      const nextAspectRatio =
        documentInfo.width && documentInfo.height
          ? documentInfo.width / documentInfo.height
          : DEFAULT_PPT_ASPECT_RATIO;
      const slideCount = documentInfo.slides?.length ?? 0;
      const safePage = Math.min(Math.max(preferredPage, 1), Math.max(slideCount, 1));

      if (Math.abs(nextAspectRatio - aspectRatio) > 0.001) {
        setAspectRatio(nextAspectRatio);
      }

      setTotalPages(slideCount);
      setCurrentPage(safePage);
      syncRenderedPage(safePage);
      setIsLoading(false);
    } catch (err) {
      console.error("Error rendering PPTX:", err);
      setError(err instanceof Error ? err.message : "Unknown error");
      setIsLoading(false);
    }
  };

  const nextPage = () => {
    if (currentPage < totalPages) {
      const targetPage = currentPage + 1;
      setCurrentPage(targetPage);
      syncRenderedPage(targetPage);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      const targetPage = currentPage - 1;
      setCurrentPage(targetPage);
      syncRenderedPage(targetPage);
    }
  };

  const setLinkedParagraphActive = (targetMediaId: string, isActive: boolean) => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    container.querySelectorAll<HTMLElement>(".pptx-linked-paragraph").forEach((paragraph) => {
      const matchesTarget = paragraph.dataset.targetMediaId === targetMediaId;
      paragraph.classList.toggle("pptx-linked-paragraph-active", matchesTarget && isActive);
    });
  };

  // 键盘控制翻页
  useEffect(() => {
    if (renderMode !== "pptx") {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        if (currentPage < totalPages) {
          nextPage();
        }
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        if (currentPage > 1) {
          prevPage();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, nextPage, prevPage, renderMode, totalPages]);

  useEffect(() => {
    if (renderMode !== "pptx" || !wrapperRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }

      const nextStageSize = fitPresentationSize(
        entry.contentRect.width,
        Math.max(0, entry.contentRect.height - DECK_CONTROLS_SPACE),
        aspectRatio,
      );

      setStageSize((previousSize) => {
        if (
          previousSize.width === nextStageSize.width &&
          previousSize.height === nextStageSize.height
        ) {
          return previousSize;
        }

        return nextStageSize;
      });
    });

    resizeObserver.observe(wrapperRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [aspectRatio, renderMode]);

  useEffect(() => {
    if (renderMode !== "pptx") {
      return;
    }

    let isCancelled = false;

    const loadPptx = async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to load PPTX: ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();

        cachedDataRef.current = arrayBuffer;

        if (mediaList.length > 0) {
          try {
            const nextPageMap = await detectPptReferencePageMap(arrayBuffer, mediaList);
            if (!isCancelled) {
              setDetectedPageMap(nextPageMap);
            }
          } catch (detectionError) {
            console.error("Error detecting PPTX reference pages:", detectionError);
            if (!isCancelled) {
              setDetectedPageMap({});
            }
          }
        }

        if (!isCancelled && previewerRef.current) {
          await renderPresentationRef.current(arrayBuffer, 1);
        }
      } catch (err) {
        console.error("Error loading PPTX:", err);
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
          setIsLoading(false);
        }
      }
    };

    void loadPptx();

    return () => {
      isCancelled = true;
    };
  }, [mediaReferenceSignature, renderMode, url]);

  useEffect(() => {
    if (renderMode !== "pptx" || !linkedMediaId || linkedMediaNonce <= 0 || totalPages <= 0) {
      return;
    }

    const targetPage = getLinkedMediaPage(linkedMediaId);
    if (!targetPage) {
      return;
    }

    const safePage = Math.min(Math.max(targetPage, 1), totalPages);
    setCurrentPage(safePage);
    syncRenderedPage(safePage);
  }, [detectedPageMap, hyperlinks, linkedMediaId, linkedMediaNonce, renderMode, totalPages]);

  useEffect(() => {
    if (
      renderMode !== "pptx" ||
      !containerRef.current ||
      stageSize.width <= 0 ||
      stageSize.height <= 0
    ) {
      return;
    }

    previewerRef.current?.destroy?.();
    previewerRef.current = null;
    containerRef.current.innerHTML = "";
    let isDisposed = false;

    const initializePreviewer = async () => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const { init } = await loadPptxPreviewModule();
      if (isDisposed || containerRef.current !== container) {
        return;
      }

      previewerRef.current = init(container, {
        width: stageSize.width,
        height: stageSize.height,
        mode: "slide",
      });

      if (cachedDataRef.current) {
        await renderPresentationRef.current(cachedDataRef.current, currentPageRef.current);
      }
    };

    void initializePreviewer();

    return () => {
      isDisposed = true;
      previewerRef.current?.destroy?.();
      previewerRef.current = null;
    };
  }, [renderMode, stageSize.height, stageSize.width]);

  const renderPdfFallback = () => {
    if (!pdfFallbackUrl) {
      return null;
    }

    return (
      <Suspense fallback={<ViewerModuleLoader message={loadingLabel} />}>
        <PdfViewer
          url={pdfFallbackUrl}
          theme={theme}
          presentationMode
          hyperlinks={hyperlinks}
          onHyperlinkClick={onHyperlinkClick}
          mediaList={mediaList}
          linkedMediaId={linkedMediaId}
          linkedMediaNonce={linkedMediaNonce}
        />
      </Suspense>
    );
  };

  if (renderMode === "checking") {
    return <ViewerModuleLoader message={loadingLabel} />;
  }

  if (renderMode === "pdf" && pdfFallbackUrl) {
    return <div className="h-full w-full overflow-hidden">{renderPdfFallback()}</div>;
  }

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl bg-exp-raised p-8 text-center">
        <p className="text-sm text-exp-body">
          {isZh ? "课件加载失败" : "Failed to load presentation"}
        </p>
        {canDownload && downloadUrl && (
          <button
            type="button"
            onClick={() => window.open(downloadUrl, "_blank", "noopener,noreferrer")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-exp-line-strong px-3 text-[13px] font-medium text-exp-ink transition-colors duration-150 ease-exp hover:bg-exp-ink/5"
          >
            <Download className="h-4 w-4" />
            {isZh ? "下载 PPTX" : "Download PPTX"}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="pptx-linked-deck relative flex h-full w-full flex-col items-center justify-start gap-3 overflow-visible"
    >
      <style>
        {`
          .pptx-linked-deck .pptx-linked-paragraph {
            cursor: pointer;
            text-decoration-line: underline;
            text-decoration-thickness: 1px;
            text-underline-offset: 0.2em;
            text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
            transition: text-decoration-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
          }

          .pptx-linked-deck .pptx-linked-paragraph:hover,
          .pptx-linked-deck .pptx-linked-paragraph-active,
          .pptx-linked-deck .pptx-linked-paragraph:focus-visible {
            text-decoration-color: currentColor;
          }

          .pptx-linked-deck .pptx-linked-paragraph:focus-visible {
            outline: 2px solid #0a0a0a;
            outline-offset: 2px;
          }

          .course-hotspot {
            border: 1.5px solid transparent;
            transition:
              border-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
              background-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
          }

          .course-hotspot:hover,
          .course-hotspot:focus-visible,
          .course-hotspot-active {
            border-color: rgba(10, 10, 10, 0.72);
            background-color: rgba(10, 10, 10, 0.04);
          }

          .course-hotspot:focus-visible {
            outline: none;
          }

          .course-hotspot-dot {
            background: #0a0a0a;
            box-shadow: 0 0 0 2px #ffffff;
            opacity: 0.55;
            transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1);
          }

          .course-hotspot:hover .course-hotspot-dot,
          .course-hotspot:focus-visible .course-hotspot-dot,
          .course-hotspot-active .course-hotspot-dot {
            opacity: 1;
          }

          .hotspot-tooltip {
            position: absolute;
            bottom: calc(100% + 8px);
            left: 50%;
            transform: translate(-50%, 4px);
            background: #0a0a0a;
            color: #fffaf0;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 12px;
            line-height: 16px;
            font-weight: 500;
            white-space: nowrap;
            opacity: 0;
            pointer-events: none;
            transition:
              opacity 160ms cubic-bezier(0.22, 1, 0.36, 1),
              transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
            z-index: 50;
          }

          .hotspot-tooltip::after {
            content: "";
            position: absolute;
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            border: 4px solid transparent;
            border-top-color: #0a0a0a;
          }

          .course-hotspot:hover .hotspot-tooltip,
          .course-hotspot:focus-visible .hotspot-tooltip {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        `}
      </style>

      {isLoading && (
        <div className="absolute inset-0 z-10">
          <ViewerModuleLoader message={loadingLabel} />
        </div>
      )}

      <div
        className="relative flex max-h-full max-w-full items-center justify-center overflow-hidden rounded-xl bg-exp-sheet shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-exp-line-strong"
        onClick={() => {
          if (isMobilePresentation && currentPage < totalPages) {
            nextPage();
          }
        }}
        style={{
          width: `${stageSize.width}px`,
          height: `${stageSize.height}px`,
          minHeight: stageSize.height > 0 ? `${stageSize.height}px` : undefined,
        }}
      >
        <div
          ref={containerRef}
          className="h-full w-full"
          style={{ overflow: "hidden" }}
        />

        {!isLoading && currentPageHyperlinks.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10">
            {currentPageHyperlinks.map((hyperlink) => (
              <div
                key={hyperlink.id}
                className="absolute pointer-events-none"
                style={{
                  left: `${hyperlink.x * 100}%`,
                  top: `${hyperlink.y * 100}%`,
                  width: `${hyperlink.width * 100}%`,
                  height: `${hyperlink.height * 100}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <button
                  type="button"
                  className={`course-hotspot relative h-full w-full overflow-visible rounded-lg pointer-events-auto bg-transparent ${
                    hyperlink.targetMediaId === activeMediaId ? "course-hotspot-active" : ""
                  }`}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onHyperlinkClick?.(hyperlink.targetMediaId);
                  }}
                  onPointerEnter={() => setLinkedParagraphActive(hyperlink.targetMediaId, true)}
                  onPointerLeave={() => setLinkedParagraphActive(hyperlink.targetMediaId, false)}
                  onFocus={() => setLinkedParagraphActive(hyperlink.targetMediaId, true)}
                  onBlur={() => setLinkedParagraphActive(hyperlink.targetMediaId, false)}
                >
                  <span className="hotspot-tooltip">
                    {getHyperlinkTitle?.(hyperlink.targetMediaId) || hyperlink.targetMediaId}
                  </span>
                  <span className="course-hotspot-dot pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!isLoading && (
        <div className="relative z-20 flex shrink-0 items-center gap-0.5 rounded-lg bg-black/70 p-1 text-white">
          <button
            type="button"
            onClick={prevPage}
            disabled={currentPage <= 1}
            className={DECK_CONTROL_BUTTON_CLASS}
            title="上一页"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-14 px-1 text-center font-mono text-xs tabular-nums">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={nextPage}
            disabled={currentPage >= totalPages}
            className={DECK_CONTROL_BUTTON_CLASS}
            title="下一页"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function ViewerModuleLoader({ message }: { message: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center gap-2 rounded-xl bg-exp-raised text-[13px] text-exp-muted">
      <Loader2 className="h-4 w-4 animate-spin" />
      {message}
    </div>
  );
}
export function CourseViewer({
  course,
  theme,
  canDownloadResources = false,
  backPath = "/experiments",
  backLabel,
  navigation,
  onHtmlWorkspaceChange,
  feedbackHref,
}: CourseViewerProps) {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language.startsWith("zh");
  const isApplicationCurriculum = navigation?.contentKind === "application";
  const curriculumTitle = isZh
    ? isApplicationCurriculum
      ? "应用目录"
      : "实验目录"
    : isApplicationCurriculum
      ? "Applications"
      : "Curriculum";
  const curriculumCloseLabel = isZh
    ? isApplicationCurriculum
      ? "关闭应用目录"
      : "关闭实验目录"
    : isApplicationCurriculum
      ? "Close applications"
      : "Close curriculum";
  const courseTitle =
    course.title[i18n.language] || course.title["zh-CN"] || course.title["en-US"] || "";
  const fallbackKnowledgeTag = normalizeKnowledgeTag(course.knowledgeTag);
  const getResourceKnowledgeTag = (resource?: { knowledgeTag?: typeof fallbackKnowledgeTag }) =>
    normalizeKnowledgeTag(resource?.knowledgeTag ?? fallbackKnowledgeTag);
  // 资源与所属实验同属一类时不重复标注，只有跨类资源才显示分类
  const renderKnowledgeTag = (knowledgeTag = fallbackKnowledgeTag) =>
    knowledgeTag === fallbackKnowledgeTag ? null : (
      <span className="inline-flex shrink-0 items-center rounded border border-exp-line-strong px-1.5 text-xs leading-5 text-exp-muted">
        {getKnowledgeTagLabel(knowledgeTag, isZh)}
      </span>
    );
  const pdfLoadingLabel = isZh ? "正在加载 PDF" : "Loading PDF";
  const scrollToDiscussion = () => {
    document
      .getElementById("experiment-discussion")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const getMediaDownloadUrl = (media: MediaResource) =>
    resolveApiEndpoint(`/api/courses/media/${encodeURIComponent(media.id)}/download`);
  const getMainSlideDownloadUrl = () =>
    resolveApiEndpoint(`/api/courses/${encodeURIComponent(course.id)}/main-slide/download`);
  const openDownloadUrl = (downloadUrl: string) => {
    window.open(downloadUrl, "_blank", "noopener,noreferrer");
  };

  // 当前选中的媒体（用于超链接联动和非 PPT 降级布局）
  const [selectedMedia, setSelectedMedia] = useState<MediaResource | null>(null);
  // 当前选中的 PPT 资源（用于中间课件区）
  const [selectedPptMedia, setSelectedPptMedia] = useState<MediaResource | null>(null);
  // 预览区是否全屏
  const [isFullscreen, setIsFullscreen] = useState(false);
  // 主 PDF 是否全屏
  const [isMainSlideFullscreen, setIsMainSlideFullscreen] = useState(false);
  // PPT 课件演示是否全屏
  const [isPptFullscreen, setIsPptFullscreen] = useState(false);
  // 移动端实验目录抽屉
  const [isCurriculumDrawerOpen, setIsCurriculumDrawerOpen] = useState(false);
  const [previewPlaybackKey, setPreviewPlaybackKey] = useState(0);
  const [shouldAutoplayPreview, setShouldAutoplayPreview] = useState(false);
  const [linkedMediaId, setLinkedMediaId] = useState<string | null>(null);
  const [linkedMediaNonce, setLinkedMediaNonce] = useState(0);
  const [discussionQuestionResource, setDiscussionQuestionResource] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [discussionQuestionSignal, setDiscussionQuestionSignal] = useState(0);
  const previewSurfaceRef = useRef<HTMLDivElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const playbackPositionRef = useRef<Record<string, number>>({});

  // 获取主 PDF（直接从 mainSlide 字段获取）
  const mainSlide = course.mainSlide;

  // 获取媒体资源列表（PDF 已分离，不再需要过滤）
  const mediaList = course.media;
  const pptMediaList = mediaList.filter((media) => media.type === "pptx");
  const previewMediaList = mediaList.filter((media) => media.type !== "pptx");
  const videoMediaList = previewMediaList.filter((media) => media.type === "video");
  const imageMediaList = previewMediaList.filter((media) => media.type === "image");
  const pdfMediaList = previewMediaList.filter((media) => media.type === "pdf");
  const htmlMediaList = previewMediaList.filter((media) => media.type === "html");
  const hasPptxLayout = pptMediaList.length > 0;
  // 层级导航模式下始终使用双栏工作台（没有 PPT 时由主课件兜底）
  const isNavigationMode = Boolean(navigation);
  const showWorkspaceLayout = isNavigationMode || hasPptxLayout;
  const activePptMedia = selectedPptMedia ?? pptMediaList[0] ?? null;
  // 网页课件只在用户主动点击时展示（独占工作区），不作为默认预览
  const defaultPreviewMedia =
    previewMediaList.find((media) => media.type === "video") ??
    previewMediaList.find((media) => media.type !== "html") ??
    null;
  const activePreviewMedia = selectedMedia ?? defaultPreviewMedia;
  // 交互课件独占整个工作区，PPT 演示区暂时隐藏；点回 PPT 或其他资源即恢复
  const isHtmlWorkspace = activePreviewMedia?.type === "html";
  const hasPreviewPanel = previewMediaList.length > 0;
  useEffect(() => {
    onHtmlWorkspaceChange?.(isHtmlWorkspace);
    return () => onHtmlWorkspaceChange?.(false);
  }, [isHtmlWorkspace, onHtmlWorkspaceChange]);
  const activeHighlightedMediaId = activePreviewMedia?.id ?? null;
  const mediaSignature = mediaList.map((media) => media.id).join("|");
  // 目录中的课件材料与实验数据共用右侧现有展示区
  const curriculumPresentationFiles = buildPresentationFiles(course);
  const curriculumExperimentalDataFiles = buildExperimentalDataFiles(course);
  const usesMainSlidePresentation = Boolean(isNavigationMode && !activePptMedia && mainSlide);
  const activePresentationFileId =
    activePptMedia?.id ?? (usesMainSlidePresentation && mainSlide ? mainSlide.id : null);
  const resourceSummaryChips = [
    {
      key: "pptx",
      count: pptMediaList.length,
      label: isZh ? "个PPT" : "PPT",
      icon: <FileText className="h-3 w-3" />,
      className:
        theme === "dark"
          ? "border-amber-400/20 bg-amber-500/10 text-amber-200"
          : "border-amber-200 bg-amber-50 text-amber-700",
    },
    {
      key: "html",
      count: htmlMediaList.length,
      label: isZh ? "个交互课件" : "interactive",
      icon: <Globe className="h-3 w-3" />,
      className:
        theme === "dark"
          ? "border-sky-400/20 bg-sky-500/10 text-sky-200"
          : "border-sky-200 bg-sky-50 text-sky-700",
    },
    {
      key: "video",
      count: videoMediaList.length,
      label: isZh ? "个视频" : "videos",
      icon: <Play className="h-3 w-3" />,
      className:
        theme === "dark"
          ? "border-rose-400/20 bg-rose-500/10 text-rose-200"
          : "border-rose-200 bg-rose-50 text-rose-700",
    },
    {
      key: "pdf",
      count: pdfMediaList.length,
      label: isZh ? "份PDF" : "PDFs",
      icon: <FileText className="h-3 w-3" />,
      className:
        theme === "dark"
          ? "border-red-400/20 bg-red-500/10 text-red-200"
          : "border-red-200 bg-red-50 text-red-700",
    },
    {
      key: "image",
      count: imageMediaList.length,
      label: isZh ? "张图片" : "images",
      icon: <ImageIcon className="h-3 w-3" />,
      className:
        theme === "dark"
          ? "border-slate-700/80 bg-slate-800/80 text-slate-300"
          : "border-slate-200 bg-slate-100/90 text-slate-600",
    },
  ].filter((chip) => chip.count > 0);
  const resourceSections = [
    {
      id: "pptx",
      title: isZh ? "PPT 课件" : "Presentation decks",
      description: isZh ? "优先查看主课件与讲解页" : "Main teaching decks first",
      items: pptMediaList,
      accent: MEDIA_TYPE_COLORS.pptx,
      priority: "primary",
    },
    {
      id: "html",
      title: isZh ? "交互课件" : "Interactive courseware",
      description: isZh ? "可操作的网页课件与仿真" : "Hands-on web lessons and simulations",
      items: htmlMediaList,
      accent: MEDIA_TYPE_COLORS.html,
      priority: "primary",
    },
    {
      id: "video",
      title: isZh ? "视频重点" : "Video highlights",
      description: isZh ? "建议优先预览的视频素材" : "Recommended clips to preview",
      items: videoMediaList,
      accent: MEDIA_TYPE_COLORS.video,
      priority: "primary",
    },
    {
      id: "pdf",
      title: isZh ? "PDF 资料" : "PDF resources",
      description: isZh ? "报告、海报或补充资料" : "Reports, posters, or supporting files",
      items: pdfMediaList,
      accent: MEDIA_TYPE_COLORS.pdf,
      priority: "secondary",
    },
    {
      id: "image",
      title: isZh ? "补充图片" : "Reference images",
      description: isZh ? "用于辅助说明的图片资源" : "Supporting visual references",
      items: imageMediaList,
      accent: MEDIA_TYPE_COLORS.image,
      priority: "secondary",
    },
  ].filter((section) => section.items.length > 0);

  // 获取超链接列表
  const hyperlinks = course.hyperlinks || [];
  const getHyperlinksForPpt = (pptMediaId: string | null) => {
    if (!pptMediaId) {
      return [];
    }

    const hasSinglePpt = pptMediaList.length === 1;
    return hyperlinks.filter((hyperlink) => {
      if (hyperlink.sourceMediaId) {
        return hyperlink.sourceMediaId === pptMediaId;
      }

      return hasSinglePpt;
    });
  };
  const activePptHyperlinks = getHyperlinksForPpt(activePptMedia?.id ?? null);

  // 获取媒体标题
  const getMediaTitle = (media: MediaResource | { title: Record<string, string> }) => {
    return media.title[i18n.language] || media.title["zh-CN"] || media.title["en-US"] || "";
  };

  const previewTitle = activePreviewMedia
    ? getMediaTitle(activePreviewMedia)
    : isZh
      ? "暂无实验媒体"
      : "No experiment media";
  const presentationTitle = activePptMedia
    ? getMediaTitle(activePptMedia)
    : usesMainSlidePresentation && mainSlide
      ? getMediaTitle(mainSlide)
      : isZh
        ? "暂无课件"
        : "No deck";

  // 选择目录中的课件材料：只影响课件区，右侧实验数据区保持不变
  const handleCurriculumFileSelect = (file: ExperimentFile) => {
    if (file.isMainSlide) {
      return;
    }

    const media = mediaList.find((item) => item.id === file.id);
    if (media) {
      handleMediaSelect(media);
    }
  };

  const focusDiscussionForResource = (media: MediaResource | null) => {
    if (!media) {
      return;
    }

    setDiscussionQuestionResource({
      id: media.id,
      title: getMediaTitle(media),
    });
    setDiscussionQuestionSignal((current) => current + 1);

    const discussionElement = document.getElementById("experiment-discussion");
    discussionElement?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const getMediaTypeLabel = (type: MediaType) => {
    if (isZh) {
      if (type === "pptx") return "PPT";
      if (type === "pdf") return "PDF";
      if (type === "image") return "图片";
      if (type === "html") return "网页课件";
      return "视频";
    }

    if (type === "pptx") return "PPT";
    if (type === "pdf") return "PDF";
    if (type === "image") return "Image";
    if (type === "html") return "Web";
    return "Video";
  };

  const getHyperlinkTitle = (targetMediaId: string) => {
    const media = mediaList.find((item) => item.id === targetMediaId);
    return media ? getMediaTitle(media) : targetMediaId;
  };

  const persistPreviewPlaybackPosition = () => {
    const currentPreviewMedia = activePreviewMedia;
    const video = previewVideoRef.current;
    if (!currentPreviewMedia || currentPreviewMedia.type !== "video" || !video) {
      return;
    }

    playbackPositionRef.current[currentPreviewMedia.id] = video.currentTime;
  };

  const restorePreviewPlaybackPosition = (mediaId: string) => {
    const video = previewVideoRef.current;
    if (!video) {
      return;
    }

    const savedTime = playbackPositionRef.current[mediaId];
    if (savedTime == null || Number.isNaN(savedTime) || savedTime <= 0) {
      return;
    }

    const applySavedTime = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : savedTime;
      const clampedTime = Math.min(savedTime, Math.max(duration - 0.1, 0));
      if (!Number.isFinite(clampedTime) || clampedTime < 0) {
        return;
      }
      video.currentTime = clampedTime;
    };

    if (video.readyState >= 1) {
      applySavedTime();
      return;
    }

    video.addEventListener("loadedmetadata", applySavedTime, { once: true });
  };

  const handleMediaSelect = (
    media: MediaResource,
    options: { autoplay?: boolean; restart?: boolean; syncDeck?: boolean } = {},
  ) => {
    if (media.type === "pptx") {
      setSelectedPptMedia(media);
      if (selectedMedia?.type === "html") {
        setSelectedMedia(null);
      }
      return;
    }

    const shouldSyncDeck = options.syncDeck ?? false;
    persistPreviewPlaybackPosition();

    if (media.type === "video") {
      setShouldAutoplayPreview(options.autoplay ?? true);
      if (options.restart) {
        playbackPositionRef.current[media.id] = 0;
        setPreviewPlaybackKey((previousKey) => previousKey + 1);
      }
    } else {
      setShouldAutoplayPreview(false);
    }

    setSelectedMedia(media);

    if (shouldSyncDeck) {
      setLinkedMediaId(media.id);
      setLinkedMediaNonce((previousNonce) => previousNonce + 1);
    }
  };

  // 处理超链接点击
  const handleHyperlinkClick = (targetMediaId: string) => {
    const media = mediaList.find((m) => m.id === targetMediaId);
    if (media) {
      handleMediaSelect(media, {
        autoplay: media.type === "video",
        restart: true,
        syncDeck: false,
      });
    }
  };

  // 处理讨论区资源点击 - 跳转到对应资源
  const handleDiscussionResourceClick = (resourceId: string) => {
    const media = mediaList.find((m) => m.id === resourceId);
    if (media) {
      handleMediaSelect(media, {
        autoplay: media.type === "video",
        restart: false,
        syncDeck: true,
      });
      // 滚动到预览区域
      const previewSection = document.getElementById("preview-surface");
      if (previewSection) {
        previewSection.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  // 切换下方预览区全屏
  const toggleFullscreen = async () => {
    const previewSurface = previewSurfaceRef.current;
    if (!previewSurface) {
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await previewSurface.requestFullscreen();
      }
    } catch (error) {
      console.error("Failed to toggle preview fullscreen:", error);
    }
  };

  useEffect(() => {
    if (!showWorkspaceLayout) {
      setSelectedPptMedia(null);
      setSelectedMedia(null);
      setIsFullscreen(false);
      setIsPptFullscreen(false);
      setShouldAutoplayPreview(false);
      setLinkedMediaId(null);
      setLinkedMediaNonce(0);
      setDiscussionQuestionResource(null);
      setDiscussionQuestionSignal(0);
      return;
    }

    const initialPreviewMedia =
      previewMediaList.find((media) => media.type === "video") ??
      previewMediaList.find((media) => media.type !== "html") ??
      null;

    setSelectedPptMedia(pptMediaList[0] ?? null);
    setSelectedMedia(initialPreviewMedia);
    setIsMainSlideFullscreen(false);
    setIsPptFullscreen(false);
    setIsCurriculumDrawerOpen(false);
    setPreviewPlaybackKey(0);
    setShouldAutoplayPreview(false);
    setLinkedMediaId(null);
    setLinkedMediaNonce(0);
    setDiscussionQuestionResource(null);
    setDiscussionQuestionSignal(0);
  }, [course.id, showWorkspaceLayout, mediaSignature]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreenElement = document.fullscreenElement;
      const previewSurface = previewSurfaceRef.current;
      const isPreviewFullscreen = Boolean(
        fullscreenElement &&
        previewSurface &&
        (fullscreenElement === previewSurface || previewSurface.contains(fullscreenElement)),
      );

      setIsFullscreen(isPreviewFullscreen);

      if (!isPreviewFullscreen) {
        persistPreviewPlaybackPosition();
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [activePreviewMedia?.id, activePreviewMedia?.type]);

  // ESC 键退出主 PDF / PPT 全屏
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") {
        return;
      }

      if (isPptFullscreen) {
        setIsPptFullscreen(false);
        return;
      }

      if (isMainSlideFullscreen) {
        setIsMainSlideFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMainSlideFullscreen, isPptFullscreen]);

  // 全屏演示时锁定页面滚动
  useEffect(() => {
    if (!isPptFullscreen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isPptFullscreen]);

  useEffect(() => {
    if (activePreviewMedia?.type !== "video") {
      previewVideoRef.current = null;
      return;
    }

    restorePreviewPlaybackPosition(activePreviewMedia.id);
  }, [activePreviewMedia, previewPlaybackKey]);

  // 渲染主 PDF 内容
  const renderMainSlide = (isFullscreenMode = false) => {
    if (!mainSlide) return null;

    const containerClass = isFullscreenMode
      ? "w-full h-full"
      : "w-full h-full rounded-xl overflow-hidden";

    return (
      <div className={containerClass}>
        <Suspense
          fallback={
            <ViewerModuleLoader message={pdfLoadingLabel} />
          }
        >
          <PdfViewer
            url={mainSlide.url}
            theme={theme}
            onHyperlinkClick={handleHyperlinkClick}
            onFullscreenClick={isFullscreenMode ? undefined : () => setIsMainSlideFullscreen(true)}
          />
        </Suspense>
      </div>
    );
  };

  // 渲染主课件（层级导航模式下没有 PPT 时的课件区兜底）
  const renderMainSlidePresentation = () => {
    if (!mainSlide) return null;

    return (
      <div className="h-full w-full overflow-hidden">
        <Suspense
          fallback={
            <ViewerModuleLoader message={pdfLoadingLabel} />
          }
        >
          <PdfViewer
            url={mainSlide.url}
            theme={theme}
            presentationMode
            hyperlinks={hyperlinks.filter((hyperlink) => !hyperlink.sourceMediaId)}
            onHyperlinkClick={handleHyperlinkClick}
            mediaList={previewMediaList}
            linkedMediaId={linkedMediaId}
            linkedMediaNonce={linkedMediaNonce}
            activeMediaId={activeHighlightedMediaId}
          />
        </Suspense>
      </div>
    );
  };

  // 层级目录（桌面侧栏与移动端抽屉共用）
  const renderCurriculumTree = (idPrefix: string, onAfterSelect?: () => void) => {
    if (!navigation) {
      return null;
    }

    return (
      <ExperimentCurriculumTree
        navigation={navigation}
        categories={course.experimentCategories}
        presentationFiles={curriculumPresentationFiles}
        experimentalDataFiles={curriculumExperimentalDataFiles}
        activePresentationFileId={activePresentationFileId}
        activeExperimentalDataFileId={activeHighlightedMediaId}
        onSelectFile={handleCurriculumFileSelect}
        theme={theme}
        isZh={isZh}
        idPrefix={idPrefix}
        onAfterSelect={onAfterSelect}
      />
    );
  };

  // 渲染媒体内容
  const renderMedia = (media: MediaResource | null) => {
    if (!media) return null;

    const renderMediaBody = () => {
      switch (media.type) {
        case "pptx":
          return (
            <PptxViewer
              url={media.url}
              downloadUrl={getMediaDownloadUrl(media)}
              canDownload={canDownloadResources}
              preferredPdfUrl={media.previewPdfUrl}
              theme={theme}
              mediaList={previewMediaList}
              activeMediaId={activeHighlightedMediaId}
            />
          );

        case "image":
          return (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={
                isZh
                  ? `打开完整图片：${getMediaTitle(media)}`
                  : `Open full image: ${getMediaTitle(media)}`
              }
              onContextMenu={(event) => {
                if (!canDownloadResources) {
                  event.preventDefault();
                }
              }}
              className={`relative flex h-full w-full items-center justify-center border-0 bg-transparent p-0 ${
                isFullscreen ? "cursor-zoom-out" : "cursor-zoom-in"
              }`}
            >
              <img
                src={media.url}
                alt={getMediaTitle(media)}
                loading="lazy"
                decoding="async"
                className="block h-full w-full object-contain"
              />
            </button>
          );

        case "pdf":
          return (
            <div className="h-full w-full overflow-hidden">
              <Suspense
                fallback={
                  <ViewerModuleLoader message={pdfLoadingLabel} />
                }
              >
                <PdfViewer
                  url={media.url}
                  theme={theme}
                  onFullscreenClick={isFullscreen ? undefined : toggleFullscreen}
                />
              </Suspense>
            </div>
          );

        case "video":
          return (
            <video
              ref={previewVideoRef}
              key={`${media.id}-${previewPlaybackKey}`}
              src={getPreferredMediaUrl(media)}
              controls
              controlsList="nodownload noremoteplayback"
              playsInline
              autoPlay={shouldAutoplayPreview}
              preload="metadata"
              onContextMenu={(event) => {
                if (!canDownloadResources) {
                  event.preventDefault();
                }
              }}
              className="block h-full w-full object-contain"
              onLoadedMetadata={() => restorePreviewPlaybackPosition(media.id)}
              onTimeUpdate={() => {
                if (!previewVideoRef.current) {
                  return;
                }
                playbackPositionRef.current[media.id] = previewVideoRef.current.currentTime;
              }}
              onPause={() => {
                if (!previewVideoRef.current) {
                  return;
                }
                playbackPositionRef.current[media.id] = previewVideoRef.current.currentTime;
              }}
            />
          );

        case "html":
          // 网页课件：整页内嵌，滚动交给 iframe 内部，不套用 PPT 宽高比；全屏按钮悬浮在左下角（避开课件顶部导航与站点右下角悬浮按钮）
          return (
            <div className="relative h-full w-full">
              <iframe
                key={media.id}
                data-testid="html-courseware-frame"
                src={media.url}
                title={getMediaTitle(media)}
                loading="lazy"
                className={
                  isFullscreen
                    ? "block h-full w-full border-0 bg-white"
                    : "block h-full w-full rounded-xl border border-exp-line-strong bg-white"
                }
              />
              <button
                type="button"
                data-testid="preview-fullscreen-toggle"
                onClick={toggleFullscreen}
                className={`absolute bottom-3 left-3 z-10 ${OVERLAY_BUTTON_CLASS}`}
                title={isFullscreen ? t("page.courses.exitfullscreen") : t("page.courses.fullscreen")}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          );

        default:
          return (
            <div className="flex h-full w-full items-center justify-center">
              <p className={theme === "dark" ? "text-gray-400" : "text-gray-600"}>
                {t("page.courses.unsupportedmediatype")}
              </p>
            </div>
          );
      }
    };

    return (
      <div
        ref={previewSurfaceRef}
        id="preview-surface"
        className={`flex h-full w-full items-center justify-center overflow-visible ${isFullscreen ? "bg-black" : ""}`}
      >
        {renderMediaBody()}
      </div>
    );
  };

  return (
    <div className="w-full">
      {/* 上方区域：主 PDF 永久显示 */}
      {!showWorkspaceLayout && mainSlide && (
        <div
          className={`rounded-2xl p-4 mb-6 ${theme === "dark" ? "bg-slate-800/50" : "bg-white"}`}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            {renderKnowledgeTag(getResourceKnowledgeTag(mainSlide))}
            {canDownloadResources && (
              <button
                type="button"
                onClick={() => openDownloadUrl(getMainSlideDownloadUrl())}
                className={`ml-auto ${ICON_BUTTON_CLASS}`}
                title={t("page.courses.download")}
              >
                <Download className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="aspect-video">{renderMainSlide()}</div>
        </div>
      )}

      {/* 主 PDF 全屏模式 */}
      {isMainSlideFullscreen && mainSlide && (
        <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center">
          <button
            type="button"
            onClick={() => setIsMainSlideFullscreen(false)}
            className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors duration-150 ease-exp hover:bg-white/20"
            title={t("page.courses.exitfullscreen")}
          >
            <Minimize2 className="h-4 w-4" />
          </button>
          <div className="w-full h-full">{renderMainSlide(true)}</div>
        </div>
      )}

      {showWorkspaceLayout && (
        <div className="exp-workspace flex min-h-[calc(100vh-64px)] flex-col overflow-visible border-t border-exp-line bg-exp-canvas lg:h-[calc(100vh-64px)] lg:flex-row lg:overflow-hidden">
          {/* 左侧固定边栏：层级目录 / 资源总览 */}
          <aside
            className={`persistent-scrollbar w-full flex-shrink-0 overflow-visible border-b border-exp-line bg-exp-rail lg:h-full lg:w-[248px] lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r xl:w-[264px] 2xl:w-[280px] ${
              isNavigationMode ? "hidden lg:block" : ""
            }`}
          >
            {isNavigationMode ? (
              renderCurriculumTree("curriculum-desktop")
            ) : (
              <div className="p-4 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex items-center gap-2">
                      <div
                        className={`h-1 w-6 rounded-full ${
                          theme === "dark" ? "bg-amber-400/60" : "bg-amber-600/60"
                        }`}
                      />
                      <p
                        className={`text-[11px] font-bold uppercase tracking-[0.18em] ${
                          theme === "dark" ? "text-amber-300/90" : "text-amber-700"
                        }`}
                      >
                        {isZh ? "资源总览" : "Resources"}
                      </p>
                    </div>
                    <h2
                      className={`text-xl font-bold leading-tight ${
                        theme === "dark" ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {courseTitle}
                    </h2>
                  </div>
                  <Link
                    to={backPath}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm transition-all hover:scale-105 active:scale-95 ${
                      theme === "dark"
                        ? "bg-slate-700 text-slate-200 hover:bg-slate-600"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    {backLabel || (isZh ? "返回" : "Back")}
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {resourceSummaryChips.map((chip) => (
                    <div
                      key={chip.key}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold shadow-sm transition-all hover:scale-[1.03] ${chip.className}`}
                    >
                      <span className="opacity-80">{chip.icon}</span>
                      <span>
                        <span className="text-xs">{chip.count}</span> {chip.label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-2 space-y-4">
                  {resourceSections.map((section) => (
                    <div
                      key={section.id}
                      className={`rounded-[20px] border transition-all duration-300 ${
                        section.priority === "primary"
                          ? theme === "dark"
                            ? "border-slate-600/80 bg-slate-900/72 p-3 shadow-lg shadow-black/15"
                            : "border-slate-200 bg-white p-3 shadow-md shadow-slate-200/45"
                          : theme === "dark"
                            ? "border-slate-700/75 bg-slate-900/40 p-2.5"
                            : "border-slate-200/90 bg-white/80 p-2.5 shadow-sm"
                      }`}
                    >
                      <div className="mb-2.5 flex items-start justify-between gap-2 px-1">
                        <div>
                          <div
                            className={`mb-2 rounded-full ${
                              section.priority === "primary" ? "h-1.5 w-12" : "h-1 w-8 opacity-70"
                            }`}
                            style={{ backgroundColor: section.accent }}
                          />
                          <p
                            className="text-[13px] font-bold"
                            style={{ color: section.accent }}
                          >
                            {section.title}
                          </p>
                          <p
                            className={`mt-0.5 line-clamp-1 text-[10px] leading-4 font-medium ${
                              section.priority === "primary"
                                ? theme === "dark"
                                  ? "text-slate-300"
                                  : "text-slate-600"
                                : theme === "dark"
                                  ? "text-slate-400"
                                  : "text-slate-500"
                            }`}
                          >
                            {section.description}
                          </p>
                        </div>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: `${section.accent}18`,
                            color: section.accent,
                          }}
                        >
                          {section.items.length}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {section.items.map((media) => {
                          const isPrimarySection = section.priority === "primary";
                          const isCurrentPpt = media.id === activePptMedia?.id;
                          const isCurrentPreview =
                            media.type === "pptx" ? false : media.id === activePreviewMedia?.id;
                          const isActive = isCurrentPpt || isCurrentPreview;

                          return (
                            <button
                              key={media.id}
                              onClick={() => handleMediaSelect(media)}
                              className={`group relative w-full rounded-[14px] border text-left transition-all duration-300 ${
                                isActive
                                  ? theme === "dark"
                                    ? "border-slate-500 bg-slate-700/80 shadow-md shadow-slate-950/40"
                                    : "border-slate-300 bg-white shadow-md shadow-slate-200/50"
                                  : theme === "dark"
                                    ? "border-slate-700 bg-slate-800/70 hover:border-slate-600 hover:bg-slate-750"
                                    : "border-slate-100 bg-white/60 hover:border-slate-200 hover:bg-white"
                              } ${isPrimarySection ? "px-2.5 py-2.5" : "px-2 py-2"} hover:-translate-y-0.5`}
                            >
                              <div className="flex items-start gap-2.5">
                                <div
                                  className={`flex flex-shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${
                                    isPrimarySection ? "h-8 w-8" : "h-7 w-7"
                                  }`}
                                  style={{
                                    backgroundColor: isActive
                                      ? `${MEDIA_TYPE_COLORS[media.type]}24`
                                      : `${MEDIA_TYPE_COLORS[media.type]}12`,
                                    color: MEDIA_TYPE_COLORS[media.type],
                                  }}
                                >
                                  <span className="scale-90">{MEDIA_TYPE_ICONS[media.type]}</span>
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <p
                                      className={`line-clamp-2 font-bold ${
                                        isPrimarySection
                                          ? "text-[12px] leading-[1.2rem]"
                                          : "text-[11px] leading-[1.1rem]"
                                      } ${theme === "dark" ? "text-white" : "text-slate-900"}`}
                                    >
                                      {getMediaTitle(media)}
                                    </p>
                                  </div>

                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                    {renderKnowledgeTag(getResourceKnowledgeTag(media))}
                                    <span
                                      className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                                      style={{
                                        backgroundColor: `${MEDIA_TYPE_COLORS[media.type]}18`,
                                        color: MEDIA_TYPE_COLORS[media.type],
                                      }}
                                    >
                                      {getMediaTypeLabel(media.type)}
                                    </span>
                                    {media.duration && (
                                      <span
                                        className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                                          theme === "dark" ? "text-slate-400" : "text-slate-500"
                                        }`}
                                      >
                                        <Clock className="h-3 w-3" />
                                        {Math.floor(media.duration / 60)}:
                                        {(media.duration % 60).toString().padStart(2, "0")}
                                      </span>
                                    )}
                                  </div>

                                  {isCurrentPreview && (
                                    <div className="mt-1.5">
                                      <span className="rounded-full bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-500 uppercase tracking-wider">
                                        {isZh ? "正在预览" : "Previewing"}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => {
                      const discussionElement = document.getElementById("experiment-discussion");
                      discussionElement?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className={`w-full rounded-[20px] border p-4 text-left transition-all duration-300 hover:-translate-y-1 ${
                      theme === "dark"
                        ? "border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20"
                        : "border-indigo-200 bg-indigo-50 hover:bg-indigo-100 shadow-sm"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/20">
                        <MessageSquare className="h-5 w-5" />
                      </div>
                      <div>
                        <p
                          className={`text-[13px] font-bold ${theme === "dark" ? "text-indigo-200" : "text-indigo-900"}`}
                        >
                          {isZh ? "参与讨论" : "Join Discussion"}
                        </p>
                        <p
                          className={`text-[10px] font-medium opacity-80 ${theme === "dark" ? "text-indigo-300" : "text-indigo-700"}`}
                        >
                          {isZh ? "与同学老师实时互动" : "Discuss with classmates"}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* 右侧：主内容区域（包括演示、视频和讨论） */}
          <main className="flex-1 overflow-visible lg:h-full lg:overflow-y-auto persistent-scrollbar">
            <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
              {isNavigationMode && (
                <div className="lg:hidden">
                  <button
                    type="button"
                    data-testid="curriculum-drawer-trigger"
                    aria-haspopup="dialog"
                    aria-expanded={isCurriculumDrawerOpen}
                    onClick={() => setIsCurriculumDrawerOpen(true)}
                    className={`inline-flex h-9 items-center gap-2 rounded-lg border border-exp-line-strong px-3 text-sm font-medium text-exp-ink transition-colors duration-150 ease-exp hover:bg-exp-ink/5 ${FOCUS_RING_CLASS}`}
                  >
                    <ListTree className="h-4 w-4 text-exp-muted" />
                    {curriculumTitle}
                  </button>
                </div>
              )}

              {/* 第一行：演示 + 视频 */}
              <div
                className={
                  isHtmlWorkspace || !hasPreviewPanel
                    ? "grid grid-cols-1 items-start gap-6"
                    : "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.84fr)] 2xl:grid-cols-[minmax(0,1.26fr)_minmax(400px,0.8fr)]"
                }
              >
                {/* 课件演示区域（交互课件独占时隐藏） */}
                {!isHtmlWorkspace && (
                <section className="flex min-w-0 flex-col gap-3">
                  <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <h3
                        className="truncate text-base font-semibold text-exp-ink"
                        title={presentationTitle}
                      >
                        {presentationTitle}
                      </h3>
                      {activePptMedia
                        ? renderKnowledgeTag(getResourceKnowledgeTag(activePptMedia))
                        : usesMainSlidePresentation && mainSlide
                          ? renderKnowledgeTag(getResourceKnowledgeTag(mainSlide))
                          : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {isNavigationMode && (
                        <>
                          <button
                            type="button"
                            onClick={scrollToDiscussion}
                            className={TEXT_ACTION_CLASS}
                          >
                            <MessageSquare className="h-4 w-4" />
                            {isZh ? "参与讨论" : "Discussion"}
                          </button>
                          {feedbackHref && (
                            <Link to={feedbackHref} className={TEXT_ACTION_CLASS}>
                              <MessageSquarePlus className="h-4 w-4" />
                              {isZh ? "实验反馈" : "Feedback"}
                            </Link>
                          )}
                        </>
                      )}

                      {(activePptMedia || usesMainSlidePresentation) && (
                        <>
                          {isNavigationMode && (
                            <span aria-hidden="true" className="mx-1 h-4 w-px bg-exp-line-strong" />
                          )}
                          <button
                            type="button"
                            data-testid="ppt-fullscreen-toggle"
                            onClick={() => setIsPptFullscreen((current) => !current)}
                            className={ICON_BUTTON_CLASS}
                            title={
                              isPptFullscreen
                                ? t("page.courses.exitfullscreen")
                                : t("page.courses.fullscreen")
                            }
                          >
                            {isPptFullscreen ? (
                              <Minimize2 className="h-4 w-4" />
                            ) : (
                              <Maximize2 className="h-4 w-4" />
                            )}
                          </button>
                          {canDownloadResources && (
                            <button
                              type="button"
                              onClick={() =>
                                openDownloadUrl(
                                  activePptMedia
                                    ? getMediaDownloadUrl(activePptMedia)
                                    : getMainSlideDownloadUrl(),
                                )
                              }
                              className={ICON_BUTTON_CLASS}
                              title={t("page.courses.download")}
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div
                    className={
                      isPptFullscreen
                        ? "fixed inset-0 z-[9999] flex items-center justify-center bg-exp-stage p-6"
                        : "flex h-[clamp(188px,58vw,276px)] max-h-[calc(100svh-12rem)] items-center justify-center overflow-visible sm:h-[clamp(220px,54vw,340px)] md:h-[380px] lg:h-[460px] lg:max-h-none xl:h-[500px] 2xl:h-[560px]"
                    }
                  >
                    {isPptFullscreen && (
                      <button
                        type="button"
                        data-testid="ppt-fullscreen-exit"
                        onClick={() => setIsPptFullscreen(false)}
                        className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors duration-150 ease-exp hover:bg-white/20"
                        title={t("page.courses.exitfullscreen")}
                      >
                        <Minimize2 className="h-4 w-4" />
                      </button>
                    )}
                    {activePptMedia ? (
                      <PptxViewer
                        key={activePptMedia.id}
                        url={activePptMedia.url}
                        downloadUrl={getMediaDownloadUrl(activePptMedia)}
                        canDownload={canDownloadResources}
                        preferredPdfUrl={activePptMedia.previewPdfUrl}
                        theme={theme}
                        hyperlinks={activePptHyperlinks}
                        onHyperlinkClick={handleHyperlinkClick}
                        getHyperlinkTitle={getHyperlinkTitle}
                        mediaList={previewMediaList}
                        linkedMediaId={linkedMediaId}
                        linkedMediaNonce={linkedMediaNonce}
                        activeMediaId={activeHighlightedMediaId}
                      />
                    ) : usesMainSlidePresentation ? (
                      renderMainSlidePresentation()
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-exp-line-strong p-12 text-center">
                        <p className="text-sm text-exp-muted">
                          {isZh ? "暂无可播放的课件" : "No presentation available"}
                        </p>
                      </div>
                    )}
                  </div>
                </section>
                )}

                {/* 资源预览区域 */}
                {hasPreviewPanel && (
                <section className="flex min-w-0 flex-col gap-3">
                  {/* 交互课件独占时去掉标题行，全屏按钮改为悬浮在课件左下角 */}
                  {!isHtmlWorkspace && (
                  <div className="flex min-h-9 items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <h3
                        className="truncate text-base font-semibold text-exp-ink"
                        title={previewTitle}
                      >
                        {previewTitle}
                      </h3>
                      {activePreviewMedia
                        ? renderKnowledgeTag(getResourceKnowledgeTag(activePreviewMedia))
                        : null}
                    </div>

                    {activePreviewMedia && (
                      <div className="flex shrink-0 items-center gap-1">
                        {(activePreviewMedia.type === "video" ||
                          activePreviewMedia.type === "image") && (
                          <button
                            type="button"
                            data-testid="preview-fullscreen-toggle"
                            onClick={toggleFullscreen}
                            className={ICON_BUTTON_CLASS}
                            title={
                              isFullscreen
                                ? t("page.courses.exitfullscreen")
                                : t("page.courses.fullscreen")
                            }
                          >
                            {isFullscreen ? (
                              <Minimize2 className="h-4 w-4" />
                            ) : (
                              <Maximize2 className="h-4 w-4" />
                            )}
                          </button>
                        )}
                        {canDownloadResources && activePreviewMedia.type !== "html" && (
                          <button
                            type="button"
                            onClick={() => openDownloadUrl(getMediaDownloadUrl(activePreviewMedia))}
                            className={ICON_BUTTON_CLASS}
                            title={t("page.courses.download")}
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  )}

                  {/* 媒体放在深色观察框里，横竖画面都在框内居中留黑 */}
                  <div
                    className={`flex items-center justify-center ${
                      isHtmlWorkspace
                        ? "h-[calc(100vh-112px)] min-h-[560px]"
                        : "aspect-video overflow-hidden rounded-xl bg-exp-stage lg:aspect-auto lg:h-[408px] xl:h-[448px] 2xl:h-[508px]"
                    }`}
                  >
                    {activePreviewMedia ? (
                      renderMedia(activePreviewMedia)
                    ) : (
                      <p className="px-12 text-center text-sm text-white/60">
                        {isZh ? "暂无可播放的媒体" : "No playable media"}
                      </p>
                    )}
                  </div>

                  {/* 观察框高度 = 课件框高度 - 本行 40px - 间距 12px，两栏底边对齐 */}
                  <div className="flex h-10 items-center justify-between gap-4">
                    {activePreviewMedia && (
                      <>
                        <p className="flex min-w-0 items-center gap-3 text-[13px] font-medium text-exp-body">
                          <span>{getMediaTypeLabel(activePreviewMedia.type)}</span>
                          {activePreviewMedia.type === "video" && activePreviewMedia.duration ? (
                            <span className="font-mono text-xs tabular-nums text-exp-muted">
                              {formatDuration(activePreviewMedia.duration)}
                            </span>
                          ) : null}
                        </p>
                        <button
                          type="button"
                          onClick={() => focusDiscussionForResource(activePreviewMedia)}
                          className={TEXT_ACTION_CLASS}
                        >
                          <MessageSquare className="h-4 w-4" />
                          {isZh ? "对此资源提问" : "Ask about this"}
                        </button>
                      </>
                    )}
                  </div>
                </section>
                )}
              </div>

              {/* 进度操作与上/下一节导航 */}
              {isNavigationMode && navigation ? (() => {
                const adjacent = findAdjacentExperiments(
                  navigation.units,
                  navigation.activeExperimentId ?? course.id,
                );
                const currentStatus =
                  navigation.progress?.statuses[course.id] ?? "in_progress";
                const isCompleted = currentStatus === "completed";
                const getSummaryTitle = (item: ExperimentSummary | null) =>
                  item
                    ? item.title[isZh ? "zh-CN" : "en-US"] ||
                      item.title["zh-CN"] ||
                      item.title["en-US"] ||
                      ""
                    : "";
                const previousTitle = getSummaryTitle(adjacent.previous);
                const nextTitle = getSummaryTitle(adjacent.next);
                const prevEyebrow = isZh
                  ? isApplicationCurriculum
                    ? "上一个应用"
                    : "上一个实验"
                  : isApplicationCurriculum
                    ? "Previous application"
                    : "Previous experiment";
                const nextEyebrow = isZh
                  ? isApplicationCurriculum
                    ? "下一个应用"
                    : "下一个实验"
                  : isApplicationCurriculum
                    ? "Next application"
                    : "Next experiment";
                const firstBoundaryText = isZh
                  ? isApplicationCurriculum
                    ? "已是第一个应用"
                    : "已是第一个实验"
                  : "First item";
                const lastBoundaryText = isZh
                  ? isApplicationCurriculum
                    ? "已是最后一个应用"
                    : "已是最后一个实验"
                  : "Last item";

                return (
                  <footer
                    data-testid="experiment-lesson-footer"
                    aria-label={isZh ? "学习进度与前后实验切换" : "Lesson progress and navigation"}
                    className="grid grid-cols-1 items-center gap-3 rounded-xl border border-exp-line-strong bg-exp-rail/75 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4 sm:px-5"
                  >
                    <div className="flex justify-start">
                      <button
                        type="button"
                        data-testid="experiment-prev-button"
                        disabled={!adjacent.previous}
                        onClick={() =>
                          adjacent.previous &&
                          navigation.onSelectExperiment(adjacent.previous.id)
                        }
                        className={`group inline-flex max-w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors duration-150 ease-exp ${FOCUS_RING_CLASS} ${
                          adjacent.previous
                            ? "hover:bg-exp-ink/5"
                            : "cursor-not-allowed opacity-45"
                        }`}
                      >
                        <ChevronLeft
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-exp-muted transition-transform duration-150 ease-exp group-hover:group-enabled:-translate-x-0.5"
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-exp-muted">
                            {prevEyebrow}
                          </span>
                          <span className="block truncate text-sm font-medium text-exp-ink">
                            {adjacent.previous ? previousTitle : firstBoundaryText}
                          </span>
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-col items-center justify-center gap-1.5 border-y border-exp-line py-2.5 sm:border-y-0 sm:py-0">
                      {navigation.progress?.onToggleComplete ? (
                        <button
                          type="button"
                          data-testid="experiment-complete-toggle"
                          aria-pressed={isCompleted}
                          onClick={navigation.progress.onToggleComplete}
                          title={
                            isCompleted
                              ? isZh
                                ? "点击取消完成标记"
                                : "Click to mark as in progress"
                              : undefined
                          }
                          className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-all duration-150 ease-exp ${FOCUS_RING_CLASS} ${
                            isCompleted
                              ? "border border-exp-success/35 bg-exp-success/12 text-exp-success hover:bg-exp-success/18"
                              : "bg-exp-ink text-exp-on-ink hover:opacity-90"
                          }`}
                        >
                          <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span>
                            {isCompleted
                              ? isZh
                                ? "已完成"
                                : "Completed"
                              : isZh
                                ? "标记为已完成"
                                : "Mark as completed"}
                          </span>
                        </button>
                      ) : null}
                      {adjacent.currentIndex >= 0 && adjacent.total > 0 ? (
                        <span className="font-mono text-xs tabular-nums text-exp-muted">
                          {isZh
                            ? `第 ${adjacent.currentIndex + 1} / ${adjacent.total} 个${isApplicationCurriculum ? "应用" : "实验"}`
                            : `${adjacent.currentIndex + 1} of ${adjacent.total}`}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-testid="experiment-next-button"
                        disabled={!adjacent.next}
                        onClick={() =>
                          adjacent.next && navigation.onSelectExperiment(adjacent.next.id)
                        }
                        className={`group inline-flex max-w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-right transition-colors duration-150 ease-exp ${FOCUS_RING_CLASS} ${
                          adjacent.next
                            ? isCompleted
                              ? "border border-exp-line-strong bg-exp-sheet hover:bg-exp-raised"
                              : "hover:bg-exp-ink/5"
                            : "cursor-not-allowed opacity-45"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-exp-muted">
                            {nextEyebrow}
                          </span>
                          <span className="block truncate text-sm font-semibold text-exp-ink">
                            {adjacent.next ? nextTitle : lastBoundaryText}
                          </span>
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-exp-muted transition-transform duration-150 ease-exp group-hover:group-enabled:translate-x-0.5"
                        />
                      </button>
                    </div>
                  </footer>
                );
              })() : null}

              {/* 第二行：讨论区 */}
              <div
                id="experiment-discussion"
                className="mt-2 scroll-mt-6 border-t border-exp-line pt-8"
              >
                <ExperimentDiscussionSection
                  courseId={course.id}
                  courseTitle={courseTitle}
                  theme={theme}
                  questionResource={discussionQuestionResource}
                  questionSignal={discussionQuestionSignal}
                  onResourceClick={handleDiscussionResourceClick}
                />
              </div>
            </div>
          </main>

          {isNavigationMode && (
            <ExperimentCurriculumDrawer
              isOpen={isCurriculumDrawerOpen}
              onClose={() => setIsCurriculumDrawerOpen(false)}
              title={curriculumTitle}
              closeLabel={curriculumCloseLabel}
              theme={theme}
            >
              {renderCurriculumTree("curriculum-drawer", () => setIsCurriculumDrawerOpen(false))}
            </ExperimentCurriculumDrawer>
          )}
        </div>
      )}

      {/* 下方区域：非 PPT 布局时的降级显示 */}
      {!showWorkspaceLayout && mediaList.length > 0 && (
        <div className="max-w-[1400px] mx-auto p-4 lg:p-6 space-y-6">
          <div
            className={`rounded-3xl p-6 ${theme === "dark" ? "bg-slate-800/50" : "bg-white shadow-sm border border-slate-100"}`}
          >
            <div className="flex flex-col lg:flex-row gap-6">
              {/* 左侧：资源列表 */}
              <div className="w-full lg:w-64 flex-shrink-0 space-y-1.5 max-h-[60vh] overflow-y-auto persistent-scrollbar pr-2">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider mb-3 px-2 ${theme === "dark" ? "text-slate-500" : "text-slate-400"}`}
                >
                  {isZh ? "可选资源" : "Available Media"}
                </p>
                {mediaList.map((media) => (
                  <button
                    key={media.id}
                    onClick={() => handleMediaSelect(media)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-300 ${
                      selectedMedia?.id === media.id
                        ? "bg-cyan-500 text-white shadow-lg shadow-cyan-500/30 -translate-y-0.5"
                        : theme === "dark"
                          ? "bg-slate-700/50 hover:bg-slate-700 text-slate-300"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div
                      className="rounded-lg p-1.5 flex-shrink-0"
                      style={{
                        backgroundColor:
                          selectedMedia?.id === media.id
                            ? "rgba(255,255,255,0.2)"
                            : `${MEDIA_TYPE_COLORS[media.type]}20`,
                      }}
                    >
                      <span
                        className="scale-90 inline-block"
                        style={{
                          color:
                            selectedMedia?.id === media.id
                              ? "white"
                              : MEDIA_TYPE_COLORS[media.type],
                        }}
                      >
                        {MEDIA_TYPE_ICONS[media.type]}
                      </span>
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <span className="block text-xs font-bold truncate">
                        {getMediaTitle(media)}
                      </span>
                      <span className="mt-1 inline-flex">
                        {renderKnowledgeTag(getResourceKnowledgeTag(media))}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* 右侧：预览区域 */}
              <div className="flex-1 min-w-0">
                {selectedMedia ? (
                  <div className="space-y-4">
                    <div className="aspect-video flex items-center justify-center overflow-hidden rounded-xl bg-exp-stage">
                      {renderMedia(selectedMedia)}
                    </div>
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-4">
                        <div
                          className="rounded-xl p-2"
                          style={{ backgroundColor: `${MEDIA_TYPE_COLORS[selectedMedia.type]}15` }}
                        >
                          <span style={{ color: MEDIA_TYPE_COLORS[selectedMedia.type] }}>
                            {MEDIA_TYPE_ICONS[selectedMedia.type]}
                          </span>
                        </div>
                        <div>
                          <h3
                            className={`text-base font-bold ${theme === "dark" ? "text-white" : "text-slate-900"}`}
                          >
                            {getMediaTitle(selectedMedia)}
                          </h3>
                          <div className="mt-1">
                            {renderKnowledgeTag(getResourceKnowledgeTag(selectedMedia))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => focusDiscussionForResource(selectedMedia)}
                          className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                            theme === "dark"
                              ? "bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30"
                              : "bg-cyan-50 text-cyan-700 hover:bg-cyan-100"
                          }`}
                        >
                          {isZh ? "对此资源提问" : "Ask about this"}
                        </button>
                        <button
                          onClick={toggleFullscreen}
                          className={`rounded-xl p-2.5 transition-colors ${
                            theme === "dark"
                              ? "bg-slate-700 text-slate-300"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Maximize2 className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video flex items-center justify-center rounded-[24px] border-2 border-dashed border-slate-200">
                    <p className="text-sm font-medium opacity-40">选择资源查看预览</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 讨论区 - 降级布局时也在下方 */}
          <div
            id="experiment-discussion"
            className="pt-4"
          >
            <ExperimentDiscussionSection
              courseId={course.id}
              courseTitle={courseTitle}
              theme={theme}
              questionResource={discussionQuestionResource}
              questionSignal={discussionQuestionSignal}
              onResourceClick={handleDiscussionResourceClick}
            />
          </div>
        </div>
      )}
    </div>
  );
}
