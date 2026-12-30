// The Panchayat-tab entry point into the polls surface — Story 10.15 (Task 9; AC6).
//
// ⛔ A 4th bottom tab was NOT added: the tab bar is at three and the UX spec does not add one. Polls
// enter from the Panchayat noticeboard, which is where a member already goes for "what the Pariwar is
// saying" — and the entry is an ADDITION to that noticeboard, never a restructuring of it.
//
// ⚠ RENDERS NOTHING when there is nothing to answer. A permanently visible "0 polls" row would be
// noise on a screen whose whole design is a quiet noticeboard, and it would train members to ignore
// the one place a real question appears.
//
// The number is how many OPEN polls this member has not voted in, and there is none when there are none (Story 7.22). It used to fall back to the total, which
// would now only grow: ended, decided and stopped polls stay in the list.

import { useRouter } from 'expo-router'
import { Button, Text, XStack, YStack } from 'tamagui'

import { usePollT } from '../../lib/poll-i18n'
import { pollsToVote } from './copy'
import { flattenPolls, usePollsQuery } from './usePollQueries'

export function PollsEntry(): React.ReactElement | null {
  const t = usePollT()
  const router = useRouter()
  const { data } = usePollsQuery()

  const polls = flattenPolls(data)
  // Nothing to answer and nothing answered → render nothing at all (see the header). ⚠ A fetch
  // ERROR also lands here (this hook's `isError`/`isLoading` are intentionally not read) — see the
  // Review Findings deferral: a teaser widget staying quiet on a TRANSIENT failure (which
  // React Query's default retry self-heals) is the lesser evil against cluttering a "quiet
  // noticeboard" with a retry affordance; a genuinely PERSISTENT failure hiding the entry point
  // indefinitely is a real but separately-scoped product question, not patched here.
  if (polls.length === 0) return null

  // ⚠ The open ones come first, so the first page has them.
  const toVote = pollsToVote(polls)

  return (
    <Button
      unstyled
      onPress={() => router.push('/(polls)')}
      accessibilityRole="button"
      accessibilityLabel={toVote === null ? t('title') : `${t('title')}: ${String(toVote)}`}
      px={16}
      py={12}
    >
      <YStack gap={4} width="100%">
        <XStack items="center" justify="space-between">
          <Text fontFamily="$body" fontSize="$4" fontWeight="500" color="$color">
            {t('title')}
          </Text>
          {toVote !== null && (
            <Text fontFamily="$tabular" fontSize="$3" color="$colorPress">
              {toVote}
            </Text>
          )}
        </XStack>
        {/* ⭐ LBD-1 reaches the member here too, at the first place they see polls exist. */}
        <Text fontFamily="$body" fontSize="$2" color="$colorPress">
          {t('advisory_notice')}
        </Text>
      </YStack>
    </Button>
  )
}
