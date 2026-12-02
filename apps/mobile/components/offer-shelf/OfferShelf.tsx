// The member's partner offers — the shelf on the home screen (Story 12.3, Task 8; `2026-12-01-538` QE2, QE12 A, QE15, QE22, QE24).
//
// Mounted on the home BELOW the My Pool card and the Trust's own requests, notices and status widgets (QE22 — the Trust's business
// first). ⚠ RENDERS NOTHING while loading, on an error, or when the first page is empty and the member has no interest — ⛔ heading,
// ⛔ empty-state, ⛔ placeholder (SM-C3; the absence Story 12.4 builds on). A plain stack (⛔ FlatList inside the home ScrollView —
// TR18) with "Show more" while the server gives a `next_cursor`; a page-2 failure is said beside the button.
// QE12 A — `card_shown`: a `partner_form` card is counted ONCE per shelf load when it renders (this component's own set — ⛔ MMKV,
// ⛔ per re-render — TR27). The home link "Offers you showed interest in" shows only when `has_interests`.
// ⭐ Story 12.4 (`2026-12-02-542` QE3) — this component is mounted ONLY by `OfferSection`, behind the gate (`useOfferSection`): for a
// member the Trust shows no offers to (frozen, death-reported) it never mounts at all — the structural absence (12.3 KC-1). The empty
// page the server answers such a member stays the backstop (I5).
// Code review P5, moved by 12.4 — the shelf is read again only after the GATE has just answered `true` again (on foreground / home
// focus — the gate re-reads; `gateUpdatedAt` changes): the value current when the shelf mounted is SKIPPED (the mount read already ran —
// one read per mount, TR15). The counted set comes from `OfferSection` (it outlives a remount of the shelf — QE3 item 5).
// P9 — the page-2 line is SPOKEN (`AnnouncedText`: live region on Android, `announce()` on iOS), ⛔ a bare `accessibilityLiveRegion`.

import { useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { Button, Text, YStack } from 'tamagui'

import { useMarketplaceT } from '../../lib/marketplace-i18n'
import { AnnouncedText } from '../peer-request/announce'
import { OfferCard } from './OfferCard'
import { newlyShownCards } from './offers'
import { reportOfferCounts, useOfferShelfQuery, useOffersReady } from './useOfferQueries'

export function OfferShelf({ shown, gateUpdatedAt }: { readonly shown: Set<string>; readonly gateUpdatedAt: number }): React.ReactElement | null {
  const t = useMarketplaceT()
  const router = useRouter()
  const q = useOfferShelfQuery()
  const ready = useOffersReady()
  const { refetch } = q
  const gateAtMount = useRef(gateUpdatedAt)
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  const hasInterests = q.data?.pages[0]?.has_interests === true
  const shownIds = items.map((i) => i.module_id).join(',')

  useEffect(() => {
    const events = newlyShownCards(items, shown)
    if (events.length > 0) reportOfferCounts(events)
    // `items` is derived from the query; `shownIds` is its identity (the effect re-runs only when the set of cards changes).
  }, [shownIds])

  // The gate answered `true` AGAIN (a fresh read on foreground / focus): read the shelf again, joining a running read. ⛔ On the value
  // current at mount (the mount read covers it — TR15); ⛔ ever on a `false` (this component is unmounted in that same render); ⛔ a
  // disabled read (v5's `refetch` ignores `enabled` — TR2).
  useEffect(() => {
    if (!ready || gateUpdatedAt === gateAtMount.current) return
    void refetch({ cancelRefetch: false })
  }, [gateUpdatedAt, ready, refetch])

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
