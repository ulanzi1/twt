// @vitest-environment jsdom
// Story 3.17 (Task 7; AC 11, DL5) — the signup payment step while the joining fee is OPTIONAL (the default), EXECUTED with
// the REAL `t()` (a switchable locale — [[feedback_stub_must_call_not_transcribe]]). Stubbed: the transport, the router,
// react-native's Linking / ScrollView and the tamagui primitives (the mock FORWARDS the a11y props and `disabled` — #71 (d)).
// Arms: optional (intro + "Continue without paying" → home on lockInEntered); `outstanding` → today's list; 409
// `fee_required` → `payment.skip_unavailable` and the button hidden; a status read failure → the button shows; the fee
// required → today's screen exactly (⛔ button, today's intro); the intent-503 view and the loading view still carry the
// button and it works. Native layout, wrapping and TalkBack are the device pass (AC 12).
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type Intent = { upiUrl: string; tr: string; amountInr: number; vpa: string }

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  intent: vi.fn<() => Promise<Intent>>(),
  status: vi.fn<() => Promise<Status>>(),
  submit: vi.fn<() => Promise<{ lockInEntered: boolean; lockInDaysAtJoin?: number; outstanding: string[] }>>(),
  confirm: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    vyawasthaShulkIntent: () => mock.intent(),
    vyawasthaShulkStatus: () => mock.status(),
    vyawasthaShulkSubmit: () => mock.submit(),
    vyawasthaShulkConfirm: (...a: unknown[]) => mock.confirm(...a),
  },
}))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return { useT: () => (key: string, params?: Record<string, unknown>) => t(key, params as never, { locale: mock.locale, namespace: 'common' }) }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ replace: mock.replace, back: mock.back }) }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    Linking: { openURL: vi.fn() },
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  const text = ({ children, accessibilityRole }: { children?: React.ReactNode; accessibilityRole?: string }) =>
    createElement('p', { 'data-role': accessibilityRole }, children)
  return {
    YStack: box,
    H2: text,
    Paragraph: text,
    Text: text,
    Spinner: () => createElement('span', { 'data-testid': 'spinner' }),
    Input: (p: { value: string; onChangeText: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText(e.target.value) }),
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessibilityLabel?: string; accessibilityHint?: string }) =>
      createElement('button', { onClick: p.onPress, disabled: p.disabled, 'data-testid': p.testID, 'aria-label': p.accessibilityLabel, 'data-hint': p.accessibilityHint }, p.children),
  }
})

import PaymentScreen from '../../app/(signup)/payment'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const INTENT: Intent = { upiUrl: 'upi://pay?pa=x', tr: 'tr-1', amountInr: 110, vpa: 'twt@upi' }
const status = (feeOptional: boolean): Status => ({ paid: false, lockInEntered: false, outstanding: [], feeOptional })
const skip = () => screen.queryByTestId('payment-skip-cta')
const never = <T,>() => new Promise<T>(() => undefined)

let client: QueryClient
/** The step needs a QueryClient (it invalidates Home's reads on the way home); the real one, as the app's root provides. */
const renderStep = () => render(createElement(QueryClientProvider, { client }, createElement(PaymentScreen)))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  mock.locale = 'en'
  mock.intent.mockReset().mockResolvedValue(INTENT)
  mock.status.mockReset()
  mock.submit.mockReset()
  mock.confirm.mockReset()
  mock.replace.mockReset()
  mock.back.mockReset()
})
afterEach(() => cleanup())

describe('Story 3.17 — the payment step while the fee is optional (DL5)', () => {
  it('optional: the optional intro and "Continue without paying" (label + hint); pressing it joins and goes home', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: true, lockInDaysAtJoin: 30, outstanding: [] })
    renderStep()
    expect(await screen.findByText(tr('payment.intro_optional'))).toBeInTheDocument()
    const cta = await screen.findByTestId('payment-skip-cta')
    expect(cta).toHaveAttribute('aria-label', tr('payment.skip_cta'))
    expect(cta).toHaveAttribute('data-hint', tr('payment.skip_hint'))
    expect(screen.getByText(tr('payment.skip_hint'))).toBeInTheDocument()
    fireEvent.click(cta)
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(mock.submit).toHaveBeenCalledTimes(1)
    expect(mock.confirm).not.toHaveBeenCalled()
  })

  it('⭐ device-pass finding — joining (Submit OR Confirm) invalidates Home’s fee-status and lock-in reads BEFORE going home', async () => {
    for (const via of ['submit', 'confirm'] as const) {
      cleanup()
      mock.replace.mockReset()
      client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      client.setQueryData(['member', 'vyawastha-shulk-status'], status(true))
      client.setQueryData(['member', 'lock-in-status'], { state: 'pending-fee', lockIn: null })
      mock.status.mockResolvedValue(status(true))
      mock.submit.mockResolvedValue({ lockInEntered: true, outstanding: [] })
      mock.confirm.mockResolvedValue({ receipt: {}, lockInEntered: true, outstanding: [] })
      renderStep()
      if (via === 'submit') {
        fireEvent.click(await screen.findByTestId('payment-skip-cta'))
      } else {
        fireEvent.change(await screen.findByLabelText(tr('payment.utr_label')), { target: { value: '123456789012' } })
        fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
      }
      await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
      expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.isInvalidated, via).toBe(true)
      expect(client.getQueryState(['member', 'lock-in-status'])?.isInvalidated, via).toBe(true)
    }
  })

  it('outstanding: today’s outstanding list, the member stays on the step', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: false, outstanding: ['nominees'] })
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByText(tr('payment.outstanding_intro'))).toBeInTheDocument()
    expect(screen.getByText(`• ${tr('payment.step_nominees')}`)).toBeInTheDocument()
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('409 fee_required: `payment.skip_unavailable`, the button hidden, today’s intro back', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockRejectedValue(Object.assign(new Error('x'), { code: 'vyawastha_shulk.fee_required' }))
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByText(tr('payment.skip_unavailable'))).toBeInTheDocument()
    expect(skip()).toBeNull()
    expect(screen.getByText(tr('payment.intro'))).toBeInTheDocument()
    expect(screen.queryByText(tr('payment.intro_optional'))).toBeNull()
  })

  it('503s keep today’s retry lines (policy unavailable; anything else generic)', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'lock_in.policy_unavailable' }))
    mock.submit.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'vyawastha_shulk.fee_switch_unavailable' }))
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByText(tr('payment.policy_unavailable'))).toBeInTheDocument()
    fireEvent.click(skip()!)
    expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument()
    expect(skip()).not.toBeNull() // still offered — a retry may succeed
  })

  it('a status read FAILURE shows the button (the shipped default; Submit re-checks)', async () => {
    mock.status.mockRejectedValue(new Error('down'))
    renderStep()
    expect(await screen.findByTestId('payment-skip-cta')).toBeInTheDocument()
  })

  it('the fee REQUIRED: today’s screen exactly — today’s intro, ⛔ button, ⛔ hint', async () => {
    mock.status.mockResolvedValue(status(false))
    renderStep()
    expect(await screen.findByText(tr('payment.intro'))).toBeInTheDocument()
    await waitFor(() => expect(mock.status).toHaveBeenCalled())
    await Promise.resolve()
    expect(skip()).toBeNull()
    expect(screen.queryByText(tr('payment.skip_hint'))).toBeNull()
    expect(screen.queryByText(tr('payment.intro_optional'))).toBeNull()
  })

  it('the intent-503 view still carries the button, and it works', async () => {
    mock.intent.mockRejectedValue(Object.assign(new Error('x'), { code: 'vyawastha_shulk.unconfigured' }))
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: true, outstanding: [] })
    renderStep()
    expect(await screen.findByTestId('payment-load-failed')).toBeInTheDocument()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
  })

  it('while the intent is still loading the button shows and works', async () => {
    mock.intent.mockImplementation(() => never<Intent>())
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: true, outstanding: [] })
    renderStep()
    expect(await screen.findByTestId('payment-loading')).toBeInTheDocument()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
  })

  it('Hindi: the optional intro and the button resolve in Hindi (⛔ the key, ⛔ English)', async () => {
    mock.locale = 'hi'
    mock.status.mockResolvedValue(status(true))
    renderStep()
    expect(await screen.findByText('फ़िलहाल सदस्यता शुल्क देना वैकल्पिक है। आप अभी भुगतान कर सकते हैं, या बिना भुगतान किए आगे बढ़कर बाद में होम स्क्रीन से भुगतान कर सकते हैं।')).toBeInTheDocument()
    expect(await screen.findByTestId('payment-skip-cta')).toHaveAttribute('aria-label', 'बिना भुगतान के आगे बढ़ें')
  })
})
