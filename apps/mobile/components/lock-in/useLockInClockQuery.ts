import type { QueryClient } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'

// Lock-in clock read hook (Story 3.7, Task 5). Fetches the server-authoritative lock-in status via the
// member-auth SDK (memberLockInStatus → GET /api/v1/member/lock-in-status). Mirrors the React Query
// shape of components/yogdaan-bahi/useYogdaanQuery.ts; the response is Zod-validated inside the SDK.
//
// The countdown is DAY-granular and calm — no per-second ticking. Re-fetch on screen focus is enough;
// React Query's default staleness + the home tab remount cover the "next alert cycle" cadence (AC3).

/** The lock-in status query's key — exported for the joining-fee screen's invalidation (Story 3.17 DL6 (a)). */
export const lockInStatusKey = ['member', 'lock-in-status'] as const

/**
 * Remove the lock-in status read (an account change; Story 3.17 code review R3, family 12). It is member data (the state,
 * the clause, the unlock date) persisted for 7 days and unscoped by account — on a shared phone the next member would open
 * Home on the previous member's lock-in line. Called from the four session paths in `lib/session-context.tsx`, beside
 * `clearIdentityCheckNoticeCache`; the persisted copy goes with the next whole-client save.
 */
export function clearLockInStatusCache(client: QueryClient): void {
  client.removeQueries({ queryKey: lockInStatusKey })
}

export function useLockInClockQuery() {
  return useQuery({
    queryKey: lockInStatusKey,
    queryFn: () => memberAuth.memberLockInStatus(),
  })
}
