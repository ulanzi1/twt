// Story 3.16 (DL5) — the documents flow, rendered by `(signup)/kyc.tsx` (⛔ a new route segment — F27's progress line; row 13-9's
// worker app reuses these components): consent → PAN → Aadhaar (the gate) → selfie → name and date → review + Submit. RESUME:
// on mount it reads `GET …/kyc/documents` and skips the consent if it is current and every kind already held.
//
// Story 3.16a (DL11) — `mode="resend"`, hosted by `(identity)/send-photos.tsx`: a JOINED member whose photos staff could not read
// takes the three photos again. ⛔ The details step (the name and date are not asked again — `-546` O2 (A)): the review follows the
// last capture and the Back from it returns to that capture; the review shows no name or date rows and its Submit is the ruled
// re-send label; Submit calls `…/kyc/documents/resend`. ⛔ The typed-in route anywhere (no link, no consent alternative line).
// Success, a "leave" refusal (the member is not, or no longer, offered the re-send) at ANY step, and a Submit timeout each LEAVE
// (`onLeave` — the host dismisses to Home, whose card re-reads and says where things stand); ⛔ `onSubmitted` for a refusal.
//
// Story 13.9a (Task 8; AC5, AC6, AC9) — the photos a FIELD WORKER took. ⭐ THE STEP RULE, applied on mount and after every consent, use and re-take, from the
// server's answer ALONE (`from_field_worker`): something offered and its own consent missing ⇒ that consent; offered and agreed ⇒ the photos; else the rule
// above. The host's draft read is only a SIGNAL: `mayHaveDraftPhotos` turns a status that cannot be read into "Try again" (⛔ the ordinary consent, whose
// sentence about who sees the photos would be untrue); `draftGone` takes the photos off the screen at once, and the flow goes on only when this screen is the
// one in front (`inFront`): "This wasn't me" is a screen OVER it, and the camera must not open under its "Done". A re-send looks at none of this.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BackHandler } from 'react-native'
import { ApiError } from '@twt/api-client'
import type { IdentityDocumentKind } from '@twt/contracts'
import { useLocale, useT } from '@twt/i18n/react'
import { Paragraph, Spinner, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { memberAuth } from '../../lib/member-api'
import { CALL_TIMEOUT_MS, CallTimeoutError, UPLOAD_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { memberPhotoScope, trackUpload } from '../../lib/unsettled-uploads'
import { isAadhaarGateAvailable } from './aadhaar-gate-ports'
import { BigButton } from './BigButton'
import { CaptureStep } from './CaptureStep'
import { ConsentStep } from './ConsentStep'
import { DetailsStep, ReviewStep } from './DetailsAndReview'
import { FieldWorkerPhotos } from './FieldWorkerPhotos'

export type DocumentsStep =
  | 'loading'
  | 'consent'
  | IdentityDocumentKind
  | 'details'
  | 'review'
  // Story 13.9a — the consent before a field worker's photos, the photos, a status that could not be read, and "they are no longer here".
  | 'worker_consent'
  | 'worker_photos'
  | 'status_failed'
  | 'gone'

type PhotosStatus = Awaited<ReturnType<typeof memberAuth.kycDocumentsStatus>>

/** The photos, in order, with their guidance line and camera (DL3). */
export const CAPTURES: readonly { kind: IdentityDocumentKind; guidanceKey: string; facing: 'back' | 'front'; gated: boolean }[] = [
  { kind: 'pan_card', guidanceKey: 'kyc_documents.camera_pan', facing: 'back', gated: false },
  { kind: 'aadhaar_masked', guidanceKey: 'kyc_documents.camera_aadhaar', facing: 'back', gated: true },
  { kind: 'selfie', guidanceKey: 'kyc_documents.camera_selfie', facing: 'front', gated: false },
]

export type DocumentsFlowMode = 'signup' | 'resend'

/** The next step after the consent, given the kinds already held — the details in signup, the review in a re-send (DL11 (d)). */
export function nextStep(held: readonly IdentityDocumentKind[], mode: DocumentsFlowMode = 'signup'): DocumentsStep {
  return CAPTURES.find((c) => !held.includes(c.kind))?.kind ?? (mode === 'resend' ? 'review' : 'details')
}

/**
 * Story 3.16a (DL11 (e)) — in a re-send, the server answers that LEAVE the flow for Home: the member is not (or no longer) offered
 * the re-send (`kyc.not_pending` — incl. one set already waiting), a claim filed for the death, the DigiLocker-only switch, a
 * DigiLocker profile.
 */
export const RESEND_LEAVE_CODES: readonly string[] = [
  'kyc.not_pending',
  'kyc_documents.not_available',
  'kyc.manual_fallback_disabled',
  'kyc.digilocker_profile_exists',
]
const isLeaveCode = (e: unknown): boolean => e instanceof ApiError && RESEND_LEAVE_CODES.includes(e.code)

export interface IdentityDocumentsFlowProps {
  /** Story 3.16a — `'signup'` (default; `kyc.tsx`, unchanged) or `'resend'` (`(identity)/send-photos.tsx`). */
  readonly mode?: DocumentsFlowMode
  /** The typed-in step (the consent screen's alternative — open to everyone, O1). Signup only; omitted in a re-send (DL11 (c)). */
  readonly onUseTypedRoute?: () => void
  /** Submitted — the person is `pending-fee` (kyc.tsx shows its "done"). Signup only. */
  readonly onSubmitted?: () => void
  /** Story 3.16a — a re-send is over (sent, refused or unknown): the host leaves for Home. Re-send only. */
  readonly onLeave?: () => void
  /**
   * Story 13.9 (AC9) — the name and date of birth a field worker typed, `note` saying so. Signing up only (⛔ a re-send), and only while the person has
   * typed nothing in either field.
   */
  readonly initialDetails?: { readonly name: string; readonly dob: string; readonly note: ReactNode } | undefined
  /** Story 13.9a — a field worker's photos may be waiting: the draft read listed some, failed, or has not answered yet. Followed while the flow is open. */
  readonly mayHaveDraftPhotos?: boolean
  /** Story 13.9a — the draft was there and is not any more. ⛔ "It could not be read". */
  readonly draftGone?: boolean
  /** Story 13.9a — the host's screen is the one in front. */
  readonly inFront?: boolean
  /** Test seam — the API (default: the member client). */
  readonly api?: Pick<
    typeof memberAuth,
    'kycDocumentsStatus' | 'kycDocumentsConsent' | 'kycDocumentUpload' | 'kycDocumentsSubmit' | 'kycDocumentsResend' | 'kycFieldWorkerPhotoLink' | 'kycUseFieldWorkerPhotos'
  >
  /** Test seam — the waits (ms) between the status read's retries (default 400, 1200, 3000). */
  readonly statusRetryDelaysMs?: readonly number[]
}

/** "… : sent" — the review's own approved lines, spoken when a photo has become the person's. */
const SENT: Record<IdentityDocumentKind, string> = {
  pan_card: 'kyc_documents.review_pan_sent',
  aadhaar_masked: 'kyc_documents.review_aadhaar_sent',
  selfie: 'kyc_documents.review_selfie_sent',
}

/** The server says this person is no longer `pending-kyc`: they are already past every step of this flow. */
const isNotPending = (e: unknown): boolean => e instanceof ApiError && e.code === 'kyc.not_pending'
const hasCode = (e: unknown, code: string): boolean => e instanceof ApiError && e.code === code
const isConsentRequired = (e: unknown): boolean => e instanceof ApiError && e.code === 'kyc_documents.consent_required'

/** Read the status, retrying a failure (a dropped connection must not look like "nothing held"): the delays, then the last error. */
async function readStatus(read: () => ReturnType<typeof memberAuth.kycDocumentsStatus>, delays: readonly number[]) {
  for (let i = 0; ; i += 1) {
    try {
      return await withTimeout(read(), CALL_TIMEOUT_MS) // the transport has no limit of its own: a hung read left "Saving…" on the screen for ever
    } catch (e) {
      // A refusal the server MEANT (a 4xx other than "timed out" / "slow down") is the same answer next time: not retried.
      const refused = e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429
      if (refused || i >= delays.length) throw e
      await new Promise((r) => setTimeout(r, delays[i]))
    }
  }
}

export function IdentityDocumentsFlow({
  mode = 'signup',
  onUseTypedRoute,
  onSubmitted: onSubmittedProp,
  onLeave: onLeaveProp,
  initialDetails,
  mayHaveDraftPhotos = false,
  draftGone = false,
  inFront = true,
  api = memberAuth,
  statusRetryDelaysMs = [400, 1200, 3000],
}: IdentityDocumentsFlowProps) {
  const resend = mode === 'resend'
  const onSubmitted = onSubmittedProp ?? (() => undefined)
  const onLeave = onLeaveProp ?? (() => undefined)
  // In a re-send, the codes that end the flow go Home; in signup, `kyc.not_pending` means "already past every step" (Trap 4).
  const leaves = (e: unknown): boolean => (resend ? isLeaveCode(e) : isNotPending(e))
  const leave = (): void => (resend ? onLeave() : onSubmitted())
  const { locale } = useLocale()
  const [step, setStep] = useState<DocumentsStep>('loading')
  const t = useT()
  const [held, setHeld] = useState<IdentityDocumentKind[]>([])
  // Story 13.9a — what is offered, by the server's last answer; taking one of them again; the step that also says "no longer here".
  const [offer, setOffer] = useState<readonly IdentityDocumentKind[]>([])
  // Taking one of them again: the NUMBER of the visit to the camera, 0 for none. An upload the person went back from can end during a later visit.
  const [retaking, setRetaking] = useState(0)
  const visits = useRef(0)
  const [goneAt, setGoneAt] = useState<DocumentsStep | null>(null)
  // For an answer that arrives after a render it was not made in (a slow upload, a status read).
  const now = useRef({ step, held, offer, retaking, mayHaveDraftPhotos, inFront })
  now.current = { step, held, offer, retaking, mayHaveDraftPhotos, inFront }
  // An answer that came while another screen was over this one: `lost` of the move that waits for this screen to be in front again.
  const waiting = useRef<{ readonly lost: boolean } | null>(null)
  const alive = useRef(true)
  const reads = useRef(0)
  // What the person has typed, FIELD BY FIELD: an untouched one shows what a field worker typed, if anything, and empties with it.
  const [typed, setTyped] = useState<{ name?: string; dob?: string }>({})
  const offered = resend ? undefined : initialDetails
  const details = { name: typed.name ?? offered?.name ?? '', dob: typed.dob ?? offered?.dob ?? '' }
  const setDetails = (next: { name: string; dob: string }): void =>
    setTyped((x) => ({ ...x, ...(next.name === details.name ? {} : { name: next.name }), ...(next.dob === details.dob ? {} : { dob: next.dob }) }))
  // Story 13.9 — the worker's text can go while the review is open ("This wasn't me", left by the phone's Back): an emptied field is asked for
  // again, ⛔ sent empty.
  const emptiedOnReview = !resend && step === 'review' && (details.name.trim() === '' || details.dob.trim() === '')
  // A Submit is in flight (patch review F5): Back is then ⛔ a path to a second Submit with a corrected name that the first one
  // beat — the answer to the second would be "already past this step", and the first one's name would stand, unannounced.
  const submitting = useRef(false)
  // The last Submit was ABANDONED at its time limit and may still commit WITH THESE DETAILS (code review round 2, C1): going back to edit
  // them would let a corrected name lose to the slow first request — answered `not_pending`, read as success, the old name stored and
  // nobody told. So Back stays put until the server has answered once; the same details are retried.
  const submitUnknown = useRef(false)
  useEffect(() => {
    if (emptiedOnReview && !submitting.current) setStep('details')
  }, [emptiedOnReview])

  /** The `gone` step has said the line at once: the step that then shows it says it no second time. */
  const goneSaid = useRef(false)
  /** "Use" went unanswered and the status could not be read after it: they may be the person's now, so ⛔ "no longer here", ⛔ a camera, until a read succeeds. */
  const useUnanswered = useRef(false)

  /**
   * What was being asked about a field worker's photos when the person opened "This wasn't me" over this screen: its answer moves nothing on underneath (a camera would open behind the
   * question, AC9). The server is asked again when this screen is back in front, for by then the draft may be gone.
   */
  function waitsForFront(lost = false): boolean {
    if (now.current.inFront) return false
    waiting.current = { lost: lost || waiting.current?.lost === true }
    return true
  }
  useEffect(() => {
    if (!inFront || waiting.current === null) return
    const { lost } = waiting.current
    waiting.current = null
    // The draft may have gone while the step was only waiting for an answer. "gone" asks by itself, below.
    if (step !== 'gone') void reopen({ lost: lost || draftGone })
    // deps: the screen in front
  }, [inFront])

  /** The step rule (the header). `lost`: photos were on offer a moment ago; if none is now, and they are not the person's, the next step says so. */
  function open(s: PhotosStatus, lost = false): void {
    if (waitsForFront(lost)) {
      // What has become the person's is theirs whatever they answer there (`-709` Q8 A): never "no longer here".
      setHeld([...s.held])
      setOffer((o) => o.filter((k) => !s.held.includes(k)))
      return
    }
    useUnanswered.current = false
    const offered = resend ? null : s.from_field_worker
    const next: DocumentsStep =
      offered !== null ? (offered.consent_current ? 'worker_photos' : 'worker_consent') : s.consent_current ? nextStep(s.held, mode) : 'consent'
    const before = now.current.offer
    setHeld([...s.held])
    setOffer(offered?.kinds ?? [])
    setRetaking(0)
    const goneNow = lost && offered === null && before.some((k) => !s.held.includes(k))
    if (!goneNow) goneSaid.current = false // nothing to show: what was said at once must not silence a later line
    setGoneAt(goneNow ? next : null)
    setStep(next)
  }

  /** Read the status again and go by it. `otherwise`: what to do when it cannot be read (by default: the header's rule). The last call wins. */
  async function reopen(o: { readonly lost?: boolean; readonly otherwise?: () => void } = {}): Promise<void> {
    reads.current += 1
    const mine = reads.current
    setStep('loading')
    try {
      // A failed read is retried before it is believed: starting over at the consent on a dropped connection re-asks the tick and
      // re-photographs what the server already holds (code review R10). Only after the retries does it fall back.
      const s = await readStatus(() => api.kycDocumentsStatus(), statusRetryDelaysMs)
      if (alive.current && mine === reads.current) open(s, o.lost)
    } catch (e) {
      if (!alive.current || mine !== reads.current) return
      // Code review R37: a lost Submit answer, then re-opening the flow — the status read is refused `kyc.not_pending` (the member
      // is past this step): that is SUCCESS, ⛔ a consent to tick again and photographs the server already holds.
      if (leaves(e)) leave()
      else if (o.otherwise !== undefined) o.otherwise()
      else if (!waitsForFront(o.lost)) {
        const next: DocumentsStep = !resend && (now.current.mayHaveDraftPhotos || useUnanswered.current) ? 'status_failed' : 'consent'
        const { offer: offered, held: mine } = now.current
        setRetaking(0) // ⛔ left set: the phone's Back would jump to photos that are no longer on screen
        if (o.lost === true && next === 'consent' && offered.some((k) => !mine.includes(k))) setGoneAt(next)
        setStep(next)
      }
    }
  }

  useEffect(() => {
    alive.current = true
    void reopen()
    return () => {
      alive.current = false
    }
    // deps: once on mount
  }, [])

  // "Try again" was for photos that may be there. The draft read has now said there are none: today's flow.
  useEffect(() => {
    if (step !== 'status_failed' || mayHaveDraftPhotos || useUnanswered.current) return
    // Photos were on offer before the read that failed: say they have gone.
    if (now.current.offer.some((k) => !now.current.held.includes(k))) setGoneAt('consent')
    setStep('consent')
  }, [step, mayHaveDraftPhotos])

  // The draft is gone while its photos, or their consent, are on screen: off it AT ONCE (leaving them deletes their files), whatever is in front.
  const onWorkerPhotos = step === 'worker_consent' || step === 'worker_photos' || retaking > 0
  const goneTold = useRef(false)
  useEffect(() => {
    if (!draftGone) goneTold.current = false
    // Once for each time it goes: the server's answer after that is what counts.
    if (resend || !draftGone || !onWorkerPhotos || goneTold.current) return
    goneTold.current = true
    setRetaking(0)
    setStep('gone')
  }, [draftGone, onWorkerPhotos])
  useEffect(() => {
    if (step !== 'gone' || !inFront) return
    if (offer.length > 0) {
      goneSaid.current = true
      announce(t('kyc_documents.worker_photos_gone'))
    }
    void reopen({ lost: true })
    // deps: the step and the screen in front — ⛔ `t`
  }, [step, inFront])

  // "No longer here" shown above a step (`withGone`) is SAID too. A parent's effect runs after its child's, so this is not cut by the step's own heading.
  const saidAbove = useRef<DocumentsStep | null>(null)
  useEffect(() => {
    if (goneAt === null || step !== goneAt) {
      saidAbove.current = null
      return
    }
    // ⛔ Over another screen ("This wasn't me"): it waits, and is said once when this one is in front.
    if (!inFront || saidAbove.current === step) return
    saidAbove.current = step
    // The draft that went while its photos were on screen was said at once, by the `gone` step.
    if (goneSaid.current) goneSaid.current = false
    else announce(t('kyc_documents.worker_photos_gone'))
    // deps: each time the line appears — ⛔ `t`
  }, [goneAt, step, inFront])

  /** Back to the photos without a new one — the button, and the phone's Back, from every view of the camera step. */
  function leaveRetake(): void {
    setRetaking(0)
    // None left when an earlier try landed during this one: on to what is missing. ⚠ From the ref: the phone's Back holds the render the visit began in.
    const { offer: o, held: h } = now.current
    setStep(o.length > 0 ? 'worker_photos' : nextStep(h, mode))
  }
  useEffect(() => {
    // ⛔ While another screen is over this one: its Back is not ours to take.
    if (retaking === 0 || !inFront) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      leaveRetake()
      return true
    })
    return () => sub.remove()
  }, [retaking, inFront])

  /** The person's own photo is with the Trust, by what this phone knows. */
  function keptOwn(kind: IdentityDocumentKind): void {
    const { step: at, held: h, offer: o } = now.current
    const nowHeld = h.includes(kind) ? h : [...h, kind]
    const left = o.filter((k) => k !== kind)
    setHeld(nowHeld)
    setOffer(left)
    // An upload that ends after the person went back AND on, to a camera again also for this very photo: what they are doing now is not interrupted.
    if (at !== 'worker_photos' && at !== 'loading') return
    if (waitsForFront()) return
    setRetaking(0)
    setStep(left.length > 0 ? 'worker_photos' : nextStep(nowHeld, mode))
  }

  /** "Use". False: the server's own status says they were not saved. ⚠ A time limit is an UNKNOWN outcome, so the status is what is believed. */
  async function makeTheirs(kinds: readonly IdentityDocumentKind[]): Promise<boolean> {
    let s: PhotosStatus
    try {
      s = await withTimeout(api.kycUseFieldWorkerPhotos(kinds), CALL_TIMEOUT_MS)
    } catch (e) {
      if (!alive.current) return true
      if (leaves(e)) {
        leave()
        return true
      }
      try {
        s = await readStatus(() => api.kycDocumentsStatus(), statusRetryDelaysMs)
      } catch (e2) {
        useUnanswered.current = !(e instanceof ApiError) // an answer, whatever it says, settles the "Use"; a lost one does not
        if (alive.current) {
          if (leaves(e2)) leave()
          else if (!waitsForFront(true)) setStep('status_failed')
        }
        return true
      }
      const still = s.from_field_worker
      if (still !== null && still.consent_current && kinds.every((k) => still.kinds.includes(k))) return false
    }
    if (!alive.current) return true
    const used = kinds.filter((k) => s.held.includes(k))
    if (used.length > 0) announce(used.map((k) => t(SENT[k])).join('. '))
    open(s, true)
    return true
  }

  // The system back button on the review goes back to the details the person typed (kept in state) — the review has no visible
  // "change" control, and a new control would be a new member-facing word (code review R10; BigDev's to approve).
  useEffect(() => {
    if (step !== 'review') return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // Story 3.16a (DL11 (d)) — a re-send has no details step: Back returns to the last photo.
      if (!submitting.current && !submitUnknown.current) setStep(resend ? CAPTURES[CAPTURES.length - 1]!.kind : 'details')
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
  if (step === 'status_failed') {
    return (
      <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background" testID="identity-documents-status-failed">
        <StatusFailedLine text={t('kyc_documents.status_failed')} />
        <BigButton solid label={t('started_for_you.retry')} onPress={() => void reopen({ lost: true })} testID="identity-documents-status-retry" />
        {onUseTypedRoute !== undefined ? <BigButton label={t('kyc_documents.consent_alternative_link')} onPress={onUseTypedRoute} /> : null}
      </YStack>
    )
  }
  if (step === 'gone') {
    return (
      <YStack flex={1} justify="center" px="$6" bg="$background">
        {offer.length > 0 ? <Paragraph testID="identity-documents-gone">{t('kyc_documents.worker_photos_gone')}</Paragraph> : <Spinner accessibilityLabel={t('loading')} />}
      </YStack>
    )
  }
  if (step === 'worker_consent') {
    return (
      <ConsentStep
        key="worker"
        forFieldWorkerPhotos
        {...(onUseTypedRoute !== undefined ? { onUseTypedRoute } : {})}
        onConsent={async () => {
          try {
            // Bounded: the transport has no time limit, and on a dead line Continue would spin for ever.
            await withTimeout(api.kycDocumentsConsent(locale === 'en' ? 'en' : 'hi', 'field_worker_photos'), CALL_TIMEOUT_MS)
          } catch (e) {
            if (leaves(e)) return leave()
            // Nothing was recorded: they went while the person was reading.
            if (hasCode(e, 'kyc_documents.no_field_worker_photos')) return void reopen({ lost: true })
            throw e
          }
          void reopen({ lost: true })
        }}
      />
    )
  }
  if (step === 'worker_photos') {
    return (
      <FieldWorkerPhotos
        kinds={offer}
        link={(kind) => api.kycFieldWorkerPhotoLink(kind)}
        onUse={makeTheirs}
        onRetake={(kind) => {
          visits.current += 1
          setRetaking(visits.current)
          setStep(kind)
        }}
        onStale={() => void reopen({ lost: true })}
        canRetakeAadhaar={isAadhaarGateAvailable()}
        {...(onUseTypedRoute !== undefined ? { onUseTypedRoute } : {})}
      />
    )
  }
  // The first step after the photos went says so, above its own words.
  const withGone = (view: ReactNode) =>
    goneAt === step ? (
      <YStack flex={1} bg="$background">
        <Paragraph px="$6" pt="$4" testID="identity-documents-gone">
          {t('kyc_documents.worker_photos_gone')}
        </Paragraph>
        <YStack flex={1}>{view}</YStack>
      </YStack>
    ) : (
      view
    )
  if (step === 'consent') {
    return withGone(
      <ConsentStep
        {...(onUseTypedRoute !== undefined && !resend ? { onUseTypedRoute } : {})}
        onConsent={async () => {
          try {
            await api.kycDocumentsConsent(locale === 'en' ? 'en' : 'hi')
          } catch (e) {
            if (leaves(e)) {
              leave() // signup: already past this step (submitted on another screen or device); re-send: not offered now
              return
            }
            throw e
          }
          const onward = (): void => (waitsForFront() ? undefined : setStep(nextStep(held, mode)))
          // Photos may be waiting that the last status did not show: asked again before the camera opens (Story 13.9a).
          if (!resend && now.current.mayHaveDraftPhotos) void reopen({ otherwise: onward })
          else onward()
        }}
      />,
    )
  }
  const capture = CAPTURES.find((c) => c.kind === step)
  if (capture !== undefined) {
    return withGone(
      <CaptureStep
        key={retaking > 0 ? `again-${retaking}` : capture.kind}
        kind={capture.kind}
        guidanceKey={capture.guidanceKey}
        facing={capture.facing}
        gated={capture.gated}
        upload={(form, kind, key) => trackUpload(memberPhotoScope(kind), api.kycDocumentUpload(form, kind, key), key)}
        uploadScope={memberPhotoScope(capture.kind)}
        // Story 7.23 (F16) — 10 MB on a slow phone and then the safety scan: given up on after 15 s, a refusal that came later was never shown.
        uploadTimeoutMs={UPLOAD_TIMEOUT_MS}
        {...(onUseTypedRoute !== undefined && !resend ? { onUseTypedRoute } : {})}
        onConsentRequired={() => {
          if (retaking === 0) setStep('consent')
          else if (retaking === now.current.retaking) void reopen({ lost: true })
        }}
        {...(retaking > 0 ? { goBack: { label: t('kyc_documents.worker_photos_retake_leave'), onPress: leaveRetake } } : {})}
        onNotPending={leave}
        {...(resend ? { leaveOn: { codes: RESEND_LEAVE_CODES, leave: onLeave } } : {})}
        onUploaded={(kind) => {
          if (retaking > 0) {
            if (!alive.current) return
            announce(t(SENT[kind]))
            // The person went back before this finished, and may be at the camera again: the list drops the kind, and nothing else moves.
            if (retaking !== now.current.retaking) return keptOwn(kind)
            return void reopen({ lost: true, otherwise: () => keptOwn(kind) })
          }
          const nowHeld = held.includes(kind) ? held : [...held, kind]
          setHeld(nowHeld)
          setStep(nextStep(nowHeld, mode))
        }}
      />,
    )
  }
  if (step === 'details' && !resend) {
    return withGone(<DetailsStep name={details.name} dob={details.dob} onChange={setDetails} onContinue={() => setStep('review')} note={typed.name === undefined || typed.dob === undefined ? offered?.note : undefined} />)
  }
  if (resend) {
    return (
      <ReviewStep
        showDetails={false}
        submitLabelKey="kyc_documents.resend_submit"
        onSubmit={async () => {
          submitting.current = true
          try {
            // Bounded: a Submit on a half-open connection must not hold Back for ever. A TIMEOUT is an UNKNOWN outcome
            // ([[feedback_timeout_is_unknown_outcome_not_failure]], DL11 (f)) — the flow leaves for Home, whose card re-reads and says
            // "sent" or offers the re-send again. ⛔ A retry from here (a second set the first one may have beaten).
            await withTimeout(api.kycDocumentsResend(), CALL_TIMEOUT_MS)
            onLeave()
          } catch (e) {
            if (e instanceof CallTimeoutError || isLeaveCode(e)) {
              onLeave()
              return
            }
            // A photo the server no longer holds (an incomplete draft) sends the person back to take it.
            if (e instanceof ApiError && e.code === 'kyc_documents.incomplete') {
              const missing = ((e.details as { missing?: IdentityDocumentKind[] } | undefined)?.missing ?? []) as IdentityDocumentKind[]
              const nowHeld = held.filter((k) => !missing.includes(k))
              setHeld(nowHeld)
              setStep(nextStep(nowHeld, mode))
              return
            }
            throw e // the review's one approved retry line
          } finally {
            submitting.current = false
          }
        }}
      />
    )
  }
  return (
    <ReviewStep
      name={details.name.trim()}
      dob={details.dob.trim()}
      {...(onUseTypedRoute !== undefined ? { onUseTypedRoute } : {})}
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

/** Shown and spoken once: the person is told why there is nothing here but "Try again". */
function StatusFailedLine({ text }: { readonly text: string }) {
  useEffect(() => {
    announce(text)
    // deps: once on arrival
  }, [])
  return <Paragraph accessibilityRole="alert">{text}</Paragraph>
}
