import { compareRole } from '../database/mongo.util.js';

export interface MembershipLifecycleLike {
  active?: boolean | null;
  removed_at?: Date | string | null;
}

export type NormalizedProjectRole = 'owner' | 'member';

export interface ProjectOwnerState {
  ownerUserId: string | null;
  valid: boolean;
  source: 'project' | 'legacy' | 'invalid';
}

type Query = Record<string, unknown>;

export function getStoredProjectOwnerId(project: { owner_user_id?: unknown }): string | null {
  return typeof project.owner_user_id === 'string' && project.owner_user_id
    ? project.owner_user_id
    : null;
}

/**
 * Resolve the owner (组长) of many topics at once. A stored `owner_user_id`
 * wins; legacy topics predate it and fall back to their single active member
 * whose stored role is 'owner'. None or several such members leave the owner
 * unknown and the state invalid. `activeMemberships` must hold active rows
 * only; rows of other topics and non-owner rows are ignored.
 * 批量解析组长：优先 owner_user_id；旧课题回退到唯一的 owner 角色有效成员，否则视为无效。
 */
export function resolveProjectOwnerStates(
  projects: Array<{ id: string; owner_user_id?: unknown }>,
  activeMemberships: Array<{ project_id: string; user_id: string; role?: unknown }>
): Map<string, ProjectOwnerState> {
  const legacyOwnerIds = new Map<string, Set<string>>();
  for (const membership of activeMemberships) {
    if (membership.role !== 'owner' || !membership.user_id) {
      continue;
    }
    const ownerIds = legacyOwnerIds.get(membership.project_id) ?? new Set<string>();
    ownerIds.add(membership.user_id);
    legacyOwnerIds.set(membership.project_id, ownerIds);
  }

  return new Map(projects.map((project): [string, ProjectOwnerState] => {
    const storedOwnerId = getStoredProjectOwnerId(project);
    if (storedOwnerId) {
      return [project.id, { ownerUserId: storedOwnerId, valid: true, source: 'project' }];
    }

    const legacyOwners = [...(legacyOwnerIds.get(project.id) ?? [])];
    return [
      project.id,
      legacyOwners.length === 1
        ? { ownerUserId: legacyOwners[0], valid: true, source: 'legacy' }
        : { ownerUserId: null, valid: false, source: 'invalid' },
    ];
  }));
}

/**
 * Order members by role priority, then by earliest join time.
 * 成员排序：先按角色优先级，再按加入时间升序
 */
export function compareMembersByRoleThenJoinedAt(
  a: { role: string; joined_at: Date | string },
  b: { role: string; joined_at: Date | string }
): number {
  const roleCompare = compareRole(a.role, b.role);
  if (roleCompare !== 0) {
    return roleCompare;
  }

  return new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime();
}

export function isMembershipActive(member?: MembershipLifecycleLike | null): boolean {
  return member?.active !== false;
}

export function normalizeProjectRole(role?: string | null): NormalizedProjectRole | null {
  switch (role) {
    case 'owner':
      return 'owner';
    case 'member':
    case 'admin':
    case 'editor':
    case 'viewer':
      return 'member';
    default:
      return null;
  }
}

export function buildActiveMembershipFilter(filter: Query = {}): Query {
  const activeClause = {
    $or: [{ active: true }, { active: { $exists: false } }],
  };

  if ('$or' in filter || '$and' in filter) {
    return {
      $and: [filter, activeClause],
    };
  }

  return {
    ...filter,
    ...activeClause,
  };
}

export function buildInactiveMembershipFilter(filter: Query = {}): Query {
  if ('$or' in filter || '$and' in filter) {
    return {
      $and: [filter, { active: false }],
    };
  }

  return {
    ...filter,
    active: false,
  };
}
