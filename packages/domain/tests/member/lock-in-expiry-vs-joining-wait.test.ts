// Story 3.14 (AC13, Task 5.5) — the producer and the claim-side joining wait, pinned as they REALLY relate.
//
// The claim check is IST-day-granular: cover from 00:00 IST on the first covered day (`2026-11-28-527` Q2 A: *"Covered for a death
// from 16 March (Submit on 1 March…) — 15 full days after the day of joining"*); 6.39b TR5 forbids `Date#setDate` for its days.
// The producer is instant-exact (`lockInUnlockAt`). 6.39b G17 recorded the relation this file pins:
//   · a SUBMIT-joiner — `enterLockIn` appends `member.joining_submitted` and `member.lock_in_entered` in ONE transaction, so both
//     carry the same `now()`: the producer's expiry falls on the claim check's first covered day (IST) — the SAME date;
//   · a PAYER — the joining day is the receipt's `paidAt` (an EARLIER transaction) or a strictly earlier staff bank date
//     (`fee-bank-date-read.ts`): the producer's expiry date is the same or LATER — never earlier.
// ⛔ change to `claim/joining-wait.ts` (AC13); this file only reads it.

import { describe, expect, it } from 'vitest';

import { feeDateOf } from '../../src/claim/fee-death-date.js';
import { firstCoveredDay } from '../../src/claim/joining-wait.js';
import { lockInUnlockAt } from '../../src/member/lock-in.js';

const HOUR = 3_600_000;
/** The IST calendar date of an instant — the claim side's own reader (`feeDateOf` = `istDateOf`). */
const istDate = (d: Date): string => feeDateOf(d);

/** Every hour of 1–2 March 2026 (IST and UTC), plus the IST-midnight edges to the millisecond. */
function instants(): Date[] {
  const out: Date[] = [];
  for (let h = 0; h < 48; h += 1) out.push(new Date(Date.UTC(2026, 1, 28, 12) + h * HOUR)); // 28 Feb 17:30 IST … 2 Mar 16:30 IST
  out.push(new Date('2026-02-28T18:29:59.999Z'), new Date('2026-02-28T18:30:00.000Z')); // 23:59:59.999 / 00:00 IST, 1 March
  out.push(new Date('2026-12-31T18:29:59.999Z'), new Date('2026-12-31T18:30:00.000Z')); // the year edge in IST
  return out;
}

describe('Story 3.14 AC13 — the producer vs the claim-side joining wait (-527 Q2 A; 6.39b G17)', () => {
  it('the ruled example: Submit on 1 March, a 15-day wait ⇒ the claim covers from 16 March; the producer expires on 16 March (IST)', () => {
    const submittedAt = new Date('2026-03-01T04:30:00.000Z'); // 10:00 IST, 1 March
    expect(firstCoveredDay(istDate(submittedAt), 15)).toBe('2026-03-16');
    expect(istDate(lockInUnlockAt(submittedAt, 15))).toBe('2026-03-16');
  });

  for (const days of [1, 15, 30, 90]) {
    it(`a Submit-joiner (one transaction ⇒ one instant), ${days} days: the producer's IST expiry date IS the first covered day, at every hour and edge`, () => {
      for (const at of instants()) {
        expect(istDate(lockInUnlockAt(at, days)), at.toISOString()).toBe(firstCoveredDay(istDate(at), days));
      }
    });
  }

  it("a payer: the receipt's `paidAt` precedes the lock-in marker (an earlier transaction) ⇒ the producer's date is the same or LATER, never earlier", () => {
    for (const marker of instants()) {
      for (const lagMs of [1, 5 * 60_000, 6 * HOUR, 30 * HOUR]) {
        const paidAt = new Date(marker.getTime() - lagMs);
        const claim = firstCoveredDay(istDate(paidAt), 15);
        const producer = istDate(lockInUnlockAt(marker, 15));
        expect(producer >= claim, `${paidAt.toISOString()} → ${marker.toISOString()}`).toBe(true);
      }
    }
    // …and it IS later when the payment and the marker fall either side of IST midnight.
    const paidAt = new Date('2026-02-28T18:29:59.000Z'); // 23:59:59 IST, 28 Feb
    const marker = new Date('2026-02-28T18:30:01.000Z'); // 00:00:01 IST, 1 March
    expect(firstCoveredDay(istDate(paidAt), 15)).toBe('2026-03-15');
    expect(istDate(lockInUnlockAt(marker, 15))).toBe('2026-03-16');
  });

  it('a payer with a staff bank date STRICTLY earlier than the receipt ⇒ the producer is later still', () => {
    const bankDay = '2026-02-26'; // the claim side's joining day (a calendar date, ⛔ an instant)
    const marker = new Date('2026-03-01T04:30:00.000Z');
    expect(firstCoveredDay(bankDay, 15)).toBe('2026-03-13');
    expect(istDate(lockInUnlockAt(marker, 15)) > firstCoveredDay(bankDay, 15)).toBe(true);
  });
});
