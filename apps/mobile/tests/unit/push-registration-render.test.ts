// @vitest-environment jsdom
// Story 5.15 (AC 4 to 8, 16, 17) — `usePushRegistration()` MOUNTED under the REAL session provider: every way a session begins and ends reaches Google
// through it. `reconcile` itself is `push-registration.test.ts`.
import { createElement, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ON, REFUSED, type Phone } from './_phone'

type Stored = { accessToken: string; accessTokenExpiresAt: string; refreshToken: string; memberId: string; pariwarId: string }
const mock = vi.hoisted(() => ({
  phone: null as unknown as Phone,
  locale: 'hi' as 'hi' | 'en',
  stored: null as Stored | null,
  rejected: null as (() => void) | null,
  terminated: null as ((notice: unknown) => void) | null,
}))
vi.mock('expo-notifications', async () => {
  const p = await import('./_phone')
  mock.phone ??= p.createPhone()
  return p.notifications(mock.phone)
})
vi.mock('expo', async () => {
  const p = await import('./_phone')
  mock.phone ??= p.createPhone()
  return p.expo(mock.phone)
})
vi.mock('../../lib/mmkv', async () => {
  const p = await import('./_phone')
  mock.phone ??= p.createPhone()
  return p.mmkv(mock.phone)
})
vi.mock('react-native', async () => {
  const p = await import('./_phone')
  mock.phone ??= p.createPhone()
  return { AppState: p.appState(mock.phone), Platform: { OS: 'android' }, Linking: {}, AccessibilityInfo: {} }
})
vi.mock('../../lib/push-available', () => ({ pushAvailable: () => mock.phone.available }))
vi.mock('../../lib/member-api', () => ({ memberAuth: { logout: async () => undefined, registerPushDevice: (b: unknown) => mock.phone.register(b) } }))
vi.mock('../../lib/session', () => ({
  loadSession: async () => mock.stored,
  saveSession: async (s: Stored) => void (mock.stored = s),
  clearSession: async () => void (mock.stored = null),
  setRefreshRejectedHandler: (h: (() => void) | null) => void (mock.rejected = h),
  setTerminatedDuringRefreshHandler: (h: ((notice: unknown) => void) | null) => void (mock.terminated = h),
}))
vi.mock('../../lib/app-language', () => ({ syncAppLanguage: async () => undefined }))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return { useT: () => (key: string) => t(key, undefined, { locale: mock.locale } as never), useLocale: () => ({ locale: mock.locale, setLocale: () => undefined }) }
})
vi.mock('expo-router', () => ({ useFocusEffect: () => undefined }))
vi.mock('tamagui', () => ({ Text: () => null, YStack: () => null, Button: () => null }))

import { queryClient } from '../../lib/query-client'
import { askPhone, PUSH_NOTE_KEY, usePushRegistration } from '../../lib/push-registration'
import { restartPushPromptMemory } from '../../lib/push-prompt-memory'
import { SessionProvider, useSession } from '../../lib/session-context'

const stored = (memberId: string): Stored => ({ accessToken: 'at', accessTokenExpiresAt: '2027-12-31T00:00:00.000Z', refreshToken: 'rt', memberId, pariwarId: 'p-1' })
const full = (memberId: string) => ({ sessionType: 'full_session' as const, deviceId: 'd-1', ...stored(memberId) })
const ctx: { current: ReturnType<typeof useSession> | null } = { current: null }
function App(): ReactNode {
  ctx.current = useSession()
  usePushRegistration()
  return null
}
const tree = () => createElement(QueryClientProvider, { client: queryClient }, createElement(SessionProvider, null, createElement(App)))
/** By turns of the event loop, ⛔ by a length of time. */
const settled = () => act(async () => { for (let i = 0; i < 15; i += 1) await new Promise((r) => setTimeout(r, 0)) })
const start = async () => {
  const view = render(tree())
  await settled()
  return view
}
const goes = async (...states: string[]) => {
  act(() => mock.phone.goes(...states))
  await settled()
}
const note = () => JSON.parse(mock.phone.store.get(PUSH_NOTE_KEY) ?? 'null') as { memberId: string } | null

let printed: string[]
beforeEach(() => {
  mock.phone.reset()
  Object.assign(mock, { locale: 'hi', stored: stored('A'), rejected: null, terminated: null })
  mock.phone.permission = ON
  restartPushPromptMemory()
  queryClient.clear()
  printed = []
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) vi.spyOn(console, level).mockImplementation((...a: unknown[]) => void printed.push(a.map(String).join(' ')))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the session (AC 4, 6, 7)', () => {
  it('⭐ a start with a stored session registers the phone; the member\'s own notices stay in the tray', async () => {
    await start()
    expect(mock.phone.register.mock.calls).toEqual([[{ platform: 'android', token: 'address-1' }]])
    expect(mock.phone.dismiss).not.toHaveBeenCalled()
  })

  it.each([
    ['signing out', () => ctx.current!.signOut()],
    ['a refresh the server refuses', async () => mock.rejected!()],
    ['a removal found during a refresh', async () => mock.terminated!({ hasFurtherCommunication: false })],
  ])('⭐⭐ %s deletes the address and clears the tray', async (_way, ends) => {
    await start()
    await act(async () => ends())
    await settled()
    expect([mock.phone.address, note()]).toEqual([null, null])
    expect(mock.phone.log).toEqual(expect.arrayContaining(['deleted', 'tray cleared']))
  })

  it('⭐⭐ another member signs in: the first one\'s address goes BEFORE theirs is made', async () => {
    await start()
    mock.phone.log.length = 0
    await act(() => ctx.current!.signIn(full('B')))
    await settled()
    expect(mock.phone.log.filter((l) => l !== 'tray cleared')).toEqual(['deleted', 'registered address-2'])
    expect(mock.phone.log).toContain('tray cleared')
    expect(note()?.memberId).toBe('B')
  })

  it('⭐ the app was closed before it could delete the address: the next start does, with nobody signed in', async () => {
    mock.stored = null
    mock.phone.store.set(PUSH_NOTE_KEY, JSON.stringify({ memberId: 'A', token: 't', at: 1 }))
    await start()
    expect([note(), mock.phone.log]).toEqual([null, expect.arrayContaining(['deleted', 'tray cleared'])])
  })

  it('AC 8 — nobody but a member: a phone where a field worker is signed in has no member session, so no address is read', async () => {
    mock.stored = null
    await start()
    await goes('background', 'active')
    expect([mock.phone.read, mock.phone.register, mock.phone.remove].map((f) => f.mock.calls.length)).toEqual([0, 0, 0])
  })
})

describe('while the app runs (AC 4, 5)', () => {
  it('⭐ F14 — no internet at the start, then back to the RUNNING app: registered; `inactive` alone is no return', async () => {
    mock.phone.read.mockRejectedValueOnce(new Error('SERVICE_NOT_AVAILABLE'))
    await start()
    await goes('inactive', 'active')
    expect(mock.phone.register).not.toHaveBeenCalled()
    await goes('background', 'active')
    expect(mock.phone.register).toHaveBeenCalledTimes(1)
  })

  it('⭐ switched off in the phone\'s settings: the address goes on return', async () => {
    await start()
    mock.phone.permission = REFUSED
    await goes('background', 'active')
    expect([mock.phone.address, note()]).toEqual([null, null])
  })

  it('⭐ Google changes the address: sent at once', async () => {
    await start()
    mock.phone.address = 'rolled'
    act(() => { for (const l of [...mock.phone.tokenListeners]) l({ data: 'rolled' }) })
    await settled()
    expect(mock.phone.register.mock.lastCall).toEqual([{ platform: 'android', token: 'rolled' }])
  })

  it('⭐⭐ a yes to Android registers at once, without a return from the background; the channel was there before the question', async () => {
    mock.phone.permission = REFUSED
    await start()
    mock.phone.request.mockImplementation(async () => {
      mock.phone.log.push('Android asks')
      mock.phone.goes('background') // F15: what React Native reports while the question is up
      mock.phone.permission = ON
      return ON
    })
    await act(() => askPhone())
    expect(mock.phone.log).toEqual(['channel', 'Android asks', 'registered address-1'])
    await goes('active') // and this is no return: nothing runs again
    expect(mock.phone.getPermission).toHaveBeenCalledTimes(2)
  })
})

describe('the channel (Task 4.5) and the notices', () => {
  it('⭐ Android is not asked before the channel is there: it would show nothing', async () => {
    let made!: () => void
    mock.phone.channelGate = new Promise((r) => (made = r))
    mock.phone.permission = REFUSED
    await start()
    const asked = askPhone()
    await settled()
    expect(mock.phone.request).not.toHaveBeenCalled()
    made()
    await act(() => asked)
    expect(mock.phone.log).toEqual(['channel', 'Android asks'])
  })

  it('⭐ W10 in the app\'s language, named again when that changes; a sound, no window over the page; "private" on a locked screen', async () => {
    const view = await start()
    mock.locale = 'en'
    view.rerender(tree())
    await settled()
    const as = (name: string) => ({ id: 'default', name, importance: 5, lockscreenVisibility: 2 })
    expect(mock.phone.channelMadeAs).toEqual([as('ट्रस्ट की सूचनाएँ'), as('Notices from the Trust')])
  })

  it('a notice also shows while the app is in front, with no number on the icon', async () => {
    // Set when the module was loaded, with a phone that can receive.
    expect(await mock.phone.handler!.handleNotification()).toEqual({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
  })
})

it('⭐ a build that cannot receive any, after one that could: the start deletes the address (no other call)', async () => {
  mock.phone.available = false
  mock.phone.store.set(PUSH_NOTE_KEY, JSON.stringify({ memberId: 'A', token: 't', at: 1 }))
  await start()
  expect([note(), mock.phone.log]).toEqual([null, ['deleted']])
})

it('⭐ AC 17 — a build without the Firebase file: nothing of the library is touched, also at sign-out', async () => {
  mock.phone.available = false
  await start()
  await goes('background', 'active')
  await act(() => ctx.current!.signOut())
  await act(() => askPhone())
  expect(mock.phone.log).toEqual([])
  expect([mock.phone.getPermission, mock.phone.read, mock.phone.remove].map((f) => f.mock.calls.length)).toEqual([0, 0, 0])
  expect([mock.phone.tokenListeners.size, mock.phone.channel]).toEqual([0, null])
})

it('⭐ AC 16 — whatever fails, nothing is printed, and the address least of all', async () => {
  const leaks = (what: string) => async () => Promise.reject(new Error(`${what} failed for address-1`))
  mock.phone.register.mockImplementation(leaks('register'))
  await start()
  mock.phone.remove.mockImplementation(leaks('delete'))
  mock.phone.dismiss.mockImplementation(leaks('dismiss'))
  await act(() => ctx.current!.signOut())
  await settled()
  expect(mock.phone.remove).toHaveBeenCalled()
  expect(printed.filter((l) => /address/.test(l))).toEqual([])
})
