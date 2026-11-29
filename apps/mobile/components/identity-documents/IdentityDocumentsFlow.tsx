// Story 3.16 (DL5) — the documents flow, rendered by `(signup)/kyc.tsx` (⛔ a new route segment — F27's progress line; row 13-9's
// worker app reuses these components): consent → PAN → Aadhaar (the gate) → selfie → name and date → review + Submit. RESUME:
// on mount it reads `GET …/kyc/documents` and skips the consent if it is current and every kind already held.

import { useEffect, useState } from 'react'
import { ApiError } from '@twt/api-client'
import type { IdentityDocumentKind } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { Spinner, YStack } from 'tamagui'

import { memberAuth } from '../../lib/member-api'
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
}

export function IdentityDocumentsFlow({ onUseTypedRoute, onSubmitted, api = memberAuth }: IdentityDocumentsFlowProps) {
  const { locale } = useLocale()
  const [step, setStep] = useState<DocumentsStep>('loading')
  const [held, setHeld] = useState<IdentityDocumentKind[]>([])
  const [details, setDetails] = useState({ name: '', dob: '' })

  useEffect(() => {
    let alive = true
    api.kycDocumentsStatus().then(
      (s) => {
        if (!alive) return
        setHeld([...s.held])
        setStep(s.consent_current ? nextStep(s.held) : 'consent')
      },
      () => {
        if (alive) setStep('consent')
      },
    )
    return () => {
      alive = false
    }
    // deps: once on mount
  }, [])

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
          await api.kycDocumentsConsent(locale === 'en' ? 'en' : 'hi')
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
      onSubmit={async () => {
        try {
          await api.kycDocumentsSubmit({ name: details.name.trim(), dob: details.dob.trim() })
          onSubmitted()
        } catch (e) {
          // A photo the server no longer holds (an incomplete set) sends the person back to take it.
          if (e instanceof ApiError && e.code === 'kyc_documents.incomplete') {
            const missing = ((e.details as { missing?: IdentityDocumentKind[] } | undefined)?.missing ?? []) as IdentityDocumentKind[]
            const nowHeld = held.filter((k) => !missing.includes(k))
            setHeld(nowHeld)
            setStep(nextStep(nowHeld))
            return
          }
          throw e
        }
      }}
    />
  )
}
