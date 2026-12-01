// The step before a partner's own page (Story 12.3, Task 8; `2026-12-01-538` QE11, QE12 A, QE14; `-486` R5; 12.5b's opener).
//
// Shows ONLY the Panel's sentence (`partnerForm.notice`, with the partner's name in the app's language) and two buttons — ⛔ logo,
// ⛔ description, ⛔ second sentence (`-489` QE14). Continue asks the server (which re-checks the member and the offer) for the page,
// then opens it with `openPartnerForm` — the phone's own browser, ONCE (⛔ an in-app web view). Counts (QE12 A): `card_opened` when
// this step opens; `came_back` ONCE after an `'opened'`, when the app went to `background` and is `active` again (an iOS `inactive`
// blip is ignored — the `(signup)/whatsapp.tsx` shape). The AppState listener is attached BEFORE the page opens, and `left` is
// seeded from `AppState.currentState`.

import { useLocale } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { Button, Text, XStack, YStack } from 'tamagui'

import { inLocale } from '../../../../components/offer-shelf/offers'
import { offerErrorCode, reportOfferCounts, usePartnerPage } from '../../../../components/offer-shelf/useOfferQueries'
import { useAnnounceOnChange } from '../../../../components/peer-request/announce'
import { useMarketplaceT } from '../../../../lib/marketplace-i18n'
import { openPartnerForm } from '../../../../lib/partner-form-link'

export default function OfferPartnerPageScreen(): React.ReactElement {
  const t = useMarketplaceT()
  const { locale } = useLocale()
  const router = useRouter()
  const { moduleId = '', partnerEn = '', partnerHi = '' } = useLocalSearchParams<{ moduleId: string; partnerEn: string; partnerHi: string }>()
  const partner = inLocale(locale, partnerEn, partnerHi)
  const page = usePartnerPage(moduleId)
  const [problem, setProblem] = useState<'gone' | 'failed' | null>(null)
  const opened = useRef(false)
  const counted = useRef(false)
  const cleanup = useRef<(() => void) | null>(null)
  const notice = t('partnerForm.notice', { partner })
  // TR20 — the Panel's sentence is SPOKEN when the step opens: the header title is empty, TalkBack lands on "Navigate up", and a
  // member moving by focus would reach Continue without hearing it (the 2026-12-01 device pass).
  useAnnounceOnChange(notice)

  useEffect(() => {
    if (moduleId !== '') reportOfferCounts([{ module_id: moduleId, kind: 'card_opened' }])
    return () => cleanup.current?.()
  }, [moduleId])

  const onContinue = async (): Promise<void> => {
    if (opened.current) return
    setProblem(null)
    let url: string
    try {
      url = (await page.mutateAsync()).url
    } catch (err) {
      setProblem(offerErrorCode(err) === 'module.offer_not_found' ? 'gone' : 'failed')
      return
    }
    // The listener FIRST, seeded from the current state; it counts only after `'opened'`.
    let left = AppState.currentState === 'background'
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') left = true
      else if (next === 'active' && left && opened.current && !counted.current) {
        counted.current = true
        reportOfferCounts([{ module_id: moduleId, kind: 'came_back' }])
        sub.remove()
        cleanup.current = null
      }
    })
    cleanup.current = () => sub.remove()
    const result = await openPartnerForm(url)
    if (result === 'opened') {
      opened.current = true
      return
    }
    sub.remove()
    cleanup.current = null
    setProblem('failed')
  }

  return (
    <YStack flex={1} bg="$background" p={16} gap={16}>
      <Text fontFamily="$body" fontSize="$4" color="$color" testID="offer-partner-notice">
        {notice}
      </Text>
      <XStack gap={8}>
        <Button accessibilityRole="button" disabled={page.isPending} accessibilityState={{ disabled: page.isPending }} onPress={() => void onContinue()} testID="offer-partner-continue">
          {t('partnerPage.continue')}
        </Button>
        <Button accessibilityRole="button" onPress={() => router.back()} testID="offer-partner-back">
          {t('partnerPage.back')}
        </Button>
      </XStack>
      {problem !== null ? (
        <Text fontFamily="$body" fontSize="$3" color="$colorPress" accessibilityLiveRegion="polite" testID="offer-partner-problem">
          {problem === 'gone' ? t('offers.notAvailable') : t('offers.loadFailed')}
        </Text>
      ) : null}
    </YStack>
  )
}
