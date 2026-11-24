/**
 * Public Project Explore Page
 * 公开课题浏览页面
 */

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpenText,
  ChevronDown,
  FlaskConical,
  Loader2,
  LogIn,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSystem } from "@/contexts/SystemContext";
import { PersistentHeader } from "@/components/shared";
import { profileApi, type PublicProject } from "@/lib/profile.service";
import { formatUserIdentity } from "@/lib/identity";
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

const CreateProjectWizard = lazy(() =>
  import("../components/project/CreateProjectWizard").then((module) => ({ default: module.CreateProjectWizard }))
);
const ProjectApplicationForm = lazy(() =>
  import("../components/project/ProjectApplicationForm").then((module) => ({ default: module.ProjectApplicationForm }))
);

/** 每页加载的课题数量；返回数量等于页大小时认为可能还有下一页 */
const EXPLORE_PAGE_SIZE = 24;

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

const filterToggleClass =
  "inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--research-line)] bg-[var(--research-surface)] px-4 text-base text-[var(--paper-foreground)] transition-colors duration-150 hover:bg-[var(--research-head)] has-[:checked]:border-[var(--research-edge)] has-[:checked]:bg-[var(--research-head)]";

export function PublicProjectExplorePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isSystemHealthy } = useSystem();
  const openDialog = useAuthDialogStore((state) => state.openDialog);

  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recruitingOnly, setRecruitingOnly] = useState(false);
  const [reviewPendingOnly, setReviewPendingOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [displayMode, setDisplayMode] = useState<ProjectDisplayMode>("updated_desc");
  const [selectedProject, setSelectedProject] = useState<PublicProject | null>(null);
  const [isApplicationFormOpen, setIsApplicationFormOpen] = useState(false);
  const [isCreateWizardOpen, setIsCreateWizardOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const baseFilters = useMemo(
    () => ({
      recruiting: recruitingOnly || undefined,
      search: searchQuery || undefined,
      status: reviewPendingOnly ? ("review_pending" as const) : undefined,
    }),
    [recruitingOnly, reviewPendingOnly, searchQuery]
  );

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
  }, [baseFilters, searchQuery, isSystemHealthy]);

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

  const getMemberSummary = (project: PublicProject) => {
    const members = project.members
      .filter((member) => member.role !== "owner")
      .map((member) => formatUserIdentity(member, ""))
      .filter(Boolean);

    if (members.length > 0) {
      return members.join("、");
    }

    if (project.member_count > 1) {
      return `当前共 ${project.member_count} 位成员`;
    }

    return "暂无其他成员";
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
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="research-title-page text-[var(--paper-foreground)]" style={{ fontFamily: "var(--font-ui-display)" }}>
                公开课题
              </h1>
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-sm text-[var(--research-muted)] transition-colors duration-150 hover:bg-[var(--research-head)] hover:text-[var(--paper-foreground)]"
                aria-label="打开研究小组指南 Research Group Guide"
                title="研究小组指南"
              >
                <BookOpenText className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span className="hidden sm:inline">研究小组指南</span>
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

        <div className="mt-8 flex flex-col gap-3 border-y border-[var(--research-line)] py-4 lg:flex-row lg:items-center">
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
              placeholder="搜索研究方向、方法或关键词"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="research-input h-11 w-full rounded-lg pl-11 pr-4 text-base"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-base text-[var(--paper-foreground)]">
              <span className="text-sm text-[var(--research-muted)]">排序方式</span>
              <select
                value={displayMode}
                onChange={(e) => setDisplayMode(e.target.value as ProjectDisplayMode)}
                className="research-input h-11 rounded-lg px-3 text-base"
              >
                {PROJECT_EXPLORE_DISPLAY_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={filterToggleClass}>
              <input
                type="checkbox"
                checked={recruitingOnly}
                onChange={(e) => setRecruitingOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--research-ink)]"
              />
              仅看招募中
            </label>
            <label className={filterToggleClass}>
              <input
                type="checkbox"
                checked={reviewPendingOnly}
                onChange={(e) => setReviewPendingOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--research-ink)]"
              />
              仅看待评审
            </label>
          </div>
        </div>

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
          <div className="research-tint-ochre mt-6 rounded-xl border px-4 py-3">
            <p className="text-base">研究服务暂时不可用，现在无法加载课题或新建课题</p>
          </div>
        )}

        {isLoading && (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-[var(--research-line)] bg-[var(--research-head)] py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--research-muted)]" strokeWidth={1.5} />
            <p className="mt-4 text-base text-[var(--research-muted)]">正在加载公开课题…</p>
          </div>
        )}

        {error && !isLoading && (
          <div className="research-error mt-6 rounded-xl px-4 py-3">
            <p className="text-base">{error}</p>
          </div>
        )}

        {!isLoading && !error && displayedProjects.length > 0 && (
          <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayedProjects.map((project) => {
              const issueNumberLabel = formatProjectIssueNumber(project.issue_number);
              const difficultyLabel = getDifficultyLabel(project);
              const isRecruitmentClosed = project.is_recruiting === false && !project.has_pending_application;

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
                    <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1">
                      {issueNumberLabel && <span className="research-tag">{issueNumberLabel}</span>}
                      <ProjectLifecycleBadges status={project.status} isDormant={project.is_dormant} />
                      {difficultyLabel && (
                        <span className="ml-auto text-sm text-[var(--research-muted)]">{difficultyLabel}</span>
                      )}
                    </div>

                    <h2 className="mt-3 line-clamp-2 text-lg font-semibold leading-7 text-[var(--paper-foreground)]">
                      {project.name_zh || "未命名课题"}
                    </h2>

                    <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-[var(--research-muted)]">
                      <Users className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.5} aria-label="成员" />
                      <span className="line-clamp-2">{getMemberSummary(project)}</span>
                    </p>

                    <div className="mt-auto flex gap-2 pt-5">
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

        {!isLoading && !error && hasMore && displayedProjects.length > 0 && (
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

        {!isLoading && !error && projects.length === 0 && (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-[var(--research-line)] bg-[var(--research-head)] px-6 py-16 text-center">
            <FlaskConical className="h-8 w-8 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
            <h3
              className="mt-4 text-xl font-semibold text-[var(--paper-foreground)]"
              style={{ fontFamily: "var(--font-ui-display)" }}
            >
              没有找到合适的课题
            </h3>
            <p className="mt-2 max-w-md text-base leading-6 text-[var(--research-muted)]">
              {searchQuery || recruitingOnly || reviewPendingOnly
                ? "换个关键词，或者取消筛选再试"
                : "还没有公开课题，可以先发起一个"}
            </p>
            <button
              type="button"
              onClick={handleCreateProject}
              disabled={!isSystemHealthy}
              className="research-button research-button-primary mt-6 inline-flex h-11 items-center gap-2 rounded-lg px-5 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              新建课题
            </button>
          </div>
        )}

        {!isLoading && !error && projects.length > 0 && (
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
            onClose={() => setIsCreateWizardOpen(false)}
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
