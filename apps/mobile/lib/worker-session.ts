// The FIELD WORKER's session storage — Story 13.3a (Task 4.1; AC3, AC7, AC10, AC12).
//
// The `session.ts` shape, beside it (⛔ the member session is edited or reused — TR27: `loadSession()` drops a session without
// `memberId`, so a worker is NEVER stored there). Tokens are SENSITIVE → expo-secure-store under their OWN keys (`twt.fw.*`). The phone's
// stable device id is the member module's (`getDeviceId()` — `twt.deviceId`), reused, never cleared here.
//
// `resolveWorkerAccessToken({ force })` refreshes when the stored token is within 30 s of its local expiry, or when `force` (the client
// wrapper's ONE retry after a 401 — Task 4.4); ONE refresh in flight PER SESSION EPOCH; a raw `fetch` to the worker refresh route (⛔ the
// api-client — no import cycle with `lib/field-worker-api.ts`). A refresh ends in one of three OUTCOMES (code review 2026-12-07 — a failed
// refresh used to be one `null`, which the wrapper read as "session lost"):
//   · renewed   — the rotated pair is saved; the new access token is returned;
//   · dead      — the session ended on this call and the matching handler has ALREADY been raised (so the caller raises nothing again):
//       · 403 `field_worker.not_active` ⇒ clear + the NOT-ACTIVE handler (the Panel's neutral line on `(auth)/field-worker-refused`);
//       · any other 4xx, ⛔ but a 429 ⇒ clear + the SESSION-LOST handler (back to the login, ⛔ the ratified line). That includes a 401
//         `auth.refresh_concurrent`, which is transient — a RECORDED DEFERRAL (R13.3a-3 in `deferred-work.md`; the member client has the
//         same rule), ⛔ changed here;
//       · no refresh token stored ⇒ clear + the SESSION-LOST handler;
//   · transient — a network error, a 5xx, an unreadable answer or a 429 (too many requests from this address — Story 14.10,
//     `2026-12-31-766` DL4): the session is KEPT (offline is not signed out). On a NON-forced call
//     the STORED token is then still used while it has not expired locally (round 2: a refresh that failed inside the 30 s skew window
//     must not strip a still-valid token and turn a good request into a 401); a FORCED call (after a 401) has no such token to fall back on.
// THE REGULAR REFRESH IS NOT ABORTED (code review round 2, patch 3). A timeout is an UNKNOWN outcome: the server may already have rotated
// the pair, and aborting the request would drop the rotated pair while the phone kept the old token — the next refresh would present a
// rotated token (reuse: the chain revoked, an OTP SMS). So the callers are bounded instead — `workerCall` and the api-client call both run
// under `withTimeout(…, CALL_TIMEOUT_MS)` — and a LATE answer still saves the pair (the epoch below keeps it from resurrecting a
// signed-out session). THE COST, honest: a half-open connection pins `refreshInFlight` until the OS gives up; every caller still returns at
// the bound (as an offline-class error — `field-worker-api.ts`), and a refresh started under a later epoch never joins the pinned one.
// The SESSION EPOCH: bumped by every `clearWorkerSession()` and `saveWorkerSession()`. A refresh captures it at the start and, if it has
// moved when the answer arrives (a sign-out, a refusal or a different worker's sign-in landed meanwhile), saves NOTHING and raises
// NOTHING — so a slow refresh can never bring a signed-out session back. `refreshInFlight` remembers the epoch it started under.
// The two handlers are module-level registrations (the `setTerminatedDuringRefreshHandler` shape) — `worker-session-context.tsx`
// registers them; this module has ⛔ React import. `raiseWorkerNotActive()` / `raiseWorkerSessionLost()` are the ONE way the client
// wrapper raises the same two outcomes. `refreshWorkerAccessTokenSilently()` is the sign-out's own refresh: it raises nothing and saves
// nothing; `settleWorkerRefresh()` lets a sign-out wait (BOUNDED) for a refresh already in flight, so the two never present one token.

import * as SecureStore from 'expo-secure-store'

import { CALL_TIMEOUT_MS, withTimeout } from './with-timeout'

const ACCESS_KEY = 'twt.fw.accessToken'
const EXPIRES_KEY = 'twt.fw.accessTokenExpiresAt'
const REFRESH_KEY = 'twt.fw.refreshToken'
const WORKER_KEY = 'twt.fw.fieldWorkerId'
const PARIWAR_KEY = 'twt.fw.pariwarId'

const REFRESH_SKEW_MS = 30_000
const NOT_ACTIVE = 'field_worker.not_active'

const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export interface StoredWorkerSession {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  fieldWorkerId: string
  pariwarId: string
}

/** What `resolveWorkerAccessToken` found (see the header: the three refresh outcomes, plus "a usable token" and "no session"). */
export type WorkerTokenResult =
  | { readonly kind: 'token'; readonly token: string }
  | { readonly kind: 'none' }
  | { readonly kind: 'dead' }
  | { readonly kind: 'transient' }

type RefreshOutcome = { readonly kind: 'renewed'; readonly accessToken: string } | { readonly kind: 'dead' } | { readonly kind: 'transient' }

/** Bumped by every clear and every save — see the header. */
let sessionEpoch = 0

async function writeSessionKeys(s: StoredWorkerSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, s.accessToken),
    SecureStore.setItemAsync(EXPIRES_KEY, s.accessTokenExpiresAt),
    SecureStore.setItemAsync(REFRESH_KEY, s.refreshToken),
    SecureStore.setItemAsync(WORKER_KEY, s.fieldWorkerId),
    SecureStore.setItemAsync(PARIWAR_KEY, s.pariwarId),
  ])
}

/** A SIGN-IN's save (the context). A refresh in flight for the session it replaces can no longer overwrite it. */
export async function saveWorkerSession(s: StoredWorkerSession): Promise<void> {
  sessionEpoch += 1
  await writeSessionKeys(s)
}

/** The stored worker session, or `null` unless ALL five values are present. */
export async function loadWorkerSession(): Promise<StoredWorkerSession | null> {
  const [accessToken, accessTokenExpiresAt, refreshToken, fieldWorkerId, pariwarId] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_KEY),
    SecureStore.getItemAsync(EXPIRES_KEY),
    SecureStore.getItemAsync(REFRESH_KEY),
    SecureStore.getItemAsync(WORKER_KEY),
    SecureStore.getItemAsync(PARIWAR_KEY),
  ])
  if (!accessToken || !accessTokenExpiresAt || !refreshToken || !fieldWorkerId || !pariwarId) return null
  return { accessToken, accessTokenExpiresAt, refreshToken, fieldWorkerId, pariwarId }
}

export async function clearWorkerSession(): Promise<void> {
  sessionEpoch += 1
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(EXPIRES_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
    SecureStore.deleteItemAsync(WORKER_KEY),
    SecureStore.deleteItemAsync(PARIWAR_KEY),
  ])
}

let onNotActive: (() => void) | null = null
let onSessionLost: (() => void) | null = null

/** Registered by `WorkerSessionProvider` on mount; `null` unregisters. The ONE path to the refusal screen. */
export function setWorkerNotActiveHandler(handler: (() => void) | null): void {
  onNotActive = handler
}

/** Registered by `WorkerSessionProvider` on mount; `null` unregisters. A dead session WITHOUT the ratified line. */
export function setWorkerSessionLostHandler(handler: (() => void) | null): void {
  onSessionLost = handler
}

/**
 * Story 13.3b (R13.3a-5, AC13) — the session epoch NOW. A guarded caller captures it at the START of its call and hands it to
 * `raiseWorkerNotActive` / `raiseWorkerSessionLost`, so an answer that arrives after the session it was made for has ended (the first
 * refusal already cleared it, or a different worker has signed in since) raises NOTHING.
 */
export function currentWorkerSessionEpoch(): number {
  return sessionEpoch
}

/**
 * The worker was refused as not active (403 `field_worker.not_active`): clear, then the refusal notice.
 * ⭐ Story 13.3b (R13.3a-5, AC13): with `epoch` (captured when the refused call STARTED), a STALE refusal is a no-op — ⛔ a clear, ⛔ the
 * notice — when the epoch has moved. That closes the latch (two worker queries refused together: the first clears and bumps the epoch, the
 * second finds it moved and cannot set the notice again behind the refused screen's back), and a late 403 from an OLD worker can never
 * clear a NEW worker's stored session. Without `epoch` (a caller that holds none) it behaves as before.
 */
export async function raiseWorkerNotActive(epoch?: number): Promise<void> {
  if (epoch !== undefined && epoch !== sessionEpoch) return
  try {
    await clearWorkerSession()
  } finally {
    onNotActive?.()
  }
}

/**
 * The worker's session is dead for any other reason (a refused refresh, a 401 after the forced refresh): clear, then sign-in.
 * Story 13.3b — the same `epoch` rule as `raiseWorkerNotActive` (a late 401 from an old worker never signs a new one out).
 */
export async function raiseWorkerSessionLost(epoch?: number): Promise<void> {
  if (epoch !== undefined && epoch !== sessionEpoch) return
  try {
    await clearWorkerSession()
  } finally {
    onSessionLost?.()
  }
}

/** The refresh in flight and the epoch it started under (a refresh from an EARLIER epoch is never joined by a later session). */
let refreshInFlight: { readonly epoch: number; readonly promise: Promise<RefreshOutcome> } | null = null

/**
 * The worker's bearer, refreshed first when near expiry, or always when `force`: a usable token, "no session", or — when the refresh
 * could not give one — whether the session is DEAD (handler already raised) or merely TRANSIENTLY unrefreshable (kept; and, on a
 * non-forced call, the stored token while it has not expired locally).
 */
export async function resolveWorkerAccessToken(opts: { force?: boolean } = {}): Promise<WorkerTokenResult> {
  const [token, expiresAt] = await Promise.all([SecureStore.getItemAsync(ACCESS_KEY), SecureStore.getItemAsync(EXPIRES_KEY)])
  if (!token) return { kind: 'none' }
  const expMs = expiresAt ? Date.parse(expiresAt) : Number.NaN
  const stillValid = Number.isFinite(expMs) && Date.now() < expMs - REFRESH_SKEW_MS
  if (stillValid && opts.force !== true) return { kind: 'token', token }
  const epoch = sessionEpoch
  if (refreshInFlight === null || refreshInFlight.epoch !== epoch) {
    const entry: { readonly epoch: number; readonly promise: Promise<RefreshOutcome> } = {
      epoch,
      promise: refreshWorkerAccessToken().finally(() => {
        // A stale refresh finishing must not clear the slot of a NEWER one.
        if (refreshInFlight === entry) refreshInFlight = null
      }),
    }
    refreshInFlight = entry
  }
  const outcome = await refreshInFlight.promise
  if (outcome.kind === 'renewed') return { kind: 'token', token: outcome.accessToken }
  // A refresh that could not be reached must not strip a token that is still good: the request goes out with it (non-forced only —
  // after a 401 the stored token is the one the server just refused).
  if (outcome.kind === 'transient' && opts.force !== true && Number.isFinite(expMs) && Date.now() < expMs) return { kind: 'token', token }
  return { kind: outcome.kind }
}

/**
 * A sign-out calls this BEFORE it loads the stored session: wait for a refresh already in flight to settle, so the sign-out's silent
 * refresh never presents the token that refresh is rotating (the server answers a rotated token as reuse — the chain revoked and a
 * false theft line). BOUNDED at `CALL_TIMEOUT_MS`: a pinned half-open refresh must never hold a sign-out; past the bound the sign-out goes
 * on. Never throws.
 */
export async function settleWorkerRefresh(): Promise<void> {
  const inFlight = refreshInFlight
  if (inFlight === null) return
  try {
    await withTimeout(
      inFlight.promise.then(
        () => undefined,
        () => undefined,
      ),
      CALL_TIMEOUT_MS,
    )
  } catch {
    // Bounded: the sign-out goes on without it.
  }
}

/** The worker's bearer as a plain string: `null` when there is none or the refresh did not give one (the api-client's `getAccessToken`). */
export async function getWorkerAccessToken(opts: { force?: boolean } = {}): Promise<string | null> {
  const r = await resolveWorkerAccessToken(opts)
  return r.kind === 'token' ? r.token : null
}

interface RefreshAnswer {
  readonly status: number
  readonly body: unknown
}

/**
 * ONE POST to the worker refresh route: the answer, or `null` when the network failed or the connection died. `abortAfterMs` is given
 * ONLY by the sign-out's silent refresh (its rotated pair is discarded, so an abort loses nothing); the REGULAR refresh is never aborted —
 * see the header: its late answer must still be saved. An unreadable body is `null` inside an answer that still carries the status.
 */
async function postRefresh(refreshToken: string, abortAfterMs?: number): Promise<RefreshAnswer | null> {
  const controller = abortAfterMs === undefined ? null : new AbortController()
  const timer = controller === null ? null : setTimeout(() => controller.abort(), abortAfterMs)
  try {
    const res = await fetch(`${API_BASE}/api/v1/field-worker/auth/token/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      ...(controller === null ? {} : { signal: controller.signal }),
    })
    let body: unknown = null
    try {
      body = await res.json()
    } catch {
      body = null
    }
    return { status: res.status, body }
  } catch {
    return null
  } finally {
    if (timer !== null) clearTimeout(timer)
  }
}

function asStoredSession(body: unknown): StoredWorkerSession | null {
  if (typeof body !== 'object' || body === null) return null
  const b = body as Record<string, unknown>
  const { accessToken, accessTokenExpiresAt, refreshToken, fieldWorkerId, pariwarId } = b
  if (
    typeof accessToken !== 'string' ||
    typeof accessTokenExpiresAt !== 'string' ||
    typeof refreshToken !== 'string' ||
    typeof fieldWorkerId !== 'string' ||
    typeof pariwarId !== 'string'
  ) {
    return null
  }
  return { accessToken, accessTokenExpiresAt, refreshToken, fieldWorkerId, pariwarId }
}

async function refreshWorkerAccessToken(): Promise<RefreshOutcome> {
  const epoch = sessionEpoch
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY)
  if (epoch !== sessionEpoch) return { kind: 'dead' }
  if (!refreshToken) {
    // An access token without a refresh token is a broken store: nothing can renew it.
    await raiseWorkerSessionLost()
    return { kind: 'dead' }
  }
  const answer = await postRefresh(refreshToken)
  // A sign-out, a refusal or another worker's sign-in landed while this was in flight: save nothing, raise nothing.
  if (epoch !== sessionEpoch) return { kind: 'dead' }
  if (answer === null) return { kind: 'transient' }
  if (answer.status >= 200 && answer.status < 300) {
    const full = asStoredSession(answer.body)
    if (full === null) return { kind: 'transient' }
    await writeSessionKeys(full)
    return { kind: 'renewed', accessToken: full.accessToken }
  }
  if (answer.status === 429) return { kind: 'transient' }
  if (answer.status >= 400 && answer.status < 500) {
    const code =
      typeof answer.body === 'object' && answer.body !== null ? (answer.body as { error?: { code?: string } }).error?.code : undefined
    if (answer.status === 403 && code === NOT_ACTIVE) await raiseWorkerNotActive(epoch)
    else await raiseWorkerSessionLost(epoch)
    return { kind: 'dead' }
  }
  return { kind: 'transient' }
}

/**
 * The SIGN-OUT's refresh (decision B of the 13.3a code review): the stored access token has expired, so the server's logout answered 401;
 * one refresh with the refresh token the caller loaded gives a token that can end the server login. ⛔ It raises NOTHING (a refusal or a
 * dead refresh just means "clear locally anyway" — the caller is clearing) and saves NOTHING (the rotated pair is discarded: the logout it
 * unlocks revokes the successor too). Aborted at `CALL_TIMEOUT_MS` (nothing to lose by it). `null` on any failure.
 *
 * ⭐ DELIBERATE (checklist family 9; round 2): this call sits OUTSIDE `refreshInFlight` and the epoch — the phone is already cleared when
 * it runs (`signOutWorker` clears first, then ends the server login in the background), so there is no session left to protect. It
 * presents the refresh token the sign-out loaded; `settleWorkerRefresh()` + the single-flight `signOutWorker` are what keep another refresh
 * from presenting the same one. RE-EXAMINE WHEN: (a) any caller other than `signOutWorker` uses it (it discards the rotated pair — a
 * caller that wanted the pair would lose the session); (b) the server's refresh route answers a replayed just-rotated token with a grace
 * (deferral R13.3a-1) — the ordering above is then no longer load-bearing; (c) sign-out stops clearing the phone first.
 */
export async function refreshWorkerAccessTokenSilently(refreshToken: string): Promise<string | null> {
  const answer = await postRefresh(refreshToken, CALL_TIMEOUT_MS)
  if (answer === null || answer.status < 200 || answer.status >= 300) return null
  return asStoredSession(answer.body)?.accessToken ?? null
}
