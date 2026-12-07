// The field worker's API client — Story 13.3a (Task 4.4; AC3, AC10, AC12). The `@twt/api-client` worker client on the worker's OWN
// bearer (`getWorkerAccessToken` — a worker 401 can never call the member refresh), every call WRAPPED:
//   · 403 `field_worker.not_active` ⇒ `raiseWorkerNotActive()` (clear + the refusal notice — the Panel's neutral line, `-555` Q2 A);
//   · 401 ⇒ ONE `getWorkerAccessToken({ force: true })` and ONE retry; still 401 (or no token) ⇒ `raiseWorkerSessionLost()` (back to the
//     sign-in, ⛔ the ratified line — it is ONLY for 403 `field_worker.not_active`);
//   · everything else (offline, a timeout, a schema mismatch) passes through unchanged — the caller decides (AC10).
// Every call is bounded by `withTimeout(…, CALL_TIMEOUT_MS)` (the transport has none).

import { ApiError, createFieldWorkerClient, type FieldWorkerClient, type FieldWorkerHome, type FieldWorkerSession } from '@twt/api-client'

import { CALL_TIMEOUT_MS, withTimeout } from './with-timeout'
import { getWorkerAccessToken, raiseWorkerNotActive, raiseWorkerSessionLost } from './worker-session'

const baseUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

const client: FieldWorkerClient = createFieldWorkerClient({ baseUrl, getAccessToken: () => getWorkerAccessToken() })

const NOT_ACTIVE = 'field_worker.not_active'

export function isWorkerNotActive(e: unknown): boolean {
  return e instanceof ApiError && e.status === 403 && e.code === NOT_ACTIVE
}

/** Run a guarded worker call with the 403 / 401 rules above. */
export async function workerCall<T>(fn: (c: FieldWorkerClient) => Promise<T>): Promise<T> {
  try {
    return await withTimeout(fn(client), CALL_TIMEOUT_MS)
  } catch (e) {
    if (isWorkerNotActive(e)) {
      await raiseWorkerNotActive()
      throw e
    }
    if (!(e instanceof ApiError) || e.status !== 401) throw e
    const token = await getWorkerAccessToken({ force: true })
    if (token === null) {
      await raiseWorkerSessionLost()
      throw e
    }
    try {
      return await withTimeout(fn(client), CALL_TIMEOUT_MS)
    } catch (e2) {
      if (isWorkerNotActive(e2)) await raiseWorkerNotActive()
      else if (e2 instanceof ApiError && e2.status === 401) await raiseWorkerSessionLost()
      throw e2
    }
  }
}

export const fieldWorkerApi = {
  /** The worker's own district and code. */
  me: (): Promise<FieldWorkerHome> => workerCall((c) => c.me()),
  /** The worker's Pariwar choice (public — the select token; ⛔ the 401 retry: there is no session yet). */
  selectPariwar: (selectToken: string, pariwarId: string): Promise<FieldWorkerSession> =>
    withTimeout(client.selectPariwar(selectToken, pariwarId), CALL_TIMEOUT_MS),
  /** Revoke this phone's chain with the STORED token (AC12). */
  logout: (accessToken: string): Promise<void> => withTimeout(client.logout(accessToken), CALL_TIMEOUT_MS),
}
