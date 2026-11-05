import { describe, expect, it } from 'vitest';
import {
  buildActiveMembershipFilter,
  buildInactiveMembershipFilter,
  compareMembersByRoleThenJoinedAt,
  isMembershipActive,
  resolveProjectOwnerStates,
} from './research-membership.util.js';

describe('research-membership.util', () => {
  it('treats legacy rows without an active flag as active memberships', () => {
    expect(isMembershipActive(undefined)).toBe(true);
    expect(isMembershipActive({})).toBe(true);
    expect(isMembershipActive({ active: true })).toBe(true);
    expect(isMembershipActive({ active: false })).toBe(false);
  });

  it('builds active membership filters that keep legacy rows visible', () => {
    expect(buildActiveMembershipFilter({ project_id: 'project-1' })).toEqual({
      project_id: 'project-1',
      $or: [{ active: true }, { active: { $exists: false } }],
    });
  });

  it('builds inactive membership filters for former-member lookups', () => {
    expect(buildInactiveMembershipFilter({ project_id: 'project-1' })).toEqual({
      project_id: 'project-1',
      active: false,
    });
  });

  it('orders members by role priority, then by earliest join time', () => {
    const owner = { role: 'owner', joined_at: '2026-02-01T00:00:00.000Z' };
    const earlyMember = { role: 'member', joined_at: '2026-01-01T00:00:00.000Z' };
    const lateMember = { role: 'member', joined_at: '2026-03-01T00:00:00.000Z' };

    const sorted = [lateMember, earlyMember, owner].sort(compareMembersByRoleThenJoinedAt);

    expect(sorted).toEqual([owner, earlyMember, lateMember]);
  });
});

describe('resolveProjectOwnerStates', () => {
  it('prefers the stored owner over membership roles', () => {
    const states = resolveProjectOwnerStates(
      [{ id: 'project-1', owner_user_id: 'owner-2' }],
      [{ project_id: 'project-1', user_id: 'owner-1', role: 'owner' }]
    );

    expect(states.get('project-1')).toEqual({ ownerUserId: 'owner-2', valid: true, source: 'project' });
  });

  it('falls back to the single owner-role membership of a legacy topic', () => {
    const states = resolveProjectOwnerStates(
      [{ id: 'project-1' }, { id: 'project-2', owner_user_id: '' }],
      [
        { project_id: 'project-1', user_id: 'owner-1', role: 'owner' },
        { project_id: 'project-1', user_id: 'owner-1', role: 'owner' },
        { project_id: 'project-1', user_id: 'member-1', role: 'member' },
        { project_id: 'project-2', user_id: 'owner-2', role: 'owner' },
      ]
    );

    expect(states.get('project-1')).toEqual({ ownerUserId: 'owner-1', valid: true, source: 'legacy' });
    expect(states.get('project-2')).toEqual({ ownerUserId: 'owner-2', valid: true, source: 'legacy' });
  });

  it('leaves a legacy topic with no or several owner memberships without an owner', () => {
    const states = resolveProjectOwnerStates(
      [{ id: 'none' }, { id: 'several' }],
      [
        { project_id: 'several', user_id: 'owner-1', role: 'owner' },
        { project_id: 'several', user_id: 'owner-2', role: 'owner' },
      ]
    );

    expect(states.get('none')).toEqual({ ownerUserId: null, valid: false, source: 'invalid' });
    expect(states.get('several')).toEqual({ ownerUserId: null, valid: false, source: 'invalid' });
  });
});
