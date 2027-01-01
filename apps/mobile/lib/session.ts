// Member session token storage (Story 3.2, Task 10).
//
// Access + refresh tokens are SENSITIVE → expo-secure-store (Keychain/Keystore),
// NOT MMKV (lib/mmkv.ts is for non-sensitive offline cache only — architecture line
// 2584). The stable device id (the trusted-device binding key, §2.4 line 1421) also
// lives here so it survives app restarts. Phone+OTP+device is transferable by design
// (Ravi-mode, UX line 263) — we add NO identity binding beyond these three.
//
// Access tokens are short-lived (server MEMBER_ACCESS_TTL_MS, 15 min); the refresh
// token is long-lived (90 days). `getAccessToken` transparently rotates the session
// via /token/refresh when the stored access token has expired, so a member is never
// stranded on 401s mid-session (they only re-OTP when the refresh token itself dies).
//
// A renewal refused with 429 (Story 14.10, `2026-12-31-766` DL4) says nothing about the token: too many requests came from this phone's
// address, which a mobile company gives to many phones. The session stays and the next call tries again.

import * as SecureStore from 'expo-secure-store'

const ACCESS_KEY = 'twt.accessToken'
const EXPIRES_KEY = 'twt.accessTokenExpiresAt'
const REFRESH_KEY = 'twt.refreshToken'
const MEMBER_KEY = 'twt.memberId'
const PARIWAR_KEY = 'twt.pariwarId'
const DEVICE_KEY = 'twt.deviceId'

// Refresh this many ms BEFORE the token's stated expiry — clock skew + headroom for
// an in-flight request, so a call never departs with a token about to lapse.
const REFRESH_SKEW_MS = 30_000
// After a 429 the stored token is still sent, but only with this much time left: one that lapses on the way gets a 401 (Story 14.10).
const LIMITED_MIN_LIFE_MS = 5_000

const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export interface StoredSession {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  memberId: string
  pariwarId: string
}

export async function saveSession(s: StoredSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, s.accessToken),
    SecureStore.setItemAsync(EXPIRES_KEY, s.accessTokenExpiresAt),
    SecureStore.setItemAsync(REFRESH_KEY, s.refreshToken),
    SecureStore.setItemAsync(MEMBER_KEY, s.memberId),
    SecureStore.setItemAsync(PARIWAR_KEY, s.pariwarId),
  ])
}

export async function loadSession(): Promise<StoredSession | null> {
  const [accessToken, accessTokenExpiresAt, refreshToken, memberId, pariwarId] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_KEY),
    SecureStore.getItemAsync(EXPIRES_KEY),
    SecureStore.getItemAsync(REFRESH_KEY),
    SecureStore.getItemAsync(MEMBER_KEY),
    SecureStore.getItemAsync(PARIWAR_KEY),
  ])
  if (!accessToken || !refreshToken || !memberId || !pariwarId) return null
  // A session persisted before this field existed reports an empty expiry — treated
  // as "expired" by getAccessToken, so the next authenticated call refreshes it.
  return { accessToken, accessTokenExpiresAt: accessTokenExpiresAt ?? '', refreshToken, memberId, pariwarId }
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(EXPIRES_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
    SecureStore.deleteItemAsync(MEMBER_KEY),
    SecureStore.deleteItemAsync(PARIWAR_KEY),
  ])
}

// Single-flight guard: concurrent authenticated calls that all observe an expired
// token must share ONE refresh. Refresh tokens rotate (are single-use), so a second
// concurrent refresh with the same token would be rejected as already-consumed.
let refreshInFlight: Promise<RefreshOutcome> | null = null

/** `limited`: refused with 429. Otherwise the new token, or `null` (the token is dead, or the server was not reached). */
type RefreshOutcome = { readonly limited: true } | { readonly limited: false; readonly token: string | null }

/**
 * The AC4 termination-notice fields, forwarded the same way `otp.tsx` forwards them to the
 * terminated surface — a presence flag for `further_communication`, never the raw payload, so the
 * screen degrades honestly if an element is absent (Story 10.19, AC10).
 */
export interface TerminationDuringRefresh {
  readonly groundLabelKey?: string
  readonly effectiveAt?: string
  readonly hasFurtherCommunication: boolean
  /** Story 6.22d (AC12) — a Trust ban stands (only a literal `true` from the server counts). */
  readonly banned?: boolean
}

// Story 10.19 — a terminated member's REFRESH token is rejected exactly like the login path (AC5,
// the same `resolveSessionDenial` seam), and that must reach the same termination surface, not a
// silent logout. `lib/session` intentionally has no import on `session-context`/router (see the
// header above — no cycle with `lib/member-api`), so `session-context` registers a handler here
// instead of this module reaching upward into React.
let onTerminatedDuringRefresh: ((notice: TerminationDuringRefresh) => void) | null = null

/** Registered by `SessionProvider` on mount; `null` unregisters (its cleanup). */
export function setTerminatedDuringRefreshHandler(
  handler: ((notice: TerminationDuringRefresh) => void) | null,
): void {
  onTerminatedDuringRefresh = handler
}

// Story 6.30 (`2026-10-10-312` AL6 (i), `-315` C3) — every refresh refused with a 4xx, ⛔ but a 429, must reset the
// IN-APP session, not only a termination: `clearSession()` below empties SecureStore, but without this
// the React `session` stays stale, so a member whose 90-day refresh token died sees an error on the
// screen a link opened and ⛔ never reaches login (the guard keys on `session`). Same registration seam as
// the termination handler (⛔ no upward import into React). Called AFTER the termination callback in the
// same synchronous run — React batches both `setSession(null)` calls, and the termination notice wins.
// A 429 no longer comes here (Story 14.10; `-315` C3 amended by `2026-12-31-766` DL4 for it alone).
let onRefreshRejected: (() => void) | null = null

/** Registered by `SessionProvider` on mount; `null` unregisters (its cleanup). */
export function setRefreshRejectedHandler(handler: (() => void) | null): void {
  onRefreshRejected = handler
}

/**
 * The current access token for the api-client bearer header, refreshing the stored
 * session first when the token is expired (or within REFRESH_SKEW_MS of it). Returns
 * null when there is no session, or when the refresh token is itself rejected — in
 * which case the session is cleared so the next launch routes back to login.
 *
 * ⛔ After a 429 it never returns `null` (Story 14.10, AC5.3): the call would go out without a token, get a 401, and the screens take a 401
 * for a real answer (the payment screen says the session has expired; `ShepherdContactCard` deletes the saved contact). The stored token is
 * given while it has more than a few seconds left; after that this throws a `TypeError`, which every screen already treats as a lost network.
 */
export async function getAccessToken(): Promise<string | null> {
  const [token, expiresAt] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_KEY),
    SecureStore.getItemAsync(EXPIRES_KEY),
  ])
  if (!token) return null
  const expMs = expiresAt ? Date.parse(expiresAt) : Number.NaN
  const stillValid = Number.isFinite(expMs) && Date.now() < expMs - REFRESH_SKEW_MS
  if (stillValid) return token
  if (!refreshInFlight) {
    refreshInFlight = refreshAccessToken().finally(() => {
      refreshInFlight = null
    })
  }
  const outcome = await refreshInFlight
  if (!outcome.limited) return outcome.token
  if (Number.isFinite(expMs) && Date.now() < expMs - LIMITED_MIN_LIFE_MS) return token
  throw new TypeError('member refresh refused: too many requests')
}

/**
 * Rotate the stored session via POST /token/refresh. A raw `fetch` (not the
 * api-client) so this cannot recurse through `getAccessToken`, and so lib/session
 * stays free of an import cycle with lib/member-api. On success the fresh access +
 * rotated refresh token are persisted and the new access token returned. A 429 means
 * too many requests → keep the session and say so. Any other 4xx means
 * the refresh token is dead → clear the session and return null; a network error is
 * transient → keep the session and return null (the current call 401s just this once).
 *
 * Story 10.19 (AC5) — a 4xx whose body carries `error.code === 'auth.member_terminated'` is the
 * SAME structured termination response the login path returns, so it is forwarded to the
 * registered handler (see `setTerminatedDuringRefreshHandler` above) instead of degrading to a
 * bare, unexplained logout.
 */
async function refreshAccessToken(): Promise<RefreshOutcome> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY)
  if (!refreshToken) return { limited: false, token: null }
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/v1/member/auth/token/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
  } catch {
    return { limited: false, token: null }
  }
  if (res.status === 429) return { limited: true }
  if (!res.ok) {
    if (res.status >= 400 && res.status < 500) {
      // Body-parse is best-effort: an unparseable/empty body still clears the session (the token IS
      // dead either way) and simply cannot carry a termination notice.
      let code: string | undefined
      let details: Record<string, unknown> | undefined
      try {
        const body = (await res.json()) as { error?: { code?: string; details?: unknown } }
        code = body.error?.code
        details =
          body.error?.details && typeof body.error.details === 'object'
            ? (body.error.details as Record<string, unknown>)
            : undefined
      } catch {
        // Not JSON, or no body — fall through with code/details left undefined.
      }
      // Both handlers run even when a SecureStore delete rejects (code review 2026-10-10): the token IS dead
      // either way, and an in-app session left stale here is the exact AL6 (i) failure (⛔ never reaches login).
      try {
        await clearSession()
      } finally {
        if (code === 'auth.member_terminated' && onTerminatedDuringRefresh) {
          onTerminatedDuringRefresh({
            groundLabelKey: typeof details?.ground_label_key === 'string' ? details.ground_label_key : undefined,
            effectiveAt: typeof details?.effective_at === 'string' ? details.effective_at : undefined,
            hasFurtherCommunication:
              details?.further_communication !== undefined &&
              details?.further_communication !== null &&
              typeof details.further_communication === 'object',
            banned: details?.banned === true,
          })
        }
        // Story 6.30 AL6 (i) — every 4xx that comes here, after the termination callback (see `setRefreshRejectedHandler`).
        onRefreshRejected?.()
      }
    }
    return { limited: false, token: null }
  }
  const full = (await res.json()) as StoredSession
  await saveSession({
    accessToken: full.accessToken,
    accessTokenExpiresAt: full.accessTokenExpiresAt,
    refreshToken: full.refreshToken,
    memberId: full.memberId,
    pariwarId: full.pariwarId,
  })
  return { limited: false, token: full.accessToken }
}

/** A stable, persisted device id (generated once, reused across launches). */
export async function getDeviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DEVICE_KEY)
  if (existing) return existing
  const id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  await SecureStore.setItemAsync(DEVICE_KEY, id)
  return id
}
