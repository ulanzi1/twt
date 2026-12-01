// "Offers you showed interest in" (Story 12.3, Task 8; `2026-12-01-538` QE15, QE17; `-537` Q2 A / Q3 A words).
//
// Every interest the member showed — also on an offer that has ended, so a withdraw is always reachable. The DATES only (shown, and
// withdrawn) — ⛔ a delivery word. Page by page ("Show more"); a page-2 failure is said beside the button. ⛔ Persisted (`gcTime: 0`).

import { useLocale } from '@twt/i18n/react'
import { Stack } from 'expo-router'
import { ScrollView } from 'react-native'
import { Button, Text, YStack } from 'tamagui'

import { inLocale, showDate } from '../../components/offer-shelf/offers'
import { useOfferInterestsQuery } from '../../components/offer-shelf/useOfferQueries'
import { WithdrawInterest } from '../../components/offer-shelf/WithdrawInterest'
import { useMarketplaceT } from '../../lib/marketplace-i18n'

export default function OfferInterestsScreen(): React.ReactElement {
  const t = useMarketplaceT()
  const { locale } = useLocale()
  const q = useOfferInterestsQuery()
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <YStack flex={1} bg="$background">
      <Stack.Screen options={{ title: t('interests.title') }} />
      <ScrollView>
        <YStack gap={12} p={16}>
          {q.data === undefined && q.isError ? (
            <Text fontFamily="$body" fontSize="$3" color="$color" accessibilityLiveRegion="polite" testID="offer-interests-error">
              {t('offers.loadFailed')}
            </Text>
          ) : null}
          {items.map((i) => (
            <YStack key={i.module_id} gap={6} px={16} py={12} borderWidth={1} borderColor="$borderColor" rounded="$4" testID={`offer-interest-${i.module_id}`}>
              <Text fontFamily="$body" fontSize="$2" color="$colorPress">
                {inLocale(locale, i.partner_name_en, i.partner_name_hi)}
              </Text>
              <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
                {inLocale(locale, i.offer_name_en, i.offer_name_hi)}
              </Text>
              <Text fontFamily="$body" fontSize="$2" color="$color">
                {t('interests.shownOn', { date: showDate(i.shown_at) })}
              </Text>
              {i.withdrawn_at !== null ? (
                <Text fontFamily="$body" fontSize="$2" color="$color">
                  {t('interests.withdrawnOn', { date: showDate(i.withdrawn_at) })}
                </Text>
              ) : (
                <WithdrawInterest moduleId={i.module_id} />
              )}
            </YStack>
          ))}
          {q.hasNextPage ? (
            <YStack gap={4}>
              <Button accessibilityRole="button" disabled={q.isFetchingNextPage} onPress={() => void q.fetchNextPage()} testID="offer-interests-more">
                {t('shelf.showMore')}
              </Button>
              {q.isFetchNextPageError ? (
                <Text fontFamily="$body" fontSize="$2" color="$colorPress" accessibilityLiveRegion="polite">
                  {t('offers.loadFailed')}
                </Text>
              ) : null}
            </YStack>
          ) : null}
        </YStack>
      </ScrollView>
    </YStack>
  )
}
