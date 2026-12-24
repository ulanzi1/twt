// Story 6.22d (Task 3; AC3, AC5, AC6, AC7 and AC4's register half) — the ban writers, the leaf and the register read, live, as
// `twt_app`. The cross-Pariwar orchestration (hops, terminations, notices) is the API's (DL15 A) and is tested there; here the
// person also holds a membership in Pariwar B so the keys, the leaf and the read are exercised across two Pariwars.
//
// Named legs (TR9 — filter by FILE, ⛔ by `-t`): `PQ1 — a trustee may decline; the Pariwar Admin may not`,
// `PQ3 — a lift ends the ban only`.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { describe, expect, it } from 'vitest';

import { setPariwarScope } from '../../../src/db.js';
import {
  FraudBanRefusedError,
  declineFraudBan,
  fraudBanSubjectLockKey,
  liftFraudBan,
  listFraudRegister,
  readImposedBanForMember,
  readOpenFraudBansForSubject,
  readStandingBanForMember,
  recordFraudBanImposed,
  referFraudBan,
  type OpenFraudBansForSubjectReader,
} from '../../../src/fraud-register/index.js';
import { claimNomineeFindingId as toFindingId, memberId as toMemberId, type PariwarId } from '../../../src/ids/index.js';
import { ModerationRestoreRefusedBanStandsError } from '../../../src/member/moderation/errors.js';
import { moderateMember } from '../../../src/member/moderation/write.js';
import { DATABASE_URL, getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope } from '../_helpers.js';
import {
  DA,
  OPERATOR,
  PA,
  SUPER,
  T1,
  T2,
  guiltyFinding,
  newBanId,
  newStepId,
  seedBanActors,
  seedMembership,
  suspendAndTerminate,
  type Client,
} from './_fixtures.js';

const PID = PARIWAR_A as PariwarId;
const PID_B = PARIWAR_B as PariwarId;
const NO_OPEN_BANS: OpenFraudBansForSubjectReader = async () => [];

async function refusal(client: Client, attempt: () => Promise<unknown>): Promise<FraudBanRefusedError> {
  await client.query('SAVEPOINT leg');
  const err = await attempt().then(
    () => undefined,
    (e: unknown) => e,
  );
  await client.query('ROLLBACK TO SAVEPOINT leg');
  if (!(err instanceof FraudBanRefusedError)) throw new Error(`expected a FraudBanRefusedError, got ${String(err)}`);
  return err;
}

const step = (actorId: string, display = 'Named Person') => ({
  stepId: newStepId(),
  rationaleCiphertext: 'enc:v1:reasons',
  actorId,
  actorDisplay: display,
});

/** A person with memberships in A and B; a guilty finding in A. In A's app scope on return. */
async function setup() {
  const { tx, client } = getTx();
  const blind = `blind-${randomUUID()}`;
  const memberA = await seedMembership(tx, PARIWAR_A, blind);
  const memberB = await seedMembership(tx, PARIWAR_B, blind);
  await seedBanActors(tx, PARIWAR_A);
  await enterAppScope(client, PARIWAR_A);
  const { cid, findingId } = await guiltyFinding(client, PARIWAR_A, memberA);
  return { tx, client, blind, memberA, memberB, cid, findingId };
}

async function refer(client: Client, findingId: ReturnType<typeof toFindingId>, over: Partial<Parameters<typeof referFraudBan>[1]> = {}) {
  return referFraudBan(client, { pariwarId: PID, findingId, banId: newBanId(), openBansForSubject: NO_OPEN_BANS, ...step(PA), ...over });
}

async function impose(client: Client, banId: string, memberships: { memberId: string; pariwarId: string }[], actorId = T1) {
  return recordFraudBanImposed(client, {
    pariwarId: PID,
    banId: banId as never,
    memberships: memberships.map((m) => ({ memberId: toMemberId(m.memberId), pariwarId: m.pariwarId as PariwarId })),
    ...step(actorId),
  });
}

describe.skipIf(!hasDatabase)('Story 6.22d — the ban writers, the leaf and the register read (live, twt_app)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('AC3 — refer', () => {
    it('the Pariwar Admin refers a guilty finding: the ban row + `referred`, the person key; a same-id retry replays', async () => {
      const { client, findingId, memberA, blind, cid } = await setup();
      const banId = newBanId();
      const s = step(PA);
      const out = await referFraudBan(client, { pariwarId: PID, findingId, banId, openBansForSubject: NO_OPEN_BANS, ...s });
      expect(out).toMatchObject({ banId, subjectMemberId: memberA, subjectMobileBlindIndex: blind, claimCaseId: cid, replayed: false });
      const again = await referFraudBan(client, { pariwarId: PID, findingId, banId, openBansForSubject: NO_OPEN_BANS, ...s });
      expect(again).toMatchObject({ banId, stepId: s.stepId, replayed: true });
      const { rows } = await client.query<{ step: string; actor_id: string }>('SELECT step, actor_id FROM fraud_register_ban_steps WHERE ban_id = $1', [banId]);
      expect(rows).toEqual([{ step: 'referred', actor_id: PA }]);
    });

    it('refusals: an unknown / innocent finding ⇒ finding_not_found; a second referral ⇒ already_referred; an open ban elsewhere ⇒ subject_has_open_ban', async () => {
      const { client, findingId } = await setup();
      expect((await refusal(client, () => refer(client, toFindingId(randomUUID())))).reason).toBe('finding_not_found');
      // N1 — the port is read AFTER the lock, and any open ban of the person refuses.
      const open = await refusal(client, () => refer(client, findingId, { openBansForSubject: async () => ['some-ban'] }));
      expect(open.reason).toBe('subject_has_open_ban');
      await refer(client, findingId);
      expect((await refusal(client, () => refer(client, findingId))).reason).toBe('already_referred');
    });

    it('⭐ CR2-P16 / T2 — N1 through the REAL reader: a person with an open ban in A cannot be referred again in B; a DECLINED ban does not block', async () => {
      const { tx, client, findingId, memberB, blind } = await setup();
      const { banId } = await refer(client, findingId); // the open ban, in A
      // A guilty finding on the SAME person in B, referred by B's Pariwar Admin — the port is the production SQL (BYPASSRLS: the test's own
      // superuser role, then back into B's scope), ⛔ a stub.
      await client.query('RESET ROLE');
      const { seedGrant } = await import('../disaster-window/_fixtures.js');
      await seedGrant(tx, PARIWAR_B, PA, 'pariwar_admin');
      await seedGrant(tx, PARIWAR_B, T1, 'trustee_panel');
      await enterAppScope(client, PARIWAR_B);
      const second = await guiltyFinding(client, PARIWAR_B, memberB);
      const { bindScopedDb } = await import('../../../src/db.js');
      const realReader: OpenFraudBansForSubjectReader = async (b) => {
        await client.query('RESET ROLE');
        try {
          return await readOpenFraudBansForSubject(bindScopedDb(client), b);
        } finally {
          await enterAppScope(client, PARIWAR_B);
        }
      };
      expect(await realReader(blind)).toEqual([banId]);
      const blocked = await refusal(client, () =>
        referFraudBan(client, { pariwarId: PID_B, findingId: second.findingId, banId: newBanId(), openBansForSubject: realReader, ...step(PA) }),
      );
      expect(blocked.reason).toBe('subject_has_open_ban');
      // A's trustee DECLINES the ban: it is no longer open, and B's referral goes through.
      await client.query('RESET ROLE');
      await enterAppScope(client, PARIWAR_A);
      await declineFraudBan(client, { pariwarId: PID, banId, ...step(T1) });
      await enterAppScope(client, PARIWAR_B);
      expect(await realReader(blind)).toEqual([]);
      const ok = await referFraudBan(client, { pariwarId: PID_B, findingId: second.findingId, banId: newBanId(), openBansForSubject: realReader, ...step(PA) });
      expect(ok.replayed).toBe(false);
    });

    it('⭐ CR3-P8 — N1 through the REAL reader: a LIFTED ban does not block either (the predicate\'s `lifted` arm)', async () => {
      const { client, findingId, blind, tx } = await setup();
      const { banId } = await refer(client, findingId);
      await impose(client, banId, [{ memberId: (await client.query<{ subject_member_id: string }>('SELECT subject_member_id FROM fraud_register_bans WHERE ban_id = $1', [banId])).rows[0]!.subject_member_id, pariwarId: PARIWAR_A }]);
      void tx;
      const { bindScopedDb } = await import('../../../src/db.js');
      const reader = async () => {
        await client.query('RESET ROLE');
        try {
          return await readOpenFraudBansForSubject(bindScopedDb(client), blind);
        } finally {
          await enterAppScope(client, PARIWAR_A);
        }
      };
      expect(await reader()).toEqual([banId]); // imposed ⇒ still OPEN (a standing ban blocks a second referral)
      await liftFraudBan(client, { pariwarId: PID, banId, ...step(SUPER) });
      expect(await reader()).toEqual([]); // lifted ⇒ no longer open
    });

    it('DL4 — a trustee, the derived super_admin, the flagger and the finder may not refer (409 actor_excluded)', async () => {
      const { tx, client, findingId } = await setup();
      for (const [actor, role] of [
        [T1, 'not_pariwar_admin'],
        [SUPER, 'not_pariwar_admin'],
      ] as const) {
        const err = await refusal(client, () => refer(client, findingId, step(actor)));
        expect(err.reason, actor).toBe('actor_excluded');
        expect(err.roleInCase, actor).toBe(role);
      }
      // The flagger and the finder, each ALSO holding `pariwar_admin` here — the earlier part still excludes them.
      await client.query('RESET ROLE');
      const { seedGrant } = await import('../disaster-window/_fixtures.js');
      await seedGrant(tx, PARIWAR_A, OPERATOR, 'pariwar_admin');
      await seedGrant(tx, PARIWAR_A, DA, 'pariwar_admin');
      await client.query('SET LOCAL ROLE twt_app');
      expect((await refusal(client, () => refer(client, findingId, step(OPERATOR)))).roleInCase).toBe('flagger');
      expect((await refusal(client, () => refer(client, findingId, step(DA)))).roleInCase).toBe('finder');
    });

    it('another Pariwar cannot refer A\'s finding (finding_not_found — RLS)', async () => {
      const { client, findingId } = await setup();
      await setPariwarScope(client, PARIWAR_B);
      const err = await refusal(client, () => referFraudBan(client, { pariwarId: PID_B, findingId, banId: newBanId(), openBansForSubject: NO_OPEN_BANS, ...step(PA) }));
      expect(err.reason).toBe('finding_not_found');
    });

    it('TR4 — the writer holds the SUBJECT advisory lock until its transaction ends (another session cannot take it)', async () => {
      const { client, findingId, blind } = await setup();
      await refer(client, findingId);
      const other = new pg.Client({ connectionString: DATABASE_URL });
      await other.connect();
      try {
        const { rows } = await other.query<{ ok: boolean }>('SELECT pg_try_advisory_xact_lock(hashtext($1)) AS ok', [fraudBanSubjectLockKey(blind)]);
        expect(rows[0]?.ok).toBe(false);
      } finally {
        await other.end();
      }
    });
  });

  describe('AC4 (register half) + AC5 — impose / decline', () => {
    it('a trustee imposes: `imposed` + one member_id key per membership (both Pariwars) + the mobile flag', async () => {
      const { client, findingId, memberA, memberB, blind } = await setup();
      const { banId } = await refer(client, findingId);
      const out = await impose(client, banId, [
        { memberId: memberA, pariwarId: PARIWAR_A },
        { memberId: memberB, pariwarId: PARIWAR_B },
      ]);
      expect(out).toMatchObject({ banId, referrerId: PA, replayed: false });
      const { rows } = await client.query<{ key_kind: string; key_value: string; key_pariwar_id: string | null }>(
        'SELECT key_kind, key_value, key_pariwar_id FROM fraud_register_ban_keys WHERE ban_id = $1 ORDER BY key_kind, key_value',
        [banId],
      );
      expect(rows).toEqual(
        [
          { key_kind: 'member_id', key_value: memberA, key_pariwar_id: PARIWAR_A },
          { key_kind: 'member_id', key_value: memberB, key_pariwar_id: PARIWAR_B },
          { key_kind: 'mobile_flag', key_value: blind, key_pariwar_id: null },
        ].sort((a, b) => (a.key_kind + a.key_value).localeCompare(b.key_kind + b.key_value)),
      );
      expect((await refusal(client, () => impose(client, banId, [], T2))).reason).toBe('already_decided');
    });

    it('DL4 — the referrer, the flagger, the finder, a Pariwar Admin and the derived super_admin may not impose', async () => {
      const { tx, client, findingId } = await setup();
      const { banId } = await refer(client, findingId);
      for (const [actor, role] of [
        [PA, 'not_trustee'],
        [SUPER, 'not_trustee'],
      ] as const) {
        const err = await refusal(client, () => impose(client, banId, [], actor));
        expect(err.roleInCase, actor).toBe(role);
      }
      await client.query('RESET ROLE');
      const { seedGrant } = await import('../disaster-window/_fixtures.js');
      for (const who of [PA, OPERATOR, DA]) await seedGrant(tx, PARIWAR_A, who, 'trustee_panel');
      await client.query('SET LOCAL ROLE twt_app');
      expect((await refusal(client, () => impose(client, banId, [], PA))).roleInCase).toBe('referrer');
      expect((await refusal(client, () => impose(client, banId, [], OPERATOR))).roleInCase).toBe('flagger');
      expect((await refusal(client, () => impose(client, banId, [], DA))).roleInCase).toBe('finder');
    });

    it('PQ1 — a trustee may decline; the Pariwar Admin may not', async () => {
      const { client, findingId, cid } = await setup();
      const { banId } = await refer(client, findingId);
      const findingBefore = await client.query('SELECT * FROM claim_nominee_findings WHERE finding_id = $1', [findingId]);
      // The Pariwar Admin (the referrer) holds no decline: refused as ⛔ a trustee.
      expect((await refusal(client, () => declineFraudBan(client, { pariwarId: PID, banId, ...step(PA) }))).roleInCase).toBe('not_trustee');
      const out = await declineFraudBan(client, { pariwarId: PID, banId, ...step(T1) });
      expect(out.replayed).toBe(false);
      const steps = await client.query<{ step: string }>('SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at', [banId]);
      expect(steps.rows.map((r) => r.step)).toEqual(['referred', 'imposition_declined']);
      // ⛔ keys, ⛔ termination; the finding unchanged (N8); final for the finding.
      expect((await client.query('SELECT 1 FROM fraud_register_ban_keys WHERE ban_id = $1', [banId])).rows).toEqual([]);
      expect((await client.query('SELECT 1 FROM member_moderation_actions WHERE member_id = (SELECT deceased_member_id FROM claims WHERE claim_case_id = $1)', [cid])).rows).toEqual([]);
      expect((await client.query('SELECT * FROM claim_nominee_findings WHERE finding_id = $1', [findingId])).rows).toEqual(findingBefore.rows);
      expect((await refusal(client, () => impose(client, banId, [], T2))).reason).toBe('already_decided');
      expect((await refusal(client, () => refer(client, findingId))).reason).toBe('already_referred');
    });
  });

  describe('AC6 — lift', () => {
    it('PQ3 — a lift ends the ban only', async () => {
      const { client, findingId, memberA, memberB } = await setup();
      const { banId } = await refer(client, findingId);
      expect((await refusal(client, () => liftFraudBan(client, { pariwarId: PID, banId, ...step(SUPER) }))).reason).toBe('not_imposed');
      await impose(client, banId, [
        { memberId: memberA, pariwarId: PARIWAR_A },
        { memberId: memberB, pariwarId: PARIWAR_B },
      ]);
      await suspendAndTerminate(client, PARIWAR_A, memberA);
      const findingBefore = await client.query('SELECT * FROM claim_nominee_findings WHERE finding_id = $1', [findingId]);
      const freezeBefore = await client.query("SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1 AND event_type LIKE 'member.account%'", [memberA]);

      // PQ7 A — only the imposer may not lift.
      expect((await refusal(client, () => liftFraudBan(client, { pariwarId: PID, banId, ...step(T1) }))).roleInCase).toBe('imposer');
      const out = await liftFraudBan(client, { pariwarId: PID, banId, ...step(SUPER) });
      expect(out.memberships.map((m) => m.memberId).sort()).toEqual([memberA, memberB].sort());
      expect((await refusal(client, () => liftFraudBan(client, { pariwarId: PID, banId, ...step(PA) }))).reason).toBe('already_lifted');

      // The ban only: the membership stays TERMINATED (⛔ restore), the keys stay, the finding and the freeze are untouched (N8).
      const latest = await client.query<{ action: string }>(
        'SELECT action FROM member_moderation_actions WHERE member_id = $1 ORDER BY acted_at DESC, created_at DESC LIMIT 1',
        [memberA],
      );
      expect(latest.rows[0]?.action).toBe('terminate');
      expect((await client.query('SELECT 1 FROM fraud_register_ban_keys WHERE ban_id = $1', [banId])).rows).toHaveLength(3);
      expect((await client.query('SELECT * FROM claim_nominee_findings WHERE finding_id = $1', [findingId])).rows).toEqual(findingBefore.rows);
      expect(
        (await client.query("SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1 AND event_type LIKE 'member.account%'", [memberA])).rows,
      ).toEqual(freezeBefore.rows);
      expect(await readStandingBanForMember((await import('../../../src/db.js')).bindScopedDb(client), memberA)).toBeNull();
    });
  });

  describe('AC7 — a restore refused while banned (the domain guard in moderateMember)', () => {
    it('a standing ban refuses a terminated membership\'s restore (409); after the lift the same restore succeeds', async () => {
      const { client, findingId, memberA } = await setup();
      const { banId } = await refer(client, findingId);
      await suspendAndTerminate(client, PARIWAR_A, memberA);
      await impose(client, banId, [{ memberId: memberA, pariwarId: PARIWAR_A }]);
      const restore = () =>
        moderateMember(client, {
          memberId: toMemberId(memberA),
          pariwarId: PID,
          action: 'restore',
          reasonCode: 'trustee-discretion',
          decisionNoteCiphertext: 'enc:v1:restore',
          actorId: T2,
          actorDisplay: 'Trustee Two',
          now: new Date(Date.now() + 5),
        });
      await client.query('SAVEPOINT r');
      const err = await restore().then(
        () => undefined,
        (e: unknown) => e,
      );
      await client.query('ROLLBACK TO SAVEPOINT r');
      expect(err).toBeInstanceOf(ModerationRestoreRefusedBanStandsError);
      expect((err as ModerationRestoreRefusedBanStandsError).banId).toBe(banId);

      await liftFraudBan(client, { pariwarId: PID, banId, ...step(SUPER) });
      const restored = await restore();
      expect(restored.toStatus).toBe('none');
    });
  });

  describe('the leaf and the register read (across Pariwars)', () => {
    it('B sees its own key: standing while imposed, imposed-not-standing after the lift; ⛔ any ban before the imposition', async () => {
      const { client, findingId, memberA, memberB } = await setup();
      const { banId } = await refer(client, findingId);
      const { bindScopedDb } = await import('../../../src/db.js');
      await setPariwarScope(client, PARIWAR_B);
      expect(await readImposedBanForMember(bindScopedDb(client), memberB)).toBeNull();
      await setPariwarScope(client, PARIWAR_A);
      await impose(client, banId, [
        { memberId: memberA, pariwarId: PARIWAR_A },
        { memberId: memberB, pariwarId: PARIWAR_B },
      ]);
      await setPariwarScope(client, PARIWAR_B);
      expect(await readStandingBanForMember(bindScopedDb(client), memberB)).toMatchObject({ banId, banPariwarId: PARIWAR_A, lifted: false });
      // ⛔ A's membership from B's scope (its key names A).
      expect(await readImposedBanForMember(bindScopedDb(client), memberA)).toBeNull();
      await setPariwarScope(client, PARIWAR_A);
      await liftFraudBan(client, { pariwarId: PID, banId, ...step(SUPER) });
      await setPariwarScope(client, PARIWAR_B);
      expect(await readStandingBanForMember(bindScopedDb(client), memberB)).toBeNull();
      expect(await readImposedBanForMember(bindScopedDb(client), memberB)).toMatchObject({ banId, lifted: true });
    });

    it('PQ6 A — the origin reads the reasons; B reads the chain and dates, ⛔ the reasons; an un-referred guilty finding awaits referral', async () => {
      const { client, findingId, memberA, memberB, tx } = await setup();
      const { banId } = await refer(client, findingId);
      await impose(client, banId, [
        { memberId: memberA, pariwarId: PARIWAR_A },
        { memberId: memberB, pariwarId: PARIWAR_B },
      ]);
      // A second guilty finding, never referred.
      await client.query('RESET ROLE');
      const other = await seedMembership(tx, PARIWAR_A, `blind-${randomUUID()}`);
      await enterAppScope(client, PARIWAR_A);
      const second = await guiltyFinding(client, PARIWAR_A, other);

      const { bindScopedDb } = await import('../../../src/db.js');
      const inA = await listFraudRegister(bindScopedDb(client), PARIWAR_A);
      const banA = inA.bans.find((b) => b.banId === banId)!;
      expect(banA).toMatchObject({ isOrigin: true, status: 'imposed', subjectMemberId: memberA, findingId });
      expect(banA.steps.map((s) => [s.step, s.rationaleCiphertext])).toEqual([
        ['referred', 'enc:v1:reasons'],
        ['imposed', 'enc:v1:reasons'],
      ]);
      expect(inA.awaitingReferral.map((f) => f.findingId)).toContain(second.findingId);
      expect(inA.awaitingReferral.map((f) => f.findingId)).not.toContain(findingId);

      await setPariwarScope(client, PARIWAR_B);
      const inB = await listFraudRegister(bindScopedDb(client), PARIWAR_B);
      const banB = inB.bans.find((b) => b.banId === banId)!;
      expect(banB).toMatchObject({ isOrigin: false, status: 'imposed', subjectMemberId: null, findingId: null, claimCaseId: null });
      expect(banB.steps.map((s) => [s.step, s.rationaleCiphertext])).toEqual([
        ['referred', null],
        ['imposed', null],
      ]);
      expect(banB.keyedMemberships).toEqual([{ memberId: memberB, pariwarId: PARIWAR_B }]);
      expect(inB.awaitingReferral).toEqual([]);

      // ⭐ CR2-P19 (`-623` Q6 A — the member, that a ban ended the membership, the dates; ⛔ who acted): outside the origin NO step names its actor …
      expect(banB.steps.map((s) => [s.actorId, s.actorDisplay])).toEqual([[null, null], [null, null]]);
      expect(banB.involved).toBeNull();
      // … and the origin still does, with the people DL4 / N2 / PQ7 keep from the NEXT step (CR2-P8): the referrer, the imposer, the flagger, the finder.
      expect(banA.steps.map((s) => s.actorDisplay)).toEqual(['Named Person', 'Named Person']);
      expect(banA.involved).toEqual({
        referrerId: PA.toLowerCase(),
        imposerId: T1.toLowerCase(),
        flaggerId: OPERATOR.toLowerCase(),
        finderId: DA.toLowerCase(),
      });
    });
  });
});
