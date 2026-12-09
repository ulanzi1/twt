// The visit form's pure rules — Story 13.3c (Task 6.3; AC8, AC9). The form itself is `app/(field-worker)/field-worker/visit.tsx`.
//
//   · `parseVisitParams` — the form's ROUTE PARAMS (strings): the mode, an existing visit's closed fields, and the opening screen's
//     offline flag. Missing or malformed ⇒ `null` (the form goes back by path).
//   · `visitFailure` — AC9's table: what a failed write means for the key, the lock and the line.
//   · `withVisit` — the home's `nextVisits` re-derived from a write's answer (the home's cache is UPDATED, ⛔ refetched — TR24). The
//     list it keeps is always a PREFIX of the worker's true next visits (review 2026-12-09, P1): short is accepted, wrong is not.

import { ApiError, type FieldWorkerHome, type FieldWorkerNextVisitItem, type FieldWorkerVisitItem } from '@twt/api-client'

import { NEXT_VISITS_MAX, VISIT_KINDS } from './field-worker-visits-snapshot'
import { CallTimeoutError } from './with-timeout'

export type VisitFormMode = 'plan' | 'change' | 'complete' | 'cancel'
const MODES = new Set<string>(['plan', 'change', 'complete', 'cancel'])
const KINDS = new Set<string>(VISIT_KINDS)
const DAY = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface VisitFormParams {
  readonly mode: VisitFormMode
  /** The visit an act is on (`null` for `plan`). */
  readonly visit: { readonly visitId: string; readonly plannedOn: string; readonly kind: FieldWorkerVisitItem['kind']; readonly expectedPeople: number } | null
  /** The opening screen's last read failed offline-class (AC9) — every write control is off. */
  readonly offline: boolean
}

type Raw = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? undefined : v)

export function parseVisitParams(raw: Raw): VisitFormParams | null {
  const mode = one(raw.mode)
  if (mode === undefined || !MODES.has(mode)) return null
  const offline = one(raw.offline) === '1'
  if (mode === 'plan') return { mode, visit: null, offline }
  const visitId = one(raw.visitId)
  const plannedOn = one(raw.plannedOn)
  const kind = one(raw.kind)
  const expected = one(raw.expectedPeople)
  if (visitId === undefined || !UUID.test(visitId)) return null
  if (plannedOn === undefined || !DAY.test(plannedOn)) return null
  if (kind === undefined || !KINDS.has(kind)) return null
  if (expected === undefined || !/^\d{1,3}$/.test(expected)) return null
  return {
    mode: mode as VisitFormMode,
    visit: { visitId, plannedOn, kind: kind as FieldWorkerVisitItem['kind'], expectedPeople: Number(expected) },
    offline,
  }
}

/** The line a failed write shows (`visit.*` copy), and whether it keeps the key and locks the form. */
export interface VisitFailure {
  readonly line: 'unknown' | 'busy' | 'closed' | 'not_found' | 'invalid' | 'limit' | 'error' | 'session'
  /** The SAME key is resent by "Try again" (the server replays a recorded answer — TR4, TR13). */
  readonly keepKey: boolean
  /** Inputs frozen and Back held until the outcome is known. */
  readonly lock: boolean
}

/**
 * AC9's table:
 *   `CallTimeoutError` / offline-class `TypeError` ⇒ UNKNOWN (key kept, LOCKED); 5xx, 429, 409 `idempotency_in_progress` ⇒ BUSY (key
 *   kept, not locked); 404 / 409 `visit_closed` / 422 ⇒ its line (key released); 400 ⇒ the generic line (released); 403 `not_active`
 *   / 401 ⇒ the session path (`workerCall` raised it — the guard leaves the screen; the lock is cleared). Any OTHER non-`ApiError` (an
 *   answer that did not parse) ⇒ unknown, key kept, ⛔ locked (a same-key retry replays the recorded answer; Back stays open).
 */
export function visitFailure(err: unknown): VisitFailure {
  if (err instanceof CallTimeoutError || err instanceof TypeError) return { line: 'unknown', keepKey: true, lock: true }
  if (!(err instanceof ApiError)) return { line: 'unknown', keepKey: true, lock: false }
  if (err.status === 401 || (err.status === 403 && err.code === 'field_worker.not_active')) return { line: 'session', keepKey: false, lock: false }
  if (err.status >= 500 || err.status === 429 || (err.status === 409 && err.code === 'field_worker.idempotency_in_progress')) {
    return { line: 'busy', keepKey: true, lock: false }
  }
  if (err.status === 404) return { line: 'not_found', keepKey: false, lock: false }
  if (err.status === 409 && err.code === 'field_worker.visit_closed') return { line: 'closed', keepKey: false, lock: false }
  if (err.status === 422) return { line: err.code === 'field_worker.visit_limit' ? 'limit' : 'invalid', keepKey: false, lock: false }
  return { line: 'error', keepKey: false, lock: false }
}

export { NEXT_VISITS_MAX }

/**
 * The home's cached `/me` answer plus ONE phone-only marker, `nextVisitsPartial` — set by `withVisit`, dropped by the next real `/me`
 * (a fresh object), and ⛔ never persisted (the snapshot writer picks its fields by name; a short list that carries it is not saved at
 * all, since it would read back as complete — `writeFieldWorkerSnapshot`).
 */
export type CachedHome = FieldWorkerHome & { nextVisitsPartial?: boolean }

/**
 * Whether `home.nextVisits` may be hiding LATER visits. A real `/me` answer with the full three may (the server stops at three); one
 * with fewer cannot. After `withVisit` the marker says so, because a list that shrank from three is short, ⛔ not complete. A missing
 * list (absent, or `null` — the server could not read it) is unknown, so it counts as partial.
 */
export function nextVisitsPartial(home: { nextVisits?: readonly unknown[] | null; nextVisitsPartial?: boolean } | null | undefined): boolean {
  if (home === null || home === undefined) return true
  if (home.nextVisitsPartial !== undefined) return home.nextVisitsPartial
  // `null` (the server could not read the list — decision `2026-12-09-567`) is as unknown as an absent list.
  return home.nextVisits === undefined || home.nextVisits === null || home.nextVisits.length >= NEXT_VISITS_MAX
}

type Sortable = { plannedOn: string; visitId: string }
const byDate = (a: Sortable, b: Sortable): number => (a.plannedOn === b.plannedOn ? (a.visitId < b.visitId ? -1 : a.visitId > b.visitId ? 1 : 0) : a.plannedOn < b.plannedOn ? -1 : 1)

/**
 * The home's next visits after a write answered `visit`: it leaves the list, and comes back in date order if still planned from today.
 *
 * ⭐ The list is a PREFIX of the worker's true next visits. When it is `partial` it does not show everything, and every visit it does not
 * show sorts AFTER its last item; so the written visit may enter only if it sorts at or before the OLD last item — anything later is left
 * out (a short list), ⛔ never shown ahead of a hidden sooner one. A list that is not partial is complete, and the visit may enter
 * anywhere. The answer says whether the result is still partial (it is once anything past the third was cut off).
 */
export function withVisit(
  next: readonly FieldWorkerNextVisitItem[],
  visit: FieldWorkerVisitItem,
  todayIst: string,
  partial: boolean = next.length >= NEXT_VISITS_MAX,
): { items: FieldWorkerNextVisitItem[]; partial: boolean } {
  const rest = next.filter((v) => v.visitId !== visit.visitId)
  const item: FieldWorkerNextVisitItem = { visitId: visit.visitId, plannedOn: visit.plannedOn, kind: visit.kind, expectedPeople: visit.expectedPeople }
  const oldLast = next.length === 0 ? undefined : [...next].sort(byDate)[next.length - 1]
  const entering = visit.status === 'planned' && visit.plannedOn >= todayIst
  const fits = !partial || (oldLast !== undefined && byDate(item, oldLast) <= 0)
  const sorted = (entering && fits ? [...rest, item] : rest).sort(byDate)
  return { items: sorted.slice(0, NEXT_VISITS_MAX), partial: partial || sorted.length > NEXT_VISITS_MAX }
}
