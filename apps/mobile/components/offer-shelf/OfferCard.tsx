// One partner offer on the member's shelf (Story 12.3, Task 8; `2026-12-01-538` QE14, QE15, QE19; C5 / I12).
//
// The partner's NAME is the brand (⛔ logo — QE19); partner colours never touch the card (C5 — the DTO carries no brand fields; Tamagui
// tokens only). A `trust_sends` card opens the short form; a `partner_form` card opens the step that shows the Panel's sentence alone
// (QE14 — R5) before the partner's page. What the member sees about their own interest is the DATES only (`-537` Q2 A): "You showed
// interest on …", then "You withdrew your interest on …" — ⛔ a delivery word, ⛔ a place count, ⛔ urgency.
// ⛔ The push to the partner's-page step carries the `moduleId` ALONE (code review P4): the step takes the partner's name from the
// shelf's own cache, ⛔ from a navigation param (a crafted link could put any string inside the Panel's sentence).
// P14 — the partner-named button is ONE label that may be long (a long Hindi name): `noTextWrap` + its own `Text`, so it wraps
// (the `identity-documents/BigButton.tsx` recipe, [[project_tamagui_button_text_one_line]]). ⚠ Wrapping is un-attested on a device.

import type { MemberOfferShelfItem } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Text, YStack } from 'tamagui'

import { useMarketplaceT } from '../../lib/marketplace-i18n'
import { inLocale, showDate } from './offers'
import { WithdrawInterest } from './WithdrawInterest'

export function OfferCard({ item }: { item: MemberOfferShelfItem }): React.ReactElement {
  const t = useMarketplaceT()
  const { locale } = useLocale()
  const router = useRouter()
  const partner = inLocale(locale, item.partner_name_en, item.partner_name_hi)
  const name = inLocale(locale, item.name_en, item.name_hi)
  const description = inLocale(locale, item.description_en, item.description_hi)
  const interest = item.interest
  const openPartnerLabel = t('shelf.card.openPartnerPage', { partner })

  return (
    <YStack gap={8} px={16} py={12} borderWidth={1} borderColor="$borderColor" rounded="$4" testID={`offer-card-${item.module_id}`}>
      <Text fontFamily="$body" fontSize="$2" color="$colorPress">
        {partner}
      </Text>
      <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color" accessibilityRole="header">
        {name}
      </Text>
      <Text fontFamily="$body" fontSize="$3" color="$color">
        {description}
      </Text>
      {item.lead_route === 'partner_form' ? (
        <Button
          height="auto"
          minH={48}
          py="$2"
          noTextWrap
          accessible
          accessibilityRole="button"
          accessibilityLabel={openPartnerLabel}
          onPress={() => router.push({ pathname: '/offer/[moduleId]/partner-page', params: { moduleId: item.module_id } })}
          testID={`offer-open-partner-${item.module_id}`}
        >
          <Text shrink={1} text="center">
            {openPartnerLabel}
          </Text>
        </Button>
      ) : interest === null ? (
        <Button
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/offer/[moduleId]/interest', params: { moduleId: item.module_id } })}
          testID={`offer-show-interest-${item.module_id}`}
        >
          {t('shelf.card.showInterest')}
        </Button>
      ) : interest.withdrawn_at !== null ? (
        <Text fontFamily="$body" fontSize="$2" color="$color" testID={`offer-withdrawn-on-${item.module_id}`}>
          {t('interests.withdrawnOn', { date: showDate(interest.withdrawn_at) })}
        </Text>
      ) : (
        <YStack gap={8}>
          <Text fontFamily="$body" fontSize="$2" color="$color" testID={`offer-shown-on-${item.module_id}`}>
            {t('interests.shownOn', { date: showDate(interest.shown_at) })}
          </Text>
          <WithdrawInterest moduleId={item.module_id} />
        </YStack>
      )}
    </YStack>
  )
}
