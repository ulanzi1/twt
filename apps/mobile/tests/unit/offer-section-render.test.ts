// @vitest-environment jsdom
// Story 12.4 (Task 3.7; AC5, AC6, AC7; Decision `2026-12-02-542` QE3, QE4, QE5; I1, I3) — the offers section's GATE, executed against a
// REAL QueryClient, the REAL shelf and the REAL `(offers)` layout. Stubbed: the gate's transport (`memberAuth.memberHomeSections`, its
// body parsed with the REAL `.strict()` contract), EVERY `offersApi` method, the session, the router (its `dismissTo` / `replace` spies),
// react-native (AppState), tamagui, the read timeout (a switch makes it reject with `KnownPeopleReadTimeout`).
//   · AC5 — a definite no, and every kind of "no answer" (loading, a 500, a timeout, a body the contract refuses), leaves the section
//     EMPTY, mounts no shelf and calls NO offer method, also after a focus and a foreground; over the WHOLE home screen no marketplace
//     words and no partner name; no offers query or mutation in the cache; a `true` mounts the shelf and its read comes AFTER the gate's;
//   · AC6 — the flip: present → foreground → `false` removes the cards in that tick, clears the cache, and the shelf is asked nothing
//     more; present → failed re-read → `false` clears on the `false`; absent → `true` reads the shelf EXACTLY once; on foreground the gate
//     is read before the shelf; a blip does not count a card twice; while present a 5xx re-read is NOT retried and the section goes;
//   · AC7 — the `(offers)` layout: `null` + `dismissTo('/(tabs)')` on a definite no (and the cache cleared); `null` and no navigation while
//     never answered; `null` + leave on an error with no earlier `true`; the Stack and its three titles on `true`; a failed re-read after
//     `true` KEEPS the Stack and a pending interest; each of the three screens, deep-linked under a `false`, calls no offer method;
//     the leave waits while the group is not the focused route (P2) and is re-armed when the gate stops saying leave (P2).
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { MemberHomeSectionsResponse } from '@twt/contracts'
import { t as realT } from '@twt/i18n'

const mock = vi.hoisted(() => ({
  locale: 'hi' as 'en' | 'hi',
  gate: vi.fn(),
  timeout: false,
  timeoutCalls: 0,
  focused: true,
  shelf: vi.fn(),
  interestForm: vi.fn(),
  showInterest: vi.fn(),
  partnerPage: vi.fn(),
  counts: vi.fn(),
  interests: vi.fn(),
  withdraw: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  dismissTo: vi.fn(),
  back: vi.fn(),
  clear: vi.fn(),
  params: {} as Record<string, string>,
  order: [] as string[],
  appStateListeners: new Set<(s: string) => void>(),
  focus: new Set<() => void>(),
  session: { pariwarId: 'p-1', memberId: 'm-1' } as { pariwarId: string; memberId: string } | null,
  child: null as unknown,
}))

vi.mock('../../lib/member-api', async () => {
  const { MemberHomeSectionsResponse: schema } = await import('@twt/contracts')
  return {
    memberAuth: {
      memberHomeSections: async (signal?: AbortSignal) => {
        const body = await mock.gate(signal)
        mock.order.push('gate')
        return schema.parse(body)
      },
    },
  }
})
vi.mock('../../lib/offers-api', () => ({
  offersApi: {
    shelf: (...a: unknown[]) => {
      mock.order.push('shelf')
      return mock.shelf(...a)
    },
    interestForm: (...a: unknown[]) => mock.interestForm(...a),
    showInterest: (...a: unknown[]) => mock.showInterest(...a),
    partnerPage: (...a: unknown[]) => mock.partnerPage(...a),
    counts: (...a: unknown[]) => mock.counts(...a),
    interests: (...a: unknown[]) => mock.interests(...a),
    withdraw: (...a: unknown[]) => mock.withdraw(...a),
  },
}))
// The REAL clear, observed (AC7: a failed re-read must not call it).
vi.mock('../../components/offer-shelf/offers-cache', async (orig) => {
  const real = await orig<typeof import('../../components/offer-shelf/offers-cache')>()
  return {
    ...real,
    clearOffersCache: (client: QueryClient) => {
      mock.clear()
      real.clearOffersCache(client)
    },
  }
})
vi.mock('../../lib/announce', () => ({ announce: vi.fn() }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('../../lib/idempotency-key', () => {
  let n = 0
  return { newIdempotencyKey: () => `00000000-0000-4000-8000-${String((n += 1)).padStart(12, '0')}` }
})
vi.mock('../../components/known-people/useKnownPeopleQueries', () => {
  class KnownPeopleReadTimeout extends Error {}
  return {
    KnownPeopleReadTimeout,
    // A passthrough — or, with `mock.timeout`, the timeout the real helper rejects with (G18: the template's mock never timed out). Each
    // attempt it rejects is COUNTED (`mock.timeoutCalls`): a rejected attempt never reaches `mock.gate`, so this is the only way a test sees
    // whether a timeout was retried (code review 2026-12-02, P1).
    withReadTimeout: <T,>(signal: AbortSignal | undefined, read: (s: AbortSignal) => Promise<T>) => {
      if (!mock.timeout) return read(signal ?? new AbortController().signal)
      mock.timeoutCalls += 1
      return Promise.reject(new KnownPeopleReadTimeout())
    },
  }
})
vi.mock('../../lib/partner-form-link', () => ({ openPartnerForm: vi.fn() }))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) =>
      t(key, params as never, { locale: mock.locale, namespace: opts?.namespace ?? 'common' }),
    useLocale: () => ({ locale: mock.locale }),
  }
})
vi.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ addListener: () => () => undefined }),
  // Is this route the FOCUSED one? (`mock.focused` — the `(offers)` layout leaves only while it is: code review 2026-12-02, P2.)
  useIsFocused: () => mock.focused,
}))
vi.mock('expo-router', async () => {
  const { createElement, useEffect } = await import('react')
  // A Stack that RENDERS: each `Stack.Screen` as a span carrying its title, then the deep-linked screen (`mock.child`) — so a layout that
  // returns `null` provably mounts no screen.
  const Stack = ({ children }: { children?: React.ReactNode }) =>
    createElement('div', { 'data-testid': 'offers-stack' }, children, mock.child as React.ReactNode)
  Stack.Screen = ({ name, options }: { name: string; options?: { title?: string } }) =>
    createElement('span', { 'data-testid': `screen-${name}`, 'data-title': options?.title ?? '' })
  return {
    useFocusEffect: (cb: () => void) => {
      useEffect(() => {
        mock.focus.add(cb)
        cb()
        return () => void mock.focus.delete(cb)
      }, [cb])
    },
    useRouter: () => ({ push: mock.push, replace: mock.replace, dismissTo: mock.dismissTo, back: mock.back }),
    useLocalSearchParams: () => mock.params,
    Stack,
  }
})
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
    AppState: {
      currentState: 'active',
      addEventListener: (_e: string, fn: (s: string) => void) => {
        mock.appStateListeners.add(fn)
        return { remove: () => void mock.appStateListeners.delete(fn) }
      },
    },
    Platform: { OS: 'android' },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  const box = ({ children, testID }: { children?: React.ReactNode; testID?: string }) => createElement('div', { 'data-testid': testID }, children)
  return {
    YStack: box,
    XStack: box,
    Text: (p: { children?: React.ReactNode; testID?: string }) => createElement('p', { 'data-testid': p.testID }, p.children),
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string }) =>
      createElement('button', { onClick: p.onPress, disabled: p.disabled, 'data-testid': p.testID }, p.children),
  }
})
// The home screen's OTHER widgets — each one renders nothing (AC5 judges the whole screen for the offers section alone).
vi.mock('../../components/active-contribution/ActiveContributionCard', () => ({ ActiveContributionCard: () => null }))
vi.mock('../../components/contributor-list/ViewContributorsEntry', () => ({ ViewContributorsEntry: () => null }))
vi.mock('../../components/sahyog-vivran/SahyogVivranEntry', () => ({ SahyogVivranEntry: () => null }))
vi.mock('../../components/claim/ClaimProxyFlowEntry', () => ({ ClaimProxyFlowEntry: () => null }))
vi.mock('../../components/memorial-authorship/MemorialEntry', () => ({ MemorialEntry: () => null }))
vi.mock('../../components/claim/ClaimPointOfContactEntry', () => ({ ClaimPointOfContactEntry: () => null }))
vi.mock('../../components/data-export/DataExportEntry', () => ({ DataExportEntry: () => null }))
vi.mock('../../components/life-events/LifeEventsEntry', () => ({ LifeEventsEntry: () => null }))
vi.mock('../../components/notifications/NotificationSettingsEntry', () => ({
  NotificationSettingsEntry: () => null,
  TelegramNotificationSettingsEntry: () => null,
}))
vi.mock('../../components/notifications/AppNotificationsEntry', () => ({ AppNotificationsEntry: () => null }))
vi.mock('../../components/settings/LanguageSettingsEntry', () => ({ LanguageSettingsEntry: () => null }))
vi.mock('../../components/settings/TermsEntry', () => ({ TermsEntry: () => null }))
vi.mock('../../components/settings/PrivacyPolicyLink', () => ({ PrivacyPolicyLink: () => null }))
vi.mock('../../components/member-status/MembershipStatusEntry', () => ({ MembershipStatusEntry: () => null }))
vi.mock('../../components/pool-onboarding/PoolOnboardingSettingsEntry', () => ({ PoolOnboardingSettingsEntry: () => null }))
vi.mock('../../components/lock-in/LockInClockWidget', () => ({ LockInClockWidget: () => null }))
vi.mock('../../components/fee/JoiningFeeHomeCard', () => ({ JoiningFeeHomeCard: () => null }))
vi.mock('../../components/renewal/RenewalStatusWidget', () => ({ RenewalStatusWidget: () => null }))
vi.mock('../../components/withdrawal/WithdrawalEntry', () => ({ WithdrawalEntry: () => null }))
vi.mock('../../components/yogdaan-bahi/YogdaanBahiEntry', () => ({ YogdaanBahiEntry: () => null }))
vi.mock('../../components/peer-request/PeerRequestEntry', () => ({ PeerRequestEntry: () => null }))
vi.mock('../../components/known-people/KnownPeopleRequestEntry', () => ({ KnownPeopleRequestEntry: () => null }))
vi.mock('../../components/nominee-links/NomineeLinkRequestEntry', () => ({ NomineeLinkRequestEntry: () => null }))
vi.mock('../../components/home/HomePromptCards', () => ({ HomePromptCards: () => null }))
vi.mock('../../components/invite/InviteTeachersEntry', () => ({ InviteTeachersEntry: () => null }))
vi.mock('../../components/home/AnnouncementChannelsCard', () => ({ AnnouncementChannelsCard: () => null }))
vi.mock('../../components/identity-check/IdentityCheckNoticeCard', () => ({ IdentityCheckNoticeCard: () => null }))
vi.mock('../../components/notifications/AnnouncementChannelsEntry', () => ({ AnnouncementChannelsEntry: () => null }))

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import HomeTab from '../../app/(tabs)/index'
import OffersLayout from '../../app/(offers)/_layout'
import OfferInterestScreen from '../../app/(offers)/offer/[moduleId]/interest'
import OfferPartnerPageScreen from '../../app/(offers)/offer/[moduleId]/partner-page'
import OfferInterestsScreen from '../../app/(offers)/offer-interests'
import { OfferSection } from '../../components/offer-shelf/OfferSection'
import { OFFERS_MUTATION_OPTIONS } from '../../components/offer-shelf/offers-cache'

const tm = (key: string, params?: Record<string, unknown>) => realT(key, params as never, { locale: mock.locale, namespace: 'marketplace' })
const PF = '11111111-1111-4111-8111-111111111111'
const TS = '22222222-2222-4222-8222-222222222222'
const PARTNER_EN = 'Zenith Partner Bank'
const PARTNER_HI = 'ज़ेनिथ साझेदार बैंक'
const item = (id: string, route: 'trust_sends' | 'partner_form') => ({
  module_id: id,
  lead_route: route,
  partner_name_en: PARTNER_EN,
  partner_name_hi: PARTNER_HI,
  name_en: `Offer ${id.slice(0, 2)}`,
  name_hi: `ऑफ़र ${id.slice(0, 2)}`,
  description_en: 'About',
  description_hi: 'विवरण',
  interest: null,
})
const shelfPage = (items: ReturnType<typeof item>[], hasInterests = false) => ({ items, next_cursor: null, has_interests: hasInterests })
const never = <T,>() => new Promise<T>(() => undefined)
const deferred = <T,>() => {
  let resolve: (v: T) => void = () => undefined
  let reject: (e: unknown) => void = () => undefined
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
const appState = (next: string) => act(() => void [...mock.appStateListeners].forEach((fn) => fn(next)))
const focusScreen = () => act(() => void [...mock.focus].forEach((fn) => fn()))
/** Let the answer LAND: TanStack notifies its observers on a macrotask (`setTimeout(0)`), so a microtask-only `act` sees nothing. */
const flush = () =>
  act(async () => {
    for (let i = 0; i < 4; i += 1) await new Promise((r) => setTimeout(r, 0))
  })
/** An interest submit whose outcome is still UNKNOWN: a PENDING offers mutation (an idle one would be gc-removed on its own — gcTime 0). */
const pendingInterest = () => {
  const m = client.getMutationCache().build(client, { ...OFFERS_MUTATION_OPTIONS, mutationFn: () => never() })
  void m.execute(undefined).catch(() => undefined)
  return m
}
const OFFER_METHODS = () => [mock.shelf, mock.interestForm, mock.showInterest, mock.partnerPage, mock.counts, mock.interests, mock.withdraw]
const offerCalls = () => OFFER_METHODS().reduce((n, f) => n + f.mock.calls.length, 0)
const offersQueries = () => client.getQueryCache().findAll({ queryKey: ['offers'] })
const offersMutations = () => client.getMutationCache().getAll().filter((m) => m.options.mutationKey?.[0] === 'offers')

let client: QueryClient
const app = (el: React.ReactElement) => render(createElement(QueryClientProvider, { client }, el))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
  mock.locale = 'hi'
  mock.timeout = false
  mock.timeoutCalls = 0
  mock.focused = true
  mock.params = {}
  mock.order = []
  mock.appStateListeners.clear()
  mock.focus.clear()
  mock.session = { pariwarId: 'p-1', memberId: 'm-1' }
  mock.child = null
  for (const f of [mock.gate, ...OFFER_METHODS(), mock.push, mock.replace, mock.dismissTo, mock.back, mock.clear]) f.mockReset()
  mock.counts.mockResolvedValue(undefined)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

// ── AC5 — structural absence ───────────────────────────────────────────────────────────────────────────────────────────────────────

describe('AC5 — the section is structurally absent on anything but a fresh true (QE3, QE4, I1, I3)', () => {
  /** Render the section, let the gate settle, then a focus and a foreground; assert nothing offer-related exists or was asked. */
  async function assertAbsent(): Promise<void> {
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    const r = app(createElement(OfferSection))
    await flush()
    await focusScreen()
    await appState('active')
    await flush()
    expect(r.container).toBeEmptyDOMElement()
    expect(screen.queryByTestId('offer-shelf')).toBeNull()
    expect(offerCalls()).toBe(0)
    expect(offersQueries()).toHaveLength(0)
    expect(offersMutations()).toHaveLength(0)
  }

  it('a definite no ({ offers: false }) — empty, no shelf, zero offer calls after a focus and a foreground', async () => {
    mock.gate.mockResolvedValue({ offers: false })
    await assertAbsent()
    expect(mock.gate).toHaveBeenCalled()
  })

  it('loading — the gate NEVER answers (TR6: a never-resolving promise, ⛔ an instant mock)', async () => {
    mock.gate.mockImplementation(() => never())
    await assertAbsent()
  })

  it('a 500 (no answer) — and its one retry while nothing is shown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mock.gate.mockRejectedValue(new ApiError(500, 'member_home.sections_internal', 'x'))
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    const r = app(createElement(OfferSection))
    await flush()
    await act(async () => void vi.advanceTimersByTime(5_000))
    await flush()
    expect(mock.gate).toHaveBeenCalledTimes(2) // one retry while nothing is shown
    expect(r.container).toBeEmptyDOMElement()
    expect(offerCalls()).toBe(0)
  })

  it('a timeout (KnownPeopleReadTimeout) — no answer: empty, no shelf, zero offer calls after a focus and a foreground', async () => {
    mock.timeout = true
    mock.gate.mockResolvedValue({ offers: true })
    await assertAbsent()
  })

  it('a timeout is NOT retried — exactly ONE attempt, even after the retry delay has passed (QE4); a 5xx is retried once (the leg above)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mock.timeout = true
    mock.gate.mockResolvedValue({ offers: true })
    const r = app(createElement(OfferSection))
    await flush()
    await act(async () => void vi.advanceTimersByTime(5_000)) // past TanStack's 1 s retry delay, with room
    await flush()
    expect(mock.timeoutCalls).toBe(1)
    expect(r.container).toBeEmptyDOMElement()
    expect(offerCalls()).toBe(0)
  })

  it('a body the .strict() contract refuses ({ offers: true, reason }) — no answer (an installed app never mounts on an unknown key)', async () => {
    mock.gate.mockResolvedValue({ offers: true, reason: 'x' })
    expect(MemberHomeSectionsResponse.safeParse({ offers: true, reason: 'x' }).success).toBe(false)
    await assertAbsent()
  })

  it.each(['hi', 'en'] as const)('over the WHOLE home screen (%s): no marketplace catalog text and no partner name — with a positive control', async (locale) => {
    mock.locale = locale
    const catalog = JSON.parse(readFileSync(join(__dirname, '../../../../packages/i18n/locales', locale, 'marketplace.json'), 'utf8')) as Record<string, string>
    const keys = Object.keys(catalog).filter((k) => !k.startsWith('$comment'))
    expect(keys.length).toBeGreaterThan(10)
    const texts = keys.map((k) => tm(k, { partner: PARTNER_HI, date: '03-11-2026' }))
    // The control: with a `true` the same screen DOES carry marketplace words and the partner's name (the scan is not vacuous).
    mock.gate.mockResolvedValue({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')], true))
    const on = app(createElement(HomeTab))
    await screen.findByTestId('offer-shelf')
    expect(texts.some((tx) => document.body.textContent!.includes(tx))).toBe(true)
    expect(document.body.textContent).toMatch(new RegExp(`${PARTNER_HI}|${PARTNER_EN}`))
    on.unmount()
    client.clear()
    mock.shelf.mockClear()
    // The member the Trust shows no offers to.
    mock.gate.mockResolvedValue({ offers: false })
    app(createElement(HomeTab))
    await flush()
    await appState('active')
    await flush()
    const body = document.body.textContent ?? ''
    for (const tx of texts) expect(body.includes(tx), tx).toBe(false)
    expect(body).not.toContain(PARTNER_HI)
    expect(body).not.toContain(PARTNER_EN)
    expect(mock.shelf).not.toHaveBeenCalled()
  })

  it('a true mounts the shelf — and the shelf is read only AFTER the gate answered (order)', async () => {
    mock.gate.mockResolvedValue({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(createElement(OfferSection))
    expect(await screen.findByTestId(`offer-card-${PF}`)).toBeInTheDocument()
    expect(mock.order.slice(0, 2)).toEqual(['gate', 'shelf'])
    expect(mock.shelf).toHaveBeenCalledTimes(1)
  })
})

// ── AC6 — the flip ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('AC6 — the flip (QE3 items 2, 3, 5; QE4)', () => {
  it('present → foreground → false: the cards go IN THAT TICK, the offers cache is empty, the shelf is asked nothing more', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(createElement(OfferSection))
    expect(await screen.findByTestId(`offer-card-${PF}`)).toBeInTheDocument()
    expect(offersQueries().length).toBeGreaterThan(0)
    const before = mock.shelf.mock.calls.length
    pendingInterest()
    mock.gate.mockResolvedValueOnce({ offers: false })
    await appState('active')
    await flush()
    // ⛔ waitFor: one landing of the answer. The cards are gone AND the EXPLICIT clear ran — a PENDING mutation is never gc-removed, so
    // its absence proves `clearOffersCache`, ⛔ gcTime 0 (TR1).
    expect(screen.queryByTestId(`offer-card-${PF}`)).toBeNull()
    expect(mock.clear).toHaveBeenCalled()
    expect(offersQueries()).toHaveLength(0)
    expect(offersMutations()).toHaveLength(0)
    await appState('active')
    await flush()
    expect(mock.shelf.mock.calls.length).toBe(before)
  })

  it('present → a FAILED re-read (no answer) → false: nothing cleared on the failure (a pending interest survives), cleared on the false', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    const r = app(createElement(OfferSection))
    await screen.findByTestId(`offer-card-${PF}`)
    pendingInterest() // an interest whose outcome is still unknown
    mock.gate.mockRejectedValueOnce(new ApiError(503, 'x', 'x'))
    await appState('active')
    await flush()
    expect(r.container).toBeEmptyDOMElement() // the section goes on the FIRST failure
    expect(mock.clear).not.toHaveBeenCalled()
    expect(offersMutations()).toHaveLength(1)
    mock.gate.mockResolvedValueOnce({ offers: false })
    await appState('active')
    await flush()
    expect(mock.clear).toHaveBeenCalledTimes(1) // keyed on every definite no — ⛔ on a present → absent transition only
    expect(offersMutations()).toHaveLength(0)
    expect(offersQueries()).toHaveLength(0)
  })

  it('every definite no clears again (an idempotent clear keyed on each answer)', async () => {
    mock.gate.mockResolvedValue({ offers: false })
    app(createElement(OfferSection))
    await flush()
    const first = mock.clear.mock.calls.length
    expect(first).toBeGreaterThan(0)
    await appState('active')
    await flush()
    expect(mock.clear.mock.calls.length).toBeGreaterThan(first)
  })

  it('absent → true: the shelf mounts and reads EXACTLY once (the mount read; the gate value current at mount is skipped — TR15)', async () => {
    mock.gate.mockResolvedValueOnce({ offers: false })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(createElement(OfferSection))
    await flush()
    expect(mock.shelf).not.toHaveBeenCalled()
    mock.gate.mockResolvedValueOnce({ offers: true })
    await appState('active')
    expect(await screen.findByTestId(`offer-card-${PF}`)).toBeInTheDocument()
    await flush()
    expect(mock.shelf).toHaveBeenCalledTimes(1)
  })

  it('on foreground the GATE is read first, then the shelf (a fresh true); ⛔ a shelf read while the gate is still answering', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(createElement(OfferSection))
    await screen.findByTestId(`offer-card-${PF}`)
    mock.order = []
    const held = deferred<{ offers: boolean }>()
    mock.gate.mockReturnValueOnce(held.promise)
    await appState('active')
    await flush()
    expect(mock.order).toEqual([]) // the gate's read is running; the shelf is ⛔ read meanwhile
    await act(async () => held.resolve({ offers: true }))
    await waitFor(() => expect(mock.order).toEqual(['gate', 'shelf']))
  })

  it('present → no answer → present: card_shown is NOT sent again for a card already counted (the set lives in OfferSection)', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(createElement(OfferSection))
    await screen.findByTestId(`offer-card-${PF}`)
    await waitFor(() => expect(mock.counts).toHaveBeenCalledTimes(1))
    mock.gate.mockRejectedValueOnce(new ApiError(503, 'x', 'x'))
    await appState('active')
    await flush()
    expect(screen.queryByTestId('offer-shelf')).toBeNull()
    mock.gate.mockResolvedValueOnce({ offers: true })
    await appState('active')
    expect(await screen.findByTestId(`offer-card-${PF}`)).toBeInTheDocument() // the shelf REMOUNTED
    await flush()
    expect(mock.counts).toHaveBeenCalledTimes(1)
  })

  it('a definite no resets the counted set: false → true shows the card again and counts it again (a new load)', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    app(createElement(OfferSection))
    await waitFor(() => expect(mock.counts).toHaveBeenCalledTimes(1))
    mock.gate.mockResolvedValueOnce({ offers: false })
    await appState('active')
    await flush()
    mock.gate.mockResolvedValueOnce({ offers: true })
    await appState('active')
    await screen.findByTestId(`offer-card-${PF}`)
    await waitFor(() => expect(mock.counts).toHaveBeenCalledTimes(2))
  })

  it('while present, a 5xx re-read is NOT retried (one call) and the section goes on the first failure', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mock.gate.mockResolvedValueOnce({ offers: true })
    mock.shelf.mockResolvedValue(shelfPage([item(PF, 'partner_form')]))
    const r = app(createElement(OfferSection))
    await screen.findByTestId(`offer-card-${PF}`)
    const before = mock.gate.mock.calls.length
    mock.gate.mockRejectedValue(new ApiError(500, 'x', 'x'))
    await appState('active')
    await flush()
    expect(r.container).toBeEmptyDOMElement()
    await act(async () => void vi.advanceTimersByTime(10_000))
    await flush()
    expect(mock.gate.mock.calls.length).toBe(before + 1)
  })
})

// ── AC7 — the (offers) route group ─────────────────────────────────────────────────────────────────────────────────────────────────

describe('AC7 — the (offers) layout behind the gate (QE3 item 4, QE4; TR3, TR12)', () => {
  it('a definite no → null, no Stack, the offers cache cleared, dismissTo("/(tabs)") ONCE — ⛔ replace', async () => {
    mock.gate.mockResolvedValue({ offers: false })
    const r = app(createElement(OffersLayout))
    await flush()
    await appState('active')
    await flush()
    expect(r.container).toBeEmptyDOMElement()
    expect(screen.queryByTestId('offers-stack')).toBeNull()
    expect(mock.dismissTo).toHaveBeenCalledTimes(1)
    expect(mock.dismissTo).toHaveBeenCalledWith('/(tabs)')
    expect(mock.replace).not.toHaveBeenCalled()
    expect(mock.clear).toHaveBeenCalled()
  })

  it('never answered (loading) → null and NO navigation', async () => {
    mock.gate.mockImplementation(() => never())
    const r = app(createElement(OffersLayout))
    await flush()
    expect(r.container).toBeEmptyDOMElement()
    expect(mock.dismissTo).not.toHaveBeenCalled()
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('never answered + an error → null and dismissTo("/(tabs)") (fail-closed); ⛔ the cache cleared', async () => {
    mock.gate.mockRejectedValue(new ApiError(404, 'x', 'x'))
    const r = app(createElement(OffersLayout))
    await waitFor(() => expect(mock.dismissTo).toHaveBeenCalledWith('/(tabs)'))
    expect(r.container).toBeEmptyDOMElement()
    expect(mock.clear).not.toHaveBeenCalled()
  })

  it('a timeout with no earlier true → null and leave', async () => {
    mock.timeout = true
    const r = app(createElement(OffersLayout))
    await waitFor(() => expect(mock.dismissTo).toHaveBeenCalledWith('/(tabs)'))
    expect(r.container).toBeEmptyDOMElement()
  })

  it('a definite no while the group is NOT focused (another group is stacked above it) → null, NO dismissTo; it leaves once it is focused again (P2)', async () => {
    mock.focused = false
    mock.gate.mockResolvedValue({ offers: false })
    const el = () => createElement(QueryClientProvider, { client }, createElement(OffersLayout))
    const r = render(el())
    await flush()
    expect(mock.gate).toHaveBeenCalled() // the gate DID answer — the leave is what waits
    expect(r.container).toBeEmptyDOMElement() // no offer screen is mounted while it waits
    expect(mock.dismissTo).not.toHaveBeenCalled() // ⛔ a POP_TO that would remove the screen above
    // The clear waits with the leave (here the layout is the only clearer; on a real device Home's `OfferSection` clears on every definite no).
    expect(mock.clear).not.toHaveBeenCalled()
    mock.focused = true
    r.rerender(el())
    await flush()
    expect(mock.dismissTo).toHaveBeenCalledTimes(1)
    expect(mock.dismissTo).toHaveBeenCalledWith('/(tabs)')
    expect(mock.clear).toHaveBeenCalledTimes(1)
  })

  it('NOT focused with a `true` answer keeps the Stack mounted and never leaves (`keep` does not read focus) (P10)', async () => {
    mock.focused = false
    mock.gate.mockResolvedValue({ offers: true })
    app(createElement(OffersLayout))
    expect(await screen.findByTestId('offers-stack')).toBeInTheDocument()
    expect(mock.dismissTo).not.toHaveBeenCalled()
    expect(mock.clear).not.toHaveBeenCalled()
  })

  it('a leave that is DEFERRED while unfocused and then recovers to `true` before the group is focused again fires NO dismissTo (P9)', async () => {
    mock.focused = false
    mock.gate.mockResolvedValueOnce({ offers: false })
    const el = () => createElement(QueryClientProvider, { client }, createElement(OffersLayout))
    const r = render(el())
    await flush()
    expect(r.container).toBeEmptyDOMElement() // leaving, unfocused: `null`, nothing fired
    mock.gate.mockResolvedValueOnce({ offers: true })
    await appState('active')
    await flush()
    expect(await screen.findByTestId('offers-stack')).toBeInTheDocument() // the answer recovered
    mock.focused = true
    r.rerender(el())
    await flush()
    expect(mock.dismissTo).not.toHaveBeenCalled() // ⛔ a leave that no longer applies
    expect(mock.clear).not.toHaveBeenCalled()
    expect(screen.getByTestId('offers-stack')).toBeInTheDocument()
  })

  // The router mock NEVER unmounts the group — that is what lets the latch be seen. On a device `dismissTo('/(tabs)')` removes it (the root
  // Stack's `initialRouteName` is `(tabs)`), so this leg pins the latch's contract (per leave, not per mount), not a reachable navigation.
  it('a leave that did not unmount the group is RE-ARMED: a later true shows the Stack again, a later false leaves a second time (P2)', async () => {
    mock.gate.mockResolvedValueOnce({ offers: false })
    app(createElement(OffersLayout))
    await waitFor(() => expect(mock.dismissTo).toHaveBeenCalledTimes(1))
    mock.gate.mockResolvedValueOnce({ offers: true })
    await appState('active')
    expect(await screen.findByTestId('offers-stack')).toBeInTheDocument()
    mock.gate.mockResolvedValueOnce({ offers: false })
    await appState('active')
    await waitFor(() => expect(mock.dismissTo).toHaveBeenCalledTimes(2))
    expect(screen.queryByTestId('offers-stack')).toBeNull()
  })

  it('true → the Stack with the three titles unchanged', async () => {
    mock.gate.mockResolvedValue({ offers: true })
    app(createElement(OffersLayout))
    expect(await screen.findByTestId('offers-stack')).toBeInTheDocument()
    expect(screen.getByTestId('screen-offer/[moduleId]/interest')).toHaveAttribute('data-title', tm('interestForm.title'))
    expect(screen.getByTestId('screen-offer/[moduleId]/partner-page')).toHaveAttribute('data-title', '')
    expect(screen.getByTestId('screen-offer-interests')).toHaveAttribute('data-title', tm('interests.title'))
    expect(mock.dismissTo).not.toHaveBeenCalled()
  })

  it('true then a FAILED re-read → the Stack STAYS, no navigation, a pending interest mutation survives (QE4)', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    app(createElement(OffersLayout))
    await screen.findByTestId('offers-stack')
    pendingInterest()
    mock.gate.mockRejectedValueOnce(new ApiError(500, 'x', 'x'))
    await appState('active')
    await flush()
    expect(screen.getByTestId('offers-stack')).toBeInTheDocument()
    expect(mock.dismissTo).not.toHaveBeenCalled()
    expect(mock.clear).not.toHaveBeenCalled()
    expect(offersMutations()).toHaveLength(1)
  })

  it('true then false → null at once, dismissTo("/(tabs)"), the offers cache (queries AND mutations) cleared', async () => {
    mock.gate.mockResolvedValueOnce({ offers: true })
    const r = app(createElement(OffersLayout))
    await screen.findByTestId('offers-stack')
    pendingInterest()
    mock.gate.mockResolvedValueOnce({ offers: false })
    await appState('active')
    await flush()
    expect(r.container).toBeEmptyDOMElement()
    expect(mock.dismissTo).toHaveBeenCalledTimes(1)
    expect(mock.dismissTo).toHaveBeenCalledWith('/(tabs)')
    expect(offersMutations()).toHaveLength(0)
  })

  it.each([
    ['the interest form', () => createElement(OfferInterestScreen), { moduleId: TS }],
    ['the partner\'s-page step', () => createElement(OfferPartnerPageScreen), { moduleId: PF }],
    ['the interests list', () => createElement(OfferInterestsScreen), {}],
  ] as const)('a deep link to %s under a false: the screen never mounts and NO offer method is called', async (_label, screenEl, params) => {
    mock.params = { ...params }
    mock.child = screenEl()
    mock.gate.mockResolvedValue({ offers: false })
    for (const f of OFFER_METHODS()) f.mockResolvedValue({ items: [], next_cursor: null })
    app(createElement(OffersLayout))
    await flush()
    await appState('active')
    await flush()
    expect(offerCalls()).toBe(0)
    expect(mock.dismissTo).toHaveBeenCalledWith('/(tabs)')
    // The control: under a TRUE the same deep link really mounts the screen — it renders beside the three titles (and the two screens
    // that read on mount call their offer method; the partner's-page step reads only the shelf's cache until Continue).
    cleanup()
    client.clear()
    mock.gate.mockResolvedValue({ offers: true })
    // Held reads: the screens MOUNT and ask, but render no answer (a generic body would render a form with no partner name — `t()` throws).
    for (const f of OFFER_METHODS()) f.mockImplementation(() => never())
    mock.child = screenEl()
    app(createElement(OffersLayout))
    const stack = await screen.findByTestId('offers-stack')
    await waitFor(() => expect(stack.childElementCount).toBeGreaterThan(3))
  })
})

// ── the gate's own re-read (P5's property, moved by 12.4) ──────────────────────────────────────────────────────────────────────────

describe('the gate is read again on focus and on foreground (P5, moved)', () => {
  it('mount and its initial focus share ONE read; foreground (active) reads again, ⛔ background / inactive; focus reads again', async () => {
    mock.gate.mockResolvedValue({ offers: false })
    app(createElement(OfferSection))
    await flush()
    expect(mock.gate).toHaveBeenCalledTimes(1)
    await appState('background')
    await appState('inactive')
    await flush()
    expect(mock.gate).toHaveBeenCalledTimes(1)
    await appState('active')
    await waitFor(() => expect(mock.gate).toHaveBeenCalledTimes(2))
    await focusScreen()
    await waitFor(() => expect(mock.gate).toHaveBeenCalledTimes(3))
  })

  it('two events while a read is running JOIN it (cancelRefetch false)', async () => {
    const held = deferred<{ offers: boolean }>()
    mock.gate.mockReturnValueOnce(held.promise)
    app(createElement(OfferSection))
    await flush()
    await appState('active')
    await focusScreen()
    await flush()
    expect(mock.gate).toHaveBeenCalledTimes(1)
    await act(async () => held.resolve({ offers: false }))
  })

  it('⛔ a read with no session (disabled) — on mount, foreground or focus', async () => {
    mock.session = null
    app(createElement(OfferSection))
    await appState('active')
    await focusScreen()
    await flush()
    expect(mock.gate).not.toHaveBeenCalled()
  })

  it('the listeners go when the section unmounts', async () => {
    mock.gate.mockResolvedValue({ offers: false })
    const r = app(createElement(OfferSection))
    await flush()
    expect(mock.appStateListeners.size).toBe(1)
    expect(mock.focus.size).toBe(1)
    r.unmount()
    expect(mock.appStateListeners.size).toBe(0)
    expect(mock.focus.size).toBe(0)
  })
})
