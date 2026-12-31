import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'
import { CALL_TIMEOUT_MS, CallTimeoutError, withTimeout } from '../../lib/with-timeout'
import { nomineeConsoleKey } from './nominee-console-cache'

// Nominee Console read hook — Story 9.1 (Task 1). Fetches the server-authoritative console model via the
// member-auth SDK (memberNomineeConsole → GET /api/v1/member/nominee-console). The response is
// Zod-validated inside the SDK (the discriminated `{ isNominee }` union). Auto-persisted to MMKV by the
// app's PersistQueryClientProvider (lib/query-client.ts).
// ⛔ Without the family's accounts: their whole numbers are never written to the phone (`nominee-console-cache.ts`).
//
// ── Near-real-time refresh (the daily-delta posture, UX L1560/L1700) — polling, NOT a push socket ───────
// There is NO websocket/SSE in the stack (the 8.3 D6 posture), so a bounded `refetchInterval` +
// `refetchOnReconnect` is the refresh mechanism. `staleTime` is set to the interval so the poll actually
// re-fetches. The 15-day window makes a 60s cadence more than ample and grief-paced (never aggressive).
//
// ── The page asks afresh each time it opens (Story 7.25, AC2) ───────────────────────────────────────────
// `refetchOnMount: 'always'`, and bounded: the transport has no limit of its own. A read that ran out of time is not tried a second time by itself, or the
// loading line would stand for half a minute.
const NEAR_REAL_TIME_INTERVAL_MS = 60_000 // 60s — bounded; what is asked of the family surfaces on the next tick.

export function useNomineeConsoleQuery() {
  const { data, isError, isFetchedAfterMount, dataUpdatedAt, errorUpdatedAt, refetch } = useQuery({
    queryKey: nomineeConsoleKey,
    queryFn: () => withTimeout(memberAuth.memberNomineeConsole(), CALL_TIMEOUT_MS),
    refetchInterval: NEAR_REAL_TIME_INTERVAL_MS,
    refetchOnReconnect: true,
    refetchOnMount: 'always',
    staleTime: NEAR_REAL_TIME_INTERVAL_MS,
    retry: (count, err) => count < 1 && !(err instanceof CallTimeoutError),
  })
  return {
    data,
    answered: isFetchedAfterMount,
    // ⚠ Not `isError` alone: where there is no answer at all, TanStack takes the error back while the next read is on its way, and the line would flicker every minute.
    failed: isFetchedAfterMount && (isError || errorUpdatedAt > dataUpdatedAt),
    refetch,
  }
}
