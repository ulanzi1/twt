// The FIELD WORKER's session storage — Story 13.3a (Task 4.1; AC3, AC7, AC10, AC12).
//
// The `session.ts` shape, beside it (⛔ the member session is edited or reused — TR27: `loadSession()` drops a session without
// `memberId`, so a worker is NEVER stored there). Tokens are SENSITIVE → expo-secure-store under their OWN keys (`twt.fw.*`). The phone's
// stable device id is the member module's (`getDeviceId()` — `twt.deviceId`), reused, never cleared here.
//
// `getWorkerAccessToken({ force })` refreshes when the stored token is within 30 s of its local expiry, or when `force` (the client
// wrapper's ONE retry after a 401 — Task 4.4); ONE refresh in flight; a raw `fetch` to the worker refresh route (⛔ the api-client — no
// import cycle with `lib/field-worker-api.ts`). A refresh answered:
//   · 403 `field_worker.not_active` ⇒ clear + the NOT-ACTIVE handler (the Panel's neutral line on `(auth)/field-worker-refused`);
//   · any other 4xx ⇒ clear + the SESSION-LOST handler (back to the login, ⛔ the ratified line);
//   · a network error ⇒ keep the session (offline is not signed out).
// The two handlers are module-level registrations (the `setTerminatedDuringRefreshHandler` shape) — `worker-session-context.tsx`
// registers them; this module has ⛔ React import. `raiseWorkerNotActive()` / `raiseWorkerSessionLost()` are the ONE way the client
// wrapper raises the same two outcomes.

import * as SecureStore from 'expo-secure-store'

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

export async function saveWorkerSession(s: StoredWorkerSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, s.accessToken),
    SecureStore.setItemAsync(EXPIRES_KEY, s.accessTokenExpiresAt),
    SecureStore.setItemAsync(REFRESH_KEY, s.refreshToken),
    SecureStore.setItemAsync(WORKER_KEY, s.fieldWorkerId),
    SecureStore.setItemAsync(PARIWAR_KEY, s.pariwarId),
  ])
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

/** The worker was refused as not active (403 `field_worker.not_active`): clear, then the refusal notice. */
export async function raiseWorkerNotActive(): Promise<void> {
  try {
    await clearWorkerSession()
  } finally {
    onNotActive?.()
  }
}

/** The worker's session is dead for any other reason (a refused refresh, a 401 after the forced refresh): clear, then sign-in. */
export async function raiseWorkerSessionLost(): Promise<void> {
  try {
    await clearWorkerSession()
  } finally {
    onSessionLost?.()
  }
}

let refreshInFlight: Promise<string | null> | null = null

/** The stored access token as it is — ⛔ refresh (sign-out uses it, so a refusal cannot be raised on the way out — AC12). */
export async function peekWorkerAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_KEY)
}

/** The worker's bearer, refreshed first when near expiry, or always when `force`. `null` when there is none (or the refresh failed). */
export async function getWorkerAccessToken(opts: { force?: boolean } = {}): Promise<string | null> {
  const [token, expiresAt] = await Promise.all([SecureStore.getItemAsync(ACCESS_KEY), SecureStore.getItemAsync(EXPIRES_KEY)])
  if (!token) return null
  const expMs = expiresAt ? Date.parse(expiresAt) : Number.NaN
  const stillValid = Number.isFinite(expMs) && Date.now() < expMs - REFRESH_SKEW_MS
  if (stillValid && opts.force !== true) return token
  if (!refreshInFlight) {
    refreshInFlight = refreshWorkerAccessToken().finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

async function refreshWorkerAccessToken(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY)
  if (!refreshToken) return null
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/v1/field-worker/auth/token/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
  } catch {
    return null
  }
  if (!res.ok) {
    if (res.status >= 400 && res.status < 500) {
      let code: string | undefined
      try {
        code = ((await res.json()) as { error?: { code?: string } }).error?.code
      } catch {
        code = undefined
      }
      if (res.status === 403 && code === NOT_ACTIVE) await raiseWorkerNotActive()
      else await raiseWorkerSessionLost()
    }
    return null
  }
  const full = (await res.json()) as StoredWorkerSession
  await saveWorkerSession({
    accessToken: full.accessToken,
    accessTokenExpiresAt: full.accessTokenExpiresAt,
    refreshToken: full.refreshToken,
    fieldWorkerId: full.fieldWorkerId,
    pariwarId: full.pariwarId,
  })
  return full.accessToken
}
