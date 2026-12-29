// Story 6.39a, Task 2.2 (DL6), and Story 6.39d, Task 4.1 (DL4) — which fee date the membership check compares, and which bank-date record it considers.
// Pure; the live legs are in the API and domain integration specs (AC5).

import { describe, expect, it } from 'vitest';

import { chooseFeeDate, considerBankDate, renewalEntryAwaitingBankDate, type LiveFeeBankDate } from '../../src/claim/fee-bank-date-read.js';

const RECEIPT = '11111111-1111-4111-8111-111111111111';
const live = (over: Partial<LiveFeeBankDate> = {}): LiveFeeBankDate => ({
  recordId: '22222222-2222-4222-8222-222222222222' as never,
  feeReceiptId: RECEIPT as never,
  paymentKind: 'joining',
  graceExpiredEventId: null,
  bankCreditDate: '2026-03-05',
  reasonCode: 'recorded_late_by_member',
  decidedByActorId: 'actor-1',
  decidedByDisplay: 'Finance Officer',
  decidedAt: new Date('2026-04-01T10:00:00Z'),
  ...over,
});

describe('chooseFeeDate (DL6 — the EARLIER of the two dates; TL4)', () => {
  // 2026-03-10T06:00Z is the 10th in India.
  const recordedPaidAt = new Date('2026-03-10T06:00:00Z');

  it('with ⛔ considered record ⇒ the recorded date, `recorded`', () => {
    expect(chooseFeeDate(recordedPaidAt, null)).toEqual({ feeDate: '2026-03-10', source: 'recorded' });
  });

  it('a bank date STRICTLY earlier ⇒ the bank date, `bank`', () => {
    expect(chooseFeeDate(recordedPaidAt, { bankCreditDate: '2026-03-05' })).toEqual({ feeDate: '2026-03-05', source: 'bank' });
  });

  it('⭐ a bank date LATER than the recorded one ⇒ the recorded date is KEPT (`recorded`) — a later bank date never counts against a family', () => {
    expect(chooseFeeDate(recordedPaidAt, { bankCreditDate: '2026-03-12' })).toEqual({ feeDate: '2026-03-10', source: 'recorded' });
  });

  it('the SAME day ⇒ `recorded` (`bank` only when strictly earlier)', () => {
    expect(chooseFeeDate(recordedPaidAt, { bankCreditDate: '2026-03-10' })).toEqual({ feeDate: '2026-03-10', source: 'recorded' });
  });

  it('the recorded date is the INDIAN calendar date of the instant (18:30Z on the 9th is the 10th)', () => {
    expect(chooseFeeDate(new Date('2026-03-09T18:30:00Z'), { bankCreditDate: '2026-03-09' })).toEqual({ feeDate: '2026-03-09', source: 'bank' });
  });
});

describe('considerBankDate — which half uses the live record, and which id the check names (6.39a DL6, 6.39d DL4)', () => {
  const NOTHING = { token: null, joining: null, renewal: null };
  const OTHER = '33333333-3333-4333-8333-333333333333';

  it('⛔ live record ⇒ nothing', () => {
    expect(considerBankDate(null, RECEIPT)).toEqual(NOTHING);
    expect(considerBankDate(null, null)).toEqual(NOTHING);
  });

  it('a record naming the joining payment is considered by the fee half — ids compared lower-cased', () => {
    const r = live();
    expect(considerBankDate(r, RECEIPT.toUpperCase())).toEqual({ token: r, joining: r, renewal: null });
  });

  it('⛔ a JOINING record naming ANOTHER payment, or beside a member who joined by Submit, is ignored (fail closed — the gate then waits)', () => {
    expect(considerBankDate(live({ feeReceiptId: OTHER as never }), RECEIPT)).toEqual(NOTHING);
    expect(considerBankDate(live(), null)).toEqual(NOTHING);
  });

  it('⭐ a RENEWAL record is ALWAYS named, for a payer and a Submit-joiner, whatever payment it names — and only the lapse half uses it (F6)', () => {
    const r = live({ paymentKind: 'renewal', graceExpiredEventId: '44444444-4444-4444-8444-444444444444', feeReceiptId: OTHER as never });
    expect(considerBankDate(r, RECEIPT)).toEqual({ token: r, joining: null, renewal: r });
    expect(considerBankDate(r, null)).toEqual({ token: r, joining: null, renewal: r });
    // Even one naming the joining payment (it cannot be written so) never reaches the fee half.
    expect(considerBankDate({ ...r, feeReceiptId: RECEIPT as never }, RECEIPT).joining).toBeNull();
  });
});

describe('renewalEntryAwaitingBankDate (`-720` — a fee entered after the lapse that no recorded bank date has looked at)', () => {
  const LAPSE_EVENT = 'abcdef44-4444-4444-8444-44444444444f';
  const entry = { paidAt: new Date('2026-04-01T10:00:00Z') };
  const renewal = (over: Partial<LiveFeeBankDate> = {}) => live({ paymentKind: 'renewal', graceExpiredEventId: LAPSE_EVENT, ...over });

  it('nothing entered ⇒ nothing waits', () => {
    expect(renewalEntryAwaitingBankDate(undefined, null, LAPSE_EVENT)).toBeNull();
  });

  it('it waits with no record, a joining record, a record for ANOTHER lapse, or one made BEFORE the fee was entered', () => {
    for (const record of [
      null,
      live({ graceExpiredEventId: LAPSE_EVENT }), // only the kind differs
      renewal({ graceExpiredEventId: '55555555-5555-4555-8555-555555555555' }),
      renewal({ decidedAt: new Date(entry.paidAt.getTime() - 1) }),
    ]) {
      expect(renewalEntryAwaitingBankDate(entry, record, LAPSE_EVENT), JSON.stringify(record)).toBe(entry);
    }
  });

  it('a record for this lapse made at or after the entry has looked at it — ids compared lower-cased', () => {
    expect(renewalEntryAwaitingBankDate(entry, renewal({ decidedAt: entry.paidAt }), LAPSE_EVENT.toUpperCase())).toBeNull();
    expect(renewalEntryAwaitingBankDate(entry, renewal({ decidedAt: new Date(entry.paidAt.getTime() + 1) }), LAPSE_EVENT)).toBeNull();
  });
});
