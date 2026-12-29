// @vitest-environment jsdom
// Story 7.24 (Task 4; AC2, AC5) — the contribution pay screen, MOUNTED, with the REAL `t()` in both languages: is the box for the payment number there for
// everyone who can pay, and does Confirm send what the member typed? Stubbed: the transport, the router, native modules and the tamagui primitives (which
// forward the a11y props). Every number is invented. Layout, the keyboard and TalkBack are the emulator pass.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Linking } from 'react-native'
import { ApiError } from '@twt/api-client'
import { ContributionAttestRequest, NOMINEE_BANK_DECRYPT_FAILED_SENTINEL } from '@twt/contracts'
import { t as realT } from '@twt/i18n'

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  accounts: vi.fn<() => Promise<unknown>>(),
  intent: vi.fn<(body?: unknown) => Promise<unknown>>(),
  attest: vi.fn<(body: unknown) => Promise<unknown>>(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    memberNomineeAccounts: () => mock.accounts(),
    memberContributionIntent: (body?: unknown) => mock.intent(body),
    memberContributionAttest: (body: unknown) => mock.attest(body),
    reportUpiFailure: () => Promise.resolve(),
  },
}))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>, options?: { namespace?: string }) =>
      t(key, params as never, { locale: mock.locale, namespace: options?.namespace ?? 'common' }),
  }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ back: vi.fn(), replace: vi.fn() }) }))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
vi.mock('../../components/member-status/useMemberValidityQuery', () => ({ useMemberValidityQuery: () => ({ data: undefined, isError: false }) }))
vi.mock('../../components/status-pill/StatusPill', async () => {
  const { createElement } = await import('react')
  return { StatusPill: ({ status }: { status: string }) => createElement('div', { 'data-testid': `pill-${status}` }) }
})
vi.mock('../../lib/loop-timing-session', () => ({ finalizeLoopSession: vi.fn(), markLoopPhase: vi.fn(), markUpiReturn: vi.fn() }))
vi.mock('../../lib/loop-timing-store', () => ({ loopTimingEnabled: () => false }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    AppState: { currentState: 'active', addEventListener: () => ({ remove: vi.fn() }) },
    Linking: { canOpenURL: vi.fn(), openURL: vi.fn() },
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', {}, children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = {
    children?: React.ReactNode
    accessibilityRole?: string
    accessibilityLabel?: string
    onPress?: () => void
    disabled?: boolean
    theme?: string
    height?: number
  }
  const box = (p: P) => createElement('div', { 'data-role': p.accessibilityRole }, p.children)
  const text = (p: P) => createElement('p', { 'data-role': p.accessibilityRole, 'aria-label': p.accessibilityLabel }, p.children)
  return {
    YStack: box,
    XStack: box,
    View: box,
    H2: text,
    Paragraph: text,
    Text: text,
    Spinner: (p: P) => createElement('span', { 'data-testid': 'spinner', 'aria-label': p.accessibilityLabel }),
    Input: (p: { value: string; onChangeText: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText(e.target.value) }),
    Button: (p: P) =>
      createElement('button', { onClick: p.onPress, disabled: p.disabled, 'aria-label': p.accessibilityLabel, 'data-theme': p.theme, 'data-height': p.height }, p.children),
  }
})

import ContributionPayScreen from '../../app/(contribution)/pay'

const c = (key: string) => realT(`upi_intent.${key}`, undefined, { locale: mock.locale, namespace: 'contribution' })
const ACCOUNT = { rank: 1, accountHolderName: 'Asha Devi', bankName: 'Example Bank', accountNumber: '00112233445566', ifsc: 'EXAM0000001', vpaPresent: false }
const accounts = (...list: object[]) => ({ available: true, accounts: list, myContribution: 'none' })
const NO_UPI = { available: false, reason: 'vpa_not_collected', myContribution: 'none', tr: 'tr-1', amountInr: 310 }
const UPI = { available: true, upiUrl: 'upi://pay?pa=x', tr: 'tr-1', amountInr: 310, vpa: 'asha@example', account: 1, canSwitchAccount: false, myContribution: 'none' }
const NEFT = 'SBIN526010123456'

/** The box, by what a screen reader says for it. */
const upiBox = () => screen.queryByLabelText(c('utr_aria'))
const transferBox = () => screen.queryByLabelText(c('utr_aria_transfer'))
const type = (box: HTMLElement | null, value: string) => fireEvent.change(box!, { target: { value } })
const buttons = (label: string) => screen.queryAllByRole('button', { name: label })
const renderScreen = () => render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(ContributionPayScreen)))

beforeEach(() => {
  mock.locale = 'en'
  mock.accounts.mockReset().mockResolvedValue(accounts(ACCOUNT))
  mock.intent.mockReset().mockResolvedValue(NO_UPI)
  mock.attest.mockReset().mockResolvedValue({ myContribution: 'attested', tr: 'tr-1', idempotent: false })
  vi.mocked(Linking.canOpenURL).mockReset().mockResolvedValue(true)
  vi.mocked(Linking.openURL).mockReset().mockResolvedValue(true)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('a family with no UPI ID (AC5)', () => {
  it.each(['en', 'hi'] as const)('the amount, the account details, the line, the box and Confirm are on the page as it opens (%s)', async (locale) => {
    mock.locale = locale
    renderScreen()
    await waitFor(() => expect(transferBox()).toBeInTheDocument())
    expect(screen.getByText('₹310')).toBeInTheDocument()
    expect(screen.getByText(ACCOUNT.accountNumber)).toBeInTheDocument()
    expect(screen.getByText(c('utr_prompt_transfer'))).toBeInTheDocument()
    expect(screen.getByText(c('manual_transfer_hint'))).toBeInTheDocument()
    expect(upiBox()).toBeNull()
    // Confirm is spoken by the words on it, and is the one big button: the big "Get help" gave way to the small one.
    expect(buttons(c('confirm_cta'))).toHaveLength(1)
    expect(buttons(c('confirm_cta'))[0]).toBeDisabled()
    expect(buttons(c('get_help'))).toHaveLength(1)
    expect(screen.getAllByRole('button').filter((b) => b.dataset.theme === 'red')).toEqual(buttons(c('confirm_cta')))
  })

  it('Confirm sends the number with the reference of this answer, and the member sees the yellow pill', async () => {
    renderScreen()
    await waitFor(() => expect(transferBox()).toBeInTheDocument())
    type(transferBox(), ' sbin526010123456 ')
    expect(screen.queryByText(c('utr_invalid'))).toBeNull()
    fireEvent.click(buttons(c('confirm_cta'))[0]!)
    expect(await screen.findByTestId('pill-yellow')).toBeInTheDocument()
    expect(mock.attest).toHaveBeenCalledTimes(1)
    const sent = mock.attest.mock.calls[0]![0]
    expect(sent).toMatchObject({ tr: 'tr-1' })
    expect(ContributionAttestRequest.parse(sent).utr).toBe(NEFT); // what the server saves
  })

  it.each(['SBIN52601012345', 'SBIN5260101234567', '1234567890123456', '123456XXXXXX1234', '51234567890'])('a wrong number, %s: the line says so, and Confirm stays off', async (wrong) => {
    renderScreen()
    await waitFor(() => expect(transferBox()).toBeInTheDocument())
    type(transferBox(), wrong)
    expect(screen.getByText(c('utr_invalid'))).toBeInTheDocument()
    expect(buttons(c('confirm_cta'))[0]).toBeDisabled()
  })

  it('the reference went stale and the fresh answer has no UPI ID either: sent once more, with the fresh one', async () => {
    mock.intent.mockResolvedValueOnce(UPI).mockResolvedValueOnce({ ...NO_UPI, tr: 'tr-2' })
    mock.attest.mockRejectedValueOnce(new ApiError(400, 'contribution.tr_mismatch', 'x'))
    renderScreen()
    await waitFor(() => expect(upiBox()).toBeInTheDocument())
    type(upiBox(), NEFT)
    fireEvent.click(buttons(c('confirm_cta_a11y'))[0]!)
    expect(await screen.findByTestId('pill-yellow')).toBeInTheDocument()
    expect(mock.attest.mock.calls.map(([body]) => (body as { tr: string }).tr)).toEqual(['tr-1', 'tr-2'])
  })

  it('the details cannot be shown: ⛔ no "use the details above", and the box stays for a member who has already paid', async () => {
    const hidden = { accountHolderName: NOMINEE_BANK_DECRYPT_FAILED_SENTINEL, accountNumber: NOMINEE_BANK_DECRYPT_FAILED_SENTINEL, ifsc: NOMINEE_BANK_DECRYPT_FAILED_SENTINEL }
    mock.accounts.mockResolvedValue(accounts({ ...ACCOUNT, ...hidden }))
    renderScreen()
    await waitFor(() => expect(transferBox()).toBeInTheDocument())
    expect(screen.getByText(c('account_details_unavailable_warning'))).toBeInTheDocument()
    expect(screen.queryByText(c('manual_transfer_hint'))).toBeNull()
  })

  it('two accounts: choosing the other one clears the box', async () => {
    mock.accounts.mockResolvedValue(accounts(ACCOUNT, { ...ACCOUNT, rank: 2, bankName: 'Second Bank' }))
    renderScreen()
    fireEvent.click(await screen.findByText('Second Bank'))
    await waitFor(() => expect(transferBox()).toBeInTheDocument())
    type(transferBox(), NEFT)
    fireEvent.click(buttons(c('choose_other_account_a11y'))[0]!)
    await waitFor(() => expect(mock.intent).toHaveBeenLastCalledWith({ account: 1 }))
    await waitFor(() => expect(transferBox()).toHaveValue(''))
  })
})

describe('a family with a UPI ID', () => {
  it('the box is there before the UPI button is pressed, with today’s words, and Confirm records', async () => {
    mock.intent.mockResolvedValue(UPI)
    renderScreen()
    await waitFor(() => expect(upiBox()).toBeInTheDocument())
    expect(Linking.openURL).not.toHaveBeenCalled()
    expect(screen.getByText(c('utr_prompt'))).toBeInTheDocument()
    expect(transferBox()).toBeNull()
    expect(screen.queryByText(c('manual_transfer_hint'))).toBeNull()
    expect(screen.getAllByText('₹310')).toHaveLength(1)
    type(upiBox(), '512345678901')
    fireEvent.click(buttons(c('confirm_cta_a11y'))[0]!)
    expect(await screen.findByTestId('pill-yellow')).toBeInTheDocument()
    expect(mock.attest).toHaveBeenCalledWith({ tr: 'tr-1', utr: '512345678901' })
  })

  it('"what happened?" is asked only after the UPI app was opened, or could not be', async () => {
    const prompt = realT('upi_failure.prompt', undefined, { locale: 'en', namespace: 'contribution' })
    mock.intent.mockResolvedValue(UPI)
    renderScreen()
    await waitFor(() => expect(upiBox()).toBeInTheDocument())
    expect(screen.queryByText(prompt)).toBeNull()
    fireEvent.click(buttons(c('pay_cta_a11y'))[0]!)
    expect(await screen.findByText(prompt)).toBeInTheDocument()
    expect(upiBox()).toBeInTheDocument()
  })
})

describe('no box, and a load that failed', () => {
  it('no drive: the page says so and has no box', async () => {
    mock.accounts.mockResolvedValue({ available: false, reason: 'unassigned', myContribution: 'none' })
    renderScreen()
    expect(await screen.findByText(c('unassigned'))).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('⛔ an answer without a reference and an amount gives no box, and the big "Get help" stays', async () => {
    mock.intent.mockResolvedValue({ available: false, reason: 'account_not_found', myContribution: 'none' })
    renderScreen()
    await waitFor(() => expect(buttons(c('get_help'))).toHaveLength(1))
    expect(buttons(c('get_help'))[0]!.dataset.theme).toBe('red')
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('the payment details fail to load: the page says so with "Try again", ⛔ not a spinner for ever (F14); pressing it loads', async () => {
    mock.intent.mockRejectedValueOnce(new Error('down'))
    renderScreen()
    expect(await screen.findByText(c('load_failed'))).toBeInTheDocument()
    expect(screen.queryByTestId('spinner')).toBeNull()
    fireEvent.click(buttons(c('retry_this_account_a11y'))[0]!)
    await waitFor(() => expect(transferBox()).toBeInTheDocument())
    expect(screen.queryByText(c('load_failed'))).toBeNull()
  })
})
