// When may members be told of a poll? — Story 7.29 (AC 5). Pure.

import { describe, expect, it } from 'vitest';

import { isNoticeDue } from '../../src/surveys/index.js';

const NOW = new Date('2027-01-10T10:00:00Z');
const at = (ms: number) => new Date(NOW.getTime() + ms);
type Row = Parameters<typeof isNoticeDue>[0];
const open: Row = { status: 'published', submittedAt: null, validFrom: at(-1000), validUntil: at(1000), approvedByDisplay: 'Trustee', audienceScope: 'members-all' };

describe('isNoticeDue', () => {
  it.each<[string, Partial<Row>, boolean]>([
    ['open, approved, for all members', {}, true],
    ['exactly at the opening', { validFrom: NOW }, true],
    ['a moment before the opening', { validFrom: at(1) }, false],
    ['exactly at the end', { validUntil: NOW }, false],
    ['a moment before the end', { validUntil: at(1) }, true],
    ['a draft', { status: 'draft' }, false],
    ['one that waits', { status: 'draft', submittedAt: at(-5) }, false],
    ['stopped', { status: 'closed' }, false],
    ['published before a trustee had to approve', { approvedByDisplay: null }, false],
    ['for one state only', { audienceScope: 'state' }, false],
  ])('%s', (_name, over, due) => {
    expect(isNoticeDue({ ...open, ...over }, NOW)).toBe(due);
  });
});
