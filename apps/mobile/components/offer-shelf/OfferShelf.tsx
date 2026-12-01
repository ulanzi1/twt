// The member's partner offers — the shelf on the home screen (Story 12.3, Task 8; `2026-12-01-538` QE2, QE12 A, QE15, QE22, QE24).
//
// Mounted on the home BELOW the My Pool card and the Trust's own requests, notices and status widgets (QE22 — the Trust's business
// first). ⚠ RENDERS NOTHING while loading, on an error, or when the first page is empty and the member has no interest — ⛔ heading,
// ⛔ empty-state, ⛔ placeholder (SM-C3; the absence Story 12.4 builds on). A plain stack (⛔ FlatList inside the home ScrollView —
// TR18) with "Show more" while the server gives a `next_cursor`; a page-2 failure is said beside the button.
// QE12 A — `card_shown`: a `partner_form` card is counted ONCE per shelf load when it renders (this component's own set — ⛔ MMKV,
// ⛔ per re-render — TR27). The home link "Offers you showed interest in" shows only when `has_interests`.
// ⚠ The client does not know "frozen" (G21): for a frozen / death-reported member the server answers the empty page, so this renders
// nothing — ⛔ Story 12.4's structural absence (KC-1).
// Code review P5 — the shelf is read again when the app returns to the foreground and when the home screen gains focus (the home tab
// mounts once per process; see `useOfferQueries.ts`). P9 — the page-2 line is SPOKEN (`AnnouncedText`: live region on Android,
// `announce()` on iOS), ⛔ a bare `accessibilityLiveRegion`.

import { useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { Button, Text, YStack } from 'tamagui'

import { useMarketplaceT } from '../../lib/marketplace-i18n'
import { AnnouncedText } from '../peer-request/announce'
import { OfferCard } from './OfferCard'
import { newlyShownCards } from './offers'
import { reportOfferCounts, useOfferShelfQuery } from './useOfferQueries'

export function OfferShelf(): React.ReactElement | null {
  const t = useMarketplaceT()
  const router = useRouter()
  const q = useOfferShelfQuery()
  const shown = useRef(new Set<string>())
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  const hasInterests = q.data?.pages[0]?.has_interests === true
  const shownIds = items.map((i) => i.module_id).join(',')

  useEffect(() => {
    const events = newlyShownCards(items, shown.current)
    if (events.length > 0) reportOfferCounts(events)
    // `items` is derived from the query; `shownIds` is its identity (the effect re-runs only when the set of cards changes).
  }, [shownIds])

  if (q.data === undefined) return null
  if (items.length === 0 && !hasInterests) return null

  return (
    <YStack gap={12} px={16} py={12} testID="offer-shelf">
      {items.length > 0 ? (
        <Text fontFamily="$body" fontSize="$5" fontWeight="600" color="$color" accessibilityRole="header">
          {t('shelf.heading')}
        </Text>
      ) : null}
      {items.map((item) => (
        <OfferCard key={item.module_id} item={item} />
      ))}
      {q.hasNextPage ? (
        <YStack gap={4}>
          <Button
           
            accessibilityRole="button"
            disabled={q.isFetchingNextPage}
            accessibilityState={{ disabled: q.isFetchingNextPage }}
            onPress={() => void q.fetchNextPage()}
            testID="offer-shelf-more"
          >
            {t('shelf.showMore')}
          </Button>
          {q.isFetchNextPageError ? <AnnouncedText text={t('offers.loadFailed')} testID="offer-shelf-more-error" /> : null}
        </YStack>
      ) : null}
      {hasInterests ? (
        <Button unstyled py={12} accessibilityRole="link" onPress={() => router.push('/offer-interests')} testID="offer-interests-link">
          <Text fontFamily="$body" fontSize="$3" color="$color" textDecorationLine="underline">
            {t('interests.title')}
          </Text>
        </Button>
      ) : null}
    </YStack>
  )
}
