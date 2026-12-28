// Story 6.16a, Task 1 (AC14, AC18, AC19; DL9, DL18, DL19; `2026-12-27-680`) — what happens to a claim refused AGAIN after a won appeal, and to an R9
// answer that stands in the way of a second one. Live DB, per-test ROLLBACK, in app scope, through the REAL writers (⛔ events only: 6.39c's rule — legs
// that only append events hid a real fault).

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  R9AlreadyApprovedError,
  adjudicateClaim,
  castR9Vote,
  commitCycleFreeze,
  decideEscalatedClosure,
  escalateStaffCase,
  finalizeR9Outcome,
  getCycleFreezePending,
  getR9VotingQueue,
  initiateAppeal,
  noCorrectionHold,
  openR9VotingSession,
  prepareAppealCiphertext,
  prepareR9VoteCiphertext,
  readStandingRefusal,
  returnToDistrictAdmin,
  reviewAppealStage1,
  routeToR9,
  stepClaimBackAfterFinalVote,
  voteOnFrozenClaim,
  writeCorrectionMark,
} from '../../../src/claim/index.js';
import { addCalendarDays } from '../../../src/cycle-calendar/holiday-resolver.js';
import { type ClaimId, type CycleFreezeCommitId, type PariwarId, claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getMemberAccountOverlay } from '../../../src/member/overlay.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  driveClaimTo,
  enterAppScope,
  seedAcceptedDeathCertificate,
  seedClauseVersion,
  seedMembershipCheck,
  seedNomineeDeclaration,
  seedNomineeNameCheck,
  seedRoleGrant,
  seedContributionAmount,
} from '../_helpers.js';
import { SA, tenAmIst } from './_correction-closure-fixture.js';

const DA = 'd6d6d6d6-0000-4000-8000-00000000616a';
const PA = 'a6a6a6a6-0000-4000-8000-00000000616a';
const REVIEWER = 'e6e6e6e6-0000-4000-8000-00000000616a';
const FAMILY = 'c6c6c6c6-0000-4000-8000-00000000616a';
const PANEL = ['b6b6b6b6-0000-4000-8000-000000616a11', 'b6b6b6b6-0000-4000-8000-000000616a12'];
const R9_CLAUSE = 'niy.special-death.r9';

type Client = ReturnType<typeof getTx>['client'];
type Tx = ReturnType<typeof getTx>['tx'];
interface Office {
  readonly client: Client;
  readonly tx: Tx;
  readonly pid: PariwarId;
}
interface Ctx extends Office {
  readonly cid: ClaimId;
  readonly mid: string;
}

describe.skipIf(!hasDatabase)('Story 6.16a — the last refusal, and R9 deciding again', { timeout: 30000 }, () => {
  setupLiveDb();

  async function office(): Promise<Office> {
    const { client, tx } = getTx();
    const pid = toPariwarId(PARIWAR_A);
    await client.query('RESET ROLE');
    await seedClauseVersion(tx, pid, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
    for (const userId of PANEL) await seedRoleGrant(tx, pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid });
    await enterAppScope(client, pid);
    return { client, tx, pid };
  }
  /** A claim that would pass the whole gate, with a current membership check (an R9 "no" waits for one — `-665`). */
  async function claimAt(at: Office, state: 'verifier_review' | 'verifier_approved', mid: string = randomUUID()): Promise<Ctx> {
    const cid = toClaimId(randomUUID());
    await driveClaimTo(at.client, at.pid, cid, mid, state);
    await seedNomineeNameCheck(at.client, at.pid, cid, { membershipCheck: 'skip', inspection: 'completed' });
    await seedMembershipCheck(at.tx, {
      pariwarId: at.pid, claimCaseId: cid, deceasedMemberId: mid, lapseOutcome: 'not_lapsed',
      reviewId: await seedAcceptedDeathCertificate(at.client, { pariwarId: at.pid, claimCaseId: cid }),
    });
    return { ...at, cid, mid };
  }

  const who = (c: Ctx) => ({ claimCaseId: c.cid, pariwarId: c.pid });
  const pa = { actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' } as const;
  const daDenies = (c: Ctx) =>
    adjudicateClaim(c.client, { ...who(c), outcome: 'denied', reasonCode: 'concealment_flag_uphold', rationaleCiphertext: 'enc:v1:why', actorId: DA, actorDisplay: 'Anita', actor: 'operator' });
  const vote = (c: Ctx, outcome: 'approved' | 'denied') =>
    voteOnFrozenClaim(c.client, { ...who(c), ...pa, outcome, reasonCode: outcome === 'denied' ? 'documents_insufficient' : null, rationaleCiphertext: outcome === 'denied' ? 'enc:v1:why' : null });
  const route = (c: Ctx) => routeToR9(c.client, { ...who(c), ...pa, reasonCode: 'r9_special_case', rationaleCiphertext: null });
  const openPanel = (c: Ctx) => openR9VotingSession(c.client, { ...who(c), ...pa, clauseId: R9_CLAUSE, panelActorIds: PANEL });
  const finalize = (c: Ctx) => finalizeR9Outcome(c.client, { ...who(c), actorId: PANEL[0]!, actorDisplay: 'Panelist', actor: 'trustee' });
  async function r9Decides(c: Ctx, how: 'approve' | 'deny') {
    await route(c);
    await openPanel(c);
    for (const voter of PANEL) {
      await castR9Vote(c.client, { ...who(c), vote: how, rationaleCiphertext: prepareR9VoteCiphertext('enc:v1:v'), warningReasonCode: null, actorId: voter, actorDisplay: 'Panelist', actor: 'trustee' });
    }
    return finalize(c);
  }
  const appeal = (c: Ctx) => initiateAppeal(c.client, { ...who(c), initiatedByActor: FAMILY, initiatedOnBehalf: false, actor: 'member' });
  async function won(c: Ctx): Promise<void> {
    await appeal(c);
    const res = await reviewAppealStage1(c.client, {
      ...who(c), decision: 'reversed', dispositionCategory: 'procedural_correction', rationaleCiphertext: prepareAppealCiphertext('enc:v1:r'),
      reviewerActorId: REVIEWER, reviewerDisplay: 'A reviewer', actor: 'operator',
    });
    expect(res.claimState).toBe('reversed');
  }
  const commit = async (c: Ctx) => {
    await seedContributionAmount(c.client, c.pid);
    return (await commitCycleFreeze(c.client, { pariwarId: c.pid, commitId: randomUUID() as CycleFreezeCommitId, ...pa })).committedClaimIds;
  };

  const state = async (c: Ctx) => (await c.tx.select({ s: schema.claims.currentState }).from(schema.claims).where(eq(schema.claims.claimCaseId, c.cid)))[0]!.s;
  const events = async (c: Ctx, type: string) =>
    (await c.client.query<{ v: number; payload: Record<string, unknown>; actor_id: string }>(`SELECT event_version::int AS v, payload, actor_id FROM events_log WHERE stream_id = $1 AND event_type = $2 ORDER BY event_version`, [c.cid, type])).rows;
  const eventCount = async (c: Ctx) => Number((await c.client.query<{ n: string }>('SELECT count(*) AS n FROM events_log WHERE stream_id = $1', [c.cid])).rows[0]!.n);
  const frozen = async (c: Ctx) => (await getMemberAccountOverlay(c.tx, toMemberId(c.mid), new Date(Date.now() + 60_000))).accountFrozen;
  const decisions = async (c: Ctx, phase: string) =>
    (await c.client.query<{ outcome: string; live: boolean }>(
      `SELECT outcome::text AS outcome, superseded_at IS NULL AS live FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND phase = $2 ORDER BY (superseded_at IS NULL), outcome::text`, [c.cid, phase])).rows.map((r) => [r.outcome, r.live]);
  const sessions = async (c: Ctx) =>
    (await c.client.query<{ outcome: string | null; live: boolean }>(
      `SELECT outcome::text AS outcome, superseded_at IS NULL AS live FROM claim_r9_voting_sessions WHERE claim_case_id = $1 ORDER BY (superseded_at IS NULL)`, [c.cid])).rows.map((r) => [r.outcome, r.live]);
  const liveR9Votes = async (c: Ctx) =>
    Number((await c.client.query<{ n: string }>('SELECT count(*) AS n FROM claim_r9_votes WHERE claim_case_id = $1 AND superseded_at IS NULL', [c.cid])).rows[0]!.n);

  // ── AC14 — the dead member's account is let go ─────────────────────────────────────────────────────────────────────────────────────
  describe('AC14 — refused again after a won appeal: the account is let go', () => {
    it('by the FINAL VOTE; a first refusal writes no such event', async () => {
      const c = await claimAt(await office(), 'verifier_approved');
      const first = await vote(c, 'denied');
      expect(first).toMatchObject({ claimState: 'denied', deniedNoAppeal: false });
      expect(await events(c, 'claim.denied_no_appeal')).toEqual([]);
      expect(await frozen(c)).toBe(true);

      await won(c);
      const again = await vote(c, 'denied');
      expect(again).toMatchObject({ claimState: 'denied', deniedNoAppeal: true });
      const written = await events(c, 'claim.denied_no_appeal');
      expect(written).toHaveLength(1);
      expect(written[0]).toMatchObject({ actor_id: PA, payload: { from_state: 'denied', to_state: 'denied', trigger: 'cycle_freeze_vote_deny_after_appeal', actor: 'trustee', deceased_member_id: c.mid } });
      // The version handed back is the refusal's own, ⛔ the release's.
      expect(again.eventVersion).toBe((await events(c, 'claim.state_trustee_denied')).at(-1)!.v);
      expect(await frozen(c)).toBe(false);
    });

    it('an APPROVAL after a won appeal lets nothing go', async () => {
      const c = await claimAt(await office(), 'verifier_approved');
      await vote(c, 'denied');
      await won(c);
      expect(await vote(c, 'approved')).toMatchObject({ claimState: 'state_trustee_approved', deniedNoAppeal: false });
      expect(await events(c, 'claim.denied_no_appeal')).toEqual([]);
      expect(await frozen(c)).toBe(true);
    });

    it('by the R9 PANEL; a first R9 refusal writes no such event, and a replayed finalise writes no second one', async () => {
      const at = await office();
      const once = await claimAt(at, 'verifier_approved');
      expect(await r9Decides(once, 'deny')).toMatchObject({ claimState: 'denied', deniedNoAppeal: false });
      expect(await events(once, 'claim.denied_no_appeal')).toEqual([]);
      expect(await frozen(once)).toBe(true);

      const c = await claimAt(at, 'verifier_review');
      await daDenies(c);
      await won(c);
      const again = await r9Decides(c, 'deny');
      expect(again).toMatchObject({ claimState: 'denied', deniedNoAppeal: true, idempotentReplay: false });
      const written = await events(c, 'claim.denied_no_appeal');
      expect(written).toHaveLength(1);
      expect(written[0]).toMatchObject({ actor_id: PANEL[0], payload: { trigger: 'r9_panel_finalize_deny_after_appeal', deceased_member_id: c.mid } });
      expect(again.eventVersion).toBe((await events(c, 'claim.r9_outcome')).at(-1)!.v);
      expect(await frozen(c)).toBe(false);

      const before = await eventCount(c);
      expect(await finalize(c)).toMatchObject({ idempotentReplay: true, deniedNoAppeal: false });
      expect(await eventCount(c)).toBe(before);
    });

    it('while ANOTHER claim of the same death is open the account stays held', async () => {
      const at = await office();
      const c = await claimAt(at, 'verifier_approved');
      const other = await claimAt(at, 'verifier_review', c.mid);
      await vote(c, 'denied');
      await won(c);
      // `won` can close other claims only for a suspicion refusal; this one is ordinary, so the second claim is still open.
      expect(await state(other)).toBe('verifier_review');
      await vote(c, 'denied');
      expect(await events(c, 'claim.denied_no_appeal')).toHaveLength(1);
      expect(await frozen(c)).toBe(true);
    });
  });

  // ── AC18 — R9 can decide again after its refusal was reversed ───────────────────────────────────────────────────────────────────────
  describe('AC18 — a claim R9 refused, won on appeal (it was stuck for good)', () => {
    async function r9RefusedAndWon(at: Office): Promise<Ctx> {
      const c = await claimAt(at, 'verifier_approved');
      await r9Decides(c, 'deny');
      await won(c);
      // ⛔ Nothing is retired at the reversal itself: the appeal still reads which refusal stood.
      expect(await sessions(c)).toEqual([['denied', true]]);
      expect(await decisions(c, 'r9_outcome')).toEqual([['denied', true]]);
      return c;
    }

    it('sent to R9 again: on the queue, a new panel opens, and its second "no" lets the account go and is the refusal that stands', async () => {
      const c = await r9RefusedAndWon(await office());
      await route(c);
      expect(await sessions(c)).toEqual([['denied', false]]);
      expect(await liveR9Votes(c)).toBe(0);
      expect(await decisions(c, 'r9_outcome')).toEqual([['denied', false]]);
      expect((await getR9VotingQueue(c.tx, c.pid)).map((r) => r.claimCaseId)).toContain(c.cid);
      await openPanel(c);
      for (const voter of PANEL) {
        await castR9Vote(c.client, { ...who(c), vote: 'deny', rationaleCiphertext: prepareR9VoteCiphertext('enc:v1:v2'), warningReasonCode: null, actorId: voter, actorDisplay: 'Panelist', actor: 'trustee' });
      }
      expect(await finalize(c)).toMatchObject({ claimState: 'denied', deniedNoAppeal: true });
      expect(await decisions(c, 'r9_outcome')).toEqual([['denied', false], ['denied', true]]);
      expect(await readStandingRefusal(c.tx, c.pid, c.cid)).toEqual({ kind: 'r9_panel' });
      expect(await frozen(c)).toBe(false);
    });

    it('…or R9 approves it, and it goes on to the cycle commit', async () => {
      const c = await r9RefusedAndWon(await office());
      expect(await r9Decides(c, 'approve')).toMatchObject({ claimState: 'state_trustee_approved', deniedNoAppeal: false });
      expect(await commit(c)).toContain(c.cid);
    });

    it('…or the FINAL VOTE decides it: the old R9 refusal is retired, so a later finding sends it back to the vote, ⛔ to R9', async () => {
      const c = await r9RefusedAndWon(await office());
      expect((await vote(c, 'approved')).claimState).toBe('state_trustee_approved');
      expect(await sessions(c)).toEqual([['denied', false]]);
      expect(await liveR9Votes(c)).toBe(0);
      expect(await decisions(c, 'r9_outcome')).toEqual([['denied', false]]);
      const [row] = await c.tx.select().from(schema.claims).where(eq(schema.claims.claimCaseId, c.cid));
      const back = await stepClaimBackAfterFinalVote(c.client, {
        pariwarId: c.pid, row: row!, eventType: 'claim.nominee_disqualified', trigger: 'nominee_disqualified',
        ids: { finding_id: randomUUID(), nominee_version_id: randomUUID(), recorded_on_claim_case_id: c.cid }, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
      });
      expect(back).toMatchObject({ movedBack: true, state: 'verifier_approved' });
      expect(await decisions(c, 'routing')).toEqual([['routed_to_r9', false]]);
    });

    it('…or the Super Admin’s correction refusal does, by the same retirement', async () => {
      const c = await r9RefusedAndWon(await office());
      await seedNomineeDeclaration(c.tx, c.pid, c.mid);
      await returnToDistrictAdmin(c.client, { ...who(c), ...pa, reasonCode: 'other', rationaleCiphertext: 'enc:v1:return' });
      const mark = await writeCorrectionMark(c.client, { ...who(c), mustAct: 'staff', actorId: PA, actorDisplay: 'Pariwar Admin', setByRole: 'pariwar_admin', noteCiphertext: null, isReturnMark: true, hold: noCorrectionHold });
      const day = (n: number) => tenAmIst(addCalendarDays(mark.openedRun!.day0, n));
      await escalateStaffCase(c.client, { ...who(c), now: day(90) });
      const out = await decideEscalatedClosure(c.client, {
        ...who(c), actorId: SA, actorDisplay: 'Super Admin One', now: day(100), decision: 'refuse',
        reason: schema.CLOSURE_SUPER_ADMIN_REASONS.refused[0], refusalReasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:n', decisionRationaleCiphertext: 'enc:v1:r',
      });
      expect(out.chain).toMatchObject({ claimState: 'denied', deniedNoAppeal: true });
      expect((await events(c, 'claim.denied_no_appeal')).map((e) => e.payload.trigger)).toEqual(['correction_super_admin_refusal_after_appeal']);
      expect(await sessions(c)).toEqual([['denied', false]]);
      expect(await decisions(c, 'r9_outcome')).toEqual([['denied', false]]);
      expect(await frozen(c)).toBe(false);
    });

    it('controls: an R9 refusal still under appeal keeps its session, votes and row; a claim R9 never refused is routed as today', async () => {
      const at = await office();
      const c = await claimAt(at, 'verifier_approved');
      await r9Decides(c, 'deny');
      await appeal(c);
      expect(await sessions(c)).toEqual([['denied', true]]);
      expect(await liveR9Votes(c)).toBe(2);
      expect(await decisions(c, 'r9_outcome')).toEqual([['denied', true]]);
      expect(await readStandingRefusal(c.tx, c.pid, c.cid, { whileUnderAppeal: true })).toEqual({ kind: 'r9_panel' });

      const plain = await claimAt(at, 'verifier_approved');
      await route(plain);
      expect(await decisions(plain, 'routing')).toEqual([['routed_to_r9', true]]);
      await openPanel(plain);
    });
  });

  // ── AC19 — R9's approval is not referred again ────────────────────────────────────────────────────────────────────────────────────
  it('AC19 — once R9 has approved, "Route to R9" is refused and writes nothing; the claim is still committed; one the final vote approved can be sent', async () => {
    const at = await office();
    const c = await claimAt(at, 'verifier_approved');
    await r9Decides(c, 'approve');
    const voted = await claimAt(at, 'verifier_approved');
    await vote(voted, 'approved');
    const pending = async (x: Ctx) => {
      const all = await getCycleFreezePending(x.tx, x.pid);
      return [...all.readyToFreeze, ...all.escalated, ...all.votedPendingCommit].find((r) => r.claimCaseId === x.cid)!;
    };
    expect((await pending(c)).r9Approved).toBe(true);
    expect((await pending(voted)).r9Approved).toBe(false);

    const before = [await eventCount(c), await decisions(c, 'routing'), await decisions(c, 'r9_outcome'), await sessions(c)];
    await c.client.query('SAVEPOINT refused');
    await expect(route(c)).rejects.toBeInstanceOf(R9AlreadyApprovedError);
    // Read BEFORE the rollback: a write that happened ahead of the refusal would show here.
    expect([await eventCount(c), await decisions(c, 'routing'), await decisions(c, 'r9_outcome'), await sessions(c)]).toEqual(before);
    await c.client.query('ROLLBACK TO SAVEPOINT refused');

    await route(voted);
    expect((await pending(voted)).routedToR9).toBe(true);
    const committed = await commit(c);
    expect(committed).toContain(c.cid);
    expect(committed).not.toContain(voted.cid);
  });
});
