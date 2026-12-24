// The two joining home cards — Story 3.17 (DL6 (a) / (b); the author's words, `-524` item 7), card (b) generalised by Story
// 3.18 (DL1). At most ONE shows:
//
//   (a) "Membership fee" — a member who JOINED (lock-in or past: the status's `lockInEntered`) with ⛔ payment on record
//       (`paid: false`). Opens `(fee)/joining-fee` OUTSIDE the wizard: paying stays possible at any time (`-515` Q1 B).
//       Its words never say "optional" — they must stay true if the fee is later made required. Unchanged by 3.18.
//   (b) "Finish joining" — Story 3.18 (DL1): ANY member who has not joined (the server's next step is not `null`), whatever the
//       fee switch, `pending-kyc` or `pending-fee`. Opens the FIRST outstanding step (`GET /member/joining/next-step`, DL2) —
//       the button "Continue joining" is the line the Panel was told (`-579` T2). ⛔ the lock-in clock read, ⛔ `feeOptional`.
//       A person who has not joined never sees (a): they have not entered lock-in.
//
// Fail-soft (DL5): a read loading or failed ⇒ NOTHING from it (the home content is untouched). Mounted directly after the
// lock-in widget and before the renewal widget (`(tabs)/index.tsx`).
//
// ⭐ Story 3.19b (Decision `2026-12-23-620` option A, Trustee-ratified; `-621` DL3 A): card (a) is one of the three fee cards hidden
// from the day a claim for the member's death is filed until a District Admin finds the member alive and innocent — it shows only
// when the fee-cards gate (`useFeeCardsGate`) holds a fresh `true` (fail-closed: loading / failed / 4xx / timeout ⇒ no card (a) —
// `3.19b-D2`). Card (b) is UNCHANGED: it is ⛔ a fee card and ⛔ named by `-620` (and a standing report cannot meet it — the claim
// door refuses `pending-kyc` / `pending-fee`). The gate is called BEFORE `useJoiningNextStepQuery` (its focus effect registers first).

import type { MemberJoiningNextStep } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { useRouter, type Href } from 'expo-router'
import { Button, Text, YStack } from 'tamagui'

import { useFeeCardsGate } from './useFeeCardsGate'
import { useJoiningNextStepQuery } from './useJoiningNextStepQuery'
import { useVyawasthaShulkStatusQuery } from './useVyawasthaShulkStatusQuery'

export const JOINING_FEE_HREF = '/(fee)/joining-fee'

/**
 * Where "Continue joining" opens, per step — each an inline literal (typed routes reject a computed `Href`; the
 * `wizard-steps.ts` note). `whatsapp` is ⛔ a step the member is sent back to (DL2).
 */
export const FINISH_JOINING_HREFS = {
  tc: '/(signup)/tc',
  assisted: '/(signup)/assisted',
  kyc: '/(signup)/kyc',
  workplace: '/(signup)/workplace',
  designation: '/(signup)/designation',
  nominees: '/(signup)/nominees',
  medical: '/(signup)/medical',
  payment: '/(signup)/payment',
} as const satisfies Record<MemberJoiningNextStep, Href>

/**
 * Which card, if any — pure, for the legs. `nextStep` `undefined` = loading or failed (DL5). `feeCardsShown` — Story 3.19b: the
 * fee-cards gate's answer; `false` hides card (a) only (`-620`), ⛔ card (b).
 */
export function joiningFeeCardFor(
  status: { paid: boolean; lockInEntered: boolean } | undefined,
  nextStep: MemberJoiningNextStep | null | undefined,
  feeCardsShown: boolean,
): 'fee_later' | 'finish_joining' | null {
  if (feeCardsShown && status !== undefined && status.lockInEntered && !status.paid) return 'fee_later'
  if (nextStep !== undefined && nextStep !== null) return 'finish_joining'
  return null
}

export function JoiningFeeHomeCard() {
  const t = useT()
  const router = useRouter()
  const status = useVyawasthaShulkStatusQuery()
  const { feeCardsShown } = useFeeCardsGate()
  const next = useJoiningNextStepQuery()
  // R1: a cached destination may precede completed identity. Never offer it while refreshing, after a failure, or before
  // this observer has received an answer (including a persisted-cache cold start paused offline).
  const nextStep = next.isError || next.fetchStatus !== 'idle' || !next.isFetchedAfterMount ? undefined : next.data?.nextStep
  const card = joiningFeeCardFor(status.data, nextStep, feeCardsShown)
  if (card === null) return null

  const prefix = card
  const title = card === 'fee_later' ? t('fee_later.card_title') : t('finish_joining.card_title')
  const body = card === 'fee_later' ? t('fee_later.card_body') : t('finish_joining.card_body')
  const cta = card === 'fee_later' ? t('fee_later.card_cta') : t('finish_joining.card_cta')
  const hint = card === 'fee_later' ? t('fee_later.card_cta_hint') : t('finish_joining.card_cta_hint')
  const href = card === 'fee_later' || nextStep == null ? JOINING_FEE_HREF : FINISH_JOINING_HREFS[nextStep]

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
