// A number that belongs to a field worker cannot be used to join — Story 13.3d (Task 7.2; AC10, AC11).
//
// Reached when the server refuses to start a membership on this number (403 `auth.number_belongs_to_field_worker`, at the code check or at
// the member creation): the number belongs to a field worker who is waiting for approval, working, or suspended, in any Pariwar. Its ONE
// line is the Trustee Panel's, RATIFIED (`2026-12-07-559`, the joining pair) and shown character for character in both languages; the
// Panel confirmed it for a waiting or suspended worker typing their own number (`2026-12-09-571` Q3 A). One button back to the sign-in, so
// the person can join with a different number. In the `(auth)` group: no session exists here and nothing is stored.
// The line is read through `t()` at RENDER, so a language change shows the new language at once. The button is the two-line-safe recipe
// (13.3a D1 — `height="auto"` + `minH` + `py` + `noTextWrap` + its own `<Text>`): the Hindi words wrap at the largest font.

import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, Paragraph, Text, YStack } from 'tamagui'

import { FIELD_TOUCH_TARGET } from '../../lib/touch-targets'

export default function FieldWorkerNumberScreen() {
  const t = useT()
  const router = useRouter()
  return (
    <YStack flex={1} justify="center" gap="$5" px="$6" bg="$background">
      <Paragraph size="$6" accessibilityRole="header" testID="field-worker-number-line">
        {t('auth.field_worker_number_line')}
      </Paragraph>
      <Button
        theme="accent"
        height="auto"
        minH={FIELD_TOUCH_TARGET}
        py="$2"
        noTextWrap
        accessibilityRole="button"
        accessibilityLabel={t('auth.field_worker_number_back')}
        onPress={() => router.replace('/(auth)/login')}
        testID="field-worker-number-back"
      >
        <Text>{t('auth.field_worker_number_back')}</Text>
      </Button>
    </YStack>
  )
}
