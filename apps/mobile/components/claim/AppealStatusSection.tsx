// The claim screen's appeal section (Story 6.40; DL3–DL5; `2026-12-15-592` items 3–5) — the container that MOUNTS the family's
// <AppealStatusCard> on the post-filing claim screen (`(claim)/shepherd.tsx`, reached from Home).
//
// · Renders ONLY from the last good read AND when there is something appeal-related to say (a refusal, an appeal journey, a
//   closure for no response) — a live claim shows exactly the screen it showed before; ⛔ data yet (a first read 404 / error /
//   timeout) ⇒ nothing (⛔ new words; the next focus re-reads).
// · The ask: ONE request per press (an in-flight ref — `disabled` lags a render); the button is disabled with
//   `accessibilityState` while it runs. On 201 → retain the confirmed stage, announce ONCE and re-read. Post-submit reads
//   replace any pre-submit read. On ANY refusal — a 409 / 404, a network error, a timeout (an unknown outcome: a timed-out
//   POST may have filed) — re-read FIRST: the appeal open ⇒ announce its stage line once, ⛔ error line; else (review D1,
//   AC5 amended) if the card STILL offers the button — the re-read still shows it, or failed and the card keeps its last
//   good read — `appeal.file_error` under the button, announced once; if the card moved on (the helpline line, a reversal,
//   a closure), ⛔ error line and ⛔ announcement.
// · Its mutation has its OWN key (⛔ the peer-request constant spread — `clearPeerRequestsCache` would remove it) and is never
//   persisted (`meta.persist: false`; `gcTime: 0`).
// · ⭐ Story 6.43 — while the review is open, the family may say why and send a paper: <AppealFamilySection>, which keeps its own state across this card's re-reads.

import { useRef, useState } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { MemberClaimStatusResponse } from '@twt/contracts'

import { announce } from '../../lib/announce'
import { deriveAppealView } from '../../lib/appeal-status'
import { claimApi } from '../../lib/claim-api'
import { useClaimT } from '../../lib/claim-i18n'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { AppealFamilySection } from './AppealFamilySection'
import { AppealStatusCard } from './AppealStatusCard'
import { memberClaimStatusKey } from './member-claim-status-cache'
import { appealStatusToRender, hasAppealSomethingToSay, useMemberClaimStatusQuery } from './useMemberClaimStatusQuery'

export const MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS = {
  mutationKey: ['member-appeal-initiate'],
  gcTime: 0,
  networkMode: 'always',
  meta: { persist: false },
} as const

export interface AppealStatusSectionProps {
  claimCaseId: string
  /** Story 6.44 — the page says already that the request is closed, and this card still holds an older answer: ⛔ card (`requestPageView`). */
  hidden?: boolean
}

export function AppealStatusSection({ claimCaseId, hidden = false }: AppealStatusSectionProps): React.ReactElement | null {
  const t = useClaimT()
  const client = useQueryClient()
  const { session } = useSession()
  const key = memberClaimStatusKey(session?.pariwarId, session?.memberId, claimCaseId)
  const q = useMemberClaimStatusQuery(claimCaseId)
  const mutation = useMutation({
    ...MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS,
    mutationFn: (id: string) => withTimeout(claimApi.initiateAppeal(id), CALL_TIMEOUT_MS),
  })
  const inFlight = useRef(false)
  const [filing, setFiling] = useState(false)
  const [fileError, setFileError] = useState(false)

  const status = appealStatusToRender(q)
  if (hidden || status === undefined || !hasAppealSomethingToSay(status)) return null

  const { refetch } = q
  const announceOpenAppeal = (s: MemberClaimStatusResponse): boolean => {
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
        const confirmed = client.setQueryData<MemberClaimStatusResponse>(key, (previous) => previous === undefined ? undefined : ({
          ...previous,
          claim_state: filed.claim_state,
          can_initiate: false,
          appeal_via_helpline: false,
          appeal_status: filed.status,
          current_stage: filed.current_stage,
          appeal_exhausted: filed.status === 'upheld_final',
          // ⭐ Story 6.43 (DL1) — the boxes come with the review, also when the next GET fails: a new one holds nothing yet.
          family: filed.status === 'open' ? { may_send_words: true, may_send_paper: true, last_sent_at: null } : null,
        }))
        if (confirmed === undefined) return
        announceOpenAppeal(confirmed)
        await refetch({ cancelRefetch: true })
      } catch {
        // Whatever refused the press — a 409 / 404 (a stale card, or a transient write conflict that is ALSO a 409), a network
        // error, a timeout — the outcome is re-read FIRST: an earlier timed-out submission may have committed, and then the
        // family hears the stage line (once). Otherwise the card's truth decides (review D1, AC5 amended): where the button
        // still stands — the re-read still offers it, or failed and the card keeps its last good read — the family is told
        // `appeal.file_error` and hears it once; where the card moved on (the helpline line, a reversal, a closure) the card
        // IS the answer and nothing is spoken that is not drawn.
        if (await rereadAndAnnounce()) return
        const now = client.getQueryData<MemberClaimStatusResponse>(key)
        if (now !== undefined && deriveAppealView(now).showFileAffordance) {
          setFileError(true)
          announce(t('appeal.file_error'))
        }
      } finally {
        inFlight.current = false
        setFiling(false)
      }
    })()
  }

  /** ⭐ Story 6.43 — what the server says NOW about the two boxes; `undefined` when it could ⛔ be asked (the card keeps its last good read). */
  const rereadFamily = async (): Promise<MemberClaimStatusResponse['family'] | undefined> => {
    const r = await refetch({ cancelRefetch: true })
    if (r.status !== 'success') return undefined
    // The review ended while a press was out: the boxes and what was typed go, so what the card now says is spoken.
    if (r.data.family === null) {
      const view = deriveAppealView(r.data)
      const said = view.showReversed ? 'appeal.reversed' : view.showExhausted ? 'appeal.upheld_final' : view.statusKey
      if (said !== null) announce(t(said), { queue: true })
    }
    return r.data.family
  }

  return (
    <AppealStatusCard
      status={status}
      onFileAppeal={onFileAppeal}
      filing={filing}
      fileError={fileError}
      family={status.family === null ? null : <AppealFamilySection key={claimCaseId} claimCaseId={claimCaseId} family={status.family} reread={rereadFamily} />}
    />
  )
}
