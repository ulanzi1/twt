// @vitest-environment jsdom
// Story 5.15 (AC 1 to 3, 5, 8, 17; W1 to W4) — the pop-up "Get the Trust's notices", MOUNTED beside the REAL poll pop-up as in the tabs' layout, with the
// real `t()`, the real registration, the real memory of both, and a phone that answers as Android does (`_phone.ts`).
//
// ⚠ "It does not appear" can pass because nothing was ever going to appear: every such leg ends with the SAME tree made right, and the pop-up there.
// What this does ⛔ prove: layout (font size 2.0) and what Android really reports around its question. Those need the emulator pass.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ALLOWED_BUT_OFF, NEVER_ASKED, ON, REFUSED, type Phone } from './_phone'

const mock = vi.hoisted(() => ({
  phone: null as unknown as Phone,
  locale: 'hi' as 'en' | 'hi',
  session: null as { memberId: string; pariwarId: string } | null,
  segments: ['(tabs)'] as string[],
  banners: vi.fn(),
  polls: vi.fn(),
  announce: vi.fn(),
  modals: [] as { onRequestClose?: () => void }[],
  buttons: {} as Record<string, Record<string, unknown>>,
}))
const phoneFile = vi.hoisted(() => async () => {
  const p = await import('./_phone')
  mock.phone ??= p.createPhone()
  return p
})
vi.mock('expo-notifications', async () => (await phoneFile()).notifications(mock.phone))
vi.mock('expo', async () => (await phoneFile()).expo(mock.phone))
vi.mock('../../lib/mmkv', async () => (await phoneFile()).mmkv(mock.phone))
vi.mock('../../lib/push-available', () => ({ pushAvailable: () => mock.phone.available }))
vi.mock('../../lib/member-api', () => ({ memberAuth: { registerPushDevice: (b: unknown) => mock.phone.register(b) } }))
vi.mock('react-native', async () => {
  const p = await phoneFile()
  const { createElement } = await import('react')
  return {
    Platform: { OS: 'android' },
    StyleSheet: { absoluteFill: {} },
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    Modal: (m: { children?: ReactNode; onRequestClose?: () => void }) => {
      mock.modals.push(m)
      return createElement('div', { role: 'dialog' }, m.children)
    },
    AppState: p.appState(mock.phone),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; accessibilityRole?: string }
  const box = ({ children }: P) => createElement('div', null, children)
  return {
    View: box, YStack: box, Paragraph: box,
    Text: ({ children, accessibilityRole }: P) => createElement('span', { role: accessibilityRole === 'header' ? 'heading' : undefined }, children),
    Button: (p: P & { onPress?: () => void; testID?: string }) => {
      if (p.testID) mock.buttons[p.testID] = p
      return createElement('button', { onClick: p.onPress }, p.children)
    },
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useLocale: () => ({ locale: mock.locale }),
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) => t(key, params as never, { locale: mock.locale, ...opts } as never),
  }
})
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 24, bottom: 48, left: 0, right: 0 }) }))
vi.mock('@react-navigation/native', async () => {
  const { createContext, useContext } = await import('react')
  const Front = createContext(true)
  return { Front, useIsFocused: () => useContext(Front) }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn() }), useSegments: () => mock.segments }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false, currentMemberId: () => mock.session?.memberId ?? null }) }))
vi.mock('../../lib/announce', () => ({ announce: (text: string) => mock.announce(text) }))
vi.mock('../../lib/banner-api', () => ({ bannerApi: { list: () => mock.banners() } }))
vi.mock('../../lib/poll-api', () => ({ pollApi: { list: () => mock.polls() } }))

import * as navigation from '@react-navigation/native'

import { PushPrompt } from '../../components/notifications/PushPrompt'
import { PollPrompt } from '../../components/polls/PollPrompt'
import { restartPollPromptMemory } from '../../lib/poll-prompt-memory'
import { restartPushPromptMemory } from '../../lib/push-prompt-memory'
import { askPhone, CAN_ASK_TIMEOUT_MS, usePushRegistration } from '../../lib/push-registration'

const { Front } = navigation as unknown as { Front: React.Context<boolean> }
const DAY = 86_400_000
const poll = (n: number) => ({ survey_id: `00000000-0000-4000-8000-00000000000${n}`, view: 'to_vote', title: `Poll ${n}`, title_hi: `मत ${n}`, body: 'b', body_hi: 'ब', valid_until: new Date(Date.now() + n * DAY).toISOString() })
const PUSH = 'ट्रस्ट की सूचनाएँ पाएँ'
const POLL = 'एक मतसंग्रह खुला है'

let qc: QueryClient
function Registration(): null {
  usePushRegistration()
  return null
}
/** One copy of the tabs for each entry: is that copy in front? In the order of `(tabs)/_layout.tsx`. */
const tree = (...fronts: boolean[]) =>
  createElement(QueryClientProvider, { client: qc }, createElement(Registration), ...fronts.map((front, i) => createElement(Front.Provider, { key: i, value: front }, createElement(PushPrompt), createElement(PollPrompt))))
const settled = () => act(async () => { for (let i = 0; i < 25; i += 1) await new Promise((r) => setTimeout(r, 0)) })
/** The headings of the pop-ups on the screen. */
const up = () => screen.queryAllByRole('heading').map((h) => h.textContent)
const open = async (...fronts: boolean[]) => {
  const view = render(tree(...(fronts.length ? fronts : [true])))
  await settled()
  return view
}
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await settled()
}
const goes = async (...states: string[]) => {
  act(() => mock.phone.goes(...states))
  await settled()
}
/** A new start of the app: only what the phone stored is left. */
const restart = () => {
  cleanup()
  restartPushPromptMemory()
  restartPollPromptMemory()
}

beforeEach(() => {
  vi.clearAllMocks()
  mock.phone.reset()
  restart()
  Object.assign(mock, { locale: 'hi', session: { memberId: 'm-1', pariwarId: 'p-1' }, segments: ['(tabs)'], modals: [] })
  qc = new QueryClient({ defaultOptions: { queries: { staleTime: DAY, gcTime: DAY, retry: false, refetchOnWindowFocus: false } } })
  mock.banners.mockResolvedValue({ banner: null, popup: null })
  mock.polls.mockResolvedValue({ items: [], next_offset: null, may_ask: true })
})
afterEach(cleanup)
const withPolls = (...n: number[]) => mock.polls.mockResolvedValue({ items: n.map(poll), next_offset: null, may_ask: true })

describe('what it says and does (AC 1, 3)', () => {
  it.each([
    ['hi', [PUSH, 'आपके योगदान, नए सहयोग और आपकी सदस्यता की सूचनाएँ इस फ़ोन पर आएँगी। आप इन्हें फ़ोन की सेटिंग में कभी भी बंद कर सकते हैं।'], ['चालू करें', 'अभी नहीं']],
    ['en', ["Get the Trust's notices", "Notices about your contributions, new support drives and your membership will come to this phone. You can turn them off at any time in the phone's settings."], ['Turn on', 'Not now']],
  ] as const)('⭐⭐ %s: the approved words, exact, and two buttons that weigh the same', async (locale, lines, buttons) => {
    mock.locale = locale
    await open()
    for (const line of lines) expect(screen.getByRole('dialog')).toHaveTextContent(line)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(buttons)
    expect(up()).toEqual([lines[0]])
    expect(mock.announce.mock.calls).toEqual([[lines[0]]])
    const own = new Set(['children', 'onPress', 'testID', 'accessibilityLabel'])
    const look = (id: string) => Object.fromEntries(Object.entries(mock.buttons[id]!).filter(([prop]) => !own.has(prop)))
    expect(look('push-prompt-turn-on')).toEqual(look('push-prompt-not-now'))
    expect(look('push-prompt-turn-on')).toMatchObject({ height: 'auto', noTextWrap: true })
  })

  it('⭐⭐ "turn on" closes it, shows Android\'s question, and after a yes the phone is registered at once', async () => {
    await open()
    mock.phone.request.mockImplementation(async () => {
      expect(up()).toEqual([]) // closed before Android's own window
      return (mock.phone.permission = ON)
    })
    expect(mock.phone.request).not.toHaveBeenCalled()
    await press('चालू करें')
    expect(mock.phone.request).toHaveBeenCalledTimes(1)
    expect(mock.phone.register).toHaveBeenCalledTimes(1)
  })

  it.each(['the button', 'Android\'s back'])('⭐ "not now" (%s) closes it and asks Android nothing', async (way) => {
    await open()
    if (way === 'the button') await press('अभी नहीं')
    else {
      act(() => mock.modals.at(-1)!.onRequestClose!())
      await settled()
    }
    expect(up()).toEqual([])
    expect([mock.phone.request, mock.phone.register].map((f) => f.mock.calls.length)).toEqual([0, 0])
  })
})

describe('once (AC 1)', () => {
  it('⭐⭐ remembered when it APPEARS: the app closed with it on the screen, then opened again: not again', async () => {
    await open()
    expect(up()).toEqual([PUSH])
    restart()
    await open()
    expect(up()).toEqual([])
    mock.session = { memberId: 'm-2', pariwarId: 'p-1' }
    restart()
    await open()
    expect(up()).toEqual([PUSH])
  })

  it('⭐ a phone that cannot store it: not again while the app runs', async () => {
    mock.phone.storeFails = true
    await open()
    await press('अभी नहीं')
    await goes('background', 'active')
    expect(up()).toEqual([])
  })

  it('⭐⭐ the next member on this phone is asked for themselves; the first, signed in again, is not', async () => {
    const view = await open()
    await press('अभी नहीं')
    for (const [memberId, asked] of [['m-2', true], ['m-1', false]] as const) {
      mock.session = null
      view.rerender(tree(true))
      await settled()
      mock.session = { memberId, pariwarId: 'p-1' }
      view.rerender(tree(true))
      await settled()
      expect(up(), memberId).toEqual(asked ? [PUSH] : [])
      if (asked) await press('अभी नहीं')
    }
  })

  it('it goes when another member is signed in while it is up, and they are asked for themselves', async () => {
    const view = await open()
    mock.phone.permission = REFUSED
    mock.session = { memberId: 'm-2', pariwarId: 'p-1' }
    view.rerender(tree(true))
    await settled()
    expect(up()).toEqual([])
  })
})

describe('when it does not appear (AC 2, 5, 17)', () => {
  type Leg = [string, () => void, () => void]
  it.each<Leg>([
    ['Android will not ask again', () => (mock.phone.permission = REFUSED), () => (mock.phone.permission = NEVER_ASKED)],
    ['notifications are on (also Android 12 and earlier)', () => (mock.phone.permission = ON), () => (mock.phone.permission = NEVER_ASKED)],
    ['allowed, but switched off: Android shows no question', () => (mock.phone.permission = ALLOWED_BUT_OFF), () => (mock.phone.permission = NEVER_ASKED)],
    ['the permission cannot be read', () => mock.phone.getPermission.mockRejectedValue(new Error('x')), () => mock.phone.getPermission.mockImplementation(async () => NEVER_ASKED)],
    ['an iPhone, or no Firebase file', () => (mock.phone.available = false), () => (mock.phone.available = true)],
    ['nobody is signed in', () => (mock.session = null), () => (mock.session = { memberId: 'm-1', pariwarId: 'p-1' })],
    ['the Shradhanjali tab', () => (mock.segments = ['(tabs)', 'shradhanjali']), () => (mock.segments = ['(tabs)', 'panchayat'])],
  ])('⭐ %s', async (_why, wrong, right) => {
    wrong()
    const view = await open()
    expect(up()).toEqual([])
    right()
    view.rerender(tree(true))
    await goes('background', 'active')
    expect(up()).toEqual([PUSH])
  })

  it('⭐ over another page, and only one of two mounted copies of the tabs', async () => {
    const view = await open(false, false)
    expect(up()).toEqual([])
    view.rerender(tree(false, true))
    await settled()
    expect(up()).toEqual([PUSH])
    // A page opened above it: it closes, and stays closed.
    view.rerender(tree(false, false))
    await settled()
    view.rerender(tree(true, false))
    await settled()
    expect(up()).toEqual([])
  })

  it('⭐ together with the Trust\'s own pop-up: after it, and still before the poll', async () => {
    withPolls(1)
    mock.banners.mockResolvedValue({ banner: null, popup: { id: 'x' } })
    await open()
    expect(up()).toEqual([])
    mock.banners.mockResolvedValue({ banner: null, popup: null })
    await act(() => qc.invalidateQueries())
    await settled()
    expect(up()).toEqual([PUSH])
  })

  it('⛔ nothing appears, and nothing is remembered, while the app is away', async () => {
    let answer!: () => void
    mock.phone.getPermission.mockImplementationOnce(async () => (await new Promise<void>((r) => (answer = r)), NEVER_ASKED))
    // The registration reads it too: held for whoever is first, so both wait.
    mock.phone.getPermission.mockImplementationOnce(async () => (await new Promise<void>((r) => setTimeout(r, 0)), mock.phone.goes('background'), NEVER_ASKED))
    await open()
    answer()
    await settled()
    expect([up(), mock.phone.store.has('push.asked.v1.m-1')]).toEqual([[], false])
    await goes('active')
    expect(up()).toEqual([PUSH])
  })
})

describe('before the poll (AC 2; F15)', () => {
  beforeEach(() => withPolls(1, 2))

  it('⭐⭐ it goes first; the poll does not follow in the same opening, and comes at the next', async () => {
    const view = await open()
    expect(up()).toEqual([PUSH])
    await press('अभी नहीं')
    // Nor when a page is opened above the tabs and closed again.
    view.rerender(tree(false))
    view.rerender(tree(true))
    await settled()
    expect(up()).toEqual([])
    await goes('background', 'active')
    expect(up()).toEqual([POLL])
  })

  it.each([
    ['a yes', async () => (mock.phone.permission = ON)],
    ['a no', async () => (mock.phone.permission = REFUSED)],
  ])('⭐⭐ F15 — Android\'s question reports `background`, then `active`: after %s the poll does not come, and does at the next real opening', async (_a, answers) => {
    await open()
    mock.phone.request.mockImplementation(async () => {
      mock.phone.goes('background')
      await new Promise((r) => setTimeout(r, 0))
      return answers()
    })
    await press('चालू करें')
    await goes('active')
    expect(up()).toEqual([])
    await goes('background', 'active')
    expect(up()).toEqual([POLL])
  })

  it('⭐ `active` reported before the answer: the same', async () => {
    await open()
    mock.phone.request.mockImplementation(async () => {
      mock.phone.goes('background', 'active')
      return (mock.phone.permission = ON)
    })
    await press('चालू करें')
    expect(up()).toEqual([])
  })

  it('⭐ Android\'s question throws: the next real return is an opening again', async () => {
    await open()
    mock.phone.request.mockRejectedValue(new Error('no window'))
    await press('चालू करें')
    expect(up()).toEqual([])
    await goes('background', 'active')
    expect(up()).toEqual([POLL])
  })

  it('⭐ left on the screen while the app was away: it is that opening\'s one, and the poll does not follow it', async () => {
    await open()
    await goes('background', 'active')
    expect(up()).toEqual([PUSH])
    await press('अभी नहीं')
    expect(up()).toEqual([])
  })

  it('⭐ the tabs are taken down and put up again with it on the screen: the turn of this opening is used all the same', async () => {
    const view = await open()
    expect(up()).toEqual([PUSH])
    view.rerender(tree())
    await settled()
    view.rerender(tree(true))
    await settled()
    expect(up()).toEqual([])
    await goes('background', 'active')
    expect(up()).toEqual([POLL])
  })

  it('⭐ Android asked from the settings page, after a start in which it could not be read: the return brings no pop-up either', async () => {
    withPolls()
    mock.phone.getPermission.mockRejectedValueOnce(new Error('x')).mockRejectedValueOnce(new Error('x'))
    await open()
    expect(up()).toEqual([])
    mock.phone.request.mockImplementation(async () => (mock.phone.goes('background'), NEVER_ASKED)) // refused once: it can ask again
    await act(() => askPhone())
    await goes('active')
    expect(up()).toEqual([])
    await goes('background', 'active')
    expect(up()).toEqual([PUSH])
  })

  it('⭐ no question to ask: the poll comes in this same opening', async () => {
    mock.phone.permission = REFUSED
    await open()
    expect(up()).toEqual([POLL])
  })

  it('⭐⭐ the phone never answers: after 5 seconds that is a no, and the poll comes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      mock.phone.getPermission.mockImplementation(() => new Promise(() => undefined))
      render(tree(true))
      await act(() => vi.advanceTimersByTimeAsync(CAN_ASK_TIMEOUT_MS - 1_000))
      expect(up()).toEqual([])
      await act(() => vi.advanceTimersByTimeAsync(2_000))
      expect(up()).toEqual([POLL])
    } finally {
      vi.useRealTimers()
    }
  })

  it('⭐ the poll left on the screen: this one does not come over it, nor right after it, but at the next opening', async () => {
    mock.phone.permission = REFUSED
    await open()
    expect(up()).toEqual([POLL])
    mock.phone.permission = NEVER_ASKED
    await goes('background', 'active')
    expect(up()).toEqual([POLL])
    await press('बाद में')
    expect(up()).toEqual([])
    await goes('background', 'active')
    expect(up()).toEqual([PUSH])
  })
})

it('⭐ is mounted in the tabs\' layout, before the poll\'s: without this no other test here would notice that it is gone', () => {
  const layout = readFileSync(join(process.cwd(), 'app/(tabs)/_layout.tsx'), 'utf-8')
  expect(layout).toMatch(/^\s*<PushPrompt \/>\n[\s\S]*^\s*<PollPrompt \/>$/m)
})
