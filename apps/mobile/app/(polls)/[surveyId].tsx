// One poll — Story 10.15 (Task 9; AC6), Story 7.22 (AC 5 to 8, 11, 15): the vote, then the result, then what the trustees decided.
//
// ⭐ WHAT this member may see is the SERVER's answer (`view`, `result`, `decision`), read from the poll's own route. Every non-trivial decision on this side lives in
// `components/polls/copy.ts` (pure, unit-tested); `tests/unit/polls-screens-render.test.ts` mounts this screen.
//
// ── ONE VOTE, FINAL (LBD-6) ──────────────────────────────────────────────────────────────────
// The screen says so BEFORE the member votes (M2). One `Idempotency-Key` per mount, never per tap: a retry over a flaky network replays the first answer.
//
// ⚠ AFTER ANY CONFLICT THE POLL IS LOADED AGAIN (Task 8.3). "Already voted", "still being recorded" and "no longer open" can all follow a vote that WAS saved and
// whose answer was lost. If the poll says this member voted, the result is shown, ⛔ not an error.
//
// ⛔ Nothing here says what they chose, after the vote either (reading 6: phones are shared). The draft is component state only, never stored.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Button, Text, XStack, YStack } from 'tamagui'
import { useLocale } from '@twt/i18n/react'

import type { MemberSurveyResponse } from '@twt/contracts'

import { announce } from '../../lib/announce'
import { usePollT } from '../../lib/poll-i18n'
import { getTurnstileToken } from '../../lib/turnstile'
import {
  canSubmit,
  isOptionSelected,
  isPollStale,
  newIdempotencyKey,
  pollScreen,
  selectMeaning,
  selectOptionText,
  selectQuestionText,
  selectSurveyCopy,
  toSubmitPayload,
  toggleOption,
  voteErrorKey,
  type AnswerDraft,
} from '../../components/polls/copy'
import { PollResult } from '../../components/polls/PollResult'
import { usePollQuery, useSubmitPollResponse } from '../../components/polls/usePollQueries'

/**
 * ⚠ One screen per poll. A second poll opened on top of this one (a notification that is tapped) comes to the SAME mounted screen with another id: without
 * the key it would keep the first poll's ticks, its submission key and its "your vote is recorded" (seen on the emulator).
 */
export default function PollScreen(): React.ReactElement {
  const { surveyId } = useLocalSearchParams<{ surveyId: string }>()
  return <Poll key={surveyId} surveyId={surveyId} />
}

function Poll({ surveyId }: { readonly surveyId: string }): React.ReactElement {
  const t = usePollT()
  const router = useRouter()
  const { locale } = useLocale()

  const poll = usePollQuery(surveyId)
  const submit = useSubmitPollResponse()
  const { refetch } = poll

  const [draft, setDraft] = useState<AnswerDraft>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [showMissing, setShowMissing] = useState(false)
  /** The server took this member's vote here. */
  const [voted, setVoted] = useState(false)
  /** Their earlier vote stands, and what they ticked since was not counted (M18). */
  const [notCounted, setNotCounted] = useState(false)
  /** From the press until the poll is loaded again: ⛔ no second press in between. */
  const [sending, setSending] = useState(false)

  // ⭐ ONCE per mount, never per tap.
  const idempotencyKey = useMemo(() => newIdempotencyKey(), [])

  // Backing out while the vote is on its way must not set state on a screen that is gone.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const survey = poll.data
  const onSubmit = useCallback(async () => {
    if (!survey) return
    if (!canSubmit(survey.questions, draft)) {
      setShowMissing(true)
      return
    }
    setNotice(null)
    setSending(true)
    try {
      await submit.mutateAsync({
        surveyId,
        answers: toSubmitPayload(survey.questions, draft),
        turnstileToken: await getTurnstileToken(),
        idempotencyKey,
      })
      if (mounted.current) setVoted(true)
      await refetch()
    } catch (err) {
      const now = isPollStale(err) ? await refetch() : null
      // The poll says what became of it. ⚠ `isSuccess`: after a failed read `data` is the OLD poll, which says "vote".
      const settled = now !== null && now.isSuccess && now.data.view !== 'to_vote'
      if (mounted.current && !settled) setNotice(t(voteErrorKey(err)))
      // ⭐ M18: the result alone would let them think that this later choice counted.
      if (mounted.current && settled && voteErrorKey(err) === 'not_counted') {
        setNotCounted(true)
        announce(t('not_counted'))
      }
    } finally {
      if (mounted.current) setSending(false)
    }
  }, [survey, surveyId, draft, submit, idempotencyKey, refetch, t])

  const screen = pollScreen({ data: survey, error: poll.error, isFetching: poll.isFetching, voted })

  // M3 and the number of votes, once, when the result of their vote is there.
  const spoken = useRef(false)
  const votes = survey?.result?.votes
  const openNow = survey?.view === 'voted'
  useEffect(() => {
    if (!voted || spoken.current || screen !== 'result' || votes === undefined) return
    spoken.current = true
    announce(`${t('submitted')} ${t(openNow ? 'votes_so_far' : 'votes_total', { count: votes })}`)
  }, [voted, screen, votes, openNow, t])

  const back = (
    <Button size="$3" height="auto" minH={44} py="$2" onPress={() => router.back()} accessibilityRole="button">
      {t('back')}
    </Button>
  )

  if (screen === 'loading' || screen === 'error' || screen === 'gone' || screen === 'result_missing' || survey === undefined) {
    const words = { loading: 'loading', gone: 'not_available', result_missing: 'result_error' }[screen as string] ?? 'list_error'
    const canRetry = screen === 'error' || screen === 'result_missing'
    return (
      <YStack flex={1} bg="$background" items="center" justify="center" px="$6" gap="$3">
        <Stack.Screen options={{ headerShown: false }} />
        <Text fontSize="$4" color="$colorPress" text="center" accessibilityRole={screen === 'loading' ? 'text' : 'alert'}>
          {t(words)}
        </Text>
        <XStack gap="$3" flexWrap="wrap" justify="center">
          {canRetry && (
            <Button size="$3" height="auto" minH={44} py="$2" theme="accent" onPress={() => void refetch()} accessibilityRole="button">
              {t('retry')}
            </Button>
          )}
          {back}
        </XStack>
      </YStack>
    )
  }

  return (
    <YStack flex={1} bg="$background">
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        {screen === 'stopped' ? (
          <>
            <Text fontSize="$7" fontWeight="600" color="$color" accessibilityRole="header">
              {t('stopped_title')}
            </Text>
            <Text fontSize="$4" color="$color">
              {t('stopped_line')}
            </Text>
          </>
        ) : (
          <>
            <PollHeading survey={survey} locale={locale} />
            {screen === 'vote' ? (
              <>
                <Text fontSize="$2" color="$colorPress">
                  {t('one_answer_notice')}
                </Text>
                {survey.questions.map((q) => {
                  const single = q.type === 'single_choice'
                  return (
                    <YStack key={q.question_id} gap="$2">
                      <Text fontSize="$5" fontWeight="500" color="$color">
                        {selectQuestionText(q, locale)}
                      </Text>
                      <Text fontSize="$2" color="$colorPress">
                        {t(single ? 'choose_one' : 'choose_any')}
                      </Text>
                      {(q.options ?? []).map((o) => {
                        const selected = isOptionSelected(draft, q.question_id, o.option_id)
                        const [text, meaning] = [selectOptionText(o, locale), selectMeaning(o, locale)]
                        return (
                          // ⚠ `height="auto"` + `minH` + own Texts: a Tamagui Button cuts its label to one line on a phone.
                          <Button
                            key={o.option_id}
                            height="auto"
                            minH={48}
                            py="$2"
                            noTextWrap
                            justify="flex-start"
                            theme={selected ? 'accent' : undefined}
                            disabled={sending}
                            onPress={() => {
                              setShowMissing(false)
                              setDraft((d) => toggleOption(d, q, o.option_id))
                            }}
                            accessibilityRole={single ? 'radio' : 'checkbox'}
                            accessibilityState={single ? { selected, checked: selected, disabled: sending } : { checked: selected, disabled: sending }}
                            accessibilityLabel={meaning === '' ? text : `${text}. ${meaning}`}
                          >
                            <YStack shrink={1} gap="$1">
                              <Text fontSize="$4" fontWeight="500">
                                {text}
                              </Text>
                              {meaning !== '' && <Text fontSize="$3">{meaning}</Text>}
                            </YStack>
                          </Button>
                        )
                      })}
                    </YStack>
                  )
                })}
                {showMissing && !canSubmit(survey.questions, draft) && (
                  <Text fontSize="$3" color="$red10" accessibilityRole="alert">
                    {t('unanswered_question')}
                  </Text>
                )}
                {notice !== null && (
                  <Text fontSize="$3" color="$color" accessibilityRole="alert">
                    {notice}
                  </Text>
                )}
                <Button
                  height="auto"
                  minH={48}
                  py="$2"
                  noTextWrap
                  theme="accent"
                  disabled={sending}
                  onPress={() => void onSubmit()}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: sending }}
                  accessibilityLabel={t(sending ? 'submitting' : 'submit')}
                >
                  <Text shrink={1} text="center" fontSize="$4" fontWeight="600">
                    {t(sending ? 'submitting' : 'submit')}
                  </Text>
                </Button>
              </>
            ) : (
              <PollResult poll={survey} justVoted={voted} notCounted={notCounted} />
            )}
          </>
        )}
        {back}
      </ScrollView>
    </YStack>
  )
}

function PollHeading({ survey, locale }: { survey: MemberSurveyResponse; locale: string }): React.ReactElement {
  const t = usePollT()
  const { title, body } = selectSurveyCopy(survey, locale)
  return (
    <YStack gap="$2">
      <Text fontSize="$7" fontWeight="600" color="$color" accessibilityRole="header">
        {title}
      </Text>
      {body !== '' && (
        <Text fontSize="$3" color="$colorPress">
          {body}
        </Text>
      )}
      {/* ⭐ M1: a poll asks for a view (LBD-1). */}
      <Text fontSize="$2" color="$colorPress">
        {t('advisory_notice')}
      </Text>
    </YStack>
  )
}
