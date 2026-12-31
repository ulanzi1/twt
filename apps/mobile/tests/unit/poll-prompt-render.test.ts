// @vitest-environment jsdom
// Story 7.29 (AC 11 to 16; W1 to W4) — the pop-up that asks a member to vote, MOUNTED (`components/polls/PollPrompt.tsx`), with the real `t()` in both
// languages, the real query hooks, the real memory over a map, and a small server behind a mocked `pollApi`.
//
// ⚠ "It does not appear" can pass because nothing was ever going to appear. So every such leg ends with the SAME tree made right, and the pop-up there.
// What this does ⛔ prove: layout (font size 2.0), and what a screen reader says. Those need the emulator pass.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { MemberSurveyListItem } from '@twt/contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  locale: 'hi' as 'en' | 'hi',
  session: null as { memberId: string; pariwarId: string } | null,
  segments: ['(tabs)'] as string[],
  store: new Map<string, string>(),
  storeFails: false,
  list: vi.fn(),
  get: vi.fn(),
  banners: vi.fn(),
  announce: vi.fn(),
  push: vi.fn(),
  appState: 'active',
  appStateHandlers: new Set<(next: string) => void>(),
  modal: null as { onRequestClose?: () => void; transparent?: boolean } | null,
  buttons: {} as Record<string, Record<string, unknown>>,
}))

vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: {
    getItem: (k: string) => mock.store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (mock.storeFails) throw new Error('full')
      mock.store.set(k, v)
    },
    removeItem: (k: string) => void mock.store.delete(k),
  },
}))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    Platform: { OS: 'android' },
    StyleSheet: { absoluteFill: {} },
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    RefreshControl: () => null,
    Modal: (p: { children?: ReactNode; visible?: boolean; onRequestClose?: () => void }) => {
      mock.modal = p
      return p.visible ? createElement('div', { role: 'dialog' }, p.children) : null
    },
    AppState: {
      get currentState() { return mock.appState },
      addEventListener: (_: string, h: (next: string) => void) => {
        mock.appStateHandlers.add(h)
        return { remove: () => mock.appStateHandlers.delete(h) }
      },
    },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; accessibilityRole?: string }
  const box = ({ children }: P) => createElement('div', null, children)
  return {
    View: box, YStack: box, XStack: box, Paragraph: box,
    Text: ({ children, accessibilityRole }: P) => createElement('span', { role: accessibilityRole === 'header' ? 'heading' : undefined }, children),
    Button: (p: P & { onPress?: () => void; accessibilityLabel?: string; testID?: string }) => {
      if (p.testID) mock.buttons[p.testID] = p
      return createElement('button', { onClick: p.onPress, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel }, p.children)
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
// Each mounted copy of the tabs has its own answer to "am I in front?".
vi.mock('@react-navigation/native', async () => {
  const { createContext, useContext } = await import('react')
  const Front = createContext(true)
  return { Front, useIsFocused: () => useContext(Front) }
})
vi.mock('expo-router', () => ({
  useRouter: () => ({ push: mock.push, back: vi.fn() }),
  useSegments: () => mock.segments,
  useLocalSearchParams: () => ({ surveyId: ID(1) }),
}))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('../../lib/announce', () => ({ announce: (text: string) => mock.announce(text) }))
vi.mock('../../lib/turnstile', () => ({ getTurnstileToken: async () => 'token' }))
vi.mock('../../lib/banner-api', () => ({ bannerApi: { list: (...a: unknown[]) => mock.banners(...a) } }))
vi.mock('../../lib/poll-api', () => ({ pollApi: { list: (...a: unknown[]) => mock.list(...a), get: (...a: unknown[]) => mock.get(...a), submitResponse: vi.fn() } }))

import * as navigation from '@react-navigation/native'

import PollScreen from '../../app/(polls)/[surveyId]'
import { PollPrompt } from '../../components/polls/PollPrompt'
import { pollToAsk } from '../../components/polls/copy'
import { clearPollsCache, pollsListKey } from '../../components/polls/polls-cache'
import { pollsAsked, restartPollPromptMemory } from '../../lib/poll-prompt-memory'

const { Front } = navigation as unknown as { Front: React.Context<boolean> }
const ID = (n: number): string => `00000000-0000-4000-8000-00000000000${n}`
const HOUR = 3_600_000
const item = (n: number, over: Partial<MemberSurveyListItem> = {}): MemberSurveyListItem => ({
  survey_id: ID(n), view: 'to_vote', title: `Poll ${n}`, title_hi: `मत ${n}`, body: 'b', body_hi: 'ब', valid_until: new Date(Date.now() + n * 24 * HOUR).toISOString(), ...over,
})
const serve = (items: MemberSurveyListItem[], over: { may_ask?: boolean; next_offset?: number | null } = {}) =>
  mock.list.mockImplementation(async () => ({ items, next_offset: null, may_ask: true, ...over }))

/** The polls are answered only when the test says so. */
const held = (items: MemberSurveyListItem[]) => {
  let go!: () => void
  const gone = new Promise<void>((r) => (go = r))
  mock.list.mockImplementation(async () => (await gone, { items, next_offset: null, may_ask: true }))
  return () => go()
}

let qc: QueryClient
/** The tabs, once for each entry: is that copy in front? `beside`: a page above them. */
const tree = (fronts: boolean[], beside?: ReactNode) =>
  createElement(QueryClientProvider, { client: qc }, ...fronts.map((front, i) => createElement(Front.Provider, { key: i, value: front }, createElement(PollPrompt))), beside)
const dialog = () => screen.queryByRole('dialog')
const appears = () => screen.findByRole('dialog')
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
/**
 * What can be drawn by now is drawn; a read that a test holds back is still on its way. By turns of the event loop, ⛔ by a length of time.
 * ⚠ Turns of its TIMERS: the query library tells the screen through `setTimeout(0)`, and twenty `setImmediate`s can pass before the first of them.
 */
const drawn = () =>
  act(async () => {
    for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0))
  })
/** Every read that was on its way has been answered, and the screen has drawn it. (The poll's own page is held at "loading" where it is mounted.) */
const settled = async () => {
  await drawn()
  await waitFor(() => expect(qc.isFetching({ predicate: (q) => q.queryKey[4] !== 'one' })).toBe(0))
  await drawn()
}
const goes = async (...states: string[]) => {
  await act(async () => {
    for (const s of states) {
      mock.appState = s
      for (const h of [...mock.appStateHandlers]) h(s)
    }
  })
  await settled()
}
const LATER = 'बाद में'

beforeEach(() => {
  vi.clearAllMocks()
  restartPollPromptMemory()
  mock.store.clear()
  mock.appStateHandlers.clear()
  Object.assign(mock, { locale: 'hi', session: { memberId: 'm-1', pariwarId: 'p-1' }, segments: ['(tabs)'], storeFails: false, appState: 'active', modal: null })
  qc = new QueryClient({ defaultOptions: { queries: { staleTime: HOUR, gcTime: HOUR, retry: false, refetchOnWindowFocus: false } } })
  mock.banners.mockResolvedValue({ banner: null, popup: null })
  serve([item(1)])
})
afterEach(cleanup)

describe('what it says and does (AC 11, 12)', () => {
  it.each([
    ['hi', ['एक मतसंग्रह खुला है', 'मत 1', 'मतदान की अंतिम तिथि: ', 'आप बाद में पंचायत टैब से भी मत दे सकते हैं।'], ['अभी मतदान करें', 'बाद में']],
    ['en', ['A poll is open', 'Poll 1', 'Vote until: ', 'You can also vote later, from the Panchayat tab.'], ['Vote now', 'Later']],
  ] as const)('⭐⭐ %s: the approved words, exact; the poll\'s title and last date; two buttons', async (locale, lines, buttons) => {
    mock.locale = locale
    render(tree([true]))
    const box = await appears()
    for (const line of lines) expect(box).toHaveTextContent(line)
    expect(box).toHaveTextContent(/\d{1,2}:\d{2}/) // with the time of day
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(buttons)
    expect(screen.getByRole('heading')).toHaveTextContent(lines[0])
    await settled()
    expect(mock.announce.mock.calls).toEqual([[lines[0]]])
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('⭐ the two buttons weigh the same: they differ in their words and what they do, in nothing else', async () => {
    render(tree([true]))
    await appears()
    const own = new Set(['children', 'onPress', 'testID', 'accessibilityLabel'])
    const look = (id: string) => Object.fromEntries(Object.entries(mock.buttons[id]!).filter(([prop]) => !own.has(prop)))
    expect(look('poll-prompt-vote')).toEqual(look('poll-prompt-later'))
    expect(look('poll-prompt-vote')).toMatchObject({ height: 'auto', noTextWrap: true })
  })

  it('⭐ "vote now" closes it and opens that poll', async () => {
    render(tree([true]))
    await appears()
    press('अभी मतदान करें')
    expect(dialog()).toBeNull()
    expect(mock.push.mock.calls).toEqual([[`/(polls)/${ID(1)}`]])
  })

  it.each(['the button', 'Android\'s back'])('⭐ "later" (%s) closes it and goes nowhere', async (way) => {
    render(tree([true]))
    await appears()
    if (way === 'the button') press(LATER)
    else act(() => mock.modal!.onRequestClose!())
    await settled()
    expect(dialog()).toBeNull()
    expect(mock.push).not.toHaveBeenCalled()
  })
})

describe('once (AC 13)', () => {
  it('⭐⭐ it is remembered when it APPEARS: the app closed with it on the screen, and opened again: not again', async () => {
    const first = render(tree([true]))
    await appears()
    first.unmount()
    restartPollPromptMemory() // a new start of the app: only what the phone stored is left
    render(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
    serve([item(1), item(2)])
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 2')
  })

  it('⭐ a phone that could not store it: not again while the app runs, also at the next opening', async () => {
    mock.storeFails = true
    render(tree([true]))
    await appears()
    press(LATER)
    await goes('background', 'active')
    expect(dialog()).toBeNull()
    serve([item(1), item(2)])
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 2')
  })

  it('⭐⭐ the next member on this phone is asked for themselves, right after the first signed out; the first, signed in again, is not', async () => {
    const view = render(tree([true]))
    await appears()
    press(LATER)
    mock.session = null
    view.rerender(tree([true]))
    await settled()
    mock.session = { memberId: 'm-2', pariwarId: 'p-1' }
    view.rerender(tree([true]))
    await appears()
    press(LATER)
    mock.session = { memberId: 'm-1', pariwarId: 'p-1' }
    view.rerender(tree([true]))
    await goes('background', 'active')
    expect(dialog()).toBeNull()
  })

  it('it goes when another member is signed in while it is up', async () => {
    const view = render(tree([true]))
    await appears()
    mock.session = { memberId: 'm-2', pariwarId: 'p-1' }
    serve([])
    view.rerender(tree([true]))
    expect(dialog()).toBeNull()
  })

  it('⭐ who opened a poll\'s own page was asked about it', async () => {
    mock.get.mockReturnValue(new Promise(() => undefined))
    const page = render(tree([], createElement(PollScreen)))
    page.unmount()
    expect([...pollsAsked('m-1')]).toEqual([ID(1)])
    render(tree([true]))
    await goes('background', 'active') // a new opening, so that it is not the turn which holds it back
    expect(dialog()).toBeNull()
  })

  it('a poll that left the list is forgotten, but only when the whole list was read', async () => {
    mock.store.set('polls.asked.v1.m-1', JSON.stringify([ID(8), ID(9)]))
    serve([item(1), item(9)], { next_offset: 50 })
    const first = render(tree([true]))
    await appears()
    expect(JSON.parse(mock.store.get('polls.asked.v1.m-1')!)).toEqual([ID(8), ID(9), ID(1)])
    first.unmount()
    restartPollPromptMemory()
    serve([item(1), item(2), item(9)])
    render(tree([true]))
    await appears()
    expect(JSON.parse(mock.store.get('polls.asked.v1.m-1')!)).toEqual([ID(9), ID(1), ID(2)])
  })
})

describe('one each time the app is opened (AC 14)', () => {
  it('⭐⭐ three open polls take three openings, the one that ends first at the head; ⛔ `inactive` is not an opening', async () => {
    serve([item(3), item(1), item(2)])
    const view = render(tree([true]))
    expect(await appears()).toHaveTextContent('मत 1')
    press(LATER)
    await settled()
    expect(dialog()).toBeNull()
    await goes('inactive', 'active')
    expect(dialog()).toBeNull()
    // Nor is a page that was opened above the tabs and closed.
    view.rerender(tree([false]))
    view.rerender(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 2')
    press(LATER)
    await goes('inactive', 'background', 'inactive', 'active') // an iPhone's way there and back
    expect(await appears()).toHaveTextContent('मत 3')
  })

  it('⭐ left on the screen while the app was away: it is that opening\'s one, and no second one follows it', async () => {
    serve([item(1), item(2)])
    const view = render(tree([true]))
    await appears()
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 1')
    press(LATER)
    // Also when a page is opened and closed afterwards, which asks again whether there is something to show.
    view.rerender(tree([false]))
    view.rerender(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
  })

  it('⭐ left on the screen while the app was away, and stopped or voted in meanwhile: it goes, and the next open one is asked', async () => {
    serve([item(1), item(2)])
    render(tree([true]))
    await appears()
    serve([item(1, { view: 'stopped', title: null, title_hi: null, valid_until: null }), item(2)])
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 2')
    serve([item(2, { view: 'voted' })])
    await goes('background', 'active')
    expect(dialog()).toBeNull()
  })

  it('⭐ left on the screen, and the polls cannot be read on the return: it stays while the poll is open, and goes once its last date has passed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }) // ⛔ only the date: the screen is still drawn by real turns
    try {
      render(tree([true]))
      await appears()
      mock.list.mockRejectedValue(new Error('x'))
      await goes('background', 'active')
      expect(dialog()).toHaveTextContent('मत 1')
      vi.setSystemTime(Date.now() + 25 * HOUR)
      await goes('background', 'active')
      expect(dialog()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('⭐ an opening is not lost when something changes on the way back (an iPhone: `background`, `inactive`, then `active`)', async () => {
    serve([item(1), item(2)])
    const view = render(tree([true]))
    await appears()
    press(LATER)
    await goes('background', 'inactive')
    view.rerender(tree([false])) // the listener is put on again while the app is not yet active
    view.rerender(tree([true]))
    await settled()
    await goes('active')
    expect(await appears()).toHaveTextContent('मत 2')
  })

  it('⭐ a poll\'s page that goes away only while the polls are being read (its way out is still on the screen): none', async () => {
    mock.get.mockReturnValue(new Promise(() => undefined))
    const answer = held([item(1), item(2)])
    const view = render(tree([true], createElement(PollScreen)))
    await drawn()
    view.rerender(tree([true]))
    answer()
    await settled()
    expect(dialog()).toBeNull()
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 2')
  })

  it.each(['straight', 'after the app was away'])('⭐ ⛔ not right after a vote on a poll\'s page (%s)', async (way) => {
    serve([item(1), item(2)])
    mock.get.mockReturnValue(new Promise(() => undefined))
    const view = render(tree([false], createElement(PollScreen)))
    await act(async () => undefined)
    if (way !== 'straight') {
      await act(async () => {
        for (const s of ['background', 'active']) for (const h of [...mock.appStateHandlers]) h(s)
      })
    }
    view.rerender(tree([true]))
    await drawn()
    expect(mock.list).toHaveBeenCalled()
    expect(dialog()).toBeNull()
    await goes('background', 'active')
    expect(await appears()).toHaveTextContent('मत 2')
  })
})

describe('when it does not appear (AC 10, 15)', () => {
  it('⭐⭐ the server says this member is not to be asked', async () => {
    serve([item(1)], { may_ask: false })
    render(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
    expect(mock.store.size).toBe(0) // ⛔ and nothing is remembered: they are asked once that is corrected
    serve([item(1)])
    await goes('background', 'active')
    await appears()
  })

  it('⭐ over a page above the tabs; and it closes when one comes in front, for good', async () => {
    serve([item(1), item(2)])
    const view = render(tree([false]))
    await settled()
    expect(dialog()).toBeNull()
    view.rerender(tree([true]))
    await appears()
    view.rerender(tree([false]))
    expect(dialog()).toBeNull()
    view.rerender(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
  })

  it('⭐ an answer that comes when a page is already in front: nothing, and nothing is remembered', async () => {
    const answer = held([item(1)])
    const view = render(tree([true]))
    await drawn()
    view.rerender(tree([false]))
    answer()
    await settled()
    expect(dialog()).toBeNull()
    expect(mock.store.size).toBe(0)
    view.rerender(tree([true]))
    await appears()
  })

  it('⭐ on the Shradhanjali tab; on the others it does', async () => {
    mock.segments = ['(tabs)', 'shradhanjali']
    const view = render(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
    mock.segments = ['(tabs)', 'panchayat']
    view.rerender(tree([true]))
    await appears()
    mock.segments = ['(tabs)', 'shradhanjali']
    view.rerender(tree([true]))
    expect(dialog()).toBeNull()
  })

  it('⭐⭐ while the Trust\'s own pop-up is up or still loading; once that is gone, yes', async () => {
    let answer!: (v: unknown) => void
    mock.banners.mockImplementation(() => new Promise((r) => (answer = r)))
    render(tree([true]))
    await waitFor(() => expect(mock.list).toHaveBeenCalled())
    await drawn()
    expect(dialog()).toBeNull() // loading
    answer({ banner: null, popup: { banner_id: 'b' } })
    await drawn()
    expect(dialog()).toBeNull() // up
    mock.banners.mockResolvedValue({ banner: null, popup: null })
    await act(async () => void qc.invalidateQueries({ queryKey: ['member', 'banners'] }))
    await appears()
  })

  it('the Trust\'s banners cannot be read: that counts as none', async () => {
    mock.banners.mockRejectedValue(new Error('x'))
    render(tree([true]))
    await appears()
  })

  it('⭐ the polls cannot be read, at the first read or at a later one over an old answer: nothing is said', async () => {
    mock.list.mockRejectedValue(new Error('x'))
    const view = render(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
    expect(document.body.textContent).toBe('')
    // An answer while a page is in front, then a failed read when the tabs come back.
    view.rerender(tree([false]))
    serve([item(1)])
    await act(async () => void (await qc.refetchQueries({ queryKey: ['polls'] })))
    mock.list.mockRejectedValue(new Error('x'))
    view.rerender(tree([true]))
    await settled()
    expect(dialog()).toBeNull()
    serve([item(1)])
    await goes('background', 'active')
    await appears()
  })

  it('⭐⭐ on an OLD answer: the tabs come to the front with a poll that was stopped since', async () => {
    const view = render(tree([false]))
    await settled() // the answer is there, and nothing was shown for it
    const answer = held([item(1, { view: 'stopped', title: null, title_hi: null, valid_until: null })])
    view.rerender(tree([true]))
    await drawn()
    expect(dialog()).toBeNull()
    answer()
    await settled()
    expect(dialog()).toBeNull()
  })

  it('⭐⭐ on an OLD request: one sent before the app went away is not the answer for this opening', async () => {
    serve([])
    render(tree([true]))
    await settled()
    let old!: (v: unknown) => void
    mock.list.mockImplementationOnce(() => new Promise((r) => (old = r)))
    act(() => void qc.refetchQueries({ queryKey: ['polls'] }))
    await drawn()
    serve([]) // the poll of the old request is gone by now
    await act(async () => {
      for (const s of ['background', 'active']) {
        mock.appState = s
        for (const h of [...mock.appStateHandlers]) h(s)
      }
    })
    await drawn()
    old({ items: [item(1)], next_offset: null, may_ask: true })
    await settled()
    expect(dialog()).toBeNull()
    serve([item(1)])
    await goes('background', 'active')
    await appears()
  })

  it('⭐⭐ nor is the FIRST request of all, held while the app goes away and comes back', async () => {
    let old!: (v: unknown) => void
    mock.list.mockImplementationOnce(() => new Promise((r) => (old = r)))
    serve([])
    render(tree([true]))
    await drawn()
    await act(async () => {
      for (const s of ['background', 'active']) {
        mock.appState = s
        for (const h of [...mock.appStateHandlers]) h(s)
      }
    })
    await drawn()
    old({ items: [item(1)], next_offset: null, may_ask: true })
    await settled()
    expect(dialog()).toBeNull()
    serve([item(1)])
    await goes('background', 'active')
    await appears()
  })

  it('⭐⭐ the session ends while the polls are read again: the old answer decides nothing, and that poll is still asked about later', async () => {
    serve([item(1), item(2)])
    const view = render(tree([true]))
    await appears()
    press(LATER)
    held([item(1), item(2)]) // the next read is never answered
    await act(async () => {
      for (const s of ['background', 'active']) {
        mock.appState = s
        for (const h of [...mock.appStateHandlers]) h(s)
      }
    })
    await drawn()
    await act(async () => clearPollsCache(qc)) // what every way out of a session does
    await drawn()
    expect(dialog()).toBeNull()
    expect([...pollsAsked('m-1')]).toEqual([ID(1)])
    view.unmount()
    serve([item(1), item(2)])
    render(tree([true])) // signed in again
    expect(await appears()).toHaveTextContent('मत 2')
  })

  it('⭐ a page that comes in front just as the FIRST request is sent anew: the polls are read all the same (the card on Panchayat shares that read)', async () => {
    const answer = held([item(1)])
    const view = render(tree([false]))
    await drawn() // the first request is on its way
    view.rerender(tree([true]))
    view.rerender(tree([false])) // at once: the pop-up has dropped that request and has not sent the next
    answer()
    await settled()
    expect(dialog()).toBeNull()
    expect(mock.list).toHaveBeenCalledTimes(2) // else nothing was sent anew, and this leg tested nothing
    expect(qc.getQueryData(pollsListKey('p-1', 'm-1'))).toBeDefined()
    view.rerender(tree([true]))
    await appears()
  })

  it('⭐ an answer that comes while the app is in the background: nothing appears, nothing is remembered', async () => {
    const answer = held([item(1)])
    render(tree([true]))
    await drawn()
    await act(async () => {
      mock.appState = 'background'
      for (const h of [...mock.appStateHandlers]) h('background')
    })
    answer()
    await settled()
    expect(dialog()).toBeNull()
    expect(mock.store.size).toBe(0)
    await goes('active')
    await appears()
  })

  it('⭐⭐ two copies of the tabs (after a fresh sign-in): one pop-up, also when the front moves to the other', async () => {
    const view = render(tree([false, true]))
    await appears()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    view.rerender(tree([true, false]))
    await settled()
    expect(dialog()).toBeNull()
    serve([item(1), item(2)])
    await goes('background', 'active')
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })
})

describe('which poll (`pollToAsk`, pure)', () => {
  const NOW = new Date('2027-01-10T10:00:00Z')
  const at = (n: number, ms: number, over: Partial<MemberSurveyListItem> = {}) => item(n, { valid_until: new Date(NOW.getTime() + ms).toISOString(), ...over })
  const pick = (polls: MemberSurveyListItem[], asked: string[] = [], mayAsk = true) => pollToAsk(polls, mayAsk, new Set(asked), NOW)?.survey_id ?? null
  it.each<[string, string | null, string | null]>([
    ['the one that ends first', pick([at(1, 3000), at(2, 1000), at(3, 2000)]), ID(2)],
    ['two that end together: always the same one', pick([at(3, 1000), at(2, 1000)]), ID(2)],
    ['not one that was asked about', pick([at(1, 1000), at(2, 2000)], [ID(1)]), ID(2)],
    ['not one that has ended by this phone\'s clock', pick([at(1, 0), at(2, -1)]), null],
    ['a moment before its end', pick([at(1, 1)]), ID(1)],
    ['only one they have not voted in', pick((['voted', 'ended', 'decided', 'decided_voted', 'stopped'] as const).map((view, i) => at(i + 1, 1000, { view }))), null],
    ['one without an end', pick([at(1, 0, { valid_until: null })]), null],
    ['not to be asked', pick([at(1, 1000)], [], false), null],
  ])('%s', (_name, got, want) => {
    expect(got).toBe(want)
  })
})
