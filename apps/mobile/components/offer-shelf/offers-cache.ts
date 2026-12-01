// The member's partner offers — the query keys and cache policy (Story 12.3, Task 8; `2026-12-01-538` QE24).
//
// Keys are namespaced by (pariwarId, memberId) under ['offers', 'v1', …]. ⭐ `gcTime: 0` + `staleTime: 0` on every query and
// `meta: { persist: false }` on every mutation: the provider's dehydration filter treats them as "⛔ persist to MMKV" (the 6.36b
// precedent), so the shelf, the four details on the form, and the partner's page are never written to the phone. Cleared with the
// other member caches at the FOUR account-change sites (`lib/session-context.tsx`).

import type { QueryClient } from '@tanstack/react-query'

export const offersShelfKey = (pariwarId: string | undefined, memberId: string | undefined) => ['offers', 'v1', pariwarId, memberId, 'shelf'] as const

export const offerInterestsKey = (pariwarId: string | undefined, memberId: string | undefined) =>
  ['offers', 'v1', pariwarId, memberId, 'interests'] as const

export const offerInterestFormKey = (pariwarId: string | undefined, memberId: string | undefined, moduleId: string) =>
  ['offers', 'v1', pariwarId, memberId, 'form', moduleId] as const

export const OFFERS_CACHE_OPTIONS = { gcTime: 0, staleTime: 0, meta: { persist: false } } as const
export const OFFERS_MUTATION_OPTIONS = {
  mutationKey: ['offers'],
  gcTime: 0,
  networkMode: 'always',
  meta: { persist: false },
} as const

/** Remove every offers query and mutation (an account change). */
export function clearOffersCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['offers'] })
  for (const mutation of client.getMutationCache().getAll()) {
    if (mutation.options.mutationKey?.[0] === 'offers') client.getMutationCache().remove(mutation)
  }
}
