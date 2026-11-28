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
// and the button hidden; 503s → today's retry lines. Where the fee is required: today's screen exactly.
//
// ── Accessibility (AC5 / P0-2c) ─────────────────────────────────────────────────────────────────
// The new button names its action and carries a hint; its outcome lines are announced (role=alert / polite region).

import { useEffect, useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Spinner, Text, YStack } from 'tamagui'

import { FeePaymentBody, OutstandingSteps } from '../../components/fee/FeePaymentBody'
import { vyawasthaShulkStatusKey } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { lockInStatusKey } from '../../components/lock-in/useLockInClockQuery'
import { memberAuth } from '../../lib/member-api'

type LockInGateStep = 'kyc' | 'nominees' | 'medical' | 'tc'

/** What the status says about the fee in this Pariwar. `unreadable` = the read failed — treated as the default, optional. */
type FeeSwitch = 'loading' | 'optional' | 'required' | 'unreadable'

export default function PaymentScreen() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()

  // ⭐ Story 3.17 device pass (2026-11-28) — the "Finish joining" card opens this step FROM Home, so Home's fee-status and
  // lock-in-status reads are already cached: going home without invalidating them showed the card again after the member had
  // joined. Both the Confirm and Submit paths invalidate before going home.
  async function goHomeJoined(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: vyawasthaShulkStatusKey }),
      queryClient.invalidateQueries({ queryKey: lockInStatusKey }),
    ])
    router.replace('/(tabs)')
  }

  const [feeSwitch, setFeeSwitch] = useState<FeeSwitch>('loading')
  // Submit answered 409 `fee_required` — the fee is required here after all: hide the button, say so.
  const [skipRefused, setSkipRefused] = useState(false)
  const [skipBusy, setSkipBusy] = useState(false)
  const [skipError, setSkipError] = useState<string | null>(null)
  const [skipOutstanding, setSkipOutstanding] = useState<LockInGateStep[]>([])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const status = await memberAuth.vyawasthaShulkStatus()
        if (active) setFeeSwitch(status.feeOptional ? 'optional' : 'required')
      } catch {
        if (active) setFeeSwitch('unreadable')
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const feeOptional = (feeSwitch === 'optional' || feeSwitch === 'unreadable') && !skipRefused

  async function onSkip(): Promise<void> {
    setSkipBusy(true)
    setSkipError(null)
    setSkipOutstanding([])
    try {
      const res = await memberAuth.vyawasthaShulkSubmit()
      if (res.lockInEntered) {
        await goHomeJoined()
        return
      }
      setSkipOutstanding(res.outstanding)
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code === 'vyawastha_shulk.fee_required') {
        setSkipRefused(true)
        setSkipError(t('payment.skip_unavailable'))
      } else if (code === 'lock_in.policy_unavailable') {
        setSkipError(t('payment.policy_unavailable'))
      } else {
        setSkipError(t('payment.error_generic'))
      }
    } finally {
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
              disabled={skipBusy}
              accessibilityRole="button"
              accessibilityLabel={t('payment.skip_cta')}
              accessibilityHint={t('payment.skip_hint')}
              accessibilityState={{ disabled: skipBusy }}
              onPress={onSkip}
              testID="payment-skip-cta"
            >
              {skipBusy ? <Spinner /> : t('payment.skip_cta')}
            </Button>
            <Text color="$colorPress" accessibilityRole="text">
              {t('payment.skip_hint')}
            </Text>
          </>
        ) : null}
        <OutstandingSteps steps={skipOutstanding} />
        {skipError !== null ? (
          <Text color="#C0392B" accessibilityRole="alert" accessibilityLiveRegion="assertive" testID="payment-skip-error">
            {skipError}
          </Text>
        ) : null}
      </YStack>
    ) : null

  return (
    <FeePaymentBody
      intro={feeOptional ? t('payment.intro_optional') : t('payment.intro')}
      onLockInEntered={goHomeJoined}
      footer={footer}
    />
  )
}
