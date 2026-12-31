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
//
// Story 5.15 — the pop-up about app notifications (`components/notifications/PushPrompt.tsx`) goes first: this one waits while that is up or not yet
// decided, and does not follow it in the same opening. A return from Android's own question is no opening.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AppState, Modal, ScrollView, StyleSheet } from 'react-native'

import { useIsFocused } from '@react-navigation/native'
import { useQueryClient } from '@tanstack/react-query'
import type { MemberSurveyListItem } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { useRouter, useSegments } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Paragraph, Text, View, YStack } from 'tamagui'

import { usePollT } from '../../lib/poll-i18n'
import { hasPollTurn, newPollOpening, pollsAsked, rememberPollAsked, takePollTurn } from '../../lib/poll-prompt-memory'
import { isPhoneAsking, notePollUp, onPollHoldChange, pollHoldState, pollIsHeld } from '../../lib/push-prompt-memory'
import { useSession } from '../../lib/session-context'
import { useMemberBannersQuery } from '../banners/useMemberBannersQuery'
import { useAnnounceOnChange } from '../peer-request/announce'
import { formatPollInstant, pollToAsk, selectSurveyCopy } from './copy'
import { pollsListKey } from './polls-cache'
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
  const queryClient = useQueryClient()
  const pariwarId = session?.pariwarId
  const banners = useMemberBannersQuery(session?.pariwarId)
  // An error counts as "none", as it does for `BannerHost`, which then shows nothing.
  const trustsOwn = banners.isFetching || (!banners.isError && (banners.isPending || !!banners.data?.popup))
  /** Story 5.15: -1 while the pop-up about app notifications holds this one back; a new number each time it lets go. */
  const held = useSyncExternalStore(onPollHoldChange, pollHoldState)
  /** Nothing is in the way of a pop-up. */
  const clear = front && !trustsOwn && held !== -1

  const [asking, setAsking] = useState<{ readonly memberId: string; readonly poll: MemberSurveyListItem } | null>(null)
  /** The poll on the screen, for what runs between renders. */
  const up = useRef<string | null>(null)
  /** Counts pop-ups taken down because their poll was no longer open: then the next one may be asked. */
  const [dropped, setDropped] = useState(0)
  /** The app is in the background, or was and has not been seen back. ⚠ A ref: the listener below is put on again and again. */
  const left = useRef(AppState.currentState === 'background')
  /** The number of the last read. ⛔ An answer to an older one decides nothing: another page, or the Trust's pop-up, has come in between. */
  const read = useRef(0)

  // ⭐ Reads the polls and decides on THAT answer, ⛔ never on one that was there before: a poll may have been stopped since.
  const ask = useCallback(async () => {
    // ⚠ Also asked here, ⛔ not only through `clear`: that is as old as the last drawing.
    if (memberId === undefined || up.current !== null || !hasPollTurn(memberId) || pollIsHeld()) return
    const mine = (read.current += 1)
    // ⚠ A read already on its way was sent before this moment, maybe before the app was away: it is cancelled and sent anew. `refetch` does that only
    // when there is an answer already, so for the FIRST read (after a start of the app) it is done here. ⛔ Never cancelled without being sent again,
    // whatever came in between: the card on Panchayat shares this read, and would stay empty.
    const key = pollsListKey(pariwarId, memberId)
    if (queryClient.getQueryData(key) === undefined) await queryClient.cancelQueries({ queryKey: key, exact: true })
    const { data, isSuccess } = await refetch()
    // The turn is asked again after the wait: a poll's own page may have been left meanwhile.
    if (read.current !== mine || !isSuccess || !hasPollTurn(memberId) || pollIsHeld()) return
    // ⛔ The session ended meanwhile and the polls were dropped (`clearPollsCache`): `refetch` then ends with the OLD answer, as if it had succeeded.
    if (queryClient.getQueryData(key) !== data) return
    // ⛔ Nothing "appears" while the app is away, and nothing is remembered: its return asks again.
    if (AppState.currentState === 'background') return
    const polls = flattenPolls(data)
    const poll = pollToAsk(polls, data.pages.every((p) => p.may_ask), pollsAsked(memberId), new Date())
    if (poll === null) return
    // ⭐ Written when it APPEARS, ⛔ not on a press: however it goes away, it does not come back for this poll.
    const whole = data.pages.at(-1)?.next_offset === null
    rememberPollAsked(memberId, poll.survey_id, whole ? polls.map((p) => p.survey_id) : undefined)
    takePollTurn(memberId)
    up.current = poll.survey_id
    notePollUp(true)
    setAsking({ memberId, poll })
  }, [memberId, pariwarId, queryClient, refetch])

  useEffect(() => {
    if (!clear) return
    void ask()
    return () => {
      read.current += 1
    }
  }, [clear, held, ask, dropped])

  // ⭐ One left on the screen while the app was away may be of a poll since stopped, ended or voted in: it is read again, and goes if so. When the
  // read fails, the answer it appeared on stands: it goes only if the poll's last date has passed meanwhile.
  const recheck = useCallback(async () => {
    const shown = up.current
    const { data } = await refetch()
    if (shown === null || up.current !== shown || data === undefined) return
    const still = flattenPolls(data).filter((p) => p.survey_id === shown)
    if (pollToAsk(still, data.pages.every((p) => p.may_ask), new Set(), new Date()) !== null) return
    up.current = null
    notePollUp(false)
    setAsking(null)
    setDropped((n) => n + 1)
  }, [refetch])

  // The app is OPENED when it returns from the background. ⛔ Not on every `active`: a call banner, the control centre or a permission question on an
  // iPhone leaves TWT on the screen (`inactive`).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      // ⚠ Android's own question reports `background` too (Story 5.15): that is not leaving the app.
      if (next === 'background') left.current = left.current || !isPhoneAsking()
      else if (next === 'active' && left.current) {
        left.current = false
        newPollOpening()
        if (up.current !== null) void recheck()
        else if (clear) void ask()
      }
    })
    return () => sub.remove()
  }, [clear, ask, recheck])

  const close = useCallback(() => {
    // Again: it may have stayed up over a new opening, and that one's turn is then this pop-up.
    if (memberId !== undefined) takePollTurn(memberId)
    up.current = null
    notePollUp(false)
    setAsking(null)
  }, [memberId])
  useEffect(() => () => {
    if (up.current !== null) notePollUp(false)
  }, [])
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
