// @vitest-environment jsdom
// Story 5.15 (AC 15, 17; W3, W5 to W9) — the page "App notifications" and its entry on Home, MOUNTED with the real `t()` and the real registration over a
// phone that answers as Android does (`_phone.ts`). ⛔ Not proven here: font size 2.0 and a screen reader (the emulator pass).
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ALLOWED_BUT_OFF, NEVER_ASKED, ON, REFUSED, type Phone } from './_phone'

const mock = vi.hoisted(() => ({
  phone: null as unknown as Phone,
  locale: 'hi' as 'en' | 'hi',
  focus: new Set<() => void>(),
  announce: vi.fn(),
  push: vi.fn(),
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
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    Linking: { openSettings: () => mock.phone.openSettings() },
    AppState: p.appState(mock.phone),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; accessibilityRole?: string; onPress?: () => void }
  return {
    YStack: ({ children }: P) => createElement('div', null, children),
    Paragraph: ({ children }: P) => createElement('p', null, children),
    Text: ({ children, accessibilityRole }: P) => createElement('span', { role: accessibilityRole === 'header' ? 'heading' : undefined }, children),
    Button: ({ children, onPress }: P) => createElement('button', { onClick: onPress }, children),
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return { useT: () => (key: string) => t(key, undefined, { locale: mock.locale } as never) }
})
vi.mock('expo-router', async () => {
  const { useEffect } = await import('react')
  return {
    Stack: { Screen: () => null },
    useRouter: () => ({ push: mock.push }),
    useFocusEffect: (run: () => void) => useEffect(() => (mock.focus.add(run), run()), [run]),
  }
})
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { memberId: 'm-1', pariwarId: 'p-1' }, isLoading: false, currentMemberId: () => 'm-1' }) }))
vi.mock('../../lib/announce', () => ({ announce: (text: string) => mock.announce(text) }))

import Page from '../../app/(settings)/app-notifications'
import { AppNotificationsEntry } from '../../components/notifications/AppNotificationsEntry'
import { restartPushPromptMemory } from '../../lib/push-prompt-memory'
import { usePushRegistration } from '../../lib/push-registration'

const W6 = 'इस फ़ोन पर सूचनाएँ चालू हैं।'
const W7 = 'इस फ़ोन पर सूचनाएँ बंद हैं।'
const W9 = 'यह फ़ोन अभी जुड़ नहीं सका। ऐप अगली बार खुलने पर फिर कोशिश करेगा।'
const TURN_ON = 'चालू करें'
const SETTINGS = 'फ़ोन की सेटिंग खोलें'

/** The root layout keeps the registration going behind the page. */
function App(): ReactNode {
  usePushRegistration()
  return createElement(Page)
}
const settled = () => act(async () => { for (let i = 0; i < 15; i += 1) await new Promise((r) => setTimeout(r, 0)) })
const open = async () => {
  const view = render(createElement(App))
  await settled()
  return view
}
const goes = async (...states: string[]) => {
  act(() => mock.phone.goes(...states))
  await settled()
}
const says = () => [...document.querySelectorAll('p')].map((p) => p.textContent)
const buttons = () => screen.queryAllByRole('button').map((b) => b.textContent)
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await settled()
}

beforeEach(() => {
  vi.clearAllMocks()
  mock.phone.reset()
  mock.phone.permission = ON
  mock.focus.clear()
  mock.locale = 'hi'
  restartPushPromptMemory()
})
afterEach(cleanup)

describe('what it says (AC 15)', () => {
  it.each<[string, () => void, string[], string]>([
    ['on', () => undefined, [W6], SETTINGS],
    ['off, and Android can still ask', () => (mock.phone.permission = NEVER_ASKED), [W7], TURN_ON],
    ['off for good', () => (mock.phone.permission = REFUSED), [W7], SETTINGS],
    ['allowed, but switched off', () => (mock.phone.permission = ALLOWED_BUT_OFF), [W7], SETTINGS],
    ['only our channel blocked', () => (mock.phone.channel = { name: 'x', importance: 2 }), [W7], SETTINGS],
    ['could not be read: neither on nor off', () => mock.phone.getPermission.mockRejectedValue(new Error('x')), [], SETTINGS],
  ])('⭐ %s', async (_what, given, lines, button) => {
    given()
    await open()
    expect([says(), buttons()]).toEqual([lines, [button]])
  })

  it('English, with its title', async () => {
    mock.locale = 'en'
    mock.phone.register.mockRejectedValue(new Error('x'))
    await open()
    expect(screen.getByRole('heading')).toHaveTextContent('App notifications')
    expect(says()).toEqual(['Notifications are on for this phone.', 'This phone could not be connected yet. The app will try again the next time it is opened.'])
    expect(buttons()).toEqual(["Open the phone's settings"])
  })
})

describe('connecting (AC 15; W9)', () => {
  it('⭐⭐ "could not be connected" only when the attempt has ended: ⛔ not while it is going on; it goes when the next one works', async () => {
    let fail!: () => void
    mock.phone.register.mockImplementationOnce(() => new Promise((_, no) => (fail = () => no(new Error('x')))))
    await open()
    expect(says()).toEqual([W6])
    fail()
    await settled()
    expect(says()).toEqual([W6, W9])
    await goes('background', 'active')
    expect(says()).toEqual([W6])
  })

  it('⭐ also when not even the address could be read, so that there is no note at all', async () => {
    mock.phone.read.mockRejectedValue(new Error('SERVICE_NOT_AVAILABLE'))
    await open()
    expect(says()).toEqual([W6, W9])
  })
})

describe('changing it', () => {
  it('⭐ the phone\'s settings and back: what is so now is shown and said aloud, both ways', async () => {
    await open()
    await press(SETTINGS)
    expect(mock.phone.openSettings).toHaveBeenCalledTimes(1)
    for (const [permission, line] of [[REFUSED, W7], [ON, W6]] as const) {
      mock.phone.permission = permission
      await goes('background', 'active')
      expect(says()).toEqual([line])
    }
    expect(mock.announce.mock.calls).toEqual([[W7], [W6]])
  })

  it('⭐ "turn on" asks Android, and the page then says on', async () => {
    mock.phone.permission = NEVER_ASKED
    await open()
    mock.phone.request.mockImplementation(async () => (mock.phone.permission = ON))
    await press(TURN_ON)
    expect([says(), buttons(), mock.phone.register.mock.calls.length]).toEqual([[W6], [SETTINGS], 1])
  })

  it('a phone that cannot open its settings: no error', async () => {
    mock.phone.openSettings.mockRejectedValue(new Error('x'))
    await open()
    await press(SETTINGS)
    expect(says()).toEqual([W6])
  })
})

describe('the entry on Home (AC 15, 17)', () => {
  it('⭐ opens the page; hidden on an iPhone and without the Firebase file', async () => {
    const view = render(createElement(AppNotificationsEntry))
    await press('ऐप की सूचनाएँ')
    expect(mock.push.mock.calls).toEqual([['/(settings)/app-notifications']])
    mock.phone.available = false
    view.rerender(createElement(AppNotificationsEntry, { key: 'again' }))
    expect(buttons()).toEqual([])
  })

  it('⭐ stands on Home, directly above the language: without this line no test here would notice that it is gone', () => {
    const home = readFileSync(join(process.cwd(), 'app/(tabs)/index.tsx'), 'utf-8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    expect(home).toMatch(/<AppNotificationsEntry \/>\s*<LanguageSettingsEntry \/>/)
  })
})
