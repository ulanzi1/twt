// "We could not confirm your identity yet" — the home card (Story 3.13a, Task 3; AC4, AC5; DL1, DL3, DL6–DL8, DL10;
// `2026-11-25-502` item 4 (Q2 C), the words APPROVED by `-508`, the build `-509`).
//
// ⚠ RENDERS NOTHING unless the member's OWN read SUCCEEDED with a notice — while loading, on an error (a failed or timed-out
// re-read HIDES a card already shown — DL6), and on `notice: null` (⛔ checked yet, confirmed since, a death claim, ineligible).
// In the app ONLY — ⛔ SMS, ⛔ push, ⛔ WhatsApp (DL1). ⛔ the date, ⛔ who checked, ⛔ which ID was seen, ⛔ the note (N3): the
// wire carries the reason code only.
// ⭐ DL10 — the WHOLE card is ONE button (the `PeerRequestEntry` / `KnownPeopleRequestEntry` shape): its `accessibilityLabel` =
// title + reason + how + the action words REPLACES the children for TalkBack, so the text is read ONCE. The text is the card's own
// `Text` children (⛔ a Tamagui button text prop), so it wraps. ⛔ live region, ⛔ announcement (static content).
// Family 13 (a) — the labelled container is EXPLICITLY `accessible={true}` (R2-P1): a label on a container that is not an
// accessibility element is never announced. Tamagui 2.1.0's native default already supplies it for a `Button` (`tabIndex: 0`), so
// this names what a library default currently does. The test asserts only that the card PASSES the prop (to a stub of `Button`),
// ⛔ what Tamagui does with it; only AC9's TalkBack pass proves the reading on a device.
// ⭐ DL8 — pressing it opens the help form with `kyc-trouble` PRESELECTED (`new.tsx` applies it once its list has loaded).
// ⭐ Story 3.16a (DL10) — ONE exception to the one-button card: "the photos could not be read" with `resend` set.
//   (a) `available`: a container with the title, the reason, the ruled NEW how line (`-547` Q1 A) and TWO buttons — "Send new
//       photos" (the re-send route) and the existing "Ask for help". The text is ONE labelled accessible group, read once; then
//       each button by its own label. ⛔ Live region.
//   (b) `sent` (`-547` Q2 B): the title, ONE line in place of the reason and the how line, and "Ask for help" — the same shape.
//   Every other case, `resend: null` and a notice with NO `resend` field render EXACTLY as before.

import { useRouter } from 'expo-router'
import { useT } from '@twt/i18n/react'
import { Button, Text, YStack } from 'tamagui'

import {
  IDENTITY_CHECK_HOW_KEY_BY_REASON,
  IDENTITY_CHECK_HOW_KEY_WHEN_RESEND,
  IDENTITY_CHECK_REASON_KEY_BY_REASON,
  IDENTITY_CHECK_SEND_PHOTOS_KEY,
} from './identity-check-notice-keys'
import {
  identityCheckNoticeReason,
  identityCheckNoticeResend,
  identityCheckWaiting,
  useIdentityCheckNoticeQuery,
} from './useIdentityCheckNoticeQuery'

/** The help-form route the card opens (DL8) — `kyc-trouble` is the helpdesk's "KYC or verification help" category. */
export const IDENTITY_CHECK_HELP_HREF = { pathname: '/(helpdesk)/new', params: { category: 'kyc-trouble' } } as const

/** Story 3.16a (DL10 (a), DL11) — the re-send route "Send new photos" opens. */
export const IDENTITY_CHECK_SEND_PHOTOS_HREF = '/(identity)/send-photos' as const

export function IdentityCheckNoticeCard(): React.ReactElement | null {
  const t = useT()
  const router = useRouter()
  const q = useIdentityCheckNoticeQuery()
  const reason = identityCheckNoticeReason(q)
  if (reason === null) return identityCheckWaiting(q) ? <WaitingCard /> : null
  const resend = reason === 'documents_unreadable' ? identityCheckNoticeResend(q) : null
  if (resend !== null) return <ResendCard resend={resend} />
  const title = t('identity_check.notice.title')
  const reasonLine = t(IDENTITY_CHECK_REASON_KEY_BY_REASON[reason])
  const how = t(IDENTITY_CHECK_HOW_KEY_BY_REASON[reason])
  const action = t('identity_check.notice.ask_help')
  return (
    <Button
      unstyled
      onPress={() => router.push(IDENTITY_CHECK_HELP_HREF)}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${reasonLine} ${how} ${action}`}
      px={16}
      py={12}
      testID="identity-check-notice-card"
    >
      <YStack gap={4} width="100%">
        <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
          {title}
        </Text>
        <Text fontFamily="$body" fontSize="$2" color="$color">
          {reasonLine}
        </Text>
        <Text fontFamily="$body" fontSize="$2" color="$colorPress">
          {how}
        </Text>
        <Text fontFamily="$body" fontSize="$3" fontWeight="500" color="$color" textDecorationLine="underline">
          {action}
        </Text>
      </YStack>
    </Button>
  )
}

/**
 * ⭐ Story 3.14 (`2026-12-12-584` Q2 (b) A, Trustee-ratified) — the member's lock-in has ended and they wait for the Trust's staff
 * to confirm a typed-in identity. The ruled title (*"Your family can receive your colleagues' support once your identity is
 * confirmed"*), then the words approved on 26 November (`-508` Q1 A — the "how" line and "Ask for help"). DL10's shape: the WHOLE
 * card is ONE button, its label = title + how + action, read ONCE. The server decides who waits (`waiting` — ⛔ a death report,
 * ⛔ removed, still checkable); a member staff could ⛔ confirm sees the notice card instead (the caller's order).
 */
function WaitingCard(): React.ReactElement {
  const t = useT()
  const router = useRouter()
  const title = t('identity_check.waiting.title')
  const how = t('identity_check.notice.how')
  const action = t('identity_check.notice.ask_help')
  return (
    <Button
      unstyled
      onPress={() => router.push(IDENTITY_CHECK_HELP_HREF)}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${how} ${action}`}
      px={16}
      py={12}
      testID="identity-check-waiting-card"
    >
      <YStack gap={4} width="100%">
        <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
          {title}
        </Text>
        <Text fontFamily="$body" fontSize="$2" color="$colorPress">
          {how}
        </Text>
        <Text fontFamily="$body" fontSize="$3" fontWeight="500" color="$color" textDecorationLine="underline">
          {action}
        </Text>
      </YStack>
    </Button>
  )
}

/** Story 3.16a (DL10 (a), (b)) — the card for "could not be read" while a re-send is offered (`available`) or waits (`sent`). */
function ResendCard({ resend }: { resend: 'available' | 'sent' }): React.ReactElement {
  const t = useT()
  const router = useRouter()
  const title = t('identity_check.notice.title')
  // `sent` — ONE line in place of the reason and the how line (`-547` Q2 B).
  const lines =
    resend === 'available'
      ? [t(IDENTITY_CHECK_REASON_KEY_BY_REASON.documents_unreadable), t(IDENTITY_CHECK_HOW_KEY_WHEN_RESEND.available)]
      : [t(IDENTITY_CHECK_HOW_KEY_WHEN_RESEND.sent)]
  return (
    <YStack px={16} py={12} gap={8} testID="identity-check-notice-card">
      {/* ONE accessible group, read ONCE (Family 13 (a): a label on a container that is not an accessibility element is never
          announced — so `accessible` is explicit), then each button by its own label. */}
      <YStack gap={4} accessible={true} accessibilityLabel={[`${title}.`, ...lines].join(' ')} testID="identity-check-notice-text">
        <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
          {title}
        </Text>
        {lines.map((line, i) => (
          <Text key={i} fontFamily="$body" fontSize="$2" color={i === lines.length - 1 && resend === 'available' ? '$colorPress' : '$color'}>
            {line}
          </Text>
        ))}
      </YStack>
      {resend === 'available' ? (
        <Button
          onPress={() => router.push(IDENTITY_CHECK_SEND_PHOTOS_HREF)}
          accessibilityRole="button"
          accessibilityLabel={t(IDENTITY_CHECK_SEND_PHOTOS_KEY)}
          noTextWrap
          minH={48}
          testID="identity-check-notice-send-photos"
        >
          <Text fontFamily="$body" fontSize="$3" fontWeight="500" color="$color">
            {t(IDENTITY_CHECK_SEND_PHOTOS_KEY)}
          </Text>
        </Button>
      ) : null}
      <Button
        unstyled
        onPress={() => router.push(IDENTITY_CHECK_HELP_HREF)}
        accessibilityRole="button"
        accessibilityLabel={t('identity_check.notice.ask_help')}
        minH={48}
        justify="center"
        testID="identity-check-notice-ask-help"
      >
        <Text fontFamily="$body" fontSize="$3" fontWeight="500" color="$color" textDecorationLine="underline">
          {t('identity_check.notice.ask_help')}
        </Text>
      </Button>
    </YStack>
  )
}
