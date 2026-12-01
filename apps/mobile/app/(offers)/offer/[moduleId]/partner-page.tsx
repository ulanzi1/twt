// The step before a partner's own page (Story 12.3, Task 8; `2026-12-01-538` QE11, QE12 A, QE14; `-486` R5; 12.5b's opener).
//
// Shows ONLY the Panel's sentence (`partnerForm.notice`, with the partner's name in the app's language) and two buttons — ⛔ logo,
// ⛔ description, ⛔ second sentence (`-489` QE14). Continue asks the server (which re-checks the member and the offer) for the page,
// then opens it with `openPartnerForm` — the phone's own browser, ONCE (⛔ an in-app web view). Counts (QE12 A): `card_opened` when
// this step opens; `came_back` ONCE after an `'opened'`, when the app went to `background` and is `active` again (an iOS `inactive`
// blip is ignored — the `(signup)/whatsapp.tsx` shape). The AppState listener is attached BEFORE the page opens, and `left` is
// seeded from `AppState.currentState`.
//
// Code review 2026-12-01:
//   · P4 — the partner's name is the SHELF's, read from its query cache by `moduleId` (`useShelfOffer`) — ⛔ a navigation param (the
//     route is deep-linkable: a crafted link could put any string inside the Panel's sentence). A shelf that is not loaded, or no
//     longer lists this `partner_form` offer, shows "no longer available" and renders ⛔ the sentence, ⛔ Continue, ⛔ a count.
//   · P8 — Continue is ONE flight: an in-flight ref (a second tap while the server call OR the opener is pending does nothing), a
//     mounted ref (Back during the call ⇒ ⛔ a listener, ⛔ a browser for a member who left), and it is DISABLED once the page has
//     opened (the state is passed EXPLICITLY — Tamagui's `disabled` alone left TalkBack at the mount value on Fabric).
//   · P9 — the problem line is SPOKEN (`AnnouncedText`: live region on Android, `announce()` on iOS).

import { useLocale } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { Button, Text, XStack, YStack } from 'tamagui'

import { inLocale } from '../../../../components/offer-shelf/offers'
import { offerErrorCode, reportOfferCounts, usePartnerPage, useShelfOffer } from '../../../../components/offer-shelf/useOfferQueries'
import { AnnouncedText, useAnnounceOnChange } from '../../../../components/peer-request/announce'
import { useMarketplaceT } from '../../../../lib/marketplace-i18n'
import { openPartnerForm } from '../../../../lib/partner-form-link'

export default function OfferPartnerPageScreen(): React.ReactElement {
  const t = useMarketplaceT()
  const { locale } = useLocale()
  const router = useRouter()
  const { moduleId = '' } = useLocalSearchParams<{ moduleId: string }>()
  const offer = useShelfOffer(moduleId)
  const partner = offer !== undefined && offer.lead_route === 'partner_form' ? inLocale(locale, offer.partner_name_en, offer.partner_name_hi) : ''
  const known = partner.trim() !== '' // ⛔ the sentence with an empty name (a hole in the Panel's words)
  const page = usePartnerPage(moduleId)
  const [problem, setProblem] = useState<'gone' | 'failed' | null>(null)
  const [launching, setLaunching] = useState(false)
  const [isOpened, setIsOpened] = useState(false)
  const opened = useRef(false)
  const counted = useRef(false)
  const flight = useRef(false)
  const mounted = useRef(true)
  const cleanup = useRef<(() => void) | null>(null)
  const openCounted = useRef(false)
  const notice = known ? t('partnerForm.notice', { partner }) : null
  // TR20 — the Panel's sentence is SPOKEN when the step opens: the header title is empty, TalkBack lands on "Navigate up", and a
  // member moving by focus would reach Continue without hearing it (the 2026-12-01 device pass).
  useAnnounceOnChange(notice)

  useEffect(() => {
    if (moduleId !== '' && known && !openCounted.current) {
      openCounted.current = true
      reportOfferCounts([{ module_id: moduleId, kind: 'card_opened' }])
    }
  }, [moduleId, known])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      cleanup.current?.() // the AppState listener goes with the screen
      cleanup.current = null
    }
  }, [])

  const onContinue = async (): Promise<void> => {
    if (!known || flight.current || opened.current) return
    flight.current = true
    setLaunching(true)
    setProblem(null)
    try {
      let url: string
      try {
        url = (await page.mutateAsync()).url
      } catch (err) {
        if (mounted.current) setProblem(offerErrorCode(err) === 'module.offer_not_found' ? 'gone' : 'failed')
        return
      }
      if (!mounted.current) return // Back during the call: ⛔ a listener nobody removes, ⛔ a browser for a member who left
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
        if (mounted.current) setIsOpened(true)
        return
      }
      sub.remove()
      cleanup.current = null
      if (mounted.current) setProblem('failed')
    } finally {
      flight.current = false
      if (mounted.current) setLaunching(false)
    }
  }

  const continueOff = page.isPending || launching || isOpened

  return (
    <YStack flex={1} bg="$background" p={16} gap={16}>
      {known ? (
        <Text fontFamily="$body" fontSize="$4" color="$color" testID="offer-partner-notice">
          {notice}
        </Text>
      ) : (
        <AnnouncedText text={t('offers.notAvailable')} fontSize="$3" color="$color" testID="offer-partner-gone" />
      )}
      <XStack gap={8}>
        {known ? (
          <Button accessibilityRole="button" disabled={continueOff} accessibilityState={{ disabled: continueOff }} onPress={() => void onContinue()} testID="offer-partner-continue">
            {t('partnerPage.continue')}
          </Button>
        ) : null}
        <Button accessibilityRole="button" onPress={() => router.back()} testID="offer-partner-back">
          {t('partnerPage.back')}
        </Button>
      </XStack>
      {problem !== null ? (
        <AnnouncedText text={problem === 'gone' ? t('offers.notAvailable') : t('offers.loadFailed')} fontSize="$3" testID="offer-partner-problem" />
      ) : null}
    </YStack>
  )
}
