// The joining-fee payment BODY — extracted from `app/(signup)/payment.tsx` (Story 3.17, DL6 (a)) so the signup step and
// the out-of-wizard `app/(fee)/joining-fee.tsx` ("pay the fee at any time") share ONE body and cannot drift
// (`(renewal)/payment.tsx` COPIED the signup body; this one is shared instead).
//
// Flow (Story 3.6b, unchanged): fetch the server-built UPI Intent on mount (the amount + VPA are server-authoritative —
// the client never names them; R4) → "Pay via UPI" opens the OS UPI app via Linking.openURL → on return the member pastes
// the UTR (long-press paste; its shape is checked before it is sent — Story 7.24) → "Confirm payment" posts /confirm. (Story 3.15 DL6
// removed the optional Reference Code box: a helper's code is asked in its own `assisted` step after the terms.) On
// lockInEntered → the caller's `onLockInEntered`; on outstanding steps → surface which is incomplete; on 503
// lock_in.policy_unavailable → graceful retry (the receipt is already saved; re-confirm completes once provisioned).
//
// ⭐ Story 3.17 — `footer` renders in ALL THREE views (the intent-503 `loadFailed` view, the `!intent` spinner, and the
// ready view), so "Continue without paying" is never hidden by a payment outage (DL5). `intro` is the caller's line; an
// EMPTY `intro` renders no paragraph at all (code review R10 — the caller has nothing true to say until it knows the fee
// switch). The three views share ONE ScrollView and ONE container, so the footer stays reachable by scrolling at a large font
// or in Hindi, and it is the SAME mounted node across the views (no focus reset when the intent arrives — R7).
//
// ⭐ Story 3.17 code review R1 / R13 — three OPTIONAL props let a caller's own action (the signup step's "Continue without
// paying") and this body's Confirm exclude each other: `locked` (the caller's action is in flight — Pay and Confirm are
// disabled), `outcomeResetToken` (the caller's action just started — Confirm's outstanding list and error are cleared) and
// `onConfirmStateChange` (Confirm is in flight / a UTR is typed and has not just failed — the caller disables its action and clears ITS outcome when
// Confirm starts). `(fee)/joining-fee` passes none of them, so the props change nothing there — but the screen is NOT
// untouched: it shares the restructured single ScrollView (all three views), the double-tap guard on Confirm, the labelled
// busy spinner and the bounded wait before going home (R6 / R7). Seen there on the device re-pass (its item 7 — code review R56):
// the ready view in the shared ScrollView, a UTR + Confirm → one receipt, Home within 1 s. ⛔ NOT seen on `(fee)`: its
// load-failed and loading views, the same-tick double-tap guard, and the busy spinner.
//
// ── Accessibility (AC5 / P0-2c) ─────────────────────────────────────────────────────────────────
// Every control carries accessibilityLabel + accessibilityHint; the action labels NAME THE ACTION (WCAG 2.5.3
// Label-in-Name — 3.6a P7); payment status + outstanding-step messages are announced (polite live region); errors are
// announced (role=alert). ScrollView-wrapped so the CTA isn't clipped on small devices. Bilingual via @twt/i18n; the
// amount/VPA come from the server (server-authoritative — NOT i18n).

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Linking, ScrollView } from 'react-native'

import { typedPaymentNumber, type LockInGateStep } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, H2, Input, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { memberAuth } from '../../lib/member-api'

/** Story 3.17a (AC6) — the 409 for a payment reference already used in the Pariwar (somebody else's, or this member's own old one). */
export const UTR_ALREADY_USED = 'vyawastha_shulk.utr_already_used'

interface Intent {
  upiUrl: string
  tr: string
  amountInr: number
  vpa: string
}

/** The step's label for an outstanding lock-in gate condition. */
export function useStepLabel(): (step: LockInGateStep) => string {
  const t = useT()
  return (step) => {
    switch (step) {
      case 'kyc':
        return t('payment.step_kyc')
      case 'nominees':
        return t('payment.step_nominees')
      case 'medical':
        return t('payment.step_medical')
      case 'tc':
        return t('payment.step_tc')
    }
  }
}

/**
 * Today's outstanding-step list (announced) — the confirm's, and (Story 3.17) Submit's: the lock-in gate found a step
 * incomplete. Includes a "Go back" CTA so the member is not stranded without a path to fix the step.
 */
/**
 * The outstanding list. `announced` — Story 3.17 code review R58 (from D4, family 13 (d)): the CALLER speaks the list once through
 * `lib/announce.ts`, so the list carries ⛔ no live region of its own (TalkBack did not speak the polite region of a freshly mounted
 * list on the device re-pass, and a working region beside an announcement would speak it twice). Without it (the Confirm path,
 * Story 3.6b's) the polite region stays as it was — W21 keeps that half.
 */
export function OutstandingSteps({ steps, announced = false }: { steps: readonly LockInGateStep[]; announced?: boolean }) {
  const t = useT()
  const router = useRouter()
  const stepLabel = useStepLabel()
  if (steps.length === 0) return null
  return (
    <YStack gap="$2" {...(announced ? {} : { accessibilityLiveRegion: 'polite' as const })} testID="payment-outstanding">
      <Text color="$colorPress" accessibilityRole="text">
        {t('payment.outstanding_intro')}
      </Text>
      {steps.map((step) => (
        <Text key={step} accessibilityRole="text">
          {`• ${stepLabel(step)}`}
        </Text>
      ))}
      <Button
        height={48}
        accessibilityRole="button"
        accessibilityLabel={t('payment.go_back')}
        accessibilityHint={t('payment.go_back_hint')}
        onPress={() => router.back()}
      >
        {t('payment.go_back')}
      </Button>
    </YStack>
  )
}

export interface FeePaymentBodyProps {
  /** The intro line (the signup step: `payment.intro`, or `payment.intro_optional` while the fee is optional). */
  intro: string
  /**
   * Story 3.19a (AC3 (b)) — the Confirm button's spoken hint. Default `payment.confirm_hint` (*"…and complete signup"* — the signup
   * wizard's); the joining-fee screen passes its own, as every member who reaches that screen has already joined.
   */
  confirmHint?: string
  /** The member entered lock-in (or was already in it) — the caller navigates. */
  onLockInEntered: () => void | Promise<void>
  /** Story 3.17a (CR2-P6) — Confirm failed, or its reply was lost (the payment may still be stored): the caller refreshes its own reads. */
  onConfirmFailed?: () => void
  /** Story 3.17 — rendered in EVERY view (load-failed, loading, ready). */
  footer?: ReactNode
  /** Story 3.17 R1 — the caller's own action is in flight: Pay and Confirm are disabled. */
  locked?: boolean
  /** Story 3.17 R13 — a CHANGE of this number clears Confirm's outstanding list and error (the caller's action just started). */
  outcomeResetToken?: number
  /**
   * Story 3.17 R1 / R13 / R50 — reports Confirm in flight and whether a UTR is pending (typed, and not failed on), whenever either
   * changes (and once on mount). ⚠ Must be a STABLE function (`useCallback`): it sits in an effect's dependency list, and the
   * caller clears its own Skip outcome when this fires with `busy: true` — an inline arrow would re-fire the effect every render.
   */
  onConfirmStateChange?: (state: ConfirmState) => void
}

/** What the body tells the caller about Confirm — enough for the caller to exclude its own action. */
export interface ConfirmState {
  /** Confirm's request is in flight. */
  busy: boolean
  /**
   * A UTR is typed and Confirm has NOT failed on it since it was last edited: the member is mid-attestation — Confirm is their way
   * on, ⛔ skipping.
   * ⚠ R45 / R50 (the adversarial review, rounds 2 and 3): once a Confirm FAILS this is `false` again although the UTR is still in the
   * field — Confirm may be no way on for that reference (since Story 3.17a a payer who returns after an outstanding step CAN confirm
   * the same UTR again; somebody else's reference is refused), so a Skip that stayed off would strand them. It is its OWN flag (`confirmFailed`), NOT "an
   * error is showing": the caller's action starting clears the banner (R13), Pay clears it, and a Pay failure sets one — none of
   * those says anything about whether Confirm failed. Typing, or a new Confirm, turns it back on.
   */
  utrPending: boolean
}

export function FeePaymentBody({
  intro,
  confirmHint,
  onLockInEntered,
  onConfirmFailed,
  footer,
  locked,
  outcomeResetToken,
  onConfirmStateChange,
}: FeePaymentBodyProps) {
  const t = useT()
  const isLocked = locked === true

  const [intent, setIntent] = useState<Intent | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [utr, setUtr] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // R50 — a Confirm FAILED on the UTR as typed (set in onConfirm's catch; cleared by typing or by the next Confirm). Never by the
  // outcome reset (R13), by Pay, or by a Pay failure — those touch `error`, which is the banner, not this fact.
  const [confirmFailed, setConfirmFailed] = useState(false)
  const [outstanding, setOutstanding] = useState<LockInGateStep[]>([])
  // R1 — a double tap in ONE tick reads the same `busy` render; the ref closes that window.
  const confirmInFlight = useRef(false)
  // R52 — the UTR field's LATEST value: a Confirm that fails after the member EDITED the field did not fail on what is typed now.
  const utrRef = useRef('')
  const hasUtr = utr.trim().length > 0

  useEffect(() => {
    onConfirmStateChange?.({ busy, utrPending: hasUtr && !confirmFailed })
  }, [busy, hasUtr, confirmFailed, onConfirmStateChange])

  // R13 — the caller's action started: whatever Confirm last said is no longer the latest word.
  useEffect(() => {
    if (outcomeResetToken === undefined) return
    setError(null)
    setOutstanding([])
  }, [outcomeResetToken])

  // Fetch the server-built UPI Intent on mount (or retry). A 503 (unconfigured VPA) or any other
  // failure renders the graceful unavailable state (the screen cannot proceed without the intent).
  useEffect(() => {
    let active = true
    setLoadFailed(false)
    void (async () => {
      try {
        const data = await memberAuth.vyawasthaShulkIntent()
        if (active) setIntent(data)
      } catch {
        if (active) setLoadFailed(true)
      }
    })()
    return () => {
      active = false
    }
  }, [retryCount])

  async function onPay(): Promise<void> {
    if (!intent || isLocked) return
    setError(null)
    try {
      await Linking.openURL(intent.upiUrl)
    } catch {
      // No UPI app installed / the OS rejected the deep link — keep the member on-screen with the
      // UTR field so they can still attest a payment made another way.
      setError(t('payment.error_generic'))
    }
  }

  async function onConfirm(): Promise<void> {
    if (!intent || isLocked || confirmInFlight.current) return
    if (!utr.trim()) {
      setError(t('payment.utr_required'))
      return
    }
    const attempted = utr.trim()
    // Story 7.24 (DL6) — what the server would refuse is said here, before anything is sent. ⭐ It counts as a failed Confirm: otherwise the caller's
    // "Continue without paying" stays off behind a number that can never be confirmed (R45 / R50).
    if (typedPaymentNumber(attempted) === null) {
      setConfirmFailed(true)
      setOutstanding([])
      setError(t('payment.utr_invalid'))
      return
    }
    confirmInFlight.current = true
    setBusy(true)
    setConfirmFailed(false)
    setError(null)
    setOutstanding([])
    try {
      const res = await memberAuth.vyawasthaShulkConfirm({
        tr: intent.tr,
        utr: attempted,
      })
      if (res.lockInEntered) {
        // Lock-in entered (or already) — the caller navigates. Story 3.7's clock widget renders on the tabs.
        await onLockInEntered()
        return
      }
      // Receipt saved, but an earlier step is incomplete — surface which (announced live region).
      setOutstanding(res.outstanding)
    } catch (err) {
      onConfirmFailed?.()
      // The receipt is persisted server-side regardless; a 503 lock_in.policy_unavailable means the
      // Pariwar's lock-in policy isn't provisioned yet — a graceful, idempotent retry completes it.
      // R52: only if the field STILL holds the UTR that was attempted. Edited meanwhile, the new value was never tried — Skip must stay
      // off (the member is mid-attestation again) and the failure of the OLD value must not be shown beside the new one.
      if (utrRef.current.trim() === attempted) {
        setConfirmFailed(true)
        const code = (err as { code?: string }).code
        setError(
          code === 'lock_in.policy_unavailable'
            ? t('payment.policy_unavailable')
            : code === UTR_ALREADY_USED
              ? t('payment.error_utr_used')
              : t('payment.error_generic'),
        )
      }
    } finally {
      confirmInFlight.current = false
      setBusy(false)
    }
  }

  const errorBanner = error ? (
    <Text color="#C0392B" accessibilityRole="alert" accessibilityLiveRegion="assertive">
      {error}
    </Text>
  ) : null

  // ⭐ R7 — ONE ScrollView and ONE container for all three views (the load-failed and loading views used to be bare, centred,
  // non-scrolling stacks that now also carry the footer: its button, hint, alert and outstanding list clipped at a large font
  // or in Hindi). The two short views centre through `contentContainerStyle` (a short view fills the screen and centres; a
  // tall one just scrolls); the ready view is the same top-aligned column as before. The view's content sits in a fragment
  // and the footer is the container's SECOND child in every view, so React keeps the footer mounted when the view changes.
  const view: 'load-failed' | 'loading' | 'ready' = loadFailed ? 'load-failed' : !intent ? 'loading' : 'ready'
  const centred = view !== 'ready'
  const viewTestId = view === 'load-failed' ? 'payment-load-failed' : view === 'loading' ? 'payment-loading' : 'payment-ready'

  return (
    // Device re-pass (2026-11-29): the column's `bg` covers only its own height, so the two short views floated as a light
    // island inside the darker screen (and the ready view ended in a darker band). A full-screen wrapper in the SAME theme
    // background fills it — the scroll container's pinned structure (`payment-scroll`, its centring) is unchanged.
    <YStack flex={1} bg="$background">
      <ScrollView
        contentContainerStyle={centred ? { flexGrow: 1, justifyContent: 'center' } : { flexGrow: 1 }}
        testID="payment-scroll"
      >
        <YStack
          gap="$4"
          px="$6"
          py={centred ? undefined : '$6'}
          items={view === 'loading' ? 'center' : undefined}
          bg="$background"
          testID={viewTestId}
        >
          <>
            {view === 'load-failed' ? (
              // The intent could not be built (503 unconfigured, or transient) — graceful unavailable state.
              <>
                <H2>{t('payment.title')}</H2>
                <Paragraph color="$colorPress" accessibilityRole="text" accessibilityLiveRegion="polite">
                  {t('payment.unconfigured')}
                </Paragraph>
                <Button
                  theme="accent"
                  height={56}
                  accessibilityRole="button"
                  accessibilityLabel={t('payment.retry')}
                  accessibilityHint={t('payment.retry_hint')}
                  onPress={() => setRetryCount((n) => n + 1)}
                >
                  {t('payment.retry')}
                </Button>
              </>
            ) : view === 'loading' ? (
              // Still building the intent.
              <Spinner accessibilityLabel={t('loading')} />
            ) : intent ? (
              <>
                <H2>{t('payment.title')}</H2>
                {/* R10 — an EMPTY intro renders nothing (the caller does not know the fee switch yet). */}
                {intro !== '' ? (
                  <Paragraph color="$colorPress" accessibilityRole="text">
                    {intro}
                  </Paragraph>
                ) : null}

                {/* Amount due — server-authoritative (NOT i18n); the label is i18n, the figure is from the server. */}
                <Text fontWeight="600" accessibilityRole="text">
                  {`${t('payment.amount_label')}: ₹${intent.amountInr}`}
                </Text>

                {/* Pay via UPI — hands off to the OS UPI app. The label NAMES the action (WCAG 2.5.3). */}
                <Button
                  theme="accent"
                  height={56}
                  disabled={isLocked}
                  accessibilityRole="button"
                  accessibilityLabel={t('payment.pay_cta')}
                  accessibilityHint={t('payment.pay_hint')}
                  accessibilityState={{ disabled: isLocked }}
                  onPress={onPay}
                >
                  {t('payment.pay_cta')}
                </Button>

                {/* UTR self-attest — its shape is checked when Confirm is pressed (Story 7.24); the server decides. */}
                <Text accessibilityRole="text">{t('payment.utr_label')}</Text>
                <Input
                  value={utr}
                  onChangeText={(v) => {
                    setError(null)
                    setConfirmFailed(false)
                    utrRef.current = v
                    setUtr(v)
                  }}
                  autoCapitalize="characters"
                  accessibilityLabel={t('payment.utr_label')}
                  accessibilityHint={t('payment.utr_help')}
                />
                <Text color="$colorPress" accessibilityRole="text">
                  {t('payment.utr_help')}
                </Text>

                {/* Outstanding-step list — announced when the receipt saved but a prior step is incomplete. */}
                <OutstandingSteps steps={outstanding} />

                {errorBanner}

                <Button
                  theme="accent"
                  height={56}
                  disabled={busy || isLocked || !hasUtr}
                  accessibilityRole="button"
                  accessibilityLabel={t('payment.confirm_cta')}
                  accessibilityHint={confirmHint ?? t('payment.confirm_hint')}
                  accessibilityState={{ disabled: busy || isLocked || !hasUtr, busy }}
                  onPress={onConfirm}
                >
                  {busy ? <Spinner accessibilityLabel={t('loading')} /> : t('payment.confirm_cta')}
                </Button>
              </>
            ) : null}
          </>
          {footer}
        </YStack>
      </ScrollView>
    </YStack>
  )
}
