// @vitest-environment jsdom
// Story 13.9 (Task 8; AC6–AC9, AC11, AC17; I14, I16) — the PERSON's side of a registration a field worker started, executed in React DOM inside a REAL
// `<LocaleProvider>` with the REAL `t()`, the REAL query client defaults, the REAL screens and forms (tamagui / react-native / the router mocked, the
// member API and session mocked):
//   · the first screen: who, when, the name, the parts; the two choices alike; Continue, its lost answer, a stop that raced it; the stopped screen;
//     nothing to decide ⇒ on at once; a failed read never strands anyone;
//   · "This wasn't me": who is told and what they see is true in every case; what came of it stays on screen;
//   · the line on every step and on Home, gone at once after each act that ends the draft, with a read in flight too;
//   · each step opens filled in, and marked — or empty: no draft, a failure, a hang, an undecided one; the person's own designation wins;
//   · sign-in: the read cannot fail or hold a signup; the phone's disk gets none of it.
// jsdom cannot prove focus, layout at font 2.0 or TalkBack: the emulator pass does (Task 14).
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { dehydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { MemberRegistrationDraft } from '@twt/contracts'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settleWith } from './_settle'

const mock = vi.hoisted(() => {
  const api: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const k of [
    'registrationDraft', 'acceptRegistrationDraft', 'refuseRegistrationDraft', 'dismissRegistrationDraft', 'memberJoiningNextStep', 'kycStatus', 'kycManualSubmit',
    'lifeEventsDesignation', 'lifeEventsUpdateDesignation', 'lifeEventsUpdatePosting', 'nomineesDeclare', 'workplaceDistricts', 'workplaceSearch', 'verifyOtp', 'signupCreate',
    'vyawasthaShulkStatus', 'vyawasthaShulkSubmit', 'vyawasthaShulkIntent', 'medicalImaList', 'memberTerms',
  ]) api[k] = vi.fn()
  return { api, announce: vi.fn(), replace: vi.fn(), push: vi.fn(), back: vi.fn(), dismissAll: vi.fn(), signIn: vi.fn(), params: {} as Record<string, string>, segments: ['(signup)', 'tc'], blur: () => undefined as void, focus: () => undefined as void }
})
const api = mock.api as Record<string, ReturnType<typeof vi.fn>> & Record<'registrationDraft' | 'acceptRegistrationDraft' | 'refuseRegistrationDraft' | 'dismissRegistrationDraft' | 'memberJoiningNextStep', ReturnType<typeof vi.fn>>

vi.mock('../../lib/member-api', () => ({ memberAuth: mock.api }))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined, getAllKeys: () => [] } }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { memberId: 'm-1', pariwarId: 'p-1' }, signIn: mock.signIn, isLoading: false }) }))
vi.mock('../../lib/session', () => ({ getDeviceId: async () => 'device' }))
vi.mock('../../lib/worker-session', () => ({ clearWorkerSession: async () => undefined }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ signInWorker: vi.fn() }) }))
vi.mock('../../components/field-worker/WorkerPariwarSelect', () => ({ WorkerPariwarSelect: () => null }))
vi.mock('../../components/life-events/NomineeMarkControl', () => ({ NomineeMarkControl: () => null }))
vi.mock('../../components/known-people/known-people-cache', () => ({ invalidateKnownPeoplePrompts: vi.fn() }))
vi.mock('../../components/identity-documents/IdentityDocumentsFlow', async () => {
  const { createElement } = await import('react')
  return {
    IdentityDocumentsFlow: (p: { initialDetails?: { name: string; dob: string; note: ReactNode }; mayHaveDraftPhotos?: boolean; draftGone?: boolean; inFront?: boolean }) =>
      createElement('div', { 'data-testid': 'documents', 'data-details': JSON.stringify([p.initialDetails?.name, p.initialDetails?.dob]), 'data-photos': `${p.mayHaveDraftPhotos}/${p.draftGone}/${p.inFront}` }),
  }
})
vi.mock('expo-web-browser', () => ({ openBrowserAsync: vi.fn() }))
vi.mock('expo-router', async () => {
  const { useEffect } = await import('react')
  const router = { replace: mock.replace, push: mock.push, back: mock.back, dismissAll: mock.dismissAll, canGoBack: () => true, canDismiss: () => true }
  return {
    useRouter: () => router,
    useLocalSearchParams: () => mock.params,
    useSegments: () => mock.segments,
    useFocusEffect: (fn: () => void | (() => void)) =>
      useEffect(() => {
        const leave = fn()
        mock.blur = () => void (typeof leave === 'function' && leave())
        mock.focus = () => void fn()
        return leave
      }, [fn]),
    Stack: () => null,
  }
})
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', { 'data-scroll': '' }, children),
    Platform: { OS: 'android' },
    AppState: { addEventListener: () => ({ remove: () => undefined }) },
    AccessibilityInfo: { announceForAccessibility: mock.announce },
    Linking: { openURL: vi.fn() },
  }
})
vi.mock('@shopify/flash-list', () => ({ FlashList: () => null }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; disabled?: boolean; accessibilityRole?: string; accessibilityLabel?: string; accessibilityState?: { selected?: boolean }; theme?: string; chromeless?: boolean; value?: string; onChangeText?: (v: string) => void; onBlur?: () => void }
  const attrs = (p: P) => ({ 'data-testid': p.testID, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const c = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: c, XStack: c, View: c, Paragraph: c, Text: c, H1: c, H2: c,
    Spinner: (p: P) => createElement('div', { 'data-testid': p.testID ?? 'spinner' }),
    Button: (p: P) => createElement('button', { ...attrs(p), role: undefined, onClick: p.onPress, disabled: p.disabled, 'data-look': `${p.theme}/${p.chromeless}`, 'aria-pressed': p.accessibilityState?.selected }, p.children),
    Input: (p: P) => createElement('input', { 'data-testid': p.testID, 'aria-label': p.accessibilityLabel, value: p.value ?? '', disabled: p.disabled, onBlur: p.onBlur, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
  }
})

const { ApiError } = await import('@twt/api-client')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const { queryClient: productionClient } = await import('../../lib/query-client')
const { memberRegistrationDraftKey } = await import('../../lib/registration-draft-cache')
const { PEER_REQUEST_DEHYDRATE_OPTIONS } = await import('../../components/peer-request/peer-request-cache')
const { DraftHomeCard, DraftLine } = await import('../../components/registration-draft/DraftNotices')
const { DRAFT_READ_TIMEOUT_MS } = await import('../../components/registration-draft/useRegistrationDraft')
const { default: Layout } = await import('../../app/(signup)/_layout')
const { default: FirstScreen } = await import('../../app/(signup)/started-for-you')
const { default: NotMe } = await import('../../app/(signup)/not-me')
const { default: Workplace } = await import('../../app/(signup)/workplace')
const { default: Designation } = await import('../../app/(signup)/designation')
const { default: Nominees } = await import('../../app/(signup)/nominees')
const { default: Medical } = await import('../../app/(signup)/medical')
const { default: Terms } = await import('../../app/(signup)/tc')
const { default: Kyc } = await import('../../app/(signup)/kyc')
const { default: Payment } = await import('../../app/(signup)/payment')
const { default: Otp } = await import('../../app/(auth)/otp')

const w = (key: string, params?: Record<string, string>, locale: 'hi' | 'en' = 'en') => t(`started_for_you.${key}`, params, { locale })
const NAME = 'Asha Verma'
const DATES = { startedAt: '2026-12-01T20:00:00.000Z', expiresAt: '2026-12-31T20:00:00.000Z' }
const NONE = { details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false }
type D<S extends MemberRegistrationDraft['status']> = Extract<MemberRegistrationDraft, { status: S }>
const undecided = (o: Partial<D<'undecided'>> = {}): D<'undecided'> => ({ status: 'undecided', workerName: NAME, personName: 'Sunita Devi', ...DATES, sections: NONE, otherCodeRecorded: false, told: 'district_admin', ...o })
const stopped = (o: Partial<D<'stopped'>> = {}): D<'stopped'> => ({ status: 'stopped', workerName: NAME, ...DATES, told: 'district_admin', ...o })
const accepted = (contents: Partial<D<'accepted'>['contents']> = {}, o: Partial<D<'accepted'>> = {}): D<'accepted'> => ({
  status: 'accepted', workerName: NAME, expiresAt: DATES.expiresAt, workerCodeRecorded: true, told: 'district_admin',
  contents: { personName: null, dateOfBirth: null, workplace: null, designation: null, nominees: null, photos: [], ...contents }, ...o,
})
const GONE = { status: 'none' } as const
const settle = settleWith(() => client)
let client: QueryClient
function show(node: ReactNode, locale: 'hi' | 'en' = 'en') {
  return render(createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: locale } as never, node)))
}
const press = (id: string) => fireEvent.click(screen.getByTestId(id))
const byLabel = (key: string) => screen.getByLabelText(t(key, undefined, { locale: 'en' })) as HTMLInputElement

beforeEach(() => {
  for (const f of [...Object.values(mock.api), mock.announce, mock.replace, mock.push, mock.back, mock.dismissAll, mock.signIn]) f.mockReset()
  mock.params = {}
  mock.segments = ['(signup)', 'tc']
  client = new QueryClient({ defaultOptions: productionClient.getDefaultOptions() })
  api.registrationDraft.mockResolvedValue(GONE)
  api.memberJoiningNextStep.mockResolvedValue({ nextStep: 'tc' })
  api.kycStatus!.mockResolvedValue({ manualFallbackEnabled: true })
  api.lifeEventsDesignation!.mockResolvedValue({ designation: null })
  api.workplaceDistricts!.mockResolvedValue({ items: [{ district: 'Patna' }], nextCursor: null, hasMore: false, hasList: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the first screen (AC6, AC7)', () => {
  it.each(['hi', 'en'] as const)('[%s] says who, when, the name and the parts — and offers two choices that look alike', async (locale) => {
    api.registrationDraft.mockResolvedValue(undecided({ sections: { ...NONE, workplace: true, nominees: true } }))
    show(createElement(FirstScreen), locale)
    await settle()
    const body = document.body
    expect(body).toHaveTextContent(w('title', { name: NAME }, locale))
    expect(body).toHaveTextContent(w('started_on', { date: '02-12-2026' }, locale))
    expect(body).toHaveTextContent(w('name_filled', { personName: 'Sunita Devi' }, locale))
    expect(body).toHaveTextContent(w('sections_filled', { name: NAME, sections: `${w('section_workplace', undefined, locale)}, ${w('section_nominees', undefined, locale)}` }, locale))
    expect(body).toHaveTextContent(w('not_final', { name: NAME }, locale))
    expect(screen.getByTestId('registration-draft-effect')).toHaveTextContent(w('continue_effect', { name: NAME }, locale))
    const looks = ['registration-draft-continue', 'registration-draft-not-me-cta'].map((id) => screen.getByTestId(id).getAttribute('data-look'))
    expect(looks[0]).toBe(looks[1])
  })

  it('PQ11’s line is the Panel’s, and is left out when another worker’s code is already recorded', async () => {
    expect(w('continue_effect', { name: '{name}' })).toBe('If you continue, {name} is recorded as having helped you register.')
    api.registrationDraft.mockResolvedValue(undecided({ otherCodeRecorded: true }))
    show(createElement(FirstScreen))
    await settle()
    expect(screen.queryByTestId('registration-draft-effect')).toBeNull()
    expect(screen.getByTestId('registration-draft-continue')).toBeEnabled()
  })

  it('Continue: accepted, the draft read again, then the step the server names', async () => {
    api.registrationDraft.mockResolvedValueOnce(undecided()).mockResolvedValue(accepted())
    api.acceptRegistrationDraft.mockResolvedValue({ result: 'accepted' })
    api.memberJoiningNextStep.mockResolvedValue({ nextStep: 'kyc' })
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-continue')
    await settle()
    expect(api.acceptRegistrationDraft).toHaveBeenCalledTimes(1)
    expect(client.getQueryData(memberRegistrationDraftKey('p-1', 'm-1'))).toMatchObject({ status: 'accepted' })
    expect(mock.replace.mock.calls).toEqual([['/(signup)/kyc']])
  })

  it('a Continue whose answer was lost: the draft is read before anything is called a failure', async () => {
    api.registrationDraft.mockResolvedValueOnce(undecided()).mockResolvedValue(accepted())
    api.acceptRegistrationDraft.mockRejectedValue(new CallTimeoutError())
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-continue')
    await settle()
    expect(mock.replace.mock.calls).toEqual([['/(signup)/tc']])
    cleanup()
    // Really not done: said, and both choices still there.
    client = new QueryClient()
    mock.replace.mockReset()
    api.registrationDraft.mockReset().mockResolvedValue(undecided())
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-continue')
    await settle()
    expect(document.body).toHaveTextContent(w('act_failed'))
    expect(screen.getByTestId('registration-draft-continue')).toBeEnabled()
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('the worker stopped it while the person was reading: Continue shows the stopped screen, ⛔ an error', async () => {
    api.registrationDraft.mockResolvedValueOnce(undecided()).mockResolvedValue(stopped())
    api.acceptRegistrationDraft.mockResolvedValue({ result: 'stopped' })
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-continue')
    await settle()
    expect(screen.getByTestId('registration-draft-stopped')).toHaveTextContent(w('stopped_body', { name: NAME, date: '02-12-2026' }))
    expect(document.body).not.toHaveTextContent(w('act_failed'))
  })

  it('stopped: "Join by myself" ends the question and tells nobody; it does not come back', async () => {
    api.registrationDraft.mockResolvedValue(stopped())
    api.dismissRegistrationDraft.mockResolvedValue({ result: 'deleted' })
    show(createElement(FirstScreen))
    await settle()
    expect(screen.queryByTestId('registration-draft-continue')).toBeNull()
    press('registration-draft-join-myself')
    await settle()
    expect(api.refuseRegistrationDraft).not.toHaveBeenCalled()
    expect(client.getQueryData(memberRegistrationDraftKey('p-1', 'm-1'))).toEqual(GONE)
    expect(mock.replace.mock.calls).toEqual([['/(signup)/tc']])
  })

  it.each([['none', GONE], ['accepted', accepted()]])('opened with nothing to decide (%s) it goes on at once — on ITS OWN answer, ⛔ an older one', async (_n, answer) => {
    client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), undecided())
    api.registrationDraft.mockResolvedValue(answer)
    show(createElement(FirstScreen))
    expect(mock.replace).not.toHaveBeenCalled()
    await settle()
    expect(mock.replace.mock.calls).toEqual([['/(signup)/tc']])
  })

  it('a read that fails: "Try again" and "Continue joining"; and when joining’s own read fails too, Home', async () => {
    api.registrationDraft.mockRejectedValue(new TypeError('Network request failed'))
    api.memberJoiningNextStep.mockRejectedValue(new TypeError('Network request failed'))
    show(createElement(FirstScreen))
    await settle()
    expect(screen.getByTestId('registration-draft-read-failed')).toBeInTheDocument()
    press('registration-draft-retry')
    await settle()
    expect(api.registrationDraft).toHaveBeenCalledTimes(2)
    press('registration-draft-skip')
    await settle()
    expect(mock.replace.mock.calls).toEqual([['/(tabs)']])
  })
})

describe('"This wasn’t me" (AC8)', () => {
  const P = { name: NAME, date: '01-01-2027' }
  it.each<[string, D<'undecided'> | D<'accepted'> | D<'stopped'>, string[]]>([
    ['undecided, the District Admin', undecided(), [w('ask_delete_except_name', P), w('told_district_admin', P), w('ask_stays')]],
    ['undecided, the Pariwar Admin', undecided({ told: 'pariwar_admin' }), [w('ask_delete_except_name', P), w('told_pariwar_admin', P), w('ask_stays')]],
    ['undecided, nobody', undecided({ told: 'none' }), [w('ask_delete', P), w('ask_stays')]],
    ['accepted, this worker’s code recorded', accepted(), [w('ask_delete_except_name', P), w('told_district_admin', P), w('ask_worker_loses', P), w('ask_stays')]],
    ['accepted, another worker’s code recorded', accepted({}, { workerCodeRecorded: false }), [w('ask_delete_except_name', P), w('told_district_admin', P), w('ask_stays')]],
    ['stopped, the District Admin', stopped(), [w('told_district_admin_mobile_only', P), w('ask_stays')]],
    ['stopped, nobody', stopped({ told: 'none' }), [w('ask_stays')]],
  ])('%s: exactly the sentences that are true', async (_n, draft, sentences) => {
    api.registrationDraft.mockResolvedValue(draft)
    show(createElement(NotMe))
    await settle()
    expect(screen.getByTestId('registration-draft-ask').textContent).toBe([w('not_me'), ...sentences, w('ask_yes'), w('ask_no')].join(''))
    expect(api.refuseRegistrationDraft).not.toHaveBeenCalled()
  })

  it.each([['deleted', w('done_deleted', { name: NAME })], ['nothing_to_delete', w('done_nothing')]])('%s: said on screen until the person moves on, all of it empty', async (result, words) => {
    api.registrationDraft.mockResolvedValueOnce(accepted()).mockResolvedValue(GONE)
    api.refuseRegistrationDraft.mockResolvedValue({ result })
    show(createElement(NotMe))
    await settle()
    press('registration-draft-ask-yes')
    await settle()
    expect(screen.getByTestId('registration-draft-refused')).toHaveTextContent(words)
    expect(mock.back).not.toHaveBeenCalled()
    press('registration-draft-refused-done')
    await settle()
    // The filled-in step underneath is left behind before the next one opens.
    expect(mock.dismissAll.mock.invocationCallOrder[0]).toBeLessThan(mock.replace.mock.invocationCallOrder[0]!)
    expect(mock.replace.mock.calls).toEqual([['/(signup)/tc']])
  })

  it('"No" returns to the step as it was; from Home a refusal stays on Home', async () => {
    api.registrationDraft.mockResolvedValue(accepted())
    show(createElement(NotMe))
    await settle()
    press('registration-draft-ask-no')
    expect(mock.back).toHaveBeenCalledTimes(1)
    expect(api.refuseRegistrationDraft).not.toHaveBeenCalled()
    cleanup()
    mock.back.mockReset()
    mock.params = { from: 'home' }
    api.refuseRegistrationDraft.mockResolvedValue({ result: 'deleted' })
    show(createElement(NotMe))
    await settle()
    press('registration-draft-ask-yes')
    await settle()
    press('registration-draft-refused-done')
    await settle()
    expect(mock.back).toHaveBeenCalledTimes(1)
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('a lost answer: read again — gone is done, still there is a failure that can be repeated', async () => {
    api.registrationDraft.mockResolvedValue(undecided())
    api.refuseRegistrationDraft.mockRejectedValue(new CallTimeoutError())
    show(createElement(NotMe))
    await settle()
    press('registration-draft-ask-yes')
    await settle()
    expect(document.body).toHaveTextContent(w('act_failed'))
    api.registrationDraft.mockResolvedValue(GONE)
    press('registration-draft-ask-yes')
    await settle()
    expect(screen.getByTestId('registration-draft-refused')).toBeInTheDocument()
  })

  it('on the first screen it is asked in place, and the outcome is read before the person moves on', async () => {
    api.registrationDraft.mockResolvedValue(undecided())
    api.refuseRegistrationDraft.mockResolvedValue({ result: 'deleted' })
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-not-me-cta')
    press('registration-draft-ask-yes')
    await settle()
    expect(screen.getByTestId('registration-draft-refused')).toBeInTheDocument()
    expect(mock.replace).not.toHaveBeenCalled()
    press('registration-draft-refused-done')
    await settle()
    expect(mock.replace.mock.calls).toEqual([['/(signup)/tc']])
  })
})

describe('the line, on every step and on Home (AC8; I16)', () => {
  it.each(['tc', 'assisted', 'kyc', 'workplace', 'designation', 'nominees', 'medical', 'whatsapp', 'payment'])('step %s carries it; the two question screens do not', async (step) => {
    api.registrationDraft.mockResolvedValue(accepted())
    mock.segments = ['(signup)', step]
    show(createElement(Layout))
    await settle()
    expect(screen.getByTestId('registration-draft-line')).toHaveTextContent(w('title', { name: NAME }))
    press('registration-draft-line-cta')
    expect(mock.push.mock.calls).toEqual([['/(signup)/not-me']])
    cleanup()
    for (const own of ['started-for-you', 'not-me']) {
      mock.segments = ['(signup)', own]
      show(createElement(Layout))
      await settle()
      expect(screen.queryByTestId('registration-draft-line')).toBeNull()
      cleanup()
    }
  })

  it.each([['undecided', undecided()], ['stopped', stopped()]])('%s: one button to the first screen, which REPLACES the step', async (_n, draft) => {
    api.registrationDraft.mockResolvedValue(draft)
    show(createElement(DraftLine))
    await settle()
    expect(screen.getByTestId('registration-draft-line')).toHaveTextContent(w('line_open', { name: NAME }))
    press('registration-draft-line-cta')
    expect(mock.replace.mock.calls).toEqual([['/(signup)/started-for-you']])
    expect(mock.push).not.toHaveBeenCalled()
  })

  it('Home: its own card, from this read alone; it asks from Home and comes back to Home', async () => {
    api.registrationDraft.mockResolvedValue(accepted())
    api.memberJoiningNextStep.mockReturnValue(new Promise(() => undefined))
    show(createElement(DraftHomeCard))
    await settle()
    press('registration-draft-home-cta')
    expect(mock.push.mock.calls).toEqual([[{ pathname: '/(signup)/not-me', params: { from: 'home' } }]])
  })

  it.each([
    ['a refusal', 'refuseRegistrationDraft', NotMe, 'registration-draft-ask-yes', accepted()],
    ['"Join by myself"', 'dismissRegistrationDraft', FirstScreen, 'registration-draft-join-myself', stopped()],
  ] as const)('after %s the line goes at once, and a read already in flight cannot bring it back', async (_n, method, Screen, button, draft) => {
    api.registrationDraft.mockResolvedValue(draft)
    api[method]!.mockImplementation(async () => {
      // A reader asks while the act is out, and is answered late with what was true before it.
      void client.refetchQueries({ queryKey: memberRegistrationDraftKey('p-1', 'm-1') })
      return { result: 'deleted' }
    })
    show(createElement('div', null, createElement(DraftLine), createElement(Screen)))
    await settle()
    expect(screen.getByTestId('registration-draft-line')).toBeInTheDocument()
    let late!: (d: MemberRegistrationDraft) => void
    api.registrationDraft.mockReturnValue(new Promise((r) => (late = r)))
    press(button)
    await settle()
    expect(screen.queryByTestId('registration-draft-line')).toBeNull()
    await act(async () => late(draft))
    await settle()
    expect(screen.queryByTestId('registration-draft-line')).toBeNull()
  })

  it('Submit: the line is gone before the wait for Home’s reads', async () => {
    client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), accepted())
    api.vyawasthaShulkStatus!.mockResolvedValue({ paid: false, lockInEntered: false, outstanding: [], feeOptional: true })
    api.vyawasthaShulkIntent!.mockResolvedValue({ upiUrl: 'upi://pay', tr: 'tr', amountInr: 1, vpa: 'a@b' })
    api.vyawasthaShulkSubmit!.mockResolvedValue({ lockInEntered: true, outstanding: [] })
    show(createElement(Payment))
    await settle()
    press('payment-skip-cta')
    await settle()
    expect(client.getQueryData(memberRegistrationDraftKey('p-1', 'm-1'))).toEqual(GONE)
    expect(mock.replace).toHaveBeenCalledWith('/(tabs)')
  })
})

describe('the steps open filled in (AC9)', () => {
  const NOMINEES = [{ name: 'Ramesh Kumar', relationship: 'spouse' as const, mobile: '9812300000' }, { name: 'Gita Devi', relationship: 'mother' as const, mobile: '9812300001', address: 'Ward 4' }]
  const full = accepted({ personName: 'Sunita Devi', dateOfBirth: '1980-04-05', designation: 'Head Teacher', nominees: NOMINEES, workplace: { request: { choice: 'retired', district: 'Patna', startedOn: '2020-03-31' }, summary: null } })
  const MARK = w('filled_by', { name: NAME })
  const values = () => [...document.querySelectorAll('input')].map((i) => i.value)

  it('nominees: both, editable, marked, and sent through today’s route', async () => {
    api.registrationDraft.mockResolvedValue(full)
    api.nomineesDeclare!.mockResolvedValue({})
    show(createElement(Nominees))
    await settle()
    expect(values()).toEqual(['Ramesh Kumar', '9812300000', '', 'Gita Devi', '9812300001', 'Ward 4'])
    expect(document.body).toHaveTextContent(MARK)
    expect(document.querySelector('[data-scroll]')).not.toBeNull()
    fireEvent.change(document.querySelectorAll('input')[0]!, { target: { value: 'Ramesh K Kumar' } })
    fireEvent.click(screen.getByLabelText(t('nominees.submit', undefined, { locale: 'en' })))
    await settle()
    expect(api.nomineesDeclare).toHaveBeenCalledWith({ nominees: [{ ...NOMINEES[0], name: 'Ramesh K Kumar' }, NOMINEES[1]] })
  })

  it('the typed identity step and the photo flow: the name and the date as people write it; what the person typed wins', async () => {
    api.registrationDraft.mockResolvedValue(full)
    api.kycManualSubmit!.mockResolvedValue({})
    show(createElement(Kyc))
    await settle()
    // The choice stays first, DigiLocker first in it.
    expect(document.querySelectorAll('button')[0]).toHaveTextContent(t('kyc.digilocker_cta', undefined, { locale: 'en' }))
    expect(document.body).not.toHaveTextContent(MARK)
    fireEvent.click(byLabel('kyc.manual_cta'))
    expect(values()).toEqual(['Sunita Devi', '05-04-1980'])
    expect(document.body).toHaveTextContent(MARK)
    fireEvent.change(byLabel('kyc.manual_name'), { target: { value: 'Sunita Kumari' } })
    expect(values()).toEqual(['Sunita Kumari', '05-04-1980'])
    fireEvent.click(byLabel('kyc.documents_instead'))
    await settle()
    expect(screen.getByTestId('documents')).toHaveAttribute('data-details', JSON.stringify(['Sunita Devi', '05-04-1980']))
  })

  it('the designation: only when the person has none of their own, and never over what they typed', async () => {
    api.registrationDraft.mockResolvedValue(full)
    show(createElement(Designation))
    await settle()
    expect(values()).toEqual(['Head Teacher'])
    expect(document.body).toHaveTextContent(MARK)
    cleanup()
    api.lifeEventsDesignation!.mockResolvedValue({ designation: 'Clerk' })
    show(createElement(Designation))
    await settle()
    expect(values()).toEqual(['Clerk'])
    expect(document.body).not.toHaveTextContent(MARK)
    cleanup()
    api.lifeEventsDesignation!.mockResolvedValue({ designation: null })
    let late!: (d: MemberRegistrationDraft) => void
    api.registrationDraft.mockReturnValue(new Promise((r) => (late = r)))
    show(createElement(Designation))
    fireEvent.change(screen.getByTestId('designation-field'), { target: { value: 'Principal' } })
    await act(async () => late(full))
    await settle()
    expect(values()).toEqual(['Principal'])
    cleanup()
    api.lifeEventsDesignation!.mockRejectedValue(new Error('down')) // "none" is not known, so nothing is filled in
    api.registrationDraft.mockResolvedValue(full)
    show(createElement(Designation))
    await settle()
    expect(values()).toEqual([''])
  })

  it('the workplace opens on the date step, filled in and marked', async () => {
    api.registrationDraft.mockResolvedValue(full)
    show(createElement(Workplace))
    await settle()
    expect(values()).toEqual(['31-03-2020'])
    expect(document.body).toHaveTextContent(MARK)
  })

  it.each<[string, () => void]>([
    ['none', () => api.registrationDraft.mockResolvedValue(GONE)],
    ['undecided', () => api.registrationDraft.mockResolvedValue(undecided())],
    ['stopped', () => api.registrationDraft.mockResolvedValue(stopped())],
    ['a failure', () => api.registrationDraft.mockRejectedValue(new ApiError(503, 'registration_draft.decrypt_unavailable', 'x'))],
    ['a section the person already sent', () => api.registrationDraft.mockResolvedValue(accepted())],
    ['a failure over an older good answer', () => {
      client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), full)
      api.registrationDraft.mockRejectedValue(new Error('down'))
    }],
  ])('%s: every step opens EMPTY, unmarked, exactly as today', async (_n, arrange) => {
    for (const Step of [Nominees, Designation, Workplace]) {
      arrange()
      show(createElement(Step))
      await settle()
      expect(values().filter(Boolean)).toEqual([])
      expect(document.querySelectorAll('button').length).toBeGreaterThan(0)
      expect(document.body).not.toHaveTextContent(MARK)
      cleanup()
    }
  })

  it('a read that never answers holds a step for 5 seconds, no longer', async () => {
    vi.useFakeTimers()
    api.registrationDraft.mockReturnValue(new Promise(() => undefined))
    show(createElement(Nominees))
    await act(() => vi.advanceTimersByTimeAsync(DRAFT_READ_TIMEOUT_MS - 100))
    expect(document.querySelector('input')).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(200))
    expect(document.querySelectorAll('input').length).toBeGreaterThan(0)
  })

  it('an older answer is not used: the step waits for its own (after Continue the first step is filled in)', async () => {
    client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), undecided())
    api.registrationDraft.mockResolvedValue(full)
    show(createElement('div', null, createElement(DraftLine), createElement(Nominees)))
    await settle()
    expect(values()[0]).toBe('Ramesh Kumar')
  })

  it('"This wasn’t me" while a step is open empties it', async () => {
    api.registrationDraft.mockResolvedValue(full)
    show(createElement(Nominees))
    await settle()
    act(() => void client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), GONE))
    await settle()
    expect(values()).toEqual(['', '', ''])
    expect(document.body).not.toHaveTextContent(MARK)
  })
})

describe('the person’s own answers and agreements (I1, I14)', () => {
  it('with a draft accepted, the health form is empty, its acknowledgement and the terms are unticked, and neither is marked as filled in', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ personName: 'Sunita Devi', designation: 'Head Teacher' }))
    api.medicalImaList!.mockResolvedValue({ version: 'v', conditions: [{ code: 'ckd', labelEn: 'Kidney disease', labelHi: 'गुर्दा रोग' }], ackText: { en: 'I understand.', hi: 'समझा।' } })
    api.memberTerms!.mockResolvedValue({ tcVersionId: 'v', version: 1, html: '<p>Terms</p>' })
    for (const Step of [Medical, Terms]) {
      show(createElement(Step))
      await settle()
      expect(document.body.textContent, 'the control: the form is really on screen').toContain('☐')
      expect(document.body.textContent).not.toContain('☑')
      expect([...document.querySelectorAll('input')].map((i) => i.value).filter(Boolean)).toEqual([])
      expect(screen.queryByTestId('registration-draft-filled-by')).toBeNull()
      cleanup()
    }
  })
})

describe('signing in, and the phone’s disk (AC6, AC17)', () => {
  async function signIn(): Promise<void> {
    mock.params = { mobile: '+919812345678' }
    api.verifyOtp!.mockResolvedValue({ sessionType: 'signup_continuation', signupContinuationToken: 'x' })
    api.signupCreate!.mockResolvedValue({ memberId: 'm-1' })
    show(createElement(Otp))
    fireEvent.click(screen.getByText(t('auth.verify', undefined, { locale: 'en' })))
    await settle()
  }
  it.each<[string, () => void, string]>([
    ['one to decide on', () => api.registrationDraft.mockResolvedValue(undecided()), '/(signup)/started-for-you'],
    ['one the worker stopped', () => api.registrationDraft.mockResolvedValue(stopped()), '/(signup)/started-for-you'],
    ['none', () => undefined, '/(signup)/tc'],
    ['a read that fails', () => api.registrationDraft.mockRejectedValue(new Error('down')), '/(signup)/tc'],
  ])('a first sign-in with %s opens the right screen, and never "signup failed"', async (_n, arrange, href) => {
    arrange()
    await signIn()
    expect(mock.replace.mock.calls).toEqual([[href]])
    expect(document.body).not.toHaveTextContent(t('signup.error_generic', undefined, { locale: 'en' }))
    expect(mock.signIn.mock.invocationCallOrder[0]).toBeLessThan(api.registrationDraft.mock.invocationCallOrder[0]!)
  })

  it('a loaded draft, a failed act and the "gone" write: the REAL dehydrate options keep none of them', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ personName: 'Sunita Devi' }))
    api.refuseRegistrationDraft.mockRejectedValueOnce(new Error('down')).mockResolvedValue({ result: 'deleted' })
    show(createElement(NotMe))
    await settle()
    press('registration-draft-ask-yes')
    await settle()
    expect(JSON.stringify(client.getQueryCache().getAll().map((q) => q.state.data))).toContain('Sunita Devi') // control
    const kept = () => dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS)
    expect(kept()).toEqual({ mutations: [], queries: [] })
    press('registration-draft-ask-yes')
    await settle()
    expect(client.getQueryData(memberRegistrationDraftKey('p-1', 'm-1'))).toEqual(GONE)
    expect(kept()).toEqual({ mutations: [], queries: [] })
  })
})

// Code review, 2026-12-29 (chunk C) — the faults the first round of screen tests did not see.
describe('an act is over only when the draft has been read again', () => {
  it('Continue: the buttons stay off and "Please wait" is spoken until then; "This wasn’t me" cannot open meanwhile', async () => {
    let late!: (d: MemberRegistrationDraft) => void
    api.registrationDraft.mockResolvedValueOnce(undecided()).mockReturnValue(new Promise((r) => (late = r)))
    api.acceptRegistrationDraft.mockResolvedValue({ result: 'accepted' })
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-continue')
    await settle()
    expect(screen.getByTestId('registration-draft-continue')).toBeDisabled()
    expect(screen.getByTestId('registration-draft-not-me-cta')).toBeDisabled()
    expect(mock.announce).toHaveBeenCalledWith(w('working'))
    await act(async () => late(accepted()))
    await settle()
    expect(mock.replace.mock.calls).toEqual([['/(signup)/tc']])
  })

  it('Continue answered "stopped" and the screen cannot be read: said as not done, ⛔ gone on as accepted', async () => {
    api.registrationDraft.mockResolvedValueOnce(undecided()).mockRejectedValue(new TypeError('Network request failed'))
    api.acceptRegistrationDraft.mockResolvedValue({ result: 'stopped' })
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-continue')
    await settle()
    expect(mock.replace).not.toHaveBeenCalled()
    expect(document.body).toHaveTextContent(w('act_failed'))
  })

  it('"This wasn’t me": "Please wait" is spoken while it runs', async () => {
    api.registrationDraft.mockResolvedValue(undecided())
    api.refuseRegistrationDraft.mockReturnValue(new Promise(() => undefined))
    show(createElement(NotMe))
    await settle()
    press('registration-draft-ask-yes')
    await settle()
    expect(mock.announce).toHaveBeenCalledWith(w('working'))
  })

  it('"Join by myself" after the worker restarted it: the live draft is shown, ⛔ "This did not work"', async () => {
    api.registrationDraft.mockResolvedValueOnce(stopped()).mockResolvedValue(undecided())
    api.dismissRegistrationDraft.mockRejectedValue(new ApiError(409, 'registration_draft.not_stopped', 'x'))
    show(createElement(FirstScreen))
    await settle()
    press('registration-draft-join-myself')
    await settle()
    expect(screen.getByTestId('registration-draft-continue')).toBeEnabled()
    expect(document.body).not.toHaveTextContent(w('act_failed'))
    expect(mock.replace).not.toHaveBeenCalled()
  })
})

describe('after "This wasn’t me" only what the person typed stays', () => {
  it('the typed identity step: an edited name stays, the worker’s date of birth goes with the draft', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ personName: 'Sunita Devi', dateOfBirth: '1980-04-05' }))
    show(createElement(Kyc))
    await settle()
    fireEvent.click(byLabel('kyc.manual_cta'))
    fireEvent.change(byLabel('kyc.manual_name'), { target: { value: 'Sunita Kumari' } })
    act(() => void client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), GONE))
    await settle()
    expect([...document.querySelectorAll('input')].map((i) => i.value)).toEqual(['Sunita Kumari', ''])
    expect(screen.queryByTestId('registration-draft-filled-by')).toBeNull()
  })
})

describe('the filled-in workplace', () => {
  const wp = (key: string) => t(key, undefined, { locale: 'en', namespace: 'workplace' })
  const tap = (label: string) => fireEvent.click(screen.getByText(label, { selector: 'button, button *' }))
  const date = () => (document.querySelector('input') as HTMLInputElement).value

  it('a date never crosses between "started" and "retired", however the person goes back and forth; a step chosen anew is unmarked', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ workplace: { request: { choice: 'retired', district: 'Patna', startedOn: '2020-03-31' }, summary: null } }))
    show(createElement(Workplace))
    await settle()
    expect(date()).toBe('31-03-2020')
    tap(wp('back'))
    tap(wp('not_listed'))
    // Both fields are empty and the person's to type.
    expect(screen.queryByTestId('registration-draft-filled-by')).toBeNull()
    fireEvent.change(screen.getByLabelText(wp('typed_name_label')), { target: { value: 'Made Up School' } })
    tap(wp('continue'))
    expect(date()).toBe('')
    fireEvent.change(document.querySelector('input')!, { target: { value: '01-06-2015' } })
    tap(wp('back'))
    tap(wp('back'))
    tap(wp('retired'))
    expect(date()).toBe('')
  })

  it('the typed workplace the worker filled in is marked while it stands, and no longer once the person retypes it (AC9)', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ workplace: { request: { choice: 'not_listed', district: 'Patna', typedName: 'Made Up School', startedOn: '2015-06-01' }, summary: null } }))
    show(createElement(Workplace))
    await settle()
    expect(date()).toBe('01-06-2015')
    tap(wp('back'))
    expect(document.body).toHaveTextContent(w('filled_by', { name: NAME }))
    fireEvent.change(screen.getByLabelText(wp('typed_name_label')), { target: { value: 'Another School' } })
    expect(screen.queryByTestId('registration-draft-filled-by')).toBeNull()
  })

  it('a choice that is not on the list any more opens the list unmarked (AC9)', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ workplace: { request: { choice: 'district_only', district: 'Patna' }, summary: null } }))
    show(createElement(Workplace))
    await settle()
    expect(screen.getByTestId('workplace-prefill-changed')).toBeInTheDocument()
    expect(screen.queryByTestId('registration-draft-filled-by')).toBeNull()
  })
})

describe('a step that reads nothing itself still asks', () => {
  it('the first read failed: the next step reads again, and the line with "This wasn’t me" appears', async () => {
    api.registrationDraft.mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValue(accepted())
    mock.segments = ['(signup)', 'tc']
    const tree = () => createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: 'en' } as never, createElement(Layout)))
    const view = render(tree())
    await settle()
    expect(screen.queryByTestId('registration-draft-line')).toBeNull()
    mock.segments = ['(signup)', 'medical']
    view.rerender(tree())
    await settle()
    expect(screen.getByTestId('registration-draft-line')).toBeInTheDocument()
  })
})

describe('the photos a field worker took (Story 13.9a; AC4, AC5, AC9, AC16)', () => {
  const photoName = (k: string, locale: 'hi' | 'en' = 'en') => w(`photo_${k}`, undefined, locale)
  const KYC = (key: string, params?: Record<string, string>, locale: 'hi' | 'en' = 'en') => t(key, params, { locale })
  const signal = () => screen.getByTestId('documents').getAttribute('data-photos')
  async function openPhotos(): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: KYC('kyc.documents_cta') }))
    await settle()
  }

  it.each([
    ['hi', ['selfie']],
    ['en', ['pan_card', 'aadhaar_masked', 'selfie']],
  ] as const)('[%s] the first screen names %s in a sentence of their own; with none there is no sentence', async (locale, kinds) => {
    api.registrationDraft.mockResolvedValue(undecided({ sections: { ...NONE, workplace: true, ...Object.fromEntries(kinds.map((k) => [k, true])) } }))
    show(createElement(FirstScreen), locale)
    await settle()
    expect(screen.getByTestId('registration-draft-photos')).toHaveTextContent(w('photos_taken', { name: NAME, photos: kinds.map((k) => photoName(k, locale)).join(', ') }, locale))
    expect(screen.getByTestId('registration-draft-sections')).toHaveTextContent(w('sections_filled', { name: NAME, sections: w('section_workplace', undefined, locale) }, locale))
    cleanup()
    api.registrationDraft.mockResolvedValue(undecided({ sections: { ...NONE, workplace: true } }))
    show(createElement(FirstScreen), locale)
    await settle()
    expect(screen.queryByTestId('registration-draft-photos')).toBeNull()
  })

  it.each(['hi', 'en'] as const)('[%s] the choice says they are there, and what DigiLocker does is all it says of DigiLocker', async (locale) => {
    api.registrationDraft.mockResolvedValue(accepted({ photos: ['pan_card'] }))
    show(createElement(Kyc), locale)
    await settle()
    expect(screen.getByTestId('kyc-draft-photos')).toHaveTextContent(KYC('kyc.draft_photos', { name: NAME }, locale))
    const line = KYC('kyc.consent_explainer', undefined, locale)
    expect(document.body).toHaveTextContent(line)
    expect(line).not.toMatch(/only read|केवल/)
  })

  it('no such line with none left, with no draft, or where photos are closed', async () => {
    for (const [draft, open] of [[accepted(), true], [GONE, true], [accepted({ photos: ['pan_card'] }), false]] as const) {
      api.registrationDraft.mockResolvedValue(draft)
      api.kycStatus!.mockResolvedValue({ manualFallbackEnabled: open })
      show(createElement(Kyc))
      await settle()
      expect(screen.queryByTestId('kyc-draft-photos')).toBeNull()
      cleanup()
      client.clear()
    }
  })

  it('the photo step is told what the draft read knows: listed, none, failed, not answered yet', async () => {
    for (const [answer, expected] of [
      [() => Promise.resolve(accepted({ photos: ['selfie'] })), 'true/false/true'],
      [() => Promise.resolve(accepted()), 'false/false/true'],
      [() => Promise.resolve(GONE), 'false/false/true'],
      [() => Promise.reject(new ApiError(500, 'x', 'x')), 'true/false/true'],
      [() => new Promise<never>(() => undefined), 'true/false/true'],
    ] as const) {
      api.registrationDraft.mockImplementation(answer)
      show(createElement(Kyc))
      await settle()
      await openPhotos()
      expect(signal()).toBe(expected)
      cleanup()
      client.clear()
    }
  })

  it('gone means it was there and is not: here, and under "This wasn’t me", whose screen is the one in front; one that cannot be read is not gone', async () => {
    api.registrationDraft.mockResolvedValue(accepted({ photos: ['selfie'] }))
    show(createElement(Kyc))
    await settle()
    await openPhotos()
    act(() => mock.blur())
    expect(signal()).toBe('true/false/false')
    api.registrationDraft.mockRejectedValue(new ApiError(500, 'x', 'x'))
    await act(async () => void (await client.refetchQueries()))
    await settle()
    expect(signal()).toBe('true/false/false')
    act(() => client.setQueryData(memberRegistrationDraftKey('p-1', 'm-1'), GONE))
    await settle()
    expect(signal()).toBe('false/true/false')
    act(() => mock.focus())
    expect(signal()).toBe('false/true/true')
  })
})

