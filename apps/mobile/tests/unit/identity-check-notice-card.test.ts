// @vitest-environment jsdom
// Story 3.13a (Task 3; AC4, DL1, DL3, DL6, DL7, DL10) — "We could not confirm your identity yet": the home card and its read,
// EXECUTED against a REAL `QueryClient` (production `retry: 1`, with a 10 ms `retryDelay` so a retry costs no wall-clock time —
// production waits ~1 s; ⛔ refetch on window focus / reconnect) and the REAL
// `t()` in BOTH locales ([[feedback_stub_must_call_not_transcribe]]). Stubbed: the transport, the session, the AppState listener,
// the navigator's focus and the tamagui primitives (the mock FORWARDS `accessible` / `accessibilityLabel` / `accessibilityRole` — #71 (d)).
// Native layout, Hindi wrapping and a real TalkBack still need the device pass (AC9 — a go-live leg).
import '@testing-library/jest-dom/vitest'
import { createElement, useEffect } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'
import { IDENTITY_CHECK_NOT_CONFIRMED_REASONS } from '@twt/contracts'

type Notice = { notice: { reason: string; resend?: 'available' | 'sent' | null } | null; waiting?: boolean }

const mock = vi.hoisted(() => ({
  session: { memberId: 'm-1', pariwarId: 'p-1' } as { memberId: string; pariwarId: string } | null,
  get: vi.fn<() => Promise<Notice>>(),
  appState: new Set<(state: string) => void>(),
  focus: new Set<() => void>(),
  push: vi.fn(),
  locale: 'en' as 'en' | 'hi',
}))

vi.mock('../../lib/member-api', () => ({ memberAuth: { memberIdentityCheckNotice: () => mock.get() } }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return { useT: () => (key: string, params?: Record<string, unknown>) => t(key, params as never, { locale: mock.locale, namespace: 'common' }) }
})
vi.mock('react-native', () => ({
  AppState: {
    addEventListener: (_type: 'change', fn: (state: string) => void) => {
      mock.appState.add(fn)
      return { remove: () => void mock.appState.delete(fn) }
    },
  },
}))
vi.mock('expo-router', () => ({
  useRouter: () => ({ push: mock.push }),
  useFocusEffect: (cb: () => void) => {
    useEffect(() => {
      mock.focus.add(cb)
      cb()
      return () => void mock.focus.delete(cb)
    }, [cb])
  },
}))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  // Story 3.16a — the container ALSO forwards `accessible` / `accessibilityLabel` (the re-send card's text group is ONE accessible element).
  const container = ({ children, testID, accessible, accessibilityLabel }: { children?: React.ReactNode; testID?: string; accessible?: boolean; accessibilityLabel?: string }) =>
    createElement('div', { 'data-testid': testID, 'data-accessible': accessible === undefined ? undefined : String(accessible), 'aria-label': accessibilityLabel }, children)
  return {
    Text: ({ children }: { children?: React.ReactNode }) => createElement('p', null, children),
    YStack: container,
    Button: (p: { children: React.ReactNode; onPress?: () => void; testID?: string; accessible?: boolean; accessibilityLabel?: string; accessibilityRole?: string }) =>
      createElement(
        'button',
        {
          onClick: p.onPress,
          'data-testid': p.testID,
          'data-accessible': p.accessible === undefined ? undefined : String(p.accessible),
          'aria-label': p.accessibilityLabel,
          'data-role': p.accessibilityRole,
        },
        p.children,
      ),
  }
})

import {
  IDENTITY_CHECK_HELP_HREF,
  IDENTITY_CHECK_SEND_PHOTOS_HREF,
  IdentityCheckNoticeCard,
} from '../../components/identity-check/IdentityCheckNoticeCard'
import {
  IDENTITY_CHECK_NOTICE_CACHE_OPTIONS,
  clearIdentityCheckNoticeCache,
  identityCheckNoticeKey,
} from '../../components/identity-check/useIdentityCheckNoticeQuery'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'
import { CALL_TIMEOUT_MS } from '../../lib/with-timeout'

/** ⭐ The reason → how-key map AS RULED (`-508` Q2 (ii)) — a LITERAL, ⛔ read back from the export. */
const HOW_KEY = {
  details_do_not_match: 'identity_check.notice.how_details',
  photo_does_not_match: 'identity_check.notice.how',
  no_document_shown: 'identity_check.notice.how',
  member_not_reached: 'identity_check.notice.how_not_reached',
  // Story 3.16 (DL10, AC 12 — an expected edit: the iteration gains route E's two reasons; `-531` Q1 (a) keeps the existing how-line).
  documents_unreadable: 'identity_check.notice.how',
  aadhaar_number_visible: 'identity_check.notice.how',
} as const
const REASONS = Object.keys(HOW_KEY) as (keyof typeof HOW_KEY)[]
const HOW_KEYS = ['identity_check.notice.how', 'identity_check.notice.how_not_reached', 'identity_check.notice.how_details'] as const
const tr = (key: string, locale: 'en' | 'hi') => realT(key, undefined, { locale, namespace: 'common' })

const notice = (reason: string): Notice => ({ notice: { reason } })
// The PRODUCTION shape (`waiting` is a required boolean on the wire — contract `identity-check-notice.ts`): a member with no card gets
// `{ notice: null, waiting: false }` (code review R2c-P3 — the retry control used to seed `{ notice: null }`, a shape the server never sends).
const NONE: Notice = { notice: null, waiting: false }
const held = () => {
  let settle: (v: Notice) => void = () => undefined
  let fail: (e: unknown) => void = () => undefined
  const p = new Promise<Notice>((res, rej) => {
    settle = res
    fail = rej
  })
  return { p, settle, fail }
}
const foreground = (state = 'active') => act(() => { for (const fn of mock.appState) fn(state) })
const focus = () => act(() => { for (const fn of mock.focus) fn() })

let client: QueryClient
const app = () =>
  render(createElement(QueryClientProvider, { client }, createElement(IdentityCheckNoticeCard)))
const card = () => screen.queryByTestId('identity-check-notice-card')

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 10, refetchOnWindowFocus: false, refetchOnReconnect: false } } })
  mock.session = { memberId: 'm-1', pariwarId: 'p-1' }
  mock.get.mockReset()
  mock.appState.clear()
  mock.focus.clear()
  mock.push.mockClear()
  mock.locale = 'en'
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  client.clear()
})

describe('<IdentityCheckNoticeCard> renders NOTHING unless a SUCCESSFUL read carries a notice (DL6)', () => {
  it('while loading (the read held open), then the card once it settles with a notice (the control)', async () => {
    const h = held()
    mock.get.mockReturnValueOnce(h.p)
    const { container } = app()
    expect(container).toBeEmptyDOMElement()
    await act(async () => h.settle(notice('photo_does_not_match')))
    await waitFor(() => expect(card()).not.toBeNull())
  })

  it('⭐ a FAILED FIRST read — no notice held — is retried ONCE: a cold-start blip still shows the card (R2-D2; mutation: `retry: false`)', async () => {
    const retry = held()
    mock.get.mockRejectedValueOnce(new Error('network')).mockReturnValueOnce(retry.p)
    const { container } = app()
    expect(container).toBeEmptyDOMElement() // the first read is in flight
    await waitFor(() => expect(mock.get).toHaveBeenCalledTimes(2)) // the first read FAILED; its one retry is now out (held open)
    expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.fetchFailureCount).toBe(1)
    expect(container).toBeEmptyDOMElement() // ⛔ shown after the failure, while the retry is out: `isSuccess` is false, no notice held
    await act(async () => retry.settle(notice('details_do_not_match')))
    await waitFor(() => expect(card()).not.toBeNull())
    expect(mock.get).toHaveBeenCalledTimes(2) // the first read + its one retry, ⛔ a third
  })

  it('on an error (after the ONE first-read retry — ⛔ a third attempt), and on `notice: null`', async () => {
    mock.get.mockRejectedValue(new Error('503'))
    const a = app()
    await waitFor(() => expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('error'))
    expect(mock.get).toHaveBeenCalledTimes(2)
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    mock.get.mockReset()
    mock.get.mockResolvedValueOnce(NONE)
    const b = app()
    await waitFor(() => expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('success'))
    expect(b.container).toBeEmptyDOMElement()
  })

  it('⭐ the STALE-DATA leg — a re-read that FAILS after a success with a notice hides the card (TanStack keeps the old data; mutation: a guard on `data?.notice` alone)', async () => {
    mock.get.mockResolvedValueOnce(notice('details_do_not_match'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    const h = held()
    mock.get.mockReturnValueOnce(h.p)
    await focus()
    expect(card()).not.toBeNull() // in flight with data: still `success`
    await act(async () => h.fail(new Error('network')))
    await waitFor(() => expect(card()).toBeNull())
    expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('error')
    expect(client.getQueryData(identityCheckNoticeKey('p-1', 'm-1'))).toEqual(notice('details_do_not_match')) // the data is KEPT
    // ⭐ and it is NOT retried while a notice is held (AC4 — a retry would keep `isSuccess` true past the deadline): well past the
    // 10 ms `retryDelay`, still exactly two reads (mutation: retry whatever is held — a third read appears).
    await act(async () => {
      await new Promise((r) => setTimeout(r, 120))
    })
    expect(mock.get).toHaveBeenCalledTimes(2)
    expect(card()).toBeNull()
  })

  it('⭐ a re-read that FAILS while `notice: null` is held IS retried once (nothing is showing): a notice recorded meanwhile appears (R3-P1; mutation: retry only when nothing is held at all)', async () => {
    mock.get.mockResolvedValueOnce(NONE)
    app()
    await waitFor(() => expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('success'))
    expect(card()).toBeNull()
    mock.get.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(notice('member_not_reached'))
    await focus()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(mock.get).toHaveBeenCalledTimes(3) // mount + the failed re-read + its one retry
  })

  it('⭐ a re-read that HANGS past `CALL_TIMEOUT_MS` hides it despite the production client default `retry: 1`', async () => {
    expect(client.getDefaultOptions().queries?.retry).toBe(1)
    mock.get.mockResolvedValueOnce(notice('no_document_shown'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    mock.get.mockReturnValueOnce(new Promise<Notice>(() => undefined))
    await foreground('active')
    // TanStack notifies on a `setTimeout(0)` — faked too — so each step drains a few fake ticks.
    const drain = async () => {
      for (let i = 0; i < 5; i += 1) {
        await act(async () => {
          await Promise.resolve()
          vi.advanceTimersByTime(1)
        })
      }
    }
    await act(async () => {
      vi.advanceTimersByTime(CALL_TIMEOUT_MS - 10)
    })
    await drain()
    expect(card()).not.toBeNull() // the control: ⛔ hidden before the bound (5 ms short of it)
    await act(async () => {
      vi.advanceTimersByTime(10)
    })
    await drain()
    expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('error')
    expect(card()).toBeNull()
    await act(async () => {
      vi.advanceTimersByTime(CALL_TIMEOUT_MS * 2)
    })
    await drain()
    expect(mock.get).toHaveBeenCalledTimes(2) // mount + one re-read; ⛔ retry after the deadline
  })
})

describe('the words — the REAL `t()`, each reason, both locales (DL3, DL7)', () => {
  it('⭐ Story 3.16 (AC 12) — the rendered reasons are EVERY reason the notice contract can carry (⛔ a reason with no card leg)', () => {
    expect([...REASONS].sort()).toEqual([...IDENTITY_CHECK_NOT_CONFIRMED_REASONS].sort())
  })
  for (const locale of ['en', 'hi'] as const) {
    for (const reason of REASONS) {
      it(`[${locale}] ${reason}: the title, exactly ONE reason line (its own), exactly ONE how line (the map's), the action words; ONE button whose label carries all four`, async () => {
        mock.locale = locale
        mock.get.mockResolvedValueOnce(notice(reason))
        app()
        await waitFor(() => expect(card()).not.toBeNull())
        const text = card()!.textContent!
        const title = tr('identity_check.notice.title', locale)
        const reasonLine = tr(`identity_check.notice.reason.${reason}`, locale)
        const how = tr(HOW_KEY[reason], locale)
        const action = tr('identity_check.notice.ask_help', locale)
        expect(screen.getByText(title)).toBeInTheDocument()
        expect(screen.getByText(reasonLine)).toBeInTheDocument()
        expect(screen.getByText(how)).toBeInTheDocument()
        expect(screen.getByText(action)).toBeInTheDocument()
        for (const other of REASONS.filter((r) => r !== reason)) {
          expect(text).not.toContain(tr(`identity_check.notice.reason.${other}`, locale))
        }
        for (const otherHow of HOW_KEYS.filter((k) => k !== HOW_KEY[reason])) {
          expect(screen.queryByText(tr(otherHow, locale))).toBeNull()
        }
        // DL10 — the whole card is ONE button; its label REPLACES the children for TalkBack (read once).
        const buttons = screen.getAllByRole('button')
        expect(buttons).toHaveLength(1)
        expect(buttons[0]).toHaveAttribute('data-role', 'button')
        expect(buttons[0]).toHaveAttribute('data-accessible', 'true') // family 13 (a) — the labelled container is an accessibility element (R2-P1)
        expect(buttons[0]).toHaveAttribute('aria-label', `${title}. ${reasonLine} ${how} ${action}`)
      })
    }
  }

  it('the mock reports `accessible` honestly — a Button WITHOUT the prop carries no `data-accessible` (the control for the card\'s assertion)', async () => {
    const { Button } = await import('tamagui')
    const { container } = render(createElement(Button, { testID: 'plain' }))
    expect(container.querySelector('[data-testid="plain"]')).not.toBeNull()
    expect(container.querySelector('[data-testid="plain"]')).not.toHaveAttribute('data-accessible')
  })

  it('the two locales are DISTINCT (the real `t()` is called — a key stub would make them equal)', () => {
    for (const key of ['identity_check.notice.title', ...HOW_KEYS]) expect(tr(key, 'hi')).not.toBe(tr(key, 'en'))
  })
})

describe('the re-read removes the card — mount, home-tab focus, AppState `active` (N6)', () => {
  it('⭐ on MOUNT: a fresh mount re-reads (⛔ the cached notice) and a `null` shows nothing in the tick it settles', async () => {
    mock.get.mockResolvedValueOnce(notice('photo_does_not_match'))
    const first = app()
    await waitFor(() => expect(card()).not.toBeNull())
    first.unmount()
    // `gcTime: 0` — the notice is removed from the client once nothing observes it (⛔ kept for the next mount).
    await waitFor(() => expect(client.getQueryCache().find({ queryKey: identityCheckNoticeKey('p-1', 'm-1') })).toBeUndefined())
    const h = held()
    mock.get.mockReturnValueOnce(h.p)
    const second = app()
    expect(second.container).toBeEmptyDOMElement() // gcTime 0 — ⛔ the old notice on the new mount
    await act(async () => h.settle(NONE))
    await waitFor(() => expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('success'))
    expect(card()).toBeNull()
    expect(mock.get).toHaveBeenCalledTimes(2)
  })

  it('⭐ on home-tab FOCUS: staff confirmed meanwhile ⇒ gone in the tick the re-read settles (the home tab is ⛔ remounted)', async () => {
    mock.get.mockResolvedValueOnce(notice('details_do_not_match'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    const h = held()
    mock.get.mockReturnValueOnce(h.p)
    await focus()
    expect(mock.get).toHaveBeenCalledTimes(2)
    expect(card()).not.toBeNull() // the control: shown while the re-read is in flight
    await act(async () => h.settle(NONE))
    await waitFor(() => expect(card()).toBeNull())
  })

  it('⭐ on AppState `active` (⛔ on `background` / `inactive`): gone in the tick the re-read settles', async () => {
    mock.get.mockResolvedValueOnce(notice('member_not_reached'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    await foreground('background')
    await foreground('inactive')
    expect(mock.get).toHaveBeenCalledTimes(1)
    const h = held()
    mock.get.mockReturnValueOnce(h.p)
    await foreground('active')
    expect(mock.get).toHaveBeenCalledTimes(2)
    expect(card()).not.toBeNull() // the control: shown while the re-read is in flight
    await act(async () => h.settle(NONE))
    await waitFor(() => expect(card()).toBeNull())
  })

  it('a later NEW reason replaces the old one on the next re-read', async () => {
    mock.get.mockResolvedValueOnce(notice('no_document_shown')).mockResolvedValueOnce(notice('member_not_reached'))
    app()
    await waitFor(() => expect(screen.getByText(tr('identity_check.notice.reason.no_document_shown', 'en'))).toBeInTheDocument())
    await focus()
    await waitFor(() => expect(screen.getByText(tr('identity_check.notice.reason.member_not_reached', 'en'))).toBeInTheDocument())
    expect(screen.queryByText(tr('identity_check.notice.reason.no_document_shown', 'en'))).toBeNull()
  })

  it('⛔ a read with no session (disabled) — ⛔ refetched on focus or foreground', async () => {
    mock.session = null
    const { container } = app()
    await foreground('active')
    await focus()
    expect(mock.get).not.toHaveBeenCalled()
    expect(container).toBeEmptyDOMElement()
  })
})

describe('the cache (N6, F7) and the action (DL8)', () => {
  it('⭐ `{ gcTime: 0, staleTime: 0 }`, keyed by (pariwarId, memberId); the app\'s dehydration filter keeps it OUT of the phone\'s storage (with the control that a default query is kept)', async () => {
    expect(IDENTITY_CHECK_NOTICE_CACHE_OPTIONS).toEqual({ gcTime: 0, staleTime: 0 })
    expect(identityCheckNoticeKey('p-1', 'm-1')).toEqual(['identity-check-notice', 'v1', 'p-1', 'm-1'])
    mock.get.mockResolvedValueOnce(notice('details_do_not_match'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    const q = client.getQueryCache().find({ queryKey: identityCheckNoticeKey('p-1', 'm-1') })!
    expect(q.options.gcTime).toBe(0)
    client.setQueryData(['some-default-query'], { x: 1 })
    const kept = dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS).queries.map((x) => x.queryKey[0])
    expect(kept).toContain('some-default-query') // the control
    expect(kept).not.toContain('identity-check-notice')
  })

  it('`clearIdentityCheckNoticeCache` removes every notice query (spied — `gcTime` would hide a missing removal)', async () => {
    mock.get.mockResolvedValueOnce(notice('details_do_not_match'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    const spy = vi.spyOn(client, 'removeQueries')
    clearIdentityCheckNoticeCache(client)
    expect(spy).toHaveBeenCalledWith({ queryKey: ['identity-check-notice'] })
    expect(client.getQueryCache().findAll({ queryKey: ['identity-check-notice'] })).toHaveLength(0)
  })

  it('⭐ pressing the card opens the help form with `kyc-trouble` preselected', async () => {
    mock.get.mockResolvedValueOnce(notice('photo_does_not_match'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    fireEvent.click(card()!)
    expect(mock.push).toHaveBeenCalledWith({ pathname: '/(helpdesk)/new', params: { category: 'kyc-trouble' } })
    expect(IDENTITY_CHECK_HELP_HREF).toEqual({ pathname: '/(helpdesk)/new', params: { category: 'kyc-trouble' } })
  })
})

// ── Story 3.16a (DL10; AC 11) — "the photos could not be read" while a re-send is offered or waits ─────────────────────────────

describe('Story 3.16a — the re-send card (DL10)', () => {
  const withResend = (reason: string, resend: 'available' | 'sent' | null): Notice => ({ notice: { reason, resend } })
  const texts = () => [...(card()?.querySelectorAll('p') ?? [])].map((p) => p.textContent)

  for (const locale of ['en', 'hi'] as const) {
    it(`⭐ [${locale}] \`available\`: the title, the reason, the RULED new how line — read ONCE as one group — then TWO buttons, each by its label`, async () => {
      mock.locale = locale
      mock.get.mockResolvedValueOnce(withResend('documents_unreadable', 'available'))
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      const title = tr('identity_check.notice.title', locale)
      const reason = tr('identity_check.notice.reason.documents_unreadable', locale)
      const how = tr('identity_check.notice.how_resend', locale)
      const group = screen.getByTestId('identity-check-notice-text')
      expect(group).toHaveAttribute('data-accessible', 'true')
      expect(group).toHaveAttribute('aria-label', `${title}. ${reason} ${how}`)
      expect(texts().slice(0, 3)).toEqual([title, reason, how])
      expect(texts()).not.toContain(tr('identity_check.notice.how', locale)) // ⛔ the meeting line
      expect(screen.getAllByRole('button')).toHaveLength(2)
      expect(screen.getByTestId('identity-check-notice-send-photos')).toHaveAttribute('aria-label', tr('identity_check.notice.send_photos', locale))
      expect(screen.getByTestId('identity-check-notice-ask-help')).toHaveAttribute('aria-label', tr('identity_check.notice.ask_help', locale))
    })

    it(`⭐ [${locale}] \`sent\` (PQ2 B): the title, ONE line in place of the reason and the how line, and "Ask for help" only`, async () => {
      mock.locale = locale
      mock.get.mockResolvedValueOnce(withResend('documents_unreadable', 'sent'))
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      const title = tr('identity_check.notice.title', locale)
      const sent = tr('identity_check.notice.photos_sent', locale)
      expect(screen.getByTestId('identity-check-notice-text')).toHaveAttribute('aria-label', `${title}. ${sent}`)
      expect(texts()).toEqual([title, sent, tr('identity_check.notice.ask_help', locale)])
      expect(screen.getAllByRole('button')).toHaveLength(1)
      expect(screen.queryByTestId('identity-check-notice-send-photos')).toBeNull()
    })
  }

  it('⭐ "Send new photos" opens the re-send route; "Ask for help" opens the help form as today', async () => {
    mock.get.mockResolvedValueOnce(withResend('documents_unreadable', 'available'))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    fireEvent.click(screen.getByTestId('identity-check-notice-send-photos'))
    expect(mock.push).toHaveBeenLastCalledWith(IDENTITY_CHECK_SEND_PHOTOS_HREF)
    expect(IDENTITY_CHECK_SEND_PHOTOS_HREF).toBe('/(identity)/send-photos')
    fireEvent.click(screen.getByTestId('identity-check-notice-ask-help'))
    expect(mock.push).toHaveBeenLastCalledWith(IDENTITY_CHECK_HELP_HREF)
  })

  it('⭐ `resend: null` and a notice with NO `resend` field render "could not be read" EXACTLY as before — the ONE-button card, the meeting line', async () => {
    for (const n of [withResend('documents_unreadable', null), notice('documents_unreadable')]) {
      mock.get.mockReset()
      mock.get.mockResolvedValueOnce(n)
      const r = app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(screen.getAllByRole('button')).toHaveLength(1)
      expect(card()).toHaveAttribute('aria-label', `${tr('identity_check.notice.title', 'en')}. ${tr('identity_check.notice.reason.documents_unreadable', 'en')} ${tr('identity_check.notice.how', 'en')} ${tr('identity_check.notice.ask_help', 'en')}`)
      r.unmount()
      client.clear()
    }
  })

  it('⭐ every OTHER reason ignores `resend` (even a wrong `available`): the one-button card with its own how line', async () => {
    for (const reason of REASONS.filter((r) => r !== 'documents_unreadable')) {
      mock.get.mockReset()
      mock.get.mockResolvedValueOnce(withResend(reason, 'available'))
      const r = app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(screen.getAllByRole('button'), reason).toHaveLength(1)
      expect(screen.queryByTestId('identity-check-notice-send-photos')).toBeNull()
      expect(texts()).toContain(tr(HOW_KEY[reason], 'en'))
      r.unmount()
      client.clear()
    }
  })
})

// ── Story 3.14 (`2026-12-12-584` Q2 (b) A) — the WAITING card ────────────────────────────────────────────────────────────
describe('Story 3.14 — the waiting card (`waiting: true`, ⛔ notice)', () => {
  const waitingCard = () => screen.queryByTestId('identity-check-waiting-card')

  it.each(['en', 'hi'] as const)('⭐ renders the ruled title, the 26 November "how" line and "Ask for help" through the real `t()` (%s); ONE button, read once', async (locale) => {
    mock.locale = locale
    mock.get.mockResolvedValue({ notice: null, waiting: true })
    app()
    await waitFor(() => expect(waitingCard()).not.toBeNull())
    const title = tr('identity_check.waiting.title', locale)
    const how = tr('identity_check.notice.how', locale)
    const action = tr('identity_check.notice.ask_help', locale)
    expect(waitingCard()).toHaveTextContent(title)
    expect(waitingCard()).toHaveTextContent(how)
    expect(waitingCard()).toHaveAttribute('aria-label', `${title}. ${how} ${action}`)
    expect(waitingCard()).toHaveAttribute('data-accessible', 'true')
    expect(card()).toBeNull()
    fireEvent.click(waitingCard()!)
    expect(mock.push).toHaveBeenCalledWith(IDENTITY_CHECK_HELP_HREF)
  })

  it('the ruled words, verbatim (`-584` Q2 (b) A)', () => {
    expect(tr('identity_check.waiting.title', 'en')).toBe("Your family can receive your colleagues' support once your identity is confirmed")
    expect(tr('identity_check.waiting.title', 'hi')).toBe('पहचान की पुष्टि के बाद आपके परिवार को साथियों का सहयोग मिल सकेगा')
  })

  it('a notice wins: a member staff could ⛔ confirm sees the notice card ONLY (even if a server sent `waiting: true`)', async () => {
    mock.get.mockResolvedValue({ notice: { reason: 'member_not_reached', resend: null }, waiting: true })
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(waitingCard()).toBeNull()
  })

  it('NOTHING for `waiting: false`, a MISSING `waiting`, or a failed read', async () => {
    mock.get.mockResolvedValueOnce({ notice: null, waiting: false })
    const a = app()
    await waitFor(() => expect(mock.get).toHaveBeenCalled())
    await act(async () => undefined)
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    client.clear()
    mock.get.mockResolvedValueOnce(NONE)
    const b = app()
    await act(async () => undefined)
    expect(b.container).toBeEmptyDOMElement()
    b.unmount()
    client.clear()
    mock.get.mockRejectedValue(new Error('503'))
    const c = app()
    await waitFor(() => expect(mock.get).toHaveBeenCalledTimes(4)) // one read + its one retry, after the two above
    expect(c.container).toBeEmptyDOMElement()
  })

  // Code review R1-P3: the waiting card is HELD with `notice: null` — the retry rule must treat it as held (a retry keeps
  // `isSuccess: true` and the old `waiting: true` past the deadline, so a member staff confirmed meanwhile keeps the card).
  it('⭐ a re-read that FAILS while the waiting card is held hides it and is ⛔ retried (R1-P3; mutation: the rule reads `notice` alone)', async () => {
    mock.get.mockResolvedValueOnce({ notice: null, waiting: true })
    app()
    await waitFor(() => expect(waitingCard()).not.toBeNull())
    const h = held()
    mock.get.mockReturnValueOnce(h.p)
    await focus()
    expect(waitingCard()).not.toBeNull() // in flight with data: still `success`
    await act(async () => h.fail(new Error('network')))
    await waitFor(() => expect(waitingCard()).toBeNull())
    expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('error')
    await act(async () => {
      await new Promise((r) => setTimeout(r, 120)) // well past the 10 ms `retryDelay`
    })
    expect(mock.get).toHaveBeenCalledTimes(2) // mount + the failed re-read; ⛔ a retry
    expect(waitingCard()).toBeNull()
  })

  it('⭐ a re-read that HANGS past `CALL_TIMEOUT_MS` while the waiting card is held hides it within the bound (R1-P3)', async () => {
    mock.get.mockResolvedValueOnce({ notice: null, waiting: true })
    app()
    await waitFor(() => expect(waitingCard()).not.toBeNull())
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    mock.get.mockImplementation(() => new Promise<Notice>(() => undefined))
    await foreground('active')
    // As the notice leg above: TanStack notifies on a faked `setTimeout(0)` — 5 fake ms per drain, inside the 10 ms margin.
    const drain = async () => {
      for (let i = 0; i < 5; i += 1) {
        await act(async () => {
          await Promise.resolve()
          vi.advanceTimersByTime(1)
        })
      }
    }
    await act(async () => {
      vi.advanceTimersByTime(CALL_TIMEOUT_MS - 10)
    })
    await drain()
    expect(waitingCard()).not.toBeNull() // the control: ⛔ hidden before the bound
    await act(async () => {
      vi.advanceTimersByTime(10)
    })
    await drain()
    expect(client.getQueryState(identityCheckNoticeKey('p-1', 'm-1'))?.status).toBe('error')
    expect(waitingCard()).toBeNull()
    expect(mock.get).toHaveBeenCalledTimes(2) // mount + one re-read; ⛔ retry after the deadline
  })

  it('the first-read retry is KEPT when nothing is held: a failed first read, retried, shows the waiting card (R1-P3 control)', async () => {
    mock.get.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ notice: null, waiting: true })
    app()
    await waitFor(() => expect(waitingCard()).not.toBeNull())
    expect(mock.get).toHaveBeenCalledTimes(2)
  })
})
