// "Does an allowed appeal wait for a new number?" — Story 13.3e (I5; the Panel's `2026-12-09-571` item 2; `2026-12-09-572` QE1 A, QE7 A).
//
// An appeal allowed while the worker's number belonged to a member is RECORDED as allowed (`field_worker_ending_appeal.allowed` with
// `undone_event_id: null`) and the worker STAYS ended on the SAME ending. It is never stored as a flag: it is DERIVED, by ONE predicate,
// wherever it is asked — the appeal reads (`awaits_new_number` on every appeal DTO, `ending-appeal-read.ts`), the new-number route's
// pre-read (`getAppealAwaitingNewNumber`, same file) and the restore command's re-check under the worker's row lock
// (`appealAwaitingNewNumberLocked`, below — `commands.ts`). ⭐ Every one of them builds its SQL from `awaitsNewNumberPredicate`: a change
// here changes all three (AC3's pin).
//
// The predicate: the appeal is `allowed` AND the worker is `terminated` AND the worker's `state_event_version` is the appeal's
// `ending_event_version` (the ending the appeal was about is STILL the current one — no undo, no restore, no new ending since). ⚠ TR17: the
// appeal table has its OWN `state_event_version` — the comparison is with `ending_event_version`, never that one; and the two tables are
// joined explicitly by the caller (⛔ a correlated subquery with a same-named outer column — the Epic 6 Drizzle trap). Before 13.3e every
// allowed appeal restored its worker in the same transaction (13.1f AD9), so no stored appeal matches unless 13.3e's decide wrote it.
// Imports NOTHING from `commands.ts` or `ending-appeal-read.ts` (both import this module).

import type pg from 'pg';

import type { FieldWorkerEndingAppealId, FieldWorkerId, PariwarId } from '../ids/index.js';

/**
 * I5 — the ONE predicate, as SQL text over the two tables' names (or aliases) in the caller's FROM clause. The caller joins them on
 * `(pariwar_id, field_worker_id)`. Plain identifiers only (the callers pass constants).
 */
export function awaitsNewNumberPredicate(appeal: string, worker: string): string {
  return `(${appeal}.state = 'allowed' AND ${worker}.current_state = 'terminated' AND ${worker}.state_event_version = ${appeal}.ending_event_version)`;
}

/**
 * The restore command's re-check, on the client that holds the worker's row lock: the id of the worker's allowed appeal that waits for a new
 * number, or null. At most one can match — an appeal is about ONE ending, and one appeal per ending counts an allowed one (I7). The appeal row
 * is FINAL (0207 (f) freezes it), so it needs no lock of its own.
 */
export async function appealAwaitingNewNumberLocked(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  fieldWorkerId: FieldWorkerId,
): Promise<FieldWorkerEndingAppealId | null> {
  const r = await client.query<{ appeal_id: string }>(
    `SELECT field_worker_ending_appeals.appeal_id FROM field_worker_ending_appeals
       JOIN field_workers ON field_workers.pariwar_id = field_worker_ending_appeals.pariwar_id
                         AND field_workers.field_worker_id = field_worker_ending_appeals.field_worker_id
      WHERE field_worker_ending_appeals.pariwar_id = $1 AND field_worker_ending_appeals.field_worker_id = $2
        AND ${awaitsNewNumberPredicate('field_worker_ending_appeals', 'field_workers')}
      LIMIT 1`,
    [pariwarId, fieldWorkerId],
  );
  return (r.rows[0]?.appeal_id as FieldWorkerEndingAppealId | undefined) ?? null;
}
