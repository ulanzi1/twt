// Story 6.22f (AC9, AC10; DL6 A, rules H1–H5; N6, N7) — the HOLD on a new claim for a member found alive and innocent. Live DB.
//
//   H1 — every new claim is held, whatever F's own state; F is the LATEST found step (`acted_at`, then `step_id`); one release, one mint.
//   H2 — both mint paths; ⛔ a convergence onto a standing claim. A member with only GUILTY findings is ⛔ held.
//   N6 — a held filing writes ⛔ claim, ⛔ attempt, ⛔ event, and the released member stays released.
//   H4 — which arm a confirmation records is the WRITER's decision; every refusal.
//   H5 — both arms on ONE claim (one release satisfies both, an open helpline row is consumed with it); on TWO claims both are needed.
//   AC10 — the note is erased with the member (as `twt_app`: a missing GRANT fails it). ⛔ Another Pariwar's step holds (as SUPERUSER — TR9).
// The two-connection races are in `fraud-investigation-concurrency.spec.ts`; the CHECKs in the closure RLS spec.

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  RefileConfirmationRefusedError,
  RefileRequiresConfirmationError,
  flagClaimForFraudInvestigation,
  isDeathReportStanding,
  overrideIntakeAttempt,
  readFoundAliveHold,
  readRefileRequiresConfirmation,
  recordFraudFinding,
  recordRefileConfirmation,
  tryConverge,
} from '../../../src/claim/index.js';
import { decryptTier1, encryptTier1, parseEnvelope, serializeEnvelope } from '../../../src/encryption/envelope.js';
import { CLAIM_REFILE_CONFIRMATION_FIELD_CLASS, createFakeKmsProvider } from '../../../src/encryption/index.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimId as toClaimId,
  claimNomineeFindingId as toFindingId,
  memberId as toMemberId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { ANONYMIZED_SENTINEL, anonymizeMember } from '../../../src/member/anonymize.js';
import { getMemberAccountOverlay } from '../../../src/member/overlay.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedOpenMemberStream } from '../_helpers.js';
import { claimAt } from './_one-payment-fixtures.js';
import { stateOf } from './_suspicion-refusal-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];
const PID = PARIWAR_A as PariwarId;
const OPERATOR = 'a2a2a2a2-0000-4000-8000-00000000e001';
const DA = 'd2d2d2d2-0000-4000-8000-00000000e002';

/** A member with a real lifecycle — once a finding releases them, a new filing passes the claim door (TR5). */
async function member(client: Client): Promise<string> {
  await client.query('RESET ROLE');
  const mid = await seedOpenMemberStream(getTx().tx, PID);
  await enterAppScope(client, PID);
  return mid;
}

const actor = (cid: ClaimId, actorId: string, stepId?: string) => ({
  claimCaseId: cid, pariwarId: PID, stepId: toStepId(stepId ?? randomUUID()), noteCiphertext: 'enc:v1:n', actorId, actorDisplay: 'Asha Devi', actor: 'operator' as const,
});
/** Flag `cid`, then record the finding (the REAL writers). `stepId` fixes the found step's id (the H1 tie-break). */
async function found(client: Client, cid: ClaimId, outcome: 'innocent' | 'guilty' = 'innocent', stepId?: string): Promise<void> {
  await flagClaimForFraudInvestigation(client, actor(cid, OPERATOR));
  await recordFraudFinding(client, { ...actor(cid, DA, stepId), outcome, aliveConfirmation: 'in_person', findingId: toFindingId(randomUUID()) });
}

const intake = (client: Client, mid: string, channel: 'member_app' | 'helpline' = 'member_app') =>
  tryConverge(client, {
    pariwarId: PID, deceasedMemberId: toMemberId(mid), intakeChannel: channel, actor: 'member', claimantActorId: null, trigger: 'test', actorId: null, auditId: randomUUID(),
  });
const confirm = (client: Client, cid: ClaimId, via: 'district_admin' | 'helpline' = 'district_admin', note = 'enc:v1:note') =>
  recordRefileConfirmation(client, { pariwarId: PID, closedClaimCaseId: cid, via, actorId: DA, actorDisplay: 'Asha Devi', noteCiphertext: note });

/** What a held filing must ⛔ add to. */
const written = async (client: Client, mid: string) =>
  (
    await client.query(
      `SELECT (SELECT count(*) FROM claims WHERE deceased_member_id = $1)::int AS claims,
              (SELECT count(*) FROM intake_attempts WHERE deceased_member_id = $1)::int AS attempts,
              (SELECT count(*) FROM convergence_overrides WHERE deceased_member_id = $1)::int AS overrides,
              (SELECT count(*) FROM claim_refile_confirmations WHERE deceased_member_id = $1 AND consumed_at IS NOT NULL)::int AS consumed,
              (SELECT count(*) FROM events_log WHERE stream_id = $1 OR stream_id IN (SELECT claim_case_id FROM claims WHERE deceased_member_id = $1))::int AS events`,
      [mid],
    )
  ).rows[0];

/** The filing is HELD on `against` for `reason`, and wrote ⛔ (counted BEFORE any rollback — the typed throw leaves the tx usable). */
async function held(client: Client, mid: string, against: ClaimId, reason: 'no_response' | 'member_found_alive', file: () => Promise<unknown> = () => intake(client, mid)) {
  const before = await written(client, mid);
  const err = await file().then(
    () => new Error('the filing SUCCEEDED'),
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(RefileRequiresConfirmationError);
  expect(err).toMatchObject({ reason, closedClaimCaseId: against });
  expect(await written(client, mid)).toEqual(before);
}
async function confirmRefused(client: Client, cid: ClaimId, via: 'district_admin' | 'helpline' = 'district_admin'): Promise<string> {
  const count = async () => (await client.query('SELECT count(*)::int AS n FROM claim_refile_confirmations')).rows[0].n as number;
  const before = await count();
  const err = await confirm(client, cid, via).then(
    () => new Error('the confirmation SUCCEEDED'),
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(RefileConfirmationRefusedError);
  expect(await count()).toBe(before);
  return (err as RefileConfirmationRefusedError).refusal;
}

/** Give `cid` a `closed` closures row (closed for no response), and set its filing time — the raw shape 6.19c's writer leaves. */
async function closedForNoResponse(client: Client, cid: ClaimId, filedAt: string): Promise<void> {
  await client.query('RESET ROLE');
  const decision = randomUUID();
  const runId = randomUUID();
  await client.query(
    `INSERT INTO claim_state_trustee_decisions (decision_id, claim_case_id, pariwar_id, phase, outcome, reason_code, actor_id, actor_display, superseded_at)
     VALUES ($1, $2, $3, 'correction_return', 'returned_for_correction', 'other', 'trustee', 'Pariwar Admin', now())`,
    [decision, cid, PID],
  );
  await client.query(
    `INSERT INTO claim_correction_runs (run_id, claim_case_id, pariwar_id, return_decision_id, kind, anchor_id, day0, ended_at, end_reason)
     VALUES ($1, $2, $3, $4, 'family', $5, '2026-08-01', '2026-10-30T00:00:00Z', 'day_90')`,
    [runId, cid, PID, decision, randomUUID()],
  );
  await client.query(
    `INSERT INTO claim_correction_closures (closure_id, claim_case_id, pariwar_id, return_decision_id, origin, state, request_family_run_id,
       requested_by_actor, requested_by_display, request_note_ciphertext, requested_at, pariwar_decision, pariwar_decided_by_actor,
       pariwar_decided_by_display, pariwar_decided_at, closed_at, closure_notice_run_id, closure_notice_due_at, closure_letter_person_keys)
     VALUES ($1, $2, $3, $4, 'declined_closure', 'closed', $5, 'da', 'District Admin', 'enc:v1:r', now(), 'approved', 'pa',
       'Pariwar Admin', now(), now(), $5, now(), '{nominee:v1}')`,
    [randomUUID(), cid, PID, decision, runId],
  );
  await client.query('UPDATE claims SET created_at = $2 WHERE claim_case_id = $1', [cid, filedAt]);
  await enterAppScope(client, PID);
}
const filedAt = async (client: Client, cid: ClaimId, at: string): Promise<void> => {
  await client.query('RESET ROLE');
  await client.query('UPDATE claims SET created_at = $2 WHERE claim_case_id = $1', [cid, at]);
  await enterAppScope(client, PID);
};
const LOW = '00000000-0000-4000-8000-000000000001';
const HIGH = 'ffffffff-0000-4000-8000-000000000001';

describe.skipIf(!hasDatabase)('Story 6.22f — a new claim for a member found alive is held until a District Admin lets it through (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('H1, H2, N6 — the hold', () => {
    it('PQ3 (a) (ruled A) — ⭐ a new filing is refused and writes ⛔; the member STAYS released; one release lets ONE claim through; the next is held again', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, 'verifier_review', { bare: true });
      await found(client, f);
      expect(await stateOf(client, f)).toBe('closed');
      const overlayNow = () => getMemberAccountOverlay(tx, toMemberId(mid), new Date(Date.now() + 60_000));
      const overlay = await overlayNow();
      await held(client, mid, f, 'member_found_alive');
      await held(client, mid, f, 'member_found_alive', () => intake(client, mid, 'helpline'));
      // ⭐ The point of the ruling: the filer cannot lock the released member again.
      expect(await overlayNow()).toEqual(overlay);
      expect(await isDeathReportStanding(tx, PID, toMemberId(mid))).toBe(false);

      const release = await confirm(client, f);
      expect(release).toMatchObject({ closureId: null, via: 'district_admin', closedClaimCaseId: f });
      const minted = await intake(client, mid);
      expect(minted.minted).toBe(true);
      const [row] = await tx.select().from(schema.claimRefileConfirmations).where(eq(schema.claimRefileConfirmations.confirmationId, release.confirmationId));
      expect(row!.consumedByClaimCaseId).toBe(minted.claimCaseId);
      // ⛔ A convergence onto the STANDING claim is ⛔ held (it mints nothing).
      expect(await intake(client, mid)).toMatchObject({ minted: false, claimCaseId: minted.claimCaseId });
      // Once that claim is itself found, the NEXT filing is held on IT — the latest found step.
      await found(client, toClaimId(minted.claimCaseId), 'innocent', HIGH);
      await held(client, mid, toClaimId(minted.claimCaseId), 'member_found_alive');
    });

    it.each(['approved', 'settled'] as const)('F in state `%s` (the finding closed ⛔) still holds — ⛔ a rule about closed claims', async (state) => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, state, { bare: true });
      await found(client, f);
      expect(await stateOf(client, f)).toBe(state);
      expect(await readFoundAliveHold(tx, PID, toMemberId(mid))).toMatchObject({ foundClaimCaseId: f, confirmationId: null });
      expect((await confirm(client, f)).foundStepId).not.toBeNull();
      expect((await readFoundAliveHold(tx, PID, toMemberId(mid)))!.confirmationId).not.toBeNull();
    });

    it('⭐ F is the LATEST found step: `acted_at` first, then `step_id`', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const a = await claimAt(client, PID, mid, 'denied');
      const b = await claimAt(client, PID, mid, 'denied');
      await found(client, a, 'innocent', HIGH);
      await found(client, b, 'innocent', LOW);
      const hold = async () => (await readFoundAliveHold(tx, PID, toMemberId(mid)))!.foundClaimCaseId;
      expect(await hold()).toBe(a); // one instant (one transaction) ⇒ the higher step id
      await client.query('RESET ROLE');
      // Fixture only: the append-only guard is off for ONE statement of this rolled-back transaction.
      await client.query("SET LOCAL session_replication_role = 'replica'");
      await client.query("UPDATE claim_fraud_investigation_steps SET acted_at = acted_at + interval '1 day' WHERE step_id = $1", [LOW]);
      await client.query("SET LOCAL session_replication_role = 'origin'");
      await enterAppScope(client, PID);
      expect(await hold()).toBe(b); // the later instant wins over the higher id
    });

    it('a member with ONLY guilty findings is ⛔ held', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const g = await claimAt(client, PID, mid, 'verifier_review', { bare: true });
      await found(client, g, 'guilty');
      expect(await readFoundAliveHold(tx, PID, toMemberId(mid))).toBeNull();
      expect((await intake(client, mid)).minted).toBe(true);
    });

    it('a flag alone, and a member with ⛔ investigation, are ⛔ held', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const c = await claimAt(client, PID, mid, 'denied');
      await flagClaimForFraudInvestigation(client, actor(c, OPERATOR));
      expect(await readFoundAliveHold(tx, PID, toMemberId(mid))).toBeNull();
      expect((await intake(client, mid)).minted).toBe(true);
    });

    it('⭐ TR9 — ⛔ another Pariwar\'s found step holds (read as SUPERUSER, so RLS is ⛔ what hides it)', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, 'verifier_review', { bare: true });
      await found(client, f);
      await client.query('RESET ROLE');
      expect(await readFoundAliveHold(tx, PARIWAR_B as PariwarId, toMemberId(mid))).toBeNull();
      expect(await readFoundAliveHold(tx, PID, toMemberId(mid))).not.toBeNull();
    });

    it('⭐ the SECOND mint path — an override beside an `approved` found claim is held, its attempt stays `pending`; released ⇒ it mints and consumes', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, 'approved', { bare: true });
      const parked = await intake(client, mid, 'helpline');
      expect(parked).toMatchObject({ convergencePending: true, minted: false });
      await found(client, f);
      const override = () =>
        overrideIntakeAttempt(client, {
          intakeAttemptId: parked.intakeAttemptId!, pariwarId: PID, deceasedMemberId: toMemberId(mid), intakeChannel: 'helpline', againstClaimCaseId: f,
          reason: 'a separate case', actor: 'operator', claimantActorId: null, decidedByActor: DA, auditId: randomUUID(),
        });
      await held(client, mid, f, 'member_found_alive', override);
      const [attempt] = await tx.select().from(schema.intakeAttempts).where(eq(schema.intakeAttempts.intakeAttemptId, parked.intakeAttemptId!));
      expect(attempt!.attemptStatus).toBe('pending');
      await confirm(client, f);
      const minted = await override();
      const [row] = await tx.select().from(schema.claimRefileConfirmations).where(eq(schema.claimRefileConfirmations.closedClaimCaseId, f));
      expect(row!.consumedByClaimCaseId).toBe(minted.newClaimCaseId);
    });
  });

  describe('H4, N7 — who records what', () => {
    it('⭐ on F: the helpline ⇒ `district_admin_only`; a second open release ⇒ `already_confirmed`; another Pariwar\'s claim ⇒ `not_found`', async () => {
      const { client } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, 'verifier_review', { bare: true });
      await found(client, f);
      expect(await confirmRefused(client, f, 'helpline')).toBe('district_admin_only');
      await confirm(client, f);
      expect(await confirmRefused(client, f)).toBe('already_confirmed');
      expect(await confirmRefused(client, toClaimId(randomUUID()))).toBe('not_found');
    });

    it('an OLDER found claim with ⛔ closure ⇒ `not_most_recent`; a claim neither found nor closed for no response ⇒ `not_closed`', async () => {
      const { client } = getTx();
      const mid = await member(client);
      const older = await claimAt(client, PID, mid, 'denied');
      const latest = await claimAt(client, PID, mid, 'denied');
      const plain = await claimAt(client, PID, mid, 'denied');
      await found(client, older, 'innocent', LOW);
      await found(client, latest, 'innocent', HIGH);
      expect(await confirmRefused(client, older)).toBe('not_most_recent');
      expect(await confirmRefused(client, plain)).toBe('not_closed');
      expect((await confirm(client, latest)).foundStepId).toBe(HIGH);
    });
  });

  describe('H5 — both arms', () => {
    it('⭐ on ONE claim: the District Admin\'s single release passes both; an EARLIER open helpline row does ⛔ block it and is consumed with it', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, 'denied');
      await closedForNoResponse(client, f, '2026-10-01T00:00:00Z');
      await confirm(client, f, 'helpline'); // before the flag: the no-response arm alone
      await found(client, f);
      // The helpline's row does ⛔ satisfy the found arm.
      await held(client, mid, f, 'member_found_alive');
      // ⭐ G14 — the app's routing bit answers for the no-response arm only, and that arm is satisfied.
      expect(await readRefileRequiresConfirmation(tx, PID, toMemberId(mid))).toBe(false);
      await confirm(client, f);
      const minted = await intake(client, mid);
      const rows = await tx.select().from(schema.claimRefileConfirmations).where(eq(schema.claimRefileConfirmations.closedClaimCaseId, f));
      expect(rows.map((r) => [r.foundStepId !== null, r.consumedByClaimCaseId])).toEqual(expect.arrayContaining([[true, minted.claimCaseId], [false, minted.claimCaseId]]));
      expect(rows).toHaveLength(2);
    });

    it('⭐ on ONE claim with ⛔ helpline row: the found-arm release alone satisfies the no-response arm too', async () => {
      const { client } = getTx();
      const mid = await member(client);
      const f = await claimAt(client, PID, mid, 'denied');
      await closedForNoResponse(client, f, '2026-10-01T00:00:00Z');
      await found(client, f);
      await confirm(client, f);
      expect((await intake(client, mid)).minted).toBe(true);
    });

    it('⭐ on TWO claims both are needed — F found LATER, an OLDER found claim the latest closed for no response: its helpline row is still recordable (H4), and the family can file', async () => {
      const { client, tx } = getTx();
      const mid = await member(client);
      const closed = await claimAt(client, PID, mid, 'denied');
      const f = await claimAt(client, PID, mid, 'denied');
      await closedForNoResponse(client, closed, '2026-10-02T00:00:00Z');
      await filedAt(client, f, '2026-09-01T00:00:00Z'); // filed EARLIER, found LATER
      await found(client, closed, 'innocent', LOW);
      await found(client, f, 'innocent', HIGH);
      await held(client, mid, f, 'member_found_alive'); // the found arm is named FIRST
      await confirm(client, f);
      await held(client, mid, closed, 'no_response'); // …then the other
      const helpline = await confirm(client, closed, 'helpline');
      expect(helpline).toMatchObject({ foundStepId: null, via: 'helpline' });
      const minted = await intake(client, mid);
      const rows = await tx.select().from(schema.claimRefileConfirmations).where(eq(schema.claimRefileConfirmations.deceasedMemberId, toMemberId(mid)));
      expect(rows.map((r) => r.consumedByClaimCaseId)).toEqual([minted.claimCaseId, minted.claimCaseId]);
    });

    it('a release recorded while the claim WAS F still satisfies the no-response arm once another claim is F', async () => {
      const { client } = getTx();
      const mid = await member(client);
      const closed = await claimAt(client, PID, mid, 'denied');
      const f = await claimAt(client, PID, mid, 'denied');
      await closedForNoResponse(client, closed, '2026-10-02T00:00:00Z');
      await filedAt(client, f, '2026-09-01T00:00:00Z');
      await found(client, closed, 'innocent', LOW);
      await confirm(client, closed); // `closed` is F here
      await found(client, f, 'innocent', HIGH);
      await held(client, mid, f, 'member_found_alive');
      await confirm(client, f);
      expect((await intake(client, mid)).minted).toBe(true);
    });
  });

  it('⭐ AC10 — the released member leaves and is erased: every such note becomes the sentinel (as `twt_app`), the record kept', async () => {
    const { client, tx } = getTx();
    const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
    const kekRef = { resourceName: 'fake:rtbf-6-22f-kek' };
    const field = { pariwarId: PID, fieldClass: CLAIM_REFILE_CONFIRMATION_FIELD_CLASS };
    const note = serializeEnvelope(await encryptTier1(Buffer.from('ZZ-RELEASE-NOTE', 'utf-8'), field, kms, kekRef));
    const mid = await member(client);
    const f = await claimAt(client, PID, mid, 'verifier_review', { bare: true });
    await found(client, f);
    const row = await confirm(client, f, 'district_admin', note);
    await anonymizeMember(tx, { kms, kekRef }, { memberId: toMemberId(mid), pariwarId: PID });
    const [after] = await tx.select().from(schema.claimRefileConfirmations).where(eq(schema.claimRefileConfirmations.confirmationId, row.confirmationId));
    expect(Buffer.from(await decryptTier1(parseEnvelope(after!.noteCiphertext), field, kms, kekRef)).toString('utf-8')).toBe(ANONYMIZED_SENTINEL);
    expect(after).toMatchObject({ via: 'district_admin', confirmedByDisplay: 'Asha Devi', foundStepId: row.foundStepId, consumedAt: null });
  });
});
