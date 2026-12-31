// "App notifications" — Story 5.15 (AC 15; `2026-12-31-749` DL4).
//
// Says whether notices come to THIS phone, as Android answers at this moment, and leads to where that is changed. ⛔ No switch of our own: two switches
// can disagree. Read again when the page comes in front and when the member returns from the phone's settings.
//
// ⚠ When Android could not be asked, the page says neither "on" nor "off". ⚠ "Could not be connected" (W9) only when no attempt is going on.

import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Linking, ScrollView } from 'react-native'

import { useT } from '@twt/i18n/react'
import { Stack, useFocusEffect } from 'expo-router'
import { Paragraph, Text, YStack } from 'tamagui'

import { WordsButton } from '../../components/notifications/WordsButton'
import { useAnnounceOnChange } from '../../components/peer-request/announce'
import { announce } from '../../lib/announce'
import { askPhone, canAskPhone, notificationsOn, usePushRun } from '../../lib/push-registration'
import { useSession } from '../../lib/session-context'

export default function AppNotificationsScreen(): React.ReactElement {
  const t = useT()
  const { session } = useSession()
  const [phone, setPhone] = useState<{ readonly on: boolean | null; readonly canAsk: boolean } | null>(null)
  const { running, connected } = usePushRun(session?.memberId)
  /** Only the latest reading counts, and none after the page is gone. */
  const latest = useRef(0)

  const read = useCallback(async (): Promise<void> => {
    const mine = (latest.current += 1)
    const [on, canAsk] = await Promise.all([notificationsOn(), canAskPhone()])
    if (latest.current === mine) setPhone({ on, canAsk })
  }, [])
  useFocusEffect(
    useCallback(() => {
      void read()
      return () => {
        latest.current += 1
      }
    }, [read]),
  )
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void read()
    })
    return () => sub.remove()
  }, [read])

  const says = phone === null || phone.on === null ? null : t(phone.on ? 'appNotifications.on' : 'appNotifications.off')
  const notConnected = phone?.on === true && !running && !connected
  // A change while the page is open is said aloud; the first words are read by the screen reader itself.
  const said = useRef<string | null>(null)
  useEffect(() => {
    if (says === null) return
    if (said.current !== null && said.current !== says) announce(says)
    said.current = says
  }, [says])
  useAnnounceOnChange(notConnected ? t('appNotifications.not_connected') : null)

  return (
    <ScrollView>
      <Stack.Screen options={{ title: t('appNotifications.title') }} />
      <YStack gap="$3" px="$6" py="$6" bg="$background">
        {/* ⚠ ⛔ `H2`: its line is too low for Hindi. */}
        <Text fontSize="$7" fontWeight="600" color="$color" accessibilityRole="header">
          {t('appNotifications.title')}
        </Text>
        {says === null ? null : <Paragraph testID="app-notifications-state">{says}</Paragraph>}
        {notConnected ? <Paragraph testID="app-notifications-not-connected">{t('appNotifications.not_connected')}</Paragraph> : null}
        {phone === null ? null : phone.on === false && phone.canAsk ? (
          <WordsButton words={t('appNotifications.turn_on')} onPress={() => void askPhone().then(read)} testID="app-notifications-turn-on" />
        ) : (
          <WordsButton words={t('appNotifications.open_settings')} onPress={() => void Linking.openSettings().catch(() => undefined)} testID="app-notifications-open-settings" />
        )}
      </YStack>
    </ScrollView>
  )
}
