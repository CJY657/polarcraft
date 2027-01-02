/**
 * Public Project Explore Page
 * 公开课题浏览页面
 */

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpenText,
  ChevronDown,
  FlaskConical,
  Loader2,
  LogIn,
  Plus,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSystem } from "@/contexts/SystemContext";
import { PersistentHeader } from "@/components/shared";
import { profileApi, type PublicProject } from "@/lib/profile.service";
import { formatUserIdentity, getUserIdentityInitial, type IdentityLike } from "@/lib/identity";
import { cn } from "@/utils/classNames";
import {
  PROJECT_EXPLORE_DISPLAY_MODE_OPTIONS,
  sortPublicProjectsByDisplayMode,
  type ProjectDisplayMode,
} from "../components/project/projectDisplayModes";
import {
  formatProjectIssueNumber,
  PROJECT_ISSUE_DIFFICULTY_OPTIONS,
} from "../components/project/projectIssue";
import { ProjectLifecycleBadges } from "../projectLifecycle";
import { ProjectCoverImage } from "../components/shared/ProjectCoverImage";
import { ResearchGroupGuideDialog } from "../components/project/ResearchGroupGuideDialog";
import { useAuthDialogStore } from "@/stores/authDialogStore";

import type { CustomSproutProposal } from "@/feature/basic-course/types";
import type { CreateProjectDraft } from "../components/project/CreateProjectWizard";

const CreateProjectWizard = lazy(() =>
  import("../components/project/CreateProjectWizard").then((module) => ({ default: module.CreateProjectWizard }))
);
const ProjectApplicationForm = lazy(() =>
  import("../components/project/ProjectApplicationForm").then((module) => ({ default: module.ProjectApplicationForm }))
);

/** 每页加载的课题数量；返回数量等于页大小时认为可能还有下一页 */
const EXPLORE_PAGE_SIZE = 24;
const MAX_STACKED_AVATARS = 4;

type ExploreStatusFilter = "all" | "recruiting" | "review_pending";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{ value: ExploreStatusFilter; label: string }> = [
  { value: "all", label: "全部" },
  { value: "recruiting", label: "招募中" },
  { value: "review_pending", label: "待评审" },
];

interface AvatarItem extends IdentityLike {
  key: string;
  avatarUrl: string | null;
}

function getApplyButtonLabel(project: PublicProject) {
  if (project.has_pending_application) return "待审核";
  if (project.is_recruiting === false) return "招募已停止";
  return project.require_approval ? "申请加入" : "立即加入";
}

function getDifficultyLabel(project: PublicProject) {
  return (
    PROJECT_ISSUE_DIFFICULTY_OPTIONS.find((option) => option.value === project.challenge_difficulty)?.label ??
    null
  );
}

function formatTopicUpdatedDate(dateValue?: string | null): string | null {
  if (!dateValue) return null;
  const isoDateMatch = dateValue.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDateMatch) {
    return isoDateMatch[1];
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function resolveOwnerIdentity(project: PublicProject): AvatarItem | null {
  const ownerMember = project.members.find((member) => member.role === "owner");
  if (project.owner_username) {
    return {
      key: `owner-${project.owner_username}`,
      username: project.owner_username,
      nickname: project.owner_nickname ?? ownerMember?.nickname ?? null,
      real_name: project.owner_real_name ?? ownerMember?.real_name ?? null,
      show_real_name_publicly:
        project.owner_show_real_name_publicly ?? ownerMember?.show_real_name_publicly ?? false,
      avatarUrl: project.owner_avatar_url ?? ownerMember?.avatar_url ?? null,
    };
  }
  if (ownerMember) {
    return {
      key: `owner-${ownerMember.username}`,
      username: ownerMember.username,
      nickname: ownerMember.nickname ?? null,
      real_name: ownerMember.real_name ?? null,
      show_real_name_publicly: ownerMember.show_real_name_publicly ?? false,
      avatarUrl: ownerMember.avatar_url ?? null,
    };
  }
  return null;
}

function resolveAvatarItems(project: PublicProject, ownerIdentity: AvatarItem | null): AvatarItem[] {
  if (project.members.length > 0) {
    return project.members.slice(0, MAX_STACKED_AVATARS).map((member, index) => ({
      key: `${member.username || "member"}-${index}`,
      username: member.username,
      nickname: member.nickname ?? null,
      real_name: member.real_name ?? null,
      show_real_name_publicly: member.show_real_name_publicly ?? false,
      avatarUrl: member.avatar_url ?? null,
    }));
  }
  if (ownerIdentity) {
    return [ownerIdentity];
  }
  return [];
}

function MemberAvatarBubble({ item }: { item: AvatarItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const label = formatUserIdentity(item, "成员");
  const initial = getUserIdentityInitial(item, "成");

  return (
    <span
      title={label}
      aria-label={label}
      className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--research-surface)] bg-[var(--research-head)] text-xs font-semibold text-[var(--paper-foreground)]"
    >
      {item.avatarUrl && !imgFailed ? (
        <img
          src={item.avatarUrl}
          alt={label}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        initial
      )}
    </span>
  );
}

function StackedMemberAvatars({
  project,
  ownerIdentity,
}: {
  project: PublicProject;
  ownerIdentity: AvatarItem | null;
}) {
  const avatarItems = resolveAvatarItems(project, ownerIdentity);
  const totalMembers = Math.max(project.member_count, avatarItems.length);
  const overflowCount = Math.max(0, totalMembers - avatarItems.length);

  if (avatarItems.length === 0 && overflowCount === 0) {
    return null;
  }

  return (
    <div
      data-testid={`project-avatars-${project.id}`}
      className="flex shrink-0 items-center -space-x-2"
      aria-label={`成员头像（共 ${totalMembers} 人）`}
    >
      {avatarItems.map((item) => (
        <MemberAvatarBubble key={item.key} item={item} />
      ))}
      {overflowCount > 0 && (
        <span
          className="relative inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border-2 border-[var(--research-surface)] bg-[var(--research-chip)] px-1.5 text-xs font-semibold tabular-nums text-[var(--paper-foreground)]"
          title={`另有 ${overflowCount} 位成员`}
        >
          +{overflowCount}
        </span>
      )}
    </div>
  );
}

export function PublicProjectExplorePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isSystemHealthy } = useSystem();
  const openDialog = useAuthDialogStore((state) => state.openDialog);
  const [pendingDraft, setPendingDraft] = useState<CreateProjectDraft | null>(null);

  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ExploreStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [displayMode, setDisplayMode] = useState<ProjectDisplayMode>("updated_desc");
  const [retryCount, setRetryCount] = useState(0);
  const [selectedProject, setSelectedProject] = useState<PublicProject | null>(null);
  const [isApplicationFormOpen, setIsApplicationFormOpen] = useState(false);
  const [manuallyOpened, setIsCreateWizardOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const proposal = (location.state as { sproutProposal?: CustomSproutProposal } | null)?.sproutProposal;
  const [lastProposal, setLastProposal] = useState<CustomSproutProposal>();
  if (proposal !== lastProposal) {
    setLastProposal(proposal);
    if (proposal) {
      const descriptionParts = [
        proposal.triggerObservation ? `触发观察：${proposal.triggerObservation}` : "",
        proposal.lowCostGear ? `低成本器材建议：${proposal.lowCostGear}` : "",
        proposal.parentStepId ? `源自基础课实验节点：${proposal.parentStepId}` : "",
      ].filter(Boolean);

      setPendingDraft({
        name_zh: proposal.title,
        description_zh: descriptionParts.join("\n\n"),
        research_questions_zh: proposal.researchQuestion,
        research_hypotheses_zh: proposal.competingHypotheses,
        basic_plan_zh: proposal.controlOpticalPath,
      });
    }
  }

  useEffect(() => {
    if (proposal) navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, proposal, navigate]);

  useEffect(() => {
    if (pendingDraft && !authLoading && !isAuthenticated) openDialog("login");
  }, [pendingDraft, authLoading, isAuthenticated, openDialog]);

  const isCreateWizardOpen = manuallyOpened || Boolean(
    pendingDraft && !authLoading && isAuthenticated && isSystemHealthy,
  );

  const baseFilters = useMemo(
    () => ({
      recruiting: statusFilter === "recruiting" ? true : undefined,
      search: searchQuery || undefined,
      status: statusFilter === "review_pending" ? ("review_pending" as const) : undefined,
    }),
    [statusFilter, searchQuery]
  );

  const hasActiveFilter = Boolean(searchQuery) || statusFilter !== "all";

  useEffect(() => {
    let shouldIgnoreResult = false;

    async function fetchProjects() {
      if (!isSystemHealthy) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const data = await profileApi.getPublicProjects({
          ...baseFilters,
          limit: EXPLORE_PAGE_SIZE,
        });
        if (!shouldIgnoreResult) {
          setProjects(data);
          setHasMore(data.length === EXPLORE_PAGE_SIZE);
        }
      } catch (err) {
        console.error("Failed to fetch public projects:", err);
        if (!shouldIgnoreResult) {
          setError(err instanceof Error ? err.message : "加载课题失败");
        }
      } finally {
        if (!shouldIgnoreResult) {
          setIsLoading(false);
        }
      }
    }

    if (searchQuery) {
      const timer = window.setTimeout(() => void fetchProjects(), 300);
      return () => {
        shouldIgnoreResult = true;
        window.clearTimeout(timer);
      };
    }

    void fetchProjects();
    return () => {
      shouldIgnoreResult = true;
    };
  }, [baseFilters, searchQuery, isSystemHealthy, retryCount]);

  const handleLoadMore = async () => {
    if (isLoadingMore || isLoading) {
      return;
    }

    setIsLoadingMore(true);
    try {
      const data = await profileApi.getPublicProjects({
        ...baseFilters,
        limit: EXPLORE_PAGE_SIZE,
        offset: projects.length,
      });
      setProjects((prev) => {
        const loadedIds = new Set(prev.map((project) => project.id));
        return [...prev, ...data.filter((project) => !loadedIds.has(project.id))];
      });
      setHasMore(data.length === EXPLORE_PAGE_SIZE);
    } catch (err) {
      console.error("Failed to load more public projects:", err);
      setError(err instanceof Error ? err.message : "加载课题失败");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleApplyClick = (project: PublicProject) => {
    if (project.has_pending_application) {
      return;
    }
    if (!isAuthenticated) {
      openDialog("login");
      return;
    }
    setSelectedProject(project);
    setIsApplicationFormOpen(true);
  };

  const handleApplicationSuccess = async () => {
    setIsApplicationFormOpen(false);

    try {
      // 重新拉取当前已加载的范围，保持列表长度并刷新申请状态标记
      const requestLimit = Math.min(Math.max(projects.length, EXPLORE_PAGE_SIZE), 100);
      const data = await profileApi.getPublicProjects({
        ...baseFilters,
        limit: requestLimit,
      });
      setProjects(data);
      setHasMore(data.length === requestLimit);
    } catch (err) {
      console.error("Failed to refresh public projects:", err);
    }
  };

  const recruitingCount = useMemo(
    () => projects.filter((project) => project.is_recruiting).length,
    [projects]
  );

  const displayedProjects = useMemo(
    () => sortPublicProjectsByDisplayMode(projects, displayMode),
    [projects, displayMode]
  );

  const handleCreateProject = () => {
    if (!isAuthenticated) {
      openDialog("login");
      return;
    }

    if (!isSystemHealthy) {
      return;
    }

    setIsCreateWizardOpen(true);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  return (
    <div className="research-page min-h-screen">
      <PersistentHeader
        moduleKey="labGroup"
        variant="glass"
        showBreadcrumb={false}
        className="sticky top-0 z-40"
      />

      <main className="research-shell py-8 md:py-10">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1
                className="research-title-page text-[var(--paper-foreground)]"
                style={{ fontFamily: "var(--font-ui-display)" }}
              >
                公开课题
              </h1>
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                className="research-button inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium"
                aria-label="打开研究小组指南 Research Group Guide"
              >
                <BookOpenText className="h-4 w-4 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
                <span>研究小组指南</span>
              </button>
            </div>
            <p className="mt-2 text-base text-[var(--research-muted)]">
              {hasMore ? "已加载 " : ""}
              <span className="tabular-nums text-[var(--paper-foreground)]">{projects.length}</span> 个课题
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums text-[var(--paper-foreground)]">{recruitingCount}</span> 个正在招募
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/lab/projects"
              className="research-button inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-base font-medium"
            >
              <Users className="h-4 w-4 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
              我的课题
            </Link>
            <button
              type="button"
              onClick={handleCreateProject}
              disabled={!isSystemHealthy}
              className="research-button research-button-primary inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              新建课题
            </button>
          </div>
        </header>

        <section
          data-testid="explore-toolbar"
          aria-label="课题筛选与排序"
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-[var(--research-line)] bg-[var(--research-head)] p-3 sm:p-4 lg:flex-row lg:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <label htmlFor="public-project-search" className="sr-only">
              搜索课题
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--research-muted)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="public-project-search"
              type="search"
              placeholder="搜索研究方向、方法、关键词或 #编号"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="research-input h-11 w-full rounded-lg pl-11 pr-4 text-base"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <div
              role="group"
              aria-label="课题状态筛选"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              {STATUS_FILTER_OPTIONS.map((option) => {
                const isActive = statusFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setStatusFilter(option.value)}
                    className={cn(
                      "inline-flex h-10 items-center rounded-full border px-3.5 text-sm font-medium transition-colors duration-150",
                      isActive
                        ? "border-[var(--research-ink)] bg-[var(--research-ink)] text-[var(--research-ink-fg)]"
                        : "research-chip hover:border-[var(--research-edge)] hover:text-[var(--paper-foreground)]"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 text-base text-[var(--paper-foreground)]">
              <span className="whitespace-nowrap text-sm text-[var(--research-muted)]">排序方式</span>
              <select
                value={displayMode}
                onChange={(e) => setDisplayMode(e.target.value as ProjectDisplayMode)}
                className="research-input h-10 rounded-lg px-3 text-base"
              >
                {PROJECT_EXPLORE_DISPLAY_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {isSystemHealthy && !authLoading && !isAuthenticated && (
          <section className="mt-6 flex flex-col gap-3 rounded-xl border border-[var(--research-line)] bg-[var(--research-head)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-base text-[var(--paper-foreground)]">
              未登录也可以浏览课题，申请加入或新建课题时再登录
            </p>
            <button
              type="button"
              onClick={() => openDialog("login")}
              className="research-button inline-flex h-9 items-center justify-center gap-2 self-start rounded-lg px-4 text-sm font-medium sm:self-auto"
            >
              <LogIn className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              登录
            </button>
          </section>
        )}

        {!isSystemHealthy && !isLoading && (
          <div className="research-tint-ochre mt-6 rounded-xl border px-4 py-3" role="alert">
            <p className="text-base">研究服务暂时不可用，现在无法加载课题或新建课题</p>
          </div>
        )}

        {isLoading && (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-[var(--research-line)] bg-[var(--research-head)] py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--research-muted)]" strokeWidth={1.5} />
            <p className="mt-4 text-base text-[var(--research-muted)]">正在加载公开课题…</p>
          </div>
        )}

        {error && !isLoading && isSystemHealthy && (
          <div
            className="research-error mt-6 flex flex-col gap-3 rounded-xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            role="alert"
          >
            <p className="text-base">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="research-button inline-flex h-9 items-center gap-2 self-start rounded-lg px-3.5 text-sm font-medium sm:self-auto"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              重试
            </button>
          </div>
        )}

        {!isLoading && !error && isSystemHealthy && displayedProjects.length > 0 && (
          <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayedProjects.map((project) => {
              const issueNumberLabel = formatProjectIssueNumber(project.issue_number);
              const difficultyLabel = getDifficultyLabel(project);
              const isRecruitmentClosed = project.is_recruiting === false && !project.has_pending_application;
              const ownerIdentity = resolveOwnerIdentity(project);
              const ownerLabel = formatUserIdentity(ownerIdentity, "待定");
              const memberCountText = project.max_members
                ? `${project.member_count}/${project.max_members} 人`
                : `${project.member_count} 人`;
              const evidenceCount = project.evidence_count ?? 0;
              const discussionCount = project.discussion_count ?? 0;
              const lastUpdatedText = formatTopicUpdatedDate(
                project.last_activity_at || project.updated_at || project.created_at
              );
              const hideDuplicateRecruitingLifecycle =
                project.is_recruiting && project.status === "recruiting";

              return (
                <article
                  key={project.id}
                  data-testid={`project-card-${project.id}`}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[var(--research-line)] bg-[var(--research-surface)] transition-colors duration-150 hover:border-[color-mix(in_srgb,var(--paper-foreground)_32%,transparent)]"
                >
                  <ProjectCoverImage
                    src={project.thumbnail || project.cover_image}
                    alt={project.name_zh}
                    issueNumber={project.issue_number}
                    className="aspect-[16/9] w-full border-b border-[var(--research-line)]"
                  />

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex min-h-6 flex-wrap items-center gap-2">
                      {issueNumberLabel && <span className="research-tag">{issueNumberLabel}</span>}
                      {!hideDuplicateRecruitingLifecycle ? (
                        <ProjectLifecycleBadges status={project.status} isDormant={project.is_dormant} />
                      ) : project.is_dormant ? (
                        <span className="research-status" style={{ color: "#a83224" }}>
                          <span
                            className="research-status-dot"
                            style={{ background: "currentColor" }}
                            aria-hidden="true"
                          />
                          休眠
                        </span>
                      ) : null}
                      {project.is_recruiting && (
                        <span
                          data-testid={`recruiting-badge-${project.id}`}
                          className="research-chip research-chip-accent inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-[var(--research-accent)]"
                            aria-hidden="true"
                          />
                          招募中
                        </span>
                      )}
                      {difficultyLabel && (
                        <span className="ml-auto text-sm text-[var(--research-muted)]">{difficultyLabel}</span>
                      )}
                    </div>

                    <h2 className="mt-3 line-clamp-2 text-lg font-semibold leading-7 text-[var(--paper-foreground)]">
                      {project.name_zh || "未命名课题"}
                    </h2>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="min-w-0 truncate text-sm text-[var(--research-muted)]">
                        组长 ·{" "}
                        <span className="font-medium text-[var(--paper-foreground)]">{ownerLabel}</span>
                      </p>
                      <StackedMemberAvatars project={project} ownerIdentity={ownerIdentity} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-[var(--research-line)] pt-3 text-xs sm:text-sm text-[var(--research-muted)] tabular-nums">
                      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{memberCountText}</span>
                        <span aria-hidden="true">·</span>
                        <span>产出 {evidenceCount}</span>
                        {discussionCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>讨论 {discussionCount}</span>
                          </>
                        )}
                      </span>
                      {lastUpdatedText && <span>更新于 {lastUpdatedText}</span>}
                    </div>

                    <div className="mt-auto flex gap-2 pt-4">
                      <Link
                        to={`/lab/projects/${project.id}`}
                        state={{ readOnly: !project.is_member }}
                        className="research-button inline-flex h-10 flex-1 items-center justify-center rounded-lg px-3 text-base font-medium"
                      >
                        {project.is_member ? "进入课题" : "查看详情"}
                      </Link>

                      {!project.is_member && (
                        <button
                          type="button"
                          onClick={() => handleApplyClick(project)}
                          disabled={project.has_pending_application}
                          className={cn(
                            "research-button inline-flex h-10 flex-1 items-center justify-center rounded-lg px-3 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60",
                            isRecruitmentClosed || project.has_pending_application
                              ? "text-[var(--research-muted)]"
                              : "research-button-primary"
                          )}
                        >
                          {getApplyButtonLabel(project)}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {!isLoading && !error && isSystemHealthy && hasMore && displayedProjects.length > 0 && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => void handleLoadMore()}
              disabled={isLoadingMore}
              className="research-button inline-flex h-11 items-center gap-2 rounded-lg px-6 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoadingMore ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <ChevronDown className="h-4 w-4 text-[var(--research-muted)]" strokeWidth={1.5} />
              )}
              {isLoadingMore ? "正在加载…" : "加载更多课题"}
            </button>
          </div>
        )}

        {!isLoading && !error && isSystemHealthy && projects.length === 0 && (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-[var(--research-line)] bg-[var(--research-head)] px-6 py-16 text-center">
            <FlaskConical className="h-8 w-8 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
            <h3
              className="mt-4 text-xl font-semibold text-[var(--paper-foreground)]"
              style={{ fontFamily: "var(--font-ui-display)" }}
            >
              没有找到合适的课题
            </h3>
            <p className="mt-2 max-w-md text-base leading-6 text-[var(--research-muted)]">
              {hasActiveFilter
                ? "换个关键词，或者切换筛选条件再试"
                : "还没有公开课题，可以先发起一个"}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="research-button inline-flex h-11 items-center gap-2 rounded-lg px-5 text-base font-medium"
                >
                  重置筛选
                </button>
              )}
              <button
                type="button"
                onClick={handleCreateProject}
                disabled={!isSystemHealthy}
                className="research-button research-button-primary inline-flex h-11 items-center gap-2 rounded-lg px-5 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                新建课题
              </button>
            </div>
          </div>
        )}

        {!isLoading && !error && isSystemHealthy && projects.length > 0 && (
          <section className="mt-12 flex flex-col gap-4 border-t border-[var(--research-line)] pt-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                className="text-xl font-semibold text-[var(--paper-foreground)]"
                style={{ fontFamily: "var(--font-ui-display)" }}
              >
                没有合适的方向
              </h2>
              <p className="mt-1 text-base leading-6 text-[var(--research-muted)]">
                可以自己发起一个课题，再招募同学加入
              </p>
            </div>
            <button
              type="button"
              onClick={handleCreateProject}
              disabled={!isSystemHealthy}
              className="research-button inline-flex h-11 items-center justify-center gap-2 self-start rounded-lg px-5 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              新建课题
            </button>
          </section>
        )}
      </main>

      <ResearchGroupGuideDialog
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      <Suspense fallback={null}>
        {isCreateWizardOpen && (
          <CreateProjectWizard
            isOpen={isCreateWizardOpen}
            onClose={() => {
              setIsCreateWizardOpen(false);
              setPendingDraft(null);
            }}
            initialDraft={pendingDraft}
          />
        )}

        {isApplicationFormOpen && (
          <ProjectApplicationForm
            isOpen={isApplicationFormOpen}
            onClose={() => setIsApplicationFormOpen(false)}
            project={selectedProject}
            onSuccess={handleApplicationSuccess}
          />
        )}
      </Suspense>
    </div>
  );
}
