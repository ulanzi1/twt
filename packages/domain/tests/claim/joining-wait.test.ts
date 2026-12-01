// Story 6.39b, Task 2.1 / AC2 (DL5) — the joining-wait rule on calendar days.
//
// `2026-11-28-527` Q2 A (Trustee-ratified): *"Covered for a death from 16 March — 15 full days after the day of joining"*;
// *"A death on 15 March or before is within the wait."* (Submit on 1 March, a 15-day wait.) The day of death counts as after
// the wait's last day, as the fee rule counts the day of death as after the payment (`-473` Q1 B).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { compareDeathWithJoiningWait, firstCoveredDay, lastDayOfJoiningWait } from '../../src/claim/joining-wait.js';

describe('the joining wait (Story 6.39b DL5)', () => {
  it("⭐ `-527` Q2 A's own example — joined 1 March, a 15-day wait: 15 March is within, 16 March is covered", () => {
    expect(lastDayOfJoiningWait('2026-03-01', 15)).toBe('2026-03-15');
    expect(firstCoveredDay('2026-03-01', 15)).toBe('2026-03-16');
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2026-03-15')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2026-03-16')).toBe('wait_completed');
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2026-03-10')).toBe('within_wait'); // the note's 10 March example
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2026-03-01')).toBe('within_wait'); // the day of joining itself
  });

  it('a death BEFORE the joining day is within the wait (the fee half answers first — N5 — but this half agrees)', () => {
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2026-02-28')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2020-01-01')).toBe('within_wait');
  });

  it('long after the wait is covered', () => {
    expect(compareDeathWithJoiningWait('2026-03-01', 15, '2027-06-30')).toBe('wait_completed');
  });

  it('a month end: joined 20 January, 15 days ⇒ last day 3 February, covered from 4 February', () => {
    expect(lastDayOfJoiningWait('2026-01-20', 15)).toBe('2026-02-03');
    expect(firstCoveredDay('2026-01-20', 15)).toBe('2026-02-04');
    expect(compareDeathWithJoiningWait('2026-01-20', 15, '2026-02-03')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2026-01-20', 15, '2026-02-04')).toBe('wait_completed');
  });

  it('a leap year: joined 20 February 2028, 15 days ⇒ covered from 6 March (29 February counts)', () => {
    expect(lastDayOfJoiningWait('2028-02-20', 15)).toBe('2028-03-05');
    expect(firstCoveredDay('2028-02-20', 15)).toBe('2028-03-06');
    expect(compareDeathWithJoiningWait('2028-02-20', 15, '2028-03-05')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2028-02-20', 15, '2028-03-06')).toBe('wait_completed');
    // A non-leap year for contrast: the same day in 2026 is covered from 7 March.
    expect(firstCoveredDay('2026-02-20', 15)).toBe('2026-03-07');
  });

  it('a year turn: joined 25 December, 15 days ⇒ last day 8 January, covered from 9 January', () => {
    expect(lastDayOfJoiningWait('2026-12-25', 15)).toBe('2027-01-08');
    expect(firstCoveredDay('2026-12-25', 15)).toBe('2027-01-09');
    expect(compareDeathWithJoiningWait('2026-12-25', 15, '2027-01-08')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2026-12-25', 15, '2027-01-09')).toBe('wait_completed');
  });

  it('length 1: only the day of joining is within', () => {
    expect(lastDayOfJoiningWait('2026-03-01', 1)).toBe('2026-03-01');
    expect(compareDeathWithJoiningWait('2026-03-01', 1, '2026-03-01')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2026-03-01', 1, '2026-03-02')).toBe('wait_completed');
  });

  it('length 30 (the dev seed): joined 1 March ⇒ last day 30 March, covered from 31 March', () => {
    expect(lastDayOfJoiningWait('2026-03-01', 30)).toBe('2026-03-30');
    expect(compareDeathWithJoiningWait('2026-03-01', 30, '2026-03-30')).toBe('within_wait');
    expect(compareDeathWithJoiningWait('2026-03-01', 30, '2026-03-31')).toBe('wait_completed');
  });

  it('⛔ a malformed or unreal date throws — the joining day and the death date alike', () => {
    for (const bad of ['2026-02-30', '2026-3-1', '01-03-2026', '', 'yesterday']) {
      expect(() => compareDeathWithJoiningWait(bad, 15, '2026-03-16'), `joining ${bad}`).toThrow();
      expect(() => compareDeathWithJoiningWait('2026-03-01', 15, bad), `death ${bad}`).toThrow();
      expect(() => firstCoveredDay(bad, 15), `first ${bad}`).toThrow();
      expect(() => lastDayOfJoiningWait(bad, 15), `last ${bad}`).toThrow();
    }
  });

  it('⛔ a length that is not a positive whole number throws (`addCalendarDays` itself accepts 0 and negatives)', () => {
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => compareDeathWithJoiningWait('2026-03-01', bad, '2026-03-16'), String(bad)).toThrow();
      expect(() => firstCoveredDay('2026-03-01', bad), String(bad)).toThrow();
      expect(() => lastDayOfJoiningWait('2026-03-01', bad), String(bad)).toThrow();
    }
  });

  it('⭐ the file imports ONLY `holiday-resolver` (a leaf the handler, the tests and any graph can reach — TR6)', () => {
    const text = readFileSync(fileURLToPath(new URL('../../src/claim/joining-wait.ts', import.meta.url)), 'utf-8');
    const imports = [...text.matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    expect(imports).toEqual(['../cycle-calendar/holiday-resolver.js']);
    expect(/\bimport\s*\(/.test(text), 'a dynamic import').toBe(false);
    expect(/\brequire\s*\(/.test(text), 'a require').toBe(false);
  });
});
