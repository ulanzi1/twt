// Is today's SMS cap met on this phone, for this account? (Story 13.7, Task 5; AC4; QE6 A.) The day turns over at 00:00 IST, also while the
// screen is open: re-read when the screen gains focus, when the app returns to the foreground, and by the caller on a press
// (`reread` returns the fresh answer) — and, WHILE the cap is met and there is ⛔ button to press, by ONE timer to the next IST midnight.

import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { useFocusEffect } from 'expo-router'

import { isInviteSmsCapMet } from '../../lib/invite-sms-cap'
import { msUntilNextIstMidnight } from '../../lib/ist-day'

export function useInviteSmsCap(accountId: string | undefined): { readonly met: boolean; readonly reread: () => boolean } {
  const read = useCallback(() => accountId !== undefined && isInviteSmsCapMet(accountId, new Date()), [accountId])
  const [met, setMet] = useState(read)
  // Counts the midnight timer's wake-ups, so one that fires a moment EARLY (the cap still reads as met) sets the next.
  const [wakes, setWakes] = useState(0)
  const reread = useCallback(() => {
    const now = read()
    setMet(now)
    return now
  }, [read])

  useFocusEffect(
    useCallback(() => {
      reread()
    }, [reread]),
  )
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reread()
    })
    return () => sub.remove()
  }, [reread])
  useEffect(() => {
    if (!met) return
    const timer = setTimeout(() => {
      reread()
      setWakes((n) => n + 1)
    }, msUntilNextIstMidnight(new Date()))
    return () => clearTimeout(timer)
  }, [met, wakes, reread])

  return { met, reread }
}
