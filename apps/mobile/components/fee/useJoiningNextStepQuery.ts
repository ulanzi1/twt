// The step the member stopped at while joining — Story 3.18 (DL2, DL3, DL6). `GET /member/joining/next-step`: `nextStep` (the
// first step not done, in the wizard's order) or `null` once the member has joined. Read by Home's "Finish joining" card;
// refreshed by `invalidateJoiningReads` when the member joins (DL6 (a)), removed on every account change (DL6 (b)).
// Review R1: re-read on Home focus and foreground, including while Home stays mounted below the wizard. Intermediate
// steps can change the answer without joining. Override the client's one-hour freshness so a hydrated answer is re-read too.

import { useCallback } from 'react'
import { AppState } from 'react-native'

import { useQuery } from '@tanstack/react-query'
import { useFocusEffect } from 'expo-router'

import { memberAuth } from '../../lib/member-api'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { joiningNextStepKey } from './joining-next-step-cache'

export function useJoiningNextStepQuery() {
  const query = useQuery({
    queryKey: joiningNextStepKey,
    queryFn: () => withTimeout(memberAuth.memberJoiningNextStep(), CALL_TIMEOUT_MS),
    staleTime: 0,
  })
  const { refetch } = query
  useFocusEffect(useCallback(() => {
    // Supersede a cached read started before the member completed more steps; its late answer must not restore an old
    // destination. TanStack joins an initial fetch with no data. Only a focused Home listens for foreground changes.
    const reread = () => { void refetch() }
    reread()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reread()
    })
    return () => sub.remove()
  }, [refetch]))
  return query
}
