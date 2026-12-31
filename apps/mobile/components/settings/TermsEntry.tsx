// The way back to the terms after joining — Story 2.8 (Task 4; AC 9; `2026-12-31-755` DL6).
//
// The joining steps show the terms once; until this entry nothing in the app led to them again. On the home tab directly under
// `LanguageSettingsEntry`, in the same low-prominence look. It is a LINK: it opens the PUBLIC terms page in the app's language
// (⛔ an in-app page — `lib/public-site.ts` says why). Until the terms are published that page says there are none.

import { useLocale, useT } from '@twt/i18n/react'
import { Linking } from 'react-native'
import { Button, YStack } from 'tamagui'

import { termsUrl } from '../../lib/public-site'

export function TermsEntry() {
  const t = useT()
  const { locale } = useLocale()

  async function onOpen(): Promise<void> {
    try {
      await Linking.openURL(termsUrl(locale))
    } catch {
      // No browser / the OS rejected the link — fail quietly, as `LockInClockWidget` does.
    }
  }

  return (
    <YStack px="$6" py="$3">
      <Button
        chromeless
        height={40}
        justify="flex-start"
        opacity={0.6}
        // ⛔ `role="link"` is what makes a screen reader say "link": a tamagui `Button` sets `role="button"` itself, and `role`
        // wins over `accessibilityRole`. `accessible` is stated, ⛔ left to the library (family 13 (a)).
        accessible={true}
        role="link"
        accessibilityRole="link"
        accessibilityLabel={t('tc.title')}
        onPress={onOpen}
        testID="terms-entry"
      >
        {t('tc.title')}
      </Button>
    </YStack>
  )
}
