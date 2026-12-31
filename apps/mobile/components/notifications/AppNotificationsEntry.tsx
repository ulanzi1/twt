// The way to the page "App notifications" — Story 5.15 (AC 15, 17), in the shape of the WhatsApp entry (`NotificationSettingsEntry.tsx`).
//
// ⛔ Hidden where this build cannot receive any: on an iPhone (row 5-17) and without the Firebase file.

import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Text, YStack } from 'tamagui'

import { pushAvailable } from '../../lib/push-available'

export function AppNotificationsEntry(): React.ReactElement | null {
  const t = useT()
  const router = useRouter()
  if (!pushAvailable()) return null
  return (
    <YStack px="$6" py="$3">
      <Button
        chromeless
        // ⚠ As `WordsButton`: a fixed height cuts Hindi at a large font.
        height="auto"
        minH={40}
        py="$2"
        noTextWrap
        justify="flex-start"
        opacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={t('appNotifications.title')}
        onPress={() => router.push('/(settings)/app-notifications')}
        testID="app-notifications-entry"
      >
        <Text shrink={1}>{t('appNotifications.title')}</Text>
      </Button>
    </YStack>
  )
}
