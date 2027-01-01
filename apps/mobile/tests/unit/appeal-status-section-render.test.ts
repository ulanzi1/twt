// @vitest-environment jsdom
// Story 6.40 (AC4–AC7; `2026-12-15-592` items 2–5) — the family's appeal card MOUNTED on the real claim screen
// (`app/(claim)/shepherd.tsx`), executed with the real `t()` in BOTH locales.
//
// What this proves: the RENDERED card shows the approved words — the Panel's two refusal lines byte-equal — and the rules around
// it (when it renders, its own helpline CTA, the ask). What it does ⛔ prove: that a family is told anything on a phone — the
// render harness mocks Tamagui and native primitives, so layout (the one-line button text, font 2.0 scrolling) and TalkBack need
// the device pass (Task 6).
//
// Harness (G12): the real QueryClient + `useFocusEffect` / AppState pattern of `identity-check-notice-card.test.ts` (10 ms
// `retryDelay`); the i18n mock of `death-refusal-claim-screens.test.ts`, which honours `opts.namespace` (`useClaimT` passes
// `claim`); `ShepherdContactCard` is driven through its REAL states by a mocked `claimApi.getShepherd` (⛔ a stub component — the
// CTA legs would be vacuous); `lib/filed-claim` with ALL FIVE exports; `CALL_TIMEOUT_MS` shortened so a timeout runs in a test.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement, useEffect } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'
import type { MemberClaimStatusResponse, MemberShepherdResponse } from '@twt/contracts'

const CLAIM = '11111111-1111-4111-8111-111111111111'

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  session: { memberId: 'm-1', pariwarId: 'p-1' } as { memberId: string; pariwarId: string } | null,
  getShepherd: vi.fn<(id: string) => Promise<unknown>>(),
  getClaimStatus: vi.fn<(id: string) => Promise<unknown>>(),
  initiateAppeal: vi.fn<(id: string) => Promise<unknown>>(),
  announce: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  appState: new Set<(state: string) => void>(),
  focus: new Set<() => void>(),
  callTimeoutMs: 60,
}))

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    Platform: { OS: 'android' },
    AppState: {
      addEventListener: (_type: 'change', fn: (state: string) => void) => {
        mock.appState.add(fn)
        return { remove: () => void mock.appState.delete(fn) }
      },
    },
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', { 'data-testid': 'screen-scroll' }, children),
    View: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children), // Story 6.43
    KeyboardAvoidingView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: React.ReactNode; testID?: string }
  const container = ({ children, testID }: P) => createElement('div', { 'data-testid': testID }, children)
  return {
    Text: ({ children }: P) => createElement('span', null, children),
    Paragraph: ({ children, testID }: P) => createElement('p', { 'data-testid': testID }, children),
    H2: container,
    H4: container,
    XStack: container,
    YStack: container,
    Spinner: () => null,
    TextArea: () => null, // Story 6.43
    // Forwards `disabled`, `accessibilityState` (as `aria-disabled`) and `testID` — the precedent mocks forward neither (G12).
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessibilityLabel?: string; accessibilityState?: { disabled?: boolean } }) =>
      createElement(
        'button',
        {
          onClick: p.onPress,
          disabled: p.disabled,
          'data-testid': p.testID,
          'aria-label': p.accessibilityLabel,
          'aria-disabled': p.accessibilityState?.disabled === undefined ? undefined : String(p.accessibilityState.disabled),
        },
        p.children,
      ),
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useLocale: () => ({ locale: mock.locale }),
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) =>
      t(key, params as never, { locale: mock.locale, ...(opts?.namespace ? { namespace: opts.namespace } : {}) } as never),
  }
})
vi.mock('expo-router', () => ({
  useRouter: () => ({ replace: mock.replace, push: mock.push }),
  useLocalSearchParams: () => ({ claimCaseId: CLAIM }),
  useFocusEffect: (cb: () => void) => {
    useEffect(() => {
      mock.focus.add(cb)
      cb()
      return () => void mock.focus.delete(cb)
    }, [cb])
  },
}))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
// Story 6.43 — the card holds the picked paper's bytes while sending (`held-file.ts`); the phone's file library does not load here.
vi.mock('../../lib/held-file', () => ({ holdFile: () => Promise.resolve(null), fileToSend: (uri: string) => ({ uri, restored: false }), dropRestored: () => undefined }))
vi.mock('expo-image-picker', () => ({}))
vi.mock('expo-document-picker', () => ({}))
vi.mock('../../components/common/CallHelplineCTA', async () => {
  const { createElement } = await import('react')
  return { CallHelplineCTA: ({ label }: { label?: string }) => createElement('button', { 'data-testid': 'helpline-cta' }, label ?? 'helpline') }
})
vi.mock('../../lib/claim-api', () => ({
  claimApi: {
    getShepherd: (id: string) => mock.getShepherd(id),
    getClaimStatus: (id: string) => mock.getClaimStatus(id),
    initiateAppeal: (id: string) => mock.initiateAppeal(id),
  },
}))
vi.mock('../../lib/filed-claim', () => ({
  getFiledClaimCaseId: vi.fn(),
  setFiledClaimCaseId: vi.fn(),
  cacheShepherd: vi.fn(),
  clearCachedShepherd: vi.fn(),
  loadCachedShepherd: () => null,
}))
vi.mock('../../lib/use-death-certificate-status', () => ({ useDeathCertificateStatus: () => ({ phase: 'loading', freshRead: null, notice: null, refetch: vi.fn() }) }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('../../lib/announce', () => ({ announce: (text: string) => mock.announce(text) }))
vi.mock('../../lib/with-timeout', async (importActual) => ({
  ...(await importActual<typeof import('../../lib/with-timeout')>()),
  get CALL_TIMEOUT_MS() { return mock.callTimeoutMs },
}))

import ShepherdScreen from '../../app/(claim)/shepherd'
import { MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS } from '../../components/claim/AppealStatusSection'
import { clearMemberClaimStatusCache, memberClaimStatusKey } from '../../components/claim/member-claim-status-cache'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const claimT = (key: string, locale: 'en' | 'hi' = 'en') => realT(key, undefined, { locale, namespace: 'claim' })

// `2026-12-26-656` item 13 — the approved words, over 90 days then within them, as `2026-12-31-770` Q2 A made them shorter.
const LAPSED = {
  en: [
    "This request was not approved: the membership had lapsed before the death, because the fee was unpaid. If you think this is wrong, you can ask us to look again.",
    "This request was not approved: the membership had lapsed before the death, because the fee was unpaid. If this is wrong, or something outside their control stopped them from paying, you can ask us to look again.",
  ],
  hi: [
    'यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले सदस्यता समाप्त हो चुकी थी। यदि आपको यह गलत लगता है, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।',
    'यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले सदस्यता समाप्त हो चुकी थी। यदि यह गलत है, या वे किसी ऐसे कारण से शुल्क नहीं दे सके जो उनके वश में नहीं था, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।',
  ],
} as const

const status = (over: Partial<MemberClaimStatusResponse> = {}): MemberClaimStatusResponse => ({
  claim_case_id: CLAIM,
  claim_state: 'denied',
  request_step: null, // ⭐ Story 6.44 — the status line has its own file, `request-status-render.test.ts`
  can_initiate: true,
  appeal_via_helpline: false,
  appeal_status: null,
  current_stage: null,
  appeal_exhausted: false,
  closed_no_response: false,
  refusal_reason: null,
  being_reviewed_again: false,
  family: null, // ⭐ Story 6.43 — the two boxes have their own file, `appeal-family-section-render.test.ts`
  ...over,
})
const OPEN = status({ claim_state: 'appeal_stage_1', can_initiate: false, appeal_status: 'open', current_stage: '1' })
const INITIATED = { appeal_id: 'a', claim_case_id: CLAIM, current_stage: '1', status: 'open', initiated_on_behalf: false, claim_state: 'appeal_stage_1' }
const ASSIGNED: MemberShepherdResponse = {
  status: 'assigned',
  display_name: 'Anita',
  role_label: 'District Admin',
  contact: { phone: '+919999999999', whatsapp: null },
} as MemberShepherdResponse

const held = <T,>() => {
  let settle: (v: T) => void = () => undefined
  let fail: (e: unknown) => void = () => undefined
  const p = new Promise<T>((res, rej) => {
    settle = res
    fail = rej
  })
  return { p, settle, fail }
}
const focus = () => act(() => { for (const fn of mock.focus) fn() })

let client: QueryClient
const app = () => render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
const card = () => screen.queryByTestId('appeal-status-card')
const inCard = () => within(screen.getByTestId('appeal-status-card'))

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 10, refetchOnWindowFocus: false, refetchOnReconnect: false } } })
  mock.locale = 'en'
  mock.session = { memberId: 'm-1', pariwarId: 'p-1' }
  mock.callTimeoutMs = 60
  for (const f of [mock.getShepherd, mock.getClaimStatus, mock.initiateAppeal, mock.announce, mock.replace, mock.push]) f.mockReset()
  mock.getShepherd.mockResolvedValue(ASSIGNED)
  mock.appState.clear()
  mock.focus.clear()
})
afterEach(() => {
  cleanup()
  client.clear()
})

// ── AC4 — the Panel's words, through the RENDERED card, both locales ──────────────────────────────────────────────────
describe('AC4 — the card on the claim screen shows the approved words (real `t()`)', () => {
  for (const locale of ['en', 'hi'] as const) {
    it(`[${locale}] a fee refusal shows appeal.refused_not_member byte-equal, the no-time-limit line and the button`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue(status({ refusal_reason: 'not_a_member_when_died' }))
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(inCard().getByTestId('appeal-eligible-line').textContent).toBe(claimT('appeal.refused_not_member', locale))
      expect(inCard().getByText(claimT('appeal.no_deadline', locale))).toBeInTheDocument()
      expect(inCard().getByTestId('appeal-file-button').textContent).toBe(claimT('appeal.file_button', locale))
    })

    it(`[${locale}] a joining-wait refusal shows appeal.refused_within_wait byte-equal`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue(status({ refusal_reason: 'not_through_joining_wait' }))
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(inCard().getByTestId('appeal-eligible-line').textContent).toBe(claimT('appeal.refused_within_wait', locale))
    })

    it(`[${locale}] ⭐ Story 6.39c — a lapse shows the approved words, over and within 90 days (\`-656\` item 13)`, async () => {
      mock.locale = locale
      for (const [refusal_reason, words] of [['membership_had_lapsed', LAPSED[locale][0]], ['membership_had_lapsed_within_90', LAPSED[locale][1]]] as const) {
        mock.getClaimStatus.mockResolvedValue(status({ refusal_reason }))
        app()
        await waitFor(() => expect(card()).not.toBeNull())
        expect(inCard().getByTestId('appeal-eligible-line').textContent).toBe(words)
        expect(inCard().getByTestId('appeal-file-button')).toBeInTheDocument()
        cleanup()
        client.clear()
      }
    })

    it(`[${locale}] ⭐ Story 6.39c — refused again after a won appeal: the final-no words and the outside remedy, ⛔ "Good news" (\`-656\` item 14)`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue(status({ can_initiate: false, appeal_status: 'reversed', refusal_reason: 'membership_had_lapsed' }))
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(inCard().getByText(claimT('appeal.upheld_final', locale))).toBeInTheDocument()
      expect(inCard().getByTestId('appeal-external-remedy').textContent).toBe(claimT('appeal.external_remedy', locale))
      expect(screen.queryByTestId('appeal-reversed')).toBeNull()
      expect(screen.queryByTestId('appeal-file-button')).toBeNull()
    })

    it(`[${locale}] a plain refusal shows appeal.eligible`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue(status())
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(inCard().getByTestId('appeal-eligible-line').textContent).toBe(claimT('appeal.eligible', locale))
    })

    it(`[${locale}] ⭐ a \`-239\` refusal within its 90 days: appeal.eligible + the card's helpline CTA — ⛔ "no time limit", ⛔ button`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue(status({ can_initiate: false, appeal_via_helpline: true }))
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(inCard().getByTestId('appeal-helpline-line').textContent).toBe(claimT('appeal.eligible', locale))
      expect(screen.queryByText(claimT('appeal.no_deadline', locale))).toBeNull()
      expect(screen.queryByTestId('appeal-file-button')).toBeNull()
      expect(inCard().getByTestId('helpline-cta')).toBeInTheDocument()
    })

    // ⭐ Story 6.41 (`2026-12-28-698` Q2 B) REVERSES what stood here ("⛔ refusal line"): the reason stays until the review is decided.
    it(`[${locale}] an open appeal shows WHY it was refused, then the stage line — the reason's first sentence only, ⛔ "you can ask again"`, async () => {
      mock.locale = locale
      for (const [refusal_reason, reason, whole] of [
        ['not_a_member_when_died', 'appeal.reason_not_member', 'appeal.refused_not_member'],
        ['not_through_joining_wait', 'appeal.reason_within_wait', 'appeal.refused_within_wait'],
        ['membership_had_lapsed', 'appeal.reason_lapsed', 'appeal.refused_lapsed'],
        ['membership_had_lapsed_within_90', 'appeal.reason_lapsed', 'appeal.refused_lapsed_within_90'],
      ] as const) {
        mock.getClaimStatus.mockResolvedValue({ ...OPEN, refusal_reason })
        app()
        await waitFor(() => expect(card()).not.toBeNull())
        const why = inCard().getByTestId('appeal-reason-line')
        const stage = inCard().getByTestId('appeal-status-line')
        expect(why.textContent).toBe(claimT(reason, locale))
        expect(claimT(whole, locale).startsWith(why.textContent!)).toBe(true)
        expect(stage.textContent).toBe(claimT('appeal.status_stage1', locale))
        expect(why.compareDocumentPosition(stage) & Node.DOCUMENT_POSITION_FOLLOWING, 'the reason stands ABOVE').toBeTruthy()
        expect(screen.queryByText(claimT(whole, locale))).toBeNull()
        expect(screen.queryByTestId('appeal-eligible-line')).toBeNull()
        expect(screen.queryByTestId('appeal-file-button')).toBeNull()
        cleanup()
        client.clear()
      }
    })

    it(`[${locale}] an open appeal of a refusal with ⛔ told reason shows the stage line only`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue({ ...OPEN, refusal_reason: null })
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      expect(inCard().getByTestId('appeal-status-line').textContent).toBe(claimT('appeal.status_stage1', locale))
      expect(screen.queryByTestId('appeal-reason-line')).toBeNull()
      expect(screen.queryByTestId('appeal-eligible-line')).toBeNull()
      expect(screen.queryByTestId('appeal-file-button')).toBeNull()
    })
  }
})

describe('AC4 — when the card renders (DL3, DL4)', () => {
  it('a live claim renders ⛔ card — the screen as before', async () => {
    mock.getClaimStatus.mockResolvedValue(status({ claim_state: 'verification_in_progress', request_step: 'being_checked', can_initiate: false }))
    app()
    await waitFor(() => expect(client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))?.status).toBe('success'))
    expect(card()).toBeNull()
    expect(screen.getByTestId('shepherd-card-assigned')).toBeInTheDocument()
  })

  for (const [name, fail] of [
    ['404', () => new ApiError(404, 'claim.not_found', 'Claim not found')],
    ['server error', () => new ApiError(500, 'internal', 'boom')],
  ] as const) {
    it(`a FIRST read that fails (${name}) renders ⛔ card and ⛔ new words`, async () => {
      mock.getClaimStatus.mockRejectedValue(fail())
      app()
      await waitFor(() => expect(client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))?.status).toBe('error'))
      expect(card()).toBeNull()
      expect(screen.queryByTestId('appeal-file-error')).toBeNull()
    })
  }

  it('a 404 is ⛔ retried (the claim is not this account\'s)', async () => {
    mock.getClaimStatus.mockRejectedValue(new ApiError(404, 'claim.not_found', 'Claim not found'))
    app()
    await waitFor(() => expect(client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))?.status).toBe('error'))
    expect(mock.getClaimStatus).toHaveBeenCalledTimes(1)
  })

  it('a FIRST read that times out renders ⛔ card', async () => {
    mock.getClaimStatus.mockReturnValue(new Promise(() => undefined))
    app()
    await waitFor(() => expect(client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))?.status).toBe('error'), { timeout: 2000 })
    expect(card()).toBeNull()
  })

  it('⭐ a FAILED RE-read after a good one KEEPS the card (the last good read — DL4)', async () => {
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.getClaimStatus.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    focus()
    await waitFor(() => expect(client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))?.status).toBe('error'))
    expect(card()).not.toBeNull()
    expect(inCard().getByTestId('appeal-file-button')).toBeInTheDocument()
  })

  it('a journey CLOSED by another claim\'s appeal (RF4) renders a card holding ONLY its helpline CTA (`-592` item 3)', async () => {
    mock.getClaimStatus.mockResolvedValue(status({ claim_state: 'closed', request_step: 'closed', can_initiate: false, appeal_status: 'closed', current_stage: '1' }))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(inCard().getByTestId('helpline-cta')).toBeInTheDocument()
    for (const id of ['appeal-eligible-line', 'appeal-helpline-line', 'appeal-file-button', 'appeal-status-line', 'appeal-reversed', 'appeal-exhausted']) {
      expect(screen.queryByTestId(id), id).toBeNull()
    }
  })

  it('a `-239` refusal PAST its 90 days renders a card holding ONLY its helpline CTA', async () => {
    mock.getClaimStatus.mockResolvedValue(status({ can_initiate: false, appeal_via_helpline: false }))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(inCard().getByTestId('helpline-cta')).toBeInTheDocument()
    for (const id of ['appeal-eligible-line', 'appeal-helpline-line', 'appeal-file-button']) expect(screen.queryByTestId(id), id).toBeNull()
  })

  it('a claim closed for no response renders a card with ⛔ ask — its CTA only', async () => {
    mock.getClaimStatus.mockResolvedValue(status({ request_step: 'closed', can_initiate: false, closed_no_response: true }))
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(inCard().getByTestId('helpline-cta')).toBeInTheDocument()
    expect(screen.queryByTestId('appeal-file-button')).toBeNull()
  })

  // ⭐ TR5 — the card's CTA, asserted INSIDE the card (⛔ a page-wide count: in the shepherd `error` state there are two, and a count
  // passes with the card's dropped), across the shepherd card's REAL states.
  for (const [name, arrange, shepherdId, shepherdHasCta] of [
    ['error', () => mock.getShepherd.mockRejectedValue(new ApiError(404, 'claim.not_found', 'x')), 'shepherd-card-error', true],
    ['not_assigned', () => mock.getShepherd.mockResolvedValue({ status: 'not_assigned' }), 'shepherd-card-not-assigned', false],
    ['assigned with a phone', () => mock.getShepherd.mockResolvedValue(ASSIGNED), 'shepherd-card-assigned', false],
  ] as const) {
    it(`shepherd \`${name}\`: the card carries its OWN helpline CTA, and the screen has at least one`, async () => {
      arrange()
      mock.getClaimStatus.mockResolvedValue(status())
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      await waitFor(() => expect(screen.getByTestId(shepherdId)).toBeInTheDocument())
      expect(inCard().getByTestId('helpline-cta')).toBeInTheDocument()
      expect(within(screen.getByTestId(shepherdId)).queryAllByTestId('helpline-cta').length > 0).toBe(shepherdHasCta)
      expect(screen.getAllByTestId('helpline-cta').length).toBeGreaterThanOrEqual(1)
    })
  }

  it('the screen sits in a ScrollView, and "back to home" names `/(tabs)` (TR6)', async () => {
    mock.getClaimStatus.mockResolvedValue(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(within(screen.getByTestId('screen-scroll')).getByTestId('appeal-status-card')).toBeInTheDocument()
    fireEvent.click(screen.getByText(claimT('shepherd.back_home')))
    expect(mock.replace).toHaveBeenCalledWith('/(tabs)')
  })
})

// ── AC5 — the ask (DL5, DL6) ──────────────────────────────────────────────────────────────────────────────────────────
describe('AC5 — "Ask for a review"', () => {
  const button = () => screen.getByTestId('appeal-file-button')

  for (const outcome of ['201', 'network error', '409'] as const) {
    it(`R1 — ${outcome} starts a new recovery GET while a pre-submit focus GET is pending`, async () => {
      mock.callTimeoutMs = 5000 // The held read must not time out and mask the race with an automatic retry.
      mock.getClaimStatus.mockResolvedValueOnce(status())
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      const background = held<unknown>()
      mock.getClaimStatus.mockReturnValueOnce(background.p).mockResolvedValue(OPEN)
      focus()
      await waitFor(() => expect(mock.getClaimStatus).toHaveBeenCalledTimes(2))
      if (outcome === '201') mock.initiateAppeal.mockResolvedValue(INITIATED)
      else mock.initiateAppeal.mockRejectedValue(outcome === '409'
        ? new ApiError(409, 'appeal.not_denied', 'x')
        : new TypeError('Network request failed'))
      fireEvent.click(button())
      await waitFor(() => expect(mock.getClaimStatus).toHaveBeenCalledTimes(3))
      await waitFor(() => expect(screen.getByTestId('appeal-status-line')).toBeInTheDocument())
      await act(async () => { background.settle(status()) })
      expect(screen.queryByTestId('appeal-file-button')).toBeNull()
      expect(screen.queryByTestId('appeal-file-error')).toBeNull()
      expect(mock.announce).toHaveBeenCalledTimes(1)
      expect(mock.announce).toHaveBeenCalledWith(claimT('appeal.status_stage1'))
    })
  }

  for (const failure of ['error', 'timeout'] as const) {
    it(`R2 — a confirmed 201 stays filed and is announced when the follow-up GET has an ${failure}`, async () => {
      mock.getClaimStatus.mockResolvedValueOnce(status())
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      mock.initiateAppeal.mockResolvedValue(INITIATED)
      if (failure === 'error') mock.getClaimStatus.mockRejectedValue(new TypeError('Network request failed'))
      else mock.getClaimStatus.mockReturnValue(new Promise(() => undefined))
      fireEvent.click(button())
      await waitFor(() => expect(client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))?.status).toBe('error'))
      expect(screen.queryByTestId('appeal-file-button')).toBeNull()
      expect(screen.getByTestId('appeal-status-line').textContent).toBe(claimT('appeal.status_stage1'))
      expect(screen.queryByTestId('appeal-file-error')).toBeNull()
      expect(mock.announce).toHaveBeenCalledTimes(1)
      expect(mock.announce).toHaveBeenCalledWith(claimT('appeal.status_stage1'))
      expect(mock.initiateAppeal).toHaveBeenCalledTimes(1)
    })
  }

  for (const locale of ['en', 'hi'] as const) {
    it(`R3 — [${locale}] a visible filing error is announced once`, async () => {
      mock.locale = locale
      mock.getClaimStatus.mockResolvedValue(status())
      app()
      await waitFor(() => expect(card()).not.toBeNull())
      mock.initiateAppeal.mockRejectedValue(new TypeError('Network request failed'))
      fireEvent.click(button())
      await waitFor(() => expect(screen.getByTestId('appeal-file-error')).toBeInTheDocument())
      expect(mock.announce).toHaveBeenCalledTimes(1)
      expect(mock.announce).toHaveBeenCalledWith(claimT('appeal.file_error', locale))
    })
  }

  it('R3 — a 409 recovery that discovers an earlier open appeal announces the stage once', async () => {
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.initiateAppeal.mockRejectedValue(new ApiError(409, 'appeal.not_denied', 'x'))
    mock.getClaimStatus.mockResolvedValue(OPEN)
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByTestId('appeal-status-line')).toBeInTheDocument())
    expect(mock.announce).toHaveBeenCalledTimes(1)
    expect(mock.announce).toHaveBeenCalledWith(claimT('appeal.status_stage1'))
  })

  it('⭐ a double tap sends ONE request; the button is disabled WITH accessibilityState while it runs; a 201 re-reads and announces the stage line ONCE', async () => {
    // The POST is HELD open for the whole leg; the harness's 60 ms `CALL_TIMEOUT_MS` would abandon it on a slow runner (an unknown
    // outcome → a re-read → OPEN → the button gone: CI run 49501168032, "Unable to find appeal-file-button"). Same fence as R1's legs.
    mock.callTimeoutMs = 5000
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    expect(button()).toHaveAttribute('aria-disabled', 'false')
    const post = held<unknown>()
    mock.initiateAppeal.mockReturnValue(post.p)
    mock.getClaimStatus.mockResolvedValue(OPEN)
    // BOTH taps inside ONE act: React re-renders only when the act ends, so the second tap lands on a button that is ⛔ yet
    // disabled — only the in-flight ref stops it (two separate `fireEvent.click`s re-render between them, and the disabled
    // button would swallow the second tap, proving nothing — mutant M2 survived that shape).
    act(() => {
      const b = button()
      b.click()
      b.click()
    })
    await waitFor(() => expect(mock.initiateAppeal).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(button()).toBeDisabled())
    expect(button()).toHaveAttribute('aria-disabled', 'true')
    await act(async () => { post.settle({ appeal_id: 'a', claim_case_id: CLAIM, current_stage: '1', status: 'open', initiated_on_behalf: false, claim_state: 'appeal_stage_1' }) })
    await waitFor(() => expect(inCard().getByTestId('appeal-status-line').textContent).toBe(claimT('appeal.status_stage1')))
    expect(mock.announce).toHaveBeenCalledTimes(1)
    expect(mock.announce).toHaveBeenCalledWith(claimT('appeal.status_stage1'))
    expect(screen.queryByTestId('appeal-file-error')).toBeNull()
    expect(mock.initiateAppeal).toHaveBeenCalledTimes(1)
  })

  it('a 409 whose re-read CHANGES the card → ⛔ error line, ⛔ announcement (the card re-renders to the server\'s truth; review D1)', async () => {
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.initiateAppeal.mockRejectedValue(new ApiError(409, 'appeal.suspicion_refusal_via_helpline', 'x'))
    mock.getClaimStatus.mockResolvedValue(status({ can_initiate: false, appeal_via_helpline: true }))
    fireEvent.click(button())
    await waitFor(() => expect(screen.queryByTestId('appeal-helpline-line')).not.toBeNull())
    expect(screen.queryByTestId('appeal-file-error')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalled()
  })

  // Review D1 (BigDev: option 1) — AC5's "a 409 → ⛔ error line" is AMENDED for the one case where the card did ⛔ change: a
  // refused press that leaves the button standing (a transient write conflict is a 409 `appeal.stream_conflict`) or whose
  // re-read fails must not be a silent dead end. The words are `appeal.file_error` (= `relationship.error`), ⛔ new.
  for (const [name, reread] of [
    ['the re-read still offers the button', () => mock.getClaimStatus.mockResolvedValue(status())],
    ['the re-read FAILS too', () => mock.getClaimStatus.mockRejectedValue(new TypeError('Network request failed'))],
  ] as const) {
    for (const [code, err] of [
      ['409 appeal.stream_conflict', () => new ApiError(409, 'appeal.stream_conflict', 'x')],
      ['404 claim.not_found', () => new ApiError(404, 'claim.not_found', 'x')],
    ] as const) {
      it(`D1 — a ${code} and ${name} → appeal.file_error under the button, announced ONCE`, async () => {
        mock.getClaimStatus.mockResolvedValueOnce(status())
        app()
        await waitFor(() => expect(card()).not.toBeNull())
        mock.initiateAppeal.mockRejectedValue(err())
        reread()
        fireEvent.click(button())
        await waitFor(() => expect(screen.getByTestId('appeal-file-error').textContent).toBe(claimT('appeal.file_error')))
        expect(button()).not.toBeDisabled()
        expect(mock.announce).toHaveBeenCalledTimes(1)
        expect(mock.announce).toHaveBeenCalledWith(claimT('appeal.file_error'))
      })
    }
  }

  it('D1 — a network error whose re-read shows the button GONE → ⛔ error line AND ⛔ announcement (nothing spoken that is not drawn)', async () => {
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.initiateAppeal.mockRejectedValue(new TypeError('Network request failed'))
    mock.getClaimStatus.mockResolvedValue(status({ can_initiate: false, appeal_via_helpline: true }))
    fireEvent.click(button())
    await waitFor(() => expect(screen.queryByTestId('appeal-helpline-line')).not.toBeNull())
    expect(screen.queryByTestId('appeal-file-error')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it('a network error with the re-read still refused → appeal.file_error under the button', async () => {
    mock.getClaimStatus.mockResolvedValue(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.initiateAppeal.mockRejectedValue(new TypeError('Network request failed'))
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByTestId('appeal-file-error').textContent).toBe(claimT('appeal.file_error')))
    expect(button()).not.toBeDisabled()
  })

  it('⭐ a network error AND a failed re-read → the card STAYS, with appeal.file_error under the button (DL4)', async () => {
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.initiateAppeal.mockRejectedValue(new TypeError('Network request failed'))
    mock.getClaimStatus.mockRejectedValue(new TypeError('Network request failed'))
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByTestId('appeal-file-error')).toBeInTheDocument())
    expect(card()).not.toBeNull()
    expect(button()).toBeInTheDocument()
  })

  it('⭐ a TIMEOUT whose re-read shows the appeal open → ⛔ error line (an unknown outcome is re-read, ⛔ called a failure)', async () => {
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    mock.initiateAppeal.mockReturnValue(new Promise(() => undefined)) // hangs: `withTimeout` abandons it (CALL_TIMEOUT_MS mocked to 60)
    mock.getClaimStatus.mockResolvedValue(OPEN)
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByTestId('appeal-status-line')).toBeInTheDocument(), { timeout: 2000 })
    expect(screen.queryByTestId('appeal-file-error')).toBeNull()
  })
})

// ── AC6 — ⛔ persisted (N6) ────────────────────────────────────────────────────────────────────────────────────────────
describe('AC6 — the read is never persisted and never outlives the screen or the account', () => {
  it('its cache entry is gone one timer tick after unmount (`gcTime: 0`), and the dehydrate filter ⛔ keeps it while mounted', async () => {
    mock.getClaimStatus.mockResolvedValue(status())
    const view = app()
    await waitFor(() => expect(card()).not.toBeNull())
    const key = memberClaimStatusKey('p-1', 'm-1', CLAIM)
    expect(client.getQueryCache().find({ queryKey: key })).toBeDefined()
    expect(dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS).queries.map((q) => q.queryKey[0])).not.toContain('member-claim-status')
    view.unmount()
    await act(() => new Promise((r) => setTimeout(r, 0)))
    expect(client.getQueryCache().find({ queryKey: key })).toBeUndefined()
  })

  // Review P2 (DL5) — the ask's MUTATION has its own key and is never persisted. The constant alone is not enough: the press
  // must actually run THROUGH it (a dropped spread in the component would keep the constant green), and the key must be
  // ⛔ the peer-request family's (`clearPeerRequestsCache` would remove an in-flight ask).
  it('the mutation options pin DL5: own key (⛔ `peer-requests`), `gcTime: 0`, `networkMode: always`, `meta.persist: false`', () => {
    expect(MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS).toEqual({
      mutationKey: ['member-appeal-initiate'],
      gcTime: 0,
      networkMode: 'always',
      meta: { persist: false },
    })
    expect(MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS.mutationKey[0]).not.toBe('peer-requests')
  })

  it('a press runs THROUGH those options — the in-flight mutation carries the key, `gcTime: 0` and `meta.persist: false`', async () => {
    mock.callTimeoutMs = 5000 // the POST is held open — a 60 ms timeout would abandon it and the mutation would leave the cache
    mock.getClaimStatus.mockResolvedValueOnce(status())
    app()
    await waitFor(() => expect(card()).not.toBeNull())
    const post = held<unknown>()
    mock.initiateAppeal.mockReturnValue(post.p)
    mock.getClaimStatus.mockResolvedValue(OPEN)
    fireEvent.click(screen.getByTestId('appeal-file-button'))
    await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(1))
    const options = client.getMutationCache().getAll()[0]!.options
    expect(options.mutationKey).toEqual(['member-appeal-initiate'])
    expect(options.gcTime).toBe(0)
    expect(options.networkMode).toBe('always')
    expect(options.meta).toEqual({ persist: false })
    await act(async () => { post.settle(INITIATED) })
    await waitFor(() => expect(screen.getByTestId('appeal-status-line')).toBeInTheDocument())
  })

  it('`clearMemberClaimStatusCache` removes every appeal-status read', () => {
    client.setQueryData(memberClaimStatusKey('p-1', 'm-1', CLAIM), status())
    client.setQueryData(memberClaimStatusKey('p-2', 'm-2', 'other'), status())
    clearMemberClaimStatusCache(client)
    expect(client.getQueryCache().findAll({ queryKey: ['member-claim-status'] })).toHaveLength(0)
  })

  it('the account-change clear runs at ALL FOUR sites of `session-context`, each after the lock-in clear', () => {
    const src = readFileSync(path.join(repoRoot, 'apps/mobile/lib/session-context.tsx'), 'utf8')
    expect(src.match(/clearMemberClaimStatusCache\(queryClient\)/g)).toHaveLength(4)
    // Story 3.19a (AC4, `3.19a-D1`) — the renewal-status and validity clears sit directly after the lock-in clear, before this one.
    expect(src.match(/clearLockInStatusCache\(queryClient\)\n\s*clearRenewalStatusCache\(queryClient\)\n\s*clearMemberValidityCache\(queryClient\)\n\s*\/\/ Story 6\.40[^\n]*\n\s*clearMemberClaimStatusCache\(queryClient\)/g)).toHaveLength(4)
  })
})

// ── AC7 — the one copied line (N4) ──────────────────────────────────────────────────────────────────────────────────────
describe('AC7 — appeal.file_error is relationship.error\'s approved words, byte for byte', () => {
  for (const locale of ['en', 'hi'] as const) {
    it(`[${locale}] the two values are equal in the JSON`, () => {
      const json = JSON.parse(readFileSync(path.join(repoRoot, `packages/i18n/locales/${locale}/claim.json`), 'utf8')) as Record<string, string>
      expect(json['appeal.file_error']).toBeDefined()
      expect(json['appeal.file_error']).toBe(json['relationship.error'])
    })
  }
})

// ── TR7 — the mount, pinned (typed routes prove nothing in a worktree) ─────────────────────────────────────────────────
describe('the claim screen mounts the section (source pin)', () => {
  it('`(claim)/shepherd.tsx` renders <AppealStatusSection> always, `hidden` or not (⛔ mounted later: it would ask again)', () => {
    const src = readFileSync(path.join(repoRoot, 'apps/mobile/app/(claim)/shepherd.tsx'), 'utf8')
    expect(src).toMatch(/<AppealStatusSection claimCaseId=\{claimCaseId\} hidden=\{!page\.appealCard\} \/>/)
  })
})
