// @vitest-environment jsdom
// Story 13.3b (Tasks 3.4, 6.1, 6.2, 6.4; AC11, AC12, AC14; I11; TR9) — the worker's PEOPLE screen EXECUTED in React DOM inside a REAL
// `<LocaleProvider>` with the REAL `t()` and a REAL TanStack `useInfiniteQuery` (the 13.3a render harness: tamagui / react-native mocked,
// the worker API and session mocked, MMKV a Map):
//   · each line: the name WHOLE when sent, then (Story 13.3f) the joining checklist — seven steps in the ruled order, ✓ / ○, the Panel's
//     RULED words, the joined day (Latin digits, the locale's month) or "Has not finished joining" as step 6, the five identity words,
//     the fee countdown; the erased line's three steps (each ROW one labelled unit — V6, BigDev's F-TB1 ruling); empty, loading, error, 404 unavailable (the
//     copy cleared, `counts: null` written into the home's cached `/me`, ⛔ a refetch) — each announced (the empty one since code review round 4: it was claimed here and
//     not asserted);
//   · "Show more" appends the next page and announces it; a failed "Show more" KEEPS the pages, says so, retries only the next page, and
//     never swaps in the offline copy;
//   · OFFLINE with no live pages: page 1 from the copy, "last updated", the offline line, NO "Show more"; names only on the copy's IST day
//     — hidden the next IST day, and DROPPED on an OPEN screen when IST midnight passes; an EMPTY copy shows the empty line; "Try again"
//     keeps the copy on screen while it retries, and announces the retry (code review round 4);
//   · the copy is written from a successful page 1 only; the settled people query is never dehydrated (`gcTime: 0` — TR9);
//   · nothing money in the rendered English with all three fee states.
// jsdom cannot prove focus, layout at font 2.0 or TalkBack — the device pass does (Task 7).
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  store: new Map<string, string>(),
  people: vi.fn(),
  askReachCheck: vi.fn(),
  withdrawReachCheck: vi.fn(),
  announce: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  canGoBack: true,
  workerSession: { fieldWorkerId: 'w-1' } as { fieldWorkerId: string } | null,
  // `AppState` — the foreground listener the screen registers (code review 2026-12-08), so a test can bring the app back to the front.
  appStateListeners: new Set<(state: string) => void>(),
}))

vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: {
    getItem: (k: string) => mock.store.get(k) ?? null,
    setItem: (k: string, v: string) => void mock.store.set(k, v),
    removeItem: (k: string) => void mock.store.delete(k),
  },
}))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ workerSession: mock.workerSession }) }))
vi.mock('../../lib/field-worker-api', () => ({ fieldWorkerApi: { people: mock.people, askReachCheck: mock.askReachCheck, withdrawReachCheck: mock.withdrawReachCheck } }))
vi.mock('expo-router', () => ({ useRouter: () => ({ back: mock.back, replace: mock.replace, canGoBack: () => mock.canGoBack }) }))
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
vi.mock('@tamagui/lucide-icons-2', async () => {
  const { createElement } = await import('react')
  return {
    CheckCircle: () => createElement('span', { 'data-icon': 'check' }),
    Circle: () => createElement('span', { 'data-icon': 'circle' }),
  }
})
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    AppState: {
      addEventListener: (_type: string, listener: (state: string) => void) => {
        mock.appStateListeners.add(listener)
        return { remove: () => void mock.appStateListeners.delete(listener) }
      },
    },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; disabled?: boolean; accessibilityRole?: string; accessibilityLabel?: string }
  const attrs = (p: P) => ({ 'data-testid': p.testID, onClick: p.onPress, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const container = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: container,
    XStack: container,
    Paragraph: container,
    Text: container,
    H1: container,
    Spinner: (p: P) => createElement('div', { 'data-testid': p.testID ?? 'spinner', 'aria-label': p.accessibilityLabel }),
    Button: (p: P) => createElement('button', { ...attrs(p), role: undefined, disabled: p.disabled }, p.children),
  }
})

const { ApiError } = await import('@twt/api-client')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const { withReach } = await import('../../lib/field-worker-reach')
const { PEER_REQUEST_DEHYDRATE_OPTIONS } = await import('../../components/peer-request/peer-request-cache')
const { default: PeopleScreen } = await import('../../app/(field-worker)/field-worker/people')

const fw = (key: string, locale: 'hi' | 'en', params?: Record<string, string>) => t(key, params, { locale, namespace: 'field_worker_app' })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
// ⚠ `11b.5c-CF1` — the old `settle` was a bare 20 ms sleep: a RACE against the runner. On a loaded CI runner (turbo at concurrency 4) a mocked
// request and its render take longer than that, so a leg asserted while the page still said "Loading…" (the failing DOM showed
// `field-worker-people-loading`, with `people()` already called). `settle` now waits the same 20 ms and THEN until the query client has no
// request in flight (capped, 1 s) — it waits for the work, ⛔ never for a fixed time. A leg that holds a request PENDING on purpose uses
// `tick` (the plain sleep): `settle` would wait the whole cap for a request that is never going to finish.
const settle = () =>
  act(async () => {
    await sleep(20)
    for (let i = 0; i < 100 && (qc?.isFetching() ?? 0) > 0; i += 1) await sleep(10)
  })
const tick = () => act(() => sleep(20))

// Story 13.3f (DL7) — the checklist line; the defaults are "nothing done".
type Identity = 'checked' | 'not_yet' | 'waiting_for_check' | 'new_photos_needed' | 'could_not_confirm'
type Line = {
  attributionId: string
  name: string | null
  joinedOn: string | null
  termsAccepted: boolean | null
  identity: Identity
  workplaceGiven: boolean | null
  designationGiven: boolean | null
  nomineesGiven: boolean | null
  healthFormFilled: boolean | null
  fee: 'paid' | 'not_paid' | 'not_paid_optional'
  feeDaysLeft: number | null
  removed: boolean
  /** Story 13.6a — the worker's own ask about this person. */
  reach: { state: 'none' | 'asked' | 'looked_into'; askedOn: string | null; mayAsk: boolean }
}
const line = (n: number, over: Partial<Line> = {}): Line => ({
  attributionId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `Person ${n}`,
  joinedOn: null,
  termsAccepted: false,
  identity: 'not_yet',
  workplaceGiven: false,
  designationGiven: false,
  nomineesGiven: false,
  healthFormFilled: false,
  fee: 'not_paid',
  feeDaysLeft: null,
  removed: false,
  reach: { state: 'none', askedOn: null, mayAsk: false },
  ...over,
})

/** The step testIDs of row `i`, in DOM order (the name excluded). */
const stepIdsOf = (i: number): string[] =>
  Array.from(screen.getByTestId(`field-worker-person-${i}`).querySelectorAll('[data-testid]'))
    .map((e) => e.getAttribute('data-testid')!.replace(`field-worker-person-${i}-`, ''))
    .filter((id) => id !== 'name')
/** The icon a step shows: `check` (✓, done) or `circle` (○, not done). */
const iconOf = (i: number, step: string): string | null =>
  screen.getByTestId(`field-worker-person-${i}-${step}`).querySelector('[data-icon]')!.getAttribute('data-icon')

let qc: QueryClient
function renderIn(locale: 'hi' | 'en' = 'hi') {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: locale }, createElement(PeopleScreen))))
}

const writeCopy = (writtenAt: Date, items: Line[]) => mock.store.set('field-worker-people:w-1', JSON.stringify({ writtenAt: writtenAt.toISOString(), items }))

beforeEach(() => {
  mock.store.clear()
  mock.people.mockReset()
  mock.askReachCheck.mockReset()
  mock.withdrawReachCheck.mockReset()
  mock.announce.mockClear()
  mock.back.mockClear()
  mock.replace.mockClear()
  mock.canGoBack = true
  mock.workerSession = { fieldWorkerId: 'w-1' }
  mock.appStateListeners.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the people page — lines (AC11; Story 13.3f AC5 — the joining checklist)', () => {
  it.each(['hi', 'en'] as const)('[%s] the name whole; the EIGHT steps in the ruled order 1–7 plus the designation line after the workplace (Story 3.20) with ✓ / ○ and the RULED words; the join line is step 6 (⛔ shown twice); ⛔ a first-contribution line', async (locale) => {
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, {
          name: 'Sita Kumari Devi Prasad Singh',
          joinedOn: '2026-12-01',
          termsAccepted: true,
          identity: 'checked',
          workplaceGiven: true,
          designationGiven: true,
          nomineesGiven: true,
          healthFormFilled: true,
          fee: 'paid',
        }),
        line(2, { name: null, joinedOn: null, fee: 'not_paid_optional' }),
        line(3, { name: 'Ram', fee: 'not_paid', termsAccepted: true, workplaceGiven: true, designationGiven: true }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await settle()
    expect(mock.people).toHaveBeenCalledWith(undefined)
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Sita Kumari Devi Prasad Singh')
    for (const i of [0, 1, 2]) expect(stepIdsOf(i)).toEqual(['terms', 'identity', 'workplace', 'designation', 'nominees', 'health', 'joined', 'fee'])
    // 2026-12-01: day "1" (⛔ 11, 21, 31 — the digit before it is not a digit), the locale's month name, the year.
    expect(screen.getByTestId('field-worker-person-0-joined').textContent).toMatch(locale === 'hi' ? /(^|\D)1 दिसंबर 2026/ : /(^|\D)1 December 2026/)
    expect(screen.getByTestId('field-worker-person-0-joined').textContent).not.toMatch(/[०-९]/)
    expect(screen.getByTestId('field-worker-person-0-terms')).toHaveTextContent(fw('people.terms_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-identity')).toHaveTextContent(fw('people.identity_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-workplace')).toHaveTextContent(fw('people.workplace_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-designation')).toHaveTextContent(fw('people.designation_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-nominees')).toHaveTextContent(fw('people.nominees_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-health')).toHaveTextContent(fw('people.health_form_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-fee')).toHaveTextContent(fw('people.fee_paid', locale))
    for (const step of ['terms', 'identity', 'workplace', 'designation', 'nominees', 'health', 'joined', 'fee']) expect(iconOf(0, step)).toBe('check')
    // A line with no name shows no name slot at all; before Submit — the unfinished line, ○ everywhere.
    expect(screen.queryByTestId('field-worker-person-1-name')).toBeNull()
    expect(screen.getByTestId('field-worker-person-1-joined')).toHaveTextContent(fw('people.not_joined', locale))
    expect(screen.getByTestId('field-worker-person-1-terms')).toHaveTextContent(fw('people.terms_not_yet', locale))
    expect(screen.getByTestId('field-worker-person-1-workplace')).toHaveTextContent(fw('people.workplace_not_yet', locale))
    expect(screen.getByTestId('field-worker-person-1-designation')).toHaveTextContent(fw('people.designation_not_yet', locale))
    expect(screen.getByTestId('field-worker-person-1-nominees')).toHaveTextContent(fw('people.nominees_not_yet', locale))
    expect(screen.getByTestId('field-worker-person-1-health')).toHaveTextContent(fw('people.health_form_not_yet', locale))
    expect(screen.getByTestId('field-worker-person-1-fee')).toHaveTextContent(fw('people.fee_not_paid_optional', locale))
    for (const step of ['terms', 'identity', 'workplace', 'designation', 'nominees', 'health', 'joined', 'fee']) expect(iconOf(1, step)).toBe('circle')
    expect(screen.getByTestId('field-worker-person-2-fee')).toHaveTextContent(fw('people.fee_not_paid', locale))
    expect(screen.getByTestId('field-worker-person-2-identity')).toHaveTextContent(fw('people.identity_not_yet', locale))
    expect([iconOf(2, 'terms'), iconOf(2, 'workplace'), iconOf(2, 'designation'), iconOf(2, 'nominees')]).toEqual(['check', 'check', 'check', 'circle'])
    // ⛔ the first contribution (`-578` Q2 C), ⛔ the join line twice.
    expect(screen.queryByTestId('field-worker-person-0-first-contribution')).toBeNull()
    expect(screen.getAllByTestId('field-worker-person-0-joined')).toHaveLength(1)
    expect(screen.queryByTestId('field-worker-people-more')).toBeNull()
  })

  it.each(['hi', 'en'] as const)('[%s] the identity step — each of the five words (DL3; `-580` — ⛔ the reason); ✓ only for "yes"', async (locale) => {
    const words: Array<[Identity, string]> = [
      ['checked', 'people.identity_yes'],
      ['not_yet', 'people.identity_not_yet'],
      ['waiting_for_check', 'people.identity_waiting_for_check'],
      ['new_photos_needed', 'people.identity_new_photos_needed'],
      ['could_not_confirm', 'people.identity_could_not_confirm'],
    ]
    mock.people.mockResolvedValueOnce({ items: words.map(([identity], i) => line(i + 1, { identity })), nextCursor: null })
    renderIn(locale)
    await settle()
    words.forEach(([identity, key], i) => {
      expect(screen.getByTestId(`field-worker-person-${i}-identity`)).toHaveTextContent(fw(key, locale))
      expect(iconOf(i, 'identity')).toBe(identity === 'checked' ? 'check' : 'circle')
    })
  })

  it.each(['hi', 'en'] as const)('[%s] the fee countdown (DL4 / DL5) — n days, the "1 day" key, the ruled 0, the plain words past the window; the optional variant; paid shows no count', async (locale) => {
    const cases: Array<[Partial<Line>, string, Record<string, string>?]> = [
      [{ fee: 'not_paid_optional', feeDaysLeft: 12 }, 'people.fee_not_paid_optional_days_left', { n: '12' }],
      [{ fee: 'not_paid_optional', feeDaysLeft: 1 }, 'people.fee_not_paid_optional_one_day_left'],
      [{ fee: 'not_paid_optional', feeDaysLeft: 0 }, 'people.fee_not_paid_optional_days_left', { n: '0' }],
      [{ fee: 'not_paid_optional', feeDaysLeft: null }, 'people.fee_not_paid_optional'],
      [{ fee: 'not_paid', feeDaysLeft: 30 }, 'people.fee_not_paid_days_left', { n: '30' }],
      [{ fee: 'not_paid', feeDaysLeft: 1 }, 'people.fee_not_paid_one_day_left'],
      [{ fee: 'not_paid', feeDaysLeft: null }, 'people.fee_not_paid'],
      [{ fee: 'paid', feeDaysLeft: null }, 'people.fee_paid'],
    ]
    mock.people.mockResolvedValueOnce({ items: cases.map(([over], i) => line(i + 1, { joinedOn: '2026-12-01', ...over })), nextCursor: null })
    renderIn(locale)
    await settle()
    cases.forEach(([, key, params], i) => {
      expect(screen.getByTestId(`field-worker-person-${i}-fee`)).toHaveTextContent(fw(key, locale, params))
    })
    // The `{n}` placeholder is always filled (⛔ a raw template on screen), and "1 day" is the singular key's own words.
    expect(screen.getByTestId('field-worker-people-list').textContent).not.toContain('{n}')
    expect(screen.getByTestId('field-worker-person-2-fee').textContent).toContain('0')
    expect([iconOf(0, 'fee'), iconOf(7, 'fee')]).toEqual(['circle', 'check'])
  })

  it.each(['hi', 'en'] as const)('[%s] the erased nameless line — identity, Submit, fee only, in that order (the four record steps `null`)', async (locale) => {
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, {
          name: null,
          joinedOn: '2026-12-01',
          termsAccepted: null,
          workplaceGiven: null,
          designationGiven: null,
          nomineesGiven: null,
          healthFormFilled: null,
          identity: 'checked',
          fee: 'not_paid_optional',
          feeDaysLeft: 20,
        }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await settle()
    expect(stepIdsOf(0)).toEqual(['identity', 'joined', 'fee'])
    expect(screen.getByTestId('field-worker-person-0-fee')).toHaveTextContent(fw('people.fee_not_paid_optional_days_left', locale, { n: '20' }))
    expect(screen.getByTestId('field-worker-person-0')).toHaveAttribute(
      'aria-label',
      [fw('people.identity_yes', locale), screen.getByTestId('field-worker-person-0-joined').textContent, fw('people.fee_not_paid_optional_days_left', locale, { n: '20' })].join(', '),
    )
  })

  // Story 13.3f DL8 (`-581` C, DR + KB) — a person the Trust has removed: ONE more line, no icon, never the reason; no days left.
  it.each(['hi', 'en'] as const)('[%s] DL8 — a removed person: the line "Membership: no longer a member" at the END of the row (no icon), the plain fee words, the row label ends with it; a person who is not removed has none', async (locale) => {
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, { name: 'Sita Devi', joinedOn: '2026-12-01', identity: 'not_yet', fee: 'not_paid_optional', feeDaysLeft: null, removed: true }),
        line(2, { name: 'Gita Devi', joinedOn: '2026-12-01', identity: 'not_yet', fee: 'not_paid_optional', feeDaysLeft: 12, removed: false }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await settle()
    const removedLine = screen.getByTestId('field-worker-person-0-removed')
    expect(removedLine).toHaveTextContent(fw('people.removed', locale))
    expect(removedLine.querySelector('[data-icon]')).toBeNull()
    expect(stepIdsOf(0).at(-1)).toBe('removed')
    expect(screen.getByTestId('field-worker-person-0-fee')).toHaveTextContent(fw('people.fee_not_paid_optional', locale))
    expect(screen.getByTestId('field-worker-person-0-fee').textContent).not.toMatch(/\d/)
    expect(screen.getByTestId('field-worker-person-0').getAttribute('aria-label')!.endsWith(`, ${fw('people.removed', locale)}`)).toBe(true)
    // Not removed: no line, no label part, the countdown as before.
    expect(screen.queryByTestId('field-worker-person-1-removed')).toBeNull()
    expect(stepIdsOf(1)).not.toContain('removed')
    expect(screen.getByTestId('field-worker-person-1').getAttribute('aria-label')).not.toContain(fw('people.removed', locale))
    expect(screen.getByTestId('field-worker-person-1-fee')).toHaveTextContent(fw('people.fee_not_paid_optional_days_left', locale, { n: '12' }))
  })

  it.each(['hi', 'en'] as const)('[%s] F-TB1 (BigDev) — each ROW is ONE labelled unit: the name, then every shown step\'s words in order; a nameless row has no name part; the steps are NOT separate units', async (locale) => {
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, { name: 'Sita Devi', joinedOn: '2026-12-01', termsAccepted: true, identity: 'checked', workplaceGiven: true, designationGiven: true, nomineesGiven: true, healthFormFilled: true, fee: 'paid' }),
        line(2, { name: null, joinedOn: null, fee: 'not_paid_optional', identity: 'waiting_for_check' }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await settle()
    const joined0 = screen.getByTestId('field-worker-person-0-joined').textContent
    expect(screen.getByTestId('field-worker-person-0')).toHaveAttribute(
      'aria-label',
      [
        'Sita Devi',
        fw('people.terms_yes', locale),
        fw('people.identity_yes', locale),
        fw('people.workplace_yes', locale),
        fw('people.designation_yes', locale),
        fw('people.nominees_yes', locale),
        fw('people.health_form_yes', locale),
        joined0,
        fw('people.fee_paid', locale),
      ].join(', '),
    )
    expect(screen.getByTestId('field-worker-person-1')).toHaveAttribute(
      'aria-label',
      [
        fw('people.terms_not_yet', locale),
        fw('people.identity_waiting_for_check', locale),
        fw('people.workplace_not_yet', locale),
        fw('people.designation_not_yet', locale),
        fw('people.nominees_not_yet', locale),
        fw('people.health_form_not_yet', locale),
        fw('people.not_joined', locale),
        fw('people.fee_not_paid_optional', locale),
      ].join(', '),
    )
    for (const part of ['terms', 'identity', 'workplace', 'designation', 'nominees', 'health', 'joined', 'fee']) {
      expect(screen.getByTestId(`field-worker-person-0-${part}`)).not.toHaveAttribute('aria-label')
    }
  })

  it('the joined day is the CALENDAR day sent (formatted as UTC — a phone behind UTC never shows the day before)', async () => {
    // The runner's zone (UTC on CI, IST on a laptop) is AHEAD of or AT UTC, where dropping `timeZone: 'UTC'` still prints the right day —
    // so the text alone cannot catch it: the OPTION is asserted as well (a phone behind UTC, e.g. the Americas, prints 31 December).
    const spy = vi.spyOn(Date.prototype, 'toLocaleDateString')
    mock.people.mockResolvedValueOnce({ items: [line(1, { joinedOn: '2026-01-01' })], nextCursor: null })
    renderIn('en')
    await settle()
    expect(screen.getByTestId('field-worker-person-0-joined').textContent).toMatch(/(^|\D)1 January 2026/)
    expect(spy).toHaveBeenCalledWith('en-IN', expect.objectContaining({ timeZone: 'UTC' }))
    spy.mockRestore()
  })

  it('empty ⇒ the empty line (outside the list), ANNOUNCED; loading ⇒ the spinner, announced', async () => {
    let resolve!: (v: unknown) => void
    mock.people.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    renderIn()
    expect(screen.getByTestId('field-worker-people-loading')).toBeInTheDocument()
    await tick() // the request is PENDING on purpose — ⛔ never `settle`, which waits for it
    expect(mock.announce).toHaveBeenCalledWith(t('loading', undefined, { locale: 'hi' }))
    await act(async () => resolve({ items: [], nextCursor: null }))
    await settle()
    expect(screen.getByTestId('field-worker-people-empty')).toHaveTextContent(fw('people.empty', 'hi'))
    expect(screen.queryByTestId('field-worker-people-list')).toBeNull()
    // AC11 / checklist 13 (d) — the empty state is SPOKEN, once (code review round 4: "Loading", then silence).
    expect(mock.announce.mock.calls.filter(([m]) => m === fw('people.empty', 'hi'))).toHaveLength(1)
  })

  it('a non-empty page 1 does NOT announce the empty line (the control)', async () => {
    mock.people.mockResolvedValueOnce({ items: [line(1)], nextCursor: null })
    renderIn()
    await settle()
    expect(screen.queryByTestId('field-worker-people-empty')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalledWith(fw('people.empty', 'hi'))
  })

  it('a failed first page (not offline) ⇒ the error line, announced; "Try again" fetches page 1 again', async () => {
    mock.people.mockRejectedValueOnce(new ApiError(500, 'internal', 'x')).mockResolvedValueOnce({ items: [line(1)], nextCursor: null })
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-people-error')).toHaveTextContent(fw('error_generic', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    fireEvent.click(screen.getByTestId('field-worker-people-retry'))
    await settle()
    expect(mock.people).toHaveBeenLastCalledWith(undefined)
    expect(screen.getByTestId('field-worker-person-0')).toBeInTheDocument()
  })

  it('404 people_unavailable ⇒ the neutral line (⛔ the generic error), announced; the offline copy CLEARED; Back goes back (or home)', async () => {
    writeCopy(new Date(), [line(1)])
    mock.people.mockRejectedValueOnce(new ApiError(404, 'field_worker.people_unavailable', 'x'))
    renderIn()
    qc.setQueryData(['field-worker', 'w-1', 'me'], { district: 'Patna', code: 'ABC123', counts: { usedCode: 1, identityChecked: 0, feePaid: 0 } })
    await settle()
    expect(screen.getByTestId('field-worker-people-unavailable')).toHaveTextContent(fw('people.unavailable', 'hi'))
    expect(screen.queryByTestId('field-worker-people-error')).toBeNull()
    expect(mock.announce).toHaveBeenCalledWith(fw('people.unavailable', 'hi'))
    expect(mock.store.has('field-worker-people:w-1')).toBe(false)
    // Code review round 4 — the home's cached `/me` (which showed the counts and "See the people") now carries `counts: null`, with the
    // district and the code untouched; ⛔ a refetch (the mocked API has no `me` — a refetch would put the query in error) and ⛔ invalidated.
    expect(qc.getQueryData(['field-worker', 'w-1', 'me'])).toEqual({ district: 'Patna', code: 'ABC123', counts: null })
    expect(qc.getQueryState(['field-worker', 'w-1', 'me'])?.status).toBe('success')
    expect(qc.getQueryState(['field-worker', 'w-1', 'me'])?.isInvalidated).toBe(false)
    fireEvent.click(screen.getByTestId('field-worker-people-back'))
    expect(mock.back).toHaveBeenCalledTimes(1)
    mock.canGoBack = false
    fireEvent.click(screen.getByTestId('field-worker-people-back'))
    expect(mock.replace).toHaveBeenCalledWith('/(field-worker)/field-worker')
  })
})

describe('Show more (AC11, AC12)', () => {
  it('appends the next page with the cursor and announces it; the copy keeps page 1 only', async () => {
    mock.people
      .mockResolvedValueOnce({ items: [line(1), line(2)], nextCursor: 'c-2' })
      .mockResolvedValueOnce({ items: [line(3)], nextCursor: null })
    renderIn()
    await settle()
    const copy1 = mock.store.get('field-worker-people:w-1')
    expect(JSON.parse(copy1!).items).toHaveLength(2)
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(mock.people).toHaveBeenLastCalledWith('c-2')
    expect(screen.getByTestId('field-worker-person-2')).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('people.more_loaded', 'hi'))
    expect(screen.queryByTestId('field-worker-people-more')).toBeNull()
    expect(mock.store.get('field-worker-people:w-1')).toBe(copy1)
  })

  it('a FAILED "Show more" (offline) KEEPS the live pages, says so, retries only the next page — and never swaps in the copy', async () => {
    writeCopy(new Date(), [line(9, { name: 'From the copy' })])
    mock.people
      .mockResolvedValueOnce({ items: [line(1)], nextCursor: 'c-2' })
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce({ items: [line(2)], nextCursor: null })
    renderIn()
    await settle()
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Person 1')
    expect(screen.getByTestId('field-worker-people-more-offline')).toHaveTextContent(fw('people.more_offline', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('people.more_offline', 'hi'))
    expect(screen.queryByText('From the copy')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-offline')).toBeNull()
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(mock.people).toHaveBeenCalledTimes(3)
    expect(mock.people).toHaveBeenLastCalledWith('c-2')
    expect(screen.getByTestId('field-worker-person-1')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-people-more-offline')).toBeNull()
  })
})

describe('13.3f CR-P1 — retained live countdowns', () => {
  it.each(['hi', 'en'] as const)('[%s] ages 1 → 0 and 0 → plain words at IST midnight without another fetch', async (locale) => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-12-11T23:59:58+05:30'))
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, { joinedOn: '2026-11-12', fee: 'not_paid_optional', feeDaysLeft: 1 }),
        line(2, { joinedOn: '2026-11-11', fee: 'not_paid_optional', feeDaysLeft: 0 }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await act(async () => { await vi.advanceTimersByTimeAsync(50) })
    expect(screen.getByTestId('field-worker-person-0-fee')).toHaveTextContent(fw('people.fee_not_paid_optional_one_day_left', locale))
    expect(screen.getByTestId('field-worker-person-1-fee')).toHaveTextContent(fw('people.fee_not_paid_optional_days_left', locale, { n: '0' }))
    const copy = mock.store.get('field-worker-people:w-1')
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
    const zero = fw('people.fee_not_paid_optional_days_left', locale, { n: '0' })
    const expired = fw('people.fee_not_paid_optional', locale)
    expect(screen.getByTestId('field-worker-person-0-fee').textContent).toBe(zero)
    expect(screen.getByTestId('field-worker-person-1-fee').textContent).toBe(expired)
    expect(screen.getByTestId('field-worker-person-0').getAttribute('aria-label')).toContain(zero)
    expect(screen.getByTestId('field-worker-person-1').getAttribute('aria-label')).toContain(expired)
    expect(mock.people).toHaveBeenCalledTimes(1)
    expect(mock.store.get('field-worker-people:w-1')).toBe(copy)
  })

  it('ages each page from its own fetch day on foreground return, even after a failed next page; never mutates cached answers', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-11T23:59:00+05:30'))
    const first = line(1, { joinedOn: '2026-12-01', fee: 'not_paid_optional', feeDaysLeft: 20 })
    const second = line(2, { joinedOn: '2026-12-02', fee: 'not_paid_optional', feeDaysLeft: 20 })
    mock.people.mockResolvedValueOnce({ items: [first], nextCursor: 'c-2' })
      .mockResolvedValueOnce({ items: [second], nextCursor: 'c-3' })
      .mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn('en')
    await settle()
    const copy = mock.store.get('field-worker-people:w-1')
    vi.setSystemTime(new Date('2026-12-12T00:30:00+05:30'))
    act(() => { for (const listener of mock.appStateListeners) listener('active') })
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(screen.getByTestId('field-worker-people-more-offline')).toBeInTheDocument()
    const fee = (i: number) => screen.getByTestId(`field-worker-person-${i}-fee`).textContent
    expect(fee(0)).toBe(fw('people.fee_not_paid_optional_days_left', 'en', { n: '19' }))
    expect(fee(1)).toBe(fw('people.fee_not_paid_optional_days_left', 'en', { n: '20' }))
    vi.setSystemTime(new Date('2026-12-14T00:30:00+05:30'))
    act(() => { for (const listener of mock.appStateListeners) listener('active') })
    expect(fee(0)).toBe(fw('people.fee_not_paid_optional_days_left', 'en', { n: '17' }))
    expect(fee(1)).toBe(fw('people.fee_not_paid_optional_days_left', 'en', { n: '18' }))
    expect([first.feeDaysLeft, second.feeDaysLeft]).toEqual([20, 20])
    expect(mock.people).toHaveBeenCalledTimes(3)
    expect(mock.store.get('field-worker-people:w-1')).toBe(copy)
  })
})

describe('Show more failures (code review 2026-12-08)', () => {
  it('EVERY failed "Show more" is announced — a second failed retry too (the query keeps its error status while it retries)', async () => {
    mock.people
      .mockResolvedValueOnce({ items: [line(1)], nextCursor: 'c-2' })
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce({ items: [line(2)], nextCursor: null })
    renderIn()
    await settle()
    const said = () => mock.announce.mock.calls.filter(([m]) => m === fw('people.more_offline', 'hi')).length
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(said()).toBe(1)
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(screen.getByTestId('field-worker-people-more-offline')).toBeInTheDocument()
    expect(said()).toBe(2) // ⛔ silent the second time
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(screen.queryByTestId('field-worker-people-more-offline')).toBeNull()
    expect(said()).toBe(2)
  })

  it('404 people_unavailable on a LATER page (the switch went off while the list was open) ⇒ the neutral line, the list withdrawn, the copy cleared — ⛔ "More could not be loaded"', async () => {
    mock.people
      .mockResolvedValueOnce({ items: [line(1), line(2)], nextCursor: 'c-2' })
      .mockRejectedValueOnce(new ApiError(404, 'field_worker.people_unavailable', 'x'))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-people-list')).toBeInTheDocument()
    expect(mock.store.has('field-worker-people:w-1')).toBe(true)
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await settle()
    expect(screen.getByTestId('field-worker-people-unavailable')).toHaveTextContent(fw('people.unavailable', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('people.unavailable', 'hi'))
    expect(screen.queryByTestId('field-worker-people-list')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-more-offline')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-more')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-empty')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalledWith(fw('people.more_offline', 'hi'))
    expect(mock.store.has('field-worker-people:w-1')).toBe(false)
  })
})

describe('offline (AC12; I11)', () => {
  // Code review round 4 — a "Try again" from the copy: the query has no data, so a v5 `refetch()` resets it to `pending`; the copy must
  // stay on screen (⛔ a bare spinner for up to 15 s), the offline line and the button go, and the retry is announced.
  it('"Try again" from the offline copy KEEPS the copy on screen while it retries, announces it, and shows no spinner; a failed retry is offline again', async () => {
    writeCopy(new Date(Date.now() - 60_000), [line(1, { name: 'Saved Name' })])
    let fail!: (e: unknown) => void
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed')).mockReturnValueOnce(new Promise((_r, j) => (fail = j)))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-people-offline')).toBeInTheDocument()
    mock.announce.mockClear()
    fireEvent.click(screen.getByTestId('field-worker-people-retry'))
    await settle()
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Saved Name')
    expect(screen.queryByTestId('field-worker-people-loading')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-retry')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-offline')).toBeNull()
    expect(mock.announce.mock.calls.map(([m]) => m)).toEqual([t('loading', undefined, { locale: 'hi' })])
    await act(async () => fail(new TypeError('Network request failed')))
    await settle()
    expect(screen.getByTestId('field-worker-people-offline')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-people-retry')).toBeInTheDocument()
    expect(mock.announce).toHaveBeenLastCalledWith(fw('people.offline', 'hi'))
  })

  // A CONTROL (it passed before round 4 too): the retry's success path still swaps the copy for the live page.
  it('control — "Try again" from the copy that SUCCEEDS replaces the copy with the live page', async () => {
    writeCopy(new Date(Date.now() - 60_000), [line(1, { name: 'Saved Name' })])
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValueOnce({ items: [line(2, { name: 'Live Name' })], nextCursor: null })
    renderIn()
    await settle()
    fireEvent.click(screen.getByTestId('field-worker-people-retry'))
    await settle()
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Live Name')
    expect(screen.queryByText('Saved Name')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-offline')).toBeNull()
  })

  it('an EMPTY offline copy shows the empty line under the offline line (⛔ "Showing your saved list" over nothing) — and SAYS it, in one announcement', async () => {
    writeCopy(new Date(Date.now() - 60_000), [])
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-people-offline')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-people-empty')).toHaveTextContent(fw('people.empty', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(`${fw('people.offline', 'hi')} ${fw('people.empty', 'hi')}`)
    expect(mock.announce).not.toHaveBeenCalledWith(fw('people.empty', 'hi'))
  })

  it('no live pages + an OFFLINE failure ⇒ page 1 from the copy, "last updated", the offline line (announced), NO "Show more"; names on the SAME IST day', async () => {
    writeCopy(new Date(Date.now() - 60_000), [line(1, { name: 'Saved Name' }), line(2, { name: null })])
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Saved Name')
    expect(screen.getByTestId('field-worker-people-last-updated')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-people-offline')).toHaveTextContent(fw('people.offline', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('people.offline', 'hi'))
    expect(screen.queryByTestId('field-worker-people-more')).toBeNull()
    expect(screen.getByTestId('field-worker-people-retry')).toBeInTheDocument()
  })

  it('the NEXT IST day ⇒ the saved lines WITHOUT names (the day and the steps stay)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] })
    // Written late on 8 December (IST), read the next IST morning — 11 hours later, well inside the 24 h life of the copy.
    vi.setSystemTime(new Date('2026-12-09T10:00:00+05:30'))
    writeCopy(new Date('2026-12-08T23:00:00+05:30'), [line(1, { name: 'Saved Name', joinedOn: '2026-12-01' })])
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn('en')
    await settle()
    expect(screen.getByTestId('field-worker-person-0')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-person-0-name')).toBeNull()
    expect(screen.getByTestId('field-worker-person-0-joined').textContent).toMatch(/(^|\D)1 December 2026/)
  })

  it('an OPEN screen drops the names when IST midnight passes (the copy is read at render, the screen re-renders at midnight)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-12-08T23:59:58+05:30'))
    writeCopy(new Date('2026-12-08T23:00:00+05:30'), [line(1, { name: 'Saved Name' })])
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50)
    })
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Saved Name')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000)
    })
    expect(screen.queryByTestId('field-worker-person-0-name')).toBeNull()
    expect(screen.getByTestId('field-worker-person-0')).toBeInTheDocument()
  })

  // Code review 2026-12-08 — the clock is read AT render, ⛔ held in state. Only `Date` is faked, so the midnight timer never fires in
  // these two legs (the shape of a phone that slept through it): the screen must still judge the copy against the REAL clock.
  it('a stale screen after the phone slept past IST midnight: "Try again" re-judges the copy against NOW — the names are gone', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T23:59:00+05:30'))
    writeCopy(new Date('2026-12-08T23:00:00+05:30'), [line(1, { name: 'Saved Name' })])
    mock.people.mockRejectedValue(new TypeError('Network request failed'))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Saved Name')
    vi.setSystemTime(new Date('2026-12-09T00:30:00+05:30')) // the timer never fired
    fireEvent.click(screen.getByTestId('field-worker-people-retry'))
    await settle()
    expect(screen.queryByTestId('field-worker-person-0-name')).toBeNull()
    expect(screen.getByTestId('field-worker-person-0')).toBeInTheDocument()
  })

  it('the app returning to the FOREGROUND re-judges the copy: past IST midnight, the names go with no other trigger', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T23:59:00+05:30'))
    writeCopy(new Date('2026-12-08T23:00:00+05:30'), [line(1, { name: 'Saved Name' })])
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Saved Name')
    expect(mock.appStateListeners.size).toBe(1)
    vi.setSystemTime(new Date('2026-12-09T00:30:00+05:30'))
    act(() => {
      for (const l of mock.appStateListeners) l('background') // not the foreground: nothing re-renders
    })
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Saved Name')
    act(() => {
      for (const l of mock.appStateListeners) l('active')
    })
    expect(screen.queryByTestId('field-worker-person-0-name')).toBeNull()
    cleanup()
    expect(mock.appStateListeners.size).toBe(0) // the listener is removed on unmount
  })

  it('offline with NO copy ⇒ the error line and "Try again" (⛔ an empty list)', async () => {
    mock.people.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn()
    await settle()
    expect(screen.getByTestId('field-worker-people-error')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-people-empty')).toBeNull()
  })
})

describe('the query and the copy (TR9; AC12)', () => {
  it('the settled people query is NEVER dehydrated by the shared persister (gcTime 0); its key is the worker’s', async () => {
    mock.people.mockResolvedValueOnce({ items: [line(1)], nextCursor: null })
    renderIn()
    await settle()
    const q = qc.getQueryCache().find({ queryKey: ['field-worker', 'w-1', 'people'] })
    expect(q).toBeDefined()
    expect(q!.state.status).toBe('success')
    expect(PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateQuery!(q!)).toBe(false)
  })

  it('a failed first page writes NO copy', async () => {
    mock.people.mockRejectedValueOnce(new ApiError(500, 'internal', 'x'))
    renderIn()
    await settle()
    expect(mock.store.has('field-worker-people:w-1')).toBe(false)
  })
})

describe('nothing money (AC14; I10)', () => {
  it('the rendered English with all three fee states holds no money word', async () => {
    mock.people.mockResolvedValueOnce({
      items: [line(1, { fee: 'paid' }), line(2, { fee: 'not_paid' }), line(3, { fee: 'not_paid_optional', joinedOn: '2026-12-01' })],
      nextCursor: 'c',
    })
    const { container } = renderIn('en')
    await settle()
    expect(screen.getByTestId('field-worker-person-2')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/₹|commission|earned|payment|credit|qualified/i)
  })
})

// Story 13.6a (Task 7.2, 7.4; AC4, AC5; F6, F7, F9; I3) — "Cannot reach this person" on the screen, with the REAL words, query cache and offline copy.
describe('cannot reach this person (Story 13.6a)', () => {
  const mayAsk = { state: 'none', askedOn: null, mayAsk: true } as const
  const asked = { state: 'asked', askedOn: '2026-12-20', mayAsk: false } as const
  const joined = (n: number, over: Partial<Line> = {}): Line => line(n, { joinedOn: '2026-12-01', reach: mayAsk, ...over })
  const at = (i: number, what: string) => screen.queryByTestId(`field-worker-person-${i}-reach-${what}`)
  const press = (i: number, what: string) => fireEvent.click(at(i, what)!)
  const said = () => mock.announce.mock.calls.map((c) => c[0] as string)
  const page = (items: Line[], nextCursor: string | null = null) => ({ items, nextCursor })
  const savedCopy = () => JSON.parse(mock.store.get('field-worker-people:w-1')!) as { writtenAt: string; items: Line[] }
  const answer = (l: Line, reach: Line['reach']) => ({ attributionId: l.attributionId, reach })
  const refusal = (status: number, code: string) => new ApiError(status, code, 'x')

  it.each(['hi', 'en'] as const)('[%s] asks first, in place, naming the person; "No" sends nothing; "Yes" sends ONE ask, and the line then says so with the day — ⛔ a refetch; the saved copy follows with its ORIGINAL stamp', async (locale) => {
    const me = joined(1, { name: 'Sita Devi' })
    mock.people.mockResolvedValueOnce(page([me, line(2)]))
    mock.askReachCheck.mockResolvedValueOnce(answer(me, asked))
    renderIn(locale)
    await settle()
    const stamp = savedCopy().writtenAt
    expect(at(0, 'ask')).toHaveTextContent(fw('people.reach_ask', locale))
    // F6 — heard without the row, so it carries the name.
    expect(at(0, 'ask')).toHaveAttribute('aria-label', `${fw('people.reach_ask', locale)}, Sita Devi`)
    expect(screen.queryByTestId('field-worker-person-1-reach')).toBeNull() // may not be asked about: nothing at all
    press(0, 'ask')
    const question = fw('people.reach_confirm', locale, { name: 'Sita Devi' })
    expect(at(0, 'confirm')).toHaveTextContent(question)
    expect(said()).toContain(question)
    press(0, 'no')
    expect(at(0, 'confirm')).toBeNull()
    expect(mock.askReachCheck).not.toHaveBeenCalled()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    expect(mock.askReachCheck).toHaveBeenCalledTimes(1)
    expect(mock.askReachCheck).toHaveBeenCalledWith(me.attributionId, expect.stringMatching(/^[0-9a-f-]{36}$/))
    const day = locale === 'hi' ? '20 दिसंबर 2026' : '20 December 2026'
    expect(at(0, 'said')).toHaveTextContent(fw('people.reach_asked', locale, { date: day }))
    expect(said()).toContain(fw('people.reach_asked', locale, { date: day }))
    expect(at(0, 'ask')).toBeNull()
    expect(at(0, 'take-back')).toHaveTextContent(fw('people.reach_take_back', locale))
    expect(mock.people).toHaveBeenCalledTimes(1)
    expect(savedCopy()).toEqual({ writtenAt: stamp, items: [{ ...me, reach: asked }, line(2)] })
  })

  it('takes it back in one press; an answered person says only that the Trust looked, and may be asked about again', async () => {
    const me = joined(1, { reach: asked })
    const looked = joined(2, { reach: { state: 'looked_into', askedOn: '2026-12-10', mayAsk: true } })
    mock.people.mockResolvedValueOnce(page([me, looked]))
    mock.withdrawReachCheck.mockResolvedValueOnce(answer(me, mayAsk))
    renderIn('en')
    await settle()
    expect(at(1, 'said')!.textContent).toBe('The Trust has looked into this.')
    expect(at(1, 'ask')).not.toBeNull()
    press(0, 'take-back')
    await settle()
    expect(mock.withdrawReachCheck).toHaveBeenCalledWith(me.attributionId, expect.any(String))
    expect(at(0, 'said')).toBeNull()
    expect(at(0, 'ask')).not.toBeNull()
    expect(said()).toContain('Saved.')
  })

  it('a second press while the first is in flight sends nothing — on that person, on another, or on "Show more"', async () => {
    const [a, b] = [joined(1), joined(2, { reach: asked })]
    mock.people.mockResolvedValueOnce(page([a, b], 'next'))
    let done!: (v: unknown) => void
    mock.askReachCheck.mockReturnValueOnce(new Promise((r) => (done = r)))
    renderIn('en')
    await settle()
    press(0, 'ask')
    const [yes, other] = [at(0, 'yes')!, at(1, 'take-back')!]
    // Three taps before the screen can redraw (⛔ `fireEvent`, which flushes between them): only the ref can refuse the second and third.
    await act(async () => {
      for (const b of [yes, yes, other]) b.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await tick()
    expect(at(0, 'failure')).toBeNull() // a refused tap says nothing
    expect(at(1, 'failure')).toBeNull()
    expect(at(0, 'sending')).toHaveTextContent('Saving…')
    press(1, 'take-back')
    fireEvent.click(screen.getByTestId('field-worker-people-more'))
    await tick()
    expect(mock.askReachCheck).toHaveBeenCalledTimes(1)
    expect(mock.withdrawReachCheck).not.toHaveBeenCalled()
    expect(mock.people).toHaveBeenCalledTimes(1)
    done(answer(a, asked))
    await settle()
    expect(at(0, 'take-back')).toBeEnabled()
  })

  it.each([
    ['a timeout', () => new CallTimeoutError(), 'We could not tell if this was saved. Check your network and press Try again.'],
    ['no network', () => new TypeError('Network request failed'), 'We could not tell if this was saved. Check your network and press Try again.'],
    ['a 503', () => refusal(503, 'service_unavailable'), 'The service is busy. Please try again in a little while.'],
    ['a 429', () => refusal(429, 'rate_limited'), 'The service is busy. Please try again in a little while.'],
    ['its first try still running', () => refusal(409, 'field_worker.idempotency_in_progress'), 'The service is busy. Please try again in a little while.'],
  ])('%s ⇒ its words, ⛔ "failed"; "Try again" resends the SAME key; the list is ⛔ refetched', async (_name, error, words) => {
    const me = joined(1)
    mock.people.mockResolvedValueOnce(page([me]))
    mock.askReachCheck.mockRejectedValueOnce(error()).mockRejectedValueOnce(error()).mockResolvedValueOnce(answer(me, asked))
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    expect(at(0, 'failure')!.textContent).toBe(words)
    expect(at(0, 'yes')).toBeNull()
    expect(screen.queryByTestId('field-worker-people-reach-changed')).toBeNull()
    press(0, 'retry')
    await settle()
    expect(said().filter((x) => x === words)).toHaveLength(2) // a second identical failure is said again
    press(0, 'retry')
    await settle()
    const keys = mock.askReachCheck.mock.calls.map((c) => c[1] as string)
    expect(keys).toHaveLength(3)
    expect(new Set(keys).size).toBe(1)
    expect(at(0, 'failure')).toBeNull()
    expect(at(0, 'take-back')).not.toBeNull()
    expect(mock.people).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['already open (told from another phone)', refusal(409, 'field_worker.reach_check_already_open'), { reach: asked }],
    ['no longer allowed (removed since)', refusal(409, 'field_worker.reach_check_not_allowed'), { reach: { state: 'none', askedOn: null, mayAsk: false }, removed: true }],
  ] as const)('%s ⇒ the list is refetched, and the words are STILL on screen once it has reloaded and the button is gone; announced', async (_name, error, after) => {
    const [me, other] = [joined(1), joined(2)]
    mock.people.mockResolvedValueOnce(page([me, other])).mockResolvedValueOnce(page([{ ...me, ...after }, other]))
    mock.askReachCheck.mockRejectedValueOnce(error)
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    expect(mock.people).toHaveBeenCalledTimes(2)
    expect(at(0, 'ask')).toBeNull()
    expect(at(0, 'retry')).toBeNull()
    const words = 'This was not done, because something has changed. Please look at the list again.'
    expect(screen.getByTestId('field-worker-people-reach-changed').textContent).toBe(words)
    expect(said().filter((x) => x === words)).toHaveLength(1)
    press(1, 'ask')
    mock.askReachCheck.mockResolvedValueOnce(answer(other, asked))
    press(1, 'yes')
    await settle()
    expect(screen.queryByTestId('field-worker-people-reach-changed')).toBeNull() // the next press clears them
  })

  it('the person is gone from the list (404) ⇒ the words stand above it', async () => {
    const [me, other] = [joined(1), joined(2)]
    mock.people.mockResolvedValueOnce(page([me, other])).mockResolvedValueOnce(page([other]))
    mock.askReachCheck.mockRejectedValueOnce(refusal(404, 'field_worker.person_not_found'))
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    const words = screen.getByTestId('field-worker-people-reach-changed')
    expect(screen.getByTestId('field-worker-people-list')).not.toContainElement(words)
  })

  it('the list was switched off meanwhile ⇒ the page’s own line, ⛔ "something has changed"; the 25 ⇒ its own words, the button back, a NEW key next time', async () => {
    const me = joined(1)
    mock.people.mockResolvedValueOnce(page([me])).mockRejectedValueOnce(refusal(404, 'field_worker.people_unavailable'))
    mock.askReachCheck.mockRejectedValueOnce(refusal(422, 'field_worker.reach_check_limit')).mockRejectedValueOnce(refusal(404, 'field_worker.people_unavailable'))
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    expect(at(0, 'failure')!.textContent).toBe('You have told the Trust about 25 people who are still being looked into. Please wait.')
    expect(mock.people).toHaveBeenCalledTimes(1)
    press(0, 'ask')
    expect(at(0, 'failure')).toBeNull()
    press(0, 'yes')
    await settle()
    const keys = mock.askReachCheck.mock.calls.map((c) => c[1] as string)
    expect(new Set(keys).size).toBe(2)
    expect(screen.getByTestId('field-worker-people-unavailable')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-people-reach-changed')).toBeNull()
  })

  it('OFFLINE: what was told is shown on the copy’s own IST day with ⛔ button; the next IST day the name goes, and every trace with it (I3)', async () => {
    const copy = [joined(1, { reach: asked }), joined(2)]
    vi.useFakeTimers({ now: new Date('2026-12-21T10:00:00+05:30'), toFake: ['Date'] })
    writeCopy(new Date('2026-12-21T09:00:00+05:30'), copy)
    mock.people.mockRejectedValue(new TypeError('Network request failed'))
    renderIn('en')
    await settle()
    expect(at(0, 'said')).toHaveTextContent('You told the Trust on 20 December 2026 that you cannot reach them')
    expect(screen.getByTestId('field-worker-people-list').querySelectorAll('button')).toHaveLength(0)
    cleanup()
    vi.setSystemTime(new Date('2026-12-22T00:00:30+05:30'))
    renderIn('en')
    await settle()
    expect(screen.getByTestId('field-worker-person-0')).toBeInTheDocument() // the line stays
    expect(screen.queryByTestId('field-worker-person-0-reach')).toBeNull()
    expect(document.body.textContent).not.toContain('20 December')
  })
  // ── code review ──
  it('a press after a success takes a NEW key — ask, take back, ask again', async () => {
    const me = joined(1)
    mock.people.mockResolvedValueOnce(page([me]))
    mock.askReachCheck.mockResolvedValueOnce(answer(me, asked)).mockResolvedValueOnce(answer(me, asked))
    mock.withdrawReachCheck.mockResolvedValueOnce(answer(me, mayAsk))
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    press(0, 'take-back')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    const keys = [...mock.askReachCheck.mock.calls, ...mock.withdrawReachCheck.mock.calls].map((c) => c[1] as string)
    expect(keys).toHaveLength(3)
    expect(new Set(keys).size).toBe(3)
  })

  it('I3, the phone’s cache: an answer is ⛔ put on a line shown without a name', () => {
    const [named, nameless] = [joined(1), joined(2, { name: null, reach: { state: 'none', askedOn: null, mayAsk: false } })]
    const cached = { pages: [{ items: [named, nameless], nextCursor: null, fetchedAt: '2026-12-21T00:00:00.000Z' }], pageParams: [null] }
    expect(withReach(cached, nameless.attributionId, asked)!.pages[0]!.items).toEqual([named, nameless])
    expect(withReach(cached, named.attributionId, asked)!.pages[0]!.items[0]!.reach).toEqual(asked) // CONTROL
  })

  it('while a page is being read, ⛔ a press is sent — even one in the same frame as "Show more"', async () => {
    const me = joined(1)
    mock.people.mockResolvedValueOnce(page([me], 'next')).mockReturnValueOnce(new Promise(() => {}))
    renderIn('en')
    await settle()
    press(0, 'ask')
    const yes = at(0, 'yes')!
    await act(async () => {
      for (const b of [screen.getByTestId('field-worker-people-more'), yes]) b.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await tick()
    expect(mock.people).toHaveBeenCalledTimes(2)
    expect(mock.askReachCheck).not.toHaveBeenCalled()
    expect(at(0, 'yes')).toBeDisabled()
  })

  it('"off" answered to a press, and the list then reads fine ⇒ the row still says it failed', async () => {
    const me = joined(1)
    mock.people.mockResolvedValue(page([me]))
    mock.askReachCheck.mockRejectedValueOnce(refusal(404, 'field_worker.people_unavailable'))
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    expect(mock.people).toHaveBeenCalledTimes(2)
    expect(at(0, 'failure')!.textContent).toBe(fw('error_generic', 'en'))
    expect(at(0, 'ask')).not.toBeNull()
  })

  it('"Show more" during the reload after "something has changed" is held: ⛔ "More people are shown", and the words stay', async () => {
    const me = joined(1)
    mock.people.mockResolvedValueOnce(page([me], 'next')).mockReturnValueOnce(new Promise(() => {}))
    mock.askReachCheck.mockRejectedValueOnce(refusal(409, 'field_worker.reach_check_already_open'))
    renderIn('en')
    await settle()
    press(0, 'ask')
    press(0, 'yes')
    await settle()
    const more = screen.getByTestId('field-worker-people-more')
    expect(more).toBeDisabled()
    await act(async () => {
      more.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await settle()
    expect(said()).not.toContain(fw('people.more_loaded', 'en'))
    expect(screen.getByTestId('field-worker-people-reach-changed')).toBeInTheDocument()
  })
})
