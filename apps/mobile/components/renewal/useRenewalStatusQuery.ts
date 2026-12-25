import type { QueryClient } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'

// Renewal-status read hook (Story 3.8, Task 6). Fetches the server-authoritative FR-12A renewal status
// via the member-auth SDK (vyawasthaShulkRenewalStatus → GET /api/v1/member/vyawastha-shulk/
// renewal-status). Mirrors the React Query shape of components/lock-in/useLockInClockQuery.ts; the
// response is Zod-validated inside the SDK.
//
// Day-granular + calm — no per-second ticking. ⚠ The mobile client sets `refetchOnWindowFocus: false` and
// `refetchOnReconnect: false` (`lib/query-client.ts`), so TanStack itself ⛔ refetches this read on screen focus or reconnect: it
// refetches when stale (1 h) on a remount, or when a payment screen invalidates it (`(renewal)/payment.tsx`; Story 3.19a —
// `invalidateJoiningReads` after a joining-fee payment). ⭐ Story 3.17a — HOME re-reads it on focus and on return to the foreground
// (`fee/useFeeHomeCards.ts`).

export const renewalStatusKey = ['member', 'renewal-status'] as const

/**
 * Remove the renewal-status read (an account change; Story 3.19a AC4). Since 3.19a it decides a Home card for a paid member
 * while the fee is optional, and the app persists it for 7 days, unscoped by account — so on a shared phone the next member
 * would otherwise open Home on the previous member's "Membership fee" card. Called from the four session paths in
 * `lib/session-context.tsx`, after `clearLockInStatusCache`; the persisted copy goes with the next whole-client save.
 */
export function clearRenewalStatusCache(client: QueryClient): void {
  client.removeQueries({ queryKey: renewalStatusKey })
}

/** `refetchOnMount: 'always'` — Story 3.17a: for the joining-fee screen, which picks its intro from it (`useVyawasthaShulkStatusQuery`'s option). */
export function useRenewalStatusQuery(options?: { refetchOnMount?: 'always' }) {
  return useQuery({
    queryKey: renewalStatusKey,
    // ⭐ 3.17a code review round 2 (CR2-P2) — bounded: Home's re-reads JOIN a read in flight (`cancelRefetch: false`), and the transport has ⛔
    // timeout, so one request that never settled would be joined for ever.
    queryFn: () => withTimeout(memberAuth.vyawasthaShulkRenewalStatus(), CALL_TIMEOUT_MS),
    ...(options?.refetchOnMount ? { refetchOnMount: options.refetchOnMount } : {}),
  })
}
