// May Home show the three cards that ask for the membership fee? — the ONE gate (Story 3.19b, AC3; Decision `2026-12-23-620` option A,
// `-621` DL3 A).
//
// ⭐ A GRIEVING FAMILY IS NEVER ASKED FOR THE FEE ON THE PHONE OF A MEMBER WHO DIED. From the day a claim for the member's death is filed
// until a District Admin finds the member alive and innocent, Home shows none of the three fee cards (`-620` item 2): the never-paid
// "Membership fee" card (`JoiningFeeHomeCard`, `fee_later`), the renewal card where the fee is required, and the paid-member
// "Membership fee" card while the fee is optional (both `RenewalStatusWidget`). ⚠ The cost the Panel accepted: a LIVING member wrongly
// reported dead, where the fee is required, gets no in-app warning and no button to pay until the finding.
//
// HOW: one member read (`GET /api/v1/member/vyawastha-shulk/home-cards` → `{ feeCards }`) — `false` exactly while a death report stands
// (the server's ONE predicate). Each card shows only when `feeCardsShown` is true; ⛔ a Home-level gate (each card hides itself).
//
// FAIL-CLOSED, FRESH-ONLY (DL3 A — the 12.4 gate's shape, `useOfferSection`): a card may show only when the LATEST read in THIS process
// succeeded with `feeCards: true` (⛔ `data?.feeCards` alone: TanStack keeps the old data through a failed re-read — the 12.4 TR13 trap;
// ⛔ a persisted value). Loading, an error, a timeout, a 4xx, a body that fails the schema: no card. ⚠ That is a named DEPARTURE in a
// failure mode, recorded as `3.19b-D2`: for ANY member, reported or not, the fee cards appear only after one round trip on every mount,
// and not at all while the read fails (`-584` Q2 (d1), `-586` item 2, `-588` Q4 A do not hold in that failure).
//
// ⚠ IN-FLIGHT RE-READ (BigDev 2026-12-23: "Show; name it" — `-621` dated line item 3; named costs, ⛔ a rule): after a fresh `true`, a
// re-read in flight keeps `status: 'success'`, so the cards keep showing for that one round trip (≤ the read timeout) — ⛔ gated on
// `fetchStatus` (the cards would blink off on every focus for every member). Its two costs: (1) a family that files the claim in this
// app and returns to Home can see a card until the re-read answers `false`; (2) a claim filed elsewhere (helpline, staff) while Home
// stays on screen is learned only at the next focus / foreground / mount — until then the cards show (the `useOfferSection` model).
//
// RETRY (the 12.4 rule): ⛔ while `true` is held (a retry would keep `status: 'success'` and the cards up past the failure); while
// nothing is shown, ONE retry — ⛔ on a 4xx, ⛔ on a timeout.
// RE-READ: on mount, when the screen gains focus (`useFocusEffect`) and when the app returns to the foreground (`AppState` 'active') —
// `cancelRefetch: false` (a second call JOINS a running read), ⛔ a disabled read (v5's `refetch` ignores `enabled`).
// NEVER STORED: `gcTime: 0` (`fee-cards-cache.ts`); cleared at the four account-change sites (`lib/session-context.tsx`).
// ⛔ A feature flag, an env read or a setting. ⛔ New member words: the cards are simply absent (`-620` "Not decided here").

import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import type { VyawasthaShulkHomeCardsResponse } from '@twt/contracts'
import { useFocusEffect } from 'expo-router'

import { memberAuth } from '../../lib/member-api'
import { useSession } from '../../lib/session-context'
import { KnownPeopleReadTimeout, withReadTimeout } from '../known-people/useKnownPeopleQueries'
import { FEE_CARDS_CACHE_OPTIONS, feeCardsKey } from './fee-cards-cache'

/** DL3 A / TR13 — from the query's LATEST outcome: only a success carrying `feeCards: true` shows the cards. */
export function feeCardsShownFrom(q: {
  readonly status: 'pending' | 'error' | 'success'
  readonly data: VyawasthaShulkHomeCardsResponse | undefined
}): boolean {
  return q.status === 'success' && q.data !== undefined && q.data.feeCards === true
}

/** The gate: may Home show the three fee cards for the session member right now? */
export function useFeeCardsGate(): { readonly feeCardsShown: boolean } {
  const { session, isLoading } = useSession()
  const pariwarId = isLoading ? undefined : session?.pariwarId
  const memberId = isLoading ? undefined : session?.memberId
  const enabled = typeof pariwarId === 'string' && typeof memberId === 'string'
  const client = useQueryClient()
  const key = feeCardsKey(pariwarId, memberId)
  const q = useQuery<VyawasthaShulkHomeCardsResponse>({
    ...FEE_CARDS_CACHE_OPTIONS,
    queryKey: key,
    queryFn: ({ signal }) => withReadTimeout(signal, (s) => memberAuth.vyawasthaShulkHomeCards(s)),
    enabled,
    retry: (failureCount: number, error: unknown) => {
      if (error instanceof KnownPeopleReadTimeout) return false
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
      if (client.getQueryData<VyawasthaShulkHomeCardsResponse>(key)?.feeCards === true) return false
      return failureCount < 1
    },
  })
  const { refetch } = q
  const reread = useCallback(() => {
    if (enabled) void refetch({ cancelRefetch: false })
  }, [enabled, refetch])
  useFocusEffect(reread)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reread()
    })
    return () => sub.remove()
  }, [reread])
  return { feeCardsShown: feeCardsShownFrom(q) }
}
