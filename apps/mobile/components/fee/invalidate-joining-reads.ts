// The "I just joined" refresh — Story 3.17 code review R6 (and R12's sibling). Marks Home's fee-status and lock-in-status
// reads stale — which REFETCHES the ones Home has mounted — and waits for those refetches for a BOUNDED time, so the member
// is not held on a disabled spinner by a slow link AFTER the server has already recorded the join.
//
// ⭐ The order is the 2026-11-28 device-pass fix, kept: the invalidations START before the caller navigates (Home must not
// show "Finish joining" or "Pay the fee" after the member joined). What changed is only the WAIT: it ends at the first of
// (the refetches settled, `JOINING_READS_WAIT_MS`). It never throws — a failed refetch, a throwing invalidate or a timeout all
// end in the caller navigating; whatever has not landed by then lands on Home itself (the invalidation already marked the
// reads stale, and TanStack refetches an active observer on its own).

import type { QueryClient } from '@tanstack/react-query'

import { lockInStatusKey } from '../lock-in/useLockInClockQuery'
import { vyawasthaShulkStatusKey } from './useVyawasthaShulkStatusQuery'

/** The longest the member waits for Home's two reads to refetch before going home anyway. */
export const JOINING_READS_WAIT_MS = 2000

export async function invalidateJoiningReads(client: QueryClient, waitMs: number = JOINING_READS_WAIT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    // Both calls START here, synchronously, before the first await.
    const refetched = Promise.all([
      client.invalidateQueries({ queryKey: vyawasthaShulkStatusKey }),
      client.invalidateQueries({ queryKey: lockInStatusKey }),
    ])
    const deadline = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, waitMs)
    })
    await Promise.race([refetched, deadline])
  } catch {
    // Never throws: the join is recorded; the refresh is best-effort.
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}
