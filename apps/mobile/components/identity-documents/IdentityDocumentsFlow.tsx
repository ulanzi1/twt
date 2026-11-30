// Story 3.16 (DL5) — the documents flow, rendered by `(signup)/kyc.tsx` (⛔ a new route segment — F27's progress line; row 13-9's
// worker app reuses these components): consent → PAN → Aadhaar (the gate) → selfie → name and date → review + Submit. RESUME:
// on mount it reads `GET …/kyc/documents` and skips the consent if it is current and every kind already held.

import { useEffect, useRef, useState } from 'react'
import { BackHandler } from 'react-native'
import { ApiError } from '@twt/api-client'
import type { IdentityDocumentKind } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { Spinner, YStack } from 'tamagui'

import { memberAuth } from '../../lib/member-api'
import { CALL_TIMEOUT_MS, CallTimeoutError, withTimeout } from '../../lib/with-timeout'
import { CaptureStep } from './CaptureStep'
import { ConsentStep } from './ConsentStep'
import { DetailsStep, ReviewStep } from './DetailsAndReview'

export type DocumentsStep = 'loading' | 'consent' | IdentityDocumentKind | 'details' | 'review'

/** The photos, in order, with their guidance line and camera (DL3). */
export const CAPTURES: readonly { kind: IdentityDocumentKind; guidanceKey: string; facing: 'back' | 'front'; gated: boolean }[] = [
  { kind: 'pan_card', guidanceKey: 'kyc_documents.camera_pan', facing: 'back', gated: false },
  { kind: 'aadhaar_masked', guidanceKey: 'kyc_documents.camera_aadhaar', facing: 'back', gated: true },
  { kind: 'selfie', guidanceKey: 'kyc_documents.camera_selfie', facing: 'front', gated: false },
]

/** The next step after the consent, given the kinds already held. */
export function nextStep(held: readonly IdentityDocumentKind[]): DocumentsStep {
  return CAPTURES.find((c) => !held.includes(c.kind))?.kind ?? 'details'
}

export interface IdentityDocumentsFlowProps {
  /** The typed-in step (the consent screen's alternative — open to everyone, O1). */
  readonly onUseTypedRoute: () => void
  /** Submitted — the person is `pending-fee` (kyc.tsx shows its "done"). */
  readonly onSubmitted: () => void
  /** Test seam — the API (default: the member client). */
  readonly api?: Pick<typeof memberAuth, 'kycDocumentsStatus' | 'kycDocumentsConsent' | 'kycDocumentUpload' | 'kycDocumentsSubmit'>
  /** Test seam — the waits (ms) between the status read's retries (default 400, 1200, 3000). */
  readonly statusRetryDelaysMs?: readonly number[]
}

/** The server says this person is no longer `pending-kyc`: they are already past every step of this flow. */
const isNotPending = (e: unknown): boolean => e instanceof ApiError && e.code === 'kyc.not_pending'
const isConsentRequired = (e: unknown): boolean => e instanceof ApiError && e.code === 'kyc_documents.consent_required'

/** Read the status, retrying a failure (a dropped connection must not look like "nothing held"): the delays, then the last error. */
async function readStatus(read: () => ReturnType<typeof memberAuth.kycDocumentsStatus>, delays: readonly number[]) {
  for (let i = 0; ; i += 1) {
    try {
      return await read()
    } catch (e) {
      // A refusal the server MEANT (a 4xx other than "timed out" / "slow down") is the same answer next time: not retried.
      const refused = e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429
      if (refused || i >= delays.length) throw e
      await new Promise((r) => setTimeout(r, delays[i]))
    }
  }
}

export function IdentityDocumentsFlow({ onUseTypedRoute, onSubmitted, api = memberAuth, statusRetryDelaysMs = [400, 1200, 3000] }: IdentityDocumentsFlowProps) {
  const { locale } = useLocale()
  const [step, setStep] = useState<DocumentsStep>('loading')
  const [held, setHeld] = useState<IdentityDocumentKind[]>([])
  const [details, setDetails] = useState({ name: '', dob: '' })
  // A Submit is in flight (patch review F5): Back is then ⛔ a path to a second Submit with a corrected name that the first one
  // beat — the answer to the second would be "already past this step", and the first one's name would stand, unannounced.
  const submitting = useRef(false)
  // The last Submit was ABANDONED at its time limit and may still commit WITH THESE DETAILS (code review round 2, C1): going back to edit
  // them would let a corrected name lose to the slow first request — answered `not_pending`, read as success, the old name stored and
  // nobody told. So Back stays put until the server has answered once; the same details are retried.
  const submitUnknown = useRef(false)

  useEffect(() => {
    let alive = true
    // A failed read is retried before it is believed: starting over at the consent on a dropped connection re-asks the tick and
    // re-photographs what the server already holds (code review R10). Only after the retries does it fall back to the consent.
    readStatus(() => api.kycDocumentsStatus(), statusRetryDelaysMs).then(
      (s) => {
        if (!alive) return
        setHeld([...s.held])
        setStep(s.consent_current ? nextStep(s.held) : 'consent')
      },
      (e) => {
        if (!alive) return
        // Code review R37: a lost Submit answer, then re-opening the flow — the status read is refused `kyc.not_pending` (the member
        // is past this step): that is SUCCESS, ⛔ a consent to tick again and photographs the server already holds.
        if (isNotPending(e)) onSubmitted()
        else setStep('consent')
      },
    )
    return () => {
      alive = false
    }
    // deps: once on mount
  }, [])

  // The system back button on the review goes back to the details the person typed (kept in state) — the review has no visible
  // "change" control, and a new control would be a new member-facing word (code review R10; BigDev's to approve).
  useEffect(() => {
    if (step !== 'review') return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!submitting.current && !submitUnknown.current) setStep('details')
      return true // handled either way: Back never leaves the flow from the review, and never while a Submit is out or its outcome unknown
    })
    return () => sub.remove()
  }, [step])

  if (step === 'loading') {
    return (
      <YStack flex={1} justify="center" items="center" bg="$background">
        <Spinner />
      </YStack>
    )
  }
  if (step === 'consent') {
    return (
      <ConsentStep
        onUseTypedRoute={onUseTypedRoute}
        onConsent={async () => {
          try {
            await api.kycDocumentsConsent(locale === 'en' ? 'en' : 'hi')
          } catch (e) {
            if (isNotPending(e)) {
              onSubmitted() // already past this step (submitted on another screen or device)
              return
            }
            throw e
          }
          setStep(nextStep(held))
        }}
      />
    )
  }
  const capture = CAPTURES.find((c) => c.kind === step)
  if (capture !== undefined) {
    return (
      <CaptureStep
        key={capture.kind}
        kind={capture.kind}
        guidanceKey={capture.guidanceKey}
        facing={capture.facing}
        gated={capture.gated}
        upload={(form, kind, key) => api.kycDocumentUpload(form, kind, key)}
        onUseTypedRoute={onUseTypedRoute}
        onConsentRequired={() => setStep('consent')}
        onNotPending={onSubmitted}
        onUploaded={(kind) => {
          const nowHeld = held.includes(kind) ? held : [...held, kind]
          setHeld(nowHeld)
          setStep(nextStep(nowHeld))
        }}
      />
    )
  }
  if (step === 'details') {
    return <DetailsStep name={details.name} dob={details.dob} onChange={setDetails} onContinue={() => setStep('review')} />
  }
  return (
    <ReviewStep
      name={details.name.trim()}
      dob={details.dob.trim()}
      onUseTypedRoute={onUseTypedRoute}
      onSubmit={async () => {
        submitting.current = true
        try {
          // Bounded (code review R36): the api-client has no timeout, and a Submit on a half-open connection would hold `submitting` —
          // and so swallow hardware Back — for ever. A Submit that DID commit and timed out retries into `not_pending`, which is success.
          await withTimeout(api.kycDocumentsSubmit({ name: details.name.trim(), dob: details.dob.trim() }), CALL_TIMEOUT_MS)
          submitUnknown.current = false
          onSubmitted()
        } catch (e) {
          // A time limit is an UNKNOWN outcome; ANY server answer settles it, whatever it is.
          submitUnknown.current = e instanceof CallTimeoutError
          // The submit committed but its answer was lost: the retry finds the person already past this step — that IS success
          // (code review R10), ⛔ a "could not be sent" the person can never get past.
          if (isNotPending(e)) {
            onSubmitted()
            return
          }
          if (isConsentRequired(e)) {
            setStep('consent')
            return
          }
          // A photo the server no longer holds (an incomplete set) sends the person back to take it.
          if (e instanceof ApiError && e.code === 'kyc_documents.incomplete') {
            const missing = ((e.details as { missing?: IdentityDocumentKind[] } | undefined)?.missing ?? []) as IdentityDocumentKind[]
            const nowHeld = held.filter((k) => !missing.includes(k))
            setHeld(nowHeld)
            setStep(nextStep(nowHeld))
            return
          }
          throw e
        } finally {
          submitting.current = false
        }
      }}
    />
  )
}
