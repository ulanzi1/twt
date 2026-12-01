// The member's partner offers — TanStack Query hooks (Story 12.3, Task 8; `2026-12-01-538` QE5, QE12 A, QE15, QE24).
//
// ⭐ ⛔ NO call before the session has loaded: every hook is `enabled` only once the session's pariwarId and memberId are strings.
// Every read is BOUNDED by `withReadTimeout` (the API client has no transport timeout). A 4xx is ⛔ retried. The two writes run through
// `withTimeout` (CALL_TIMEOUT_MS): a timeout is an UNKNOWN outcome, ⛔ a failure ([[feedback_timeout_is_unknown_outcome_not_failure]]) —
// the screen locks Back / retry until it is answered, and a retry reuses the SAME Idempotency-Key (the server derives the same lead id
// from it, so a retry can never record a second interest). `onSettled` does ⛔ RETURN its invalidate (a stalled refetch would hold the
// button busy — the nominee-links lesson).

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import type { MemberOfferInterestRequest } from '@twt/contracts'

import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { offersApi } from '../../lib/offers-api'
import { useSession } from '../../lib/session-context'
import { KnownPeopleReadTimeout, withReadTimeout } from '../known-people/useKnownPeopleQueries'
import { countBatches, type OfferCountEvent } from './offers'
import { OFFERS_CACHE_OPTIONS, OFFERS_MUTATION_OPTIONS, offerInterestFormKey, offerInterestsKey, offersShelfKey } from './offers-cache'

function useIds() {
  const { session, isLoading } = useSession()
  const pariwarId = isLoading ? undefined : session?.pariwarId
  const memberId = isLoading ? undefined : session?.memberId
  return { pariwarId, memberId, ready: typeof pariwarId === 'string' && typeof memberId === 'string' }
}

/** ⛔ A 4xx is retried (a refusal settles at once); ⛔ a timeout; anything else twice. */
export function retryOffers(failureCount: number, error: unknown): boolean {
  if (error instanceof KnownPeopleReadTimeout) return false
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
  return failureCount < 2
}

/** The server's error code (or undefined). */
export function offerErrorCode(error: unknown): string | undefined {
  return error instanceof ApiError ? error.code : undefined
}

/** The shelf, page by page (QE2) — `next_cursor: null` ends it. */
export function useOfferShelfQuery() {
  const { pariwarId, memberId, ready } = useIds()
  return useInfiniteQuery({
    ...OFFERS_CACHE_OPTIONS,
    queryKey: offersShelfKey(pariwarId, memberId),
    queryFn: ({ pageParam, signal }) =>
      withReadTimeout(signal, (s) => offersApi.shelf(pageParam !== undefined ? { cursor: pageParam } : {}, { signal: s })),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: ready,
    retry: retryOffers,
  })
}

/** The four details and the digest for one `trust_sends` offer — ⛔ persisted (`gcTime: 0`). */
export function useInterestFormQuery(moduleId: string) {
  const { pariwarId, memberId, ready } = useIds()
  return useQuery({
    ...OFFERS_CACHE_OPTIONS,
    queryKey: offerInterestFormKey(pariwarId, memberId, moduleId),
    queryFn: ({ signal }) => withReadTimeout(signal, (s) => offersApi.interestForm(moduleId, { signal: s })),
    enabled: ready && moduleId !== '',
    retry: retryOffers,
  })
}

/** The member's interests (also on ended offers), page by page. */
export function useOfferInterestsQuery() {
  const { pariwarId, memberId, ready } = useIds()
  return useInfiniteQuery({
    ...OFFERS_CACHE_OPTIONS,
    queryKey: offerInterestsKey(pariwarId, memberId),
    queryFn: ({ pageParam, signal }) =>
      withReadTimeout(signal, (s) => offersApi.interests(pageParam !== undefined ? { cursor: pageParam } : {}, { signal: s })),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: ready,
    retry: retryOffers,
  })
}

/** Show interest — one press, one key; a retry after an unknown outcome passes the SAME key. */
export function useShowInterest(moduleId: string) {
  const qc = useQueryClient()
  const { pariwarId, memberId } = useIds()
  return useMutation({
    ...OFFERS_MUTATION_OPTIONS,
    mutationFn: (input: { body: MemberOfferInterestRequest; idempotencyKey: string }) =>
      withTimeout(offersApi.showInterest(moduleId, input.body, input.idempotencyKey), CALL_TIMEOUT_MS),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: offersShelfKey(pariwarId, memberId) })
      void qc.invalidateQueries({ queryKey: offerInterestsKey(pariwarId, memberId) })
    },
  })
}

/** Withdraw an interest (by offer — the lead id never reaches the app). */
export function useWithdrawInterest() {
  const qc = useQueryClient()
  const { pariwarId, memberId } = useIds()
  return useMutation({
    ...OFFERS_MUTATION_OPTIONS,
    mutationFn: (input: { moduleId: string; idempotencyKey: string }) =>
      withTimeout(offersApi.withdraw(input.moduleId, input.idempotencyKey), CALL_TIMEOUT_MS),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: offersShelfKey(pariwarId, memberId) })
      void qc.invalidateQueries({ queryKey: offerInterestsKey(pariwarId, memberId) })
    },
  })
}

/** The partner's page, after the server's re-check — the URL is used once and ⛔ kept. */
export function usePartnerPage(moduleId: string) {
  return useMutation({
    ...OFFERS_MUTATION_OPTIONS,
    mutationFn: () => withTimeout(offersApi.partnerPage(moduleId), CALL_TIMEOUT_MS),
  })
}

/** QE12 A — fire-and-forget card counts, in batches of ≤ 20. A failure is dropped (the batch carries no member-meaningful answer). */
export function reportOfferCounts(events: readonly OfferCountEvent[]): void {
  for (const batch of countBatches(events)) void offersApi.counts(batch).catch(() => undefined)
}
