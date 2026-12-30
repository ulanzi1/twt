// How a render test waits for the screen (Story 13.10; `2026-12-30-733`).
//
// ⛔ A wait that ends on a clock, or on the request. Four files slept 20 or 25 ms and then looked. The fifth (`field-worker-people`) also waited for requests to
// end, but all inside one `act`, so it ⛔ waited for the screen. On a loaded runner the wait ended before the screen's steps had run, and a different set of
// tests failed each time ("Unable to find an element…"). Shown by stalling the event loop for longer than the sleep: 158 of their 261 tests failed.
// ⭐ This waits for the WORK: turns of the event loop, each in its own `act` (so that React renders and runs its effects between them), until several turns
// in a row find no request in flight. A slow machine makes it slower: hence the longer time limit below, for a leg that holds a request pending takes every one
// of its turns, and on a starved runner that passes vitest's 5 seconds.

import type { QueryClient } from '@tanstack/react-query'
import { act } from '@testing-library/react'
import { vi } from 'vitest'

/** Set on import, so it holds for every file that uses `settle` and for no other. */
vi.setConfig({ testTimeout: 30_000 })

/** Turns in a row with nothing in flight before the screen counts as settled. */
const QUIET_TURNS = 5
/** A request that a test holds pending on purpose never ends: stop looking for quiet. */
const MAX_TURNS = 60

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** `client` is read on every turn, for a test may replace it. With none, the wait is the few turns alone: for a leg that holds its request pending. */
export function settleWith(client: () => QueryClient | undefined) {
  return async (ms = 20): Promise<void> => {
    await act(() => sleep(ms))
    for (let turn = 0, quiet = 0; turn < MAX_TURNS && quiet < QUIET_TURNS; turn += 1) {
      await act(() => sleep(0))
      const qc = client()
      quiet = qc !== undefined && qc.isFetching() + qc.isMutating() > 0 ? 0 : quiet + 1
    }
  }
}
