// "We could not confirm your identity yet" — the member read, its key, cache policy and re-read (Story 3.13a, Task 3; DL3, DL6;
// N6; `2026-11-26-509`, built on `-508`).
//
// ⭐ Mirrors Story 5.14's `useAnnouncementChannelsQuery` (⛔ a second mechanism, ⛔ a global `focusManager` bridge):
//   · keyed by (pariwarId, memberId) and CLEARED on an account change (session-context, the four paths — each right after
//     `clearAnnouncementChannelsCache`);
//   · `{ gcTime: 0, staleTime: 0 }` — the provider's dehydration filter keeps a `gcTime: 0` query OUT of the 7-day MMKV cache:
//     the reason is personal data and must not sit on the phone, and a cached "not confirmed" must not outlive a confirmation;
//   · bounded by `withTimeout` (the transport has ⛔ timeout of its own — a HUNG re-read keeps `status: 'success'` and would keep
//     a stale card up for ever);
//   · re-read when the home tab gains focus (`useFocusEffect`) AND when the app returns to the foreground (`AppState` `active`):
//     the home tab mounts ONCE per app process and the app's query client ⛔ refetches on focus or reconnect.
// ⭐ The render rule lives in `identityCheckNoticeReason` below: the card shows ONLY on a SUCCESSFUL read carrying a notice ⇒ a
// FAILED re-read hides it (TanStack keeps the old data and sets `status: 'error'`). The OPPOSITE of the known-people rule
// (`requestEntryVisible`: only the denial hides it) — chosen because here a stale card is the worse error; its cost is a card that
// flickers off on a network blip and back on the next good read (DL6, as answered). A read that fails while NO card is held (the first
// read, or a re-read after `notice: null` without `waiting`) is retried once, as the app client's `retry: 1` would — nothing is showing,
// so it costs AC4 nothing and spares a blip; a re-read that fails while a card IS held — a notice, or Story 3.14's waiting card — is not
// retried, because it must hide that card within CALL_TIMEOUT_MS (R2-D2, R3-P1; 3.14 code review R1-P3).

import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import type { QueryClient } from '@tanstack/react-query'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { IdentityCheckNotConfirmedReason, MemberIdentityCheckNoticeResponse } from '@twt/contracts'
import { useFocusEffect } from 'expo-router'

import { memberAuth } from '../../lib/member-api'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'

export const identityCheckNoticeKey = (pariwarId: string | undefined, memberId: string | undefined) =>
  ['identity-check-notice', 'v1', pariwarId, memberId] as const

/** ⛔ persisted (the F7 marker), re-read at each mount, on home-tab focus and on foreground. */
export const IDENTITY_CHECK_NOTICE_CACHE_OPTIONS = { gcTime: 0, staleTime: 0 } as const

/** Remove every identity-check-notice query (an account change). */
export function clearIdentityCheckNoticeCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['identity-check-notice'] })
}

/**
 * Story 3.16a (DL9, DL10) — the notice's `resend` from a SUCCESSFUL read, or `null`. A MISSING field (the card reads `q.data`
 * without a parse) is treated exactly as `null`, so a notice without it renders as today.
 */
export function identityCheckNoticeResend(q: {
  readonly isSuccess: boolean
  readonly data: MemberIdentityCheckNoticeResponse | undefined
}): 'available' | 'sent' | null {
  if (!q.isSuccess || q.data === undefined || q.data.notice === null) return null
  const r = (q.data.notice as { resend?: unknown }).resend
  return r === 'available' || r === 'sent' ? r : null
}

/** ⭐ DL6's render rule: the reason to show, or `null` — a notice ONLY from a SUCCESSFUL read (⛔ `data` alone). */
export function identityCheckNoticeReason(q: {
  readonly isSuccess: boolean
  readonly data: MemberIdentityCheckNoticeResponse | undefined
}): IdentityCheckNotConfirmedReason | null {
  if (!q.isSuccess || q.data === undefined || q.data.notice === null) return null
  return q.data.notice.reason
}

/**
 * ⭐ Story 3.14 (`2026-12-12-584` Q2 (b) A) — show the "waiting for your identity confirmation" card? ONLY from a SUCCESSFUL read
 * with ⛔ notice and `waiting: true` (DL6's rule: ⛔ `data` alone — a failed re-read hides it). A MISSING `waiting` (an older
 * server, a fixture) is treated as `false`, as a missing `resend` is.
 */
export function identityCheckWaiting(q: {
  readonly isSuccess: boolean
  readonly data: MemberIdentityCheckNoticeResponse | undefined
}): boolean {
  if (!q.isSuccess || q.data === undefined || q.data.notice !== null) return false
  return (q.data as { waiting?: unknown }).waiting === true
}

/**
 * Does the cached read hold a card that is (or may be) showing — the notice card OR the waiting card? The retry rule's question:
 * while either is held a failed re-read must hide it within CALL_TIMEOUT_MS, so it is ⛔ retried (R1-P3). Read as `identityCheckWaiting`
 * reads it — a MISSING `waiting` is `false`.
 */
function cardHeld(data: MemberIdentityCheckNoticeResponse | undefined): boolean {
  if (data === undefined) return false
  return data.notice !== null || (data as { waiting?: unknown }).waiting === true
}

/** The member's notice — `{ notice: null }` unless staff could ⛔ confirm them and they still await a check. */
export function useIdentityCheckNoticeQuery() {
  const { session } = useSession()
  const pariwarId = session?.pariwarId
  const memberId = session?.memberId
  const enabled = pariwarId !== undefined && memberId !== undefined
  const client = useQueryClient()
  const key = identityCheckNoticeKey(pariwarId, memberId)
  const q = useQuery<MemberIdentityCheckNoticeResponse>({
    ...IDENTITY_CHECK_NOTICE_CACHE_OPTIONS,
    queryKey: key,
    queryFn: () => withTimeout(memberAuth.memberIdentityCheckNotice(), CALL_TIMEOUT_MS),
    enabled,
    // AC4 / N6 — a failed or hung RE-read must hide the notice it holds within CALL_TIMEOUT_MS. While TanStack retries, the query
    // keeps `isSuccess: true` and the old data, past that deadline ⇒ no retry while a notice is held. With NO notice held (the first
    // read, or a re-read after `notice: null`) the card is not showing, so one retry costs AC4 nothing and spares a blip (R2-D2, R3-P1).
    // The limit of one mirrors the app client's `retry: 1`; it is written here, ⛔ read from the client.
    // ⚠ Story 3.14 (code review R1-P3): the waiting card is a HELD card too — it rides on `notice: null` + `waiting: true`, so
    // "no notice" alone is NOT "nothing showing"; the rule asks `cardHeld`.
    retry: (failureCount: number) =>
      failureCount < 1 && !cardHeld(client.getQueryData<MemberIdentityCheckNoticeResponse>(key)),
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
