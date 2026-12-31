// The FIELD WORKER's session context — Story 13.3a (Task 4.2; AC3, AC10, AC11, AC12).
//
// Beside the member `SessionProvider` (⛔ edited — F22's pins stay untouched), between it and `Provider`. Loads the stored worker session
// on mount and exposes:
//   · `signInWorker(full)` — clears the link target (a worker never lands on a member's link), saves, sets the session; ⛔ navigation
//     (the root guard is the worker's ONLY navigator after this — TR30);
//   · `signOutWorker()` — ONE at a time (concurrent calls JOIN: the root guard re-runs its effect while both sessions exist). It waits
//     (BOUNDED) for a refresh already in flight, loads the stored session, CLEARS THE PHONE FIRST (round 2, patch 5: AC12's order is
//     AMENDED BY NAME — the phone no longer waits up to ~45 s on three network legs, and an app killed mid-way no longer restores the
//     session), and THEN ends the login on the server in the BACKGROUND with the credentials it already loaded (module-level, so it
//     survives the provider's unmount): the logout with the STORED token (⛔ `getWorkerAccessToken`: it raises a refusal / session-lost
//     handler on the way out), bounded by `withTimeout`; if that answers 401 — the stored access token has EXPIRED (it lives 15 minutes) —
//     ONE refresh through `refreshWorkerAccessTokenSilently` (decision B of the 13.3a code review; it raises nothing and saves nothing)
//     and the logout is retried with the new token, so the server login really ends. Works offline — AC12. Sign-out may refresh in order
//     to end the server login; it still never raises a refusal. The cost: an app killed DURING the background revoke leaves the server
//     chain live (the exposure that existed before decision B) — but the phone is signed out;
//   · `workerRefusalNotice` / `clearWorkerRefusalNotice` — set by the not-active handler; the root guard routes to
//     `/(auth)/field-worker-refused` and does NOT clear it (a LATCH — AC11's amended row): the refused screen clears it on mount, because
//     clearing it in the guard's own run re-ran the effect while `useSegments()` still said `(field-worker)` and the login replace landed
//     last.
// Every way out (sign-out, a refused refresh, the neutral refusal, a lost session) clears the worker's snapshot and removes the
// `['field-worker', …]` queries. ⛔ `syncAppLanguage` here (TR29 — a worker has no server language; the phone's stored one applies).

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { ApiError, type FieldWorkerSession } from '@twt/api-client'

import { fieldWorkerApi } from './field-worker-api'
import { onAppForeground } from './app-foreground'
import {
  clearAllFieldWorkerPeopleSnapshots,
  clearFieldWorkerPeopleSnapshot,
  clearOtherFieldWorkerPeopleSnapshots,
  purgeStaleFieldWorkerPeopleSnapshots,
} from './field-worker-people-snapshot'
import { clearFieldWorkerSnapshot } from './field-worker-snapshot'
import {
  clearAllFieldWorkerVisitsSnapshots,
  clearFieldWorkerVisitsSnapshot,
  clearOtherFieldWorkerVisitsSnapshots,
  purgeStaleFieldWorkerVisitsSnapshots,
} from './field-worker-visits-snapshot'
import { clearLinkTarget } from './link-target'
import { queryClient } from './query-client'
import {
  clearWorkerSession,
  loadWorkerSession,
  refreshWorkerAccessTokenSilently,
  saveWorkerSession,
  settleWorkerRefresh,
  setWorkerNotActiveHandler,
  setWorkerSessionLostHandler,
  type StoredWorkerSession,
} from './worker-session'

interface WorkerSessionContextValue {
  workerSession: StoredWorkerSession | null
  isLoading: boolean
  signInWorker: (full: FieldWorkerSession) => Promise<void>
  signOutWorker: () => Promise<void>
  /** Set when the server refused the worker as not active (403 `field_worker.not_active`); the root guard consumes it. */
  workerRefusalNotice: boolean
  clearWorkerRefusalNotice: () => void
}

const WorkerSessionContext = createContext<WorkerSessionContextValue | null>(null)

/**
 * Drop everything this phone holds for `fieldWorkerId` (the photos' two folders, the home's snapshot, 13.3b's people copy, 13.3c's visits copy, the queries — and,
 * 13.3c I9, every `['field-worker', …]` MUTATION: `removeQueries` does not reach mutations, so a visit write must not outlive the worker).
 */
function forgetWorker(fieldWorkerId: string | null): void {
  if (fieldWorkerId !== null) {
    clearFieldWorkerSnapshot(fieldWorkerId)
    clearFieldWorkerPeopleSnapshot(fieldWorkerId)
    clearFieldWorkerVisitsSnapshot(fieldWorkerId)
  } else {
    // Code review 2026-12-08: a session that ended with NO worker id to clear by (a wiped SecureStore) leaves no owner for a people copy
    // either, and its key carries the id — so every copy goes; names never wait for a worker who may not come back. 13.3c (AC10): the
    // visits copies too. ⚠ The HOME copy is NOT cleared here (unchanged — its 24 h TTL bounds it; an accepted residual).
    clearAllFieldWorkerPeopleSnapshots()
    clearAllFieldWorkerVisitsSnapshots()
  }
  queryClient.removeQueries({ queryKey: ['field-worker'] })
  // 13.3c (I9) — the `clearOffersCache` walk: the mutations whose key starts `'field-worker'`.
  const mutations = queryClient.getMutationCache()
  for (const m of mutations.getAll()) if (m.options.mutationKey?.[0] === 'field-worker') mutations.remove(m)
  // Story 13.9a (AC12) — a photo of someone's card that a screen could not delete itself. Loaded when needed, as the start-up sweep is
  // (`app/_layout.tsx`): it brings the file system, which nothing else here needs.
  void import('../components/identity-documents/capture-files').then((m) => m.emptyIdentityDocumentCaches()).catch(() => undefined)
}

/**
 * End THIS phone's login on the server (AC12; decision B of the 13.3a code review): the logout with the STORED access token; a 401 means it
 * has expired, so ONE silent refresh and ONE retry with the new token. Every other failure — offline, a timeout, a 5xx, a refused refresh —
 * returns quietly. Runs AFTER the phone is cleared (round 2) and never throws. ⛔ Raises no handler, ⛔ saves nothing.
 */
async function endServerLogin(stored: StoredWorkerSession): Promise<void> {
  try {
    await fieldWorkerApi.logout(stored.accessToken)
    return
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) return
  }
  const fresh = await refreshWorkerAccessTokenSilently(stored.refreshToken)
  if (fresh === null) return
  try {
    await fieldWorkerApi.logout(fresh)
  } catch {
    // Best-effort, as above.
  }
}

export function WorkerSessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [workerSession, setWorkerSession] = useState<StoredWorkerSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [workerRefusalNotice, setWorkerRefusalNotice] = useState(false)
  // The worker NOW — read by the handlers (registered once, at mount) — ⛔ a stale closure.
  const workerIdRef = useRef<string | null>(null)
  // ONE sign-out at a time — overlapping calls join (see `signOutWorker`).
  const signOutInFlight = useRef<Promise<void> | null>(null)

  useEffect(() => {
    let active = true
    loadWorkerSession()
      .then((s) => {
        if (active) {
          // Code review 2026-12-08 (rounds 2–3) — the people copy's 24 hours are enforced at every launch whose session read SUCCEEDS
          // (`loadWorkerSession` rejects on a storage error — no sweep then — and resolves `null` only when a stored value is missing),
          // signed in or not (the worker's home is not on screen when the session is gone, so nothing else would sweep): no session ⇒ no
          // copy has an owner, so all go; a session ⇒ whatever has aged out goes, whichever worker id it carries. A sign-in that finished
          // while this read was pending is respected (the ref): its worker is never "no session".
          // 13.3c (AC10) — the visits copy's OWN sweep, beside the people copy's (there is no shared one).
          if (s === null && workerIdRef.current === null) {
            clearAllFieldWorkerPeopleSnapshots()
            clearAllFieldWorkerVisitsSnapshots()
          } else {
            purgeStaleFieldWorkerPeopleSnapshots(s?.fieldWorkerId ?? workerIdRef.current)
            purgeStaleFieldWorkerVisitsSnapshots(s?.fieldWorkerId ?? workerIdRef.current)
          }
          workerIdRef.current = s?.fieldWorkerId ?? null
          setWorkerSession(s)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // …and at every return to the foreground: a process the OS keeps alive for days never remounts the home, so without this a copy
  // written on day 1 would sit in plaintext on day 4. Reads the worker NOW (the ref), ⛔ a closure.
  useEffect(
    () =>
      onAppForeground(() => {
        purgeStaleFieldWorkerPeopleSnapshots(workerIdRef.current)
        purgeStaleFieldWorkerVisitsSnapshots(workerIdRef.current) // 13.3c (AC10)
      }),
    [],
  )

  useEffect(() => {
    setWorkerNotActiveHandler(() => {
      forgetWorker(workerIdRef.current)
      workerIdRef.current = null
      setWorkerSession(null)
      setWorkerRefusalNotice(true)
    })
    setWorkerSessionLostHandler(() => {
      forgetWorker(workerIdRef.current)
      workerIdRef.current = null
      setWorkerSession(null)
    })
    return () => {
      setWorkerNotActiveHandler(null)
      setWorkerSessionLostHandler(null)
    }
  }, [])

  // Stable identities (the root guard's effect lists them as deps — a fresh function each render would re-run it).
  const signInWorker = useCallback(async (full: FieldWorkerSession): Promise<void> => {
    clearLinkTarget()
    const s: StoredWorkerSession = {
      accessToken: full.accessToken,
      accessTokenExpiresAt: full.accessTokenExpiresAt,
      refreshToken: full.refreshToken,
      fieldWorkerId: full.fieldWorkerId,
      pariwarId: full.pariwarId,
    }
    // A different worker on this phone than the last one ⇒ the last one's snapshot goes.
    if (workerIdRef.current !== null && workerIdRef.current !== s.fieldWorkerId) forgetWorker(workerIdRef.current)
    // …and NO other worker's people copy outlives this sign-in — the previous worker may be one this phone has already forgotten (a
    // launch that found no session cleared them, a wiped store did not): only the incoming worker's own copy may stay.
    clearOtherFieldWorkerPeopleSnapshots(s.fieldWorkerId)
    clearOtherFieldWorkerVisitsSnapshots(s.fieldWorkerId) // 13.3c (AC10)
    await saveWorkerSession(s)
    workerIdRef.current = s.fieldWorkerId
    setWorkerRefusalNotice(false)
    setWorkerSession(s)
  }, [])

  const signOutWorker = useCallback((): Promise<void> => {
    if (signOutInFlight.current !== null) return signOutInFlight.current
    const run = (async (): Promise<void> => {
      // A refresh already in flight rotates the token this sign-out is about to present: wait for it (BOUNDED — a pinned one never holds us).
      await settleWorkerRefresh()
      const stored = await loadWorkerSession()
      // The phone FIRST: nothing below can leave it signed in, whatever the network does or whenever the app is killed.
      await clearWorkerSession()
      forgetWorker(stored?.fieldWorkerId ?? workerIdRef.current)
      workerIdRef.current = null
      setWorkerSession(null)
      // THEN the server, in the background, with the credentials loaded above.
      if (stored !== null) void endServerLogin(stored).catch(() => undefined)
    })()
    signOutInFlight.current = run
    const release = (): void => {
      if (signOutInFlight.current === run) signOutInFlight.current = null
    }
    void run.then(release, release)
    return run
  }, [])

  const clearWorkerRefusalNotice = useCallback(() => setWorkerRefusalNotice(false), [])

  return (
    <WorkerSessionContext.Provider
      value={{
        workerSession,
        isLoading,
        signInWorker,
        signOutWorker,
        workerRefusalNotice,
        clearWorkerRefusalNotice,
      }}
    >
      {children}
    </WorkerSessionContext.Provider>
  )
}

export function useWorkerSession(): WorkerSessionContextValue {
  const ctx = useContext(WorkerSessionContext)
  if (!ctx) throw new Error('useWorkerSession must be used inside a WorkerSessionProvider')
  return ctx
}
