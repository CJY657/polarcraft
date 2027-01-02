/**
 * Topic backlinks ("引用自")
 * 反向引用区块
 *
 * Lists the topics whose description or discussion references this one, grouped
 * by source topic. The server decides what is visible — a source the viewer may
 * not open is absent entirely, not shown as a locked or empty row — so this
 * component renders whatever it is handed without further filtering.
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { profileApi } from "@/lib/profile.service";
import { formatProjectIssueNumber } from "../project/projectIssue";
import {
  researchApi,
  type BacklinkGroup,
  type BacklinkLocation,
} from "@/lib/research.service";

const LOCATION_LABELS: Record<BacklinkLocation["type"], string> = {
  description_zh: "中文简介",
  description_en: "英文简介",
  comment: "讨论区",
};

function locationHref(projectId: string, location: BacklinkLocation): string {
  return location.type === "comment"
    ? `/lab/projects/${projectId}#discussion-comment-${location.comment_id}`
    : `/lab/projects/${projectId}#project-description`;
}

interface TopicBacklinksSectionProps {
  projectId: string;
  /** Guests and non-members read through the public endpoint. */
  usePublicEndpoint?: boolean;
  /** Render as standalone section or compact row inside ProjectPropertiesPanel. */
  variant?: "section" | "property";
}

export default function TopicBacklinksSection(props: TopicBacklinksSectionProps) {
  const key = props.projectId + (props.usePublicEndpoint ? ':public' : ':member');
  return <Backlinks key={key} {...props} />;
}

function Backlinks({
  projectId,
  usePublicEndpoint = false,
  variant = "section",
}: TopicBacklinksSectionProps) {
  const [groups, setGroups] = useState<BacklinkGroup[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = usePublicEndpoint
      ? profileApi.getPublicProjectBacklinks(projectId, page)
      : researchApi.getProjectBacklinks(projectId, page);

    load
      .then((result) => {
        if (cancelled) return;
        // ponytail: append on page > 1, replace on page 1 — no cursor bookkeeping.
        setGroups((current) => (page === 1 ? result.items : [...current, ...result.items]));
        setTotal(result.total);
      })
      .catch(() => {
        // A failed load leaves the section empty rather than blocking the page.
        if (!cancelled && page === 1) setGroups([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, page, usePublicEndpoint]);

  if (groups.length === 0) {
    return null;
  }

  const isProperty = variant === "property";

  return (
    <section
      className={isProperty ? "border-t border-[var(--research-line)] px-5 py-3.5" : "mt-6"}
      aria-labelledby="topic-backlinks-heading"
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          id="topic-backlinks-heading"
          className="text-[13px] font-medium text-[var(--research-muted)]"
        >
          被提及 · 引用自
        </h3>
        <span className="text-[13px] tabular-nums text-[var(--research-muted)]">
          {total}
        </span>
      </div>

      <ul className="mt-2.5 flex list-none flex-col gap-2.5 p-0">
        {groups.map((group) => {
          const issueNumberLabel = formatProjectIssueNumber(group.issue_number);

          return (
            <li
              key={group.project_id}
              className="flex flex-col gap-1 text-[14px] leading-6"
            >
              <Link
                to={`/lab/projects/${group.project_id}`}
                className="group inline-flex flex-wrap items-center gap-1.5 font-medium text-[var(--paper-foreground)]"
              >
                {issueNumberLabel && <span className="research-tag">{issueNumberLabel}</span>}
                <span className="underline decoration-[var(--research-line)] underline-offset-4 transition-colors group-hover:decoration-[var(--paper-foreground)]">
                  {group.name_zh}
                </span>
              </Link>
              <span className="inline-flex flex-wrap gap-1.5">
                {group.locations.map((location) => (
                  <Link
                    key={`${location.type}-${location.comment_id ?? ""}`}
                    to={locationHref(group.project_id, location)}
                    className="rounded-md border border-[var(--research-line)] px-2 py-0.5 text-[13px] text-[var(--research-muted)] transition-colors hover:border-[var(--research-edge)] hover:text-[var(--paper-foreground)]"
                  >
                    {LOCATION_LABELS[location.type]}
                  </Link>
                ))}
              </span>
            </li>
          );
        })}
      </ul>

      {groups.length < total && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => {
            setIsLoading(true);
            setPage((current) => current + 1);
          }}
          className="mt-3 text-sm font-medium text-[var(--paper-foreground)] underline decoration-[var(--research-line)] underline-offset-4 transition-colors hover:decoration-[var(--paper-foreground)] disabled:opacity-50"
        >
          {isLoading ? "加载中…" : `显示更多引用（共 ${total} 个课题）`}
        </button>
      )}
    </section>
  );
}
