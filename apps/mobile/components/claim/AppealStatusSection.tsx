// The claim screen's appeal section (Story 6.40; DL3–DL5; `2026-12-15-592` items 3–5) — the container that MOUNTS the family's
// <AppealStatusCard> on the post-filing claim screen (`(claim)/shepherd.tsx`, reached from Home).
//
// · Renders ONLY from the last good read AND when there is something appeal-related to say (a refusal, an appeal journey, a
//   closure for no response) — a live claim shows exactly the screen it showed before; ⛔ data yet (a first read 404 / error /
//   timeout) ⇒ nothing (⛔ new words; the next focus re-reads).
// · The ask: ONE request per press (an in-flight ref — `disabled` lags a render); the button is disabled with
//   `accessibilityState` while it runs. On 201 → re-read, then announce the stage line ONCE. On a 409 / 404 → re-read only (the
//   card re-renders to the server's truth). On a network error or a timeout the outcome is UNKNOWN (a timed-out POST may have
//   filed) → re-read FIRST: the appeal open ⇒ ⛔ error line; else — still refused, or the re-read failed too (the card stays on
//   its last good read) — `appeal.file_error` under the button.
// · Its mutation has its OWN key (⛔ the peer-request constant spread — `clearPeerRequestsCache` would remove it) and is never
//   persisted (`meta.persist: false`; `gcTime: 0`).

import { useRef, useState } from 'react'

import { useMutation } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'

import { announce } from '../../lib/announce'
import { deriveAppealView } from '../../lib/appeal-status'
import { claimApi } from '../../lib/claim-api'
import { useClaimT } from '../../lib/claim-i18n'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { AppealStatusCard } from './AppealStatusCard'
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
  /** Re-read; announce the stage line once if the appeal is now open. Returns whether it is. */
  const rereadAndAnnounce = async (): Promise<boolean> => {
    const r = await refetch({ cancelRefetch: false })
    const fresh = r.status === 'success' ? r.data : undefined
    const filed = fresh !== undefined && fresh.appeal_status === 'open'
    if (filed) {
      const key = deriveAppealView(fresh).statusKey
      if (key !== null) announce(t(key))
    }
    return filed
  }

  const onFileAppeal = (): void => {
    if (inFlight.current) return
    inFlight.current = true
    setFiling(true)
    setFileError(false)
    void (async () => {
      try {
        await mutation.mutateAsync(claimCaseId)
        await rereadAndAnnounce()
      } catch (err) {
        if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
          // The server refused it (a stale card): its truth re-renders the card — ⛔ error line.
          await refetch({ cancelRefetch: false })
        } else if (!(await rereadAndAnnounce())) {
          // A network error or a timeout, and the re-read did ⛔ show it filed (still refused, or it failed too).
          setFileError(true)
        }
      } finally {
        inFlight.current = false
        setFiling(false)
      }
    })()
  }

  return <AppealStatusCard status={status} onFileAppeal={onFileAppeal} filing={filing} fileError={fileError} />
}
