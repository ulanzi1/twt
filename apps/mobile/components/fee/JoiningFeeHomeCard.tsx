// The two joining-fee home cards — Story 3.17 (DL6 (a) / (b); the author's words, `-524` item 7). At most ONE shows:
//
//   (a) "Membership fee" — a member who JOINED (lock-in or past: the status's `lockInEntered`) with ⛔ payment on record
//       (`paid: false`). Opens `(fee)/joining-fee` OUTSIDE the wizard: paying stays possible at any time (`-515` Q1 B).
//       Its words never say "optional" — they must stay true if the fee is later made required.
//   (b) "Finish joining" — ONLY while the fee is optional (`feeOptional: true`) and the member is `pending-fee` (⛔
//       `pending-kyc`, which has steps before the payment step): a member who left the wizard can get back to its last
//       step (F7's reverse gap). Where the fee is required it NEVER shows — the gap is pre-existing there and fixing it
//       would change today (I1; a deferred item). Its words promise only "the last step" (other steps may be outstanding).
//
// Fail-soft: either read loading or failed ⇒ NOTHING (the home content is untouched). Mounted directly after the
// lock-in widget and before the renewal widget (`(tabs)/index.tsx`).

import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Text, YStack } from 'tamagui'

import { useLockInClockQuery } from '../lock-in/useLockInClockQuery'
import { useVyawasthaShulkStatusQuery } from './useVyawasthaShulkStatusQuery'

export const JOINING_FEE_HREF = '/(fee)/joining-fee'
export const FINISH_JOINING_HREF = '/(signup)/payment'

/** Which card, if any — pure, for the legs. */
export function joiningFeeCardFor(
  status: { paid: boolean; lockInEntered: boolean; feeOptional: boolean } | undefined,
  lockInState: string | undefined,
): 'fee_later' | 'finish_joining' | null {
  if (status === undefined) return null
  if (status.lockInEntered && !status.paid) return 'fee_later'
  if (status.feeOptional && !status.lockInEntered && lockInState === 'pending-fee') return 'finish_joining'
  return null
}

export function JoiningFeeHomeCard() {
  const t = useT()
  const router = useRouter()
  const status = useVyawasthaShulkStatusQuery()
  const lockIn = useLockInClockQuery()
  // (b) needs the lock-in state; (a) needs only the status. A failed or loading read shows nothing.
  const card = joiningFeeCardFor(status.data, lockIn.data?.state)
  if (card === null) return null
  if (card === 'finish_joining' && lockIn.data === undefined) return null

  const prefix = card
  const title = card === 'fee_later' ? t('fee_later.card_title') : t('finish_joining.card_title')
  const body = card === 'fee_later' ? t('fee_later.card_body') : t('finish_joining.card_body')
  const cta = card === 'fee_later' ? t('fee_later.card_cta') : t('finish_joining.card_cta')
  const hint = card === 'fee_later' ? t('fee_later.card_cta_hint') : t('finish_joining.card_cta_hint')
  const href = card === 'fee_later' ? JOINING_FEE_HREF : FINISH_JOINING_HREF

  return (
    <YStack gap={4} px={16} py={12} testID={`${prefix}-card`}>
      <Text accessible accessibilityRole="header" fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
        {title}
      </Text>
      <Text fontFamily="$body" fontSize="$2" color="$colorPress">
        {body}
      </Text>
      <Button
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={cta}
        accessibilityHint={hint}
        height={48}
        onPress={() => router.push(href)}
        testID={`${prefix}-card-cta`}
      >
        {cta}
      </Button>
    </YStack>
  )
}
