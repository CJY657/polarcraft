/**
 * Research project page view-model helpers
 * 研究课题页面视图模型辅助函数
 *
 * Pure, presentation-agnostic helpers extracted from ResearchProjectPage so the
 * page component stays focused on orchestration and the logic stays unit-testable.
 */

import type { ExampleProject } from "@/data/researchExampleProjects";
import type { UserProfile } from "@/lib/auth.service";
import { formatUserIdentity } from "@/lib/identity";
import type { ProjectMember, ProjectWithMembers } from "@/lib/research.service";
import type {
  ProjectSettings,
  PublicProject,
  PublicProjectDetail,
  PublicProjectMember,
} from "@/lib/profile.service";

const ROLE_LABELS: Record<string, string> = {
  owner: "组长",
  member: "成员",
  admin: "成员",
  editor: "成员",
  viewer: "成员",
};

/** Narrow a member union down to a real (authenticated) project member. */
export function isProjectMember(
  member: ProjectMember | PublicProjectMember
): member is ProjectMember {
  return "user_id" in member && "id" in member;
}

/** Split newline-delimited research text into trimmed, non-empty items. */
export function splitResearchItems(value?: string | null): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Human-readable label for a member role, defaulting to the raw role. */
export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] || role;
}

/** Format an ISO date string into a localized zh-CN long date, or "—" when invalid. */
export function formatProjectDate(dateStr?: string | null): string {
  if (!dateStr) {
    return "—";
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return parsed.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getAuthoritativeProjectMembers(project: ProjectWithMembers): ProjectMember[] {
  if (!project.owner_user_id) {
    return project.members;
  }

  return project.members.map((member) => ({
    ...member,
    role: member.user_id === project.owner_user_id ? "owner" : "member",
  }));
}

export interface ApplyButtonStateInput {
  isPublicGuestMode: boolean;
  hasPendingApplication: boolean;
  isRecruitmentClosed: boolean;
}

export interface ApplyButtonState {
  buttonLabel: string;
  bannerButtonLabel: string;
  disabled: boolean;
}

/** Labels and disabled state for the "apply to join" actions. */
export function getApplyButtonState({
  isPublicGuestMode,
  hasPendingApplication,
  isRecruitmentClosed,
}: ApplyButtonStateInput): ApplyButtonState {
  const resolveLabel = (guestLabel: string, defaultLabel: string) => {
    if (isPublicGuestMode) return guestLabel;
    if (hasPendingApplication) return "申请已提交";
    if (isRecruitmentClosed) return "招募已停止";
    return defaultLabel;
  };

  return {
    buttonLabel: resolveLabel("登录后申请加入", "申请加入课题"),
    bannerButtonLabel: resolveLabel("登录后加入", "申请加入"),
    disabled: !isPublicGuestMode && hasPendingApplication,
  };
}

export interface ApplicationProjectOptions {
  requireApproval: boolean;
  recruitmentRequirements: string | null;
  isRecruitmentClosed: boolean;
  maxMembers: number | null;
}

/**
 * Adapt an authenticated project into the PublicProject shape the application
 * form consumes. Public projects already match this shape and skip this path.
 */
export function buildApplicationProjectFromProject(
  project: ProjectWithMembers,
  { requireApproval, recruitmentRequirements, isRecruitmentClosed, maxMembers }: ApplicationProjectOptions
): PublicProject {
  const projectMembers = getAuthoritativeProjectMembers(project);
  const projectOwner = projectMembers.find((member) => member.role === "owner") ?? null;

  return {
    id: project.id,
    name_zh: project.name_zh,
    name_en: project.name_en,
    description_zh: project.description_zh,
    description_en: project.description_en,
    research_questions_zh: project.research_questions_zh,
    research_hypotheses_zh: project.research_hypotheses_zh,
    basic_plan_zh: project.basic_plan_zh,
    extended_plan_zh: project.extended_plan_zh,
    challenge_value_zh: project.challenge_value_zh,
    challenge_objectives_zh: project.challenge_objectives_zh,
    challenge_beginner_steps_zh: project.challenge_beginner_steps_zh,
    challenge_min_deliverables_zh: project.challenge_min_deliverables_zh,
    challenge_review_criteria_zh: project.challenge_review_criteria_zh,
    challenge_timeline_zh: project.challenge_timeline_zh,
    challenge_difficulty: project.challenge_difficulty,
    challenge_roles_zh: project.challenge_roles_zh,
    challenge_missing_roles_zh: project.challenge_missing_roles_zh,
    challenge_progress_zh: project.challenge_progress_zh,
    thumbnail: project.thumbnail,
    status: project.status,
    visibility: "public" as const,
    require_approval: requireApproval,
    recruitment_requirements: recruitmentRequirements,
    is_recruiting: !isRecruitmentClosed,
    max_members: maxMembers,
    member_count: project.member_count,
    is_member: false,
    has_pending_application: project.has_pending_application,
    owner_username: projectOwner?.username ?? null,
    owner_nickname: projectOwner?.nickname ?? null,
    owner_real_name: projectOwner?.real_name ?? null,
    owner_show_real_name_publicly: projectOwner?.show_real_name_publicly ?? false,
    owner_avatar_url: projectOwner?.avatar_url ?? null,
    members: projectMembers.map((member) => ({
      username: member.username,
      nickname: member.nickname ?? null,
      real_name: member.real_name ?? null,
      show_real_name_publicly: member.show_real_name_publicly ?? false,
      avatar_url: member.avatar_url,
      role: member.role,
      member_role_label: member.member_role_label ?? null,
    })),
    created_at: project.created_at,
    updated_at: project.updated_at,
  };
}

type ResearchProjectOutline = {
  topicSummary: string;
  questions: string[];
  hypotheses: string[];
  basicPlan?: string;
  extendedPlan?: string;
};

export interface ResearchProjectViewModelInput {
  projectId?: string;
  isExampleProject: boolean;
  exampleProject?: ExampleProject;
  project: ProjectWithMembers | null;
  publicProject: PublicProjectDetail | null;
  settings: ProjectSettings | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  isReadOnlyRoute: boolean;
  activeTab: string;
  hasPeerReviewContent: boolean;
}

function buildExampleProjectDisplay(
  projectId: string | undefined,
  exampleProject: ExampleProject | undefined
) {
  return {
    id: projectId ?? "",
    name_zh: exampleProject?.title["zh-CN"] || "示例课题",
    name_en: exampleProject?.title.en || null,
    description_zh: exampleProject?.description["zh-CN"] || "",
    description_en: null,
    issue_number: null,
    research_questions_zh: null,
    research_hypotheses_zh: null,
    basic_plan_zh: null,
    extended_plan_zh: null,
    challenge_review_criteria_zh: null,
    status: "active" as const,
    is_dormant: undefined,
    is_public: true,
    thumbnail: exampleProject?.coverImage || null,
    cover_image: undefined,
    member_count: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    allow_guest_comments: false,
    enable_task_board: false,
    members: [],
  };
}

/** Whether a research outline contains any content worth rendering. */
export function hasResearchOutline(outline: ResearchProjectOutline): boolean {
  return Boolean(
    outline.topicSummary.trim()
      || outline.basicPlan?.trim()
      || outline.extendedPlan?.trim()
      || outline.questions.length > 0
      || outline.hypotheses.length > 0
  );
}

/**
 * Projects arrive as authenticated, public, or example DTOs. Resolve that
 * transport detail once so the page can render one presentation projection.
 */
export function buildResearchProjectViewModel({
  projectId,
  isExampleProject,
  exampleProject,
  project,
  publicProject,
  settings,
  user,
  isAuthenticated,
  isAuthLoading,
  isReadOnlyRoute,
  activeTab,
  hasPeerReviewContent,
}: ResearchProjectViewModelInput) {
  const displayProject = isExampleProject
    ? buildExampleProjectDisplay(projectId, exampleProject)
    : publicProject ?? project;
  const authenticatedMembers = project ? getAuthoritativeProjectMembers(project) : [];
  const displayMembers = project ? authenticatedMembers : publicProject?.members ?? [];
  const formerMembers = project?.former_members ?? [];
  const displayIsRecruiting = settings?.is_recruiting ?? publicProject?.is_recruiting ?? false;
  const displayRequireApproval = settings?.require_approval ?? publicProject?.require_approval ?? true;
  const displayRecruitmentRequirements =
    settings?.recruitment_requirements ?? publicProject?.recruitment_requirements ?? null;
  const hasPendingApplication =
    project?.has_pending_application ?? publicProject?.has_pending_application ?? false;
  const isRecruitmentClosed =
    settings?.is_recruiting === false || publicProject?.is_recruiting === false;
  const isPublicGuestMode = !isExampleProject && !isAuthLoading && !isAuthenticated;
  const isAdmin = user?.role === "admin";
  const currentUserRole =
    project && user
      ? authenticatedMembers.find((member) => member.user_id === user.id)?.role ?? null
      : null;
  const isReadOnlyMode =
    !isExampleProject
    && !isAdmin
    && (isReadOnlyRoute || isPublicGuestMode || Boolean(project && isAuthenticated && !currentUserRole));
  const backHref = isReadOnlyMode || isPublicGuestMode ? "/lab/explore" : "/lab/projects";
  const isOwner = currentUserRole === "owner";
  const isMember = currentUserRole === "member" || isOwner;
  const applicationProject = publicProject
    ?? (project
      ? buildApplicationProjectFromProject(project, {
          requireApproval: displayRequireApproval,
          recruitmentRequirements: displayRecruitmentRequirements,
          isRecruitmentClosed,
          maxMembers: settings?.max_members ?? null,
        })
      : null);
  const {
    buttonLabel: applyButtonLabel,
    bannerButtonLabel: applyBannerButtonLabel,
    disabled: applyButtonDisabled,
  } = getApplyButtonState({ isPublicGuestMode, hasPendingApplication, isRecruitmentClosed });
  const canManageProject = !isExampleProject && (isOwner || isAdmin) && !isReadOnlyMode;
  const canDeleteProject = !isExampleProject && !isReadOnlyMode && Boolean(project) && (isOwner || isAdmin);
  const canParticipateInDiscussion = !isExampleProject && Boolean(user && (isMember || isAdmin));
  const canShowDiscussionSection = Boolean(
    !isExampleProject && projectId && project && isAuthenticated && canParticipateInDiscussion
  );
  const canShowAgentPanel = canShowDiscussionSection;
  const canManageEvidence = Boolean(
    !isExampleProject && projectId && project && !isReadOnlyMode && (isMember || isAdmin)
  );
  const canShowEvidenceSection = Boolean(!isExampleProject && projectId && (project || publicProject));
  const canShowPeerReviewSection = canShowEvidenceSection;
  const canShowTasksSection = canShowDiscussionSection;
  const canShowMeetingsSection = canShowDiscussionSection;
  const researchOutline: ResearchProjectOutline = {
    topicSummary: displayProject?.description_zh || "",
    questions: splitResearchItems(displayProject?.research_questions_zh),
    hypotheses: splitResearchItems(displayProject?.research_hypotheses_zh),
    basicPlan: displayProject?.basic_plan_zh || "",
    extendedPlan: displayProject?.extended_plan_zh || "",
  };
  const showResearchInfo = hasResearchOutline(researchOutline);
  const showMembersRail = !isExampleProject && displayMembers.length > 0;
  const canShowActivityFeed = Boolean(!isExampleProject && projectId && project && isAuthenticated);
  const maxMembers = settings?.max_members ?? publicProject?.max_members ?? null;
  const ownerMember = displayMembers.find((member) => member.role === "owner") ?? null;
  const ownerDisplayName = ownerMember
    ? formatUserIdentity(ownerMember, "") || null
    : publicProject && (publicProject.owner_username || publicProject.owner_nickname || publicProject.owner_real_name)
      ? formatUserIdentity(
          {
            username: publicProject.owner_username ?? "",
            nickname: publicProject.owner_nickname,
            real_name: publicProject.owner_real_name,
            show_real_name_publicly: publicProject.owner_show_real_name_publicly,
          },
          ""
        ) || null
      : null;
  const projectTabs = [
    { id: "overview", label: "课题全景与研究设计" },
    ...(canShowEvidenceSection || (canShowPeerReviewSection && hasPeerReviewContent)
      ? [{ id: "evidence", label: "课题证据与评审" }]
      : []),
    ...(canShowTasksSection || canShowMeetingsSection
      ? [{ id: "tasks", label: "任务与组会" }]
      : []),
    ...(canShowDiscussionSection ? [{ id: "discussion", label: "学术讨论" }] : []),
  ];
  const normalizedActiveTab =
    activeTab === "design"
      ? "overview"
      : activeTab === "review"
        ? "evidence"
        : activeTab === "meetings"
          ? "tasks"
          : activeTab;
  const currentTab = projectTabs.find((tab) => tab.id === normalizedActiveTab)?.id ?? "overview";
  const descriptionText = displayProject?.description_zh || "暂无课题简介";
  const isDescriptionClampable = descriptionText.length > 150;

  return {
    displayProject,
    displayMembers,
    formerMembers,
    displayIsRecruiting,
    displayRequireApproval,
    displayRecruitmentRequirements,
    hasPendingApplication,
    applicationProject,
    applyButtonLabel,
    applyBannerButtonLabel,
    applyButtonDisabled,
    isPublicGuestMode,
    isAdmin,
    isReadOnlyMode,
    backHref,
    isOwner,
    isMember,
    canManageProject,
    canDeleteProject,
    canParticipateInDiscussion,
    canShowDiscussionSection,
    canShowAgentPanel,
    canManageEvidence,
    canShowEvidenceSection,
    canShowPeerReviewSection,
    canShowTasksSection,
    canShowMeetingsSection,
    researchOutline,
    showResearchInfo,
    showMembersRail,
    canShowActivityFeed,
    ownerDisplayName,
    maxMembers,
    projectTabs,
    currentTab,
    descriptionText,
    isDescriptionClampable,
    usePublicEndpoint: Boolean(publicProject && !project),
  };
}
