// The family's status read for the claim open on the claim screen (`GET …/member/claims/:id/status`; Story 6.40; DL4; N6; `2026-12-15-592` item 4).
//
// Mirrors `useIdentityCheckNoticeQuery` (⛔ a second mechanism):
//   · keyed by (pariwarId, memberId, claimCaseId) and CLEARED on an account change (session-context, the four paths);
//   · `{ gcTime: 0, staleTime: 0 }` — the provider keeps a `gcTime: 0` query OUT of the 7-day disk cache;
//   · bounded by `withTimeout` (the transport has ⛔ timeout of its own);
//   · re-read on screen focus AND when the app returns to the foreground — the app's query client ⛔ refetches on either.
// ⚠ The render rule DIFFERS from the identity card ON PURPOSE (`appealStatusToRender`): the card renders from the LAST GOOD
// read (`data`), ⛔ `isSuccess`. TanStack keeps the old data and sets `status: 'error'` on a failed re-read; hiding then would
// pull the button — and the error line — from under the family exactly when a press failed offline. A stale card is safe: the
// POST is authoritative (N2). A 404 is never retried (the claim is not this account's — nothing to wait for).

import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import { useQuery } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import type { MemberClaimStatusResponse } from '@twt/contracts'
import { useFocusEffect } from 'expo-router'

import { claimApi } from '../../lib/claim-api'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { MEMBER_CLAIM_STATUS_CACHE_OPTIONS, memberClaimStatusKey } from './member-claim-status-cache'

/** DL4's render rule: the last good read, or `undefined` (⛔ data yet ⇒ nothing renders — ⛔ new words). */
export function appealStatusToRender(q: { readonly data: MemberClaimStatusResponse | undefined }): MemberClaimStatusResponse | undefined {
  return q.data
}

/**
 * DL3's render rule — is there anything appeal-related to say? A refusal, an appeal journey (any status — an RF4 `closed`
 * journey renders a card holding ONLY its helpline CTA, `-592` item 3), or a closure for no response. A live claim ⇒ ⛔ card.
 */
export function hasAppealSomethingToSay(s: MemberClaimStatusResponse): boolean {
  return s.claim_state === 'denied' || s.appeal_status !== null || s.closed_no_response
}

export function useMemberClaimStatusQuery(claimCaseId: string | undefined) {
  const { session } = useSession()
  const pariwarId = session?.pariwarId
  const memberId = session?.memberId
  const enabled = pariwarId !== undefined && memberId !== undefined && claimCaseId !== undefined
  const q = useQuery<MemberClaimStatusResponse>({
    ...MEMBER_CLAIM_STATUS_CACHE_OPTIONS,
    queryKey: memberClaimStatusKey(pariwarId, memberId, claimCaseId),
    queryFn: () => withTimeout(claimApi.getClaimStatus(claimCaseId as string), CALL_TIMEOUT_MS),
    enabled,
    // A 404 is the server saying "not this account's claim" — ⛔ retried. Anything else: the client's one retry.
    retry: (failureCount: number, err: unknown) => !(err instanceof ApiError && err.status === 404) && failureCount < 1,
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
  return q
}
