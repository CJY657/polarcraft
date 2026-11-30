import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../utils/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { getCollection } from '../database/connection.js';
import { ResearchModel } from '../models/research.model.js';
import { startMemoryDatabase, type MemoryDatabase } from '../test/memory-database.js';
import { ProjectAccessService } from './project-access.service.js';
import { TopicViewService, type TopicView } from './topic-view.service.js';

const OWNER = 'owner-1';
const MEMBER = 'member-1';
const NOMINEE = 'nominee-1';
const FORMER = 'former-1';
const OUTSIDER = 'outsider-1';
const ADMIN = 'admin-1';

const asOwner = { userId: OWNER, role: 'user' } as const;
const asMember = { userId: MEMBER, role: 'user' } as const;
const asNominee = { userId: NOMINEE, role: 'user' } as const;
const asOutsider = { userId: OUTSIDER, role: 'user' } as const;
const asAdmin = { userId: ADMIN, role: 'admin' } as const;
const anonymous = { role: 'user' } as const;

const DAY_MS = 24 * 60 * 60 * 1000;

let database: MemoryDatabase;
let world: Awaited<ReturnType<typeof seedWorld>>;

async function createTopic(
  ownerId: string,
  name: string,
  visibility: 'public' | 'private',
  description: string | null = null
): Promise<string> {
  const projectId = await ResearchModel.createProject(
    { name_zh: name, description_zh: description, is_public: visibility === 'public' },
    ownerId
  );
  await ProjectAccessService.initializeProjectSettings(projectId, { visibility });
  return projectId;
}

async function issueNumberOf(projectId: string): Promise<number> {
  const project = await getCollection('research_projects').findOne({ id: projectId });
  return project!.issue_number as number;
}

function setStoredFields(projectId: string, fields: Record<string, unknown>) {
  return getCollection('research_projects').updateOne({ id: projectId }, { $set: fields });
}

function pendingTransfer(expiresAt: Date) {
  return {
    id: 'transfer-1',
    outgoing_owner_user_id: OWNER,
    nominee_user_id: NOMINEE,
    initiated_by_user_id: OWNER,
    invitation_notification_id: 'notification-1',
    created_at: new Date(),
    expires_at: expiresAt,
  };
}

/**
 * Two topics owned by an outsider serve as reference targets: `secret` is
 * private, `open` is public. The owner runs a private `lab` (member, nominee,
 * one former member, a pending leadership transfer) and a public `showcase`;
 * both reference the two targets by issue number.
 */
async function seedWorld() {
  await getCollection('users').insertMany(
    [OWNER, MEMBER, NOMINEE, FORMER, OUTSIDER, ADMIN].map((id) => ({
      id,
      username: id.replace(/-1$/, ''),
      nickname: null,
      real_name: null,
      show_real_name_publicly: false,
      avatar_url: null,
    }))
  );

  const secret = await createTopic(OUTSIDER, '私有引用目标', 'private');
  const open = await createTopic(OUTSIDER, '公开引用目标', 'public');
  const references = `参考 #${await issueNumberOf(secret)} 与 #${await issueNumberOf(open)}`;

  const lab = await createTopic(OWNER, '偏振实验室', 'private', references);
  await ResearchModel.addProjectMember(lab, MEMBER);
  await ResearchModel.addProjectMember(lab, NOMINEE);
  await ResearchModel.addProjectMember(lab, FORMER);
  await ResearchModel.removeProjectMember(lab, FORMER);
  await setStoredFields(lab, {
    pending_leadership_transfer: pendingTransfer(new Date(Date.now() + 7 * DAY_MS)),
    internal_note: 'stored only',
  });

  const showcase = await createTopic(OWNER, '偏振展示', 'public', references);
  await ResearchModel.addProjectMember(showcase, MEMBER);
  await setStoredFields(showcase, { internal_note: 'stored only' });

  return { secret, open, lab, showcase };
}

function referencedIds(view: TopicView): string[] {
  return (view.references as Array<{ project_id: string }>).map((reference) => reference.project_id);
}

function expectOk(result: Awaited<ReturnType<typeof TopicViewService.getDetail>>): TopicView {
  if (!result.ok) {
    throw new Error(`expected a view, got denial ${result.denial}`);
  }
  return result.view;
}

/** Stored-only fields must never survive any shape. */
function expectNoStoredOnlyFields(view: TopicView) {
  expect(view).not.toHaveProperty('referenced_project_ids');
  expect(view).not.toHaveProperty('internal_note');
  expect(view).not.toHaveProperty('default_canvas_id');
  expect(view).not.toHaveProperty('_id');
  expect(JSON.stringify(view)).not.toContain('invitation_notification_id');
}

beforeAll(async () => {
  database = await startMemoryDatabase();
}, 120_000);

afterAll(async () => {
  await database?.stop();
});

beforeEach(async () => {
  await database.clear();
  world = await seedWorld();
});

describe('TopicViewService.getDetail', () => {
  it('reports a missing topic as not found', async () => {
    await expect(TopicViewService.getDetail('missing', asOwner)).resolves.toEqual({
      ok: false,
      denial: 'not_found',
    });
  });

  it('forbids a signed-in non-member from reading a private topic', async () => {
    await expect(TopicViewService.getDetail(world.lab, asOutsider)).resolves.toEqual({
      ok: false,
      denial: 'forbidden',
    });
  });

  it('lets a non-member read a public topic and see their own pending application', async () => {
    await getCollection('research_project_applications').insertOne({
      id: 'application-1',
      project_id: world.showcase,
      user_id: OUTSIDER,
      status: 'pending',
    });

    const view = expectOk(await TopicViewService.getDetail(world.showcase, asOutsider));

    expect(view.has_pending_application).toBe(true);
    expect(view).not.toHaveProperty('former_members');
    expectNoStoredOnlyFields(view);
  });

  it('gives a member the topic without management or transfer state', async () => {
    const view = expectOk(await TopicViewService.getDetail(world.lab, asMember));

    expect(view).toMatchObject({ id: world.lab, owner_user_id: OWNER, visibility: 'private' });
    expect((view.members as Array<{ user_id: string }>).map((member) => member.user_id).sort())
      .toEqual([MEMBER, NOMINEE, OWNER].sort());
    expect(view).not.toHaveProperty('former_members');
    expect(view).not.toHaveProperty('pending_leadership_transfer');
    expect(referencedIds(view)).toEqual([world.open]);
    expectNoStoredOnlyFields(view);
  });

  it('lets the nominee answer the transfer but not manage it', async () => {
    const view = expectOk(await TopicViewService.getDetail(world.lab, asNominee));

    expect(view.pending_leadership_transfer).toMatchObject({
      id: 'transfer-1',
      can_accept: true,
      can_decline: true,
      can_cancel: false,
      can_replace: false,
    });
  });

  it('hides a transfer from a nominee who is no longer a member of a public topic', async () => {
    await setStoredFields(world.showcase, {
      pending_leadership_transfer: pendingTransfer(new Date(Date.now() + 7 * DAY_MS)),
    });

    const view = expectOk(await TopicViewService.getDetail(world.showcase, asNominee));

    expect(view).not.toHaveProperty('pending_leadership_transfer');
  });

  it('gives the owner former members and control of the transfer', async () => {
    const view = expectOk(await TopicViewService.getDetail(world.lab, asOwner));

    expect((view.former_members as Array<{ user_id: string }>).map((member) => member.user_id))
      .toEqual([FORMER]);
    expect(view.pending_leadership_transfer).toMatchObject({
      can_accept: false,
      can_cancel: true,
      can_replace: true,
    });
    expect(referencedIds(view)).toEqual([world.open]);
    expectNoStoredOnlyFields(view);
  });

  it('gives an admin without membership the management view and every reference', async () => {
    const view = expectOk(await TopicViewService.getDetail(world.lab, asAdmin));

    expect(view).toHaveProperty('former_members');
    expect(view.pending_leadership_transfer).toMatchObject({ can_accept: false, can_cancel: true });
    expect(referencedIds(view).sort()).toEqual([world.secret, world.open].sort());
    expectNoStoredOnlyFields(view);
  });

  it('clears an expired transfer instead of showing it', async () => {
    await setStoredFields(world.lab, {
      pending_leadership_transfer: pendingTransfer(new Date(Date.now() - DAY_MS)),
    });

    const view = expectOk(await TopicViewService.getDetail(world.lab, asOwner));

    expect(view).not.toHaveProperty('pending_leadership_transfer');
    const stored = await getCollection('research_projects').findOne({ id: world.lab });
    expect(stored).not.toHaveProperty('pending_leadership_transfer');
  });

  it('resolves a legacy owner from the single owner-role membership', async () => {
    await getCollection('research_projects').updateOne(
      { id: world.lab },
      { $unset: { owner_user_id: '' } }
    );

    const view = expectOk(await TopicViewService.getDetail(world.lab, asOwner));

    expect(view.owner_user_id).toBe(OWNER);
    expect(view).toHaveProperty('former_members');
  });
});

describe('TopicViewService.getPublicDetail', () => {
  it('reports a private topic as not found, even to its members', async () => {
    await expect(TopicViewService.getPublicDetail(world.lab, anonymous)).resolves.toEqual({
      ok: false,
      denial: 'not_found',
    });
    await expect(TopicViewService.getPublicDetail(world.lab, asMember)).resolves.toEqual({
      ok: false,
      denial: 'not_found',
    });
  });

  it('shows an anonymous viewer the public topic and only public references', async () => {
    const result = await TopicViewService.getPublicDetail(world.showcase, anonymous);
    const view = expectOk(result);

    expect(view).toMatchObject({
      id: world.showcase,
      visibility: 'public',
      is_member: false,
      owner_username: 'owner',
      is_public: true,
    });
    expect(referencedIds(view)).toEqual([world.open]);
    expect(view).not.toHaveProperty('owner_user_id');
    expect(view).not.toHaveProperty('pending_leadership_transfer');
    expectNoStoredOnlyFields(view);
  });

  it('marks membership for a signed-in member', async () => {
    const view = expectOk(await TopicViewService.getPublicDetail(world.showcase, asMember));

    expect(view.is_member).toBe(true);
  });
});

describe('TopicViewService.listMyProjects', () => {
  it('gives each viewer cards for their own topics with their role and no references', async () => {
    const ownerCards = await TopicViewService.listMyProjects(asOwner);
    const memberCards = await TopicViewService.listMyProjects(asMember);

    expect(ownerCards.map((card) => [card.id, card.current_user_role]).sort())
      .toEqual([[world.lab, 'owner'], [world.showcase, 'owner']].sort());
    expect(memberCards.map((card) => [card.id, card.current_user_role]).sort())
      .toEqual([[world.lab, 'member'], [world.showcase, 'member']].sort());
    for (const card of [...ownerCards, ...memberCards]) {
      expect(card).not.toHaveProperty('references');
      expect(card).not.toHaveProperty('members');
      expectNoStoredOnlyFields(card);
    }
  });

  it('keeps a former member out of the topic list', async () => {
    const cards = await TopicViewService.listMyProjects({ userId: FORMER, role: 'user' });

    expect(cards).toEqual([]);
  });

  it('gives an admin every topic, with no role where they are not a member', async () => {
    const cards = await TopicViewService.listMyProjects(asAdmin);

    expect(cards.map((card) => card.id).sort())
      .toEqual([world.secret, world.open, world.lab, world.showcase].sort());
    expect(cards.every((card) => card.current_user_role === null)).toBe(true);
  });

  it('recognizes a legacy owner without a stored owner id', async () => {
    await getCollection('research_projects').updateOne(
      { id: world.lab },
      { $unset: { owner_user_id: '' } }
    );

    const cards = await TopicViewService.listMyProjects(asOwner);

    expect(cards.find((card) => card.id === world.lab)).toMatchObject({
      owner_user_id: OWNER,
      current_user_role: 'owner',
    });
  });
});

describe('TopicViewService.listPublicProjects', () => {
  it('lists only public topics as cards without references and includes card counts', async () => {
    await getCollection('research_project_evidence').insertMany([
      { id: 'ev-1', project_id: world.showcase, created_at: new Date() },
      { id: 'ev-2', project_id: world.showcase, created_at: new Date() },
    ]);
    await getCollection('research_project_comments').insertMany([
      { id: 'cm-1', project_id: world.showcase, is_deleted: false, created_at: new Date() },
      { id: 'cm-2', project_id: world.showcase, is_deleted: true, created_at: new Date() },
    ]);

    const cards = await TopicViewService.listPublicProjects({}, anonymous);

    expect(cards.map((card) => card.id).sort()).toEqual([world.open, world.showcase].sort());
    for (const card of cards) {
      expect(card).not.toHaveProperty('references');
      expect(card).not.toHaveProperty('owner_user_id');
      expect(card).not.toHaveProperty('is_public');
      expectNoStoredOnlyFields(card);
    }
    expect(cards.find((card) => card.id === world.showcase)).toMatchObject({
      owner_username: 'owner',
      member_count: 2,
      evidence_count: 2,
      discussion_count: 1,
      is_member: false,
    });
    expect(cards.find((card) => card.id === world.open)).toMatchObject({
      evidence_count: 0,
      discussion_count: 0,
    });
  });
});
