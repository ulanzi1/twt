// A page's position in a claims list — the database's own timestamp text and an id, opaque to the caller. Story 6.39c wrote it for the trustees' lists;
// ⭐ Story 6.16a (Task 3.4) moved it here for its second user, the appeal lists. Checked before it reaches a cast, so a hand-made one is a 400 and never a 500.

import { type claim, cycleCalendar } from '@twt/domain';

import { BadRequestError } from '../../http-errors.js';

// The offset stops at ±15:59, the most the database takes.
const CURSOR_AT = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,6})?[+-](0\d|1[0-5])(:[0-5]\d)?$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const encodeListCursor = (c: claim.LapseListCursor | null): string | null =>
  c === null ? null : Buffer.from(`${c.at}|${c.id}`, 'utf-8').toString('base64url');

/** @throws BadRequestError with `invalidCode` for anything that is not a position this file wrote. */
export function decodeListCursor(raw: string | undefined, invalidCode: string): claim.LapseListCursor | null {
  if (raw === undefined) return null;
  const [at = '', id = '', ...rest] = Buffer.from(raw, 'base64url').toString('utf-8').split('|');
  // `Date.parse` rolls 30 February into March, and the database refuses it: the calendar day is checked on its own.
  const realDay = cycleCalendar.isRealCalendarDate(at.slice(0, 10)) && !at.startsWith('0000');
  if (rest.length > 0 || !CURSOR_AT.test(at) || !realDay || Number.isNaN(Date.parse(at.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'))) || !UUID.test(id)) {
    throw new BadRequestError('Not a position in this list', invalidCode);
  }
  return { at, id };
}
