// Story 14.1a (review) — the Panel's decision dates decide when it is in force, so a body instant is read STRICTLY: an offset-bearing
// ISO-8601 instant with a 4-digit year and a real calendar day, else `Invalid Date` (which the domain refuses as a 400). ⛔ A zoneless
// string read in the API server's zone, ⛔ a V8 roll-over (`2026-02-31` ⇒ 3 March), ⛔ a year-10000 the response cannot serialize.

import { describe, expect, it } from 'vitest';

import { instantOf } from '../../src/modules/disaster-window/handlers.js';

describe('instantOf', () => {
  it.each([
    ['2026-12-20T09:30:00Z', '2026-12-20T09:30:00.000Z'],
    ['2026-12-20T09:30Z', '2026-12-20T09:30:00.000Z'],
    ['2026-12-20T15:00:00+05:30', '2026-12-20T09:30:00.000Z'],
    ['2026-12-20T09:30:00.123Z', '2026-12-20T09:30:00.123Z'],
    ['2028-02-29T00:00:00Z', '2028-02-29T00:00:00.000Z'], // a real leap day
  ])('accepts %s', (v, iso) => {
    expect(instantOf(v).toISOString()).toBe(iso);
  });

  it.each([
    ['a zoneless string', '2026-12-20T00:00:00'],
    ['a date only', '2026-12-20'],
    ['a number-like string', '12'],
    ['a year-10000 string', '+010000-01-01T00:00:00Z'],
    ['a 3-digit year', '999-01-01T00:00:00Z'],
    ['a space instead of T', '2026-12-20 09:30:00Z'],
    ['an empty string', ''],
    ['a rolled-over February day', '2026-02-31T00:00:00Z'],
    ['a rolled-over 31st of April', '2026-04-31T00:00:00Z'],
    ['a non-leap Feb 29', '2027-02-29T00:00:00Z'],
    ['an impossible month', '2026-13-01T00:00:00Z'],
    ['an impossible hour', '2026-12-20T25:00:00Z'],
    ['hour 24 (the next day)', '2026-12-20T24:00:00Z'],
    ['hour 24 on a month end', '2026-02-28T24:00Z'],
  ])('refuses %s as an Invalid Date', (_name, v) => {
    expect(Number.isNaN(instantOf(v).getTime())).toBe(true);
  });
});
