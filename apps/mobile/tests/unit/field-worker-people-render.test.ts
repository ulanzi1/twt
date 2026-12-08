// @vitest-environment jsdom
// Story 13.3b (Tasks 3.4, 6.1, 6.2, 6.4; AC11, AC12, AC14; I11; TR9) — the worker's PEOPLE screen EXECUTED in React DOM inside a REAL
// `<LocaleProvider>` with the REAL `t()` and a REAL TanStack `useInfiniteQuery` (the 13.3a render harness: tamagui / react-native mocked,
// the worker API and session mocked, MMKV a Map):
//   · each line: the name WHOLE when sent, the joined day (Latin digits, the locale's month) or "Has not finished joining", the three steps
//     with the Panel's RULED words (each ROW one labelled unit — V6, BigDev's F-TB1 ruling); empty, loading, error, 404 unavailable (the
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
vi.mock('../../lib/field-worker-api', () => ({ fieldWorkerApi: { people: mock.people } }))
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
const { PEER_REQUEST_DEHYDRATE_OPTIONS } = await import('../../components/peer-request/peer-request-cache')
const { default: PeopleScreen } = await import('../../app/(field-worker)/field-worker/people')

const fw = (key: string, locale: 'hi' | 'en', params?: Record<string, string>) => t(key, params, { locale, namespace: 'field_worker_app' })
const settle = () => act(() => new Promise((r) => setTimeout(r, 20)))

type Line = { attributionId: string; name: string | null; joinedOn: string | null; identityChecked: boolean; fee: 'paid' | 'not_paid' | 'not_paid_optional'; firstContribution: boolean }
const line = (n: number, over: Partial<Line> = {}): Line => ({
  attributionId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `Person ${n}`,
  joinedOn: null,
  identityChecked: false,
  fee: 'not_paid',
  firstContribution: false,
  ...over,
})

let qc: QueryClient
function renderIn(locale: 'hi' | 'en' = 'hi') {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: locale }, createElement(PeopleScreen))))
}

const writeCopy = (writtenAt: Date, items: Line[]) => mock.store.set('field-worker-people:w-1', JSON.stringify({ writtenAt: writtenAt.toISOString(), items }))

beforeEach(() => {
  mock.store.clear()
  mock.people.mockReset()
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

describe('the people page — lines (AC11)', () => {
  it.each(['hi', 'en'] as const)('[%s] the name whole; the joined day (Latin digits) or "Has not finished joining"; the three steps in the RULED words', async (locale) => {
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, { name: 'Sita Kumari Devi Prasad Singh', joinedOn: '2026-12-01', identityChecked: true, fee: 'paid', firstContribution: true }),
        line(2, { name: null, joinedOn: null, fee: 'not_paid_optional' }),
        line(3, { name: 'Ram', fee: 'not_paid' }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await settle()
    expect(mock.people).toHaveBeenCalledWith(undefined)
    expect(screen.getByTestId('field-worker-person-0-name')).toHaveTextContent('Sita Kumari Devi Prasad Singh')
    // 2026-12-01: day "1" (⛔ 11, 21, 31 — the digit before it is not a digit), the locale's month name, the year.
    expect(screen.getByTestId('field-worker-person-0-joined').textContent).toMatch(locale === 'hi' ? /(^|\D)1 दिसंबर 2026/ : /(^|\D)1 December 2026/)
    expect(screen.getByTestId('field-worker-person-0-joined').textContent).not.toMatch(/[०-९]/)
    expect(screen.getByTestId('field-worker-person-0-identity')).toHaveTextContent(fw('people.identity_yes', locale))
    expect(screen.getByTestId('field-worker-person-0-fee')).toHaveTextContent(fw('people.fee_paid', locale))
    expect(screen.getByTestId('field-worker-person-0-first-contribution')).toHaveTextContent(fw('people.first_contribution_made', locale))
    // A line with no name shows no name slot at all; before Submit — the unfinished line.
    expect(screen.queryByTestId('field-worker-person-1-name')).toBeNull()
    expect(screen.getByTestId('field-worker-person-1-joined')).toHaveTextContent(fw('people.not_joined', locale))
    expect(screen.getByTestId('field-worker-person-1-fee')).toHaveTextContent(fw('people.fee_not_paid_optional', locale))
    expect(screen.getByTestId('field-worker-person-2-fee')).toHaveTextContent(fw('people.fee_not_paid', locale))
    expect(screen.getByTestId('field-worker-person-2-identity')).toHaveTextContent(fw('people.identity_not_yet', locale))
    expect(screen.getByTestId('field-worker-person-2-first-contribution')).toHaveTextContent(fw('people.first_contribution_not_yet', locale))
    expect(screen.queryByTestId('field-worker-people-more')).toBeNull()
  })

  it.each(['hi', 'en'] as const)('[%s] F-TB1 (BigDev) — each ROW is ONE labelled unit: name, join line, the three steps, in screen order; a nameless row has no name part; the steps are NOT separate units', async (locale) => {
    mock.people.mockResolvedValueOnce({
      items: [
        line(1, { name: 'Sita Devi', joinedOn: '2026-12-01', identityChecked: true, fee: 'paid', firstContribution: true }),
        line(2, { name: null, joinedOn: null, fee: 'not_paid_optional' }),
      ],
      nextCursor: null,
    })
    renderIn(locale)
    await settle()
    const row0 = screen.getByTestId('field-worker-person-0')
    const joined0 = screen.getByTestId('field-worker-person-0-joined').textContent
    expect(row0).toHaveAttribute(
      'aria-label',
      ['Sita Devi', joined0, fw('people.identity_yes', locale), fw('people.fee_paid', locale), fw('people.first_contribution_made', locale)].join(', '),
    )
    expect(screen.getByTestId('field-worker-person-1')).toHaveAttribute(
      'aria-label',
      [fw('people.not_joined', locale), fw('people.identity_not_yet', locale), fw('people.fee_not_paid_optional', locale), fw('people.first_contribution_not_yet', locale)].join(', '),
    )
    for (const part of ['identity', 'fee', 'first-contribution']) {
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
    await settle()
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
    qc.setQueryData(['field-worker', 'w-1', 'me'], { district: 'Patna', code: 'ABC123', counts: { usedCode: 1, identityChecked: 0, feePaid: 0, firstContribution: 0 } })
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
