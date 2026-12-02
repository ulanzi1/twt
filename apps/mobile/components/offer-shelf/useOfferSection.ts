// Is there a partner-offers section on this member's home right now? — the ONE gate (Story 12.4, Task 3; Decision `2026-12-02-542`
// QE1 B, QE3, QE4, QE5, QE7, QE9).
//
// ⭐ THE TRUST DOES NOT MARKET TO GRIEVING FAMILIES; ABSENCE IS THE ARCHITECTURAL COMMITMENT, NOT COSMETIC CONCEALMENT. Once a claim
// names a member as deceased, their phone — which the family uses, signed in, to file the claim — shows no offers section at all and
// does not ask the offer routes anything. It stays that way after the claim is settled (`-486` R4 A); it comes back only when the
// member is found to have been wrongly death-reported AND the claim's freeze has lifted.
//
// HOW: one member read OUTSIDE the offer routes (`GET /api/v1/member/home-sections` → `{ offers }`, on `memberAuth` — ⛔ `offersApi`)
// decides whether the offers section EXISTS. `OfferSection` mounts the shelf, and the `(offers)` layout mounts its screens, only on a
// fresh `true` from it; for anything else nothing offer-related is mounted, asked for or cached. The server stays the authority: the
// seven offer routes still refuse a stopped member themselves (I5). `true` means "there is something to show" — a frozen or
// death-reported member gets the same `false` as a member with nothing to show (QE1 B: one uniform answer).
//
// THE THREE STATES (QE4 — fail-closed, with TWO kinds of "no"):
//   · 'present'   — the LATEST read succeeded with `offers: true` in THIS process (⛔ `data?.offers` alone: TanStack keeps the old data
//                   after a failed re-read — TR13; ⛔ a persisted value — QE5);
//   · 'absent'    — the LATEST read succeeded with `offers: false`: a DEFINITE no. The caller clears the offers cache (every definite
//                   no, ⛔ only a transition — QE3 item 3) and the `(offers)` layout leaves to Home;
//   · 'no_answer' — loading, an error, a timeout, a 4xx, a body that fails the schema. Nothing is mounted, but ⛔ the offers cache is
//                   cleared: a re-read that merely FAILED must never wipe an interest whose outcome is still unknown.
// RETRY (the identity-check-notice rule): ⛔ while 'present' is held (a retry keeps `status: 'success'` and the section up past the
// failure); while nothing is shown, ONE retry — ⛔ on a 4xx, ⛔ on a timeout.
// RE-READ: on mount, when the screen gains focus (`useFocusEffect`) and when the app returns to the foreground (`AppState` 'active') —
// `cancelRefetch: false` (a second call JOINS a running read), ⛔ a disabled read (v5's `refetch` ignores `enabled`). The shelf no
// longer re-reads itself: it re-reads only after this gate has just answered `true` again (`OfferShelf`), so a freeze that lands while
// the app sleeps is learned HERE, before any offer call.
// NEVER STORED (QE5): `gcTime: 0` keeps it out of the 7-day MMKV cache — a cold start must never mount the shelf on a `true` from before
// a freeze (`home-sections-cache.ts`); cleared at the four account-change sites (`lib/session-context.tsx`).
// ⛔ A feature flag, an env read or a setting (QE7).

import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import type { MemberHomeSectionsResponse } from '@twt/contracts'
import { useFocusEffect } from 'expo-router'

import { memberAuth } from '../../lib/member-api'
import { useSession } from '../../lib/session-context'
import { KnownPeopleReadTimeout, withReadTimeout } from '../known-people/useKnownPeopleQueries'
import { HOME_SECTIONS_CACHE_OPTIONS, homeSectionsKey } from './home-sections-cache'

export type OfferSectionState = 'present' | 'absent' | 'no_answer'

/** QE4 / TR13 — from the query's LATEST outcome: a success decides; anything else is 'no_answer'. */
export function offerSectionState(q: {
  readonly status: 'pending' | 'error' | 'success'
  readonly data: MemberHomeSectionsResponse | undefined
}): OfferSectionState {
  if (q.status !== 'success' || q.data === undefined) return 'no_answer'
  return q.data.offers ? 'present' : 'absent'
}

export interface OfferSection {
  readonly state: OfferSectionState
  /** The last SUCCESSFUL answer in this process (kept by TanStack through a failed re-read), or null when there has been none. */
  readonly lastAnswer: 'present' | 'absent' | null
  /** `'error'` once the latest read failed (the layout leaves on a failure with no earlier `true`). */
  readonly status: 'pending' | 'error' | 'success'
  /** Changes on EVERY successful read, even an identical one (the shelf's re-read and the clear key on it). */
  readonly dataUpdatedAt: number
  /** The session's ids — an account change resets what the section counted. */
  readonly account: string
}

/** The gate: is there an offers section for the session member right now? */
export function useOfferSection(): OfferSection {
  const { session, isLoading } = useSession()
  const pariwarId = isLoading ? undefined : session?.pariwarId
  const memberId = isLoading ? undefined : session?.memberId
  const enabled = typeof pariwarId === 'string' && typeof memberId === 'string'
  const client = useQueryClient()
  const key = homeSectionsKey(pariwarId, memberId)
  const q = useQuery<MemberHomeSectionsResponse>({
    ...HOME_SECTIONS_CACHE_OPTIONS,
    queryKey: key,
    queryFn: ({ signal }) => withReadTimeout(signal, (s) => memberAuth.memberHomeSections(s)),
    enabled,
    retry: (failureCount: number, error: unknown) => {
      if (error instanceof KnownPeopleReadTimeout) return false
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
      if (client.getQueryData<MemberHomeSectionsResponse>(key)?.offers === true) return false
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
  return {
    state: offerSectionState(q),
    lastAnswer: q.data === undefined ? null : q.data.offers ? 'present' : 'absent',
    status: q.status,
    dataUpdatedAt: q.dataUpdatedAt,
    account: `${pariwarId ?? ''}/${memberId ?? ''}`,
  }
}
