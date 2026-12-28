// Story 6.22f — an OPEN fraud flag HOLDS every approval (AC1, AC2, AC3, AC15; DL1; N4; `2026-11-21-477` Q7 A, `-480` F1 A, `2026-12-25-639`).
//
// SEVEN approvals: the six calls of `assertClaimApprovable` (the `-251` waived approve among them) and `resolveEscalation` → `approved`,
// which runs ⛔ gate. At each: the flag makes it WAIT, writing NOTHING; a refusal, an escalation, a route and a return never wait; and the
// SAME approval goes through once the flag is closed as "the death is real". Then the cycle commit: a claim flagged after its final vote.
// Each test in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  FraudFlagOpenError,
  MembershipCheckRequiredError,
  adjudicateClaim,
  approveNoCorrectionNeeded,
  assertClaimApprovable,
  castR9Vote,
  closeFraudFlagAsDeathConfirmed,
  commitCycleFreeze,
  decideEscalatedClosure,
  escalateClaim,
  escalateStaffCase,
  finalizeR9Outcome,
  flagClaimForFraudInvestigation,
  isCorrectionClaimHeld,
  openR9VotingSession,
  prepareR9VoteCiphertext,
  recordNoCorrectionNeeded,
  reopenFraudFlag,
  resolveEscalation,
  returnToDistrictAdmin,
  routeToR9,
  voteOnFrozenClaim,
} from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimId as toClaimId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
  type CycleFreezeCommitId,
  type PariwarId,
} from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, driveClaimTo, enterAppScope, seedClauseVersion, seedNomineeNameCheck, seedRoleGrant, seedContributionAmount } from '../_helpers.js';
import { DA as CC_DA, SA as CC_SA, TRUSTEE as CC_PA, asSuperuser, decline, reachedClaim, request, returnedClaim, superAdmin, type Returned } from './_correction-closure-fixture.js';

const OPERATOR = 'a3a3a3a3-0000-4000-8000-00000000f101';
const DA = 'd3d3d3d3-0000-4000-8000-00000000f102';
const CLOSER = 'd3d3d3d3-0000-4000-8000-00000000f103';
const REOPENER = 'd3d3d3d3-0000-4000-8000-00000000f104';
const PA = 'b3b3b3b3-0000-4000-8000-00000000f105';
const PANEL = ['c3c3c3c3-0000-4000-8000-00000000f111', 'c3c3c3c3-0000-4000-8000-00000000f112', 'c3c3c3c3-0000-4000-8000-00000000f113'];
const R9_CLAUSE = 'niy.special-death.r9';

type Client = ReturnType<typeof getTx>['client'];
interface Ctx {
  client: Client;
  pid: PariwarId;
  cid: ClaimId;
  mid: string;
}
type Target = Pick<Ctx, 'client' | 'pid' | 'cid'>;

const step = (ctx: Target, actorId: string) => ({
  claimCaseId: ctx.cid, pariwarId: ctx.pid, stepId: toStepId(randomUUID()), noteCiphertext: 'enc:v1:n', actorId, actorDisplay: 'Asha Devi', actor: 'operator' as const,
});
const flag = (ctx: Target) => flagClaimForFraudInvestigation(ctx.client, step(ctx, OPERATOR));
const close = (ctx: Target) => closeFraudFlagAsDeathConfirmed(ctx.client, { ...step(ctx, CLOSER), closingAs: 'holder' });
const reopen = (ctx: Target) => reopenFraudFlag(ctx.client, step(ctx, REOPENER));

/** The approval WAITS on the flag and writes ⛔ (counted BEFORE the savepoint is rolled back). */
async function waits(ctx: Pick<Ctx, 'client' | 'cid'>, approve: () => Promise<unknown>): Promise<void> {
  const counts = async () =>
    (
      await ctx.client.query(
        `SELECT (SELECT count(*) FROM events_log WHERE stream_id = $1)::int AS events,
                (SELECT count(*) FROM claim_verifier_decisions WHERE claim_case_id = $1)::int AS verifier,
                (SELECT count(*) FROM claim_verifier_decisions WHERE claim_case_id = $1 AND superseded_at IS NULL)::int AS live_verifier,
                (SELECT count(*) FROM claim_state_trustee_decisions WHERE claim_case_id = $1)::int AS trustee,
                (SELECT count(*) FROM claim_warning_approvals WHERE claim_case_id = $1)::int AS warnings,
                (SELECT current_state::text FROM claims WHERE claim_case_id = $1) AS state`,
        [ctx.cid],
      )
    ).rows[0];
  const before = await counts();
  await ctx.client.query('SAVEPOINT ff_gate');
  const err = await approve().then(
    () => new Error('the approval SUCCEEDED'),
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(FraudFlagOpenError);
  expect((err as FraudFlagOpenError).reason).toBe('flag_open');
  expect(await counts()).toEqual(before);
  await ctx.client.query('ROLLBACK TO SAVEPOINT ff_gate');
}
/** `fn` succeeds on the flagged claim — then undone, so the approval can be tried on the same claim. */
async function goesThrough(client: Client, fn: () => Promise<unknown>): Promise<void> {
  await client.query('SAVEPOINT ff_ok');
  await fn();
  await client.query('ROLLBACK TO SAVEPOINT ff_ok');
}
/** Flag ⇒ waits; close ⇒ through (undone); re-open ⇒ waits AGAIN; close again ⇒ through. */
async function heldThenReleased(ctx: Target, approve: () => Promise<unknown>): Promise<void> {
  await flag(ctx);
  await waits(ctx, approve);
  await close(ctx);
  await goesThrough(ctx.client, approve);
  await reopen(ctx);
  await waits(ctx, approve);
  await close(ctx);
  await approve();
}

async function claimAt(state: 'verifier_review' | 'verifier_approved', beforeScope?: (pid: PariwarId) => Promise<void>): Promise<Ctx> {
  const { client } = getTx();
  const pid = toPariwarId(beforeScope ? randomUUID() : PARIWAR_A);
  if (beforeScope) {
    await client.query('RESET ROLE');
    await beforeScope(pid);
  }
  await enterAppScope(client, pid);
  const ctx: Ctx = { client, pid, cid: toClaimId(randomUUID()), mid: randomUUID() };
  await driveClaimTo(client, pid, ctx.cid, ctx.mid, state);
  await seedNomineeNameCheck(client, pid, ctx.cid);
  return ctx;
}

const adjudicate = (ctx: Ctx, outcome: 'approved' | 'denied' = 'approved') =>
  adjudicateClaim(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome, reasonCode: outcome === 'approved' ? 'r5_d_natural_death' : 'other',
    rationaleCiphertext: 'enc:v1:why', actorId: DA, actorDisplay: 'Anita', actor: 'operator',
  });
const vote = (ctx: Ctx, outcome: 'approved' | 'denied' = 'approved') =>
  voteOnFrozenClaim(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome, reasonCode: outcome === 'denied' ? 'other' : null,
    rationaleCiphertext: outcome === 'denied' ? 'enc:v1:deny' : null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
  });
const escalate = (ctx: Ctx) =>
  escalateClaim(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome: 'escalated', reasonCode: 'r9_routed_to_voting',
    rationaleCiphertext: 'enc:v1:esc', actorId: DA, actorDisplay: 'Anita', actor: 'operator',
  });
const resolve = (ctx: Ctx, outcome: 'approved' | 'denied') =>
  resolveEscalation(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome, reasonCode: outcome === 'denied' ? 'other' : null,
    rationaleCiphertext: 'enc:v1:resolve', actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
  });
const route = (ctx: Ctx) =>
  routeToR9(ctx.client, {
    claimCaseId: ctx.cid, pariwarId: ctx.pid, reasonCode: 'r9_special_case', rationaleCiphertext: null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
  });
const stateOf = async (ctx: Pick<Ctx, 'cid'>) =>
  (await getTx().tx.select({ s: schema.claims.currentState }).from(schema.claims).where(eq(schema.claims.claimCaseId, ctx.cid)))[0]!.s;

describe.skipIf(!hasDatabase)('Story 6.22f — an open fraud flag holds every approval (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('AC1 / AC2 — the SEVEN approvals wait; the same approval goes through after the close; a re-open holds it again (AC15)', () => {
    it('1 · the District Admin\'s approval; a DENIAL and an ESCALATION on the flagged claim go through', async () => {
      const ctx = await claimAt('verifier_review');
      await goesThrough(ctx.client, async () => {
        await flag(ctx);
        expect((await adjudicate(ctx, 'denied')).claimState).toBe('denied');
      });
      await goesThrough(ctx.client, async () => {
        await flag(ctx);
        await escalate(ctx);
      });
      await heldThenReleased(ctx, () => adjudicate(ctx));
      expect(await stateOf(ctx)).toBe('verifier_approved');
    });

    it('2 · the final vote; a deny vote, a route to R9 and a return for correction go through', async () => {
      const ctx = await claimAt('verifier_approved');
      for (const other of [
        () => vote(ctx, 'denied'),
        () => route(ctx),
        () =>
          returnToDistrictAdmin(ctx.client, {
            claimCaseId: ctx.cid, pariwarId: ctx.pid, reasonCode: 'other', rationaleCiphertext: 'enc:v1:return', actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
          }),
      ]) {
        await goesThrough(ctx.client, async () => {
          await flag(ctx);
          await other();
        });
      }
      await heldThenReleased(ctx, () => vote(ctx));
      expect(await stateOf(ctx)).toBe('state_trustee_approved');
    });

    it('3 · the R9 panel\'s finalize; a DENYING outcome goes through on the flagged claim', async () => {
      const seedR9 = async (pid: PariwarId) => {
        const { tx } = getTx();
        await seedClauseVersion(tx, pid, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
        for (const userId of PANEL) await seedRoleGrant(tx, pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid });
      };
      const ctx = await claimAt('verifier_approved', seedR9);
      await route(ctx);
      await openR9VotingSession(ctx.client, {
        claimCaseId: ctx.cid, pariwarId: ctx.pid, clauseId: R9_CLAUSE, panelActorIds: PANEL, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
      });
      const cast = (choice: 'approve' | 'deny') => async () => {
        for (const voter of PANEL.slice(0, 2)) {
          await castR9Vote(ctx.client, {
            claimCaseId: ctx.cid, pariwarId: ctx.pid, vote: choice, rationaleCiphertext: prepareR9VoteCiphertext(`enc:v1:${voter.slice(-3)}`), warningReasonCode: null,
            actorId: voter, actorDisplay: `Panelist ${voter.slice(-3)}`, actor: 'trustee',
          });
        }
      };
      const finalize = () => finalizeR9Outcome(ctx.client, { claimCaseId: ctx.cid, pariwarId: ctx.pid, actorId: PANEL[0]!, actorDisplay: 'Finalizer', actor: 'trustee' });
      await goesThrough(ctx.client, async () => {
        await cast('deny')();
        await flag(ctx);
        await finalize();
        expect(await stateOf(ctx)).toBe('denied');
      });
      await cast('approve')();
      await heldThenReleased(ctx, finalize);
      expect(await stateOf(ctx)).toBe('state_trustee_approved');
    });

    const saApprove = (client: Client, c: Returned, reason: string) =>
      decideEscalatedClosure(client, {
        pariwarId: PARIWAR_A, claimCaseId: c.cid, actorId: CC_SA, actorDisplay: 'Super Admin One', now: c.day(100), reason,
        noteCiphertext: 'enc:v1:sa-note', decisionRationaleCiphertext: 'enc:v1:sa-rationale', decision: 'approve',
      });

    it('4 · the Super Admin\'s full approve of an escalated closure', async () => {
      const { client } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const c = await returnedClaim(client, { mustAct: 'staff' });
      await escalateStaffCase(client, { pariwarId: PARIWAR_A, claimCaseId: c.cid, now: c.day(90) });
      await heldThenReleased({ client, pid: PARIWAR_A as PariwarId, cid: c.cid }, () => saApprove(client, c, 'details_verified'));
    });

    it('5 · ⭐ the `-251` WAIVED approve — it waives the name check ONLY, ⛔ the flag', async () => {
      const { client, tx } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const c = await reachedClaim(client, tx);
      await request(client, c);
      await decline(client, c);
      await heldThenReleased({ client, pid: PARIWAR_A as PariwarId, cid: c.cid }, () => saApprove(client, c, 'name_difference_accepted'));
    });

    it('⭐ AC1 — the Super Admin\'s CLOSE and REFUSAL of an escalated closure are ⛔ gated: each goes through on the flagged claim', async () => {
      const { client, tx } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const c = await reachedClaim(client, tx);
      await request(client, c);
      await decline(client, c);
      await flag({ client, pid: PARIWAR_A as PariwarId, cid: c.cid });
      await goesThrough(client, () => superAdmin(client, c, 'close', 'family_silent_after_reached'));
      await goesThrough(client, () => superAdmin(client, c, 'refuse', 'claim_not_payable'));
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

    it('7 · ⭐ N4 — `resolveEscalation` → approved (the FIRST approval of an escalated claim, which runs ⛔ gate): waits with the escalation still LIVE; a denial goes through', async () => {
      const ctx = await claimAt('verifier_review');
      await escalate(ctx);
      await goesThrough(ctx.client, async () => {
        await flag(ctx);
        expect((await resolve(ctx, 'denied')).claimState).toBe('denied');
      });
      await heldThenReleased(ctx, () => resolve(ctx, 'approved'));
      expect(await stateOf(ctx)).toBe('verifier_approved');
    });
  });

  it('AC1 — it binds BOTH steps, and answers AFTER the membership check (every earlier refusal keeps its code)', async () => {
    const { tx } = getTx();
    const ctx = await claimAt('verifier_approved');
    const gate = (s: 'district_admin' | 'final') => assertClaimApprovable(tx, ctx.pid, ctx.cid, toMemberId(ctx.mid), { approvingActorIds: [PA], step: s });
    await gate('final');
    await flag(ctx);
    await expect(gate('district_admin')).rejects.toBeInstanceOf(FraudFlagOpenError);
    await expect(gate('final')).rejects.toBeInstanceOf(FraudFlagOpenError);
    await ctx.client.query(
      `UPDATE claim_membership_checks SET superseded_at = now(), superseded_reason = 're_checked' WHERE claim_case_id = $1 AND superseded_at IS NULL`,
      [ctx.cid],
    );
    await expect(gate('final')).rejects.toBeInstanceOf(MembershipCheckRequiredError);
  });

  describe('AC3 — the cycle commit', () => {
    const commit = async (ctx: Pick<Ctx, 'client' | 'pid'>) => {
      await seedContributionAmount(ctx.client, ctx.pid);
      return commitCycleFreeze(ctx.client, { pariwarId: ctx.pid, commitId: randomUUID() as CycleFreezeCommitId, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
    };

    it('⭐ a claim flagged AFTER its final vote is SKIPPED and KEPT while a sibling commits; closed ⇒ the next commit takes it', async () => {
      const ctx = await claimAt('verifier_approved', async () => undefined);
      const sibling: Ctx = { ...ctx, cid: toClaimId(randomUUID()), mid: randomUUID() };
      await driveClaimTo(ctx.client, ctx.pid, sibling.cid, sibling.mid, 'verifier_approved');
      await seedNomineeNameCheck(ctx.client, ctx.pid, sibling.cid);
      await vote(ctx);
      await vote(sibling);
      await flag(ctx);
      expect((await commit(ctx)).committedClaimIds).toEqual([sibling.cid]);
      expect(await stateOf(ctx)).toBe('state_trustee_approved');
      const approvedEvents = async () =>
        (await ctx.client.query(`SELECT 1 FROM events_log WHERE stream_id = $1 AND event_type = 'claim.approved'`, [ctx.cid])).rowCount;
      expect(await approvedEvents()).toBe(0);
      await close(ctx);
      await reopen(ctx);
      expect((await commit(ctx)).committedClaimIds).toEqual([]);
      await close(ctx);
      expect((await commit(ctx)).committedClaimIds).toEqual([ctx.cid]);
      expect(await approvedEvents()).toBe(1);
    });

    it('PQ1 (ruled A) — `-637` Q1: a flag on a claim ALREADY `approved` holds ⛔ money: the claim stays `approved`', async () => {
      const ctx = await claimAt('verifier_approved', async () => undefined);
      await vote(ctx);
      expect((await commit(ctx)).committedClaimIds).toEqual([ctx.cid]);
      expect((await flag(ctx)).claimState).toBe('approved');
      expect(await stateOf(ctx)).toBe('approved');
    });
  });

  it('the gate reads through the caller\'s own scoped handle (⛔ another Pariwar\'s flag)', async () => {
    const ctx = await claimAt('verifier_approved');
    await flag(ctx);
    const elsewhere = toPariwarId(randomUUID());
    await enterAppScope(ctx.client, elsewhere);
    const db = bindScopedDb(ctx.client);
    const { readFraudFlagOpen } = await import('../../../src/claim/index.js');
    expect(await readFraudFlagOpen(db, ctx.pid, ctx.cid)).toBe(false);
    await enterAppScope(ctx.client, ctx.pid);
    expect(await readFraudFlagOpen(db, ctx.pid, ctx.cid)).toBe(true);
    // … and as SUPERUSER, so RLS is ⛔ what hides it (CR2-P16): the fragment's OWN `pariwar_id` term decides.
    await ctx.client.query('RESET ROLE');
    expect(await readFraudFlagOpen(db, elsewhere, ctx.cid)).toBe(false);
    expect(await readFraudFlagOpen(db, ctx.pid, ctx.cid)).toBe(true);
    // The approvers' line is a statement of its OWN (raw SQL since review round 2): the same proof for it (round 3, CR3-P6).
    const { readFraudFlagHistoryBulk } = await import('../../../src/claim/index.js');
    expect((await readFraudFlagHistoryBulk(db, elsewhere, [ctx.cid])).get(String(ctx.cid).toLowerCase())).toMatchObject({ status: 'none', waitsOn: null });
    expect((await readFraudFlagHistoryBulk(db, ctx.pid, [ctx.cid])).get(String(ctx.cid).toLowerCase())).toMatchObject({ status: 'flagged', waitsOn: 'district_admin' });
  });
});
