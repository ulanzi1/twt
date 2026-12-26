// The Home prompts, RE-READ while the screen is in front (Story 13.7a, BD5; `2026-12-26-653` and its dated line) — Home's card container and
// the invite screen, through this ONE hook.
//
// Why: the app wires ⛔ `focusManager` and turns TanStack's own re-reads off (`lib/query-client.ts`), so an answer read when Home mounted would
// stand until the app is restarted. A member the Trust has removed would keep the invite, and one it took back would ⛔ get it again.
//   · read on mount (the plain query), when the screen gains focus and when the app returns to the front with the screen focused. The
//     foreground listener lives INSIDE the focus effect (the `useJoiningNextStepQuery` shape): after a fresh sign-in two Homes can be mounted,
//     and Home stays mounted under the invite screen — only the one in front asks;
//   · a second call JOINS a read already running (`cancelRefetch: false`);
//   · ⛔ a call before the session has loaded: `refetch` ignores `enabled`, so the guard is here;
//   · `paused` — the caller starts ⛔ re-read while it is true (Home: the workplace question's answer is in flight; that answer re-reads the
//     prompts itself when it settles, so nothing is lost). ⚠ A read ALREADY running when it turns true is ⛔ stopped (accepted, Task 3.2);
//   · a failed re-read keeps the last answer (TanStack's `data`) — callers decide on `data`, ⛔ `status`.
// ⚠ Its own file: `useKnownPeopleQueries.ts` is loaded for real by suites that mock neither `expo-router` nor `react-native`.

import { useCallback, useRef } from 'react'
import { AppState } from 'react-native'

import { useQuery } from '@tanstack/react-query'
import { useFocusEffect } from 'expo-router'

import { useKnownPeoplePromptsOptions } from './useKnownPeopleQueries'

export function useHomePromptsQuery(paused = false) {
  const options = useKnownPeoplePromptsOptions()
  const query = useQuery(options)
  const { refetch } = query
  const ready = options.enabled
  // Read inside a late callback — ⛔ a dependency of the effect: a pause that ENDS must ⛔ by itself start a read.
  const latestPaused = useRef(paused)
  latestPaused.current = paused
  useFocusEffect(
    useCallback(() => {
      const reread = () => {
        if (ready && !latestPaused.current) void refetch({ cancelRefetch: false })
      }
      reread()
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') reread()
      })
      return () => sub.remove()
    }, [ready, refetch]),
  )
  return query
}
