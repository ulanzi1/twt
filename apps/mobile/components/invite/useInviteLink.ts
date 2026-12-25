// The member's own invite link, for the message on the invite screen and on the find screen (Story 13.7, Task 5; AC6, AC7).
//
// `invite` is `null` while there is ⛔ link — not answered yet, the server has none to give (`{ invite: null }`: links are off, or the
// member has none), a failure, a timeout, offline — and the message is then today's, without one. ⛔ An error to the member: inviting
// works without a link. ⛔ A retry (the member is looking at the screen; the linkless message is ready).
// `waiting` is `true` only while an answer may still come soon: at most INVITE_LINK_WAIT_MS from when it was asked for (⛔ the app's
// 15-second CALL_TIMEOUT_MS). An answer that comes later still updates `invite` — and so the preview, before the member presses.
// ⛔ Anything about whom the member invites is sent: the request's body is `{}` (`memberInviteLink`).

import { useEffect, useState } from 'react'

import { useQuery } from '@tanstack/react-query'
import { useLocale } from '@twt/i18n/react'

import type { InviteWithLink } from '../../lib/invite-share'
import { memberAuth } from '../../lib/member-api'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { INVITE_LINK_CACHE_OPTIONS, inviteLinkKey } from './invite-link-cache'

/** How long the invite buttons wait for the link before they work without it. */
export const INVITE_LINK_WAIT_MS = 3_000

/** `wanted` — ask for the link now (the find screen asks only once there is someone to invite: ⛔ a code for a visit that invites no one). */
export function useInviteLink(wanted: boolean): { readonly invite: InviteWithLink | null; readonly waiting: boolean } {
  const { session, isLoading } = useSession()
  const { locale } = useLocale()
  const pariwarId = isLoading ? undefined : session?.pariwarId
  const memberId = isLoading ? undefined : session?.memberId
  const q = useQuery({
    ...INVITE_LINK_CACHE_OPTIONS,
    queryKey: inviteLinkKey(pariwarId, memberId),
    queryFn: ({ signal }) => withTimeout(memberAuth.memberInviteLink(signal), CALL_TIMEOUT_MS),
    enabled: wanted && typeof pariwarId === 'string' && typeof memberId === 'string',
    retry: false,
  })
  const [waitedOut, setWaitedOut] = useState(false)
  useEffect(() => {
    if (!wanted) return
    const timer = setTimeout(() => setWaitedOut(true), INVITE_LINK_WAIT_MS)
    return () => clearTimeout(timer)
  }, [wanted])
  const found = q.data?.invite ?? null
  return { invite: found === null ? null : { ...found, locale }, waiting: wanted && q.isPending && !waitedOut }
}
