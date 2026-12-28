// Story 6.39c (Tasks 3, 4; AC3–AC8, AC10) — a lapsed membership holds a claim; staff end it; ONE trustee decides the family's appeal. Live DB, per-test
// ROLLBACK, in app scope, through the REAL writers (⛔ events only): deny → appeal → trustee → final vote → monthly commit.
//
// The membership check itself is a RAW row (`seedMembershipCheck`): what makes a check say "lapsed" is `lapse-at-death.spec.ts`'s and the API spec's.

import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  AppealReviewerConflictError,
  AppealTrusteeDecidesError,
  listOpenAppealCasesForPariwar,
  type DecideLapseExceptionInput,
  LAPSE_AFTER_APPEAL_STATES,
  LapseExceptionRefusedError,
  type LapseExceptionRefusal,
  LapseExceptionUndecidedError,
  LapseReasonAfterAppealError,
  LapseReasonRequiredError,
  LapseRecheckPendingError,
  LapsedBeforeDeathNotShownError,
  RefusalNeedsMembershipCheckError,
  TRUSTEE_VOTABLE_STATES,
  adjudicateClaim,
  castR9Vote,
  commitCycleFreeze,
  decideEscalatedClosure,
  decideLapseException,
  isWonAppealStillUnderReview,
  escalateClaim,
  escalateStaffCase,
  finalizeR9Outcome,
  initiateAppeal,
  listClaimsUnderCorrection,
  listDecidedLapseCases,
  listWaitingLapseCases,
  membershipCheckApprovalState,
  noCorrectionHold,
  openR9VotingSession,
  prepareAppealCiphertext,
  prepareR9VoteCiphertext,
  readStandingMembershipRefusal,
  readStandingRefusal,
  resolveEscalation,
  returnToDistrictAdmin,
  reviewAppealStage1,
  reviseDecision,
  routeToR9,
  stepClaimBackAfterFinalVote,
  trusteeDecidesAppeal,
  voteOnFrozenClaim,
  writeCorrectionMark,
} from '../../../src/claim/index.js';
import {
  type ClaimId,
  type CycleFreezeCommitId,
  type PariwarId,
  claimId as toClaimId,
  claimLapseExceptionId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
} from '../../../src/ids/index.js';
import { addCalendarDays } from '../../../src/cycle-calendar/holiday-resolver.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  driveClaimTo,
  enterAppScope,
  seedAcceptedDeathCertificate,
  seedClauseVersion,
  seedEvent,
  seedLockInEntered,
  seedMembershipCheck,
  seedNomineeDeclaration,
  seedNomineeNameCheck,
  seedRejectedDeathCertificate,
  seedRoleGrant,
  seedContributionAmount,
} from '../_helpers.js';
import { SA, returnedClaim, tenAmIst } from './_correction-closure-fixture.js';

const DA = 'd6d6d6d6-0000-4000-8000-00000000039c';
const PA = 'a6a6a6a6-0000-4000-8000-00000000039c';
const REVIEWER = 'e6e6e6e6-0000-4000-8000-00000000039c';
const T1 = 'f6f6f6f6-0000-4000-8000-0000000039c1';
const T2 = 'f6f6f6f6-0000-4000-8000-0000000039c2';
const FAMILY = 'c6c6c6c6-0000-4000-8000-00000000039c';
const V1 = 'b6b6b6b6-0000-4000-8000-000000039c11';
const V2 = 'b6b6b6b6-0000-4000-8000-000000039c12';
const PANEL = [V1, V2];
const R9_CLAUSE = 'niy.special-death.r9';

type Client = ReturnType<typeof getTx>['client'];
type Tx = ReturnType<typeof getTx>['tx'];
interface Ctx {
  client: Client;
  tx: Tx;
  pid: PariwarId;
  cid: ClaimId;
  mid: string;
  /** The lapse event the claim's check names. */
  lapse: string;
}
type Lapse = 'not_lapsed' | 'lapsed_within_90_days' | 'lapsed_over_90_days';

describe.skipIf(!hasDatabase)('Story 6.39c — a lapsed membership and the trustee’s exception', { timeout: 30000 }, () => {
  setupLiveDb();

  /** Two trustees and a Pariwar scope — once per test. */
  async function office(): Promise<{ client: Client; tx: Tx; pid: PariwarId }> {
    const { client, tx } = getTx();
    const pid = toPariwarId(PARIWAR_A);
    await client.query('RESET ROLE');
    for (const userId of [T1, T2]) await seedRoleGrant(tx, pid, { userId, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: pid });
    await seedClauseVersion(tx, pid, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
    for (const userId of PANEL) await seedRoleGrant(tx, pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid });
    await enterAppScope(client, pid);
    return { client, tx, pid };
  }

  /** A claim approvable but for its check, at `state`, for `mid` (default: a new death), whose live check says `lapse`. */
  async function claimWith(
    lapse: Lapse,
    opts: { state?: 'verifier_review' | 'verifier_approved'; mid?: string; lapseEvent?: string; at?: { client: Client; tx: Tx; pid: PariwarId } } = {},
  ): Promise<Ctx> {
    const { client, tx, pid } = opts.at ?? (await office());
    const cid = toClaimId(randomUUID());
    const mid = opts.mid ?? randomUUID();
    await driveClaimTo(client, pid, cid, mid, opts.state ?? 'verifier_review');
    await seedNomineeNameCheck(client, pid, cid, { membershipCheck: 'skip', inspection: 'completed' });
    const ctx = { client, tx, pid, cid, mid, lapse: opts.lapseEvent ?? randomUUID() };
    await check(ctx, lapse);
    return ctx;
  }
  /** Record a NEW raw check (even with the same outcome); returns its id. */
  async function check(ctx: Ctx, lapse: Lapse, lapseEvent = ctx.lapse, identityOutcome?: 'not_confirmed'): Promise<string> {
    await ctx.client.query(`UPDATE claim_membership_checks SET superseded_at = now(), superseded_reason = 're_checked' WHERE claim_case_id = $1 AND superseded_at IS NULL`, [ctx.cid]);
    return seedMembershipCheck(ctx.tx, {
      pariwarId: ctx.pid,
      claimCaseId: ctx.cid,
      deceasedMemberId: ctx.mid,
      reviewId: await seedAcceptedDeathCertificate(ctx.client, { pariwarId: ctx.pid, claimCaseId: ctx.cid }),
      lapseOutcome: lapse,
      graceExpiredEventId: lapseEvent,
      ...(identityOutcome === undefined ? {} : { identityOutcome }),
    });
  }

  const by = { rationaleCiphertext: 'enc:v1:why', actorDisplay: 'Someone' } as const;
  const deny = (c: Ctx, reasonCode = 'lapsed_before_death') =>
    adjudicateClaim(c.client, { claimCaseId: c.cid, pariwarId: c.pid, outcome: 'denied', reasonCode: reasonCode as never, actorId: DA, actor: 'operator', ...by });
  const vote = (c: Ctx, reasonCode: string | null = null) =>
    voteOnFrozenClaim(c.client, {
      claimCaseId: c.cid, pariwarId: c.pid, outcome: reasonCode === null ? 'approved' : 'denied', reasonCode: reasonCode as never,
      rationaleCiphertext: reasonCode === null ? null : 'enc:v1:why', actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
    });
  const appeal = (c: Ctx, by_ = FAMILY) =>
    initiateAppeal(c.client, { claimCaseId: c.cid, pariwarId: c.pid, initiatedByActor: by_, initiatedOnBehalf: false, actor: 'member' });
  const stage1 = (c: Ctx, decision: 'reversed' | 'advance' = 'reversed') =>
    reviewAppealStage1(c.client, {
      claimCaseId: c.cid, pariwarId: c.pid, decision, dispositionCategory: decision === 'reversed' ? 'procedural_correction' : null,
      rationaleCiphertext: prepareAppealCiphertext('enc:v1:r'), reviewerActorId: REVIEWER, reviewerDisplay: 'A reviewer', actor: 'operator',
    });
  const commit = async (c: Ctx) => {
    await seedContributionAmount(c.client, c.pid);
    return (await commitCycleFreeze(c.client, { pariwarId: c.pid, commitId: randomUUID() as CycleFreezeCommitId, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' })).committedClaimIds;
  };

  const liveCheckId = async (c: Ctx): Promise<string> =>
    (await c.client.query<{ id: string }>('SELECT check_id AS id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL', [c.cid])).rows[0]!.id;
  /** A trustee's decision with everything the outcome needs; `over` breaks it. */
  const decide = async (c: Ctx, decision: 'allowed' | 'refused' | 'check_again', over: Partial<DecideLapseExceptionInput> = {}) =>
    decideLapseException(c.client, {
      exceptionId: claimLapseExceptionId(randomUUID()), claimCaseId: c.cid, pariwarId: c.pid, membershipCheckId: over.membershipCheckId ?? (await liveCheckId(c)), decision,
      reasonCode: decision === 'allowed' ? 'hospital_stay' : null,
      reasonsCiphertext: 'enc:v1:reasons', proofCiphertext: decision === 'allowed' ? 'enc:v1:proof' : null,
      familyContact: decision === 'check_again' ? null : 'asked', contactNumberAvailable: true, notInvolvedConfirmed: true,
      appealRationaleCiphertext: prepareAppealCiphertext('enc:v1:see-the-decision'), actorId: T1, actorDisplay: 'Trustee One', actor: 'trustee', ...over,
    });

  const state = async (c: Ctx) => (await c.tx.select({ s: schema.claims.currentState }).from(schema.claims).where(eq(schema.claims.claimCaseId, c.cid)))[0]!.s;
  const appealStatus = async (c: Ctx) => (await c.tx.select({ s: schema.claimAppeals.status }).from(schema.claimAppeals).where(eq(schema.claimAppeals.claimCaseId, c.cid)))[0]?.s;
  const events = async (c: Ctx, type?: string) =>
    (await c.client.query<{ event_type: string; payload: Record<string, unknown> }>(`SELECT event_type, payload FROM events_log WHERE stream_id = $1 AND ($2::text IS NULL OR event_type = $2) ORDER BY event_version`, [c.cid, type ?? null])).rows;
  const rows = async (c: Ctx) => c.tx.select().from(schema.claimLapseExceptions).where(eq(schema.claimLapseExceptions.claimCaseId, c.cid));
  const gate = (c: Ctx) => membershipCheckApprovalState(c.tx, c.pid, c.cid, toMemberId(c.mid));
  const waiting = async (c: Ctx) => (await listWaitingLapseCases(c.tx, c.pid)).items.find((i) => i.claimCaseId === c.cid);
  const queued = async (c: Ctx) => (await listClaimsUnderCorrection(c.tx, c.pid)).find((r) => r.claimCaseId === c.cid);

  /** `fn` refuses with exactly this, and wrote nothing — counted BEFORE the rollback; the transaction stays usable. */
  async function refuses(c: Ctx, fn: () => Promise<unknown>, match: ((e: unknown) => boolean) | (new (...a: never[]) => Error)): Promise<void> {
    const count = async () => [(await events(c)).length, (await rows(c)).length, await state(c)];
    const before = await count();
    await c.client.query('SAVEPOINT r');
    const ok = (e: unknown) => ('prototype' in match && match.prototype instanceof Error ? e instanceof (match as never) : (match as (e: unknown) => boolean)(e));
    await expect(fn()).rejects.toSatisfy(ok);
    expect(await count()).toEqual(before);
    await c.client.query('ROLLBACK TO SAVEPOINT r');
  }
  const refused = (reason: LapseExceptionRefusal) => (e: unknown) => e instanceof LapseExceptionRefusedError && e.reason === reason;
  let savepoints = 0;
  async function undone<T>(c: Ctx, fn: () => Promise<T>): Promise<T> {
    const name = `u${(savepoints += 1)}`; // its own name: an inner one must not shadow an outer one
    await c.client.query(`SAVEPOINT ${name}`);
    const r = await fn();
    await c.client.query(`ROLLBACK TO SAVEPOINT ${name}`);
    return r;
  }

  /** Denied for the lapse by the District Admin, and appealed. */
  async function appealed(lapse: Lapse = 'lapsed_within_90_days', opts: Parameters<typeof claimWith>[1] = {}): Promise<Ctx> {
    const c = await claimWith(lapse, opts);
    await deny(c);
    await appeal(c);
    return c;
  }
  /** Refused for ANOTHER reason, reversed by the ordinary reviewers, and only then found lapsed: the one appeal is spent. */
  async function spent(lapse: Lapse = 'lapsed_within_90_days', opts: Parameters<typeof claimWith>[1] = {}): Promise<Ctx> {
    const c = await claimWith('not_lapsed', opts);
    await deny(c, 'concealment_flag_uphold');
    await appeal(c);
    await stage1(c);
    await check(c, lapse);
    return c;
  }

  /** The member's joining record and its lock-in: without them ⛔ check can be recorded, and nothing waits for one. */
  async function joined(c: Ctx): Promise<void> {
    await seedEvent(c.tx, c.pid, {
      streamId: c.mid, eventType: 'member.joining_submitted', eventVersion: 1,
      payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' },
    });
    await seedLockInEntered(c.tx, c.pid, c.mid, { lengthDays: 15 });
  }
  /** As the claim stands before the District Admin has recorded any check. */
  const unchecked = (c: Ctx) => c.client.query(`UPDATE claim_membership_checks SET superseded_at = now(), superseded_reason = 're_checked' WHERE claim_case_id = $1 AND superseded_at IS NULL`, [c.cid]);
  /** A re-review of the certificate: the live check is now stale. */
  const reReviewed = (c: Ctx) => seedAcceptedDeathCertificate(c.client, { pariwarId: c.pid, claimCaseId: c.cid, registerCheck: 'could_not_check' });
  const rejectCertificate = (c: Ctx) => seedRejectedDeathCertificate(c.client, { pariwarId: c.pid, claimCaseId: c.cid });

  // ── AC4 — staff can end it, and only with its own reason ─────────────────────────────────────────────────────────────────────────────
  describe('AC4 — the deny reason', () => {
    it('`lapsed_before_death` only while the gate answers it, on the District Admin’s denial and the final vote', async () => {
      const at = await office();
      const clean = await claimWith('not_lapsed', { at });
      await refuses(clean, () => deny(clean), LapsedBeforeDeathNotShownError);
      const cleanVote = await claimWith('not_lapsed', { at, state: 'verifier_approved' });
      await refuses(cleanVote, () => vote(cleanVote, 'lapsed_before_death'), LapsedBeforeDeathNotShownError);
      for (const lapse of ['lapsed_within_90_days', 'lapsed_over_90_days'] as const) {
        const c = await claimWith(lapse, { at });
        expect((await deny(c)).claimState).toBe('denied');
        const v = await claimWith(lapse, { at, state: 'verifier_approved' });
        expect((await vote(v, 'lapsed_before_death')).claimState).toBe('denied');
      }
    });

    it('a GENERAL reason is refused while the gate answers it — the denial, the final vote (both words), the escalation’s denial; a specific one passes', async () => {
      const at = await office();
      const c = await claimWith('lapsed_within_90_days', { at });
      await refuses(c, () => deny(c, 'other'), LapseReasonRequiredError);
      expect((await undone(c, () => deny(c, 'concealment_flag_uphold'))).claimState).toBe('denied');
      const v = await claimWith('lapsed_over_90_days', { at, state: 'verifier_approved' });
      await refuses(v, () => vote(v, 'other'), LapseReasonRequiredError);
      await refuses(v, () => vote(v, 'standing_not_met'), LapseReasonRequiredError);
      expect((await undone(v, () => vote(v, 'documents_insufficient'))).claimState).toBe('denied');

      const e = await claimWith('lapsed_within_90_days', { at });
      await escalateClaim(e.client, { claimCaseId: e.cid, pariwarId: e.pid, outcome: 'escalated', reasonCode: 'r9_routed_to_voting', actorId: DA, actor: 'operator', ...by });
      const resolve = (reasonCode: string) =>
        resolveEscalation(e.client, { claimCaseId: e.cid, pariwarId: e.pid, outcome: 'denied', reasonCode: reasonCode as never, actorId: PA, actor: 'trustee', ...by });
      await refuses(e, () => resolve('other'), LapseReasonRequiredError);
      await refuses(e, () => resolve('standing_not_met'), LapseReasonRequiredError);
      await refuses(e, () => resolve('lapsed_before_death'), (x) => (x as Error).name === 'TrusteeReasonCodeError');
      expect((await undone(e, () => resolve('documents_insufficient'))).claimState).toBe('denied');
      // The control: with no lapse, the general reasons are as they were.
      const clean = await claimWith('not_lapsed', { at });
      expect((await deny(clean, 'other')).claimState).toBe('denied');
    });

    it('revising: OFF the lapse is refused while the gate answers it; ONTO it needs the gate, and is refused after an appeal; a note-only revise passes', async () => {
      const at = await office();
      const revise = (c: Ctx, reasonCode: string) =>
        reviseDecision(c.client, { claimCaseId: c.cid, pariwarId: c.pid, outcome: 'denied', reasonCode: reasonCode as never, actorId: DA, actor: 'operator', ...by });
      const c = await claimWith('lapsed_within_90_days', { at });
      await deny(c);
      await refuses(c, () => revise(c, 'concealment_flag_uphold'), LapseReasonRequiredError);
      await refuses(c, () => revise(c, 'other'), LapseReasonRequiredError);
      await undone(c, () => revise(c, 'lapsed_before_death'));

      const onto = await claimWith('lapsed_within_90_days', { at });
      await deny(onto, 'concealment_flag_uphold');
      await undone(onto, () => revise(onto, 'lapsed_before_death'));
      await refuses(onto, () => revise(onto, 'other'), LapseReasonRequiredError);
      const clean = await claimWith('not_lapsed', { at });
      await deny(clean, 'other');
      await refuses(clean, () => revise(clean, 'lapsed_before_death'), LapsedBeforeDeathNotShownError);

      // Upheld by the ordinary reviewers would leave it `denied` with an appeal; the anchor alone is what the rule reads.
      await onto.tx.insert(schema.claimAppeals).values({ claimCaseId: onto.cid, pariwarId: onto.pid, currentStage: '3', initiatedByActor: FAMILY, status: 'upheld_final' });
      await refuses(onto, () => revise(onto, 'lapsed_before_death'), LapseReasonAfterAppealError);
    });
  });

  // ── AC5 — only a trustee decides the appeal ──────────────────────────────────────────────────────────────────────────────────────────
  describe('AC5 — whose appeal it is (DL7)', () => {
    it('(a) a refusal for the lapse: stage 1 refuses BOTH its outcomes; the trustee’s list has it. Another refusal works as before, even on a lapsed claim', async () => {
      const at = await office();
      const c = await appealed('lapsed_within_90_days', { at });
      for (const d of ['reversed', 'advance'] as const) await refuses(c, () => stage1(c, d), AppealTrusteeDecidesError);
      expect(await waiting(c)).toMatchObject({ way: 'appeal', lapseOutcome: 'lapsed_within_90_days' });

      const other = await claimWith('lapsed_within_90_days', { at });
      await deny(other, 'concealment_flag_uphold');
      await appeal(other);
      expect(await waiting(other)).toBeUndefined();
      expect((await stage1(other, 'advance')).claimState).toBe('appeal_stage_2');
    });

    it('⭐ Task 5.2 — Trustee-Lite’s open-appeal list leaves out what only a trustee decides, and reads on past them', async () => {
      const at = await office();
      const lapsed = [await appealed('lapsed_within_90_days', { at }), await appealed('lapsed_over_90_days', { at })];
      const other = await claimWith('lapsed_within_90_days', { at }); // lapsed too, but refused for its own reason
      await deny(other, 'concealment_flag_uphold');
      await appeal(other);
      // The list is oldest first: put the two left-out rows ahead of the one shown (in one transaction all three share `now()`).
      for (const c of lapsed) await at.tx.update(schema.claimAppeals).set({ updatedAt: new Date('2020-01-01T00:00:00.000Z') }).where(eq(schema.claimAppeals.claimCaseId, c.cid));
      const ids = async (limit?: number) => (await listOpenAppealCasesForPariwar(at.tx, at.pid, limit === undefined ? {} : { limit })).map((r) => r.claimCaseId);
      const all = await ids();
      expect(all).toContain(other.cid);
      for (const c of lapsed) expect(all).not.toContain(c.cid);
      // A page of one is not spent on a row that is left out.
      expect(await ids(1)).toEqual([other.cid]);
    });

    it('(b) a lapse refused behind a GENERAL reason or by the R9 panel goes to a trustee; the same refusal of a claim that had not lapsed does not', async () => {
      const at = await office();
      // Denied `other` while clean; the certificate is corrected ⛔ in the denied window — so the check is replaced raw, as F15's older claims stand.
      for (const lapse of ['lapsed_within_90_days', 'not_lapsed'] as const) {
        const c = await claimWith('not_lapsed', { at });
        await deny(c, 'other');
        await appeal(c);
        await check(c, lapse);
        expect(await readStandingRefusal(c.tx, c.pid, c.cid, { whileUnderAppeal: true })).toEqual({ kind: 'general', reason: 'other' });
        expect(await trusteeDecidesAppeal(c.tx, c.pid, { claimCaseId: c.cid, deceasedMemberId: toMemberId(c.mid), currentState: 'appeal_stage_1' })).toBe(lapse !== 'not_lapsed');
        if (lapse === 'not_lapsed') expect((await stage1(c)).claimState).toBe('reversed');
        else await refuses(c, () => stage1(c), AppealTrusteeDecidesError);
      }
      const r9 = await r9Denied(at, 'lapsed_within_90_days');
      await appeal(r9);
      await refuses(r9, () => stage1(r9), AppealTrusteeDecidesError);
      expect((await decide(r9, 'allowed')).claimState).toBe('reversed');
      const r9Clean = await r9Denied(at, 'not_lapsed');
      await appeal(r9Clean);
      expect((await stage1(r9Clean)).claimState).toBe('reversed');
    });

    it('(b) an ESCALATION’s general refusal is read from the trustee’s row; the family’s card hears nothing about any of these', async () => {
      const c = await claimWith('not_lapsed');
      await escalateClaim(c.client, { claimCaseId: c.cid, pariwarId: c.pid, outcome: 'escalated', reasonCode: 'r9_routed_to_voting', actorId: DA, actor: 'operator', ...by });
      await resolveEscalation(c.client, { claimCaseId: c.cid, pariwarId: c.pid, outcome: 'denied', reasonCode: 'standing_not_met', actorId: PA, actor: 'trustee', ...by });
      expect(await readStandingRefusal(c.tx, c.pid, c.cid)).toEqual({ kind: 'general', reason: 'standing_not_met' });
      expect(await readStandingMembershipRefusal(c.tx, c.pid, c.cid)).toBeNull();
    });
  });

  // ── AC9 (server half) — what the family card is given ────────────────────────────────────────────────────────────────────────────────
  it('AC9 — the standing refusal says the lapse and whether it was within 90 days; `null` once the claim is under appeal', async () => {
    const at = await office();
    for (const [lapse, within] of [['lapsed_within_90_days', true], ['lapsed_over_90_days', false]] as const) {
      const c = await claimWith(lapse, { at });
      await deny(c);
      expect(await readStandingMembershipRefusal(c.tx, c.pid, c.cid)).toEqual({ reason: 'lapsed_before_death', lapsedWithin90Days: within });
      await appeal(c);
      expect(await readStandingMembershipRefusal(c.tx, c.pid, c.cid)).toBeNull();
    }
  });

  async function r9Denied(at: { client: Client; tx: Tx; pid: PariwarId }, lapse: Lapse, votedFirst = false): Promise<Ctx> {
    const c = await claimWith('not_lapsed', { at, state: 'verifier_approved' });
    if (votedFirst) await vote(c);
    await r9Panel(c);
    await finalize(c);
    expect(await state(c)).toBe('denied');
    if (lapse !== 'not_lapsed') await check(c, lapse);
    return c;
  }
  async function r9Panel(c: Ctx): Promise<void> {
    await routeToR9(c.client, { claimCaseId: c.cid, pariwarId: c.pid, reasonCode: 'r9_special_case', rationaleCiphertext: null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
    await openR9VotingSession(c.client, { claimCaseId: c.cid, pariwarId: c.pid, clauseId: R9_CLAUSE, panelActorIds: PANEL, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
    for (const voter of PANEL) {
      await castR9Vote(c.client, { claimCaseId: c.cid, pariwarId: c.pid, vote: 'deny', rationaleCiphertext: prepareR9VoteCiphertext('enc:v1:v'), warningReasonCode: null, actorId: voter, actorDisplay: 'Panelist', actor: 'trustee' });
    }
  }
  const finalize = (c: Ctx) => finalizeR9Outcome(c.client, { claimCaseId: c.cid, pariwarId: c.pid, actorId: V1, actorDisplay: 'Panelist', actor: 'trustee' });

  // ── AC6, AC7 — the decision, end to end ──────────────────────────────────────────────────────────────────────────────────────────────
  describe('AC6, AC7 — allowed: the claim passes the lapse half, the final vote AND the monthly commit', () => {
    async function throughToApproved(c: Ctx): Promise<void> {
      const res = await decide(c, 'allowed');
      expect(res).toMatchObject({ claimState: 'reversed', way: 'appeal', replayed: false });
      expect(await appealStatus(c)).toBe('reversed');
      expect(await gate(c)).toEqual({ passed: true });
      expect((await vote(c)).claimState).toBe('state_trustee_approved');
      expect(await commit(c)).toContain(c.cid);
      expect(await state(c)).toBe('approved');
    }

    it('refused by the District Admin', async () => throughToApproved(await appealed()));

    it('⭐ F14 — refused at the FINAL VOTE: the old vote is retired by the new one (it was 409 for good)', async () => {
      const c = await claimWith('lapsed_within_90_days', { state: 'verifier_approved' });
      await vote(c, 'lapsed_before_death');
      await appeal(c);
      await throughToApproved(c);
      const votes = await c.tx
        .select({ outcome: schema.claimStateTrusteeDecisions.outcome, at: schema.claimStateTrusteeDecisions.supersededAt })
        .from(schema.claimStateTrusteeDecisions)
        .where(and(eq(schema.claimStateTrusteeDecisions.claimCaseId, c.cid), eq(schema.claimStateTrusteeDecisions.phase, 'frozen_vote')));
      expect(votes.map((v) => [v.outcome, v.at !== null]).sort()).toEqual([['approved', false], ['denied', true]]);
    });

    it('⭐ F14 for EVERY refusal: another reason at the final vote, won by the ordinary reviewers, is voted on again; and vote-approved → R9 "no" → reversed → voted', async () => {
      const at = await office();
      const c = await claimWith('not_lapsed', { at, state: 'verifier_approved' });
      await vote(c, 'documents_insufficient');
      await appeal(c);
      await stage1(c);
      expect((await vote(c)).claimState).toBe('state_trustee_approved');
      const r9 = await r9Denied(at, 'not_lapsed', true);
      await appeal(r9);
      await stage1(r9);
      expect((await vote(r9)).claimState).toBe('state_trustee_approved');
    });

    it('⭐ F14 — the correction closure too: a claim refused at the final vote, reversed, returned and escalated can be refused by the Super Admin', async () => {
      const { client, tx, pid } = await office();
      const c = await claimWith('not_lapsed', { at: { client, tx, pid }, state: 'verifier_approved' });
      await seedNomineeDeclaration(tx, pid, c.mid);
      await vote(c, 'documents_insufficient');
      await appeal(c);
      await stage1(c);
      expect(await state(c)).toBe('reversed');
      await returnToDistrictAdmin(client, { claimCaseId: c.cid, pariwarId: pid, reasonCode: 'other', rationaleCiphertext: 'enc:v1:return', actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
      const mark = await writeCorrectionMark(client, {
        pariwarId: pid, claimCaseId: c.cid, mustAct: 'staff', actorId: PA, actorDisplay: 'Pariwar Admin', setByRole: 'pariwar_admin', noteCiphertext: null, isReturnMark: true, hold: noCorrectionHold,
      });
      const day = (n: number) => tenAmIst(addCalendarDays(mark.openedRun!.day0, n));
      await escalateStaffCase(client, { pariwarId: pid, claimCaseId: c.cid, now: day(90) });
      const out = await decideEscalatedClosure(client, {
        pariwarId: pid, claimCaseId: c.cid, actorId: SA, actorDisplay: 'Super Admin One', now: day(100), decision: 'refuse',
        reason: schema.CLOSURE_SUPER_ADMIN_REASONS.refused[0], refusalReasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:n', decisionRationaleCiphertext: 'enc:v1:r',
      });
      expect(out.chain?.claimState).toBe('denied');
      const votes = await client.query<{ live: boolean }>(`SELECT superseded_at IS NULL AS live FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND phase = 'frozen_vote' ORDER BY superseded_at NULLS LAST`, [c.cid]);
      expect(votes.rows.map((r) => r.live)).toEqual([false, true]);
    });

    it('writes ONE row, the event BEFORE the appeal’s, ⛔ PII in it; the appeal decision row carries the fixed reason', async () => {
      const c = await appealed();
      await decide(c, 'allowed');
      const [row] = await rows(c);
      expect(row).toMatchObject({
        decision: 'allowed', reasonCode: 'hospital_stay', familyContact: 'asked', notInvolvedConfirmed: true, graceExpiredEventId: c.lapse,
        exceptionReasonsCiphertext: 'enc:v1:reasons', exceptionProofCiphertext: 'enc:v1:proof', decidedByActorId: T1, decidedByDisplay: 'Trustee One',
      });
      const types = (await events(c)).map((e) => e.event_type);
      expect(types.slice(-3)).toEqual(['claim.lapse_exception_decided', 'claim.appeal_stage1_reviewed', 'claim.reversed']);
      const [ev] = await events(c, 'claim.lapse_exception_decided');
      expect(Object.keys(ev!.payload).sort()).toEqual(['actor', 'decision', 'exception_id', 'from_state', 'grace_expired_event_id', 'membership_check_id', 'to_state', 'trigger']);
      expect(ev!.payload).toMatchObject({ from_state: 'appeal_stage_1', to_state: 'appeal_stage_1', decision: 'allowed' });
      const [d] = await c.tx.select().from(schema.claimAppealDecisions).where(eq(schema.claimAppealDecisions.claimCaseId, c.cid));
      expect(d).toMatchObject({ stage: '1', decision: 'reversed', dispositionCategory: 'reconsideration_on_merits', rationaleCiphertext: 'enc:v1:see-the-decision', reviewerActorId: T1 });
    });

    it('AC7 — nothing else moves: with the exception, a claim whose identity is unchecked and not confirmed still waits; and a new check over 90 days ends it', async () => {
      const c = await appealed();
      await decide(c, 'allowed');
      await check(c, 'lapsed_over_90_days');
      expect(await gate(c)).toEqual({ passed: false, reason: 'lapsed_before_death' });
      await check(c, 'lapsed_within_90_days');
      expect(await gate(c)).toEqual({ passed: true });
      await check(c, 'lapsed_within_90_days', randomUUID());
      expect(await gate(c), 'another lapse').toEqual({ passed: false, reason: 'lapsed_before_death' });
      // The exception passes the lapse half and nothing else: the identity half still holds.
      await check(c, 'lapsed_within_90_days', c.lapse, 'not_confirmed');
      expect(await gate(c)).toEqual({ passed: false, reason: 'identity_not_confirmed' });
    });
  });

  it('refused: `denied` for good — the appeal `upheld_final`, and the dead member’s account is let go (`claim.denied_no_appeal` names them)', async () => {
    const c = await appealed('lapsed_over_90_days');
    expect(await decide(c, 'refused', { familyContact: 'could_not_reach' })).toMatchObject({ claimState: 'denied', way: 'appeal' });
    expect(await appealStatus(c)).toBe('upheld_final');
    const [last] = await events(c, 'claim.denied_no_appeal');
    expect(last!.payload).toMatchObject({ deceased_member_id: c.mid });
    // The refusal the family reads is still the lapse (an upheld review is skipped by the walk).
    expect(await readStandingMembershipRefusal(c.tx, c.pid, c.cid)).toEqual({ reason: 'lapsed_before_death', lapsedWithin90Days: false });
    expect(await waiting(c)).toBeUndefined();
  });

  // ── AC8 — a spent appeal does not lock the family out ────────────────────────────────────────────────────────────────────────────────
  describe('AC8 — `check_again` and the second way in', () => {
    it('check_again: `reversed`, on the District Admin’s queue, ⛔ on the trustee’s list, the final vote may not use the reason (S17); a NEW check, same result, ends the wait', async () => {
      const c = await appealed();
      expect(await decide(c, 'check_again')).toMatchObject({ claimState: 'reversed' });
      const [d] = await c.tx.select().from(schema.claimAppealDecisions).where(eq(schema.claimAppealDecisions.claimCaseId, c.cid));
      expect(d!.dispositionCategory).toBe('procedural_correction');
      expect(await queued(c)).toMatchObject({ lapseRecheck: true, sentBackByCheck: false, returnedAt: null, recheckAfterFinding: false });
      expect(await waiting(c)).toBeUndefined();
      await refuses(c, () => vote(c, 'lapsed_before_death'), LapseRecheckPendingError);

      await check(c, 'lapsed_within_90_days');
      expect(await queued(c)).toBeUndefined();
      expect(await waiting(c)).toMatchObject({ way: 'after_appeal' });
      await refuses(c, () => vote(c, 'lapsed_before_death'), LapseExceptionUndecidedError);
      // The trustee now records "no": the claim does not move, and the final vote may refuse it.
      expect(await decide(c, 'refused', { actorId: T2, actorDisplay: 'Trustee Two' })).toMatchObject({ claimState: 'reversed', way: 'after_appeal', appeal: null });
      expect(await waiting(c)).toBeUndefined();
      expect((await vote(c, 'lapsed_before_death')).claimState).toBe('denied');
    });

    it('a lapse found after the appeal was spent on another refusal: a trustee decides once, with no change of state; `allowed` lets it be approved', async () => {
      const c = await spent();
      expect(await waiting(c)).toMatchObject({ way: 'after_appeal' });
      await refuses(c, () => vote(c, 'lapsed_before_death'), LapseExceptionUndecidedError);
      await refuses(c, () => decide(c, 'check_again'), refused('not_waiting'));
      const before = (await events(c)).length;
      expect(await decide(c, 'allowed')).toMatchObject({ claimState: 'reversed', way: 'after_appeal' });
      expect((await events(c)).length).toBe(before + 1);
      await refuses(c, () => decide(c, 'refused'), refused('not_waiting'));
      expect((await vote(c)).claimState).toBe('state_trustee_approved');
    });

    it('over 90 days it does ⛔ apply: no trustee is needed and the final vote refuses at once', async () => {
      const c = await spent('lapsed_over_90_days');
      expect(await waiting(c)).toBeUndefined();
      await refuses(c, () => decide(c, 'refused'), refused('not_waiting'));
      expect((await vote(c, 'lapsed_before_death')).claimState).toBe('denied');
    });

    it('DL9a — the R9 panel’s "no" waits for the trustee, then goes ahead', async () => {
      const c = await spent();
      await r9Panel(c);
      await refuses(c, () => finalize(c), LapseExceptionUndecidedError);
      await decide(c, 'refused');
      await finalize(c);
      expect(await state(c)).toBe('denied');
    });

    it('DL9a — so does a Super Admin’s closure refusal with a GENERAL reason; a specific one is never held', async () => {
      const { client, tx, pid } = await office();
      const held = await returnedClaim(client, { mustAct: 'staff' });
      await escalateStaffCase(client, { pariwarId: pid, claimCaseId: held.cid, now: held.day(90) });
      const superAdmin = (refusalReasonCode: string) =>
        decideEscalatedClosure(client, {
          pariwarId: pid, claimCaseId: held.cid, actorId: SA, actorDisplay: 'Super Admin One', now: held.day(100), decision: 'refuse',
          reason: schema.CLOSURE_SUPER_ADMIN_REASONS.refused[0], refusalReasonCode, noteCiphertext: 'enc:v1:n', decisionRationaleCiphertext: 'enc:v1:r',
        });
      const [row] = await tx.select({ mid: schema.claims.deceasedMemberId }).from(schema.claims).where(eq(schema.claims.claimCaseId, held.cid));
      const c: Ctx = { client, tx, pid, cid: held.cid, mid: row!.mid, lapse: randomUUID() };
      await check(c, 'lapsed_within_90_days');
      await tx.insert(schema.claimAppeals).values({ claimCaseId: c.cid, pariwarId: pid, currentStage: '1', initiatedByActor: FAMILY, status: 'reversed' });
      for (const reason of ['other', 'standing_not_met']) await refuses(c, () => superAdmin(reason), LapseExceptionUndecidedError);
      expect((await undone(c, () => superAdmin('documents_insufficient'))).chain?.claimState).toBe('denied');
      // A stale check, and then one a trustee sent back, hold it too — ⛔ only where a new check can be recorded.
      await undone(c, async () => {
        await reReviewed(c);
        expect((await undone(c, () => superAdmin('other'))).chain?.claimState, 'no joining record: nothing can be recorded').toBe('denied');
        await joined(c);
        await refuses(c, () => superAdmin('other'), RefusalNeedsMembershipCheckError);
      });
      await undone(c, async () => {
        await joined(c);
        await c.tx.insert(schema.claimLapseExceptions).values({
          exceptionId: claimLapseExceptionId(randomUUID()), claimCaseId: c.cid, pariwarId: pid, deceasedMemberId: toMemberId(c.mid),
          membershipCheckId: (await liveCheckId(c)) as never, graceExpiredEventId: c.lapse as never, decision: 'check_again',
          exceptionReasonsCiphertext: 'enc:v1:reasons', notInvolvedConfirmed: true, decidedByActorId: T1, decidedByDisplay: 'Trustee One',
        });
        await refuses(c, () => superAdmin('other'), LapseRecheckPendingError);
      });
      await decide(c, 'refused');
      expect((await superAdmin('other')).chain?.claimState).toBe('denied');
    });

    it('⭐ a claim taken BACK from the final vote (Story 6.22c) stands in `verifier_approved` with its appeal spent: held for the trustee, and open to them', async () => {
      expect([...LAPSE_AFTER_APPEAL_STATES]).toEqual([...TRUSTEE_VOTABLE_STATES]);
      const c = await spent('not_lapsed');
      await vote(c);
      const [claimRow] = await c.tx.select().from(schema.claims).where(eq(schema.claims.claimCaseId, c.cid));
      await stepClaimBackAfterFinalVote(c.client, {
        pariwarId: c.pid, row: claimRow!, eventType: 'claim.nominee_same_person_recorded', trigger: 'test',
        ids: { step_id: randomUUID(), finding_id: randomUUID(), nominee_version_id: randomUUID(), recorded_on_claim_case_id: c.cid }, actorId: DA, actorDisplay: 'Anita', actor: 'operator',
      } as never);
      expect(await state(c)).toBe('verifier_approved');
      await check(c, 'lapsed_within_90_days');
      await refuses(c, () => vote(c, 'lapsed_before_death'), LapseExceptionUndecidedError);
      expect(await waiting(c)).toMatchObject({ way: 'after_appeal' });
      expect(await decide(c, 'refused')).toMatchObject({ claimState: 'verifier_approved' });
      expect((await vote(c, 'lapsed_before_death')).claimState).toBe('denied');
    });
  });

  // ── DL5 — one key: the death and the lapse, ⛔ the claim ─────────────────────────────────────────────────────────────────────────────
  describe('DL5 — which earlier decisions count', () => {
    it('Q3 (b) — "no" stands for a later claim of the same death and lapse: only `refused` or `check_again`', async () => {
      const at = await office();
      const first = await appealed('lapsed_within_90_days', { at });
      await decide(first, 'refused');
      const later = await appealed('lapsed_within_90_days', { at, mid: first.mid, lapseEvent: first.lapse });
      await refuses(later, () => decide(later, 'allowed', { actorId: T2 }), refused('refused_before'));
      expect((await undone(later, () => decide(later, 'check_again'))).claimState).toBe('reversed');
      expect((await decide(later, 'refused')).claimState).toBe('denied');
    });

    it('Q3 (c) — "yes" counts for a later claim: it passes; TWO allowed rows of one death pass too, with no error; within 90 days a "no" is refused', async () => {
      const at = await office();
      const first = await appealed('lapsed_within_90_days', { at });
      const second = await appealed('lapsed_within_90_days', { at, mid: first.mid, lapseEvent: first.lapse });
      await decide(first, 'allowed');
      expect(await gate(second)).toEqual({ passed: true });
      await refuses(second, () => decide(second, 'refused'), refused('allowed_before'));
      expect((await decide(second, 'allowed')).claimState).toBe('reversed');
      expect(await gate(second)).toEqual({ passed: true });
      expect(await gate(first)).toEqual({ passed: true });
      // Its own certificate can put the death over 90 days after the lapse: then "no" is the only answer.
      const third = await appealed('lapsed_over_90_days', { at, mid: first.mid, lapseEvent: first.lapse });
      await refuses(third, () => decide(third, 'allowed'), refused('over_90_days'));
      expect((await decide(third, 'refused')).claimState).toBe('denied');
      expect(await gate(first), 'an over-90 "no" takes nothing back').toEqual({ passed: true });
    });

    it('Q3 (d) — a corrected date that points at ANOTHER lapse is decided afresh; another member’s decision never counts', async () => {
      const at = await office();
      const first = await appealed('lapsed_within_90_days', { at });
      await decide(first, 'refused');
      const otherLapse = await appealed('lapsed_within_90_days', { at, mid: first.mid });
      expect((await decide(otherLapse, 'allowed')).claimState).toBe('reversed');
      const otherMember = await claimWith('lapsed_within_90_days', { at, lapseEvent: otherLapse.lapse });
      expect(await gate(otherMember)).toEqual({ passed: false, reason: 'lapsed_before_death' });
    });

    it('a "no" given over 90 days weighed no reason: the same lapse, corrected to within 90, is decided by a trustee', async () => {
      const at = await office();
      const first = await appealed('lapsed_over_90_days', { at });
      await decide(first, 'refused');
      const later = await appealed('lapsed_within_90_days', { at, mid: first.mid, lapseEvent: first.lapse });
      expect((await decide(later, 'allowed')).claimState).toBe('reversed');
      const after = await spent('not_lapsed', { at });
      await check(after, 'lapsed_over_90_days');
      expect(await gate(after)).toEqual({ passed: false, reason: 'lapsed_before_death' });
    });

    it('a decision on a claim whose death report was closed as FALSE counts for nothing', async () => {
      const at = await office();
      const first = await appealed('lapsed_within_90_days', { at });
      await decide(first, 'allowed');
      const second = await claimWith('lapsed_within_90_days', { at, mid: first.mid, lapseEvent: first.lapse });
      expect(await gate(second)).toEqual({ passed: true });
      await at.client.query('RESET ROLE');
      await at.client.query(
        `INSERT INTO claim_nominee_findings (finding_id, claim_case_id, pariwar_id, kind, recorded_by_actor_id, recorded_by_display)
         VALUES (gen_random_uuid(), $1, $2, 'member_found_innocent', 'seed', 'Seed Investigator')`,
        [first.cid, first.pid],
      );
      await enterAppScope(at.client, at.pid);
      expect(await gate(second)).toEqual({ passed: false, reason: 'lapsed_before_death' });
    });
  });

  // ── AC6 — the refusals ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  describe('AC6 — who and what is refused', () => {
    it('limit 4: an exception over 90 days; and an appeal nobody opened', async () => {
      const at = await office();
      const over = await appealed('lapsed_over_90_days', { at });
      await refuses(over, () => decide(over, 'allowed'), refused('over_90_days'));
      const denied = await claimWith('lapsed_within_90_days', { at });
      await deny(denied);
      await refuses(denied, () => decide(denied, 'allowed'), refused('not_waiting'));
      const gone = { ...denied, cid: toClaimId(randomUUID()) };
      await expect(decide(gone, 'allowed', { membershipCheckId: randomUUID() })).rejects.toSatisfy(refused('not_found'));
    });

    it('the check moved since the page was read', async () => {
      const c = await appealed();
      await refuses(c, () => decide(c, 'allowed', { membershipCheckId: randomUUID() }), refused('check_changed'));
    });

    it('the family must be asked (DL10a): no contact; could-not-reach with an exception; could-not-reach when WE had no number', async () => {
      const c = await appealed();
      await refuses(c, () => decide(c, 'refused', { familyContact: null }), refused('family_not_asked'));
      await refuses(c, () => decide(c, 'allowed', { familyContact: 'could_not_reach' }), refused('family_not_asked'));
      await refuses(c, () => decide(c, 'refused', { familyContact: 'could_not_reach', contactNumberAvailable: false }), refused('family_not_asked'));
      expect((await undone(c, () => decide(c, 'refused', { familyContact: 'could_not_reach' }))).claimState).toBe('denied');
      // Asked in person or by letter: no number is needed.
      expect((await decide(c, 'allowed', { contactNumberAvailable: false })).claimState).toBe('reversed');
    });

    it('the shape: a reason code and a proof exactly with an exception; ⛔ `erased`; ⛔ without the confirmation or the written reasons', async () => {
      const c = await appealed();
      for (const [decision, over] of [
        ['allowed', { reasonCode: null }],
        ['allowed', { reasonCode: 'erased' as never }],
        ['allowed', { proofCiphertext: null }],
        ['allowed', { reasonsCiphertext: ' ' }],
        ['refused', { reasonCode: 'hospital_stay' }],
        ['refused', { proofCiphertext: 'enc:v1:p' }],
        ['refused', { notInvolvedConfirmed: false }],
        ['check_again', { familyContact: 'asked' }],
      ] as const) {
        await refuses(c, () => decide(c, decision, over), refused('invalid_decision'));
      }
      await refuses(c, () => decide(c, 'refused', { actorDisplay: ' ' }), refused('missing_display'));
    });

    it('⭐ limit 2 — a Super Admin, or a Pariwar Admin, is ⛔ a trustee', async () => {
      const c = await appealed();
      const superAdminId = randomUUID();
      await c.client.query('RESET ROLE');
      await seedRoleGrant(c.tx, c.pid, { userId: superAdminId, role: 'super_admin', scopeDimension: 'global', scopeValue: null as never });
      await enterAppScope(c.client, c.pid);
      for (const actorId of [superAdminId, V1, randomUUID()]) await refuses(c, () => decide(c, 'allowed', { actorId }), refused('not_trustee'));
    });

    it('⭐ Q4 (a) — a trustee who had a part: refused the claim, recorded its check, or filed the appeal (compared without regard to case)', async () => {
      const at = await office();
      const c = await appealed('lapsed_within_90_days', { at });
      await undone(c, async () => {
        await c.client.query('RESET ROLE');
        await c.client.query(`SET LOCAL session_replication_role = 'replica'`);
        await c.client.query('UPDATE claim_membership_checks SET decided_by_actor_id = $2 WHERE claim_case_id = $1', [c.cid, T1.toUpperCase()]);
        await c.client.query(`SET LOCAL session_replication_role = 'origin'`);
        await enterAppScope(c.client, c.pid);
        await expect(decide(c, 'allowed')).rejects.toSatisfy(refused('had_a_part'));
      });
      const filed = await claimWith('lapsed_within_90_days', { at });
      await deny(filed);
      await appeal(filed, T1);
      await refuses(filed, () => decide(filed, 'allowed'), refused('had_a_part'));
      const voted = await claimWith('lapsed_within_90_days', { at, state: 'verifier_approved' });
      await voteOnFrozenClaim(voted.client, { claimCaseId: voted.cid, pariwarId: voted.pid, outcome: 'denied', reasonCode: 'lapsed_before_death', actorId: T1, actor: 'trustee', ...by });
      await appeal(voted);
      await refuses(voted, () => decide(voted, 'allowed'), refused('had_a_part'));
      expect((await decide(voted, 'allowed', { actorId: T2, actorDisplay: 'Trustee Two' })).claimState).toBe('reversed');
      // The ordinary conflict rule is untouched for an ordinary appeal.
      const ordinary = await claimWith('not_lapsed', { at });
      await adjudicateClaim(ordinary.client, { claimCaseId: ordinary.cid, pariwarId: ordinary.pid, outcome: 'denied', reasonCode: 'other', actorId: REVIEWER, actor: 'operator', ...by });
      await appeal(ordinary);
      await refuses(ordinary, () => stage1(ordinary), AppealReviewerConflictError);
    });

    it('a repeat of the same request answers with the first result, `check_again` included; the same id for anything else ⇒ `id_conflict`', async () => {
      const at = await office();
      for (const decision of ['allowed', 'refused', 'check_again'] as const) {
        const c = await appealed('lapsed_within_90_days', { at });
        const exceptionId = claimLapseExceptionId(randomUUID());
        const membershipCheckId = await liveCheckId(c);
        const first = await decide(c, decision, { exceptionId, membershipCheckId });
        const n = (await events(c)).length;
        expect(await decide(c, decision, { exceptionId, membershipCheckId })).toMatchObject({ exceptionId, decision, decidedAt: first.decidedAt, replayed: true, claimState: first.claimState });
        expect([(await events(c)).length, (await rows(c)).length]).toEqual([n, 1]);
        await refuses(c, () => decide(c, decision === 'refused' ? 'check_again' : 'refused', { exceptionId }), refused('id_conflict'));
        await refuses(c, () => decide(c, decision, { exceptionId, actorId: T2 }), refused('id_conflict'));
        // A resubmitted form with a changed field is ⛔ the same request (the two texts cannot be compared: each encryption differs).
        await refuses(c, () => decide(c, decision, { exceptionId, membershipCheckId: randomUUID() }), refused('id_conflict'));
        if (decision === 'allowed') await refuses(c, () => decide(c, decision, { exceptionId, membershipCheckId, reasonCode: 'payment_failed' }), refused('id_conflict'));
        if (decision === 'refused') await refuses(c, () => decide(c, decision, { exceptionId, membershipCheckId, familyContact: 'could_not_reach' }), refused('id_conflict'));
      }
    });
  });

  // ── `2026-12-26-665` — a refusal that does not name the lapse waits for the check ─────────────────────────────────────────────────────
  describe('`-665` — no general refusal and no R9 "no" while the check can be recorded and is not current', () => {
    it('the District Admin and the final vote: a general reason waits, with no check and with a stale one; a specific one passes; after the check it passes', async () => {
      const at = await office();
      const c = await claimWith('not_lapsed', { at });
      await joined(c);
      await unchecked(c);
      await refuses(c, () => deny(c, 'other'), RefusalNeedsMembershipCheckError);
      expect((await undone(c, () => deny(c, 'concealment_flag_uphold'))).claimState).toBe('denied');
      await check(c, 'not_lapsed');
      await undone(c, () => deny(c, 'other'));
      await reReviewed(c);
      await refuses(c, () => deny(c, 'other'), RefusalNeedsMembershipCheckError);

      const v = await claimWith('not_lapsed', { at, state: 'verifier_approved' });
      await joined(v);
      await unchecked(v);
      for (const reason of ['other', 'standing_not_met']) await refuses(v, () => vote(v, reason), RefusalNeedsMembershipCheckError);
      await check(v, 'not_lapsed');
      expect((await vote(v, 'other')).claimState).toBe('denied');
    });

    it('an escalation’s general denial waits the same way', async () => {
      const at = await office();
      const e = await claimWith('not_lapsed', { at });
      await joined(e);
      await escalateClaim(e.client, { claimCaseId: e.cid, pariwarId: e.pid, outcome: 'escalated', reasonCode: 'r9_routed_to_voting', actorId: DA, actor: 'operator', ...by });
      await unchecked(e);
      await refuses(e, () => resolveEscalation(e.client, { claimCaseId: e.cid, pariwarId: e.pid, outcome: 'denied', reasonCode: 'other', actorId: PA, actor: 'trustee', ...by }), RefusalNeedsMembershipCheckError);
    });

    it('the R9 "no" waits; once the check says lapsed it goes ahead and the appeal is a trustee’s', async () => {
      const at = await office();
      const c = await claimWith('not_lapsed', { at, state: 'verifier_approved' });
      await joined(c);
      await r9Panel(c);
      await unchecked(c);
      await refuses(c, () => finalize(c), RefusalNeedsMembershipCheckError);
      await check(c, 'lapsed_within_90_days');
      await finalize(c);
      await appeal(c);
      await refuses(c, () => stage1(c), AppealTrusteeDecidesError);
    });

    it('where ⛔ check can be recorded the refusal goes through: no joining record; no lock-in record; a certificate not accepted; past the final vote', async () => {
      const at = await office();
      const noAct = await claimWith('not_lapsed', { at });
      await unchecked(noAct);
      expect((await deny(noAct, 'other')).claimState).toBe('denied');
      const noWait = await claimWith('not_lapsed', { at });
      await seedEvent(noWait.tx, noWait.pid, {
        streamId: noWait.mid, eventType: 'member.joining_submitted', eventVersion: 1,
        payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' },
      });
      await unchecked(noWait);
      expect((await deny(noWait, 'other')).claimState).toBe('denied');
      const noCert = await claimWith('not_lapsed', { at });
      await joined(noCert);
      await unchecked(noCert);
      await rejectCertificate(noCert);
      expect((await deny(noCert, 'other')).claimState).toBe('denied');
      // `state_trustee_approved` is outside the check's window: R9 may still say "no" there, with no current check.
      const passed = await claimWith('not_lapsed', { at, state: 'verifier_approved' });
      await joined(passed);
      await vote(passed);
      expect(await state(passed)).toBe('state_trustee_approved');
      await r9Panel(passed);
      await unchecked(passed);
      await finalize(passed);
      expect(await state(passed)).toBe('denied');
    });
  });

  describe('DL9a — what holds the refusals with a spent appeal, besides an undecided lapse', () => {
    it('a check a trustee sent back holds R9’s "no", over 90 days as within, until a new one is recorded (AC8)', async () => {
      const at = await office();
      for (const lapse of ['lapsed_over_90_days', 'lapsed_within_90_days'] as const) {
        const c = await appealed(lapse, { at });
        await joined(c);
        await decide(c, 'check_again');
        await r9Panel(c);
        await refuses(c, () => finalize(c), LapseRecheckPendingError);
        await check(c, lapse);
        if (lapse === 'lapsed_within_90_days') await refuses(c, () => finalize(c), LapseExceptionUndecidedError);
        else {
          await finalize(c);
          expect(await state(c)).toBe('denied');
        }
      }
    });

    it('a STALE check: the final vote’s general reason and R9’s "no" wait for a new one; a specific reason does not', async () => {
      const at = await office();
      const c = await spent('lapsed_within_90_days', { at });
      await joined(c);
      await reReviewed(c);
      expect(await gate(c)).toEqual({ passed: false, reason: 'stale' });
      await refuses(c, () => vote(c, 'other'), RefusalNeedsMembershipCheckError);
      expect((await undone(c, () => vote(c, 'documents_insufficient'))).claimState).toBe('denied');
      await r9Panel(c);
      await refuses(c, () => finalize(c), RefusalNeedsMembershipCheckError);
      await check(c, 'lapsed_within_90_days');
      await refuses(c, () => finalize(c), LapseExceptionUndecidedError);
    });

    it('⭐ with the certificate REJECTED no check can be recorded, so R9’s "no" goes ahead: a routed claim is ⛔ left with no way to end', async () => {
      const at = await office();
      const stale = await spent('lapsed_within_90_days', { at });
      await joined(stale);
      await r9Panel(stale);
      await rejectCertificate(stale);
      await finalize(stale);
      expect(await state(stale)).toBe('denied');
      const sentBack = await appealed('lapsed_within_90_days', { at });
      await joined(sentBack);
      await decide(sentBack, 'check_again');
      await r9Panel(sentBack);
      await rejectCertificate(sentBack);
      await finalize(sentBack);
      expect(await state(sentBack)).toBe('denied');
    });
  });

  it('`-669` — a sent-back claim is "being looked at" short of the final vote, whatever a trustee answers since; ⛔ once voted; ⛔ a claim never sent back', async () => {
    const at = await office();
    const c = await appealed('lapsed_within_90_days', { at });
    const looked = (claim: Ctx, currentState: string) => isWonAppealStillUnderReview(claim.tx, claim.pid, { claimCaseId: claim.cid, deceasedMemberId: toMemberId(claim.mid), currentState });
    await decide(c, 'check_again');
    for (const s of ['reversed', 'verifier_approved', 'state_trustee_freeze']) expect(await looked(c, s), s).toBe(true);
    for (const s of ['state_trustee_approved', 'approved', 'denied', 'closed']) expect(await looked(c, s), s).toBe(false);
    await check(c, 'lapsed_within_90_days');
    await decide(c, 'allowed');
    expect(await looked(c, await state(c)), 'allowed, not yet voted').toBe(true);
    await vote(c);
    expect(await looked(c, await state(c))).toBe(false);
  });

  it('`-672` — a lapse found after a won appeal reads as "being looked at" until an exception excuses it; ⛔ a claim with no lapse', async () => {
    const at = await office();
    const looked = async (c: Ctx) => isWonAppealStillUnderReview(c.tx, c.pid, { claimCaseId: c.cid, deceasedMemberId: toMemberId(c.mid), currentState: await state(c) });
    // Nothing found yet: the won appeal is good news.
    const c = await spent('not_lapsed', { at });
    expect(await looked(c)).toBe(false);
    await check(c, 'lapsed_within_90_days');
    expect(await looked(c), 'a trustee has not decided').toBe(true);
    await reReviewed(c);
    expect(await looked(c), 'a stale check still says lapsed').toBe(true);
    await check(c, 'lapsed_within_90_days');
    await undone(c, async () => {
      await decide(c, 'refused');
      expect(await looked(c), 'refused, the final vote yet to act').toBe(true);
      await vote(c, 'lapsed_before_death');
      expect(await looked(c), 'refused for good').toBe(false);
    });
    await decide(c, 'allowed');
    expect(await looked(c), 'excused').toBe(false);
    const over = await spent('lapsed_over_90_days', { at });
    expect(await looked(over)).toBe(true);
    // An appeal that is still open is ⛔ a won one.
    const open = await appealed('lapsed_within_90_days', { at });
    expect(await isWonAppealStillUnderReview(open.tx, open.pid, { claimCaseId: open.cid, deceasedMemberId: toMemberId(open.mid), currentState: 'reversed' })).toBe(false);
  });

  // ── AC10 — the lists ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC10 — both lists are paged, and miss and repeat nothing; the decided list carries ⛔ reasons and ⛔ reason code', async () => {
    const at = await office();
    const cases: Ctx[] = [];
    for (let i = 0; i < 5; i += 1) cases.push(await appealed('lapsed_within_90_days', { at }));
    // Not a trustee's, between them.
    const other = await claimWith('lapsed_within_90_days', { at });
    await deny(other, 'concealment_flag_uphold');
    await appeal(other);
    const walk = async <T extends { claimCaseId: string }>(list: typeof listWaitingLapseCases | typeof listDecidedLapseCases): Promise<T[]> => {
      const seen: T[] = [];
      let after = null as Awaited<ReturnType<typeof listWaitingLapseCases>>['next'];
      do {
        const page = await list(at.tx, at.pid, { limit: 2, after });
        expect(page.items.length).toBeLessThanOrEqual(2);
        seen.push(...(page.items as unknown as T[]));
        after = page.next;
      } while (after !== null);
      return seen;
    };
    const mine = new Set<string>(cases.map((c) => c.cid));
    const w = await walk(listWaitingLapseCases);
    expect(w.filter((i) => mine.has(i.claimCaseId)).map((i) => i.claimCaseId).sort()).toEqual([...mine].sort());
    expect(w.some((i) => i.claimCaseId === other.cid)).toBe(false);
    for (const c of cases) await decide(c, 'refused');
    expect((await walk(listWaitingLapseCases)).filter((i) => mine.has(i.claimCaseId))).toEqual([]);
    const d = (await walk<Record<string, unknown> & { claimCaseId: string }>(listDecidedLapseCases)).filter((i) => mine.has(i.claimCaseId));
    expect(d.map((i) => i.claimCaseId).sort()).toEqual([...mine].sort());
    expect(Object.keys(d[0]!).sort()).toEqual(['claimCaseId', 'deceasedMemberId', 'decidedAt', 'decidedByDisplay', 'decision', 'exceptionId']);
  });

  it('the Super Admin fixture is a different person from every actor here', () => {
    expect([DA, PA, T1, T2, REVIEWER, FAMILY, ...PANEL]).not.toContain(SA);
  });
});
