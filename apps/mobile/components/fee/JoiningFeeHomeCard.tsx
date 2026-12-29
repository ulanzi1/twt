// The two joining home cards — Story 3.17 (DL6 (a) / (b); the author's words, `-524` item 7), card (b) generalised by Story
// 3.18 (DL1). At most ONE shows:
//
//   (a) "Membership fee" — a member who JOINED (lock-in or past: the status's `lockInEntered`) with ⛔ payment on record
//       (`paid: false`). Opens `(fee)/joining-fee` OUTSIDE the wizard: paying stays possible at any time (`-515` Q1 B).
//       Its words never say "optional" — they must stay true if the fee is later made required. Unchanged by 3.18.
//       ⭐ Story 3.17a (AC8; `2026-12-25-642` PQ4 A): once the fee is REQUIRED and this member's 90 days run (or have run out), the
//       `fee_due` card in `RenewalStatusWidget`'s slot replaces it — `useFeeHomeCards` decides for both. Its words stay for a member
//       whose 90 days have not started.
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
// door refuses `pending-kyc` / `pending-fee`). The gate (inside `useFeeHomeCards`) is called BEFORE `useJoiningNextStepQuery` (its focus effect registers first).

import { useCallback, useRef } from 'react'
import type { MemberJoiningNextStep } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { useFocusEffect, useRouter } from 'expo-router'
import { Button, Text, YStack } from 'tamagui'

import { useOpenDraftOr } from '../registration-draft/useRegistrationDraft'
import { FINISH_JOINING_HREFS } from './joining-hrefs'
import { useFeeHomeCards } from './useFeeHomeCards'
import { useJoiningNextStepQuery } from './useJoiningNextStepQuery'

export const JOINING_FEE_HREF = '/(fee)/joining-fee'

export { FINISH_JOINING_HREFS }

/**
 * Which card, if any — pure, for the legs. `feeLater` — `useFeeHomeCards`'s answer for card (a) (the fee status, the renewal status and
 * the 3.19b gate, whose `false` hides card (a) only, ⛔ card (b)). `nextStep` `undefined` = loading or failed (DL5).
 */
export function joiningFeeCardFor(
  feeLater: boolean,
  nextStep: MemberJoiningNextStep | null | undefined,
): 'fee_later' | 'finish_joining' | null {
  if (feeLater) return 'fee_later'
  if (nextStep !== undefined && nextStep !== null) return 'finish_joining'
  return null
}

export function JoiningFeeHomeCard() {
  const t = useT()
  const router = useRouter()
  const { feeLater } = useFeeHomeCards()
  const next = useJoiningNextStepQuery()
  const openDraftOr = useOpenDraftOr()
  // Story 13.9 — whether Home is still in front when the draft read before a press ends.
  const here = useRef(true)
  useFocusEffect(
    useCallback(() => {
      here.current = true
      return () => {
        here.current = false
      }
    }, []),
  )
  // R1: a cached destination may precede completed identity. Never offer it while refreshing, after a failure, or before
  // this observer has received an answer (including a persisted-cache cold start paused offline).
  const nextStep = next.isError || next.fetchStatus !== 'idle' || !next.isFetchedAfterMount ? undefined : next.data?.nextStep
  const card = joiningFeeCardFor(feeLater, nextStep)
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
        // Story 13.9 (AC6) — a registration a worker started, still undecided, is shown before any other step of joining.
        onPress={() => (card === 'finish_joining' ? void openDraftOr(href, () => here.current) : router.push(href))}
        testID={`${prefix}-card-cta`}
      >
        {cta}
      </Button>
    </YStack>
  )
}
