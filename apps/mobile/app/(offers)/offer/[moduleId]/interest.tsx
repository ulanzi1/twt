// "Show interest in this offer" — the `trust_sends` form (Story 12.3, Task 8; `2026-12-01-538` QE5, QE8, QE9, QE10; `-484` Q3 A;
// the words approved as written by `-537` Q3 A).
//
// Shows the four details exactly as the server would send them (the name WHOLE, a missing district as "Not recorded"), the line that
// the partner handles them under its own terms, then the consent sentence and ONE button. A language never chosen is a REQUIRED
// choice (हिन्दी / English, ⛔ preselected — QE9); the button stays off until one is picked. ⛔ "Once per offer" (`-537` Q2 A).
// ONE Idempotency-Key per press, REUSED by "Check again" after an UNKNOWN outcome — a timeout, a dropped connection (any non-ApiError)
// or a 409 `idempotency_in_progress`. Back is held only for a TIMEOUT, until it is answered (P18 — see `held` below); the button is off
// while a request is pending. ⛔ A lead id anywhere: the server derives it from the key. The answers (`interestFailure`, code review
// P1): 409 details changed ⇒ the form reloads and says so; 409 already shown ⇒
// said; ONLY a 404 ⇒ "no longer available"; 503 / any 5xx / 429 ⇒ try again (the SAME key); any other refusal ⇒ try again (a new key).
// P6 — the body carries `locale`, the language the screen RENDERED the consent words in: the server records that sentence, in that
// language, as `checkboxTextShown`. P17 — a recorded interest is SPOKEN (the line the card shows) before the form leaves.

import { useNavigation } from '@react-navigation/native'
import { MEMBER_OFFERS_ERROR_CODES as CODES, type MemberOfferLanguage } from '@twt/contracts'
import { useLocale, useT } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import { Button, Text, XStack, YStack } from 'tamagui'

import { inLocale, showDate } from '../../../../components/offer-shelf/offers'
import { interestFailure, offerErrorCode, useInterestFormQuery, useShowInterest } from '../../../../components/offer-shelf/useOfferQueries'
import { AnnouncedText } from '../../../../components/peer-request/announce'
import { announce } from '../../../../lib/announce'
import { newIdempotencyKey } from '../../../../lib/idempotency-key'
import { useMarketplaceT } from '../../../../lib/marketplace-i18n'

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
  // A kept key is ONE request's identity (the server answers a repeat with the FIRST answer, and a request whose answer never came may be
  // recorded). While one is kept the language choice is FROZEN: a different choice would either carry a different body under the same key
  // (the first answer wins, silently) or mint a second key that races the first (409 "already shown", or 404 on a last place) — and the
  // member's last choice would be lost either way (patch round 2, P23). A refusal that drops the key unfreezes it.
  const [keyKept, setKeyKept] = useState(false)
  // ONE press at a time: Tamagui's `disabled` lags on Fabric, so two presses can land in one tick (the device pass); `isPending` follows
  // only the LATEST mutation, so a second request's 409 would unlock Back and the radios while the first was still running (P24).
  const flight = useRef(false)
  // Back is HELD only for a TIMEOUT (`interestFailure(...).holdBack`); see there.
  const [held, setHeld] = useState(false)
  // Back is HELD while a write is pending or its outcome unknown — by a `beforeRemove` listener reading a REF. ⚠ The 2026-12-01 device
  // pass: (1) `usePreventRemove` reads the last render's value, so a `router.back()` in the tick `mutateAsync` resolved was swallowed and
  // the member stayed on the form; (2) once that was fixed, native-stack turned the prevent flag into a NATIVE header prop, and flipping
  // it while the screen popped crashed react-native-screens on Fabric ("ScreenStackFragment added into a non-stack container"). A ref
  // touches no native prop and is current the moment success clears it. The title is set in `(offers)/_layout.tsx` (⛔ in-screen options).
  const navigation = useNavigation()
  const locked = submit.isPending || (outcome === 'unknown' && held)
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (lockedRef.current) e.preventDefault()
      }),
    [navigation],
  )

  // What a failed READ of the form says: "already shown" / "no longer available" by the server's code, "could not load" for anything else.
  const readFailureLine = (error: unknown, isError: boolean): string | null => {
    const code = offerErrorCode(error)
    return code === CODES.interestAlreadyShown
      ? t('offers.alreadyShown')
      : code === CODES.offerNotFound || code === CODES.offerRouteMismatch
        ? t('offers.notAvailable')
        : isError
          ? t('offers.loadFailed')
          : null
  }

  if (form.data === undefined) {
    const text = readFailureLine(form.error, form.isError)
    return (
      <YStack flex={1} bg="$background" p={16} gap={12}>
        {text !== null ? <AnnouncedText text={text} fontSize="$3" color="$color" testID="offer-form-refused" /> : null}
      </YStack>
    )
  }

  const f = form.data
  const partner = inLocale(locale, f.partner_name_en, f.partner_name_hi)
  const needsLanguage = f.language_choice_required
  const languageName = (l: MemberOfferLanguage): string => tc(l === 'hi' ? 'language.option_hi' : 'language.option_en')
  const ready = !needsLanguage || language !== null
  // After "details changed" the form is RELOADED; until that read has landed the digest on screen is the OLD one (a failed reload keeps
  // the old data), so Submit waits for it — and a failed reload is SAID (P25), with "Check again" beside it to reload in place: nothing
  // else re-reads this form (⛔ focus, ⛔ foreground), so without it Submit stayed off until the member left (third pass, P29).
  const staleLine = outcome === 'changed' && form.isRefetchError ? readFailureLine(form.error, true) : null
  // "Check again" only for a reload that MAY succeed next time: ⛔ beside "no longer available" / "already shown" — the same read gives
  // the same answer (third pass re-review, P36).
  const staleCode = offerErrorCode(form.error)
  const reloadable =
    staleLine !== null && staleCode !== CODES.offerNotFound && staleCode !== CODES.offerRouteMismatch && staleCode !== CODES.interestAlreadyShown
  const stale = outcome === 'changed' && (form.isFetching || form.isRefetchError)

  const run = async (): Promise<void> => {
    if (!ready || stale || flight.current) return
    flight.current = true
    try {
      if (key.current === null) key.current = newIdempotencyKey()
      setOutcome(null)
      setHeld(false)
      let response: { shown_at: string }
      try {
        response = await submit.mutateAsync({
          // `locale` is what THIS screen rendered the consent words in (⛔ the server's own copy of the member's language — P6).
          body: {
            details_digest: f.details_digest,
            agreed: true,
            locale,
            ...(needsLanguage && language !== null ? { preferred_language: language } : {}),
          },
          idempotencyKey: key.current,
        })
      } catch (err) {
        // P1 — ⛔ "no longer available" for anything but a 404; an unknown or busy answer KEEPS the key (`interestFailure`).
        const failure = interestFailure(err)
        if (!failure.keepKey) key.current = null
        setKeyKept(failure.keepKey)
        setHeld(failure.holdBack)
        setOutcome(failure.outcome)
        if (failure.outcome === 'changed') void form.refetch()
        return
      }
      // Recorded. ⚠ OUTSIDE the inner `try`: a throw from the announce or the pop must ⛔ be reported as an unknown outcome.
      key.current = null
      setKeyKept(false)
      lockedRef.current = false // leave now (⛔ wait for a render)
      // P17 — the form closes with no live region beside it: say the line the card now shows (`-537` Q2 A words), once, through the
      // shared helper (TalkBack drops an identical repeat). Never on a failure.
      try {
        announce(t('interests.shownOn', { date: showDate(response.shown_at) }))
      } catch {
        // The line is a courtesy: the interest IS recorded, and the member must still leave the form.
      }
      router.back()
    } finally {
      flight.current = false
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
                    accessibilityState={{ checked: language === l, disabled: locked || keyKept }}
                    theme={language === l ? 'accent' : undefined}
                    onPress={() => setLanguage(l)}
                    disabled={locked || keyKept}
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
              <AnnouncedText text={t('offers.unknownOutcome')} fontSize="$3" color="$color" testID="offer-unknown" />
              <Button accessibilityRole="button" disabled={submit.isPending} accessibilityState={{ disabled: submit.isPending }} onPress={() => void run()} testID="offer-check-again">
                {t('offers.checkAgain')}
              </Button>
            </YStack>
          ) : (
            // ⚠ The state is passed EXPLICITLY on every offer button: Tamagui's `disabled` alone left the native accessibility state at
            // its MOUNT value on Fabric — TalkBack said "disabled" and `uiautomator` read enabled=false on a button that worked (the
            // 2026-12-01 device pass; a lead was recorded by that press). The app's other forms do the same (`(signup)/tc.tsx`).
            <Button accessibilityRole="button" disabled={!ready || locked || stale} accessibilityState={{ disabled: !ready || locked || stale }} onPress={() => void run()} testID="offer-submit">
              {t('interestForm.submit')}
            </Button>
          )}
          {outcome !== null && outcome !== 'unknown' ? (
            <AnnouncedText
              text={
                outcome === 'changed'
                  ? t('interestForm.detailsChanged')
                  : outcome === 'already'
                    ? t('offers.alreadyShown')
                    : outcome === 'busy'
                      ? t('offers.busy')
                      : t('offers.notAvailable')
              }
              fontSize="$3"
              testID="offer-submit-outcome"
            />
          ) : null}
          {staleLine !== null ? (
            <YStack gap={8}>
              <AnnouncedText text={staleLine} fontSize="$3" testID="offer-form-stale" />
              {reloadable ? (
                <Button
                  accessibilityRole="button"
                  disabled={form.isFetching}
                  accessibilityState={{ disabled: form.isFetching }}
                  onPress={() => void form.refetch()}
                  testID="offer-form-reload"
                >
                  {t('offers.checkAgain')}
                </Button>
              ) : null}
            </YStack>
          ) : null}
        </YStack>
      </ScrollView>
    </YStack>
  )
}
