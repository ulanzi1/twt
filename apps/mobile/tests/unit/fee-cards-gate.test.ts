// @vitest-environment jsdom
// Story 3.19b (AC3, AC6, AC7; Decision `2026-12-23-620` option A; `-621` DL3 A) — the fee-cards gate, EXECUTED against a REAL
// `QueryClient` (the app's own default options) with the transport, the session, the read-timeout helper, the router's focus effect
// and `AppState` stubbed.
//   · `feeCardsShownFrom` — only a success carrying `feeCards: true` shows the cards (⛔ `data?.feeCards` alone — TR13);
//   · the hook: success `true` / `false`; `true` then `false` (a claim filed) ⇒ hidden; `false` then `true` (the finding) ⇒ shown;
//     `true` then a failed re-read ⇒ hidden; a re-read IN FLIGHT after a fresh `true` keeps `true` until it settles (chosen — "Show;
//     name it");
//   · retry: ONE on a 5xx while nothing is shown; ⛔ on a 4xx; ⛔ on a read timeout; ⛔ while `true` is held;
//   · re-read on focus and on `AppState` 'active'; ⛔ a read without both session ids;
//   · never persisted: the app's dehydrate filter leaves the gate out (`gcTime: 0`); `clearFeeCardsCache` removes only `['fee-cards']`.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'

type HomeCards = { feeCards: boolean }

const mock = vi.hoisted(() => {
  const effects = new Set<{ focus: () => void; blur: () => void }>()
  return {
    session: { pariwarId: 'p-3-19b', memberId: 'm-3-19b' } as { pariwarId?: string; memberId?: string } | null,
    homeCards: vi.fn<() => Promise<HomeCards>>(),
    timeout: false,
    timeoutCalls: 0,
    effects,
    focus: () => { for (const e of [...effects]) e.focus() },
    blur: () => { for (const e of [...effects]) e.blur() },
    foreground: new Set<(state: string) => void>(),
  }
})

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/member-api', () => ({ memberAuth: { vyawasthaShulkHomeCards: () => mock.homeCards() } }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('../../components/known-people/useKnownPeopleQueries', () => {
  class KnownPeopleReadTimeout extends Error {}
  return {
    KnownPeopleReadTimeout,
    // A passthrough — or, with `mock.timeout`, the timeout the real helper rejects with; each rejected attempt is COUNTED (a rejected
    // attempt never reaches the transport, so this is how a leg sees whether a timeout was retried).
    withReadTimeout: <T,>(signal: AbortSignal | undefined, read: (s: AbortSignal) => Promise<T>) => {
      if (!mock.timeout) return read(signal ?? new AbortController().signal)
      mock.timeoutCalls += 1
      return Promise.reject(new KnownPeopleReadTimeout())
    },
  }
})
vi.mock('expo-router', async () => {
  const { useEffect } = await import('react')
  return {
    useFocusEffect: (effect: () => void | (() => void)) => {
      useEffect(() => {
        let dispose = effect()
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

import { clearFeeCardsCache, FEE_CARDS_CACHE_OPTIONS, feeCardsKey } from '../../components/fee/fee-cards-cache'
import { feeCardsShownFrom, useFeeCardsGate } from '../../components/fee/useFeeCardsGate'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'
import { queryClient as productionClient } from '../../lib/query-client'

const KEY = feeCardsKey('p-3-19b', 'm-3-19b')
const never = <T,>() => new Promise<T>(() => undefined)

let client: QueryClient
const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children)
const gate = () => renderHook(() => useFeeCardsGate(), { wrapper })
const foreground = () => act(() => { for (const l of mock.foreground) l('active') })

beforeEach(() => {
  // The app's real defaults (1 h staleTime, 7 d gcTime, focus / reconnect refetch off) — the gate must override them itself.
  client = new QueryClient({ defaultOptions: { queries: { ...productionClient.getDefaultOptions().queries, retry: false } } })
  mock.session = { pariwarId: 'p-3-19b', memberId: 'm-3-19b' }
  mock.homeCards.mockReset().mockResolvedValue({ feeCards: true })
  mock.timeout = false
  mock.timeoutCalls = 0
  mock.effects.clear()
  mock.foreground.clear()
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('`feeCardsShownFrom` — the latest outcome decides (DL3 A, TR13)', () => {
  it.each([
    ['success true', 'success', { feeCards: true }, true],
    ['success false', 'success', { feeCards: false }, false],
    ['pending (first read)', 'pending', undefined, false],
    ['error (no data)', 'error', undefined, false],
    ['error AFTER a success true (TanStack kept the data)', 'error', { feeCards: true }, false],
    ['success with no data', 'success', undefined, false],
  ] as const)('%s ⇒ %s', (_name, status, data, want) => {
    expect(feeCardsShownFrom({ status, data })).toBe(want)
  })
})

describe('the hook — what it shows', () => {
  it('success `true` ⇒ shown; success `false` ⇒ hidden', async () => {
    const a = gate()
    expect(a.result.current.feeCardsShown).toBe(false) // pending: hidden
    await waitFor(() => expect(a.result.current.feeCardsShown).toBe(true))
    a.unmount()
    client.clear()
    mock.homeCards.mockResolvedValue({ feeCards: false })
    const b = gate()
    await waitFor(() => expect(client.getQueryState(KEY)?.status).toBe('success'))
    expect(b.result.current.feeCardsShown).toBe(false)
  })

  it('success `true`, then success `false` on focus (a claim filed) ⇒ hidden', async () => {
    const { result } = gate()
    await waitFor(() => expect(result.current.feeCardsShown).toBe(true))
    mock.homeCards.mockResolvedValue({ feeCards: false })
    act(() => mock.focus())
    await waitFor(() => expect(result.current.feeCardsShown).toBe(false))
  })

  it('success `false`, then success `true` on foreground (the innocent finding) ⇒ shown', async () => {
    mock.homeCards.mockResolvedValue({ feeCards: false })
    const { result } = gate()
    await waitFor(() => expect(client.getQueryData(KEY)).toEqual({ feeCards: false }))
    mock.homeCards.mockResolvedValue({ feeCards: true })
    foreground()
    await waitFor(() => expect(result.current.feeCardsShown).toBe(true))
  })

  it('success `true`, then a FAILED re-read ⇒ hidden (no retry while `true` is held — the failure surfaces at once)', async () => {
    const { result } = gate()
    await waitFor(() => expect(result.current.feeCardsShown).toBe(true))
    mock.homeCards.mockRejectedValue(new ApiError(503, 'x', 'x'))
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryState(KEY)?.status).toBe('error'))
    expect(mock.homeCards).toHaveBeenCalledTimes(2) // the first read + ONE re-read, ⛔ a retry
    expect(client.getQueryData(KEY)).toEqual({ feeCards: true })
    expect(result.current.feeCardsShown).toBe(false)
  })

  it('success `true`, a re-read IN FLIGHT ⇒ stays `true` until it settles (chosen — "Show; name it")', async () => {
    const { result } = gate()
    await waitFor(() => expect(result.current.feeCardsShown).toBe(true))
    let answer!: (v: HomeCards) => void
    mock.homeCards.mockImplementation(() => new Promise<HomeCards>((resolve) => { answer = resolve }))
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryState(KEY)?.fetchStatus).toBe('fetching'))
    expect(result.current.feeCardsShown).toBe(true)
    await act(async () => { answer({ feeCards: false }) })
    await waitFor(() => expect(result.current.feeCardsShown).toBe(false))
  })

  it('the first read pending ⇒ hidden (no card before one round trip — `3.19b-D2`)', async () => {
    mock.homeCards.mockImplementation(() => never<HomeCards>())
    const { result } = gate()
    await waitFor(() => expect(mock.homeCards).toHaveBeenCalledTimes(1))
    expect(client.getQueryState(KEY)?.status).toBe('pending')
    expect(result.current.feeCardsShown).toBe(false)
  })

  it('⛔ a read without both session ids', async () => {
    mock.session = null
    const { result } = gate()
    act(() => mock.focus())
    foreground()
    await new Promise((r) => setTimeout(r, 20))
    expect(mock.homeCards).not.toHaveBeenCalled()
    expect(result.current.feeCardsShown).toBe(false)
  })
})

describe('the hook — retry (the 12.4 rule)', () => {
  it('ONE retry on a 5xx while nothing is shown', async () => {
    mock.homeCards.mockRejectedValue(new ApiError(503, 'x', 'x'))
    gate()
    await waitFor(() => expect(client.getQueryState(KEY)?.status).toBe('error'), { timeout: 4000 })
    expect(mock.homeCards).toHaveBeenCalledTimes(2)
  })

  it('⛔ retry on a 4xx', async () => {
    mock.homeCards.mockRejectedValue(new ApiError(401, 'auth.session_required', 'x'))
    gate()
    await waitFor(() => expect(client.getQueryState(KEY)?.status).toBe('error'))
    expect(mock.homeCards).toHaveBeenCalledTimes(1)
  })

  it('⛔ retry on a read timeout', async () => {
    mock.timeout = true
    gate()
    await waitFor(() => expect(client.getQueryState(KEY)?.status).toBe('error'))
    expect(mock.timeoutCalls).toBe(1)
    expect(mock.homeCards).not.toHaveBeenCalled()
  })
})

describe('the hook — re-read', () => {
  it('on focus and on AppState `active`; the AppState listener is removed on unmount', async () => {
    const { unmount } = gate()
    await waitFor(() => expect(mock.homeCards).toHaveBeenCalledTimes(1))
    act(() => mock.focus())
    await waitFor(() => expect(mock.homeCards).toHaveBeenCalledTimes(2))
    foreground()
    await waitFor(() => expect(mock.homeCards).toHaveBeenCalledTimes(3))
    act(() => { for (const l of mock.foreground) l('background') }) // a non-active state change is ignored
    await new Promise((r) => setTimeout(r, 20))
    expect(mock.homeCards).toHaveBeenCalledTimes(3)
    unmount()
    expect(mock.foreground.size).toBe(0)
  })

  it('two observers (card 1 and the renewal widget) share ONE read per mount', async () => {
    const wrapperBoth = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children)
    renderHook(() => [useFeeCardsGate(), useFeeCardsGate()], { wrapper: wrapperBoth })
    await waitFor(() => expect(client.getQueryState(KEY)?.status).toBe('success'))
    expect(mock.homeCards).toHaveBeenCalledTimes(1)
  })
})

describe('never persisted; cleared on an account change (AC3, AC7)', () => {
  it('gcTime 0 / staleTime 0 / ⛔ persist, and the app\'s dehydrate filter leaves the gate out (the control is kept)', () => {
    expect(FEE_CARDS_CACHE_OPTIONS).toEqual({ gcTime: 0, staleTime: 0, meta: { persist: false } })
    const qc = new QueryClient()
    qc.getQueryCache().build(qc, { queryKey: ['control'], gcTime: 60_000 }).setData('x')
    qc.getQueryCache().build(qc, { queryKey: feeCardsKey('p', 'm'), ...FEE_CARDS_CACHE_OPTIONS }).setData({ feeCards: true })
    const keys = dehydrate(qc, PEER_REQUEST_DEHYDRATE_OPTIONS).queries.map((q) => q.queryKey[0])
    expect(keys).toEqual(['control'])
  })

  // 3.19b-CR1-P1 — the leg above builds ITS OWN query from the constant, so it cannot see whether the HOOK applies it. This one reads
  // the query the hook created, under the app's REAL defaults (7 d gcTime, 1 h staleTime — `beforeEach`): a hook that dropped
  // `...FEE_CARDS_CACHE_OPTIONS` keeps those defaults, and both the options and the dehydrate leg below go RED.
  it('the query the HOOK creates is gcTime 0 / staleTime 0 under the app\'s defaults, and the app\'s dehydrate filter leaves it out', async () => {
    expect(client.getDefaultOptions().queries?.gcTime).toBeGreaterThan(0) // the defaults the hook must override are really in force
    expect(client.getDefaultOptions().queries?.staleTime).toBeGreaterThan(0)
    const { result } = gate()
    await waitFor(() => expect(result.current.feeCardsShown).toBe(true))
    const query = client.getQueryCache().find({ queryKey: KEY })
    expect(query?.options.gcTime).toBe(0)
    expect(query?.options.staleTime).toBe(0)
    expect(query?.state.status).toBe('success') // a success that WOULD persist were it not for gcTime 0
    expect(dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS).queries.map((q) => q.queryKey[0])).not.toContain('fee-cards')
  })

  it('the key sits OUTSIDE every `[\'member\', …]` prefix a payment invalidation touches', () => {
    expect(feeCardsKey('p', 'm')).toEqual(['fee-cards', 'v1', 'p', 'm'])
    expect(feeCardsKey('p', 'm')[0]).not.toBe('member')
  })

  it('`clearFeeCardsCache` removes every `[\'fee-cards\']` query and nothing else', () => {
    const qc = new QueryClient()
    qc.setQueryData(feeCardsKey('p', 'm'), { feeCards: true })
    qc.setQueryData(feeCardsKey('q', 'n'), { feeCards: false })
    qc.setQueryData(['member', 'vyawastha-shulk-status'], { paid: false })
    qc.setQueryData(['home-sections', 'v1', 'p', 'm'], { offers: true })
    clearFeeCardsCache(qc)
    expect(qc.getQueryCache().findAll({ queryKey: ['fee-cards'] })).toHaveLength(0)
    expect(qc.getQueryData(['member', 'vyawastha-shulk-status'])).toEqual({ paid: false })
    expect(qc.getQueryData(['home-sections', 'v1', 'p', 'm'])).toEqual({ offers: true })
  })
})
