// @vitest-environment jsdom
// Story 3.14 (`2026-12-12-584` Q2 (c2), (d1), (d2) — Trustee-ratified) — the renewal card, EXECUTED against a REAL `QueryClient`
// and the REAL `t()` in a switchable locale ([[feedback_stub_must_call_not_transcribe]]). Stubbed: the transport, the router and
// the tamagui primitives.
//   · (c2) ⛔ card while the Pariwar's fee is OPTIONAL — nobody lapses then (`-524` item 6), so "lapsed" would be untrue;
//     ⛔ card while the fee status is loading or has failed (fail-soft — the widget's own rule);
//   · (d1) / (d2) where the fee is REQUIRED: the ruled words — "…your colleagues' support", "Membership valid until".
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type Renewal = {
  paid_through: string | null
  days_until_lapse: number | null
  in_renewal_grace: boolean
  grace_remaining_days: number | null
}

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  status: vi.fn<() => Promise<Status>>(),
  renewal: vi.fn<() => Promise<Renewal>>(),
  push: vi.fn(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    vyawasthaShulkStatus: () => mock.status(),
    vyawasthaShulkRenewalStatus: () => mock.renewal(),
  },
}))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>) => t(key, params as never, { locale: mock.locale, namespace: 'common' }),
    useLocale: () => ({ locale: mock.locale }),
  }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ push: mock.push }) }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  const text = ({ children }: { children?: React.ReactNode }) => createElement('p', null, children)
  return {
    YStack: box,
    Paragraph: text,
    Text: text,
    Button: (p: { children?: React.ReactNode; onPress?: () => void }) => createElement('button', { onClick: p.onPress }, p.children),
  }
})

import { RenewalStatusWidget } from '../../components/renewal/RenewalStatusWidget'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const never = <T,>() => new Promise<T>(() => undefined)
const st = (feeOptional: boolean): Status => ({ paid: true, lockInEntered: true, outstanding: [], feeOptional })
/** Past `valid_through` and past grace: the "lapsed" line. */
const LAPSED: Renewal = { paid_through: '2026-01-10T00:00:00.000Z', days_until_lapse: 0, in_renewal_grace: false, grace_remaining_days: null }

let client: QueryClient
const app = () => render(createElement(QueryClientProvider, { client }, createElement(RenewalStatusWidget)))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  mock.locale = 'en'
  mock.status.mockReset()
  mock.renewal.mockReset()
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

  it('⭐ fee OPTIONAL ⇒ ⛔ card at all, even with a lapsed horizon', async () => {
    mock.status.mockResolvedValue(st(true))
    mock.renewal.mockResolvedValue(LAPSED)
    const { container } = app()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
    expect(container).toBeEmptyDOMElement()
  })

  it('the fee status LOADING, or FAILED ⇒ ⛔ card (fail-soft)', async () => {
    mock.renewal.mockResolvedValue(LAPSED)
    mock.status.mockImplementationOnce(() => never<Status>())
    const a = app()
    await waitFor(() => expect(client.getQueryState(['member', 'renewal-status'])?.status).toBe('success'))
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    client.clear()
    mock.status.mockRejectedValue(new Error('down'))
    const b = app()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    expect(b.container).toBeEmptyDOMElement()
  })
})
