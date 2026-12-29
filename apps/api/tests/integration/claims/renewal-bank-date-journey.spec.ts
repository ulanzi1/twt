// Story 6.39d (AC3, AC6, AC7) — the whole way round, through the REAL routes: a yearly fee paid before the death, entered only after it, is judged by the date the
// Trust's bank shows. ⛔ An inserted claim event, ⛔ a seeded check. Live DB.

import { cycleCalendar, member } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase } from '../_setup.js';
import { type LapsedFeeWorld, digits, lapsedFeeWorld } from './_lapsed-fee-world.js';
import { createNomineeFindingHarness, errCode, errOf, type Harness } from './_nominee-finding-world.js';

describe.skipIf(!hasDatabase)('Story 6.39d — a yearly fee entered after the death, the whole way round (live DB)', { timeout: 90000 }, () => {
  let h: Harness;
  let W: LapsedFeeWorld;
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
    W = lapsedFeeWorld(h);
  });
  afterAll(async () => {
    await W.cleanUp();
    await h.close();
  });

  /** The day the app would have recorded, had the fee for the member's `k`-th year been entered in time. */
  const ranOutOn = (anchor: Date, k: number) => member.lapseDayAfterPaidThrough(member.addMembershipYears(anchor, k));

  it.each([
    ['within 90 days of the lapse', { joined: 500, grace: 134, lapse: 44 }, 100, 'lapsed_within_90_days'],
    ['over 90 days', { joined: 600, grace: 234, lapse: 143 }, 200, 'lapsed_over_90_days'],
    ['a member who joined without paying', { joined: 500, grace: 300, lapse: 210, free: true }, 120, 'lapsed_over_90_days'],
  ] as const)(
    '⭐ AC6 — %s: checked, refused, appealed; the trustee enters the reference and sends the check back; the bank shows it; not lapsed; voted and COMMITTED',
    async (_name, dates, bankDaysBefore, outcome) => {
      const w = await W.world(dates);
      const { da, pa, op, trustee, fo } = await W.people(w);
      expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: outcome });
      expect(await W.preview(da, w)).toMatchObject({ lapsed_on: W.before(dates.lapse), lapse_date_source: 'recorded', renewal_entered_on: null });
      expect((await W.deny(da, w)).statusCode).toBe(201);
      expect((await W.appeal(op, w)).statusCode).toBe(201);
      await W.clearLegalReview(w);

      // The trustee writes the number down while the appeal waits (DL7 A), and is told to send the check back.
      expect(await W.openCase(trustee, w)).toMatchObject({ way: 'appeal', renewal_entered_on: null, renewal_bank_date: null, can_enter_renewal_reference: true });
      const reference = digits();
      const entered = await W.enter(trustee, w, reference);
      expect(entered.statusCode, entered.body).toBe(201);
      const today = cycleCalendar.istDateOf(new Date());
      expect(entered.json()).toEqual({ claim_case_id: w.claimCaseId, entered_on: today, new_entry: true, next: 'send_back' });
      expect(await W.openCase(trustee, w)).toMatchObject({ renewal_entered_on: today, outcomes: expect.arrayContaining(['check_again']) as unknown });
      // The finance officer cannot act yet: the claim is under appeal.
      expect(errCode(await W.bankDate(fo, w, reference, W.before(bankDaysBefore)))).toBe('fee_bank_date.window_closed');
      expect(await W.decide(trustee, w, 'check_again')).toMatchObject({ claim_state: 'reversed' });

      // T12 — the District Admin's line says to wait for the bank; the finance officer sees the claim.
      expect(await W.queued(da, w)).toMatchObject({ lapse_recheck: true, lapse_recheck_fee_entered: true });
      const { found } = await W.financeList(fo, w);
      expect(found).toMatchObject([{ section: 'held_renewals', row: { payment_kind: 'renewal', recorded_fee_date: today, reference_last4: reference.slice(-4) } }]);
      const recorded = await W.bankDate(fo, w, reference, W.before(bankDaysBefore));
      expect(recorded.statusCode, recorded.body).toBe(201);
      expect(await W.queued(da, w)).toMatchObject({ lapse_recheck: true, lapse_recheck_fee_entered: false });

      // AC3 — the claim waits for a new check, which says not lapsed, by the bank's date.
      expect(await W.gateReason(da, w)).toBe('bank_date_recorded');
      expect(await W.preview(da, w)).toMatchObject({
        lapse_outcome: 'not_lapsed', lapse_date_source: 'bank', lapsed_on: null, lapse_recorded_on: W.before(dates.lapse), lapse_blocks_approval: false,
        renewal_bank_date: { bank_credit_date: W.before(bankDaysBefore) }, fee_bank_date: null,
      });
      expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'not_lapsed' });
      expect((await W.preview(da, w)).gate).toEqual({ passed: true, reason: null });
      await W.voteAndCommit(pa, w);
    },
  );

  it('⭐ AC3, AC6 (the fourth) — the bank moves the lapse from OVER to WITHIN 90 days: a trustee can now allow the exception, on the same day and days as the check', async () => {
    const w = await W.world({ joined: 900, grace: 534, lapse: 443 });
    const { da, pa, op, trustee, fo } = await W.people(w);
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'lapsed_over_90_days' });
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await W.clearLegalReview(w);
    expect((await W.openCase(trustee, w)).outcomes).toEqual(['refused', 'check_again']); // over 90 days: ⛔ an exception
    const reference = digits();
    expect((await W.enter(trustee, w, reference)).statusCode).toBe(201);
    await W.decide(trustee, w, 'check_again');
    expect((await W.bankDate(fo, w, reference, W.before(500))).statusCode).toBe(201);

    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'lapsed_within_90_days' });
    const moved = ranOutOn(w.anchor, 2);
    const shown = await W.preview(da, w);
    expect(shown).toMatchObject({ lapsed_on: moved, lapse_date_source: 'bank', lapse_recorded_on: W.before(443), lapse_blocks_approval: true });
    // The stored row: the bank decided the day; the key is still the lapse the app recorded.
    const [row] = (await h.td.pool.query('SELECT lapse_outcome, lapse_date_source, grace_expired_event_id, fee_bank_date_id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL', [w.claimCaseId])).rows as Record<string, unknown>[];
    expect(row).toEqual({ lapse_outcome: 'lapsed_within_90_days', lapse_date_source: 'bank', grace_expired_event_id: w.graceExpiredEventId, fee_bank_date_id: shown.renewal_bank_date!.record_id });

    // The appeal is spent, so nobody ends the claim ahead of the trustee; the page shows the check's own day and number of days.
    expect(errCode(await W.vote(pa, w, { action: 'deny', reason_code: 'lapsed_before_death', rationale: 'Refused.' }))).toBe('cycle_freeze.lapse_exception_undecided');
    const c = await W.openCase(trustee, w);
    expect(c).toMatchObject({
      way: 'after_appeal', lapse_outcome: 'lapsed_within_90_days', lapsed_on: moved, days_from_lapse_to_death: shown.days_from_lapse_to_death, outcomes: ['allowed', 'refused'],
      renewal_bank_date: { bank_credit_date: W.before(500) },
    });
    expect(c.days_from_lapse_to_death).toBeLessThanOrEqual(90);
    await W.decide(trustee, w, 'allowed');
    await W.voteAndCommit(pa, w);
  });

  it('⭐ `-720` — a second number entered after a bank date that did not help is flagged: the check, the trustee\'s case and the queue say a fee is waiting', async () => {
    const w = await W.world({ joined: 500, grace: 134, lapse: 44 });
    const { da, op, trustee, fo } = await W.people(w);
    const today = () => cycleCalendar.istDateOf(new Date());
    await W.recordCheck(da, w);
    const first = digits();
    expect((await W.enter(da, w, first)).statusCode).toBe(201);
    expect((await W.preview(da, w)).renewal_entered_on).toBe(today());
    expect((await W.bankDate(fo, w, first, W.DEATH)).statusCode).toBe(201); // ON the day of death: it does not help
    expect((await W.preview(da, w)).renewal_entered_on).toBeNull(); // looked at
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'lapsed_within_90_days' });
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await W.clearLegalReview(w);
    expect((await W.openCase(trustee, w)).renewal_entered_on).toBeNull();

    const second = digits();
    expect((await W.enter(trustee, w, second)).statusCode).toBe(201);
    expect((await W.openCase(trustee, w)).renewal_entered_on).toBe(today()); // T9
    await W.decide(trustee, w, 'check_again');
    expect(await W.queued(da, w)).toMatchObject({ lapse_recheck: true, lapse_recheck_fee_entered: true }); // T12
    expect((await W.preview(da, w)).renewal_entered_on).toBe(today()); // T6a

    // Again a date that does not help, so the lapse stays and a `null` below can only mean "looked at".
    expect((await W.bankDate(fo, w, second, W.DEATH)).statusCode).toBe(201);
    expect(await W.queued(da, w)).toMatchObject({ lapse_recheck: true, lapse_recheck_fee_entered: false });
    expect(await W.preview(da, w)).toMatchObject({ lapsed_on: W.before(44), renewal_entered_on: null });

    // A record that answers ANOTHER lapse has not looked at this one (no route writes that pair without a second lapse, so the row is rewritten).
    await W.rewrite(async (q) => {
      await q('UPDATE claim_fee_bank_dates SET grace_expired_event_id = gen_random_uuid() WHERE claim_case_id = $1 AND superseded_at IS NULL', [w.claimCaseId]);
    });
    expect(await W.queued(da, w)).toMatchObject({ lapse_recheck_fee_entered: true });
    expect((await W.preview(da, w)).renewal_entered_on).toBe(today());
  });

  it("⭐ AC7, Task 4.5 — a bank date corrected after an ALLOWED exception: the trustee's page keeps the check's own day, and the allowed one does no harm", async () => {
    const w = await W.world({ joined: 900, grace: 534, lapse: 443 });
    const { da, pa, op, trustee, fo } = await W.people(w);
    await W.recordCheck(da, w);
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await W.clearLegalReview(w);
    const reference = digits();
    expect((await W.enter(trustee, w, reference)).statusCode).toBe(201);
    await W.decide(trustee, w, 'check_again');
    expect((await W.bankDate(fo, w, reference, W.before(500))).statusCode).toBe(201);
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'lapsed_within_90_days' });
    const shown = await W.preview(da, w);
    await W.decide(trustee, w, 'allowed');

    expect((await W.bankDate(fo, w, reference, W.before(100))).statusCode).toBe(201);
    expect(await W.openCase(trustee, w)).toMatchObject({
      lapse_outcome: 'lapsed_within_90_days', lapsed_on: ranOutOn(w.anchor, 2), days_from_lapse_to_death: shown.days_from_lapse_to_death,
      renewal_bank_date: { record_id: shown.renewal_bank_date!.record_id, bank_credit_date: W.before(500) },
    });
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'not_lapsed' });
    expect((await W.preview(da, w)).gate).toEqual({ passed: true, reason: null });
    await W.voteAndCommit(pa, w);
  });

  it("⭐ AC7 (`-719` Q1 A) — a trustee's counted \"no\" does not hold the SAME claim once the bank's date clears it", async () => {
    // The same claim: the trustee said no after a spent appeal; the money is then found.
    const w = await W.world({ joined: 500, grace: 134, lapse: 44 });
    const { da, pa, op, trustee, fo } = await W.people(w);
    await W.recordCheck(da, w);
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await W.clearLegalReview(w);
    await W.decide(trustee, w, 'check_again');
    await W.recordCheck(da, w);
    await W.decide(trustee, w, 'refused');
    expect((await W.openCase(trustee, w)).counted_decision).toMatchObject({ decision: 'refused' });
    expect(await W.gateReason(da, w)).toBe('lapsed_before_death');

    const reference = digits();
    expect((await W.enter(da, w, reference)).json()).toMatchObject({ next: 'bank_check' });
    expect((await W.bankDate(fo, w, reference, W.before(100))).statusCode).toBe(201);
    expect(errOf(await W.vote(pa, w, { action: 'deny', reason_code: 'lapsed_before_death', rationale: 'Refused.' })).code).toBe('cycle_freeze.lapsed_before_death_not_shown'); // AC3: the reason waits too
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'not_lapsed' });
    // The "no" still stands on the record, and holds nothing.
    const counted = (await h.td.pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM claim_lapse_exceptions WHERE claim_case_id = $1 AND decision = 'refused'`, [w.claimCaseId])).rows[0]!.n;
    expect(counted).toBe(1);
    expect((await W.preview(da, w)).gate).toEqual({ passed: true, reason: null });
    await W.voteAndCommit(pa, w);
  });

  it('⭐ AC7 (`-719` Q1 A) — a final "no" on the family\'s appeal does not hold a NEW claim for the same death', async () => {
    const first = await W.world({ joined: 500, grace: 134, lapse: 44 });
    const { da, pa, op, trustee, fo } = await W.people(first);
    await W.recordCheck(da, first);
    expect((await W.deny(da, first)).statusCode).toBe(201);
    expect((await W.appeal(op, first)).statusCode).toBe(201);
    await W.clearLegalReview(first);
    expect(await W.decide(trustee, first, 'refused')).toMatchObject({ claim_state: 'denied' });

    const second = { ...first, claimCaseId: await h.anotherClaim(first, { deathDate: W.DEATH }) };
    expect(await W.recordCheck(da, second)).toMatchObject({ lapse_outcome: 'lapsed_within_90_days' });
    expect(await W.gateReason(da, second)).toBe('lapsed_before_death'); // the control: the answer alone still holds it
    const reference = digits();
    expect((await W.enter(da, second, reference)).statusCode).toBe(201);
    expect((await W.bankDate(fo, second, reference, W.before(100))).statusCode).toBe(201);
    expect(await W.recordCheck(da, second)).toMatchObject({ lapse_outcome: 'not_lapsed' });
    expect((await h.approve(da, second)).statusCode).toBe(201); // a first decision, now that nothing holds it
    await W.voteAndCommit(pa, second);
    expect(await h.stateOf(first)).toBe('denied');
  });
});
