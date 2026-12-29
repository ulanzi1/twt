// @vitest-environment jsdom
// Story 3.17 (Task 7; AC 11, DL5) — the signup payment step while the joining fee is OPTIONAL (the default), EXECUTED with
// the REAL `t()` (a switchable locale — [[feedback_stub_must_call_not_transcribe]]). Stubbed: the transport, the router,
// react-native's Linking / ScrollView and the tamagui primitives (the mock FORWARDS the a11y props — `accessible`, the role,
// `accessibilityLiveRegion`, `accessibilityState`, the hide-from-the-tree pair — and `disabled`, so family 13 (a) and (d) are
// asserted on the real component, #71 (d); code review R15).
// Arms: optional (intro + "Continue without paying" → home on lockInEntered); `outstanding` → today's list; 409
// `fee_required` → `payment.skip_unavailable` and the button hidden; a status read failure → the button shows; the fee
// required → the same Pay / UTR / Confirm block and ⛔ the button (AC 11's annotation: the intro waits for the status, R10); the intent-503 view and the loading view still carry the
// button and it works. Code review (2026-11-28): R1 (Skip / Pay / Confirm exclude each other; a double tap sends one request),
// R2 (the skip path's own error words), R6 (invalidate BEFORE going home — order, a real refetch, a BOUNDED wait), R7 (the
// footer in all three views, the same node), R10 (no intro until the status is read), R11 (WITHDRAWN: a member who paid keeps Skip), R12 (409 refreshes
// the cached status), R13 (outcomes clear each other), R14 (accessibility). Native layout, wrapping and TalkBack are the
// device pass (AC 12).
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider, QueryObserver } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Linking } from 'react-native'
import { VyawasthaShulkConfirmRequest } from '@twt/contracts'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type Intent = { upiUrl: string; tr: string; amountInr: number; vpa: string }
type SubmitResult = { lockInEntered: boolean; lockInDaysAtJoin?: number; outstanding: string[] }
type ConfirmResult = { receipt: object; lockInEntered: boolean; outstanding: string[] }

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  intent: vi.fn<() => Promise<Intent>>(),
  status: vi.fn<() => Promise<Status>>(),
  submit: vi.fn<() => Promise<SubmitResult>>(),
  confirm: vi.fn<(...a: unknown[]) => Promise<ConfirmResult>>(),
  replace: vi.fn(),
  back: vi.fn(),
  announce: vi.fn<(text: string) => void>(),
}))

// Story 13.9 — this suite is not about a registration someone else started: ⛔ one here (`registration-draft-render.test.ts` runs the real thing).
vi.mock('../../components/registration-draft/useRegistrationDraft', () => ({
  useStepDraft: () => ({ ready: true, draft: null, formKey: 'first' }),
  useDraftGone: () => async () => undefined,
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
// R58 — the ONE announce seam (`lib/announce.ts`); its own platform behaviour is pinned in its own suite.
vi.mock('../../lib/announce', () => ({ announce: (text: string) => mock.announce(text) }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    Linking: { openURL: vi.fn() },
    ScrollView: ({ children, contentContainerStyle, testID }: { children?: React.ReactNode; contentContainerStyle?: object; testID?: string }) =>
      createElement('div', { 'data-testid': testID, 'data-content-style': JSON.stringify(contentContainerStyle ?? {}) }, children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type A11y = {
    testID?: string
    accessible?: boolean
    accessibilityRole?: string
    accessibilityLiveRegion?: string
    accessibilityState?: { disabled?: boolean; busy?: boolean }
    importantForAccessibility?: string
    accessibilityElementsHidden?: boolean
  }
  // What the real primitives would hand to the native a11y tree — forwarded as attributes so a leg can assert it.
  const a11y = (p: A11y) => ({
    'data-testid': p.testID,
    'data-role': p.accessibilityRole,
    'data-live': p.accessibilityLiveRegion,
    'data-accessible': p.accessible === undefined ? undefined : String(p.accessible),
    'data-a11y-hidden': p.importantForAccessibility === 'no-hide-descendants' && p.accessibilityElementsHidden === true ? 'true' : undefined,
    'aria-busy': p.accessibilityState?.busy === true ? 'true' : undefined,
    'data-a11y-disabled': p.accessibilityState?.disabled === undefined ? undefined : String(p.accessibilityState.disabled),
  })
  const box = (p: A11y & { children?: React.ReactNode }) => createElement('div', a11y(p), p.children)
  const text = (p: A11y & { children?: React.ReactNode }) => createElement('p', a11y(p), p.children)
  return {
    YStack: box,
    H2: text,
    Paragraph: text,
    Text: text,
    Spinner: (p: { accessibilityLabel?: string }) => createElement('span', { 'data-testid': 'spinner', 'aria-label': p.accessibilityLabel }),
    Input: (p: { value: string; onChangeText: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText(e.target.value) }),
    Button: (p: A11y & { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; accessibilityLabel?: string; accessibilityHint?: string }) =>
      createElement(
        'button',
        { ...a11y(p), onClick: p.onPress, disabled: p.disabled, 'aria-label': p.accessibilityLabel, 'data-hint': p.accessibilityHint },
        p.children,
      ),
  }
})

import PaymentScreen from '../../app/(signup)/payment'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const INTENT: Intent = { upiUrl: 'upi://pay?pa=x', tr: 'tr-1', amountInr: 110, vpa: 'twt@upi' }
const status = (feeOptional: boolean, paid = false): Status => ({ paid, lockInEntered: false, outstanding: [], feeOptional })
const skip = () => screen.queryByTestId('payment-skip-cta')
const never = <T,>() => new Promise<T>(() => undefined)
const deferred = <T,>() => {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
const coded = (code: string) => Object.assign(new Error('x'), { code })
const UTR = '123456789012'
const typeUtr = async (value: string = UTR) => fireEvent.change(await screen.findByLabelText(tr('payment.utr_label')), { target: { value } })
const confirmBtn = () => screen.getByLabelText(tr('payment.confirm_cta'))
const payBtn = () => screen.getByLabelText(tr('payment.pay_cta'))
const lists = () => screen.queryAllByTestId('payment-outstanding')
const scrollStyle = () => JSON.parse(screen.getByTestId('payment-scroll').getAttribute('data-content-style') ?? '{}')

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
  mock.announce.mockReset()
  vi.mocked(Linking.openURL).mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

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

  it('⭐ device-pass finding — joining (Submit OR Confirm) invalidates Home’s fee-status and lock-in reads BEFORE going home (the ORDER is pinned — R15)', async () => {
    for (const via of ['submit', 'confirm'] as const) {
      cleanup()
      mock.replace.mockReset()
      client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      client.setQueryData(['member', 'vyawastha-shulk-status'], status(true))
      client.setQueryData(['member', 'lock-in-status'], { state: 'pending-fee', lockIn: null })
      const invalidate = vi.spyOn(client, 'invalidateQueries')
      mock.status.mockResolvedValue(status(true))
      mock.submit.mockResolvedValue({ lockInEntered: true, outstanding: [] })
      mock.confirm.mockResolvedValue({ receipt: {}, lockInEntered: true, outstanding: [] })
      renderStep()
      if (via === 'submit') {
        fireEvent.click(await screen.findByTestId('payment-skip-cta'))
      } else {
        await typeUtr()
        fireEvent.click(confirmBtn())
      }
      await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
      expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.isInvalidated, via).toBe(true)
      expect(client.getQueryState(['member', 'lock-in-status'])?.isInvalidated, via).toBe(true)
      // The invalidations were STARTED before the navigation (⛔ after it): both calls precede `replace`.
      const keys = invalidate.mock.calls.map((c) => JSON.stringify((c[0] as { queryKey: unknown }).queryKey))
      expect(keys, via).toEqual(expect.arrayContaining([JSON.stringify(['member', 'vyawastha-shulk-status']), JSON.stringify(['member', 'lock-in-status'])]))
      expect(Math.max(...invalidate.mock.invocationCallOrder), via).toBeLessThan(mock.replace.mock.invocationCallOrder[0]!)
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
    mock.submit.mockRejectedValue(coded('vyawastha_shulk.fee_required'))
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByText(tr('payment.skip_unavailable'))).toBeInTheDocument()
    expect(skip()).toBeNull()
    expect(screen.getByText(tr('payment.intro'))).toBeInTheDocument()
    expect(screen.queryByText(tr('payment.intro_optional'))).toBeNull()
  })

  it('⭐ R2 — the skip path has its OWN retry lines: a member who paid nothing is ⛔ told "Your payment is saved" / "your payment"', async () => {
    const cases: ReadonlyArray<readonly [label: string, err: unknown, key: string]> = [
      ['lock_in.policy_unavailable', coded('lock_in.policy_unavailable'), 'payment.skip_policy_unavailable'],
      ['503 vyawastha_shulk.fee_switch_unavailable', coded('vyawastha_shulk.fee_switch_unavailable'), 'payment.skip_error_generic'],
      ['a network error (no code)', new Error('Network request failed'), 'payment.skip_error_generic'],
    ]
    for (const [label, err, key] of cases) {
      cleanup()
      mock.status.mockResolvedValue(status(true))
      mock.submit.mockReset().mockRejectedValue(err)
      renderStep()
      fireEvent.click(await screen.findByTestId('payment-skip-cta'))
      expect(await screen.findByText(tr(key)), label).toBeInTheDocument()
      // ⛔ the payer's lines on the skip path (they say "payment" — the member paid nothing).
      expect(screen.queryByText(tr('payment.policy_unavailable')), label).toBeNull()
      expect(screen.queryByText(tr('payment.error_generic')), label).toBeNull()
      expect(skip(), label).not.toBeNull() // still offered — a retry may succeed
    }
  })

  it('R2 — the PAYER’s Confirm keeps today’s lines (its payment IS saved)', async () => {
    mock.status.mockResolvedValue(status(false))
    mock.confirm.mockRejectedValueOnce(coded('lock_in.policy_unavailable'))
    mock.confirm.mockRejectedValueOnce(coded('x.other'))
    renderStep()
    await typeUtr()
    fireEvent.click(confirmBtn())
    expect(await screen.findByText(tr('payment.policy_unavailable'))).toBeInTheDocument()
    fireEvent.click(confirmBtn())
    expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument()
    expect(screen.queryByText(tr('payment.skip_policy_unavailable'))).toBeNull()
    expect(screen.queryByText(tr('payment.skip_error_generic'))).toBeNull()
  })

  it('a status read FAILURE shows the button and the optional intro (the shipped default; Submit re-checks)', async () => {
    mock.status.mockRejectedValue(new Error('down'))
    renderStep()
    expect(await screen.findByTestId('payment-skip-cta')).toBeInTheDocument()
    expect(screen.getByText(tr('payment.intro_optional'))).toBeInTheDocument()
  })

  it('the fee REQUIRED: today’s screen exactly — today’s intro, ⛔ button, ⛔ hint (waits for the status to be CONSUMED — R15)', async () => {
    mock.status.mockResolvedValue(status(false))
    renderStep()
    // R10: while the status loads the intro is EMPTY, so this line can only appear AFTER the status was consumed — the
    // assertions below run on the settled screen (the old `toHaveBeenCalled()` + one microtask passed on timing).
    expect(await screen.findByText(tr('payment.intro'))).toBeInTheDocument()
    expect(skip()).toBeNull()
    expect(screen.queryByText(tr('payment.skip_hint'))).toBeNull()
    expect(screen.queryByText(tr('payment.intro_optional'))).toBeNull()
  })

  it('the intent-503 view still carries the button, and it works', async () => {
    mock.intent.mockRejectedValue(coded('vyawastha_shulk.unconfigured'))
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

describe('Story 3.17 code review R10 / R11 / R12 — the intro, a member who paid, the 409', () => {
  it('R10 — while the status is being read there is NO intro (⛔ the required-fee line that then swaps) and no button; then the right intro', async () => {
    const d = deferred<Status>()
    mock.status.mockReturnValue(d.promise)
    renderStep()
    expect(await screen.findByTestId('payment-ready')).toBeInTheDocument()
    expect(screen.getByText(`${tr('payment.amount_label')}: ₹110`)).toBeInTheDocument() // the ready view is up …
    expect(screen.queryByText(tr('payment.intro'))).toBeNull() // … with no intro of either kind yet
    expect(screen.queryByText(tr('payment.intro_optional'))).toBeNull()
    expect(skip()).toBeNull()
    await act(async () => d.resolve(status(true)))
    expect(await screen.findByText(tr('payment.intro_optional'))).toBeInTheDocument()
    expect(skip()).not.toBeNull()
  })

  // R11 was WITHDRAWN by the fix-diff review (2026-11-28): hiding Skip from a member who has already paid left them with no way
  // on — a Confirm needs a fresh intent (a new `tr`), so their same UTR hits the one-UTR-per-Pariwar unique constraint, which the
  // signup confirm does not map (deferred-work, Story 3.17 W12). Skip is their only working exit, so it STAYS.
  it('R11 (withdrawn) — a member who has ALREADY PAID (receipt stored, a step now done) still gets Skip: it is their only way on', async () => {
    mock.status.mockResolvedValue(status(true, true))
    mock.submit.mockResolvedValue({ lockInEntered: true, lockInDaysAtJoin: 365, outstanding: [] })
    renderStep()
    expect(await screen.findByText(tr('payment.intro_optional'))).toBeInTheDocument()
    const cta = await screen.findByTestId('payment-skip-cta')
    fireEvent.click(cta)
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(mock.submit).toHaveBeenCalledTimes(1)
  })

  it('R12 — Submit’s 409 fee_required refreshes Home’s cached fee status (fire and forget), and the member is NOT sent home', async () => {
    client.setQueryData(['member', 'vyawastha-shulk-status'], status(true))
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockRejectedValue(coded('vyawastha_shulk.fee_required'))
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByText(tr('payment.skip_unavailable'))).toBeInTheDocument()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['member', 'vyawastha-shulk-status'] })
    expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.isInvalidated).toBe(true)
    expect(mock.replace).not.toHaveBeenCalled()
  })
})

describe('Story 3.17 code review R6 — going home waits for Home’s refetches, but only for a bounded time', () => {
  /** Home's two reads, MOUNTED (a real observer each) — so an invalidation makes a REAL refetch. */
  function mountHomeReads(opts: { hangAfterFirst?: boolean } = {}) {
    const calls = { fee: 0, lock: 0 }
    const watch = (key: readonly string[], bump: () => number) =>
      new QueryObserver(client, {
        queryKey: key,
        staleTime: Infinity,
        queryFn: () => (bump() > 1 && opts.hangAfterFirst ? never<object>() : Promise.resolve({ at: Date.now() })),
      }).subscribe(() => undefined)
    const stops = [watch(['member', 'vyawastha-shulk-status'], () => ++calls.fee), watch(['member', 'lock-in-status'], () => ++calls.lock)]
    return { calls, stop: () => stops.forEach((s) => s()) }
  }

  it('the refetches are REAL and STARTED before the navigation (counted at the moment of `replace`)', async () => {
    const home = mountHomeReads()
    await waitFor(() => expect(home.calls).toEqual({ fee: 1, lock: 1 }))
    let atReplace: { fee: number; lock: number } | null = null
    mock.replace.mockImplementation(() => {
      atReplace = { ...home.calls }
    })
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: true, outstanding: [] })
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(atReplace).toEqual({ fee: 2, lock: 2 })
    home.stop()
  })

  it('⭐ a HUNG Home refetch does not hold the member: they go home after ~2 s, not never', async () => {
    const home = mountHomeReads({ hangAfterFirst: true })
    await waitFor(() => expect(home.calls).toEqual({ fee: 1, lock: 1 }))
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: true, outstanding: [] })
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.click(cta)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })
    expect(mock.replace).not.toHaveBeenCalled() // still inside the bounded wait …
    expect(home.calls).toEqual({ fee: 2, lock: 2 }) // … the refetches were started (and hang)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600)
    })
    expect(mock.replace).toHaveBeenCalledWith('/(tabs)')
    home.stop()
  })
})

describe('Story 3.17 code review R1 — Skip, Pay and Confirm exclude each other', () => {
  it('a double tap on Skip in ONE tick sends ONE request', async () => {
    mock.status.mockResolvedValue(status(true))
    const d = deferred<SubmitResult>()
    mock.submit.mockReturnValue(d.promise)
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    act(() => {
      cta.click()
      cta.click()
    })
    expect(mock.submit).toHaveBeenCalledTimes(1)
    await act(async () => d.resolve({ lockInEntered: false, outstanding: ['nominees'] }))
  })

  it('a double tap on Confirm in ONE tick sends ONE request', async () => {
    mock.status.mockResolvedValue(status(false))
    const d = deferred<ConfirmResult>()
    mock.confirm.mockReturnValue(d.promise)
    renderStep()
    await typeUtr()
    const btn = confirmBtn()
    act(() => {
      btn.click()
      btn.click()
    })
    expect(mock.confirm).toHaveBeenCalledTimes(1)
    await act(async () => d.resolve({ receipt: {}, lockInEntered: false, outstanding: ['tc'] }))
  })

  it('a UTR typed ⇒ Skip is DISABLED (the member has paid; Confirm is their way on) and a press does nothing; clearing it (or blanks) enables it', async () => {
    mock.status.mockResolvedValue(status(true))
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    expect(cta).not.toBeDisabled()
    await typeUtr()
    expect(cta).toBeDisabled()
    expect(cta).toHaveAttribute('data-a11y-disabled', 'true')
    fireEvent.click(cta)
    expect(mock.submit).not.toHaveBeenCalled()
    await typeUtr('   ') // blanks are no attestation — Confirm stays off and Skip comes back
    expect(cta).not.toBeDisabled()
    await typeUtr()
    expect(cta).toBeDisabled()
    await typeUtr('')
    expect(cta).not.toBeDisabled()
    expect(cta).toHaveAttribute('data-a11y-disabled', 'false')
  })

  // R45 (fix-diff review, round 2) — the dead end R1 + R11's withdrawal made together: a payer who returns after an outstanding step
  // types their UTR, Confirm can never succeed for them (W12), the UTR STAYS in the field — and Skip must not stay off behind it.
  it('R45 — a FAILED Confirm leaves the UTR in the field but Skip is ENABLED again (Confirm is no way on for this member) and works; editing the field turns it off again', async () => {
    mock.status.mockResolvedValue(status(true, true))
    mock.confirm.mockRejectedValue(coded('x.other'))
    mock.submit.mockResolvedValue({ lockInEntered: true, lockInDaysAtJoin: 365, outstanding: [] })
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    await typeUtr()
    expect(cta).toBeDisabled() // mid-attestation: Confirm is the way on
    fireEvent.click(confirmBtn())
    expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument() // Confirm failed …
    expect(screen.getByLabelText(tr('payment.utr_label'))).toHaveValue(UTR) // … and the UTR is STILL in the field
    await waitFor(() => expect(cta).not.toBeDisabled()) // … so Skip is back
    await typeUtr('999999999999') // a new attempt: the error clears, Skip goes off again
    await waitFor(() => expect(cta).toBeDisabled())
    expect(screen.queryByText(tr('payment.error_generic'))).toBeNull()
    fireEvent.click(confirmBtn()) // it fails again → Skip is back
    await waitFor(() => expect(cta).not.toBeDisabled())
    expect(mock.submit).not.toHaveBeenCalled()
    fireEvent.click(cta) // and it works: the member joins and goes home
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(mock.submit).toHaveBeenCalledTimes(1)
  })

  // R50 (round 3, found by two layers) — the dead end R45's FIRST fix left: Skip is back after a failed Confirm, the member taps it, the
  // outcome reset (R13) clears the Confirm banner — and "an error is showing" had been the whole of R45. The fact is its own flag now.
  it('R50 — a FAILED Skip after a failed Confirm leaves Skip ENABLED (the outcome reset must not re-arm it) and a retry works; Pay does not change it', async () => {
    mock.status.mockResolvedValue(status(true, true))
    mock.confirm.mockRejectedValue(coded('x.other'))
    mock.submit
      .mockRejectedValueOnce(coded('x.other'))
      .mockResolvedValue({ lockInEntered: true, lockInDaysAtJoin: 365, outstanding: [] })
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    await typeUtr()
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(cta).not.toBeDisabled()) // Confirm failed → Skip is back
    fireEvent.click(payBtn()) // Pay clears the banner, but it is not a Confirm retry and not an edit of the UTR
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalled())
    expect(cta).not.toBeDisabled()
    fireEvent.click(cta) // Skip FAILS …
    expect(await screen.findByText(tr('payment.skip_error_generic'))).toBeInTheDocument()
    expect(screen.getByLabelText(tr('payment.utr_label'))).toHaveValue(UTR) // … the UTR is still there …
    expect(cta).not.toBeDisabled() // … and Skip is STILL there to retry — not re-armed by the reset
    fireEvent.click(cta) // the retry works
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(mock.submit).toHaveBeenCalledTimes(2)
  })

  it.each(['en', 'hi'] as const)('Story 7.24 (DL6) — a number that cannot be one: its own line, ⛔ no request, and "Continue without paying" works again; a 16-character one is sent (%s)', async (locale) => {
    mock.locale = locale
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: true, lockInDaysAtJoin: 365, outstanding: [] })
    mock.confirm.mockResolvedValue({ receipt: {}, lockInEntered: false, outstanding: [] })
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    for (const wrong of ['SBIN52601012345', '1234567890123456', '123456XXXXXX1234']) {
      await typeUtr(wrong)
      expect(cta).toBeDisabled()
      expect(screen.queryByText(tr('payment.utr_invalid'))).toBeNull() // said when Confirm is pressed, ⛔ while they type
      fireEvent.click(confirmBtn())
      expect(await screen.findByText(tr('payment.utr_invalid'))).toHaveAttribute('data-role', 'alert')
      await waitFor(() => expect(cta).not.toBeDisabled())
    }
    expect(mock.confirm).not.toHaveBeenCalled()
    await typeUtr(' sbin526010123456 ')
    expect(screen.queryByText(tr('payment.utr_invalid'))).toBeNull()
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(mock.confirm).toHaveBeenCalledTimes(1))
    expect(VyawasthaShulkConfirmRequest.parse(mock.confirm.mock.calls[0]![0]).utr).toBe('SBIN526010123456')
    await typeUtr('123')
    await waitFor(() => expect(confirmBtn()).not.toBeDisabled())
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(cta).not.toBeDisabled())
    fireEvent.click(cta) // the way on without paying still works
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
  })

  it('R50 — a Pay FAILURE (no UPI app) with a UTR typed does NOT enable Skip: no Confirm was attempted, so the member has not been shown Confirm failing', async () => {
    mock.status.mockResolvedValue(status(true))
    vi.mocked(Linking.openURL).mockRejectedValue(new Error('no upi app'))
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    await typeUtr()
    expect(cta).toBeDisabled()
    fireEvent.click(payBtn())
    expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument() // the Pay failure banner
    expect(cta).toBeDisabled() // …but no Confirm failed, so Skip stays off
    expect(mock.confirm).not.toHaveBeenCalled()
  })

  // R52 (round 4) — Confirm fails AFTER the member edited the UTR it was attempting: the new value was never tried.
  it('R52 — a UTR EDITED while Confirm is in flight, then Confirm FAILS: Skip stays OFF (Confirm never ran on the new value) and the old failure is not shown beside it; the new value, failing too, brings Skip back', async () => {
    mock.status.mockResolvedValue(status(true, true))
    const d = deferred<ConfirmResult>()
    mock.confirm.mockReturnValueOnce(d.promise)
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    await typeUtr() // UTR A
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(mock.confirm).toHaveBeenCalledTimes(1))
    await typeUtr('999999999999') // UTR B, while A is in flight
    await act(async () => d.reject(coded('x.other'))) // A fails
    await waitFor(() => expect(confirmBtn()).not.toBeDisabled()) // the request is over; Confirm is on for B
    expect(cta).toBeDisabled() // B was never attempted: the member is mid-attestation
    expect(screen.queryByText(tr('payment.error_generic'))).toBeNull() // A's failure is not shown beside B
    mock.confirm.mockRejectedValueOnce(coded('x.other'))
    fireEvent.click(confirmBtn()) // B fails too …
    expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument()
    await waitFor(() => expect(cta).not.toBeDisabled()) // … and now Skip is back
  })

  it('while Confirm is IN FLIGHT Skip stays disabled — even after the UTR is cleared — and Pay is not touched', async () => {
    mock.status.mockResolvedValue(status(true))
    const d = deferred<ConfirmResult>()
    mock.confirm.mockReturnValue(d.promise)
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    await typeUtr()
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(confirmBtn()).toHaveAttribute('aria-busy', 'true'))
    await typeUtr('') // the field is empty again: only the in-flight Confirm keeps Skip off
    expect(cta).toBeDisabled()
    fireEvent.click(cta)
    expect(mock.submit).not.toHaveBeenCalled()
    expect(payBtn()).not.toBeDisabled()
    await act(async () => d.resolve({ receipt: {}, lockInEntered: false, outstanding: ['tc'] }))
    await waitFor(() => expect(cta).not.toBeDisabled()) // settled, field empty ⇒ Skip is back
  })

  it('while Skip is IN FLIGHT Pay and Confirm are disabled (a UTR typed meanwhile cannot start a Confirm), and they come back when it settles', async () => {
    mock.status.mockResolvedValue(status(true))
    const d = deferred<SubmitResult>()
    mock.submit.mockReturnValue(d.promise)
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    await waitFor(() => expect(payBtn()).toBeDisabled())
    expect(payBtn()).toHaveAttribute('data-a11y-disabled', 'true')
    await typeUtr() // with a UTR the Confirm would be enabled — only the in-flight Skip keeps it off
    expect(confirmBtn()).toBeDisabled()
    fireEvent.click(confirmBtn())
    expect(mock.confirm).not.toHaveBeenCalled()
    await act(async () => d.resolve({ lockInEntered: false, outstanding: ['nominees'] }))
    await waitFor(() => expect(confirmBtn()).not.toBeDisabled())
    expect(payBtn()).not.toBeDisabled()
  })
})

describe('Story 3.17 code review R13 — Confirm’s and Skip’s outcomes clear each other', () => {
  it('Skip’s outstanding list is cleared when Confirm STARTS — one list, the latest one', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockResolvedValue({ lockInEntered: false, outstanding: ['nominees'] })
    const d = deferred<ConfirmResult>()
    mock.confirm.mockReturnValue(d.promise)
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByText(`• ${tr('payment.step_nominees')}`)).toBeInTheDocument()
    expect(lists()).toHaveLength(1)
    await typeUtr()
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(lists()).toHaveLength(0)) // Skip's list went the moment Confirm started
    await act(async () => d.resolve({ receipt: {}, lockInEntered: false, outstanding: ['medical'] }))
    expect(await screen.findByText(`• ${tr('payment.step_medical')}`)).toBeInTheDocument()
    expect(screen.queryByText(`• ${tr('payment.step_nominees')}`)).toBeNull()
    expect(lists()).toHaveLength(1)
  })

  it('Confirm’s outstanding list is cleared when Skip STARTS — one list, the latest one', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.confirm.mockResolvedValue({ receipt: {}, lockInEntered: false, outstanding: ['tc'] })
    const d = deferred<SubmitResult>()
    mock.submit.mockReturnValue(d.promise)
    renderStep()
    await typeUtr()
    fireEvent.click(confirmBtn())
    expect(await screen.findByText(`• ${tr('payment.step_tc')}`)).toBeInTheDocument()
    expect(lists()).toHaveLength(1)
    await typeUtr('') // Skip is available again (nothing typed, nothing in flight)
    const cta = await screen.findByTestId('payment-skip-cta')
    fireEvent.click(cta)
    await waitFor(() => expect(lists()).toHaveLength(0)) // Confirm's list went the moment Skip started
    await act(async () => d.resolve({ lockInEntered: false, outstanding: ['nominees'] }))
    expect(await screen.findByText(`• ${tr('payment.step_nominees')}`)).toBeInTheDocument()
    expect(screen.queryByText(`• ${tr('payment.step_tc')}`)).toBeNull()
    expect(lists()).toHaveLength(1)
  })

  it('Skip’s error is cleared when Confirm starts (⛔ a stale skip line next to a good retry)', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockRejectedValue(new Error('down'))
    const d = deferred<ConfirmResult>()
    mock.confirm.mockReturnValue(d.promise)
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    expect(await screen.findByTestId('payment-skip-error')).toBeInTheDocument()
    await typeUtr()
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(screen.queryByTestId('payment-skip-error')).toBeNull())
    await act(async () => d.resolve({ receipt: {}, lockInEntered: false, outstanding: ['tc'] }))
  })

  it('a payer-side error (Pay could not open the UPI app) is cleared when Skip starts', async () => {
    mock.status.mockResolvedValue(status(true))
    vi.mocked(Linking.openURL).mockRejectedValue(new Error('no upi app'))
    const d = deferred<SubmitResult>()
    mock.submit.mockReturnValue(d.promise)
    renderStep()
    await screen.findByTestId('payment-skip-cta')
    fireEvent.click(payBtn())
    expect(await screen.findByText(tr('payment.error_generic'))).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('payment-skip-cta'))
    await waitFor(() => expect(screen.queryByText(tr('payment.error_generic'))).toBeNull())
    await act(async () => d.resolve({ lockInEntered: false, outstanding: ['nominees'] }))
  })
})

describe('Story 3.17 code review R7 — the footer in all three views', () => {
  it('every view sits in ONE ScrollView and carries the footer; the two short views centre, the ready view is a plain column', async () => {
    // loading
    mock.intent.mockImplementation(() => never<Intent>())
    mock.status.mockResolvedValue(status(true))
    renderStep()
    const loading = await screen.findByTestId('payment-loading')
    await screen.findByTestId('payment-skip-cta')
    expect(within(screen.getByTestId('payment-scroll')).getByTestId('payment-loading')).toBe(loading)
    expect(within(loading).getByTestId('payment-skip-cta')).toBeInTheDocument()
    expect(scrollStyle()).toEqual({ flexGrow: 1, justifyContent: 'center' })
    cleanup()
    // load-failed
    mock.intent.mockReset().mockRejectedValue(coded('vyawastha_shulk.unconfigured'))
    renderStep()
    const failed = await screen.findByTestId('payment-load-failed')
    await screen.findByTestId('payment-skip-cta')
    expect(within(screen.getByTestId('payment-scroll')).getByTestId('payment-load-failed')).toBe(failed)
    expect(within(failed).getByTestId('payment-skip-cta')).toBeInTheDocument()
    expect(scrollStyle()).toEqual({ flexGrow: 1, justifyContent: 'center' })
    cleanup()
    // ready
    mock.intent.mockReset().mockResolvedValue(INTENT)
    renderStep()
    const ready = await screen.findByTestId('payment-ready')
    await screen.findByTestId('payment-skip-cta')
    expect(within(screen.getByTestId('payment-scroll')).getByTestId('payment-ready')).toBe(ready)
    expect(within(ready).getByTestId('payment-skip-cta')).toBeInTheDocument()
    expect(scrollStyle()).toEqual({ flexGrow: 1 })
  })

  it('the footer is the SAME mounted node when the view changes (⛔ a remount: no focus reset when the intent arrives, or on a retry)', async () => {
    const first = deferred<Intent>()
    mock.intent.mockReturnValueOnce(first.promise)
    mock.status.mockResolvedValue(status(true))
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta') // the loading view's
    await screen.findByTestId('payment-loading')
    await act(async () => first.resolve(INTENT))
    await screen.findByTestId('payment-ready')
    expect(screen.getByTestId('payment-skip-cta')).toBe(cta) // the ready view's — the same element

    cleanup()
    mock.intent.mockReset().mockRejectedValueOnce(coded('vyawastha_shulk.unconfigured'))
    const second = deferred<Intent>()
    mock.intent.mockReturnValueOnce(second.promise)
    renderStep()
    const failedCta = await screen.findByTestId('payment-skip-cta') // the load-failed view's
    await screen.findByTestId('payment-load-failed')
    fireEvent.click(screen.getByLabelText(tr('payment.retry')))
    await screen.findByTestId('payment-loading')
    expect(screen.getByTestId('payment-skip-cta')).toBe(failedCta)
    await act(async () => second.resolve(INTENT))
    await screen.findByTestId('payment-ready')
    expect(screen.getByTestId('payment-skip-cta')).toBe(failedCta)
  })
})

describe('Story 3.17 code review R14 / R15 — accessibility (family 13 (a) and (d)), on the new states', () => {
  it('the skip CTA is an explicit accessible element; its VISIBLE hint is hidden from the accessibility tree (read once, on the button)', async () => {
    mock.status.mockResolvedValue(status(true))
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    expect(cta).toHaveAttribute('data-accessible', 'true')
    expect(cta).toHaveAttribute('data-hint', tr('payment.skip_hint')) // the button keeps its hint
    const visibleHint = screen.getByText(tr('payment.skip_hint')) // DL5: the text stays on screen …
    expect(visibleHint).toBeInTheDocument()
    expect(visibleHint).toHaveAttribute('data-a11y-hidden', 'true') // … but TalkBack does not read it a second time
  })

  it('Skip busy: `busy` is exposed and the spinner is LABELLED (the same `loading` words as the body’s)', async () => {
    mock.status.mockResolvedValue(status(true))
    const d = deferred<SubmitResult>()
    mock.submit.mockReturnValue(d.promise)
    renderStep()
    const cta = await screen.findByTestId('payment-skip-cta')
    expect(cta).not.toHaveAttribute('aria-busy')
    fireEvent.click(cta)
    await waitFor(() => expect(cta).toHaveAttribute('aria-busy', 'true'))
    expect(cta).toHaveAttribute('data-a11y-disabled', 'true')
    expect(within(cta).getByTestId('spinner')).toHaveAttribute('aria-label', tr('loading'))
    await act(async () => d.resolve({ lockInEntered: false, outstanding: ['nominees'] }))
    await waitFor(() => expect(cta).not.toHaveAttribute('aria-busy'))
  })

  it('Confirm busy: `busy` is exposed and the spinner is LABELLED', async () => {
    mock.status.mockResolvedValue(status(false))
    const d = deferred<ConfirmResult>()
    mock.confirm.mockReturnValue(d.promise)
    renderStep()
    await typeUtr()
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(confirmBtn()).toHaveAttribute('aria-busy', 'true'))
    expect(within(confirmBtn()).getByTestId('spinner')).toHaveAttribute('aria-label', tr('loading'))
    await act(async () => d.resolve({ receipt: {}, lockInEntered: false, outstanding: ['tc'] }))
    await waitFor(() => expect(confirmBtn()).not.toHaveAttribute('aria-busy'))
  })

  it('(d) the skip path’s outcomes are ANNOUNCED: the error is role=alert + assertive; the outstanding list is a polite live region', async () => {
    mock.status.mockResolvedValue(status(true))
    mock.submit.mockRejectedValueOnce(new Error('down'))
    mock.submit.mockResolvedValueOnce({ lockInEntered: false, outstanding: ['nominees'] })
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    const error = await screen.findByTestId('payment-skip-error')
    expect(error).toHaveTextContent(tr('payment.skip_error_generic'))
    expect(error).toHaveAttribute('data-role', 'alert')
    expect(error).toHaveAttribute('data-live', 'assertive')
    fireEvent.click(screen.getByTestId('payment-skip-cta'))
    await waitFor(() => expect(lists()).toHaveLength(1))
    expect(screen.queryByTestId('payment-skip-error')).toBeNull() // the error line went when the next outcome came
  })

  it('⭐ R58 (from D4, family 13 (d)) — Skip’s outstanding list is SPOKEN once through announce(), in the member’s language, and carries no live region of its own', async () => {
    for (const locale of ['en', 'hi'] as const) {
      cleanup()
      mock.locale = locale
      mock.announce.mockReset()
      mock.status.mockResolvedValue(status(true))
      mock.submit.mockResolvedValueOnce({ lockInEntered: false, outstanding: ['nominees', 'tc'] })
      renderStep()
      fireEvent.click(await screen.findByTestId('payment-skip-cta'))
      await waitFor(() => expect(lists()).toHaveLength(1))
      expect(mock.announce).toHaveBeenCalledTimes(1)
      expect(mock.announce).toHaveBeenCalledWith(
        `${tr('payment.outstanding_intro')} ${tr('payment.step_nominees')}, ${tr('payment.step_tc')}`,
      )
      // The device re-pass heard nothing from the freshly mounted list's polite region; with the announcement beside it a
      // working region would speak the list twice — so the Skip path's list has none.
      expect(lists()[0]).not.toHaveAttribute('data-live')
    }
    // Negative control: a Skip that JOINS announces nothing (it goes home), and an error is the alert's, not announce()'s.
    cleanup()
    mock.locale = 'en'
    mock.announce.mockReset()
    mock.submit.mockRejectedValueOnce(new Error('down'))
    renderStep()
    fireEvent.click(await screen.findByTestId('payment-skip-cta'))
    await screen.findByTestId('payment-skip-error')
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it('(d) the confirm path’s outcomes are announced the same way (the error is role=alert + assertive; the list is polite)', async () => {
    mock.status.mockResolvedValue(status(false))
    mock.confirm.mockRejectedValueOnce(new Error('down'))
    mock.confirm.mockResolvedValueOnce({ receipt: {}, lockInEntered: false, outstanding: ['tc'] })
    renderStep()
    await typeUtr()
    fireEvent.click(confirmBtn())
    const error = await screen.findByText(tr('payment.error_generic'))
    expect(error).toHaveAttribute('data-role', 'alert')
    expect(error).toHaveAttribute('data-live', 'assertive')
    fireEvent.click(confirmBtn())
    await waitFor(() => expect(lists()).toHaveLength(1))
    expect(lists()[0]).toHaveAttribute('data-live', 'polite') // Story 3.6b's region, unchanged by R58 (W21 keeps this half)
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it('⭐ R55 — the status this step reads is written to Home’s fee-status cache (a now-REQUIRED fee clears the stale "Finish joining")', async () => {
    client.setQueryData(['member', 'vyawastha-shulk-status'], status(true)) // Home's stale copy: optional
    mock.status.mockResolvedValue(status(false))
    renderStep()
    await screen.findByText(tr('payment.intro'))
    expect(skip()).toBeNull()
    expect(client.getQueryData(['member', 'vyawastha-shulk-status'])).toEqual(status(false))
  })

  it('R55 — a status read that FAILS leaves Home’s cache as it was (nothing is written on an error)', async () => {
    client.setQueryData(['member', 'vyawastha-shulk-status'], status(true))
    mock.status.mockRejectedValue(new Error('down'))
    renderStep()
    await screen.findByTestId('payment-skip-cta')
    expect(client.getQueryData(['member', 'vyawastha-shulk-status'])).toEqual(status(true))
  })

  it('the body adds NO live region of its own for the new states (an empty intro and the a11y-hidden hint announce nothing)', async () => {
    mock.status.mockResolvedValue(status(true))
    renderStep()
    await screen.findByTestId('payment-skip-cta')
    const regions = Array.from(document.querySelectorAll('[data-live]')).map((el) => el.getAttribute('data-testid') ?? el.textContent)
    expect(regions).toEqual([]) // ready view, nothing outcome-like on screen: no live region exists at all
  })
})
