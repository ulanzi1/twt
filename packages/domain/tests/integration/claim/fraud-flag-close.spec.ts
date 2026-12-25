// Story 6.22f — the fraud flag CLOSED as "the death is real", a finding AFTER a close, and the one-time RE-OPEN. Live DB.
//
//   AC4  — the close (`2026-11-21-480` F1 A): refused until the certificate is accepted AND the inspection is complete; ⛔ by the
//          flagger; ONE step + ONE identity event; ⛔ finding, ⛔ release, ⛔ state change; a same-id retry replays.
//   N1   — ONE definition of "open", spelled twice (pure and SQL): driven over EVERY combination of steps, they agree.
//   AC5a (DL10) — a Pariwar Admin closes ONLY where the district's ONLY active District Admin raised the doubt (`2026-12-25-637` Q2).
//   AC6  — the close is ⛔ a finding (N2).
//   AC5  — a finding may FOLLOW a close, ⛔ by the closer (`-637` Q4 B); ⛔ the reverse.
//   AC15 — the re-open (`2026-12-25-639`): once, before approval, ⛔ by the closer; the second close ⛔ by the re-opener.
//   The readers (G6): the work-list, the helpline's list and the approvers' line.
// Each test in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  FraudInvestigationRefusedError,
  adjudicateClaim,
  closeFraudFlagAsDeathConfirmed,
  flagClaimForFraudInvestigation,
  fraudFlagOpenSql,
  fraudInvestigationStatus,
  isFraudFlagOpen,
  isDeathReportStanding,
  listClaimsNamingMemberForFraudFlag,
  listFraudInvestigationSteps,
  listOpenFraudInvestigations,
  readClosedMemberAliveBulk,
  readFraudFlagHistoryBulk,
  assertNoOpenFraudFlagForApproval,
  readFraudFlagOpen,
  recordFraudFinding,
  reopenFraudFlag,
  type CloseFraudFlagInput,
} from '../../../src/claim/index.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimId as toClaimId,
  claimNomineeFindingId as toFindingId,
  memberId as toMemberId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { listFraudRegister } from '../../../src/fraud-register/index.js';
import { getMemberAccountOverlay } from '../../../src/member/overlay.js';
import { FRAUD_INVESTIGATION_STEPS, type FraudInvestigationStep } from '../../../src/schema/claim_fraud_investigation_steps.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, driveClaimTo, enterAppScope, seedNomineeNameCheck, seedRoleGrant } from '../_helpers.js';
import { claimAt } from './_one-payment-fixtures.js';
import { stateOf } from './_suspicion-refusal-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const PID = PARIWAR_A as PariwarId;
const OPERATOR = 'a2a2a2a2-0000-4000-8000-00000000f001';
const DA = 'd2d2d2d2-0000-4000-8000-00000000f002';
const DA2 = 'd2d2d2d2-0000-4000-8000-00000000f003';
const PA = 'b2b2b2b2-0000-4000-8000-00000000f004';

type StepOver = { actorId?: string; stepId?: string; note?: string; display?: string };
const base = (cid: ClaimId, actorId: string, o: StepOver) => ({
  claimCaseId: cid,
  pariwarId: PID,
  stepId: toStepId(o.stepId ?? randomUUID()),
  noteCiphertext: o.note ?? 'enc:v1:note',
  actorId: o.actorId ?? actorId,
  actorDisplay: o.display ?? 'Asha Devi',
  actor: 'operator' as const,
});
const flag = (c: Client, cid: ClaimId, o: StepOver = {}) => flagClaimForFraudInvestigation(c, base(cid, OPERATOR, o));
const close = (c: Client, cid: ClaimId, o: StepOver & { closingAs?: CloseFraudFlagInput['closingAs'] } = {}) =>
  closeFraudFlagAsDeathConfirmed(c, { ...base(cid, DA, o), closingAs: o.closingAs ?? 'holder' });
const reopen = (c: Client, cid: ClaimId, o: StepOver = {}) => reopenFraudFlag(c, base(cid, DA2, o));
const find = (c: Client, cid: ClaimId, outcome: 'innocent' | 'guilty' = 'innocent', o: StepOver = {}) =>
  recordFraudFinding(c, { ...base(cid, DA2, o), outcome, aliveConfirmation: 'in_person', findingId: toFindingId(randomUUID()) });

/** The refusal's reason — and proof the refused call wrote ⛔ (counted BEFORE the savepoint is rolled back). */
async function refused(client: Client, cid: ClaimId, fn: () => Promise<unknown>): Promise<string> {
  const count = async () =>
    (
      await client.query<{ s: number; e: number }>(
        `SELECT (SELECT count(*) FROM claim_fraud_investigation_steps WHERE claim_case_id = $1)::int AS s,
                (SELECT count(*) FROM events_log WHERE stream_id = $1)::int AS e`,
        [cid],
      )
    ).rows[0]!;
  const before = await count();
  await client.query('SAVEPOINT ff_refused');
  const err = await fn().then(
    () => new Error('the call SUCCEEDED'),
    (e: unknown) => e,
  );
  // A refusal translated from a SQL error (a step id used on another claim — 23505) has ABORTED the transaction: nothing it wrote can
  // survive, and nothing can be counted. Every other refusal is a typed throw, so the count is real.
  const { rows } = await client.query('SELECT 1 AS alive').catch(() => ({ rows: [] }));
  if (rows.length === 1) expect(await count()).toEqual(before);
  await client.query('ROLLBACK TO SAVEPOINT ff_refused');
  return err instanceof FraudInvestigationRefusedError ? err.reason : `not a refusal: ${String(err)}`;
}

/** A claim in `verifier_review`; `ready` ⇒ its certificate is accepted and its inspection complete. */
async function claim(client: Client, opts: { ready?: boolean; mid?: string } = {}): Promise<{ cid: ClaimId; mid: string }> {
  await enterAppScope(client, PID);
  const cid = toClaimId(randomUUID());
  const mid = opts.mid ?? randomUUID();
  await driveClaimTo(client, PID, cid, mid, 'verifier_review');
  if (opts.ready !== false) await seedNomineeNameCheck(client, PID, cid);
  return { cid, mid };
}

const eventsOf = async (client: Client, cid: string, type: string) =>
  (
    await client.query<{ payload: Record<string, unknown> }>('SELECT payload FROM events_log WHERE stream_id = $1 AND event_type = $2 ORDER BY event_version', [cid, type])
  ).rows.map((r) => r.payload);
const stepNames = async (cid: ClaimId) => (await listFraudInvestigationSteps(getTx().tx, PID, cid)).map((s) => s.step);

/** Give the deceased a posting in `district` and the district these active / inactive District Admins (before app scope). */
async function district(client: Client, mid: string, name: string, admins: readonly { id: string; active?: boolean; district?: string }[]): Promise<void> {
  await client.query('RESET ROLE');
  await client.query('INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)', [mid, PID, name]);
  for (const a of admins) {
    await seedRoleGrant(getTx().tx, PID, { userId: a.id, role: 'district_admin', scopeDimension: 'district', scopeValue: a.district ?? name });
    await client.query('UPDATE users SET status = $2 WHERE id = $1', [a.id, a.active === false ? 'disabled' : 'active']);
  }
  await enterAppScope(client, PID);
}

describe.skipIf(!hasDatabase)('Story 6.22f — the close, the finding after it, and the re-open (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('⭐ N1 / TR1 — the pure definition and the SQL one AGREE over every combination of the six steps, and read as ruled', async () => {
    const { client, tx } = getTx();
    // The SQL fragment reads a table by name, so the combinations are planted in a TEMP table that SHADOWS it (`pg_temp` is searched
    // first) — impossible combinations included, which the real CHECKs and foreign keys would refuse.
    await client.query('RESET ROLE');
    await client.query('CREATE TEMP TABLE claim_fraud_investigation_steps (pariwar_id uuid, claim_case_id uuid, step text) ON COMMIT DROP');
    const all: { cid: string; steps: FraudInvestigationStep[] }[] = [];
    for (let mask = 0; mask < 2 ** FRAUD_INVESTIGATION_STEPS.length; mask += 1) {
      const steps = FRAUD_INVESTIGATION_STEPS.filter((_, i) => (mask & (1 << i)) !== 0);
      const cid = randomUUID();
      all.push({ cid, steps });
      for (const s of steps) await client.query('INSERT INTO pg_temp.claim_fraud_investigation_steps VALUES ($1, $2, $3)', [PID, cid, s]);
    }
    expect(all).toHaveLength(64);
    const disagreements: string[] = [];
    for (const { cid, steps } of all) {
      const { rows } = await tx.execute<{ open: boolean | null }>(
        sql`SELECT ${fraudFlagOpenSql(sql`${PID}::uuid`, sql`${cid}::uuid`)} AS open`,
      );
      if (rows[0]!.open !== isFraudFlagOpen(fraudInvestigationStatus(steps))) disagreements.push(`${steps.join('+') || '(none)'} → SQL ${String(rows[0]!.open)}`);
    }
    expect(disagreements).toEqual([]);
    // The histories the writers can produce, as ruled (⛔ derived from either spelling).
    const ruled: [FraudInvestigationStep[], string, boolean][] = [
      [[], 'none', false],
      [['flagged'], 'flagged', true],
      [['flagged', 'death_confirmed'], 'closed', false],
      [['flagged', 'death_confirmed', 'reopened'], 'reopened', true],
      [['flagged', 'death_confirmed', 'reopened', 'death_reconfirmed'], 'closed', false],
      [['flagged', 'found_innocent'], 'found', false],
      [['flagged', 'death_confirmed', 'found_guilty'], 'found', false],
      [['flagged', 'death_confirmed', 'reopened', 'found_innocent'], 'found', false],
      [['flagged', 'death_confirmed', 'reopened', 'death_reconfirmed', 'found_guilty'], 'found', false],
    ];
    for (const [steps, status, open] of ruled) {
      expect(fraudInvestigationStatus(steps), steps.join('+')).toBe(status);
      expect(isFraudFlagOpen(fraudInvestigationStatus([...steps].reverse())), steps.join('+')).toBe(open);
    }
  });

  describe('AC4 — the close', () => {
    it('writes ONE `death_confirmed` step (⛔ finding, ⛔ proof of life) + ONE identity `claim.fraud_flag_closed`; the state, the finding table and the death report are untouched; a same-id retry replays', async () => {
      const { client, tx } = getTx();
      const { cid, mid } = await claim(client);
      await flag(client, cid);
      const stepId = randomUUID();
      const first = await close(client, cid, { stepId, note: 'enc:v1:close-note' });
      expect(first).toMatchObject({ stepId, step: 'death_confirmed', claimState: 'verifier_review', deceasedMemberId: mid, replayed: false });
      expect(await stepNames(cid)).toEqual(['flagged', 'death_confirmed']);
      const { rows } = await client.query(
        `SELECT finding_id, alive_confirmation, finding_kind, note_ciphertext, actor_id, actor_display FROM claim_fraud_investigation_steps WHERE claim_case_id = $1 AND step = 'death_confirmed'`,
        [cid],
      );
      expect(rows).toEqual([{ finding_id: null, alive_confirmation: null, finding_kind: null, note_ciphertext: 'enc:v1:close-note', actor_id: DA, actor_display: 'Asha Devi' }]);
      const events = await eventsOf(client, cid, 'claim.fraud_flag_closed');
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({ from_state: 'verifier_review', to_state: 'verifier_review', step_id: stepId });
      expect(JSON.stringify(events[0])).not.toMatch(/close-note|Asha/);
      // ⛔ A finding (N2): nothing is found, released or closed.
      expect((await client.query('SELECT 1 FROM claim_nominee_findings WHERE claim_case_id = $1', [cid])).rowCount).toBe(0);
      expect(await eventsOf(client, cid, 'claim.closed')).toEqual([]);
      expect(await stateOf(client, cid)).toBe('verifier_review');
      expect(await isDeathReportStanding(tx, PID, toMemberId(mid))).toBe(true);

      expect(await close(client, cid, { stepId: stepId.toUpperCase(), actorId: DA.toUpperCase() })).toMatchObject({ stepId, replayed: true, eventVersion: first.eventVersion });
      expect(await eventsOf(client, cid, 'claim.fraud_flag_closed')).toHaveLength(1);
    });

    it('⛔ until the certificate is accepted AND the inspection is complete — judged by the approval gates\' own definitions', async () => {
      const { client } = getTx();
      const { cid } = await claim(client, { ready: false });
      await flag(client, cid);
      expect(await refused(client, cid, () => close(client, cid))).toBe('certificate_not_accepted');
      await seedNomineeNameCheck(client, PID, cid, { inspection: 'skip', membershipCheck: 'skip' });
      expect(await refused(client, cid, () => close(client, cid))).toBe('inspection_not_complete');
      await seedNomineeNameCheck(client, PID, cid, { reuseAccounts: true });
      expect((await close(client, cid)).step).toBe('death_confirmed');
    });

    it('refusals: ⛔ flag, the flagger (any case), a second close, after a finding, ⛔ note, ⛔ display, an unknown claim', async () => {
      const { client } = getTx();
      const { cid } = await claim(client);
      expect(await refused(client, cid, () => close(client, cid))).toBe('not_flagged');
      await flag(client, cid);
      expect(await refused(client, cid, () => close(client, cid, { actorId: OPERATOR.toUpperCase() }))).toBe('closer_is_flagger');
      expect(await refused(client, cid, () => close(client, cid, { note: '  ' }))).toBe('missing_note');
      expect(await refused(client, cid, () => close(client, cid, { display: '' }))).toBe('missing_display');
      const ghost = toClaimId(randomUUID());
      expect(await refused(client, ghost, () => close(client, ghost))).toBe('claim_not_found');
      await close(client, cid);
      expect(await refused(client, cid, () => close(client, cid, { actorId: DA2 }))).toBe('already_closed');
      const other = await claim(client);
      await flag(client, other.cid);
      await find(client, other.cid);
      expect(await refused(client, other.cid, () => close(client, other.cid))).toBe('already_found');
    });

    it('a used step id: another actor\'s, another step\'s, another claim\'s ⇒ `step_conflict`', async () => {
      const { client } = getTx();
      const { cid } = await claim(client);
      const flagStep = randomUUID();
      await flag(client, cid, { stepId: flagStep });
      expect(await refused(client, cid, () => close(client, cid, { stepId: flagStep }))).toBe('step_conflict');
      const closeStep = randomUUID();
      await close(client, cid, { stepId: closeStep });
      expect(await refused(client, cid, () => close(client, cid, { stepId: closeStep, actorId: DA2 }))).toBe('step_conflict');
      expect(await refused(client, cid, () => reopen(client, cid, { stepId: closeStep }))).toBe('step_conflict');
      const other = await claim(client);
      await flag(client, other.cid);
      expect(await refused(client, other.cid, () => close(client, other.cid, { stepId: closeStep }))).toBe('step_conflict');
    });
  });

  it('AC4 — by claim state: an `approved` claim closes while both hold and stays `approved`; a `denied` one closes if both were recorded, else is refused and STAYS on the work-list (`6.22f-D2`)', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PID);
    const approved = await claimAt(client, PID, randomUUID(), 'approved');
    await flag(client, approved);
    expect(await close(client, approved)).toMatchObject({ step: 'death_confirmed', claimState: 'approved' });
    expect(await stateOf(client, approved)).toBe('approved');

    const mid = randomUUID();
    const bare = await claimAt(client, PID, mid, 'denied');
    await flag(client, bare);
    expect(await refused(client, bare, () => close(client, bare))).toBe('certificate_not_accepted');
    expect((await listOpenFraudInvestigations(tx, PID, { isVisible: () => true, limit: 200 })).map((r) => r.claimCaseId)).toContain(bare);

    const ready = await claim(client);
    await adjudicateClaim(client, {
      claimCaseId: ready.cid, pariwarId: PID, outcome: 'denied', reasonCode: 'other', rationaleCiphertext: 'enc:v1:why', actorId: PA, actorDisplay: 'Anita', actor: 'operator',
    });
    await flag(client, ready.cid);
    expect(await close(client, ready.cid)).toMatchObject({ step: 'death_confirmed', claimState: 'denied' });
  });

  it('⭐ AC6 — the close is ⛔ a finding: the staff label "found alive" stays off, and the member stays frozen (⛔ released)', async () => {
    const { client, tx } = getTx();
    const { cid, mid } = await claim(client);
    const frozen = async () => (await getMemberAccountOverlay(tx, toMemberId(mid), new Date())).accountFrozen;
    const alive = async () => (await readClosedMemberAliveBulk(tx, PID, [cid])).has(cid);
    expect([await frozen(), await alive()]).toEqual([true, false]);
    await flag(client, cid);
    await close(client, cid);
    expect([await frozen(), await alive()]).toEqual([true, false]);
    // The control: an INNOCENT finding on the same claim turns both.
    await find(client, cid);
    expect([await frozen(), await alive()]).toEqual([false, true]);
  });

  it('⭐ AC6 — the fraud register lists ⛔ anything for a claim closed as "the death is real"', async () => {
    const { client, tx } = getTx();
    const { cid } = await claim(client);
    const awaiting = async () => (await listFraudRegister(tx, PID)).awaitingReferral.some((r) => r.claimCaseId === cid);
    await flag(client, cid);
    await close(client, cid);
    expect(await awaiting()).toBe(false);
    // The control: a GUILTY finding on the same claim is listed.
    await find(client, cid, 'guilty');
    expect(await awaiting()).toBe(true);
  });

  describe('AC5a — PQ2 (ruled A) — a Pariwar Admin closes in the ONE ruled case (`-637` Q2; DL10)', () => {
    const asPA = (client: Client, cid: ClaimId) => close(client, cid, { actorId: PA, closingAs: 'pariwar_admin' });

    it('the ONLY District Admin of the district flagged it ⇒ the Pariwar Admin closes', async () => {
      const { client } = getTx();
      const { cid, mid } = await claim(client);
      const d = `Zila-${randomUUID().slice(0, 8)}`;
      await district(client, mid, d, [{ id: DA }]);
      await flag(client, cid, { actorId: DA });
      expect(await refused(client, cid, () => close(client, cid, { actorId: DA }))).toBe('closer_is_flagger');
      expect((await asPA(client, cid)).step).toBe('death_confirmed');
    });

    it.each([
      ['a helpline operator flagged it', OPERATOR, [{ id: DA }]],
      ['another District Admin of the district is active', DA, [{ id: DA }, { id: DA2 }]],
      ['the district has ⛔ District Admin at all (it waits for the Super Admin)', OPERATOR, []],
      ['the only District Admin is DISABLED and an operator flagged it', OPERATOR, [{ id: DA, active: false }]],
      ['the flagger is a District Admin of ANOTHER district', DA, [{ id: DA, district: 'Elsewhere' }]],
    ] as const)('⛔ %s ⇒ `district_admin_available`; the Super Admin (`holder`) still closes', async (_why, flagger, admins) => {
      const { client } = getTx();
      const { cid, mid } = await claim(client);
      const d = `Zila-${randomUUID().slice(0, 8)}`;
      await district(client, mid, d, admins);
      await flag(client, cid, { actorId: flagger });
      expect(await refused(client, cid, () => asPA(client, cid))).toBe('district_admin_available');
      expect((await close(client, cid, { actorId: PA, closingAs: 'holder' })).step).toBe('death_confirmed');
    });

    it('a DISABLED second District Admin does ⛔ count as there to act ⇒ the Pariwar Admin closes', async () => {
      const { client } = getTx();
      const { cid, mid } = await claim(client);
      await district(client, mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }, { id: DA2, active: false }]);
      await flag(client, cid, { actorId: DA });
      expect((await asPA(client, cid)).step).toBe('death_confirmed');
    });

    it('⛔ wider than the ruling: TWO District Admins, both barred (one flagged, one re-opened) ⇒ `district_admin_available` — it waits for the Super Admin', async () => {
      const { client } = getTx();
      const { cid, mid } = await claim(client);
      await district(client, mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }, { id: DA2 }]);
      await flag(client, cid, { actorId: DA });
      await close(client, cid, { actorId: DA2 });
      await reopen(client, cid, { actorId: DA });
      await client.query('SAVEPOINT s');
      // DA flagged AND re-opened; DA2 closed the first time, so DA2 may close again — "another District Admin is there to act".
      expect(await refused(client, cid, () => asPA(client, cid))).toBe('district_admin_available');
      await client.query('ROLLBACK TO SAVEPOINT s');
      const both = await claim(client);
      await district(client, both.mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }, { id: DA2 }]);
      await flag(client, both.cid, { actorId: DA });
      await close(client, both.cid, { actorId: OPERATOR });
      await reopen(client, both.cid, { actorId: DA2 });
      expect(await refused(client, both.cid, () => asPA(client, both.cid))).toBe('district_admin_available');
      expect((await close(client, both.cid, { actorId: PA, closingAs: 'holder' })).step).toBe('death_reconfirmed');
    });

    it('an unposted member (⛔ district) ⇒ `district_admin_available`', async () => {
      const { client } = getTx();
      const { cid } = await claim(client);
      await flag(client, cid, { actorId: DA });
      expect(await refused(client, cid, () => asPA(client, cid))).toBe('district_admin_available');
    });

    it('⛔ a status oracle (CR2-P2): a claim that is ⛔ theirs answers `district_admin_available` whatever its investigation; a holder is told which', async () => {
      const { client } = getTx();
      const never = await claim(client);
      const closed = await claim(client);
      await flag(client, closed.cid);
      await close(client, closed.cid);
      const found = await claim(client);
      await flag(client, found.cid);
      await find(client, found.cid);
      for (const c of [never, closed, found]) {
        expect(await refused(client, c.cid, () => asPA(client, c.cid))).toBe('district_admin_available');
      }
      // The CONTROL — the same three claims, a holder: each is told where its investigation stands.
      const asHolder = (cid: ClaimId) => refused(client, cid, () => close(client, cid, { actorId: PA, closingAs: 'holder' }));
      expect([await asHolder(never.cid), await asHolder(closed.cid), await asHolder(found.cid)]).toEqual(['not_flagged', 'already_closed', 'already_found']);
    });

    it('⭐ a claim that WAS theirs and that someone ELSE ended answers ONE thing — `no_longer_yours` — closed or found (`6.22f-CR3-W1`)', async () => {
      const { client } = getTx();
      const closed = await claim(client);
      await district(client, closed.mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }]);
      await flag(client, closed.cid, { actorId: DA });
      await close(client, closed.cid, { actorId: DA2 });
      const found = await claim(client);
      await district(client, found.mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }]);
      await flag(client, found.cid, { actorId: DA });
      await find(client, found.cid);
      expect([await refused(client, closed.cid, () => asPA(client, closed.cid)), await refused(client, found.cid, () => asPA(client, found.cid))]).toEqual([
        'no_longer_yours',
        'no_longer_yours',
      ]);
      // The CONTROL — a holder is told which.
      const asHolder = (cid: ClaimId) => refused(client, cid, () => close(client, cid, { actorId: PA, closingAs: 'holder' }));
      expect([await asHolder(closed.cid), await asHolder(found.cid)]).toEqual(['already_closed', 'already_found']);
    });

    it('their OWN confirmation they may read, so there the status answers stand — also once another District Admin has arrived', async () => {
      const { client } = getTx();
      const { cid, mid } = await claim(client);
      const d = `Zila-${randomUUID().slice(0, 8)}`;
      await district(client, mid, d, [{ id: DA }]);
      await flag(client, cid, { actorId: DA });
      expect((await asPA(client, cid)).step).toBe('death_confirmed');
      expect(await refused(client, cid, () => asPA(client, cid))).toBe('already_closed');
      await client.query('RESET ROLE');
      await seedRoleGrant(getTx().tx, PID, { userId: DA2, role: 'district_admin', scopeDimension: 'district', scopeValue: d });
      await enterAppScope(client, PID);
      expect(await refused(client, cid, () => asPA(client, cid))).toBe('already_closed');
      // … but once the doubt is OPEN again and the district has two District Admins, it is ⛔ theirs to close (DL10).
      await reopen(client, cid, { actorId: DA2 });
      expect(await refused(client, cid, () => asPA(client, cid))).toBe('district_admin_available');
    });
  });

  describe('AC5 — PQ4 (ruled B) — a finding after a close (`-637` Q4 B)', () => {
    it.each(['innocent', 'guilty'] as const)('%s — by another person: 6.22\'s effects, and the finding then answers', async (outcome) => {
      const { client, tx } = getTx();
      const { cid, mid } = await claim(client);
      await flag(client, cid);
      await close(client, cid);
      expect(await refused(client, cid, () => find(client, cid, outcome, { actorId: DA }))).toBe('finder_is_closer');
      expect(await refused(client, cid, () => find(client, cid, outcome, { actorId: OPERATOR }))).toBe('finder_is_flagger');
      expect(await find(client, cid, outcome)).toMatchObject({ outcome, close: { closed: true }, replayed: false });
      expect(await stateOf(client, cid)).toBe('closed');
      expect(await stepNames(cid)).toEqual(['flagged', 'death_confirmed', outcome === 'innocent' ? 'found_innocent' : 'found_guilty']);
      expect(await isDeathReportStanding(tx, PID, toMemberId(mid))).toBe(outcome === 'guilty');
      // ⛔ The reverse: a close (and a re-open) after a finding.
      expect(await refused(client, cid, () => close(client, cid, { actorId: PA }))).toBe('already_found');
      expect(await refused(client, cid, () => reopen(client, cid, { actorId: PA }))).toBe('already_found');
    });
  });

  describe('AC15 — the one-time re-open (`-639`)', () => {
    it('writes ONE `reopened` step + ONE identity event; the claim waits again; the second close is `death_reconfirmed`; each replays', async () => {
      const { client, tx } = getTx();
      const { cid } = await claim(client);
      await flag(client, cid);
      await close(client, cid);
      expect(await readFraudFlagOpen(tx, PID, cid)).toBe(false);
      const stepId = randomUUID();
      const opened = await reopen(client, cid, { stepId });
      expect(opened).toMatchObject({ stepId, step: 'reopened', claimState: 'verifier_review', replayed: false });
      expect(await readFraudFlagOpen(tx, PID, cid)).toBe(true);
      expect(await reopen(client, cid, { stepId })).toMatchObject({ replayed: true, eventVersion: opened.eventVersion });
      expect(await eventsOf(client, cid, 'claim.fraud_flag_reopened')).toEqual([
        expect.objectContaining({ step_id: stepId, from_state: 'verifier_review', to_state: 'verifier_review' }),
      ]);
      const secondId = randomUUID();
      const second = await close(client, cid, { stepId: secondId });
      expect(second).toMatchObject({ step: 'death_reconfirmed', replayed: false });
      expect(await close(client, cid, { stepId: secondId })).toMatchObject({ step: 'death_reconfirmed', replayed: true, eventVersion: second.eventVersion });
      expect(await readFraudFlagOpen(tx, PID, cid)).toBe(false);
      expect(await eventsOf(client, cid, 'claim.fraud_flag_closed')).toHaveLength(2);
      expect(await stepNames(cid)).toEqual(['flagged', 'death_confirmed', 'reopened', 'death_reconfirmed']);
      // ONCE (`-639` rule 1) — also after the second close; and the second close is final but for a finding.
      expect(await refused(client, cid, () => reopen(client, cid, { actorId: PA }))).toBe('already_reopened');
      expect(await refused(client, cid, () => close(client, cid, { actorId: PA }))).toBe('already_closed');
      expect((await find(client, cid)).outcome).toBe('innocent');
    });

    it('who: ⛔ the closer; the ORIGINAL flagger may; then ⛔ the re-opener closes, and the re-opener MAY record the finding', async () => {
      const { client } = getTx();
      const { cid } = await claim(client);
      await flag(client, cid, { actorId: DA2 });
      await close(client, cid);
      expect(await refused(client, cid, () => reopen(client, cid, { actorId: DA.toUpperCase() }))).toBe('reopener_is_closer');
      await reopen(client, cid, { actorId: DA2 });
      expect(await refused(client, cid, () => reopen(client, cid, { actorId: PA }))).toBe('already_reopened');

      const other = await claim(client);
      await flag(client, other.cid);
      await close(client, other.cid);
      await reopen(client, other.cid);
      expect(await refused(client, other.cid, () => close(client, other.cid, { actorId: DA2 }))).toBe('closer_is_reopener');
      expect((await find(client, other.cid, 'innocent', { actorId: DA2 })).outcome).toBe('innocent');
    });

    it('⛔ flag / an OPEN flag ⇒ `not_closed_as_real`', async () => {
      const { client } = getTx();
      const { cid } = await claim(client);
      expect(await refused(client, cid, () => reopen(client, cid))).toBe('not_closed_as_real');
      await flag(client, cid);
      expect(await refused(client, cid, () => reopen(client, cid))).toBe('not_closed_as_real');
    });

    it('AC15 — the SECOND close needs the certificate and the inspection again, like the first (CR2-P16)', async () => {
      const { client } = getTx();
      // ⛔ Ready: the first close is PLANTED, so the writer's blocker is met for the first time at the second close.
      const { cid, mid } = await claim(client, { ready: false });
      await flag(client, cid);
      await plantClose(client, cid, mid);
      await reopen(client, cid);
      expect(await refused(client, cid, () => close(client, cid, { actorId: PA }))).toBe('certificate_not_accepted');
      await seedNomineeNameCheck(client, PID, cid, { inspection: 'skip', membershipCheck: 'skip' });
      expect(await refused(client, cid, () => close(client, cid, { actorId: PA }))).toBe('inspection_not_complete');
      await seedNomineeNameCheck(client, PID, cid, { reuseAccounts: true });
      expect((await close(client, cid, { actorId: PA })).step).toBe('death_reconfirmed');
    });

    // ⛔ Written out: rows built from the production constant would lose their leg with the state.
    it.each(['approved', 'settled', 'denied', 'closed'] as const)('⛔ `%s` ⇒ `claim_not_awaiting_approval`', async (state) => {
      const { client } = getTx();
      await enterAppScope(client, PID);
      const mid = randomUUID();
      const cid = await claimAt(client, PID, mid, state);
      await flag(client, cid);
      await plantClose(client, cid, mid);
      expect(await refused(client, cid, () => reopen(client, cid))).toBe('claim_not_awaiting_approval');
    });

    it.each(['verifier_approved', 'state_trustee_freeze', 'state_trustee_approved', 'appeal_stage_1', 'reversed'] as const)('`%s` still awaits approval ⇒ re-opened', async (state) => {
      const { client } = getTx();
      await enterAppScope(client, PID);
      const mid = randomUUID();
      const cid = await claimAt(client, PID, mid, state);
      await flag(client, cid);
      await plantClose(client, cid, mid);
      expect(await reopen(client, cid)).toMatchObject({ step: 'reopened', claimState: state });
    });

    it('DL10 at the SECOND close (`-639` rule 6) — the ONLY District Admin re-opened it ⇒ the Pariwar Admin closes; one more there ⇒ ⛔', async () => {
      const { client } = getTx();
      const { cid, mid } = await claim(client);
      const d = `Zila-${randomUUID().slice(0, 8)}`;
      await district(client, mid, d, [{ id: DA2 }]);
      await flag(client, cid);
      await close(client, cid);
      await reopen(client, cid, { actorId: DA2 });
      const asPA = () => close(client, cid, { actorId: PA, closingAs: 'pariwar_admin' });
      await client.query('SAVEPOINT one_more');
      await client.query('RESET ROLE');
      await seedRoleGrant(getTx().tx, PID, { userId: DA, role: 'district_admin', scopeDimension: 'district', scopeValue: d });
      await enterAppScope(client, PID);
      expect(await refused(client, cid, asPA)).toBe('district_admin_available');
      await client.query('ROLLBACK TO SAVEPOINT one_more');
      expect((await asPA()).step).toBe('death_reconfirmed');
    });
  });

  describe('the readers (G6)', () => {
    it('the work-list: an open flag is on it; the close drops it; the re-open returns it with its date; a finding drops it', async () => {
      const { client, tx } = getTx();
      const { cid } = await claim(client);
      const mine = async () => (await listOpenFraudInvestigations(tx, PID, { isVisible: () => true, limit: 200 })).filter((r) => r.claimCaseId === cid);
      expect(await mine()).toEqual([]);
      await flag(client, cid);
      expect(await mine()).toEqual([expect.objectContaining({ flaggerActorId: OPERATOR, reopenedAt: null })]);
      await close(client, cid);
      expect(await mine()).toEqual([]);
      await reopen(client, cid);
      expect(await mine()).toEqual([expect.objectContaining({ reopenedAt: expect.any(Date) })]);
      await find(client, cid);
      expect(await mine()).toEqual([]);
    });

    it('the work-list hands the route DL10\'s answer for each row', async () => {
      const { client, tx } = getTx();
      const { cid, mid } = await claim(client);
      const other = await claim(client);
      await district(client, mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }]);
      await flag(client, cid, { actorId: DA });
      await flag(client, other.cid);
      const visible = await listOpenFraudInvestigations(tx, PID, { isVisible: (r) => r.pariwarAdminMayClose, limit: 200 });
      const ids = visible.map((r) => r.claimCaseId);
      expect(ids).toContain(cid);
      expect(ids).not.toContain(other.cid);
    });

    it('the helpline\'s list and the approvers\' line follow the claim: flagged → closed → reopened → closed → found (⛔ "found" for a close)', async () => {
      const { client, tx } = getTx();
      const { cid, mid } = await claim(client);
      const helpline = async () => (await listClaimsNamingMemberForFraudFlag(tx, PID, toMemberId(mid))).find((r) => r.claimCaseId === cid)!.investigation;
      const line = async () => (await readFraudFlagHistoryBulk(tx, PID, [cid])).get(cid)!;
      expect([await helpline(), (await line()).status]).toEqual(['none', 'none']);
      await flag(client, cid);
      expect(await helpline()).toBe('flagged');
      expect(await line()).toEqual({ status: 'flagged', flaggedAt: expect.any(Date), reopenedAt: null, closedAt: null, closedByDisplay: null, waitsOn: 'district_admin' });
      await close(client, cid, { display: 'Meena Kumari' });
      expect(await helpline()).toBe('closed');
      expect(await line()).toMatchObject({ status: 'closed', closedAt: expect.any(Date), closedByDisplay: 'Meena Kumari', reopenedAt: null, waitsOn: null });
      await reopen(client, cid);
      expect(await helpline()).toBe('reopened');
      expect(await line()).toMatchObject({ status: 'reopened', reopenedAt: expect.any(Date), closedAt: null, closedByDisplay: null, waitsOn: 'district_admin' });
      await close(client, cid, { display: 'Ravi Shankar' });
      expect(await line()).toMatchObject({ status: 'closed', reopenedAt: expect.any(Date), closedByDisplay: 'Ravi Shankar', waitsOn: null });
      await find(client, cid);
      expect(await helpline()).toBe('found');
      expect(await line()).toMatchObject({ status: 'found', closedAt: null, closedByDisplay: null, waitsOn: null });
    });

    // Review round 2, CR2-D1 — WHO an open flag waits on rides the approvers' line and the gate's refusal: the SAME rule the Pariwar
    // Admin's close applies (`pariwarAdminMayCloseSql`), so the line never names a District Admin who cannot act.
    describe('CR2-D1 — what an OPEN flag waits on', () => {
      const waitsOn = async (cid: ClaimId) => (await readFraudFlagHistoryBulk(getTx().tx, PID, [cid])).get(cid)!.waitsOn;
      const refusal = async (cid: ClaimId) =>
        assertNoOpenFraudFlagForApproval(getTx().tx, PID, cid).then(
          () => 'approvable',
          (e: unknown) => ({ reason: (e as { reason?: string }).reason, reopened: (e as { reopenedAt?: Date | null }).reopenedAt instanceof Date }),
        );

      it('⭐ the district\'s ONLY District Admin flagged it ⇒ the Pariwar Admin or the Super Admin; one more District Admin there ⇒ a District Admin', async () => {
        const { client } = getTx();
        const { cid, mid } = await claim(client);
        const d = `Zila-${randomUUID().slice(0, 8)}`;
        await district(client, mid, d, [{ id: DA }]);
        await flag(client, cid, { actorId: DA });
        expect(await waitsOn(cid)).toBe('pariwar_admin_or_super_admin');
        expect(await refusal(cid)).toEqual({ reason: 'flag_open_no_district_admin', reopened: false });
        // The CONTROL — a second active District Admin of the district can act.
        await client.query('SAVEPOINT one_more');
        await client.query('RESET ROLE');
        await seedRoleGrant(getTx().tx, PID, { userId: DA2, role: 'district_admin', scopeDimension: 'district', scopeValue: d });
        await enterAppScope(client, PID);
        expect(await waitsOn(cid)).toBe('district_admin');
        expect(await refusal(cid)).toEqual({ reason: 'flag_open', reopened: false });
        await client.query('ROLLBACK TO SAVEPOINT one_more');
        expect(await waitsOn(cid)).toBe('pariwar_admin_or_super_admin');
      });

      it('⭐ the helpline flagged it and the only District Admin opened it AGAIN ⇒ the Pariwar Admin or the Super Admin, and the refusal carries when', async () => {
        const { client } = getTx();
        const { cid, mid } = await claim(client);
        await district(client, mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }]);
        await flag(client, cid);
        // A helpline flag, one District Admin who did ⛔ raise it: they can act.
        expect(await waitsOn(cid)).toBe('district_admin');
        expect(await refusal(cid)).toEqual({ reason: 'flag_open', reopened: false });
        await close(client, cid, { actorId: PA });
        expect([await waitsOn(cid), await refusal(cid)]).toEqual([null, 'approvable']);
        await reopen(client, cid, { actorId: DA });
        expect(await waitsOn(cid)).toBe('pariwar_admin_or_super_admin');
        expect(await refusal(cid)).toEqual({ reason: 'flag_open_no_district_admin', reopened: true });
      });

      it('an ordinary re-open: the refusal still waits on a District Admin, and carries when the doubt was opened again', async () => {
        const { client } = getTx();
        const { cid } = await claim(client);
        await flag(client, cid);
        await close(client, cid);
        await reopen(client, cid);
        expect(await refusal(cid)).toEqual({ reason: 'flag_open', reopened: true });
      });

      // ⛔ Written out, like the re-open's four states: a row built from the production list would lose its leg with the state.
      it.each(['approved', 'settled', 'denied', 'closed'] as const)('⭐ a flag on a `%s` claim waits on NOTHING (`-637` Q1 A)', async (state) => {
        const { client } = getTx();
        await enterAppScope(client, PID);
        const cid = await claimAt(client, PID, randomUUID(), state);
        await flag(client, cid);
        expect(await waitsOn(cid)).toBe('nothing');
      });

      it('… whoever raised it: the district\'s only District Admin flags an `approved` claim ⇒ still NOTHING (⛔ "the Pariwar Admin must confirm")', async () => {
        const { client } = getTx();
        await enterAppScope(client, PID);
        const mid = randomUUID();
        const cid = await claimAt(client, PID, mid, 'approved');
        await district(client, mid, `Zila-${randomUUID().slice(0, 8)}`, [{ id: DA }]);
        await flag(client, cid, { actorId: DA });
        expect(await waitsOn(cid)).toBe('nothing');
        // The CONTROL — the same flagger and district, a claim still awaiting approval.
        const waiting = await claimAt(client, PID, mid, 'verifier_approved');
        await flag(client, waiting, { actorId: DA });
        expect(await waitsOn(waiting)).toBe('pariwar_admin_or_super_admin');
      });

      // Follow-up `6.22f-CR3-W2` (`6.22f-D5`'s line) — a district with ⛔ active District Admin: only the Super Admin can act.
      it.each([
        ['⛔ District Admin at all', [] as { id: string; active?: boolean }[]],
        ['its only District Admin is DISABLED', [{ id: DA, active: false }]],
      ])('⭐ a district with %s ⇒ `super_admin`, and the refusal says so', async (_why, admins) => {
        const { client } = getTx();
        const { cid, mid } = await claim(client);
        await district(client, mid, `Zila-${randomUUID().slice(0, 8)}`, admins);
        await flag(client, cid);
        expect(await waitsOn(cid)).toBe('super_admin');
        expect(await refusal(cid)).toEqual({ reason: 'flag_open_super_admin_only', reopened: false });
      });

      it('… but a member with ⛔ posted district is ⛔ "a district with none" (`6.22f-D4`): the first line, as before', async () => {
        const { client } = getTx();
        const { cid } = await claim(client);
        await flag(client, cid);
        expect(await waitsOn(cid)).toBe('district_admin');
        expect(await refusal(cid)).toEqual({ reason: 'flag_open', reopened: false });
      });

      it('a claim with ⛔ flag, a found one and a closed one wait on nothing at all (`null`); many claims answer in ONE read', async () => {
        const { client, tx } = getTx();
        const never = await claim(client);
        const open = await claim(client);
        await flag(client, open.cid);
        const found = await claim(client);
        await flag(client, found.cid);
        await find(client, found.cid);
        const all = await readFraudFlagHistoryBulk(tx, PID, [never.cid, open.cid, found.cid]);
        expect([never.cid, open.cid, found.cid].map((c) => all.get(c)!.waitsOn)).toEqual([null, 'district_admin', null]);
        expect([never.cid, open.cid, found.cid].map((c) => all.get(c)!.status)).toEqual(['none', 'flagged', 'found']);
      });
    });
  });

  /** A `death_confirmed` step written RAW — for a claim in a state whose certificate / inspection the fixture does ⛔ build. */
  async function plantClose(client: Client, cid: ClaimId, mid: string): Promise<void> {
    await client.query(
      `INSERT INTO claim_fraud_investigation_steps (step_id, claim_case_id, pariwar_id, deceased_member_id, step, note_ciphertext, actor_id, actor_display)
       VALUES ($1, $2, $3, $4, 'death_confirmed', 'enc:v1:n', $5, 'Asha Devi')`,
      [randomUUID(), cid, PID, mid, DA],
    );
  }
});
