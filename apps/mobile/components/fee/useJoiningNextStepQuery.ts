// The step the member stopped at while joining — Story 3.18 (DL2, DL3, DL6). `GET /member/joining/next-step`: `nextStep` (the
// first step not done, in the wizard's order) or `null` once the member has joined. Read by Home's "Finish joining" card;
// refreshed by `invalidateJoiningReads` when the member joins (DL6 (a)), removed on every account change (DL6 (b)).

import type { QueryClient } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'

export const joiningNextStepKey = ['member', 'joining-next-step'] as const

/**
 * Remove the next-step read (an account change; DL6 (b)). It is member data and the app persists queries for 7 days, unscoped
 * by account — a field worker helping two people on one phone must never show the second the first's step. Called from the
 * four session paths in `lib/session-context.tsx`, beside `clearVyawasthaShulkStatusCache`.
 */
export function clearJoiningNextStepCache(client: QueryClient): void {
  client.removeQueries({ queryKey: joiningNextStepKey })
}

export function useJoiningNextStepQuery() {
  return useQuery({
    queryKey: joiningNextStepKey,
    queryFn: () => memberAuth.memberJoiningNextStep(),
  })
}
