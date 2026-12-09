// A field worker's OWN VISIT PLAN — the list cursor (Story 13.3c; QC2 (c) as amended at v1.2).
//
// The cursor CARRIES the last row's `(planned_on, visit_id)` — the `encodeAppealEligibleCursor` shape (read.ts), ⛔ 13.3b's id-only
// `member-attribution/cursor.ts` (whose timestamp would have leaked a code-entry time; here both values are the worker's own data, so
// nothing is disclosed). Because the cursor holds its own anchor, a page-1 visit that is changed, completed or cancelled before "Show
// more" never invalidates it (no anchor lookup). The codec is the worker-list one (`decodeFieldWorkerCursor` — strict, in JS, before
// any SQL): `c` = `YYYY-MM-DD 00:00:00+00`, `w` = the visit id. A malformed cursor throws `FieldWorkerCursorInvalidError` → the
// EXISTING 400 `field_worker.cursor_invalid`.

import { FieldWorkerCursorInvalidError } from './errors.js';
import { decodeFieldWorkerCursor, encodeFieldWorkerCursor } from './read.js';
import { fieldWorkerId as asFieldWorkerId, type FieldWorkerVisitId } from '../ids/index.js';

/** The keyset anchor of a visits page: the last row's date and id. */
export interface VisitPageCursor {
  readonly plannedOn: string;
  readonly visitId: FieldWorkerVisitId;
}

/** The opaque cursor for a page's last row. */
export function encodeVisitPageCursor(c: VisitPageCursor): string {
  // The codec's `w` is typed as a worker id; a visit id is the same lower-case UUID shape (re-branded on decode).
  return encodeFieldWorkerCursor({ createdAtExact: `${c.plannedOn} 00:00:00+00`, fieldWorkerId: asFieldWorkerId(c.visitId) });
}

/** @throws FieldWorkerCursorInvalidError */
export function decodeVisitPageCursor(s: unknown): VisitPageCursor {
  const c = decodeFieldWorkerCursor(s);
  if (!/^\d{4}-\d{2}-\d{2} 00:00:00\+00$/.test(c.createdAtExact)) throw new FieldWorkerCursorInvalidError('planned_on');
  return { plannedOn: c.createdAtExact.slice(0, 10), visitId: c.fieldWorkerId as unknown as FieldWorkerVisitId };
}
