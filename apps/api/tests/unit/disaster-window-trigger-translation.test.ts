// Story 14.1a (AC3) — a 0240 trigger's FIXED message (SQLSTATE 23000) reaching the API becomes the SAME 4xx the domain pre-check gives,
// ⛔ a raw 23000 answered as a 500. The handler's translator matches those messages by REGEX, so a reworded trigger would silently turn
// a refusal into a 500 while every live-DB leg stayed green (the domain pre-check always answers first and never reaches the trigger).
// This test reads the messages FROM the migration, so the two cannot drift apart: an EMPTY match is a failure, ⛔ a pass.

import { readFileSync } from 'node:fs';

import { disasterWindow } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { translateDisasterWindowError } from '../../src/modules/disaster-window/handlers.js';

const MIGRATION = readFileSync(new URL('../../../../packages/domain/migrations/0240_disaster-decisions-and-two-account-end.sql', import.meta.url), 'utf8');
const MESSAGES = [...MIGRATION.matchAll(/RAISE EXCEPTION '([^']*)'/g)].map((m) => m[1] as string);

const thrownBy = (raw: unknown): unknown => {
  try {
    translateDisasterWindowError(raw);
  } catch (e) {
    return e;
  }
  throw new Error('translateDisasterWindowError returned');
};
const shape = (e: unknown) => {
  const x = e as { statusCode?: number; code?: string };
  return { statusCode: x.statusCode, code: x.code };
};

/** [a substring of the migration's message, the domain refusal the pre-check would have thrown for the same fault]. */
const MAPPED: readonly [string, () => Error][] = [
  ['pariwar_disaster_windows_decision_check: a window rests on a live', () => new disasterWindow.DisasterWindowDecisionNotLiveError(null)],
  ['the account that recorded or confirmed the decision cannot sign', () => new disasterWindow.DisasterWindowRecorderCannotSignError('x')],
  ['only a pariwar_admin account at this Pariwar', () => new disasterWindow.DisasterWindowSignerNotPariwarAdminError('x')],
  ['pariwar_disaster_decisions_guard: the recorder holds no trustee_panel', () => new disasterWindow.DisasterDecisionNotTrusteeError('x')],
  ['pariwar_disaster_decisions_guard: only a trustee_panel account', () => new disasterWindow.DisasterDecisionNotTrusteeError('x')],
];
/** Messages no domain path reaches (the set-once / born-pending / ordering guards): left raw ON PURPOSE, never swallowed into a 4xx. */
const UNMAPPED = ['is born pending', 'is born open', 'set once and never moved', 'pariwar_disaster_windows_end_check'];

describe('0240 trigger messages → the domain refusals (the translator)', () => {
  it('the migration still carries the messages (an empty read is a failure, ⛔ a pass)', () => {
    expect(MESSAGES.length).toBeGreaterThanOrEqual(10);
  });

  for (const [needle, makeDomainError] of MAPPED) {
    it(`"${needle}…" maps to the same 4xx as the pre-check, bare or under .cause`, () => {
      const found = MESSAGES.filter((m) => m.includes(needle));
      expect(found.length, `no 0240 message contains "${needle}"`).toBeGreaterThanOrEqual(1);
      const expected = shape(thrownBy(makeDomainError()));
      expect(expected.statusCode, 'the domain refusal is itself a 4xx').toBeGreaterThanOrEqual(400);
      expect(expected.statusCode).toBeLessThan(500);
      for (const message of found) {
        expect(shape(thrownBy({ code: '23000', message }))).toEqual(expected);
        expect(shape(thrownBy(Object.assign(new Error('wrapped'), { cause: { code: '23000', message } })))).toEqual(expected);
      }
    });
  }

  it('a 23000 that is not one of those messages — and a non-23000 error carrying the same words — is rethrown as it came', () => {
    for (const needle of UNMAPPED) {
      const found = MESSAGES.filter((m) => m.includes(needle));
      expect(found.length, `no 0240 message contains "${needle}"`).toBeGreaterThanOrEqual(1);
      const raw = { code: '23000', message: found[0] };
      expect(thrownBy(raw)).toBe(raw);
    }
    const notTrigger = { code: '23505', message: MAPPED[2]![0] };
    expect(thrownBy(notTrigger)).toBe(notTrigger);
  });
});
