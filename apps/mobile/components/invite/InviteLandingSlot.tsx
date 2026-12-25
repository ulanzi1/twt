// What a signed-in person sees when they open an invite link in the app (Story 13.7, AC8): plain words and one button to Home. The root
// guard asks for a sign-in first, so ⛔ anyone without a session gets here. ⛔ An API call, ⛔ a word about who sent the link.
// The taller `lineHeight` keeps the Hindi vowel signs whole at a large font size (seen cut at 2× on the emulator, 2026-12-25).
// ⚠ `code` is TAKEN and ⛔ read: Story 13.8 fills this slot and is the one that resolves it.

import { useT } from '@twt/i18n/react'
import { Stack, useRouter } from 'expo-router'
import { Button, H2, Paragraph, Text, YStack } from 'tamagui'

import { useKnownPeopleT } from '../../lib/known-people-i18n'

export interface InviteLandingSlotProps {
  readonly code: string | null
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the slot's contract with Story 13.8 (the header)
export function InviteLandingSlot(_props: InviteLandingSlotProps): React.ReactElement {
  const t = useT()
  const kt = useKnownPeopleT()
  const router = useRouter()
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <YStack flex={1} p="$4" gap="$4" justify="center">
        <H2 lineHeight="$10">{kt('invite.landing_title')}</H2>
        <Paragraph>{kt('invite.landing_body')}</Paragraph>
        <Button
          theme="accent"
          height="auto"
          minH={56}
          py="$2"
          noTextWrap
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('not_found.go_home')}
          onPress={() => router.replace('/(tabs)')}
        >
          <Text shrink={1} text="center">
            {t('not_found.go_home')}
          </Text>
        </Button>
      </YStack>
    </>
  )
}
