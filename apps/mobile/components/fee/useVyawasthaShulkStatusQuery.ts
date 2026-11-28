// The member's joining-fee status — Story 3.17 (DL6). `GET /member/vyawastha-shulk/status`: `paid` (a payment exists),
// `lockInEntered`, `outstanding`, and `feeOptional` (the fee is optional in the member's Pariwar — the default). Read by
// the home cards and the lock-in widget; invalidated by the joining-fee screen after a payment.

import { useQuery } from '@tanstack/react-query'

import { memberAuth } from '../../lib/member-api'

export const vyawasthaShulkStatusKey = ['member', 'vyawastha-shulk-status'] as const

export function useVyawasthaShulkStatusQuery() {
  return useQuery({
    queryKey: vyawasthaShulkStatusKey,
    queryFn: () => memberAuth.vyawasthaShulkStatus(),
  })
}
