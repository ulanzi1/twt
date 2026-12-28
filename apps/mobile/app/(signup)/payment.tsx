// Signup payment step — pay the ₹110 Vyawastha Shulk via UPI Intent + self-attest the UTR (Story
// 3.6b, Task 8; AC5). The wizard's FINAL step — it closes the signup loop: on success the member enters `lock-in` and
// lands on the home tabs (Story 3.7's clock renders there).
//
// The payment body (intent → Pay via UPI → UTR → Confirm, the outstanding list, the retry lines) is
// `components/fee/FeePaymentBody.tsx` — extracted by Story 3.17 (DL6 (a)) so this step and the out-of-wizard
// `(fee)/joining-fee` screen cannot drift. (Story 3.15 DL6 removed the optional Reference Code box: a helper's code is
// asked in its own `assisted` step after the terms.)
//
// ── Story 3.17 (DL5) — the fee OPTIONAL by default ─────────────────────────────────────────────────────────────────
// The step reads `feeOptional` from GET /vyawastha-shulk/status, INDEPENDENT of the intent. While the fee is optional (or
// the status cannot be read — the shipped default; Submit re-checks): the intro is `payment.intro_optional` and, below
// today's Pay / UTR / Confirm block, "Continue without paying" calls Submit — rendered ALSO in the intent-503 view and
// while the intent loads, so a payment outage never stops a member who needs no payment. `lockInEntered` → home (as the
// confirm does); `outstanding` → today's outstanding list; 409 `vyawastha_shulk.fee_required` → `payment.skip_unavailable`
// and the button hidden; every other failure → the SKIP path's own retry lines (`payment.skip_policy_unavailable` /
// `payment.skip_error_generic` — review R2: today's `payment.policy_unavailable` says "Your payment is saved" and
// `payment.error_generic` says "your payment", both false for a member who paid nothing). Where the fee is required:
// today's screen exactly.
//
// ── Story 3.17 code review (2026-11-28) ───────────────────────────────────────────────────────────────────────────
// R1: Skip, Pay and Confirm exclude each other (Skip disabled while Confirm is in flight or a UTR is typed that Confirm has not
// failed on — the member is mid-attestation, Confirm is their way on; R45 / R50: once a Confirm has FAILED on it Skip is back,
// because for a returning payer Confirm is no way on, W12; Pay and Confirm disabled while Skip is in flight) and a double tap in
// one tick fires ONE request (a ref guard here and in the body). R10: until the status is read the intro is EMPTY (no required-fee line that
// then swaps). R11 — WITHDRAWN by the fix-diff review: a member who has already paid but not joined (a step was outstanding,
// they came back) KEEPS Skip — it is their only working way on: Confirm needs a fresh intent whose `tr` is new, so the same
// UTR hits the one-UTR-per-Pariwar unique constraint, which the signup confirm does not map (deferred-work, Story 3.17 W12).
// R12: a 409 `fee_required` refreshes
// Home's cached fee status. R13: Confirm's and Skip's outcomes (the outstanding list, the error) clear each other when the
// other action starts. R6: going home waits for Home's refetches for at most ~2 s (`invalidateJoiningReads`). Round 5
// (2026-11-29): R55 — the status this step reads is written to Home's fee-status cache; R58 — Skip's outstanding list is spoken
// once through `announce()` (the device re-pass heard nothing from its polite region).
//
// ── Accessibility (AC5 / P0-2c) ─────────────────────────────────────────────────────────────────
// The new button names its action and carries a hint; its outcome lines are announced (the error: role=alert; Skip's
// outstanding list: `announce()`, R58). The
// visible hint text under the button is hidden from the accessibility tree (the button's own `accessibilityHint` is read once).

import { useCallback, useEffect, useRef, useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Spinner, Text, YStack } from 'tamagui'

import { FeePaymentBody, OutstandingSteps, useStepLabel, type ConfirmState } from '../../components/fee/FeePaymentBody'
import { useDraftGone } from '../../components/registration-draft/useRegistrationDraft'
import { invalidateJoiningReads } from '../../components/fee/invalidate-joining-reads'
import { vyawasthaShulkStatusKey } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { announce } from '../../lib/announce'
import { memberAuth } from '../../lib/member-api'

type LockInGateStep = 'kyc' | 'nominees' | 'medical' | 'tc'

/** What the status says about the fee in this Pariwar. `unreadable` = the read failed — treated as the default, optional. */
type FeeSwitch = 'loading' | 'optional' | 'required' | 'unreadable'

export default function PaymentScreen() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()
  const stepLabel = useStepLabel()

  // ⭐ Story 3.17 device pass (2026-11-28) — the "Finish joining" card opens this step FROM Home, so Home's fee-status and
  // lock-in-status reads are already cached: going home without invalidating them showed the card again after the member had
  // joined. Both the Confirm and Submit paths invalidate before going home — and (review R6) wait for the refetches for at
  // most ~2 s, so a slow link cannot hold a member who has already joined on a disabled spinner.
  const draftGone = useDraftGone()
  async function goHomeJoined(): Promise<void> {
    // Story 13.9 (AC11) — joining deleted what a field worker had started: the line goes at once, before the wait below. ⛔ Throws.
    await draftGone()
    await invalidateJoiningReads(queryClient)
    router.replace('/(tabs)')
  }

  const [feeSwitch, setFeeSwitch] = useState<FeeSwitch>('loading')
  // Submit answered 409 `fee_required` — the fee is required here after all: hide the button, say so.
  const [skipRefused, setSkipRefused] = useState(false)
  const [skipBusy, setSkipBusy] = useState(false)
  const [skipError, setSkipError] = useState<string | null>(null)
  const [skipOutstanding, setSkipOutstanding] = useState<LockInGateStep[]>([])
  // R1 — a double tap in ONE tick reads the same `skipBusy` render; the ref closes that window.
  const skipInFlight = useRef(false)
  // R1 / R13 — what the body tells us about Confirm: in flight, and a UTR typed.
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [confirmUtrPending, setConfirmUtrPending] = useState(false)
  // R13 — bumped when Skip starts: the body clears Confirm's outstanding list and error.
  const [outcomeResetToken, setOutcomeResetToken] = useState(0)

  // Confirm starting clears Skip's outcome (its outstanding list and its error) — only one latest word on the screen.
  const onConfirmStateChange = useCallback((state: ConfirmState) => {
    setConfirmBusy(state.busy)
    setConfirmUtrPending(state.utrPending)
    if (state.busy) {
      setSkipError(null)
      setSkipOutstanding([])
    }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const status = await memberAuth.vyawasthaShulkStatus()
        if (active) {
          // R55 — the read Home's cards key on (`vyawasthaShulkStatusKey`, 1 h fresh, 7 d persisted) gets THIS answer: where the
          // fee is now required no Skip is drawn, so R12's 409 refresh can never run, and "Finish joining" would stay on Home.
          queryClient.setQueryData(vyawasthaShulkStatusKey, status)
          setFeeSwitch(status.feeOptional ? 'optional' : 'required')
        }
      } catch {
        if (active) setFeeSwitch('unreadable')
      }
    })()
    return () => {
      active = false
    }
  }, [queryClient])

  const feeOptional = (feeSwitch === 'optional' || feeSwitch === 'unreadable') && !skipRefused
  // R1 — Skip is off while it is in flight, while Confirm is in flight, and while a UTR is typed (the member has paid) — but
  // R45: not once Confirm has FAILED on it (`utrPending` is false again then), or a returning payer, whose same UTR can never
  // be confirmed (W12), would be stranded behind a button that stays off.
  const skipDisabled = skipBusy || confirmBusy || confirmUtrPending

  async function onSkip(): Promise<void> {
    if (skipInFlight.current || confirmBusy || confirmUtrPending) return
    skipInFlight.current = true
    setSkipBusy(true)
    setSkipError(null)
    setSkipOutstanding([])
    setOutcomeResetToken((n) => n + 1)
    try {
      const res = await memberAuth.vyawasthaShulkSubmit()
      if (res.lockInEntered) {
        await goHomeJoined()
        return
      }
      setSkipOutstanding(res.outstanding)
      // R58 (from D4, family 13 (d)) — the list is SPOKEN, once: its intro and each step, in the member's language. The list
      // itself then carries no live region (`announced`), so nothing speaks it a second time.
      announce(`${t('payment.outstanding_intro')} ${res.outstanding.map(stepLabel).join(', ')}`)
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code === 'vyawastha_shulk.fee_required') {
        setSkipRefused(true)
        setSkipError(t('payment.skip_unavailable'))
        // R12 — Home's cached `feeOptional: true` (1 h fresh, 7 d persisted) is wrong now: refresh it (fire and forget).
        void queryClient.invalidateQueries({ queryKey: vyawasthaShulkStatusKey })
      } else if (code === 'lock_in.policy_unavailable') {
        // R2 — the SKIP path's own lines: nothing was paid, so ⛔ "Your payment is saved" / "your payment".
        setSkipError(t('payment.skip_policy_unavailable'))
      } else {
        setSkipError(t('payment.skip_error_generic'))
      }
    } finally {
      skipInFlight.current = false
      setSkipBusy(false)
    }
  }

  const footer =
    feeOptional || skipError !== null || skipOutstanding.length > 0 ? (
      <YStack gap="$2" testID="payment-skip">
        {feeOptional ? (
          <>
            <Button
              height={56}
              disabled={skipDisabled}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={t('payment.skip_cta')}
              accessibilityHint={t('payment.skip_hint')}
              accessibilityState={{ disabled: skipDisabled, busy: skipBusy }}
              onPress={onSkip}
              testID="payment-skip-cta"
            >
              {skipBusy ? <Spinner accessibilityLabel={t('loading')} /> : t('payment.skip_cta')}
            </Button>
            {/* R14 — the hint stays VISIBLE (DL5) but is hidden from the accessibility tree: the button's own
                `accessibilityHint` carries it, so TalkBack reads it once, not twice. */}
            <Text
              color="$colorPress"
              accessibilityRole="text"
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              {t('payment.skip_hint')}
            </Text>
          </>
        ) : null}
        <OutstandingSteps steps={skipOutstanding} announced />
        {skipError !== null ? (
          <Text color="#C0392B" accessibilityRole="alert" accessibilityLiveRegion="assertive" testID="payment-skip-error">
            {skipError}
          </Text>
        ) : null}
      </YStack>
    ) : null

  return (
    <FeePaymentBody
      // R10 — EMPTY until the status is read: the required-fee line would show, then swap (unannounced) to the optional one.
      intro={feeSwitch === 'loading' ? '' : feeOptional ? t('payment.intro_optional') : t('payment.intro')}
      onLockInEntered={goHomeJoined}
      footer={footer}
      locked={skipBusy}
      outcomeResetToken={outcomeResetToken}
      onConfirmStateChange={onConfirmStateChange}
    />
  )
}
