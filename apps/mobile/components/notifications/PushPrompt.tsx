// The pop-up that asks a member whether the Trust's notices may come to this phone — Story 5.15 (AC 1 to 3; `2026-12-31-749` DL2, DL3).
//
// ⭐ ONCE for each member on each phone, remembered when it APPEARS (`lib/push-prompt-memory.ts`), and only where Android would still show its own
// question (`canAskPhone`): a refusal THERE is nearly final, so it comes only after "Turn on". ⛔ Not on Android 12 or earlier, which asks nothing, nor
// on an iPhone.
//
// Mounted in `(tabs)/_layout.tsx` BEFORE the poll pop-up, with the same rules about being in front. The poll waits until this one is decided, and does not
// follow in the same opening of the app. ⚠ That layout can be mounted twice (after a fresh sign-in): only the one in front decides.
//
// A window-level RN `Modal`, as `components/polls/PollPrompt.tsx`: assistive tech cannot leave it, and Android's back is "Not now".

import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Modal, ScrollView, StyleSheet } from 'react-native'

import { useIsFocused } from '@react-navigation/native'
import { useT } from '@twt/i18n/react'
import { useSegments } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Paragraph, Text, View, YStack } from 'tamagui'

import { takePollTurn } from '../../lib/poll-prompt-memory'
import { decidePush, holdPoll, isPhoneAsking, isPollUp, newPushOpening, pushUndecided, releasePoll, rememberPushAsked } from '../../lib/push-prompt-memory'
import { askPhone, canAskPhone } from '../../lib/push-registration'
import { useSession } from '../../lib/session-context'
import { useMemberBannersQuery } from '../banners/useMemberBannersQuery'
import { useAnnounceOnChange } from '../peer-request/announce'
import { WordsButton } from './WordsButton'

export function PushPrompt(): React.ReactElement | null {
  const t = useT()
  const insets = useSafeAreaInsets()
  const { session } = useSession()
  const memberId = session?.memberId
  const focused = useIsFocused()
  const tab = useSegments().at(-1)
  const front = focused && tab !== 'shradhanjali' && memberId !== undefined

  const banners = useMemberBannersQuery(session?.pariwarId)
  // An error counts as "none", as it does for `BannerHost`, which then shows nothing.
  const trustsOwn = banners.isFetching || (!banners.isError && (banners.isPending || !!banners.data?.popup))

  /** This copy of the pop-up, among those that may hold the poll back. */
  const [me] = useState(() => Symbol('PushPrompt'))
  const [upFor, setUpFor] = useState<string | null>(null)
  /** The same, for what runs between renders. */
  const up = useRef(false)
  /** Counts the openings of the app: each decides anew, until the member was asked. */
  const [opening, setOpening] = useState(0)
  const left = useRef(AppState.currentState === 'background')

  useEffect(() => {
    if (memberId === undefined || !front || !pushUndecided(memberId)) return
    // ⭐ From the first moment, also while the Trust's own pop-up is in the way: the poll waits for that one too, and would come first.
    holdPoll(me)
    let live = true
    if (!trustsOwn) {
      void canAskPhone().then((can) => {
        // ⛔ Nothing "appears" while the app is away: its return decides.
        if (!live || AppState.currentState === 'background') return
        decidePush(memberId)
        if (!can || isPollUp()) return releasePoll(me)
        rememberPushAsked(memberId)
        takePollTurn(memberId)
        up.current = true
        setUpFor(memberId)
      })
    }
    return () => {
      live = false
      if (!up.current) releasePoll(me)
    }
  }, [memberId, front, trustsOwn, opening, me])

  useEffect(() => () => releasePoll(me), [me])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') left.current = left.current || !isPhoneAsking()
      else if (next === 'active' && left.current) {
        left.current = false
        newPushOpening()
        // At once, ⛔ not only in the effect above: the poll's own listener reads the polls in this same moment.
        if (memberId !== undefined && front && pushUndecided(memberId)) holdPoll(me)
        setOpening((n) => n + 1)
      }
    })
    return () => sub.remove()
  }, [memberId, front, me])

  const close = useCallback(() => {
    // Again: it may have stayed up over a new opening, and that one's turn is then this pop-up. ⚠ Before the poll is let go.
    if (memberId !== undefined) takePollTurn(memberId)
    up.current = false
    setUpFor(null)
    releasePoll(me)
  }, [memberId, me])
  // Another page came in front, or another member is signed in: it closes, and stays closed.
  const over = upFor !== null && (!front || upFor !== memberId)
  useEffect(() => {
    if (over) close()
  }, [over, close])

  const shown = upFor !== null && !over
  useAnnounceOnChange(shown ? t('appNotifications.prompt_title') : null)
  if (!shown) return null

  return (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View
        testID="push-prompt"
        justify="center"
        items="center"
        p="$4"
        // A window of its own reaches under the system bars (edge-to-edge): keep the card clear of them.
        pt={insets.top + 16}
        pb={insets.bottom + 16}
        accessibilityViewIsModal
        // Scrim: a raw style, as in BannerHost — it is ⛔ a themeable Tamagui token here.
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]}
      >
        <ScrollView style={{ maxHeight: '100%', width: '100%', maxWidth: 420, flexGrow: 0 }}>
          <YStack gap="$3" bg="$background" rounded="$4" p="$4">
            {/* ⚠ ⛔ `H2`: its line is too low for Hindi (seen on the poll pop-up). */}
            <Text fontSize="$7" fontWeight="600" color="$color" accessibilityRole="header">
              {t('appNotifications.prompt_title')}
            </Text>
            <Paragraph>{t('appNotifications.prompt_text')}</Paragraph>
            <WordsButton
              words={t('appNotifications.turn_on')}
              onPress={() => {
                close()
                void askPhone()
              }}
              testID="push-prompt-turn-on"
            />
            <WordsButton words={t('appNotifications.not_now')} onPress={close} testID="push-prompt-not-now" />
          </YStack>
        </ScrollView>
      </View>
    </Modal>
  )
}
