/**
 * ExperimentCurriculumDrawer - 移动端实验目录抽屉
 *
 * 与桌面侧栏共用同一套层级导航内容；支持 Escape、遮罩关闭、
 * 关闭按钮、焦点归位与页面滚动锁定。
 */

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ExperimentCurriculumDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  theme: "dark" | "light";
  children: ReactNode;
}

export function ExperimentCurriculumDrawer({
  isOpen,
  onClose,
  title,
  closeLabel,
  children,
}: ExperimentCurriculumDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // 打开时记录来源焦点，关闭后归位
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();

    return () => {
      previouslyFocusedRef.current?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // 抽屉打开时锁定页面滚动
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="exp-workspace fixed inset-0 z-[9998] lg:hidden">
      <button
        type="button"
        data-testid="curriculum-drawer-backdrop"
        aria-label={closeLabel}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-black/40"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        data-testid="curriculum-drawer"
        className="persistent-scrollbar absolute inset-y-0 left-0 flex w-[88%] max-w-[320px] flex-col overflow-y-auto overscroll-contain border-r border-exp-line bg-exp-rail shadow-[0_8px_24px_rgba(0,0,0,0.12)] focus:outline-none"
      >
        <div className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-exp-line bg-exp-rail px-4">
          <p className="text-sm font-semibold text-exp-ink">{title}</p>
          <button
            type="button"
            onClick={onClose}
            data-testid="curriculum-drawer-close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-exp-muted transition-colors duration-150 ease-exp hover:bg-exp-ink/5 hover:text-exp-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-ink"
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
