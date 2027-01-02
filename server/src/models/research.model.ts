/**
 * Research Model
 * 虚拟课题组数据模型
 */

import { getCollection, withDatabaseTransaction } from '../database/connection.js';
import type { ClientSession, Document } from 'mongodb';
import { escapeRegExp, normalizeDocument, normalizeDocuments, normalizeImageUrls, pickDefined } from '../database/mongo.util.js';
import { generateId } from '../utils/crypto.util.js';
import { logger } from '../utils/logger.js';
import {
  buildActiveMembershipFilter,
  buildInactiveMembershipFilter,
  compareMembersByRoleThenJoinedAt,
  isMembershipActive,
  resolveProjectOwnerStates,
} from './research-membership.util.js';
import { getProjectCoverImageMap } from './research-cover.util.js';
import {
  decorateResearchProject,
  type ProjectStatus,
} from './research-project.util.js';
import { allocateProjectIssueNumber } from './research-project-issue-number.util.js';
import { extractTopicReferenceNumbers } from './research-reference.util.js';
import { getUserIdentityMap } from './user-identity.util.js';
import type {
  ResearchProjectReviewVerdict,
  ResearchProjectTaskStatus,
} from '../types/research-cycle.types.js';

const researchProjectsCollection = () => getCollection('research_projects');
const projectMembersCollection = () => getCollection('research_project_members');
const canvasesCollection = () => getCollection('research_canvases');
const nodesCollection = () => getCollection('research_nodes');
const edgesCollection = () => getCollection('research_edges');
const commentsCollection = () => getCollection('research_node_comments');
const projectCommentsCollection = () => getCollection('research_project_comments');
const agentMessagesCollection = () => getCollection('research_ai_messages');
const activityLogCollection = () => getCollection('research_activity_log');
const projectSettingsCollection = () => getCollection('research_project_settings');
const creatorProfilesCollection = () => getCollection('research_project_creator_profiles');
const applicationsCollection = () => getCollection('research_project_applications');
const evidenceCollection = () => getCollection('research_project_evidence');
const projectCyclesCollection = () => getCollection('research_project_cycles');
const projectChartersCollection = () => getCollection('research_project_charters');
const projectTasksCollection = () => getCollection('research_project_tasks');
const projectReviewsCollection = () => getCollection('research_project_reviews');
const projectOutcomesCollection = () => getCollection('research_project_outcomes');
const projectMeetingsCollection = () => getCollection('research_project_meetings');
const meetingRatingsCollection = () => getCollection('research_meeting_member_ratings');
const countersCollection = () => getCollection('counters');

/**
 * The activity log is appended on every project mutation and its payload is
 * only used to render a one-line feed entry, so an oversized or unserializable
 * `changes` object is dropped (stored as null) instead of persisted — a single
 * careless call site must not be able to bloat the hottest collection.
 * 活动日志随每次课题操作追加，载荷只用于渲染一行动态；超长或无法序列化的
 * changes 直接置 null 落库，避免个别调用点把整份表单塞进日志导致集合膨胀。
 */
const MAX_ACTIVITY_CHANGES_JSON_LENGTH = 2_000;

class LeadershipTransferStaleError extends Error {}
class ProjectOwnerChangedError extends Error {}

function clampActivityChanges(changes: unknown): unknown {
  if (changes === undefined || changes === null) {
    return null;
  }
  try {
    return JSON.stringify(changes).length > MAX_ACTIVITY_CHANGES_JSON_LENGTH ? null : changes;
  } catch {
    return null;
  }
}

function normalizeVideoUrls(value: unknown): string[] {
  return normalizeImageUrls(value);
}

function normalizeEvidenceAttachment(value: unknown): ProjectEvidenceAttachment | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const attachment = value as Record<string, unknown>;
  const url = typeof attachment.url === 'string' ? attachment.url.trim() : '';
  if (!url) {
    return null;
  }

  const normalizeText = (input: unknown): string | null => {
    const text = typeof input === 'string' ? input.trim() : '';
    return text || null;
  };
  const size = typeof attachment.size === 'number'
    && Number.isFinite(attachment.size)
    && attachment.size >= 0
    ? Math.floor(attachment.size)
    : null;

  return {
    url,
    original_name: normalizeText(attachment.original_name),
    size,
    mime_type: normalizeText(attachment.mime_type),
    category: normalizeText(attachment.category),
  };
}

function normalizeEvidenceAttachments(
  evidence: Record<string, unknown>
): ProjectEvidenceAttachment[] {
  if (Array.isArray(evidence.attachments)) {
    return evidence.attachments
      .map(normalizeEvidenceAttachment)
      .filter((attachment): attachment is ProjectEvidenceAttachment => Boolean(attachment));
  }

  if (Array.isArray(evidence.attachment_urls)) {
    return evidence.attachment_urls
      .map((url) => normalizeEvidenceAttachment({ url }))
      .filter((attachment): attachment is ProjectEvidenceAttachment => Boolean(attachment));
  }

  const legacyAttachment = normalizeEvidenceAttachment({
    url: evidence.attachment_url,
    original_name: evidence.attachment_original_name,
    size: evidence.attachment_size,
    mime_type: evidence.attachment_mime_type,
    category: evidence.attachment_category,
  });
  return legacyAttachment ? [legacyAttachment] : [];
}

function buildEvidenceAttachmentFields(attachments: ProjectEvidenceAttachment[]) {
  const normalizedAttachments = attachments
    .map(normalizeEvidenceAttachment)
    .filter((attachment): attachment is ProjectEvidenceAttachment => Boolean(attachment));
  const primaryAttachment = normalizedAttachments[0] ?? null;

  return {
    attachments: normalizedAttachments,
    attachment_urls: normalizedAttachments.map((attachment) => attachment.url),
    attachment_url: primaryAttachment?.url ?? null,
    attachment_original_name: primaryAttachment?.original_name ?? null,
    attachment_size: primaryAttachment?.size ?? null,
    attachment_mime_type: primaryAttachment?.mime_type ?? null,
    attachment_category: primaryAttachment?.category ?? null,
  };
}

function normalizeProjectEvidenceDocument<T extends Record<string, unknown>>(evidence: T) {
  const attachmentFields = buildEvidenceAttachmentFields(normalizeEvidenceAttachments(evidence));
  const sortOrder = typeof evidence.sort_order === 'number'
    && Number.isFinite(evidence.sort_order)
    && evidence.sort_order >= 0
    ? Math.floor(evidence.sort_order)
    : null;

  return {
    ...evidence,
    ...attachmentFields,
    sort_order: sortOrder,
  };
}

function orderProjectEvidenceDocuments<T extends Record<string, unknown>>(evidenceItems: T[]) {
  const createdDescending = [...evidenceItems].sort((left, right) => {
    const leftTime = left.created_at ? new Date(left.created_at as Date | string).getTime() : 0;
    const rightTime = right.created_at ? new Date(right.created_at as Date | string).getTime() : 0;
    return rightTime - leftTime;
  });
  let legacyPosition = 0;

  return createdDescending
    .map((item, fallbackIndex) => {
      const persistedPosition = typeof item.sort_order === 'number'
        && Number.isFinite(item.sort_order)
        && item.sort_order >= 0
        ? Math.floor(item.sort_order)
        : null;
      const position = persistedPosition ?? legacyPosition;
      if (persistedPosition === null) {
        legacyPosition += 1;
      }

      return { item, fallbackIndex, position };
    })
    .sort((left, right) => left.position - right.position || left.fallbackIndex - right.fallbackIndex)
    .map(({ item }, index) => ({
      ...normalizeProjectEvidenceDocument(item),
      sort_order: index,
    }));
}

function compareByRemovedAtDesc(
  a: { removed_at?: Date | string | null },
  b: { removed_at?: Date | string | null }
): number {
  const removedAtA = a.removed_at ? new Date(a.removed_at).getTime() : 0;
  const removedAtB = b.removed_at ? new Date(b.removed_at).getTime() : 0;
  return removedAtB - removedAtA;
}

type LegacyFormerMemberSource = {
  user_id: string;
  role?: string | null;
  joined_at?: Date | string | null;
  removed_at?: Date | string | null;
};

interface ReferenceLabel {
  id: string;
  issue_number: number | null;
  name_zh: string;
  name_en: string | null;
}

type ReferencedProject = ReferenceLabel & {
  description_zh?: string | null;
  description_en?: string | null;
};

type ProjectWriteFields = Record<string, unknown> & Pick<ReferencedProject, 'description_zh' | 'description_en'>;

type ReferencedComment = { id: string; project_id: string; created_at: Date };

type FormerMemberActivity = {
  user_id: string;
  created_at?: Date;
  reviewed_at?: Date;
  updated_at?: Date;
};

interface ProjectRecord {
  id: string;
  project_id: string;
  created_at: Date;
  updated_at: Date;
}

type ProjectCycle = ProjectRecord & { cycle_number: number };
type ReviewDocument = ProjectRecord & ResearchProjectReviewInput & {
  cycle_id: string;
  reviewer_id: string;
};
type TaskDocument = ProjectRecord & CreateResearchProjectTaskInput & {
  cycle_id: string;
  status: ResearchProjectTaskStatus;
  created_by: string;
  completed_at: Date | null;
};
type EvidenceDocument = Record<string, unknown> & ProjectRecord & ResearchProjectEvidenceInput & {
  created_by: string;
  sort_order?: number | null;
  attachment_urls?: string[];
};
type DiscussionComment = ProjectRecord & {
  user_id: string;
  content: string;
  is_deleted: boolean;
  parent_comment_id?: string | null;
  question_index?: number | null;
  image_urls?: string[];
  video_urls?: string[];
  referenced_project_ids?: string[];
};

export interface ProjectDocument extends Document, ReferenceLabel {
  status: ProjectStatus;
  created_at: Date;
  updated_at: Date;
  last_activity_at?: Date;
  referenced_project_ids?: string[];
  owner_user_id?: string | null;
  pending_leadership_transfer?: PendingLeadershipTransfer | null;
}

export interface ProjectMemberDocument {
  project_id: string;
  user_id: string;
  joined_at: Date | string;
  member_role_label?: string | null;
  active?: boolean;
  role: string;
}

export type ResearchProjectRole = 'owner' | 'member';
export interface PendingLeadershipTransfer {
  id: string;
  outgoing_owner_user_id: string;
  nominee_user_id: string;
  initiated_by_user_id: string;
  invitation_notification_id: string;
  created_at: Date;
  expires_at: Date;
}

export interface ProjectMemberRemovalResult {
  removed: boolean;
  ownerConflict: boolean;
  clearedLeadershipTransfer: PendingLeadershipTransfer | null;
}

export type ResearchProjectEvidenceType =
  | 'image_observation'
  | 'data_table'
  | 'source_literature'
  | 'experiment_log'
  | 'code_prototype'
  | 'failure_record'
  | 'other';

export interface ProjectEvidenceAttachment {
  url: string;
  original_name: string | null;
  size: number | null;
  mime_type: string | null;
  category: string | null;
}

export interface ResearchProjectEvidenceInput {
  title: string;
  evidence_type: ResearchProjectEvidenceType;
  description?: string | null;
  external_url?: string | null;
  attachment_url?: string | null;
  attachment_original_name?: string | null;
  attachment_size?: number | null;
  attachment_mime_type?: string | null;
  attachment_category?: string | null;
  attachment_note?: string | null;
  attachments?: ProjectEvidenceAttachment[];
}

export interface ResearchProjectReviewInput {
  verdict: ResearchProjectReviewVerdict;
  content: string;
}

export interface CreateResearchProjectTaskInput {
  title: string;
  assignee_user_id?: string | null;
  due_date?: string | null;
}

export interface UpdateResearchProjectTaskInput {
  title?: string;
  assignee_user_id?: string | null;
  status?: ResearchProjectTaskStatus;
  due_date?: string | null;
}

export interface ResearchDiscussionDigestItem {
  username: string;
  content: string;
  image_count: number;
  video_count: number;
  created_at: Date;
}

function coerceProjectRole(role: unknown): ResearchProjectRole {
  return role === 'owner' ? 'owner' : 'member';
}

function normalizeMemberRoleLabel(value?: string | null): string | null {
  const label = typeof value === 'string' ? value.trim() : '';
  return label || null;
}

function normalizeMembershipRecord<T extends { role?: unknown }>(member: T): T & { role: ResearchProjectRole } {
  return {
    ...member,
    role: coerceProjectRole(member.role),
  };
}

function pickLatestDate(...values: Array<Date | string | null | undefined>): Date | null {
  const timestamps = values
    .map((value) => {
      if (!value) return null;
      const date = value instanceof Date ? value : new Date(value);
      const timestamp = date.getTime();
      return Number.isNaN(timestamp) ? null : timestamp;
    })
    .filter((value): value is number => value !== null);

  if (timestamps.length === 0) {
    return null;
  }

  return new Date(Math.max(...timestamps));
}

export class ResearchModel {
  /**
   * Get projects by user ID
   * 获取用户的项目列表
   */
  static async getUserProjects(userId: string, userRole: 'user' | 'admin' = 'user'): Promise<ProjectDocument[]> {
    const memberships = normalizeDocuments<{ project_id: string; role?: string | null }>(
      await projectMembersCollection()
        .find(buildActiveMembershipFilter({ user_id: userId }))
        .project({ _id: 0, project_id: 1, role: 1 })
        .toArray()
    );
    const memberProjectIds = memberships.map((membership) => membership.project_id);

    if (userRole !== 'admin' && memberProjectIds.length === 0) {
      return [];
    }

    const projectFilter = userRole === 'admin'
      ? {}
      : { id: { $in: memberProjectIds } };

    const projects = normalizeDocuments<ProjectDocument>(
      await researchProjectsCollection().find(projectFilter).sort({ updated_at: -1 }).toArray()
    );
    if (projects.length === 0) {
      return [];
    }

    const projectIds = projects.map((project) => project.id);
    const [members, canvases, coverMap] = await Promise.all([
      normalizeDocuments<{ project_id: string; user_id: string; role?: string | null }>(
        await projectMembersCollection().find(buildActiveMembershipFilter({ project_id: { $in: projectIds } })).toArray()
      ),
      normalizeDocuments<{ id: string; project_id: string }>(
        await canvasesCollection().find({ project_id: { $in: projectIds } }).toArray()
      ),
      getProjectCoverImageMap(projectIds),
    ]);

    const memberCountMap = new Map<string, number>();
    const canvasCountMap = new Map<string, number>();
    const ownerStates = resolveProjectOwnerStates(projects, members);

    for (const member of members) {
      memberCountMap.set(member.project_id, (memberCountMap.get(member.project_id) ?? 0) + 1);
    }

    for (const canvas of canvases) {
      canvasCountMap.set(canvas.project_id, (canvasCountMap.get(canvas.project_id) ?? 0) + 1);
    }

    return projects.map((project) => {
      const projectListItem = { ...project };
      delete projectListItem.pending_leadership_transfer;
      const ownerUserId = ownerStates.get(project.id)?.ownerUserId ?? null;
      return decorateResearchProject({
        ...projectListItem,
        owner_user_id: ownerUserId,
        cover_image: coverMap.get(project.id) ?? null,
        member_count: memberCountMap.get(project.id) ?? 0,
        canvas_count: canvasCountMap.get(project.id) ?? 0,
        current_user_role: memberships.some((membership) => membership.project_id === project.id)
          ? ownerUserId === userId ? 'owner' : 'member'
          : null,
      });
    });
  }

  /**
   * Get project by ID
   * 获取项目详情
   */
  static async getProjectById(projectId: string): Promise<ProjectDocument | null> {
    const project = normalizeDocument<ProjectDocument>(
      await researchProjectsCollection().findOne({ id: projectId })
    );

    if (!project) {
      return null;
    }

    const [memberCount, canvasCount, settings] = await Promise.all([
      projectMembersCollection().countDocuments(buildActiveMembershipFilter({ project_id: projectId })),
      canvasesCollection().countDocuments({ project_id: projectId }),
      projectSettingsCollection().findOne({ project_id: projectId }),
    ]);

    return decorateResearchProject({
      ...project,
      visibility: settings?.visibility ?? 'private',
      member_count: memberCount,
      canvas_count: canvasCount,
    });
  }

  /**
   * Get the user's active membership record (normalized role), if any.
   * 读取用户在课题中的有效成员记录；访问策略统一见 ProjectAccessService。
   */
  static async getActiveProjectMembership(projectId: string, userId: string): Promise<ProjectMemberDocument | null> {
    const membership = normalizeDocument<ProjectMemberDocument>(
      await projectMembersCollection().findOne(buildActiveMembershipFilter({ project_id: projectId, user_id: userId }))
    );
    return membership ? normalizeMembershipRecord(membership) : null;
  }

  /**
   * Create project
   * 创建项目
   */
  static async createProject(data: ProjectWriteFields, ownerId: string): Promise<string> {
    const now = new Date();
    const projectId = generateId();
    const issueNumber = await allocateProjectIssueNumber(countersCollection());

    await researchProjectsCollection().insertOne({
      id: projectId,
      issue_number: issueNumber,
      name_zh: data.name_zh,
      name_en: data.name_en || null,
      description_zh: data.description_zh || null,
      description_en: data.description_en || null,
      referenced_project_ids: await this.deriveTopicReferenceIds(
        data.description_zh,
        data.description_en
      ),
      research_questions_zh: data.research_questions_zh || null,
      research_hypotheses_zh: data.research_hypotheses_zh || null,
      basic_plan_zh: data.basic_plan_zh || null,
      extended_plan_zh: data.extended_plan_zh || null,
      challenge_value_zh: data.challenge_value_zh || null,
      challenge_objectives_zh: data.challenge_objectives_zh || null,
      challenge_beginner_steps_zh: data.challenge_beginner_steps_zh || null,
      challenge_min_deliverables_zh: data.challenge_min_deliverables_zh || null,
      challenge_review_criteria_zh: data.challenge_review_criteria_zh || null,
      challenge_timeline_zh: data.challenge_timeline_zh || null,
      challenge_difficulty: data.challenge_difficulty || null,
      challenge_roles_zh: data.challenge_roles_zh || null,
      challenge_missing_roles_zh: data.challenge_missing_roles_zh || null,
      challenge_progress_zh: data.challenge_progress_zh || null,
      thumbnail: data.thumbnail || null,
      status: 'draft',
      is_public: data.is_public === true,
      allow_guest_comments: data.allow_guest_comments || false,
      enable_task_board: data.enable_task_board !== undefined ? data.enable_task_board : true,
      default_canvas_id: data.default_canvas_id || null,
      owner_user_id: ownerId,
      created_at: now,
      updated_at: now,
      last_activity_at: now,
    });

    await projectCyclesCollection().insertOne({
      id: generateId(),
      project_id: projectId,
      cycle_number: 1,
      created_at: now,
      updated_at: now,
    });

    await this.addProjectMember(projectId, ownerId, 'owner');

    logger.info(`Project created: ${projectId}`);
    return projectId;
  }

  /**
   * Update project
   * 更新项目
   */
  static async updateProject(
    projectId: string,
    data: ProjectWriteFields,
    expectedStatus?: ProjectStatus
  ): Promise<'updated' | 'not_found' | 'conflict'> {
    const updateDoc: Record<string, unknown> = pickDefined({
      name_zh: data.name_zh,
      name_en: data.name_en,
      description_zh: data.description_zh,
      description_en: data.description_en,
      research_questions_zh: data.research_questions_zh,
      research_hypotheses_zh: data.research_hypotheses_zh,
      basic_plan_zh: data.basic_plan_zh,
      extended_plan_zh: data.extended_plan_zh,
      challenge_value_zh: data.challenge_value_zh,
      challenge_objectives_zh: data.challenge_objectives_zh,
      challenge_beginner_steps_zh: data.challenge_beginner_steps_zh,
      challenge_min_deliverables_zh: data.challenge_min_deliverables_zh,
      challenge_review_criteria_zh: data.challenge_review_criteria_zh,
      challenge_timeline_zh: data.challenge_timeline_zh,
      challenge_difficulty: data.challenge_difficulty,
      challenge_roles_zh: data.challenge_roles_zh,
      challenge_missing_roles_zh: data.challenge_missing_roles_zh,
      challenge_progress_zh: data.challenge_progress_zh,
      thumbnail: data.thumbnail,
      is_public: data.is_public,
      allow_guest_comments: data.allow_guest_comments,
      enable_task_board: data.enable_task_board,
      default_canvas_id: data.default_canvas_id,
    });

    if (data.status !== undefined) {
      updateDoc.status = data.status;
    }
    if (Object.keys(updateDoc).length === 0) {
      return 'not_found';
    }

    // Topic references are derived from the descriptions and written in the same
    // $set as the text, so content and index can never diverge. An omitted
    // description keeps its stored text, so re-derive from the merged pair.
    // 议题引用由简介推导，并与正文在同一次 $set 写入，避免正文与索引不一致。
    if (data.description_zh !== undefined || data.description_en !== undefined) {
      const stored = normalizeDocument<Pick<ReferencedProject, 'description_zh' | 'description_en'>>(
        await researchProjectsCollection().findOne(
          { id: projectId },
          { projection: { _id: 0, description_zh: 1, description_en: 1 } }
        )
      );
      updateDoc.referenced_project_ids = await this.deriveTopicReferenceIds(
        data.description_zh === undefined ? stored?.description_zh : data.description_zh,
        data.description_en === undefined ? stored?.description_en : data.description_en
      );
    }

    const now = new Date();
    const result = await researchProjectsCollection().updateOne(
      expectedStatus === undefined ? { id: projectId } : { id: projectId, status: expectedStatus },
      { $set: { ...updateDoc, updated_at: now, last_activity_at: now } }
    );

    logger.info(`Project updated: ${projectId}`);
    if (result.matchedCount > 0) {
      return 'updated';
    }

    return await researchProjectsCollection().findOne({ id: projectId }) ? 'conflict' : 'not_found';
  }

  static async touchProjectActivity(
    projectId: string,
    at: Date = new Date(),
    session?: ClientSession
  ): Promise<void> {
    if (session) {
      await researchProjectsCollection().updateOne(
        { id: projectId },
        { $set: { last_activity_at: at } },
        { session }
      );
      return;
    }

    await researchProjectsCollection().updateOne(
      { id: projectId },
      { $set: { last_activity_at: at } }
    );
  }

  static async setLegacyProjectVisibility(projectId: string, isPublic: boolean): Promise<boolean> {
    const now = new Date();
    const result = await researchProjectsCollection().updateOne(
      { id: projectId },
      { $set: { is_public: isPublic, updated_at: now, last_activity_at: now } }
    );
    return result.matchedCount > 0;
  }

  // ============================================================
  // Topic references / 议题引用
  // ============================================================

  /**
   * Turn the `#编号` tokens in the given texts into existing project ids.
   * Numbers that match no project are dropped, so a stray `#404` in prose is
   * simply not a reference.
   * 把文本中的 #编号 解析为现存课题 id；无法匹配的编号直接丢弃。
   */
  static async deriveTopicReferenceIds(
    ...texts: Array<string | null | undefined>
  ): Promise<string[]> {
    const numbers = extractTopicReferenceNumbers(...texts);
    if (numbers.length === 0) {
      return [];
    }

    const projects = normalizeDocuments<{ id: string }>(
      await researchProjectsCollection()
        .find({ issue_number: { $in: numbers } })
        .project({ _id: 0, id: 1 })
        .toArray()
    );
    return projects.map((project) => project.id);
  }

  /**
   * Look up display labels for reference targets. Callers must permission-filter
   * the ids first — this method knows nothing about who is asking.
   * 读取引用目标的展示信息；调用方须先完成权限过滤。
   */
  static async getTopicReferenceLabels(projectIds: string[]): Promise<ReferenceLabel[]> {
    if (projectIds.length === 0) {
      return [];
    }

    return normalizeDocuments<ReferenceLabel>(
      await researchProjectsCollection()
        .find({ id: { $in: [...new Set(projectIds)] } })
        .project({ _id: 0, id: 1, issue_number: 1, name_zh: 1, name_en: 1 })
        .toArray()
    );
  }

  /**
   * Ids of every project the user may read, or `null` for "no restriction"
   * (admin). Visibility authority is `research_project_settings`, matching
   * ProfileModel.getPublicProjects.
   * 用户可读的课题 id 集合；管理员返回 null 表示不设限。
   */
  private static async getReadableProjectIds(
    userId: string,
    userRole: 'user' | 'admin'
  ): Promise<string[] | null> {
    if (userRole === 'admin') {
      return null;
    }

    const [publicSettings, memberships] = await Promise.all([
      normalizeDocuments<{ project_id: string }>(
        await projectSettingsCollection()
          .find({ visibility: 'public' })
          .project({ _id: 0, project_id: 1 })
          .toArray()
      ),
      normalizeDocuments<{ project_id: string }>(
        await projectMembersCollection()
          .find(buildActiveMembershipFilter({ user_id: userId }))
          .project({ _id: 0, project_id: 1 })
          .toArray()
      ),
    ]);

    return [...new Set([
      ...publicSettings.map((setting) => setting.project_id),
      ...memberships.map((membership) => membership.project_id),
    ])];
  }

  /**
   * Reference picker candidates: projects the author can read, matched by
   * Chinese/English title or issue number, most recently active first.
   * 引用候选：作者可读的课题，按中英文标题或编号匹配。
   */
  static async searchTopicReferenceCandidates(
    userId: string,
    userRole: 'user' | 'admin',
    options: { query?: string; excludeProjectId?: string; limit?: number } = {}
  ): Promise<ReferenceLabel[]> {
    const readableIds = await this.getReadableProjectIds(userId, userRole);
    if (readableIds !== null && readableIds.length === 0) {
      return [];
    }

    const idFilter: Record<string, unknown> = {};
    if (readableIds !== null) {
      idFilter.$in = readableIds;
    }
    if (options.excludeProjectId) {
      idFilter.$ne = options.excludeProjectId;
    }

    const filter: Record<string, unknown> = {};
    if (Object.keys(idFilter).length > 0) {
      filter.id = idFilter;
    }

    const query = (options.query ?? '').trim();
    if (query) {
      const bareQuery = query.replace(/^#/, '');
      const issueNumber = /^[1-9]\d{0,8}$/.test(bareQuery) ? Number(bareQuery) : null;
      const regex = new RegExp(escapeRegExp(bareQuery), 'i');
      filter.$or = [
        { name_zh: regex },
        { name_en: regex },
        ...(issueNumber === null ? [] : [{ issue_number: issueNumber }]),
      ];
    }

    return normalizeDocuments<ReferenceLabel>(
      await researchProjectsCollection()
        .find(filter)
        .sort({ last_activity_at: -1, updated_at: -1 })
        .limit(Math.min(20, Math.max(1, Math.floor(options.limit ?? 10))))
        .project({ _id: 0, id: 1, issue_number: 1, name_zh: 1, name_en: 1 })
        .toArray()
    );
  }

  /**
   * Raw source documents that reference the target, before any permission
   * filtering. Deleted comments are excluded at the query.
   * 引用了目标课题的原始来源文档（未做权限过滤，已排除删除的评论）。
   */
  static async findTopicReferenceSources(targetProjectId: string): Promise<{
    projects: ReferencedProject[];
    comments: ReferencedComment[];
  }> {
    const [projects, comments] = await Promise.all([
      normalizeDocuments<ReferencedProject>(
        await researchProjectsCollection()
          .find({ referenced_project_ids: targetProjectId })
          .sort({ last_activity_at: -1, updated_at: -1 })
          .project({
            _id: 0,
            id: 1,
            issue_number: 1,
            name_zh: 1,
            name_en: 1,
            description_zh: 1,
            description_en: 1,
          })
          .toArray()
      ),
      normalizeDocuments<ReferencedComment>(
        await projectCommentsCollection()
          .find({ referenced_project_ids: targetProjectId, is_deleted: { $ne: true } })
          .sort({ created_at: 1 })
          .project({ _id: 0, id: 1, project_id: 1, created_at: 1 })
          .toArray()
      ),
    ]);

    return { projects, comments };
  }

  static async getCurrentProjectCycle(projectId: string): Promise<ProjectCycle | null> {
    return normalizeDocument<ProjectCycle>(
      await projectCyclesCollection().findOne({ project_id: projectId }, { sort: { cycle_number: -1 } })
    );
  }

  /**
   * Get the current cycle, lazily creating cycle 1 for legacy projects that
   * were created before cycles existed. No migration needed.
   * 获取当前研究周期；旧课题缺少周期记录时惰性补建第 1 周期，无需迁移。
   */
  static async ensureCurrentProjectCycle(projectId: string): Promise<ProjectCycle> {
    const existing = await this.getCurrentProjectCycle(projectId);
    if (existing) {
      return existing;
    }

    const now = new Date();
    const cycle = {
      id: generateId(),
      project_id: projectId,
      cycle_number: 1,
      created_at: now,
      updated_at: now,
    };

    try {
      await projectCyclesCollection().insertOne({ ...cycle });
    } catch (error) {
      // 11000 = duplicate key: a concurrent request already created cycle 1.
      if ((error as { code?: number }).code !== 11000) {
        throw error;
      }
      return (await this.getCurrentProjectCycle(projectId)) ?? cycle;
    }

    logger.info(`Project cycle 1 backfilled for legacy project: ${projectId}`);
    return cycle;
  }

  // ============================================================
  // Peer reviews / 同伴评审
  // ============================================================

  private static async enrichProjectReviews(reviews: ReviewDocument[]) {
    if (reviews.length === 0) {
      return [];
    }

    const userMap = await getUserIdentityMap(reviews.map((review) => review.reviewer_id));

    return reviews.map((review) => ({
      ...review,
      reviewer_username: userMap.get(review.reviewer_id)?.username || '',
      reviewer_nickname: userMap.get(review.reviewer_id)?.nickname ?? null,
      reviewer_real_name: userMap.get(review.reviewer_id)?.real_name ?? null,
      reviewer_show_real_name_publicly: userMap.get(review.reviewer_id)?.show_real_name_publicly ?? false,
      reviewer_avatar_url: userMap.get(review.reviewer_id)?.avatar_url || null,
    }));
  }

  /**
   * Get current-cycle peer reviews (newest first, enriched with reviewer identity)
   * 获取当前周期的同伴评审（按时间倒序，附评审者身份）
   */
  static async getProjectReviews(projectId: string) {
    const cycle = await this.ensureCurrentProjectCycle(projectId);
    const reviews = normalizeDocuments<ReviewDocument>(
      await projectReviewsCollection()
        .find({ project_id: projectId, cycle_id: cycle.id })
        .sort({ updated_at: -1 })
        .toArray()
    );

    return this.enrichProjectReviews(reviews);
  }

  static async getProjectReviewById(reviewId: string): Promise<ReviewDocument | null> {
    return normalizeDocument<ReviewDocument>(await projectReviewsCollection().findOne({ id: reviewId }));
  }

  /**
   * Create or update the reviewer's single review for this cycle. One document
   * per (project, cycle, reviewer) keeps the collection bounded.
   * 创建或更新评审者在本周期内的唯一评审，按（课题、周期、评审者）去重，集合不会膨胀。
   */
  static async upsertProjectReview(
    projectId: string,
    cycleId: string,
    reviewerId: string,
    data: ResearchProjectReviewInput
  ): Promise<{ id: string; created: boolean }> {
    const now = new Date();
    const filter = { project_id: projectId, cycle_id: cycleId, reviewer_id: reviewerId };
    const existing = normalizeDocument<ReviewDocument>(await projectReviewsCollection().findOne(filter));

    if (existing) {
      await projectReviewsCollection().updateOne(
        { id: existing.id },
        { $set: { verdict: data.verdict, content: data.content, updated_at: now } }
      );
      await this.touchProjectActivity(projectId, now);
      logger.info(`Project review updated: ${existing.id} in project ${projectId}`);
      return { id: existing.id, created: false };
    }

    const reviewId = generateId();
    try {
      await projectReviewsCollection().insertOne({
        id: reviewId,
        project_id: projectId,
        cycle_id: cycleId,
        reviewer_id: reviewerId,
        verdict: data.verdict,
        content: data.content,
        created_at: now,
        updated_at: now,
      });
    } catch (error) {
      // 11000 = duplicate key: concurrent submit by the same reviewer — fold into an update.
      if ((error as { code?: number }).code !== 11000) {
        throw error;
      }
      await projectReviewsCollection().updateOne(
        filter,
        { $set: { verdict: data.verdict, content: data.content, updated_at: now } }
      );
      const current = normalizeDocument<ReviewDocument>(await projectReviewsCollection().findOne(filter));
      return { id: current?.id ?? reviewId, created: false };
    }

    await this.touchProjectActivity(projectId, now);
    logger.info(`Project review submitted: ${reviewId} in project ${projectId}`);
    return { id: reviewId, created: true };
  }

  static async deleteProjectReview(reviewId: string): Promise<boolean> {
    const result = await projectReviewsCollection().deleteOne({ id: reviewId });
    logger.info(`Project review deleted: ${reviewId}`);
    return result.deletedCount > 0;
  }

  static async countProjectReviews(projectId: string, cycleId: string): Promise<number> {
    return projectReviewsCollection().countDocuments({ project_id: projectId, cycle_id: cycleId });
  }

  // ============================================================
  // Project tasks / 任务分工
  // ============================================================

  private static async enrichProjectTasks(tasks: TaskDocument[]) {
    if (tasks.length === 0) {
      return [];
    }

    const userMap = await getUserIdentityMap(
      tasks.flatMap((task) => [task.assignee_user_id, task.created_by]).filter((id): id is string => Boolean(id))
    );

    return tasks.map((task) => {
      const assignee = task.assignee_user_id ? userMap.get(task.assignee_user_id) : undefined;
      return {
        ...task,
        assignee_username: assignee?.username || '',
        assignee_nickname: assignee?.nickname ?? null,
        assignee_real_name: assignee?.real_name ?? null,
        assignee_show_real_name_publicly: assignee?.show_real_name_publicly ?? false,
        assignee_avatar_url: assignee?.avatar_url || null,
      };
    });
  }

  /**
   * Get current-cycle tasks (oldest first, enriched with assignee identity)
   * 获取当前周期的任务（按创建时间正序，附负责人身份）
   */
  static async getProjectTasks(projectId: string) {
    const cycle = await this.ensureCurrentProjectCycle(projectId);
    const tasks = normalizeDocuments<TaskDocument>(
      await projectTasksCollection()
        .find({ project_id: projectId, cycle_id: cycle.id })
        .sort({ created_at: 1 })
        .toArray()
    );

    return this.enrichProjectTasks(tasks);
  }

  static async getProjectTaskById(taskId: string): Promise<TaskDocument | null> {
    return normalizeDocument<TaskDocument>(await projectTasksCollection().findOne({ id: taskId }));
  }

  static async createProjectTask(
    projectId: string,
    cycleId: string,
    createdBy: string,
    data: CreateResearchProjectTaskInput
  ): Promise<string> {
    const now = new Date();
    const taskId = generateId();

    await projectTasksCollection().insertOne({
      id: taskId,
      project_id: projectId,
      cycle_id: cycleId,
      title: data.title,
      assignee_user_id: data.assignee_user_id ?? null,
      status: 'todo',
      due_date: data.due_date ?? null,
      created_by: createdBy,
      completed_at: null,
      created_at: now,
      updated_at: now,
    });
    await this.touchProjectActivity(projectId, now);

    logger.info(`Project task created: ${taskId} in project ${projectId}`);
    return taskId;
  }

  static async updateProjectTask(taskId: string, data: UpdateResearchProjectTaskInput): Promise<boolean> {
    const task = await this.getProjectTaskById(taskId);
    if (!task) {
      return false;
    }

    const updateDoc: Record<string, unknown> = pickDefined({
      title: data.title,
      assignee_user_id: data.assignee_user_id,
      status: data.status,
      due_date: data.due_date,
    });

    if (Object.keys(updateDoc).length === 0) {
      return false;
    }

    // completed_at only moves on an actual status transition, not on repeated saves.
    if (data.status !== undefined && data.status !== task.status) {
      updateDoc.completed_at = data.status === 'done' ? new Date() : null;
    }

    const result = await projectTasksCollection().updateOne(
      { id: taskId },
      { $set: { ...updateDoc, updated_at: new Date() } }
    );

    if (result.matchedCount > 0) {
      await this.touchProjectActivity(task.project_id);
    }

    logger.info(`Project task updated: ${taskId}`);
    return result.matchedCount > 0;
  }

  static async deleteProjectTask(taskId: string): Promise<boolean> {
    const task = await this.getProjectTaskById(taskId);
    const result = await projectTasksCollection().deleteOne({ id: taskId });
    if (result.deletedCount > 0 && task?.project_id) {
      await this.touchProjectActivity(task.project_id);
    }
    logger.info(`Project task deleted: ${taskId}`);
    return result.deletedCount > 0;
  }

  /**
   * Delete project
   * 删除项目
   */
  static async deleteProject(projectId: string): Promise<boolean> {
    const canvases = normalizeDocuments<{ id: string }>(
      await canvasesCollection().find({ project_id: projectId }).project({ _id: 0, id: 1 }).toArray()
    );
    const canvasIds = canvases.map((canvas) => canvas.id);
    const nodes = canvasIds.length > 0
      ? normalizeDocuments<{ id: string }>(
          await nodesCollection()
            .find({ canvas_id: { $in: canvasIds } })
            .project({ _id: 0, id: 1 })
            .toArray()
        )
      : [];
    const nodeIds = nodes.map((node) => node.id);

    const result = await researchProjectsCollection().deleteOne({ id: projectId });
    if (result.deletedCount === 0) {
      return false;
    }

    await Promise.all([
      projectMembersCollection().deleteMany({ project_id: projectId }),
      canvasesCollection().deleteMany({ project_id: projectId }),
      edgesCollection().deleteMany(canvasIds.length > 0 ? { canvas_id: { $in: canvasIds } } : { canvas_id: '__none__' }),
      nodesCollection().deleteMany(canvasIds.length > 0 ? { canvas_id: { $in: canvasIds } } : { canvas_id: '__none__' }),
      commentsCollection().deleteMany(nodeIds.length > 0 ? { node_id: { $in: nodeIds } } : { node_id: '__none__' }),
      projectCommentsCollection().deleteMany({ project_id: projectId }),
      evidenceCollection().deleteMany({ project_id: projectId }),
      projectCyclesCollection().deleteMany({ project_id: projectId }),
      projectChartersCollection().deleteMany({ project_id: projectId }),
      projectTasksCollection().deleteMany({ project_id: projectId }),
      projectReviewsCollection().deleteMany({ project_id: projectId }),
      projectOutcomesCollection().deleteMany({ project_id: projectId }),
      projectMeetingsCollection().deleteMany({ project_id: projectId }),
      meetingRatingsCollection().deleteMany({ project_id: projectId }),
      agentMessagesCollection().deleteMany({ project_id: projectId }),
      activityLogCollection().deleteMany({ project_id: projectId }),
      projectSettingsCollection().deleteMany({ project_id: projectId }),
      creatorProfilesCollection().deleteMany({ project_id: projectId }),
      applicationsCollection().deleteMany({ project_id: projectId }),
    ]);

    logger.info(`Project deleted: ${projectId}`);
    return true;
  }

  /**
   * Add project member
   * 添加项目成员
   */
  static async addProjectMember(
    projectId: string,
    userId: string,
    role: string = 'member',
    memberRoleLabel?: string | null
  ): Promise<boolean> {
    const now = new Date();
    const normalizedRole = coerceProjectRole(role);
    const normalizedMemberRoleLabel = normalizeMemberRoleLabel(memberRoleLabel);
    const existing = normalizeDocument<ProjectMemberDocument>(
      await projectMembersCollection().findOne({ project_id: projectId, user_id: userId })
    );

    if (existing) {
      const updateDoc: Record<string, unknown> = {
        role: normalizedRole,
        active: true,
        removed_at: null,
      };

      if (!isMembershipActive(existing)) {
        updateDoc.joined_at = now;
      }

      if (memberRoleLabel !== undefined) {
        updateDoc.member_role_label = normalizedMemberRoleLabel;
      }

      await projectMembersCollection().updateOne(
        { project_id: projectId, user_id: userId },
        { $set: updateDoc }
      );
    } else {
      await projectMembersCollection().insertOne({
        id: generateId(),
        project_id: projectId,
        user_id: userId,
        role: normalizedRole,
        member_role_label: normalizedMemberRoleLabel,
        active: true,
        removed_at: null,
        joined_at: now,
      });
    }

    await this.touchProjectActivity(projectId, now);

    logger.info(`Member added to project: ${projectId} - ${userId} as ${normalizedRole}`);
    return true;
  }

  /**
   * Remove project member
   * 移除项目成员
   */
  static async removeProjectMember(
    projectId: string,
    userId: string,
    legacyOwnerUserId: string | null = null
  ): Promise<ProjectMemberRemovalResult> {
    const now = new Date();
    try {
      const result = await withDatabaseTransaction(async (session) => {
        const project = normalizeDocument<{
          owner_user_id?: string | null;
          pending_leadership_transfer?: PendingLeadershipTransfer | null;
        }>(await researchProjectsCollection().findOne(
          { id: projectId },
          {
            projection: { _id: 0, owner_user_id: 1, pending_leadership_transfer: 1 },
            session,
          }
        ));
        if (!project) {
          return { removed: false, ownerConflict: false, clearedLeadershipTransfer: null };
        }

        const ownerUserId = typeof project.owner_user_id === 'string' && project.owner_user_id
          ? project.owner_user_id
          : legacyOwnerUserId;
        if (ownerUserId === userId) {
          return { removed: false, ownerConflict: true, clearedLeadershipTransfer: null };
        }

        const memberUpdate = await projectMembersCollection().updateOne(
          buildActiveMembershipFilter({ project_id: projectId, user_id: userId }),
          { $set: { active: false, removed_at: now } },
          { session }
        );
        if (memberUpdate.matchedCount === 0) {
          return { removed: false, ownerConflict: false, clearedLeadershipTransfer: null };
        }

        const pendingTransfer = project.pending_leadership_transfer?.nominee_user_id === userId
          ? project.pending_leadership_transfer
          : null;
        const projectUpdate: Record<string, unknown> = {
          $set: { updated_at: now, last_activity_at: now },
        };
        if (pendingTransfer) {
          projectUpdate.$unset = { pending_leadership_transfer: '' };
        }
        const projectResult = await researchProjectsCollection().updateOne(
          { id: projectId, owner_user_id: { $ne: userId } },
          projectUpdate,
          { session }
        );
        if (projectResult.matchedCount === 0) {
          throw new ProjectOwnerChangedError();
        }

        return {
          removed: true,
          ownerConflict: false,
          clearedLeadershipTransfer: pendingTransfer,
        };
      });
      if (result.removed) {
        logger.info(`Member removed from project: ${projectId} - ${userId}`);
      }
      return result;
    } catch (error) {
      if (error instanceof ProjectOwnerChangedError) {
        return { removed: false, ownerConflict: true, clearedLeadershipTransfer: null };
      }
      throw error;
    }
  }

  /**
   * Get project members
   * 获取项目成员列表
   */
  static async getProjectMembers(projectId: string) {
    const members = normalizeDocuments<ProjectMemberDocument>(
      await projectMembersCollection().find(buildActiveMembershipFilter({ project_id: projectId })).toArray()
    );
    const project = normalizeDocument<{ owner_user_id?: string | null }>(
      await researchProjectsCollection().findOne(
        { id: projectId },
        { projection: { _id: 0, owner_user_id: 1 } }
      )
    );
    const ownerUserId = resolveProjectOwnerStates(
      [{ id: projectId, owner_user_id: project?.owner_user_id }],
      members
    ).get(projectId)?.ownerUserId ?? null;
    const normalizedMembers = members
      .map((member) => normalizeMembershipRecord({
        ...member,
        role: ownerUserId === member.user_id ? 'owner' : 'member',
      }))
      .sort(compareMembersByRoleThenJoinedAt);
    const userMap = await getUserIdentityMap(normalizedMembers.map((member) => member.user_id));

    return normalizedMembers.map((member) => ({
      ...member,
      member_role_label: member.member_role_label ?? null,
      username: userMap.get(member.user_id)?.username || '',
      nickname: userMap.get(member.user_id)?.nickname ?? null,
      real_name: userMap.get(member.user_id)?.real_name ?? null,
      show_real_name_publicly: userMap.get(member.user_id)?.show_real_name_publicly ?? false,
      avatar_url: userMap.get(member.user_id)?.avatar_url || null,
    }));
  }

  static async getActiveProjectMemberUserIds(projectId: string): Promise<string[]> {
    const members = normalizeDocuments<{ user_id: string }>(
      await projectMembersCollection()
        .find(buildActiveMembershipFilter({ project_id: projectId }))
        .project({ _id: 0, user_id: 1 })
        .toArray()
    );

    return [...new Set(members.map((member) => member.user_id).filter(Boolean))];
  }

  /**
   * Active members stored with role 'owner' — the legacy owner candidates.
   * Who actually owns the topic is decided by resolveProjectOwnerStates.
   * 读取 owner 角色的有效成员（旧版组长候选）；组长判定见 resolveProjectOwnerStates。
   */
  static async getActiveOwnerMemberships(
    projectId: string
  ): Promise<Array<{ project_id: string; user_id: string; role: 'owner' }>> {
    const legacyOwners = normalizeDocuments<{ user_id: string }>(
      await projectMembersCollection()
        .find(buildActiveMembershipFilter({ project_id: projectId, role: 'owner' }))
        .project({ _id: 0, user_id: 1 })
        .toArray()
    );

    return legacyOwners.map((member) => ({ project_id: projectId, user_id: member.user_id, role: 'owner' }));
  }

  static async replacePendingLeadershipTransfer(
    projectId: string,
    ownerUserId: string,
    transfer: PendingLeadershipTransfer
  ): Promise<PendingLeadershipTransfer | null | false> {
    return withDatabaseTransaction(async (session) => {
      const nominee = await projectMembersCollection().findOne(
        buildActiveMembershipFilter({ project_id: projectId, user_id: transfer.nominee_user_id }),
        { projection: { _id: 0, user_id: 1 }, session }
      );
      if (!nominee) {
        return false;
      }

      const previousProject = normalizeDocument<ProjectDocument>(
        await researchProjectsCollection().findOneAndUpdate(
          {
            id: projectId,
            $or: [
              { owner_user_id: ownerUserId },
              { owner_user_id: { $exists: false } },
              { owner_user_id: null },
            ],
          },
          {
            $set: {
              owner_user_id: ownerUserId,
              pending_leadership_transfer: transfer,
            },
          },
          { returnDocument: 'before', session }
        )
      );

      if (!previousProject) {
        return false;
      }

      return previousProject.pending_leadership_transfer ?? null;
    });
  }

  static async clearPendingLeadershipTransfer(
    projectId: string,
    transferId: string,
    ownerUserId: string,
    nomineeUserId?: string,
    now: Date = new Date()
  ): Promise<PendingLeadershipTransfer | null> {
    const filter: Record<string, unknown> = {
      id: projectId,
      owner_user_id: ownerUserId,
      'pending_leadership_transfer.id': transferId,
      'pending_leadership_transfer.outgoing_owner_user_id': ownerUserId,
      'pending_leadership_transfer.expires_at': { $gt: now },
    };
    if (nomineeUserId) {
      filter['pending_leadership_transfer.nominee_user_id'] = nomineeUserId;
    }

    const previousProject = normalizeDocument<ProjectDocument>(
      await researchProjectsCollection().findOneAndUpdate(
        filter,
        { $unset: { pending_leadership_transfer: '' } },
        { returnDocument: 'before' }
      )
    );

    return previousProject?.pending_leadership_transfer ?? null;
  }

  static async clearExpiredLeadershipTransfer(
    projectId: string,
    transferId: string,
    now: Date = new Date()
  ): Promise<PendingLeadershipTransfer | null> {
    const previousProject = normalizeDocument<ProjectDocument>(
      await researchProjectsCollection().findOneAndUpdate(
        {
          id: projectId,
          'pending_leadership_transfer.id': transferId,
          'pending_leadership_transfer.expires_at': { $lte: now },
        },
        { $unset: { pending_leadership_transfer: '' } },
        { returnDocument: 'before' }
      )
    );

    return previousProject?.pending_leadership_transfer ?? null;
  }

  static async acceptLeadershipTransfer(
    projectId: string,
    transferId: string,
    ownerUserId: string,
    nomineeUserId: string,
    now: Date = new Date()
  ): Promise<PendingLeadershipTransfer | null> {
    try {
      return await withDatabaseTransaction(async (session) => {
        const nomineeUpdate = await projectMembersCollection().updateOne(
          buildActiveMembershipFilter({ project_id: projectId, user_id: nomineeUserId }),
          { $set: { role: 'owner' } },
          { session }
        );
        if (nomineeUpdate.matchedCount === 0) {
          throw new LeadershipTransferStaleError();
        }

        const previousProject = normalizeDocument<ProjectDocument>(
          await researchProjectsCollection().findOneAndUpdate(
            {
              id: projectId,
              owner_user_id: ownerUserId,
              'pending_leadership_transfer.id': transferId,
              'pending_leadership_transfer.outgoing_owner_user_id': ownerUserId,
              'pending_leadership_transfer.nominee_user_id': nomineeUserId,
              'pending_leadership_transfer.expires_at': { $gt: now },
            },
            {
              $set: { owner_user_id: nomineeUserId },
              $unset: { pending_leadership_transfer: '' },
            },
            { returnDocument: 'before', session }
          )
        );
        if (!previousProject?.pending_leadership_transfer) {
          throw new LeadershipTransferStaleError();
        }

        await projectMembersCollection().updateMany(
          buildActiveMembershipFilter({ project_id: projectId, user_id: { $ne: nomineeUserId } }),
          { $set: { role: 'member' } },
          { session }
        );

        return previousProject.pending_leadership_transfer;
      });
    } catch (error) {
      if (error instanceof LeadershipTransferStaleError) {
        return null;
      }
      throw error;
    }
  }

  static async getLeadershipTransferIdentityView(
    transfer: PendingLeadershipTransfer
  ): Promise<Record<string, unknown>> {
    const userMap = await getUserIdentityMap([
      transfer.outgoing_owner_user_id,
      transfer.nominee_user_id,
      transfer.initiated_by_user_id,
    ]);
    const toIdentity = (userId: string) => {
      const identity = userMap.get(userId);
      return {
        user_id: userId,
        username: identity?.username || '',
        nickname: identity?.nickname ?? null,
        real_name: identity?.real_name ?? null,
        show_real_name_publicly: identity?.show_real_name_publicly ?? false,
        avatar_url: identity?.avatar_url || null,
      };
    };

    return {
      id: transfer.id,
      outgoing_owner: toIdentity(transfer.outgoing_owner_user_id),
      nominee: toIdentity(transfer.nominee_user_id),
      initiator: toIdentity(transfer.initiated_by_user_id),
      created_at: transfer.created_at,
      expires_at: transfer.expires_at,
    };
  }

  /**
   * Get former project members
   * 获取已退出/被移除的历史成员
   */
  static async getFormerProjectMembers(projectId: string) {
    const inactiveMembers = normalizeDocuments<LegacyFormerMemberSource>(
      await projectMembersCollection().find(buildInactiveMembershipFilter({ project_id: projectId })).toArray()
    ).sort(compareByRemovedAtDesc);
    const activeMembers = normalizeDocuments<{ user_id: string }>(
      await projectMembersCollection()
        .find(buildActiveMembershipFilter({ project_id: projectId }))
        .project({ _id: 0, user_id: 1 })
        .toArray()
    );
    const legacySources = await Promise.all([
      normalizeDocuments<FormerMemberActivity>(
        await applicationsCollection()
          .find({ project_id: projectId, status: 'approved' })
          .project({ _id: 0, user_id: 1, created_at: 1, reviewed_at: 1 })
          .toArray()
      ),
      normalizeDocuments<FormerMemberActivity>(
        await projectCommentsCollection()
          .find({ project_id: projectId })
          .project({ _id: 0, user_id: 1, created_at: 1, updated_at: 1 })
          .toArray()
      ),
      normalizeDocuments<FormerMemberActivity>(
        await activityLogCollection()
          .find({ project_id: projectId })
          .project({ _id: 0, user_id: 1, created_at: 1 })
          .toArray()
      ),
      normalizeDocuments<FormerMemberActivity>(
        await creatorProfilesCollection()
          .find({ project_id: projectId })
          .project({ _id: 0, user_id: 1, created_at: 1, updated_at: 1 })
          .toArray()
      ),
    ]);

    const knownFormerMembers = new Map<string, LegacyFormerMemberSource>(
      inactiveMembers.map((member) => [member.user_id, member])
    );
    const activeUserIds = new Set(activeMembers.map((member) => member.user_id));

    for (const sourceGroup of legacySources) {
      for (const source of sourceGroup) {
        if (!source.user_id || activeUserIds.has(source.user_id) || knownFormerMembers.has(source.user_id)) {
          continue;
        }

        knownFormerMembers.set(source.user_id, {
          user_id: source.user_id,
          role: 'member',
          joined_at: pickLatestDate(source.created_at, source.reviewed_at, source.updated_at),
          removed_at: pickLatestDate(source.updated_at, source.created_at, source.reviewed_at),
        });
      }
    }

    const formerMembers = [...knownFormerMembers.values()].sort(compareByRemovedAtDesc);
    const userMap = await getUserIdentityMap(formerMembers.map((member) => member.user_id));

    return formerMembers.map((member) => ({
      ...member,
      id: (member as { id?: string }).id || `legacy-former-${projectId}-${member.user_id}`,
      project_id: projectId,
      role: coerceProjectRole(member.role),
      member_role_label: (member as { member_role_label?: string | null }).member_role_label ?? null,
      active: false,
      joined_at: member.joined_at || member.removed_at || new Date(0).toISOString(),
      removed_at: member.removed_at || member.joined_at || new Date(0).toISOString(),
      username: userMap.get(member.user_id)?.username || '',
      nickname: userMap.get(member.user_id)?.nickname ?? null,
      real_name: userMap.get(member.user_id)?.real_name ?? null,
      show_real_name_publicly: userMap.get(member.user_id)?.show_real_name_publicly ?? false,
      avatar_url: userMap.get(member.user_id)?.avatar_url || null,
    }));
  }

  /**
   * Get a project membership record regardless of active state
   * 获取指定成员的成员关系记录（含 inactive）
   */
  static async getProjectMembership(projectId: string, userId: string): Promise<ProjectMemberDocument | null> {
    const membership = normalizeDocument<ProjectMemberDocument>(
      await projectMembersCollection().findOne({ project_id: projectId, user_id: userId })
    );
    return membership ? normalizeMembershipRecord(membership) : null;
  }

  static async getProjectMemberCapacity(projectId: string): Promise<{
    maxMembers: number | null;
    memberCount: number;
    isFull: boolean;
  }> {
    const [settings, memberCount] = await Promise.all([
      normalizeDocument<{ max_members?: number | null }>(
        await projectSettingsCollection().findOne({ project_id: projectId })
      ),
      projectMembersCollection().countDocuments(buildActiveMembershipFilter({ project_id: projectId })),
    ]);
    const configuredMaxMembers = settings?.max_members;
    const maxMembers =
      typeof configuredMaxMembers === 'number' && Number.isFinite(configuredMaxMembers) && configuredMaxMembers > 0
        ? Math.floor(configuredMaxMembers)
        : null;

    return {
      maxMembers,
      memberCount,
      isFull: maxMembers !== null && memberCount >= maxMembers,
    };
  }

  private static async enrichProjectEvidence(evidenceItems: EvidenceDocument[]) {
    if (evidenceItems.length === 0) {
      return [];
    }

    const normalizedItems = evidenceItems.map((item) => normalizeProjectEvidenceDocument(item));
    const userMap = await getUserIdentityMap(normalizedItems.map((item) => item.created_by));

    return normalizedItems.map((item) => ({
      ...item,
      creator_username: userMap.get(item.created_by)?.username || '',
      creator_nickname: userMap.get(item.created_by)?.nickname ?? null,
      creator_real_name: userMap.get(item.created_by)?.real_name ?? null,
      creator_show_real_name_publicly: userMap.get(item.created_by)?.show_real_name_publicly ?? false,
      creator_avatar_url: userMap.get(item.created_by)?.avatar_url || null,
    }));
  }

  /**
   * Get project evidence
   * 获取课题证据库记录
   */
  static async getProjectEvidence(projectId: string) {
    const evidenceItems = normalizeDocuments<EvidenceDocument>(
      await evidenceCollection()
        .find({ project_id: projectId })
        .sort({ created_at: -1 })
        .toArray()
    );

    return this.enrichProjectEvidence(orderProjectEvidenceDocuments(evidenceItems));
  }

  static async getProjectEvidenceById(evidenceId: string) {
    const evidence = normalizeDocument<EvidenceDocument>(await evidenceCollection().findOne({ id: evidenceId }));
    if (!evidence) {
      return null;
    }

    const [enriched] = await this.enrichProjectEvidence([evidence]);
    return enriched ?? null;
  }

  /**
   * Resolve the owning project of an evidence record without enrichment.
   * 仅查询证据所属课题，避免为记录活跃时间而加载用户信息
   */
  private static async getEvidenceProjectId(evidenceId: string): Promise<string | null> {
    const evidence = normalizeDocument<{ project_id?: string | null }>(
      await evidenceCollection().findOne(
        { id: evidenceId },
        { projection: { _id: 0, project_id: 1 } }
      )
    );
    return evidence?.project_id ?? null;
  }

  static async getProjectEvidenceAttachmentUrls(projectId: string): Promise<string[]> {
    const evidenceItems = normalizeDocuments<Record<string, unknown>>(
      await evidenceCollection()
        .find({ project_id: projectId })
        .project({
          _id: 0,
          attachments: 1,
          attachment_urls: 1,
          attachment_url: 1,
          attachment_original_name: 1,
          attachment_size: 1,
          attachment_mime_type: 1,
          attachment_category: 1,
        })
        .toArray()
    );

    return [...new Set(
      evidenceItems.flatMap((item) => normalizeProjectEvidenceDocument(item).attachment_urls)
    )];
  }

  private static async getNextProjectEvidenceSortOrder(projectId: string): Promise<number> {
    const evidenceItems = normalizeDocuments<{ sort_order?: number | null }>(
      await evidenceCollection()
        .find({ project_id: projectId })
        .project({ _id: 0, sort_order: 1 })
        .toArray()
    );
    const highestSortOrder = evidenceItems.reduce((highest, item) => (
      typeof item.sort_order === 'number' && Number.isFinite(item.sort_order)
        ? Math.max(highest, Math.floor(item.sort_order))
        : highest
    ), -1);

    return Math.max(evidenceItems.length, highestSortOrder + 1);
  }

  /**
   * Create project evidence
   * 创建课题证据记录
   */
  static async createProjectEvidence(
    projectId: string,
    createdBy: string,
    data: ResearchProjectEvidenceInput
  ): Promise<string> {
    const now = new Date();
    const evidenceId = generateId();
    const attachments = data.attachments
      ?? normalizeEvidenceAttachments(data as unknown as Record<string, unknown>);
    const attachmentFields = buildEvidenceAttachmentFields(attachments);
    const sortOrder = await this.getNextProjectEvidenceSortOrder(projectId);

    await evidenceCollection().insertOne({
      id: evidenceId,
      project_id: projectId,
      title: data.title,
      evidence_type: data.evidence_type,
      description: data.description ?? null,
      external_url: data.external_url ?? null,
      ...attachmentFields,
      attachment_note: data.attachment_note ?? null,
      sort_order: sortOrder,
      created_by: createdBy,
      created_at: now,
      updated_at: now,
    });
    await this.touchProjectActivity(projectId, now);

    logger.info(`Project evidence created: ${evidenceId} in project ${projectId}`);
    return evidenceId;
  }

  /**
   * Update project evidence
   * 更新课题证据记录
   */
  static async updateProjectEvidence(
    evidenceId: string,
    data: Partial<ResearchProjectEvidenceInput>
  ): Promise<boolean> {
    const updateDoc = pickDefined({
      title: data.title,
      evidence_type: data.evidence_type,
      description: data.description,
      external_url: data.external_url,
      attachment_note: data.attachment_note,
    });
    const attachmentChange = data.attachments !== undefined
      ? buildEvidenceAttachmentFields(data.attachments)
      : data.attachment_url !== undefined
        ? buildEvidenceAttachmentFields(normalizeEvidenceAttachments(data as Record<string, unknown>))
        : null;
    if (attachmentChange) {
      Object.assign(updateDoc, attachmentChange);
    }

    if (Object.keys(updateDoc).length === 0) {
      return false;
    }

    const projectId = await this.getEvidenceProjectId(evidenceId);
    const result = await evidenceCollection().updateOne(
      { id: evidenceId },
      { $set: { ...updateDoc, updated_at: new Date() } }
    );

    if (result.matchedCount > 0 && projectId) {
      await this.touchProjectActivity(projectId);
    }

    logger.info(`Project evidence updated: ${evidenceId}`);
    return result.matchedCount > 0;
  }

  static async reorderProjectEvidence(
    projectId: string,
    expectedEvidenceIds: string[],
    evidenceIds: string[]
  ): Promise<boolean> {
    return withDatabaseTransaction(async (session) => {
      const evidenceItems = normalizeDocuments<Record<string, unknown>>(
        await evidenceCollection()
          .find({ project_id: projectId }, { session })
          .sort({ created_at: -1 })
          .toArray()
      );
      const currentEvidenceIds = orderProjectEvidenceDocuments(evidenceItems)
        .map((item) => String(item.id));
      const orderIsCurrent = currentEvidenceIds.length === expectedEvidenceIds.length
        && currentEvidenceIds.every((id, index) => id === expectedEvidenceIds[index]);
      if (!orderIsCurrent) {
        return false;
      }

      if (evidenceIds.length > 0) {
        await evidenceCollection().bulkWrite(
          evidenceIds.map((id, index) => ({
            updateOne: {
              filter: { id, project_id: projectId },
              update: { $set: { sort_order: index } },
            },
          })),
          { session }
        );
      }
      const now = new Date();
      await researchProjectsCollection().updateOne(
        { id: projectId },
        { $set: { updated_at: now, last_activity_at: now } },
        { session }
      );

      logger.info(`Project evidence reordered: ${projectId}`);
      return true;
    });
  }

  /**
   * Delete project evidence
   * 删除课题证据记录
   */
  static async deleteProjectEvidence(evidenceId: string): Promise<boolean> {
    const projectId = await this.getEvidenceProjectId(evidenceId);
    const result = await evidenceCollection().deleteOne({ id: evidenceId });
    if (result.deletedCount > 0 && projectId) {
      await this.touchProjectActivity(projectId);
    }
    logger.info(`Project evidence deleted: ${evidenceId}`);
    return result.deletedCount > 0;
  }

  /**
   * Get project discussion comments
   * 获取课题讨论评论
   */
  static async getProjectDiscussionComments(projectId: string) {
    const comments = normalizeDocuments<DiscussionComment>(
      await projectCommentsCollection().find({ project_id: projectId }).sort({ created_at: 1 }).toArray()
    );
    if (comments.length === 0) {
      return [];
    }

    const [userMap, rawMembers, rawProject] = await Promise.all([
      getUserIdentityMap(comments.map((comment) => comment.user_id)),
      projectMembersCollection().find(buildActiveMembershipFilter({ project_id: projectId })).toArray(),
      researchProjectsCollection().findOne(
        { id: projectId },
        { projection: { _id: 0, owner_user_id: 1 } }
      ),
    ]);

    const members = normalizeDocuments<ProjectMemberDocument>(rawMembers);
    const project = normalizeDocument<{ owner_user_id?: string | null }>(rawProject);
    const ownerUserId = resolveProjectOwnerStates(
      [{ id: projectId, owner_user_id: project?.owner_user_id }],
      members
    ).get(projectId)?.ownerUserId ?? null;
    const activeMemberIds = new Set(members.map((member) => member.user_id));

    return comments.map((comment) => {
      const identity = userMap.get(comment.user_id);
      const memberRole: 'owner' | 'member' | null =
        ownerUserId === comment.user_id
          ? 'owner'
          : activeMemberIds.has(comment.user_id)
            ? 'member'
            : null;

      return {
        ...comment,
        image_urls: normalizeImageUrls(comment.image_urls),
        video_urls: normalizeVideoUrls(comment.video_urls),
        username: identity?.username || '',
        nickname: identity?.nickname ?? null,
        real_name: identity?.real_name ?? null,
        show_real_name_publicly: identity?.show_real_name_publicly ?? false,
        avatar_url: identity?.avatar_url || null,
        user_type: identity?.user_type ?? null,
        member_role: memberRole,
      };
    });
  }

  static async getDiscussedProjectQuestionIndexes(projectId: string): Promise<number[]> {
    const comments = normalizeDocuments<{ question_index?: unknown }>(
      await projectCommentsCollection()
        .find({
          project_id: projectId,
          parent_comment_id: null,
          question_index: { $type: 'number' },
        })
        .project({ _id: 0, question_index: 1 })
        .toArray()
    );

    return [...new Set(
      comments
        .map((comment) => comment.question_index)
        .filter((index): index is number => typeof index === 'number' && Number.isInteger(index) && index >= 0)
    )].sort((a, b) => a - b);
  }

  static async getRecentProjectDiscussionDigest(
    projectId: string,
    limit: number = 8
  ): Promise<ResearchDiscussionDigestItem[]> {
    const safeLimit = Math.min(20, Math.max(1, Math.floor(limit)));
    const comments = normalizeDocuments<Pick<DiscussionComment, 'user_id' | 'content' | 'image_urls' | 'video_urls' | 'created_at'>>(
      await projectCommentsCollection()
        .find({ project_id: projectId, is_deleted: { $ne: true } })
        .sort({ created_at: -1 })
        .limit(safeLimit)
        .project({ _id: 0, user_id: 1, content: 1, image_urls: 1, video_urls: 1, created_at: 1 })
        .toArray()
    ).reverse();
    const userMap = await getUserIdentityMap(comments.map((comment) => comment.user_id));

    return comments.map((comment) => ({
      username: userMap.get(comment.user_id)?.username || '成员',
      content: typeof comment.content === 'string' ? comment.content.trim().slice(0, 500) : '',
      image_count: normalizeImageUrls(comment.image_urls).length,
      video_count: normalizeVideoUrls(comment.video_urls).length,
      created_at: comment.created_at,
    }));
  }

  static async clearProjectAgentMessages(projectId: string): Promise<number> {
    const result = await agentMessagesCollection().deleteMany({ project_id: projectId });
    return result.deletedCount ?? 0;
  }

  /**
   * Get project discussion comment by ID
   * 获取课题讨论评论详情
   */
  static async getProjectDiscussionCommentById(commentId: string): Promise<DiscussionComment | null> {
    const comment = normalizeDocument<DiscussionComment>(await projectCommentsCollection().findOne({ id: commentId }));
    if (!comment) {
      return null;
    }

    return {
      ...comment,
      image_urls: normalizeImageUrls(comment.image_urls),
      video_urls: normalizeVideoUrls(comment.video_urls),
    };
  }

  /**
   * Add project discussion comment
   * 添加课题讨论评论
   */
  static async addProjectDiscussionComment(
    projectId: string,
    userId: string,
    content: string,
    parentCommentId: string | null = null,
    imageUrls: string[] = [],
    videoUrls: string[] = [],
    questionIndex?: number
  ): Promise<string> {
    const now = new Date();
    const commentId = generateId();

    await projectCommentsCollection().insertOne({
      id: commentId,
      project_id: projectId,
      user_id: userId,
      parent_comment_id: parentCommentId,
      ...(parentCommentId === null && questionIndex !== undefined ? { question_index: questionIndex } : {}),
      content,
      referenced_project_ids: await this.deriveTopicReferenceIds(content),
      image_urls: normalizeImageUrls(imageUrls),
      video_urls: normalizeVideoUrls(videoUrls),
      is_deleted: false,
      created_at: now,
      updated_at: now,
    });
    await this.touchProjectActivity(projectId, now);

    logger.info(`Project discussion comment added: ${commentId} in project ${projectId}`);
    return commentId;
  }

  /**
   * Update a project discussion comment's text (author-only, attachments unchanged)
   * 更新课题讨论评论文字（仅作者本人，附件保持不变）
   */
  static async updateProjectDiscussionComment(
    commentId: string,
    userId: string,
    content: string
  ): Promise<boolean> {
    const comment = await this.getProjectDiscussionCommentById(commentId);
    if (!comment || comment.is_deleted) {
      return false;
    }

    const result = await projectCommentsCollection().updateOne(
      { id: commentId, user_id: userId, is_deleted: { $ne: true } },
      {
        $set: {
          content,
          referenced_project_ids: await this.deriveTopicReferenceIds(content),
          updated_at: new Date(),
        },
      }
    );

    if (result.matchedCount > 0) {
      await this.touchProjectActivity(comment.project_id);
    }

    logger.info(`Project discussion comment updated: ${commentId}`);
    return result.matchedCount > 0;
  }

  private static async pruneDeletedProjectDiscussionAncestor(commentId: string | null): Promise<void> {
    if (!commentId) {
      return;
    }

    const comment = await this.getProjectDiscussionCommentById(commentId);
    if (!comment?.is_deleted) {
      return;
    }

    const childCount = await projectCommentsCollection().countDocuments({ parent_comment_id: commentId });
    if (childCount > 0) {
      return;
    }

    await projectCommentsCollection().deleteOne({ id: commentId });
    await this.pruneDeletedProjectDiscussionAncestor(comment.parent_comment_id ?? null);
  }

  /**
   * Delete project discussion comment
   * 删除课题讨论评论
   */
  static async deleteProjectDiscussionComment(commentId: string): Promise<boolean> {
    const comment = await this.getProjectDiscussionCommentById(commentId);
    if (!comment) {
      return false;
    }

    const childCount = await projectCommentsCollection().countDocuments({ parent_comment_id: commentId });

    if (childCount > 0) {
      const result = await projectCommentsCollection().updateOne(
        { id: commentId },
        {
          $set: {
            is_deleted: true,
            content: '',
            referenced_project_ids: [],
            image_urls: [],
            video_urls: [],
            updated_at: new Date(),
          },
        }
      );
      if (result.matchedCount > 0) await this.touchProjectActivity(comment.project_id);
      logger.info(`Project discussion comment soft deleted: ${commentId}`);
      return result.matchedCount > 0;
    }

    const result = await projectCommentsCollection().deleteOne({ id: commentId });
    if (result.deletedCount === 0) {
      return false;
    }

    await this.pruneDeletedProjectDiscussionAncestor(comment.parent_comment_id ?? null);
    await this.touchProjectActivity(comment.project_id);
    logger.info(`Project discussion comment deleted: ${commentId}`);
    return true;
  }

  /**
   * Log activity
   * 记录活动
   */
  static async logActivity(
    projectId: string,
    userId: string,
    action: string,
    targetType: string,
    targetId: string,
    changes?: unknown
  ): Promise<string> {
    const activityId = generateId();

    await activityLogCollection().insertOne({
      id: activityId,
      project_id: projectId,
      user_id: userId,
      action,
      target_type: targetType,
      target_id: targetId,
      changes: clampActivityChanges(changes),
      created_at: new Date(),
    });
    await this.touchProjectActivity(projectId);

    return activityId;
  }

  /**
   * Get project activity
   * 获取项目活动日志
   */
  static async getProjectActivity(projectId: string, limit: number = 50) {
    const safeLimit = Math.max(1, Math.floor(limit));
    const activities = normalizeDocuments<{
      id: string;
      project_id: string;
      user_id: string;
      action: string;
      target_type: string;
      target_id: string;
      changes: unknown;
      created_at: Date;
    }>(
      await activityLogCollection()
        .find({ project_id: projectId })
        .sort({ created_at: -1 })
        .limit(safeLimit)
        .toArray()
    );
    const userMap = await getUserIdentityMap(activities.map((activity) => activity.user_id));

    return activities.map((activity) => ({
      ...activity,
      username: userMap.get(activity.user_id)?.username || '',
      nickname: userMap.get(activity.user_id)?.nickname ?? null,
      real_name: userMap.get(activity.user_id)?.real_name ?? null,
      show_real_name_publicly: userMap.get(activity.user_id)?.show_real_name_publicly ?? false,
      avatar_url: userMap.get(activity.user_id)?.avatar_url || null,
    }));
  }

  /**
   * Get task board data
   * 获取任务看板数据
   */
  static async getTaskBoard(projectId: string) {
    const canvases = normalizeDocuments<{ id: string }>(
      await canvasesCollection().find({ project_id: projectId }).project({ _id: 0, id: 1 }).toArray()
    );
    const canvasIds = canvases.map((canvas) => canvas.id);

    if (canvasIds.length === 0) {
      return { columns: [] };
    }

    const nodes = normalizeDocuments<{ status?: string | null; id: string }>(
      await nodesCollection()
        .find({
          canvas_id: { $in: canvasIds },
          status: { $exists: true, $ne: null },
        })
        .project({ _id: 0, status: 1, id: 1 })
        .toArray()
    );

    const columns = new Map<string, string[]>();
    for (const node of nodes) {
      if (!node.status) {
        continue;
      }
      const list = columns.get(node.status) || [];
      list.push(node.id);
      columns.set(node.status, list);
    }

    return {
      columns: Array.from(columns.entries()).map(([status, nodeIds]) => ({
        status,
        nodes: nodeIds,
      })),
    };
  }
}
