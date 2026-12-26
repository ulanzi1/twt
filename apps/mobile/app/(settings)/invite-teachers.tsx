// "Invite a colleague" (Story 13.7, Task 5; AC1; `2026-12-25-640` QE7 A) — a normal screen: the heading, one line, the message, three equal
// ways to send it, and the header's Back. Opened from Home's quiet entry and from home card (b). Leaving costs one tap and asks nothing.
// ⛔ The phone's contacts (I2) — the member picks people in WhatsApp, SMS or another app, ⛔ here. Why so quiet: `docs/invite-philosophy.md`.
// The heading's taller `lineHeight` keeps the Hindi vowel signs whole at a large font size (seen cut at 2× on the emulator, 2026-12-25).
// ⚠ ⛔ Rename this file to `invite`: a route group is ⛔ a URL segment, and `(invite)/invite.tsx` already serves `/invite` (TR1).
//
// Story 13.7a (AC6; `2026-12-25-650`, `2026-12-26-653` BD3–BD5) — ⛔ anything to send for a member the Trust has removed, or a person who has ⛔
// finished joining. The server is asked on opening, on focus and on return to the front (`useHomePromptsQuery`, Home's own answer and key):
//   · `canInvite: true` ⇒ the screen. ONLY then is `<InviteChannels/>` mounted — its hook is what asks for the member's link;
//   · `false` ⇒ nothing, and back to Home WITHOUT words (they are ⛔ told why — the ruling's accepted cost), from the FOCUS effect: a copy of
//     this screen underneath another would pop the wrong one. ⛔ `'/'` — it resolves to `(claim)/index`;
//   · ⛔ answer yet ⇒ the spinner; failed with ⛔ answer ⇒ the line and "Try again", which stay through EVERY re-read (the button's, or one
//     on focus / return to front). The header carries the title only on `true`.
// Decided on `data`, ⛔ `status`: a re-read that is running or failed keeps the last answer, and the channels are ⛔ remounted.

import { useCallback, useState } from 'react'
import { ScrollView } from 'react-native'

import { Stack, useFocusEffect, useRouter } from 'expo-router'
import { Button, H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { InviteChannels } from '../../components/invite/InviteChannels'
import { useHomePromptsQuery } from '../../components/known-people/useHomePromptsQuery'
import { AnnouncedText } from '../../components/peer-request/announce'
import { useKnownPeopleT } from '../../lib/known-people-i18n'

export default function InviteTeachersScreen(): React.ReactElement {
  const t = useKnownPeopleT()
  const router = useRouter()
  // A re-read of a query with ⛔ data resets TanStack to `pending` (`isError` false), so the failed row also stands on `errorUpdateCount`, which
  // survives the reset: the row does ⛔ vanish under the member's finger, and its line is remounted (spoken again) on each new failure. Counted
  // from `openedAt`: the query is Home's too, and a failure from BEFORE this screen opened is ⛔ shown while the screen's own read runs.
  const { data, isError, errorUpdateCount, isFetching, refetch } = useHomePromptsQuery()
  const canInvite = data?.canInvite
  const [openedAt] = useState(errorUpdateCount)
  const failed = isError || errorUpdateCount > openedAt
  useFocusEffect(
    useCallback(() => {
      if (canInvite === false) router.dismissTo('/(tabs)')
    }, [canInvite, router]),
  )

  let content: React.ReactElement | null = null
  if (canInvite === true) {
    content = (
      <>
        <H2 accessibilityRole="header" lineHeight="$10">{t('invite.sheet_title')}</H2>
        <Paragraph>{t('invite.sheet_body')}</Paragraph>
        <InviteChannels />
      </>
    )
  } else if (canInvite === undefined && failed) {
    content = (
      <>
        <AnnouncedText key={errorUpdateCount} testID="invite-load-failed" kind="error" text={t('error.load')} fontSize="$4" />
        <Button
          testID="invite-retry"
          height="auto"
          minH={56}
          py="$2"
          noTextWrap
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('retry')}
          accessibilityState={{ disabled: isFetching, busy: isFetching }}
          disabled={isFetching}
          opacity={isFetching ? 0.5 : 1}
          onPress={() => void refetch()}
        >
          <Text shrink={1} text="center">
            {t('retry')}
          </Text>
        </Button>
      </>
    )
  } else if (canInvite === undefined) {
    // `accessible`: a label on a container that is not an accessibility element is never announced (family 13 (a)).
    content = <Spinner accessible testID="invite-loading" accessibilityLabel={t('loading')} />
  }

  return (
    <ScrollView>
      {/* ⛔ The invitation's words for anyone who may not invite. `''`, ⛔ undefined: the header would show the route name. */}
      <Stack.Screen options={{ title: canInvite === true ? t('invite.sheet_title') : '' }} />
      <YStack gap="$3" px="$6" py="$5">
        {content}
      </YStack>
    </ScrollView>
  )
}
