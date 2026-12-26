// @vitest-environment jsdom
// Story 13.7a (AC3, AC5; `2026-12-26-653` BD5) — `useHomePromptsQuery` and `useKnownPeoplePromptsAnswer`, EXECUTED against a REAL
// `QueryClient` with the app's own query defaults; the transport, the session, the router's focus effect and `AppState` are stubbed.
//   · one read on mount; one more on each focus and each return to the front; ⛔ one from a blurred screen; a second call JOINS a running read;
//   · ⛔ a read while `paused` (and ⛔ one merely because the pause ended); ⛔ a read before the session has loaded;
//   · a failed re-read keeps the last answer;
//   · the watcher asks for nothing, and leaves the answer out of the phone's disk cache.
// ⚠ The foreground listener lives INSIDE the focus effect, so this harness ENDS an effect before it starts it again (blur, then focus) — a
//   focus that ran over a live effect would leave a stale listener behind and count its reads.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import type { KnownPeoplePromptsResponse } from '@twt/contracts'

const mock = vi.hoisted(() => {
  const effects = new Set<{ focus: () => void; blur: () => void }>()
  const state = { focused: true }
  const blur = () => { state.focused = false; for (const e of [...effects]) e.blur() }
  return {
    state,
    session: { pariwarId: 'p', memberId: 'm' } as { pariwarId: string; memberId: string } | null,
    isLoading: false,
    prompts: vi.fn(),
    effects,
    blur,
    focus: () => { blur(); state.focused = true; for (const e of [...effects]) e.focus() },
    foreground: new Set<(state: string) => void>(),
  }
})

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/known-people-api', () => ({ knownPeopleApi: { prompts: mock.prompts } }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: mock.isLoading }) }))
vi.mock('expo-router', async () => {
  const { useEffect } = await import('react')
  return {
    useFocusEffect: (effect: () => void | (() => void)) => {
      useEffect(() => {
        let dispose = mock.state.focused ? effect() : undefined // expo-router: a CHANGED effect runs only while focused
        const entry = { blur: () => { dispose?.(); dispose = undefined }, focus: () => { dispose = effect() } }
        mock.effects.add(entry)
        return () => { mock.effects.delete(entry); dispose?.() }
      }, [effect])
    },
  }
})
vi.mock('react-native', () => ({
  AppState: {
    addEventListener: (_event: string, handler: (state: string) => void) => {
      mock.foreground.add(handler)
      return { remove: () => { mock.foreground.delete(handler) } }
    },
  },
}))

import { knownPeoplePromptsKey } from '../../components/known-people/known-people-cache'
import { useHomePromptsQuery } from '../../components/known-people/useHomePromptsQuery'
import { useKnownPeoplePromptsAnswer } from '../../components/known-people/useKnownPeopleQueries'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'
import { queryClient as productionClient } from '../../lib/query-client'

const MAY: KnownPeoplePromptsResponse = {
  noWorkplace: false, hasWorkplace: true, suggestedWorkplace: null, transferReview: false, replaceNeeded: false, canNamePeople: false, canInvite: true, campaign: null,
}
const MAY_NOT = { ...MAY, canInvite: false }
const KEY = knownPeoplePromptsKey('p', 'm')

let client: QueryClient
const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children)
/** What a screen reads WHILE it renders — TanStack re-renders a caller only for the fields it read. */
const read = <T,>(q: { data: T; isError: boolean }) => ({ data: q.data, isError: q.isError })
const home = (paused?: boolean) => renderHook((props: { paused?: boolean }) => read(useHomePromptsQuery(props.paused)), { wrapper, initialProps: { paused } })
const foreground = (state = 'active') => act(async () => { for (const l of [...mock.foreground]) l(state) })
const focus = () => act(async () => mock.focus())
const blur = () => act(async () => mock.blur())
/** A read held open; the returned function answers it. */
function hold(): (v: KnownPeoplePromptsResponse) => Promise<void> {
  let answer!: (v: KnownPeoplePromptsResponse) => void
  mock.prompts.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)))
  return (v) => act(async () => answer(v))
}
const settled = (n: number) => waitFor(() => {
  expect(mock.prompts).toHaveBeenCalledTimes(n)
  expect(client.getQueryState(KEY)?.fetchStatus).toBe('idle')
})

beforeEach(() => {
  client = new QueryClient({ defaultOptions: productionClient.getDefaultOptions() })
  mock.session = { pariwarId: 'p', memberId: 'm' }
  mock.isLoading = false
  mock.prompts.mockReset().mockResolvedValue(MAY)
  mock.effects.clear()
  mock.state.focused = true
  mock.foreground.clear()
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('the re-read (AC5)', () => {
  it('ONE read on mount; focus and foreground each read once more and bring the new answer', async () => {
    const { result } = home()
    await settled(1)
    expect(result.current.data?.canInvite).toBe(true)
    mock.prompts.mockResolvedValue(MAY_NOT)
    await focus()
    await settled(2)
    await waitFor(() => expect(result.current.data?.canInvite).toBe(false)) // a removal
    mock.prompts.mockResolvedValue(MAY)
    await foreground()
    await settled(3)
    await waitFor(() => expect(result.current.data?.canInvite).toBe(true)) // a restoration
    await foreground('background')
    expect(mock.prompts).toHaveBeenCalledTimes(3)
  })

  it('⛔ a read from the foreground while BLURRED; the listener ends with the focus, and with the screen', async () => {
    const { unmount } = home()
    await settled(1)
    expect(mock.foreground.size).toBe(1)
    await blur()
    expect(mock.foreground.size).toBe(0)
    await foreground()
    expect(mock.prompts).toHaveBeenCalledTimes(1)
    await focus()
    await settled(2)
    expect(mock.foreground.size).toBe(1)
    unmount()
    expect(mock.foreground.size).toBe(0)
  })

  it('a second call JOINS a read already running; the held answer stays meanwhile', async () => {
    const { result } = home()
    await settled(1)
    const answer = hold()
    await focus()
    await foreground()
    await foreground()
    expect(mock.prompts).toHaveBeenCalledTimes(2)
    expect(client.getQueryState(KEY)?.fetchStatus).toBe('fetching')
    expect(result.current.data?.canInvite).toBe(true)
    await answer(MAY_NOT)
    await waitFor(() => expect(result.current.data?.canInvite).toBe(false))
    expect(mock.prompts).toHaveBeenCalledTimes(2)
  })

  it('a FAILED re-read keeps the last answer', async () => {
    const { result } = home()
    await settled(1)
    mock.prompts.mockRejectedValue(new ApiError(403, 'x', 'x')) // a 4xx: ⛔ retried
    await focus()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(mock.prompts).toHaveBeenCalledTimes(2)
    expect(result.current.data).toEqual(MAY)
  })
})

describe('when it does ⛔ ask', () => {
  it('`paused`: ⛔ a read on focus or foreground, ⛔ one because the pause ended; the next focus reads', async () => {
    const { rerender } = home(false)
    await settled(1)
    rerender({ paused: true })
    await focus()
    await foreground()
    expect(mock.prompts).toHaveBeenCalledTimes(1)
    rerender({ paused: false })
    await act(async () => undefined)
    expect(mock.prompts).toHaveBeenCalledTimes(1)
    await foreground()
    await settled(2)
  })

  it.each([
    ['still loading', () => { mock.isLoading = true }],
    ['⛔ session', () => { mock.session = null }],
  ])('%s: ⛔ a read on mount, focus or foreground; ONE once the session is there', async (_l, without) => {
    without()
    const { rerender } = home()
    await focus()
    await foreground()
    expect(mock.prompts).not.toHaveBeenCalled()
    mock.session = { pariwarId: 'p', memberId: 'm' }
    mock.isLoading = false
    rerender({})
    await settled(1)
  })
})

describe('the watcher (`useKnownPeoplePromptsAnswer`, AC3)', () => {
  it('asks for ⛔ nothing — on mount, on focus, on foreground', async () => {
    const { result } = renderHook(() => read(useKnownPeoplePromptsAnswer()), { wrapper })
    await focus()
    await foreground()
    expect(mock.prompts).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })

  it('follows what Home read, adds ⛔ request, and leaves the answer OUT of the phone\'s disk cache', async () => {
    expect(client.getDefaultOptions().queries?.gcTime).toBeGreaterThan(0) // the default it must override is really in force
    const { result } = renderHook(() => [read(useHomePromptsQuery()), read(useKnownPeoplePromptsAnswer())] as const, { wrapper })
    await settled(1)
    await waitFor(() => expect(result.current[1].data).toEqual(MAY))
    const query = client.getQueryCache().find({ queryKey: KEY })!
    expect(query.observers.map((o) => o.options.gcTime)).toEqual([0, 0])
    expect(query.gcTime).toBe(0)
    expect(query.state.status).toBe('success') // it WOULD be stored were it not for gcTime 0
    expect(dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS).queries).toEqual([])
    mock.prompts.mockResolvedValue(MAY_NOT)
    await focus()
    await waitFor(() => expect(result.current[1].data?.canInvite).toBe(false))
    expect(mock.prompts).toHaveBeenCalledTimes(2)
  })
})
