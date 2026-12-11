// The field worker's OFFLINE snapshot — Story 13.3a (Task 5.5; AC10; TR6).
//
// The shared query persister is plaintext and keeps only successful queries (F28); the worker's home query runs with `gcTime: 0` and
// `retry: false`, so the offline view is the worker's OWN snapshot: `{ writtenAt, data: { district, code } }` in MMKV under
// `field-worker-home:<fieldWorkerId>` — the district and the code only (⛔ a token, ⛔ a name, ⛔ anything about another person). Story
// 13.3b adds the COUNTS (numbers only — `null` while the people list is off; THREE since Story 13.3f, `-578` Q2 C — a saved 13.3b entry's
// fourth count is dropped by the field-by-field copy); a 13.3a-shaped entry without them reads as
// `counts: null`, ⛔ malformed. Story 13.3c adds `nextVisits` (the worker's own next ≤ 3 visits, closed fields only); a 13.3b-shaped entry
// without them reads them as ABSENT (I10), ⛔ malformed; present but off-shape ⇒ the whole entry is malformed. The people page has its OWN snapshot (`field-worker-people-snapshot.ts`).
// It lives 24 hours (the `death-certificate-view.ts` TTL and its negative-age guard: a `writtenAt` in the future is expired) and is
// cleared on sign-out, on a refused refresh, on the neutral refusal and when the worker id changes. Behind an injectable `SyncStorage`
// seam (the `app-language.ts` shape) so the rules run in node.
// OFFLINE is DEFINED here: a load failed with `TypeError` (React Native's fetch rejects with `TypeError('Network request failed')`) or
// `CallTimeoutError`. Every other non-`ApiError` (a schema mismatch, a captive portal's HTML) is the ERROR state, never offline (the app
// has no `zod` to test against); a 401 / 403 is NEVER offline.

import type { FieldWorkerNextVisitItem } from '@twt/api-client'

import { NEXT_VISITS_MAX, nextVisitOf } from './field-worker-visits-snapshot'
import { mmkvStorage } from './mmkv'
import { CallTimeoutError } from './with-timeout'

export interface SyncStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** Story 13.3b — the counts on the home (numbers only); three since Story 13.3f (the first contribution left the worker's app). */
export interface FieldWorkerHomeCounts {
  readonly usedCode: number
  readonly identityChecked: number
  readonly feePaid: number
}

export interface FieldWorkerHomeData {
  readonly district: string
  readonly code: string
  /** Story 13.3b — `null` while the people list is off (or for a 13.3a-shaped snapshot). */
  readonly counts: FieldWorkerHomeCounts | null
  /**
   * Story 13.3c (I10) — the worker's next visits (≤ 3). ABSENT (⛔ an empty list) for a SAVED copy written before 13.3c: the home then shows
   * only the visits entry, never "No visits planned". A present but malformed list makes the WHOLE copy malformed (cleared).
   */
  readonly nextVisits?: readonly FieldWorkerNextVisitItem[] | null
  /**
   * Code review 2026-12-09 — the IN-MEMORY marker `withVisit` sets on the cached answer (`nextVisitsPartial`: the list may hide LATER visits).
   * ⛔ Never saved as such: a SHORT list that carries it is left out of the saved copy (the entry only, when offline), because it would
   * read back as complete and a day-old copy that filters to nothing would then say "No visits planned".
   */
  readonly nextVisitsPartial?: boolean
}

/** Story 13.3c — the next visits copied FIELD BY FIELD: `undefined` ⇒ absent; anything but ≤ 3 well-formed visits ⇒ `false` (malformed). */
function nextVisitsOf(v: unknown): readonly FieldWorkerNextVisitItem[] | undefined | false {
  if (v === undefined) return undefined
  if (!Array.isArray(v) || v.length > NEXT_VISITS_MAX) return false
  const items = v.map(nextVisitOf)
  return items.some((i) => i === null) ? false : (items as FieldWorkerNextVisitItem[])
}

const COUNT_KEYS = ['usedCode', 'identityChecked', 'feePaid'] as const

/** The three counts copied FIELD BY FIELD (extra keys dropped); anything but three non-negative integers ⇒ `undefined` (malformed). */
function countsOf(v: unknown): FieldWorkerHomeCounts | null | undefined {
  if (v === undefined || v === null) return null
  if (typeof v !== 'object') return undefined
  const r = v as Record<string, unknown>
  for (const k of COUNT_KEYS) {
    const n = r[k]
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) return undefined
  }
  return { usedCode: r.usedCode as number, identityChecked: r.identityChecked as number, feePaid: r.feePaid as number }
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
    const counts = countsOf(data.counts) ?? null
    // 13.3c — written only when well-formed; absent otherwise (the reader then shows the entry only).
    // `null` (the live answer's "could not be read just now" — decision `2026-12-09-567`) is ⛔ saved: absent, like a copy that never had one.
    const next = data.nextVisits === null ? undefined : nextVisitsOf(data.nextVisits)
    const shortAndPartial = data.nextVisitsPartial === true && Array.isArray(next) && next.length < NEXT_VISITS_MAX
    const nextVisits = next === false || next === undefined || shortAndPartial ? {} : { nextVisits: next }
    storage.setItem(
      keyOf(fieldWorkerId),
      JSON.stringify({ writtenAt: now.toISOString(), data: { district: data.district, code: data.code, counts, ...nextVisits } }),
    )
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
  const s = parsed as { writtenAt?: unknown; data?: { district?: unknown; code?: unknown; counts?: unknown; nextVisits?: unknown } }
  const counts = countsOf(s.data?.counts)
  const next = nextVisitsOf(s.data?.nextVisits)
  if (
    typeof s.writtenAt !== 'string' ||
    typeof s.data?.district !== 'string' ||
    typeof s.data?.code !== 'string' ||
    counts === undefined ||
    next === false
  ) {
    clearFieldWorkerSnapshot(fieldWorkerId, storage)
    return null
  }
  const ageMs = nowMs - Date.parse(s.writtenAt)
  if (Number.isNaN(ageMs) || ageMs < 0 || ageMs >= FIELD_WORKER_SNAPSHOT_TTL_MS) {
    clearFieldWorkerSnapshot(fieldWorkerId, storage)
    return null
  }
  return { writtenAt: s.writtenAt, data: { district: s.data.district, code: s.data.code, counts, ...(next === undefined ? {} : { nextVisits: next }) } }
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
