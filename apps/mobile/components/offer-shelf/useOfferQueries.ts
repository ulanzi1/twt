// The member's partner offers — TanStack Query hooks (Story 12.3, Task 8; `2026-12-01-538` QE5, QE12 A, QE15, QE24).
//
// ⭐ ⛔ NO call before the session has loaded: every hook is `enabled` only once the session's pariwarId and memberId are strings.
// Every read is BOUNDED by `withReadTimeout` (the API client has no transport timeout). A 4xx is ⛔ retried. The two writes run through
// `withTimeout` (CALL_TIMEOUT_MS): a timeout is an UNKNOWN outcome, ⛔ a failure ([[feedback_timeout_is_unknown_outcome_not_failure]]) —
// the screen locks Back / retry until it is answered, and a retry reuses the SAME Idempotency-Key (the server derives the same lead id
// from it, so a retry can never record a second interest). `onSettled` does ⛔ RETURN its invalidate (a stalled refetch would hold the
// button busy — the nominee-links lesson).
// ⭐ Code review 2026-12-01 P5 — the home tab mounts ONCE per app process and the app's query client never refetches on focus or
// reconnect (`lib/query-client.ts`), so a shelf read at launch stayed until the process died: an offer the Trust ended, and a member
// since frozen or death-reported, kept their cards (QE6's server-side suppression never reached a screen that did not ask). That reason
// is KEPT; Story 12.4 (`2026-12-02-542` QE3 item 2) MOVED the mechanism: the GATE (`useOfferSection`) re-reads on foreground and on
// focus, and the shelf is read again only after the gate has just answered `true` again (`OfferShelf`'s `gateUpdatedAt` effect —
// `cancelRefetch: false`, a second call JOINS the running fetch). So the shelf observer has ⛔ listener of its own: a freeze is learned
// by the gate BEFORE any offer call, and a `false` unmounts the shelf instead of re-reading it. `useShelfOffer` is the PASSIVE reader of
// the same cache (the partner's-page step, P4): no fetch, no listener. ⚠ Since 12.4 the home shelf's observer MAY unmount while the step
// is pushed (the gate said no, or did not answer); the step's own disabled observer still holds the data it read.

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import { MEMBER_OFFERS_ERROR_CODES as CODES, type MemberOfferInterestRequest, type MemberOfferShelfItem } from '@twt/contracts'

import { CALL_TIMEOUT_MS, CallTimeoutError, withTimeout } from '../../lib/with-timeout'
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

/** Story 12.4 (TR2) — the session's ids are loaded: v5's `refetch` ignores `enabled`, so a refetch from outside the hook checks this. */
export function useOffersReady(): boolean {
  return useIds().ready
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

/** What a failed "show interest" press means, and whether the press's Idempotency-Key must be KEPT (code review 2026-12-01, P1). */
export interface InterestFailure {
  readonly outcome: 'unknown' | 'busy' | 'changed' | 'already' | 'gone'
  readonly keepKey: boolean
  /**
   * Back is HELD — and only for a TIMEOUT, the one unknown outcome the rule names ([[feedback_timeout_is_unknown_outcome_not_failure]]).
   * A dropped connection, a 2xx whose body is not JSON (a captive portal) or does not fit the schema is "unknown" too, so the key is kept
   * and "Check again" is offered — but it can come back the SAME way every time, and holding Back there would trap the member on the
   * form with no exit (second-pass review of the patch round).
   */
  readonly holdBack: boolean
}

/**
 * ⛔ "No longer available" is the answer to a 404 and to NOTHING else. An answer that never came (a timeout, a dropped connection —
 * any non-`ApiError`) and a 409 `idempotency_in_progress` (the first request with this key is still running) are UNKNOWN outcomes:
 * the interest may be recorded, so the SAME key is kept and "Check again" reuses it. A 503 `offer_busy`, any other 5xx and a 429 are
 * answered refusals of THIS attempt: "try again", the same key (the server answers a repeat with the first answer, never a second
 * lead). Any other refusal (a 400, a 401) says nothing about the offer: "try again" with a fresh key.
 */
export function interestFailure(error: unknown): InterestFailure {
  if (error instanceof CallTimeoutError) return { outcome: 'unknown', keepKey: true, holdBack: true }
  if (!(error instanceof ApiError)) return { outcome: 'unknown', keepKey: true, holdBack: false }
  if (error.code === CODES.idempotencyInProgress) return { outcome: 'unknown', keepKey: true, holdBack: false }
  if (error.code === CODES.offerBusy || error.status === 429 || error.status >= 500) return { outcome: 'busy', keepKey: true, holdBack: false }
  if (error.code === CODES.detailsChanged) return { outcome: 'changed', keepKey: false, holdBack: false }
  if (error.code === CODES.interestAlreadyShown) return { outcome: 'already', keepKey: false, holdBack: false }
  if (error.code === CODES.offerNotFound || error.code === CODES.offerRouteMismatch) return { outcome: 'gone', keepKey: false, holdBack: false }
  return { outcome: 'busy', keepKey: false, holdBack: false }
}

function shelfQueryOptions(pariwarId: string | undefined, memberId: string | undefined) {
  return {
    ...OFFERS_CACHE_OPTIONS,
    queryKey: offersShelfKey(pariwarId, memberId),
    queryFn: ({ pageParam, signal }: { pageParam: string | undefined; signal: AbortSignal }) =>
      withReadTimeout(signal, (s) => offersApi.shelf(pageParam !== undefined ? { cursor: pageParam } : {}, { signal: s })),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last: { next_cursor: string | null }) => last.next_cursor ?? undefined,
    retry: retryOffers,
  }
}

/**
 * The shelf, page by page (QE2) — `next_cursor: null` ends it. ⛔ A focus or foreground listener of its own: it is re-read only after the
 * gate's fresh `true` (Story 12.4 — see the header and `OfferShelf`).
 */
export function useOfferShelfQuery() {
  const { pariwarId, memberId, ready } = useIds()
  return useInfiniteQuery({ ...shelfQueryOptions(pariwarId, memberId), enabled: ready })
}

/**
 * One offer as the shelf's CACHE holds it — `undefined` when the shelf is not loaded or no longer lists it (P4). ⛔ A fetch, ⛔ a
 * listener: a disabled observer of the shelf's own query. ⚠ Story 12.4 — the home shelf may now UNMOUNT while this step is pushed (the
 * gate said no, or did not answer); this observer is then the one keeping the data, and a definite no clears it (`clearOffersCache`).
 */
export function useShelfOffer(moduleId: string): MemberOfferShelfItem | undefined {
  const { pariwarId, memberId } = useIds()
  const q = useInfiniteQuery({ ...shelfQueryOptions(pariwarId, memberId), enabled: false })
  return q.data?.pages.flatMap((p) => p.items).find((i) => i.module_id === moduleId)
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
