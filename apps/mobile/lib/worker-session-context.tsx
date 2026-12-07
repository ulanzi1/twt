// The FIELD WORKER's session context — Story 13.3a (Task 4.2; AC3, AC10, AC11, AC12).
//
// Beside the member `SessionProvider` (⛔ edited — F22's pins stay untouched), between it and `Provider`. Loads the stored worker session
// on mount and exposes:
//   · `signInWorker(full)` — clears the link target (a worker never lands on a member's link), saves, sets the session; ⛔ navigation
//     (the root guard is the worker's ONLY navigator after this — TR30);
//   · `signOutWorker()` — the server logout with the STORED token (⛔ `getWorkerAccessToken`, which could refresh first and raise a
//     refusal), bounded by `withTimeout`, then a LOCAL clear regardless (works offline — AC12);
//   · `workerRefusalNotice` / `clearWorkerRefusalNotice` — set by the not-active handler; the root guard routes to
//     `/(auth)/field-worker-refused` and clears it at once (the `terminationNotice` pattern).
// Every way out (sign-out, a refused refresh, the neutral refusal, a lost session) clears the worker's snapshot and removes the
// `['field-worker', …]` queries. ⛔ `syncAppLanguage` here (TR29 — a worker has no server language; the phone's stored one applies).

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import type { FieldWorkerSession } from '@twt/api-client'

import { fieldWorkerApi } from './field-worker-api'
import { clearFieldWorkerSnapshot } from './field-worker-snapshot'
import { clearLinkTarget } from './link-target'
import { queryClient } from './query-client'
import {
  clearWorkerSession,
  loadWorkerSession,
  saveWorkerSession,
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

/** Drop everything this phone holds for `fieldWorkerId` (the snapshot and the worker's queries). */
function forgetWorker(fieldWorkerId: string | null): void {
  if (fieldWorkerId !== null) clearFieldWorkerSnapshot(fieldWorkerId)
  queryClient.removeQueries({ queryKey: ['field-worker'] })
}

export function WorkerSessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [workerSession, setWorkerSession] = useState<StoredWorkerSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [workerRefusalNotice, setWorkerRefusalNotice] = useState(false)
  // The worker NOW — read by the handlers (registered once, at mount) — ⛔ a stale closure.
  const workerIdRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    loadWorkerSession()
      .then((s) => {
        if (active) {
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
    await saveWorkerSession(s)
    workerIdRef.current = s.fieldWorkerId
    setWorkerRefusalNotice(false)
    setWorkerSession(s)
  }, [])

  const signOutWorker = useCallback(async (): Promise<void> => {
    const stored = await loadWorkerSession()
    if (stored !== null) {
      try {
        await fieldWorkerApi.logout(stored.accessToken)
      } catch {
        // Best-effort server revoke (offline, a timeout, an expired token); clear locally regardless.
      }
    }
    await clearWorkerSession()
    forgetWorker(stored?.fieldWorkerId ?? workerIdRef.current)
    workerIdRef.current = null
    setWorkerSession(null)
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
