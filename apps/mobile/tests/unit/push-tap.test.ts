// @vitest-environment jsdom
// Story 5.15 (AC 9 to 11; DL7) — what a tap on a notice opens: the two PURE rules, and `usePushTap()` mounted over a router that remembers where it is.
// ⛔ Not proven here: what `useSegments()` really answers on a phone, and that Android hands an old tap over again (F16). Those need the emulator pass.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Phone, Tap } from './_phone'

const mock = vi.hoisted(() => ({
  phone: null as unknown as Phone,
  session: null as { memberId: string; pariwarId: string } | null,
  isLoading: false,
  segments: ['(tabs)'] as string[],
  went: [] as string[],
}))
const phoneFile = vi.hoisted(() => async () => {
  const p = await import('./_phone')
  mock.phone ??= p.createPhone()
  return p
})
vi.mock('expo-notifications', async () => (await phoneFile()).notifications(mock.phone))
vi.mock('../../lib/mmkv', async () => (await phoneFile()).mmkv(mock.phone))
vi.mock('../../lib/push-available', () => ({ pushAvailable: () => mock.phone.available }))
vi.mock('expo-router', () => {
  const router = Object.fromEntries(['push', 'dismissTo', 'navigate', 'replace'].map((how) => [how, (to: string) => void mock.went.push(`${how} ${to}`)]))
  return { useRouter: () => router, useSegments: () => mock.segments }
})
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: mock.isLoading }) }))

import { HOME, mayLeave, pageForLink, PUSH_TAP_KEY, restartPushTap, usePushTap } from '../../lib/push-tap'

const P = '11111111-1111-4111-8111-111111111111'
const ID = '22222222-2222-4222-8222-222222222222'
const POLL = `twt://p/${P}/polls/${ID}`
const A = { memberId: 'A', pariwarId: P }
const B = { memberId: 'B', pariwarId: P }
const tap = (identifier: string, deepLink?: unknown): Tap => ({ notification: { request: { identifier, content: { data: deepLink === undefined ? null : { deepLink } } } } })

describe('the page for a link (AC 9, 10, 12)', () => {
  it.each([
    ['a poll', POLL, `/(polls)/${ID}`],
    ['a moderation notice', `twt://p/${P}/membership`, '/(membership)'],
    ['a helpdesk reply (`-749` item 7: all else is Home)', `twt://p/${P}/tickets/${ID}`, HOME],
    ['a contribution reminder', `twt://p/${P}/contributions`, HOME],
    ['a payment', `twt://p/${P}/contributions/${ID}`, HOME],
    ['news, a drive opening', `twt://p/${P}/announcements/${ID}`, HOME],
    ['an old message (`renewals`)', `twt://p/${P}/renewals`, HOME],
    ['another Pariwar\'s poll', `twt://p/${ID}/polls/${ID}`, HOME],
    ['a poll without its id', `twt://p/${P}/polls`, HOME],
    ['⛔ a poll whose id is a path', `twt://p/${P}/polls/..%2F(contribution)%2Fpay`, HOME],
    ['⛔ a ticket called "new"', `twt://p/${P}/tickets/new`, HOME],
    ['a page of a later version', `twt://p/${P}/lottery/${ID}`, HOME],
    ['no link of ours', 'https://example.org/polls', HOME],
    ['none at all', null, HOME],
  ])('⭐ %s', (_what, link, page) => {
    expect(pageForLink(link, P)).toBe(page)
  })
})

describe('what a tap may leave (AC 11)', () => {
  // ⭐ Every screen of the app, from its files: a new one shows up here and is "no" until somebody says otherwise.
  const screens = (dir = 'app', at: string[] = []): string[][] =>
    readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? screens(join(dir, e.name), [...at, e.name]) : /^(_layout|\+)/.test(e.name) || !e.name.endsWith('.tsx') ? [] : [[...at, e.name.replace(/\.tsx$/, '')]],
    )
  it('⭐⭐ these and no others', () => {
    const all = screens().map((s) => (s.at(-1) === 'index' ? s.slice(0, -1) : s))
    expect(all.length).toBeGreaterThan(50)
    const of = (answer: string) => all.filter((s) => mayLeave(s) === answer).map((s) => s.join('/')).sort()
    expect(of('wait').filter((s) => s !== '' && !s.startsWith('(auth)/'))).toEqual([])
    expect(of('yes')).toEqual([
      '(contribution)/contributors', '(contribution)/drive/[driveToken]', '(contribution)/loop-timing-debug', '(contribution)/note/[id]',
      '(helpdesk)', '(polls)',
      '(settings)/announcement-channels', '(settings)/app-notifications', '(settings)/invite-teachers', '(settings)/language', '(settings)/notifications', '(settings)/telegram-notifications',
      '(tabs)', '(tabs)/panchayat', '(tabs)/sahyog', '(tabs)/shradhanjali',
    ])
  })
})

describe('a tap (AC 9 to 11)', () => {
  function App(): null {
    usePushTap()
    return null
  }
  const settled = () => act(async () => { for (let i = 0; i < 5; i += 1) await new Promise((r) => setTimeout(r, 0)) })
  let view: ReturnType<typeof render>
  /** The app as it is now: its session and the page in front. */
  const at = async (segments: string[], session: typeof mock.session = mock.session, isLoading = false) => {
    Object.assign(mock, { segments, session, isLoading })
    view.rerender(createElement(App))
    await settled()
  }
  const start = async (segments: string[], session: typeof mock.session, isLoading = false) => {
    Object.assign(mock, { segments, session, isLoading })
    view = render(createElement(App))
    await settled()
  }
  /** The phone tells the running app of a tap; it also keeps it as the last one, as the library does. */
  const tapped = async (t: Tap) => {
    mock.phone.lastTap = t
    act(() => { for (const l of [...mock.phone.tapListeners]) l(t) })
    await settled()
  }
  beforeEach(() => {
    mock.phone.reset()
    mock.went = []
    restartPushTap()
  })
  afterEach(cleanup)

  it('⭐ in front or behind: the poll opens once, also when both sources bring the same tap', async () => {
    await start(['(tabs)'], A)
    await tapped(tap('n1', POLL))
    await tapped(tap('n1', POLL))
    expect([mock.went, mock.phone.lastTap]).toEqual([[`push /(polls)/${ID}`], null])
    await tapped(tap('n2', POLL))
    expect(mock.went).toHaveLength(2)
  })

  it('⭐⭐ the app was closed: it waits for the session and for the launch path to leave, then opens the page', async () => {
    mock.phone.lastTap = tap('n1', POLL)
    await start([], null, true)
    await at([], A)
    expect(mock.went).toEqual([])
    await at(['(tabs)'])
    expect(mock.went).toEqual([`push /(polls)/${ID}`])
  })

  it('⭐⭐ F16 — the same tap after a new start of the app, or on return: nothing', async () => {
    mock.phone.lastTap = tap('n1', POLL)
    await start(['(tabs)'], A)
    cleanup()
    restartPushTap() // a new start: only what the phone stored is left
    mock.phone.lastTap = tap('n1', POLL)
    await start(['(tabs)'], A)
    expect(mock.went).toHaveLength(1)
    expect([...mock.phone.store]).toEqual([[PUSH_TAP_KEY, '["n1"]']]) // the identifier alone, ⛔ the link
  })

  it('⭐⭐ F16 — the tap that STARTED the app comes back, though others were tapped since (seen on the emulator): nothing', async () => {
    mock.phone.lastTap = tap('n1', POLL)
    await start(['(tabs)'], A)
    await tapped(tap('n2', `twt://p/${P}/membership`))
    expect(mock.went).toHaveLength(2)
    cleanup()
    restartPushTap()
    mock.phone.lastTap = tap('n1', POLL)
    await start(['(tabs)'], A)
    expect(mock.went).toHaveLength(2)
    await tapped(tap('n3', POLL)) // the control
    expect(mock.went).toHaveLength(3)
  })

  it('the list on the phone does not grow for ever, and a broken one is replaced', async () => {
    mock.phone.store.set(PUSH_TAP_KEY, '{broken')
    await start(['(tabs)'], A)
    for (let i = 0; i < 60; i += 1) await tapped(tap(`n${i}`, POLL))
    const kept = JSON.parse(mock.phone.store.get(PUSH_TAP_KEY)!) as string[]
    expect([kept.length, kept.at(-1)]).toEqual([50, 'n59'])
  })

  it('a phone that cannot store it: still once while the app runs', async () => {
    mock.phone.storeFails = true
    await start(['(tabs)'], A)
    await tapped(tap('n1', POLL))
    await tapped(tap('n1', POLL))
    expect(mock.went).toHaveLength(1)
  })

  it('⭐⭐ signed out: the login comes first, then the page', async () => {
    mock.phone.lastTap = tap('n1', POLL)
    await start(['(tabs)'], null)
    await at(['(auth)', 'login'], null)
    await at(['(auth)', 'otp'], A)
    expect(mock.went).toEqual([])
    await at(['(tabs)'])
    expect(mock.went).toEqual([`push /(polls)/${ID}`])
  })

  it.each([
    ['signs out', [null, A]],
    ['signs out, and another signs in', [null, B]],
    ['is replaced by another at once', [B]],
  ])('⭐ the member %s before the page could open: the link is dropped', async (_what, sessions) => {
    await start(['(auth)', 'otp'], A)
    await tapped(tap('n1', POLL))
    for (const s of sessions) await at(['(auth)', 'login'], s)
    await at(['(tabs)'])
    expect(mock.went).toEqual([])
    await tapped(tap('n2', POLL)) // the control
    expect(mock.went).toHaveLength(1)
  })

  it('⭐ tapped while signed out, and the first to sign in leaves again at once: not the next one\'s either', async () => {
    await start(['(auth)', 'login'], null)
    await tapped(tap('n1', POLL))
    for (const s of [A, null, B]) await at(['(auth)', 'otp'], s)
    await at(['(tabs)'])
    expect(mock.went).toEqual([])
  })

  it.each([
    ['paying', ['(contribution)', 'pay']],
    ['a claim', ['(claim)', 'relationship']],
    ['the signup', ['(signup)', 'tc']],
    ['one poll', ['(polls)', '[surveyId]']],
    ['the appeal', ['(membership)', 'appeal']],
    ['the membership page, with its form', ['(membership)']],
    ['Yogdaan Bahi, with its form', ['(contribution)', 'yogdaan']],
    ['one ticket', ['(helpdesk)', '[ticketId]']],
    ['a new ticket', ['(helpdesk)', 'new']],
    ['a page nobody thought of', ['(lottery)', 'form']],
  ])('⭐⭐ on %s it stays, and the tap does not wait for a better moment', async (_page, segments) => {
    await start(segments, A)
    await tapped(tap('n1', POLL))
    await at(['(tabs)'])
    expect(mock.went).toEqual([])
  })

  it.each<[string, string[], string[]]>([
    ['on the first tab: nothing to do', ['(tabs)'], []],
    ['on another tab: the first one', ['(tabs)', 'panchayat'], [`navigate ${HOME}`]],
    ['⛔ from a page above it: back to the Home that is there, not a second one', ['(settings)', 'language'], [`dismissTo ${HOME}`]],
  ])('⭐ Home, %s', async (_what, segments, went) => {
    await start(segments, A)
    await tapped(tap('n1', `twt://p/${P}/contributions`))
    expect(mock.went).toEqual(went)
  })

  it('the membership page is in front already: not a second one', async () => {
    await start(['(membership)'], A)
    await tapped(tap('n1', `twt://p/${P}/membership`))
    expect(mock.went).toEqual([])
  })

  it.each([undefined, 7, 'nonsense'])('a message whose link is %s: Home, no error', async (link) => {
    await start(['(settings)', 'language'], A)
    await tapped(tap('n1', link))
    expect(mock.went).toEqual([`dismissTo ${HOME}`])
  })

  it('AC 17 — a build without the Firebase file listens to nothing', async () => {
    mock.phone.available = false
    mock.phone.lastTap = tap('n1', POLL)
    await start(['(tabs)'], A)
    expect([mock.phone.tapListeners.size, mock.went]).toEqual([0, []])
  })
})
