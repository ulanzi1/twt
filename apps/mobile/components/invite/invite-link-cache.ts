// The member's own invite link — its query key and cache policy (Story 13.7, Task 5; AC6). The answer holds the member's FULL NAME and a
// link, so it lives in MEMORY only: `gcTime: 0` keeps it out of the 7-day MMKV cache (the provider's dehydrate filter —
// `PEER_REQUEST_DEHYDRATE_OPTIONS`) and drops it when the last screen showing it closes. Keyed per account and cleared at the FOUR
// account-change sites (`lib/session-context.tsx`). A file of its own (⛔ inside the hook's file) so the session module imports no hook.

import type { QueryClient } from '@tanstack/react-query'

export const inviteLinkKey = (pariwarId: string | undefined, memberId: string | undefined) => ['invite-link', 'v1', pariwarId, memberId] as const

/**
 * ⛔ persisted; asked for once per opening of a screen (⛔ re-read while it is open — the link never changes). `staleTime: Infinity` alone
 * does ⛔ keep a FAILED ask from being repeated (a query with ⛔ data is always stale), so the three re-read triggers are switched off by name
 * (review round 2, CR2-P2).
 */
export const INVITE_LINK_CACHE_OPTIONS = {
  gcTime: 0,
  staleTime: Infinity,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retryOnMount: false,
  meta: { persist: false },
} as const

/** Remove every invite-link query (an account change). */
export function clearInviteLinkCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['invite-link'] })
}
