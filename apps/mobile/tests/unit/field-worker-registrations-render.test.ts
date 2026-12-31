// @vitest-environment jsdom
// Story 13.9 (Task 7; AC1–AC4, AC15, AC17; I5, I13, I15; QE16) — the field worker's registration screens, executed in React DOM inside a REAL
// `<LocaleProvider>` with the REAL `t()`, REAL TanStack queries and mutations and the REAL shared forms (tamagui / react-native mocked, the worker API
// and session mocked):
//   · the list: name, dates, which parts are filled and which are needed, the text's line only while undecided; accepted, stopped; the errors;
//   · the start: the number typed twice, the first box hidden (Story 13.9a, AC15), the name rules, one line for a number that cannot be used, one key per
//     payload (kept after an unknown answer, new after a refusal);
//   · one registration: its parts, "already started", the person has it now, Stop asks once;
//   · each part saves through the WORKER's session, never the member's; a saved part opens empty and says so;
//   · nothing of it reaches the phone's storage: the REAL dehydrate options over a loaded list and a failed save.
// jsdom cannot prove focus, layout at font 2.0 or TalkBack: the emulator pass does (Task 14).
import '@testing-library/jest-dom/vitest'
import { createElement, useEffect, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { dehydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { RegistrationDraftLine } from '@twt/contracts'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settleWith } from './_settle'

const mock = vi.hoisted(() => ({
  registrations: vi.fn(),
  startRegistration: vi.fn(),
  saveRegistrationSection: vi.fn(),
  stopRegistration: vi.fn(),
  registrationDistricts: vi.fn(),
  registrationWorkplaces: vi.fn(),
  member: vi.fn(),
  announce: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  setParams: vi.fn(),
  params: {} as Record<string, string>,
}))

vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined, getAllKeys: () => [] } }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ workerSession: { fieldWorkerId: 'w-1' } }) }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: null }) }))
// Any member call from a worker's screen is a failure (TR17): every method is the same spy.
vi.mock('../../lib/member-api', () => ({ memberAuth: new Proxy({}, { get: () => mock.member }) }))
vi.mock('../../lib/field-worker-api', () => ({
  fieldWorkerApi: {
    registrations: mock.registrations,
    startRegistration: mock.startRegistration,
    saveRegistrationSection: mock.saveRegistrationSection,
    stopRegistration: mock.stopRegistration,
    registrationDistricts: mock.registrationDistricts,
    registrationWorkplaces: mock.registrationWorkplaces,
  },
}))
vi.mock('../../components/life-events/NomineeMarkControl', () => ({ NomineeMarkControl: () => null }))
vi.mock('../../components/known-people/known-people-cache', () => ({ invalidateKnownPeoplePrompts: vi.fn() }))
vi.mock('expo-router', () => ({
  useRouter: () => ({ back: mock.back, replace: mock.replace, push: mock.push, setParams: mock.setParams, canGoBack: () => true }),
  useLocalSearchParams: () => mock.params,
  useFocusEffect: (fn: () => void) => useEffect(fn, [fn]),
}))
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
vi.mock('@tamagui/lucide-icons-2', () => ({ CheckCircle: () => null, Circle: () => null }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', { 'data-scroll': '' }, children),
    Platform: { OS: 'android' },
    AccessibilityInfo: { announceForAccessibility: mock.announce },
  }
})
vi.mock('@shopify/flash-list', async () => {
  const { createElement, Fragment } = await import('react')
  return {
    FlashList: ({ data, renderItem, keyExtractor }: { data: unknown[]; renderItem: (a: { item: unknown }) => ReactNode; keyExtractor: (i: unknown) => string }) =>
      createElement('div', null, data.map((item) => createElement(Fragment, { key: keyExtractor(item) }, renderItem({ item })))),
  }
})
vi.mock('tamagui', async () => {
  const { createElement, forwardRef } = await import('react')
  type P = {
    children?: ReactNode
    testID?: string
    onPress?: () => void
    disabled?: boolean
    accessibilityRole?: string
    accessibilityLabel?: string
    value?: string
    onChangeText?: (v: string) => void
    onBlur?: () => void
  }
  const attrs = (p: P) => ({ 'data-testid': p.testID, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const container = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: container, XStack: container, View: container, Paragraph: container, Text: container, H1: container, H2: container,
    Spinner: (p: P) => createElement('div', { 'data-testid': p.testID ?? 'spinner' }),
    Button: (p: P) => createElement('button', { ...attrs(p), role: undefined, onClick: p.onPress, disabled: p.disabled }, p.children),
    Input: forwardRef<HTMLInputElement, P & { secureTextEntry?: boolean; keyboardType?: string; autoComplete?: string; importantForAutofill?: string }>((p, ref) =>
      createElement('input', {
        ref, type: p.secureTextEntry ? 'password' : 'text', 'data-keyboard': p.keyboardType, 'data-autofill': `${p.autoComplete}/${p.importantForAutofill}`,
        'data-testid': p.testID, 'aria-label': p.accessibilityLabel, value: p.value, disabled: p.disabled, onBlur: p.onBlur, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value),
      }),
    ),
  }
})

const { ApiError } = await import('@twt/api-client')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const { PEER_REQUEST_DEHYDRATE_OPTIONS } = await import('../../components/peer-request/peer-request-cache')
const { default: ListScreen } = await import('../../app/(field-worker)/field-worker/registrations/index')
const { default: StartScreen } = await import('../../app/(field-worker)/field-worker/registrations/start')
const { default: DraftScreen } = await import('../../app/(field-worker)/field-worker/registrations/draft')
const { default: SectionScreen } = await import('../../app/(field-worker)/field-worker/registrations/section')

const fw = (key: string, params?: Record<string, string>, locale: 'hi' | 'en' = 'en') => t(key, params, { locale, namespace: 'field_worker_app' })
const common = (key: string) => t(key, undefined, { locale: 'en' })
const settle = settleWith(() => client)
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const NONE = { details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false }
const line = (n: number, over: Partial<RegistrationDraftLine> = {}): RegistrationDraftLine => ({
  draftId: id(n),
  state: 'undecided',
  personName: `Person ${'ABCDEFG'[n - 1]}`,
  // 20:00 UTC on the 1st is the 2nd in India: a day taken from the UTC date would be wrong.
  startedAt: '2026-12-01T20:00:00.000Z',
  expiresAt: '2026-12-31T20:00:00.000Z',
  sections: NONE,
  text: 'sent',
  ...over,
})
const answer = { draftId: id(1), startedAt: '2026-12-01T20:00:00.000Z', expiresAt: '2026-12-31T20:00:00.000Z', sections: NONE, existing: false }
const apiError = (status: number, code: string) => new ApiError(status, code, 'server words')
let client: QueryClient
function show(screenOf: () => ReactNode, locale: 'hi' | 'en' = 'en') {
  client = new QueryClient()
  return render(createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: locale } as never, createElement(screenOf as never))))
}
const type = (testId: string, value: string) => fireEvent.change(screen.getByTestId(testId), { target: { value } })
const press = (testId: string) => fireEvent.click(screen.getByTestId(testId))
const said = (text: string) => mock.announce.mock.calls.filter(([x]) => x === text).length

beforeEach(() => {
  for (const f of Object.values(mock)) if (typeof f === 'function') (f as ReturnType<typeof vi.fn>).mockReset()
  mock.params = {}
  mock.registrations.mockResolvedValue({ items: [line(1)], nextCursor: null, photosOpen: false })
  mock.registrationDistricts.mockResolvedValue({ items: [{ district: 'Patna' }], nextCursor: null, hasMore: false, hasList: true })
})
afterEach(() => {
  expect(mock.member, 'a worker screen never calls the member API').not.toHaveBeenCalled()
  cleanup()
})

describe('the list (AC4)', () => {
  it.each(['hi', 'en'] as const)('[%s] a name, both days in Indian time, each part filled or needed, and the text line only while undecided', async (locale) => {
    mock.registrations.mockResolvedValue({
      items: [
        line(1, { text: 'not_sent', sections: { ...NONE, details: true } }),
        line(2, { text: 'unsure' }),
        line(3, { text: 'sent' }),
        line(4, { state: 'accepted', text: null }),
        line(5, { state: 'stopped', personName: null, text: null }),
      ],
      nextCursor: null,
      photosOpen: false,
    })
    show(ListScreen, locale)
    await settle()
    const row = (n: number) => screen.getByTestId(`field-worker-registration-${n}`)
    expect(row(0)).toHaveTextContent('Person A')
    expect(row(0)).toHaveTextContent(fw('registrations.started_on', { date: '02-12-2026' }, locale))
    expect(row(0)).toHaveTextContent(fw('registrations.deleted_on', { date: '01-01-2027' }, locale))
    expect(row(0)).toHaveTextContent(fw('registration.filled', { section: fw('registration.details', undefined, locale) }, locale))
    expect(row(0)).toHaveTextContent(fw('registration.missing', { section: fw('registration.designation', undefined, locale) }, locale))
    expect(row(0)).toHaveTextContent(fw('registrations.text_not_sent', undefined, locale))
    expect(row(1)).toHaveTextContent(fw('registrations.text_unsure', undefined, locale))
    expect(screen.queryByTestId('field-worker-registration-2-status')).toBeNull()
    expect(row(3)).toHaveTextContent(fw('registrations.accepted', undefined, locale))
    // Stopped: the dates and the word, ⛔ a name, ⛔ parts, ⛔ a way in.
    expect(row(4)).toHaveTextContent(fw('registrations.stopped', undefined, locale))
    expect(screen.queryByTestId('field-worker-registration-4-details')).toBeNull()
    expect(['0', '1', '2', '3', '4'].filter((n) => screen.queryByTestId(`field-worker-registration-${n}-open`) !== null)).toEqual(['0', '1', '2'])
  })

  it('empty, offline, switched off: each says so and is spoken; offline shows no saved names', async () => {
    mock.registrations.mockResolvedValueOnce({ items: [], nextCursor: null, photosOpen: false })
    show(ListScreen)
    await settle()
    expect(said(fw('registrations.empty'))).toBe(1)
    cleanup()
    mock.registrations.mockRejectedValueOnce(new TypeError('Network request failed'))
    show(ListScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registrations-error')).toHaveTextContent(fw('registrations.needs_network'))
    expect(said(fw('registrations.needs_network'))).toBe(1)
    cleanup()
    mock.registrations.mockRejectedValueOnce(apiError(404, 'registration_draft.not_available'))
    show(ListScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registrations-unavailable')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-registrations-start')).toBeNull()
  })

  it('"Show more" asks for the next page once; a failure keeps the rows', async () => {
    mock.registrations.mockResolvedValueOnce({ items: [line(1)], nextCursor: 'c1', photosOpen: false })
    show(ListScreen)
    await settle()
    mock.registrations.mockRejectedValueOnce(new TypeError('Network request failed'))
    press('field-worker-registrations-more')
    await settle()
    expect(mock.registrations).toHaveBeenLastCalledWith('c1')
    expect(screen.getByTestId('field-worker-registration-0')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-registrations-more-error')).toBeInTheDocument()
    mock.registrations.mockResolvedValueOnce({ items: [line(2)], nextCursor: null, photosOpen: false })
    press('field-worker-registrations-more')
    await settle()
    expect(screen.getByTestId('field-worker-registration-1')).toHaveTextContent('Person B')
    expect(screen.queryByTestId('field-worker-registrations-more')).toBeNull()
  })
})

describe('starting one (AC1, AC2; Story 13.9a AC15, P10)', () => {
  const HIDDEN = 'field-worker-registration-mobile'
  const SHOWN = 'field-worker-registration-mobile-confirm'
  const GO = 'field-worker-registration-start-cta'
  const boxes = () => [screen.getByTestId(HIDDEN), screen.getByTestId(SHOWN), screen.getByTestId('field-worker-registration-name')].map((x) => (x as HTMLInputElement).value)
  function fill(first = '98123 45678', second = first, name = 'Sunita Devi'): void {
    type(HIDDEN, first)
    type(SHOWN, second)
    type('field-worker-registration-name', name)
  }
  async function pressed(first?: string, second?: string, name?: string): Promise<void> {
    show(StartScreen)
    fill(first, second, name)
    press(GO)
    await settle()
  }

  it.each(['hi', 'en'] as const)('[%s] two number boxes: the first shows dots and nothing offers to save it, the second shows the digits', (locale) => {
    show(StartScreen, locale)
    expect(screen.getByTestId(HIDDEN)).toHaveAttribute('type', 'password')
    expect(screen.getByTestId(HIDDEN)).toHaveAttribute('data-keyboard', 'number-pad') // Android does not hide a `phone-pad` one
    expect(screen.getByTestId(HIDDEN)).toHaveAttribute('data-autofill', 'off/no')
    expect(screen.getByTestId(HIDDEN)).toHaveAttribute('aria-label', fw('registration.mobile_label', undefined, locale))
    expect(screen.getByTestId(SHOWN)).toHaveAttribute('type', 'text')
    expect(screen.getByTestId(SHOWN)).toHaveAttribute('aria-label', fw('registration.mobile_confirm_label', undefined, locale))
  })

  it.each([['98123 45678', '98123 45678'], ['+91 98123 45678', '9812345678'], ['9812345678', '०९८१२३४५६७८'.slice(1)]])('%s and %s are the same: it starts at once, with nothing to confirm, one press one start', async (first, second) => {
    mock.startRegistration.mockResolvedValue(answer)
    show(StartScreen)
    fill(first, second)
    press(GO)
    press(GO)
    await settle()
    expect(mock.startRegistration.mock.calls).toEqual([[{ mobile: '+919812345678', personName: 'Sunita Devi' }, expect.any(String)]])
    expect(mock.replace).toHaveBeenCalledTimes(1)
    expect(mock.replace).toHaveBeenCalledWith({ pathname: '/(field-worker)/field-worker/registrations/draft', params: { draftId: id(1) } })
    expect(said(fw('registration.starting'))).toBe(1)
  })

  it.each([
    ['another number', '9812345678', '9812345679', 'registration.mobile_mismatch'],
    ['the second left empty', '9812345678', '', 'registration.mobile_mismatch'],
    ['the first left empty', '', '9812345678', 'registration.mobile_mismatch'],
    ['a number and half of it', '9812345678', '98123', 'registration.mobile_mismatch'],
    ['two different halves', '98123', '98124', 'registration.mobile_mismatch'],
    ['the same half twice', '98123', '98 123', 'registration.mobile_invalid'],
    ['a number no phone in India has, twice', '1234567890', '1234567890', 'registration.mobile_invalid'],
    ['both left empty', '', ' ', 'registration.mobile_invalid'],
  ])('%s: nothing is sent, BOTH boxes are emptied, the first has the focus, the name stays; said every time', async (_what, first, second, key) => {
    await pressed(first, second)
    expect(boxes()).toEqual(['', '', 'Sunita Devi'])
    expect(document.activeElement).toBe(screen.getByTestId(HIDDEN))
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw(key))
    // Above the boxes: the keyboard is open and covers what is under them (the emulator pass).
    expect(screen.getByTestId('field-worker-registration-error').compareDocumentPosition(screen.getByTestId(HIDDEN)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fill(first, second)
    expect(screen.queryByTestId('field-worker-registration-error')).toBeNull()
    press(GO)
    await settle()
    expect(said(fw(key))).toBe(2)
    expect(mock.startRegistration).not.toHaveBeenCalled()
  })

  it.each([
    ['  ', 'registration.name_required'],
    ['सुनीता देवी', 'registration.name_english'], // TR18: a name the identity step would refuse
  ])('a mistake in the name (%s) keeps the numbers, also when they are not the same', async (name, key) => {
    await pressed('9812345678', '9812345679', name)
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw(key))
    expect(boxes()).toEqual(['9812345678', '9812345679', name])
    expect(mock.startRegistration).not.toHaveBeenCalled()
  })

  it('one the worker already started opens with that said', async () => {
    mock.startRegistration.mockResolvedValue({ ...answer, existing: true })
    await pressed()
    expect(mock.replace.mock.calls[0]![0].params).toEqual({ draftId: id(1), existing: '1' })
  })

  it.each([
    [409, 'registration_draft.number_unavailable', 'registration.error_number'],
    [429, 'registration_draft.limit_reached', 'registration.error_limit'],
    [429, 'rate_limit.exceeded', 'registration.error_attempts'],
    [503, 'registration_draft.text_unavailable', 'registration.error_text'],
    [409, 'registration_draft.pariwar_not_open', 'registration.error_pariwar'],
  ])('%s %s has its own words, never the server’s; the boxes stay and the next press takes a new key', async (status, code, key) => {
    mock.startRegistration.mockRejectedValue(apiError(status, code))
    await pressed()
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw(key))
    expect(document.body.textContent).not.toContain('server words')
    expect(boxes()).toEqual(['98123 45678', '98123 45678', 'Sunita Devi'])
    press(GO)
    await settle()
    const keys = mock.startRegistration.mock.calls.map((c) => c[1])
    expect(new Set(keys).size).toBe(2)
    expect(said(fw(key))).toBe(2)
  })

  it.each([
    ['a timeout', () => new CallTimeoutError(), 'registration.error_unknown'],
    ['a lost connection', () => new TypeError('Network request failed'), 'registration.error_unknown'],
    ['a busy service', () => apiError(503, 'something.else'), 'registration.error_busy'],
  ])('after %s the boxes keep what was typed and the SAME press goes out under the SAME key', async (_name, error, key) => {
    mock.startRegistration.mockRejectedValueOnce(error()).mockResolvedValueOnce(answer)
    await pressed()
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw(key))
    press(GO)
    await settle()
    expect(mock.startRegistration.mock.calls[1]).toEqual(mock.startRegistration.mock.calls[0])
    expect(mock.replace).toHaveBeenCalledTimes(1)
  })
})

describe('the photos on the list and on the registration (Story 13.9a, AC4, AC13)', () => {
  const photo = (k: string, added: boolean, locale: 'hi' | 'en' = 'en') => fw(`registration_photo.${added ? 'added' : 'not_added'}`, { photo: fw(`registration_photo.name_${k}`, undefined, locale) }, locale)
  const page = (l: RegistrationDraftLine, photosOpen = true) => mock.registrations.mockResolvedValue({ items: [l], nextCursor: null, photosOpen })

  it('a row names the photos that are there, never one that is not; nothing once the person has it', async () => {
    page(line(1, { sections: { ...NONE, selfie: true } }))
    show(ListScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registration-0')).toHaveTextContent(photo('selfie', true))
    expect(document.body.textContent).not.toContain(fw('registration_photo.name_pan_card'))
    cleanup()
    page(line(1, { state: 'accepted', text: null, sections: { ...NONE, selfie: true } }))
    show(ListScreen)
    await settle()
    expect(document.body.textContent).not.toContain(fw('registration_photo.name_selfie'))
  })

  it.each(['hi', 'en'] as const)('[%s] the registration: three optional photos, added or not added, never "needed"; each opens its own screen', async (locale) => {
    mock.params = { draftId: id(1) }
    page(line(1, { sections: { ...NONE, pan_card: true } }))
    show(DraftScreen, locale)
    await settle()
    const group = screen.getByTestId('field-worker-registration-photos')
    expect(group).toHaveTextContent(fw('registration_photo.heading', undefined, locale))
    expect(group).toHaveTextContent(fw('registration_photo.note', undefined, locale))
    for (const k of ['pan_card', 'aadhaar_masked', 'selfie']) expect(group).toHaveTextContent(photo(k, k === 'pan_card', locale))
    press('field-worker-registration-open-aadhaar_masked')
    // Code review: the reason the camera last closed goes with the visit, so it is not shown again and is said again if it happens again.
    expect(mock.setParams).toHaveBeenCalledWith({ ended: undefined })
    expect(mock.push).toHaveBeenCalledWith({ pathname: '/(field-worker)/field-worker/registrations/photo', params: { draftId: id(1), kind: 'aadhaar_masked' } })
  })

  it('"not available" stays while the list cannot be read again, although photos were open at the last good read', async () => {
    mock.params = { draftId: id(1), ended: 'registration_draft.not_available' }
    page(line(1))
    show(DraftScreen)
    await settle()
    expect(screen.queryByTestId('field-worker-registration-photo-ended')).toBeNull() // read again, and open: over with
    mock.registrations.mockRejectedValue(apiError(404, 'registration_draft.not_available'))
    await act(async () => {
      await client.refetchQueries()
    })
    await settle()
    expect(screen.getByTestId('field-worker-registration-photo-ended')).toHaveTextContent(fw('registrations.unavailable'))
  })

  it('no photo part where photos are closed, nor once the person has it', async () => {
    mock.params = { draftId: id(1) }
    for (const [l, open] of [[line(1), false], [line(1, { state: 'accepted', text: null }), true]] as const) {
      page(l, open)
      show(DraftScreen)
      await settle()
      expect(screen.queryByTestId('field-worker-registration-photos')).toBeNull()
      cleanup()
    }
  })

  it.each([
    ['registration_draft.already_accepted', 'registration.error_accepted'],
    ['registration_draft.not_found', 'registration.error_gone'],
    ['registration_draft.not_available', 'registrations.unavailable'],
    ['registration_draft.photos_closed', 'registration_photo.closed'],
  ])('the camera closed by itself (%s): the registration says why, once', async (ended, key) => {
    mock.params = { draftId: id(1), ended }
    if (ended === 'registration_draft.already_accepted') page(line(1, { state: 'accepted', text: null }))
    else if (ended === 'registration_draft.not_found') mock.registrations.mockResolvedValue({ items: [], nextCursor: null, photosOpen: true })
    else page(line(1), false)
    show(DraftScreen)
    await settle()
    expect(document.body.textContent!.split(fw(key)).length - 1).toBe(1)
    expect(said(fw(key))).toBe(1)
  })
})

describe('one registration (AC3, AC4; QE5, QE6)', () => {
  it('opens each part; says what is not kept and that their answers are theirs', async () => {
    mock.params = { draftId: id(1), existing: '1' }
    show(DraftScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registration-existing')).toBeInTheDocument()
    expect(document.body).toHaveTextContent(fw('registration.unsaved_note'))
    expect(document.body).toHaveTextContent(fw('registration.own_answers'))
    press('field-worker-registration-open-designation')
    expect(mock.push).toHaveBeenCalledWith({ pathname: '/(field-worker)/field-worker/registrations/section', params: { draftId: id(1), section: 'designation' } })
  })

  it('looks on later pages for one started long ago, and says when it is not there', async () => {
    mock.params = { draftId: id(7) }
    mock.registrations.mockReset().mockResolvedValueOnce({ items: [line(1)], nextCursor: 'c1', photosOpen: false }).mockResolvedValueOnce({ items: [line(7)], nextCursor: null, photosOpen: false })
    show(DraftScreen)
    await settle()
    await settle()
    expect(document.body).toHaveTextContent('Person G')
    cleanup()
    mock.registrations.mockReset().mockResolvedValue({ items: [line(1)], nextCursor: null, photosOpen: false })
    show(DraftScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registration-gone')).toBeInTheDocument()
    expect(mock.registrations).toHaveBeenCalledTimes(1)
  })

  it('once the person has it, nothing opens and nothing stops', async () => {
    mock.params = { draftId: id(1) }
    mock.registrations.mockResolvedValue({ items: [line(1, { state: 'accepted', text: null })], nextCursor: null, photosOpen: false })
    show(DraftScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registration-accepted')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-registration-open-details')).toBeNull()
    expect(screen.queryByTestId('field-worker-registration-stop')).toBeNull()
  })

  it('Stop asks once, then goes back; if the person got there first it says so', async () => {
    mock.params = { draftId: id(1) }
    mock.stopRegistration.mockRejectedValueOnce(apiError(409, 'registration_draft.already_accepted'))
    show(DraftScreen)
    await settle()
    press('field-worker-registration-stop')
    expect(mock.stopRegistration).not.toHaveBeenCalled()
    press('field-worker-registration-stop-yes')
    await settle()
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw('registration.error_accepted'))
    mock.stopRegistration.mockResolvedValueOnce({})
    press('field-worker-registration-stop')
    press('field-worker-registration-stop-yes')
    await settle()
    expect(mock.back).toHaveBeenCalledTimes(1)
  })
})

describe('one part (AC3; I5)', () => {
  async function open(section: string, over: Partial<RegistrationDraftLine> = {}) {
    mock.params = { draftId: id(1), section }
    mock.registrations.mockResolvedValue({ items: [line(1, over)], nextCursor: null, photosOpen: false })
    mock.saveRegistrationSection.mockResolvedValue(answer)
    const view = show(SectionScreen)
    await settle()
    return view
  }

  it('the name and date of birth: a real date, sent as the server reads it', async () => {
    await open('details')
    type('field-worker-registration-dob', '31-02-1980')
    press('field-worker-registration-save')
    await settle()
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw('registration.dob_invalid'))
    type('field-worker-registration-dob', '05-04-1980')
    press('field-worker-registration-save')
    await settle()
    expect(mock.saveRegistrationSection.mock.calls).toEqual([[id(1), 'details', { personName: 'Person A', dateOfBirth: '1980-04-05' }, expect.any(String)]])
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it.each([['details', 'registration.replace_note_details'], ['workplace', 'registration.replace_note'], ['designation', 'registration.replace_note'], ['nominees', 'registration.replace_note']])(
    'a saved %s opens empty and says it cannot be shown again',
    async (section, key) => {
      await open(section, { sections: { ...NONE, details: true, workplace: true, designation: true, nominees: true } })
      expect(screen.getByTestId('field-worker-registration-replace-note')).toHaveTextContent(fw(key))
      // The one thing shown is the name, in the part that can correct it.
      expect([...document.querySelectorAll('input')].map((i) => i.value).filter(Boolean)).toEqual(section === 'details' ? ['Person A'] : [])
    },
  )

  it('the workplace: the worker’s own words and reads, saved to the draft', async () => {
    await open('workplace')
    expect(document.body).toHaveTextContent(fw('registration_workplace.step_title'))
    fireEvent.click(screen.getByLabelText('Patna'))
    fireEvent.click(screen.getByLabelText(fw('registration_workplace.retired')))
    fireEvent.change(screen.getByLabelText(fw('registration_workplace.retired_label')), { target: { value: '31-03-2020' } })
    fireEvent.click(screen.getByLabelText(fw('registration.save')))
    await settle()
    expect(mock.saveRegistrationSection.mock.calls).toEqual([[id(1), 'workplace', { choice: 'retired', district: 'Patna', startedOn: '2020-03-31' }, expect.any(String)]])
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it('the designation keeps its ruled words (`-633` Q4 B)', async () => {
    await open('designation')
    expect(document.body).toHaveTextContent(t('purpose', undefined, { locale: 'en', namespace: 'designation' }))
    type('designation-field', 'Head Teacher')
    press('designation-continue')
    await settle()
    expect(mock.saveRegistrationSection.mock.calls).toEqual([[id(1), 'designation', { designation: 'Head Teacher' }, expect.any(String)]])
  })

  it('the nominees: asked ABOUT the person, scrolls, and carries no member mark', async () => {
    await open('nominees')
    expect(document.body).toHaveTextContent(fw('registration_nominees.relationship'))
    expect(document.body).not.toHaveTextContent(common('nominees.relationship'))
    expect(document.querySelector('[data-scroll]')).not.toBeNull()
    fireEvent.change(screen.getByLabelText(common('nominees.name')), { target: { value: 'Ramesh Kumar' } })
    fireEvent.click(screen.getByLabelText(common('nominees.relationship_spouse')))
    fireEvent.change(screen.getByLabelText(common('nominees.mobile')), { target: { value: '9812300000' } })
    fireEvent.click(screen.getByLabelText(fw('registration.save')))
    await settle()
    expect(mock.saveRegistrationSection.mock.calls).toEqual([[id(1), 'nominees', { nominees: [{ name: 'Ramesh Kumar', relationship: 'spouse', mobile: '9812300000' }] }, expect.any(String)]])
  })

  it('a save the person’s Continue beat keeps what was typed on screen and says why', async () => {
    await open('details')
    mock.saveRegistrationSection.mockRejectedValue(apiError(409, 'registration_draft.already_accepted'))
    mock.registrations.mockResolvedValue({ items: [line(1, { state: 'accepted', text: null })], nextCursor: null, photosOpen: false })
    type('field-worker-registration-dob', '05-04-1980')
    press('field-worker-registration-save')
    await settle()
    expect(screen.getByTestId('field-worker-registration-error')).toHaveTextContent(fw('registration.error_accepted'))
    expect(screen.getByTestId('field-worker-registration-dob')).toHaveValue('05-04-1980')
    expect(mock.back).not.toHaveBeenCalled()
  })

  it('AC17 — a loaded list and a failed save: the phone’s cache keeps neither', async () => {
    await open('details')
    mock.saveRegistrationSection.mockRejectedValue(new TypeError('Network request failed'))
    type('field-worker-registration-dob', '05-04-1980')
    press('field-worker-registration-save')
    await settle()
    expect(client.getQueryCache().getAll().some((q) => JSON.stringify(q.state.data ?? '').includes('Person A'))).toBe(true) // control
    const kept = JSON.stringify(dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS))
    expect(kept).not.toContain('Person A')
    expect(kept).not.toContain('1980')
    expect(JSON.parse(kept)).toEqual({ mutations: [], queries: [] })
  })
})

// Code review, 2026-12-29 (chunk C) — the faults the first round of screen tests did not see.
describe('presses and answers that cross', () => {
  async function open(section: string) {
    mock.params = { draftId: id(1), section }
    const view = show(SectionScreen)
    await settle()
    return view
  }
  const late = <T,>() => {
    let resolve!: (v: T) => void
    let reject!: (e: unknown) => void
    const promise = new Promise<T>((a, b) => ((resolve = a), (reject = b)))
    return { promise, resolve, reject }
  }

  it('a second tap on Save says nothing is saved; the one write’s own answer does', async () => {
    const one = late<typeof answer>()
    mock.saveRegistrationSection.mockReturnValue(one.promise)
    await open('details')
    type('field-worker-registration-dob', '05-04-1980')
    const button = screen.getByTestId('field-worker-registration-save')
    act(() => {
      fireEvent.click(button)
      fireEvent.click(button)
    })
    await settle()
    expect(mock.saveRegistrationSection).toHaveBeenCalledTimes(1)
    expect(said(fw('registration.saved'))).toBe(0)
    expect(mock.back).not.toHaveBeenCalled()
    await act(async () => one.reject(new TypeError('Network request failed')))
    await settle()
    expect(said(fw('registration.saved'))).toBe(0)
    expect(screen.getByTestId('field-worker-registration-error')).toBeInTheDocument()
  })

  it('every part says it is saving', async () => {
    mock.saveRegistrationSection.mockReturnValue(late<typeof answer>().promise)
    await open('designation')
    type('designation-field', 'Head Teacher')
    press('designation-continue')
    await settle()
    expect(said(fw('registration.saving'))).toBe(1)
  })

  it('Stop answered after the worker has left the screen takes them nowhere', async () => {
    const one = late<object>()
    mock.stopRegistration.mockReturnValue(one.promise)
    mock.params = { draftId: id(1) }
    const view = show(DraftScreen)
    await settle()
    press('field-worker-registration-stop')
    press('field-worker-registration-stop-yes')
    await settle()
    expect(mock.stopRegistration).toHaveBeenCalledTimes(1)
    view.unmount()
    await act(async () => one.resolve({}))
    await settle()
    expect(mock.back).not.toHaveBeenCalled()
  })

  it('a workplace saved after the worker has left the part takes them nowhere', async () => {
    const one = late<typeof answer>()
    mock.saveRegistrationSection.mockReturnValue(one.promise)
    const view = await open('workplace')
    fireEvent.click(screen.getByLabelText('Patna'))
    fireEvent.click(screen.getByLabelText(fw('registration_workplace.retired')))
    fireEvent.change(screen.getByLabelText(fw('registration_workplace.retired_label')), { target: { value: '31-03-2020' } })
    fireEvent.click(screen.getByLabelText(fw('registration.save')))
    await settle()
    expect(mock.saveRegistrationSection).toHaveBeenCalledTimes(1)
    view.unmount()
    await act(async () => one.resolve(answer))
    await settle()
    expect(mock.back).not.toHaveBeenCalled()
  })

  it('"Show more" is off while the list is being read again', async () => {
    mock.registrations.mockResolvedValueOnce({ items: [line(1)], nextCursor: 'c1', photosOpen: false }).mockReturnValue(late().promise)
    show(ListScreen)
    await settle()
    expect(screen.getByTestId('field-worker-registrations-more')).toBeEnabled()
    act(() => void client.invalidateQueries())
    await settle()
    expect(screen.getByTestId('field-worker-registrations-more')).toBeDisabled()
  })

  it('a part opens on the list as read NOW: an older name is never offered to be saved again', async () => {
    mock.params = { draftId: id(1), section: 'details' }
    const one = late<{ items: RegistrationDraftLine[]; nextCursor: null }>()
    mock.registrations.mockReturnValue(one.promise)
    client = new QueryClient()
    client.setQueryData(['field-worker', 'w-1', 'registrations'], { pages: [{ items: [line(1, { personName: 'Old Name' })], nextCursor: null }], pageParams: [null] })
    render(createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: 'en' } as never, createElement(SectionScreen))))
    await settle()
    expect(screen.queryByTestId('field-worker-registration-name')).toBeNull()
    await act(async () => one.resolve({ items: [line(1, { personName: 'New Name' })], nextCursor: null }))
    await settle()
    expect(screen.getByTestId('field-worker-registration-name')).toHaveValue('New Name')
  })

  it.each([
    ['accepted', 'registration.error_accepted'],
    ['stopped', 'registration.error_gone'],
  ] as const)('a part of a registration that is %s says so aloud', async (state, key) => {
    mock.registrations.mockResolvedValue({ items: [line(1, { state, text: null, ...(state === 'stopped' ? { personName: null } : {}) })], nextCursor: null, photosOpen: false })
    await open('details')
    expect(said(fw(key))).toBe(1)
  })

  it('the registration itself says aloud that the person has it, and is not headed "Start"', async () => {
    mock.registrations.mockResolvedValue({ items: [line(1, { state: 'accepted', text: null })], nextCursor: null, photosOpen: false })
    mock.params = { draftId: id(1) }
    show(DraftScreen)
    await settle()
    expect(said(fw('registration.error_accepted'))).toBe(1)
    cleanup()
    // Stop's own answer says it; the line that then appears does not say it again.
    mock.announce.mockClear()
    mock.registrations.mockReset().mockResolvedValueOnce({ items: [line(1)], nextCursor: null, photosOpen: false }).mockResolvedValue({ items: [line(1, { state: 'accepted', text: null })], nextCursor: null, photosOpen: false })
    mock.stopRegistration.mockRejectedValue(apiError(409, 'registration_draft.already_accepted'))
    show(DraftScreen)
    await settle()
    press('field-worker-registration-stop')
    press('field-worker-registration-stop-yes')
    await settle()
    expect(screen.getByTestId('field-worker-registration-accepted')).toBeInTheDocument()
    expect(said(fw('registration.error_accepted'))).toBe(1)
    cleanup()
    mock.registrations.mockResolvedValue({ items: [], nextCursor: null, photosOpen: false })
    show(DraftScreen)
    await settle()
    expect(document.body).not.toHaveTextContent(fw('registration.start_title'))
  })
})
