// @vitest-environment jsdom
// Story 3.17 (Task 7; AC 11, DL6) — the two home cards, the lock-in widget's line, and the out-of-wizard payment screen,
// EXECUTED against a REAL `QueryClient` and the REAL `t()` in a switchable locale. Stubbed: the transport, the router,
// react-native's Linking / ScrollView and the tamagui primitives (the mock FORWARDS the a11y props — #71 (d)).
//   · (a) "Membership fee": lock-in-or-past with `paid: false` ⇒ shown, opens `(fee)/joining-fee`; paid ⇒ nothing;
//   · (b) "Finish joining": ONLY `feeOptional: true` + `pending-fee` ⇒ shown, opens the payment step; required ⇒ never;
//     `pending-kyc` ⇒ never; a failed read ⇒ nothing;
//   · the widget: `lock_in.rationale_unpaid` iff `paid: false`; today's line otherwise — also while loading / failed;
//   · paying on `(fee)/joining-fee` invalidates both reads: the card disappears and the widget's line changes, ⛔ a restart.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type LockIn = { state: string; lockIn: { daysRemaining: number; unlockDate: string; clauseId: string } | null }

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  status: vi.fn<() => Promise<Status>>(),
  lockIn: vi.fn<() => Promise<LockIn>>(),
  intent: vi.fn(),
  confirm: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    vyawasthaShulkStatus: () => mock.status(),
    memberLockInStatus: () => mock.lockIn(),
    vyawasthaShulkIntent: () => mock.intent(),
    vyawasthaShulkConfirm: (...a: unknown[]) => mock.confirm(...a),
  },
}))
vi.mock('../../lib/niyamavali-link', () => ({ niyamavaliClauseUrl: () => 'https://example.test/clause' }))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>) => t(key, params as never, { locale: mock.locale, namespace: 'common' }),
    useLocale: () => ({ locale: mock.locale }),
  }
})
vi.mock('expo-router', async () => {
  const { createElement } = await import('react')
  return {
    useRouter: () => ({ push: mock.push, replace: mock.replace, back: vi.fn() }),
    Stack: { Screen: () => createElement('span') },
  }
})
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return { Linking: { openURL: vi.fn() }, ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children) }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  const text = ({ children }: { children?: React.ReactNode }) => createElement('p', null, children)
  return {
    YStack: box,
    H2: text,
    Paragraph: text,
    Text: text,
    Spinner: () => createElement('span'),
    Input: (p: { value: string; onChangeText: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText(e.target.value) }),
    // R57 — `accessible` is forwarded (as `data-accessible`), so the CTA's explicit `accessible={true}` (family 13 (a)) is pinned.
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessible?: boolean; accessibilityLabel?: string; accessibilityHint?: string; accessibilityRole?: string }) =>
      createElement('button', { onClick: p.onPress, disabled: p.disabled, 'data-testid': p.testID, 'data-accessible': p.accessible === undefined ? undefined : String(p.accessible), 'aria-label': p.accessibilityLabel, 'data-hint': p.accessibilityHint, 'data-role': p.accessibilityRole }, p.children),
  }
})

import JoiningFeeScreen from '../../app/(fee)/joining-fee'
import { FINISH_JOINING_HREF, JOINING_FEE_HREF, JoiningFeeHomeCard } from '../../components/fee/JoiningFeeHomeCard'
import { LockInClockWidget } from '../../components/lock-in/LockInClockWidget'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const LOCKED: LockIn = { state: 'lock-in', lockIn: { daysRemaining: 12, unlockDate: '2026-12-10T00:00:00.000Z', clauseId: 'niy.lock-in.policy' } }
const PENDING_FEE: LockIn = { state: 'pending-fee', lockIn: null }
const st = (over: Partial<Status>): Status => ({ paid: false, lockInEntered: true, outstanding: [], feeOptional: true, ...over })
const never = <T,>() => new Promise<T>(() => undefined)

let client: QueryClient
const app = (...els: React.ReactElement[]) =>
  render(createElement(QueryClientProvider, { client }, createElement('div', null, ...els)))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
  mock.locale = 'en'
  for (const f of [mock.status, mock.lockIn, mock.intent, mock.confirm, mock.push, mock.replace]) f.mockReset()
})
afterEach(() => cleanup())

describe('Story 3.17 — card (a) "Membership fee" (DL6 (a))', () => {
  it('lock-in with ⛔ payment ⇒ the card (title, body, cta + hint), opening (fee)/joining-fee', async () => {
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: true }))
    mock.lockIn.mockResolvedValue(LOCKED)
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByText(tr('fee_later.card_title'))).toBeInTheDocument()
    expect(screen.getByText(tr('fee_later.card_body'))).toBeInTheDocument()
    const cta = screen.getByTestId('fee_later-card-cta')
    expect(cta).toHaveAttribute('aria-label', tr('fee_later.card_cta'))
    expect(cta).toHaveAttribute('data-hint', tr('fee_later.card_cta_hint'))
    expect(cta).toHaveAttribute('data-accessible', 'true') // R57 — family 13 (a)
    fireEvent.click(cta)
    expect(mock.push).toHaveBeenCalledWith(JOINING_FEE_HREF)
    expect(JOINING_FEE_HREF).toBe('/(fee)/joining-fee')
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
  })

  it('shown also where the fee is REQUIRED (its words never say "optional")', async () => {
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: true, feeOptional: false }))
    mock.lockIn.mockResolvedValue(LOCKED)
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('fee_later-card')).toBeInTheDocument()
    expect(tr('fee_later.card_body').toLowerCase()).not.toContain('optional')
  })

  it('a member who paid ⇒ nothing', async () => {
    mock.status.mockResolvedValue(st({ paid: true, lockInEntered: true }))
    mock.lockIn.mockResolvedValue(LOCKED)
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(mock.status).toHaveBeenCalled())
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
  })
})

describe('Story 3.17 — card (b) "Finish joining" (DL6 (b))', () => {
  it('fee optional + pending-fee ⇒ the card, opening the payment step', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false, feeOptional: true }))
    mock.lockIn.mockResolvedValue(PENDING_FEE)
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByText(tr('finish_joining.card_title'))).toBeInTheDocument()
    expect(screen.getByText(tr('finish_joining.card_body'))).toBeInTheDocument()
    const cta = screen.getByTestId('finish_joining-card-cta')
    expect(cta).toHaveAttribute('aria-label', tr('finish_joining.card_cta'))
    expect(cta).toHaveAttribute('data-hint', tr('finish_joining.card_cta_hint'))
    expect(cta).toHaveAttribute('data-accessible', 'true') // R57 — family 13 (a)
    fireEvent.click(cta)
    expect(mock.push).toHaveBeenCalledWith(FINISH_JOINING_HREF)
    expect(FINISH_JOINING_HREF).toBe('/(signup)/payment')
  })

  for (const [label, s, l] of [
    ['the fee REQUIRED', st({ lockInEntered: false, feeOptional: false }), PENDING_FEE],
    ['pending-kyc (steps before the payment step)', st({ lockInEntered: false, feeOptional: true }), { state: 'pending-kyc', lockIn: null }],
  ] as const) {
    it(`${label} ⇒ never`, async () => {
      mock.status.mockResolvedValue(s)
      mock.lockIn.mockResolvedValue(l)
      app(createElement(JoiningFeeHomeCard))
      await waitFor(() => expect(client.getQueryState(['member', 'lock-in-status'])?.status).toBe('success'))
      await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
      expect(screen.queryByTestId('finish_joining-card')).toBeNull()
      expect(screen.queryByTestId('fee_later-card')).toBeNull()
    })
  }

  it('a failed status read ⇒ nothing', async () => {
    mock.status.mockRejectedValue(new Error('down'))
    mock.lockIn.mockResolvedValue(PENDING_FEE)
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
  })
})

describe('Story 3.17 — the lock-in widget’s line (DL6 (c))', () => {
  it('`paid: false` ⇒ lock_in.rationale_unpaid (⛔ today’s fee sentence)', async () => {
    mock.lockIn.mockResolvedValue(LOCKED)
    mock.status.mockResolvedValue(st({ paid: false }))
    app(createElement(LockInClockWidget))
    expect(await screen.findByText(tr('lock_in.rationale_unpaid'))).toBeInTheDocument()
    expect(screen.queryByText(tr('lock_in.rationale'))).toBeNull()
  })

  it('`paid: true` ⇒ today’s line', async () => {
    mock.lockIn.mockResolvedValue(LOCKED)
    mock.status.mockResolvedValue(st({ paid: true }))
    app(createElement(LockInClockWidget))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(screen.getByText(tr('lock_in.rationale'))).toBeInTheDocument()
  })

  it('while the status is LOADING, and once it has FAILED ⇒ today’s line (a payer’s screen never changes)', async () => {
    mock.lockIn.mockResolvedValue(LOCKED)
    mock.status.mockImplementationOnce(() => never<Status>())
    const { unmount } = app(createElement(LockInClockWidget))
    expect(await screen.findByText(tr('lock_in.rationale'))).toBeInTheDocument()
    unmount()
    client.clear()
    mock.status.mockRejectedValue(new Error('down'))
    app(createElement(LockInClockWidget))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    expect(screen.getByText(tr('lock_in.rationale'))).toBeInTheDocument()
  })
})

describe('Story 3.17 — paying on (fee)/joining-fee (DL6 (a))', () => {
  it('a payment there invalidates both reads: the card disappears and the widget’s line changes, ⛔ a restart', async () => {
    let paid = false
    mock.status.mockImplementation(async () => st({ paid, lockInEntered: true }))
    mock.lockIn.mockResolvedValue(LOCKED)
    mock.intent.mockResolvedValue({ upiUrl: 'upi://pay', tr: 'tr-1', amountInr: 110, vpa: 'twt@upi' })
    mock.confirm.mockImplementation(async () => {
      paid = true
      return { receipt: {}, lockInEntered: true, lockInDaysAtJoin: 30, outstanding: [] }
    })
    app(createElement(JoiningFeeHomeCard), createElement(LockInClockWidget), createElement(JoiningFeeScreen))
    expect(await screen.findByTestId('fee_later-card')).toBeInTheDocument()
    expect(screen.getByText(tr('lock_in.rationale_unpaid'))).toBeInTheDocument()
    // The out-of-wizard screen: the shared body, ⛔ "Continue without paying".
    expect(screen.queryByTestId('payment-skip-cta')).toBeNull()
    fireEvent.change(await screen.findByLabelText(tr('payment.utr_label')), { target: { value: '123456789012' } })
    fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    await waitFor(() => expect(screen.queryByTestId('fee_later-card')).toBeNull())
    expect(screen.getByText(tr('lock_in.rationale'))).toBeInTheDocument()
    expect(mock.confirm).toHaveBeenCalledWith({ tr: 'tr-1', utr: '123456789012' })
  })
})

describe('Story 3.17 code review R57 — where the card sits on Home (AC 11: "mounted after the lock-in widget")', () => {
  it('Home mounts the card EXACTLY once, directly after <LockInClockWidget /> and before <RenewalStatusWidget />', () => {
    const home = readFileSync(join(__dirname, '..', '..', 'app', '(tabs)', 'index.tsx'), 'utf8')
    // Exactly once each, so a comment quoting a tag can never retarget the order pin below.
    for (const tag of ['<LockInClockWidget />', '<JoiningFeeHomeCard />', '<RenewalStatusWidget />']) {
      expect(home.split(tag).length - 1).toBe(1)
    }
    const at = (tag: string) => home.indexOf(tag)
    expect(at('<LockInClockWidget />')).toBeLessThan(at('<JoiningFeeHomeCard />'))
    expect(at('<JoiningFeeHomeCard />')).toBeLessThan(at('<RenewalStatusWidget />'))
    // DIRECTLY after the widget: nothing but the card's own comment between the two tags.
    const between = home.slice(at('<LockInClockWidget />') + '<LockInClockWidget />'.length, at('<JoiningFeeHomeCard />'))
    expect(between.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim()).toBe('')
  })
})
