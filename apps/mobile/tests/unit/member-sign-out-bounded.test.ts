// @vitest-environment jsdom
// Story 13.3a code review round 2 (decision B2, BigDev 2026-12-07) — the member's `signOut()` BOUNDS its server logout.
//
// WHY: `signOut()` clears the caches, the drafts and `memberIdRef` BEFORE it awaits `memberAuth.logout()`, and React Native's fetch has no
// timeout. A first patch bounded the "Sign out" ENTRY instead, which showed "failed" for a sign-out whose destructive steps had already run
// (the member stayed signed in without their drafts) and left an abandoned `signOut()` to finish later. The bound now sits INSIDE `signOut()`
// around the server logout alone: a logout that never settles is a swallowed best-effort failure and the local clear still happens.
// EXECUTED against the REAL `SessionProvider` (the `announce-repeat-session-end` harness).
import { createElement } from 'react'
import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Stored = { accessToken: string; accessTokenExpiresAt: string; refreshToken: string; memberId: string; pariwarId: string }

const mock = vi.hoisted(() => ({
  stored: null as Stored | null,
  logoutImpl: (async () => undefined) as () => Promise<void>,
  logoutCalls: 0,
  clearDrafts: vi.fn(),
}))

vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}))
vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    logout: () => {
      mock.logoutCalls += 1
      return mock.logoutImpl()
    },
  },
}))
vi.mock('../../lib/session', () => ({
  loadSession: async () => mock.stored,
  saveSession: async (s: Stored) => {
    mock.stored = s
  },
  clearSession: async () => {
    mock.stored = null
  },
  setRefreshRejectedHandler: () => undefined,
  setTerminatedDuringRefreshHandler: () => undefined,
}))
vi.mock('../../components/life-events/draft-store', () => ({ clearAllMemberDrafts: mock.clearDrafts }))
vi.mock('../../lib/app-language', () => ({ syncAppLanguage: async () => undefined }))
vi.mock('@twt/i18n/react', () => ({ useT: () => (key: string) => key, useLocale: () => ({ locale: 'en', setLocale: () => undefined }) }))
vi.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: { openURL: async () => undefined },
  AccessibilityInfo: { announceForAccessibility: () => undefined },
  Platform: { OS: 'android' },
}))
vi.mock('expo-router', () => ({ useFocusEffect: () => undefined }))
vi.mock('tamagui', () => ({ Text: () => null, YStack: () => null, Button: () => null }))

import { CALL_TIMEOUT_MS } from '../../lib/with-timeout'
import { queryClient } from '../../lib/query-client'
import { SessionProvider, useSession } from '../../lib/session-context'

const P = '00000000-0000-4000-8000-0000000000aa'
const A = '00000000-0000-4000-8000-000000000001'
const stored = (memberId: string): Stored => ({ accessToken: `at-${memberId}`, accessTokenExpiresAt: '2026-11-23T12:00:00.000Z', refreshToken: `rt-${memberId}`, memberId, pariwarId: P })

const ctx: { current: ReturnType<typeof useSession> | null } = { current: null }
function Probe(): ReactNode {
  ctx.current = useSession()
  return null
}
const app = () => render(createElement(QueryClientProvider, { client: queryClient }, createElement(SessionProvider, null, createElement(Probe))))

beforeEach(async () => {
  ctx.current = null
  mock.stored = stored(A)
  mock.logoutImpl = async () => undefined
  mock.logoutCalls = 0
  mock.clearDrafts.mockClear()
  queryClient.clear()
  app()
  await waitFor(() => expect(ctx.current?.session?.memberId).toBe(A))
})
afterEach(() => {
  vi.useRealTimers()
  cleanup()
  queryClient.clear()
})

describe('the member signOut() bounds its server logout (round 2, decision B2)', () => {
  it('a server logout that NEVER settles: the member is cleared LOCALLY at the bound — session gone, drafts and memberIdRef cleared exactly once', async () => {
    vi.useFakeTimers()
    mock.logoutImpl = () => new Promise<void>(() => undefined)
    let finished = false
    let pending: Promise<void> = Promise.resolve()
    await act(async () => {
      pending = ctx.current!.signOut().then(() => {
        finished = true
      })
    })
    // The destructive steps ran FIRST and ONCE; the member is still signed in while the logout is outstanding.
    expect(mock.logoutCalls).toBe(1)
    expect(mock.clearDrafts).toHaveBeenCalledTimes(1)
    expect(mock.clearDrafts).toHaveBeenCalledWith(A)
    expect(ctx.current!.currentMemberId()).toBeNull()
    expect(ctx.current!.session?.memberId).toBe(A)
    // Just before the bound: still waiting.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS - 1)
    })
    expect(finished).toBe(false)
    expect(ctx.current!.session?.memberId).toBe(A)
    // At the bound: the swallowed timeout, then the LOCAL clear.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(finished).toBe(true)
    await act(async () => {
      await pending
    })
    expect(ctx.current!.session).toBeNull()
    expect(mock.stored).toBeNull()
    expect(mock.clearDrafts).toHaveBeenCalledTimes(1) // ⛔ a second purge
    expect(mock.logoutCalls).toBe(1) // ⛔ a retry
  })

  it('a logout that answers at once is unchanged: one call, the member cleared', async () => {
    await act(async () => {
      await ctx.current!.signOut()
    })
    expect(mock.logoutCalls).toBe(1)
    expect(ctx.current!.session).toBeNull()
    expect(mock.stored).toBeNull()
    expect(mock.clearDrafts).toHaveBeenCalledTimes(1)
  })

  it('a logout that REJECTS is the same swallowed failure: the member is still cleared', async () => {
    mock.logoutImpl = async () => {
      throw new Error('network')
    }
    await act(async () => {
      await ctx.current!.signOut()
    })
    expect(ctx.current!.session).toBeNull()
    expect(mock.stored).toBeNull()
  })
})
