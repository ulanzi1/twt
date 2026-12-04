// Story 12.6 (`2026-12-04-552` QE4; AC4; 12.1 RVD5's archive leg) — `classifyArchiveOutcome`. DB-free.
//
// "Already archived" is the ONLY skip (story TR7): every non-archived state may legally archive, so an illegal transition
// means the locked row is already `archived`. A reason the DB refuses is a BUG in production (time only moves forward,
// `valid_until` is immutable, places never rise) — counted `failed`, never swallowed.

import { describe, expect, it } from 'vitest';

import { classifyArchiveOutcome } from '../../src/marketplace/archive-sweep.js';
import {
  ModuleArchiveReasonNotSatisfiedError,
  ModuleIllegalTransitionError,
  ModuleOutsideWindowError,
  ModuleStreamConcurrencyError,
} from '../../src/marketplace/errors.js';

const ID = '6ba7b810-9dad-41d1-80b4-00c04fd430c8';
const NOW = new Date('2026-12-04T00:00:00Z');

describe('classifyArchiveOutcome', () => {
  it('already archived — a racing withdraw or an earlier tick (ModuleIllegalTransitionError) → skipped', () => {
    expect(classifyArchiveOutcome(new ModuleIllegalTransitionError(ID, 'archived', 'module.archived'))).toBe('skipped');
  });

  it.each([
    ['ModuleArchiveReasonNotSatisfiedError (a bug — ⛔ swallowed)', new ModuleArchiveReasonNotSatisfiedError(ID, 'valid_until_reached', 'x')],
    ['ModuleStreamConcurrencyError (a drifted module — RD1)', new ModuleStreamConcurrencyError(ID, 3)],
    // The activation sweep's second skip is ⛔ a skip here: archive has no window to close.
    ['ModuleOutsideWindowError', new ModuleOutsideWindowError(ID, 'activate', NOW, NOW, NOW)],
    ['a pg error', Object.assign(new Error('permission denied'), { code: '42501', severity: 'ERROR' })],
    ['a plain Error', new Error('boom')],
    ['a non-error', 'oops'],
  ])('%s → failed', (_l, err) => {
    expect(classifyArchiveOutcome(err)).toBe('failed');
  });
});
