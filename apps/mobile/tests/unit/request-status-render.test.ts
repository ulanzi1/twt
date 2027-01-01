// @vitest-environment jsdom
// Story 6.44 (AC2 to AC6, AC8) — the status line MOUNTED on the family's request page (`app/(claim)/shepherd.tsx`), with the real `t()` in both languages: what stands
// there, in which order, and what does ⛔. The rule itself is `request-status.test.ts`'s. Layout, font 2.0 and TalkBack need the device pass: Tamagui is mocked here.
// The harness is `appeal-status-section-render.test.ts`'s. ⚠ The certificate hook's mock carries `freshRead`, as `null` and as a read: without it DL7's rule is never tried.
import '@testing-library/jest-dom/vitest'
import { createElement, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'
import type { MemberClaimStatusResponse } from '@twt/contracts'

const CLAIM = '11111111-1111-4111-8111-111111111111'

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  getShepherd: vi.fn<(id: string) => Promise<unknown>>(),
  getClaimStatus: vi.fn<(id: string) => Promise<unknown>>(),
  certificate: { freshRead: null, notice: null } as { freshRead: unknown; notice: unknown },
  refetchCertificate: vi.fn(),
  push: vi.fn(),
  appState: new Set<(state: string) => void>(),
  focus: new Set<() => void>(),
  blur: new Set<() => void>(),
}))

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  const box = ({ children }: { children?: React.ReactNode }) => createElement('div', null, children)
  return {
    Platform: { OS: 'android' },
    AppState: { addEventListener: (_type: 'change', fn: (state: string) => void) => { mock.appState.add(fn); return { remove: () => void mock.appState.delete(fn) } } },
    ScrollView: box, View: box, KeyboardAvoidingView: box,
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: React.ReactNode; testID?: string; accessibilityRole?: string }
  const as = (tag: string) => ({ children, testID, accessibilityRole }: P) => createElement(tag, { 'data-testid': testID, 'data-role': accessibilityRole }, children)
  return {
    Text: as('span'), Paragraph: as('p'), H2: as('h2'), H4: as('h4'), XStack: as('div'), YStack: as('div'), Spinner: () => null, TextArea: () => null,
    Button: (p: { children?: React.ReactNode; onPress?: () => void; testID?: string }) => createElement('button', { onClick: p.onPress, 'data-testid': p.testID }, p.children),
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
  useRouter: () => ({ replace: vi.fn(), push: mock.push }),
  useLocalSearchParams: () => ({ claimCaseId: CLAIM }),
  useFocusEffect: (cb: () => void) => {
    useEffect(() => {
      const leave = cb() as unknown as (() => void) | undefined
      mock.focus.add(cb)
      if (leave) mock.blur.add(leave)
      return () => { mock.focus.delete(cb); if (leave) mock.blur.delete(leave); leave?.() }
    }, [cb])
  },
}))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
vi.mock('../../lib/held-file', () => ({ holdFile: () => Promise.resolve(null), fileToSend: (uri: string) => ({ uri, restored: false }), dropRestored: () => undefined }))
vi.mock('expo-image-picker', () => ({}))
vi.mock('expo-document-picker', () => ({}))
vi.mock('../../components/common/CallHelplineCTA', async () => {
  const { createElement } = await import('react')
  return { CallHelplineCTA: ({ label }: { label?: string }) => createElement('button', { 'data-testid': 'helpline-cta' }, label ?? 'helpline') }
})
vi.mock('../../lib/claim-api', () => ({
  claimApi: { getShepherd: (id: string) => mock.getShepherd(id), getClaimStatus: (id: string) => mock.getClaimStatus(id), initiateAppeal: vi.fn() },
}))
vi.mock('../../lib/filed-claim', () => ({ getFiledClaimCaseId: vi.fn(), setFiledClaimCaseId: vi.fn(), cacheShepherd: vi.fn(), clearCachedShepherd: vi.fn(), loadCachedShepherd: () => null }))
vi.mock('../../lib/use-death-certificate-status', () => ({
  useDeathCertificateStatus: () => ({ phase: mock.certificate.freshRead === null ? 'loading' : 'ready', ...mock.certificate, refetch: mock.refetchCertificate }),
}))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { memberId: 'm-1', pariwarId: 'p-1' }, isLoading: false }) }))
vi.mock('../../lib/announce', () => ({ announce: vi.fn() }))

import ShepherdScreen from '../../app/(claim)/shepherd'
import { announce } from '../../lib/announce'
import { memberClaimStatusKey } from '../../components/claim/member-claim-status-cache'

type Step = MemberClaimStatusResponse['request_step']
const claimT = (key: string, params?: Record<string, unknown>) => realT(key, params as never, { locale: mock.locale, namespace: 'claim' })
const status = (request_step: Step, over: Partial<MemberClaimStatusResponse> = {}): MemberClaimStatusResponse => ({
  claim_case_id: CLAIM, claim_state: 'approved', request_step, can_initiate: false, appeal_via_helpline: false, appeal_status: null, current_stage: null, appeal_exhausted: false,
  closed_no_response: false, refusal_reason: null, being_reviewed_again: false, family: null, ...over,
})
const NAMED = { status: 'assigned', display_name: 'Anita', role_label: 'District Admin', contact: { phone: '+919999999999', whatsapp: null } }
const NOBODY = { status: 'not_assigned' }
const NO_CHANNEL = { ...NAMED, contact: { phone: null, whatsapp: null } }
const noticeOf = (s: string, uploadAllowed = false) => ({ freshRead: {}, notice: { status: s, replacementReason: null, reassurance: null, uploadAllowed, identityCheckWaiting: false } })
const ACCEPTED = noticeOf('accepted')
const MISSING = noticeOf('missing', true)

let client: QueryClient
/** The page, once the answer and the contact card are in. */
async function show(answer: MemberClaimStatusResponse, contact: unknown = NAMED): Promise<ReturnType<typeof render>> {
  mock.getClaimStatus.mockResolvedValue(answer)
  mock.getShepherd.mockResolvedValue(contact)
  const page = render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
  await settled()
  await waitFor(() => expect(screen.queryByTestId('shepherd-card-loading')).toBeNull())
  return page
}
const queryState = () => client.getQueryState(memberClaimStatusKey('p-1', 'm-1', CLAIM))
const settled = () => waitFor(() => expect(queryState()?.status).toBe('success'))
const has = (id: string) => screen.queryByTestId(id) !== null
const text = (id: string) => screen.getByTestId(id).textContent
/** Which of these stand on the page, top to bottom. */
const PARTS = ['request-status-step', 'request-status-document-needed', 'request-status-closed', 'death-certificate-notice', 'shepherd-card-assigned', 'shepherd-card-not-assigned', 'appeal-status-card']
const order = () => [...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')!).filter((id) => PARTS.includes(id))
const helplineButtons = () => screen.queryAllByTestId('helpline-cta').length
const body = () => document.body.textContent!

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 5, refetchOnWindowFocus: false, refetchOnReconnect: false } } })
  mock.locale = 'en'
  mock.certificate = ACCEPTED
  vi.mocked(announce).mockReset()
  for (const f of [mock.getShepherd, mock.getClaimStatus, mock.refetchCertificate, mock.push]) f.mockReset()
  mock.appState.clear()
  mock.focus.clear()
  mock.blur.clear()
})
afterEach(() => {
  cleanup()
  client.clear()
})

for (const locale of ['en', 'hi'] as const) {
  describe(`[${locale}] AC2 — each step`, () => {
    it.each([
      ['received', 1], ['being_checked', 2], ['approved', 3], ['collection_open', 4], ['collection_closed', 4], ['completed', 5],
    ] as const)('%s: step %i of 5 as a heading, and its sentence under it, before every card', async (step, n) => {
      mock.locale = locale
      await show(status(step))
      expect(text('request-status-title')).toBe(claimT('status_line.step', { step: n, title: claimT(`status_line.title.${step}`) }))
      expect(screen.getByTestId('request-status-title').getAttribute('data-role')).toBe('header')
      expect(text('request-status-sentence')).toBe(claimT(`status_line.${step}`))
      expect(order()).toEqual(['request-status-step', 'death-certificate-notice', 'shepherd-card-assigned'])
    })

    it('AC3 — document needed: the headline INSTEAD of the step, the notice with its button directly below; after the upload the step is back at once', async () => {
      mock.locale = locale
      mock.certificate = MISSING
      const page = await show(status('being_checked'), NOBODY)
      expect(text('request-status-document-needed')).toBe(claimT('status_line.document_needed'))
      expect(screen.getByTestId('request-status-document-needed').getAttribute('data-role')).toBe('header')
      expect(order()).toEqual(['request-status-document-needed', 'death-certificate-notice', 'shepherd-card-not-assigned'])
      expect(body()).not.toContain(claimT('status_line.being_checked'))
      fireEvent.click(screen.getByTestId('death-certificate-upload-button'))
      expect(mock.push).toHaveBeenCalledTimes(1)
      // The phone's own marker after the 202: the notice reads "awaiting review". The server's answer is the same as before.
      mock.certificate = noticeOf('awaiting_review')
      page.rerender(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
      expect(has('request-status-document-needed')).toBe(false)
      expect(text('request-status-sentence')).toBe(claimT('status_line.being_checked'))
    })

    it('AC6 — closed: the ruled line once, one helpline button, ⛔ the certificate notice’s own sentence, ⛔ promise of a contact person', async () => {
      mock.locale = locale
      mock.certificate = noticeOf('closed')
      await show(status('closed', { claim_state: 'closed' }), NOBODY)
      expect(order()).toEqual(['request-status-closed'])
      expect(screen.getByTestId('request-status-closed').textContent).toBe(claimT('status_line.closed') + claimT('closed.call'))
      expect(helplineButtons()).toBe(1)
      expect(body()).not.toContain(claimT('closed.body'))
    })

    it('F6 — the contact card never says that the checking has yet to begin', async () => {
      mock.locale = locale
      await show(status('being_checked'), NOBODY)
      // The card's OWN words, all of them: the step above it may say "You do not need to do anything".
      expect(text('shepherd-card-not-assigned')).toBe(claimT('shepherd.title') + claimT('shepherd.not_assigned'))
      expect(text('shepherd-card-not-assigned')).not.toMatch(/once we begin|need to do|जाँच|आवश्यकता/)
    })
  })
}

describe('AC6 — every closure says so once', () => {
  it.each<[string, Partial<MemberClaimStatusResponse>]>([
    ['closed during a review (the appeal card brings the button)', { claim_state: 'closed', appeal_status: 'closed', current_stage: '1' }],
    ['closed for no response (F8)', { claim_state: 'denied', closed_no_response: true }],
  ])('%s: the line, and still ONE button', async (_, over) => {
    mock.certificate = noticeOf(over.claim_state === 'closed' ? 'closed' : 'not_needed')
    await show(status('closed', over), NOBODY)
    expect(order()).toEqual(['request-status-closed', 'appeal-status-card'])
    expect(screen.getByTestId('request-status-closed').textContent).toBe(claimT('status_line.closed'))
    expect(helplineButtons()).toBe(1)
  })

  it('a contact person who WAS named stays; completed with nobody named shows ⛔ contact card', async () => {
    mock.certificate = noticeOf('closed')
    await show(status('closed', { claim_state: 'closed' }))
    expect(order()).toEqual(['request-status-closed', 'shepherd-card-assigned'])
    cleanup()
    client.clear()
    mock.certificate = ACCEPTED
    await show(status('completed'), NOBODY)
    expect(order()).toEqual(['request-status-step', 'death-certificate-notice'])
  })

  it.each<[string, Partial<MemberClaimStatusResponse>]>([
    ['⛔ appeal card', { claim_state: 'closed' }],
    ['with the appeal card, which brings the button', { claim_state: 'denied', closed_no_response: true }],
  ])('⭐ ONE helpline button also when the contact card would bring its own (%s): a named person without a number; the card could ⛔ be loaded', async (_, over) => {
    mock.certificate = noticeOf(over.claim_state === 'closed' ? 'closed' : 'not_needed')
    await show(status('closed', over), NO_CHANNEL)
    expect(has('shepherd-contact-arranging')).toBe(true)
    expect(helplineButtons()).toBe(1)
    cleanup()
    client.clear()
    mock.getClaimStatus.mockResolvedValue(status('closed', over))
    mock.getShepherd.mockRejectedValue(new Error('offline'))
    render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
    await waitFor(() => expect(has('request-status-closed') && has('shepherd-card-error')).toBe(true))
    expect(helplineButtons()).toBe(1)
  })

  it('the control: on a request that is ⛔ closed the contact card keeps its button in both states', async () => {
    await show(status('being_checked'), NO_CHANNEL)
    expect(helplineButtons()).toBe(1)
    cleanup()
    client.clear()
    mock.getClaimStatus.mockResolvedValue(status('being_checked'))
    mock.getShepherd.mockRejectedValue(new Error('offline'))
    render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
    await waitFor(() => expect(has('request-status-step') && has('shepherd-card-error')).toBe(true))
    expect(helplineButtons()).toBe(1)
  })

  it.each<[Step, string]>([['closed', 'closed'], ['completed', 'approved']])('⭐ %s, nobody named: a failed re-read takes the line off, and ⛔ brings the promise of a name', async (s, claim_state) => {
    await show(status(s, { claim_state: claim_state as MemberClaimStatusResponse['claim_state'] }), NOBODY)
    expect(has('shepherd-card-not-assigned')).toBe(false)
    mock.getClaimStatus.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(queryState()?.status).toBe('error'))
    await waitFor(() => expect(has('request-status-step') || has('request-status-closed')).toBe(false))
    expect(has('shepherd-card-not-assigned')).toBe(false)
    // ⛔ An empty page: with ⛔ line and ⛔ name there is still a way to call.
    expect(helplineButtons()).toBe(1)
  })

  it('⭐ closed for no response, a named person without a number, and the re-read fails ⇒ still ONE button (the appeal card keeps its own)', async () => {
    mock.certificate = noticeOf('not_needed')
    await show(status('closed', { claim_state: 'denied', closed_no_response: true }), NO_CHANNEL)
    mock.getClaimStatus.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(has('request-status-closed')).toBe(false))
    expect(order()).toEqual(['shepherd-card-assigned', 'appeal-status-card'])
    expect(helplineButtons()).toBe(1)
  })

  it('⭐ the FIRST reading failed ⇒ ⛔ promise of a name, one way to call; a new try does ⛔ make the page blink', async () => {
    mock.certificate = { freshRead: null, notice: null }
    mock.getClaimStatus.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    mock.getShepherd.mockResolvedValue(NOBODY)
    render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
    await waitFor(() => expect(queryState()?.status).toBe('error'))
    await waitFor(() => expect(helplineButtons()).toBe(1))
    expect(order()).toEqual([])
    mock.getClaimStatus.mockReturnValue(new Promise(() => undefined))
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(queryState()?.status).toBe('pending'))
    expect([helplineButtons(), has('shepherd-card-loading'), has('shepherd-card-not-assigned')]).toEqual([1, false, false])
  })

  it('⭐ the contact card is in before the first answer ⇒ ⛔ promise of a name until the answer says that the request goes on', async () => {
    let answer!: (v: unknown) => void
    mock.getClaimStatus.mockReturnValue(new Promise((resolve) => { answer = resolve }))
    mock.getShepherd.mockResolvedValue(NOBODY)
    render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
    await waitFor(() => expect(mock.getShepherd).toHaveBeenCalled())
    await act(async () => { await Promise.resolve() })
    expect([has('shepherd-card-loading'), has('shepherd-card-not-assigned')]).toEqual([true, false])
    act(() => answer(status('being_checked')))
    await waitFor(() => expect(has('shepherd-card-not-assigned')).toBe(true))
  })

  it('⭐ the certificate reading says "closed" before the step does ⇒ the notice alone: ⛔ "You do not need to do anything" over it, ⛔ promise of a name, one button', async () => {
    mock.certificate = noticeOf('closed')
    await show(status('being_checked', { claim_state: 'verification_in_progress' }), NOBODY)
    expect(order()).toEqual(['death-certificate-notice'])
    expect(body()).not.toContain(claimT('status_line.being_checked'))
    expect(helplineButtons()).toBe(1)
  })

  it('⭐ closed in the middle of a review, the certificate reading first ⇒ the notice alone; ⛔ the older answer’s stage line under it', async () => {
    mock.certificate = noticeOf('closed')
    await show(status(null, { claim_state: 'appeal_stage_1', appeal_status: 'open', current_stage: '1' }))
    expect(order()).toEqual(['death-certificate-notice', 'shepherd-card-assigned'])
    expect(helplineButtons()).toBe(1)
  })

  it('the step could ⛔ be read ⇒ the certificate notice says "closed" as before', async () => {
    mock.certificate = noticeOf('closed')
    mock.getClaimStatus.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    mock.getShepherd.mockResolvedValue(NAMED)
    render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
    await waitFor(() => expect(queryState()?.status).toBe('error'))
    await waitFor(() => expect(order()).toEqual(['death-certificate-notice', 'shepherd-card-assigned']))
    expect(text('death-certificate-notice')).toContain(claimT('closed.body'))
  })
})

describe('AC4 — never an untrue line', () => {
  it('⭐ "Good news" only at step 2; from "Approved" on the card keeps its helpline button only (F5, DL8)', async () => {
    const won = { appeal_status: 'reversed', current_stage: '1' } as const
    await show(status('being_checked', { ...won, claim_state: 'reversed' }))
    expect(order()).toEqual(['request-status-step', 'death-certificate-notice', 'shepherd-card-assigned', 'appeal-status-card'])
    expect(text('appeal-reversed')).toBe(claimT('appeal.reversed'))
    cleanup()
    client.clear()
    await show(status('approved', won))
    expect(text('request-status-sentence')).toBe(claimT('status_line.approved'))
    expect(has('appeal-reversed')).toBe(false)
    expect(text('appeal-status-card')).toBe('helpline')
  })

  it('⭐ DL7 — a failed re-read takes the LINE off, ⛔ the appeal card; a good one brings it back', async () => {
    await show(status('being_checked', { claim_state: 'reversed', appeal_status: 'reversed', current_stage: '1' }))
    expect(has('request-status-step')).toBe(true)
    mock.getClaimStatus.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(queryState()?.status).toBe('error'))
    await waitFor(() => expect(has('request-status-step')).toBe(false))
    expect(has('appeal-status-card')).toBe(true)
    mock.getClaimStatus.mockResolvedValue(status('approved', { appeal_status: 'reversed', current_stage: '1' }))
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(text('request-status-sentence')).toBe(claimT('status_line.approved')))
  })

  it('⭐ DL7 — the certificate was ⛔ read: steps 1 and 2 show nothing, step 3 does', async () => {
    mock.certificate = { freshRead: null, notice: null }
    await show(status('being_checked'))
    expect(order()).toEqual(['shepherd-card-assigned'])
    cleanup()
    client.clear()
    await show(status('approved'))
    expect(order()).toEqual(['request-status-step', 'shepherd-card-assigned'])
  })

  it('⛔ step ⇒ ⛔ line, and the rest of the page stands (a member found alive; a collection with ⛔ confirmed payment)', async () => {
    await show(status(null))
    expect(order()).toEqual(['death-certificate-notice', 'shepherd-card-assigned'])
  })
})

it('AC5 — a refused family’s page: ⛔ line, the same cards in the same order, and ONE request on opening', async () => {
  mock.certificate = noticeOf('not_needed')
  await show(status(null, { claim_state: 'denied', can_initiate: true, refusal_reason: 'not_a_member_when_died' }))
  expect(order()).toEqual(['shepherd-card-assigned', 'appeal-status-card'])
  expect(text('appeal-eligible-line')).toBe(claimT('appeal.refused_not_member'))
  await waitFor(() => expect(queryState()?.fetchStatus).toBe('idle'))
  expect(mock.getClaimStatus).toHaveBeenCalledTimes(1)
})

describe('what newly stands on top while the page is in front is spoken, once (family 13 (d))', () => {
  /** The page reads again, and that reading is IN (⛔ the older one). */
  const again = async (next: MemberClaimStatusResponse | Error) => {
    const n = mock.getClaimStatus.mock.calls.length
    if (next instanceof Error) mock.getClaimStatus.mockRejectedValue(next)
    else mock.getClaimStatus.mockResolvedValue(next)
    act(() => { for (const fn of mock.appState) fn('active') })
    await waitFor(() => expect(mock.getClaimStatus.mock.calls.length).toBeGreaterThan(n))
    await waitFor(() => expect(queryState()).toMatchObject({ fetchStatus: 'idle', status: next instanceof Error ? 'error' : 'success' }))
  }
  const said = () => vi.mocked(announce).mock.calls
  const stepSaid = (n: number, s: string) => [`${claimT('status_line.step', { step: n, title: claimT(`status_line.title.${s}`) })}. ${claimT(`status_line.${s}`)}`, { queue: true }]

  it('⭐ the first line when it is in, then each new one, title and sentence; the same one again is ⛔ news', async () => {
    await show(status('being_checked'))
    await waitFor(() => expect(said()).toEqual([stepSaid(2, 'being_checked')]))
    await again(status('being_checked'))
    expect(said()).toHaveLength(1)
    await again(status('approved'))
    await waitFor(() => expect(said()).toHaveLength(2))
    expect(said()[1]).toEqual(stepSaid(3, 'approved'))
    await again(status('closed', { claim_state: 'closed' }))
    await waitFor(() => expect(said()).toHaveLength(3))
    expect(said()[2]).toEqual([claimT('status_line.closed'), { queue: true }])
  })

  it('⭐ the certificate notice says "closed" first ⇒ that is spoken, and ⛔ a second time when the line says it', async () => {
    mock.certificate = noticeOf('closed')
    await show(status('being_checked'))
    await waitFor(() => expect(said()).toEqual([[claimT('closed.body'), { queue: true }]]))
    await again(status('closed', { claim_state: 'closed' }))
    await waitFor(() => expect(has('request-status-closed')).toBe(true))
    expect(said()).toHaveLength(1)
  })

  it('⭐ "document needed" is spoken, and after the upload the step', async () => {
    mock.certificate = MISSING
    const page = await show(status('being_checked'))
    await waitFor(() => expect(said()).toEqual([[claimT('status_line.document_needed'), { queue: true }]]))
    mock.certificate = noticeOf('awaiting_review')
    page.rerender(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
    await waitFor(() => expect(said()).toHaveLength(2))
    expect(said()[1]).toEqual(stepSaid(2, 'being_checked'))
  })

  it('the closed line, then a failed re-read while the notice says "closed" ⇒ ⛔ said again', async () => {
    mock.certificate = noticeOf('closed')
    await show(status('closed', { claim_state: 'closed' }))
    await waitFor(() => expect(said()).toHaveLength(1))
    await again(new ApiError(500, 'internal', 'boom'))
    await waitFor(() => expect(has('death-certificate-notice')).toBe(true))
    expect(said()).toHaveLength(1)
  })

  it('a line that went away and came back is spoken again: it was gone for everybody', async () => {
    await show(status('approved'))
    await again(new ApiError(500, 'internal', 'boom'))
    await waitFor(() => expect(has('request-status-step')).toBe(false))
    expect(said()).toHaveLength(1)
    await again(status('approved'))
    await waitFor(() => expect(said()).toHaveLength(2))
  })

  it('⭐ ⛔ while another page lies on top; on the way back, what is new', async () => {
    await show(status('being_checked'))
    await waitFor(() => expect(said()).toHaveLength(1))
    act(() => { for (const leave of mock.blur) leave() })
    await again(status('approved'))
    await waitFor(() => expect(text('request-status-sentence')).toBe(claimT('status_line.approved')))
    expect(said()).toHaveLength(1)
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(said()).toHaveLength(2))
    expect(said()[1]).toEqual(stepSaid(3, 'approved'))
  })
})

it('AC8 — read on opening, on focus and when the app comes back; the line and the card share ONE request each time', async () => {
  await show(status('approved'))
  expect(mock.getClaimStatus).toHaveBeenCalledTimes(1)
  act(() => { for (const fn of mock.focus) fn() })
  await waitFor(() => expect(mock.getClaimStatus).toHaveBeenCalledTimes(2))
  await waitFor(() => expect(queryState()?.fetchStatus).toBe('idle'))
  mock.getClaimStatus.mockResolvedValue(status('collection_open'))
  act(() => { for (const fn of mock.appState) fn('active') })
  await waitFor(() => expect(text('request-status-sentence')).toBe(claimT('status_line.collection_open')))
  expect(mock.getClaimStatus).toHaveBeenCalledTimes(3)
})
