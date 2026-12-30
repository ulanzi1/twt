// Poll member query hooks — Story 10.15 (Task 9).
//
// TanStack Query hooks over the member-survey SDK (lib/poll-api). Who is asking comes from the session: the Pariwar is in the path, the MEMBER in the cache key
// (`polls-cache.ts`). A vote reads the list again, which is what flips what it says about that poll.

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { ApiError } from '@twt/api-client'
import type { MemberSurveyListItem, MemberSurveyListResponse, SurveyAnswer } from '@twt/contracts'

import { pollApi } from '../../lib/poll-api'
import { useSession } from '../../lib/session-context'
import { POLLS_CACHE_OPTIONS, pollKey, pollsListKey } from './polls-cache'

/** The signed-in member, or nothing yet while the session loads. */
function useWho(): { pariwarId: string | undefined; memberId: string | undefined } {
  const { session } = useSession()
  return { pariwarId: session?.pariwarId, memberId: session?.memberId }
}

/** The member's polls, page by page: open ones first, then the newest. `index.tsx` asks for the next page from the list's `onEndReached`. */
export function usePollsQuery() {
  const { pariwarId, memberId } = useWho()
  return useInfiniteQuery({
    ...POLLS_CACHE_OPTIONS,
    queryKey: pollsListKey(pariwarId, memberId),
    queryFn: ({ pageParam }) => pollApi.list(pariwarId as string, { offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.next_offset ?? undefined,
    enabled: !!pariwarId,
  })
}

/** Flattens every loaded page into one list, in fetch order — the shape every screen consumes. */
export function flattenPolls(data: { pages: MemberSurveyListResponse[] } | undefined): MemberSurveyListItem[] {
  return data?.pages.flatMap((page) => page.items) ?? []
}

/** How often a failed read is tried again by itself. ⛔ Not at all when the answer was a 404: the poll is not there for this member. */
const retryPoll = (failures: number, error: unknown): boolean => !(error instanceof ApiError && error.status === 404) && failures < 2

/** One poll, from its own route (Story 7.22): a link or a notice can lead to a poll that is on no loaded page of the list. */
export function usePollQuery(surveyId: string) {
  const { pariwarId, memberId } = useWho()
  const qc = useQueryClient()
  const poll = useQuery({
    ...POLLS_CACHE_OPTIONS,
    queryKey: pollKey(pariwarId, memberId, surveyId),
    queryFn: () => pollApi.get(pariwarId as string, surveyId),
    enabled: !!pariwarId,
    retry: retryPoll,
  })
  // ⚠ The list and the Panchayat number stay mounted under this screen and do not read again by themselves. What the poll says of itself (voted,
  // ended, decided, stopped, gone) may be news to them: a stopped poll would keep its words in the list.
  const seen = poll.error instanceof ApiError && poll.error.status === 404 ? 'gone' : poll.data?.view
  useEffect(() => {
    if (seen !== undefined) void qc.invalidateQueries({ queryKey: pollsListKey(pariwarId, memberId) })
  }, [seen, qc, pariwarId, memberId])
  return poll
}

/**
 * Submit the member's response.
 *
 * ⚠ `idempotencyKey` is supplied by the CALLER and must be generated ONCE per screen mount, not per
 * tap (`newIdempotencyKey` in ./copy.ts). Reusing it across retries replays the original 201
 * (with other ticks: M18).
 * ⚠ The screen loads the poll again after a vote, and after a refusal that says it is old: the
 * RESULT is on the poll, ⛔ not in the answer to the vote.
 */
export function useSubmitPollResponse() {
  const { pariwarId, memberId } = useWho()
  const qc = useQueryClient()
  return useMutation({
    // ⚠ A vote sent without a connection fails and says so. The default holds it silently, under "Sending…", until the connection returns.
    networkMode: 'always',
    // ⛔ What was ticked is not kept after the press: the default holds it for minutes, past a sign-out on a shared phone.
    gcTime: 0,
    mutationFn: (args: {
      surveyId: string
      answers: SurveyAnswer[]
      turnstileToken: string
      idempotencyKey: string
    }) =>
      pollApi.submitResponse(
        pariwarId as string,
        args.surveyId,
        args.answers,
        args.turnstileToken,
        args.idempotencyKey,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pollsListKey(pariwarId, memberId) })
    },
  })
}
