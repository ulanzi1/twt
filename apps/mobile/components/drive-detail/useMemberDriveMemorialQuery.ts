import { useQuery } from '@tanstack/react-query'

import type { MemberDriveMemorialResponse } from '@twt/contracts'

import { memberAuth } from '../../lib/member-api'

// Story 11b.5c (MC7, `2026-12-19-617`) — the family memorial for ONE drive, read beside the drive detail. Its OWN route and its
// OWN query: a fault here costs the memorial section only, ⛔ never the drive screen (the detail's error states are its own).
//
// ⭐ CALLED at the top of `MemberDriveDetail`, beside the detail query, so both requests start together (a hook inside the
// memorial section would fire only AFTER the detail arrived). Loading, an error, a 404 and `familyMemorial: null` all render
// NOTHING — an absent memorial is ⛔ not distinguishable from a failed one, by design (MC7 (a)).
//
// ⭐ `gcTime: 0` AND `staleTime: 0` — the family's words are ⛔ never held in the persisted MMKV cache (`components/Provider.tsx`
// reads `gcTime === 0` as "never persist"; the client default `staleTime` is 1 h). Pinned by `memorial-source-pins.test.ts`.
// `retry: false` — a 404 is an answer, and each retry would decrypt up to three fields again.

export function useMemberDriveMemorialQuery(driveToken: string | undefined) {
  return useQuery<MemberDriveMemorialResponse>({
    queryKey: ['member', 'drive-memorial', driveToken ?? ''],
    queryFn: () => memberAuth.memberDriveMemorial(driveToken as string),
    enabled: typeof driveToken === 'string' && driveToken.length > 0,
    gcTime: 0,
    staleTime: 0,
    retry: false,
  })
}
