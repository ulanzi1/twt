// Renewal-status widget — a home-screen strip for members at/past their renewal-due date (Story 3.8;
// AC2/AC4). A read surface showing the renewal state + a "Renew membership" CTA that opens the UPI Intent.
//
// ── Self-suppression ────────────────────────────────────────────────────────────────────────────────
// Renders for a member who NEVER paid once the fee is due from them (⭐ Story 3.17a, the end of this section), and
// for a PAID member whose renewal is due — `paid_through` present AND `days_until_lapse ≤ 91`
// (⇔ now ≥ valid_through, i.e. the renewal-due Day 0 has been reached; a far-from-renewal member has
// days_until_lapse > 91 and is suppressed). Pre-lock-in members and
// freshly-renewed members (valid_through ~ +365d) render nothing. Fail-soft: a loading/error/absent
// status renders nothing — the home content below stays untouched (mirrors the 3.7 widget).
// ⭐ Story 3.14 (`2026-12-12-584` Q2 (c2), Trustee-ratified): ⛔ renewal card while the Pariwar's joining fee is OPTIONAL — nobody
// lapses then (`-524` item 6: ⛔ grace, ⛔ reminders), so "Your membership has lapsed" would be untrue for a member who is still
// covered. Shown ONLY once the fee-status read SUCCEEDED with `feeOptional: false` (loading / failed ⇒ nothing — fail-soft as
// above).
// ⚠ History: the note's reason — *"They can still pay from the 'Membership fee' card"* — was NOT TRUE (found by code review
// R2c-D1): that card (`joiningFeeCardFor` → `fee_later`) shows only for a member who has NOT paid, and this widget only for one who
// HAS (`paid_through`). Until Story 3.19a a paid member saw nothing here while the fee was optional.
// ⭐ Story 3.19a (`2026-12-12-586` option A, Trustee-ratified; `-588` Q4 A; Decision `2026-12-20-619` DL1 A): while the fee is
// OPTIONAL the same slot shows the "Membership fee" REQUEST card (`fee_request.*`, the ruled words) to a paid member whose paid-for
// year has ended — the SAME server figure as the renewal card (`paid_through` present ∧ `days_until_lapse ≤ 91` ⇔ now ≥ P, server
// clock; ⛔ the phone's clock). First year, or paid ahead (`days_until_lapse > 91`) ⇒ nothing. It asks and never warns (`-585` item
// 4): ⛔ "lapsed", ⛔ grace, ⛔ a live region. "Pay the fee" opens the joining-fee screen (DL2 A, `JOINING_FEE_HREF`) — "same button
// as today". Mutually exclusive with `JoiningFeeHomeCard`'s `fee_later` by construction (`paid_through` non-null ⇒ `paid: true`).
// ⭐ Story 3.19b (Decision `2026-12-23-620` option A, Trustee-ratified; `-621` DL3 A): BOTH cards of this slot — the renewal card and
// the request card — are hidden from the day a claim for the member's death is filed until a District Admin finds the member alive
// and innocent: `renewalCardFor` answers null unless the fee-cards gate (`useFeeCardsGate`) holds a fresh `true` (fail-closed:
// loading / failed / 4xx / timeout ⇒ nothing — `3.19b-D2`). Everything else in both arms is unchanged.
// ⭐ Story 3.17a (AC8; `2026-12-25-642` PQ4 A, `-644` F2 A, `-646`) — a THIRD card, `fee_due`: a member who joined free, where the fee is now
// REQUIRED, while their 90 days run ("within {count} days"; "today" on the last day) and once they have lapsed. ⛔ A "valid until"
// line — they have no paid year. Its button opens the joining-fee screen (DL6 A). The decision is `useFeeHomeCards`'s, shared with
// `JoiningFeeHomeCard`, which hides `fee_later` while this card shows. A REMOVED member who can still sign in sees it (`-618` Q3 A).
//
// ── Tone (UX spec lines 973/977-979) ────────────────────────────────────────────────────────────────
// Calm passbook strip, same register as the 3.7 lock-in widget: hairline rules, no red, NO urgency
// theater. FR-1A's 3-month grace exists PRECISELY so a brief lapse doesn't penalize a long-tenure member
// (PRD line 256) — the copy reads "renew when ready" / "N days of grace", never "act now or lose cover".
//
// ── Numeral discipline (amendment-A2) ───────────────────────────────────────────────────────────────
// `grace_remaining_days` is an OPERATIONAL figure → LATIN numerals even in Hindi (i18n/number.ts:3-15).
// `t()` interpolates the count already-Latin; NEVER toHindiNumeral here. The paid-through date is
// formatted with an explicit `-u-nu-latn` numbering override (same as the 3.7 unlock date).

import { useLocale, useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Paragraph, Text, YStack } from 'tamagui'

import { JOINING_FEE_HREF } from '../fee/JoiningFeeHomeCard'
import { feeDueStanding, useFeeHomeCards } from '../fee/useFeeHomeCards'

/** Format a date per locale, ALWAYS in Latin numerals (operational figure; amendment-A2). */
function formatDate(iso: string, locale: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso.slice(0, 10)
  try {
    return d.toLocaleDateString(locale === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso.slice(0, 10)
  }
}

export function RenewalStatusWidget() {
  const t = useT()
  const { locale } = useLocale()
  const { slot: card, renewal: data } = useFeeHomeCards()
  const router = useRouter()

  // Self-suppress unless `useFeeHomeCards` names a card (the fee switch KNOWN, the paid-for year ended or a first payment due, and the
  // 3.19b gate holding a fresh `true` — ⛔ while a death report stands). Fail-soft on loading/error/absent — render nothing.
  if (card === null || !data) return null

  if (card === 'fee_due') {
    const due = feeDueStanding(data)
    if (due === null) return null // unreachable: the slot names `fee_due` only with a standing
    const cta = t('fee_due.card_cta')
    return (
      <YStack gap={4} px={16} py={12} testID="fee_due-card">
        <Text accessible accessibilityRole="header" fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
          {t('fee_due.card_title')}
        </Text>
        {/* The status line — announced politely, as the renewal card's. The count is operational: LATIN numerals (amendment-A2). */}
        <Text fontFamily="$body" fontSize="$2" color="$colorPress" accessibilityRole="text" accessibilityLiveRegion="polite">
          {due.kind === 'lapsed'
            ? t('fee_due.lapsed_body')
            : due.days <= 1
              ? t('fee_due.last_day_body')
              : t('fee_due.grace_body', { count: due.days })}
        </Text>
        <Button
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={cta}
          accessibilityHint={t('fee_due.card_cta_hint')}
          height={48}
          onPress={() => router.push(JOINING_FEE_HREF)}
          testID="fee_due-card-cta"
        >
          {cta}
        </Button>
      </YStack>
    )
  }

  // The other two cards are a PAID member's: both read the paid-through date's figures.
  if (data.paid_through === null || data.days_until_lapse === null) return null

  if (card === 'fee_request') {
    // Story 3.19a — the request card: the `fee_later` card's shape (`JoiningFeeHomeCard.tsx`), ⛔ a live region (a request, not
    // status).
    const cta = t('fee_request.card_cta')
    return (
      <YStack gap={4} px={16} py={12} testID="fee_request-card">
        <Text accessible accessibilityRole="header" fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
          {t('fee_request.card_title')}
        </Text>
        <Text fontFamily="$body" fontSize="$2" color="$colorPress">
          {t('fee_request.card_body')}
        </Text>
        <Button
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={cta}
          accessibilityHint={t('fee_request.card_cta_hint')}
          height={48}
          onPress={() => router.push(JOINING_FEE_HREF)}
          testID="fee_request-card-cta"
        >
          {cta}
        </Button>
      </YStack>
    )
  }

  const lapsed = !data.in_renewal_grace && data.days_until_lapse === 0
  // Primary status line: lapsed → restore copy; in grace → grace-days copy; due (Day 0, pre-grace) → due.
  const statusLine = lapsed
    ? t('renewal.lapsed')
    : data.in_renewal_grace && data.grace_remaining_days !== null
      ? t('renewal.grace_remaining', { count: data.grace_remaining_days })
      : t('renewal.due_soon')

  function onRenew(): void {
    router.push('/(renewal)/payment')
  }

  return (
    <YStack
      bg="$background"
      px="$5"
      py="$4"
      gap="$2"
      borderTopWidth={1}
      borderBottomWidth={1}
      borderColor="$borderColor"
    >
      <Text fontFamily="$body" fontSize="$2" color="$colorPress" accessibilityRole="text">
        {t('renewal.title')}
      </Text>

      {/* Status line — calm, announced politely (ambient status, never assertive). */}
      <Paragraph
        fontFamily="$body"
        fontSize="$4"
        color="$color"
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        accessibilityLabel={
          data.in_renewal_grace && data.grace_remaining_days !== null
            ? t('renewal.grace_remaining_a11y', { count: data.grace_remaining_days })
            : statusLine
        }
      >
        {statusLine}
      </Paragraph>

      {/* "Membership valid until" date (`-584` Q2 (d2)) — operational figure, Latin numerals. */}
      <Text fontFamily="$body" fontSize="$2" color="$colorPress" accessibilityRole="text">
        {`${t('renewal.paid_through_label')} ${formatDate(data.paid_through, locale)}`}
      </Text>

      {/* Renew CTA — navigates to the renewal payment screen. ≥44pt, role=button (WCAG 2.5.3). */}
      <Button
        height={44}
        justify="flex-start"
        accessibilityRole="button"
        accessibilityLabel={t('renewal.renew_cta_a11y')}
        accessibilityHint={t('renewal.renew_cta_hint')}
        onPress={onRenew}
      >
        {t('renewal.renew_cta')}
      </Button>
    </YStack>
  )
}
