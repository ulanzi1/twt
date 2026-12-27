// Story 11b.24, code review 2026-12-27 (closes `11b.24-B1`) — the date a `datetime-local` field is opened with is LOCAL wall time.
//
// The old text was `toISOString().slice(0, 16)`: UTC. The field reads its text as local time, so in India the suggestion was
// 5 h 30 min early, and after the reset that follows a save a second emergency change in a row could be refused.
// ⚠ The zone is set here, before any `Date` is made: on a UTC machine (CI) local and UTC text are equal and the leg would prove nothing.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { localDatetimeInDays } from '../src/modules/pool-fixed-amount/local-datetime.js';

const before = process.env['TZ'];
beforeAll(() => {
  process.env['TZ'] = 'Asia/Kolkata';
});
afterAll(() => {
  if (before === undefined) delete process.env['TZ'];
  else process.env['TZ'] = before;
});

describe('localDatetimeInDays', () => {
  it('control — this process really is on India time', () => {
    expect(new Date('2026-12-26T19:13:00.000Z').getHours()).toBe(0);
  });

  it('⭐ the text is the LOCAL wall time, ⛔ not UTC — the case seen in the browser pass', () => {
    // 26 December 19:13 UTC is 27 December 00:43 in India. The old text said 2026-12-26T19:13.
    const now = new Date('2026-12-26T19:13:00.000Z');
    expect(localDatetimeInDays(0, now)).toBe('2026-12-27T00:43');
    expect(localDatetimeInDays(0, now)).not.toBe(now.toISOString().slice(0, 16));
  });

  it('⭐ read back the way the page reads it, the text is the same minute — never hours in the past', () => {
    const now = new Date('2026-12-26T19:13:42.000Z');
    const readBack = new Date(localDatetimeInDays(0, now)); // what `new Date(field.value)` gives
    expect(now.getTime() - readBack.getTime()).toBe(42_000); // only the seconds are dropped
  });

  it('adds whole days, across a month and a year end, and does not change the date it was given', () => {
    const now = new Date('2026-12-26T19:13:00.000Z');
    expect(localDatetimeInDays(91, now)).toBe('2027-03-28T00:43');
    expect(localDatetimeInDays(90, now)).toBe('2027-03-27T00:43');
    expect(now.toISOString()).toBe('2026-12-26T19:13:00.000Z');
  });
});
