// After voting, after the end, after the decision — Story 7.22 (AC 6, 11; M3 to M9, M13). It shows what the server sent for this member, and works nothing out:
// `result` is there only after they voted, `decision` only once two trustees have decided. ⛔ It never says which choice was theirs.

import { Text, YStack } from 'tamagui'
import { useLocale } from '@twt/i18n/react'

import type { MemberSurveyResponse } from '@twt/contracts'

import { usePollT } from '../../lib/poll-i18n'
import { decisionLines, resultLines, selectQuestionText } from './copy'

export function PollResult({ poll, justVoted, notCounted }: { poll: MemberSurveyResponse; justVoted: boolean; notCounted: boolean }): React.ReactElement {
  const t = usePollT()
  const { locale } = useLocale()
  const question = poll.questions[0]
  const decision = decisionLines(poll, locale)
  return (
    <YStack gap="$4">
      {notCounted && (
        <Text fontSize="$4" fontWeight="500" color="$color" accessibilityRole="alert">
          {t('not_counted')}
        </Text>
      )}
      {justVoted && (
        <Text fontSize="$4" fontWeight="500" color="$color">
          {t('submitted')}
        </Text>
      )}
      {poll.view === 'decided' && (
        <Text fontSize="$3" color="$colorPress">
          {t('did_not_vote')}
        </Text>
      )}
      {question !== undefined && (
        <Text fontSize="$5" fontWeight="500" color="$color">
          {selectQuestionText(question, locale)}
        </Text>
      )}
      {poll.result !== null && (
        <YStack gap="$3">
          <Text fontSize="$4" color="$color">
            {t(poll.view === 'voted' ? 'votes_so_far' : 'votes_total', { count: poll.result.votes })}
          </Text>
          {resultLines(poll, locale).map((line) => (
            <YStack key={line.optionId} gap="$1">
              <Text fontSize="$4" fontWeight="500" color="$color">
                {t('choice_share', { choice: line.choice, percent: line.percent })}
              </Text>
              {line.meaning !== '' && (
                <Text fontSize="$3" color="$colorPress">
                  {line.meaning}
                </Text>
              )}
              {/* Decoration: the number is written above it. */}
              <YStack height={8} rounded="$2" bg="$backgroundPress" overflow="hidden" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <YStack height={8} rounded="$2" bg="$colorPress" width={`${line.percent}%`} />
              </YStack>
            </YStack>
          ))}
          {question?.type === 'multi_choice' && (
            <Text fontSize="$2" color="$colorPress">
              {t('shares_note')}
            </Text>
          )}
        </YStack>
      )}
      {poll.view === 'ended' && (
        <Text fontSize="$4" color="$color">
          {t('ended_undecided')}
        </Text>
      )}
      {decision !== null && (
        <YStack gap="$2" borderWidth={1} borderColor="$borderColor" rounded="$4" p="$4">
          <Text fontSize="$5" fontWeight="600" color="$color" accessibilityRole="header">
            {t(decision.headingKey)}
          </Text>
          {decision.lines.map((line) => (
            <Text key={line} fontSize="$4" color="$color">
              {line}
            </Text>
          ))}
          {decision.reason !== null && (
            <>
              <Text fontSize="$3" color="$colorPress">
                {t('reason_heading')}
              </Text>
              <Text fontSize="$4" color="$color">
                {decision.reason}
              </Text>
            </>
          )}
        </YStack>
      )}
    </YStack>
  )
}
