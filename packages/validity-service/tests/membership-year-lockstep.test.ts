// Story 3.19 (Task 1.5; AC3) — the domain's `addMembershipYears` (the membership year's anniversaries) MUST equal this package's
// `addCalendarYears` on every input: the domain cannot import `@twt/validity-service`, so it keeps its own copy and THIS test (here,
// where both are importable) pins the two together. Plus a `TZ=America/New_York` leg: a local-time (`setFullYear` / `setDate`)
// mutant passes under UTC and fails only here, and only on a 29 Feb input.

import { member } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { addCalendarYears } from '../src/calendar.js';

const INPUTS = [
  '2024-02-29T00:00:00.000Z', // a 29 Feb anchor
  '2024-02-29T23:30:00.000Z', // 29 Feb, late UTC (1 Mar in IST and later zones)
  '2028-02-29T04:15:00.000Z',
  '2025-12-31T23:59:59.999Z', // 31 Dec, the last ms
  '2025-03-09T18:30:00.000Z', // IST midnight (10 Mar 00:00 +05:30)
  '2026-01-01T00:00:00.000Z',
  '2026-02-28T12:00:00.000Z',
  '2026-03-08T07:00:00.000Z', // US DST change day — local arithmetic drifts an hour
];

function lockstep(): void {
  for (const iso of INPUTS) {
    const d = new Date(iso);
    for (let k = 1; k <= 5; k += 1) {
      expect(member.addMembershipYears(d, k).toISOString(), `${iso} + ${k}`).toBe(addCalendarYears(d, k).toISOString());
    }
  }
}

describe('addMembershipYears ≡ addCalendarYears (AC3)', () => {
  it('equal on every input, k = 1…5', () => {
    lockstep();
  });

  it('under TZ=America/New_York: still equal, and still UTC (no local-time arithmetic)', () => {
    const was = process.env['TZ'];
    try {
      process.env['TZ'] = 'America/New_York';
      lockstep();
      expect(member.addMembershipYears(new Date('2024-02-29T23:30:00.000Z'), 1).toISOString()).toBe('2025-02-28T23:30:00.000Z');
      expect(member.addUtcDays(new Date('2026-03-07T12:00:00.000Z'), 1).toISOString()).toBe('2026-03-08T12:00:00.000Z');
    } finally {
      if (was === undefined) delete process.env['TZ'];
      else process.env['TZ'] = was;
    }
  });
});
