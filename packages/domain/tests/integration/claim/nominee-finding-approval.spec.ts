// Story 6.22c, Task 3 — a claim WAITS while staff look into a nominee, and goes BACK after the final vote (AC4, AC6, AC6b, AC7; DL5, DL14–DL16).
// Live DB, through the real approval writers. Each test in its own rolled-back transaction.
//
// TR1: the arithmetic already says "100%" while both accounts are still the person found's, so AC7 drives the real gate AND
// `decideEscalatedClosure` with the OLD accounts in place. TR5: the commit is the last check anywhere, so each way back ends in a commit.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  NomineeDeterminationRequiredError,
  NomineeFindingWaitError,
  NomineeNameCheckRequiredError,
  adjudicateClaim,
  approveNoCorrectionNeeded,
  assertClaimApprovable,
  castR9Vote,
  commitCycleFreeze,
  decideEscalatedClosure,
  escalateClaim,
  escalateStaffCase,
  finalizeR9Outcome,
  getCycleFreezePending,
  hasLiveRoutedRow,
  initiateAppeal,
  isCorrectionClaimHeld,
  listClaimsUnderCorrection,
  openR9VotingSession,
  prepareAppealCiphertext,
  prepareR9VoteCiphertext,
  recordNoCorrectionNeeded,
  recheckCommitCandidate,
  resolveEscalation,
  reviewAppealStage1,
  routeToR9,
  voteOnFrozenClaim,
} from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimId as toClaimId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
  type CycleFreezeCommitId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, driveClaimTo, enterAppScope, seedClauseVersion, seedNomineeDeclaration, seedNomineeNameCheck, seedRoleGrant, seedContributionAmount } from '../_helpers.js';
import { DA as CC_DA, SA as CC_SA, TRUSTEE as CC_PA, asSuperuser, decline, reachedClaim, request, returnedClaim, type Returned } from './_correction-closure-fixture.js';
import { emitClaim } from './_one-payment-fixtures.js';
import {
  answer,
  asked,
  claimantIsTheSurvivor,
  eventsOf,
  found,
  foundAndOver,
  raise,
  review,
  seedTrustee,
  standingAt,
  stateOf,
  told,
  toldDaysAgo,
  type Client,
} from './_nominee-finding-fixtures.js';

const DA = 'd3d3d3d3-0000-4000-8000-00000000e102';
const PA = 'b3b3b3b3-0000-4000-8000-00000000e105';
const PANEL = ['c3c3c3c3-0000-4000-8000-00000000e111', 'c3c3c3c3-0000-4000-8000-00000000e112', 'c3c3c3c3-0000-4000-8000-00000000e113'];
const R9_CLAUSE = 'niy.special-death.r9';

interface Ctx {
  readonly client: Client;
  readonly pid: PariwarId;
  readonly cid: ClaimId;
  readonly mid: string;
}

const seedR9 = async (pid: PariwarId) => {
  const { tx } = getTx();
  await seedClauseVersion(tx, pid, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
  for (const userId of PANEL) await seedRoleGrant(tx, pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid });
};

/** A claim with TWO nominees that would pass the whole gate — in its own fresh Pariwar, so a commit takes ⛔ other claim. */
async function approvable(state: 'verifier_review' | 'verifier_approved' = 'verifier_approved', mid: string = randomUUID(), pid?: PariwarId): Promise<Ctx> {
  const { client, tx } = getTx();
  const p = pid ?? toPariwarId(randomUUID());
  if (pid === undefined) {
    await client.query('RESET ROLE');
    await seedR9(p);
    await enterAppScope(client, p);
    await seedNomineeDeclaration(tx, p, mid, { nominees: [{}, {}] });
  }
  const cid = toClaimId(randomUUID());
  await driveClaimTo(client, p, cid, mid, state);
  await seedNomineeNameCheck(client, p, cid);
  return { client, pid: p, cid, mid };
}

const adjudicate = (ctx: Ctx, outcome: 'approved' | 'denied' = 'approved') =>
  adjudicateClaim(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome, reasonCode: outcome === 'approved' ? 'r5_d_natural_death' : 'other',
    rationaleCiphertext: 'enc:v1:why', actorId: DA, actorDisplay: 'Anita', actor: 'operator',
  });
/** `warned` — another open claim of the death shows, so the approval carries a warning reason and a note (Story 6.28 OP5). */
const vote = (ctx: Ctx, outcome: 'approved' | 'denied' = 'approved', warned = false) =>
  voteOnFrozenClaim(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome, reasonCode: outcome === 'denied' ? 'other' : null, warningReasonCode: warned ? 'warnings_reviewed' : null,
    rationaleCiphertext: outcome === 'denied' ? 'enc:v1:deny' : warned ? 'enc:v1:why' : null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
  });
const route = (ctx: Ctx) =>
  routeToR9(ctx.client, { claimCaseId: ctx.cid, pariwarId: ctx.pid, reasonCode: 'r9_special_case', rationaleCiphertext: null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
const openR9 = (ctx: Ctx) =>
  openR9VotingSession(ctx.client, { claimCaseId: ctx.cid, pariwarId: ctx.pid, clauseId: R9_CLAUSE, panelActorIds: PANEL, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
const castApprovals = async (ctx: Ctx) => {
  for (const voter of PANEL.slice(0, 2)) {
    await castR9Vote(ctx.client, {
      claimCaseId: ctx.cid, pariwarId: ctx.pid, vote: 'approve', rationaleCiphertext: prepareR9VoteCiphertext(`enc:v1:${voter.slice(-3)}`), warningReasonCode: null,
      actorId: voter, actorDisplay: `Panelist ${voter.slice(-3)}`, actor: 'trustee',
    });
  }
};
const finalize = (ctx: Ctx) => finalizeR9Outcome(ctx.client, { claimCaseId: ctx.cid, pariwarId: ctx.pid, actorId: PANEL[0]!, actorDisplay: 'Finalizer', actor: 'trustee' });
const commit = async (ctx: Pick<Ctx, 'client' | 'pid'>) => {
  await seedContributionAmount(ctx.client, ctx.pid);
  return (await commitCycleFreeze(ctx.client, { pariwarId: ctx.pid, commitId: randomUUID() as CycleFreezeCommitId, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' })).committedClaimIds;
};
const ready = async (ctx: Ctx) => (await getCycleFreezePending(bindScopedDb(ctx.client), ctx.pid)).readyToFreeze.some((r) => r.claimCaseId === ctx.cid);
/** After a finding: the District Admin checks both accounts again, and the helpline records the claimant again (they were the person found). */
const recheck = async (ctx: Ctx) => {
  await claimantIsTheSurvivor(ctx);
  await seedNomineeNameCheck(ctx.client, ctx.pid, ctx.cid, { reuseAccounts: true });
};
const liveRows = async (ctx: Ctx) =>
  (
    await ctx.client.query<{ phase: string }>(
      `SELECT phase::text AS phase FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND superseded_at IS NULL ORDER BY 1`,
      [ctx.cid],
    )
  ).rows.map((r) => r.phase);

/** What the act was refused with, undone. ⛔ An error it did ⛔ throw. */
async function refusedWith(client: Client, act: () => Promise<unknown>): Promise<unknown> {
  await client.query('SAVEPOINT nf_gate');
  const err = await act().then(
    () => new Error('the act SUCCEEDED'),
    (e: unknown) => e,
  );
  await client.query('ROLLBACK TO SAVEPOINT nf_gate');
  return err;
}
const waitOf = (err: unknown) => {
  expect(err).toBeInstanceOf(NomineeFindingWaitError);
  return (err as NomineeFindingWaitError).wait;
};
async function undone(client: Client, act: () => Promise<unknown>): Promise<void> {
  await client.query('SAVEPOINT nf_ok');
  await act();
  await client.query('ROLLBACK TO SAVEPOINT nf_ok');
}

describe.skipIf(!hasDatabase)('Story 6.22c — the wait and the way back (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('AC4 — PQ2 (a) (ruled A): an open investigation holds all SEVEN approvals; ended "did not", the same approval goes through', () => {
    /** Raise on the first nominee ⇒ waits; "did not take part" ⇒ the same approval passes. */
    async function heldThenReleased(ctx: { client: Client; pid: PariwarId; cid: ClaimId }, approve: () => Promise<unknown>) {
      const r = await raise(ctx);
      expect(waitOf(await refusedWith(ctx.client, approve))).toMatchObject({ reason: 'nominee_investigation_open', endsOn: null });
      await found(ctx, r.investigationId, 'not_took_part');
      await approve();
    }

    it('1 · the District Admin’s approval; a DENIAL and an escalation go through while it is open', async () => {
      const ctx = await approvable('verifier_review');
      await undone(ctx.client, async () => {
        await raise(ctx);
        expect((await adjudicate(ctx, 'denied')).claimState).toBe('denied');
      });
      await heldThenReleased(ctx, () => adjudicate(ctx));
      expect(await stateOf(ctx.client, ctx.cid)).toBe('verifier_approved');
    });

    it('2 · the final vote; a deny vote goes through', async () => {
      const ctx = await approvable();
      await undone(ctx.client, async () => {
        await raise(ctx);
        expect((await vote(ctx, 'denied')).claimState).toBe('denied');
      });
      await heldThenReleased(ctx, () => vote(ctx));
    });

    it('3 · the R9 panel’s finalize', async () => {
      const ctx = await approvable();
      await route(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      await heldThenReleased(ctx, () => finalize(ctx));
      expect(await stateOf(ctx.client, ctx.cid)).toBe('state_trustee_approved');
    });

    const saApprove = (client: Client, c: Returned, reason: string) =>
      decideEscalatedClosure(client, {
        pariwarId: PARIWAR_A, claimCaseId: c.cid, actorId: CC_SA, actorDisplay: 'Super Admin One', now: c.day(100), reason,
        noteCiphertext: 'enc:v1:sa-note', decisionRationaleCiphertext: 'enc:v1:sa-rationale', decision: 'approve',
      });

    it('4 · the Super Admin’s full approve; 5 · ⭐ the `-251` waived approve', async () => {
      const { client, tx } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const staff = await returnedClaim(client, { mustAct: 'staff' });
      await escalateStaffCase(client, { pariwarId: PARIWAR_A, claimCaseId: staff.cid, now: staff.day(90) });
      await heldThenReleased({ client, pid: PARIWAR_A as PariwarId, cid: staff.cid }, () => saApprove(client, staff, 'details_verified'));
      const c = await reachedClaim(client, tx);
      await request(client, c);
      await decline(client, c);
      await heldThenReleased({ client, pid: PARIWAR_A as PariwarId, cid: c.cid }, () => saApprove(client, c, 'name_difference_accepted'));
    });

    it('6 · "no correction needed" (D27)', async () => {
      const { client } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const c = await returnedClaim(client, { mustAct: 'family' });
      await recordNoCorrectionNeeded(client, {
        pariwarId: PARIWAR_A, claimCaseId: c.cid, actorId: CC_DA, actorDisplay: 'DA', now: c.day(3),
        markNoteCiphertext: 'enc:v1:m', noteCiphertext: 'enc:v1:n', setByRole: 'district_admin', hold: isCorrectionClaimHeld,
      });
      await asSuperuser(client, () =>
        client.query(`UPDATE claim_correction_no_correction_records SET recorded_at = recorded_at - interval '1 minute' WHERE claim_case_id = $1`, [c.cid]),
      );
      await seedNomineeNameCheck(client, PARIWAR_A, c.cid, { reuseAccounts: true });
      await heldThenReleased({ client, pid: PARIWAR_A as PariwarId, cid: c.cid }, () =>
        approveNoCorrectionNeeded(client, {
          pariwarId: PARIWAR_A, claimCaseId: c.cid, actorId: CC_PA, actorDisplay: 'PA', now: c.day(4), decisionRationaleCiphertext: 'enc:v1:note', warningReasonCode: null,
        }),
      );
    });

    const escalate = (ctx: Ctx) =>
      escalateClaim(ctx.client, {
        claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome: 'escalated', reasonCode: 'r9_routed_to_voting', rationaleCiphertext: 'enc:v1:esc', actorId: DA, actorDisplay: 'Anita', actor: 'operator',
      });
    const resolve = (ctx: Ctx, outcome: 'approved' | 'denied') =>
      resolveEscalation(ctx.client, {
        claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome, reasonCode: outcome === 'denied' ? 'other' : null, rationaleCiphertext: 'enc:v1:r', actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
      });

    it('7 · ⭐ TR8 — `resolveEscalation`, which runs ⛔ gate, waits on ALL FOUR reasons; its denial never does', async () => {
      const ctx = await approvable('verifier_review');
      await escalate(ctx);
      await undone(ctx.client, async () => {
        await raise(ctx);
        expect((await resolve(ctx, 'denied')).claimState).toBe('denied');
      });
      const reason = async () => waitOf(await refusedWith(ctx.client, () => resolve(ctx, 'approved')));
      const r = await raise(ctx);
      expect((await reason()).reason).toBe('nominee_investigation_open');
      await found(ctx, r.investigationId);
      expect(await reason()).toMatchObject({ reason: 'nominee_review_period', endsOn: null });
      await told(ctx, r.investigationId, r.rootVersionId);
      expect((await reason()).endsOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      await asked(ctx, r.investigationId, r.rootVersionId);
      expect((await reason()).reason).toBe('nominee_review_undecided');
      const trustee = await seedTrustee(ctx.client, ctx.pid);
      await review(ctx, r.investigationId, r.rootVersionId, 'upheld', trustee);
      expect((await resolve(ctx, 'approved')).claimState).toBe('verifier_approved');
    });
  });

  it('AC4 / AC5 — the gate’s own answers, in order: open → not told → the end date → undecided; then the STALE name check, then through', async () => {
    const ctx = await approvable();
    const gate = () =>
      assertClaimApprovable(bindScopedDb(ctx.client), ctx.pid, ctx.cid, toMemberId(ctx.mid), { approvingActorIds: [PA], step: 'final' });
    await gate();
    const r = await raise(ctx);
    expect(waitOf(await refusedWith(ctx.client, gate)).reason).toBe('nominee_investigation_open');
    await found(ctx, r.investigationId);
    // The finding staled the check, and the name-check conjunct runs FIRST (every earlier refusal keeps its order).
    expect(await refusedWith(ctx.client, gate)).toMatchObject({ name: 'NomineeNameCheckRequiredError', reason: 'stale' });
    await recheck(ctx);
    expect(waitOf(await refusedWith(ctx.client, gate))).toEqual({ reason: 'nominee_review_period', endsOn: null, waitsOn: null });
    await told(ctx, r.investigationId, r.rootVersionId);
    expect(waitOf(await refusedWith(ctx.client, gate)).endsOn).not.toBeNull();
    await asked(ctx, r.investigationId, r.rootVersionId);
    expect(waitOf(await refusedWith(ctx.client, gate)).reason).toBe('nominee_review_undecided');
    await review(ctx, r.investigationId, r.rootVersionId, 'upheld', await seedTrustee(ctx.client, ctx.pid));
    await gate();
  });

  it('AC5 — after the days end with ⛔ review asked, the claim goes on with ⛔ staff act but the fresh name check', async () => {
    const ctx = await approvable();
    await foundAndOver(ctx);
    await recheck(ctx);
    expect((await vote(ctx)).claimState).toBe('state_trustee_approved');
    expect(await commit(ctx)).toEqual([ctx.cid]);
  });

  it('AC3 — who the wait is for: another active District Admin of the district, else the Super Admin', async () => {
    const ctx = await approvable();
    const gate = () => assertClaimApprovable(bindScopedDb(ctx.client), ctx.pid, ctx.cid, toMemberId(ctx.mid), { approvingActorIds: [PA], step: 'final' });
    const waitsOn = async () => waitOf(await refusedWith(ctx.client, gate)).waitsOn;
    await ctx.client.query('RESET ROLE');
    const { seedMemberPosting } = await import('../_helpers.js');
    await seedMemberPosting(getTx().tx, ctx.pid, ctx.mid, 'Patna');
    const da = await seedRoleGrant(getTx().tx, ctx.pid, { role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' });
    await enterAppScope(ctx.client, ctx.pid);
    await raise(ctx, 1, { actorId: da });
    expect(await waitsOn()).toBe('super_admin');
    await ctx.client.query('RESET ROLE');
    await seedRoleGrant(getTx().tx, ctx.pid, { role: 'district_admin', scopeDimension: 'district', scopeValue: 'Gaya' });
    expect(await waitsOn()).toBe('super_admin');
    await seedRoleGrant(getTx().tx, ctx.pid, { role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' });
    expect(await waitsOn()).toBe('district_admin');
  });

  it('AC10 (half) — nobody left: `no_honest_nominee`, carrying the review still running; ⛔ `empty_declaration`', async () => {
    const ctx = await approvable();
    const gate = () => assertClaimApprovable(bindScopedDb(ctx.client), ctx.pid, ctx.cid, toMemberId(ctx.mid), { approvingActorIds: [PA], step: 'final' });
    await foundAndOver(ctx, 1);
    const two = await raise(ctx, 2);
    await found(ctx, two.investigationId);
    const err = (await refusedWith(ctx.client, gate)) as NomineeDeterminationRequiredError;
    expect(err).toBeInstanceOf(NomineeDeterminationRequiredError);
    expect([err.reason, err.review?.reason, err.review?.endsOn]).toEqual(['no_honest_nominee', 'nominee_review_period', null]);
    await toldDaysAgo(ctx, two.investigationId, two.rootVersionId, 16);
    expect((await refusedWith(ctx.client, gate)) as NomineeDeterminationRequiredError).toMatchObject({ reason: 'no_honest_nominee', review: null });
  });

  describe('AC6 — between the final vote and the commit (DL5)', () => {
    it('a doubt raised then HOLDS the commit, and "did not take part" leaves the claim committable', async () => {
      const ctx = await approvable();
      await vote(ctx);
      const r = await raise(ctx);
      expect(await stateOf(ctx.client, ctx.cid)).toBe('state_trustee_approved');
      expect(await commit(ctx)).toEqual([]);
      expect(await recheckCommitCandidate(bindScopedDb(ctx.client), ctx.pid, ctx.cid, { currentState: 'state_trustee_approved', deceasedMemberId: toMemberId(ctx.mid) })).toBe('nominee_investigation_open');
      await found(ctx, r.investigationId, 'not_took_part');
      expect(await commit(ctx)).toEqual([ctx.cid]);
    });

    it('⭐ VOTED: the finding takes it back to `verifier_approved`, on the ready list, uncommittable; a fresh check, a new vote, and it commits', async () => {
      const ctx = await approvable();
      await vote(ctx);
      expect(await ready(ctx)).toBe(false);
      const f = await foundAndOver(ctx);
      expect(f.moved).toEqual([ctx.cid]);
      expect(await stateOf(ctx.client, ctx.cid)).toBe('verifier_approved');
      expect((await eventsOf(ctx.client, ctx.cid, 'claim.nominee_disqualified'))[0]!.payload).toMatchObject({ from_state: 'state_trustee_approved', to_state: 'verifier_approved' });
      expect(await liveRows(ctx)).toEqual([]);
      expect(await ready(ctx)).toBe(true);
      expect(await commit(ctx)).toEqual([]);
      expect(await refusedWith(ctx.client, () => vote(ctx))).toBeInstanceOf(NomineeNameCheckRequiredError);
      await recheck(ctx);
      await vote(ctx);
      expect(await commit(ctx)).toEqual([ctx.cid]);
    });

    it('⭐ R9-APPROVED: routed again to the panel, a new session opens, and ⛔ one Pariwar Admin can vote it through', async () => {
      const ctx = await approvable();
      await route(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      await finalize(ctx);
      expect(await liveRows(ctx)).toEqual(['r9_outcome']);
      await foundAndOver(ctx);
      expect(await stateOf(ctx.client, ctx.cid)).toBe('verifier_approved');
      expect(await liveRows(ctx)).toEqual(['routing']);
      await recheck(ctx);
      expect(await refusedWith(ctx.client, () => vote(ctx))).toMatchObject({ name: 'ClaimAlreadyRoutedError' });
      await openR9(ctx); // ⛔ `R9SessionExistsError`
      await castApprovals(ctx);
      await finalize(ctx);
      expect(await commit(ctx)).toEqual([ctx.cid]);
    });

    it('R9-APPROVED, taken back by a finding, REFUSED by the new panel, won on appeal: ⛔ the old approval stops a referral (6.16a, AC19)', async () => {
      const ctx = await approvable();
      await route(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      await finalize(ctx);
      await foundAndOver(ctx);
      // The approval row is superseded, so the worklist no longer reads the claim as R9-approved.
      expect((await getCycleFreezePending(bindScopedDb(ctx.client), ctx.pid)).readyToFreeze.find((r) => r.claimCaseId === ctx.cid)?.r9Approved).toBe(false);
      await recheck(ctx);
      await openR9(ctx);
      for (const voter of PANEL.slice(0, 2)) {
        await castR9Vote(ctx.client, {
          claimCaseId: ctx.cid, pariwarId: ctx.pid, vote: 'deny', rationaleCiphertext: prepareR9VoteCiphertext('enc:v1:no'), warningReasonCode: null,
          actorId: voter, actorDisplay: 'Panelist', actor: 'trustee',
        });
      }
      expect((await finalize(ctx)).claimState).toBe('denied');
      await initiateAppeal(ctx.client, { claimCaseId: ctx.cid, pariwarId: ctx.pid, initiatedByActor: randomUUID(), initiatedOnBehalf: false, actor: 'member' });
      const won = await reviewAppealStage1(ctx.client, {
        claimCaseId: ctx.cid, pariwarId: ctx.pid, decision: 'reversed', dispositionCategory: 'procedural_correction', rationaleCiphertext: prepareAppealCiphertext('enc:v1:r'),
        reviewerActorId: randomUUID(), reviewerDisplay: 'A reviewer', actor: 'operator',
      });
      expect(won.claimState).toBe('reversed');
      await route(ctx); // ⛔ `R9AlreadyApprovedError`
      expect(await liveRows(ctx)).toContain('routing');
    });

    it('voted, THEN routed, THEN R9-approved (both rows live): both are superseded, and it can be approved again', async () => {
      const ctx = await approvable();
      await vote(ctx);
      await route(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      await finalize(ctx);
      expect(await liveRows(ctx)).toEqual(['frozen_vote', 'r9_outcome']);
      await foundAndOver(ctx);
      expect(await liveRows(ctx)).toEqual(['routing']);
      await recheck(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      await finalize(ctx);
      expect(await commit(ctx)).toEqual([ctx.cid]);
    });

    it('voted, then routed, R9 UNFINISHED: its one routing row is kept, the session with its votes is ended, and the panel starts again', async () => {
      const ctx = await approvable();
      await vote(ctx);
      await route(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      const routing = async () =>
        (await ctx.client.query<{ id: string }>(`SELECT decision_id::text AS id FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND phase = 'routing' AND superseded_at IS NULL`, [ctx.cid])).rows.map((r) => r.id);
      const before = await routing();
      await foundAndOver(ctx);
      expect(await routing()).toEqual(before);
      expect(await liveRows(ctx)).toEqual(['routing']);
      expect(await hasLiveRoutedRow(bindScopedDb(ctx.client), ctx.pid, ctx.cid)).toBe(true);
      await openR9(ctx);
    });

    async function approvedBy251() {
      const { client, tx } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const c = await reachedClaim(client, tx);
      await request(client, c);
      await decline(client, c);
      const approve = () =>
        decideEscalatedClosure(client, {
          pariwarId: PARIWAR_A, claimCaseId: c.cid, actorId: CC_SA, actorDisplay: 'Super Admin One', now: c.day(100), reason: 'name_difference_accepted',
          noteCiphertext: 'enc:v1:sa-note', decisionRationaleCiphertext: 'enc:v1:sa-rationale', decision: 'approve',
        });
      return { client, pid: PARIWAR_A as PariwarId, cid: c.cid, mid: c.mid, approve };
    }

    it('⭐ TR4 — a `-251`-approved claim with ⛔ finding and ⛔ current name check STILL commits', async () => {
      const c = await approvedBy251();
      await c.approve();
      expect(await recheckCommitCandidate(bindScopedDb(c.client), c.pid, c.cid, { currentState: 'state_trustee_approved', deceasedMemberId: toMemberId(c.mid) })).toBeNull();
      expect(await commit(c)).toContain(c.cid);
    });

    it('`-251`-APPROVED, then a finding: back on the ready list, and it now needs a passing name check like any other', async () => {
      const c = await approvedBy251();
      await c.approve();
      const r = await raise(c);
      await found(c, r.investigationId);
      expect(await stateOf(c.client, c.cid)).toBe('verifier_approved');
      expect(await ready(c)).toBe(true);
      expect(await commit(c)).not.toContain(c.cid);
    });

    it('the BACKSTOP: a finding row planted past the writers is caught at the commit (⛔ the state it left)', async () => {
      const ctx = await approvable();
      await vote(ctx);
      const p = await standingAt(ctx, 1);
      await ctx.client.query(
        `INSERT INTO claim_nominee_findings (finding_id, claim_case_id, pariwar_id, kind, rank, nominee_version_id, nominee_root_version_id, recorded_by_actor_id, recorded_by_display, recorded_at)
         VALUES (gen_random_uuid(), $1, $2, 'nominee_disqualified', 1, $3, $3, 'x', 'X', now() + interval '1 second')`,
        [ctx.cid, ctx.pid, p.versionId],
      );
      expect(await recheckCommitCandidate(bindScopedDb(ctx.client), ctx.pid, ctx.cid, { currentState: 'state_trustee_approved', deceasedMemberId: toMemberId(ctx.mid) })).toBe('nominee_declaration_changed');
    });
  });

  describe('the code review of 2026-12-26', () => {
    const liveVotes = async (ctx: Ctx) =>
      (await ctx.client.query<{ n: number }>('SELECT count(*)::int AS n FROM claim_r9_votes WHERE claim_case_id = $1 AND superseded_at IS NULL', [ctx.cid])).rows[0]!.n;

    it('⭐ votes cast in an OPEN panel session before the finding are taken again (`-649` Q2 (a): "a vote already cast is taken again")', async () => {
      const ctx = await approvable();
      await route(ctx);
      await openR9(ctx);
      await castApprovals(ctx);
      expect(await liveVotes(ctx)).toBe(2);
      await foundAndOver(ctx);
      expect(await liveVotes(ctx)).toBe(0);
      await recheck(ctx);
      expect(await refusedWith(ctx.client, () => finalize(ctx))).toMatchObject({ name: 'R9QuorumNotMetError' });
      await castApprovals(ctx);
      await finalize(ctx);
      expect(await commit(ctx)).toEqual([ctx.cid]);
    });

    it('AC7 — after a review SETS THE FINDING ASIDE the stale check is still on the District Admin’s queue', async () => {
      const ctx = await approvable();
      const queued = async () => (await listClaimsUnderCorrection(bindScopedDb(ctx.client), ctx.pid)).find((q) => q.claimCaseId === ctx.cid);
      const r = await raise(ctx);
      await found(ctx, r.investigationId);
      await told(ctx, r.investigationId, r.rootVersionId);
      await asked(ctx, r.investigationId, r.rootVersionId);
      await seedNomineeNameCheck(ctx.client, ctx.pid, ctx.cid, { reuseAccounts: true });
      expect(await queued()).toBeUndefined();
      await review(ctx, r.investigationId, r.rootVersionId, 'set_aside', await seedTrustee(ctx.client, ctx.pid));
      expect(await queued()).toMatchObject({ recheckAfterFinding: true });
    });

    it('AC10 — `resolveEscalation` refuses to approve a claim with NOBODY to pay', async () => {
      const ctx = await approvable('verifier_review');
      await escalateClaim(ctx.client, {
        claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome: 'escalated', reasonCode: 'r9_routed_to_voting', rationaleCiphertext: 'enc:v1:esc', actorId: DA, actorDisplay: 'Anita', actor: 'operator',
      });
      await foundAndOver(ctx, 1);
      await foundAndOver(ctx, 2);
      const err = await refusedWith(ctx.client, () =>
        resolveEscalation(ctx.client, {
          claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome: 'approved', reasonCode: null, rationaleCiphertext: 'enc:v1:r', actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
        }),
      );
      expect(err).toBeInstanceOf(NomineeDeterminationRequiredError);
      expect(err).toMatchObject({ reason: 'no_honest_nominee' });
    });
  });

  describe('AC6b — two claims for one death (PQ7, ruled A; DL16)', () => {
    it('⭐ a finding on A while B has passed the final vote: B is back, on the ready list, and can be approved again', async () => {
      const a = await approvable('verifier_review');
      const b = await approvable('verifier_approved', a.mid, a.pid);
      await vote(b, 'approved', true);
      const f = await foundAndOver(a);
      expect(f.moved).toEqual([b.cid]);
      expect(await stateOf(a.client, a.cid)).toBe('verifier_review');
      expect(await stateOf(b.client, b.cid)).toBe('verifier_approved');
      const [onB] = await eventsOf(b.client, b.cid, 'claim.nominee_disqualified');
      expect(onB!.payload).toMatchObject({ recorded_on_claim_case_id: a.cid, finding_id: f.findingId });
      expect(await ready(b)).toBe(true);
      await recheck(b);
      await vote(b, 'approved', true);
      expect(await commit(b)).toEqual([b.cid]);
    });

    it('⭐ A is REFUSED while its investigation is open: B waits for it, it can still be decided, and B then moves', async () => {
      const a = await approvable('verifier_review');
      const b = await approvable('verifier_approved', a.mid, a.pid);
      const r = await raise(a);
      await emitClaim(a.client, a.pid, a.cid, a.mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });
      expect(waitOf(await refusedWith(b.client, () => vote(b))).reason).toBe('nominee_investigation_open');
      await found({ ...b }, r.investigationId, 'not_took_part');
      expect((await vote(b)).claimState).toBe('state_trustee_approved');
    });

    it('a "same person" answer on A takes back B too', async () => {
      const a = await approvable('verifier_review');
      const f = await foundAndOver(a);
      // B is filed after the member's entries were declared again, so the found person comes to stand there under a new root.
      await seedNomineeDeclaration(getTx().tx, a.pid, a.mid, { nominees: [{}, {}], declaredAt: new Date('2026-02-01T06:00:00.000Z') });
      const bCid = toClaimId(randomUUID());
      const b: Ctx = { ...a, cid: bCid };
      await driveClaimTo(a.client, a.pid, bCid, a.mid, 'verifier_approved');
      await seedNomineeNameCheck(a.client, a.pid, bCid);
      const [one, two] = [await standingAt(b, 1), await standingAt(b, 2)];
      expect(one.unansweredFindingIds).toEqual([f.findingId]);
      await answer(b, f.investigationId, two.versionId, 'different_person');
      await answer(b, f.investigationId, one.versionId, 'different_person');
      await seedNomineeNameCheck(b.client, b.pid, b.cid, { reuseAccounts: true });
      await vote(b, 'approved', true);
      // A THIRD claim's entry is said to be the person found — and B, past the final vote, comes back with it.
      await seedNomineeDeclaration(getTx().tx, a.pid, a.mid, { nominees: [{}, {}], declaredAt: new Date('2026-02-10T06:00:00.000Z') });
      const third: Ctx = { ...a, cid: toClaimId(randomUUID()) };
      await driveClaimTo(a.client, a.pid, third.cid, a.mid, 'verifier_review');
      await seedNomineeNameCheck(a.client, a.pid, third.cid);
      const s = await answer(third, f.investigationId, (await standingAt(third, 1)).versionId, 'same_person');
      expect(s.movedBackClaimIds).toEqual([b.cid]);
      expect(await stateOf(b.client, b.cid)).toBe('verifier_approved');
    });
  });

  describe('AC7 — both accounts are the survivor’s (TR1; PQ2 (b), ruled A)', () => {
    it('the finding stales the check with the OLD accounts in place: ⛔ approval; the claim is on the District Admin’s queue until checked', async () => {
      const ctx = await approvable();
      const queued = async () => (await listClaimsUnderCorrection(bindScopedDb(ctx.client), ctx.pid)).find((q) => q.claimCaseId === ctx.cid);
      expect(await queued()).toBeUndefined();
      await foundAndOver(ctx);
      expect(await refusedWith(ctx.client, () => vote(ctx))).toMatchObject({ reason: 'stale' });
      expect(await queued()).toMatchObject({ recheckAfterFinding: true, sentBackByCheck: false });
      await seedNomineeNameCheck(ctx.client, ctx.pid, ctx.cid, { reuseAccounts: true });
      expect(await queued()).toBeUndefined();
      // The stored claimant is the person found: the claim waits for the helpline to record who claims now.
      expect(await refusedWith(ctx.client, () => vote(ctx))).toMatchObject({ name: 'ClaimContactRequiredError', reason: 'claimant_details_missing' });
      await claimantIsTheSurvivor(ctx);
      await vote(ctx);
    });

    it('the check itself: silence about the person found is refused, and "one is theirs" cannot sit beside two matches', async () => {
      const ctx = await approvable();
      await foundAndOver(ctx);
      const attempt = (over: Parameters<typeof seedNomineeNameCheck>[3]) => refusedWith(ctx.client, () => seedNomineeNameCheck(ctx.client, ctx.pid, ctx.cid, { reuseAccounts: true, ...over }));
      expect(await attempt({ noAccountOfFoundPerson: false })).toMatchObject({ name: 'NomineeNameCheckInvalidError' });
      await seedNomineeNameCheck(ctx.client, ctx.pid, ctx.cid, { reuseAccounts: true, noAccountOfFoundPerson: false, verdicts: ['matches', 'does_not_match'] });
      expect(await refusedWith(ctx.client, () => vote(ctx))).toMatchObject({ reason: 'does_not_match' });
    });

    it('⭐ `-251`, NARROWED: after a finding the waiver needs a check made SINCE, on today’s accounts, with neither the person found’s; a mismatch may still be accepted', async () => {
      const { client, tx } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const c = await reachedClaim(client, tx);
      await request(client, c);
      await decline(client, c);
      const on = { client, pid: PARIWAR_A as PariwarId, cid: c.cid };
      const gate = (nameCheck?: 'waived_251') =>
        assertClaimApprovable(tx, PARIWAR_A as PariwarId, c.cid, c.mid as never, { approvingActorIds: [CC_SA], step: 'final', ...(nameCheck ? { nameCheck } : {}) });
      const v = (await standingAt(on, 1)).versionId;
      // Give the member a second nominee, so somebody is left to pay.
      await seedNomineeDeclaration(tx, PARIWAR_A, c.mid, { nominees: [{}, {}], declaredAt: new Date('2026-01-20T06:00:00.000Z') });
      void v;
      const { seedNomineeDetermination } = await import('../_helpers.js');
      await seedNomineeDetermination(client, PARIWAR_A, c.cid);
      await gate('waived_251');
      await foundAndOver(on);
      expect(await refusedWith(client, () => gate('waived_251'))).toMatchObject({ reason: 'required_after_finding' });
      await client.query('SAVEPOINT theirs');
      await seedNomineeNameCheck(client, PARIWAR_A, c.cid, { reuseAccounts: true, verdicts: ['matches', 'does_not_match'], noAccountOfFoundPerson: false });
      expect(await refusedWith(client, () => gate('waived_251'))).toMatchObject({ reason: 'required_after_finding' });
      await client.query('ROLLBACK TO SAVEPOINT theirs');
      await seedNomineeNameCheck(client, PARIWAR_A, c.cid, { reuseAccounts: true, verdicts: ['matches', 'does_not_match'] });
      await gate('waived_251');
      // The full gate still refuses the mismatch.
      expect(await refusedWith(client, () => gate())).toMatchObject({ reason: 'does_not_match' });
      // An account rewritten since is an account nobody has looked at.
      await asSuperuser(client, () => client.query(`UPDATE claim_nominee_bank_accounts SET updated_at = now() + interval '1 minute' WHERE claim_case_id = $1 AND account_rank = 2`, [c.cid]));
      expect(await refusedWith(client, () => gate('waived_251'))).toMatchObject({ reason: 'required_after_finding' });
    });
  });
});
