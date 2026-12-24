// Story 6.22d — the register read (`listFraudRegister`, AC6 / AC7 / AC11), review findings:
//   · 6.22d-CR1-P3 — the "appeal allowed — awaiting the Super Admin" mark belongs to THIS ban's acts: ban A imposed → its appeal
//     allowed → A lifted → the membership restored → a new finding and ban B imposed ⇒ B is ⛔ marked by A's appeal; an allowed
//     appeal on B's own act marks B. COMMITTED, one transaction per act (as production: the mark ties an act to its ban by the
//     imposing transaction's instant, so a single rolled-back transaction could not tell A from B).
//   · 6.22d-CR1-P4 — every OPEN ban is listed whatever its age: one OLD standing ban behind 501 newer declined ones is still
//     listed (with its Lift); closed history is capped at FRAUD_REGISTER_CLOSED_BAN_LIMIT; every guilty finding awaiting referral
//     is listed (501 of them). Rolled back.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import {
  FRAUD_REGISTER_CLOSED_BAN_LIMIT,
  liftFraudBan,
  listFraudRegister,
  recordFraudBanImposed,
  referFraudBan,
} from '../../../src/fraud-register/index.js';
import { memberId as toMemberId, type MemberModerationAppealId, type ModerationActionId, type PariwarId } from '../../../src/ids/index.js';
import { decideMemberModerationAppeal, fileMemberModerationAppeal } from '../../../src/member/moderation/appeal-persist.js';
import { moderateMember } from '../../../src/member/moderation/write.js';
import { DATABASE_URL, getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope } from '../_helpers.js';
import { PA, SUPER, T1, T2, guiltyFinding, newBanId, newStepId, seedBanActors, seedMembership, suspendAndTerminate } from './_fixtures.js';

const step = (actorId: string) => ({ stepId: newStepId(), rationaleCiphertext: 'enc:v1:reasons', actorId, actorDisplay: 'Named Person' });

describe.skipIf(!hasDatabase)('6.22d-CR1-P3 — the appeal mark belongs to the ban\'s own acts (committed, one tx per act)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 3, ssl: false });
  });
  afterAll(async () => {
    await pool.end();
  });

  /** One committed transaction as `twt_app` in `p` (after an optional superuser seed). */
  async function inTx<T>(p: string, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await enterAppScope(c, p);
      const out = await fn(c);
      await c.query('COMMIT');
      return out;
    } catch (err) {
      await c.query('ROLLBACK');
      throw err;
    } finally {
      c.release();
    }
  }

  /** The member's latest `financial-fraud` termination act (the ban's own, in THIS test). */
  const latestTermination = (c: pg.PoolClient, memberId: string) =>
    c
      .query<{ id: string }>(
        "SELECT moderation_action_id AS id FROM member_moderation_actions WHERE member_id = $1 AND action = 'terminate' ORDER BY acted_at DESC, created_at DESC LIMIT 1",
        [memberId],
      )
      .then((r) => r.rows[0]!.id as ModerationActionId);

  async function allowAppealOn(p: PariwarId, memberId: string): Promise<void> {
    const appealId = await inTx(p, async (c) =>
      (
        await fileMemberModerationAppeal(c, {
          memberId: toMemberId(memberId), pariwarId: p, moderationActionId: await latestTermination(c, memberId),
          groundsCiphertext: 'enc:v1:grounds', filedVia: 'portal', actorId: memberId, now: new Date(),
        })
      ).appealId,
    );
    await inTx(p, (c) =>
      decideMemberModerationAppeal(c, {
        pariwarId: p, appealId: appealId as MemberModerationAppealId, outcome: 'allowed', reasonedOutcomeCiphertext: 'enc:v1:outcome',
        decidedByActorId: T2, decidedByDisplay: 'Trustee Two', now: new Date(),
      }),
    );
  }

  /** A new guilty finding on the member, referred; then imposed with the ban's acts in the imposing transaction (DL5 A). */
  async function banAndEnd(p: PariwarId, memberId: string): Promise<string> {
    const banId = newBanId();
    await inTx(p, async (c) => {
      const { findingId } = await guiltyFinding(c, p, memberId);
      await referFraudBan(c, { pariwarId: p, findingId, banId, openBansForSubject: async () => [], ...step(PA) });
    });
    await inTx(p, async (c) => {
      await recordFraudBanImposed(c, { pariwarId: p, banId, memberships: [{ memberId: toMemberId(memberId), pariwarId: p }], ...step(T1) });
      await suspendAndTerminate(c, p, memberId, T1);
    });
    return banId;
  }

  const markOf = (p: PariwarId, banId: string) =>
    inTx(p, async (c) => (await listFraudRegister(bindScopedDb(c), p)).bans.find((b) => b.banId === banId)?.appealAllowedAwaitingLift);

  it('ban A\'s allowed appeal marks A, ⛔ a later ban B on the same membership; B\'s own allowed appeal marks B', async () => {
    const p = randomUUID() as PariwarId;
    // As the superuser, committed: the membership and the ban's actors.
    const seeder = await pool.connect();
    let memberId: string;
    try {
      await seeder.query('BEGIN');
      memberId = await seedMembership(bindScopedDb(seeder), p, `blind-${randomUUID()}`);
      await seedBanActors(bindScopedDb(seeder), p);
      await seeder.query('COMMIT');
    } finally {
      seeder.release();
    }

    const a = await banAndEnd(p, memberId);
    expect(await markOf(p, a)).toBe(false);
    await allowAppealOn(p, memberId);
    expect(await markOf(p, a)).toBe(true);

    // The Super Admin lifts A; a trustee restores (the allowed appeal carried out).
    await inTx(p, (c) => liftFraudBan(c, { pariwarId: p, banId: a as never, ...step(SUPER) }));
    await inTx(p, (c) =>
      moderateMember(c, {
        memberId: toMemberId(memberId), pariwarId: p, action: 'restore', reasonCode: 'trustee-discretion',
        decisionNoteCiphertext: 'enc:v1:restore', actorId: T2, actorDisplay: 'Trustee Two', now: new Date(),
      }),
    );

    // A new finding and ban B, imposed: ⛔ A's appeal marks it.
    const b = await banAndEnd(p, memberId);
    expect(await markOf(p, b)).toBe(false);
    // B's own act, appealed and allowed ⇒ B is marked.
    await allowAppealOn(p, memberId);
    expect(await markOf(p, b)).toBe(true);
  });
});

describe.skipIf(!hasDatabase)('6.22d-CR1-P4 — every OPEN record is reachable past the closed-history cap (rolled back)', { timeout: 60000 }, () => {
  setupLiveDb();

  it(`an OLD standing ban behind ${FRAUD_REGISTER_CLOSED_BAN_LIMIT + 1} newer declined bans is listed; history is capped; 501 awaiting referrals are all listed`, async () => {
    const { client } = getTx();
    const p = randomUUID();
    const n = FRAUD_REGISTER_CLOSED_BAN_LIMIT + 1;
    // As the superuser: claims, guilty findings, bans and their steps in bulk. The STANDING ban first (the oldest `created_at`).
    await client.query("SET LOCAL app.claim_state_writer = 'on'");
    await client.query(
      `CREATE TEMP TABLE seeded ON COMMIT DROP AS
         SELECT i, gen_random_uuid() AS cid, gen_random_uuid() AS fid, gen_random_uuid() AS bid
           FROM generate_series(0, $1::int * 2) i`,
      [n],
    );
    await client.query(
      `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         SELECT cid, $1::uuid, gen_random_uuid(), ARRAY['helpline']::claim_intake_channel[], 'verifier_review', 1 FROM seeded`,
      [p],
    );
    await client.query("SET LOCAL app.claim_state_writer = 'off'");
    await client.query(
      `INSERT INTO claim_nominee_findings (finding_id, claim_case_id, pariwar_id, kind, recorded_by_actor_id, recorded_by_display)
         SELECT fid, cid, $1::uuid, 'member_found_guilty', $2::uuid, 'District Admin' FROM seeded`,
      [p, randomUUID()],
    );
    const ban = (where: string) =>
      client.query(
        `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
           SELECT bid, $1::uuid, 'member', gen_random_uuid(), 'blind-' || bid, fid, cid FROM seeded WHERE ${where} ORDER BY i`,
        [p],
      );
    const steps = (kind: string, where: string) =>
      client.query(
        `INSERT INTO fraud_register_ban_steps (step_id, ban_id, pariwar_id, step, rationale_ciphertext, actor_id, actor_display)
           SELECT gen_random_uuid(), bid, $1::uuid, $2, 'enc:v1:reasons', $3, 'Named Person' FROM seeded WHERE ${where}`,
        [p, kind, randomUUID()],
      );
    await ban('i = 0'); // the standing one — oldest
    await ban(`i BETWEEN 1 AND ${n}`); // n declined, newer
    await steps('referred', `i BETWEEN 0 AND ${n}`);
    await steps('imposed', 'i = 0');
    await steps('imposition_declined', `i BETWEEN 1 AND ${n}`);
    // i in (n, 2n]: guilty findings with NO ban — awaiting referral.

    const { rows: ids } = await client.query<{ i: number; bid: string; fid: string }>('SELECT i, bid, fid FROM seeded ORDER BY i');
    await enterAppScope(client, p);
    const view = await listFraudRegister(bindScopedDb(client), p);
    const standing = ids[0]!.bid;
    const oldestDeclined = ids[1]!.bid;

    expect(view.bans.find((b) => b.banId === standing)?.status).toBe('imposed');
    expect(view.bans.filter((b) => b.status === 'declined')).toHaveLength(FRAUD_REGISTER_CLOSED_BAN_LIMIT);
    expect(view.bans.some((b) => b.banId === oldestDeclined)).toBe(false); // the cap drops the OLDEST history
    expect(view.bans).toHaveLength(FRAUD_REGISTER_CLOSED_BAN_LIMIT + 1);
    // Newest first, the standing ban last (it is the oldest).
    expect(view.bans.at(-1)?.banId).toBe(standing);
    expect(view.awaitingReferral).toHaveLength(n);
  });
});
