// The field worker's OFFLINE snapshot — Story 13.3a (Task 5.5; AC10; TR6).
//
// The shared query persister is plaintext and keeps only successful queries (F28); the worker's home query runs with `gcTime: 0` and
// `retry: false`, so the offline view is the worker's OWN snapshot: `{ writtenAt, data: { district, code } }` in MMKV under
// `field-worker-home:<fieldWorkerId>` — the district and the code only (⛔ a token, ⛔ a name, ⛔ anything about another person).
// It lives 24 hours (the `death-certificate-view.ts` TTL and its negative-age guard: a `writtenAt` in the future is expired) and is
// cleared on sign-out, on a refused refresh, on the neutral refusal and when the worker id changes. Behind an injectable `SyncStorage`
// seam (the `app-language.ts` shape) so the rules run in node.
// OFFLINE is DEFINED here: a load failed with `TypeError` (React Native's fetch rejects with `TypeError('Network request failed')`) or
// `CallTimeoutError`. Every other non-`ApiError` (a schema mismatch, a captive portal's HTML) is the ERROR state, never offline (the app
// has no `zod` to test against); a 401 / 403 is NEVER offline.

import { mmkvStorage } from './mmkv'
import { CallTimeoutError } from './with-timeout'

export interface SyncStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface FieldWorkerHomeData {
  readonly district: string
  readonly code: string
}

export interface FieldWorkerSnapshot {
  readonly writtenAt: string
  readonly data: FieldWorkerHomeData
}

export const FIELD_WORKER_SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000

const keyOf = (fieldWorkerId: string): string => `field-worker-home:${fieldWorkerId}`

/** The worker's home query key (`gcTime: 0`, `retry: false` at the call site). */
export const fieldWorkerHomeQueryKey = (fieldWorkerId: string) => ['field-worker', fieldWorkerId, 'me'] as const

export function writeFieldWorkerSnapshot(
  fieldWorkerId: string,
  data: FieldWorkerHomeData,
  now: Date = new Date(),
  storage: SyncStorage = mmkvStorage,
): void {
  try {
    storage.setItem(keyOf(fieldWorkerId), JSON.stringify({ writtenAt: now.toISOString(), data: { district: data.district, code: data.code } }))
  } catch {
    // A failed write leaves the previous snapshot (or none) — the live answer is still on screen.
  }
}

/** The snapshot if it is FRESH (younger than 24 h, ⛔ from the future) and well-formed; else `null` (a stale one is removed). */
export function readFieldWorkerSnapshot(fieldWorkerId: string, nowMs: number = Date.now(), storage: SyncStorage = mmkvStorage): FieldWorkerSnapshot | null {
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
    clearFieldWorkerSnapshot(fieldWorkerId, storage)
    return null
  }
  // `JSON.parse('null')` (or a number, a string) is valid JSON and not a snapshot: cleared here, not read as one (a `null` would throw below,
  // during render, on every launch — the clear would never be reached).
  if (typeof parsed !== 'object' || parsed === null) {
    clearFieldWorkerSnapshot(fieldWorkerId, storage)
    return null
  }
  const s = parsed as { writtenAt?: unknown; data?: { district?: unknown; code?: unknown } }
  if (typeof s.writtenAt !== 'string' || typeof s.data?.district !== 'string' || typeof s.data?.code !== 'string') {
    clearFieldWorkerSnapshot(fieldWorkerId, storage)
    return null
  }
  const ageMs = nowMs - Date.parse(s.writtenAt)
  if (Number.isNaN(ageMs) || ageMs < 0 || ageMs >= FIELD_WORKER_SNAPSHOT_TTL_MS) {
    clearFieldWorkerSnapshot(fieldWorkerId, storage)
    return null
  }
  return { writtenAt: s.writtenAt, data: { district: s.data.district, code: s.data.code } }
}

export function clearFieldWorkerSnapshot(fieldWorkerId: string, storage: SyncStorage = mmkvStorage): void {
  try {
    storage.removeItem(keyOf(fieldWorkerId))
  } catch {
    // Nothing to do — the TTL still bounds it.
  }
}

/** AC10's offline rule (see the header). */
export function isOfflineFailure(e: unknown): boolean {
  return e instanceof TypeError || e instanceof CallTimeoutError
}

/** Same calendar day in the phone's own time zone (the worker reads "today" on the phone's clock). */
function sameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

/**
 * The "last updated" time — Latin digits in both languages (`hi-IN-u-nu-latn`), in try/catch (an engine without the locale data falls
 * back to the ISO time). A snapshot written on an EARLIER calendar day (it lives up to 24 hours) carries the date as well as the time,
 * so "10:00" is never read as this morning. ⛔ Inline in a screen (the microcopy gate flags inline `Intl` / `toLocaleString('hi…')`).
 */
export function formatUpdatedAt(date: Date, locale: string, now: Date = new Date()): string {
  const tag = locale === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN'
  try {
    if (!sameLocalDay(date, now)) {
      return date.toLocaleString(tag, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    }
    return date.toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' })
  } catch {
    return date.toISOString().slice(11, 16)
  }
}
