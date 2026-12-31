// Story 6.39c — a lapsed membership over HTTP, through the REAL writers (AC2–AC10; `2026-12-25-644` F3 A, `2026-12-26-656`): the District Admin records the check,
// the claim is refused, the family appeals, ONE trustee decides, and an allowed claim reaches the monthly commit. The rules' own legs (which earlier decision
// counts, races, each refusal) are the domain spec's. Live DB; ⛔ `forceClaimState`, ⛔ a seeded lapse outcome.

import { randomUUID } from 'node:crypto';

import { LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT, LAPSE_EXCEPTION_STEP_UP_CONTEXT, type LapseExceptionCaseResponse, type LapseExceptionListResponse } from '@twt/contracts';
import { cycleCalendar, ids, member } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { inScope } from '../_death-report-fixture.js';
import { deleteContributionAmounts, seedContributionAmount } from '../_contribution-amount-fixture.js';
import { appendLockInEntered } from '../_joining-wait-fixture.js';
import { hasDatabase } from '../_setup.js';
import { MOBILES, NAMES, createNomineeFindingHarness, errCode, errOf, type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

const DAY = 86_400_000;
const REASONS = 'ZZ-REASONS in hospital from May';
const PROOF = 'ZZ-PROOF discharge papers';

describe.skipIf(!hasDatabase)('Story 6.39c — the lapse and the trustee’s exception, over HTTP (live DB)', { timeout: 90000 }, () => {
  let h: Harness;
  const amountPariwars: string[] = [];
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
  });
  afterAll(async () => {
    await deleteContributionAmounts(h.td.pool, amountPariwars);
    await h.close();
  });

  /** The harness's certificate says TOMORROW (IST). The membership lapsed `days` before that. */
  const deathDate = () => cycleCalendar.addCalendarDays(cycleCalendar.istDateOf(new Date()), 1);
  const lapsedOn = (days: number) => cycleCalendar.addCalendarDays(deathDate(), -days);

  /**
   * An approvable claim (nominees, accounts, name check, inspection, a passing check recorded BEFORE the lapse was in the record) whose member joined 500 days
   * ago, paid once, and lapsed `days` before the death. ⚠ The renewal events carry an explicit `occurred_at` (the projector's is the database's now).
   */
  async function lapsedWorld(days: number): Promise<World & { graceExpiredEventId: string }> {
    const w = await h.world(1);
    const joined = new Date(Date.now() - 500 * DAY);
    await inScope(h.td, w.pariwarId, (s) => appendLockInEntered(s.client, w.pariwarId, w.memberId, 15));
    await h.td.pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
       VALUES ($1, $2, $3, 'UTR-638', 110, 'upi_intent', $4, $4::timestamptz + interval '1 year')`,
      [w.memberId, w.pariwarId, `TR-${randomUUID()}`, joined],
    );
    const at = (d: number) => new Date(`${lapsedOn(d)}T03:00:00+05:30`);
    const event = async (eventType: string, from: string, to: string, occurredAt: Date) =>
      (
        await h.td.pool.query<{ event_id: string }>(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, occurred_at, pariwar_id)
           SELECT $1, $2, $3::jsonb, max(event_version) + 1, $4, $5 FROM events_log WHERE stream_id = $1 RETURNING event_id`,
          [w.memberId, eventType, JSON.stringify({ from_state: from, to_state: to, trigger: 'seed', actor: 'system' }), occurredAt, w.pariwarId],
        )
      ).rows[0]!.event_id;
    await event('member.grace_entered', 'active', 'active-in-grace', at(days + 60));
    const graceExpiredEventId = await event('member.grace_expired', 'active-in-grace', 'lapsed-unpaid', at(days));
    return { ...w, graceExpiredEventId };
  }

  const people = async (w: World) => ({
    da: await h.staff(w, ['district_admin']),
    pa: await h.staff(w, ['pariwar_admin']),
    op: await h.staff(w, ['helpline_operator']),
    trustee: await h.staff(w, ['trustee_panel']),
  });
  const checkUrl = (w: World) => `${h.claimUrl(w)}/membership-check`;
  const preview = async (da: Staff, w: World) => {
    const res = await h.get(da, checkUrl(w));
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as Json & { expected_live_review_id: string; live_check: { check_id: string } | null };
  };
  const recordCheck = async (da: Staff, w: World) => {
    const p = await preview(da, w);
    return h.post(da, checkUrl(w), {
      expected_live_review_id: p.expected_live_review_id,
      expected_live_check_id: p.live_check?.check_id ?? null,
      expected_fee_bank_date_id: null,
      identity_outcome: p.identity_required === true ? 'confirmed' : 'not_required',
    });
  };
  const deny = (da: Staff, w: World, reason_code: string) => h.post(da, `${h.claimUrl(w)}/verifier-decision`, { outcome: 'denied', reason_code, rationale: 'Refused.' });
  const vote = (pa: Staff, w: World, payload: Json) => h.post(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/decision`, { claim_case_id: w.claimCaseId, ...payload });
  const appeal = (op: Staff, w: World) => h.post(op, `${h.claimUrl(w)}/appeal`, {});
  const family = async (w: World) => {
    const token = signAccessToken(h.app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 900_000);
    const res = await h.app.inject({ method: 'GET', url: `/api/v1/member/claims/${w.claimCaseId}/status`, headers: { authorization: `Bearer ${token}` } });
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as Json;
  };
  const clearLegalReview = (w: World) =>
    h.td.pool.query(`INSERT INTO pariwar_appeal_config (pariwar_id, legal_review_status) VALUES ($1, 'cleared') ON CONFLICT (pariwar_id) DO UPDATE SET legal_review_status = 'cleared'`, [w.pariwarId]);
  const caseUrl = (w: World) => `${h.claimUrl(w)}/lapse-exception`;
  const openCase = async (t: Staff, w: World) => {
    const res = await h.get(t, caseUrl(w));
    expect(res.statusCode, res.body).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    return res.json() as LapseExceptionCaseResponse;
  };
  const list = async (t: Staff, w: World, which: 'waiting' | 'decided', extra = '') => {
    const res = await h.get(t, `/api/v1/p/${w.pariwarId}/admin/claims/lapse-exceptions?list=${which}${extra}`);
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as LapseExceptionListResponse;
  };
  const bodyOf = async (t: Staff, w: World, decision: 'allowed' | 'refused' | 'check_again', over: Json = {}): Promise<Json> => ({
    exception_id: randomUUID(),
    membership_check_id: (await openCase(t, w)).membership_check_id,
    decision,
    reasons: REASONS,
    ...(decision === 'allowed' ? { reason_code: 'hospital_stay', proof: PROOF } : {}),
    ...(decision === 'check_again' ? {} : { family_contact: 'asked' }),
    not_involved_confirmed: true,
    ...over,
  });
  const decide = async (t: Staff, w: World, decision: 'allowed' | 'refused' | 'check_again', over: Json = {}) => h.post(t, caseUrl(w), await bodyOf(t, w, decision, over));
  const commit = async (pa: Staff, w: World) => {
    amountPariwars.push(w.pariwarId);
    await seedContributionAmount(h.td.pool, w.pariwarId); // Story 7.20
    await h.stepUp(pa, 'cycle_freeze_commit');
    const res = await h.post(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/commit`, { commit_id: randomUUID() });
    expect(res.statusCode, res.body).toBe(200);
    return (res.json() as { committed_claim_ids: string[] }).committed_claim_ids;
  };

  it('⭐ AC2–AC7 — found by the check, refused by the District Admin, appealed, allowed by one trustee, voted and COMMITTED', async () => {
    const w = await lapsedWorld(30);
    const { da, pa, op, trustee } = await people(w);

    // AC2 — the preview says the day and the days; the check records the outcome and the event, ⛔ a date in the audit or the event.
    expect(await preview(da, w)).toMatchObject({
      date_of_death: deathDate(), lapse_found: true, lapse_outcome: 'lapsed_within_90_days', lapsed_on: lapsedOn(30), days_from_lapse_to_death: 30, lapse_blocks_approval: true, lapse_exception_allowed_on: null,
    });
    const recorded = await recordCheck(da, w);
    expect(recorded.statusCode, recorded.body).toBe(201);
    expect(recorded.json()).toMatchObject({ lapse_outcome: 'lapsed_within_90_days' });
    expect(h.audits('admin_claim.membership_checked', w)[0]!.context).toMatchObject({ lapse_outcome: 'lapsed_within_90_days', grace_expired_event_id: w.graceExpiredEventId });
    expect((await preview(da, w)).live_check).toMatchObject({ lapse_outcome: 'lapsed_within_90_days' });

    // AC3, AC4 — held; a general reason is refused by name (S14); the right one refuses the claim.
    expect(errOf(await h.approve(da, w))).toMatchObject({
      code: 'verifier_decision.membership_check_required',
      message: 'The membership check found the membership had lapsed before the death. No drive can open for this claim.',
      details: { reason: 'lapsed_before_death' },
    });
    expect(errOf(await deny(da, w, 'other'))).toMatchObject({
      code: 'verifier_decision.lapse_reason_required',
      message: 'The membership check shows the membership had lapsed before the death. Use the reason "Membership lapsed before the death".',
    });
    const denied = await deny(da, w, 'lapsed_before_death');
    expect(denied.statusCode, denied.body).toBe(201);

    // AC9 — the family is told a closed value, ⛔ the reason code.
    const told = await family(w);
    expect(told).toMatchObject({ claim_state: 'denied', can_initiate: true, refusal_reason: 'membership_had_lapsed_within_90' });
    expect(JSON.stringify(told)).not.toContain('lapsed_before_death');

    // AC5 — the ordinary reviewer is refused by name, and is told who decides.
    expect((await appeal(op, w)).statusCode).toBe(201);
    const reviewer = await h.staff(w, ['district_admin']);
    expect((await h.get(reviewer, `${h.claimUrl(w)}/appeal`)).json()).toMatchObject({ trustee_decides: true });
    await clearLegalReview(w);
    const stage1 = await h.post(reviewer, `${h.claimUrl(w)}/appeal/stage1`, { decision: 'advance', rationale: 'on the merits' });
    expect([stage1.statusCode, errCode(stage1)], stage1.body).toEqual([409, 'appeal.trustee_decides']);
    const lite = await h.get(pa, `/api/v1/p/${w.pariwarId}/admin/trustee-lite`);
    expect(lite.statusCode, lite.body).toBe(200);
    expect(lite.body).not.toContain(w.claimCaseId);

    // AC10 — the trustee's list names nobody; opening the case does, and leaves one line without the reason code or a date.
    const waiting = await list(trustee, w, 'waiting');
    expect(waiting).toMatchObject({ waiting: [{ claim_case_id: w.claimCaseId, way: 'appeal', lapse_outcome: 'lapsed_within_90_days' }], decided: null, next_cursor: null });
    const c = await openCase(trustee, w);
    expect(c).toMatchObject({
      way: 'appeal', viewer_had_a_part: false, appeal_flow_live: true, outcomes: ['allowed', 'refused', 'check_again'], date_of_death: deathDate(), lapsed_on: lapsedOn(30), days_from_lapse_to_death: 30,
      claimant_name: { state: 'readable', value: NAMES[0] }, claimant_number: 'nominee_not_cleared', counted_decision: null, decisions: [],
    });

    // AC10 — opening the case left ONE audit line: ids, ⛔ a reason code, ⛔ a name, ⛔ a date.
    const reads = h.audits('admin_claim.lapse_exception_read', w);
    expect(reads).toHaveLength(1);
    expect(reads[0]!.context).toMatchObject({ claim_case_id: w.claimCaseId, way: 'appeal', decisions: [] });
    for (const secret of [NAMES[0]!, deathDate(), lapsedOn(30), 'reason_code']) expect(JSON.stringify(reads)).not.toContain(secret);

    // AC6 — ⛔ without a step-up; then the decision; a repeat answers with the first result and writes nothing.
    const body = await bodyOf(trustee, w, 'allowed');
    expect((await h.post(trustee, caseUrl(w), body)).statusCode).toBe(403);
    await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    const allowed = await h.post(trustee, caseUrl(w), body);
    expect(allowed.statusCode, allowed.body).toBe(201);
    expect(allowed.json()).toMatchObject({ decision: 'allowed', claim_state: 'reversed', replayed: false });
    const again = await h.post(trustee, caseUrl(w), body);
    expect([again.statusCode, (again.json() as Json).replayed], again.body).toEqual([200, true]);
    expect(h.audits('admin_claim.lapse_exception_decided', w)).toHaveLength(1);
    expect((await list(trustee, w, 'waiting')).waiting).toEqual([]);
    expect((await list(trustee, w, 'decided')).decided).toMatchObject([{ claim_case_id: w.claimCaseId, decision: 'allowed' }]);
    // Another trustee sees it all: who, when, the reasons, the proof.
    expect((await openCase(await h.staff(w, ['trustee_panel']), w)).decisions).toMatchObject([
      { decision: 'allowed', reason_code: 'hospital_stay', reasons: { state: 'readable', value: REASONS }, proof: { state: 'readable', value: PROOF }, family_contact: 'asked' },
    ]);
    expect(await preview(da, w)).toMatchObject({ lapse_outcome: 'lapsed_within_90_days', lapse_blocks_approval: false, lapse_exception_allowed_on: cycleCalendar.istDateOf(new Date()), gate: { passed: true } });

    // AC7 — the final vote AND the monthly commit.
    const voted = await vote(pa, w, { action: 'approve' });
    expect(voted.statusCode, voted.body).toBe(201);
    expect(await commit(pa, w)).toContain(w.claimCaseId);
    expect(await family(w)).toMatchObject({ appeal_status: 'reversed', refusal_reason: null, being_reviewed_again: false });

    // N — ⛔ a reason, a reason code, a proof, a name, a number or a date in any event, audit line or stored row.
    const events = (await h.td.pool.query<{ p: string }>('SELECT payload::text AS p FROM events_log WHERE stream_id = $1', [w.claimCaseId])).rows.map((r) => r.p).join('\n');
    const audits = JSON.stringify(h.td.auditSink.events.filter((e) => JSON.stringify(e).includes(w.claimCaseId)));
    const rows = (await h.td.pool.query<{ r: string }>('SELECT row_to_json(e)::text AS r FROM claim_lapse_exceptions e WHERE claim_case_id = $1', [w.claimCaseId])).rows.map((r) => r.r).join('\n');
    for (const [where, text, secrets] of [
      ['events', events, [REASONS, PROOF, 'hospital_stay', NAMES[0], deathDate(), lapsedOn(30)]],
      ['audits', audits, [REASONS, PROOF, 'hospital_stay', NAMES[0], deathDate(), lapsedOn(30)]],
      ['rows', rows, [REASONS, PROOF, NAMES[0]]],
    ] as const) {
      expect(text.length, where).toBeGreaterThan(50);
      for (const secret of secrets) expect(text, `${secret} in ${where}`).not.toContain(secret);
    }
  });

  it('⭐ F14 — the same when the FINAL VOTE refused it: after the exception the claim can be voted on again, and committed', async () => {
    const w = await lapsedWorld(90); // day 90 is within the limit
    const { da, pa, op, trustee } = await people(w);
    const approved = await h.approve(da, w); // on the passing check recorded before the lapse was known
    expect(approved.statusCode, approved.body).toBe(201);
    expect((await recordCheck(da, w)).statusCode).toBe(201);
    expect(errOf(await vote(pa, w, { action: 'approve' }))).toMatchObject({ code: 'cycle_freeze.membership_check_required', details: { reason: 'lapsed_before_death' } });
    const general = await vote(pa, w, { action: 'deny', reason_code: 'other', rationale: 'Refused.' });
    expect([general.statusCode, errCode(general)], general.body).toEqual([409, 'cycle_freeze.lapse_reason_required']);
    const refused = await vote(pa, w, { action: 'deny', reason_code: 'lapsed_before_death', rationale: 'Refused.' });
    expect(refused.statusCode, refused.body).toBe(201);
    expect((await appeal(op, w)).statusCode).toBe(201);
    await clearLegalReview(w);
    await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    const allowed = await decide(trustee, w, 'allowed');
    expect(allowed.statusCode, allowed.body).toBe(201);
    const voted = await vote(pa, w, { action: 'approve' });
    expect(voted.statusCode, voted.body).toBe(201);
    expect(await commit(pa, w)).toContain(w.claimCaseId);
  });

  it('⭐ AC8 — `check_again` reaches the District Admin’s queue; the vote waits (S17, then S9); after the new check a trustee decides', async () => {
    const w = await lapsedWorld(30);
    const { da, pa, op, trustee } = await people(w);
    expect((await recordCheck(da, w)).statusCode).toBe(201);
    expect((await deny(da, w, 'lapsed_before_death')).statusCode).toBe(201);
    expect((await appeal(op, w)).statusCode).toBe(201);
    await clearLegalReview(w);
    await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    const back = await decide(trustee, w, 'check_again');
    expect(back.statusCode, back.body).toBe(201);
    expect(back.json()).toMatchObject({ claim_state: 'reversed' });
    // `-669` — the appeal reads `reversed`, but nothing is decided: the card is told so.
    expect(await family(w)).toMatchObject({ appeal_status: 'reversed', being_reviewed_again: true });

    const queued = async () =>
      ((await h.get(da, `/api/v1/p/${w.pariwarId}/admin/claims/under-correction`)).json() as { items: Json[] }).items.find((i) => i.claim_case_id === w.claimCaseId);
    expect(await queued()).toMatchObject({ lapse_recheck: true, returned_at: null });
    const lapse = { action: 'deny', reason_code: 'lapsed_before_death', rationale: 'Refused.' };
    expect(errOf(await vote(pa, w, lapse))).toMatchObject({ code: 'cycle_freeze.lapse_recheck_pending', message: 'A trustee asked for a new membership check. The District Admin must record it first.' });
    expect((await recordCheck(da, w)).statusCode).toBe(201);
    expect(await queued()).toBeUndefined();
    // `-669` — the new check does not bring "Good news" back: the claim is still ⛔ approved.
    expect(await family(w)).toMatchObject({ being_reviewed_again: true });
    expect(errOf(await vote(pa, w, lapse))).toMatchObject({
      code: 'cycle_freeze.lapse_exception_undecided',
      message: 'This family has already used its appeal. A trustee must first decide whether to make an exception.',
    });
    expect((await list(trustee, w, 'waiting')).waiting).toMatchObject([{ way: 'after_appeal' }]);
    expect((await openCase(trustee, w)).outcomes).toEqual(['allowed', 'refused']);
    expect((await decide(trustee, w, 'refused')).statusCode).toBe(201);
    expect((await vote(pa, w, lapse)).statusCode).toBe(201);
    // AC9, `-656` item 14 — refused AGAIN after a won appeal: the reason goes with it, and the card shows the final-no words.
    expect(await family(w)).toMatchObject({ claim_state: 'denied', appeal_status: 'reversed', can_initiate: false, refusal_reason: 'membership_had_lapsed_within_90', being_reviewed_again: false });
    // A real position: two decisions, one at a time, and the server's own `next_cursor` sent back.
    const first = await list(trustee, w, 'decided', '&limit=1');
    expect(first.next_cursor).not.toBeNull();
    const second = await list(trustee, w, 'decided', `&limit=1&cursor=${first.next_cursor}`);
    expect([first.decided![0]!.decision, second.decided![0]!.decision].sort()).toEqual(['check_again', 'refused']);
  });

  it('S15 — an ESCALATION resolved with a general reason on a lapsed claim is told the way round, under its own code', async () => {
    const w = await lapsedWorld(30);
    const { da, pa } = await people(w);
    expect((await recordCheck(da, w)).statusCode).toBe(201);
    const escalated = await h.post(da, `${h.claimUrl(w)}/verifier-decision`, { outcome: 'escalated', reason_code: 'r9_routed_to_voting', rationale: 'For the trustees.' });
    expect(escalated.statusCode, escalated.body).toBe(201);
    const res = await vote(pa, w, { action: 'resolve_escalation', escalation_outcome: 'denied', reason_code: 'other', rationale: 'Refused.' });
    expect([res.statusCode, errCode(res)], res.body).toEqual([409, 'cycle_freeze.lapse_reason_required_escalation']);
  });

  it('over 90 days: no exception is offered or accepted; a refusal is final, and the family reads the other line', async () => {
    const w = await lapsedWorld(91);
    const { da, op, trustee } = await people(w);
    expect((await recordCheck(da, w)).json()).toMatchObject({ lapse_outcome: 'lapsed_over_90_days' });
    expect((await deny(da, w, 'lapsed_before_death')).statusCode).toBe(201);
    expect(await family(w)).toMatchObject({ refusal_reason: 'membership_had_lapsed' });
    expect((await appeal(op, w)).statusCode).toBe(201);
    await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);

    // F13 — the Pariwar's appeal flow waits for legal review: nothing is offered, and the decision is refused and audited.
    expect(await openCase(trustee, w)).toMatchObject({ appeal_flow_live: false, outcomes: [] });
    const early = await decide(trustee, w, 'refused');
    expect([early.statusCode, errCode(early)], early.body).toEqual([503, 'appeal.pending_legal_review']);
    await clearLegalReview(w);
    expect((await openCase(trustee, w)).outcomes).toEqual(['refused', 'check_again']);

    const tooLate = await decide(trustee, w, 'allowed');
    expect([tooLate.statusCode, errCode(tooLate)], tooLate.body).toEqual([409, 'lapse_exception.over_90_days']);
    // DL10a — "I could not reach them" is refused while the Trust had no number to give (Row 34 not cleared).
    const noNumber = await decide(trustee, w, 'refused', { family_contact: 'could_not_reach' });
    expect([noNumber.statusCode, errCode(noNumber)], noNumber.body).toEqual([409, 'lapse_exception.family_not_asked']);
    for (const [over, status, code] of [
      [{ family_contact: undefined }, 409, 'lapse_exception.family_not_asked'],
      [{ not_involved_confirmed: false }, 400, 'lapse_exception.invalid_decision'],
      [{ reasons: '\u200b\u200b' }, 400, 'lapse_exception.invalid_decision'],
      [{ membership_check_id: randomUUID() }, 409, 'lapse_exception.check_changed'],
    ] as const) {
      const res = await decide(trustee, w, 'refused', over);
      expect([res.statusCode, errCode(res)], JSON.stringify(over)).toEqual([status, code]);
    }
    expect(h.audits('admin_claim.lapse_exception_rejected', w).map((e) => (e.context as Json).reason)).toEqual([
      'appeal_flow_not_live', 'over_90_days', 'family_not_asked', 'family_not_asked', 'invalid_decision', 'invalid_decision', 'check_changed',
    ]);
    const no = await decide(trustee, w, 'refused');
    expect(no.statusCode, no.body).toBe(201);
    expect(no.json()).toMatchObject({ claim_state: 'denied' });
    expect(await family(w)).toMatchObject({ appeal_status: 'upheld_final', appeal_exhausted: true, can_initiate: false });
  });

  it('⭐ DL10a — the claimant’s number: ⛔ until nominee calls are cleared; then behind its OWN step-up, once per act, one audit line, never cached', async () => {
    const w = await lapsedWorld(30);
    const { da, op, trustee } = await people(w);
    await recordCheck(da, w);
    await deny(da, w, 'lapsed_before_death');
    await appeal(op, w);
    await clearLegalReview(w);
    const number = (t: Staff) => h.get(t, `${caseUrl(w)}/number`);
    // Refused BEFORE a code is asked for.
    expect(errOf(await number(trustee))).toMatchObject({ code: 'lapse_exception.no_number', details: { reason: 'nominee_not_cleared' } });
    const config = h.deps.config as { claimNomineeCallsCleared: boolean };
    const was = config.claimNomineeCallsCleared;
    config.claimNomineeCallsCleared = true;
    try {
      expect(await openCase(trustee, w)).toMatchObject({ claimant_number: 'available' });
      // A trustee who had a part gets neither the number nor a code.
      const filer = await h.staff(w, ['trustee_panel']);
      await h.td.pool.query('UPDATE claim_appeals SET initiated_by_actor = $1 WHERE claim_case_id = $2', [filer.userId, w.claimCaseId]);
      expect(errCode(await number(filer))).toBe('lapse_exception.had_a_part');
      expect(await openCase(filer, w)).toMatchObject({ viewer_had_a_part: true, outcomes: [] });
      // The decision's step-up does not open it.
      expect(errCode(await number(trustee))).toBe('auth.step_up_required');
      await h.stepUp(trustee, LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT);
      const shown = await number(trustee);
      expect([shown.statusCode, shown.json(), shown.headers['cache-control']], shown.body).toEqual([200, { number: MOBILES[0] }, 'no-store']);
      expect(h.audits('admin_claim.lapse_exception_contact_read', w)).toHaveLength(1);
      expect(JSON.stringify(h.audits('admin_claim.lapse_exception_contact_read', w))).not.toContain('9876501111');
      // With a number to try, "I could not reach them" is a true answer — for a refusal, ⛔ for an exception.
      await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
      // A number that cannot be READ is ⛔ "no number": nothing is recorded, and the trustee is told to try again.
      const stored = (
        await h.td.pool.query<{ version_id: string; mobile_ciphertext: string }>(
          'SELECT version_id, mobile_ciphertext FROM member_nominee_versions WHERE member_id = $1 AND mobile_ciphertext IS NOT NULL',
          [w.memberId],
        )
      ).rows;
      const rewrite = async (value: (r: (typeof stored)[number]) => string) => {
        const c = await h.td.pool.connect();
        try {
          await c.query(`SET session_replication_role = 'replica'`);
          for (const r of stored) await c.query('UPDATE member_nominee_versions SET mobile_ciphertext = $2 WHERE version_id = $1', [r.version_id, value(r)]);
        } finally {
          await c.query(`SET session_replication_role = 'origin'`); // ⛔ a pooled connection with triggers off
          c.release();
        }
      };
      await rewrite(() => 'not-an-envelope');
      const unreadable = await decide(trustee, w, 'refused', { family_contact: 'could_not_reach' });
      expect([unreadable.statusCode, errCode(unreadable)], unreadable.body).toEqual([503, 'lapse_exception.number_unavailable']);
      expect(h.audits('admin_claim.lapse_exception_rejected', w).map((e) => (e.context as Json).reason)).toContain('number_unavailable');
      await rewrite((r) => r.mobile_ciphertext);
      expect(errCode(await decide(trustee, w, 'allowed', { family_contact: 'could_not_reach' }))).toBe('lapse_exception.family_not_asked');
      expect((await decide(trustee, w, 'refused', { family_contact: 'could_not_reach' })).statusCode).toBe(201);
    } finally {
      config.claimNomineeCallsCleared = was;
    }
  });

  it('⭐ DL10 — the OFFICE, ⛔ only the key: a Super Admin, a District Admin, a Pariwar Admin and another Pariwar’s trustee reach nothing', async () => {
    const w = await lapsedWorld(30);
    const { da, pa, op } = await people(w);
    await recordCheck(da, w);
    await deny(da, w, 'lapsed_before_death');
    await appeal(op, w);
    await clearLegalReview(w);
    const elsewhere = await h.world(1);
    const stranger = await h.staff(elsewhere, ['trustee_panel']);
    const superAdmin = await h.staff(w, ['super_admin']);
    await h.stepUp(superAdmin, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    const listUrl = `/api/v1/p/${w.pariwarId}/admin/claims/lapse-exceptions?list=waiting`;
    const body = { exception_id: randomUUID(), membership_check_id: randomUUID(), decision: 'refused', reasons: REASONS, family_contact: 'asked', not_involved_confirmed: true };
    for (const res of [await h.get(superAdmin, listUrl), await h.get(superAdmin, caseUrl(w)), await h.get(superAdmin, `${caseUrl(w)}/number`), await h.post(superAdmin, caseUrl(w), body)]) {
      expect([res.statusCode, errCode(res)], res.body).toEqual([403, 'lapse_exception.not_trustee']);
    }
    for (const a of [da, pa, op]) {
      for (const res of [await h.get(a, listUrl), await h.get(a, caseUrl(w)), await h.post(a, caseUrl(w), body)]) expect([res.statusCode, errCode(res)], res.body).toEqual([403, 'authz.forbidden']);
    }
    // A stranger, by this Pariwar's path and by their own naming this claim.
    for (const [url, status, code] of [
      [caseUrl(w), 404, 'pariwar.not_found'],
      [`/api/v1/p/${elsewhere.pariwarId}/admin/claims/${w.claimCaseId}/lapse-exception`, 404, 'lapse_exception.not_found'],
    ] as const) {
      const res = await h.get(stranger, url);
      expect([res.statusCode, errCode(res)], res.body).toEqual([status, code]);
      expect(res.body).not.toContain(NAMES[0]);
    }
  });

  it('a claim no trustee was ever asked about has no page here, so ⛔ a way to read a member’s dates by claim id; a made-up list position is a 400', async () => {
    const w = await lapsedWorld(30);
    const { da, trustee } = await people(w);
    await recordCheck(da, w);
    const none = await h.get(trustee, caseUrl(w));
    expect([none.statusCode, errCode(none)]).toEqual([404, 'lapse_exception.not_found']);
    expect(h.audits('admin_claim.lapse_exception_read', w)).toHaveLength(0);
    for (const cursor of ['x', Buffer.from('2026-13-45 99:00:00+00|not-a-uuid').toString('base64url'), Buffer.from(`2026-99-99 10:00:00+00|${randomUUID()}`).toString('base64url'), Buffer.from(`2026-02-30 10:00:00+00|${randomUUID()}`).toString('base64url'), Buffer.from(`2026-01-01 10:00:00+20|${randomUUID()}`).toString('base64url')]) {
      const res = await h.get(trustee, `/api/v1/p/${w.pariwarId}/admin/claims/lapse-exceptions?list=decided&cursor=${cursor}`);
      expect([res.statusCode, errCode(res)], res.body).toEqual([400, 'lapse_exception.invalid_cursor']);
    }
  });

  it('S10 — a member whose record cannot say (withdrawn): the preview says so, and the check is refused and audited', async () => {
    const w = await h.world(1);
    const { da } = await people(w);
    await inScope(h.td, w.pariwarId, (s) => appendLockInEntered(s.client, w.pariwarId, w.memberId, 15));
    await h.td.pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
       VALUES ($1, $2, $3, 'UTR-638', 110, 'upi_intent', now() - interval '100 days', now() + interval '265 days')`,
      [w.memberId, w.pariwarId, `TR-${randomUUID()}`],
    );
    await h.td.pool.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, occurred_at, pariwar_id)
       SELECT $1, 'member.withdrawal_completed', '{"from_state":"active","to_state":"withdrawn","trigger":"seed","actor":"member"}'::jsonb, max(event_version) + 1, now(), $2 FROM events_log WHERE stream_id = $1`,
      [w.memberId, w.pariwarId],
    );
    expect(await preview(da, w)).toMatchObject({ lapse_found: false, lapse_outcome: null, lapse_blocks_approval: null });
    const res = await recordCheck(da, w);
    expect(errOf(res)).toMatchObject({ code: 'membership_check.lapse_unreadable', message: "The member's record of fees and lapses could not be read. Please tell the Super Admin." });
    expect(h.audits('admin_claim.membership_check_rejected', w).map((e) => (e.context as Json).reason)).toEqual(['lapse_unreadable']);
  });

  it('the erased member’s decision says so on the page — ⛔ a blank, ⛔ the old words', async () => {
    const w = await lapsedWorld(30);
    const { da, op, trustee } = await people(w);
    await recordCheck(da, w);
    await deny(da, w, 'lapsed_before_death');
    await appeal(op, w);
    await clearLegalReview(w);
    await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    expect((await decide(trustee, w, 'allowed')).statusCode).toBe(201);
    await inScope(h.td, w.pariwarId, (s) => member.anonymizeMember(s.tx, h.deps.encryption, { memberId: ids.memberId(w.memberId), pariwarId: ids.pariwarId(w.pariwarId) }));
    const [d] = (await openCase(trustee, w)).decisions;
    expect(d).toMatchObject({ decision: 'allowed', reason_code: 'erased', reasons: { state: 'anonymized' }, proof: { state: 'anonymized' }, family_contact: 'asked' });
  });
});
