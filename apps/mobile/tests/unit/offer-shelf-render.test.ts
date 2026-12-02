// @vitest-environment jsdom
// Story 12.3 (Task 8; AC11, AC5, AC6 client half, AC7; QE12 A, QE14, QE15, QE22, QE9) — the shelf, the interest form and the partner's-
// page step EXECUTED against a REAL QueryClient and the REAL `t()` (Hindi by default). Stubbed: the transport, the session, the router,
// react-native (ScrollView, AppState), tamagui (forwarding testID / disabled / onPress) and the opener.
//   · the shelf renders NOTHING while loading, on an error, or empty with no interest; with offers: the heading, each card in the app's
//     language, the member's own dates DD-MM-YYYY, "Show more" with a page-2 failure said beside it, the interests link only when
//     `has_interests`; `card_shown` once per partner_form card per shelf load (⛔ per re-render, ⛔ for trust_sends);
//   · the form: a NULL language is a required choice (the button stays off until picked); the body carries the digest, `agreed` and the
//     choice, ⛔ a lead id; a timeout is an UNKNOWN outcome and "Check again" reuses the SAME key; details changed ⇒ said + reloaded;
//   · the step: `card_opened` on open; Continue ⇒ the server's URL opened ONCE; the AppState listener is attached BEFORE the open;
//     `came_back` once after background → active (an `inactive` blip does not count).
// Code review 2026-12-01 (P1, P3, P4, P5, P6, P8, P9, P14, P17, P13 (8)): every failure of the form by CODE (⛔ "gone" for anything but a 404;
// an unknown or busy answer KEEPS the key); the withdraw's 404 / busy / "Check again" legs; the step's name from the shelf CACHE (⛔ params;
// ⛔ the sentence with an empty name); Continue is one flight (Back during the call, a double tap, disabled after the open); the shelf is
// read again — since Story 12.4 only after its gate answered `true` again (the gate's own re-read is in `offer-section-render.test.ts`);
// the body carries the rendered `locale`; a recorded interest is announced; the outcome lines are
// SPOKEN once on each platform (`Platform.OS` is switchable, Android by default — the device pass); the interests list's second page.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'

const mock = vi.hoisted(() => ({
  locale: 'hi' as 'en' | 'hi',
  shelf: vi.fn(),
  interestForm: vi.fn(),
  showInterest: vi.fn(),
  partnerPage: vi.fn(),
  counts: vi.fn(),
  interests: vi.fn(),
  withdraw: vi.fn(),
  push: vi.fn(),
  back: vi.fn(),
  params: {} as Record<string, string>,
  open: vi.fn(),
  order: [] as string[],
  appStateListeners: new Set<(s: string) => void>(),
  focus: new Set<() => void>(),
  os: 'android' as 'ios' | 'android',
  session: { pariwarId: 'p-1', memberId: 'm-1' } as { pariwarId: string; memberId: string } | null,
  buttons: {} as Record<string, Record<string, unknown>>,
  appStateCurrent: 'active',
  beforeRemove: null as ((e: { preventDefault: () => void }) => void) | null,
  backWhilePrevented: 0,
  announce: vi.fn(),
}))

vi.mock('../../lib/offers-api', () => ({
  offersApi: {
    shelf: (...a: unknown[]) => mock.shelf(...a),
    interestForm: (...a: unknown[]) => mock.interestForm(...a),
    showInterest: (...a: unknown[]) => mock.showInterest(...a),
    partnerPage: (...a: unknown[]) => mock.partnerPage(...a),
    counts: (...a: unknown[]) => mock.counts(...a),
    interests: (...a: unknown[]) => mock.interests(...a),
    withdraw: (...a: unknown[]) => mock.withdraw(...a),
  },
}))
vi.mock('../../lib/announce', () => ({ announce: (...a: unknown[]) => mock.announce(...a) }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
// The real modules reach expo-crypto / expo-secure-store (`__DEV__` ⛔ defined under vitest) — the house mocks.
vi.mock('../../lib/idempotency-key', () => {
  let n = 0
  return { newIdempotencyKey: () => `00000000-0000-4000-8000-${String((n += 1)).padStart(12, '0')}` }
})
vi.mock('../../components/known-people/useKnownPeopleQueries', () => {
  class KnownPeopleReadTimeout extends Error {}
  return {
    KnownPeopleReadTimeout,
    withReadTimeout: <T,>(signal: AbortSignal | undefined, read: (s: AbortSignal) => Promise<T>) => read(signal ?? new AbortController().signal),
  }
})
vi.mock('../../lib/partner-form-link', () => ({
  openPartnerForm: (url: string) => {
    mock.order.push('open')
    return mock.open(url)
  },
}))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) =>
      t(key, params as never, { locale: mock.locale, namespace: opts?.namespace ?? 'common' }),
    useLocale: () => ({ locale: mock.locale }),
  }
})
// The REAL contract (the device pass caught it): `back` runs every `beforeRemove` listener first; one that calls `preventDefault`
// swallows the navigation — the mock counts a back attempted while a listener prevented it.
vi.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    addListener: (_event: string, fn: (e: { preventDefault: () => void }) => void) => {
      mock.beforeRemove = fn
      return () => (mock.beforeRemove = null)
    },
  }),
}))
vi.mock('expo-router', async () => {
  const { createElement, useEffect } = await import('react')
  return {
    // The navigator's focus: the callback runs when the screen gains focus — on mount, and again on each `focus()` below.
    useFocusEffect: (cb: () => void) => {
      useEffect(() => {
        mock.focus.add(cb)
        cb()
        return () => void mock.focus.delete(cb)
      }, [cb])
    },
    useRouter: () => ({
      push: mock.push,
      replace: vi.fn(),
      back: (...a: unknown[]) => {
        let prevented = false
        mock.beforeRemove?.({ preventDefault: () => (prevented = true) })
        if (prevented) {
          mock.backWhilePrevented += 1
          return undefined
        }
        return mock.back(...a)
      },
    }),
    useLocalSearchParams: () => mock.params,
    Stack: { Screen: () => createElement('span') },
  }
})
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
    AppState: {
      get currentState() {
        return mock.appStateCurrent
      },
      addEventListener: (_e: string, fn: (s: string) => void) => {
        mock.order.push('listen')
        mock.appStateListeners.add(fn)
        return { remove: () => void mock.appStateListeners.delete(fn) }
      },
    },
    Platform: {
      get OS() {
        return mock.os
      },
    },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  return {
    YStack: box,
    XStack: box,
    // `data-live` ⇒ an Android live region (what the AnnouncedText's `Text` carries); `data-text` / `data-shrink` ⇒ the label's own `Text`.
    Text: (p: { children?: React.ReactNode; testID?: string; accessibilityLiveRegion?: string; text?: string; shrink?: number }) =>
      createElement('p', { 'data-testid': p.testID, 'data-live': p.accessibilityLiveRegion, 'data-text': p.text, 'data-shrink': p.shrink }, p.children),
    // The mock RECORDS every Button's props by testID, so a leg can read `noTextWrap`, `accessibilityLabel` and the like.
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessibilityRole?: string; accessibilityLabel?: string; accessibilityState?: { disabled?: boolean } }) => {
      if (p.testID) mock.buttons[p.testID] = p
      return createElement(
        'button',
        {
          onClick: p.onPress,
          disabled: p.disabled,
          'data-testid': p.testID,
          'data-role': p.accessibilityRole,
          'aria-label': p.accessibilityLabel,
          'aria-disabled': p.accessibilityState?.disabled === true ? 'true' : 'false',
        },
        p.children,
      )
    },
  }
})

import OfferInterestScreen from '../../app/(offers)/offer/[moduleId]/interest'
import OfferPartnerPageScreen from '../../app/(offers)/offer/[moduleId]/partner-page'
import { OfferShelf } from '../../components/offer-shelf/OfferShelf'
import OfferInterestsScreen from '../../app/(offers)/offer-interests'
import { offersShelfKey } from '../../components/offer-shelf/offers-cache'
import { WithdrawInterest } from '../../components/offer-shelf/WithdrawInterest'
import { CallTimeoutError } from '../../lib/with-timeout'

const tm = (key: string, params?: Record<string, unknown>) => realT(key, params as never, { locale: mock.locale, namespace: 'marketplace' })
const PF = '11111111-1111-4111-8111-111111111111'
const TS = '22222222-2222-4222-8222-222222222222'
const TS2 = '33333333-3333-4333-8333-333333333333'
const item = (id: string, route: 'trust_sends' | 'partner_form', interest: { shown_at: string; withdrawn_at: string | null } | null = null) => ({
  module_id: id,
  lead_route: route,
  partner_name_en: 'LIC',
  partner_name_hi: 'एलआईसी',
  name_en: `Offer ${id.slice(0, 2)}`,
  name_hi: `ऑफ़र ${id.slice(0, 2)}`,
  description_en: 'About',
  description_hi: 'विवरण',
  interest,
})
const never = <T,>() => new Promise<T>(() => undefined)
/** A promise settled from the test (a call held open, then answered). */
const deferred = <T,>() => {
  let resolve: (v: T) => void = () => undefined
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}
/** The app's state changed (every listener — the shelf's and the step's). */
const appState = (next: string) => act(() => void [...mock.appStateListeners].forEach((fn) => fn(next)))
const focusScreen = () => act(() => void [...mock.focus].forEach((fn) => fn()))
const shelfPage = (items: ReturnType<typeof item>[], next: string | null = null, hasInterests = false) => ({ items, next_cursor: next, has_interests: hasInterests })
/** The shelf's cache as the home tab's observer holds it while the step is pushed over it. */
const seedShelf = (items: ReturnType<typeof item>[]) =>
  client.setQueryData(offersShelfKey('p-1', 'm-1'), { pages: [shelfPage(items)], pageParams: [undefined] })

let client: QueryClient
const app = (el: React.ReactElement) => render(createElement(QueryClientProvider, { client }, el))
/** Story 12.4 — the shelf as `OfferSection` mounts it: the counted set it owns (one per test, kept across re-renders) and the gate's
 *  `dataUpdatedAt` (a change = the gate has just answered `true` again). */
let shownSet = new Set<string>()
const shelfEl = (gateUpdatedAt = 0) => createElement(OfferShelf, { shown: shownSet, gateUpdatedAt })

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
  mock.locale = 'hi'
  mock.params = {}
  mock.order = []
  mock.appStateListeners.clear()
  mock.focus.clear()
  mock.os = 'android'
  mock.session = { pariwarId: 'p-1', memberId: 'm-1' }
  mock.buttons = {}
  mock.appStateCurrent = 'active'
  mock.beforeRemove = null
  mock.backWhilePrevented = 0
  for (const f of [mock.shelf, mock.interestForm, mock.showInterest, mock.partnerPage, mock.counts, mock.interests, mock.withdraw, mock.push, mock.back, mock.open, mock.announce]) f.mockReset()
  mock.counts.mockResolvedValue(undefined)
  shownSet = new Set<string>()
})
afterEach(() => cleanup())

describe('the shelf on the home (QE22, AC11)', () => {
  it('renders NOTHING while loading, on an error, or empty with no interest', async () => {
    mock.shelf.mockImplementation(() => never())
    const a = app(shelfEl())
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    mock.shelf.mockRejectedValue(new Error('down'))
    const b = app(shelfEl())
    await waitFor(() => expect(mock.shelf).toHaveBeenCalled())
    await act(async () => undefined)
    expect(b.container).toBeEmptyDOMElement()
    b.unmount()
    mock.shelf.mockResolvedValue({ items: [], next_cursor: null, has_interests: false })
    const c = app(shelfEl())
    await waitFor(() => expect(mock.shelf).toHaveBeenCalledTimes(3))
    await act(async () => undefined)
    expect(c.container).toBeEmptyDOMElement()
    expect(screen.queryByText(tm('shelf.heading'))).toBeNull()
  })

  it('the heading, the cards in Hindi, the member\'s own dates DD-MM-YYYY, the interests link; card_shown ONCE per partner_form card', async () => {
    mock.shelf.mockResolvedValueOnce({
      items: [
        item(PF, 'partner_form'),
        item(TS, 'trust_sends', { shown_at: '2026-11-03', withdrawn_at: null }),
        item(TS2, 'trust_sends', { shown_at: '2026-11-03', withdrawn_at: '2026-11-05' }),
      ],
      next_cursor: 'c2',
      has_interests: true,
    })
    const r = app(shelfEl())
    expect(await screen.findByText(tm('shelf.heading'))).toBeInTheDocument()
    expect(screen.getByText('ऑफ़र 11')).toBeInTheDocument()
    expect(screen.getByTestId(`offer-shown-on-${TS}`)).toHaveTextContent(tm('interests.shownOn', { date: '03-11-2026' }))
    expect(screen.getByTestId(`offer-withdrawn-on-${TS2}`)).toHaveTextContent(tm('interests.withdrawnOn', { date: '05-11-2026' }))
    expect(screen.getByTestId(`offer-open-partner-${PF}`)).toHaveTextContent(tm('shelf.card.openPartnerPage', { partner: 'एलआईसी' }))
    expect(screen.getByTestId('offer-interests-link')).toHaveTextContent(tm('interests.title'))
    await waitFor(() => expect(mock.counts).toHaveBeenCalledTimes(1))
    expect(mock.counts).toHaveBeenCalledWith([{ module_id: PF, kind: 'card_shown' }])
    r.rerender(createElement(QueryClientProvider, { client }, shelfEl()))
    await act(async () => undefined)
    expect(mock.counts).toHaveBeenCalledTimes(1) // ⛔ per re-render (TR27)
    expect(JSON.stringify(document.body.innerHTML)).not.toMatch(/delivered|pending|failed/)
  })

  it('"Show more" fetches the next page; a page-2 failure is said BESIDE the button', async () => {
    const { ApiError } = await import('@twt/api-client')
    mock.shelf.mockResolvedValueOnce({ items: [item(PF, 'partner_form')], next_cursor: 'c2', has_interests: false })
    mock.shelf.mockRejectedValueOnce(new ApiError(400, 'module.cursor_invalid', 'x')) // a 4xx settles at once (retryOffers)
    app(shelfEl())
    fireEvent.click(await screen.findByTestId('offer-shelf-more'))
    expect(await screen.findByTestId('offer-shelf-more-error')).toHaveTextContent(tm('offers.loadFailed'))
    expect(mock.shelf).toHaveBeenLastCalledWith({ cursor: 'c2' }, expect.anything())
    const PF2 = '44444444-4444-4444-8444-444444444444'
    mock.shelf.mockResolvedValueOnce({ items: [item(TS, 'trust_sends'), item(PF2, 'partner_form')], next_cursor: null, has_interests: false })
    fireEvent.click(screen.getByTestId('offer-shelf-more'))
    expect(await screen.findByTestId(`offer-card-${TS}`)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByTestId('offer-shelf-more')).toBeNull())
    // card_shown: page 1's card ONCE, then ONLY page 2's new partner_form card — ⛔ page 1's again (once per card per shelf load).
    await waitFor(() => expect(mock.counts).toHaveBeenCalledTimes(2))
    expect(mock.counts.mock.calls).toEqual([[[{ module_id: PF, kind: 'card_shown' }]], [[{ module_id: PF2, kind: 'card_shown' }]]])
  })
})

describe('the interest form (QE5, QE8, QE9, QE10)', () => {
  const form = (preferred: 'hi' | 'en' | null) => ({
    module_id: TS,
    name_en: 'Home loan',
    name_hi: 'गृह ऋण',
    partner_name_en: 'HDFC',
    partner_name_hi: 'एचडीएफसी',
    details: { full_name: 'रीना कुमारी सिंह', mobile: '+919876543210', district: null, preferred_language: preferred },
    details_digest: 'a'.repeat(64),
    language_choice_required: preferred === null,
  })

  it('a NULL language is a required choice; the body carries the digest, agreed and the choice — ⛔ a lead id; the name WHOLE; no district ⇒ "Not recorded"', async () => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form(null))
    mock.showInterest.mockResolvedValue({ shown_at: '2026-12-01' })
    app(createElement(OfferInterestScreen))
    expect(await screen.findByTestId('offer-detail-name')).toHaveTextContent('रीना कुमारी सिंह')
    expect(screen.getByTestId('offer-detail-district')).toHaveTextContent(tm('interestForm.districtNone'))
    expect(screen.getByTestId('offer-partner-terms')).toHaveTextContent(tm('interestForm.partnerTerms', { partner: 'एचडीएफसी' }))
    expect(screen.getByTestId('offer-consent')).toHaveTextContent(tm('interestForm.consent', { partner: 'एचडीएफसी' }))
    const submit = screen.getByTestId('offer-submit')
    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-disabled', 'true') // what TalkBack is told — passed EXPLICITLY (device pass, 2026-12-01)
    fireEvent.click(screen.getByTestId('offer-language-en'))
    expect(submit).toBeEnabled()
    expect(submit).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(submit)
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(1))
    const [moduleId, body, key] = mock.showInterest.mock.calls[0] as [string, Record<string, unknown>, string]
    expect(moduleId).toBe(TS)
    // `locale` is the language the screen RENDERED the consent words in ('hi' here) — ⛔ the member's chosen contact language ('en').
    expect(body).toEqual({ details_digest: 'a'.repeat(64), agreed: true, locale: 'hi', preferred_language: 'en' })
    expect(key).toMatch(/[0-9a-f-]{36}/)
    await waitFor(() => expect(mock.back).toHaveBeenCalledTimes(1))
    expect(mock.backWhilePrevented).toBe(0) // the lock was lifted BEFORE leaving (device pass, 2026-12-01)
    // P17 — the recorded interest is SPOKEN (the line the card shows, the response's date) ONCE, BEFORE the form leaves.
    expect(mock.announce).toHaveBeenCalledTimes(1)
    expect(mock.announce).toHaveBeenCalledWith(tm('interests.shownOn', { date: '01-12-2026' }))
    expect(mock.announce.mock.invocationCallOrder[0]!).toBeLessThan(mock.back.mock.invocationCallOrder[0]!)
  })

  it('P6 — the body carries the locale the screen RENDERED the consent words in (English phone, no stored language ⇒ ⛔ the server\'s guess)', async () => {
    mock.locale = 'en'
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form(null))
    mock.showInterest.mockResolvedValue({ shown_at: '2026-12-01' })
    app(createElement(OfferInterestScreen))
    expect(await screen.findByTestId('offer-consent')).toHaveTextContent(tm('interestForm.consent', { partner: 'HDFC' }))
    fireEvent.click(screen.getByTestId('offer-language-hi')) // the contact language is a SEPARATE choice from the screen's
    fireEvent.click(screen.getByTestId('offer-submit'))
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(1))
    expect((mock.showInterest.mock.calls[0] as unknown[])[1]).toEqual({ details_digest: 'a'.repeat(64), agreed: true, locale: 'en', preferred_language: 'hi' })
    await waitFor(() => expect(mock.announce).toHaveBeenCalledWith(tm('interests.shownOn', { date: '01-12-2026' })))
  })

  it('a stored language is shown, ⛔ asked; a timeout is UNKNOWN and "Check again" reuses the SAME key; details changed ⇒ said and the form reloads', async () => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form('hi'))
    mock.showInterest.mockRejectedValueOnce(new CallTimeoutError(15_000))
    app(createElement(OfferInterestScreen))
    expect(await screen.findByTestId('offer-detail-language')).toBeInTheDocument()
    expect(screen.queryByTestId('offer-language-choice')).toBeNull()
    fireEvent.click(screen.getByTestId('offer-submit'))
    expect(await screen.findByTestId('offer-unknown')).toHaveTextContent(tm('offers.unknownOutcome'))
    // While the outcome is unknown, Back is HELD (the beforeRemove listener prevents it).
    let held = false
    mock.beforeRemove?.({ preventDefault: () => (held = true) })
    expect(held).toBe(true)
    const firstKey = (mock.showInterest.mock.calls[0] as string[])[2]
    expect((mock.showInterest.mock.calls[0] as unknown[])[1]).toEqual({ details_digest: 'a'.repeat(64), agreed: true, locale: 'hi' })
    const { ApiError } = await import('@twt/api-client')
    mock.showInterest.mockRejectedValueOnce(new ApiError(409, 'module.details_changed', 'x'))
    fireEvent.click(screen.getByTestId('offer-check-again'))
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(2))
    expect((mock.showInterest.mock.calls[1] as string[])[2]).toBe(firstKey)
    expect(await screen.findByTestId('offer-submit-outcome')).toHaveTextContent(tm('interestForm.detailsChanged'))
    await waitFor(() => expect(mock.interestForm.mock.calls.length).toBeGreaterThanOrEqual(2))
  })

  it('a refused form read says why: already shown / no longer available', async () => {
    const { ApiError } = await import('@twt/api-client')
    mock.params = { moduleId: TS }
    mock.interestForm.mockRejectedValue(new ApiError(409, 'module.interest_already_shown', 'x'))
    const a = app(createElement(OfferInterestScreen))
    expect(await screen.findByTestId('offer-form-refused')).toHaveTextContent(tm('offers.alreadyShown'))
    a.unmount()
    mock.interestForm.mockRejectedValue(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(OfferInterestScreen))
    expect(await screen.findByTestId('offer-form-refused')).toHaveTextContent(tm('offers.notAvailable'))
  })

  // P1 — a failed press says what the answer MEANS: "no longer available" only for a 404 / route-mismatch code; an unknown outcome (no
  // answer, a 409 in progress) and a busy answer KEEP the key; Back is held ONLY for a TIMEOUT (the ratified unknown outcome) — a dropped
  // connection or an unreadable 2xx is "unknown" too but can repeat forever, so it must ⛔ trap the member on the form.
  const FAILURES: [string, () => unknown, 'unknown' | 'busy' | 'already' | 'gone', boolean, boolean][] = [
    ['a 409 idempotency_in_progress', () => new ApiError(409, 'module.idempotency_in_progress', 'x'), 'unknown', true, false],
    ['a dropped connection (a non-ApiError)', () => new TypeError('Network request failed'), 'unknown', true, false],
    ['a 2xx whose body is not JSON (a captive portal — a SyntaxError)', () => new SyntaxError('Unexpected token < in JSON'), 'unknown', true, false],
    ['a timeout', () => new CallTimeoutError(), 'unknown', true, true],
    ['a 503 offer_busy', () => new ApiError(503, 'module.offer_busy', 'x'), 'busy', true, false],
    ['a 500', () => new ApiError(500, 'internal_error', 'x'), 'busy', true, false],
    ['a 429', () => new ApiError(429, 'rate_limited', 'x'), 'busy', true, false],
    ['a 400 (not about the offer)', () => new ApiError(400, 'validation_error', 'x'), 'busy', false, false],
    ['a 409 interest_already_shown', () => new ApiError(409, 'module.interest_already_shown', 'x'), 'already', false, false],
    ['a 404 offer_not_found', () => new ApiError(404, 'module.offer_not_found', 'x'), 'gone', false, false],
    // The server answers a route mismatch with 409 (`routeMismatch` is a ConflictError); `interestFailure` matches on the CODE.
    ['a 409 offer_route_mismatch', () => new ApiError(409, 'module.offer_route_mismatch', 'x'), 'gone', false, false],
  ]
  const LINE = { unknown: 'offers.unknownOutcome', busy: 'offers.busy', already: 'offers.alreadyShown', gone: 'offers.notAvailable' } as const

  it.each(FAILURES)('P1 — %s: the right line, the right key, Back held only for a timeout, nothing announced as recorded', async (_label, make, kind, keepKey, holdBack) => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form('hi'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-submit')
    mock.showInterest.mockRejectedValueOnce(make())
    fireEvent.click(screen.getByTestId('offer-submit'))
    const line = await screen.findByTestId(kind === 'unknown' ? 'offer-unknown' : 'offer-submit-outcome')
    expect(line).toHaveTextContent(tm(LINE[kind]))
    if (kind !== 'gone') expect(document.body.textContent).not.toContain(tm('offers.notAvailable')) // ⛔ "gone" for anything but a 404
    let held = false
    mock.beforeRemove?.({ preventDefault: () => (held = true) })
    expect(held).toBe(holdBack)
    expect(mock.announce).not.toHaveBeenCalled() // Android: the lines speak by their live region; ⛔ "recorded" for a failure
    expect(mock.back).not.toHaveBeenCalled()
    const firstKey = (mock.showInterest.mock.calls[0] as string[])[2]
    mock.showInterest.mockResolvedValueOnce({ shown_at: '2026-12-01' })
    fireEvent.click(screen.getByTestId(kind === 'unknown' ? 'offer-check-again' : 'offer-submit'))
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(2))
    expect((mock.showInterest.mock.calls[1] as string[])[2] === firstKey).toBe(keepKey)
    await waitFor(() => expect(mock.back).toHaveBeenCalledTimes(1))
  })

  it('second pass — work AFTER a recorded interest is outside the try: a throwing announce neither reports an unknown outcome nor keeps the member on the form', async () => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form('hi'))
    mock.showInterest.mockResolvedValueOnce({ shown_at: '2026-12-01' })
    mock.announce.mockImplementationOnce(() => {
      throw new Error('speech service gone')
    })
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-submit')
    fireEvent.click(screen.getByTestId('offer-submit'))
    await waitFor(() => expect(mock.back).toHaveBeenCalledTimes(1))
    expect(screen.queryByTestId('offer-unknown')).toBeNull()
    expect(mock.showInterest).toHaveBeenCalledTimes(1)
  })

  it('patch round 2 (P23) — while a key is KEPT the language is FROZEN (DOM and what the screen reader is told): the retry is the SAME request; a refusal that drops the key unfreezes it', async () => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form(null))
    mock.showInterest.mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x')).mockRejectedValueOnce(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-language-choice')
    fireEvent.click(screen.getByTestId('offer-language-hi'))
    fireEvent.click(screen.getByTestId('offer-submit'))
    await screen.findByTestId('offer-submit-outcome') // a 500: the first request MAY be recorded, its key is kept
    for (const l of ['hi', 'en']) {
      expect(screen.getByTestId(`offer-language-${l}`)).toBeDisabled()
      expect(screen.getByTestId(`offer-language-${l}`)).toHaveAttribute('aria-disabled', 'true')
    }
    fireEvent.click(screen.getByTestId('offer-language-en')) // a press on a frozen radio changes nothing
    fireEvent.click(screen.getByTestId('offer-submit')) // the SAME request again
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(2))
    const call = (i: number) => mock.showInterest.mock.calls[i] as [string, { preferred_language: string }, string]
    expect(call(1)[2]).toBe(call(0)[2])
    expect(call(1)[1].preferred_language).toBe('hi')
    // The second answer is a 404: a refusal, the key is dropped, the choice is the member's again.
    await waitFor(() => expect(screen.getByTestId('offer-language-en')).toBeEnabled())
    expect(screen.getByTestId('offer-language-en')).toHaveAttribute('aria-disabled', 'false')
  })

  it('patch round 2 (P24) — two presses in ONE tick send ONE request: a second request\'s 409 must not unlock Back and the radios while the first is still running', async () => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form(null))
    const first = deferred<{ shown_at: string }>()
    mock.showInterest.mockReturnValue(first.promise)
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-language-choice')
    fireEvent.click(screen.getByTestId('offer-language-hi'))
    const submit = screen.getByTestId('offer-submit')
    act(() => {
      fireEvent.click(submit)
      fireEvent.click(submit)
    })
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(1))
    await act(async () => undefined)
    expect(mock.showInterest).toHaveBeenCalledTimes(1)
    let held = false
    mock.beforeRemove?.({ preventDefault: () => (held = true) })
    expect(held).toBe(true) // the one request is pending: Back is held
    await act(async () => first.resolve({ shown_at: '2026-12-01' }))
    await waitFor(() => expect(mock.back).toHaveBeenCalledTimes(1))
  })

  it('patch round 2 (P25) — after "details changed" Submit WAITS for the reload; a reload that fails is SAID and Submit stays off; a reload that lands re-enables it with the NEW digest', async () => {
    mock.params = { moduleId: TS }
    const reload = deferred<ReturnType<typeof form>>()
    mock.interestForm.mockResolvedValueOnce(form('hi')).mockReturnValueOnce(reload.promise)
    mock.showInterest.mockRejectedValueOnce(new ApiError(409, 'module.details_changed', 'x'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-submit')
    fireEvent.click(screen.getByTestId('offer-submit'))
    await screen.findByTestId('offer-submit-outcome')
    expect(screen.getByTestId('offer-submit')).toBeDisabled() // the reload is in flight: the digest on screen is the OLD one
    expect(screen.getByTestId('offer-submit')).toHaveAttribute('aria-disabled', 'true')
    await act(async () => reload.resolve({ ...form('hi'), details_digest: 'b'.repeat(64) }))
    await waitFor(() => expect(screen.getByTestId('offer-submit')).toBeEnabled())
    mock.showInterest.mockResolvedValueOnce({ shown_at: '2026-12-01' })
    fireEvent.click(screen.getByTestId('offer-submit'))
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(2))
    expect((mock.showInterest.mock.calls[1] as [string, { details_digest: string }])[1].details_digest).toBe('b'.repeat(64))
  })

  it('patch round 2 (P25) — a reload that FAILS after "details changed" keeps the old details on screen, says why, and keeps Submit off', async () => {
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValueOnce(form('hi')).mockRejectedValueOnce(new ApiError(404, 'module.offer_not_found', 'x'))
    mock.showInterest.mockRejectedValueOnce(new ApiError(409, 'module.details_changed', 'x'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-submit')
    fireEvent.click(screen.getByTestId('offer-submit'))
    expect(await screen.findByTestId('offer-form-stale')).toHaveTextContent(tm('offers.notAvailable'))
    expect(screen.getByTestId('offer-submit')).toBeDisabled()
    expect(mock.showInterest).toHaveBeenCalledTimes(1)
    // P36: a 404 is a settled answer — the same read gives it again, so ⛔ "Check again" beside it.
    expect(screen.queryByTestId('offer-form-reload')).toBeNull()
  })

  it('third pass (P29) — a reload that FAILS after "details changed" can be retried IN PLACE: "Check again" reloads, and a reload that lands re-enables Submit with the NEW digest', async () => {
    mock.params = { moduleId: TS }
    const retry = deferred<ReturnType<typeof form>>()
    mock.interestForm
      .mockResolvedValueOnce(form('hi'))
      .mockRejectedValueOnce(new ApiError(429, 'rate_limited', 'x')) // a 4xx is not retried by the query (a 5xx is, twice)
      .mockReturnValueOnce(retry.promise)
    mock.showInterest.mockRejectedValueOnce(new ApiError(409, 'module.details_changed', 'x'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-submit')
    fireEvent.click(screen.getByTestId('offer-submit'))
    expect(await screen.findByTestId('offer-form-stale')).toHaveTextContent(tm('offers.loadFailed'))
    const reload = screen.getByTestId('offer-form-reload')
    expect(reload).toHaveTextContent(tm('offers.checkAgain'))
    expect(reload).toBeEnabled()
    expect(screen.getByTestId('offer-submit')).toBeDisabled()
    fireEvent.click(reload)
    await waitFor(() => expect(mock.interestForm).toHaveBeenCalledTimes(3))
    expect(screen.getByTestId('offer-form-reload')).toBeDisabled() // one reload at a time
    expect(screen.getByTestId('offer-form-reload')).toHaveAttribute('aria-disabled', 'true')
    await act(async () => retry.resolve({ ...form('hi'), details_digest: 'c'.repeat(64) }))
    await waitFor(() => expect(screen.getByTestId('offer-submit')).toBeEnabled())
    expect(screen.queryByTestId('offer-form-stale')).toBeNull()
    expect(screen.queryByTestId('offer-form-reload')).toBeNull()
    mock.showInterest.mockResolvedValueOnce({ shown_at: '2026-12-01' })
    fireEvent.click(screen.getByTestId('offer-submit'))
    await waitFor(() => expect(mock.showInterest).toHaveBeenCalledTimes(2))
    expect((mock.showInterest.mock.calls[1] as [string, { details_digest: string }])[1].details_digest).toBe('c'.repeat(64))
  })

  it.each(['android', 'ios'] as const)('P9 — an outcome line is SPOKEN once on %s (the live region on Android, announce() on iOS — never both)', async (os) => {
    mock.os = os
    mock.params = { moduleId: TS }
    mock.interestForm.mockResolvedValue(form('hi'))
    mock.showInterest.mockRejectedValueOnce(new ApiError(503, 'module.offer_busy', 'x'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-submit')
    fireEvent.click(screen.getByTestId('offer-submit'))
    const line = await screen.findByTestId('offer-submit-outcome')
    expect(line).toHaveAttribute('data-live', 'polite')
    if (os === 'ios') {
      await waitFor(() => expect(mock.announce).toHaveBeenCalledTimes(1))
      expect(mock.announce).toHaveBeenCalledWith(tm('offers.busy'))
    } else {
      await act(async () => undefined)
      expect(mock.announce).not.toHaveBeenCalled()
    }
  })

  it('P9 — a refused form read is SPOKEN once on iOS too', async () => {
    mock.os = 'ios'
    mock.params = { moduleId: TS }
    mock.interestForm.mockRejectedValue(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(OfferInterestScreen))
    await screen.findByTestId('offer-form-refused')
    await waitFor(() => expect(mock.announce).toHaveBeenCalledTimes(1))
    expect(mock.announce).toHaveBeenCalledWith(tm('offers.notAvailable'))
  })
})

describe('the step before the partner\'s page (QE11, QE12 A, QE14)', () => {
  const notice = (partner: string) => tm('partnerForm.notice', { partner })

  it('shows ONLY the Panel\'s sentence; card_opened on open; Continue opens the server\'s URL ONCE, the listener attached BEFORE; came_back once after background → active', async () => {
    mock.params = { moduleId: PF }
    seedShelf([item(PF, 'partner_form')])
    mock.partnerPage.mockResolvedValue({ url: 'https://partner.example/apply?offer=x' })
    mock.open.mockResolvedValue('opened')
    app(createElement(OfferPartnerPageScreen))
    expect(screen.getByTestId('offer-partner-notice')).toHaveTextContent(notice('एलआईसी'))
    // TR20 — the Panel's sentence is SPOKEN when the step opens (the device pass: TalkBack landed on "Navigate up" and said nothing
    // else — the header title is empty and TAB skips the text), once.
    await waitFor(() => expect(mock.announce).toHaveBeenCalledWith(notice('एलआईसी')))
    expect(mock.announce).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(mock.counts).toHaveBeenCalledWith([{ module_id: PF, kind: 'card_opened' }]))
    expect(mock.shelf).not.toHaveBeenCalled() // P4 — the name is READ from the cache; the step fetches nothing and listens to nothing
    expect(mock.appStateListeners.size).toBe(0)
    fireEvent.click(screen.getByTestId('offer-partner-continue'))
    await waitFor(() => expect(mock.open).toHaveBeenCalledTimes(1))
    expect(mock.open).toHaveBeenCalledWith('https://partner.example/apply?offer=x')
    expect(mock.order).toEqual(['listen', 'open'])
    appState('inactive')
    appState('active')
    expect(mock.counts).toHaveBeenCalledTimes(1) // an `inactive` blip is ⛔ a return
    appState('background')
    appState('active')
    await waitFor(() => expect(mock.counts).toHaveBeenCalledWith([{ module_id: PF, kind: 'came_back' }]))
    expect(mock.counts).toHaveBeenCalledTimes(2)
    expect(mock.appStateListeners.size).toBe(0) // removed after counting once
  })

  it('a refusal (404) says "no longer available" and opens nothing; an opener failure says the page did not load', async () => {
    mock.params = { moduleId: PF }
    seedShelf([item(PF, 'partner_form')])
    mock.partnerPage.mockRejectedValueOnce(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(OfferPartnerPageScreen))
    fireEvent.click(screen.getByTestId('offer-partner-continue'))
    expect(await screen.findByTestId('offer-partner-problem')).toHaveTextContent(tm('offers.notAvailable'))
    expect(mock.open).not.toHaveBeenCalled()
    mock.partnerPage.mockResolvedValueOnce({ url: 'https://partner.example/a' })
    mock.open.mockResolvedValueOnce('failed')
    fireEvent.click(screen.getByTestId('offer-partner-continue'))
    await waitFor(() => expect(screen.getByTestId('offer-partner-problem')).toHaveTextContent(tm('offers.loadFailed')))
    expect(mock.appStateListeners.size).toBe(0)
    expect(screen.getByTestId('offer-partner-continue')).toBeEnabled() // a failed open may be tried again
  })

  // P4 — the partner's name is the SHELF's, ⛔ a navigation param.
  it('P4 — a crafted link\'s params are IGNORED: the sentence names the shelf\'s partner, in the app\'s language', async () => {
    mock.params = { moduleId: PF, partnerEn: 'EVIL BANK', partnerHi: 'नकली बैंक' }
    seedShelf([item(PF, 'partner_form')])
    app(createElement(OfferPartnerPageScreen))
    expect(screen.getByTestId('offer-partner-notice')).toHaveTextContent(notice('एलआईसी'))
    expect(document.body.textContent).not.toMatch(/EVIL BANK|नकली बैंक/)
    cleanup()
    mock.locale = 'en'
    app(createElement(OfferPartnerPageScreen))
    expect(screen.getByTestId('offer-partner-notice')).toHaveTextContent(notice('LIC'))
    expect(document.body.textContent).not.toMatch(/EVIL BANK|नकली बैंक/)
  })

  it.each([
    ['the shelf is not loaded (a link opened cold)', () => undefined],
    ['the shelf no longer lists this offer', () => seedShelf([item(TS2, 'partner_form')])],
    ['the shelf lists it as a trust_sends offer (the wrong route)', () => seedShelf([item(PF, 'trust_sends')])],
  ])('P4 — %s: "no longer available", ⛔ the sentence, ⛔ Continue, ⛔ a count, ⛔ a call', async (_label, seed) => {
    mock.params = { moduleId: PF, partnerEn: 'EVIL BANK', partnerHi: 'नकली बैंक' }
    seed()
    app(createElement(OfferPartnerPageScreen))
    expect(screen.getByTestId('offer-partner-gone')).toHaveTextContent(tm('offers.notAvailable'))
    expect(screen.queryByTestId('offer-partner-notice')).toBeNull()
    expect(screen.queryByTestId('offer-partner-continue')).toBeNull()
    expect(screen.getByTestId('offer-partner-back')).toBeInTheDocument()
    // ⛔ the sentence with a HOLE where the name goes (the copy's own missing-token check cannot see an empty string).
    expect(document.body.textContent).not.toContain(notice(''))
    expect(document.body.textContent).not.toMatch(/EVIL BANK|नकली बैंक/)
    await act(async () => undefined)
    expect(mock.partnerPage).not.toHaveBeenCalled()
    expect(mock.counts).not.toHaveBeenCalled()
    expect(mock.shelf).not.toHaveBeenCalled()
    expect(mock.announce).not.toHaveBeenCalledWith(notice(''))
  })

  it('P4 — the card pushes the step with the module id ALONE (⛔ the partner\'s names ride the route)', async () => {
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(shelfEl())
    fireEvent.click(await screen.findByTestId(`offer-open-partner-${PF}`))
    expect(mock.push).toHaveBeenCalledTimes(1)
    expect(mock.push).toHaveBeenCalledWith({ pathname: '/offer/[moduleId]/partner-page', params: { moduleId: PF } })
  })

  // P14 — the partner-named label is ONE button label that may be long: the house recipe (noTextWrap + its own Text).
  it('P14 — the partner-named button wraps a long Hindi name: noTextWrap, its own Text, a real label (a device look is owed)', async () => {
    const long = { ...item(PF, 'partner_form'), partner_name_hi: 'भारतीय जीवन बीमा निगम लिमिटेड (एलआईसी) की सभी शाखाएँ' }
    mock.shelf.mockResolvedValue(shelfPage([long]))
    app(shelfEl())
    const button = await screen.findByTestId(`offer-open-partner-${PF}`)
    const label = tm('shelf.card.openPartnerPage', { partner: long.partner_name_hi })
    expect(button).toHaveTextContent(label)
    expect(button).toHaveAttribute('aria-label', label)
    const props = mock.buttons[`offer-open-partner-${PF}`]!
    expect(props.noTextWrap).toBe(true)
    expect(props.height).toBe('auto')
    expect(props.accessible).toBe(true)
    const own = button.querySelector('p')!
    expect(own).toHaveTextContent(label)
    expect(own).toHaveAttribute('data-text', 'center')
    expect(own).toHaveAttribute('data-shrink', '1')
  })

  // P8 — Continue is ONE flight.
  describe('Continue is one flight (P8)', () => {
    beforeEach(() => {
      mock.params = { moduleId: PF }
      seedShelf([item(PF, 'partner_form')])
    })

    it('(a) Back during the server call: the screen unmounts, and the answer opens ⛔ a browser and attaches ⛔ a listener', async () => {
      const call = deferred<{ url: string }>()
      mock.partnerPage.mockReturnValue(call.promise)
      mock.open.mockResolvedValue('opened')
      const r = app(createElement(OfferPartnerPageScreen))
      fireEvent.click(screen.getByTestId('offer-partner-continue'))
      await waitFor(() => expect(mock.partnerPage).toHaveBeenCalledTimes(1))
      fireEvent.click(screen.getByTestId('offer-partner-back'))
      expect(mock.back).toHaveBeenCalledTimes(1)
      r.unmount() // what Back does
      await act(async () => call.resolve({ url: 'https://partner.example/apply' }))
      expect(mock.open).not.toHaveBeenCalled()
      expect(mock.order).toEqual([]) // ⛔ 'listen'
      expect(mock.appStateListeners.size).toBe(0)
    })

    it('(b) a double tap — both presses inside one tick — asks the server ONCE; a tap while the opener is pending does nothing', async () => {
      const opening = deferred<'opened'>()
      mock.partnerPage.mockResolvedValue({ url: 'https://partner.example/apply' })
      mock.open.mockReturnValue(opening.promise)
      app(createElement(OfferPartnerPageScreen))
      const button = screen.getByTestId('offer-partner-continue')
      act(() => {
        fireEvent.click(button)
        fireEvent.click(button)
      })
      await waitFor(() => expect(mock.open).toHaveBeenCalledTimes(1))
      expect(mock.partnerPage).toHaveBeenCalledTimes(1)
      // The server answered and the opener is pending — `isPending` is already false here (the old window for a second POST).
      fireEvent.click(screen.getByTestId('offer-partner-continue'))
      await act(async () => undefined)
      expect(mock.partnerPage).toHaveBeenCalledTimes(1)
      expect(mock.open).toHaveBeenCalledTimes(1)
      expect(mock.order.filter((o) => o === 'listen')).toHaveLength(1)
      expect(mock.appStateListeners.size).toBe(1)
      await act(async () => opening.resolve('opened'))
    })

    it('(c) once the page has opened, Continue is DISABLED — the DOM and what the screen reader is told — and a press does nothing', async () => {
      mock.partnerPage.mockResolvedValue({ url: 'https://partner.example/apply' })
      mock.open.mockResolvedValue('opened')
      app(createElement(OfferPartnerPageScreen))
      const button = screen.getByTestId('offer-partner-continue')
      expect(button).toBeEnabled()
      expect(button).toHaveAttribute('aria-disabled', 'false')
      fireEvent.click(button)
      await waitFor(() => expect(button).toBeDisabled())
      expect(button).toHaveAttribute('aria-disabled', 'true') // passed EXPLICITLY (Tamagui's `disabled` alone left the mount value on Fabric)
      fireEvent.click(button)
      await act(async () => undefined)
      expect(mock.partnerPage).toHaveBeenCalledTimes(1)
      expect(mock.open).toHaveBeenCalledTimes(1)
      expect(screen.getByTestId('offer-partner-back')).toBeEnabled() // Back re-enters the step with a fresh Continue
    })

    it('(d) the screen going away takes its AppState listener with it — while the browser is opening, and after it opened', async () => {
      const opening = deferred<'opened'>()
      mock.partnerPage.mockResolvedValue({ url: 'https://partner.example/apply' })
      mock.open.mockReturnValue(opening.promise)
      const r = app(createElement(OfferPartnerPageScreen))
      fireEvent.click(screen.getByTestId('offer-partner-continue'))
      await waitFor(() => expect(mock.appStateListeners.size).toBe(1))
      r.unmount() // Back while the opener is pending
      expect(mock.appStateListeners.size).toBe(0)
      await act(async () => opening.resolve('opened'))
      expect(mock.appStateListeners.size).toBe(0)
      // …and after a completed open, before the member came back.
      mock.open.mockResolvedValue('opened')
      const again = app(createElement(OfferPartnerPageScreen))
      fireEvent.click(screen.getByTestId('offer-partner-continue'))
      await waitFor(() => expect(screen.getByTestId('offer-partner-continue')).toBeDisabled())
      expect(mock.appStateListeners.size).toBe(1)
      again.unmount()
      expect(mock.appStateListeners.size).toBe(0)
    })

    it('P9 — a problem line is SPOKEN once on iOS (announce) and by the live region on Android — never both', async () => {
      for (const os of ['ios', 'android'] as const) {
        mock.os = os
        mock.announce.mockReset()
        mock.partnerPage.mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'))
        const r = app(createElement(OfferPartnerPageScreen))
        mock.announce.mockClear() // the Panel's sentence, spoken when the step opened, is not the line under test
        fireEvent.click(screen.getByTestId('offer-partner-continue'))
        const line = await screen.findByTestId('offer-partner-problem')
        expect(line).toHaveTextContent(tm('offers.loadFailed'))
        expect(line).toHaveAttribute('data-live', 'polite')
        await act(async () => undefined)
        expect(mock.announce.mock.calls.filter((c) => c[0] === tm('offers.loadFailed'))).toHaveLength(os === 'ios' ? 1 : 0)
        r.unmount()
      }
    })
  })
})

// Story 12.4 (`2026-12-02-542` QE3 item 2; AC8) — P5's property MOVED to the gate: the shelf has ⛔ focus / foreground listener of its
// own; it is read again only when the gate has just answered `true` again (`gateUpdatedAt` changes), ⛔ on the value current at mount
// (TR15). The gate's own mount / focus / foreground re-read, and the order "gate first, then the shelf", are in
// `offer-section-render.test.ts`.
describe('the shelf is read again — after the gate\'s fresh true (P5, moved by 12.4)', () => {
  it('⛔ a listener of its own: foreground and focus read NOTHING; ⛔ a second read at mount (the value current at mount is skipped)', async () => {
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(shelfEl(5))
    expect(await screen.findByTestId(`offer-card-${PF}`)).toBeInTheDocument()
    expect(mock.appStateListeners.size).toBe(0)
    expect(mock.focus.size).toBe(0)
    appState('active')
    await focusScreen()
    await act(async () => undefined)
    expect(mock.shelf).toHaveBeenCalledTimes(1)
  })

  it('the gate answers true AGAIN → the shelf reads again (the offer the Trust ended is gone); every loaded page is read', async () => {
    mock.shelf.mockResolvedValueOnce(shelfPage([item(PF, 'partner_form')], 'c2')).mockResolvedValueOnce(shelfPage([item(TS, 'trust_sends')]))
    const r = app(shelfEl(1))
    fireEvent.click(await screen.findByTestId('offer-shelf-more'))
    expect(await screen.findByTestId(`offer-card-${TS}`)).toBeInTheDocument()
    expect(mock.shelf).toHaveBeenCalledTimes(2)
    mock.shelf.mockResolvedValueOnce(shelfPage([item(PF, 'partner_form')], 'c2')).mockResolvedValueOnce(shelfPage([]))
    r.rerender(createElement(QueryClientProvider, { client }, shelfEl(2)))
    await waitFor(() => expect(mock.shelf).toHaveBeenCalledTimes(4)) // page 1, then page 2 — the refetch re-reads what is on screen
    await waitFor(() => expect(screen.queryByTestId(`offer-card-${TS}`)).toBeNull())
  })

  it('two fresh gate answers while a read is running JOIN it (cancelRefetch false) — ⛔ a second read, ⛔ the first one cancelled', async () => {
    mock.shelf.mockResolvedValueOnce(shelfPage([item(PF, 'partner_form')]))
    const r = app(shelfEl(1))
    await screen.findByTestId(`offer-card-${PF}`)
    const again = deferred<ReturnType<typeof shelfPage>>()
    mock.shelf.mockReturnValueOnce(again.promise)
    r.rerender(createElement(QueryClientProvider, { client }, shelfEl(2)))
    await waitFor(() => expect(mock.shelf).toHaveBeenCalledTimes(2))
    r.rerender(createElement(QueryClientProvider, { client }, shelfEl(3)))
    await act(async () => undefined)
    expect(mock.shelf).toHaveBeenCalledTimes(2)
    await act(async () => again.resolve(shelfPage([item(TS, 'trust_sends')])))
    expect(await screen.findByTestId(`offer-card-${TS}`)).toBeInTheDocument()
    expect(mock.shelf).toHaveBeenCalledTimes(2)
  })

  it('⛔ a shelf with no session (disabled) is read on a fresh gate answer — v5\'s refetch ignores `enabled`, so the shelf guards it', async () => {
    mock.session = null
    const r = app(shelfEl(1))
    r.rerender(createElement(QueryClientProvider, { client }, shelfEl(2)))
    await act(async () => undefined)
    expect(mock.shelf).not.toHaveBeenCalled()
  })
})

describe('the interests list (P13 (8), P9)', () => {
  const view = (id: string, withdrawn: string | null = null) => ({
    module_id: id,
    offer_name_en: 'Home loan',
    offer_name_hi: 'गृह ऋण',
    partner_name_en: 'HDFC',
    partner_name_hi: 'एचडीएफसी',
    shown_at: '2026-11-03',
    withdrawn_at: withdrawn,
  })

  it('a SECOND page is fetched with the cursor and appended; a withdrawn interest has no Withdraw; a page-2 failure is said BESIDE the button', async () => {
    mock.interests.mockResolvedValueOnce({ items: [view(TS), view(TS2, '2026-11-05')], next_cursor: 'c2' })
    mock.interests.mockRejectedValueOnce(new ApiError(400, 'module.cursor_invalid', 'x'))
    app(createElement(OfferInterestsScreen))
    expect(await screen.findByTestId(`offer-interest-${TS}`)).toBeInTheDocument()
    expect(screen.getByTestId(`offer-interest-${TS2}`)).toHaveTextContent(tm('interests.withdrawnOn', { date: '05-11-2026' }))
    expect(screen.getAllByTestId('offer-withdraw')).toHaveLength(1)
    fireEvent.click(screen.getByTestId('offer-interests-more'))
    expect(await screen.findByTestId('offer-interests-more-error')).toHaveTextContent(tm('offers.loadFailed'))
    expect(mock.interests).toHaveBeenLastCalledWith({ cursor: 'c2' }, expect.anything())
    const PF2 = '44444444-4444-4444-8444-444444444444'
    mock.interests.mockResolvedValueOnce({ items: [view(PF2)], next_cursor: null })
    fireEvent.click(screen.getByTestId('offer-interests-more'))
    expect(await screen.findByTestId(`offer-interest-${PF2}`)).toBeInTheDocument()
    expect(screen.getByTestId(`offer-interest-${TS}`)).toBeInTheDocument() // page 1 stays
    await waitFor(() => expect(screen.queryByTestId('offer-interests-more')).toBeNull())
    expect(screen.queryByTestId('offer-interests-more-error')).toBeNull()
  })

  it.each(['android', 'ios'] as const)('P9 — the load failure and the page-2 failure are SPOKEN once on %s', async (os) => {
    mock.os = os
    mock.interests.mockRejectedValue(new ApiError(400, 'module.cursor_invalid', 'x'))
    app(createElement(OfferInterestsScreen))
    const line = await screen.findByTestId('offer-interests-error')
    expect(line).toHaveTextContent(tm('offers.loadFailed'))
    expect(line).toHaveAttribute('data-live', 'polite')
    await act(async () => undefined)
    expect(mock.announce).toHaveBeenCalledTimes(os === 'ios' ? 1 : 0)
  })
})

describe('the shelf\'s own lines (P9)', () => {
  it.each(['android', 'ios'] as const)('a page-2 failure is SPOKEN once on %s', async (os) => {
    mock.os = os
    mock.shelf.mockResolvedValueOnce(shelfPage([item(PF, 'partner_form')], 'c2'))
    mock.shelf.mockRejectedValueOnce(new ApiError(400, 'module.cursor_invalid', 'x'))
    app(shelfEl())
    fireEvent.click(await screen.findByTestId('offer-shelf-more'))
    const line = await screen.findByTestId('offer-shelf-more-error')
    expect(line).toHaveAttribute('data-live', 'polite')
    await act(async () => undefined)
    expect(mock.announce.mock.calls.filter((c) => c[0] === tm('offers.loadFailed'))).toHaveLength(os === 'ios' ? 1 : 0)
  })
})

describe('withdraw (QE15, QE17; TR20)', () => {
  const confirm = async (): Promise<HTMLElement> => {
    fireEvent.click(screen.getByTestId('offer-withdraw'))
    return screen.getByTestId('offer-withdraw-confirm')
  }
  const keyOf = (n: number) => (mock.withdraw.mock.calls[n] as string[])[1]

  it('withdraw: the confirmation is SPOKEN when it appears (the device pass: TalkBack was silent), then ONE key withdraws and the line says so', async () => {
    mock.withdraw.mockResolvedValue({ withdrawn: true })
    app(createElement(WithdrawInterest, { moduleId: TS }))
    expect(mock.announce).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('offer-withdraw'))
    expect(screen.getByTestId('offer-withdraw-confirm')).toHaveTextContent(tm('interests.withdrawConfirm'))
    await waitFor(() => expect(mock.announce).toHaveBeenCalledWith(tm('interests.withdrawConfirm')))
    expect(mock.announce).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledTimes(1))
    const [moduleId, key] = mock.withdraw.mock.calls[0] as [string, string]
    expect(moduleId).toBe(TS)
    expect(key).toMatch(/[0-9a-f-]{36}/)
    const done = await screen.findByTestId('offer-withdrawn')
    expect(done).toHaveTextContent(tm('interests.withdrawn'))
    expect(done).toHaveAttribute('data-live', 'polite') // Android: its own live region speaks it
    expect(mock.announce).toHaveBeenCalledTimes(1) // ⛔ a second voice for the done line (TalkBack spoke it from the live region)
  })

  it('P9 — on iOS the done line is spoken ONCE by announce() (the confirmation once, the done line once — nothing doubled)', async () => {
    mock.os = 'ios'
    mock.withdraw.mockResolvedValue({ withdrawn: true })
    app(createElement(WithdrawInterest, { moduleId: TS }))
    await confirm()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    await screen.findByTestId('offer-withdrawn')
    await act(async () => undefined)
    expect(mock.announce.mock.calls.map((c) => c[0])).toEqual([tm('interests.withdrawConfirm'), tm('interests.withdrawn')])
  })

  it('P3 — a 404 is said INSIDE the confirmation (the question and both buttons stay), SPOKEN; "Keep it" leaves the line under the button', async () => {
    mock.os = 'ios'
    mock.withdraw.mockRejectedValueOnce(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(WithdrawInterest, { moduleId: TS }))
    const box = await confirm()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    const gone = await screen.findByTestId('offer-withdraw-gone')
    expect(gone).toHaveTextContent(tm('offers.notAvailable'))
    expect(gone).toHaveAttribute('data-live', 'polite')
    expect(box).toContainElement(gone)
    expect(box).toHaveTextContent(tm('interests.withdrawConfirm'))
    expect(screen.getByTestId('offer-withdraw-yes')).toBeEnabled()
    expect(screen.getByTestId('offer-withdraw-no')).toBeEnabled()
    await waitFor(() => expect(mock.announce.mock.calls.filter((c) => c[0] === tm('offers.notAvailable'))).toHaveLength(1))
    fireEvent.click(screen.getByTestId('offer-withdraw-no'))
    expect(screen.getByTestId('offer-withdraw')).toBeInTheDocument()
    expect(screen.getByTestId('offer-withdraw-gone-kept')).toHaveTextContent(tm('offers.notAvailable'))
  })

  it('P3 — a busy answer (a 500) is said inside the confirmation; the next press is a NEW key', async () => {
    mock.withdraw.mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'))
    app(createElement(WithdrawInterest, { moduleId: TS }))
    const box = await confirm()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    const busy = await screen.findByTestId('offer-withdraw-busy')
    expect(busy).toHaveTextContent(tm('offers.busy'))
    expect(box).toContainElement(busy)
    expect(screen.queryByTestId('offer-withdraw-gone')).toBeNull() // ⛔ "no longer available" for a 500
    mock.withdraw.mockResolvedValueOnce({ withdrawn: true })
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledTimes(2))
    expect(keyOf(1)).not.toBe(keyOf(0))
    expect(await screen.findByTestId('offer-withdrawn')).toBeInTheDocument()
  })

  it('second pass — reopening the confirmation starts CLEAN: no stale "busy" or "no longer available" from the last press, and no request was made', async () => {
    mock.withdraw.mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x')).mockRejectedValueOnce(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(WithdrawInterest, { moduleId: TS }))
    await confirm()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    await screen.findByTestId('offer-withdraw-busy')
    fireEvent.click(screen.getByTestId('offer-withdraw-no'))
    fireEvent.click(screen.getByTestId('offer-withdraw'))
    expect(await screen.findByTestId('offer-withdraw-confirm')).toBeInTheDocument()
    expect(screen.queryByTestId('offer-withdraw-busy')).toBeNull()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes')) // a 404 this time
    await screen.findByTestId('offer-withdraw-gone')
    fireEvent.click(screen.getByTestId('offer-withdraw-no'))
    expect(screen.getByTestId('offer-withdraw-gone-kept')).toBeInTheDocument() // kept under the button after "Keep it"
    fireEvent.click(screen.getByTestId('offer-withdraw'))
    await screen.findByTestId('offer-withdraw-confirm')
    expect(screen.queryByTestId('offer-withdraw-gone')).toBeNull()
    expect(screen.queryByTestId('offer-withdraw-gone-kept')).toBeNull()
    expect(mock.withdraw).toHaveBeenCalledTimes(2) // reopening called nothing
  })

  it('third pass (P30) — two presses on "Withdraw" in ONE tick send ONE request; the line says it is done', async () => {
    const first = deferred<{ withdrawn: boolean }>()
    mock.withdraw.mockReturnValueOnce(first.promise).mockRejectedValue(new ApiError(409, 'module.idempotency_in_progress', 'x'))
    app(createElement(WithdrawInterest, { moduleId: TS }))
    await confirm()
    const yes = screen.getByTestId('offer-withdraw-yes')
    act(() => {
      fireEvent.click(yes)
      fireEvent.click(yes)
    })
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledTimes(1))
    await act(async () => first.resolve({ withdrawn: true }))
    expect(await screen.findByTestId('offer-withdrawn')).toHaveTextContent(tm('interests.withdrawn'))
    await act(async () => undefined)
    expect(mock.withdraw).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a dropped connection (no answer)', () => new TypeError('Network request failed')],
    ['a 409 idempotency_in_progress', () => new ApiError(409, 'module.idempotency_in_progress', 'x')],
  ])('third pass (P31) — %s may be RECORDED: the busy line, and the next press asks with the SAME key', async (_label, makeError) => {
    mock.withdraw.mockRejectedValueOnce(makeError())
    app(createElement(WithdrawInterest, { moduleId: TS }))
    await confirm()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    expect(await screen.findByTestId('offer-withdraw-busy')).toHaveTextContent(tm('offers.busy'))
    mock.withdraw.mockResolvedValueOnce({ withdrawn: true })
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledTimes(2))
    expect(keyOf(1)).toBe(keyOf(0))
    expect(await screen.findByTestId('offer-withdrawn')).toBeInTheDocument()
  })

  it('P3 — a timeout is UNKNOWN: "Check again" reuses the SAME key and the repeat\'s 200 says it is done', async () => {
    mock.withdraw.mockRejectedValueOnce(new CallTimeoutError())
    app(createElement(WithdrawInterest, { moduleId: TS }))
    await confirm()
    fireEvent.click(screen.getByTestId('offer-withdraw-yes'))
    expect(await screen.findByTestId('offer-withdraw-unknown')).toHaveTextContent(tm('offers.unknownOutcome'))
    expect(screen.queryByTestId('offer-withdraw-yes')).toBeNull() // the buttons are locked away until it is answered
    mock.withdraw.mockResolvedValueOnce({ withdrawn: true })
    fireEvent.click(screen.getByTestId('offer-withdraw-check-again'))
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledTimes(2))
    expect(keyOf(1)).toBe(keyOf(0))
    expect(await screen.findByTestId('offer-withdrawn')).toHaveTextContent(tm('interests.withdrawn'))
  })
})
