// @vitest-environment jsdom
// Story 13.3c (Tasks 6.2, 6.3; AC8, AC9, AC10; I7, I9; TR8, TR13, TR24) — the worker's VISITS screen and VISIT FORM executed in React DOM
// inside a REAL `<LocaleProvider>` with the REAL `t()` and REAL TanStack queries / mutations (the 13.3b people harness: tamagui /
// react-native mocked, the worker API and session mocked, MMKV a Map):
//   · the visits screen: "Planned" grouped by the IST day ("Date passed", "Today", "Later"), each visit one labelled unit; "Mark done"
//     ONLY for a visit dated today or earlier; "Past visits" with status and people met; empty / error states announced; "Show more";
//     page 1 of "Planned" saved; OFFLINE: the saved copy with "last updated", the offline line, and EVERY write control disabled with
//     "You need a network to change your visits." — the form opened with the offline flag as a ROUTE PARAM;
//   · the form: plan (date window, four kinds, the count), its payload and ONE key; a TIMEOUT locks it (inputs frozen, Back held for back
//     actions ONLY — ⛔ a REPLACE) and "Try again" resends the SAME payload with the SAME key; a busy answer keeps the key with no lock
//     and offers to leave; a refusal releases the key and shows its line; a 2xx updates the home's cached `/me` WITHOUT a refetch and
//     goes back; the lock is cleared when the worker session ends; missing params ⇒ back by path;
//   · nothing money in the rendered English.
// Code review 2026-12-09 — the TR24 leg runs against an ACTIVE observer of the home's `/me` (⛔ an unobserved key cannot show a refetch);
// an unknown outcome stays open across a busy answer; "Try again" resends the KEPT payload after IST midnight; a refusal that proves the
// list stale refreshes it; mark done and cancel name the visit; the mark-done 422 and the field errors have their own lines (announced);
// the list on screen with the writes off has "Try again" and says why; "Try again" from the offline copy; a failed "Show more".
// Round 2 (2026-12-09): a failed refetch that is NOT offline-class; "Try again" over the list shows its progress and says every new
// failure; a busy answer to the retry of an unknown outcome says BOTH things; no field error beside a kept payload; the marker's wiring
// through TWO writes on one cache; the legs the review showed could not fail (the retry-from-copy "loading" is now cleared before the press).
// Round 3 (2026-12-09): a PLAIN busy answer says ⛔ "we could not tell if this was saved"; a failed "Show more" and a list failure are never
// mistaken for each other (a refetch starting after a failed "Show more"; a "Show more" in flight over a stale list error); no field error
// over a first attempt in flight when the IST day turns.
// jsdom cannot prove focus, layout at font 2.0 or TalkBack — the device pass does (Task 8).
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider, QueryObserver } from '@tanstack/react-query'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settleWith } from './_settle'

const mock = vi.hoisted(() => ({
  store: new Map<string, string>(),
  visits: vi.fn(),
  me: vi.fn(),
  planVisit: vi.fn(),
  changeVisit: vi.fn(),
  completeVisit: vi.fn(),
  cancelVisit: vi.fn(),
  announce: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  canGoBack: true,
  params: {} as Record<string, string>,
  workerSession: { fieldWorkerId: 'w-1' } as { fieldWorkerId: string } | null,
  beforeRemove: new Set<(e: { data: { action: { type: string } }; preventDefault: () => void }) => void>(),
}))

vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: {
    getItem: (k: string) => mock.store.get(k) ?? null,
    setItem: (k: string, v: string) => void mock.store.set(k, v),
    removeItem: (k: string) => void mock.store.delete(k),
    getAllKeys: () => [...mock.store.keys()],
  },
}))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ workerSession: mock.workerSession }) }))
vi.mock('../../lib/field-worker-api', () => ({
  fieldWorkerApi: {
    visits: mock.visits,
    me: mock.me,
    planVisit: mock.planVisit,
    changeVisit: mock.changeVisit,
    completeVisit: mock.completeVisit,
    cancelVisit: mock.cancelVisit,
  },
}))
vi.mock('expo-router', () => ({
  useRouter: () => ({ back: mock.back, replace: mock.replace, push: mock.push, canGoBack: () => mock.canGoBack }),
  useLocalSearchParams: () => mock.params,
}))
vi.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    addListener: (_type: string, fn: (e: { data: { action: { type: string } }; preventDefault: () => void }) => void) => {
      mock.beforeRemove.add(fn)
      return () => void mock.beforeRemove.delete(fn)
    },
  }),
}))
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    AppState: { addEventListener: () => ({ remove: () => undefined }) },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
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
    Input: (p: P) =>
      createElement('input', {
        'data-testid': p.testID,
        'aria-label': p.accessibilityLabel,
        value: p.value,
        disabled: p.disabled,
        onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value),
        onBlur: p.onBlur,
      }),
  }
})

const { ApiError } = await import('@twt/api-client')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const { todayInIst, toDisplayDate } = await import('../../lib/peer-request')
const { addDays } = await import('../../lib/future-date')
const { fieldWorkerHomeQueryKey } = await import('../../lib/field-worker-snapshot')
const { fieldWorkerVisitsPrefix, fieldWorkerVisitsQueryKey } = await import('../../lib/field-worker-visits-cache')
const { default: VisitsScreen } = await import('../../app/(field-worker)/field-worker/visits')
const { default: VisitForm } = await import('../../app/(field-worker)/field-worker/visit')

const fw = (key: string, locale: 'hi' | 'en', params?: Record<string, string>) => t(key, params, { locale, namespace: 'field_worker_app' })
const settle = settleWith(() => qc)
const TODAY = todayInIst(new Date())
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
type Visit = { visitId: string; plannedOn: string; kind: 'school_visit' | 'teacher_meetup' | 'union_hall' | 'other'; expectedPeople: number; status: 'planned' | 'done' | 'cancelled'; metPeople: number | null }
const visit = (n: number, over: Partial<Visit> = {}): Visit => ({ visitId: id(n), plannedOn: TODAY, kind: 'school_visit', expectedPeople: 10, status: 'planned', metPeople: null, ...over })

let qc: QueryClient
function renderIn(node: ReactNode, locale: 'hi' | 'en' = 'hi') {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: locale }, node)))
}
const fireBeforeRemove = (type: string) => {
  let prevented = false
  for (const fn of mock.beforeRemove) fn({ data: { action: { type } }, preventDefault: () => void (prevented = true) })
  return prevented
}

beforeEach(() => {
  mock.store.clear()
  for (const f of [mock.visits, mock.me, mock.planVisit, mock.changeVisit, mock.completeVisit, mock.cancelVisit]) f.mockReset()
  for (const f of [mock.announce, mock.back, mock.replace, mock.push]) f.mockClear()
  mock.canGoBack = true
  mock.params = {}
  mock.workerSession = { fieldWorkerId: 'w-1' }
  mock.beforeRemove.clear()
})
afterEach(() => cleanup())

describe('the visits screen (AC8, AC10)', () => {
  it.each(['hi', 'en'] as const)('[%s] "Planned": grouped Date passed / Today / Later; one labelled unit per visit; Mark done ONLY for today or earlier', async (locale) => {
    mock.visits.mockResolvedValueOnce({
      items: [
        visit(1, { plannedOn: addDays(TODAY, -2) }),
        visit(2, { plannedOn: TODAY, kind: 'union_hall', expectedPeople: 999 }),
        visit(3, { plannedOn: addDays(TODAY, 4), kind: 'teacher_meetup' }),
      ],
      nextCursor: null,
    })
    renderIn(createElement(VisitsScreen), locale)
    await settle()
    expect(mock.visits).toHaveBeenCalledWith('upcoming', undefined)
    expect(screen.getByTestId('field-worker-visits-group-date-passed')).toHaveTextContent(fw('visits.section_date_passed', locale))
    expect(screen.getByTestId('field-worker-visits-group-today')).toHaveTextContent(fw('visits.section_today', locale))
    expect(screen.getByTestId('field-worker-visits-group-later')).toHaveTextContent(fw('visits.section_later', locale))
    const label = [toDisplayDate(TODAY), fw('visit.kind_union_hall', locale), fw('visits.expected', locale, { count: '999' })].join(', ')
    expect(screen.getByLabelText(label)).toBeInTheDocument()
    expect(screen.getByTestId(`field-worker-visit-${id(1)}-done`)).toBeInTheDocument()
    expect(screen.getByTestId(`field-worker-visit-${id(2)}-done`)).toBeInTheDocument()
    expect(screen.queryByTestId(`field-worker-visit-${id(3)}-done`)).toBeNull()
    expect(screen.getByTestId(`field-worker-visit-${id(3)}-change`)).toBeInTheDocument()
    // Page 1 of "Planned" is saved (C6).
    expect(JSON.parse(mock.store.get('field-worker-visits:w-1')!).items).toHaveLength(3)
  })

  it('opens the form with ROUTE PARAMS (the visit’s fields and the offline flag); "Plan a visit" opens plan mode', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: null })
    renderIn(createElement(VisitsScreen))
    await settle()
    fireEvent.click(screen.getByTestId(`field-worker-visit-${id(1)}-done`))
    expect(mock.push).toHaveBeenLastCalledWith({
      pathname: '/(field-worker)/field-worker/visit',
      params: { mode: 'complete', offline: '0', visitId: id(1), plannedOn: TODAY, kind: 'school_visit', expectedPeople: '10' },
    })
    fireEvent.click(screen.getByTestId('field-worker-visits-plan'))
    expect(mock.push).toHaveBeenLastCalledWith({ pathname: '/(field-worker)/field-worker/visit', params: { mode: 'plan', offline: '0' } })
  })

  it('"Past visits": done with people met, cancelled; no act; empty announced', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: null })
    renderIn(createElement(VisitsScreen), 'en')
    await settle()
    mock.visits.mockResolvedValueOnce({ items: [visit(4, { status: 'done', metPeople: 7 }), visit(5, { status: 'cancelled' })], nextCursor: null })
    fireEvent.click(screen.getByTestId('field-worker-visits-view-past'))
    await settle()
    expect(mock.visits).toHaveBeenLastCalledWith('past', undefined)
    expect(screen.getByTestId(`field-worker-visit-${id(4)}`)).toHaveTextContent(fw('visits.met', 'en', { count: '7' }))
    expect(screen.getByTestId(`field-worker-visit-${id(5)}`)).toHaveTextContent(fw('visits.status_cancelled', 'en'))
    expect(screen.queryByTestId(`field-worker-visit-${id(4)}-change`)).toBeNull()
    cleanup()
    mock.visits.mockResolvedValueOnce({ items: [], nextCursor: null })
    renderIn(createElement(VisitsScreen))
    await settle()
    expect(screen.getByTestId('field-worker-visits-empty')).toHaveTextContent(fw('visits.empty_upcoming', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('visits.empty_upcoming', 'hi'))
  })

  it('"Show more" appends the next page and says so', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: 'c-1' })
    renderIn(createElement(VisitsScreen))
    await settle()
    mock.visits.mockResolvedValueOnce({ items: [visit(2, { plannedOn: addDays(TODAY, 1) })], nextCursor: null })
    fireEvent.click(screen.getByTestId('field-worker-visits-more'))
    await settle()
    expect(mock.visits).toHaveBeenLastCalledWith('upcoming', 'c-1')
    expect(screen.getByTestId(`field-worker-visit-${id(2)}`)).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('visits.more_loaded', 'hi'))
  })

  it('AC9 / AC10 — OFFLINE: the saved copy with "last updated" and the offline line; EVERY write control disabled with the plain line; the form gets offline=1', async () => {
    mock.store.set('field-worker-visits:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), items: [visit(1)] }))
    mock.visits.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(VisitsScreen))
    await settle()
    expect(screen.getByTestId(`field-worker-visit-${id(1)}`)).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-visits-last-updated')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-visits-offline')).toHaveTextContent(fw('visits.offline', 'hi'))
    expect(screen.getByTestId('field-worker-visits-needs-network')).toHaveTextContent(fw('visits.needs_network', 'hi'))
    for (const tid of ['field-worker-visits-plan', `field-worker-visit-${id(1)}-change`, `field-worker-visit-${id(1)}-done`, `field-worker-visit-${id(1)}-cancel`]) {
      expect(screen.getByTestId(tid), tid).toBeDisabled()
    }
    expect(mock.announce).toHaveBeenCalledWith(fw('visits.offline', 'hi'))
    expect(screen.queryByTestId('field-worker-visits-more')).toBeNull()
  })

  it('a failure that is NOT offline-class is the error state (announced), and the write controls stay on', async () => {
    mock.visits.mockRejectedValueOnce(new SyntaxError('Unexpected token <'))
    renderIn(createElement(VisitsScreen))
    await settle()
    expect(screen.getByTestId('field-worker-visits-error')).toHaveTextContent(fw('error_generic', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    expect(screen.getByTestId('field-worker-visits-plan')).not.toBeDisabled()
    expect(screen.queryByTestId('field-worker-visits-needs-network')).toBeNull()
  })

  it('AC9 — a failed REFETCH with the list ON SCREEN (the one every 2xx write starts): the writes are off with the plain line SAID, "Try again" shows its progress, a SECOND failure is said again, and a good retry restores them', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: null })
    renderIn(createElement(VisitsScreen))
    await settle()
    expect(screen.getByTestId('field-worker-visits-plan')).not.toBeDisabled()
    expect(screen.queryByTestId('field-worker-visits-retry')).toBeNull()
    mock.visits.mockRejectedValueOnce(new TypeError('Network request failed'))
    await act(async () => {
      await qc.invalidateQueries({ queryKey: fieldWorkerVisitsPrefix('w-1') })
    })
    await settle()
    expect(screen.getByTestId(`field-worker-visit-${id(1)}`)).toBeInTheDocument() // the list stays
    expect(screen.getByTestId('field-worker-visits-needs-network')).toHaveTextContent(fw('visits.needs_network', 'hi'))
    for (const tid of ['field-worker-visits-plan', `field-worker-visit-${id(1)}-change`, `field-worker-visit-${id(1)}-cancel`]) expect(screen.getByTestId(tid), tid).toBeDisabled()
    expect(screen.getByTestId('field-worker-visits-retry')).toBeInTheDocument()
    expect(mock.announce.mock.calls.filter(([m]) => m === fw('visits.needs_network', 'hi'))).toHaveLength(1) // said ONCE
    // ⭐ round 2 — "Try again" over the list: the press says "Loading…", a spinner shows and the button is OFF while it runs…
    mock.announce.mockClear()
    let fail!: (e: unknown) => void
    mock.visits.mockImplementationOnce(() => new Promise((_ok, no) => void (fail = no)))
    fireEvent.click(screen.getByTestId('field-worker-visits-retry'))
    await settle()
    expect(screen.getByTestId('field-worker-visits-retrying')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-visits-retry')).toBeDisabled()
    expect(mock.announce).toHaveBeenCalledWith(t('loading', undefined, { locale: 'hi', namespace: 'common' }))
    // …and a SECOND failure is not silent.
    await act(async () => fail(new TypeError('Network request failed')))
    await settle()
    expect(screen.queryByTestId('field-worker-visits-retrying')).toBeNull()
    expect(screen.getByTestId('field-worker-visits-retry')).not.toBeDisabled()
    expect(mock.announce.mock.calls.filter(([m]) => m === fw('visits.needs_network', 'hi'))).toHaveLength(1) // said AGAIN (the log was cleared)
    mock.visits.mockResolvedValueOnce({ items: [visit(1), visit(2, { plannedOn: addDays(TODAY, 1) })], nextCursor: null })
    fireEvent.click(screen.getByTestId('field-worker-visits-retry'))
    await settle()
    expect(screen.getByTestId('field-worker-visits-plan')).not.toBeDisabled()
    expect(screen.queryByTestId('field-worker-visits-needs-network')).toBeNull()
    expect(screen.queryByTestId('field-worker-visits-retry')).toBeNull()
    expect(screen.getByTestId(`field-worker-visit-${id(2)}`)).toBeInTheDocument()
  })

  it('a failed REFETCH that is NOT offline-class (a 5xx) with the list on screen: the generic error line and "Try again", SAID; the writes stay ON; a good retry shows the new list', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: null })
    renderIn(createElement(VisitsScreen))
    await settle()
    mock.visits.mockRejectedValueOnce(new ApiError(500, 'x', 'x'))
    await act(async () => {
      await qc.invalidateQueries({ queryKey: fieldWorkerVisitsPrefix('w-1') })
    })
    await settle()
    expect(screen.getByTestId(`field-worker-visit-${id(1)}`)).toBeInTheDocument() // the old list stays — and may be out of date
    expect(screen.getByTestId('field-worker-visits-error')).toHaveTextContent(fw('error_generic', 'hi'))
    expect(screen.getByTestId('field-worker-visits-retry')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-visits-needs-network')).toBeNull()
    expect(screen.getByTestId('field-worker-visits-plan')).not.toBeDisabled() // a server fault is ⛔ "no network": the writes stay on
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    mock.visits.mockResolvedValueOnce({ items: [visit(1), visit(2, { plannedOn: addDays(TODAY, 1) })], nextCursor: null })
    fireEvent.click(screen.getByTestId('field-worker-visits-retry'))
    await settle()
    expect(screen.queryByTestId('field-worker-visits-error')).toBeNull()
    expect(screen.queryByTestId('field-worker-visits-retry')).toBeNull()
    expect(screen.getByTestId(`field-worker-visit-${id(2)}`)).toBeInTheDocument()
  })

  it('TR25 — "Try again" from the OFFLINE copy keeps the copy on screen while it retries, says it is loading, then shows the live list', async () => {
    mock.store.set('field-worker-visits:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), items: [visit(1)] }))
    mock.visits.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(VisitsScreen))
    await settle()
    expect(screen.getByTestId('field-worker-visits-offline')).toBeInTheDocument()
    let release!: (v: unknown) => void
    mock.visits.mockImplementationOnce(() => new Promise((r) => void (release = r)))
    // ⭐ round 2 — the mount ALSO said "Loading…" (the bare spinner), so without this the assertion below held whether or not the retry spoke
    mock.announce.mockClear()
    fireEvent.click(screen.getByTestId('field-worker-visits-retry'))
    await settle()
    expect(screen.getByTestId(`field-worker-visit-${id(1)}`)).toBeInTheDocument() // the copy, while it retries
    expect(mock.announce).toHaveBeenCalledWith(t('loading', undefined, { locale: 'hi', namespace: 'common' }))
    await act(async () => release({ items: [visit(1), visit(2, { plannedOn: addDays(TODAY, 1) })], nextCursor: null }))
    await settle()
    expect(screen.queryByTestId('field-worker-visits-offline')).toBeNull()
    expect(screen.getByTestId(`field-worker-visit-${id(2)}`)).toBeInTheDocument()
  })

  it('a failed "Show more" keeps the list, says so with WHY the writes went off, and the button becomes "Try again"', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: 'c-1' })
    renderIn(createElement(VisitsScreen))
    await settle()
    mock.visits.mockRejectedValueOnce(new TypeError('Network request failed'))
    fireEvent.click(screen.getByTestId('field-worker-visits-more'))
    await settle()
    expect(screen.getByTestId('field-worker-visits-more-failed')).toHaveTextContent(fw('visits.more_failed', 'hi'))
    expect(screen.getByTestId(`field-worker-visit-${id(1)}`)).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-visits-more')).toHaveTextContent(fw('retry', 'hi'))
    expect(screen.queryByTestId('field-worker-visits-retry')).toBeNull() // ⭐ round 2 — the "Show more" button IS the "Try again"; ONE control, one meaning
    expect(mock.announce).toHaveBeenCalledWith(`${fw('visits.more_failed', 'hi')} ${fw('visits.needs_network', 'hi')}`)
    // …and the needs-network line is NOT said a second time on its own.
    expect(mock.announce.mock.calls.filter(([m]) => m === fw('visits.needs_network', 'hi'))).toHaveLength(0)
  })

  // Code review round 3 — TanStack keeps `status: 'error'` (with the pages) while the next fetch runs and resets its fetch direction on every
  // new fetch, so "which error is this" must come from the error's own stamp, ⛔ the direction of the fetch that is running NOW.
  it('R3: after a failed SHOW MORE (5xx), a plain refetch STARTING is ⛔ a list failure — no error line, nothing said, no spinner; and when that refetch really FAILS, it is', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: 'c-1' })
    renderIn(createElement(VisitsScreen))
    await settle()
    mock.visits.mockRejectedValueOnce(new ApiError(500, 'x', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visits-more'))
    await settle()
    expect(screen.getByTestId('field-worker-visits-more-failed')).toBeInTheDocument()
    mock.announce.mockClear()
    let fail!: (e: unknown) => void
    mock.visits.mockImplementationOnce(() => new Promise((_ok, no) => void (fail = no)))
    await act(async () => {
      void qc.invalidateQueries({ queryKey: fieldWorkerVisitsPrefix('w-1') }) // what a 2xx write does
    })
    await settle()
    expect(screen.queryByTestId('field-worker-visits-error')).toBeNull()
    expect(screen.queryByTestId('field-worker-visits-retrying')).toBeNull()
    expect(screen.getByTestId('field-worker-visits-more-failed')).toBeInTheDocument() // still the "Show more" error — it is the one standing
    expect(mock.announce.mock.calls.map(([m]) => m)).not.toContain(fw('error_generic', 'hi'))
    expect(mock.announce.mock.calls.map(([m]) => m)).not.toContain(t('loading', undefined, { locale: 'hi', namespace: 'common' }))
    // …and when the refetch itself FAILS, that is a list failure: the line, "Try again", and it is said.
    await act(async () => fail(new ApiError(500, 'x', 'x')))
    await settle()
    expect(screen.getByTestId('field-worker-visits-error')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-visits-retry')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-visits-more-failed')).toBeNull()
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
  })

  it('R3: with a stale LIST error showing, tapping "Show more" is ⛔ "could not load more" while it loads — nothing list-level is said then; if it then fails, THAT is the "Show more" error', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1)], nextCursor: 'c-1' })
    renderIn(createElement(VisitsScreen))
    await settle()
    mock.visits.mockRejectedValueOnce(new ApiError(500, 'x', 'x'))
    await act(async () => {
      await qc.invalidateQueries({ queryKey: fieldWorkerVisitsPrefix('w-1') })
    })
    await settle()
    expect(screen.getByTestId('field-worker-visits-error')).toBeInTheDocument()
    mock.announce.mockClear()
    let fail!: (e: unknown) => void
    mock.visits.mockImplementationOnce(() => new Promise((_ok, no) => void (fail = no)))
    fireEvent.click(screen.getByTestId('field-worker-visits-more'))
    await settle()
    expect(screen.queryByTestId('field-worker-visits-more-failed')).toBeNull() // ⛔ not while it is LOADING
    expect(screen.queryByTestId('field-worker-visits-retrying')).toBeNull() // the list's spinner is not the "Show more" fetch's
    expect(screen.queryByTestId('field-worker-visits-error')).toBeNull() // nothing list-level while a "Show more" is in flight
    expect(mock.announce.mock.calls.map(([m]) => m)).not.toContain(t('loading', undefined, { locale: 'hi', namespace: 'common' }))
    await act(async () => fail(new ApiError(500, 'x', 'x')))
    await settle()
    expect(screen.getByTestId('field-worker-visits-more-failed')).toBeInTheDocument() // NOW it is the "Show more" error
    expect(screen.queryByTestId('field-worker-visits-retry')).toBeNull() // one control (the "Show more" button is the "Try again")
  })

  it('I7 — nothing money in the rendered English', async () => {
    mock.visits.mockResolvedValueOnce({ items: [visit(1), visit(2, { plannedOn: addDays(TODAY, -1) })], nextCursor: 'c' })
    const { container } = renderIn(createElement(VisitsScreen), 'en')
    await settle()
    expect(container.textContent).not.toMatch(/₹|commission|earned|payment|credit|qualified/i)
  })
})

describe('the visit form (AC8, AC9)', () => {
  const answer = (over: Partial<Visit> = {}) => ({ visit: visit(9, over) })
  const typeIn = (tid: string, value: string) => fireEvent.change(screen.getByTestId(tid), { target: { value } })

  function fillPlan(date = toDisplayDate(addDays(TODAY, 3)), count = '12') {
    typeIn('field-worker-visit-date', date)
    fireEvent.click(screen.getByTestId('field-worker-visit-kind-teacher_meetup'))
    typeIn('field-worker-visit-count', count)
  }

  it.each(['hi', 'en'] as const)('[%s] plan: the four kinds, the window refused at +91 (its line), the payload sent with ONE key; a 2xx updates the home’s /me WITHOUT a refetch and goes back', async (locale) => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm), locale)
    for (const k of ['school_visit', 'teacher_meetup', 'union_hall', 'other']) {
      expect(screen.getByTestId(`field-worker-visit-kind-${k}`)).toHaveTextContent(fw(`visit.kind_${k}`, locale))
    }
    fillPlan(toDisplayDate(addDays(TODAY, 91)))
    expect(screen.getByTestId('field-worker-visit-date-error')).toHaveTextContent(fw('visit.date_invalid', locale))
    expect(screen.getByTestId('field-worker-visit-send')).toBeDisabled()
    expect(mock.announce).toHaveBeenCalledWith(fw('visit.date_invalid', locale)) // the field error is SAID, not only shown
    typeIn('field-worker-visit-date', toDisplayDate(addDays(TODAY, 3)))
    qc.setQueryData(fieldWorkerHomeQueryKey('w-1'), { district: 'Patna', code: '123456', counts: null, nextVisits: [] })
    // ⭐ TR24 — an ACTIVE observer of the home's `/me` (the hidden home is mounted under the form on the device). A plain invalidate of the
    // key refetches an observed query, so `me` below can only stay uncalled if the form updates the cache and leaves it alone.
    const homeObserver = new QueryObserver(qc, { queryKey: fieldWorkerHomeQueryKey('w-1'), queryFn: () => mock.me(), staleTime: Infinity, retry: false })
    const unsubscribe = homeObserver.subscribe(() => undefined)
    mock.planVisit.mockResolvedValueOnce(answer({ plannedOn: addDays(TODAY, 3), kind: 'teacher_meetup', expectedPeople: 12 }))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.planVisit).toHaveBeenCalledTimes(1)
    expect(mock.planVisit.mock.calls[0]![0]).toEqual({ plannedOn: addDays(TODAY, 3), kind: 'teacher_meetup', expectedPeople: 12 })
    expect(typeof mock.planVisit.mock.calls[0]![1]).toBe('string')
    expect((qc.getQueryData(fieldWorkerHomeQueryKey('w-1')) as { nextVisits: unknown[] }).nextVisits).toEqual([
      { visitId: id(9), plannedOn: addDays(TODAY, 3), kind: 'teacher_meetup', expectedPeople: 12 },
    ])
    expect(mock.me).not.toHaveBeenCalled() // ⛔ a refetch of the home (TR24) — the observer above is what makes this leg able to fail
    expect(homeObserver.getCurrentResult().isFetching).toBe(false)
    expect((homeObserver.getCurrentResult().data as { nextVisits: unknown[] }).nextVisits).toHaveLength(1) // the observed home SEES the update
    expect((qc.getQueryData(fieldWorkerHomeQueryKey('w-1')) as { nextVisitsPartial?: boolean }).nextVisitsPartial).toBe(false) // a complete list stays complete
    unsubscribe()
    expect(mock.back).toHaveBeenCalledTimes(1)
    expect(mock.announce).toHaveBeenCalledWith(fw('visit.saved', locale))
  })

  it('TR13 — a TIMEOUT locks the form (inputs frozen; Back held for back actions ONLY, ⛔ a REPLACE); "Try again" resends the SAME payload with the SAME key; the lock is released on success', async () => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm))
    fillPlan()
    mock.planVisit.mockRejectedValueOnce(new CallTimeoutError())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.unknown', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('visit.unknown', 'hi'))
    expect(screen.getByTestId('field-worker-visit-date')).toBeDisabled()
    expect(screen.getByTestId('field-worker-visit-kind-other')).toBeDisabled()
    expect(screen.getByTestId('field-worker-visit-back')).toBeDisabled()
    for (const type of ['GO_BACK', 'POP', 'POP_TO', 'POP_TO_TOP']) expect(fireBeforeRemove(type), type).toBe(true)
    expect(fireBeforeRemove('REPLACE')).toBe(false)
    expect(screen.getByTestId('field-worker-visit-send')).toHaveTextContent(fw('retry', 'hi'))
    mock.planVisit.mockResolvedValueOnce(answer())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.planVisit).toHaveBeenCalledTimes(2)
    expect(mock.planVisit.mock.calls[1]![0]).toEqual(mock.planVisit.mock.calls[0]![0])
    expect(mock.planVisit.mock.calls[1]![1]).toBe(mock.planVisit.mock.calls[0]![1])
    expect(fireBeforeRemove('GO_BACK')).toBe(false)
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it('offline-class (TypeError) locks too; the lock is CLEARED when the worker session ends (the guard must be free to leave)', async () => {
    mock.params = { mode: 'cancel', offline: '0', visitId: id(1), plannedOn: TODAY, kind: 'other', expectedPeople: '1' }
    const r = renderIn(createElement(VisitForm))
    expect(screen.getByTestId('field-worker-visit-cancel-confirm')).toHaveTextContent(fw('visit.cancel_confirm', 'hi'))
    mock.cancelVisit.mockRejectedValueOnce(new TypeError('Network request failed'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(fireBeforeRemove('GO_BACK')).toBe(true)
    mock.workerSession = null
    r.rerender(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: 'hi' }, createElement(VisitForm))))
    await settle()
    expect(fireBeforeRemove('GO_BACK')).toBe(false)
  })

  it('a BUSY answer keeps the key with ⛔ a lock, freezes the inputs, and offers to leave without saving (which releases the key)', async () => {
    mock.params = { mode: 'complete', offline: '0', visitId: id(1), plannedOn: TODAY, kind: 'other', expectedPeople: '1' }
    renderIn(createElement(VisitForm))
    typeIn('field-worker-visit-count', '7')
    mock.completeVisit.mockRejectedValueOnce(new ApiError(503, 'service.unavailable', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.busy', 'hi'))
    // ⭐ round 3 — a REFUSED request is ⛔ "we could not tell if this was saved": only an UNKNOWN outcome earlier says that (the substring
    // match above holds with the extra sentence, so it is asserted OUT, in the shown line and in what is said)
    expect(screen.getByTestId('field-worker-visit-outcome')).not.toHaveTextContent(fw('visit.unknown', 'hi'))
    expect(mock.announce.mock.calls.map(([m]) => m)).toContain(fw('visit.busy', 'hi'))
    expect(mock.announce.mock.calls.map(([m]) => String(m))).not.toContain(`${fw('visit.busy', 'hi')} ${fw('visit.unknown', 'hi')}`)
    expect(mock.announce.mock.calls.map(([m]) => m)).not.toContain(fw('visit.unknown', 'hi'))
    expect(fireBeforeRemove('GO_BACK')).toBe(false)
    expect(screen.getByTestId('field-worker-visit-count')).toBeDisabled()
    mock.completeVisit.mockRejectedValueOnce(new ApiError(503, 'service.unavailable', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.completeVisit.mock.calls[1]![2]).toBe(mock.completeVisit.mock.calls[0]![2]) // the SAME key
    expect(mock.completeVisit.mock.calls[0]!.slice(0, 2)).toEqual([id(1), 7])
    fireEvent.click(screen.getByTestId('field-worker-visit-discard'))
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it.each([
    [new ApiError(409, 'field_worker.visit_closed', 'x'), 'visit.error_closed'],
    [new ApiError(404, 'field_worker.visit_not_found', 'x'), 'visit.error_not_found'],
    [new ApiError(422, 'field_worker.visit_invalid', 'x'), 'visit.error_invalid'],
  ])('a refusal (%s) RELEASES the key and shows its own line; a corrected retry mints a NEW key', async (err, key) => {
    mock.params = { mode: 'change', offline: '0', visitId: id(1), plannedOn: addDays(TODAY, 2), kind: 'other', expectedPeople: '4' }
    renderIn(createElement(VisitForm))
    expect(screen.getByTestId('field-worker-visit-date')).toHaveValue(toDisplayDate(addDays(TODAY, 2)))
    expect(screen.getByTestId('field-worker-visit-count')).toHaveValue('4')
    mock.changeVisit.mockRejectedValueOnce(err)
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw(key, 'hi'))
    expect(screen.getByTestId('field-worker-visit-date')).not.toBeDisabled()
    mock.changeVisit.mockResolvedValueOnce(answer())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.changeVisit.mock.calls[1]![2]).not.toBe(mock.changeVisit.mock.calls[0]![2])
  })

  it('the 100-visit cap’s refusal shows its own line', async () => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm))
    fillPlan()
    mock.planVisit.mockRejectedValueOnce(new ApiError(422, 'field_worker.visit_limit', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.error_limit', 'hi'))
  })

  it('AC9 — opened OFFLINE (the route param): the plain line, and Save is off', async () => {
    mock.params = { mode: 'plan', offline: '1' }
    renderIn(createElement(VisitForm))
    fillPlan()
    expect(screen.getByTestId('field-worker-visit-needs-network')).toHaveTextContent(fw('visits.needs_network', 'hi'))
    expect(screen.getByTestId('field-worker-visit-send')).toBeDisabled()
  })

  it('missing or malformed params ⇒ back to the visits screen BY PATH', async () => {
    mock.params = { mode: 'change', visitId: 'not-a-uuid' }
    renderIn(createElement(VisitForm))
    await settle()
    expect(mock.replace).toHaveBeenCalledWith('/(field-worker)/field-worker/visits')
  })

  // ---- Code review 2026-12-09 ----------------------------------------------------------------------------------------------------

  it('TR13 — an UNKNOWN outcome stays open across a BUSY answer to the retry: still locked, ⛔ "Leave without saving"; the first definite answer releases it', async () => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm))
    fillPlan()
    mock.planVisit.mockRejectedValueOnce(new CallTimeoutError())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(fireBeforeRemove('GO_BACK')).toBe(true)
    // The first request may still be running (a timeout abandons it, it does not abort it): the retry meets "in progress".
    mock.planVisit.mockRejectedValueOnce(new ApiError(409, 'field_worker.idempotency_in_progress', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.busy', 'hi'))
    // ⭐ round 2 — the worker is TOLD why Back is dead: the busy line and "we could not tell if this was saved", said and announced together
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.unknown', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(`${fw('visit.busy', 'hi')} ${fw('visit.unknown', 'hi')}`)
    expect(fireBeforeRemove('GO_BACK')).toBe(true) // ⛔ released by a busy answer
    expect(screen.getByTestId('field-worker-visit-back')).toBeDisabled()
    expect(screen.queryByTestId('field-worker-visit-discard')).toBeNull()
    expect(screen.getByTestId('field-worker-visit-date')).toBeDisabled()
    mock.planVisit.mockResolvedValueOnce(answer())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.planVisit).toHaveBeenCalledTimes(3)
    expect(mock.planVisit.mock.calls[1]![1]).toBe(mock.planVisit.mock.calls[0]![1])
    expect(mock.planVisit.mock.calls[2]![1]).toBe(mock.planVisit.mock.calls[0]![1])
    expect(fireBeforeRemove('GO_BACK')).toBe(false)
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it('TR13 — a DEFINITE refusal after an unknown outcome closes it: the lock is released and the key too', async () => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm))
    fillPlan()
    mock.planVisit.mockRejectedValueOnce(new CallTimeoutError())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(fireBeforeRemove('GO_BACK')).toBe(true)
    mock.planVisit.mockRejectedValueOnce(new ApiError(422, 'field_worker.visit_limit', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.error_limit', 'hi'))
    expect(fireBeforeRemove('GO_BACK')).toBe(false)
    expect(screen.getByTestId('field-worker-visit-date')).not.toBeDisabled()
    // …and the KEY is released too: the corrected resend mints a NEW one (round 2 — the leg's title claimed it, nothing asserted it)
    mock.planVisit.mockResolvedValueOnce(answer())
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.planVisit).toHaveBeenCalledTimes(3)
    expect(mock.planVisit.mock.calls[2]![1]).not.toBe(mock.planVisit.mock.calls[0]![1])
  })

  it('TR4 — "Try again" resends the KEPT payload: after IST midnight a plan dated "today" is still sendable, with the same body and the same key', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }) // only the clock; the timers `settle()` uses stay real
    try {
      vi.setSystemTime(new Date('2026-12-09T18:29:00.000Z')) // 23:59 IST on 2026-12-09
      mock.params = { mode: 'plan', offline: '0' }
      const r = renderIn(createElement(VisitForm))
      fillPlan('09-12-2026', '5')
      mock.planVisit.mockRejectedValueOnce(new CallTimeoutError())
      fireEvent.click(screen.getByTestId('field-worker-visit-send'))
      await settle()
      expect(screen.getByTestId('field-worker-visit-send')).toHaveTextContent(fw('retry', 'hi'))
      vi.setSystemTime(new Date('2026-12-09T18:31:00.000Z')) // 00:01 IST on 2026-12-10 — "09-12-2026" is now a PAST date
      r.rerender(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: 'hi' }, createElement(VisitForm))))
      await settle()
      expect(screen.getByTestId('field-worker-visit-send')).not.toBeDisabled()
      // ⭐ round 2 — "09-12-2026" is a past date NOW, but the form is frozen and "Try again" sends the kept, valid payload: no field error
      // beside it, shown or said (P12 × P14).
      expect(screen.queryByTestId('field-worker-visit-date-error')).toBeNull()
      expect(mock.announce).not.toHaveBeenCalledWith(fw('visit.date_invalid', 'hi'))
      mock.planVisit.mockResolvedValueOnce(answer())
      fireEvent.click(screen.getByTestId('field-worker-visit-send'))
      await settle()
      expect(mock.planVisit).toHaveBeenCalledTimes(2)
      expect(mock.planVisit.mock.calls[1]![0]).toEqual({ plannedOn: '2026-12-09', kind: 'teacher_meetup', expectedPeople: 5 })
      expect(mock.planVisit.mock.calls[1]![1]).toBe(mock.planVisit.mock.calls[0]![1])
    } finally {
      vi.useRealTimers()
    }
  })

  it('R3 — a FIRST attempt in flight when the IST day turns: the date it was sent with is a past date NOW, and "date invalid" is ⛔ shown or said over a write already on its way', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date('2026-12-09T18:29:50.000Z')) // 23:59:50 IST on 2026-12-09
      mock.params = { mode: 'plan', offline: '0' }
      const r = renderIn(createElement(VisitForm))
      fillPlan('09-12-2026', '5')
      let release!: (v: unknown) => void
      mock.planVisit.mockImplementationOnce(() => new Promise((ok) => void (release = ok)))
      fireEvent.click(screen.getByTestId('field-worker-visit-send'))
      await settle()
      expect(screen.getByTestId('field-worker-visit-saving')).toBeInTheDocument()
      mock.announce.mockClear()
      vi.setSystemTime(new Date('2026-12-09T18:31:00.000Z')) // 00:01 IST — the day turned while the request is in flight
      r.rerender(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: 'hi' }, createElement(VisitForm))))
      await settle()
      expect(screen.queryByTestId('field-worker-visit-date-error')).toBeNull()
      expect(mock.announce).not.toHaveBeenCalledWith(fw('visit.date_invalid', 'hi'))
      await act(async () => release(answer({ plannedOn: '2026-12-09', kind: 'teacher_meetup', expectedPeople: 5 })))
      await settle()
      expect(mock.back).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    ['409 visit_closed', new ApiError(409, 'field_worker.visit_closed', 'x'), true],
    ['404 visit_not_found', new ApiError(404, 'field_worker.visit_not_found', 'x'), true],
    ['422 visit_invalid (the control)', new ApiError(422, 'field_worker.visit_invalid', 'x'), false],
  ])('a %s refusal: the list underneath is refreshed = %s', async (_name, err, refreshes) => {
    mock.params = { mode: 'complete', offline: '0', visitId: id(1), plannedOn: TODAY, kind: 'other', expectedPeople: '1' }
    renderIn(createElement(VisitForm))
    const key = fieldWorkerVisitsQueryKey('w-1', 'upcoming')
    qc.setQueryData(key, { pages: [{ items: [visit(1)], nextCursor: null }], pageParams: [null] })
    expect(qc.getQueryState(key)?.isInvalidated).toBe(false)
    typeIn('field-worker-visit-count', '3')
    mock.completeVisit.mockRejectedValueOnce(err)
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(qc.getQueryState(key)?.isInvalidated).toBe(refreshes)
  })

  it.each(['complete', 'cancel'] as const)('%s NAMES the visit — date, kind, people expected — as ONE labelled unit; plan and change do not', async (mode) => {
    const on = addDays(TODAY, 2)
    mock.params = { mode, offline: '0', visitId: id(1), plannedOn: on, kind: 'union_hall', expectedPeople: '12' }
    renderIn(createElement(VisitForm))
    const which = screen.getByTestId('field-worker-visit-which')
    expect(which).toHaveAttribute('aria-label', [toDisplayDate(on), fw('visit.kind_union_hall', 'hi'), fw('visits.expected', 'hi', { count: '12' })].join(', '))
    expect(which).toHaveTextContent(toDisplayDate(on))
    expect(which).toHaveTextContent(fw('visit.kind_union_hall', 'hi'))
    cleanup()
    for (const other of ['plan', 'change'] as const) {
      mock.params = other === 'plan' ? { mode: 'plan', offline: '0' } : { mode: 'change', offline: '0', visitId: id(1), plannedOn: on, kind: 'other', expectedPeople: '4' }
      renderIn(createElement(VisitForm))
      expect(screen.queryByTestId('field-worker-visit-which'), other).toBeNull()
      cleanup()
    }
  })

  it.each(['hi', 'en'] as const)('[%s] a 422 on MARK DONE says the visit’s date has not come yet — ⛔ "check the date" on a form with no date; on change it stays the date line', async (locale) => {
    mock.params = { mode: 'complete', offline: '0', visitId: id(1), plannedOn: TODAY, kind: 'other', expectedPeople: '1' }
    renderIn(createElement(VisitForm), locale)
    typeIn('field-worker-visit-count', '3')
    mock.completeVisit.mockRejectedValueOnce(new ApiError(422, 'field_worker.visit_invalid', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.error_not_yet', locale))
    expect(screen.getByTestId('field-worker-visit-outcome')).not.toHaveTextContent(fw('visit.error_invalid', locale))
    expect(mock.announce).toHaveBeenCalledWith(fw('visit.error_not_yet', locale))
    cleanup()
    mock.params = { mode: 'change', offline: '0', visitId: id(1), plannedOn: addDays(TODAY, 2), kind: 'other', expectedPeople: '4' }
    renderIn(createElement(VisitForm), locale)
    mock.changeVisit.mockRejectedValueOnce(new ApiError(422, 'field_worker.visit_invalid', 'x'))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(screen.getByTestId('field-worker-visit-outcome')).toHaveTextContent(fw('visit.error_invalid', locale))
  })

  it('a count that cannot be used is announced when it appears (the Save button goes off with nothing else said)', async () => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm))
    typeIn('field-worker-visit-count', 'abc')
    expect(screen.getByTestId('field-worker-visit-count-error')).toHaveTextContent(fw('visit.count_invalid', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('visit.count_invalid', 'hi'))
  })

  it('decision -567 — a write while the cached home list is UNKNOWN (null): the derived list is empty AND partial — the home then shows the entry only, ⛔ the new visit alone as if it were all', async () => {
    mock.params = { mode: 'plan', offline: '0' }
    renderIn(createElement(VisitForm))
    qc.setQueryData(fieldWorkerHomeQueryKey('w-1'), { district: 'Patna', code: '123456', counts: null, nextVisits: null })
    fillPlan(toDisplayDate(addDays(TODAY, 3)), '4')
    mock.planVisit.mockResolvedValueOnce(answer({ plannedOn: addDays(TODAY, 3), kind: 'teacher_meetup', expectedPeople: 4 }))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    const cached = qc.getQueryData(fieldWorkerHomeQueryKey('w-1')) as { nextVisits: unknown[]; nextVisitsPartial?: boolean }
    expect(cached.nextVisits).toEqual([])
    expect(cached.nextVisitsPartial).toBe(true)
  })

  it('Change on a DATE-PASSED visit: the prefilled date cannot be used, and that is said at once (the Save button is off until a new date is typed)', async () => {
    mock.params = { mode: 'change', offline: '0', visitId: id(1), plannedOn: addDays(TODAY, -2), kind: 'other', expectedPeople: '4' }
    renderIn(createElement(VisitForm))
    expect(screen.getByTestId('field-worker-visit-date-error')).toHaveTextContent(fw('visit.date_invalid', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('visit.date_invalid', 'hi'))
    expect(screen.getByTestId('field-worker-visit-send')).toBeDisabled()
    typeIn('field-worker-visit-date', toDisplayDate(addDays(TODAY, 1)))
    expect(screen.queryByTestId('field-worker-visit-date-error')).toBeNull()
    expect(screen.getByTestId('field-worker-visit-send')).not.toBeDisabled()
  })

  it.each(['plan', 'change', 'complete', 'cancel'] as const)('I7 — nothing money in the rendered English form (%s), including the visit it names', async (mode) => {
    mock.params =
      mode === 'plan' ? { mode, offline: '0' } : { mode, offline: '0', visitId: id(1), plannedOn: addDays(TODAY, 2), kind: 'union_hall', expectedPeople: '12' }
    const { container } = renderIn(createElement(VisitForm), 'en')
    expect(container.textContent).not.toMatch(/₹|commission|earned|payment|credit|qualified/i)
  })

  it('P1 THROUGH THE FORM — cancel from a FULL home list, then plan a LATER visit on the same cache: the hidden 4th is not jumped (the list stays a prefix), and the marker rides the cache', async () => {
    const nv = (n: number, day: number) => ({ visitId: id(n), plannedOn: addDays(TODAY, day), kind: 'other', expectedPeople: n })
    const homeKey = fieldWorkerHomeQueryKey('w-1')
    const shown = () => (qc.getQueryData(homeKey) as { nextVisits: Array<{ visitId: string }>; nextVisitsPartial?: boolean })
    // The worker holds FOUR planned visits; the real /me answer carries the first three (id(4) at +4 is hidden).
    mock.params = { mode: 'cancel', offline: '0', visitId: id(1), plannedOn: addDays(TODAY, 1), kind: 'other', expectedPeople: '1' }
    renderIn(createElement(VisitForm))
    qc.setQueryData(homeKey, { district: 'Patna', code: '123456', counts: null, nextVisits: [nv(1, 1), nv(2, 2), nv(3, 3)] })
    mock.cancelVisit.mockResolvedValueOnce({ visit: visit(1, { plannedOn: addDays(TODAY, 1), status: 'cancelled' }) })
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(shown().nextVisits.map((x) => x.visitId)).toEqual([id(2), id(3)]) // short — ⛔ wrong
    expect(shown().nextVisitsPartial).toBe(true) // two items LOOK complete; the marker says they are not
    cleanup()
    // The SECOND write, on the SAME client: plan a visit dated after the hidden one. "Fewer than three" must not let it in ahead of id(4).
    mock.params = { mode: 'plan', offline: '0' }
    render(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: 'hi' }, createElement(VisitForm))))
    fillPlan(toDisplayDate(addDays(TODAY, 9)), '5')
    mock.planVisit.mockResolvedValueOnce(answer({ plannedOn: addDays(TODAY, 9), kind: 'teacher_meetup', expectedPeople: 5 }))
    fireEvent.click(screen.getByTestId('field-worker-visit-send'))
    await settle()
    expect(mock.planVisit).toHaveBeenCalledTimes(1)
    expect(shown().nextVisits.map((x) => x.visitId)).toEqual([id(2), id(3)])
    expect(shown().nextVisitsPartial).toBe(true)
  })

  it('cancel: "No, keep it" goes back without a write', async () => {
    mock.params = { mode: 'cancel', offline: '0', visitId: id(1), plannedOn: TODAY, kind: 'other', expectedPeople: '1' }
    renderIn(createElement(VisitForm))
    fireEvent.click(screen.getByTestId('field-worker-visit-cancel-no'))
    expect(mock.back).toHaveBeenCalledTimes(1)
    expect(mock.cancelVisit).not.toHaveBeenCalled()
  })
})
