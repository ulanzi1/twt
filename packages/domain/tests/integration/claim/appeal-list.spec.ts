// Story 6.16a, Tasks 3, 5.1 and 6 (AC2–AC5, AC10, AC15; DL2, DL4, DL6, DL7, DL15, DL17) — the appeal page's reads. Live DB, per-test ROLLBACK, in app scope, each
// test in its OWN Pariwar, through the real writers.

import { randomUUID } from 'node:crypto';

import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  type AppealListViewerKeys,
  adjudicateClaim,
  cancelAppealPanel,
  castAppealVote,
  castR9Vote,
  closeClaimOnFraudFinding,
  computeStageSlaStatus,
  computeStageSlaStatusBatch,
  decideAppealStage3,
  decideEscalatedClosure,
  decideLapseException,
  escalateClaim,
  escalateStaffCase,
  finalizeAppealOutcome,
  finalizeR9Outcome,
  getAppealDecisionsByReviewer,
  getOriginalDeciderActorIds,
  initiateAppeal,
  isAppealStageLate,
  isOriginalDecider,
  listAppealCasesForStaff,
  listAppealDecisions,
  listAppealReviewers,
  noCorrectionHold,
  openAppealPanel,
  openR9VotingSession,
  prepareAppealCiphertext,
  prepareR9VoteCiphertext,
  readRefusalUnderAppeal,
  resolveEligibleAppealPanel,
  resolveEscalation,
  returnToDistrictAdmin,
  reviewAppealStage1,
  reviseDecision,
  routeToR9,
  stageSlaBatchKey,
  tookPartInClaimSql,
  voteOnFrozenClaim,
  wasAppealDecidedByTrustee,
  writeCorrectionMark,
} from '../../../src/claim/index.js';
import { addCalendarDays } from '../../../src/cycle-calendar/holiday-resolver.js';
import { type ClaimId, type ClaimNomineeFindingId, type PariwarId, claimId as toClaimId, claimLapseExceptionId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  driveClaimTo,
  enterAppScope,
  seedAcceptedDeathCertificate,
  seedClauseVersion,
  seedMembershipCheck,
  seedNomineeDeclaration,
  seedNomineeNameCheck,
  seedRoleGrant,
} from '../_helpers.js';
import { SA, tenAmIst } from './_correction-closure-fixture.js';

const id = (tail: string) => `d1d1d1d1-0000-4000-8000-0000616a${tail}`;
const DA = id('0001');
const DA2 = id('0002');
const PA = id('0003');
const PA2 = id('0004');
const PA3 = id('0005');
const TRUSTEE = id('0006');
const FAMILY = id('0007');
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

const reviewsIn = (...districts: string[]): AppealListViewerKeys => ({ reviewAt: (d) => d !== null && districts.includes(d), vote: false, final: false });
const pariwarWide: AppealListViewerKeys = { reviewAt: () => false, vote: true, final: true };

describe.skipIf(!hasDatabase)('Story 6.16a — the appeal page’s reads', { timeout: 60000 }, () => {
  setupLiveDb();

  async function office(): Promise<Office> {
    const { client, tx } = getTx();
    const pid = toPariwarId(randomUUID());
    await client.query('RESET ROLE');
    await seedClauseVersion(tx, pid, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
    for (const userId of [PA, PA2, PA3]) await seedRoleGrant(tx, pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid });
    await seedRoleGrant(tx, pid, { userId: TRUSTEE, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: pid });
    await enterAppScope(client, pid);
    return { client, tx, pid };
  }
  /** A claim of a member posted in `district` (`null`: no posting on record). */
  async function claimIn(at: Office, district: string | null, state: 'verifier_review' | 'verifier_approved' = 'verifier_review'): Promise<Ctx> {
    const cid = toClaimId(randomUUID());
    const mid = randomUUID();
    await at.client.query('RESET ROLE');
    await at.client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 0)`, [mid, at.pid]);
    if (district !== null) await at.client.query('INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)', [mid, at.pid, district]);
    await enterAppScope(at.client, at.pid);
    await driveClaimTo(at.client, at.pid, cid, mid, state);
    return { ...at, cid, mid };
  }
  /** …that would also pass the whole gate, with a current membership check. */
  async function fullClaim(at: Office, state: 'verifier_review' | 'verifier_approved', lapse: 'not_lapsed' | 'lapsed_within_90_days' = 'not_lapsed'): Promise<Ctx> {
    const c = await claimIn(at, 'Patna', state);
    await seedNomineeNameCheck(c.client, c.pid, c.cid, { membershipCheck: 'skip', inspection: 'completed' });
    await seedMembershipCheck(c.tx, {
      pariwarId: c.pid, claimCaseId: c.cid, deceasedMemberId: c.mid, lapseOutcome: lapse, ...(lapse === 'not_lapsed' ? {} : { graceExpiredEventId: randomUUID() }),
      reviewId: await seedAcceptedDeathCertificate(c.client, { pariwarId: c.pid, claimCaseId: c.cid }),
    });
    return c;
  }

  const who = (c: Ctx) => ({ claimCaseId: c.cid, pariwarId: c.pid });
  const name = (actorId: string) => ({ actorId, actorDisplay: `Name ${actorId.slice(-4)}` });
  const trustee = (actorId: string) => ({ ...name(actorId), actor: 'trustee' }) as const;
  const deny = (c: Ctx, actorId = DA, reasonCode = 'concealment_flag_uphold') =>
    adjudicateClaim(c.client, { ...who(c), ...name(actorId), outcome: 'denied', reasonCode: reasonCode as never, rationaleCiphertext: 'enc:v1:da', actor: 'operator' });
  const vote = (c: Ctx, outcome: 'approved' | 'denied', actorId = PA) =>
    voteOnFrozenClaim(c.client, { ...who(c), ...trustee(actorId), outcome, reasonCode: outcome === 'denied' ? 'documents_insufficient' : null, rationaleCiphertext: outcome === 'denied' ? 'enc:v1:pa' : null });
  async function r9(c: Ctx, votes: Record<string, 'approve' | 'deny'>, note = 'enc:v1:r9') {
    await routeToR9(c.client, { ...who(c), ...trustee(PA), reasonCode: 'r9_special_case', rationaleCiphertext: null });
    await openR9VotingSession(c.client, { ...who(c), ...trustee(PA), clauseId: R9_CLAUSE, panelActorIds: Object.keys(votes) });
    for (const [actorId, v] of Object.entries(votes)) {
      await castR9Vote(c.client, { ...who(c), ...trustee(actorId), vote: v, rationaleCiphertext: prepareR9VoteCiphertext(`${note}:${actorId.slice(-4)}`), warningReasonCode: null });
    }
    return finalizeR9Outcome(c.client, { ...who(c), ...trustee(Object.keys(votes)[0]!) });
  }
  const appeal = (c: Ctx) => initiateAppeal(c.client, { ...who(c), initiatedByActor: FAMILY, initiatedOnBehalf: false, actor: 'member' });
  const stage1 = (c: Ctx, decision: 'reversed' | 'advance', actorId = DA2, display = `Name ${actorId.slice(-4)}`) =>
    reviewAppealStage1(c.client, {
      ...who(c), decision, dispositionCategory: decision === 'reversed' ? 'procedural_correction' : null, rationaleCiphertext: prepareAppealCiphertext('enc:v1:s1'),
      reviewerActorId: actorId, reviewerDisplay: display, actor: 'operator',
    });
  const openPanel = (c: Ctx, panelActorIds: string[] = [PA, PA2]) => openAppealPanel(c.client, { ...who(c), ...trustee(PA), panelActorIds });
  const cast = (c: Ctx, actorId: string, v: 'reverse' | 'deny' = 'deny') => castAppealVote(c.client, { ...who(c), ...trustee(actorId), vote: v, rationaleCiphertext: prepareAppealCiphertext('enc:v1:v') });
  const closeVote = (c: Ctx, actorId = PA) =>
    finalizeAppealOutcome(c.client, { ...who(c), ...trustee(actorId), rationaleCiphertext: prepareAppealCiphertext('enc:v1:s2'), dispositionCategory: null });
  /** When the current step began, as the trap says it MOVES. */
  const beganAt = (c: Ctx, iso: string) => c.tx.update(schema.claimAppeals).set({ updatedAt: new Date(iso) }).where(eq(schema.claimAppeals.claimCaseId, c.cid));

  const list = (at: Office, part: 'for_you' | 'others', viewerActorId: string, viewerKeys: AppealListViewerKeys, page: { limit?: number; after?: { at: string; id: string } | null } = {}) =>
    listAppealCasesForStaff(at.tx, at.pid, { part, viewerActorId, viewerKeys, isVisible: (r) => viewerKeys.vote || viewerKeys.final || viewerKeys.reviewAt(r.district), ...page });
  const both = async (at: Office, viewerActorId: string, keys: AppealListViewerKeys) => ({
    mine: (await list(at, 'for_you', viewerActorId, keys)).items.map((i) => i.claimCaseId),
    others: (await list(at, 'others', viewerActorId, keys)).items.map((i) => i.claimCaseId),
  });

  // ── AC2, AC3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC2, AC3 — two districts, all three steps: each person sees exactly the appeals they may open, and "for you" is what they can do next', async () => {
    const at = await office();
    const make = async (district: string | null, steps: (c: Ctx) => Promise<unknown>) => {
      const c = await claimIn(at, district);
      await deny(c);
      await appeal(c);
      await steps(c);
      return c;
    };
    const review = await make('Patna', async () => {});
    const reviewElsewhere = await make('Gaya', async () => {});
    const noPosting = await make(null, async () => {});
    const noPanel = await make('Patna', (c) => stage1(c, 'advance'));
    const voting = await make('Gaya', async (c) => {
      await stage1(c, 'advance');
      await openPanel(c);
      await cast(c, PA);
    });
    const closable = await make('Patna', async (c) => {
      await stage1(c, 'advance');
      await openPanel(c);
      await cast(c, PA);
      await cast(c, PA2);
    });
    const final = await make('Patna', async (c) => {
      await stage1(c, 'advance');
      await openPanel(c);
      await cast(c, PA);
      await cast(c, PA2);
      await closeVote(c);
    });
    const all = [review, reviewElsewhere, noPosting, noPanel, voting, closable, final];
    for (const [i, c] of all.entries()) await beganAt(c, `2026-01-0${i + 1}T00:00:00.000Z`);

    // A District Admin of Patna who took no part.
    expect(await both(at, DA2, reviewsIn('Patna'))).toEqual({ mine: [review.cid], others: [noPanel.cid, closable.cid, final.cid] });
    // The one who refused them all: nothing is their turn at step 1.
    expect(await both(at, DA, reviewsIn('Patna', 'Gaya'))).toEqual({ mine: [], others: [review.cid, reviewElsewhere.cid, noPanel.cid, voting.cid, closable.cid, final.cid] });
    // On the panel: has voted on `voting`, has not on nothing; may close `closable`.
    expect(await both(at, PA, pariwarWide)).toEqual({
      mine: [noPanel.cid, closable.cid, final.cid],
      others: [review.cid, reviewElsewhere.cid, noPosting.cid, voting.cid],
    });
    expect((await both(at, PA2, pariwarWide)).mine).toEqual([noPanel.cid, voting.cid, closable.cid, final.cid]);
    // Not on any panel.
    expect(await both(at, PA3, pariwarWide)).toEqual({
      mine: [noPanel.cid, final.cid],
      others: [review.cid, reviewElsewhere.cid, noPosting.cid, voting.cid, closable.cid],
    });
    // What a row carries: the step, its size and count, and since when.
    const { items } = await list(at, 'others', PA, pariwarWide);
    expect(items.find((i) => i.claimCaseId === voting.cid)).toEqual({
      claimCaseId: voting.cid, stage: '2', nextStep: 'vote', panel: { size: 2, cast: 1 }, stageEnteredAt: new Date('2026-01-05T00:00:00.000Z'),
    });

    // A finished appeal leaves the list, and another Pariwar's was never in it.
    await decideAppealStage3(at.client, {
      ...who(final), decision: 'upheld', dispositionCategory: null, rationaleCiphertext: prepareAppealCiphertext('enc:v1:s3'), reviewerActorId: PA3, reviewerDisplay: 'Name 0005', actor: 'trustee',
    });
    expect((await both(at, PA, pariwarWide)).mine).toEqual([noPanel.cid, closable.cid]);
    const elsewhere = await office();
    const foreign = await claimIn(elsewhere, 'Patna');
    await deny(foreign);
    await appeal(foreign);
    expect(await both(elsewhere, PA, pariwarWide)).toEqual({ mine: [], others: [foreign.cid] });
  });

  it('AC2 — an appeal only a trustee decides is in nobody’s list, in either part', async () => {
    const at = await office();
    const c = await fullClaim(at, 'verifier_review', 'lapsed_within_90_days');
    await deny(c, DA, 'lapsed_before_death');
    await appeal(c);
    for (const keys of [reviewsIn('Patna'), pariwarWide]) expect(await both(at, DA2, keys)).toEqual({ mine: [], others: [] });
  });

  // ── AC4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC4 — paging: equal timestamps and more hidden rows than a page; nothing missed, nothing twice, and the last page says so', async () => {
    const at = await office();
    const hidden: Ctx[] = [];
    const mine: Ctx[] = [];
    for (let i = 0; i < 34; i += 1) {
      const c = await claimIn(at, i < 29 ? 'Gaya' : 'Patna');
      await deny(c);
      await appeal(c);
      (i < 29 ? hidden : mine).push(c);
    }
    // Every row of the transaction shares one instant; the hidden ones are then moved AHEAD of it, all to one instant with microseconds.
    await at.client.query(`UPDATE claim_appeals SET updated_at = '2026-01-01 00:00:00.123456+00' WHERE claim_case_id = ANY($1)`, [hidden.map((c) => c.cid)]);
    const read = async (keys: AppealListViewerKeys, limit: number, part: 'for_you' | 'others' = 'for_you', viewer = DA2) => {
      const seen: string[] = [];
      const sizes: number[] = [];
      let after: { at: string; id: string } | null = null;
      do {
        const page = await list(at, part, viewer, keys, { limit, after });
        seen.push(...page.items.map((i) => i.claimCaseId));
        sizes.push(page.items.length);
        after = page.next;
      } while (after !== null);
      return { seen, sizes };
    };
    const few = await read(reviewsIn('Patna'), 2);
    expect(few.sizes).toEqual([2, 2, 1]);
    expect([...few.seen].sort()).toEqual(mine.map((c) => c.cid).sort());
    // The other part, for the person who refused them all: the 29 rows of a district that is not theirs come first and never use up a page.
    const others = await read(reviewsIn('Patna'), 2, 'others', DA);
    expect(others.sizes).toEqual([2, 2, 1]);
    expect([...others.seen].sort()).toEqual(mine.map((c) => c.cid).sort());
    // Exactly a page: ⛔ a second, empty one.
    expect((await read(reviewsIn('Patna'), 5)).sizes).toEqual([5]);
    const every = await read(reviewsIn('Patna', 'Gaya'), 10);
    expect(every.sizes).toEqual([10, 10, 10, 4]);
    expect(new Set(every.seen).size).toBe(34);
    expect(every.seen.slice(0, 29).sort()).toEqual(hidden.map((c) => c.cid).sort());
  });

  it('a row is built from LIVE rows only: a cancelled panel does not list the claim twice, and a changed vote is counted once', async () => {
    const at = await office();
    const c = await claimIn(at, 'Patna');
    await deny(c);
    await appeal(c);
    await stage1(c, 'advance');
    await openPanel(c);
    await cancelAppealPanel(c.client, { ...who(c), ...trustee(PA) });
    await openPanel(c);
    await cast(c, PA);
    await cast(c, PA, 'reverse');
    // Both parts: the cancelled panel's row would be "your turn" for its member who has not voted again.
    expect(await both(at, PA, pariwarWide)).toEqual({ mine: [], others: [c.cid] });
    expect((await list(at, 'others', PA, pariwarWide)).items.map((i) => [i.nextStep, i.panel])).toEqual([['vote', { size: 2, cast: 1 }]]);
  });

  // ── AC3 — the SQL and step 1's own rule are one rule ────────────────────────────────────────────────────────────────────────────────
  it('"took part" in SQL equals `isOriginalDecider`: a verifier, a final voter, an R9 voter, whatever they decided, and a superseded decision of each', async () => {
    const at = await office();
    const c = await fullClaim(at, 'verifier_review');
    await deny(c, DA);
    await reviseDecision(c.client, { ...who(c), ...name(id('0011')), outcome: 'denied', reasonCode: 'other', rationaleCiphertext: 'enc:v1:rev', actor: 'operator' });
    const voted = await fullClaim(at, 'verifier_approved');
    await vote(voted, 'approved', PA3);
    const panel = await fullClaim(at, 'verifier_approved');
    await r9(panel, { [PA]: 'approve', [PA2]: 'approve' });
    const revoted = await fullClaim(at, 'verifier_approved');
    await vote(revoted, 'denied', PA3);
    await appeal(revoted);
    await stage1(revoted, 'reversed');
    await vote(revoted, 'approved', PA2); // retires PA3's row
    const refusedByR9 = await fullClaim(at, 'verifier_approved');
    await r9(refusedByR9, { [PA]: 'approve', [PA2]: 'deny' });
    await appeal(refusedByR9);
    await stage1(refusedByR9, 'reversed');
    await vote(refusedByR9, 'approved', PA3); // retires the panel's session, its votes and its row

    const everybody = [DA, DA2, PA, PA2, PA3, TRUSTEE, FAMILY, id('0011')];
    const expected: Record<string, string[]> = { [c.cid]: [DA, id('0011')], [voted.cid]: [PA3], [panel.cid]: [PA, PA2], [revoted.cid]: [PA2, PA3], [refusedByR9.cid]: [PA, PA2, PA3] };
    for (const x of [c, voted, panel, revoted, refusedByR9]) {
      const deciders = await getOriginalDeciderActorIds(x.tx, x.pid, x.cid);
      const bySql: string[] = [];
      for (const actorId of everybody) {
        const r = await x.tx.execute<{ t: boolean }>(sql`SELECT ${tookPartInClaimSql(sql`${x.pid}::uuid`, sql`${x.cid}::uuid`, sql`${actorId}::text`)} AS t`);
        if (r.rows[0]!.t) bySql.push(actorId);
        expect(r.rows[0]!.t, `${x.cid} ${actorId}`).toBe(isOriginalDecider(deciders, actorId));
      }
      expect(bySql).toEqual(expected[x.cid]);
    }
  });

  // ── AC5 — which refusal, and whose words ────────────────────────────────────────────────────────────────────────────────────────────
  describe('AC5 — the refusal under appeal', () => {
    const refusal = (c: Ctx) => readRefusalUnderAppeal(c.tx, c.pid, c.cid);

    it('by the District Admin, on an escalation, by the final vote, by R9 and by the Super Admin; under appeal and after it is lost', async () => {
      const at = await office();
      const da = await fullClaim(at, 'verifier_review');
      expect(await refusal(da)).toBeNull();
      await deny(da);
      await appeal(da);
      expect(await refusal(da)).toMatchObject({ kind: 'one_person', office: 'district_admin', byDisplay: 'Name 0001', reasonCode: 'concealment_flag_uphold', noteCiphertext: 'enc:v1:da' });

      const esc = await fullClaim(at, 'verifier_review');
      await escalateClaim(esc.client, { ...who(esc), ...name(DA), outcome: 'escalated', reasonCode: 'r9_routed_to_voting', rationaleCiphertext: 'enc:v1:up', actor: 'operator' });
      await resolveEscalation(esc.client, { ...who(esc), ...trustee(PA), outcome: 'denied', reasonCode: 'documents_insufficient', rationaleCiphertext: 'enc:v1:esc' });
      await appeal(esc);
      expect(await refusal(esc)).toMatchObject({ office: 'escalation', byDisplay: 'Name 0003', reasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:esc' });

      const fin = await fullClaim(at, 'verifier_approved');
      await vote(fin, 'denied', PA2);
      await appeal(fin);
      expect(await refusal(fin)).toMatchObject({ office: 'final_vote', byDisplay: 'Name 0004', reasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:pa' });

      const panel = await fullClaim(at, 'verifier_approved');
      await r9(panel, { [PA]: 'approve', [PA2]: 'deny', [PA3]: 'deny' });
      await appeal(panel);
      const r = await refusal(panel);
      expect(r).toMatchObject({ kind: 'r9_panel', approveCount: 1, denyCount: 2 });
      expect(r?.kind === 'r9_panel' && [...r.denials].map((d) => [d.byDisplay, d.noteCiphertext]).sort()).toEqual([['Name 0004', 'enc:v1:r9:0004'], ['Name 0005', 'enc:v1:r9:0005']]);

      const sup = await fullClaim(at, 'verifier_approved');
      await seedNomineeDeclaration(sup.tx, sup.pid, sup.mid);
      await returnToDistrictAdmin(sup.client, { ...who(sup), ...trustee(PA), reasonCode: 'other', rationaleCiphertext: 'enc:v1:return' });
      const mark = await writeCorrectionMark(sup.client, { ...who(sup), ...name(PA), mustAct: 'staff', setByRole: 'pariwar_admin', noteCiphertext: null, isReturnMark: true, hold: noCorrectionHold });
      const day = (n: number) => tenAmIst(addCalendarDays(mark.openedRun!.day0, n));
      await escalateStaffCase(sup.client, { ...who(sup), now: day(90) });
      await decideEscalatedClosure(sup.client, {
        ...who(sup), actorId: SA, actorDisplay: 'Super Admin One', now: day(100), decision: 'refuse',
        reason: schema.CLOSURE_SUPER_ADMIN_REASONS.refused[0], refusalReasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:n', decisionRationaleCiphertext: 'enc:v1:sa',
      });
      await appeal(sup);
      expect(await refusal(sup)).toMatchObject({ office: 'super_admin', byDisplay: 'Super Admin One', reasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:sa' });

      // Through the ladder to the end: an upheld refusal is still the first one, and every step is there in order.
      await stage1(da, 'advance');
      await openPanel(da);
      await cast(da, PA);
      await cast(da, PA2);
      await closeVote(da);
      await decideAppealStage3(da.client, {
        ...who(da), decision: 'upheld', dispositionCategory: null, rationaleCiphertext: prepareAppealCiphertext('enc:v1:s3'), reviewerActorId: PA3, reviewerDisplay: 'Name 0005', actor: 'trustee',
      });
      expect(await refusal(da)).toMatchObject({ office: 'district_admin', noteCiphertext: 'enc:v1:da' });
      expect((await listAppealDecisions(da.tx, da.pid, da.cid)).map((d) => [d.stage, d.decision, d.rationaleCiphertext])).toEqual([
        ['1', 'advance', 'enc:v1:s1'], ['2', 'advance', 'enc:v1:s2'], ['3', 'upheld', 'enc:v1:s3'],
      ]);
    });

    it('a District Admin’s REVISED refusal is the one shown: the new reason and note', async () => {
      const c = await fullClaim(await office(), 'verifier_review');
      await deny(c);
      await reviseDecision(c.client, { ...who(c), ...name(DA), outcome: 'denied', reasonCode: 'other', rationaleCiphertext: 'enc:v1:revised', actor: 'operator' });
      await appeal(c);
      // Table order, ⛔ whichever index the planner picks: the superseded row is met first unless the read leaves it out.
      await c.client.query('SET LOCAL enable_indexscan = off; SET LOCAL enable_indexonlyscan = off; SET LOCAL enable_bitmapscan = off');
      expect(await refusal(c)).toMatchObject({ office: 'district_admin', reasonCode: 'other', noteCiphertext: 'enc:v1:revised' });
    });

    it('a claim CLOSED under its appeal still shows the refusal; one closed after the appeal was WON shows none', async () => {
      const at = await office();
      const close = (c: Ctx) =>
        closeClaimOnFraudFinding(c.client, { ...who(c), trigger: 'fraud_finding_innocent', findingId: randomUUID() as ClaimNomineeFindingId, actor: 'operator', actorId: DA });
      const open = await fullClaim(at, 'verifier_review');
      await deny(open);
      await appeal(open);
      expect(await close(open)).toMatchObject({ closed: true });
      expect(await refusal(open)).toMatchObject({ office: 'district_admin', noteCiphertext: 'enc:v1:da' });

      const won = await fullClaim(at, 'verifier_review');
      await deny(won);
      await appeal(won);
      await stage1(won, 'reversed');
      expect(await close(won)).toMatchObject({ closed: true });
      expect(await refusal(won)).toBeNull();
    });

    it('won on appeal: none stands; refused AGAIN: the second one, by the final vote and by R9 (the first was R9’s too)', async () => {
      const at = await office();
      const c = await fullClaim(at, 'verifier_review');
      await deny(c);
      await appeal(c);
      await stage1(c, 'reversed');
      expect(await refusal(c)).toBeNull();
      await vote(c, 'denied', PA3);
      expect(await refusal(c)).toMatchObject({ office: 'final_vote', byDisplay: 'Name 0005', noteCiphertext: 'enc:v1:pa' });

      const twice = await fullClaim(at, 'verifier_approved');
      await r9(twice, { [PA]: 'deny', [PA2]: 'deny' }, 'enc:v1:first');
      await appeal(twice);
      await stage1(twice, 'reversed');
      await r9(twice, { [PA2]: 'approve', [PA3]: 'deny' }, 'enc:v1:second');
      expect(await refusal(twice)).toMatchObject({ kind: 'r9_panel', approveCount: 1, denyCount: 1, denials: [{ byDisplay: 'Name 0005', noteCiphertext: 'enc:v1:second:0005' }] });
    });
  });

  // ── DL15, AC10 — a trustee's answer is not a reviewer's; people by name ─────────────────────────────────────────────────────────────────
  it('DL7, DL15 — the reviewers by their latest name; a trustee’s answer on a lapse is in neither read, whatever it said; a later lapse decision hides nothing', async () => {
    const at = await office();
    const ordinary = await claimIn(at, 'Patna');
    await deny(ordinary);
    await appeal(ordinary);
    await stage1(ordinary, 'advance', DA2, 'Old Name');
    await at.client.query(`UPDATE claim_appeal_decisions SET decided_at = now() - interval '2 days' WHERE claim_case_id = $1`, [ordinary.cid]);
    const newer = await claimIn(at, 'Patna');
    await deny(newer);
    await appeal(newer);
    await stage1(newer, 'advance', DA2, 'New Name');

    const decided: ClaimId[] = [];
    for (const decision of ['allowed', 'refused', 'check_again'] as const) {
      const c = await fullClaim(at, 'verifier_review', 'lapsed_within_90_days');
      await deny(c, DA, 'lapsed_before_death');
      await appeal(c);
      expect(await wasAppealDecidedByTrustee(c.tx, c.pid, c.cid)).toBe(false);
      const checkId = (await c.client.query<{ id: string }>('SELECT check_id AS id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL', [c.cid])).rows[0]!.id;
      await decideLapseException(c.client, {
        ...who(c), ...trustee(TRUSTEE), exceptionId: claimLapseExceptionId(randomUUID()), membershipCheckId: checkId, decision,
        reasonCode: decision === 'allowed' ? 'hospital_stay' : null, reasonsCiphertext: 'enc:v1:reasons', proofCiphertext: decision === 'allowed' ? 'enc:v1:proof' : null,
        familyContact: decision === 'check_again' ? null : 'asked', contactNumberAvailable: true, notInvolvedConfirmed: true, appealRationaleCiphertext: prepareAppealCiphertext('enc:v1:see'),
      });
      expect(await wasAppealDecidedByTrustee(c.tx, c.pid, c.cid)).toBe(true);
      decided.push(c.cid);
    }
    expect(await listAppealReviewers(at.tx, at.pid)).toEqual([{ actorId: DA2, displayName: 'New Name' }]);
    const now = new Date(Date.now() + 60_000);
    expect(await getAppealDecisionsByReviewer(at.tx, at.pid, TRUSTEE, { now })).toEqual([]);
    expect(await getAppealDecisionsByReviewer(at.tx, at.pid, DA2, { now })).toHaveLength(2);
    // The rows are there — it is the reads that leave them out.
    expect(await listAppealDecisions(at.tx, at.pid, decided[0]!)).toHaveLength(1);

    // The same event made AFTER an ordinary appeal (way 2) is no trustee's appeal.
    const later = await fullClaim(at, 'verifier_review');
    await deny(later);
    await appeal(later);
    await stage1(later, 'reversed', DA2, 'New Name');
    await at.client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
       SELECT $1::uuid, 'claim.lapse_exception_decided', '{"from_state":"reversed","to_state":"reversed"}', max(event_version) + 1, $2::uuid FROM events_log WHERE stream_id = $1::uuid`,
      [later.cid, later.pid],
    );
    expect(await wasAppealDecidedByTrustee(later.tx, later.pid, later.cid)).toBe(false);
    expect(await getAppealDecisionsByReviewer(at.tx, at.pid, DA2, { now })).toHaveLength(3);
  });

  it('AC10 — who may sit on a panel: active, named holders of the key at this Pariwar, by name; who took part is marked, ⛔ left out', async () => {
    const at = await office();
    const c = await claimIn(at, 'Patna', 'verifier_approved');
    await vote(c, 'denied', PA2);
    const other = toPariwarId(randomUUID());
    await at.client.query('RESET ROLE');
    const [inactive, blank, unnamed, districtOnly, elsewhere] = [id('0021'), id('0022'), id('0023'), id('0024'), id('0025')];
    for (const userId of [inactive, blank, unnamed]) await seedRoleGrant(at.tx, at.pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: at.pid });
    await seedRoleGrant(at.tx, at.pid, { userId: districtOnly, role: 'pariwar_admin', scopeDimension: 'district', scopeValue: 'Patna' });
    await seedRoleGrant(at.tx, at.pid, { userId: DA, role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' });
    await seedRoleGrant(at.tx, other, { userId: elsewhere, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: other });
    const named: [string, string | null][] = [[PA, 'Zoya'], [PA2, 'Anil'], [PA3, 'Meera'], [inactive, 'Gone'], [blank, '  '], [unnamed, null], [districtOnly, 'District Only'], [DA, 'Dilip'], [elsewhere, 'Elsewhere']];
    for (const [userId, display] of named) await at.client.query('UPDATE users SET display_name = $2 WHERE id = $1', [userId, display]);
    await at.client.query(`UPDATE users SET status = 'disabled' WHERE id = $1`, [inactive]);
    await enterAppScope(at.client, at.pid);
    expect(await resolveEligibleAppealPanel(at.tx, at.pid, c.cid)).toEqual([
      { actorId: PA2, displayName: 'Anil', tookPart: true },
      { actorId: PA3, displayName: 'Meera', tookPart: false },
      { actorId: PA, displayName: 'Zoya', tookPart: false },
    ]);
  });

  // ── AC15 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC15 — "late" on the case and on the list are one moment, by the Pariwar’s own days', async () => {
    const at = await office();
    const c = await claimIn(at, 'Patna');
    await deny(c);
    await appeal(c);
    await at.client.query('RESET ROLE');
    await at.client.query(`INSERT INTO pariwar_appeal_config (pariwar_id, sla_stage1_days) VALUES ($1, 5)`, [at.pid]);
    await enterAppScope(at.client, at.pid);
    const { stageEnteredAt } = await computeStageSlaStatus(at.tx, at.pid, c.cid, '1', new Date());
    const [row] = (await list(at, 'for_you', DA2, reviewsIn('Patna'))).items;
    expect(row!.stageEnteredAt).toEqual(stageEnteredAt);
    for (const [seconds, late] of [[-1, false], [1, true]] as const) {
      const when = new Date(stageEnteredAt!.getTime() + 5 * 86_400_000 + seconds * 1000);
      expect((await computeStageSlaStatus(at.tx, at.pid, c.cid, '1', when)).breached).toBe(late);
      expect(isAppealStageLate(row!.stageEnteredAt, 5, when)).toBe(late);
      // …and the decisions-by-person list's `sla_breached`, which is computed in a batch.
      const batch = await computeStageSlaStatusBatch(at.tx, at.pid, [{ claimCaseId: c.cid, stage: '1', at: when }]);
      expect(batch.get(stageSlaBatchKey(c.cid, '1'))!.breached).toBe(late);
    }
  });
});
