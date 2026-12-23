import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'

// Member-status read hook (Story 4.7, Task 6). Fetches the member's OWN redacted FR-12A validity payload
// via the member-auth SDK (memberValidity → GET /api/v1/member/validity). The self-call is redacted +
// NOT audited server-side (PRD FR-12A). Mirrors the React Query shape of useLifeEventsSummaryQuery; the
// response is Zod-validated inside the SDK. Key ['member','validity'] — exported for Story 3.19a (AC3 (c)): the joining-fee
// screen invalidates it after a payment, so the status screen shows the new paid-through date without a restart.
export const memberValidityKey = ['member', 'validity'] as const

export function useMemberValidityQuery() {
  return useQuery({
    queryKey: memberValidityKey,
    queryFn: () => memberAuth.memberValidity(),
  })
}
