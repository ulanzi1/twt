// The field worker's OFFLINE copy of their people page — Story 13.3b (Task 3.3; AC12; I11; TR2, TR9).
//
// ⚠ PLAINTEXT. MMKV here is UNENCRYPTED (`lib/mmkv.ts` — no key; the same instance as the query persister), so this holds members' NAMES
// in plaintext on the worker's phone for at most 24 hours (recorded as a roster Row 53 observation; Android backup unexamined). It is the
// ONLY offline copy of the list: every worker query runs with `gcTime: 0`, so the shared persister never holds a name (TR9).
//
// The rules:
//   · ONE key per worker, `field-worker-people:<fieldWorkerId>`; the value `{ writtenAt, items }` — PAGE 1 only (no cursor: offline shows
//     no "Show more"), each line COPIED FIELD BY FIELD (the strict line's six fields; extra keys dropped);
//   · WRITTEN only on a SUCCESSFUL page-1 fetch; 24 h TTL with the negative-age guard (a `writtenAt` in the future is expired); malformed
//     (incl. `JSON.parse('null')`) ⇒ cleared, ⛔ a crash; every storage call in try/catch;
//   · ⭐ I11 — offline never extends a window. A NAME renders only while the phone's IST day equals the IST day the copy was written
//     (`todayInIst`, the existing helper — a fixed +5:30, ⛔ `Intl`); otherwise the lines render WITHOUT names (the date and the steps). The
//     rule lives in the READER, so no caller can skip it, and the screen calls the reader at render time, so an open screen drops the names
//     at IST midnight. ⛔ A per-line "name until" date (TR2 — it would let the worker compute the day a person who has not pressed Submit
//     entered the code). The rule trusts the phone's clock: a skewed clock can show a name up to the skew past the server's midnight —
//     recorded, not fixed. A person erased after the copy was saved keeps their name offline until the end of that IST day at most
//     (`-564` "Not covered") — nothing pushes an erasure to the phone;
//   · cleared at every `forgetWorker` site (sign-out, a refusal, a lost session, a different worker), on its own expiry, on a 404
//     `field_worker.people_unavailable`, and whenever `/me` answers `counts: null` (the list is off).

import type { FieldWorkerPersonLine } from '@twt/api-client'

import type { SyncStorage } from './field-worker-snapshot'
import { mmkvStorage } from './mmkv'
import { todayInIst } from './peer-request'

export const FIELD_WORKER_PEOPLE_SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000

export interface FieldWorkerPeopleSnapshot {
  readonly writtenAt: string
  readonly items: readonly FieldWorkerPersonLine[]
}

const keyOf = (fieldWorkerId: string): string => `field-worker-people:${fieldWorkerId}`

/** The worker's people query key (`useInfiniteQuery`, `gcTime: 0`, `retry: false` at the call site). */
export const fieldWorkerPeopleQueryKey = (fieldWorkerId: string) => ['field-worker', fieldWorkerId, 'people'] as const

const FEES = new Set(['paid', 'not_paid', 'not_paid_optional'])
const DAY = /^\d{4}-\d{2}-\d{2}$/

/** One line copied field by field; anything off-shape ⇒ `null` (the whole copy is then malformed). */
function lineOf(v: unknown): FieldWorkerPersonLine | null {
  if (typeof v !== 'object' || v === null) return null
  const r = v as Record<string, unknown>
  if (typeof r.attributionId !== 'string') return null
  if (r.name !== null && typeof r.name !== 'string') return null
  if (r.joinedOn !== null && (typeof r.joinedOn !== 'string' || !DAY.test(r.joinedOn))) return null
  if (typeof r.identityChecked !== 'boolean' || typeof r.firstContribution !== 'boolean') return null
  if (typeof r.fee !== 'string' || !FEES.has(r.fee)) return null
  return {
    attributionId: r.attributionId,
    name: r.name as string | null,
    joinedOn: r.joinedOn as string | null,
    identityChecked: r.identityChecked,
    fee: r.fee as FieldWorkerPersonLine['fee'],
    firstContribution: r.firstContribution,
  }
}

/** Save page 1 (call ONLY with a successful page-1 answer). */
export function writeFieldWorkerPeopleSnapshot(
  fieldWorkerId: string,
  items: readonly FieldWorkerPersonLine[],
  now: Date = new Date(),
  storage: SyncStorage = mmkvStorage,
): void {
  try {
    const copied = items.map(lineOf).filter((l): l is FieldWorkerPersonLine => l !== null)
    storage.setItem(keyOf(fieldWorkerId), JSON.stringify({ writtenAt: now.toISOString(), items: copied }))
  } catch {
    // A failed write leaves the previous copy (or none) — the live list is on screen.
  }
}

export function clearFieldWorkerPeopleSnapshot(fieldWorkerId: string, storage: SyncStorage = mmkvStorage): void {
  try {
    storage.removeItem(keyOf(fieldWorkerId))
  } catch {
    // Nothing to do — the TTL still bounds it.
  }
}

/**
 * The copy if FRESH (younger than 24 h, ⛔ from the future) and well-formed, else `null` (an expired or malformed one is removed). ⭐ Names
 * are returned only when `now` is on the same IST day as `writtenAt`; otherwise every `name` is `null` (I11).
 */
export function readFieldWorkerPeopleSnapshot(
  fieldWorkerId: string,
  now: Date = new Date(),
  storage: SyncStorage = mmkvStorage,
): FieldWorkerPeopleSnapshot | null {
  let raw: string | null
  try {
    raw = storage.getItem(keyOf(fieldWorkerId))
  } catch {
    return null
  }
  if (raw === null) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    clearFieldWorkerPeopleSnapshot(fieldWorkerId, storage)
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) {
    clearFieldWorkerPeopleSnapshot(fieldWorkerId, storage)
    return null
  }
  const s = parsed as { writtenAt?: unknown; items?: unknown }
  if (typeof s.writtenAt !== 'string' || !Array.isArray(s.items)) {
    clearFieldWorkerPeopleSnapshot(fieldWorkerId, storage)
    return null
  }
  const written = Date.parse(s.writtenAt)
  const ageMs = now.getTime() - written
  if (Number.isNaN(ageMs) || ageMs < 0 || ageMs >= FIELD_WORKER_PEOPLE_SNAPSHOT_TTL_MS) {
    clearFieldWorkerPeopleSnapshot(fieldWorkerId, storage)
    return null
  }
  const items = s.items.map(lineOf)
  if (items.some((l) => l === null)) {
    clearFieldWorkerPeopleSnapshot(fieldWorkerId, storage)
    return null
  }
  const sameIstDay = todayInIst(new Date(written)) === todayInIst(now)
  return {
    writtenAt: s.writtenAt,
    items: (items as FieldWorkerPersonLine[]).map((l) => (sameIstDay ? l : { ...l, name: null })),
  }
}

const IST_OFFSET_MS = 330 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Milliseconds until the next IST midnight (≥ 1) — the open people screen re-reads its copy then, so its names drop on time (I11). */
export function msUntilNextIstMidnight(now: Date = new Date()): number {
  const intoIstDay = (now.getTime() + IST_OFFSET_MS) % DAY_MS
  return Math.max(1, DAY_MS - intoIstDay)
}
