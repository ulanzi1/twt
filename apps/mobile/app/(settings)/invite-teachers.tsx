// "Invite a colleague" (Story 13.7, Task 5; AC1; `2026-12-25-640` QE7 A) — a normal screen: the heading, one line, the message, three equal
// ways to send it, and the header's Back. Opened from Home's quiet entry and from home card (b). Leaving costs one tap and asks nothing.
// ⛔ The phone's contacts (I2) — the member picks people in WhatsApp, SMS or another app, ⛔ here. Why so quiet: `docs/invite-philosophy.md`.
// The heading's taller `lineHeight` keeps the Hindi vowel signs whole at a large font size (seen cut at 2× on the emulator, 2026-12-25).
// ⚠ ⛔ Rename this file to `invite`: a route group is ⛔ a URL segment, and `(invite)/invite.tsx` already serves `/invite` (TR1).

import { ScrollView } from 'react-native'

import { Stack } from 'expo-router'
import { H2, Paragraph, YStack } from 'tamagui'

import { InviteChannels } from '../../components/invite/InviteChannels'
import { useKnownPeopleT } from '../../lib/known-people-i18n'

export default function InviteTeachersScreen(): React.ReactElement {
  const t = useKnownPeopleT()
  return (
    <ScrollView>
      <Stack.Screen options={{ title: t('invite.sheet_title') }} />
      <YStack gap="$3" px="$6" py="$5">
        <H2 accessibilityRole="header" lineHeight="$10">{t('invite.sheet_title')}</H2>
        <Paragraph>{t('invite.sheet_body')}</Paragraph>
        <InviteChannels />
      </YStack>
    </ScrollView>
  )
}
