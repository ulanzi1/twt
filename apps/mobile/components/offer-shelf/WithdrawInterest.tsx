// "Withdraw my interest" — one button, then ONE confirmation (Story 12.3, Task 8; `2026-12-01-538` QE15, QE17; `-537` Q3 A words).
//
// As easy as agreeing (counsel's Q6): a button and a confirmation. The sentences are the Panel's, approved as written
// (`interests.withdrawButton`, `.withdrawConfirm`, `.withdrawn`) — ⛔ a line saying the place is not given back, ⛔ "withdrawing always
// stops the send" (12.5 TR9). ⚠ The two BUTTON labels, `interests.withdrawConfirmYes` ("Withdraw") and `interests.withdrawConfirmNo`
// ("Keep it"), are CHROME — they are not in the routing note's tables and the Panel did not approve them (code review P12 (a)).
// One key per press; an unknown outcome (a timeout) locks the buttons and offers "Check again", which reuses the SAME key (the server
// answers a repeat with the same 200). P3 — a 404 and a busy answer are said INSIDE the confirmation: the question and both buttons stay
// up after the answer, so a line beneath the plain Withdraw button would never be on screen.
// Third pass: ONE press at a time (P30 — the P24 cause: Tamagui's `disabled` lags on Fabric, so two presses can land in one tick and the
// second's 409 could turn "withdrawn" into "busy"); an answer that never came (any non-ApiError) and a 409 `idempotency_in_progress`
// KEEP the key (P31 — the withdraw may be recorded; the next press asks with the SAME key and the server answers the first answer). Both
// still say the busy line ("try again"): ⛔ new words (12.3-W10).

import { ApiError } from '@twt/api-client'
import { MEMBER_OFFERS_ERROR_CODES as CODES } from '@twt/contracts'
import { useRef, useState } from 'react'
import { Button, Text, XStack, YStack } from 'tamagui'

import { CallTimeoutError } from '../../lib/with-timeout'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { useMarketplaceT } from '../../lib/marketplace-i18n'
import { AnnouncedText, useAnnounceOnChange } from '../peer-request/announce'
import { offerErrorCode, useWithdrawInterest } from './useOfferQueries'

export function WithdrawInterest({ moduleId }: { moduleId: string }): React.ReactElement {
  const t = useMarketplaceT()
  const withdraw = useWithdrawInterest()
  const [confirming, setConfirming] = useState(false)
  const [outcome, setOutcome] = useState<'unknown' | 'busy' | 'gone' | 'done' | null>(null)
  const key = useRef<string | null>(null)
  // TR20 — the confirmation is a PHASE change with no live region: the pressed button disappears and focus falls back to the top,
  // so it is SPOKEN (the 2026-12-01 device pass: TalkBack said nothing). The done line is ⛔ here: `AnnouncedText` speaks it ONCE (its
  // live region on Android, `announce()` on iOS — never both).
  useAnnounceOnChange(confirming ? t('interests.withdrawConfirm') : null, { skipInitial: true })

  const flight = useRef(false)

  const run = async (): Promise<void> => {
    if (flight.current) return
    flight.current = true
    try {
      if (key.current === null) key.current = newIdempotencyKey()
      setOutcome(null)
      try {
        await withdraw.mutateAsync({ moduleId, idempotencyKey: key.current })
        key.current = null
        setConfirming(false)
        setOutcome('done')
      } catch (err) {
        if (err instanceof CallTimeoutError) {
          setOutcome('unknown') // ⛔ a failure: the same key is reused by "Check again"
          return
        }
        const mayBeRecorded = !(err instanceof ApiError) || err.code === CODES.idempotencyInProgress
        if (!mayBeRecorded) key.current = null
        setOutcome(offerErrorCode(err) === CODES.offerNotFound ? 'gone' : 'busy')
      }
    } finally {
      flight.current = false
    }
  }

  if (outcome === 'done') {
    return <AnnouncedText text={t('interests.withdrawn')} color="$color" testID="offer-withdrawn" />
  }
  if (outcome === 'unknown') {
    return (
      <YStack gap={8}>
        <AnnouncedText text={t('offers.unknownOutcome')} color="$color" testID="offer-withdraw-unknown" />
        <Button onPress={() => void run()} disabled={withdraw.isPending} accessibilityState={{ disabled: withdraw.isPending }} accessibilityRole="button" testID="offer-withdraw-check-again">
          {t('offers.checkAgain')}
        </Button>
      </YStack>
    )
  }
  if (!confirming) {
    return (
      <YStack gap={4}>
        <Button
          onPress={() => {
            setOutcome(null) // a reopened confirmation starts clean: no stale "busy" / "no longer available" from the last press
            setConfirming(true)
          }}
          accessibilityRole="button"
          testID="offer-withdraw"
        >
          {t('interests.withdrawButton')}
        </Button>
        {outcome === 'gone' ? (
          // Already said (spoken) inside the confirmation, where the 404 arrived; this is the same line, kept after "Keep it".
          <Text fontFamily="$body" fontSize="$2" color="$colorPress" testID="offer-withdraw-gone-kept">
            {t('offers.notAvailable')}
          </Text>
        ) : null}
      </YStack>
    )
  }
  return (
    <YStack gap={8} testID="offer-withdraw-confirm">
      <Text fontFamily="$body" fontSize="$3" color="$color">
        {t('interests.withdrawConfirm')}
      </Text>
      <XStack gap={8}>
        <Button onPress={() => void run()} disabled={withdraw.isPending} accessibilityState={{ disabled: withdraw.isPending }} accessibilityRole="button" testID="offer-withdraw-yes">
          {t('interests.withdrawConfirmYes')}
        </Button>
        <Button onPress={() => setConfirming(false)} disabled={withdraw.isPending} accessibilityState={{ disabled: withdraw.isPending }} accessibilityRole="button" testID="offer-withdraw-no">
          {t('interests.withdrawConfirmNo')}
        </Button>
      </XStack>
      {outcome === 'busy' ? <AnnouncedText text={t('offers.busy')} testID="offer-withdraw-busy" /> : null}
      {outcome === 'gone' ? <AnnouncedText text={t('offers.notAvailable')} testID="offer-withdraw-gone" /> : null}
    </YStack>
  )
}
