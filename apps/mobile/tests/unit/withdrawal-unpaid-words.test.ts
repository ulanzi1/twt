// @vitest-environment jsdom
// Story 3.14 (`2026-12-12-584` Q2 (c1), Trustee-ratified) — the leaving screens for a member who NEVER paid the joining fee:
// the explanation without the sentence about the fee, and BigDev's confirm line. The words of both explanations since
// `2026-12-31-756` Q2 B (Story 2.8): ⛔ neither names an amount. EXECUTED with a REAL `QueryClient` and the REAL `t()` in
// both languages. While the status read is loading or has failed: today's words (the author's choice — a consent screen never
// hides a loss from a member who did pay).
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }

const mock = vi.hoisted(() => ({ locale: 'en' as 'en' | 'hi', status: vi.fn<() => Promise<Status>>() }))

vi.mock('react-native', () => ({ ScrollView: ({ children }: { children?: React.ReactNode }) => children, Platform: { OS: 'android' }, AccessibilityInfo: { announceForAccessibility: vi.fn() } }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  return {
    Text: box, Paragraph: box, H2: box, YStack: box, Spinner: () => null,
    Button: ({ children, onPress, accessibilityLabel }: { children?: React.ReactNode; onPress?: () => void; accessibilityLabel?: string }) =>
      createElement('button', { onClick: onPress, 'aria-label': accessibilityLabel }, children),
    Input: ({ accessibilityLabel }: { accessibilityLabel?: string }) => createElement('input', { 'aria-label': accessibilityLabel }),
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return { useLocale: () => ({ locale: mock.locale }), useT: () => (key: string) => t(key, undefined, { locale: mock.locale, namespace: 'common' }) }
})
vi.mock('expo-router', () => ({ Stack: { Screen: () => null }, useRouter: () => ({ back: vi.fn() }) }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { memberId: 'm-1' }, signOut: vi.fn() }) }))
vi.mock('../../lib/member-api', () => ({
  memberAuth: { vyawasthaShulkStatus: () => mock.status(), withdrawMember: vi.fn(), stepUpRequest: vi.fn(), stepUpVerify: vi.fn() },
}))

import WithdrawalScreen from '../../app/(withdrawal)/index'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
/** Testing Library normalises the ELEMENT's text (whitespace collapsed) but not a string matcher — the ack bodies hold line breaks. */
const shown = (key: string) => tr(key).replace(/\s+/g, ' ').trim()
const never = <T,>() => new Promise<T>(() => undefined)
/** `-756` Q2 — ⛔ an amount on a leaving page: the fee can change. */
const noAmount = () => {
  for (const key of ['ack_body', 'ack_body_unpaid', 'confirm_body', 'confirm_body_unpaid']) expect(tr(`withdrawal.${key}`), key).not.toMatch(/₹|110|११०/)
}
const st = (paid: boolean): Status => ({ paid, lockInEntered: true, outstanding: [], feeOptional: true })

let client: QueryClient
const app = () => render(createElement(QueryClientProvider, { client }, createElement(WithdrawalScreen)))
const toConfirm = () => {
  fireEvent.click(screen.getByLabelText(tr('withdrawal.ack_continue')))
  fireEvent.click(screen.getByLabelText(tr('withdrawal.reason_continue')))
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  mock.locale = 'en'
  mock.status.mockReset()
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('Story 3.14 — the leaving words for a member who never paid (`-584` Q2 (c1))', () => {
  it('the ruled words (`-756` Q2 B): the explanation without the sentence about the fee (its others unchanged), and BigDev’s confirm line (en + hi)', () => {
    expect(tr('withdrawal.ack_body_unpaid')).toBe(tr('withdrawal.ack_body').replace('• Your Vyawastha Shulk will not be refunded.\n', ''))
    expect(tr('withdrawal.ack_body')).toContain('Your Vyawastha Shulk will not be refunded.')
    expect(tr('withdrawal.ack_body_unpaid')).not.toContain('Vyawastha Shulk')
    noAmount()
    expect(tr('withdrawal.confirm_body_unpaid')).toBe('When you confirm, your membership ends and you will have to wait 12 months to rejoin under the same identity.')
    mock.locale = 'hi'
    expect(tr('withdrawal.ack_body')).toContain('आपका व्यवस्था शुल्क वापस नहीं किया जाएगा।')
    expect(tr('withdrawal.ack_body_unpaid')).not.toContain('व्यवस्था शुल्क')
    noAmount()
    expect(tr('withdrawal.confirm_body_unpaid')).toBe('पुष्टि करने पर आपकी सदस्यता समाप्त हो जाएगी और उसी पहचान से दोबारा शामिल होने के लिए 12 महीने का इंतज़ार करना पड़ेगा।')
  })

  it.each(['en', 'hi'] as const)('⭐ `paid: false` ⇒ both screens without the fee (%s)', async (locale) => {
    mock.locale = locale
    mock.status.mockResolvedValue(st(false))
    app()
    expect(await screen.findByText(shown('withdrawal.ack_body_unpaid'))).toBeInTheDocument()
    expect(screen.queryByText(shown('withdrawal.ack_body'))).toBeNull()
    toConfirm()
    expect(screen.getByText(shown('withdrawal.confirm_body_unpaid'))).toBeInTheDocument()
    expect(screen.queryByText(shown('withdrawal.confirm_body'))).toBeNull()
  })

  it('`paid: true` ⇒ the payer’s words (the fee is not refunded)', async () => {
    mock.status.mockResolvedValue(st(true))
    app()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(screen.getByText(shown('withdrawal.ack_body'))).toBeInTheDocument()
    toConfirm()
    expect(screen.getByText(shown('withdrawal.confirm_body'))).toBeInTheDocument()
  })

  // Code review R2c-P1 — `isSuccess` is also true for a CACHED answer while a refetch is in flight.
  it('⭐ a CACHED `paid: false` never decides the words: the screen waits for a read made after it mounted (mutant: decide on `isSuccess` alone)', async () => {
    client.setQueryData(['member', 'vyawastha-shulk-status'], st(false)) // a cached copy; the member has since paid elsewhere
    let resolveStatus!: (s: Status) => void
    mock.status.mockImplementationOnce(() => new Promise<Status>((r) => (resolveStatus = r)))
    app()
    // In flight: the cached `paid: false` is on the screen's observer — and ⛔ the unpaid words.
    expect(screen.getByText(shown('withdrawal.ack_body'))).toBeInTheDocument()
    expect(screen.queryByText(shown('withdrawal.ack_body_unpaid'))).toBeNull()
    resolveStatus(st(true))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.data).toEqual(st(true)))
    expect(screen.getByText(shown('withdrawal.ack_body'))).toBeInTheDocument()
    toConfirm()
    expect(screen.getByText(shown('withdrawal.confirm_body'))).toBeInTheDocument()
    expect(screen.queryByText(shown('withdrawal.confirm_body_unpaid'))).toBeNull()
  })

  it('a cached `paid: false` that the fresh read CONFIRMS shows the unpaid words once it lands (the ruled words are not lost to the freshness rule)', async () => {
    client.setQueryData(['member', 'vyawastha-shulk-status'], st(false))
    mock.status.mockResolvedValue(st(false))
    app()
    expect(await screen.findByText(shown('withdrawal.ack_body_unpaid'))).toBeInTheDocument()
    toConfirm()
    expect(screen.getByText(shown('withdrawal.confirm_body_unpaid'))).toBeInTheDocument()
  })

  it('⭐ one flow never shows two sets of words: the answer is LATCHED at the first fresh read (a later refetch, or one that errors, moves nothing; mutant: no latch)', async () => {
    mock.status.mockResolvedValueOnce(st(false))
    app()
    expect(await screen.findByText(shown('withdrawal.ack_body_unpaid'))).toBeInTheDocument()
    // The member pays elsewhere; a refetch now answers `paid: true` — the words do NOT change mid-flow.
    mock.status.mockResolvedValueOnce(st(true))
    await client.refetchQueries({ queryKey: ['member', 'vyawastha-shulk-status'] })
    expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.data).toEqual(st(true))
    expect(screen.getByText(shown('withdrawal.ack_body_unpaid'))).toBeInTheDocument()
    toConfirm()
    expect(screen.getByText(shown('withdrawal.confirm_body_unpaid'))).toBeInTheDocument()
    // … and a refetch that ERRORS moves nothing either.
    mock.status.mockRejectedValueOnce(new Error('down'))
    await client.refetchQueries({ queryKey: ['member', 'vyawastha-shulk-status'] })
    expect(screen.getByText(shown('withdrawal.confirm_body_unpaid'))).toBeInTheDocument()
  })

  it('LOADING, then FAILED ⇒ today’s words (a consent screen never hides the loss)', async () => {
    mock.status.mockImplementationOnce(() => never<Status>())
    const a = app()
    expect(screen.getByText(shown('withdrawal.ack_body'))).toBeInTheDocument()
    a.unmount()
    client.clear()
    mock.status.mockRejectedValue(new Error('down'))
    app()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    expect(screen.getByText(shown('withdrawal.ack_body'))).toBeInTheDocument()
  })
})
