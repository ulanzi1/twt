// Story 6.40 (DL4; N6) — the family's appeal-status read: its query key and its account-change clear, kept free of the hook's
// native dependencies (the `joining-next-step-cache.ts` / `offers-cache.ts` precedent) so `lib/session-context.tsx` imports ⛔
// `lib/claim-api`.
import type { QueryClient } from '@tanstack/react-query'

export const memberAppealStatusKey = (
  pariwarId: string | undefined,
  memberId: string | undefined,
  claimCaseId: string | undefined,
) => ['member-appeal-status', 'v1', pariwarId, memberId, claimCaseId] as const

/** ⛔ persisted: the provider's dehydrate filter skips a `gcTime: 0` query (the CR-11b.2a-COMBINED-W3 marker). */
export const MEMBER_APPEAL_STATUS_CACHE_OPTIONS = { gcTime: 0, staleTime: 0 } as const

/** Remove every appeal-status read (an account change — all four paths of `session-context`). */
export function clearMemberAppealStatusCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['member-appeal-status'] })
}
