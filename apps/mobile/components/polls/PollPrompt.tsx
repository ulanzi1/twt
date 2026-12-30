// The pop-up that asks a member to vote in an open poll — Story 7.29 (AC 11 to 16; `2026-12-30-741` DL6, DL7, DL8).
//
// ⭐ ONE each time the app is opened, for the poll that ends first, and NEVER again for that poll once it has APPEARED (`lib/poll-prompt-memory.ts`).
// Whether this member is asked at all is the SERVER's answer (`may_ask`): not on the phone of a member whose death is reported.
//
// Mounted in `(tabs)/_layout.tsx`. ⚠ That layout stays mounted under every page above the tabs, and after a fresh sign-in there are TWO of it: only the
// one that is IN FRONT asks (`useIsFocused` there speaks of the root Stack). ⛔ Not on the Shradhanjali tab, and not together with the Trust's own pop-up.
//
// ⛔ It says nothing when the polls could not be read, ⛔ holds no choice and no vote, and its two buttons weigh the same: a reminder, not a demand.
//
// A window-level RN `Modal`, as in `app/(signup)/whatsapp.tsx`: assistive tech cannot leave it, and Android's back is "Later". ⛔ Not `BannerHost`'s
// overlay, which Android's back does not close.

import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Modal, ScrollView, StyleSheet } from 'react-native'

import { useIsFocused } from '@react-navigation/native'
import type { MemberSurveyListItem } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { useRouter, useSegments } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Paragraph, Text, View, YStack } from 'tamagui'

import { usePollT } from '../../lib/poll-i18n'
import { hasPollTurn, newPollOpening, pollsAsked, rememberPollAsked, takePollTurn } from '../../lib/poll-prompt-memory'
import { useSession } from '../../lib/session-context'
import { useMemberBannersQuery } from '../banners/useMemberBannersQuery'
import { useAnnounceOnChange } from '../peer-request/announce'
import { formatPollInstant, pollToAsk, selectSurveyCopy } from './copy'
import { flattenPolls, usePollsQuery } from './usePollQueries'

export function PollPrompt(): React.ReactElement | null {
  const t = usePollT()
  const { locale } = useLocale()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { session } = useSession()
  const memberId = session?.memberId
  const focused = useIsFocused()
  const tab = useSegments().at(-1)
  const front = focused && tab !== 'shradhanjali' && memberId !== undefined

  const { refetch } = usePollsQuery()
  const banners = useMemberBannersQuery(session?.pariwarId)
  // An error counts as "none", as it does for `BannerHost`, which then shows nothing.
  const trustsOwn = banners.isFetching || (!banners.isError && (banners.isPending || !!banners.data?.popup))
  /** Nothing is in the way of a pop-up. */
  const clear = front && !trustsOwn

  const [asking, setAsking] = useState<{ readonly memberId: string; readonly poll: MemberSurveyListItem } | null>(null)
  const isUp = useRef(false)
  /** The number of the last read. ⛔ An answer to an older one decides nothing: another page, or the Trust's pop-up, has come in between. */
  const read = useRef(0)

  // ⭐ Reads the polls and decides on THAT answer, ⛔ never on one that was there before: a poll may have been stopped since.
  const ask = useCallback(async () => {
    if (memberId === undefined || isUp.current || !hasPollTurn(memberId)) return
    const mine = (read.current += 1)
    const { data, isSuccess } = await refetch({ cancelRefetch: false })
    // The turn is asked again after the wait: a poll's own page may have been left meanwhile.
    if (read.current !== mine || !isSuccess || !hasPollTurn(memberId)) return
    const polls = flattenPolls(data)
    const poll = pollToAsk(polls, data.pages.every((p) => p.may_ask), pollsAsked(memberId), new Date())
    if (poll === null) return
    // ⭐ Written when it APPEARS, ⛔ not on a press: however it goes away, it does not come back for this poll.
    const whole = data.pages.at(-1)?.next_offset === null
    rememberPollAsked(memberId, poll.survey_id, whole ? polls.map((p) => p.survey_id) : undefined)
    takePollTurn(memberId)
    isUp.current = true
    setAsking({ memberId, poll })
  }, [memberId, refetch])

  useEffect(() => {
    if (!clear) return
    void ask()
    return () => {
      read.current += 1
    }
  }, [clear, ask])

  // The app is OPENED when it returns from the background. ⛔ Not on every `active`: a call banner, the control centre or a permission question on an
  // iPhone leaves TWT on the screen (`inactive`).
  useEffect(() => {
    let left = AppState.currentState === 'background'
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') left = true
      else if (next === 'active' && left) {
        left = false
        newPollOpening()
        if (clear) void ask()
      }
    })
    return () => sub.remove()
  }, [clear, ask])

  const close = useCallback(() => {
    // Again: it may have stayed up over a new opening, and that one's turn is then this pop-up.
    if (memberId !== undefined) takePollTurn(memberId)
    isUp.current = false
    setAsking(null)
  }, [memberId])
  // Another page came in front, or another member is signed in: it closes, and stays closed.
  const over = asking !== null && (!front || asking.memberId !== memberId)
  useEffect(() => {
    if (over) close()
  }, [over, close])

  const poll = over ? null : (asking?.poll ?? null)
  useAnnounceOnChange(poll === null ? null : t('prompt_title'))
  if (poll === null || poll.valid_until === null) return null

  const button = (words: string, onPress: () => void, testID: string) => (
    // ⚠ `height="auto"` + `minH` + an own Text: a Tamagui Button cuts its label to one line on a phone.
    <Button height="auto" minH={48} py="$2" noTextWrap onPress={onPress} accessibilityRole="button" accessibilityLabel={words} testID={testID}>
      <Text shrink={1} text="center" fontSize="$4" fontWeight="600">
        {words}
      </Text>
    </Button>
  )
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View
        testID="poll-prompt"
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
            {/* ⚠ ⛔ `H2`: its line is too low for Hindi, and the top of "है" was cut off (seen on the emulator). */}
            <Text fontSize="$7" fontWeight="600" color="$color" accessibilityRole="header">
              {t('prompt_title')}
            </Text>
            <Text fontSize="$5" fontWeight="600" color="$color">
              {selectSurveyCopy(poll, locale).title}
            </Text>
            <Text fontSize="$3" color="$color">
              {`${t('closes_on')}: ${formatPollInstant(poll.valid_until, locale)}`}
            </Text>
            <Paragraph>{t('prompt_line')}</Paragraph>
            {button(t('prompt_vote'), () => {
              close()
              router.push(`/(polls)/${poll.survey_id}`)
            }, 'poll-prompt-vote')}
            {button(t('prompt_later'), close, 'poll-prompt-later')}
          </YStack>
        </ScrollView>
      </View>
    </Modal>
  )
}
