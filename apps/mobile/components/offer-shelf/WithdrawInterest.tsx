// "Withdraw my interest" — one button, then ONE confirmation (Story 12.3, Task 8; `2026-12-01-538` QE15, QE17; `-537` Q3 A words).
//
// As easy as agreeing (counsel's Q6): a button and a confirmation. The words are the Panel's, approved as written — ⛔ a line saying
// the place is not given back, ⛔ "withdrawing always stops the send" (12.5 TR9). One key per press; an unknown outcome (a timeout)
// locks the buttons and offers "Check again", which reuses the SAME key (the server answers a repeat with the same 200).

import { useRef, useState } from 'react'
import { Button, Text, XStack, YStack } from 'tamagui'

import { CallTimeoutError } from '../../lib/with-timeout'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { useMarketplaceT } from '../../lib/marketplace-i18n'
import { useAnnounceOnChange } from '../peer-request/announce'
import { offerErrorCode, useWithdrawInterest } from './useOfferQueries'

export function WithdrawInterest({ moduleId }: { moduleId: string }): React.ReactElement {
  const t = useMarketplaceT()
  const withdraw = useWithdrawInterest()
  const [confirming, setConfirming] = useState(false)
  const [outcome, setOutcome] = useState<'unknown' | 'busy' | 'gone' | 'done' | null>(null)
  const key = useRef<string | null>(null)
  // TR20 — the confirmation is a PHASE change with no live region: the pressed button disappears and focus falls back to the top,
  // so it is SPOKEN (the 2026-12-01 device pass: TalkBack said nothing). The done line is ⛔ here: its own live region speaks it.
  useAnnounceOnChange(confirming ? t('interests.withdrawConfirm') : null, { skipInitial: true })

  const run = async (): Promise<void> => {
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
      key.current = null
      setOutcome(offerErrorCode(err) === 'module.offer_not_found' ? 'gone' : 'busy')
    }
  }

  if (outcome === 'done') {
    return (
      <Text fontFamily="$body" fontSize="$2" color="$color" accessibilityLiveRegion="polite" testID="offer-withdrawn">
        {t('interests.withdrawn')}
      </Text>
    )
  }
  if (outcome === 'unknown') {
    return (
      <YStack gap={8}>
        <Text fontFamily="$body" fontSize="$2" color="$color" accessibilityLiveRegion="polite">
          {t('offers.unknownOutcome')}
        </Text>
        <Button onPress={() => void run()} disabled={withdraw.isPending} accessibilityState={{ disabled: withdraw.isPending }} accessibilityRole="button" testID="offer-withdraw-check-again">
          {t('offers.checkAgain')}
        </Button>
      </YStack>
    )
  }
  if (!confirming) {
    return (
      <YStack gap={4}>
        <Button onPress={() => setConfirming(true)} accessibilityRole="button" testID="offer-withdraw">
          {t('interests.withdrawButton')}
        </Button>
        {outcome === 'gone' ? (
          <Text fontFamily="$body" fontSize="$2" color="$colorPress">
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
      {outcome === 'busy' ? (
        <Text fontFamily="$body" fontSize="$2" color="$colorPress" accessibilityLiveRegion="polite">
          {t('offers.busy')}
        </Text>
      ) : null}
    </YStack>
  )
}
