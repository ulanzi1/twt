// Where a person sees, until they Submit, that someone started a registration for them — Story 13.9 (Task 8; AC8, AC9; I16):
//   · `DraftLine` — one line on EVERY step of joining (the signup layout), the empty steps included;
//   · `DraftHomeCard` — on Home, driven by the draft read ALONE: "Continue joining" shows nothing while its own read runs or fails, and this must not
//     go with it;
//   · `FilledInBy` — the mark on a step whose fields came from the worker.
// Decided on ⇒ "This wasn't me" itself. Not yet ⇒ one button to the first screen, where both choices are.

import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'

import { useT } from '@twt/i18n/react'
import { useFocusEffect, useRouter } from 'expo-router'
import { Paragraph, Text, YStack } from 'tamagui'

import { BigButton } from '../identity-documents/BigButton'
import { STARTED_FOR_YOU_HREF, useRegistrationDraftQuery, type LiveDraft } from './useRegistrationDraft'
import { isLive } from './words'

export const NOT_ME_HREF = '/(signup)/not-me'

const lineKey = (draft: LiveDraft): string => (draft.status === 'accepted' ? 'started_for_you.title' : 'started_for_you.line_open')

export function DraftLine({ step }: { readonly step?: string } = {}) {
  const t = useT()
  const router = useRouter()
  const { data, refetch } = useRegistrationDraftQuery()
  // Each further step asks again while no draft is shown: the one read may have failed, or the worker may have started one meanwhile, and some
  // steps read nothing themselves (AC6, AC8). ⛔ A read cancelled under a step that is waiting for it.
  const live = isLive(data)
  const lastStep = useRef(step)
  useEffect(() => {
    if (lastStep.current === step) return
    lastStep.current = step
    if (!live) void refetch({ cancelRefetch: false })
  }, [step])
  if (!isLive(data)) return null
  const accepted = data.status === 'accepted'
  return (
    <YStack px="$6" pb="$2" gap="$2" testID="registration-draft-line">
      <Text>{t(lineKey(data), { name: data.workerName })}</Text>
      <BigButton
        solid
        label={t(accepted ? 'started_for_you.not_me' : 'started_for_you.line_open_cta')}
        // `not-me` opens OVER the step: "No" comes back to what was typed. The first screen REPLACES it (KD7: ⛔ a step left speaking under it).
        onPress={() => (accepted ? router.push(NOT_ME_HREF) : router.replace(STARTED_FOR_YOU_HREF))}
        testID="registration-draft-line-cta"
      />
    </YStack>
  )
}

export function DraftHomeCard() {
  const t = useT()
  const router = useRouter()
  const { data, refetch } = useRegistrationDraftQuery()
  // Read again each time Home is in front, or the app comes back (the "Continue joining" card's rule): the worker may have started one meanwhile.
  useFocusEffect(
    useCallback(() => {
      const reread = (): void => void refetch()
      reread()
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') reread()
      })
      return () => sub.remove()
    }, [refetch]),
  )
  if (!isLive(data)) return null
  const accepted = data.status === 'accepted'
  return (
    <YStack gap={4} px={16} py={12} testID="registration-draft-home-card">
      <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
        {t(lineKey(data), { name: data.workerName })}
      </Text>
      <BigButton
        solid
        label={t(accepted ? 'started_for_you.not_me' : 'started_for_you.line_open_cta')}
        onPress={() => router.push(accepted ? { pathname: NOT_ME_HREF, params: { from: 'home' } } : STARTED_FOR_YOU_HREF)}
        testID="registration-draft-home-cta"
      />
    </YStack>
  )
}

export function FilledInBy({ name }: { readonly name: string }) {
  const t = useT()
  return (
    <Paragraph accessibilityRole="text" testID="registration-draft-filled-by">
      {t('started_for_you.filled_by', { name })}
    </Paragraph>
  )
}
