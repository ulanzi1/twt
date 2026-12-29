// @vitest-environment jsdom
// Story 3.17 (Task 7; AC 11, DL6) — the two home cards, the lock-in widget's line, and the out-of-wizard payment screen,
// EXECUTED against a REAL `QueryClient` and the REAL `t()` in a switchable locale. Stubbed: the transport, the router,
// react-native's Linking / ScrollView and the tamagui primitives (the mock FORWARDS the a11y props — #71 (d)).
//   · (a) "Membership fee": lock-in-or-past with `paid: false` ⇒ shown, opens `(fee)/joining-fee`; paid ⇒ nothing;
//   · (b) "Finish joining" — REWRITTEN by Story 3.18 (DL1): any member whose next step is not `null` (`pending-kyc` and
//     `pending-fee`, the fee switch ON and OFF) ⇒ shown, opening `/(signup)/<nextStep>`; `null`, loading or failed ⇒ nothing;
//   · the widget: `lock_in.rationale_unpaid` iff `paid: false`; the payer's line iff `paid: true`; ⛔ line while loading / failed
//     (Story 3.14, `-582` item 9 — 3.17 W8: the payer's line is never shown to a member who did not pay);
//   · paying on `(fee)/joining-fee` invalidates both reads: the card disappears and the widget's line changes, ⛔ a restart.
//   · Story 3.19a (AC3): the same screen for a member who HAS paid (the request card's button) — the intro by a FRESH `paid` (the
//     ruled body / `fee_later.card_body` / ⛔ intro while unknown or failed), the Confirm hint ⛔ "signup" for every member, and
//     paying hides the request card (the renewal status invalidated), ⛔ a restart.
//   · Story 3.19b (AC4, AC6; `-620`): card (a) shows only on a fresh `{ feeCards: true }` from the fee-cards gate; card (b) is
//     unchanged by it. HARNESS (Traps 1, 2): the gate's transport (`vyawasthaShulkHomeCards`, `true` by default), the session and
//     known-people mocks it needs, and a `useFocusEffect` mock that keeps EVERY registered effect (the gate's and the next-step
//     query's) — `mock.focus` / `mock.blur` iterate them. Each "nothing shows" leg first waits for the gate's read to succeed, so it
//     cannot pass vacuously while the gate is still pending.
import '@testing-library/jest-dom/vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider, dehydrate, hydrate, onlineManager } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { MEMBER_JOINING_NEXT_STEPS } from '@twt/contracts'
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
  draft: vi.fn<() => Promise<{ status: string }>>(async () => ({ status: 'none' })),
  renewal: vi.fn<() => Promise<Renewal>>(),
  intent: vi.fn(),
  confirm: vi.fn(),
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
    registrationDraft: () => mock.draft(), // Story 13.9 — "Continue joining" asks it before it opens a step
    vyawasthaShulkRenewalStatus: () => mock.renewal(),
    vyawasthaShulkIntent: () => mock.intent(),
    vyawasthaShulkConfirm: (...a: unknown[]) => mock.confirm(...a),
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
import { queryClient as productionClient } from '../../lib/query-client'
import { joiningNextStepKey } from '../../components/fee/joining-next-step-cache'
import { RenewalStatusWidget } from '../../components/renewal/RenewalStatusWidget'
import { renewalStatusKey } from '../../components/renewal/useRenewalStatusQuery'
import { joiningFeeIntroKey } from '../../app/(fee)/joining-fee'
import { feeCardsKey } from '../../components/fee/fee-cards-cache'
import { joiningFeeCardFor } from '../../components/fee/JoiningFeeHomeCard'
import { feeLaterFor } from '../../components/fee/useFeeHomeCards'

const tr = (key: string) => realT(key, undefined, { locale: mock.locale, namespace: 'common' })
const LOCKED: LockIn = { state: 'lock-in', lockIn: { daysRemaining: 12, unlockDate: '2026-12-10T00:00:00.000Z', clauseId: 'niy.lock-in.policy' } }
const st = (over: Partial<Status>): Status => ({ paid: false, lockInEntered: true, outstanding: [], feeOptional: true, ...over })
const never = <T,>() => new Promise<T>(() => undefined)

let client: QueryClient
/** Story 3.19b (Trap 1 (ii)) — the gate has ANSWERED: a "nothing shows" leg is not passing on a pending gate. */
const gateSettled = () =>
  waitFor(() => expect(client.getQueryState(feeCardsKey(mock.session.pariwarId, mock.session.memberId))?.status).toBe('success'))
const app = (...els: React.ReactElement[]) =>
  render(createElement(QueryClientProvider, { client }, createElement('div', null, ...els)))

beforeEach(() => {
  // R1: use the app's real one-hour freshness, disabled focus/reconnect refresh and seven-day cache defaults.
  client = new QueryClient({ defaultOptions: { queries: { ...productionClient.getDefaultOptions().queries, retry: false } } })
  mock.foreground.clear()
  mock.effects.clear()
  mock.locale = 'en'
  for (const f of [mock.status, mock.lockIn, mock.next, mock.renewal, mock.intent, mock.confirm, mock.push, mock.replace, mock.homeCards]) f.mockReset()
  // Story 3.19b — no death report stands: the fee cards may show (the existing legs run with it, unedited).
  mock.homeCards.mockResolvedValue({ feeCards: true })
  mock.draft.mockReset().mockResolvedValue({ status: 'none' })
  // Story 3.18 — a joined member's next step is `null` (card (a)'s legs, unchanged, run with it).
  mock.next.mockResolvedValue({ nextStep: null })
  // Story 3.17a — Home's cards and the joining-fee screen read the renewal status too: a member who never paid, nothing due.
  mock.renewal.mockResolvedValue({ paid_through: null, days_until_lapse: null, in_renewal_grace: false, grace_remaining_days: null })
})
afterEach(() => {
  cleanup()
  onlineManager.setOnline(true)
  client.clear()
})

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

  // ⭐ Story 3.17a (AC8) — only once the renewal status says their 90 days have NOT started (`fee-due-card.test.ts` has the whole table).
  it('shown also where the fee is REQUIRED and no grace has started (its words never say "optional")', async () => {
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: true, feeOptional: false }))
    mock.renewal.mockResolvedValue({ paid_through: null, days_until_lapse: null, in_renewal_grace: false, grace_remaining_days: null })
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
    await gateSettled()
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
    ['designation', 'pending-fee'], // Story 3.20 (`-633` Q2 A)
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
        await vi.waitFor(() => expect(mock.push).toHaveBeenCalledWith(`/(signup)/${step}`))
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

  it.each(['undecided', 'stopped'])('Story 13.9 (AC6) — a registration a worker started, %s: "Continue joining" shows it before any step', async (status) => {
    mock.draft.mockResolvedValue({ status })
    mock.next.mockResolvedValue({ nextStep: 'nominees' })
    app(createElement(JoiningFeeHomeCard))
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    fireEvent.click(screen.getByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push.mock.calls).toEqual([['/(signup)/started-for-you']]))
  })

  it.each([['accepted', () => Promise.resolve({ status: 'accepted' })], ['failed', () => Promise.reject(new Error('down'))]])('Story 13.9 — the draft read %s: the step, as before', async (_n, answer) => {
    mock.draft.mockImplementation(answer)
    mock.next.mockResolvedValue({ nextStep: 'nominees' })
    app(createElement(JoiningFeeHomeCard))
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push.mock.calls).toEqual([['/(signup)/nominees']]))
  })

  it('the status read FAILED but the next step answered ⇒ card (b) still shows (it does not depend on the fee read)', async () => {
    mock.status.mockRejectedValue(new Error('down'))
    mock.next.mockResolvedValue({ nextStep: 'nominees' })
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenCalledWith('/(signup)/nominees'))
  })

  it('`nextStep: null` (joined) ⇒ nothing', async () => {
    mock.status.mockResolvedValue(st({ paid: true, lockInEntered: true }))
    mock.next.mockResolvedValue({ nextStep: null })
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('success'))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    await gateSettled()
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
  })

  it('DL5 — the next-step read LOADING ⇒ nothing', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockImplementation(() => never<Next>())
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('pending')
    await gateSettled()
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
  })

  it('DL5 — the next-step read FAILED ⇒ nothing (also when an earlier read had answered a step)', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockRejectedValue(new Error('down'))
    const { unmount } = app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'joining-next-step'])?.status).toBe('error'))
    await gateSettled()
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

  it('R1 — Home stays mounted below the wizard: completing identity then returning refreshes before offering workplace', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockResolvedValueOnce({ nextStep: 'assisted' })
    app(createElement(JoiningFeeHomeCard))
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenLastCalledWith('/(signup)/assisted'))
    act(() => mock.blur())
    // A real intermediate save changes the server answer without calling the final-joining invalidation.
    let answer!: (value: Next) => void
    mock.next.mockImplementation(() => new Promise<Next>((resolve) => { answer = resolve }))
    act(() => mock.focus())
    await waitFor(() => expect(screen.queryByTestId('finish_joining-card')).toBeNull())
    await act(async () => { answer({ nextStep: 'workplace' }) })
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenLastCalledWith('/(signup)/workplace'))
  })

  it('R1 — a fresh persisted assisted answer is re-read on cold start and cannot be pressed before workplace answers', async () => {
    client.setQueryData(joiningNextStepKey, { nextStep: 'assisted' })
    const persisted = dehydrate(client)
    client.clear()
    hydrate(client, persisted)
    expect(client.getQueryData(joiningNextStepKey)).toEqual({ nextStep: 'assisted' })
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    let answer!: (value: Next) => void
    mock.next.mockImplementation(() => new Promise<Next>((resolve) => { answer = resolve }))
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(mock.next).toHaveBeenCalled())
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    await act(async () => { answer({ nextStep: 'workplace' }) })
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenLastCalledWith('/(signup)/workplace'))
  })

  it('R1 — foreground refreshes a focused Home, but not Home blurred beneath the wizard; the listener is removed on unmount', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockResolvedValue({ nextStep: 'nominees' })
    const { unmount } = app(createElement(JoiningFeeHomeCard))
    await screen.findByTestId('finish_joining-card')
    expect(mock.next).toHaveBeenCalledTimes(1)
    act(() => mock.blur())
    act(() => { for (const listener of mock.foreground) listener('active') })
    expect(mock.next).toHaveBeenCalledTimes(1)
    mock.next.mockResolvedValue({ nextStep: 'medical' })
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryData(joiningNextStepKey)).toEqual({ nextStep: 'medical' }))
    mock.next.mockResolvedValue({ nextStep: 'payment' })
    act(() => { for (const listener of mock.foreground) listener('active') })
    await waitFor(() => expect(client.getQueryData(joiningNextStepKey)).toEqual({ nextStep: 'payment' }))
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenLastCalledWith('/(signup)/payment'))
    unmount()
    expect(mock.foreground.size).toBe(0)
  })

  it('R1 — returning Home supersedes an in-flight read from before the intermediate save; a late old answer is ignored', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockResolvedValueOnce({ nextStep: 'assisted' })
    app(createElement(JoiningFeeHomeCard))
    await screen.findByTestId('finish_joining-card')
    let oldAnswer!: (value: Next) => void
    mock.next.mockImplementationOnce(() => new Promise<Next>((resolve) => { oldAnswer = resolve }))
    act(() => { for (const listener of mock.foreground) listener('active') })
    await waitFor(() => expect(mock.next).toHaveBeenCalledTimes(2))
    act(() => mock.blur())
    mock.next.mockResolvedValue({ nextStep: 'workplace' })
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryData(joiningNextStepKey)).toEqual({ nextStep: 'workplace' }))
    await act(async () => { oldAnswer({ nextStep: 'assisted' }) })
    expect(client.getQueryData(joiningNextStepKey)).toEqual({ nextStep: 'workplace' })
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenLastCalledWith('/(signup)/workplace'))
  })

  it('R1 — returning Home offline hides a previously fetched step while the new read is paused', async () => {
    mock.status.mockResolvedValue(st({ lockInEntered: false }))
    mock.next.mockResolvedValue({ nextStep: 'assisted' })
    app(createElement(JoiningFeeHomeCard))
    await screen.findByTestId('finish_joining-card')
    act(() => mock.blur())
    onlineManager.setOnline(false)
    mock.next.mockResolvedValue({ nextStep: 'workplace' })
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryState(joiningNextStepKey)?.fetchStatus).toBe('paused'))
    expect(screen.queryByTestId('finish_joining-card')).toBeNull()
    act(() => onlineManager.setOnline(true))
    await waitFor(() => expect(client.getQueryData(joiningNextStepKey)).toEqual({ nextStep: 'workplace' }))
    fireEvent.click(await screen.findByTestId('finish_joining-card-cta'))
    await vi.waitFor(() => expect(mock.push).toHaveBeenLastCalledWith('/(signup)/workplace'))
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

  // Story 3.14 (`-582` item 9; 3.17 W8 — an EXPECTED edit of 3.17's I1 leg): ⛔ explanation line until the read says which member
  // this is. The rest of the widget (title, countdown, the date) shows as before — the control.
  it('while the status is LOADING, and once it has FAILED ⇒ ⛔ explanation line (neither), the widget itself still shown', async () => {
    mock.lockIn.mockResolvedValue(LOCKED)
    mock.status.mockImplementationOnce(() => never<Status>())
    const { unmount } = app(createElement(LockInClockWidget))
    expect(await screen.findByText(tr('lock_in.title'))).toBeInTheDocument()
    expect(screen.queryByText(tr('lock_in.rationale'))).toBeNull()
    expect(screen.queryByText(tr('lock_in.rationale_unpaid'))).toBeNull()
    unmount()
    client.clear()
    mock.status.mockRejectedValue(new Error('down'))
    app(createElement(LockInClockWidget))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    expect(screen.getByText(tr('lock_in.title'))).toBeInTheDocument()
    expect(screen.queryByText(tr('lock_in.rationale'))).toBeNull()
    expect(screen.queryByText(tr('lock_in.rationale_unpaid'))).toBeNull()
  })

  it('Story 3.14 (`-584` Q2 (a)) — the ruled words through the real `t()`: "Lock-in ends on" and the colleagues’-support sentence (en + hi)', async () => {
    expect(tr('lock_in.unlock_date_label')).toBe('Lock-in ends on')
    expect(tr('lock_in.rationale')).toBe(
      "Your one-time membership fee is held during the lock-in period. This keeps the pool fair for every member. Once the lock-in has ended and the Trust has confirmed who you are, your family can receive your colleagues' support.",
    )
    mock.locale = 'hi'
    expect(tr('lock_in.unlock_date_label')).toBe('लॉक-इन अवधि समाप्त होने की तिथि')
    expect(tr('lock_in.rationale')).toContain('लॉक-इन अवधि समाप्त होने और ट्रस्ट द्वारा आपकी पहचान की पुष्टि हो जाने के बाद, आपके परिवार को साथियों का सहयोग मिल सकेगा।')
    mock.lockIn.mockResolvedValue(LOCKED)
    mock.status.mockResolvedValue(st({ paid: true }))
    app(createElement(LockInClockWidget))
    expect(await screen.findByText(new RegExp('^लॉक-इन अवधि समाप्त होने की तिथि '))).toBeInTheDocument()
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

describe('Story 3.19a AC3 — the joining-fee screen for a member who HAS paid (DL2 A)', () => {
  const INTENT = { upiUrl: 'upi://pay', tr: 'tr-1', amountInr: 110, vpa: 'twt@upi' }
  const ready = async () => screen.findByLabelText(tr('payment.utr_label'))

  // (Story 3.17a's rows — the fee REQUIRED — are in `fee-due-card.test.ts`.)
  it('`joiningFeeIntroKey` — paid ⇒ the ruled body; unpaid, the fee optional ⇒ `fee_later.card_body`; unknown / failed ⇒ ⛔ intro', () => {
    expect(joiningFeeIntroKey({ paid: true, feeOptional: true }, undefined)).toBe('fee_request.card_body')
    expect(joiningFeeIntroKey({ paid: false, feeOptional: true }, undefined)).toBe('fee_later.card_body')
    expect(joiningFeeIntroKey(undefined, undefined)).toBeNull()
  })

  it.each(['en', 'hi'] as const)('(a) `paid: true` ⇒ the ruled body as the intro (%s)', async (locale) => {
    mock.locale = locale
    mock.status.mockResolvedValue(st({ paid: true }))
    mock.intent.mockResolvedValue(INTENT)
    app(createElement(JoiningFeeScreen))
    await ready()
    expect(await screen.findByText(tr('fee_request.card_body'))).toBeInTheDocument()
    expect(screen.queryByText(tr('fee_later.card_body'))).toBeNull()
  })

  it('(a) `paid: false` ⇒ `fee_later.card_body`, unchanged', async () => {
    mock.status.mockResolvedValue(st({ paid: false }))
    mock.intent.mockResolvedValue(INTENT)
    app(createElement(JoiningFeeScreen))
    await ready()
    expect(await screen.findByText(tr('fee_later.card_body'))).toBeInTheDocument()
    expect(screen.queryByText(tr('fee_request.card_body'))).toBeNull()
  })

  it('(a) the status LOADING, or FAILED ⇒ ⛔ intro (R10)', async () => {
    mock.intent.mockResolvedValue(INTENT)
    mock.status.mockImplementationOnce(() => never<Status>())
    const a = app(createElement(JoiningFeeScreen))
    await ready()
    expect(screen.queryByText(tr('fee_request.card_body'))).toBeNull()
    expect(screen.queryByText(tr('fee_later.card_body'))).toBeNull()
    a.unmount()
    client.clear()
    mock.status.mockRejectedValue(new Error('down'))
    app(createElement(JoiningFeeScreen))
    await ready()
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('error'))
    expect(screen.queryByText(tr('fee_request.card_body'))).toBeNull()
    expect(screen.queryByText(tr('fee_later.card_body'))).toBeNull()
  })

  it('(a) a STALE persisted `paid` is ⛔ used: the intro waits for the fetch after mount', async () => {
    client.setQueryData(['member', 'vyawastha-shulk-status'], st({ paid: false }))
    mock.status.mockImplementation(() => never<Status>())
    mock.intent.mockResolvedValue(INTENT)
    app(createElement(JoiningFeeScreen))
    await ready()
    expect(screen.queryByText(tr('fee_later.card_body'))).toBeNull()
    expect(screen.queryByText(tr('fee_request.card_body'))).toBeNull()
  })

  for (const paid of [true, false]) {
    it.each(['en', 'hi'] as const)(`(b) the Confirm hint is this screen's own, ⛔ "signup" — paid ${paid} (%s)`, async (locale) => {
      mock.locale = locale
      mock.status.mockResolvedValue(st({ paid }))
      mock.intent.mockResolvedValue(INTENT)
      app(createElement(JoiningFeeScreen))
      await ready()
      const hint = screen.getByLabelText(tr('payment.confirm_cta')).getAttribute('data-hint')
      expect(hint).toBe(tr('joining_fee.confirm_hint'))
      expect(hint).not.toBe('joining_fee.confirm_hint')
      expect(hint).not.toMatch(locale === 'en' ? /signup/i : /साइनअप/)
      // Bite control: the signup wizard's hint (kept there) DOES say it.
      expect(tr('payment.confirm_hint')).toMatch(locale === 'en' ? /signup/i : /साइनअप/)
    })
  }

  it('(c) ⭐ paying from the request card: the renewal status is invalidated and the card is GONE on Home, ⛔ a restart', async () => {
    let paid = false
    mock.status.mockImplementation(async () => st({ paid: true }))
    mock.renewal.mockImplementation(async () => ({
      paid_through: paid ? '2027-12-31T00:00:00.000Z' : '2026-01-10T00:00:00.000Z',
      days_until_lapse: paid ? 400 : 0,
      in_renewal_grace: false,
      grace_remaining_days: null,
    }))
    mock.intent.mockResolvedValue(INTENT)
    mock.confirm.mockImplementation(async () => {
      paid = true
      return { receipt: {}, lockInEntered: true, lockInDaysAtJoin: 30, outstanding: [] }
    })
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    app(createElement(RenewalStatusWidget), createElement(JoiningFeeScreen))
    expect(await screen.findByTestId('fee_request-card')).toBeInTheDocument()
    fireEvent.change(await ready(), { target: { value: '123456789012' } })
    fireEvent.click(screen.getByLabelText(tr('payment.confirm_cta')))
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(tabs)'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: renewalStatusKey })
    await waitFor(() => expect(screen.queryByTestId('fee_request-card')).toBeNull())
    expect(client.getQueryData(renewalStatusKey)).toMatchObject({ days_until_lapse: 400 })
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

describe('Story 3.19b (AC4, AC6) — card (a) hidden while a death report stands; card (b) unchanged', () => {
  const STATUS = { paid: false, lockInEntered: true }
  // The pure deciders (no test called them before 3.19b): every other input set to show the card. ⭐ Story 3.17a split the decision — card
  // (a) is `feeLaterFor` (shared with `fee_due`), then `joiningFeeCardFor` picks between (a) and (b).
  it.each([
    // [status, nextStep, feeCardsShown, want]
    [STATUS, null, true, 'fee_later'],
    [STATUS, null, false, null], // ⭐ a death report stands ⇒ card (a) hidden
    [{ paid: true, lockInEntered: true }, null, true, null],
    [{ paid: false, lockInEntered: false }, null, true, null],
    [undefined, null, true, null],
    [{ paid: false, lockInEntered: false }, 'medical', true, 'finish_joining'],
    [{ paid: false, lockInEntered: false }, 'medical', false, 'finish_joining'], // card (b) ⛔ a fee card — unchanged
    [STATUS, 'payment', false, 'finish_joining'], // the gate's `false` falls through to (b) (synthetic — the claim door refuses pending-*)
    [STATUS, undefined, false, null],
  ] as const)('the fee optional: status %j, next step %j, the gate %s → %s', (status, nextStep, shown, want) => {
    const feeLater = feeLaterFor(status === undefined ? undefined : { ...status, feeOptional: true }, undefined, shown)
    expect(joiningFeeCardFor(feeLater, nextStep)).toBe(want)
  })

  const KEY = () => feeCardsKey(mock.session.pariwarId, mock.session.memberId)

  it('fresh success `false` ⇒ card (a) HIDDEN (the fee status itself would show it)', async () => {
    mock.status.mockResolvedValue(st(STATUS))
    mock.homeCards.mockResolvedValue({ feeCards: false })
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    await waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('success'))
    expect(client.getQueryData(KEY())).toEqual({ feeCards: false })
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
  })

  it('fresh success `false` ⇒ card (b) "Finish joining" STILL shows', async () => {
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: false }))
    mock.next.mockResolvedValue({ nextStep: 'medical' })
    mock.homeCards.mockResolvedValue({ feeCards: false })
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    await waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('success'))
    expect(screen.getByTestId('finish_joining-card')).toBeInTheDocument()
  })

  it('the gate LOADING (first read) ⇒ card (a) hidden; card (b) shows', async () => {
    mock.homeCards.mockImplementation(() => never<HomeCards>())
    mock.status.mockResolvedValue(st(STATUS))
    const a = app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(client.getQueryState(KEY())?.status).toBe('pending')
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
    a.unmount()
    client.clear()
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: false }))
    mock.next.mockResolvedValue({ nextStep: 'kyc' })
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
    expect(client.getQueryState(KEY())?.status).toBe('pending')
  })

  it('the gate FAILED (a 4xx — ⛔ retried) ⇒ card (a) hidden; card (b) shows', async () => {
    mock.homeCards.mockRejectedValue(new ApiError(401, 'auth.session_required', 'x'))
    mock.status.mockResolvedValue(st(STATUS))
    const a = app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('error'))
    await waitFor(() => expect(client.getQueryState(['member', 'vyawastha-shulk-status'])?.status).toBe('success'))
    expect(mock.homeCards).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
    a.unmount()
    client.clear()
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: false }))
    mock.next.mockResolvedValue({ nextStep: 'kyc' })
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('finish_joining-card')).toBeInTheDocument()
  })

  it('success `true`, then a FAILED re-read (focus) ⇒ card (a) hidden (the old `true` is still in the cache)', async () => {
    mock.status.mockResolvedValue(st(STATUS))
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('fee_later-card')).toBeInTheDocument()
    mock.homeCards.mockRejectedValue(new Error('down'))
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryState(KEY())?.status).toBe('error'))
    expect(client.getQueryData(KEY())).toEqual({ feeCards: true }) // TanStack kept the stale data …
    expect(screen.queryByTestId('fee_later-card')).toBeNull() // … and the card is hidden anyway
  })

  it('success `false`, then a success `true` on foreground (the innocent finding) ⇒ card (a) BACK', async () => {
    mock.status.mockResolvedValue(st(STATUS))
    mock.homeCards.mockResolvedValue({ feeCards: false })
    app(createElement(JoiningFeeHomeCard))
    await waitFor(() => expect(client.getQueryData(KEY())).toEqual({ feeCards: false }))
    expect(screen.queryByTestId('fee_later-card')).toBeNull()
    mock.homeCards.mockResolvedValue({ feeCards: true })
    act(() => { for (const listener of mock.foreground) listener('active') })
    expect(await screen.findByTestId('fee_later-card')).toBeInTheDocument()
  })

  it('success `true`, a re-read IN FLIGHT ⇒ card (a) keeps showing until it answers (chosen — "Show; name it"); `false` then hides it (a claim filed)', async () => {
    mock.status.mockResolvedValue(st(STATUS))
    app(createElement(JoiningFeeHomeCard))
    expect(await screen.findByTestId('fee_later-card')).toBeInTheDocument()
    let answer!: (v: HomeCards) => void
    mock.homeCards.mockImplementation(() => new Promise<HomeCards>((resolve) => { answer = resolve }))
    act(() => mock.focus())
    await waitFor(() => expect(client.getQueryState(KEY())?.fetchStatus).toBe('fetching'))
    expect(screen.getByTestId('fee_later-card')).toBeInTheDocument() // in flight: still shown
    await act(async () => { answer({ feeCards: false }) })
    await waitFor(() => expect(screen.queryByTestId('fee_later-card')).toBeNull())
    expect(client.getQueryState(KEY())?.status).toBe('success')
  })
})

// Story 13.9, code review 2026-12-29 — the card reads the draft before it opens anything, for up to 5 s.
describe('"Continue joining" answered after the person has left Home', () => {
  it.each([
    ['still on Home: the step opens', false, 1],
    ['gone elsewhere meanwhile: nothing is opened over them', true, 0],
  ])('%s', async (_t, leaves, opened) => {
    mock.status.mockResolvedValue(st({ paid: false, lockInEntered: false, outstanding: [] }))
    mock.lockIn.mockResolvedValue({ state: 'pending-fee', lockIn: null })
    mock.next.mockResolvedValue({ nextStep: 'nominees' })
    let answer!: (d: { status: 'none' }) => void
    app(createElement(JoiningFeeHomeCard))
    const cta = await screen.findByTestId('finish_joining-card-cta')
    mock.draft.mockReturnValue(new Promise((r) => (answer = r)))
    fireEvent.click(cta)
    await waitFor(() => expect(mock.draft).toHaveBeenCalled())
    if (leaves) for (const e of mock.effects) e.blur()
    answer({ status: 'none' })
    await new Promise((r) => setTimeout(r, 25))
    expect(mock.push).toHaveBeenCalledTimes(opened)
  })
})
