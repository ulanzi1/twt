// The field worker's refusal — Story 13.3a (Task 5.2; AC3).
//
// Reached when the server refuses a signed-in worker (403 `field_worker.not_active` — on a request, a refresh, the worker's Pariwar
// choice, or a sign-in whose registration left `active` under the completion lock). Its ONE line is the Trustee Panel's, RATIFIED
// (`2026-12-06-555` Q2 A) and shown character for character: no state, no reason, no move-request answer, no appeal outcome. One button
// back to the sign-in. In the `(auth)` group because no worker session exists here (the session and the snapshot are already cleared).
// It clears the root guard's refusal notice on mount (the guard holds it until this screen shows — see `app/_layout.tsx`).

import { useEffect } from 'react'

import { useRouter } from 'expo-router'
import { Button, Paragraph, Text, YStack } from 'tamagui'

import { useFieldWorkerT } from '../../lib/field-worker-i18n'
import { FIELD_TOUCH_TARGET } from '../../lib/touch-targets'
import { useWorkerSession } from '../../lib/worker-session-context'

export default function FieldWorkerRefusedScreen() {
  const t = useFieldWorkerT()
  const router = useRouter()
  // The root guard holds the refusal notice until THIS screen is showing (the guard race — `app/_layout.tsx`); it is cleared here.
  const { clearWorkerRefusalNotice } = useWorkerSession()
  useEffect(() => {
    clearWorkerRefusalNotice()
  }, [clearWorkerRefusalNotice])
  return (
    <YStack flex={1} justify="center" gap="$5" px="$6" bg="$background">
      <Paragraph size="$6" accessibilityRole="header" testID="field-worker-refused-line">
        {t('refused.line')}
      </Paragraph>
      <Button
        theme="accent"
        style={{ minHeight: FIELD_TOUCH_TARGET }}
        noTextWrap
        accessibilityRole="button"
        accessibilityLabel={t('refused.back')}
        onPress={() => router.replace('/(auth)/login')}
        testID="field-worker-refused-back"
      >
        <Text>{t('refused.back')}</Text>
      </Button>
    </YStack>
  )
}
