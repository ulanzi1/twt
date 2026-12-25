// @vitest-environment jsdom
// Story 3.14 (`2026-12-12-584` Q2 (c2), (d1), (d2) — Trustee-ratified) — the renewal card, EXECUTED against a REAL `QueryClient`
// and the REAL `t()` in a switchable locale ([[feedback_stub_must_call_not_transcribe]]). Stubbed: the transport, the router and
// the tamagui primitives.
//   · (c2) ⛔ RENEWAL card while the Pariwar's fee is OPTIONAL — nobody lapses then (`-524` item 6), so "lapsed" would be untrue;
//     ⛔ card while the fee status is loading or has failed (fail-soft — the widget's own rule);
//   · (d1) / (d2) where the fee is REQUIRED: the ruled words — "…your colleagues' support", "Membership valid until".
// History: until Story 3.19a this file also pinned "(c2) ⛔ card at all while the fee is OPTIONAL". Story 3.19a (`2026-12-12-586`
// option A, `-588` Q4 A; DL1 A) puts the "Membership fee" REQUEST card in that slot for a paid member whose paid-for year has
// ended — the AC1 outcome table below IS the leg list (one leg per row), plus the ruled words through the real `t()` (en + hi), the
// button's route, the a11y shape and ⛔ a live region. The tamagui mock forwards the a11y props as `data-*` (Trap 1).
// Story 3.19b (AC5, AC6; `-620`): BOTH cards of this slot show only on a fresh `{ feeCards: true }` from the fee-cards gate. HARNESS
// (Trap 1): the gate's transport (`vyawasthaShulkHomeCards`, `true` by default) and the session / known-people mocks it needs; every
// "nothing shows" leg first waits for the gate's read to succeed (in `settled()`, or one line per leg). This file's `useFocusEffect`
// mock is a no-op and its `AppState` mock drops the handler (Trap 2) — the re-read rows use `client.refetchQueries`.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'
import { ApiError } from '@twt/api-client'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type Renewal = {
  paid_through: string | null
  days_until_lapse: number | null
  in_renewal_grace: boolean
  grace_remaining_days: number | null
}

type HomeCards = { feeCards: boolean }

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  session: { pariwarId: 'p-3-19b', memberId: 'm-3-19b' },
  homeCards: vi.fn<() => Promise<HomeCards>>(),
  status: vi.fn<() => Promise<Status>>(),
  renewal: vi.fn<() => Promise<Renewal>>(),
  push: vi.fn(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    vyawasthaShulkStatus: () => mock.status(),
    vyawasthaShulkRenewalStatus: () => mock.renewal(),
    vyawasthaShulkHomeCards: () => mock.homeCards(),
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
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>) => t(key, params as never, { locale: mock.locale, namespace: 'common' }),
    useLocale: () => ({ locale: mock.locale }),
  }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ push: mock.push }), useFocusEffect: () => undefined }))
// Story 3.19a — the widget imports `JOINING_FEE_HREF` from `JoiningFeeHomeCard`, whose module graph reaches `react-native` (Flow
// source vitest cannot parse); nothing here renders that card.
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove: () => undefined }) } }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type A11y = {
    children?: React.ReactNode
    testID?: string
    accessible?: boolean
    accessibilityRole?: string
    accessibilityHint?: string
    accessibilityLabel?: string
    accessibilityLiveRegion?: string
    height?: number
    onPress?: () => void
  }
  const a11y = (p: A11y) => ({
    'data-testid': p.testID,
    'data-accessible': p.accessible === undefined ? undefined : String(p.accessible),
    'data-role': p.accessibilityRole,
    'data-hint': p.accessibilityHint,
    'data-label': p.accessibilityLabel,
    'data-live': p.accessibilityLiveRegion,
    'data-height': p.height === undefined ? undefined : String(p.height),
  })
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  const text = (p: A11y) => createElement('p', a11y(p), p.children)
  return {
    YStack: box,
    Paragraph: text,
    Text: text,
    Button: (p: A11y) => createElement('button', { ...a11y(p), onClick: p.onPress }, p.children),
  }
})

import { JOINING_FEE_HREF } from '../../components/fee/JoiningFeeHomeCard'
import { renewalCardFor } from '../../components/fee/useFeeHomeCards'
import { RenewalStatusWidget } from '../../components/renewal/RenewalStatusWidget'
import { feeCardsKey } from '../../components/fee/fee-cards-cache'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const never = <T,>() => new Promise<T>(() => undefined)
const st = (feeOptional: boolean): Status => ({ paid: true, lockInEntered: true, outstanding: [], feeOptional })
/** Past `valid_through` and past grace: the "lapsed" line. */
const LAPSED: Renewal = { paid_through: '2026-01-10T00:00:00.000Z', days_until_lapse: 0, in_renewal_grace: false, grace_remaining_days: null }
/** `days_until_lapse` as the server counts it (`renewal-read.ts`: 91 at now = P, 92 just before). */
const at = (days: number | null, paidThrough: string | null = '2026-01-10T00:00:00.000Z'): Renewal => ({
  paid_through: paidThrough,
  days_until_lapse: days,
  in_renewal_grace: false,
  grace_remaining_days: null,
})

let client: QueryClient
const KEY = () => feeCardsKey(mock.session.pariwarId, mock.session.memberId)
/** Story 3.19b (Trap 1 (ii)) — the gate has ANSWERED: a "nothing shows" leg is not passing on a pending gate. */
const gateSettled = () => waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('success'))
const app = () => render(createElement(QueryClientProvider, { client }, createElement(RenewalStatusWidget)))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  mock.locale = 'en'
  mock.status.mockReset()
  mock.renewal.mockReset()
  // Story 3.19b — no death report stands: the fee cards may show (the existing legs run with it, unedited).
  mock.homeCards.mockReset().mockResolvedValue({ feeCards: true })
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('Story 3.14 — the renewal card (`-584` Q2 (c2), (d1), (d2))', () => {
  it.each(['en', 'hi'] as const)('fee REQUIRED, lapsed ⇒ the card with the ruled words (%s)', async (locale) => {
    mock.locale = locale
    mock.status.mockResolvedValue(st(false))
    mock.renewal.mockResolvedValue(LAPSED)
    app()
    expect(await screen.findByText(tr('renewal.lapsed'))).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`^${tr('renewal.paid_through_label')} `))).toBeInTheDocument()
  })

  it('the ruled words, verbatim', () => {
    expect(tr('renewal.lapsed')).toBe("Your membership has lapsed. Renew so your family can again receive your colleagues' support.")
    expect(tr('renewal.paid_through_label')).toBe('Membership valid until')
    mock.locale = 'hi'
    expect(tr('renewal.lapsed')).toBe('आपकी सदस्यता समाप्त हो गई है। नवीनीकरण करें, ताकि आपके परिवार को फिर से साथियों का सहयोग मिल सके।')
    expect(tr('renewal.paid_through_label')).toBe('सदस्यता इस तिथि तक मान्य')
  })

  it('⭐ fee OPTIONAL ⇒ ⛔ RENEWAL card, even with a lapsed horizon (Story 3.19a: the request card instead)', async () => {
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(LAPSED)
    app()
    expect(await screen.findByTestId('fee_request-card')).toBeInTheDocument()
    expect(screen.queryByText(tr('renewal.lapsed'))).not.toBeInTheDocument()
    expect(screen.queryByText(new RegExp(`^${tr('renewal.paid_through_label')} `))).not.toBeInTheDocument()
  })

  it('the fee status LOADING, or FAILED ⇒ ⛔ card (fail-soft)', async () => {
    mock.renewal.mockResolvedValue(LAPSED)
    mock.status.mockImplementationOnce(() => never<Status>())
    const a = app()
    await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
    await gateSettled()
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    client.clear()
    mock.status.mockRejectedValue(new Error('down'))
    const b = app()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    await gateSettled()
    expect(b.container).toBeEmptyDOMElement()
  })
})

const settled = async () => {
  await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
  await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
  await gateSettled()
}

describe('Story 3.19a AC1 — the outcome table, one leg per row (`-586` item 2, `-588` Q4 A, DL1 A, DL5)', () => {
  it.each([0, 91])('row 1: fee optional, paid, `days_until_lapse` %i (≤ 91, now ≥ P) ⇒ the request card', async (days) => {
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(at(days))
    app()
    expect(await screen.findByTestId('fee_request-card')).toBeInTheDocument()
  })

  it.each([92, 365])('row 2: fee optional, paid, `days_until_lapse` %i (> 91 — first year, or paid ahead) ⇒ nothing', async (days) => {
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(at(days))
    const { container } = app()
    await settled()
    expect(container).toBeEmptyDOMElement()
  })

  it('row 3: fee optional, `paid_through` null (never paid, OR paid with no year — DL5) ⇒ nothing from this widget', async () => {
    mock.status.mockResolvedValue({ paid: true, lockInEntered: true, outstanding: [], feeOptional: true })
    mock.renewal.mockResolvedValue(at(null, null))
    const { container } = app()
    await settled()
    expect(container).toBeEmptyDOMElement()
  })

  it.each([0, 91])('row 4: fee REQUIRED, paid, `days_until_lapse` %i ⇒ the renewal card, ⛔ the request card', async (days) => {
    mock.status.mockResolvedValue(st(false))
    mock.renewal.mockResolvedValue(at(days))
    app()
    expect(await screen.findByText(new RegExp(`^${tr('renewal.paid_through_label')} `))).toBeInTheDocument()
    expect(screen.queryByTestId('fee_request-card')).not.toBeInTheDocument()
  })

  it('fee status FAILED with a past-P renewal read ⇒ ⛔ request card (fail-soft)', async () => {
    mock.status.mockRejectedValue(new Error('down'))
    mock.renewal.mockResolvedValue(at(0))
    const { container } = app()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
    await gateSettled()
    expect(container).toBeEmptyDOMElement()
  })
})

describe('Story 3.19a AC2 / AC3 — the request card: words, button, a11y shape', () => {
  it.each(['en', 'hi'] as const)('title, body and button are the ruled words through the real `t()` (%s)', async (locale) => {
    mock.locale = locale
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(at(0))
    app()
    await screen.findByTestId('fee_request-card')
    const ruled =
      locale === 'en'
        ? ['Membership fee', 'Your fee helps the Trust with its day-to-day work. You can pay it whenever you wish.', 'Pay the fee']
        : [
            'सदस्यता शुल्क',
            'आपका शुल्क ट्रस्ट के रोज़मर्रा के कामकाज में मदद करता है। आप इसे जब चाहें दे सकते हैं।',
            'शुल्क का भुगतान करें',
          ]
    for (const line of ruled) expect(screen.getByText(line)).toBeInTheDocument()
  })

  it('"Pay the fee" pushes the joining-fee screen (DL2 A — "same button as today")', async () => {
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(at(0))
    mock.push.mockReset()
    app()
    ;(await screen.findByTestId('fee_request-card-cta')).click()
    expect(mock.push).toHaveBeenCalledWith(JOINING_FEE_HREF)
    expect(JOINING_FEE_HREF).toBe('/(fee)/joining-fee')
  })

  it("the `fee_later` card's shape: header title, accessible 48-high button with its hint, ⛔ a live region", async () => {
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(at(0))
    const { container } = app()
    await screen.findByTestId('fee_request-card')
    expect(screen.getByText(tr('fee_request.card_title'))).toHaveAttribute('data-role', 'header')
    const cta = screen.getByTestId('fee_request-card-cta')
    expect(cta).toHaveAttribute('data-accessible', 'true')
    expect(cta).toHaveAttribute('data-role', 'button')
    expect(cta).toHaveAttribute('data-height', '48')
    expect(cta).toHaveAttribute('data-label', tr('fee_request.card_cta'))
    expect(cta).toHaveAttribute('data-hint', tr('fee_request.card_cta_hint'))
    expect(container.querySelector('[data-live]')).toBeNull()
  })
})

describe('Story 3.19a — `renewalCardFor`, pure (AC1 rows + the fail-soft inputs)', () => {
  const OPT = { paid: true, feeOptional: true }
  const REQ = { paid: true, feeOptional: false }
  it.each([
    ['row 1, now = P', OPT, at(91), 'fee_request'],
    ['row 1, past P', OPT, at(0), 'fee_request'],
    ['row 2, just before P', OPT, at(92), null],
    ['row 3, no paid year', OPT, at(null, null), null],
    ['row 3, paid_through set but no figure', OPT, at(null), null],
    ['row 4, required at P', REQ, at(91), 'renewal'],
    ['row 4, required before P', REQ, at(92), null],
    ['fee loading / failed', undefined, at(0), null],
    ['renewal data absent', OPT, undefined, null],
    ['renewal data absent, required', REQ, undefined, null],
  ] as const)('%s', (_name, fee, renewal, want) => {
    expect(renewalCardFor(fee, renewal, true)).toBe(want)
  })

  // Story 3.19b (AC5) — `feeCardsShown: false` ⇒ null, before the rest, in BOTH arms.
  it.each([
    ['request card row, gate false', OPT, at(0)],
    ['request card at P, gate false', OPT, at(91)],
    ['renewal card row, gate false', REQ, at(0)],
    ['renewal card at P, gate false', REQ, at(91)],
  ] as const)('%s ⇒ null', (_name, fee, renewal) => {
    expect(renewalCardFor(fee, renewal, true)).not.toBeNull() // the control: the same inputs show a card with the gate open
    expect(renewalCardFor(fee, renewal, false)).toBeNull()
  })
})

describe('Story 3.19b (AC5, AC6) — cards 2 and 3 hidden while a death report stands', () => {
  // Card 2 (fee REQUIRED, past P — the renewal card, NO testID: by its "Membership valid until" line); card 3 (fee optional, paid,
  // past P — the request card).
  const CARDS = [
    ['card 2 (renewal, fee required)', false, () => screen.queryByText(new RegExp(`^${tr('renewal.paid_through_label')} `))],
    ['card 3 (request, fee optional)', true, () => screen.queryByTestId('fee_request-card')],
  ] as const
  const refetchGate = () => act(async () => { await client.refetchQueries({ queryKey: ['fee-cards'] }) })

  for (const [name, feeOptional, card] of CARDS) {
    describe(name, () => {
      beforeEach(() => {
        mock.status.mockResolvedValue(st(feeOptional))
        mock.renewal.mockResolvedValue(at(0))
      })

      it('fresh success `true` ⇒ shows (the control)', async () => {
        app()
        await waitFor(() => expect(card()).toBeInTheDocument())
      })

      it('fresh success `false` ⇒ HIDDEN', async () => {
        mock.homeCards.mockResolvedValue({ feeCards: false })
        const { container } = app()
        await settled()
        expect(client.getQueryData(KEY())).toEqual({ feeCards: false })
        expect(card()).toBeNull()
        expect(container).toBeEmptyDOMElement()
      })

      it('the gate LOADING (first read) ⇒ hidden', async () => {
        mock.homeCards.mockImplementation(() => never<HomeCards>())
        const { container } = app()
        await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
        await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
        expect(client.getQueryState(KEY())?.status).toBe('pending')
        expect(container).toBeEmptyDOMElement()
      })

      it('the gate FAILED (a 4xx — ⛔ retried) ⇒ hidden', async () => {
        mock.homeCards.mockRejectedValue(new ApiError(403, 'x', 'x'))
        const { container } = app()
        await waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('error'))
        await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
        expect(mock.homeCards).toHaveBeenCalledTimes(1)
        expect(container).toBeEmptyDOMElement()
      })

      it('success `true`, then a FAILED re-read ⇒ hidden (the old `true` is still in the cache)', async () => {
        app()
        await waitFor(() => expect(card()).toBeInTheDocument())
        mock.homeCards.mockRejectedValue(new Error('down'))
        await refetchGate()
        await waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('error'))
        expect(client.getQueryData(KEY())).toEqual({ feeCards: true })
        expect(card()).toBeNull()
      })

      it('success `false`, then a success `true` (the innocent finding) ⇒ shows again', async () => {
        mock.homeCards.mockResolvedValue({ feeCards: false })
        app()
        await settled()
        expect(card()).toBeNull()
        mock.homeCards.mockResolvedValue({ feeCards: true })
        await refetchGate()
        await waitFor(() => expect(card()).toBeInTheDocument())
      })

      it('success `true`, a re-read IN FLIGHT ⇒ still shows (chosen — "Show; name it"); then `false` (a claim filed) ⇒ HIDDEN', async () => {
        app()
        await waitFor(() => expect(card()).toBeInTheDocument())
        let answer!: (v: HomeCards) => void
        mock.homeCards.mockImplementation(() => new Promise<HomeCards>((resolve) => { answer = resolve }))
        let pending!: Promise<unknown>
        act(() => { pending = client.refetchQueries({ queryKey: ['fee-cards'] }) })
        await waitFor(() => expect(client.getQueryState(KEY())?.fetchStatus).toBe('fetching'))
        expect(card()).toBeInTheDocument()
        await act(async () => { answer({ feeCards: false }); await pending })
        await waitFor(() => expect(card()).toBeNull())
      })
    })
  }
})
