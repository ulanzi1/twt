// The Pariwar Admin's RETURN loop — live-DB integration (Story 6.18, AC5 + AC11).
//
// `2026-09-20-227` cl.10: *"If District Admin approves the verification, it goes to Pariwar Admin.
// If Pariwar Admin doesn't approve it goes back to District Admin for correction with Note.
// Thereafter District Admin will contact claimant regarding discrepancy and get it corrected. Then
// re-submit to Pariwar Admin."*
//
// ⭐⭐ THE TWO PROPERTIES THIS FILE EXISTS TO PROVE, and both are NEGATIVE:
//   (1) A RETURN IS NOT A DENIAL. ⛔ No claim event is minted, ⛔ no lifecycle state moves, ⛔ no
//       appeal flow (Story 6.16) starts, and the freeze is ⛔ not opened. A return that quietly
//       behaved like a denial would turn "we need you to fix a detail" into "your claim failed" —
//       the exact thing cl.10 rules out.
//   (2) A RETURN IS NOT A DEAD END (AC5). While it is live the helpline may correct the accounts
//       WHATEVER the claim's state, and the claim is uncommittable until the District Admin has
//       looked again.

import { randomUUID } from 'node:crypto';

import { and, eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { claimId as toClaimId, memberId as toMemberId } from '../../../src/ids/index.js';
import type { ClaimId, MemberId } from '../../../src/ids/index.js';
import {
  ClaimAwaitingCorrectionError,
  ClaimNotReturnableError,
  commitCycleFreeze,
  getCycleFreezePending,
  getLatestNomineeNameCheck,
  hasLiveReturnRow,
  listClaimsUnderCorrection,
  projectClaimState,
  readNomineeNameCheckFlagsBulk,
  recordClaimNomineeBankAccounts,
  resolveClaimCorrectionState,
  returnToDistrictAdmin,
  routeToR9,
  TrusteeDecisionConflictError,
  voteOnFrozenClaim,
} from '../../../src/claim/index.js';
import { cycleFreezeCommitId as toCommitId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  enterAppScope,
  seedClaim,
  seedMember,
  seedMemberPosting,
  seedNomineeNameCheck,
  seedRejectedDeathCertificate,
  seedContributionAmount,
} from '../_helpers.js';

const TRUSTEE = 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1';
const HELPLINE = 'd4d4d4d4-d4d4-d4d4-d4d4-d4d4d4d4d4d4';

type Client = ReturnType<typeof getTx>['client'];
type Tx = ReturnType<typeof getTx>['tx'];

const returnInput = (claimCaseId: ClaimId) => ({
  claimCaseId,
  pariwarId: PARIWAR_A,
  // `other` is the only code valid for a return — `-227` cl.10 asks for a NOTE, not a category.
  reasonCode: 'other' as const,
  rationaleCiphertext: 'enc:v1:the-holder-name-is-not-the-nominee',
  actorId: TRUSTEE,
  actorDisplay: 'Pariwar Admin One',
  actor: 'trustee' as const,
});

/** The R9 ROUTING shape — the other `claim_state_trustee_decisions` phase, mutually exclusive
 *  with a return by GUARD (⛔ not by the partial-unique index: the two write DIFFERENT phases). */
const routeInput = (claimCaseId: ClaimId) => ({
  claimCaseId,
  pariwarId: PARIWAR_A,
  reasonCode: 'r9_special_case' as const,
  rationaleCiphertext: 'enc:v1:this-is-an-r9-special-case',
  actorId: TRUSTEE,
  actorDisplay: 'Pariwar Admin One',
  actor: 'trustee' as const,
});

const voteInput = (claimCaseId: ClaimId, outcome: 'approved' | 'denied') => ({
  claimCaseId,
  pariwarId: PARIWAR_A,
  outcome,
  reasonCode: outcome === 'denied' ? ('standing_not_met' as const) : null,
  rationaleCiphertext: null,
  actorId: TRUSTEE,
  actorDisplay: 'Pariwar Admin One',
  actor: 'trustee' as const,
});

async function driveTo(
  client: Client,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
  target: 'verifier_review' | 'verifier_approved',
): Promise<void> {
  const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
    projectClaimState(client, {
      claimCaseId,
      pariwarId: PARIWAR_A,
      deceasedMemberId,
      intakeChannels: ['member_app'],
      claimantActorId: null,
      eventType: eventType as never,
      payload: { from_state: from, to_state: to, trigger: 'test', actor: 'system', ...extra },
      actorId: null,
    });
  await emit(null, 'intake_pending', 'claim.intake_initiated', {
    deceased_member_id: deceasedMemberId,
    intake_channel: 'member_app',
    claimant_actor_id: null,
  });
  await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
  await emit('intake_converged', 'documents_pending', 'claim.documents_received');
  await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', {
    selected_member_ids: [randomUUID()],
    metric_id: 'district_cohort_v1',
    metric_version: 1,
  });
  await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
  if (target === 'verifier_approved') {
    await emit('verifier_review', 'verifier_approved', 'claim.verifier_approved');
  }
}

/** The two-account payload every bank write in this file uses — one shape, so the CASES differ. */
const bankInput = (claimCaseId: ClaimId) => ({
  claimCaseId,
  pariwarId: PARIWAR_A,
  accounts: ([1, 2] as const).map((rank) => ({
    accountRank: rank,
    accountHolderNameCiphertext: `enc:v1:h-${rank}`,
    accountNumberCiphertext: `enc:v1:a-${rank}`,
    ifscCiphertext: `enc:v1:i-${rank}`,
    vpaCiphertext: null,
    nameDifferenceNoteCiphertext: null,
    bankName: 'HDFC Bank',
    branch: null,
    ifscValidated: true,
  })),
});

/** A helpline OPERATOR correction — the caller shape the third branch exists for. */
const correctionAt = (client: Client, claimCaseId: ClaimId, reason: string | null) =>
  recordClaimNomineeBankAccounts(client, {
    ...bankInput(claimCaseId),
    recordedByActor: HELPLINE,
    actor: 'operator',
    allowCorrection: true,
    correctionReason: reason,
  });

/** Move a claim into `state_trustee_freeze` — a state BOTH bank-write windows exclude. */
async function freeze(
  client: Client,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
  from: 'verifier_approved' | 'reversed',
): Promise<void> {
  await projectClaimState(client, {
    claimCaseId,
    pariwarId: PARIWAR_A,
    deceasedMemberId,
    intakeChannels: ['member_app'],
    claimantActorId: null,
    eventType: 'claim.state_trustee_frozen',
    payload: { from_state: from, to_state: 'state_trustee_freeze', trigger: 'test', actor: 'trustee' },
    actorId: null,
  });
}

/**
 * Drive a fresh claim all the way to `reversed` — the OTHER state tier-2 excludes and a check is
 * recordable in. The only route the state machine offers is through a denial and an appeal:
 * `verifier_review → denied → appeal_stage_1 → reversed` (`state.ts`).
 */
async function driveToReversed(
  client: Client,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<void> {
  await driveTo(client, claimCaseId, deceasedMemberId, 'verifier_review');
  const emit = (from: string, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
    projectClaimState(client, {
      claimCaseId,
      pariwarId: PARIWAR_A,
      deceasedMemberId,
      intakeChannels: ['member_app'],
      claimantActorId: null,
      eventType: eventType as never,
      payload: { from_state: from, to_state: to, trigger: 'test', actor: 'system', ...extra },
      actorId: null,
    });
  await emit('verifier_review', 'denied', 'claim.verifier_denied');
  await emit('denied', 'appeal_stage_1', 'claim.appeal_stage1_initiated');
  // ⚠ `decision` is REQUIRED and is the reducer's branch key — the ONE place it reads payload
  // content beyond `(state, type)`. The same event type also reaches `appeal_stage_2` and `denied`.
  await emit('appeal_stage_1', 'reversed', 'claim.appeal_stage1_reviewed', { decision: 'reversed' });
}

/** Drive a claim at `verifier_review` to the TERMINAL `denied` state. */
async function denyFromReview(client: Client, claimCaseId: ClaimId): Promise<void> {
  await projectClaimState(client, {
    claimCaseId,
    pariwarId: PARIWAR_A,
    deceasedMemberId: toMemberId(randomUUID()),
    intakeChannels: ['member_app'],
    claimantActorId: null,
    eventType: 'claim.verifier_denied' as never,
    payload: {
      from_state: 'verifier_review',
      to_state: 'denied',
      trigger: 'test',
      actor: 'system',
    },
    actorId: null,
  });
}

async function eventTypes(tx: Tx, claimCaseId: ClaimId): Promise<string[]> {
  const rows = await tx
    .select({ t: schema.eventsLog.eventType })
    .from(schema.eventsLog)
    .where(and(eq(schema.eventsLog.pariwarId, PARIWAR_A), eq(schema.eventsLog.streamId, claimCaseId)))
    .orderBy(schema.eventsLog.eventVersion);
  return rows.map((r) => r.t);
}

async function claimState(tx: Tx, claimCaseId: ClaimId): Promise<string | undefined> {
  const rows = await tx
    .select({ s: schema.claims.currentState })
    .from(schema.claims)
    .where(and(eq(schema.claims.pariwarId, PARIWAR_A), eq(schema.claims.claimCaseId, claimCaseId)));
  return rows[0]?.s;
}

// ⚠ SUITE-LEVEL TIMEOUT, matching every sibling live spec. `packages/domain/vitest.config.ts` sets
// ⛔ NO `testTimeout` (apps/api's does), and these suites do many `projectClaimState` round trips
// under full-suite parallelism — the exact shape recorded in
// [[project_known_livedb_test_failures]] as the cause of the timeout flakes, and `{ timeout: 20000 }`
// as their fix.
describe.skipIf(!hasDatabase)('Story 6.18 — the return loop (:5433)', () => {
  setupLiveDb();

  it('⭐ a RETURN mints NO event, moves NO state, opens NO freeze and starts NO appeal flow (AC11)', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    await driveTo(client, cid, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    const before = await eventTypes(tx, cid);
    const res = await returnToDistrictAdmin(client, returnInput(cid));

    // ⭐ The `routeToR9` signature: metadata only.
    expect(res.eventVersion).toBeNull();
    expect(res.claimState).toBe('verifier_approved');
    expect(await claimState(tx, cid)).toBe('verifier_approved');

    // ⛔ NOT ONE new event — not for the return, and none of the shapes a denial would produce.
    const after = await eventTypes(tx, cid);
    expect(after).toEqual(before);
    expect(after).not.toContain('claim.state_trustee_denied');
    expect(after).not.toContain('claim.denied_no_appeal');
    // ⚠ THE FREEZE MUST NOT OPEN: `voteOnFrozenClaim` emits this when acting from `verifier_approved`.
    // A return is the Pariwar Admin declining to advance the claim — it must not advance it.
    expect(after).not.toContain('claim.state_trustee_frozen');
    // ⛔ And no appeal flow started.
    expect(after.filter((t) => t.includes('appeal'))).toEqual([]);

    // The row itself: one live `correction_return` / `returned_for_correction`, ⛔ never `denied`.
    expect(res.decision.phase).toBe('correction_return');
    expect(res.decision.outcome).toBe('returned_for_correction');
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);
  });

  it('a return REQUIRES a reason code (and therefore the note) — `-227` cl.10', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    await driveTo(client, cid, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    await expect(
      returnToDistrictAdmin(client, { ...returnInput(cid), reasonCode: null }),
    ).rejects.toMatchObject({ name: 'TrusteeReasonCodeError' });
  });

  it('⛔ a return is refused after the claim is approved (the campaign is live)', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await voteOnFrozenClaim(client, voteInput(cid, 'approved'));
    await seedContributionAmount(client, PARIWAR_A);
    await commitCycleFreeze(client, {
      pariwarId: PARIWAR_A,
      commitId: toCommitId(randomUUID()),
      actorId: TRUSTEE,
      actorDisplay: 'Pariwar Admin One',
      actor: 'trustee',
    });
    expect(await claimState(tx, cid)).toBe('approved');

    await expect(returnToDistrictAdmin(client, returnInput(cid))).rejects.toBeInstanceOf(
      ClaimNotReturnableError,
    );
  });

  it('⭐ the WHOLE loop: DA approve → PA return → helpline correction → fresh check → PA approval', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    // (1) The Pariwar Admin returns it with a note.
    await returnToDistrictAdmin(client, returnInput(cid));

    // (2) ⛔ The vote is REFUSED while it is returned and unresubmitted — and the claim is unmoved.
    await expect(voteOnFrozenClaim(client, voteInput(cid, 'approved'))).rejects.toBeInstanceOf(
      ClaimAwaitingCorrectionError,
    );
    expect(await claimState(tx, cid)).toBe('verifier_approved');

    // (3) ⭐ The claim is UNCOMMITTABLE while returned. (It is not in `state_trustee_approved` yet,
    //     so the stronger assertion is the vote refusal above; this pins the derived flag itself.)
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);

    // (4) ⭐ THE HELPLINE CORRECTS THE ACCOUNTS AT `verifier_approved` — legal ONLY because a return
    //     is live (AC5's third branch). This is the step that makes the return not a dead end.
    await recordClaimNomineeBankAccounts(client, {
      claimCaseId: cid,
      pariwarId: PARIWAR_A,
      accounts: ([1, 2] as const).map((rank) => ({
        accountRank: rank,
        accountHolderNameCiphertext: `enc:v1:corrected-holder-${rank}`,
        accountNumberCiphertext: `enc:v1:acct-${rank}`,
        ifscCiphertext: `enc:v1:ifsc-${rank}`,
        vpaCiphertext: null,
        nameDifferenceNoteCiphertext: null,
        bankName: 'State Bank of India',
        branch: null,
        ifscValidated: true,
      })),
      recordedByActor: HELPLINE,
      actor: 'operator',
      allowCorrection: true,
      correctionReason: 'the District Admin asked for the holder name to be corrected',
    });

    // (5) The correction made the check STALE, so the vote is still refused — now because the
    //     District Admin has not looked again, which is exactly `-227` cl.12 / D5.
    //
    // ⚠⚠ THE TRANSACTION-CLOCK SIMULATION, and why it is FAITHFUL rather than a cheat.
    // `updated_at` and `decided_at` are both `defaultNow()`, and PG's `now()` is the TRANSACTION
    // timestamp — constant for the whole transaction. This spec runs inside ONE BEGIN/ROLLBACK, so
    // the correction above was stamped with the SAME instant as the return and did not actually
    // move the token. In PRODUCTION the return and the correction are separate HTTP requests and
    // therefore separate transactions, so their clocks always differ. Advancing the stamp here
    // reproduces the production fact the test is about; without it the test would assert a
    // behaviour that only the harness's single-transaction shape produces.
    // (Documented at `isNomineeNameCheckCurrent` and `isReturnedClaimResubmitted`.)
    await tx
      .update(schema.claimNomineeBankAccounts)
      .set({ updatedAt: new Date(Date.now() + 60_000) })
      .where(
        and(
          eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A),
          eq(schema.claimNomineeBankAccounts.claimCaseId, cid),
        ),
      );

    await expect(voteOnFrozenClaim(client, voteInput(cid, 'approved'))).rejects.toBeInstanceOf(
      ClaimAwaitingCorrectionError,
    );

    // (6) The District Admin re-checks ⇒ DERIVED resubmission. ⛔ No resubmit route, ⛔ no new key,
    //     ⛔ no District Admin write to the trustee table.
    //     ⚠ `reuseAccounts` — the check must be recorded against the CORRECTED rows; re-seeding them
    //     would reset `updated_at` and undo the very correction the check is about.
    await seedNomineeNameCheck(client, PARIWAR_A, cid, { reuseAccounts: true });

    // (7) The Pariwar Admin approves — and the SAME transaction supersedes the return row.
    const vote = await voteOnFrozenClaim(client, voteInput(cid, 'approved'));
    expect(vote.claimState).toBe('state_trustee_approved');
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(false);

    // The return row still EXISTS — superseded, never deleted. The transcript keeps the whole story.
    const rows = await tx
      .select()
      .from(schema.claimStateTrusteeDecisions)
      .where(
        and(
          eq(schema.claimStateTrusteeDecisions.pariwarId, PARIWAR_A),
          eq(schema.claimStateTrusteeDecisions.claimCaseId, cid),
          eq(schema.claimStateTrusteeDecisions.phase, 'correction_return'),
        ),
      );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.supersededAt).not.toBeNull();

    // ⛔ Across the WHOLE loop, still no denial and no appeal flow.
    const types = await eventTypes(tx, cid);
    expect(types).not.toContain('claim.state_trustee_denied');
    expect(types.filter((t) => t.includes('appeal'))).toEqual([]);
  });

  // ── Story 6.21a (T4; AC2) — a REJECTED certificate leaves the correction state EXACTLY as it was ─────
  it('⭐⭐ Story 6.21a T4 — a returned, corrected, re-checked claim: a REJECTED death certificate leaves `resolveClaimCorrectionState` exactly as it was (⛔ no 500, ⛔ no false "bank needs correcting")', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));
    await correctionAt(client, cid, 'the District Admin asked for the holder name to be corrected');
    await tx
      .update(schema.claimNomineeBankAccounts)
      .set({ updatedAt: new Date(Date.now() + 60_000) })
      .where(and(eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A), eq(schema.claimNomineeBankAccounts.claimCaseId, cid)));
    await seedNomineeNameCheck(client, PARIWAR_A, cid, { reuseAccounts: true });
    const without = await resolveClaimCorrectionState(tx, PARIWAR_A, cid, mid, 'verifier_approved');
    // NON-VACUITY: the bank half really IS resolved — a leak of the certificate error would flip this.
    expect(without.underCorrection).toBe(false);

    await seedRejectedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: cid });

    // ⭐ The inner helper (`isReturnedClaimResubmitted`) never sees the certificate conjunct (T4): identical.
    expect(await resolveClaimCorrectionState(tx, PARIWAR_A, cid, mid, 'verifier_approved')).toEqual(without);
  });

  // ── Story 6.20 (code review 2026-09-24b) — the 09-24 HIGH patch had ⛔ no regression test ─────────
  it('⭐⭐ a RETURNED, resubmitted claim whose determination a nominee correction then SUPERSEDED reads "not yet resubmitted" — typed, ⛔ never a throw', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));
    await correctionAt(client, cid, 'the District Admin asked for the holder name to be corrected');
    // The production clock fact (separate requests ⇒ separate transactions) — see the whole-loop test above.
    await tx
      .update(schema.claimNomineeBankAccounts)
      .set({ updatedAt: new Date(Date.now() + 60_000) })
      .where(and(eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A), eq(schema.claimNomineeBankAccounts.claimCaseId, cid)));
    await seedNomineeNameCheck(client, PARIWAR_A, cid, { reuseAccounts: true });
    // POSITIVE CONTROL — resubmitted: ⛔ not under correction.
    expect((await resolveClaimCorrectionState(tx, PARIWAR_A, cid, mid, 'verifier_approved')).underCorrection).toBe(false);

    // A nominee correction is applied ⇒ the live determination is SUPERSEDED (D7) — what the apply does.
    await tx.execute(
      sql`UPDATE nominee_determinations SET superseded_at = now(), superseded_reason = 'correction_applied'
           WHERE claim_case_id = ${cid} AND superseded_at IS NULL`,
    );

    // ⭐ The shared "under correction?" answer RESOLVES (it used to throw `NomineeDeterminationRequiredError`
    // out of `isReturnedClaimResubmitted` — a 500 on the nominee-bank and name-check reads) …
    const state = await resolveClaimCorrectionState(tx, PARIWAR_A, cid, mid, 'verifier_approved');
    expect(state).toMatchObject({ hasLiveReturn: true, underCorrection: true });
    // … and the Trustee's vote is refused as AWAITING CORRECTION — pinned to the one error the path raises
    // (adversarial review 2026-09-24b: accepting `NomineeDeterminationRequiredError` too accepted the very
    // escape this test exists to catch).
    await expect(voteOnFrozenClaim(client, voteInput(cid, 'approved'))).rejects.toBeInstanceOf(ClaimAwaitingCorrectionError);
  });

  // ── AC5 — THE BANK WRITER'S THIRD BRANCH, exercised on every axis that reaches it ─────────
  //
  // ⚠⚠ THIS BLOCK REPLACES A TEST THAT SAID THE OPPOSITE OF WHAT IT ASSERTED (code review
  // 2026-09-22). It was titled *"⛔ a helpline correction at `verifier_approved` is REFUSED when no
  // return is live (AC5)"* and ended in `.resolves.toBeDefined()` — its own comment conceded
  // *"`verifier_approved` IS the tier-2 window, so this one succeeds"*. ⭐ A reader scanning titles
  // would have come away believing a refusal was proven that ⛔ never was. The behaviour was right;
  // the NAME was a false claim about the system, which is the worse of the two defects.
  //
  // ⭐ THE BRANCH HAS THREE INDEPENDENT INPUTS and the old suite exercised ⛔ only one path through
  // them (`hasLiveReturn` at `state_trustee_freeze`):
  //   · WHICH HALF of `underCorrection` is true — the Pariwar Admin's live RETURN ROW, or the
  //     District Admin's `does_not_match` CHECK. ⚠ The check half is AC5's own worked example and
  //     had ⛔ no test at all.
  //   · THE CLAIM'S STATE — barred (`denied`/`approved`/`settled`) vs anything else.
  //   · `allowCorrection` — the operator's flag; the MEMBER route passes `false` and must ⛔ not
  //     be able to ride the exception.

  it("⚠⚠ AC11 — the DOMAIN writer accepts a return with ⛔ NO note; ⛔ only the CONTRACT refuses it", async () => {
    // ⚠⚠ THIS PINS CURRENT BEHAVIOUR AND ⛔ DOES NOT ENDORSE IT — and I found the gap by writing
    // the test the review asked for, which I expected to pass.
    //
    // `2026-09-20-227` cl.10 says a claim goes back *"with Note"*, and `other` is the ⛔ only valid
    // reason code PRECISELY BECAUSE the explanation lives in the rationale. The **contract**
    // enforces it — `CycleFreezeDecisionRequest`'s `superRefine` requires the rationale on `other`,
    // and its own comment says *"A return with no note is precisely what `-227` cl.10 forbids"*.
    // ⚠ The DOMAIN writer does ⛔ NOT re-check it: `returnToDistrictAdmin` validates the state, the
    // exclusions and the conflict, and ⛔ never the rationale.
    //
    // ⇒ TODAY the gap is UNREACHABLE over HTTP (the boundary refuses first), so this is
    // defence-in-depth that is missing, ⛔ not a live defect
    // ([[feedback_trace_reachability_before_escalating]]). ⚠ It becomes reachable the moment a
    // SECOND caller appears — a job, a backfill, a migration — and what it would write is a claim
    // sent back with ⛔ no instruction: the District Admin told to fix something and ⛔ not told
    // what, while the family waits for the round trip. ⭐ Recorded in `deferred-work.md`.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    // ⚠ CURRENT BEHAVIOUR: it succeeds. If this ever starts REJECTING, the domain gained the
    // revalidation and this test should become the assertion that it does.
    await returnToDistrictAdmin(client, { ...returnInput(cid), rationaleCiphertext: null });
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);

    // ⭐ …and the row really carries a NULL rationale — ⛔ not an empty string the reader could at
    // least distinguish from "never asked".
    const rows = await tx
      .select({ r: schema.claimStateTrusteeDecisions.rationaleCiphertext })
      .from(schema.claimStateTrusteeDecisions)
      .where(
        and(
          eq(schema.claimStateTrusteeDecisions.pariwarId, PARIWAR_A),
          eq(schema.claimStateTrusteeDecisions.claimCaseId, cid),
          eq(schema.claimStateTrusteeDecisions.phase, 'correction_return'),
        ),
      );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.r, 'the writer invented a rationale rather than storing null').toBeNull();
  });

  it('⭐ AC5 — at `verifier_approved` the TIER-2 window already permits it, return or no return', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    await driveTo(client, cid, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    // ⭐ THE HONEST STATEMENT of what this state proves: `verifier_approved` is
    // `NOMINEE_BANK_ADMIN_CORRECTION_STATES`, so the write is authorised by the ORDINARY tier-2
    // branch and the third branch is ⛔ never consulted. ⇒ this case can say ⛔ nothing about the
    // return exception, and it no longer pretends to. The sharp cases are the freeze / reversed
    // ones below, which tier-2 excludes.
    await expect(correctionAt(client, cid, 'routine tier-2 correction')).resolves.toBeDefined();

    // ⭐ And the reason stays mandatory here exactly as in the third branch — the two paths agree.
    await expect(correctionAt(client, cid, null)).rejects.toMatchObject({
      name: 'NomineeBankCorrectionReasonRequiredError',
    });
  });

  it("⭐⭐ AC5 — the DA's `does_not_match` ALONE unlocks the correction at `state_trustee_freeze` (⛔ no return)", async () => {
    // ⚠⚠ THIS IS AC5's OWN WORKED EXAMPLE AND IT HAD ⛔ NO TEST. Chunk 1's P2 finding was exactly
    // this: the branch used to test `hasLiveReturnRow` alone, so a District Admin recording
    // `does_not_match` at a non-writable state threw `NomineeBankClaimNotCollectableError` while
    // the filer-facing flag was telling the operator to go and correct the details.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await freeze(client, cid, mid, 'verifier_approved');
    expect(await claimState(tx, cid)).toBe('state_trustee_freeze');

    // ⭐ POSITIVE CONTROL FIRST — with a PASSING check the freeze state refuses, so the success
    // below is attributable to the verdict and ⛔ not to the state being writable all along.
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await expect(correctionAt(client, cid, 'nothing is wrong yet')).rejects.toMatchObject({
      name: 'NomineeBankClaimNotCollectableError',
    });

    // ⭐ Now the District Admin says the names do not match. ⛔ No return row exists.
    await seedNomineeNameCheck(client, PARIWAR_A, cid, {
      verdicts: ['matches', 'does_not_match'],
      reuseAccounts: true,
    });
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(false);
    await expect(correctionAt(client, cid, 'holder name corrected on the DA note')).resolves.toBeDefined();
  });

  it("⭐ AC5 — the same holds at `reversed`, the other state tier-2 excludes", async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveToReversed(client, cid, mid);
    expect(await claimState(tx, cid)).toBe('reversed');

    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await expect(correctionAt(client, cid, 'nothing is wrong yet')).rejects.toMatchObject({
      name: 'NomineeBankClaimNotCollectableError',
    });

    await seedNomineeNameCheck(client, PARIWAR_A, cid, {
      verdicts: ['does_not_match', 'matches'],
      reuseAccounts: true,
    });
    await expect(correctionAt(client, cid, 'corrected after the reversal')).resolves.toBeDefined();
  });

  it('⭐⭐ a live return does ⛔ NOT unlock a TERMINAL claim — `denied` is barred outright', async () => {
    // ⭐ REACHABLE, ⛔ not hypothetical: a return may be opened at `state_trustee_freeze`
    // (`TRUSTEE_RETURNABLE_STATES`), and R9 may then deny the claim from that same state
    // (`state.ts`: state_trustee_freeze --claim.r9_outcome--> denied). The row stays live, because
    // ⛔ only a VOTE supersedes it. ⇒ the state window (the resolver's allowlist since 2026-09-23b;
    // a denylist before) is the ⛔ only thing standing between
    // a live governance row and a write on a dead claim.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await freeze(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));

    // ⛔ NON-VACUITY: the exception really is open right now — otherwise the refusal after the
    // denial would be proving the state machine, ⛔ not the barred-states guard.
    await expect(correctionAt(client, cid, 'open while frozen')).resolves.toBeDefined();
    await seedNomineeNameCheck(client, PARIWAR_A, cid, {
      verdicts: ['matches', 'does_not_match'],
      reuseAccounts: true,
    });

    await projectClaimState(client, {
      claimCaseId: cid,
      pariwarId: PARIWAR_A,
      deceasedMemberId: mid,
      intakeChannels: ['member_app'],
      claimantActorId: null,
      eventType: 'claim.r9_outcome' as never,
      payload: {
        from_state: 'state_trustee_freeze',
        to_state: 'denied',
        trigger: 'test',
        actor: 'trustee',
        // ⚠ The R9 payload is `.strict()` and carries the panel's provenance — all six are required.
        outcome: 'denied',
        clause_id: 'niy.r9.a',
        clause_version_id: randomUUID(),
        voting_requirement: 'majority',
        approve_count: 1,
        deny_count: 4,
      },
      actorId: null,
    });
    expect(await claimState(tx, cid)).toBe('denied');
    // ⭐ The row is STILL live — the refusal below is the state window, ⛔ not a closed exception.
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);

    await expect(correctionAt(client, cid, 'too late')).rejects.toMatchObject({
      name: 'NomineeBankClaimNotCollectableError',
    });
  });

  it('⛔ …and the same at `approved`, the other reachable terminal state', async () => {
    // ⭐ The OTHER half of `NOMINEE_BANK_CORRECTION_BARRED_STATES`. Also reachable with the row
    // live: `state_trustee_freeze --r9_outcome--> state_trustee_approved --claim.approved-->
    // approved`. ⚠ `settled` is barred by the same constant and is ⛔ not exercised: it is one more
    // hop past this and adds ⛔ no branch — recorded so the omission is a choice, ⛔ not a gap.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await freeze(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));
    await expect(correctionAt(client, cid, 'open while frozen')).resolves.toBeDefined();

    const emit = (from: string, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
      projectClaimState(client, {
        claimCaseId: cid,
        pariwarId: PARIWAR_A,
        deceasedMemberId: mid,
        intakeChannels: ['member_app'],
        claimantActorId: null,
        eventType: eventType as never,
        payload: { from_state: from, to_state: to, trigger: 'test', actor: 'trustee', ...extra },
        actorId: null,
      });
    await emit('state_trustee_freeze', 'state_trustee_approved', 'claim.r9_outcome', {
      outcome: 'approved',
      clause_id: 'niy.r9.a',
      clause_version_id: randomUUID(),
      voting_requirement: 'majority',
      approve_count: 4,
      deny_count: 1,
    });
    await emit('state_trustee_approved', 'approved', 'claim.approved');
    expect(await claimState(tx, cid)).toBe('approved');
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);

    await expect(correctionAt(client, cid, 'too late')).rejects.toMatchObject({
      name: 'NomineeBankClaimNotCollectableError',
    });
  });

  it('⭐ a live R9 ROUTING row and a live return cannot coexist — proven, ⛔ not assumed', async () => {
    // ⚠⚠ THE REVIEW ASKED FOR *"the row-alone branch … with a live R9 routing row"*. ⭐ That state
    // is UNREACHABLE, and this asserts the unreachability rather than writing a test that would
    // have to fabricate it ([[feedback_trace_reachability_before_escalating]]). `routeToR9` and
    // `returnToDistrictAdmin` are mutually exclusive by GUARD (`hasLiveReturnRow` /
    // `hasLiveRoutedRow`), ⛔ not by the partial-unique index — they write different phases, so the
    // index would happily hold both. The concurrent version of this is proved in
    // `nominee-name-check-return-concurrency.spec.ts`; this is the sequential half, both ways round.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);

    const a = toClaimId(randomUUID());
    const am = toMemberId(randomUUID());
    await driveTo(client, a, am, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, a);
    await returnToDistrictAdmin(client, returnInput(a));
    // ⭐ The TYPED error, ⛔ not `rejects.toThrow()`: a bare throw-assertion passes on a seeding
    // bug, a scope error or a 23505 escaping raw — none of which is the exclusion guard.
    await expect(
      routeToR9(client, routeInput(a)),
      'R9 routing slipped past a live return',
    ).rejects.toMatchObject({ name: 'TrusteeExclusionConflictError' });

    const b = toClaimId(randomUUID());
    const bm = toMemberId(randomUUID());
    await driveTo(client, b, bm, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, b);
    await routeToR9(client, routeInput(b));
    await expect(
      returnToDistrictAdmin(client, returnInput(b)),
      'a return slipped past a live R9 routing row',
    ).rejects.toMatchObject({ name: 'TrusteeExclusionConflictError' });

    // ⛔ NON-VACUITY: each first write really landed, so the refusals are exclusion and ⛔ not two
    // claims that were never set up.
    expect(await hasLiveReturnRow(tx, PARIWAR_A, a)).toBe(true);
    expect(await hasLiveReturnRow(tx, PARIWAR_A, b)).toBe(false);
  });

  it('⛔ `allowCorrection: false` cannot ride the exception — the MEMBER route stays shut', async () => {
    // ⚠ The member app's own bank route passes `allowCorrection: false`. If the third branch keyed
    // on the governance row ALONE, a returned claim would quietly become member-writable at any
    // state — including states the member can ⛔ never write in.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await freeze(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);

    await expect(
      recordClaimNomineeBankAccounts(client, {
        ...bankInput(cid),
        recordedByActor: HELPLINE,
        actor: 'member',
        allowCorrection: false,
        correctionReason: null,
      }),
    ).rejects.toMatchObject({ name: 'NomineeBankClaimNotCollectableError' });

    // ⭐ POSITIVE CONTROL — the very same claim, same instant, with the operator's flag: permitted.
    // Without this the refusal above could be the state, the check, or anything else.
    await expect(correctionAt(client, cid, 'operator correction')).resolves.toBeDefined();
  });

  it('⭐ corrected but ⛔ NOT re-checked — the exception stays OPEN (the half D4 got wrong)', async () => {
    // ⭐⭐ THE PROPERTY D4's SPEC SENTENCE GOT WRONG. It said the record *"closes when the corrected
    // accounts are written"*. It does ⛔ not: writing them leaves the exception wide open, which is
    // what this asserts. The CLOSING half — corrected AND re-checked — is ⛔ NOT PROVABLE ON THIS
    // HARNESS and lives in `nominee-name-check-return-concurrency.spec.ts`; see the note below.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await freeze(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));

    await expect(correctionAt(client, cid, 'first correction')).resolves.toBeDefined();
    await expect(correctionAt(client, cid, 'and again, still open')).resolves.toBeDefined();
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid), 'the row must OUTLIVE the writes').toBe(true);
  });

  // ⚠⚠⚠ WHY "ONCE RESUBMITTED THE EXCEPTION IS CLOSED" IS ⛔ NOT TESTED IN THIS FILE, recorded
  // rather than quietly dropped ([[feedback_record_unattested_no_backfill]]).
  //
  // I wrote that test here first and it FAILED — the correction succeeded where it should have been
  // refused. ⭐ The cause is ⛔ not the code: `isReturnedClaimResubmitted` requires
  // `accounts.every(updated_at > return.decided_at)`, and BOTH columns default to `now()`, which in
  // Postgres is TRANSACTION-START time, ⛔ not wall clock. Verified against the live DB:
  // `now()` returned the identical value 50 ms apart inside one transaction, while
  // `clock_timestamp()` advanced. ⇒ inside `setupLiveDb()` + `getTx()`'s single BEGIN the return row
  // and every later account rewrite carry the SAME stamp, `>` is false, and the resubmission can
  // ⛔ never be detected. The harness, ⛔ not the invariant, is what fails.
  //
  // ⇒ the proof lives in `nominee-name-check-return-concurrency.spec.ts`, whose own-committing
  // transactions give the two writes genuinely different `now()` values.
  // ⚠ This is the SAME root cause as the carried residual *"the return-resubmission ordering
  // compares transaction-START clocks"* in `deferred-work.md` — ⛔ not a new defect, and ⛔ not
  // discharged by moving the test.

  it('⭐ the helpline correction succeeds at `state_trustee_freeze` ONLY while a return is live', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    // Put the claim into the freeze — a state BOTH bank-write windows exclude.
    await projectClaimState(client, {
      claimCaseId: cid,
      pariwarId: PARIWAR_A,
      deceasedMemberId: mid,
      intakeChannels: ['member_app'],
      claimantActorId: null,
      eventType: 'claim.state_trustee_frozen',
      payload: {
        from_state: 'verifier_approved',
        to_state: 'state_trustee_freeze',
        trigger: 'test',
        actor: 'trustee',
      },
      actorId: null,
    });
    expect(await claimState(tx, cid)).toBe('state_trustee_freeze');

    const correction = () =>
      recordClaimNomineeBankAccounts(client, {
        claimCaseId: cid,
        pariwarId: PARIWAR_A,
        accounts: ([1, 2] as const).map((rank) => ({
          accountRank: rank,
          accountHolderNameCiphertext: `enc:v1:h-${rank}`,
          accountNumberCiphertext: `enc:v1:a-${rank}`,
          ifscCiphertext: `enc:v1:i-${rank}`,
          vpaCiphertext: null,
          nameDifferenceNoteCiphertext: null,
          bankName: 'HDFC Bank',
          branch: null,
          ifscValidated: true,
        })),
        recordedByActor: HELPLINE,
        actor: 'operator',
        allowCorrection: true,
        correctionReason: 'corrected after the return',
      });

    // ⛔ REFUSED with no live return — the window constant is genuinely not widened.
    await expect(correction()).rejects.toMatchObject({ name: 'NomineeBankClaimNotCollectableError' });

    // ⭐ PERMITTED once the Pariwar Admin has returned the claim. The live governance row, not the
    // state, is what authorises the write — the deliberate first this story records.
    await returnToDistrictAdmin(client, returnInput(cid));
    await expect(correction()).resolves.toBeDefined();
  });

  it('⭐ AC8 — the cycle-freeze read carries the difference REASON CODES, and never a name', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid, {
      verdicts: ['matches', 'clerical_difference'],
      clericalReasons: [null, 'married_name'],
    });

    // ⚠⚠ THE PLANT IS LOAD-BEARING, AND IT WAS MISSING (code review 2026-09-22). This test used to
    // assert `not.toContain('Asha')` while ⛔ NO fixture anywhere planted that string — the seeded
    // ciphertexts are `enc:v1:holder-N`. ⇒ that half of the assertion could ⛔ never fail, and a
    // read that copied the stored holder column straight into the row would have passed it
    // ([[feedback_gate_scope_semantic_coverage]] — a green that has never been seen red).
    // ⭐ So the name is planted INTO the stored column first. It is deliberately ⛔ NOT a real
    // encryption: this layer ⛔ never decrypts, so the strongest thing the DOMAIN can prove is that
    // the read does not pass the STORED bytes through. The decrypted-plaintext leg belongs to an
    // API test with a real envelope ([[feedback_record_unattested_no_backfill]] — say what is
    // proven here, ⛔ not what sounds stronger).
    const PLANTED_NAME = 'Asha Devi';
    await tx
      .update(schema.claimNomineeBankAccounts)
      .set({ accountHolderNameCiphertext: `enc:v1:${PLANTED_NAME}` })
      .where(
        and(
          eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A),
          eq(schema.claimNomineeBankAccounts.claimCaseId, cid),
        ),
      );
    // ⛔ NON-VACUITY: the plant actually landed. Without this the assertion below is back to
    // proving nothing, just more elaborately.
    const planted = await tx
      .select({ h: schema.claimNomineeBankAccounts.accountHolderNameCiphertext })
      .from(schema.claimNomineeBankAccounts)
      .where(
        and(
          eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A),
          eq(schema.claimNomineeBankAccounts.claimCaseId, cid),
        ),
      );
    expect(planted.length).toBe(2);
    expect(planted.every((r) => r.h.includes(PLANTED_NAME))).toBe(true);

    const pending = await getCycleFreezePending(tx, PARIWAR_A);
    const row = pending.readyToFreeze.find((c) => c.claimCaseId === String(cid));
    expect(row).toBeDefined();
    // ⭐ The highlight rides the surface's OWN read (AC8) — codes only.
    expect(row!.nameDifferenceReasons).toEqual(['married_name']);
    // ⭐ And carries ⛔ no name: the whole row is scanned, ⛔ not just the flag.
    const dump = JSON.stringify(row);
    expect(dump).not.toContain('holder');
    expect(dump, 'the cycle-freeze row carried the stored holder bytes through').not.toContain(
      PLANTED_NAME,
    );
  });

  it('⭐ AC8 — a claim whose check recorded NO difference carries an empty flag', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    await driveTo(client, cid, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    const pending = await getCycleFreezePending(tx, PARIWAR_A);
    const row = pending.readyToFreeze.find((c) => c.claimCaseId === String(cid));
    expect(row!.nameDifferenceReasons).toEqual([]);
    expect(row!.underCorrection).toBe(false);
  });

  // ── AC8's two qualifiers, pinned on the R9 reads' producer (code review 2026-09-23) ─────────
  //
  // ⚠ `readNomineeNameCheckFlagsBulk` serves the R9 queue AND panel (`claims.r9-voting.handlers.ts`)
  // as well as this surface, and ⛔ nothing tested its STALE or NON-PASSING branch — those were
  // pinned only on the verifier console's separate derivation. The admin R9 test that claimed them
  // mocks `[]` and could ⛔ never fail on either.
  it('⭐ AC8 — a STALE check carries ⛔ NO flag, even though it recorded a difference', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid, {
      verdicts: ['matches', 'clerical_difference'],
      clericalReasons: [null, 'married_name'],
    });
    const refs = [{ claimCaseId: cid, deceasedMemberId: mid }];

    // ⛔ NON-VACUITY: the same claim DOES carry the flag while the check is current.
    const before = (await readNomineeNameCheckFlagsBulk(tx, PARIWAR_A, refs)).get(String(cid));
    expect(before!.differenceReasons).toEqual(['married_name']);

    // The bank details move after the check — the check no longer describes them.
    await tx
      .update(schema.claimNomineeBankAccounts)
      .set({ updatedAt: new Date(Date.now() + 60_000) })
      .where(
        and(
          eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A),
          eq(schema.claimNomineeBankAccounts.claimCaseId, cid),
          eq(schema.claimNomineeBankAccounts.accountRank, 1),
        ),
      );

    const after = (await readNomineeNameCheckFlagsBulk(tx, PARIWAR_A, refs)).get(String(cid));
    expect(after!.currentAndPassing).toBe(false);
    expect(after!.differenceReasons, 'a STALE check still raised the AC8 flag').toEqual([]);
  });

  it('⭐ AC8 — a NON-PASSING check (a difference beside a `does_not_match`) carries ⛔ NO flag', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid, {
      verdicts: ['clerical_difference', 'does_not_match'],
      clericalReasons: ['married_name', null],
    });

    const flags = (
      await readNomineeNameCheckFlagsBulk(tx, PARIWAR_A, [{ claimCaseId: cid, deceasedMemberId: mid }])
    ).get(String(cid));
    // ⛔ NON-VACUITY: the check IS current — it is excluded for failing, ⛔ not for being stale.
    expect(flags!.checkSendsBack).toBe(true);
    expect(flags!.currentAndPassing).toBe(false);
    expect(flags!.differenceReasons, 'a non-passing check still raised the AC8 flag').toEqual([]);
  });

  // ── THE RETURNABLE MATRIX — every state, ⛔ not the two that happened to be written ─────────
  //
  // ⚠⚠ ⛔ ONLY `verifier_approved` and `state_trustee_freeze` were exercised (code review
  // 2026-09-22). `TRUSTEE_RETURNABLE_STATES` has THREE members and the lifecycle has many more, so
  // the window was asserted from the inside and ⛔ never from its edges. ⭐ A window tested ⛔ only
  // where it is open says ⛔ nothing about where it must be shut.
  it('⭐ AC11 — `reversed` IS returnable: the third member of the window, previously untested', async () => {
    // ⭐ WHY IT BELONGS IN THE WINDOW: an appeal reversal puts the claim back in front of the
    // Pariwar Admin, so the bank details are decided again — and that is exactly when a holder
    // name can need sending back. Leaving it out would make a reversal a one-way door.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveToReversed(client, cid, mid);
    await seedNomineeNameCheck(client, PARIWAR_A, cid);

    await returnToDistrictAdmin(client, returnInput(cid));
    expect(await hasLiveReturnRow(tx, PARIWAR_A, cid)).toBe(true);
    // ⭐ And the claim did ⛔ NOT move — a return is ⛔ never a state change (cl.10).
    expect(await claimState(tx, cid)).toBe('reversed');
  });

  // ── D3 — ATTRIBUTION, at the DOMAIN layer ──────────────────────────────────────────────────
  it('⭐⭐ D3 — a recorded check reads back with a NON-EMPTY actor display', async () => {
    // ⚠⚠ ⛔ NOTHING READ A CHECK BACK AND ASSERTED THIS (code review 2026-09-22). Before D3 the
    // field was ALWAYS `''` — the writer took `?? ''` — so ⛔ no check was ever attributed to
    // anybody, on a surface whose entire premise is *a NAMED human read the two names*. ⭐ A
    // defect that writes an empty string is invisible to every test that ⛔ never reads it back.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_review');
    await seedNomineeNameCheck(client, PARIWAR_A, cid, { actorDisplay: 'Anita Kumari (District Admin)' });

    const check = await getLatestNomineeNameCheck(tx, PARIWAR_A, cid);
    expect(check, 'no check was recorded').not.toBeNull();
    // ⚠ 2026-09-22 (code review): a separate `.not.toBe('')` assertion used to follow this line —
    // logically subsumed by the equality below (if the exact-match assertion passes, the non-empty
    // one cannot independently fail), so it was dead weight in THIS test. Removed. ⚠ Checked, not
    // assumed: the API-layer sibling (`apps/api/tests/integration/claims/nominee-name-check.spec.ts`)
    // carries the identical pair on the SAME literal actor display — so that sibling has the same
    // redundancy, not a genuinely different fixture; it is left alone here as out of this patch's
    // file scope, not because it is actually independent.
    expect(check!.checkedByActorDisplay, 'the check is attributed to NOBODY').toBe('Anita Kumari (District Admin)');
  });

  it('⛔ D1 — a RETURN from `state_trustee_approved` is REFUSED (the dead end this story closed)', async () => {
    // ⚠⚠ THIS TEST REPLACES ONE THAT ASSERTED THE OPPOSITE, and the reversal is the point
    // (code review 2026-09-20, D1 = option A). The pre-commit window looked returnable — cl.4 makes
    // the approval final only at commit — but a return written there could ⛔ NEVER be cleared:
    // `voteOnFrozenClaim` (the only code that supersedes a return row) refuses the state, and
    // `NOMINEE_NAME_CHECK_RECORDABLE_STATES` excludes it, so the District Admin could not record
    // the fresh check resubmission is derived from. The claim would be stuck with no exit at all,
    // which is exactly the dead end AC5 forbids.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    await driveTo(client, cid, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await voteOnFrozenClaim(client, voteInput(cid, 'approved'));
    expect(await claimState(tx, cid)).toBe('state_trustee_approved');

    await expect(returnToDistrictAdmin(client, returnInput(cid))).rejects.toMatchObject({
      name: 'ClaimNotReturnableError',
    });
  });

  it('⭐ a claim under correction is EXCLUDED from the commit set (AC11) — with a POSITIVE control', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);

    // ⚠⚠ THE SETUP IS NOW A REACHABLE ONE. The previous version returned the claim from
    // `state_trustee_approved`, which D1 refuses — so it would have thrown before reaching the
    // assertion. A return at `state_trustee_freeze` is the real shape: the Pariwar Admin opens the
    // freeze and sends the claim back instead of voting it through.
    const returned = toClaimId(randomUUID());
    await driveTo(client, returned, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, returned);
    await returnToDistrictAdmin(client, returnInput(returned));

    // ⭐⭐ THE POSITIVE CONTROL, WITHOUT WHICH THIS TEST PROVED NOTHING. An identical claim with
    // ⛔ no return row MUST be committed — otherwise the assertion below would pass just as happily
    // if `commitCycleFreeze` committed nothing at all, or threw, or the whole candidate query were
    // broken. A negative-only exclusion test is indistinguishable from a no-op.
    const ordinary = toClaimId(randomUUID());
    await driveTo(client, ordinary, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, ordinary);
    await voteOnFrozenClaim(client, voteInput(ordinary, 'approved'));
    expect(await claimState(tx, ordinary)).toBe('state_trustee_approved');

    await seedContributionAmount(client, PARIWAR_A);
    const res = await commitCycleFreeze(client, {
      pariwarId: PARIWAR_A,
      commitId: toCommitId(randomUUID()),
      actorId: TRUSTEE,
      actorDisplay: 'Pariwar Admin One',
      actor: 'trustee',
    });

    expect(res.committedClaimIds).toContain(String(ordinary));
    expect(res.committedClaimIds).not.toContain(String(returned));
    // ⛔ The returned claim is not approved, and ⛔ not denied — it waits for a correction.
    expect(await claimState(tx, returned)).toBe('verifier_approved');
    expect(await eventTypes(tx, returned)).not.toContain('claim.approved');
  });

  it('⛔ the RETURNABLE matrix — `verifier_review` and `denied` are REFUSED', async () => {
    // ⚠ Only `verifier_approved` and `state_trustee_freeze` were ever exercised, i.e. only the
    // states that ALLOW a return. The states that must REFUSE one were exercised nowhere, so
    // `TRUSTEE_RETURNABLE_STATES` could have been widened by accident and every test stayed green.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);

    // Mid-verification: the District Admin has not finished, so there is nothing to send back.
    const inReview = toClaimId(randomUUID());
    await driveTo(client, inReview, toMemberId(randomUUID()), 'verifier_review');
    await expect(
      returnToDistrictAdmin(client, returnInput(inReview)),
      "a return from 'verifier_review' must be refused",
    ).rejects.toMatchObject({ name: 'ClaimNotReturnableError' });
    // ⛔ …and ⛔ NOTHING was written (added 2026-09-22). A refusal that still opened a row would
    // strand the claim under a correction record nothing can clear — the worse half of the defect,
    // and the half a throw-assertion alone ⛔ cannot see.
    expect(await hasLiveReturnRow(tx, PARIWAR_A, inReview)).toBe(false);

    // ⛔ AND A TERMINAL CLAIM. A denied claim has its own governed route (the appeal flow, 6.16);
    // returning it would put a live correction record on a claim nothing can clear.
    const denied = toClaimId(randomUUID());
    await driveTo(client, denied, toMemberId(randomUUID()), 'verifier_review');
    await denyFromReview(client, denied);
    expect(await claimState(tx, denied)).toBe('denied');
    await expect(
      returnToDistrictAdmin(client, returnInput(denied)),
      "a return from 'denied' must be refused",
    ).rejects.toMatchObject({ name: 'ClaimNotReturnableError' });
    expect(await hasLiveReturnRow(tx, PARIWAR_A, denied)).toBe(false);
  });

  // ── Code review 2026-09-23b ────────────────────────────────────────────────────────────────

  it('⭐ a SECOND return after a resubmission is ACCEPTED — the loop repeats (`-230` cl.2); before one, it is a 409', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    await returnToDistrictAdmin(client, returnInput(cid));

    // ⛔ UNRESUBMITTED — the claim is already with the District Admin: still a 409.
    await expect(returnToDistrictAdmin(client, returnInput(cid))).rejects.toBeInstanceOf(
      TrusteeDecisionConflictError,
    );

    // Corrected + re-checked (the transaction-clock simulation of the whole-loop test above).
    await correctionAt(client, cid, 'the District Admin asked for it');
    await tx
      .update(schema.claimNomineeBankAccounts)
      .set({ updatedAt: new Date(Date.now() + 60_000) })
      .where(
        and(
          eq(schema.claimNomineeBankAccounts.pariwarId, PARIWAR_A),
          eq(schema.claimNomineeBankAccounts.claimCaseId, cid),
        ),
      );
    await seedNomineeNameCheck(client, PARIWAR_A, cid, { reuseAccounts: true });

    // ⭐ The Pariwar Admin is still not satisfied — a SECOND return now lands.
    await expect(returnToDistrictAdmin(client, returnInput(cid))).resolves.toBeDefined();

    const rows = await tx
      .select()
      .from(schema.claimStateTrusteeDecisions)
      .where(
        and(
          eq(schema.claimStateTrusteeDecisions.pariwarId, PARIWAR_A),
          eq(schema.claimStateTrusteeDecisions.claimCaseId, cid),
          eq(schema.claimStateTrusteeDecisions.phase, 'correction_return'),
        ),
      );
    // Two rows: the first SUPERSEDED (kept, never deleted), exactly ONE live.
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.supersededAt === null)).toHaveLength(1);
    expect(await claimState(tx, cid)).toBe('verifier_approved');
  });

  it('⛔ a DENIED claim under APPEAL is ⛔ not "under correction" — its accounts are not rewritable (the state window)', async () => {
    // ⭐ REACHABLE: the District Admin records `does_not_match` at `verifier_review`, the verifier
    // DENIES (a deny is never gated), the family appeals. The check stays current, so before
    // 2026-09-23b the denylist (`denied`/`approved`/`settled`) let the helpline rewrite the
    // accounts at `appeal_stage_1` — staling the check in a state where none can be recorded —
    // and the member app told the family their claim *"has not been refused"*.
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const cid = toClaimId(randomUUID());
    const mid = toMemberId(randomUUID());
    await driveTo(client, cid, mid, 'verifier_review');
    await seedNomineeNameCheck(client, PARIWAR_A, cid, { verdicts: ['matches', 'does_not_match'] });
    await denyFromReview(client, cid);
    await projectClaimState(client, {
      claimCaseId: cid,
      pariwarId: PARIWAR_A,
      deceasedMemberId: mid,
      intakeChannels: ['member_app'],
      claimantActorId: null,
      eventType: 'claim.appeal_stage1_initiated' as never,
      payload: { from_state: 'denied', to_state: 'appeal_stage_1', trigger: 'test', actor: 'system' },
      actorId: null,
    });
    expect(await claimState(tx, cid)).toBe('appeal_stage_1');

    const correction = await resolveClaimCorrectionState(tx, PARIWAR_A, cid, mid, 'appeal_stage_1');
    // ⭐ NON-VACUITY: the check half really IS sending the claim back — only the window says no.
    expect(correction.checkSendsBack).toBe(true);
    expect(correction.underCorrection).toBe(false);

    await expect(correctionAt(client, cid, 'during the appeal')).rejects.toMatchObject({
      name: 'NomineeBankClaimNotCollectableError',
    });
  });

  it('⭐ the correction QUEUE counts only QUALIFYING rows against its limit — an ordinary claim cannot crowd a returned one out', async () => {
    // ⚠ Every claim in one BEGIN/ROLLBACK shares `created_at` (transaction clock), so the scan order
    // falls to `claim_case_id DESC`: the ORDINARY claim is given the highest id, so it came first
    // and — before the SQL superset — filled a `limit: 1` page on its own, leaving `[]`.
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { tx } = getTx();
    const returned = toClaimId('00000000-0000-4000-8000-00000000a001');
    const ordinary = toClaimId('ffffffff-ffff-4fff-8fff-fffffffff001');
    await driveTo(client, returned, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, returned);
    await returnToDistrictAdmin(client, returnInput(returned));
    await driveTo(client, ordinary, toMemberId(randomUUID()), 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, ordinary);

    const page = await listClaimsUnderCorrection(tx, PARIWAR_A, { limit: 1 });
    expect(page.map((r) => String(r.claimCaseId))).toEqual([String(returned)]);
  });

  it("⭐ the queue applies the CALLER's visibility BEFORE the limit — out-of-scope rows cannot crowd out a District Admin's own", async () => {
    const { client, tx } = getTx();
    // Members + postings seeded BEFORE app scope (as the superuser), the `seedMember` convention.
    const mineMember = toMemberId(await seedMember(tx, PARIWAR_A));
    const theirMember = toMemberId(await seedMember(tx, PARIWAR_A));
    await seedMemberPosting(tx, PARIWAR_A, mineMember, 'Patna');
    await seedMemberPosting(tx, PARIWAR_A, theirMember, 'Vaishali');
    await enterAppScope(client, PARIWAR_A);
    const mine = toClaimId('00000000-0000-4000-8000-00000000b001');
    const theirs = toClaimId('ffffffff-ffff-4fff-8fff-fffffffff002');
    for (const [cid, mid] of [[mine, mineMember], [theirs, theirMember]] as const) {
      await driveTo(client, cid, mid, 'verifier_approved');
      await seedNomineeNameCheck(client, PARIWAR_A, cid);
      await returnToDistrictAdmin(client, returnInput(cid));
    }

    const page = await listClaimsUnderCorrection(tx, PARIWAR_A, {
      limit: 1,
      isVisible: (row) => row.district === 'Patna',
    });
    expect(page.map((r) => String(r.claimCaseId))).toEqual([String(mine)]);
    // ⭐ NON-VACUITY: unfiltered, the out-of-scope claim DOES take the single slot.
    const unfiltered = await listClaimsUnderCorrection(tx, PARIWAR_A, { limit: 1 });
    expect(unfiltered.map((r) => String(r.claimCaseId))).toEqual([String(theirs)]);
  });

  it('⭐ the queue CROSSES a scan-batch boundary through its keyset cursor — the visible claim sits past the first batch (2026-09-23c)', async () => {
    // ⚠ WHY THIS TEST EXISTS: the scan batch is now ≥ 50 (the 2026-09-23c floor), so the two-claim
    // visibility test above fits in ONE batch and ⛔ no longer exercises the cursor. 51 returned
    // claims are seeded DIRECTLY (claims + return rows + members + postings, as the superuser) so the
    // one Patna claim — the LOWEST id, scanned LAST — is only reachable on the second batch.
    const { client, tx } = getTx();
    const ids: string[] = [];
    for (let i = 0; i < 51; i++) {
      const member = await seedMember(tx, PARIWAR_A);
      await seedMemberPosting(tx, PARIWAR_A, member, i === 0 ? 'Patna' : 'Vaishali');
      // i = 0 gets the lowest id, so `claim_case_id DESC` scans it last.
      const cid = `00000000-0000-4000-8000-${String(100000000000 + i).padStart(12, '0')}`;
      await seedClaim(tx, PARIWAR_A, { claimCaseId: cid, deceasedMemberId: member, currentState: 'verifier_approved' });
      await tx.insert(schema.claimStateTrusteeDecisions).values({
        claimCaseId: toClaimId(cid),
        pariwarId: PARIWAR_A,
        phase: 'correction_return',
        outcome: 'returned_for_correction',
        reasonCode: 'other',
        rationaleCiphertext: 'enc:v1:a-note',
        actorId: TRUSTEE,
        actorDisplay: 'Pariwar Admin One',
      });
      ids.push(cid);
    }
    await enterAppScope(client, PARIWAR_A);

    const page = await listClaimsUnderCorrection(tx, PARIWAR_A, {
      limit: 1,
      isVisible: (row) => row.district === 'Patna',
    });
    expect(page.map((r) => String(r.claimCaseId))).toEqual([ids[0]]);
  });
}, { timeout: 20000 });
