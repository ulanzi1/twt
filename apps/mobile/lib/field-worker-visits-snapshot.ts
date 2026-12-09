// The field worker's OFFLINE copy of their visit plan — Story 13.3c (Task 6.2 / 6.4; AC10; C6; parent QE8 (A)).
//
// The worker's OWN plan, closed fields only (a date, a kind, two counts, a status — ⛔ a place, a name, anything about another person).
// It is the ONLY offline copy of the visits list: every worker query runs with `gcTime: 0`, so the shared (plaintext) persister never
// holds it. The home's `nextVisits` live in the HOME snapshot (`field-worker-snapshot.ts`), which this module's validators serve too.
//
// The rules (the 13.3b people copy's shape, `field-worker-people-snapshot.ts`, ⛔ its IST-day name rule — nothing here is a name):
//   · ONE key per worker, `field-worker-visits:<fieldWorkerId>`; the value `{ writtenAt, items }` — PAGE 1 of the `upcoming` view only (no
//     cursor: offline shows no "Show more"), each visit COPIED FIELD BY FIELD (QC2 (h)'s six keys; extra keys dropped);
//   · WRITTEN only on a SUCCESSFUL page-1 fetch of `upcoming`; 24 h TTL with the negative-age guard (a `writtenAt` in the future is
//     expired); malformed (incl. `JSON.parse('null')`) ⇒ cleared, ⛔ a crash; every storage call in try/catch;
//   · its OWN sweep (⚠ there is no shared one — the people copy's sweep only reaches its own prefix): `purgeStaleFieldWorkerVisitsSnapshots`
//     at the provider's launch and foreground sweeps and the home mount, `clearAllFieldWorkerVisitsSnapshots` at a launch with no session
//     and in `forgetWorker`'s null branch, `clearOtherFieldWorkerVisitsSnapshots` at a sign-in, `clearFieldWorkerVisitsSnapshot` in
//     `forgetWorker`'s id branch (sign-out, a refused refresh, the neutral refusal, a lost session, a worker change).

import type { FieldWorkerNextVisitItem, FieldWorkerVisitItem } from '@twt/api-client'

import type { SyncStorage } from './field-worker-snapshot'
import type { KeyedStorage } from './field-worker-people-snapshot'
import { mmkvStorage } from './mmkv'

export const FIELD_WORKER_VISITS_SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000

const KEY_PREFIX = 'field-worker-visits:'
const keyOf = (fieldWorkerId: string): string => `${KEY_PREFIX}${fieldWorkerId}`

/** The home's `nextVisits` is at most this long (the contract's `.max(3)`; pinned against it in `field-worker-visits-lib.test.ts`). The ONE copy: the saved copy's reader and writer and the form's `withVisit` all use it. */
export const NEXT_VISITS_MAX = 3

/** The four kinds (QC2 (a)) — ⚠ LOCKSTEP with the contract's `FIELD_WORKER_VISIT_KINDS` (pinned by `field-worker-visits-snapshot.test.ts`). */
export const VISIT_KINDS = ['school_visit', 'teacher_meetup', 'union_hall', 'other'] as const
const KINDS = new Set<string>(VISIT_KINDS)
const STATUSES = new Set(['planned', 'done', 'cancelled'])
const DAY = /^\d{4}-\d{2}-\d{2}$/
const isPeople = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 999

/** The home's next visit copied field by field (its four keys); anything off-shape ⇒ `null`. */
export function nextVisitOf(v: unknown): FieldWorkerNextVisitItem | null {
  if (typeof v !== 'object' || v === null) return null
  const r = v as Record<string, unknown>
  if (typeof r.visitId !== 'string' || typeof r.plannedOn !== 'string' || !DAY.test(r.plannedOn)) return null
  if (typeof r.kind !== 'string' || !KINDS.has(r.kind) || !isPeople(r.expectedPeople)) return null
  return { visitId: r.visitId, plannedOn: r.plannedOn, kind: r.kind as FieldWorkerNextVisitItem['kind'], expectedPeople: r.expectedPeople }
}

/** One visit copied field by field (QC2 (h)'s six keys); anything off-shape ⇒ `null` (the whole copy is then malformed). */
export function visitItemOf(v: unknown): FieldWorkerVisitItem | null {
  const base = nextVisitOf(v)
  if (base === null) return null
  const r = v as Record<string, unknown>
  if (typeof r.status !== 'string' || !STATUSES.has(r.status)) return null
  if (r.metPeople !== null && !isPeople(r.metPeople)) return null
  if ((r.status === 'done') !== (r.metPeople !== null)) return null
  return { ...base, status: r.status as FieldWorkerVisitItem['status'], metPeople: r.metPeople as number | null }
}

export interface FieldWorkerVisitsSnapshot {
  readonly writtenAt: string
  readonly items: readonly FieldWorkerVisitItem[]
}

/** Save page 1 of `upcoming` (call ONLY with a successful page-1 answer of that view). */
export function writeFieldWorkerVisitsSnapshot(
  fieldWorkerId: string,
  items: readonly FieldWorkerVisitItem[],
  now: Date = new Date(),
  storage: SyncStorage = mmkvStorage,
): void {
  try {
    const copied = items.map(visitItemOf).filter((v): v is FieldWorkerVisitItem => v !== null)
    storage.setItem(keyOf(fieldWorkerId), JSON.stringify({ writtenAt: now.toISOString(), items: copied }))
  } catch {
    // A failed write leaves the previous copy (or none) — the live list is on screen.
  }
}

export function clearFieldWorkerVisitsSnapshot(fieldWorkerId: string, storage: SyncStorage = mmkvStorage): void {
  try {
    storage.removeItem(keyOf(fieldWorkerId))
  } catch {
    // Nothing to do — the TTL still bounds it.
  }
}

/** The copy's visits and stamp, or `null` when it is unparseable, off-shape, holds a malformed visit, or is the TTL old or more (`future` decides whether a future `writtenAt` is refused too). */
function usableCopy(raw: string, nowMs: number, future: boolean): { items: FieldWorkerVisitItem[]; writtenAt: string } | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) return null
  const s = parsed as { writtenAt?: unknown; items?: unknown }
  if (typeof s.writtenAt !== 'string' || !Array.isArray(s.items)) return null
  const ageMs = nowMs - Date.parse(s.writtenAt)
  if (Number.isNaN(ageMs) || ageMs >= FIELD_WORKER_VISITS_SNAPSHOT_TTL_MS || (future && ageMs < 0)) return null
  const items = s.items.map(visitItemOf)
  if (items.some((v) => v === null)) return null
  return { items: items as FieldWorkerVisitItem[], writtenAt: s.writtenAt }
}

/** The copy if FRESH (younger than 24 h, ⛔ from the future) and well-formed; else `null` (an expired or malformed one is removed). */
export function readFieldWorkerVisitsSnapshot(
  fieldWorkerId: string,
  nowMs: number = Date.now(),
  storage: SyncStorage = mmkvStorage,
): FieldWorkerVisitsSnapshot | null {
  let raw: string | null
  try {
    raw = storage.getItem(keyOf(fieldWorkerId))
  } catch {
    return null
  }
  if (raw === null) return null
  const ok = usableCopy(raw, nowMs, true)
  if (ok === null) {
    clearFieldWorkerVisitsSnapshot(fieldWorkerId, storage)
    return null
  }
  return { writtenAt: ok.writtenAt, items: ok.items }
}

/** The worker ids this phone holds a visits copy for (by key). A storage that cannot list keys, or one that throws, yields none. */
function heldWorkerIds(storage: KeyedStorage): string[] {
  try {
    return (storage.getAllKeys?.() ?? []).filter((k) => k.startsWith(KEY_PREFIX)).map((k) => k.slice(KEY_PREFIX.length))
  } catch {
    return []
  }
}

/**
 * The visits copy's OWN sweep (AC10) — every held copy that is unparseable, off-shape or past its TTL is removed. ⛔ A copy that merely
 * looks future-dated (a phone clock behind after a reboot — the people copy's rule): the READER refuses to show that one. `fieldWorkerId`
 * (when known) is checked even if the storage cannot list keys.
 */
export function purgeStaleFieldWorkerVisitsSnapshots(
  fieldWorkerId: string | null,
  nowMs: number = Date.now(),
  storage: KeyedStorage = mmkvStorage,
): void {
  const ids = new Set(heldWorkerIds(storage))
  if (fieldWorkerId !== null) ids.add(fieldWorkerId)
  for (const id of ids) {
    try {
      const raw = storage.getItem(keyOf(id))
      if (raw !== null && usableCopy(raw, nowMs, false) === null) clearFieldWorkerVisitsSnapshot(id, storage)
    } catch {
      // A storage that throws on read: the reader's own guards and the next sweep still apply.
    }
  }
}

/** Remove EVERY visits copy on this phone — a launch or a session end with no worker (no copy then has an owner). */
export function clearAllFieldWorkerVisitsSnapshots(storage: KeyedStorage = mmkvStorage): void {
  for (const id of heldWorkerIds(storage)) clearFieldWorkerVisitsSnapshot(id, storage)
}

/** Remove every visits copy EXCEPT `keepFieldWorkerId`'s — at a sign-in. */
export function clearOtherFieldWorkerVisitsSnapshots(keepFieldWorkerId: string, storage: KeyedStorage = mmkvStorage): void {
  for (const id of heldWorkerIds(storage)) if (id !== keepFieldWorkerId) clearFieldWorkerVisitsSnapshot(id, storage)
}
