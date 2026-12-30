// The member's polls: query keys and cache policy — Story 7.22.
//
// ⛔ NEVER ON THE PHONE'S DISK (`gcTime: 0`: the provider's dehydrate filter leaves such a query out of the 7-day MMKV cache) and read afresh at each mount
// (`staleTime: 0`; the app's default is an hour). A poll that was STOPPED must leave the app, and a result and a decision must not be an hour old.
//
// ⭐ KEYED BY THE MEMBER, and dropped at the four account-change sites (`lib/session-context.tsx`): phones are shared. Under a key that names the Pariwar only, the
// next member saw what the last one may see: "You have voted", and the numbers that nobody sees before voting (AC 6).
//
// A file of its own (⛔ inside the hooks' file) so the session module imports no hook.

import type { QueryClient } from '@tanstack/react-query'

export const pollsListKey = (pariwarId: string | undefined, memberId: string | undefined) => ['polls', 'v2', pariwarId, memberId, 'list'] as const
export const pollKey = (pariwarId: string | undefined, memberId: string | undefined, surveyId: string) =>
  ['polls', 'v2', pariwarId, memberId, 'one', surveyId] as const

export const POLLS_CACHE_OPTIONS = { gcTime: 0, staleTime: 0 } as const

/** Remove every poll query (an account change), also what an older app version stored under the Pariwar alone. */
export function clearPollsCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['polls'] })
}
