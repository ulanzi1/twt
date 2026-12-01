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
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  appStateListener: null as ((s: string) => void) | null,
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
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { pariwarId: 'p-1', memberId: 'm-1' }, isLoading: false }) }))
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
  const { createElement } = await import('react')
  return {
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
        mock.appStateListener = fn
        return { remove: () => (mock.appStateListener = null) }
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
    Text: ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('p', { 'data-testid': testID }, children),
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessibilityRole?: string; accessibilityState?: { disabled?: boolean } }) =>
      createElement(
        'button',
        { onClick: p.onPress, disabled: p.disabled, 'data-testid': p.testID, 'data-role': p.accessibilityRole, 'aria-disabled': p.accessibilityState?.disabled === true ? 'true' : 'false' },
        p.children,
      ),
  }
})

import OfferInterestScreen from '../../app/(offers)/offer/[moduleId]/interest'
import OfferPartnerPageScreen from '../../app/(offers)/offer/[moduleId]/partner-page'
import { OfferShelf } from '../../components/offer-shelf/OfferShelf'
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

let client: QueryClient
const app = (el: React.ReactElement) => render(createElement(QueryClientProvider, { client }, el))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
  mock.locale = 'hi'
  mock.params = {}
  mock.order = []
  mock.appStateListener = null
  mock.appStateCurrent = 'active'
  mock.beforeRemove = null
  mock.backWhilePrevented = 0
  for (const f of [mock.shelf, mock.interestForm, mock.showInterest, mock.partnerPage, mock.counts, mock.interests, mock.withdraw, mock.push, mock.back, mock.open, mock.announce]) f.mockReset()
  mock.counts.mockResolvedValue(undefined)
})
afterEach(() => cleanup())

describe('the shelf on the home (QE22, AC11)', () => {
  it('renders NOTHING while loading, on an error, or empty with no interest', async () => {
    mock.shelf.mockImplementation(() => never())
    const a = app(createElement(OfferShelf))
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    mock.shelf.mockRejectedValue(new Error('down'))
    const b = app(createElement(OfferShelf))
    await waitFor(() => expect(mock.shelf).toHaveBeenCalled())
    await act(async () => undefined)
    expect(b.container).toBeEmptyDOMElement()
    b.unmount()
    mock.shelf.mockResolvedValue({ items: [], next_cursor: null, has_interests: false })
    const c = app(createElement(OfferShelf))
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
    const r = app(createElement(OfferShelf))
    expect(await screen.findByText(tm('shelf.heading'))).toBeInTheDocument()
    expect(screen.getByText('ऑफ़र 11')).toBeInTheDocument()
    expect(screen.getByTestId(`offer-shown-on-${TS}`)).toHaveTextContent(tm('interests.shownOn', { date: '03-11-2026' }))
    expect(screen.getByTestId(`offer-withdrawn-on-${TS2}`)).toHaveTextContent(tm('interests.withdrawnOn', { date: '05-11-2026' }))
    expect(screen.getByTestId(`offer-open-partner-${PF}`)).toHaveTextContent(tm('shelf.card.openPartnerPage', { partner: 'एलआईसी' }))
    expect(screen.getByTestId('offer-interests-link')).toHaveTextContent(tm('interests.title'))
    await waitFor(() => expect(mock.counts).toHaveBeenCalledTimes(1))
    expect(mock.counts).toHaveBeenCalledWith([{ module_id: PF, kind: 'card_shown' }])
    r.rerender(createElement(QueryClientProvider, { client }, createElement(OfferShelf)))
    await act(async () => undefined)
    expect(mock.counts).toHaveBeenCalledTimes(1) // ⛔ per re-render (TR27)
    expect(JSON.stringify(document.body.innerHTML)).not.toMatch(/delivered|pending|failed/)
  })

  it('"Show more" fetches the next page; a page-2 failure is said BESIDE the button', async () => {
    const { ApiError } = await import('@twt/api-client')
    mock.shelf.mockResolvedValueOnce({ items: [item(PF, 'partner_form')], next_cursor: 'c2', has_interests: false })
    mock.shelf.mockRejectedValueOnce(new ApiError(400, 'module.cursor_invalid', 'x')) // a 4xx settles at once (retryOffers)
    app(createElement(OfferShelf))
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
    expect(body).toEqual({ details_digest: 'a'.repeat(64), agreed: true, preferred_language: 'en' })
    expect(key).toMatch(/[0-9a-f-]{36}/)
    await waitFor(() => expect(mock.back).toHaveBeenCalledTimes(1))
    expect(mock.backWhilePrevented).toBe(0) // the lock was lifted BEFORE leaving (device pass, 2026-12-01)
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
    expect((mock.showInterest.mock.calls[0] as unknown[])[1]).toEqual({ details_digest: 'a'.repeat(64), agreed: true })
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
})

describe('the step before the partner\'s page (QE11, QE12 A, QE14)', () => {
  it('shows ONLY the Panel\'s sentence; card_opened on open; Continue opens the server\'s URL ONCE, the listener attached BEFORE; came_back once after background → active', async () => {
    mock.params = { moduleId: PF, partnerEn: 'LIC', partnerHi: 'एलआईसी' }
    mock.partnerPage.mockResolvedValue({ url: 'https://partner.example/apply?offer=x' })
    mock.open.mockResolvedValue('opened')
    app(createElement(OfferPartnerPageScreen))
    expect(screen.getByTestId('offer-partner-notice')).toHaveTextContent(tm('partnerForm.notice', { partner: 'एलआईसी' }))
    // TR20 — the Panel's sentence is SPOKEN when the step opens (the device pass: TalkBack landed on "Navigate up" and said nothing
    // else — the header title is empty and TAB skips the text), once.
    await waitFor(() => expect(mock.announce).toHaveBeenCalledWith(tm('partnerForm.notice', { partner: 'एलआईसी' })))
    expect(mock.announce).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(mock.counts).toHaveBeenCalledWith([{ module_id: PF, kind: 'card_opened' }]))
    fireEvent.click(screen.getByTestId('offer-partner-continue'))
    await waitFor(() => expect(mock.open).toHaveBeenCalledTimes(1))
    expect(mock.open).toHaveBeenCalledWith('https://partner.example/apply?offer=x')
    expect(mock.order).toEqual(['listen', 'open'])
    act(() => mock.appStateListener?.('inactive'))
    act(() => mock.appStateListener?.('active'))
    expect(mock.counts).toHaveBeenCalledTimes(1) // an `inactive` blip is ⛔ a return
    act(() => mock.appStateListener?.('background'))
    act(() => mock.appStateListener?.('active'))
    await waitFor(() => expect(mock.counts).toHaveBeenCalledWith([{ module_id: PF, kind: 'came_back' }]))
    expect(mock.counts).toHaveBeenCalledTimes(2)
    expect(mock.appStateListener).toBeNull() // removed after counting once
  })

  it('a refusal (404) says "no longer available" and opens nothing; an opener failure says the page did not load', async () => {
    const { ApiError } = await import('@twt/api-client')
    mock.params = { moduleId: PF, partnerEn: 'LIC', partnerHi: 'एलआईसी' }
    mock.partnerPage.mockRejectedValueOnce(new ApiError(404, 'module.offer_not_found', 'x'))
    app(createElement(OfferPartnerPageScreen))
    fireEvent.click(screen.getByTestId('offer-partner-continue'))
    expect(await screen.findByTestId('offer-partner-problem')).toHaveTextContent(tm('offers.notAvailable'))
    expect(mock.open).not.toHaveBeenCalled()
    mock.partnerPage.mockResolvedValueOnce({ url: 'https://partner.example/a' })
    mock.open.mockResolvedValueOnce('failed')
    fireEvent.click(screen.getByTestId('offer-partner-continue'))
    await waitFor(() => expect(screen.getByTestId('offer-partner-problem')).toHaveTextContent(tm('offers.loadFailed')))
    expect(mock.appStateListener).toBeNull()
  })
})

describe('withdraw (QE15, QE17; TR20)', () => {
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
    expect(await screen.findByTestId('offer-withdrawn')).toHaveTextContent(tm('interests.withdrawn')) // its own live region speaks it
    expect(mock.announce).toHaveBeenCalledTimes(1) // ⛔ a second voice for the done line (TalkBack spoke it from the live region)
  })
})
