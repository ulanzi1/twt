// The field worker's OFFLINE copy of their people page — Story 13.3b (Task 3.3; AC12; I11; TR2, TR9).
//
// ⚠ PLAINTEXT. MMKV here is UNENCRYPTED (`lib/mmkv.ts` — no key; the same instance as the query persister), so this holds members' NAMES
// in plaintext on the worker's phone (recorded as a roster Row 53 observation; Android backup unexamined). It is the ONLY offline copy
// of the list: every worker query runs with `gcTime: 0`, so the shared persister never holds a name (TR9).
// ⭐ HOW LONG — what the code does, not what a TTL would suggest (code review 2026-12-08, three rounds): a copy older than 24 hours is
// never SHOWN (the reader) and is PURGED — by the reader; by `purgeStaleFieldWorkerPeopleSnapshots` at every app launch whose session
// read succeeds and every return to the foreground (the worker session provider — it runs whatever screen is up, signed in or not),
// and every time the worker's home mounts (one more sweep point, ⛔ the guarantee: a phone with no session never mounts it); it also
// sweeps a copy whose worker id this phone no longer knows; by `clearAllFieldWorkerPeopleSnapshots` at a launch that finds NO session,
// and by `clearOtherFieldWorkerPeopleSnapshots` when a worker signs in (no other worker's copy outlives the sign-in); and at every clear
// site below. ⚠ The IST-day rule below is a DISPLAY rule (the reader returns the lines without names; it does not rewrite the stored
// value), so the stored bytes — names included — live to the TTL, not to the IST day. Residuals, all the platform's: a phone switched
// off and never opened again keeps the bytes until the app next runs; a launch whose SecureStore read FAILS (it rejects) sweeps
// nothing that launch; an app held in the foreground for more than 24 h with no `AppState` change is not swept until it next is.
//
// The rules:
//   · ONE key per worker, `field-worker-people:<fieldWorkerId>`; the value `{ writtenAt, items }` — PAGE 1 only (no cursor: offline shows
//     no "Show more"), each line COPIED FIELD BY FIELD (the strict line's thirteen fields — Story 13.3f's checklist, DL8's `removed`, 3.20's designation and 13.6a's `reach`; extra keys dropped; a copy
//     saved by the 13.3b build has the old fields and reads as malformed, so it is cleared — accepted, the phone is not live);
//   · ⭐ `removed` (DL8, `-581`) is copied as it was written and is ⛔ aged: for up to 24 h a person restored after the copy still reads "no
//     longer a member", and a person removed after it still shows a countdown — the same inherent staleness as an erasure after the copy
//     (`-564`), recorded; only NAMES and the countdown's day are aged;
//   · WRITTEN only on a SUCCESSFUL page-1 fetch; 24 h TTL with the negative-age guard (a `writtenAt` in the future is expired); malformed
//     (incl. `JSON.parse('null')`) ⇒ cleared, ⛔ a crash; every storage call in try/catch;
//   · ⭐ I11 — offline never extends a window. A NAME renders only while the phone's IST day equals the IST day the copy was written
//     (`todayInIst`, the existing helper — a fixed +5:30, ⛔ `Intl`); otherwise the lines render WITHOUT names (the date and the steps). The
//     rule lives in the READER, so no caller can skip it, and the screen calls the reader at render time, so an open screen drops the names
//     at IST midnight. ⛔ A per-line "name until" date (TR2 — it would let the worker compute the day a person who has not pressed Submit
//     entered the code). The residual is bounded by the TTL, ⛔ by the clock's skew (corrected 2026-12-08, twice — this header first said "up
//     to the skew past the server's midnight", then blamed a skewed phone alone): the server judges the window on its transaction-start
//     clock and the phone stamps the copy WHEN THE ANSWER ARRIVES, so ANY stamp on the far side of the server's midnight — a slow
//     decrypt, network latency, a render delay, or a skewed clock — makes the copy read as the next IST day: the names then show until
//     the phone's following midnight, about a day past the ruled window, and the stored bytes live to the 24 h TTL either way. Recorded,
//     not fixed — closing it needs the server's day on the wire (a contract change, ⛔ this patch). A person erased after the copy was saved keeps their name
//     offline until the end of that IST day at most (`-564` "Not covered") — nothing pushes an erasure to the phone;
//   · ⭐ Story 13.3f (AC5) — the COUNTDOWN is adjusted by the READER as the name is: `feeDaysLeft − d`, where `d` = 0 on the IST day the
//     copy was stamped and 1 after it (the 24 h TTL and the negative-age guard bound `d` to 0 or 1); below 0 ⇒ `null`, so the line shows
//     the fee's plain words. Residual, recorded beside I11's: a stamp past the server's IST midnight shows one day more until the phone's
//     next midnight;
//   · ⭐ Story 13.6a (I3) — `reach` (what the worker told the Trust about this person, and when) is copied with the line and DROPPED WITH THE NAME, in the same
//     rule: a line the phone shows without a name must not say on which day the worker asked about it. A nameless line is never SAVED with one either;
//   · cleared at every `forgetWorker` site (sign-out, a refusal, a lost session, a different worker — and, when no worker id is known,
//     EVERY copy), on its own expiry, on a 404 `field_worker.people_unavailable`, and whenever `/me` answers `counts: null` (the list is
//     off).

import type { FieldWorkerPersonLine } from '@twt/api-client'
import { FIELD_WORKER_SELF_FEE_WINDOW_DAYS, FIELD_WORKER_SELF_IDENTITY_STEPS, FIELD_WORKER_SELF_REACH_STATES } from '@twt/contracts'

import type { SyncStorage } from './field-worker-snapshot'
import { mmkvStorage } from './mmkv'
import { todayInIst } from './peer-request'

export const FIELD_WORKER_PEOPLE_SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000

/** A storage that can also LIST its keys (MMKV's `getAllKeys`); a fake without it still works — the sweep is then a no-op. */
export interface KeyedStorage extends SyncStorage {
  getAllKeys?(): string[]
}

const KEY_PREFIX = 'field-worker-people:'

export interface FieldWorkerPeopleSnapshot {
  readonly writtenAt: string
  readonly items: readonly FieldWorkerPersonLine[]
}

const keyOf = (fieldWorkerId: string): string => `${KEY_PREFIX}${fieldWorkerId}`

/** The worker's people query key (`useInfiniteQuery`, `gcTime: 0`, `retry: false` at the call site). */
export const fieldWorkerPeopleQueryKey = (fieldWorkerId: string) => ['field-worker', fieldWorkerId, 'people'] as const

const FEES = new Set(['paid', 'not_paid', 'not_paid_optional'])
const IDENTITIES = new Set<string>(FIELD_WORKER_SELF_IDENTITY_STEPS)
const DAY = /^\d{4}-\d{2}-\d{2}$/

const stepOrNull = (v: unknown): v is boolean | null => v === null || typeof v === 'boolean'
const daysLeftOrNull = (v: unknown): v is number | null =>
  v === null || (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= FIELD_WORKER_SELF_FEE_WINDOW_DAYS)

const REACH_STATES = new Set<string>(FIELD_WORKER_SELF_REACH_STATES)
/** Story 13.6a — what every line without a name carries (I3). */
const NO_REACH: FieldWorkerPersonLine['reach'] = { state: 'none', askedOn: null, mayAsk: false }

/** `reach`, copied field by field; off-shape (a copy written before Story 13.6a has none) ⇒ `null` — the copy is cleared, as a 13.3b copy was. */
function reachOf(v: unknown): FieldWorkerPersonLine['reach'] | null {
  if (typeof v !== 'object' || v === null) return null
  const { state, askedOn, mayAsk } = v as Record<string, unknown>
  if (typeof state !== 'string' || !REACH_STATES.has(state)) return null
  if (askedOn !== null && (typeof askedOn !== 'string' || !DAY.test(askedOn))) return null
  if (typeof mayAsk !== 'boolean') return null
  return { state: state as FieldWorkerPersonLine['reach']['state'], askedOn, mayAsk }
}

/** One line copied field by field; anything off-shape ⇒ `null` (the whole copy is then malformed). */
function lineOf(v: unknown): FieldWorkerPersonLine | null {
  if (typeof v !== 'object' || v === null) return null
  const r = v as Record<string, unknown>
  if (typeof r.attributionId !== 'string') return null
  if (r.name !== null && typeof r.name !== 'string') return null
  if (r.joinedOn !== null && (typeof r.joinedOn !== 'string' || !DAY.test(r.joinedOn))) return null
  const { termsAccepted, workplaceGiven, designationGiven, nomineesGiven, healthFormFilled, feeDaysLeft } = r
  // Story 3.20 (`-633` Q5 A) — a copy written before the designation line has no `designationGiven`: it is cleared (as a 13.3b copy was).
  if (!stepOrNull(termsAccepted) || !stepOrNull(workplaceGiven) || !stepOrNull(designationGiven) || !stepOrNull(nomineesGiven) || !stepOrNull(healthFormFilled)) return null
  if (typeof r.identity !== 'string' || !IDENTITIES.has(r.identity)) return null
  if (typeof r.fee !== 'string' || !FEES.has(r.fee)) return null
  if (!daysLeftOrNull(feeDaysLeft)) return null
  // 13.3f DL8 (`-581` C) — a copy written before the removed-person line has no `removed`: it is cleared (as a 13.3b copy was).
  if (typeof r.removed !== 'boolean') return null
  const reach = reachOf(r.reach)
  if (reach === null) return null
  return {
    attributionId: r.attributionId,
    name: r.name as string | null,
    joinedOn: r.joinedOn as string | null,
    termsAccepted,
    identity: r.identity as FieldWorkerPersonLine['identity'],
    workplaceGiven,
    designationGiven,
    nomineesGiven,
    healthFormFilled,
    fee: r.fee as FieldWorkerPersonLine['fee'],
    feeDaysLeft,
    removed: r.removed,
    reach: r.name === null ? NO_REACH : reach,
  }
}

/** Story 13.3f (AC5) — the countdown as the phone's day sees it: one day less after the copy's IST day; below 0 ⇒ `null`. */
function countdownOf(feeDaysLeft: number | null, sameIstDay: boolean): number | null {
  if (feeDaysLeft === null) return null
  const left = feeDaysLeft - (sameIstDay ? 0 : 1)
  return left < 0 ? null : left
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
 * are returned only when `now` is on the same IST day as `writtenAt`; otherwise every `name` is `null` (I11) and every countdown is one
 * day less (13.3f AC5).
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
    items: (items as FieldWorkerPersonLine[]).map((l) =>
      sameIstDay ? l : { ...l, name: null, reach: NO_REACH, feeDaysLeft: countdownOf(l.feeDaysLeft, false) },
    ),
  }
}

/** The worker ids this phone holds a people copy for (by key). A storage that cannot list keys, or one that throws, yields none. */
function heldWorkerIds(storage: KeyedStorage): string[] {
  try {
    return (storage.getAllKeys?.() ?? []).filter((k) => k.startsWith(KEY_PREFIX)).map((k) => k.slice(KEY_PREFIX.length))
  } catch {
    return []
  }
}

/**
 * Should the SWEEP remove this stored value? What is genuinely stale or unusable: unparseable, off-shape, a malformed line, an age of
 * the TTL or more. ⛔ NOT a copy that merely looks future-dated: after a reboot a phone's clock can read EARLIER than `writtenAt` until
 * the network time arrives, and the sweep runs at every launch and foreground return — it must not delete a fresh copy over a clock that
 * will correct itself. (The READER still refuses to SHOW a future-dated copy and removes it when the page is read.)
 */
function sweepShouldRemove(raw: string, now: Date): boolean {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return true
  }
  if (typeof parsed !== 'object' || parsed === null) return true
  const s = parsed as { writtenAt?: unknown; items?: unknown }
  if (typeof s.writtenAt !== 'string' || !Array.isArray(s.items)) return true
  const ageMs = now.getTime() - Date.parse(s.writtenAt)
  if (Number.isNaN(ageMs) || ageMs >= FIELD_WORKER_PEOPLE_SNAPSHOT_TTL_MS) return true
  return s.items.some((i) => lineOf(i) === null)
}

/**
 * Code review 2026-12-08 — the 24 hours are enforced by SWEEPS, not only where the copy is read: the worker session
 * provider calls this at every launch whose session read succeeds and at every return to the foreground, and the worker's home on
 * mount. It removes every held copy the sweep considers stale (`sweepShouldRemove`) and keeps the rest, so a copy whose page is never
 * opened offline again — or whose worker id this phone has forgotten — does not outlive its day. `fieldWorkerId` (when known) is
 * checked even if the storage cannot list keys.
 */
export function purgeStaleFieldWorkerPeopleSnapshots(
  fieldWorkerId: string | null,
  now: Date = new Date(),
  storage: KeyedStorage = mmkvStorage,
): void {
  const ids = new Set(heldWorkerIds(storage))
  if (fieldWorkerId !== null) ids.add(fieldWorkerId)
  for (const id of ids) {
    try {
      const raw = storage.getItem(keyOf(id))
      if (raw !== null && sweepShouldRemove(raw, now)) clearFieldWorkerPeopleSnapshot(id, storage)
    } catch {
      // A storage that throws on read: nothing to do here — the reader's own guards and the next sweep still apply.
    }
  }
}

/** Remove EVERY people copy on this phone — for a launch or a session end with no worker (no copy then has an owner). */
export function clearAllFieldWorkerPeopleSnapshots(storage: KeyedStorage = mmkvStorage): void {
  for (const id of heldWorkerIds(storage)) clearFieldWorkerPeopleSnapshot(id, storage)
}

/** Remove every people copy EXCEPT `keepFieldWorkerId`'s — at a sign-in: no other worker's names stay on a phone a worker just signed in on. */
export function clearOtherFieldWorkerPeopleSnapshots(keepFieldWorkerId: string, storage: KeyedStorage = mmkvStorage): void {
  for (const id of heldWorkerIds(storage)) if (id !== keepFieldWorkerId) clearFieldWorkerPeopleSnapshot(id, storage)
}

// The open people screen re-reads its copy at the next IST midnight, so its names drop on time (I11). The helper lives in
// `lib/ist-day.ts` since Story 13.7 (one copy); re-exported so this file's callers read unchanged.
export { msUntilNextIstMidnight } from './ist-day'
