/**
 * Footer Component - Clay-style cream surface (NOT dark).
 * Anchors every page with surface-soft #faf5e8 background and ink text,
 * using canonical module names and hosting secondary links (意见反馈 · 关于).
 */

import { Link } from "react-router-dom";
import { ArrowUpRight, Github } from "lucide-react";

import { PolariScopeLogo } from "@/components/icons";
import {
  CANONICAL_MODULE_NAMES,
  FOOTER_LINK_GROUPS,
  type FooterLinkItem,
} from "./navigation";

function FooterLinkList({
  title,
  links,
}: {
  title: string;
  links: readonly FooterLinkItem[];
}) {
  return (
    <div>
      <p className="clay-caption">{title}</p>
      <div className="mt-4 flex flex-col gap-3">
        {links.map((link) =>
          link.external ? (
            <a
              key={link.path}
              href={link.path}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-clay-ink transition-colors hover:text-clay-pink"
            >
              {link.label}
              {link.label === "GitHub" ? (
                <Github className="h-4 w-4" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
            </a>
          ) : (
            <Link
              key={link.path}
              to={link.path}
              className="inline-flex items-center gap-2 text-sm font-medium text-clay-ink transition-colors hover:text-clay-pink"
            >
              {link.label}
            </Link>
          ),
        )}
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer
      className="relative mt-16 bg-clay-surface-soft px-4 py-12 text-clay-ink sm:mt-20 sm:px-6 sm:py-16 lg:mt-24 lg:px-8 lg:py-20"
      style={{ zIndex: 1000, position: "relative" }}
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 pb-10 sm:gap-12 sm:pb-12 md:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_0.85fr_0.85fr_0.85fr]">
          <div className="space-y-6 md:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-clay-surface-card">
                <PolariScopeLogo size={32} theme="light" animated={false} />
              </div>
              <div>
                <p className="clay-caption">PolariScope</p>
                <p className="clay-display-md mt-1" style={{ fontSize: "1.5rem", lineHeight: 1.2 }}>
                  偏振实验平台
                </p>
              </div>
            </Link>

            <p className="max-w-xl text-base leading-7 text-clay-body">
              围绕经典实验、实验单元、历史时间线、计算模拟与虚拟课题组，把偏振光学组织成更清晰的研究型学习路径。
            </p>

            <div className="flex flex-wrap gap-3">
              <Link to="/experiments" className="clay-button-primary">
                {CANONICAL_MODULE_NAMES.experiments}
              </Link>
              <Link to="/lab/explore" className="clay-button-secondary">
                {CANONICAL_MODULE_NAMES.lab}
              </Link>
            </div>
          </div>

          {FOOTER_LINK_GROUPS.map((group) => (
            <FooterLinkList key={group.title} title={group.title} links={group.links} />
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-clay-surface-strong pt-8 text-sm text-clay-muted md:flex-row md:items-center md:justify-between">
          <p>PolariScope © 2026</p>
          <p>用偏振光打开科学的窗户</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
