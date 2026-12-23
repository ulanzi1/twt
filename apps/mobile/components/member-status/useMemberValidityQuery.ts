import type { QueryClient } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'

// Member-status read hook (Story 4.7, Task 6). Fetches the member's OWN redacted FR-12A validity payload
// via the member-auth SDK (memberValidity → GET /api/v1/member/validity). The self-call is redacted +
// NOT audited server-side (PRD FR-12A). Mirrors the React Query shape of useLifeEventsSummaryQuery; the
// response is Zod-validated inside the SDK. Key ['member','validity'] — exported for Story 3.19a (AC3 (c)): the joining-fee
// screen invalidates it after a payment, so the status screen shows the new paid-through date without a restart.
export const memberValidityKey = ['member', 'validity'] as const

/**
 * Remove the validity read (an account change; Story 3.19a, `deferred-work.md` `3.19a-D1` — BigDev: "fix 3.19a-D1 on this branch").
 * It is the member's OWN status (headline, paid-through date, sections) and the app persists it for 7 days, unscoped by account —
 * so on a shared phone the next member opened the status screen on the previous member's status (SEEN on the emulator, 2026-12-23).
 * Called from the four session paths in `lib/session-context.tsx`, after `clearRenewalStatusCache`; the persisted copy goes with the
 * next whole-client save.
 */
export function clearMemberValidityCache(client: QueryClient): void {
  client.removeQueries({ queryKey: memberValidityKey })
}

export function useMemberValidityQuery() {
  return useQuery({
    queryKey: memberValidityKey,
    queryFn: () => memberAuth.memberValidity(),
  })
}
