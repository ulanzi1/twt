// @vitest-environment jsdom
// Story 3.17a (Task 6; AC8) — the `fee_due` card, RENDERED with `RenewalStatusWidget` AND `JoiningFeeHomeCard` mounted together (a
// pure-function leg passes while a component's own guard hides the card), against a REAL `QueryClient` and the REAL `t()`, en + hi.
//   · AC8's table row by row, both the pure deciders and the screen; the words, the button, ⛔ "valid until", the polite live region;
//   · Home re-reads the fee status and the renewal status on focus and on return to the foreground (ONE read each, both components
//     mounted): a switch flipped, or a grace started, while Home is open shows without a restart;
//   · the joining-fee screen's intro in grace and lapsed, and the 409 for a payment reference already used, on both payment screens.
// HARNESS: `joining-fee-home-card.test.ts`'s mocks (every focus effect and foreground listener is kept). Every "nothing shows" leg first
// waits for the gate, the fee status and the renewal status to SETTLE, so it cannot pass while a read is still pending.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type Next = { nextStep: string | null }
type LockIn = { state: string; lockIn: { daysRemaining: number; unlockDate: string; clauseId: string } | null }
type Renewal = { paid_through: string | null; days_until_lapse: number | null; in_renewal_grace: boolean; grace_remaining_days: number | null }
type HomeCards = { feeCards: boolean }

const mock = vi.hoisted(() => {
  // Story 3.19b (Trap 2) — EVERY focus effect registered (the gate's AND the next-step query's), ⛔ only the last one.
  const effects = new Set<{ focus: () => void; blur: () => void }>()
  return {
  locale: 'en' as 'en' | 'hi',
  session: { pariwarId: 'p-3-19b', memberId: 'm-3-19b' },
  homeCards: vi.fn<() => Promise<HomeCards>>(),
  status: vi.fn<() => Promise<Status>>(),
  lockIn: vi.fn<() => Promise<LockIn>>(),
  next: vi.fn<() => Promise<Next>>(),
  renewal: vi.fn<() => Promise<Renewal>>(),
  intent: vi.fn(),
  confirm: vi.fn(),
  renewIntent: vi.fn(),
  renewConfirm: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  effects,
  focus: () => { for (const e of [...effects]) e.focus() },
  blur: () => { for (const e of [...effects]) e.blur() },
  foreground: new Set<(state: string) => void>(),
  }
})

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    vyawasthaShulkStatus: () => mock.status(),
    vyawasthaShulkHomeCards: () => mock.homeCards(),
    memberLockInStatus: () => mock.lockIn(),
    memberJoiningNextStep: () => mock.next(),
    vyawasthaShulkRenewalStatus: () => mock.renewal(),
    vyawasthaShulkIntent: () => mock.intent(),
    vyawasthaShulkConfirm: (...a: unknown[]) => mock.confirm(...a),
    vyawasthaShulkRenewIntent: () => mock.renewIntent(),
    vyawasthaShulkRenewConfirm: (...a: unknown[]) => mock.renewConfirm(...a),
  },
}))
// Story 3.19b (Trap 1 (b)) — the gate reads the session and the read-timeout helper (the `offer-section-render.test.ts` mocks).
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('../../components/known-people/useKnownPeopleQueries', () => {
  class KnownPeopleReadTimeout extends Error {}
  return {
    KnownPeopleReadTimeout,
    withReadTimeout: <T,>(signal: AbortSignal | undefined, read: (s: AbortSignal) => Promise<T>) => read(signal ?? new AbortController().signal),
  }
})
vi.mock('../../lib/niyamavali-link', () => ({ niyamavaliClauseUrl: () => 'https://example.test/clause' }))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>) => t(key, params as never, { locale: mock.locale, namespace: 'common' }),
    useLocale: () => ({ locale: mock.locale }),
  }
})
vi.mock('expo-router', async () => {
  const { createElement, useEffect } = await import('react')
  return {
    useRouter: () => ({ push: mock.push, replace: mock.replace, back: vi.fn() }),
    Stack: { Screen: () => createElement('span') },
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
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    Linking: { openURL: vi.fn() },
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
    AppState: { addEventListener: (_event: string, handler: (state: string) => void) => {
      mock.foreground.add(handler)
      return { remove: () => { mock.foreground.delete(handler) } }
    } },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  const text = (p: { children?: React.ReactNode; accessibilityLiveRegion?: string }) =>
    createElement('p', { 'data-live': p.accessibilityLiveRegion }, p.children)
  return {
    YStack: box,
    H2: text,
    Paragraph: text,
    Text: text,
    Spinner: () => createElement('span'),
    Input: (p: { value: string; onChangeText: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText(e.target.value) }),
    // R57 — `accessible` is forwarded (as `data-accessible`), so the CTA's explicit `accessible={true}` (family 13 (a)) is pinned.
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessible?: boolean; accessibilityLabel?: string; accessibilityHint?: string; accessibilityRole?: string; height?: number }) =>
      createElement('button', { 'data-height': p.height, onClick: p.onPress, disabled: p.disabled, 'data-testid': p.testID, 'data-accessible': p.accessible === undefined ? undefined : String(p.accessible), 'aria-label': p.accessibilityLabel, 'data-hint': p.accessibilityHint, 'data-role': p.accessibilityRole }, p.children),
  }
})

import JoiningFeeScreen, { joiningFeeIntroKey } from '../../app/(fee)/joining-fee'
import RenewalPaymentScreen from '../../app/(renewal)/payment'
import { feeCardsKey } from '../../components/fee/fee-cards-cache'
import { JOINING_FEE_HREF, JoiningFeeHomeCard } from '../../components/fee/JoiningFeeHomeCard'
import { feeLaterFor, renewalCardFor } from '../../components/fee/useFeeHomeCards'
import { vyawasthaShulkStatusKey } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { memberValidityKey } from '../../components/member-status/useMemberValidityQuery'
import { RenewalStatusWidget } from '../../components/renewal/RenewalStatusWidget'
import { renewalStatusKey } from '../../components/renewal/useRenewalStatusQuery'
import { CALL_TIMEOUT_MS } from '../../lib/with-timeout'

const LOCALES = ['en', 'hi'] as const
const tr = (key: string, params?: Record<string, unknown>) => realT(key, params as never, { locale: mock.locale, namespace: 'common' })
const never = <T,>() => new Promise<T>(() => undefined)
const fee = (over: Partial<Status> = {}): Status => ({ paid: false, lockInEntered: true, outstanding: [], feeOptional: false, ...over })
const NONE: Renewal = { paid_through: null, days_until_lapse: null, in_renewal_grace: false, grace_remaining_days: null }
const grace = (days: number | null): Renewal => ({ paid_through: null, days_until_lapse: days, in_renewal_grace: true, grace_remaining_days: days })
const LAPSED: Renewal = { ...NONE, days_until_lapse: 0 }
const JUST_PAID: Renewal = { ...NONE, paid_through: '2027-12-31T00:00:00.000Z', days_until_lapse: 460 }
const PAID_LAPSED: Renewal = { ...LAPSED, paid_through: '2026-01-10T00:00:00.000Z' }

let client: QueryClient
const KEY = () => feeCardsKey(mock.session.pariwarId, mock.session.memberId)
const status = (key: readonly unknown[]) => client.getQueryState(key)?.status
/** The three reads have each ANSWERED (a success or a failure) and none is in flight. */
const settled = () =>
  waitFor(() => {
    for (const key of [KEY(), vyawasthaShulkStatusKey, renewalStatusKey]) {
      expect(status(key)).not.toBe('pending')
      expect(client.getQueryState(key)?.fetchStatus).toBe('idle')
    }
  })
const app = (...els: React.ReactElement[]) =>
  render(createElement(QueryClientProvider, { client }, createElement('div', null, ...els)))
/** Home's two fee components, as Home mounts them. */
const home = () => app(createElement(JoiningFeeHomeCard, { key: 'a' }), createElement(RenewalStatusWidget, { key: 'b' }))
const shown = () => ['fee_later', 'fee_due', 'fee_request', 'finish_joining'].filter((k) => screen.queryByTestId(`${k}-card`) !== null)

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60 * 60 * 1000 } } })
  mock.foreground.clear()
  mock.effects.clear()
  mock.locale = 'en'
  for (const f of [mock.status, mock.lockIn, mock.next, mock.renewal, mock.intent, mock.confirm, mock.push, mock.replace, mock.homeCards, mock.renewIntent, mock.renewConfirm]) f.mockReset()
  mock.homeCards.mockResolvedValue({ feeCards: true })
  mock.next.mockResolvedValue({ nextStep: null })
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('the words (`2026-12-25-642` Q4 A, `-644` F2 A, `-646`), byte for byte through the real `t()`', () => {
  const RULED: ReadonlyArray<readonly [string, string, string]> = [
    ['fee_due.card_title', 'Membership fee', 'सदस्यता शुल्क'],
    ['fee_due.grace_body', 'The membership fee is now required. Kindly pay it within 42 days to keep your membership active.', 'अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता सक्रिय रखने के लिए कृपया इसे 42 दिन के भीतर दें।'],
    ['fee_due.last_day_body', 'The membership fee is now required. Kindly pay it today to keep your membership active.', 'अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता सक्रिय रखने के लिए कृपया इसे आज ही दें।'],
    ['fee_due.lapsed_body', 'Your membership has lapsed because the membership fee was not paid. Kindly pay it to restore your membership.', 'सदस्यता शुल्क न देने के कारण आपकी सदस्यता समाप्त हो गई है। अपनी सदस्यता फिर से चालू करने के लिए कृपया शुल्क दें।'],
    ['fee_due.intro_grace', 'The membership fee is now required. Kindly pay it below to keep your membership active.', 'अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता सक्रिय रखने के लिए कृपया इसे नीचे दें।'],
    ['fee_due.intro_lapsed', 'Kindly pay the membership fee below to restore your membership.', 'अपनी सदस्यता फिर से चालू करने के लिए कृपया नीचे सदस्यता शुल्क दें।'],
    ['payment.error_utr_used', 'This payment reference has already been used. Check the UTR in your UPI app and enter it again.', 'यह भुगतान संदर्भ पहले इस्तेमाल हो चुका है। अपने UPI ऐप में UTR देखें और फिर से लिखें।'],
  ]
  it.each(RULED)('%s', (key, en, hi) => {
    expect(realT(key, { count: 42 } as never, { locale: 'en', namespace: 'common' })).toBe(en)
    expect(realT(key, { count: 42 } as never, { locale: 'hi', namespace: 'common' })).toBe(hi)
  })
  it('the button and its hint are the approved `fee_later` words', () => {
    for (const locale of LOCALES) {
      for (const k of ['card_cta', 'card_cta_hint']) {
        expect(realT(`fee_due.${k}`, undefined, { locale, namespace: 'common' })).toBe(realT(`fee_later.${k}`, undefined, { locale, namespace: 'common' }))
      }
    }
  })
})

describe('the card, both components mounted (en + hi)', () => {
  const ROWS: ReadonlyArray<readonly [string, Renewal, string, Record<string, unknown>?]> = [
    ['in grace, 90 days', grace(90), 'fee_due.grace_body', { count: 90 }],
    ['in grace, 2 days', grace(2), 'fee_due.grace_body', { count: 2 }],
    ['the last day', grace(1), 'fee_due.last_day_body'],
    ['past the end, the nightly run not yet in', grace(0), 'fee_due.last_day_body'],
    ['lapsed', LAPSED, 'fee_due.lapsed_body'],
  ]
  for (const locale of LOCALES) {
    for (const [name, renewal, key, params] of ROWS) {
      it(`${name} (${locale}) ⇒ \`fee_due\`, ⛔ \`fee_later\``, async () => {
        mock.locale = locale
        mock.status.mockResolvedValue(fee())
        mock.renewal.mockResolvedValue(renewal)
        home()
        expect(await screen.findByTestId('fee_due-card')).toBeInTheDocument()
        await settled()
        expect(shown()).toEqual(['fee_due'])
        expect(screen.getByText(tr('fee_due.card_title'))).toBeInTheDocument()
        const line = screen.getByText(tr(key, params))
        expect(line).toHaveAttribute('data-live', 'polite')
        expect(line.textContent).not.toMatch(/[०-९{}]/) // Latin numerals, nothing un-interpolated
        expect(screen.queryByText(new RegExp(tr('renewal.paid_through_label')))).toBeNull() // ⛔ a "valid until" line
        const cta = screen.getByTestId('fee_due-card-cta')
        expect(cta).toHaveAttribute('aria-label', tr('fee_due.card_cta'))
        expect(cta).toHaveAttribute('data-hint', tr('fee_due.card_cta_hint'))
        expect(cta).toHaveAttribute('data-accessible', 'true')
        expect(cta).toHaveAttribute('data-height', '48')
        fireEvent.click(cta)
        expect(mock.push).toHaveBeenCalledWith(JOINING_FEE_HREF)
      })
    }
  }
})

describe('AC8’s table — what Home shows, both components mounted', () => {
  const REQ = fee()
  const OPT = fee({ feeOptional: true })
  it.each([
    ['gate false · required · in grace', false, REQ, grace(30), []],
    ['gate false · required · lapsed', false, REQ, LAPSED, []],
    ['optional · in grace (until the next nightly run)', true, OPT, grace(30), ['fee_later']],
    ['optional · lapsed', true, OPT, LAPSED, ['fee_later']],
    ['optional · nothing due', true, OPT, NONE, ['fee_later']],
    ['required · nothing due yet', true, REQ, NONE, ['fee_later']],
    ['required · in grace with no known end', true, REQ, grace(null), ['fee_later']],
    ['paid · required · lapsed ⇒ the renewal card, ⛔ either fee card', true, fee({ paid: true }), PAID_LAPSED, []],
    ['paid · optional · past P ⇒ the request card', true, fee({ paid: true, feeOptional: true }), PAID_LAPSED, ['fee_request']],
    ['paid, no membership year (identity not confirmed)', true, fee({ paid: true }), NONE, []],
    ['just paid, required: the renewal status NEW, the fee status still old ⇒ ⛔ "You joined without paying"', true, REQ, JUST_PAID, []],
    ['just paid, optional: the same', true, OPT, JUST_PAID, []],
  ] as const)('%s', async (_name, gate, feeStatus, renewal, want) => {
    mock.homeCards.mockResolvedValue({ feeCards: gate })
    mock.status.mockResolvedValue(feeStatus)
    mock.renewal.mockResolvedValue(renewal)
    home()
    await settled()
    expect(shown()).toEqual(want)
    if (_name.startsWith('paid · required')) expect(screen.getByText(tr('renewal.lapsed'))).toBeInTheDocument()
  })

  it('required · the renewal status FAILED, no data ⇒ nothing ("at any time" may be untrue)', async () => {
    mock.status.mockResolvedValue(REQ)
    mock.renewal.mockRejectedValue(new Error('down'))
    home()
    await settled()
    expect(shown()).toEqual([])
  })

  it('required · the renewal status LOADING ⇒ nothing', async () => {
    mock.status.mockResolvedValue(REQ)
    mock.renewal.mockImplementation(() => never<Renewal>())
    home()
    await waitFor(() => expect([status(KEY()), status(vyawasthaShulkStatusKey)]).toEqual(['success', 'success']))
    expect(status(renewalStatusKey)).toBe('pending')
    expect(shown()).toEqual([])
  })

  it.each([
    ['the last good status says required, in grace', REQ, grace(30), []],
    ['… required, lapsed', REQ, LAPSED, []],
    ['… required, nothing due', REQ, NONE, ['fee_later']],
    ['… optional', OPT, grace(30), ['fee_later']],
  ] as const)('the fee status FAILED on a re-read — %s', async (_name, feeStatus, renewal, want) => {
    mock.status.mockResolvedValueOnce(feeStatus).mockRejectedValue(new Error('down'))
    mock.renewal.mockResolvedValue(renewal)
    home()
    await settled()
    act(() => mock.focus())
    await waitFor(() => expect(status(vyawasthaShulkStatusKey)).toBe('error'))
    await settled()
    expect(client.getQueryData(vyawasthaShulkStatusKey)).toEqual(feeStatus) // the last good answer IS there
    expect(shown()).toEqual(want)
  })

  it('… required, and no renewal status at all ⇒ nothing', async () => {
    mock.status.mockResolvedValueOnce(REQ).mockRejectedValue(new Error('down'))
    mock.renewal.mockRejectedValue(new Error('down'))
    home()
    await settled()
    act(() => mock.focus())
    await waitFor(() => expect(status(vyawasthaShulkStatusKey)).toBe('error'))
    await settled()
    expect(shown()).toEqual([])
  })

  it('the pure deciders never let both cards through, over every input', () => {
    const fees = [undefined, ...[true, false].flatMap((paid) => [true, false].flatMap((feeOptional) => [true, false].map((lockInEntered) => ({ paid, feeOptional, lockInEntered }))))]
    const renewals = [undefined, NONE, LAPSED, grace(null), grace(0), grace(1), grace(90)]
    let due = 0
    for (const f of fees) {
      for (const r of renewals) {
        expect(renewalCardFor(f, r, false)).toBeNull()
        expect(feeLaterFor(f, r, false)).toBe(false)
        if (renewalCardFor(f, r, true) === 'fee_due') {
          due += 1
          expect(feeLaterFor(f, r, true)).toBe(false)
          expect([f!.paid, f!.feeOptional]).toEqual([false, false])
        }
      }
    }
    expect(due).toBe(8) // 4 standings × `lockInEntered` either way
  })
})

describe('Home re-reads both statuses (focus, foreground)', () => {
  it.each([
    ['focus', () => mock.focus()],
    ['foreground', () => { for (const l of [...mock.foreground]) l('active') }],
  ] as const)('the fee is made required and the grace starts while Home is open ⇒ the card on %s, one read each', async (_name, go) => {
    mock.status.mockResolvedValue(fee({ feeOptional: true }))
    mock.renewal.mockResolvedValue(NONE)
    home()
    await settled()
    expect(shown()).toEqual(['fee_later'])
    mock.status.mockClear().mockResolvedValue(fee())
    mock.renewal.mockClear().mockResolvedValue(grace(90))
    act(go)
    expect(await screen.findByTestId('fee_due-card')).toBeInTheDocument()
    await settled()
    expect(shown()).toEqual(['fee_due'])
    expect([mock.status.mock.calls.length, mock.renewal.mock.calls.length]).toEqual([1, 1]) // the two components JOIN one read
  })

  it('a request that never settles is given up, and the next focus asks again (both reads)', async () => {
    vi.useFakeTimers()
    try {
      mock.status.mockImplementation(() => never<Status>())
      mock.renewal.mockImplementation(() => never<Renewal>())
      home()
      await act(async () => { await vi.advanceTimersByTimeAsync(0) })
      act(() => mock.focus())
      expect([mock.status.mock.calls.length, mock.renewal.mock.calls.length]).toEqual([1, 1]) // joined, ⛔ a second request
      await act(async () => { await vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS + 1) })
      expect([status(vyawasthaShulkStatusKey), status(renewalStatusKey)]).toEqual(['error', 'error'])
      mock.status.mockResolvedValue(fee())
      mock.renewal.mockResolvedValue(grace(30))
      act(() => mock.focus())
      await act(async () => { await vi.advanceTimersByTimeAsync(50) })
      expect(shown()).toEqual(['fee_due'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('the listeners go with Home', async () => {
    mock.status.mockResolvedValue(fee())
    mock.renewal.mockResolvedValue(NONE)
    const { unmount } = home()
    await settled()
    unmount()
    expect(mock.foreground.size).toBe(0)
  })
})

describe('the joining-fee screen', () => {
  const INTENT = { upiUrl: 'upi://pay', tr: 'tr-1', amountInr: 110, vpa: 'twt@upi' }
  const ready = () => screen.findByLabelText(tr('payment.utr_label'))
  const INTROS = ['fee_request.card_body', 'fee_later.card_body', 'fee_due.intro_grace', 'fee_due.intro_lapsed']
  const intro = () => INTROS.filter((k) => screen.queryByText(tr(k)) !== null)

  it('`joiningFeeIntroKey` — the fee required, never paid', () => {
    const f = { paid: false, feeOptional: false }
    expect(joiningFeeIntroKey(f, grace(30))).toBe('fee_due.intro_grace')
    expect(joiningFeeIntroKey(f, LAPSED)).toBe('fee_due.intro_lapsed')
    expect(joiningFeeIntroKey(f, NONE)).toBe('fee_later.card_body')
    expect(joiningFeeIntroKey(f, undefined)).toBeNull()
    expect(joiningFeeIntroKey({ paid: false, feeOptional: true }, grace(30))).toBe('fee_later.card_body') // as Home's card
    expect(joiningFeeIntroKey({ paid: true, feeOptional: false }, PAID_LAPSED)).toBe('fee_request.card_body') // unchanged
  })

  for (const locale of LOCALES) {
    it.each([
      ['in grace', grace(30), 'fee_due.intro_grace'],
      ['lapsed', LAPSED, 'fee_due.intro_lapsed'],
    ] as const)(`%s ⇒ its own intro, ⛔ "You can pay it at any time." (${locale})`, async (_name, renewal, key) => {
      mock.locale = locale
      mock.status.mockResolvedValue(fee())
      mock.renewal.mockResolvedValue(renewal)
      mock.intent.mockResolvedValue(INTENT)
      app(createElement(JoiningFeeScreen))
      await ready()
      await waitFor(() => expect(intro()).toEqual([key]))
    })
  }

  it('a STALE persisted renewal status is ⛔ used: no intro until this mount’s read answers; a failed one ⇒ none', async () => {
    client.setQueryData(renewalStatusKey, NONE)
    mock.status.mockResolvedValue(fee())
    let answer!: (r: Renewal) => void
    mock.renewal.mockImplementation(() => new Promise<Renewal>((resolve) => { answer = resolve }))
    mock.intent.mockResolvedValue(INTENT)
    const a = app(createElement(JoiningFeeScreen))
    await ready()
    await waitFor(() => expect(status(vyawasthaShulkStatusKey)).toBe('success'))
    expect(intro()).toEqual([])
    await act(async () => { answer(LAPSED) })
    await waitFor(() => expect(intro()).toEqual(['fee_due.intro_lapsed']))
    a.unmount()
    client.clear()
    mock.renewal.mockReset().mockRejectedValue(new Error('down'))
    app(createElement(JoiningFeeScreen))
    await ready()
    await waitFor(() => expect([status(vyawasthaShulkStatusKey), status(renewalStatusKey)]).toEqual(['success', 'error']))
    expect(intro()).toEqual([])
  })

  it('a LATER re-read in flight (the return from the UPI app) keeps the intro on screen', async () => {
    mock.status.mockResolvedValue(fee())
    mock.renewal.mockResolvedValue(LAPSED)
    mock.intent.mockResolvedValue(INTENT)
    app(createElement(JoiningFeeScreen))
    await ready()
    await waitFor(() => expect(intro()).toEqual(['fee_due.intro_lapsed']))
    mock.status.mockImplementation(() => never<Status>())
    mock.renewal.mockImplementation(() => never<Renewal>())
    act(() => {
      void client.refetchQueries({ queryKey: vyawasthaShulkStatusKey })
      void client.refetchQueries({ queryKey: renewalStatusKey })
    })
    await waitFor(() => expect(client.getQueryState(renewalStatusKey)?.fetchStatus).toBe('fetching'))
    expect(intro()).toEqual(['fee_due.intro_lapsed'])
  })

  it('a LATER re-read that FAILS keeps the intro on screen', async () => {
    mock.status.mockResolvedValue(fee())
    mock.renewal.mockResolvedValue(LAPSED)
    mock.intent.mockResolvedValue(INTENT)
    app(createElement(JoiningFeeScreen))
    await ready()
    await waitFor(() => expect(intro()).toEqual(['fee_due.intro_lapsed']))
    mock.status.mockRejectedValue(new Error('down'))
    mock.renewal.mockRejectedValue(new Error('down'))
    await act(async () => {
      await client.refetchQueries({ queryKey: vyawasthaShulkStatusKey })
      await client.refetchQueries({ queryKey: renewalStatusKey })
    })
    await waitFor(() => expect([status(vyawasthaShulkStatusKey), status(renewalStatusKey)]).toEqual(['error', 'error']))
    expect(intro()).toEqual(['fee_due.intro_lapsed'])
  })

  for (const renewalRead of ['in flight', 'failed'] as const) {
    it(`the fee made required while the screen is open, the renewal re-read ${renewalRead} ⇒ ⛔ the held "You can pay it at any time"`, async () => {
      mock.status.mockResolvedValue(fee({ feeOptional: true }))
      mock.renewal.mockResolvedValue(NONE)
      mock.intent.mockResolvedValue(INTENT)
      app(createElement(JoiningFeeScreen))
      await ready()
      await waitFor(() => expect(intro()).toEqual(['fee_later.card_body']))
      mock.status.mockResolvedValue(fee())
      mock.renewal.mockImplementation(() => (renewalRead === 'failed' ? Promise.reject(new Error('down')) : never<Renewal>()))
      await act(async () => {
        void client.refetchQueries({ queryKey: renewalStatusKey })
        await client.refetchQueries({ queryKey: vyawasthaShulkStatusKey })
        await new Promise((resolve) => setTimeout(resolve, 20))
      })
      expect(client.getQueryData(vyawasthaShulkStatusKey)).toEqual(fee())
      expect(intro()).toEqual([])
      // The renewal status answers ⇒ the true line.
      mock.renewal.mockResolvedValue(grace(90))
      await act(async () => {
        await client.refetchQueries({ queryKey: renewalStatusKey }, { cancelRefetch: true })
      })
      await waitFor(() => expect(intro()).toEqual(['fee_due.intro_grace']))
    })
  }

  for (const renewalRead of ['in flight', 'failed'] as const) {
    it(`required all along, the 90 days not started: "You can pay it at any time" is true and STAYS while the renewal re-read is ${renewalRead}`, async () => {
      mock.status.mockResolvedValue(fee())
      mock.renewal.mockResolvedValue(NONE)
      mock.intent.mockResolvedValue(INTENT)
      app(createElement(JoiningFeeScreen))
      await ready()
      await waitFor(() => expect(intro()).toEqual(['fee_later.card_body']))
      mock.renewal.mockImplementation(() => (renewalRead === 'failed' ? Promise.reject(new Error('down')) : never<Renewal>()))
      await act(async () => {
        void client.refetchQueries({ queryKey: renewalStatusKey })
        await client.refetchQueries({ queryKey: vyawasthaShulkStatusKey })
        await new Promise((resolve) => setTimeout(resolve, 20))
      })
      expect(client.getQueryState(vyawasthaShulkStatusKey)?.fetchStatus).toBe('idle')
      const renewal = client.getQueryState(renewalStatusKey)
      expect(renewalRead === 'failed' ? renewal?.status : renewal?.fetchStatus).toBe(renewalRead === 'failed' ? 'error' : 'fetching')
      expect(intro()).toEqual(['fee_later.card_body'])
    })
  }

  it('a Confirm whose reply was lost: the status screen’s read is stale at once, on BOTH payment screens', async () => {
    mock.status.mockResolvedValue(fee())
    mock.renewal.mockResolvedValue(LAPSED)
    mock.intent.mockResolvedValue(INTENT)
    mock.renewIntent.mockResolvedValue(INTENT)
    mock.confirm.mockRejectedValue(new Error('network'))
    mock.renewConfirm.mockRejectedValue(new Error('network'))
    for (const Screen of [JoiningFeeScreen, RenewalPaymentScreen]) {
      client.setQueryData(memberValidityKey, { validity: {} })
      expect(client.getQueryState(memberValidityKey)?.isInvalidated).toBe(false)
      const { unmount } = app(createElement(Screen))
      fireEvent.change(await ready(), { target: { value: '123456789012' } })
      fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
      expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument()
      expect(client.getQueryState(memberValidityKey)?.isInvalidated).toBe(true)
      unmount()
    }
  })

  it('the renewal screen: the reference edited while Confirm runs ⇒ ⛔ the OLD one’s failure beside the new one', async () => {
    mock.renewIntent.mockResolvedValue(INTENT)
    let refuse!: (err: Error) => void
    mock.renewConfirm.mockImplementationOnce(() => new Promise((_resolve, reject) => { refuse = reject }))
    app(createElement(RenewalPaymentScreen))
    const field = await ready()
    fireEvent.change(field, { target: { value: '123456789012' } })
    fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
    await waitFor(() => expect(mock.renewConfirm).toHaveBeenCalledTimes(1))
    fireEvent.change(field, { target: { value: '999999999999' } })
    await act(async () => { refuse(new ApiError(409, 'vyawastha_shulk.utr_already_used', 'x')) })
    await waitFor(() => expect(screen.getByLabelText(tr('payment.confirm_cta'))).not.toBeDisabled())
    expect(screen.queryByText(tr('payment.error_utr_used'))).toBeNull()
  })

  it('just paid, the renewal status answering first: ⛔ "You can pay it at any time" beside the old fee status', async () => {
    mock.status.mockResolvedValue(fee())
    mock.renewal.mockResolvedValue(LAPSED)
    mock.intent.mockResolvedValue(INTENT)
    app(createElement(JoiningFeeScreen))
    await ready()
    await waitFor(() => expect(intro()).toEqual(['fee_due.intro_lapsed']))
    mock.status.mockImplementation(() => never<Status>())
    mock.renewal.mockResolvedValue({ ...NONE, paid_through: '2027-12-31T00:00:00.000Z', days_until_lapse: 460 })
    await act(async () => {
      void client.refetchQueries({ queryKey: vyawasthaShulkStatusKey })
      await client.refetchQueries({ queryKey: renewalStatusKey })
      // The observers are told on a timer — without this the assertion reads the screen from before the new answer.
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(client.getQueryState(vyawasthaShulkStatusKey)?.fetchStatus).toBe('fetching')
    expect(intro()).toEqual(['fee_due.intro_lapsed'])
  })

  it('paying from `fee_due`: the card is GONE on Home, ⛔ a restart', async () => {
    let paid = false
    mock.status.mockImplementation(async () => fee({ paid }))
    mock.renewal.mockImplementation(async () => (paid ? { ...NONE, paid_through: '2027-12-31T00:00:00.000Z', days_until_lapse: 460 } : LAPSED))
    mock.intent.mockResolvedValue(INTENT)
    mock.confirm.mockImplementation(async () => {
      paid = true
      return { receipt: {}, lockInEntered: true, outstanding: [] }
    })
    app(createElement(JoiningFeeHomeCard, { key: 'a' }), createElement(RenewalStatusWidget, { key: 'b' }), createElement(JoiningFeeScreen, { key: 'c' }))
    expect(await screen.findByTestId('fee_due-card')).toBeInTheDocument()
    fireEvent.change(await ready(), { target: { value: '123456789012' } })
    fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    await waitFor(() => expect(shown()).toEqual([]))
  })

  for (const locale of LOCALES) {
    it(`a payment reference already used ⇒ its own line, ⛔ the generic one; any other failure ⇒ the generic one (${locale})`, async () => {
      mock.locale = locale
      mock.status.mockResolvedValue(fee())
      mock.renewal.mockResolvedValue(LAPSED)
      mock.intent.mockResolvedValue(INTENT)
      mock.confirm.mockRejectedValueOnce(new ApiError(409, 'vyawastha_shulk.utr_already_used', 'x')).mockRejectedValueOnce(new ApiError(409, 'vyawastha_shulk.member_terminal', 'x'))
      app(createElement(JoiningFeeScreen))
      fireEvent.change(await ready(), { target: { value: '123456789012' } })
      fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
      expect(await screen.findByText(tr('payment.error_utr_used'))).toBeInTheDocument()
      expect(screen.queryByText(tr('payment.error_generic'))).toBeNull()
      fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
      expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument()
      expect(screen.queryByText(tr('payment.error_utr_used'))).toBeNull()
    })
  }

  it.each(LOCALES)('Story 7.24 (DL6) — the renewal payment screen: a number that cannot be one has its own line and is ⛔ not sent; a 16-character one is (%s)', async (locale) => {
    mock.locale = locale
    mock.renewIntent.mockResolvedValue(INTENT)
    mock.renewConfirm.mockResolvedValue({ renewed: true })
    app(createElement(RenewalPaymentScreen))
    const box = await ready()
    fireEvent.change(box, { target: { value: '1234567890123456' } })
    fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
    expect(await screen.findByText(tr('payment.utr_invalid'))).toBeInTheDocument()
    expect(mock.renewConfirm).not.toHaveBeenCalled()
    fireEvent.change(box, { target: { value: 'sbin526010123456' } })
    expect(screen.queryByText(tr('payment.utr_invalid'))).toBeNull()
    fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(mock.renewConfirm).toHaveBeenCalledTimes(1)
  })

  it('the renewal payment screen: the same line for the same 409; a success also refreshes the status screen’s read (`3.19a-CR2-W1`)', async () => {
    mock.renewIntent.mockResolvedValue(INTENT)
    mock.renewConfirm.mockRejectedValueOnce(new ApiError(409, 'vyawastha_shulk.utr_already_used', 'x')).mockResolvedValueOnce({ renewed: true })
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    app(createElement(RenewalPaymentScreen))
    fireEvent.change(await ready(), { target: { value: '123456789012' } })
    const button = screen.getByLabelText(tr('payment.confirm_cta'))
    fireEvent.click(button)
    expect(await screen.findByText(tr('payment.error_utr_used'))).toBeInTheDocument()
    fireEvent.click(button)
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: renewalStatusKey })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: memberValidityKey })
  })
})
