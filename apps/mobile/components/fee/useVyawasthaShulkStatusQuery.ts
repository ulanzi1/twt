// The member's joining-fee status — Story 3.17 (DL6). `GET /member/vyawastha-shulk/status`: `paid` (a payment exists),
// `lockInEntered`, `outstanding`, and `feeOptional` (the fee is optional in the member's Pariwar — the default). Read by
// the home cards and the lock-in widget; invalidated by the joining-fee screen after a payment.

import type { QueryClient } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'

export const vyawasthaShulkStatusKey = ['member', 'vyawastha-shulk-status'] as const

/**
 * Remove the fee-status read (an account change; Story 3.17 code review R3, family 12). It is member data and the app
 * persists it for 7 days, unscoped by account — so on a shared phone the next member would otherwise open Home on the
 * previous member's "you joined without paying" card. Called from the four session paths in `lib/session-context.tsx`, beside
 * `clearIdentityCheckNoticeCache`; the persisted copy goes with the next whole-client save.
 */
export function clearVyawasthaShulkStatusCache(client: QueryClient): void {
  client.removeQueries({ queryKey: vyawasthaShulkStatusKey })
}

/**
 * `refetchOnMount: 'always'` (Story 3.14 review R2c-P1) — for a screen that DECIDES words from `paid` and must not act on a copy
 * up to `staleTime` (1 h) or the 7-day persisted cache old: the leaving screens. Pair it with `isFetchedAfterMount && !isFetching`.
 */
export function useVyawasthaShulkStatusQuery(options?: { refetchOnMount?: 'always' }) {
  return useQuery({
    queryKey: vyawasthaShulkStatusKey,
    // ⭐ 3.17a code review round 2 (CR2-P2) — bounded: Home's re-reads JOIN a read in flight (`cancelRefetch: false`), and the transport has ⛔
    // timeout, so one request that never settled would be joined for ever.
    queryFn: () => withTimeout(memberAuth.vyawasthaShulkStatus(), CALL_TIMEOUT_MS),
    ...(options?.refetchOnMount ? { refetchOnMount: options.refetchOnMount } : {}),
  })
}
