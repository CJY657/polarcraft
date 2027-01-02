/**
 * PdfViewer - PDF 查看器
 *
 * 支持横屏 PPT 式翻页和竖屏垂直滚动
 * 支持在 PDF 上渲染可点击的超链接区域
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Document,
  Page,
  pdfjs,
} from "react-pdf";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
} from "lucide-react";
import type { MediaResource, PdfHyperlink } from "@/data/courses";
import {
  buildMediaReferenceMap,
  extractReferenceKeysFromText,
  normalizeMediaReferenceText,
} from "./mediaReference";
import { getPreservedPageAfterResize } from "./pdfViewerState";

import pdfjsWorker from "@/lib/pdfjs.worker.compat?worker&url";

pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

interface PdfTextLine {
  left: number;
  top: number;
  right: number;
  bottom: number;
  centerY: number;
  text: string;
}

const PDF_REFERENCE_OVERLAY_PADDING = 8;
const EMPTY_HYPERLINKS: PdfHyperlink[] = [];
const EMPTY_MEDIA_LIST: MediaResource[] = [];
const MOBILE_PRESENTATION_MAX_WIDTH = 767;
// 翻页控件可能压在页面内容上，用墨色底保证在任何页面配色上都可读
const DECK_CONTROL_BUTTON_CLASS =
  "inline-flex h-7 w-7 items-center justify-center rounded text-white transition-colors duration-150 ease-exp hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent";
// 演示模式下翻页条放在页面正下方：h-9 加 12px 间距，缩放时先扣掉这段高度
const DECK_CONTROLS_SPACE = 48;
const DECK_CONTROLS_GAP = 12;
const OVERLAY_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-white transition-colors duration-150 ease-exp hover:bg-black/85";

function isMobilePresentationViewport() {
  return (
    typeof window !== "undefined" &&
    Math.min(window.innerWidth, window.innerHeight) <= MOBILE_PRESENTATION_MAX_WIDTH
  );
}

function isPdfTextItem(item: unknown): item is PdfTextItem {
  return (
    typeof item === "object" &&
    item !== null &&
    "str" in item &&
    typeof (item as { str?: unknown }).str === "string" &&
    "transform" in item &&
    Array.isArray((item as { transform?: unknown }).transform)
  );
}

function appendItemToLine(lines: PdfTextLine[], item: PdfTextLine) {
  const lineThreshold = Math.max(10, (item.bottom - item.top) * 0.6);
  const existingLine = lines.find(
    (line) => Math.abs(line.centerY - item.centerY) <= lineThreshold
  );

  if (!existingLine) {
    lines.push(item);
    return;
  }

  existingLine.left = Math.min(existingLine.left, item.left);
  existingLine.top = Math.min(existingLine.top, item.top);
  existingLine.right = Math.max(existingLine.right, item.right);
  existingLine.bottom = Math.max(existingLine.bottom, item.bottom);
  existingLine.centerY = (existingLine.top + existingLine.bottom) / 2;
  existingLine.text += item.text;
}

async function detectReferenceHyperlinks(
  pdfDocument: PDFDocumentProxy,
  mediaList: MediaResource[]
): Promise<PdfHyperlink[]> {
  if (mediaList.length === 0) {
    return [];
  }

  const referenceMap = buildMediaReferenceMap(mediaList);
  if (Object.keys(referenceMap).length === 0) {
    return [];
  }

  const detectedLinks: PdfHyperlink[] = [];

  for (let pageIndex = 0; pageIndex < pdfDocument.numPages; pageIndex += 1) {
    const pageNumber = pageIndex + 1;
    const page = await pdfDocument.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const lines: PdfTextLine[] = [];
    const textItems: PdfTextLine[] = [];

    textContent.items.forEach((rawItem) => {
      if (!isPdfTextItem(rawItem)) {
        return;
      }

      const transformed = pdfjs.Util.transform(viewport.transform, rawItem.transform);
      const width = Math.max(0, rawItem.width);
      const height = Math.max(0, rawItem.height);
      const left = transformed[4];
      const top = transformed[5] - height;

      textItems.push({
        left,
        top,
        right: left + width,
        bottom: top + height,
        centerY: top + height / 2,
        text: rawItem.str,
      });
    });

    textItems
      .sort((a, b) => {
        if (Math.abs(a.top - b.top) > 4) {
          return a.top - b.top;
        }
        return a.left - b.left;
      })
      .forEach((item) => appendItemToLine(lines, item));

    lines.forEach((line, lineIndex) => {
      const normalizedText = normalizeMediaReferenceText(line.text);
      const referenceKeys = extractReferenceKeysFromText(normalizedText);

      if (referenceKeys.length === 0) {
        return;
      }

      referenceKeys.forEach((referenceKey, referenceIndex) => {
        const targetMediaId = referenceMap[referenceKey];
        if (!targetMediaId) {
          return;
        }

        const left = Math.max(0, line.left - PDF_REFERENCE_OVERLAY_PADDING);
        const top = Math.max(0, line.top - PDF_REFERENCE_OVERLAY_PADDING);
        const right = Math.min(viewport.width, line.right + PDF_REFERENCE_OVERLAY_PADDING);
        const bottom = Math.min(viewport.height, line.bottom + PDF_REFERENCE_OVERLAY_PADDING);
        const width = Math.max(0, right - left);
        const height = Math.max(0, bottom - top);

        detectedLinks.push({
          id: `pdf-auto-${pageNumber}-${lineIndex}-${referenceIndex}-${targetMediaId}`,
          page: pageNumber,
          x: (left + width / 2) / viewport.width,
          y: (top + height / 2) / viewport.height,
          width: width / viewport.width,
          height: height / viewport.height,
          targetMediaId,
        });
      });
    });
  }

  return detectedLinks;
}

interface PdfViewerProps {
  url: string;
  theme: "dark" | "light";
  /** Present PDFs as slide decks instead of long mobile documents. */
  presentationMode?: boolean;
  /** PDF 上的超链接区域 */
  hyperlinks?: PdfHyperlink[];
  /** Used to auto-detect clickable video/photo references from PDF text */
  mediaList?: MediaResource[];
  /** 点击超链接的回调 */
  onHyperlinkClick?: (targetMediaId: string) => void;
  /** 点击全屏按钮的回调 */
  onFullscreenClick?: () => void;
  /** 当前需要联动到课件页的媒体 */
  linkedMediaId?: string | null;
  /** 相同媒体重复选择时用于触发重新联动 */
  linkedMediaNonce?: number;
  /** 当前正在播放/激活的媒体 ID */
  activeMediaId?: string | null;
}

function PdfViewer(props: PdfViewerProps) {
  return <PdfDocumentView key={props.url} {...props} />;
}

function PdfDocumentView({
  url,
  presentationMode = false,
  hyperlinks = EMPTY_HYPERLINKS,
  mediaList = EMPTY_MEDIA_LIST,
  onHyperlinkClick,
  onFullscreenClick,
  linkedMediaId = null,
  linkedMediaNonce = 0,
  activeMediaId = null,
}: PdfViewerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // PDF 状态
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detectedHyperlinks, setDetectedHyperlinks] = useState<PdfHyperlink[]>([]);

  // 页面尺寸状态
  const [pageDimensions, setPageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [scale, setScale] = useState<number>(1);

  // 屏幕方向检测
  const [isLandscape, setIsLandscape] = useState<boolean>(
    typeof window !== "undefined" ? window.innerWidth > window.innerHeight : false
  );
  const [isMobilePresentation, setIsMobilePresentation] = useState(isMobilePresentationViewport);
  const usesPagedMode = isLandscape || presentationMode;
  const previousIsLandscapeRef = useRef(isLandscape);
  const suppressNextSlideClickRef = useRef(false);

  // 监听屏幕方向变化
  useEffect(() => {
    const handleResize = () => {
      const landscape = window.innerWidth > window.innerHeight;
      setIsLandscape(landscape);
      setIsMobilePresentation(isMobilePresentationViewport());
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 计算自适应缩放比例
  useEffect(() => {
    if (!wrapperRef.current || !pageDimensions) return;

    const calculateScale = () => {
      const container = wrapperRef.current!;
      const { width: containerWidth, height: containerHeight } = container.getBoundingClientRect();
      const { width: pageWidth, height: pageHeight } = pageDimensions;

      let newScale: number;

      if (usesPagedMode) {
        // 翻页模式：占满整个容器
        const scaleX = containerWidth / pageWidth;
        const availableHeight = presentationMode
          ? Math.max(0, containerHeight - DECK_CONTROLS_SPACE)
          : containerHeight;
        const scaleY = availableHeight / pageHeight;
        newScale = Math.min(scaleX, scaleY);
      } else {
        // 竖屏模式：占满容器宽度
        newScale = containerWidth / pageWidth;
      }

      setScale(Math.max(0.1, newScale));
    };

    calculateScale();

    const resizeObserver = new ResizeObserver(calculateScale);
    resizeObserver.observe(wrapperRef.current);

    return () => resizeObserver.disconnect();
  }, [pageDimensions, presentationMode, usesPagedMode]);

  // 获取页面尺寸
  const onPageLoadSuccess = useCallback((page: PDFPageProxy) => {
    const { width, height } = page.getViewport({ scale: 1 });
    setPageDimensions({ width, height });
    setIsLoading(false);
  }, []);

  // PDF 加载成功
  const onDocumentLoadSuccess = useCallback((nextPdf: PDFDocumentProxy) => {
    setPdfDocument(nextPdf);
    setDetectedHyperlinks([]);
    setError(null);
    setNumPages(nextPdf.numPages);
    setCurrentPage(1);
  }, []);

  // PDF 加载失败
  const onDocumentLoadError = useCallback((err: Error) => {
    console.error("Error loading PDF:", err);
    setError(err.message);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadDetectedHyperlinks = async () => {
      if (!pdfDocument || mediaList.length === 0 || hyperlinks.length > 0) {
        setDetectedHyperlinks([]);
        return;
      }

      try {
        const links = await detectReferenceHyperlinks(pdfDocument, mediaList);
        if (!isCancelled) {
          setDetectedHyperlinks(links);
        }
      } catch (detectionError) {
        console.error("Error detecting PDF reference hyperlinks:", detectionError);
        if (!isCancelled) {
          setDetectedHyperlinks([]);
        }
      }
    };

    void loadDetectedHyperlinks();

    return () => {
      isCancelled = true;
    };
  }, [hyperlinks.length, mediaList, pdfDocument]);

  const goToPage = useCallback((page: number) => {
    if (numPages <= 0) {
      return;
    }

    const safePage = Math.min(Math.max(page, 1), numPages);
    setCurrentPage(safePage);

    if (usesPagedMode || !scrollContainerRef.current) {
      return;
    }

    const pageWrappers = scrollContainerRef.current.querySelectorAll<HTMLElement>(".pdf-page-wrapper");
    const targetPage = pageWrappers[safePage - 1];
    if (!targetPage) {
      return;
    }

    window.requestAnimationFrame(() => {
      targetPage.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, [numPages, usesPagedMode]);

  useEffect(() => {
    if (previousIsLandscapeRef.current === isLandscape) {
      return;
    }

    previousIsLandscapeRef.current = isLandscape;

    if (numPages <= 0) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      goToPage(getPreservedPageAfterResize(currentPage, numPages));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [currentPage, goToPage, isLandscape, numPages]);

  // 横屏模式：翻页控制
  const nextPage = useCallback(() => {
    if (currentPage < numPages) {
      goToPage(currentPage + 1);
    }
  }, [currentPage, goToPage, numPages]);

  const prevPage = useCallback(() => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  }, [currentPage, goToPage]);

  // 键盘控制（横屏模式）
  useEffect(() => {
    if (!usesPagedMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        nextPage();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        prevPage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextPage, prevPage, usesPagedMode]);

  // 竖屏文档模式：滚动时更新当前页码
  useEffect(() => {
    if (usesPagedMode || !scrollContainerRef.current) return;

    const scrollContainer = scrollContainerRef.current;
    const pages = scrollContainer.querySelectorAll(".pdf-page-wrapper");

    const handleScroll = () => {
      const scrollTop = scrollContainer.scrollTop;
      const containerHeight = scrollContainer.clientHeight;

      let currentPageNum = 1;
      pages.forEach((page, index) => {
        const pageTop = (page as HTMLElement).offsetTop;

        if (scrollTop >= pageTop - containerHeight / 2) {
          currentPageNum = index + 1;
        }
      });

      setCurrentPage(currentPageNum);
    };

    scrollContainer.addEventListener("scroll", handleScroll, { passive: true });
    return () => scrollContainer.removeEventListener("scroll", handleScroll);
  }, [numPages, usesPagedMode]);

  // 翻页模式：滚轮翻页
  useEffect(() => {
    if (!usesPagedMode || !scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    let wheelTimeout: ReturnType<typeof setTimeout> | null = null;
    let scrollAccumulator = 0;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      scrollAccumulator += e.deltaY;

      if (wheelTimeout) clearTimeout(wheelTimeout);

      wheelTimeout = setTimeout(() => {
        if (Math.abs(scrollAccumulator) > 50) {
          if (scrollAccumulator > 0) {
            nextPage();
          } else {
            prevPage();
          }
          scrollAccumulator = 0;
        }
      }, 100);
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
      if (wheelTimeout) clearTimeout(wheelTimeout);
    };
  }, [nextPage, prevPage, usesPagedMode]);

  // 触摸滑动支持
  const [touchStart, setTouchStart] = useState<number>(0);
  const activeHyperlinks = hyperlinks.length > 0 ? hyperlinks : detectedHyperlinks;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!usesPagedMode) return;

    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;

    if (Math.abs(diff) > 50) {
      suppressNextSlideClickRef.current = true;

      if (diff > 0) {
        nextPage();
      } else {
        prevPage();
      }
    }
  }, [nextPage, prevPage, touchStart, usesPagedMode]);

  const handleSlideClick = useCallback(() => {
    if (suppressNextSlideClickRef.current) {
      suppressNextSlideClickRef.current = false;
      return;
    }

    if (!presentationMode || !isMobilePresentation) {
      return;
    }

    nextPage();
  }, [isMobilePresentation, nextPage, presentationMode]);

  useEffect(() => {
    if (!linkedMediaId || linkedMediaNonce <= 0) {
      return;
    }

    const targetHyperlink = activeHyperlinks.find(
      (hyperlink) => hyperlink.targetMediaId === linkedMediaId
    );

    if (!targetHyperlink) {
      return;
    }

    const frame = window.requestAnimationFrame(() => goToPage(targetHyperlink.page));
    return () => window.cancelAnimationFrame(frame);
  }, [activeHyperlinks, goToPage, linkedMediaId, linkedMediaNonce]);

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-xl bg-exp-raised p-8 text-center">
        <p className="text-sm text-exp-body">PDF 加载失败</p>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="relative w-full h-full overflow-hidden"
    >
      <style>
        {`
          .pdf-course-hotspot {
            border: 1.5px solid transparent;
            background-color: transparent;
            transition:
              border-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
              background-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
          }

          .pdf-course-hotspot:hover,
          .pdf-course-hotspot:focus-visible,
          .pdf-course-hotspot-active {
            border-color: rgba(10, 10, 10, 0.72);
            background-color: rgba(10, 10, 10, 0.04);
          }

          .pdf-course-hotspot:focus-visible {
            outline: none;
          }

          .pdf-course-hotspot-dot {
            background: #0a0a0a;
            box-shadow: 0 0 0 2px #ffffff;
            opacity: 0;
            transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1);
          }

          .pdf-course-hotspot:hover .pdf-course-hotspot-dot,
          .pdf-course-hotspot:focus-visible .pdf-course-hotspot-dot,
          .pdf-course-hotspot-active .pdf-course-hotspot-dot {
            opacity: 1;
          }
        `}
      </style>

      {/* 加载状态 */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-xl bg-exp-raised text-[13px] text-exp-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          正在加载 PDF
        </div>
      )}

      {/* PDF 内容容器 */}
      <div
        ref={scrollContainerRef}
        className={`w-full h-full ${usesPagedMode ? "overflow-hidden" : "overflow-y-auto"}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Document
          file={url}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={null}
          error={null}
          className={usesPagedMode ? "h-full w-full relative" : ""}
        >
          {usesPagedMode ? (
            // 翻页模式：预渲染所有页面，只显示当前页
            numPages > 0 && (
              <div
                className={`relative flex h-full w-full justify-center ${
                  presentationMode ? "items-start" : "items-center"
                }`}
              >
                {Array.from({ length: numPages }, (_, index) => (
                  <div
                    key={index}
                    className={`pdf-page-wrapper absolute flex items-center justify-center ${
                      presentationMode && isMobilePresentation && currentPage < numPages
                        ? "cursor-pointer"
                        : ""
                    }`}
                    onClick={handleSlideClick}
                    style={{
                      display: index + 1 === currentPage ? "flex" : "none",
                    }}
                  >
                    <div
                      className={
                        presentationMode
                          ? "relative overflow-hidden rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-exp-line-strong"
                          : "relative"
                      }
                    >
                      <Page
                        key={`page-${index + 1}-${scale.toFixed(2)}`}
                        pageNumber={index + 1}
                        scale={scale}
                        onLoadSuccess={index === 0 ? onPageLoadSuccess : undefined}
                        renderTextLayer={false}
                        renderAnnotationLayer={false}
                      />
                      {/* 超链接覆盖层 */}
                      {index + 1 === currentPage && activeHyperlinks.length > 0 && (
                        <div className="absolute inset-0 pointer-events-none">
                          {activeHyperlinks
                            .filter((h) => h.page === currentPage)
                            .map((hyperlink) => (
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
                                  className={`pdf-course-hotspot relative h-full w-full overflow-hidden rounded-lg pointer-events-auto ${
                                    hyperlink.targetMediaId === activeMediaId ? "pdf-course-hotspot-active" : ""
                                  }`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    onHyperlinkClick?.(hyperlink.targetMediaId);
                                  }}
                                  title={hyperlink.targetMediaId}
                                >
                                  <span className="pdf-course-hotspot-dot pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full" />
                                </button>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            // 竖屏文档模式：显示所有页面，垂直滚动
            Array.from({ length: numPages }, (_, index) => (
              <div
                key={index}
                className="pdf-page-wrapper flex justify-center"
              >
                <div className="relative">
                  <Page
                    key={`page-${index + 1}-${scale.toFixed(2)}`}
                    pageNumber={index + 1}
                    scale={scale}
                    onLoadSuccess={index === 0 ? onPageLoadSuccess : undefined}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                  />
                  {/* 超链接覆盖层 */}
                  {activeHyperlinks.length > 0 && (
                    <div className="absolute inset-0 pointer-events-none">
                      {activeHyperlinks
                        .filter((h) => h.page === index + 1)
                        .map((hyperlink) => (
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
                              className={`pdf-course-hotspot relative h-full w-full overflow-hidden rounded-lg pointer-events-auto ${
                                hyperlink.targetMediaId === activeMediaId ? "pdf-course-hotspot-active" : ""
                              }`}
                              onClick={(event) => {
                                event.stopPropagation();
                                onHyperlinkClick?.(hyperlink.targetMediaId);
                              }}
                              title={hyperlink.targetMediaId}
                            >
                              <span className="pdf-course-hotspot-dot pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </Document>
      </div>

      {/* 翻页模式：翻页控制 */}
      {usesPagedMode && !isLoading && numPages > 0 && (
        <>
          {onFullscreenClick && (
            <button
              type="button"
              onClick={onFullscreenClick}
              className={`absolute right-2 top-2 z-20 ${OVERLAY_BUTTON_CLASS}`}
              title="全屏"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          )}

          <div
            className={`absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-lg bg-black/70 p-1 text-white ${
              presentationMode && pageDimensions ? "" : "bottom-2"
            }`}
            style={
              presentationMode && pageDimensions
                ? { top: pageDimensions.height * scale + DECK_CONTROLS_GAP }
                : undefined
            }
          >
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
              {currentPage} / {numPages}
            </span>
            <button
              type="button"
              onClick={nextPage}
              disabled={currentPage >= numPages}
              className={DECK_CONTROL_BUTTON_CLASS}
              title="下一页"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      {/* 竖屏文档模式：页码显示 */}
      {!usesPagedMode && !isLoading && numPages > 0 && (
        <div className="fixed bottom-4 right-4 z-20 rounded-lg bg-black/70 px-2 py-1 font-mono text-xs tabular-nums text-white">
          {currentPage} / {numPages}
        </div>
      )}
    </div>
  );
}

export default PdfViewer;
