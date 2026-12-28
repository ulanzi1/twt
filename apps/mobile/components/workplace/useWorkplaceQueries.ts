// The workplace reads (Story 6.36a, Task 5; AC3, AC3b) — TanStack Query hooks over the member-auth SDK.
//
// · Every key is namespaced by `pariwarId` AND `memberId` (⛔ a cache shared across the accounts a phone has held — the
//   repo-wide persisted-cache item), and every hook is `enabled` only once the session has loaded. ⚠ A DISABLED v5 query
//   has `isLoading === false` and `data === undefined` — a screen branches its loading state on `isPending` (true until
//   data exists), ⛔ on `isLoading`, or a cold start renders the ERROR branch while the session hydrates.
// · The SEARCH results and the HISTORY are `gcTime: 0` — the Provider's dehydrate filter reads that as *"⛔ never persist
//   this to MMKV"* (`components/Provider.tsx`): the search is transient, and the history carries the member's own typed
//   workplace name. The district list (non-PII, per Pariwar) persists as usual.
// · The search is DEBOUNCED by the caller and CANCELLED when superseded: TanStack aborts the previous key's `signal`,
//   which the SDK hands to `fetch`. Each `q` is its own key, so the PREVIOUS rows are kept as `placeholderData` while
//   the next ones load (review 2026-10-15 R2-8) — the list dims instead of remounting on every keystroke. Placeholder
//   data is ⛔ never written to the cache, so the `gcTime: 0` marker still covers everything persisted.

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type { WorkplaceSearchParams } from '@twt/api-client'
import type { WorkplaceDistrictsResponse, WorkplaceKindWire, WorkplaceSearchResponse } from '@twt/contracts'

import { memberAuth } from '../../lib/member-api'
import { useSession } from '../../lib/session-context'

/** ⛔ Persisted to MMKV (the Provider's `gcTime: 0` marker). */
const TRANSIENT = { gcTime: 0, staleTime: 0 } as const

export const workplaceKeys = {
  all: ['workplace'] as const,
  districts: (pariwarId: string | undefined, memberId: string | undefined) => ['workplace', pariwarId, memberId, 'districts'] as const,
  search: (pariwarId: string | undefined, memberId: string | undefined, district: string | null, kind: WorkplaceKindWire | null, q: string) =>
    ['workplace', pariwarId, memberId, 'search', district, kind, q] as const,
  history: (pariwarId: string | undefined, memberId: string | undefined) => ['workplace', pariwarId, memberId, 'history'] as const,
}

/**
 * Story 13.9 — whose session reads the list: absent ⇒ the member's own. A field worker filling in for someone reads it on THEIR session, so the
 * calls, the keys and what enables them come together (TR17: a picker left on the member's `enabled` loads for ever in the worker's app).
 * ⚠ `searchKey` keeps the district and the kind at indexes 4 and 5 (`placeholderData` below reads them there).
 */
export interface WorkplaceReads {
  readonly enabled: boolean
  readonly districtsKey: readonly unknown[]
  readonly searchKey: (district: string | null, kind: WorkplaceKindWire | null, q: string) => readonly unknown[]
  readonly districts: () => Promise<WorkplaceDistrictsResponse>
  readonly search: (params: WorkplaceSearchParams, opts: { signal?: AbortSignal }) => Promise<WorkplaceSearchResponse>
  /** The caller's own cache rules, over the ones below (a worker's phone keeps nothing: `REGISTRATION_DRAFT_QUERY_OPTIONS`). */
  readonly options: Readonly<Record<string, unknown>>
}

/** The Pariwar's LISTED districts + whether it has a list at all (`hasList: false` ⇒ the free-text box — SW7). */
export function useWorkplaceDistrictsQuery(reads?: WorkplaceReads) {
  const { session } = useSession()
  return useQuery({
    queryKey: reads?.districtsKey ?? workplaceKeys.districts(session?.pariwarId, session?.memberId),
    queryFn: () => (reads ? reads.districts() : memberAuth.workplaceDistricts()),
    enabled: reads ? reads.enabled : Boolean(session?.pariwarId),
    staleTime: 10 * 60 * 1000,
    ...reads?.options,
  })
}

const OWN_SEARCH: Pick<WorkplaceReads, 'search'> = { search: (params, opts) => memberAuth.workplaceSearch(params, opts) }

/** One district's listed schools or offices, searched SERVER-side, page by page (SW4). */
export function useWorkplaceSearchQuery(district: string | null, kind: WorkplaceKindWire | null, q: string, reads?: WorkplaceReads) {
  const { session } = useSession()
  return useInfiniteQuery({
    queryKey: reads?.searchKey(district, kind, q) ?? workplaceKeys.search(session?.pariwarId, session?.memberId, district, kind, q),
    queryFn: ({ pageParam, signal }) =>
      (reads ?? OWN_SEARCH).search({ district: district!, kind: kind!, q, ...(pageParam !== undefined ? { cursor: pageParam } : {}) }, { signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: (reads ? reads.enabled : Boolean(session?.pariwarId)) && district !== null && kind !== null,
    // The previous `q`'s rows stay (dimmed — `isPlaceholderData`) while the next ones load (R2-8).
    // The previous rows stay ONLY across a change of `q` in the SAME district and kind — another district's rows would
    // otherwise show, dimmed, until the new page lands (fix-diff review R2-8b). The key: [...,'search', district, kind, q].
    placeholderData: (previousData, previousQuery) =>
      previousQuery !== undefined && previousQuery.queryKey[4] === district && previousQuery.queryKey[5] === kind ? previousData : undefined,
    ...TRANSIENT,
    ...reads?.options,
  })
}

/**
 * The member's OWN posting history, newest first, page by page (AC3b; review 2026-10-15 — ⛔ only the first page).
 * ⛔ Persisted (it carries the member's typed text). An invalidation (a save) refetches from the FIRST page, so the new
 * row is at the top (AC6).
 */
export function usePostingHistoryQuery() {
  const { session } = useSession()
  return useInfiniteQuery({
    queryKey: workplaceKeys.history(session?.pariwarId, session?.memberId),
    queryFn: ({ pageParam }) => memberAuth.postingHistory(pageParam !== undefined ? { cursor: pageParam } : undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: Boolean(session?.pariwarId),
    ...TRANSIENT,
  })
}
