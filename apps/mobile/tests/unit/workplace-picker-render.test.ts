// @vitest-environment jsdom
// Story 3.15d, Task 6.1 (S7, S8; AC 2, AC 3) — the workplace picker (`components/workplace/WorkplacePicker.tsx`) EXECUTED with React DOM and
// mocked native primitives. There was NO render test for it (`workplace-screen-render.test.ts` mocks it away; only source scans touched
// it), so this is a NEW harness: FlashList (the `known-people-find-render` precedent), tamagui (recording `testID` / `color` /
// `fontSize`, forwarding `accessibilityLiveRegion` → `aria-live`), `react-native` (`Platform` is a getter), the two query hooks (MUTABLE
// results carrying `errorUpdateCount`, `isError`, `isPending`, `isFetching`, `hasNextPage`, `isFetchNextPageError`) and a workplace `t` that is a NEW
// function each render and locale-DISTINCT after a switch. Native layout and a real screen reader still need a device.
//
// What it shows — two lines the story makes "spoken again", per platform (3.15c-dev Y1):
//   · S7 `districts_error` — the error SCREEN that replaces the whole picker. Spoken when the query's `errorUpdateCount` moves while the
//     query is in `error` (cached districts + a Retry that failed again: `status` stays `error`, the screen stays mounted, the words are
//     the same). The effect sits in the picker body ABOVE the `isPending` early return (mobile has ⛔ `react-hooks` lint — the leg that
//     takes ONE mounted picker from `isPending` to loaded is the only guard against a misplaced hook), and re-checks `districts.isError`
//     (live here: the count never resets, so a remount after a SUCCESS holds a non-zero count and must stay silent). 3.15d review:
//     every remount over a cached failure REFETCHES at once (TanStack's `error` reducer invalidates) — the line is spoken at that
//     mount and the mount refetch's own failure is ⛔ spoken again; a Retry press or the refetch settling ends that skip.
//   · S8 `search_error` beside "Show more" — a CHILD rendered inside the `hasNextPage && isFetchNextPageError` branch, so a page-1 refetch
//     failure (which moves the same count, and shows the OTHER `search_error` line) unmounts it: the structure is the answer, ⛔ a re-check.
// Counts are RUNNING TOTALS of `announce` calls BY TEXT (`useAnnounceOnChange` also announces each phase's title); every positive is awaited,
// every "nothing more" is asserted after a flush (an `act` + one macrotask — the announce-after-heading race).
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { NBSP, sentAs } from './announce-text'

const mock = vi.hoisted(() => ({
  districts: null as unknown,
  search: null as unknown,
  os: 'ios' as 'ios' | 'android',
  locale: 'en',
  announce: vi.fn(),
  invalidate: vi.fn(async () => undefined),
}))

vi.mock('../../components/workplace/useWorkplaceQueries', () => ({
  useWorkplaceDistrictsQuery: () => mock.districts,
  useWorkplaceSearchQuery: () => mock.search,
  workplaceKeys: { all: ['workplace'] },
}))
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: mock.invalidate }) }))
vi.mock('../../lib/member-api', () => ({ memberAuth: { lifeEventsUpdatePosting: vi.fn() } }))
vi.mock('../../lib/idempotency-key', () => ({ newIdempotencyKey: () => 'key-1' }))
vi.mock('../../components/known-people/known-people-cache', () => ({ invalidateKnownPeoplePrompts: vi.fn() }))
const echo = (key: string, params?: Record<string, unknown>) => (params ? `${key}:${Object.values(params).map(String).join(',')}` : key)
// `en`: the echo (the bare key); any other locale: `<locale>:<echo>` — locale-DISTINCT; a NEW function per call, as the real hook is.
vi.mock('../../lib/workplace-i18n', () => ({
  useWorkplaceT: () => (key: string, params?: Record<string, unknown>) => (mock.locale === 'en' ? echo(key, params) : `${mock.locale}:${echo(key, params)}`),
}))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
    Platform: {
      get OS() {
        return mock.os
      },
    },
    AccessibilityInfo: { announceForAccessibility: mock.announce },
  }
})
vi.mock('@shopify/flash-list', async () => {
  const { createElement, Fragment } = await import('react')
  return {
    FlashList: ({ data, renderItem, keyExtractor }: { data: unknown[]; renderItem: (a: { item: unknown; index: number }) => React.ReactNode; keyExtractor: (i: unknown) => string }) =>
      createElement('div', { 'data-testid': 'flash-list' }, data.map((item, index) => createElement(Fragment, { key: keyExtractor(item) }, renderItem({ item, index })))),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = {
    children?: React.ReactNode
    accessibilityRole?: string
    accessibilityLabel?: string
    accessibilityLiveRegion?: string
    accessibilityState?: { checked?: boolean; disabled?: boolean }
    testID?: string
    color?: string
    fontSize?: string
    onPress?: () => void
    disabled?: boolean
  }
  const container = (p: P) =>
    createElement(
      'div',
      {
        role: p.accessibilityRole === 'alert' || p.accessibilityRole === 'radiogroup' ? p.accessibilityRole : undefined,
        'aria-live': p.accessibilityLiveRegion,
        'data-testid': p.testID,
        'data-color': p.color,
        'data-font-size': p.fontSize,
      },
      p.children,
    )
  return {
    H2: container,
    Paragraph: container,
    Text: container,
    View: container,
    XStack: container,
    YStack: container,
    Spinner: () => createElement('span', null, 'spinner'),
    Input: ({ value, onChangeText, accessibilityLabel }: { value?: string; onChangeText?: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value, 'aria-label': accessibilityLabel, onChange: (e: { target: { value: string } }) => onChangeText?.(e.target.value) }),
    Button: (p: P) =>
      createElement(
        'button',
        { onClick: p.onPress, disabled: p.disabled, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel, 'aria-checked': p.accessibilityState?.checked },
        p.children,
      ),
  }
})

import { WorkplacePicker } from '../../components/workplace/WorkplacePicker'

const props = { submitLabel: 'save', onSaved: () => undefined, onCancel: () => undefined }
const base = () => ({ refetch: vi.fn(), fetchNextPage: vi.fn() })
// ── the districts query ──
const districtsLoaded = (over: Record<string, unknown> = {}) => ({
  ...base(),
  isPending: false,
  isError: false,
  isFetching: false,
  errorUpdateCount: 0,
  data: { hasList: true, items: [{ district: 'Patna' }] },
  ...over,
})
const districtsPending = () => ({ ...base(), isPending: true, isError: false, isFetching: true, errorUpdateCount: 0, data: undefined })
/** The query is in `error` WITH its cached districts (a refetch failed): `status` stays `error`, `isPending` is false, the data is kept. */
const districtsFailed = (count: number) => districtsLoaded({ isError: true, errorUpdateCount: count })
/** The same, while a refetch of it is IN FLIGHT (any mount over a cached failure — the `error` reducer invalidates — or a Retry): `status` stays `error` (data kept). */
const districtsFailedRefetching = (count: number) => districtsLoaded({ isError: true, isFetching: true, errorUpdateCount: count })
/** A first load that failed: ⛔ cached data. */
const districtsFailedNoData = (count: number) => ({ ...base(), isPending: false, isError: true, isFetching: false, errorUpdateCount: count, data: undefined })
// ── the search query ──
const WP = { workplaceId: 'w-1', name: 'GMS RAMPUR', villageName: 'Rampur', clusterName: 'North' }
const searchOk = (over: Record<string, unknown> = {}) => ({
  ...base(),
  data: { pages: [{ items: [WP] }] },
  isLoading: false,
  isPlaceholderData: false,
  isError: false,
  isFetching: false,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  hasNextPage: true,
  errorUpdateCount: 0,
  ...over,
})
const searchMoreFailed = (count: number) => searchOk({ isError: true, isFetchNextPageError: true, errorUpdateCount: count })
/** A failed REFETCH of page 1: `fetchMeta` is cleared, so the flag is false — and the count moves all the same. */
const searchPageOneFailed = (count: number) => searchOk({ isError: true, isFetchNextPageError: false, isFetching: false, errorUpdateCount: count })

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
const sentOf = (text: string) => sentAs(mock.announce.mock.calls, text)
const sends = (os: string, text: string, n: number) => Array.from({ length: n }, (_, k) => text + (os === 'android' ? NBSP.repeat(k) : ''))

beforeEach(() => {
  mock.districts = districtsLoaded()
  mock.search = searchOk()
  mock.os = 'ios'
  mock.locale = 'en'
  mock.announce.mockClear()
})
afterEach(cleanup)

const mountPicker = () => render(createElement(WorkplacePicker, props))
const rerender = (view: ReturnType<typeof render>) => view.rerender(createElement(WorkplacePicker, props))
/** district → "At a school" → the search phase (clicks, as the member does). */
async function toSearch(view: ReturnType<typeof render>) {
  await userEvent.click(screen.getByRole('radio', { name: 'Patna' }))
  await userEvent.click(screen.getByRole('radio', { name: 'kind_school' }))
  expect(await screen.findByLabelText('search_label_school', { selector: 'input' })).toBeInTheDocument()
  return view
}

for (const os of ['ios', 'android'] as const) {
  describe(`S7 — the districts error screen (${os})`, () => {
    const WORDS = 'districts_error'
    beforeEach(() => {
      mock.os = os
    })

    it('(a) cached districts + a failed refetch (spoken once), Retry fails AGAIN (the count moves, the SAME words) ⇒ spoken again; (e) nothing before the failure', async () => {
      const view = mountPicker()
      await flush()
      expect(sentOf(WORDS)).toHaveLength(0)
      mock.districts = districtsFailed(1)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.districts = districtsFailed(2)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
      expect(sentOf(WORDS)).toEqual(sends(os, WORDS, 2))
    })

    it('(e) a view that MOUNTS in `error` with NO refetch running speaks it once (a mock state — an enabled query refetches a cached failure at mount; the legs below)', async () => {
      mock.districts = districtsFailed(1)
      mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      await flush()
      expect(sentOf(WORDS)).toHaveLength(1)
    })

    it('(e) a view that MOUNTS over a cached failure (its mount refetch in flight) speaks it ONCE; that refetch failing too says ⛔ more; a Retry that fails IS spoken (3.15d review)', async () => {
      mock.districts = districtsFailedRefetching(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1)) // spoken at the mount — the read has no timeout
      mock.districts = districtsFailed(2) // the mount refetch failed: no act by the member, the same line
      rerender(view)
      await flush()
      expect(sentOf(WORDS)).toHaveLength(1)
      await userEvent.click(screen.getByRole('button', { name: 'retry' }))
      mock.districts = districtsFailedRefetching(2)
      rerender(view)
      mock.districts = districtsFailed(3) // the Retry failed
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
      await flush()
      expect(sentOf(WORDS)).toEqual(sends(os, WORDS, 2))
    })

    it('(e) a mount refetch that HANGS: spoken once at the mount; a Retry pressed during it, failing, is spoken (3.15d review)', async () => {
      mock.districts = districtsFailedRefetching(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      await userEvent.click(screen.getByRole('button', { name: 'retry' })) // cancels the hung read and starts its own
      mock.districts = districtsFailed(2)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
    })

    it('(a) through the Retry\'s IN-FLIGHT state (the count still, `isFetching` true) nothing is sent; its failure is spoken again (3.15d review)', async () => {
      mock.districts = districtsFailed(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      await userEvent.click(screen.getByRole('button', { name: 'retry' }))
      mock.districts = districtsFailedRefetching(1) // Retry pressed: the refetch runs, the line stands
      rerender(view)
      await flush()
      expect(sentOf(WORDS)).toHaveLength(1)
      mock.districts = districtsFailed(2)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
      expect(sentOf(WORDS)).toEqual(sends(os, WORDS, 2))
    })

    it('(e) a mount refetch that SUCCEEDS ends the skip: a LATER failure while the picker stays open is spoken (3.15d review)', async () => {
      mock.districts = districtsFailedRefetching(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.districts = districtsLoaded({ errorUpdateCount: 1 })
      rerender(view)
      await flush()
      expect(screen.getByRole('radio', { name: 'Patna' })).toBeInTheDocument()
      mock.districts = districtsFailed(2) // a later background refetch fails
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
    })

    it('(e) a REMOUNT after a SUCCESS holds a non-zero count and stays SILENT — the `isError` re-check', async () => {
      mock.districts = districtsLoaded({ errorUpdateCount: 2 })
      mountPicker()
      await flush()
      expect(sentOf(WORDS)).toHaveLength(0)
      expect(screen.queryByTestId('workplace-districts-error')).toBeNull()
    })

    it('(b) a re-render beside the standing line sends nothing more; (d) role alert, ⛔ live region, testID, the look', async () => {
      mock.districts = districtsFailed(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      const line = screen.getByTestId('workplace-districts-error')
      expect(line).toHaveAttribute('role', 'alert')
      expect(line).not.toHaveAttribute('aria-live')
      expect(line).toHaveAttribute('data-color', '#C0392B')
      expect(line).toHaveAttribute('data-font-size', '$2')
      rerender(view)
      rerender(view)
      await flush()
      expect(sentOf(WORDS)).toHaveLength(1)
    })

    it('(c) a later SUCCESS clears the screen and speaks nothing (the count is unchanged)', async () => {
      mock.districts = districtsFailed(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.districts = districtsLoaded({ errorUpdateCount: 1 })
      rerender(view)
      await flush()
      expect(screen.queryByTestId('workplace-districts-error')).toBeNull()
      expect(screen.getByRole('radio', { name: 'Patna' })).toBeInTheDocument()
      expect(sentOf(WORDS)).toHaveLength(1)
    })

    it('(f) a LOCALE SWITCH while the line stands sends nothing more (the line itself shows the new words)', async () => {
      mock.districts = districtsFailed(1)
      const view = mountPicker()
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.locale = 'hi'
      rerender(view) // `useWorkplaceT()` is a NEW function now, the words are `hi:…`
      await flush()
      expect(screen.getByTestId('workplace-districts-error')).toHaveTextContent(`hi:${WORDS}`)
      expect(sentOf(WORDS)).toHaveLength(1)
      expect(sentOf(`hi:${WORDS}`)).toHaveLength(0)
    })

    it('with ⛔ cached data the existing first-failure behaviour is kept: loading → error (spoken once); Retry → loading → error again (spoken again, the remount)', async () => {
      mock.districts = districtsPending()
      const view = mountPicker()
      await waitFor(() => expect(screen.getByText('districts_loading')).toBeInTheDocument())
      mock.districts = districtsFailedNoData(1)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.districts = districtsPending() // Retry: no data ⇒ `status` goes `pending`
      rerender(view)
      expect(screen.queryByTestId('workplace-districts-error')).toBeNull()
      mock.districts = districtsFailedNoData(2)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
      await flush()
      expect(sentOf(WORDS)).toEqual(sends(os, WORDS, 2))
    })

    it('HOOK ORDER — ONE mounted picker goes `isPending` → loaded → `error` (a hook placed after the `isPending` early return would throw here)', async () => {
      mock.districts = districtsPending()
      const view = mountPicker()
      expect(screen.getByText('districts_loading')).toBeInTheDocument()
      mock.districts = districtsLoaded()
      rerender(view)
      expect(screen.getByRole('radio', { name: 'Patna' })).toBeInTheDocument()
      mock.districts = districtsFailed(1)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
    })
  })

  describe(`S8 — the Show-more search error line (${os})`, () => {
    const WORDS = 'search_error'
    beforeEach(() => {
      mock.os = os
    })

    it('(a) Show more fails (the line mounts: spoken once), Retry fails AGAIN (the count moves, the SAME words) ⇒ spoken again; (e) nothing before', async () => {
      const view = await toSearch(mountPicker())
      await flush()
      expect(sentOf(WORDS)).toHaveLength(0)
      mock.search = searchMoreFailed(1)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.search = searchMoreFailed(2)
      rerender(view)
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(2))
      expect(sentOf(WORDS)).toEqual(sends(os, WORDS, 2))
    })

    it('(e) a view that reaches the search phase HOLDING the Show-more error speaks it once', async () => {
      mock.search = searchMoreFailed(1)
      await toSearch(mountPicker())
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      await flush()
      expect(sentOf(WORDS)).toHaveLength(1)
    })

    it('(b) a re-render beside the standing line sends nothing more; (d) role alert, ⛔ live region, testID, the look', async () => {
      mock.search = searchMoreFailed(1)
      const view = await toSearch(mountPicker())
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      const line = screen.getByTestId('workplace-search-more-error')
      expect(line).toHaveAttribute('role', 'alert')
      expect(line).not.toHaveAttribute('aria-live')
      expect(line).toHaveAttribute('data-color', '#C0392B')
      expect(line).toHaveAttribute('data-font-size', '$2')
      rerender(view)
      rerender(view)
      await flush()
      expect(sentOf(WORDS)).toHaveLength(1)
    })

    it('(c) the line CLEARED — a changed `q` (a new query key: other flags) — speaks nothing and the line is gone', async () => {
      mock.search = searchMoreFailed(1)
      await toSearch(mountPicker())
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.search = searchOk() // the NEW key's result
      await userEvent.type(screen.getByLabelText('search_label_school', { selector: 'input' }), 'x')
      await flush()
      expect(screen.queryByTestId('workplace-search-more-error')).toBeNull()
      expect(sentOf(WORDS)).toHaveLength(1)
    })

    it('(f) a LOCALE SWITCH while the line stands sends nothing more (the line itself shows the new words)', async () => {
      mock.search = searchMoreFailed(1)
      const view = await toSearch(mountPicker())
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1))
      mock.locale = 'hi'
      rerender(view)
      await flush()
      expect(screen.getByTestId('workplace-search-more-error')).toHaveTextContent(`hi:${WORDS}`)
      expect(sentOf(WORDS)).toHaveLength(1)
      expect(sentOf(`hi:${WORDS}`)).toHaveLength(0)
    })

    it('a PAGE-1 refetch failure moves the same count but does ⛔ speak the Show-more line — its own line is the other one (running totals per platform)', async () => {
      mock.search = searchMoreFailed(1)
      const view = await toSearch(mountPicker())
      await waitFor(() => expect(sentOf(WORDS)).toHaveLength(1)) // the Show-more line's own mount: 1 on BOTH platforms
      mock.search = searchPageOneFailed(2)
      rerender(view)
      await flush()
      // The page-1 line is still `AnnouncedText` (same words): its mount adds 1 on iOS (an announce) and ⛔ on Android (a live region, which
      // jsdom cannot hear) — a Show-more child hoisted out of its branch would speak here too and make this 3 / 2.
      expect(sentOf(WORDS)).toHaveLength(os === 'ios' ? 2 : 1)
      expect(screen.queryByTestId('workplace-search-more-error')).toBeNull()
      expect(screen.getAllByRole('alert')).toHaveLength(1)
    })
  })
}

describe('Story 13.9 (AC9) — the picker opened on what a field worker filled in', () => {
  const workplaceGone = { request: { choice: 'workplace', workplaceId: 'w-9', startedOn: '2019-06-01' }, summary: null } as const
  const mount = (initial: unknown) => render(createElement(WorkplacePicker, { ...props, initial } as never))
  const date = (label: string) => screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' })

  it('waits for the districts, then opens on the date step', async () => {
    mock.districts = districtsPending()
    const initial = { request: { choice: 'retired', district: 'Patna', startedOn: '2019-06-01' }, summary: null }
    const view = mount(initial)
    expect(screen.getByText('districts_loading')).toBeInTheDocument()
    mock.districts = districtsLoaded()
    view.rerender(createElement(WorkplacePicker, { ...props, initial } as never))
    await flush()
    expect(date('retired_label').value).toBe('01-06-2019')
    expect(screen.queryByTestId('workplace-prefill-changed')).toBeNull()
  })

  it('a workplace that left the list: the district list says why, and a district press KEEPS the date', async () => {
    mount(workplaceGone)
    expect(await screen.findByTestId('workplace-prefill-changed')).toHaveTextContent('prefill_no_longer_listed')
    await userEvent.click(screen.getByRole('radio', { name: 'Patna' }))
    await userEvent.click(screen.getByRole('radio', { name: 'kind_school' }))
    await userEvent.click(await screen.findByRole('button', { name: /GMS RAMPUR/ }))
    expect(date('started_label').value).toBe('01-06-2019')
    expect(screen.queryByTestId('workplace-prefill-changed')).toBeNull()
  })

  it('a day they started is never offered as the day they retired', async () => {
    mount(workplaceGone)
    await userEvent.click(await screen.findByRole('radio', { name: 'Patna' }))
    await userEvent.click(screen.getByRole('radio', { name: 'retired' }))
    expect(date('retired_label').value).toBe('')
  })

  it('an ordinary caller still starts over at a district press', async () => {
    mountPicker()
    await userEvent.click(screen.getByRole('radio', { name: 'Patna' }))
    await userEvent.click(screen.getByRole('radio', { name: 'retired' }))
    await userEvent.type(date('retired_label'), '01-06-2019')
    await userEvent.click(screen.getByRole('button', { name: 'back' }))
    await userEvent.click(screen.getByRole('button', { name: 'back' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Patna' }))
    await userEvent.click(screen.getByRole('radio', { name: 'retired' }))
    expect(date('retired_label').value).toBe('')
  })
})
