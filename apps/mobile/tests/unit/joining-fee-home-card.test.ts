// @vitest-environment jsdom
// Story 3.17 (Task 7; AC 11, DL6) — the two home cards, the lock-in widget's line, and the out-of-wizard payment screen,
// EXECUTED against a REAL `QueryClient` and the REAL `t()` in a switchable locale. Stubbed: the transport, the router,
// react-native's Linking / ScrollView and the tamagui primitives (the mock FORWARDS the a11y props — #71 (d)).
//   · (a) "Membership fee": lock-in-or-past with `paid: false` ⇒ shown, opens `(fee)/joining-fee`; paid ⇒ nothing;
//   · (b) "Finish joining" — REWRITTEN by Story 3.18 (DL1): any member whose next step is not `null` (`pending-kyc` and
//     `pending-fee`, the fee switch ON and OFF) ⇒ shown, opening `/(signup)/<nextStep>`; `null`, loading or failed ⇒ nothing;
//   · the widget: `lock_in.rationale_unpaid` iff `paid: false`; today's line otherwise — also while loading / failed;
//   · paying on `(fee)/joining-fee` invalidates both reads: the card disappears and the widget's line changes, ⛔ a restart.
import '@testing-library/jest-dom/vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MEMBER_JOINING_NEXT_STEPS } from '@twt/contracts'
import { t as realT } from '@twt/i18n'

type Status = { paid: boolean; lockInEntered: boolean; outstanding: string[]; feeOptional: boolean }
type Next = { nextStep: string | null }
type LockIn = { state: string; lockIn: { daysRemaining: number; unlockDate: string; clauseId: string } | null }

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  status: vi.fn<() => Promise<Status>>(),
  lockIn: vi.fn<() => Promise<LockIn>>(),
  next: vi.fn<() => Promise<Next>>(),
  intent: vi.fn(),
  confirm: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: {
    vyawasthaShulkStatus: () => mock.status(),
    memberLockInStatus: () => mock.lockIn(),
    memberJoiningNextStep: () => mock.next(),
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
import { invalidateJoiningReads } from '../../components/fee/invalidate-joining-reads'
import { FINISH_JOINING_HREFS, JOINING_FEE_HREF, JoiningFeeHomeCard } from '../../components/fee/JoiningFeeHomeCard'
import { LockInClockWidget } from '../../components/lock-in/LockInClockWidget'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const LOCKED: LockIn = { state: 'lock-in', lockIn: { daysRemaining: 12, unlockDate: '2026-12-10T00:00:00.000Z', clauseId: 'niy.lock-in.policy' } }
const st = (over: Partial<Status>): Status => ({ paid: false, lockInEntered: true, outstanding: [], feeOptional: true, ...over })
const never = <T,>() => new Promise<T>(() => undefined)

let client: QueryClient
const app = (...els: React.ReactElement[]) =>
  render(createElement(QueryClientProvider, { client }, createElement('div', null, ...els)))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
  mock.locale = 'en'
  for (const f of [mock.status, mock.lockIn, mock.next, mock.intent, mock.confirm, mock.push, mock.replace]) f.mockReset()
  // Story 3.18 — a joined member's next step is `null` (card (a)'s legs, unchanged, run with it).
  mock.next.mockResolvedValue({ nextStep: null })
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

describe('Story 3.18 — card (b) "Finish joining", generalised (DL1, DL5; AC3) — REWRITTEN: 3.17 showed it only for fee-optional + pending-fee, opening payment', () => {
  // Each step the server can name, as the state it belongs to — the card reads ONLY `nextStep` (⛔ the state, ⛔ the switch).
  const STEPS = [
    ['tc', 'pending-kyc'],
    ['assisted', 'pending-kyc'],
    ['kyc', 'pending-kyc'],
    ['workplace', 'pending-fee'],
    ['nominees', 'pending-fee'],
    ['medical', 'pending-fee'],
    ['payment', 'pending-fee'],
  ] as const

  for (const [step, state] of STEPS) {
    for (const feeOptional of [true, false]) {
      it(`${state}, next step \`${step}\`, the fee ${feeOptional ? 'optional (switch OFF)' : 'REQUIRED (switch ON)'} ⇒ the card, opening /(signup)/${step}`, async () => {
        mock.status.mockResolvedValue(st({ lockInEntered: false, paid: false, feeOptional }))
        mock.next.mockResolvedValue({ nextStep: step })
        app(createElement(JoiningFeeHomeCard))
        expect(await screen.findByText(tr('finish_joining.card_title'))).toBeInTheDocument()
        expect(screen.getByText(tr('finish_joining.card_body'))).toBeInTheDocument()
        const cta = screen.getByTestId('finish_joining-card-cta')
        expect(cta).toHaveAttribute('aria-label', tr('finish_joining.card_cta'))
        expect(cta).toHaveAttribute('data-hint', tr('finish_joining.card_cta_hint'))
        expect(cta).toHaveAttribute('data-accessible', 'true') // R57 — family 13 (a)
        fireEvent.click(cta)
        expect(mock.push).toHaveBeenCalledWith(`/(signup)/${step}`)
        expect(FINISH_JOINING_HREFS[step]).toBe(`/(signup)/${step}`)
        // At most one card: a person who has not joined never sees (a).
        expect(screen.queryByTestId('fee_later-card')).toBeNull()
      })
    }
  }

  it('the told line (`-579` T2) — the button says "Continue joining" (EN)', () => {
    expect(realT('finish_joining.card_cta', undefined, { locale: 'en', namespace: 'common' })).toBe('Continue joining')
  })

  it('⛔ the lock-in clock read: the card never asks for it (DL1 — the next step alone decides)', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false, feeOptional: true }))
    mock.next.mockResolvedValue({ nextStep: 'medical' })
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    expect(mock.lockIn).not.toHaveBeenCalled()
  })

  it('the status read FAILED but the next step answered ⇒ card (b) still shows (it does not depend on the fee read)', async () => {
    mock.status.mockRejectedValue(new Error('down'))
    mock.next.mockResolvedValue({ nextStep: 'nominees' })
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('finish_joining-card-cta'))
    expect(mock.push).toHaveBeenCalledWith('/(signup)/nominees')
  })

  it('`nextStep: null` (joined) ⇒ nothing', async () => {
    mock.status.mockResolvedValue(st({ paid: true, lockInEntered: true }))
    mock.next.mockResolvedValue({ nextStep: null })
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('success'))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
  })

  it('DL5 — the next-step read LOADING ⇒ nothing', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockImplementation(() => never<Next>())
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('pending')
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
  })

  it('DL5 — the next-step read FAILED ⇒ nothing (also when an earlier read had answered a step)', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockRejectedValue(new Error('down'))
    const { unmount } = app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('error'))
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    unmount()
    // A refetch that fails keeps TanStack's last data — the card must still hide (DL5: a failed read ⇒ no card).
    client.clear()
    mock.next.mockReset().mockResolvedValueOnce({ nextStep: 'medical' }).mockRejectedValue(new Error('down'))
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    await act(async () => {
      await client.refetchQueries({ queryKey: ['member', 'joining-next-step'] })
    })
    await waitFor(() => expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('error'))
    expect(client.getQueryData(['member', 'joining-next-step'])).toEqual({ nextStep: 'medical' }) // the stale data IS there
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
  })

  it('the step map: exactly the server\'s seven steps (⛔ `whatsapp`), each a real (signup) screen', () => {
    expect(Object.keys(FINISH_JOINING_HREFS)).toEqual([...MEMBER_JOINING_NEXT_STEPS])
    expect(Object.keys(FINISH_JOINING_HREFS)).not.toContain('whatsapp')
    for (const href of Object.values(FINISH_JOINING_HREFS)) {
      const screenFile = join(__dirname, '..', '..', 'app', `${href.slice(1)}.tsx`)
      expect(existsSync(screenFile), screenFile).toBe(true)
    }
  })

  it('⭐ AC4 / DL6 (a) — after joining, the "I just joined" refresh refetches the next step: the card is gone on Home, ⛔ a restart', async () => {
    let joined = false
    mock.status.mockImplementation(async () => st({ paid: true, lockInEntered: joined }))
    mock.next.mockImplementation(async () => ({ nextStep: joined ? null : 'payment' }))
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    joined = true
    await act(async () => {
      await invalidateJoiningReads(client)
    })
    await waitFor(() => expect(screen.queryByTestId('finish_joining-card')).toBeNull())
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
