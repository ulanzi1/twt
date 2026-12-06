// Story 12.6 (`2026-12-04-552` QE4; AC4; 12.1 RVD5's archive leg) — `classifyArchiveOutcome`. DB-free.
//
// "Already archived" is the ONLY skip (story TR7): every non-archived state may legally archive, so an illegal transition
// means the locked row is already `archived`. A reason the DB refuses is a BUG in production (time only moves forward,
// `valid_until` is immutable, places never rise) — counted `failed`, never swallowed.

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  PENDING_SEND_STATUSES,
  PENDING_SEND_STATUS_SQL_LIST,
  classifyArchiveOutcome,
} from '../../src/marketplace/archive-sweep.js';
import {
  ModuleArchiveReasonNotSatisfiedError,
  ModuleIllegalTransitionError,
  ModuleOutsideWindowError,
  ModuleStreamConcurrencyError,
} from '../../src/marketplace/errors.js';
import { LEAD_HANDOFF_STATUSES } from '../../src/schema/marketplace_lead_handoffs.js';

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

// QE11 (B): what makes a send PENDING is decided in ONE place (12.6 review R12.6-8) — `PENDING_SEND_STATUSES`, read by the scan
// (pinned below) and by the job's recheck under the module lock (`apps/jobs`; pinned in that package's test).
describe('PENDING_SEND_STATUSES (QE11 B)', () => {
  /** Source text with its comments removed — a pin must not be satisfied (or tripped) by a comment that quotes the code. */
  const code = (file: string): string =>
    readFileSync(new URL(file, import.meta.url), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '$1'); // whole-line AND trailing comments; `https://…` has no whitespace before `//`

  it('is the two statuses a send can still be stopped in; the SQL list is built from it', () => {
    expect([...PENDING_SEND_STATUSES]).toEqual(['due', 'attempting']);
    expect(PENDING_SEND_STATUS_SQL_LIST).toBe("'due', 'attempting'");
  });

  // `failed_delivery` is "settled" because `-552` item 4 reads it as "finally failed"; staff `requeueLeadHandoff` CAN re-drive it
  // to `due` (no production caller yet — carried to K-3, review R12.6-11). A NEW status lands here as a failure, to be decided.
  it('every OTHER handoff status is a settled one — a NEW status must be decided pending-or-settled here', () => {
    const pending: readonly string[] = PENDING_SEND_STATUSES;
    expect(LEAD_HANDOFF_STATUSES.filter((s) => !pending.includes(s)).sort()).toEqual(['cancelled', 'delivered', 'failed_delivery']);
  });

  it('the scan builds its pending filter FROM the constant, not from a second literal', () => {
    const src = code('../../src/marketplace/archive-sweep.ts');
    expect(src).toContain('h.status IN (${PENDING_SEND_STATUS_SQL_LIST})');
    expect(src).not.toMatch(/\bIN\s*\(\s*'(?:due|attempting)'/i);
  });
});
