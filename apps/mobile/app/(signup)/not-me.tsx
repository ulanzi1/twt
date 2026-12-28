// "This wasn't me", from a step of joining or from Home — Story 13.9 (Task 8; AC8). Opened OVER the screen it came from, so "No" returns to it as it
// was. Afterwards: from a step, the next step of joining, all empty; from Home, back to Home. ⛔ A wizard step.

import { useEffect, useRef } from 'react'
import { ScrollView } from 'react-native'

import { useT } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Spinner, YStack } from 'tamagui'

import { RefuseRegistration } from '../../components/registration-draft/RefuseRegistration'
import { nextJoiningHref, useRegistrationDraftQuery, type LiveDraft } from '../../components/registration-draft/useRegistrationDraft'
import { isLive } from '../../components/registration-draft/words'

export default function NotMeScreen() {
  const t = useT()
  const router = useRouter()
  const fromHome = useLocalSearchParams<{ from?: string }>().from === 'home'
  const query = useRegistrationDraftQuery()
  // Held from the first live answer: the read says `none` as soon as it is deleted, and the outcome must stay on screen.
  const held = useRef<LiveDraft | null>(null)
  if (held.current === null && isLive(query.data)) held.current = query.data
  const draft = held.current
  const leaving = useRef(false)

  function back(): void {
    if (router.canGoBack()) router.back()
    else router.replace('/(tabs)')
  }
  async function done(): Promise<void> {
    if (leaving.current) return
    leaving.current = true
    if (fromHome) return back()
    const href = await nextJoiningHref()
    // The step underneath was filled in from what is now deleted: leave it, ⛔ under the next one.
    if (router.canDismiss()) router.dismissAll()
    router.replace(href)
  }

  // Nothing to refuse (it ran out, or was answered on another screen): there is no question to ask.
  const nothing = draft === null && query.fetchStatus === 'idle' && query.isFetchedAfterMount
  useEffect(() => {
    if (nothing) back()
  }, [nothing])

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1} justify="center" px="$6" py="$6" bg="$background" testID="registration-draft-not-me">
        {draft === null ? <Spinner accessibilityLabel={t('loading')} /> : <RefuseRegistration draft={draft} onNo={back} onDone={() => void done()} />}
      </YStack>
    </ScrollView>
  )
}
