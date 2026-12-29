// Story 6.39d (AC2, AC3, AC4, AC8; DL1, DL3, DL4, DL6, DL9) — the finance officer and a YEARLY fee entered after the membership had lapsed: the list, the record,
// the claim's wait, the new check. Real routes, live DB; the payments entered "after the death" are rows as the app stores them.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { cycleCalendar } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { inScope } from '../_death-report-fixture.js';
import { ensureAcceptedDeathCertificate } from '../_nominee-name-check-fixture.js';
import { hasDatabase } from '../_setup.js';
import { BANK_NOTE, type LapsedFeeWorld, type LapsedWorld, digits, lapsedFeeWorld } from './_lapsed-fee-world.js';
import { createNomineeFindingHarness, errCode, errOf, type Harness, type Json } from './_nominee-finding-world.js';

/** The year the joining fee paid ends 135 days before the death; the grace began the day after, and the lapse came 44 days before it. */
const PAYER = { joined: 500, grace: 134, lapse: 44 } as const;
const FREE = { joined: 500, grace: 300, lapse: 210, free: true } as const;

describe.skipIf(!hasDatabase)('Story 6.39d — the finance officer and a yearly fee entered after the lapse (live DB)', { timeout: 90000 }, () => {
  let h: Harness;
  let W: LapsedFeeWorld;
  const logs: string[] = [];
  beforeAll(async () => {
    h = await createNomineeFindingHarness({
      logStream: new Writable({
        write(chunk, _enc, cb) {
          logs.push(String(chunk));
          cb();
        },
      }),
    });
    W = lapsedFeeWorld(h);
  });
  afterAll(async () => {
    await W.cleanUp();
    await h.close();
  });

  const today = () => cycleCalendar.istDateOf(new Date());
  const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);
  /** A claim whose live check says lapsed, with `references` entered after the death (oldest first). */
  async function held(dates: Parameters<LapsedFeeWorld['world']>[0], references: readonly string[]) {
    const w = await W.world(dates);
    const da = await h.staff(w, ['district_admin']);
    const fo = await h.staff(w, ['finance_officer']);
    const checked = await W.recordCheck(da, w);
    expect(checked.lapse_outcome).not.toBe('not_lapsed');
    for (const [i, reference] of references.entries()) await W.payment(w, reference, minutesAgo(30 - i));
    return { w, da, fo };
  }
  const correctCertificate = (w: LapsedWorld, date: string) =>
    inScope(h.td, w.pariwarId, (s) => ensureAcceptedDeathCertificate(h.deps, s, w.pariwarId, w.claimCaseId, { date }));

  it.each([
    ['a payer', PAYER],
    ['a member who joined without paying', FREE],
  ] as const)('⭐ AC2 — %s: the claim is in the new section with the newest entry and the last four of the others; the wire has ⛔ name, ⛔ day of death, ⛔ lapse, ⛔ outcome, ⛔ whole number', async (_n, dates) => {
    const [older, newer] = [digits(), digits()];
    const { w, fo } = await held(dates, []);
    expect((await W.financeList(fo, w)).found).toEqual([]); // no payment entered after the lapse ⇒ ⛔ listed
    await W.payment(w, older, minutesAgo(20));
    await W.payment(w, newer, minutesAgo(10));
    const { wire, found } = await W.financeList(fo, w);
    expect(found).toEqual([
      {
        section: 'held_renewals',
        row: {
          claim_case_id: w.claimCaseId, latest_posting_district: w.district, payment_kind: 'renewal', recorded_fee_date: today(), amount_inr: 110, reference_last4: newer.slice(-4),
          earlier_reference_last4: [older.slice(-4)], fee_date_source: 'free' in dates ? 'submitted' : 'recorded', expected_live_check_id: await W.liveCheckId(w), expected_live_record_id: null, live_record: null,
        },
      },
    ]);
    for (const secret of [W.DEATH, W.before(dates.lapse), W.before(dates.grace), older, newer, 'outcome', 'lapsed', w.memberId]) expect(wire, secret).not.toContain(secret);
  });

  it('"recorded" is only for a claim whose check now PASSES: one still held on a lapse, with a joining fee\'s record and no fee entered after the lapse, is in ⛔ section', async () => {
    const { w, fo } = await held(PAYER, []);
    const planted = await h.td.pool.query(
      `INSERT INTO claim_fee_bank_dates (pariwar_id, claim_case_id, deceased_member_id, fee_receipt_id, bank_credit_date, reason_code, note_ciphertext, decided_by_actor_id, decided_by_display)
       SELECT $1, $2, $3, receipt_id, $4, 'other', 'enc:v1:note', 'raw', 'Raw' FROM vyawastha_shulk_receipts WHERE member_id = $3`,
      [w.pariwarId, w.claimCaseId, w.memberId, W.before(PAYER.joined)],
    );
    expect(planted.rowCount).toBe(1);
    expect((await W.financeList(fo, w)).found).toEqual([]);
  });

  it('AC2 — the new section holds claims in the review window only: once refused, a claim with a fee entered after the lapse leaves it', async () => {
    const { w, da, fo } = await held(PAYER, [digits()]);
    expect((await W.financeList(fo, w)).found).toMatchObject([{ section: 'held_renewals' }]); // the control
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.financeList(fo, w)).found).toEqual([]);
  });

  it('the new section is capped on its own and says so; the longest-held claim comes first', async () => {
    const first = await held(PAYER, [digits()]);
    const second = await held({ ...FREE, pariwarId: first.w.pariwarId }, [digits()]);
    const res = await h.get(first.fo, `/api/v1/p/${first.w.pariwarId}/admin/fee-bank-dates?limit=1`);
    const one = res.json() as { held_renewals: { claim_case_id: string }[]; held_renewals_truncated: boolean; held_truncated: boolean; recorded_truncated: boolean };
    expect([one.held_renewals.map((r) => r.claim_case_id), one.held_renewals_truncated, one.held_truncated, one.recorded_truncated], res.body).toEqual([[first.w.claimCaseId], true, false, false]);
    const both = (await h.get(first.fo, `/api/v1/p/${first.w.pariwarId}/admin/fee-bank-dates`)).json() as typeof one;
    expect([both.held_renewals.map((r) => r.claim_case_id), both.held_renewals_truncated]).toEqual([[first.w.claimCaseId, second.w.claimCaseId], false]);
  });

  it('a trustee\'s ALLOWED exception takes the claim off the list, and the act is `not_held`; the claim comes back if the date makes it over 90 days (the gate\'s own rule)', async () => {
    const reference = digits();
    const { w, da, fo } = await held({ joined: 546, grace: 180, lapse: 89 }, [reference]);
    const op = await h.staff(w, ['helpline_operator']);
    const trustee = await h.staff(w, ['trustee_panel']);
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await W.clearLegalReview(w);
    await W.decide(trustee, w, 'allowed');
    expect((await W.financeList(fo, w)).found).toEqual([]);
    const res = await W.bankDate(fo, w, reference, W.before(100));
    expect([res.statusCode, errCode(res), errOf(res).message], res.body).toEqual([409, 'fee_bank_date.not_held', 'This claim is not held on a fee.']);
    // Two days later the death is 91 days after the lapse: the exception no longer counts, and the claim is held again.
    await correctCertificate(w, cycleCalendar.addCalendarDays(W.DEATH, 2));
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'lapsed_over_90_days' });
    expect(await W.gateReason(da, w)).toBe('lapsed_before_death');
    expect((await W.financeList(fo, w)).found).toMatchObject([{ section: 'held_renewals' }]);
  });

  it('⭐ AC2 (DL6) — any payment entered AFTER the lapse matches, the older one too; one entered before it, another member\'s, or an unknown one does not', async () => {
    const [older, newer, before, strangers] = [digits(), digits(), digits(), digits()];
    const { w, fo } = await held(PAYER, [older, newer]);
    await W.payment(w, before, W.at(W.before(300))); // a second payment in the first year, long before the lapse
    const other = await h.world(1);
    await W.payment({ memberId: other.memberId, pariwarId: w.pariwarId }, strangers, new Date());
    for (const wrong of [before, strangers, digits()]) expect(errCode(await W.bankDate(fo, w, wrong, W.before(100))), wrong).toBe('fee_bank_date.reference_mismatch');
    const res = await W.bankDate(fo, w, older, W.before(100));
    expect(res.statusCode, res.body).toBe(201);
    const [row] = (await h.td.pool.query('SELECT r.utr, d.payment_kind, d.grace_expired_event_id FROM claim_fee_bank_dates d JOIN vyawastha_shulk_receipts r ON r.receipt_id = d.fee_receipt_id WHERE d.claim_case_id = $1', [w.claimCaseId])).rows as Json[];
    expect(row).toEqual({ utr: older, payment_kind: 'renewal', grace_expired_event_id: w.graceExpiredEventId });
    // The row is headed by the newer entry; the record beside it names the older one it was matched to.
    expect((await W.financeList(fo, w)).found).toMatchObject([
      { section: 'held_renewals', row: { reference_last4: newer.slice(-4), live_record: { reference_last4: older.slice(-4) } } },
    ]);
    expect(h.audits('admin_claim.fee_bank_date_recorded', w)[0]!.context).toMatchObject({ payment_kind: 'renewal', grace_expired_event_id: w.graceExpiredEventId });
  });

  it("DL1 — every other bound of the joining fee's act holds: ⛔ the future, ⛔ before the member joined, stale tokens, a fresh step-up", async () => {
    const reference = digits();
    const { w, fo } = await held(PAYER, [reference]);
    for (const [day, code, over] of [
      [cycleCalendar.addCalendarDays(today(), 1), 'in_future', {}],
      [W.before(PAYER.joined + 1), 'before_joining', {}],
      [W.before(100), 'stale', { expected_live_check_id: randomUUID() }],
      [W.before(100), 'stale', { expected_live_record_id: randomUUID() }],
    ] as const) {
      expect(errCode(await W.bankDate(fo, w, reference, day, over)), code).toBe(`fee_bank_date.${code}`);
    }
    const noStepUp = await h.post(await h.staff(w, ['finance_officer']), `${h.claimUrl(w)}/fee-bank-date`, {
      statement_reference: reference, bank_credit_date: W.before(100), reason_code: 'other', note: BANK_NOTE, expected_live_check_id: await W.liveCheckId(w), expected_live_record_id: null,
    });
    expect([noStepUp.statusCode, errCode(noStepUp)]).toEqual([403, 'auth.step_up_required']);
  });

  it('⭐ DL9 — whoever ENTERED the number may not record its bank date (one person with both powers); whoever records the date may not then check the claim', async () => {
    const { w, da } = await held(PAYER, []);
    const reference = digits();
    const superAdmin = await h.staff(w, ['super_admin']);
    expect((await W.enter(superAdmin, w, reference)).statusCode).toBe(201);
    const same = await W.bankDate(superAdmin, w, reference, W.before(100));
    expect([same.statusCode, errCode(same), errOf(same).message], same.body).toEqual([
      409, 'fee_bank_date.same_person', "You entered this payment reference, so another person must record the bank's date.",
    ]);
    const another = await h.staff(w, ['super_admin']);
    expect((await W.bankDate(another, w, reference, W.before(100))).statusCode).toBe(201);
    // Today's rule, now for both kinds: the one who recorded the date never records the check that considers it.
    expect(errCode(await W.postCheck(another, w))).toBe('membership_check.same_person');
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'not_lapsed' });
  });

  it.each([
    ['a payer', PAYER],
    ['a member who joined without paying', FREE],
  ] as const)('⭐ AC3, AC2 — %s: the claim WAITS for a new check; the reason "lapsed" is refused meanwhile; the check stores the source and the record; then the claim is under "recorded" and can be corrected', async (_n, dates) => {
    const reference = digits();
    const { w, da, fo } = await held(dates, [reference]);
    const day = W.before(100);
    expect((await W.bankDate(fo, w, reference, day)).statusCode).toBe(201);
    expect(await W.gateReason(da, w)).toBe('bank_date_recorded');
    expect(errOf(await W.deny(da, w))).toMatchObject({ code: 'verifier_decision.lapsed_before_death_not_shown' });
    expect(errOf(await h.approve(da, w))).toMatchObject({ code: 'verifier_decision.membership_check_required', message: "The finance officer recorded the bank's date for a fee — check again." });
    // Still listed as held (its check still blocks), now with the record; ⛔ in two sections.
    expect((await W.financeList(fo, w)).found).toMatchObject([{ section: 'held_renewals', row: { live_record: { bank_credit_date: day } } }]);
    // The check is recorded against the record the District Admin SAW — for a Submit-joiner too.
    expect(errCode(await W.postCheck(da, w, { expected_fee_bank_date_id: null }))).toBe('membership_check.bank_date_changed');
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: 'not_lapsed' });
    const recordId = (await W.preview(da, w)).renewal_bank_date!.record_id;
    expect(h.audits('admin_claim.membership_checked', w).at(-1)!.context).toMatchObject({ lapse_outcome: 'not_lapsed', lapse_date_source: 'bank', fee_bank_date_id: recordId, grace_expired_event_id: null });
    const { found } = await W.financeList(fo, w);
    expect(found).toMatchObject([{ section: 'recorded', row: { payment_kind: 'renewal', reference_last4: reference.slice(-4), live_record: { record_id: recordId } } }]);
    // The correction: its kind and its lapse come from the record (the check that passes names no lapse); the claim waits again.
    const corrected = await W.bankDate(fo, w, reference, W.DEATH);
    expect(corrected.statusCode, corrected.body).toBe(201);
    expect(corrected.json()).toMatchObject({ superseded_record_id: recordId });
    expect(await W.gateReason(da, w)).toBe('bank_date_recorded');
    expect((await W.recordCheck(da, w)).lapse_outcome).not.toBe('not_lapsed'); // on the day of death: it counts as after
  });

  it.each([
    ['a payer, helped', PAYER, 100, 'not_lapsed', 'bank'],
    ['a payer, money ON the day of death', PAYER, 0, 'lapsed_within_90_days', 'recorded'],
    ['a payer, money after the death', PAYER, -1, 'lapsed_within_90_days', 'recorded'],
    ['a Submit-joiner, helped', FREE, 120, 'not_lapsed', 'bank'],
    ['a Submit-joiner, money ON the day of death', FREE, 0, 'lapsed_over_90_days', 'recorded'],
    ['a Submit-joiner, the paid time ran out before the death', FREE, 250, 'lapsed_within_90_days', 'bank'],
  ] as const)('⭐ AC4 (F6) — %s: the new check clears the wait whatever it answers', async (_n, dates, bankDaysBefore, outcome, source) => {
    const reference = digits();
    const { w, da, fo } = await held(dates, [reference]);
    expect((await W.bankDate(fo, w, reference, W.before(bankDaysBefore))).statusCode).toBe(201);
    expect(await W.gateReason(da, w)).toBe('bank_date_recorded');
    expect(await W.recordCheck(da, w)).toMatchObject({ lapse_outcome: outcome });
    expect(await W.preview(da, w)).toMatchObject({ lapse_date_source: source, lapse_outcome: outcome, gate: { reason: outcome === 'not_lapsed' ? null : 'lapsed_before_death' } });
  });

  it('⭐ AC4 — the certificate is corrected after the record: earlier (before the lapse), a little earlier, later — a new check clears the wait each time', async () => {
    const reference = digits();
    const { w, da, fo } = await held(PAYER, [reference]);
    expect((await W.bankDate(fo, w, reference, W.before(100))).statusCode).toBe(201);
    for (const [date, expected] of [
      [W.before(PAYER.lapse + 10), { lapse_outcome: 'not_lapsed', lapse_date_source: 'recorded' }], // the lapse no longer applies: the record changes nothing, and is still named
      [W.before(5), { lapse_outcome: 'not_lapsed', lapse_date_source: 'bank' }],
      [cycleCalendar.addCalendarDays(W.DEATH, 1), { lapse_outcome: 'not_lapsed', lapse_date_source: 'bank' }],
    ] as const) {
      await correctCertificate(w, date);
      expect(await W.gateReason(da, w), date).toBe('stale');
      await W.recordCheck(da, w);
      const p = await W.preview(da, w);
      expect(p, date).toMatchObject({ ...expected, date_of_death: date });
      expect(p.gate.reason, date).toBeNull();
    }
  });

  it('⭐ AC8 — the bank date, the whole number and the note are in ⛔ claim event, ⛔ audit line, ⛔ log line; the member event is the one place the number is', async () => {
    const { w, da, fo } = await held(PAYER, []);
    logs.length = 0;
    const reference = digits();
    const day = W.before(100);
    expect((await W.enter(da, w, reference)).statusCode).toBe(201);
    expect(errCode(await W.bankDate(fo, w, digits(), day))).toBe('fee_bank_date.reference_mismatch');
    expect((await W.bankDate(fo, w, reference, day)).statusCode).toBe(201);
    await W.recordCheck(da, w);
    const claimEvents = (await h.td.pool.query<{ p: string }>('SELECT payload::text AS p FROM events_log WHERE stream_id = $1', [w.claimCaseId])).rows.map((r) => r.p).join('\n');
    const audits = JSON.stringify(h.td.auditSink.events.filter((e) => JSON.stringify(e).includes(w.claimCaseId)));
    const stored = (await h.td.pool.query<{ r: string }>('SELECT row_to_json(d)::text AS r FROM claim_fee_bank_dates d WHERE claim_case_id = $1', [w.claimCaseId])).rows.map((r) => r.r).join('\n');
    for (const [where, text, secrets] of [
      ['claim events', claimEvents, [reference, day, W.DEATH, W.before(PAYER.lapse), BANK_NOTE]],
      ['audit lines', audits, [reference, day, W.DEATH, W.before(PAYER.lapse), BANK_NOTE]],
      ['log lines', logs.join('\n'), [reference, day, W.DEATH, W.before(PAYER.lapse), BANK_NOTE]],
      ['the stored record', stored, [reference, BANK_NOTE]],
    ] as const) {
      expect(text.length, where).toBeGreaterThan(50);
      for (const secret of secrets) expect(text, `${secret} in ${where}`).not.toContain(secret);
    }
    expect(stored).toContain(day); // the control: the date IS stored, in its one place
    expect((await W.paidEvents(w)).at(-1)!.payload.utr).toBe(reference);
  });
});
