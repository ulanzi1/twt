// Is there a partner-offers section on the home? — the gate's query key and cache policy (Story 12.4, Task 3; `2026-12-02-542` QE5).
//
// The key sits deliberately OUTSIDE the `['offers']` prefix: `clearOffersCache` must never remove the gate it is reacting to. `gcTime: 0`
// keeps the gate out of the 7-day MMKV cache (the provider's dehydrate filter leaves a `gcTime: 0` query out): a cold start must never
// mount the shelf on a `true` from before a freeze. Cleared with the other member caches at the FOUR account-change sites
// (`lib/session-context.tsx`). A file of its own (⛔ inside the hook's file) so the session module imports no hook.

import type { QueryClient } from '@tanstack/react-query'

export const homeSectionsKey = (pariwarId: string | undefined, memberId: string | undefined) =>
  ['home-sections', 'v1', pariwarId, memberId] as const

/** ⛔ persisted, read afresh at each mount. */
export const HOME_SECTIONS_CACHE_OPTIONS = { gcTime: 0, staleTime: 0, meta: { persist: false } } as const

/** Remove every home-sections query (an account change). */
export function clearHomeSectionsCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['home-sections'] })
}
