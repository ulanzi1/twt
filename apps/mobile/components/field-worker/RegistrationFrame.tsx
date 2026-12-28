// The worker's registration screens' shared chrome — Story 13.9 (Task 7): the scroll, the way back, the heading, and a button that grows with its
// text (the 13.3c recipe: `FIELD_TOUCH_TARGET`, `noTextWrap` + `height="auto"`, an explicit disabled state). The heading's taller
// `lineHeight` keeps the Hindi vowel signs whole at a large font size (the 13.7 rule; seen cut at 2× on the emulator, 2026-12-29).

import type { ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useRouter, type Href } from 'expo-router'
import { Button, H1, Text, YStack } from 'tamagui'

import { useFieldWorkerT } from '../../lib/field-worker-i18n'
import { FIELD_TOUCH_TARGET } from '../../lib/touch-targets'

export function FieldButton({
  label,
  spoken,
  onPress,
  disabled = false,
  accent = false,
  chromeless = false,
  testID,
}: {
  readonly label: string
  readonly spoken?: string
  readonly onPress: () => void
  readonly disabled?: boolean
  readonly accent?: boolean
  readonly chromeless?: boolean
  readonly testID: string
}) {
  return (
    <Button
      theme={accent ? 'accent' : undefined}
      chromeless={chromeless}
      height="auto"
      minH={FIELD_TOUCH_TARGET}
      py="$2"
      noTextWrap
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      testID={testID}
    >
      <Text shrink={1} text="center">
        {label}
      </Text>
    </Button>
  )
}

/** `backTo` — where Back goes when there is nothing to go back to (the screen was opened directly). */
export function BackButton({ backTo, disabled = false }: { readonly backTo: Href; readonly disabled?: boolean }) {
  const t = useFieldWorkerT()
  const router = useRouter()
  return (
    <YStack self="flex-start">
      <FieldButton
        chromeless
        label={t('registration.back')}
        disabled={disabled}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(backTo))}
        testID="field-worker-registration-back"
      />
    </YStack>
  )
}

export function RegistrationFrame({ title, backTo, testID, children }: { readonly title: string; readonly backTo: Href; readonly testID: string; readonly children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <YStack flex={1} gap="$4" px="$5" pt={insets.top + 24} pb={insets.bottom + 24} bg="$background" testID={testID}>
        <BackButton backTo={backTo} />
        <H1 accessibilityRole="header" lineHeight="$11">{title}</H1>
        {children}
      </YStack>
    </ScrollView>
  )
}
