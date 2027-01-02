/**
 * PersistentHeader - 全站统一顶部导航栏组件
 * Mobbin-informed compact grouped top navigation (Claude / Anthropic Docs pattern):
 * - 左侧品牌标志与站名（桌面端与移动端均展示，点击返回首页）
 * - 桌面端分组下拉菜单（学习 · 探索 · 社区）+ 测验直达项
 * - 底部下划线激活态替代冗余模块胶囊
 * - 移动端抽屉菜单按分组组织，并在底部提供意见反馈、关于及访客认证入口
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, Menu, X } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { useSystem } from "@/contexts/SystemContext";
import { useAuthDialogStore } from "@/stores/authDialogStore";
import { cn } from "@/utils/classNames";
import type { ModuleIconKey } from "@/components/icons";
import { AuthThemeSwitcher } from "../ui/AuthThemeSwitcher";
import {
  PRIMARY_DIRECT_LINKS,
  PRIMARY_NAV_GROUPS,
  SECONDARY_NAV_LINKS,
  isNavGroupActive,
  isRouteActive,
  type NavGroup,
} from "./navigation";

export type PersistentHeaderModuleKey =
  | ModuleIconKey
  | "basicCourse"
  | "game3d"
  | "game2d"
  | "course"
  | "units"
  | "unit"
  | "devices"
  | "profile";

export interface PersistentHeaderProps {
  moduleKey?: PersistentHeaderModuleKey;
  moduleNameKey?: string;
  moduleName?: string;
  showSettings?: boolean;
  compact?: boolean;
  rightContent?: ReactNode;
  centerContent?: ReactNode;
  className?: string;
  variant?: "transparent" | "solid" | "glass";
  showBreadcrumb?: boolean;
}

function MobileGuestAuthActions({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const { isSystemHealthy } = useSystem();
  const openDialog = useAuthDialogStore((state) => state.openDialog);

  if (isAuthenticated || !isSystemHealthy) {
    return null;
  }

  return (
    <div className="grid grid-cols-2 gap-2 pt-2 sm:hidden">
      <button
        type="button"
        onClick={() => {
          onDone();
          openDialog("login");
        }}
        className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--nav-border)] bg-[var(--nav-icon-bg)] px-4 text-sm font-medium text-[var(--paper-foreground)] transition-colors hover:bg-[var(--nav-item-hover)]"
      >
        {t("auth.login", "登录")}
      </button>
      <button
        type="button"
        onClick={() => {
          onDone();
          openDialog("register");
        }}
        className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--paper-foreground)] px-4 text-sm font-semibold text-[var(--paper-bg)] transition-opacity hover:opacity-90"
      >
        {t("auth.register", "注册")}
      </button>
    </div>
  );
}

export function PersistentHeader({
  showSettings = true,
  rightContent,
  centerContent,
  className,
  variant = "solid",
}: PersistentHeaderProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroupId, setOpenGroupId] = useState<NavGroup["id"] | null>(null);
  const openGroupIdRef = useRef<NavGroup["id"] | null>(null);
  const hoverOpenedAtRef = useRef(0);
  const navRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setGroupOpen = useCallback((next: NavGroup["id"] | null) => {
    openGroupIdRef.current = next;
    setOpenGroupId(next);
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openGroupWithHover = useCallback(
    (groupId: NavGroup["id"]) => {
      clearCloseTimer();
      if (openGroupIdRef.current !== groupId) {
        hoverOpenedAtRef.current = Date.now();
        setGroupOpen(groupId);
      }
    },
    [clearCloseTimer, setGroupOpen],
  );

  const scheduleCloseGroup = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      hoverOpenedAtRef.current = 0;
      setGroupOpen(null);
    }, 130);
  }, [clearCloseTimer, setGroupOpen]);

  const route = location.pathname + location.search;
  const [menuRoute, setMenuRoute] = useState(route);
  if (menuRoute !== route) {
    setMenuRoute(route);
    setMobileMenuOpen(false);
    setOpenGroupId(null);
  }

  useEffect(() => {
    hoverOpenedAtRef.current = 0;
    openGroupIdRef.current = null;
    clearCloseTimer();
  }, [route, clearCloseTimer]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!openGroupId && !mobileMenuOpen) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (openGroupId && navRef.current && !navRef.current.contains(event.target as Node)) {
        hoverOpenedAtRef.current = 0;
        setGroupOpen(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        hoverOpenedAtRef.current = 0;
        setGroupOpen(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen, openGroupId, setGroupOpen]);

  const isTransparent = variant === "transparent";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors",
        isTransparent
          ? "border-b border-transparent bg-transparent text-white shadow-none"
          : "border-b border-[var(--nav-border)] bg-[var(--nav-bg)] text-[var(--paper-foreground)] backdrop-blur-md",
        className,
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center gap-3">
          <Link
            to="/"
            className="group flex min-w-0 shrink-0 items-center gap-2.5 transition-opacity hover:opacity-90"
            title={t("common.home", "首页")}
          >
            <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/8 bg-white px-1.5 sm:w-[4.75rem]">
              <picture className="w-full">
                <source type="image/webp" srcSet="/images/polariscope-navbar-logo.webp" />
                <img
                  src="/images/polariscope-navbar-logo.png"
                  alt=""
                  className="h-auto w-full transition-transform duration-200 group-hover:scale-105"
                />
              </picture>
            </div>

            <div className="min-w-0">
              <p
                className={cn(
                  "max-sm:hidden truncate text-[12px] font-semibold uppercase tracking-[0.14em] leading-tight",
                  isTransparent ? "text-white/75" : "text-[var(--paper-muted)]",
                )}
              >
                PolariScope
              </p>
              <p
                className="truncate text-sm font-semibold leading-tight sm:text-[15px]"
                style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.01em" }}
              >
                偏振实验平台
              </p>
            </div>
          </Link>

          <nav
            ref={navRef}
            aria-label="主导航"
            className="ml-6 hidden h-full items-stretch gap-1 lg:flex"
          >
            {PRIMARY_NAV_GROUPS.map((group) => {
              const isGroupActive = isNavGroupActive(location.pathname, group);
              const isOpen = openGroupId === group.id;

              return (
                <div
                  key={group.id}
                  className="relative flex h-full items-stretch"
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      openGroupWithHover(group.id);
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") {
                      scheduleCloseGroup();
                    }
                  }}
                >
                  <button
                    type="button"
                    data-nav-group={group.id}
                    data-active={isGroupActive ? "true" : "false"}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    aria-controls={`desktop-nav-panel-${group.id}`}
                    onClick={() => {
                      clearCloseTimer();
                      if (openGroupIdRef.current === group.id) {
                        if (Date.now() - hoverOpenedAtRef.current < 400) {
                          hoverOpenedAtRef.current = 0;
                          setGroupOpen(group.id);
                          return;
                        }
                        hoverOpenedAtRef.current = 0;
                        setGroupOpen(null);
                        return;
                      }
                      hoverOpenedAtRef.current = 0;
                      setGroupOpen(group.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        hoverOpenedAtRef.current = 0;
                        setGroupOpen(group.id);
                      }
                    }}
                    className={cn(
                      "relative inline-flex h-full shrink-0 items-center gap-1 px-3.5 text-sm whitespace-nowrap transition-colors",
                      "after:pointer-events-none after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:transition-opacity",
                      isTransparent
                        ? isGroupActive
                          ? "font-semibold text-white after:bg-white after:opacity-100"
                          : "font-medium text-white/80 hover:text-white after:bg-white/60 after:opacity-0 hover:after:opacity-50"
                        : isGroupActive
                          ? "font-semibold text-[var(--paper-foreground)] after:bg-[var(--nav-underline)] after:opacity-100"
                          : cn(
                              "font-medium text-[var(--paper-muted)] hover:text-[var(--paper-foreground)] after:bg-[var(--paper-foreground)] after:opacity-0",
                              isOpen && "text-[var(--paper-foreground)]",
                            ),
                    )}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200",
                        isOpen && "rotate-180 opacity-100",
                      )}
                    />
                  </button>

                  {isOpen && (
                    <div
                      id={`desktop-nav-panel-${group.id}`}
                      aria-label={`${group.label}菜单`}
                      className="absolute left-0 top-[calc(100%+0.375rem)] z-50 w-72 rounded-2xl border border-[var(--nav-border)] bg-[var(--nav-dropdown-bg)] p-2 text-[var(--paper-foreground)] shadow-[0_18px_42px_-16px_rgba(10,10,10,0.24)]"
                    >
                      <div className="flex flex-col gap-0.5">
                        {group.items.map((item) => {
                          const ItemIcon = item.icon;
                          const isItemActive = isRouteActive(location.pathname, item.matchPrefixes);

                          return (
                            <Link
                              key={item.path}
                              to={item.path}
                              aria-current={isItemActive ? "page" : undefined}
                              onClick={() => {
                                hoverOpenedAtRef.current = 0;
                                setGroupOpen(null);
                              }}
                              className={cn(
                                "group/item flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors",
                                isItemActive
                                  ? "bg-[var(--nav-item-hover)] text-[var(--paper-foreground)]"
                                  : "text-[var(--paper-foreground)] hover:bg-[var(--nav-item-hover)]",
                              )}
                            >
                              <span
                                className={cn(
                                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                                  isItemActive
                                    ? "border-[var(--nav-underline)] bg-[var(--nav-icon-bg)] text-[var(--paper-foreground)]"
                                    : "border-[var(--nav-border)] bg-[var(--nav-icon-bg)] text-[var(--paper-muted)] group-hover/item:text-[var(--paper-foreground)]",
                                )}
                              >
                                <ItemIcon className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                  <span className={cn("text-sm", isItemActive ? "font-semibold" : "font-medium")}>
                                    {item.label}
                                  </span>
                                  {isItemActive && (
                                    <span
                                      aria-hidden="true"
                                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--nav-underline)]"
                                    />
                                  )}
                                </span>
                                <span className="mt-0.5 block text-xs leading-5 text-[var(--paper-muted)]">
                                  {item.description}
                                </span>
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {PRIMARY_DIRECT_LINKS.map((item) => {
              const isActive = isRouteActive(location.pathname, item.matchPrefixes);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={isActive ? "page" : undefined}
                  data-active={isActive ? "true" : "false"}
                  className={cn(
                    "relative inline-flex h-full shrink-0 items-center px-3.5 text-sm whitespace-nowrap transition-colors",
                    "after:pointer-events-none after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:transition-opacity",
                    isTransparent
                      ? isActive
                        ? "font-semibold text-white after:bg-white after:opacity-100"
                        : "font-medium text-white/80 hover:text-white after:bg-white/60 after:opacity-0 hover:after:opacity-50"
                      : isActive
                        ? "font-semibold text-[var(--paper-foreground)] after:bg-[var(--nav-underline)] after:opacity-100"
                        : "font-medium text-[var(--paper-muted)] hover:text-[var(--paper-foreground)] after:bg-[var(--paper-foreground)] after:opacity-0",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {rightContent}
            {showSettings && <AuthThemeSwitcher compact />}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors lg:hidden",
                isTransparent
                  ? "border-white/20 bg-black/25 text-white"
                  : "border-[var(--nav-border)] bg-[var(--nav-icon-bg)] text-[var(--paper-foreground)] hover:bg-[var(--nav-item-hover)]",
              )}
              aria-label={mobileMenuOpen ? "关闭菜单" : "打开菜单"}
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-mobile-nav"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {(mobileMenuOpen || centerContent) && (
          <div
            className={cn(
              "border-t py-3",
              isTransparent ? "border-white/16" : "border-[var(--nav-border)]",
            )}
          >
            <div className="flex flex-col gap-3 lg:gap-4">
              {mobileMenuOpen && (
                <nav
                  id="primary-mobile-nav"
                  aria-label="移动端主导航"
                  className="max-h-[calc(100dvh-5rem)] space-y-4 overflow-y-auto pb-1 lg:hidden"
                >
                  {PRIMARY_NAV_GROUPS.map((group) => (
                    <div key={group.id} className="space-y-1.5">
                      <p
                        className={cn(
                          "px-2 text-xs font-semibold tracking-[0.12em]",
                          isTransparent ? "text-white/65" : "text-[var(--paper-muted)]",
                        )}
                      >
                        {group.label}
                      </p>
                      <div className="grid gap-1 sm:grid-cols-2">
                        {group.items.map((item) => {
                          const ItemIcon = item.icon;
                          const isActive = isRouteActive(location.pathname, item.matchPrefixes);

                          return (
                            <Link
                              key={item.path}
                              to={item.path}
                              aria-current={isActive ? "page" : undefined}
                              className={cn(
                                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                                isTransparent
                                  ? isActive
                                    ? "border-l-2 border-white bg-white/14 font-semibold text-white"
                                    : "text-white/85 hover:bg-white/10 hover:text-white"
                                  : isActive
                                    ? "border-l-2 border-[var(--nav-underline)] bg-[var(--nav-item-hover)] font-semibold text-[var(--paper-foreground)]"
                                    : "font-medium text-[var(--paper-foreground)] hover:bg-[var(--nav-item-hover)]",
                              )}
                            >
                              <ItemIcon
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isTransparent
                                    ? "text-white/80"
                                    : isActive
                                      ? "text-[var(--paper-foreground)]"
                                      : "text-[var(--paper-muted)]",
                                )}
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div
                    className={cn(
                      "border-t pt-3",
                      isTransparent ? "border-white/16" : "border-[var(--nav-border)]",
                    )}
                  >
                    <div className="grid gap-1 sm:grid-cols-2">
                      {[...PRIMARY_DIRECT_LINKS, ...SECONDARY_NAV_LINKS].map((item) => {
                        const ItemIcon = item.icon;
                        const isActive = isRouteActive(location.pathname, item.matchPrefixes);

                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                              isTransparent
                                ? isActive
                                  ? "border-l-2 border-white bg-white/14 font-semibold text-white"
                                  : "text-white/80 hover:bg-white/10 hover:text-white"
                                : isActive
                                  ? "border-l-2 border-[var(--nav-underline)] bg-[var(--nav-item-hover)] font-semibold text-[var(--paper-foreground)]"
                                  : "font-medium text-[var(--paper-muted)] hover:bg-[var(--nav-item-hover)] hover:text-[var(--paper-foreground)]",
                            )}
                          >
                            <ItemIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>

                    {showSettings && (
                      <MobileGuestAuthActions onDone={() => setMobileMenuOpen(false)} />
                    )}
                  </div>
                </nav>
              )}

              {centerContent ? (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 flex-1 md:flex md:justify-end">{centerContent}</div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
