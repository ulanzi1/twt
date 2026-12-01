// "Show interest in this offer" — the `trust_sends` form (Story 12.3, Task 8; `2026-12-01-538` QE5, QE8, QE9, QE10; `-484` Q3 A;
// the words approved as written by `-537` Q3 A).
//
// Shows the four details exactly as the server would send them (the name WHOLE, a missing district as "Not recorded"), the line that
// the partner handles them under its own terms, then the consent sentence and ONE button. A language never chosen is a REQUIRED
// choice (हिन्दी / English, ⛔ preselected — QE9); the button stays off until one is picked. ⛔ "Once per offer" (`-537` Q2 A).
// ONE Idempotency-Key per press, REUSED by "Check again" after a timeout (an unknown outcome — Back and the button lock until it is
// answered). ⛔ A lead id anywhere: the server derives it from the key. The answers: 409 details changed ⇒ the form reloads and
// says so; 409 already shown ⇒ said; 404 ⇒ "no longer available"; 503 ⇒ try again (the same key).

import { useNavigation } from '@react-navigation/native'
import type { MemberOfferLanguage } from '@twt/contracts'
import { useLocale, useT } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import { Button, Text, XStack, YStack } from 'tamagui'

import { inLocale } from '../../../../components/offer-shelf/offers'
import { offerErrorCode, useInterestFormQuery, useShowInterest } from '../../../../components/offer-shelf/useOfferQueries'
import { newIdempotencyKey } from '../../../../lib/idempotency-key'
import { useMarketplaceT } from '../../../../lib/marketplace-i18n'
import { CallTimeoutError } from '../../../../lib/with-timeout'

type Outcome = 'unknown' | 'busy' | 'gone' | 'already' | 'changed' | null

export default function OfferInterestScreen(): React.ReactElement {
  const t = useMarketplaceT()
  const tc = useT()
  const { locale } = useLocale()
  const router = useRouter()
  const { moduleId = '' } = useLocalSearchParams<{ moduleId: string }>()
  const form = useInterestFormQuery(moduleId)
  const submit = useShowInterest(moduleId)
  const [language, setLanguage] = useState<MemberOfferLanguage | null>(null)
  const [outcome, setOutcome] = useState<Outcome>(null)
  const key = useRef<string | null>(null)
  // Back is HELD while a write is pending or its outcome unknown — by a `beforeRemove` listener reading a REF. ⚠ The 2026-12-01 device
  // pass: (1) `usePreventRemove` reads the last render's value, so a `router.back()` in the tick `mutateAsync` resolved was swallowed and
  // the member stayed on the form; (2) once that was fixed, native-stack turned the prevent flag into a NATIVE header prop, and flipping
  // it while the screen popped crashed react-native-screens on Fabric ("ScreenStackFragment added into a non-stack container"). A ref
  // touches no native prop and is current the moment success clears it. The title is set in `(offers)/_layout.tsx` (⛔ in-screen options).
  const navigation = useNavigation()
  const locked = submit.isPending || outcome === 'unknown'
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (lockedRef.current) e.preventDefault()
      }),
    [navigation],
  )

  if (form.data === undefined) {
    const code = offerErrorCode(form.error)
    const text =
      code === 'module.interest_already_shown' ? t('offers.alreadyShown') : code === 'module.offer_not_found' || code === 'module.offer_route_mismatch' ? t('offers.notAvailable') : form.isError ? t('offers.loadFailed') : null
    return (
      <YStack flex={1} bg="$background" p={16} gap={12}>
        {text !== null ? (
          <Text fontFamily="$body" fontSize="$3" color="$color" accessibilityLiveRegion="polite" testID="offer-form-refused">
            {text}
          </Text>
        ) : null}
      </YStack>
    )
  }

  const f = form.data
  const partner = inLocale(locale, f.partner_name_en, f.partner_name_hi)
  const needsLanguage = f.language_choice_required
  const languageName = (l: MemberOfferLanguage): string => tc(l === 'hi' ? 'language.option_hi' : 'language.option_en')
  const ready = !needsLanguage || language !== null

  const run = async (): Promise<void> => {
    if (!ready) return
    if (key.current === null) key.current = newIdempotencyKey()
    setOutcome(null)
    try {
      await submit.mutateAsync({
        body: { details_digest: f.details_digest, agreed: true, ...(needsLanguage && language !== null ? { preferred_language: language } : {}) },
        idempotencyKey: key.current,
      })
      key.current = null
      lockedRef.current = false // recorded: leave now (⛔ wait for a render)
      router.back()
    } catch (err) {
      if (err instanceof CallTimeoutError) {
        setOutcome('unknown') // ⛔ a failure — "Check again" reuses this key
        return
      }
      const code = offerErrorCode(err)
      if (code === 'module.offer_busy') {
        setOutcome('busy') // the SAME key may be retried
        return
      }
      key.current = null
      if (code === 'module.details_changed') {
        setOutcome('changed')
        void form.refetch()
      } else if (code === 'module.interest_already_shown') setOutcome('already')
      else setOutcome('gone')
    }
  }

  const detailRow = (label: string, value: string, testID: string) => (
    <YStack gap={2} testID={testID}>
      <Text fontFamily="$body" fontSize="$2" color="$colorPress">
        {label}
      </Text>
      <Text fontFamily="$body" fontSize="$4" color="$color">
        {value}
      </Text>
    </YStack>
  )

  return (
    <YStack flex={1} bg="$background">
      <ScrollView>
        <YStack gap={16} p={16}>
          <Text fontFamily="$body" fontSize="$4" color="$color">
            {t('interestForm.lead', { partner })}
          </Text>
          {detailRow(t('interestForm.label.name'), f.details.full_name, 'offer-detail-name')}
          {detailRow(t('interestForm.label.mobile'), f.details.mobile, 'offer-detail-mobile')}
          {detailRow(t('interestForm.label.district'), f.details.district ?? t('interestForm.districtNone'), 'offer-detail-district')}
          {f.details.preferred_language !== null ? (
            detailRow(t('interestForm.label.language'), languageName(f.details.preferred_language), 'offer-detail-language')
          ) : (
            <YStack gap={8} accessibilityRole="radiogroup" testID="offer-language-choice">
              <Text fontFamily="$body" fontSize="$3" color="$color">
                {t('interestForm.languageChoose', { partner })}
              </Text>
              <XStack gap={8}>
                {(['hi', 'en'] as const).map((l) => (
                  <Button
                    key={l}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: language === l, disabled: locked }}
                    theme={language === l ? 'accent' : undefined}
                    onPress={() => setLanguage(l)}
                    disabled={locked}
                    testID={`offer-language-${l}`}
                  >
                    {languageName(l)}
                  </Button>
                ))}
              </XStack>
            </YStack>
          )}
          <Text fontFamily="$body" fontSize="$3" color="$color" testID="offer-partner-terms">
            {t('interestForm.partnerTerms', { partner })}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$color" testID="offer-consent">
            {t('interestForm.consent', { partner })}
          </Text>
          {outcome === 'unknown' ? (
            <YStack gap={8}>
              <Text fontFamily="$body" fontSize="$3" color="$color" accessibilityLiveRegion="polite" testID="offer-unknown">
                {t('offers.unknownOutcome')}
              </Text>
              <Button accessibilityRole="button" disabled={submit.isPending} accessibilityState={{ disabled: submit.isPending }} onPress={() => void run()} testID="offer-check-again">
                {t('offers.checkAgain')}
              </Button>
            </YStack>
          ) : (
            // ⚠ The state is passed EXPLICITLY on every offer button: Tamagui's `disabled` alone left the native accessibility state at
            // its MOUNT value on Fabric — TalkBack said "disabled" and `uiautomator` read enabled=false on a button that worked (the
            // 2026-12-01 device pass; a lead was recorded by that press). The app's other forms do the same (`(signup)/tc.tsx`).
            <Button accessibilityRole="button" disabled={!ready || locked} accessibilityState={{ disabled: !ready || locked }} onPress={() => void run()} testID="offer-submit">
              {t('interestForm.submit')}
            </Button>
          )}
          {outcome !== null && outcome !== 'unknown' ? (
            <Text fontFamily="$body" fontSize="$3" color="$colorPress" accessibilityLiveRegion="polite" testID="offer-submit-outcome">
              {outcome === 'changed'
                ? t('interestForm.detailsChanged')
                : outcome === 'already'
                  ? t('offers.alreadyShown')
                  : outcome === 'busy'
                    ? t('offers.busy')
                    : t('offers.notAvailable')}
            </Text>
          ) : null}
        </YStack>
      </ScrollView>
    </YStack>
  )
}
