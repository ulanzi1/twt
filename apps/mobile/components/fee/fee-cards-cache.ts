// May Home show the three fee cards? — the gate's query key and cache policy (Story 3.19b, AC3 / AC7; Decision `2026-12-23-620`,
// `-621` DL3 A).
//
// The key sits deliberately OUTSIDE every `['member', …]` prefix: a payment's invalidation (`invalidateJoiningReads`, the renewal
// confirm) must never touch the gate. `gcTime: 0` keeps the gate out of the 7-day MMKV cache (the provider's dehydrate filter —
// `PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateQuery` — leaves a `gcTime: 0` query out): a cold start must never show a fee card on
// a `true` from before a death report was filed. `meta.persist` is read only for MUTATIONS there; it is kept for parity with
// `HOME_SECTIONS_CACHE_OPTIONS`. Cleared with the other member caches at the FOUR account-change sites (`lib/session-context.tsx`).
// A file of its own (⛔ inside the hook's file) so the session module imports no hook.

import type { QueryClient } from '@tanstack/react-query'

export const feeCardsKey = (pariwarId: string | undefined, memberId: string | undefined) =>
  ['fee-cards', 'v1', pariwarId, memberId] as const

/** ⛔ persisted, read afresh at each mount. */
export const FEE_CARDS_CACHE_OPTIONS = { gcTime: 0, staleTime: 0, meta: { persist: false } } as const

/** Remove every fee-cards query (an account change). */
export function clearFeeCardsCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['fee-cards'] })
}
