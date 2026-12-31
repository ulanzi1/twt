// Does this account have a statement page? — what Home asks (Story 7.25, AC1; DL1 A).
//
// The console's own read, ⛔ WITHOUT `with=accounts`: the answer has no account number, and only its yes or no is kept. In memory only (`gcTime: 0` keeps it out
// of the saved cache), under a key of its own: the page's answer has the numbers and is polled. The key begins as the page's does, so every change of account
// clears both (`clearNomineeConsoleCache`).
// Read again when Home comes to the front and when the app does (the home tab mounts once per process): the button is there from the drive's first day and goes
// once the drive is Verified, without a restart. A re-read that FAILS keeps the last answer: a missing button is the worse mistake.

import { useQuery } from '@tanstack/react-query'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import { memberAuth } from '../../lib/member-api'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { statementEntryKey } from './nominee-console-cache'

export function useStatementEntryQuery(): boolean {
  const { session } = useSession()
  const enabled = session !== null
  const { data, refetch } = useQuery({
    queryKey: statementEntryKey(session?.pariwarId, session?.memberId),
    queryFn: async () => (await withTimeout(memberAuth.memberNomineeConsoleEntry(), CALL_TIMEOUT_MS)).isNominee,
    enabled,
    gcTime: 0,
    staleTime: 0,
    retry: 1,
  })
  // ⛔ v5's `refetch` ignores `enabled`: a signed-out Home would ask.
  const reread = useCallback(() => {
    if (enabled) void refetch({ cancelRefetch: false })
  }, [enabled, refetch])
  useFocusEffect(reread)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reread()
    })
    return () => sub.remove()
  }, [reread])
  return enabled && data === true
}
