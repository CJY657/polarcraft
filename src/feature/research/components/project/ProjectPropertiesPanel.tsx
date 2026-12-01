/**
 * Project Properties Panel
 * 议题属性侧栏
 *
 * 将议题的状态、可见范围、协作招募状态、组长与规模、创建/更新时间与反向引用
 * 收拢到右侧固定属性面板，对标 Linear / GitHub Issues 的单层分割线键值结构，
 * 不做卡片套卡片。
 */

import { Globe, Lock } from "lucide-react";
import { ProjectLifecycleBadges } from "../../projectLifecycle";
import { formatProjectDate } from "../../pages/researchProjectViewModel";
import { PROJECT_ISSUE_DIFFICULTY_OPTIONS, type ProjectIssueDifficulty } from "./projectIssue";
import { ProjectIssueStateBadge } from "./ProjectIssues";
import { ResearchSectionCard } from "../shared/ResearchSectionCard";
import TopicBacklinksSection from "../shared/TopicBacklinksSection";

interface ProjectPropertiesPanelProps {
  projectId: string;
  status: string;
  isDormant?: boolean;
  isPublic?: boolean;
  isRecruiting: boolean;
  requireApproval: boolean;
  difficulty?: ProjectIssueDifficulty | null;
  ownerDisplayName?: string | null;
  memberCount: number;
  maxMembers?: number | null;
  createdAt: string;
  updatedAt?: string | null;
  lastActivityAt?: string | null;
  usePublicEndpoint?: boolean;
  isExampleProject?: boolean;
}

function getDifficultyText(difficulty?: ProjectIssueDifficulty | null): string | null {
  if (!difficulty) {
    return null;
  }
  return PROJECT_ISSUE_DIFFICULTY_OPTIONS.find((opt) => opt.value === difficulty)?.label ?? null;
}

export function ProjectPropertiesPanel({
  projectId,
  status,
  isDormant = false,
  isPublic = true,
  isRecruiting,
  requireApproval,
  difficulty,
  ownerDisplayName,
  memberCount,
  maxMembers,
  createdAt,
  updatedAt,
  lastActivityAt,
  usePublicEndpoint = false,
  isExampleProject = false,
}: ProjectPropertiesPanelProps) {
  const difficultyLabel = getDifficultyText(difficulty);
  const collaborationLabel = isRecruiting
    ? `开放招募 · ${requireApproval ? "需审批" : "免审批"}`
    : "组内协作";
  const latestTimestamp = lastActivityAt || updatedAt || createdAt;
  const safeMemberCount =
    typeof memberCount === "number" && Number.isFinite(memberCount) ? memberCount : 0;
  const scaleSuffix =
    typeof maxMembers === "number" && maxMembers > 0
      ? `${safeMemberCount} / ${maxMembers} 人`
      : `${safeMemberCount} 人`;
  const ownerAndScaleText = ownerDisplayName
    ? `${ownerDisplayName} · ${scaleSuffix}`
    : `共 ${scaleSuffix}`;

  return (
    <section aria-label="议题属性" data-testid="project-properties-panel">
      <ResearchSectionCard title="议题属性" flush>
        <dl className="divide-y divide-[var(--research-line)] text-[14px]">
          <div className="flex items-start justify-between gap-3 px-5 py-3">
            <dt className="shrink-0 pt-0.5 text-[var(--research-muted)]">当前状态</dt>
            <dd className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 text-right font-medium text-[var(--paper-foreground)]">
              <ProjectIssueStateBadge status={status} />
              <span aria-hidden="true" className="text-[var(--research-line)]">·</span>
              <ProjectLifecycleBadges status={status} isDormant={isDormant} />
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <dt className="shrink-0 text-[var(--research-muted)]">可见范围</dt>
            <dd className="inline-flex items-center gap-1.5 font-medium text-[var(--paper-foreground)]">
              {isPublic ? (
                <>
                  <Globe className="h-4 w-4 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>公开课题</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>私密课题</span>
                </>
              )}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-3 px-5 py-3">
            <dt className="shrink-0 text-[var(--research-muted)]">协作招募</dt>
            <dd className="text-right font-medium text-[var(--paper-foreground)]">
              <span>{collaborationLabel}</span>
              {difficultyLabel && (
                <span className="text-[var(--research-muted)]">{` · ${difficultyLabel}难度`}</span>
              )}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-3 px-5 py-3">
            <dt className="shrink-0 text-[var(--research-muted)]">组长与规模</dt>
            <dd className="text-right font-medium tabular-nums text-[var(--paper-foreground)]">
              {ownerAndScaleText}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <dt className="shrink-0 text-[var(--research-muted)]">立项时间</dt>
            <dd className="text-right font-medium tabular-nums text-[var(--paper-foreground)]">
              {formatProjectDate(createdAt)}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <dt className="shrink-0 text-[var(--research-muted)]">最近更新</dt>
            <dd className="text-right font-medium tabular-nums text-[var(--paper-foreground)]">
              {formatProjectDate(latestTimestamp)}
            </dd>
          </div>
        </dl>

        {!isExampleProject && projectId && (
          <TopicBacklinksSection
            projectId={projectId}
            usePublicEndpoint={usePublicEndpoint}
            variant="property"
          />
        )}
      </ResearchSectionCard>
    </section>
  );
}
