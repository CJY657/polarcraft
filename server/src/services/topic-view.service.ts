/**
 * Topic View Service
 * 议题视图
 *
 * The only way a stored topic leaves the server. Each read resolves what the
 * viewer may see, assembles the per-viewer extras, and copies an allowlist of
 * fields into one of four shapes. A field added to the stored document stays
 * server-side until a shape here names it.
 * 课题对外的唯一出口：按查看者判定权限、组装附加信息，并按白名单输出四种形状之一。
 */

import { ProfileModel } from '../models/profile.model.js';
import { ResearchModel, type PendingLeadershipTransfer } from '../models/research.model.js';
import {
  clearExpiredLeadershipTransfer,
  getPendingLeadershipTransfer,
} from './leadership-transfer.service.js';
import { ProjectAccessService, type ResearchProjectAccess } from './project-access.service.js';
import { TopicReferenceService } from './topic-reference.service.js';

export interface TopicViewer {
  userId?: string;
  role: 'user' | 'admin';
}

export interface SignedInTopicViewer extends TopicViewer {
  userId: string;
}

export type TopicView = Record<string, unknown>;
export type TopicDenial = 'not_found' | 'forbidden';
export type TopicViewResult = { ok: true; view: TopicView } | { ok: false; denial: TopicDenial };

export type PublicTopicFilters = Parameters<typeof ProfileModel.getPublicProjects>[0];

const TOPIC_CONTENT_FIELDS = [
  'id',
  'issue_number',
  'name_zh',
  'name_en',
  'description_zh',
  'description_en',
  'research_questions_zh',
  'research_hypotheses_zh',
  'basic_plan_zh',
  'extended_plan_zh',
  'challenge_value_zh',
  'challenge_objectives_zh',
  'challenge_beginner_steps_zh',
  'challenge_min_deliverables_zh',
  'challenge_review_criteria_zh',
  'challenge_timeline_zh',
  'challenge_difficulty',
  'challenge_roles_zh',
  'challenge_missing_roles_zh',
  'challenge_progress_zh',
  'thumbnail',
  'status',
  'last_activity_at',
  'is_dormant',
  'created_at',
  'updated_at',
] as const;

const TOPIC_SETTING_FIELDS = ['is_public', 'allow_guest_comments', 'enable_task_board'] as const;

const AUTHED_DETAIL_FIELDS = [
  ...TOPIC_CONTENT_FIELDS,
  ...TOPIC_SETTING_FIELDS,
  'visibility',
  'member_count',
  'canvas_count',
];

const MY_PROJECT_CARD_FIELDS = [
  ...TOPIC_CONTENT_FIELDS,
  ...TOPIC_SETTING_FIELDS,
  'owner_user_id',
  'cover_image',
  'member_count',
  'canvas_count',
  'current_user_role',
];

const PUBLIC_CARD_FIELDS = [
  ...TOPIC_CONTENT_FIELDS,
  'cover_image',
  'visibility',
  'require_approval',
  'recruitment_requirements',
  'is_recruiting',
  'max_members',
  'member_count',
  'evidence_count',
  'discussion_count',
  'is_member',
  'has_pending_application',
  'owner_username',
  'owner_nickname',
  'owner_real_name',
  'owner_show_real_name_publicly',
  'owner_avatar_url',
  'members',
];

const PUBLIC_DETAIL_FIELDS = [...PUBLIC_CARD_FIELDS, ...TOPIC_SETTING_FIELDS];

function pickFields(source: Record<string, unknown>, fields: readonly string[]): TopicView {
  const view: TopicView = {};
  for (const field of fields) {
    if (source[field] !== undefined) {
      view[field] = source[field];
    }
  }
  return view;
}

/**
 * Only the owner, an admin and the nominee (while still an active member) see
 * a pending transfer, and only as identities plus what they may do with it;
 * the stored invitation record never leaves the server.
 */
async function buildLeadershipTransferView(
  transfer: PendingLeadershipTransfer | null,
  access: ResearchProjectAccess,
  viewer: SignedInTopicViewer
): Promise<TopicView | null> {
  if (!transfer) {
    return null;
  }

  const isActiveNominee = Boolean(access.membership) && viewer.userId === transfer.nominee_user_id;
  const isOwnerOrAdmin = viewer.role === 'admin' || viewer.userId === access.ownerUserId;
  if (!isActiveNominee && !isOwnerOrAdmin) {
    return null;
  }

  return {
    ...(await ResearchModel.getLeadershipTransferIdentityView(transfer)),
    can_accept: isActiveNominee,
    can_decline: isActiveNominee,
    can_cancel: isOwnerOrAdmin,
    can_replace: isOwnerOrAdmin,
  };
}

export class TopicViewService {
  /**
   * Authed detail (/lab/projects/:id for a signed-in viewer).
   * 登录用户的课题详情。
   */
  static async getDetail(projectId: string, viewer: SignedInTopicViewer): Promise<TopicViewResult> {
    const access = await ProjectAccessService.getProjectAccess(projectId, viewer.userId, viewer.role);
    if (!access.project) {
      return { ok: false, denial: 'not_found' };
    }
    if (!access.canRead) {
      return { ok: false, denial: 'forbidden' };
    }

    let pendingTransfer = getPendingLeadershipTransfer(access.project);
    if (pendingTransfer && await clearExpiredLeadershipTransfer(projectId, pendingTransfer)) {
      pendingTransfer = null;
    }

    const [members, formerMembers, pendingApplication, references, transferView] = await Promise.all([
      ResearchModel.getProjectMembers(projectId),
      access.canManage ? ResearchModel.getFormerProjectMembers(projectId) : Promise.resolve(undefined),
      ProfileModel.getPendingApplication(projectId, viewer.userId),
      TopicReferenceService.resolveReferences(access.project.referenced_project_ids, viewer),
      buildLeadershipTransferView(pendingTransfer, access, viewer),
    ]);

    return {
      ok: true,
      view: {
        ...pickFields(access.project, AUTHED_DETAIL_FIELDS),
        references,
        owner_user_id: access.ownerUserId,
        members,
        has_pending_application: Boolean(pendingApplication),
        ...(formerMembers ? { former_members: formerMembers } : {}),
        ...(transferView ? { pending_leadership_transfer: transferView } : {}),
      },
    };
  }

  /**
   * Public detail (anonymous or signed-in). A topic that is not public reads as
   * missing, so this route never confirms that it exists.
   * 公开课题详情；非公开课题一律视为不存在。
   */
  static async getPublicDetail(projectId: string, viewer: TopicViewer): Promise<TopicViewResult> {
    const project = await ProfileModel.getPublicProjectById(projectId, viewer.userId);
    if (!project) {
      return { ok: false, denial: 'not_found' };
    }

    return {
      ok: true,
      view: {
        ...pickFields(project, PUBLIC_DETAIL_FIELDS),
        references: await TopicReferenceService.resolveReferences(project.referenced_project_ids, viewer),
      },
    };
  }

  /**
   * "My projects" cards: topics the viewer belongs to (every topic for admins).
   * 我的课题卡片（管理员可见全部课题）。
   */
  static async listMyProjects(viewer: SignedInTopicViewer): Promise<TopicView[]> {
    const projects = await ResearchModel.getUserProjects(viewer.userId, viewer.role);
    return projects.map((project) => pickFields(project, MY_PROJECT_CARD_FIELDS));
  }

  /**
   * Public explore cards.
   * 公开探索页卡片。
   */
  static async listPublicProjects(
    filters: PublicTopicFilters,
    viewer: TopicViewer
  ): Promise<TopicView[]> {
    const projects = await ProfileModel.getPublicProjects(filters, viewer.userId);
    return projects.map((project) => pickFields(project, PUBLIC_CARD_FIELDS));
  }
}
