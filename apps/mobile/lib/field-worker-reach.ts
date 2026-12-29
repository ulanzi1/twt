// "Cannot reach this person" — the phone's pure rules (Story 13.6a, Task 4; AC5; I3).
//   · `reachFailure` — what a failed press means: the line it shows and whether the SAME key is resent. The unknown / busy / session classes are the visit
//     form's own (`visitFailure` — F9), so a timeout is UNKNOWN here too, ⛔ "failed";
//   · `withReach` — the cached pages with ONE line's `reach` replaced by the server's answer (⛔ a refetch: every loaded page is an audit line and up to 25
//     decrypts). Every other page keeps its identity, so only page 1's own change re-saves the offline copy (F7).

import type { InfiniteData } from '@tanstack/react-query'
import { ApiError, type FieldWorkerPeoplePage, type FieldWorkerPersonLine } from '@twt/api-client'

import { visitFailure } from './field-worker-visit-form'

export type ReachAct = 'ask' | 'withdraw'

export interface ReachFailure {
  /**
   * `unknown` / `busy` — "Try again" resends the same key; `changed` — the server knows better than this list: refetch, and say so at PAGE level (the refetch
   * takes the button away, and words inside the row would go with it); `unavailable` — the list itself is off, the page has its own line; `session` —
   * `workerCall` raised it.
   */
  readonly line: 'unknown' | 'busy' | 'changed' | 'unavailable' | 'limit' | 'error' | 'session'
  readonly keepKey: boolean
}

/** What a press came to: the line's `reach` from the server's answer, or why not. */
export type ReachOutcome = { readonly reach: FieldWorkerPersonLine['reach'] } | { readonly failure: ReachFailure }

export function reachFailure(err: unknown): ReachFailure {
  const base = visitFailure(err)
  if (base.line === 'unknown' || base.line === 'busy' || base.line === 'session') return { line: base.line, keepKey: base.keepKey }
  const { status, code } = err as ApiError
  if (status === 404 && code === 'field_worker.people_unavailable') return { line: 'unavailable', keepKey: false }
  if (status === 404 || status === 409) return { line: 'changed', keepKey: false }
  if (status === 422 && code === 'field_worker.reach_check_limit') return { line: 'limit', keepKey: false }
  return { line: 'error', keepKey: false }
}

/** The people query as the cache holds it: each page with its own arrival stamp. */
export type CachedPeople = InfiniteData<FieldWorkerPeoplePage & { readonly fetchedAt: string }, string | null>

/** The cached infinite query with `attributionId`'s `reach` replaced; `undefined` (nothing cached) stays so. */
export function withReach(data: CachedPeople | undefined, attributionId: string, reach: FieldWorkerPersonLine['reach']): CachedPeople | undefined {
  if (data === undefined) return data
  return {
    ...data,
    pages: data.pages.map((p) =>
      p.items.some((l) => l.attributionId === attributionId)
        ? // I3 — never put a trace on a line this phone shows without a name.
          { ...p, items: p.items.map((l) => (l.attributionId === attributionId && l.name !== null ? { ...l, reach } : l)) }
        : p,
    ),
  }
}
