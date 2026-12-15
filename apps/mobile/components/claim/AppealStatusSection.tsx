// The claim screen's appeal section (Story 6.40; DL3–DL5; `2026-12-15-592` items 3–5) — the container that MOUNTS the family's
// <AppealStatusCard> on the post-filing claim screen (`(claim)/shepherd.tsx`, reached from Home).
//
// · Renders ONLY from the last good read AND when there is something appeal-related to say (a refusal, an appeal journey, a
//   closure for no response) — a live claim shows exactly the screen it showed before; ⛔ data yet (a first read 404 / error /
//   timeout) ⇒ nothing (⛔ new words; the next focus re-reads).
// · The ask: ONE request per press (an in-flight ref — `disabled` lags a render); the button is disabled with
//   `accessibilityState` while it runs. On 201 → retain the confirmed stage, announce ONCE and re-read. On a 409 / 404 → re-read
//   (announce if it finds an open appeal). Post-submit reads replace any pre-submit read. On a network error or a timeout the
//   outcome is UNKNOWN (a timed-out POST may have filed) → re-read FIRST: the appeal open ⇒ ⛔ error line; else — still refused,
//   or the re-read failed too (the card stays on
//   its last good read) — `appeal.file_error` under the button, announced once.
// · Its mutation has its OWN key (⛔ the peer-request constant spread — `clearPeerRequestsCache` would remove it) and is never
//   persisted (`meta.persist: false`; `gcTime: 0`).

import { useRef, useState } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import type { MemberAppealStatusResponse } from '@twt/contracts'

import { announce } from '../../lib/announce'
import { deriveAppealView } from '../../lib/appeal-status'
import { claimApi } from '../../lib/claim-api'
import { useClaimT } from '../../lib/claim-i18n'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { AppealStatusCard } from './AppealStatusCard'
import { memberAppealStatusKey } from './member-appeal-status-cache'
import { appealStatusToRender, hasAppealSomethingToSay, useMemberAppealStatusQuery } from './useMemberAppealStatusQuery'

export const MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS = {
  mutationKey: ['member-appeal-initiate'],
  gcTime: 0,
  networkMode: 'always',
  meta: { persist: false },
} as const

export interface AppealStatusSectionProps {
  claimCaseId: string
}

export function AppealStatusSection({ claimCaseId }: AppealStatusSectionProps): React.ReactElement | null {
  const t = useClaimT()
  const client = useQueryClient()
  const { session } = useSession()
  const key = memberAppealStatusKey(session?.pariwarId, session?.memberId, claimCaseId)
  const q = useMemberAppealStatusQuery(claimCaseId)
  const mutation = useMutation({
    ...MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS,
    mutationFn: (id: string) => withTimeout(claimApi.initiateAppeal(id), CALL_TIMEOUT_MS),
  })
  const inFlight = useRef(false)
  const [filing, setFiling] = useState(false)
  const [fileError, setFileError] = useState(false)

  const status = appealStatusToRender(q)
  if (status === undefined || !hasAppealSomethingToSay(status)) return null

  const { refetch } = q
  const announceOpenAppeal = (s: MemberAppealStatusResponse): boolean => {
    if (s.appeal_status !== 'open') return false
    const statusKey = deriveAppealView(s).statusKey
    if (statusKey !== null) announce(t(statusKey))
    return true
  }
  /** Re-read; announce the stage line once if the appeal is now open. Returns whether it is. */
  const rereadAndAnnounce = async (): Promise<boolean> => {
    // A focus/foreground GET may have captured the refusal before this POST. Never join that older read.
    const r = await refetch({ cancelRefetch: true })
    const fresh = r.status === 'success' ? r.data : undefined
    return fresh !== undefined && announceOpenAppeal(fresh)
  }

  const onFileAppeal = (): void => {
    if (inFlight.current) return
    inFlight.current = true
    setFiling(true)
    setFileError(false)
    void (async () => {
      try {
        const filed = await mutation.mutateAsync(claimCaseId)
        // A 201 is a confirmed write even if the next GET fails. Keep its server-returned stage in this session's
        // volatile cache; returning undefined after an account-change clear must not recreate the old account's entry.
        const confirmed = client.setQueryData<MemberAppealStatusResponse>(key, (previous) => previous === undefined ? undefined : ({
          ...previous,
          claim_state: filed.claim_state,
          can_initiate: false,
          appeal_via_helpline: false,
          appeal_status: filed.status,
          current_stage: filed.current_stage,
          appeal_exhausted: filed.status === 'upheld_final',
        }))
        if (confirmed === undefined) return
        announceOpenAppeal(confirmed)
        await refetch({ cancelRefetch: true })
      } catch (err) {
        if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
          // The server refused it (a stale card): its truth re-renders the card — ⛔ error line. An earlier timed-out
          // submission may have committed; if this read finds it open, the family hears that confirmation too.
          await rereadAndAnnounce()
        } else if (!(await rereadAndAnnounce())) {
          // A network error or a timeout, and the re-read did ⛔ show it filed (still refused, or it failed too).
          setFileError(true)
          announce(t('appeal.file_error'))
        }
      } finally {
        inFlight.current = false
        setFiling(false)
      }
    })()
  }

  return <AppealStatusCard status={status} onFileAppeal={onFileAppeal} filing={filing} fileError={fileError} />
}
