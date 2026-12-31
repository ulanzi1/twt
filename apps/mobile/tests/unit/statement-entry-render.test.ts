// @vitest-environment jsdom
// Story 7.25 (AC1) — the way to the family's statement page on Home, with a REAL query client: who sees it, when it comes and goes, and what is kept.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement, useEffect, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { NomineeConsoleResponse } from '@twt/contracts'
import { getCatalog } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  session: null as { memberId: string; pariwarId: string } | null,
  entry: vi.fn(),
  push: vi.fn(),
  appState: new Set<(state: string) => void>(),
  focus: new Set<() => void>(),
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { memberNomineeConsoleEntry: mock.entry } })) // ⛔ the page's own read, with the numbers, is not here
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('react-native', () => ({
  AppState: { addEventListener: (_type: 'change', fn: (state: string) => void) => (mock.appState.add(fn), { remove: () => void mock.appState.delete(fn) }) },
}))
vi.mock('expo-router', () => ({
  useRouter: () => ({ push: mock.push }),
  useFocusEffect: (cb: () => void) => useEffect(() => (mock.focus.add(cb), cb(), () => void mock.focus.delete(cb)), [cb]),
}))
vi.mock('tamagui', () => {
  type Props = { children?: ReactNode; testID?: string; onPress?: () => void }
  const box = (props: Props) => createElement('div', { 'data-testid': props.testID }, props.children)
  return { YStack: box, Text: box, Button: (props: Props) => createElement('button', { onClick: props.onPress, 'data-testid': props.testID }, props.children) }
})

import { StatementEntry } from '../../components/nominee-console/StatementEntry'
import { clearNomineeConsoleCache, statementEntryKey } from '../../components/nominee-console/nominee-console-cache'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'

const YES = { isNominee: true, pool: { letterCode: 'F', name: null, canonicalIdentifier: 'P-1' }, takeover: { eligible: false, daysSinceEngagement: 0 }, poolOpenAtIso: 'x', lastUpdatedIso: 'x' } as NomineeConsoleResponse
const NO: NomineeConsoleResponse = { isNominee: false }
let client: QueryClient
const tree = (locale: 'en' | 'hi') => createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: locale }, createElement(StatementEntry)))
const mount = (locale: 'en' | 'hi' = 'en') => render(tree(locale))
const entry = () => screen.queryByTestId('statement-entry')
const toFront = () => act(async () => { for (const fn of mock.focus) fn() })
const appToFront = () => act(async () => { for (const fn of mock.appState) fn('active') })
const settled = (times: number) => waitFor(() => expect([mock.entry.mock.calls.length, client.isFetching()]).toEqual([times, 0]))

beforeEach(() => {
  mock.entry.mockReset()
  mock.push.mockReset()
  mock.session = { memberId: 'm-1', pariwarId: 'p-1' }
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } })
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('the way to the statement page (AC1)', () => {
  it.each(['en', 'hi'] as const)('one line and one button, in the ruled words; the button opens the page (%s)', async (locale) => {
    mock.entry.mockResolvedValue(YES)
    mount(locale)
    const w = getCatalog(locale, 'nominee-console')!
    await waitFor(() => expect(entry()!.textContent).toBe(`${w['upload.intro']}${w['upload.title']}`))
    fireEvent.click(screen.getByTestId('statement-entry-open'))
    expect(mock.push.mock.calls).toEqual([['/(nominee)']])
  })

  it('any other member sees nothing, nor does a first read that fails', async () => {
    mock.entry.mockResolvedValue(NO)
    mount()
    await settled(1)
    expect(entry()).toBeNull()
    cleanup()
    client.clear()
    mock.entry.mockReset().mockRejectedValue(new TypeError('Network request failed'))
    mount()
    await settled(2) // once more by itself
    expect(entry()).toBeNull()
  })

  it('⛔ nobody signed in as a member (a field worker too): not shown and not asked, also when Home comes to the front', async () => {
    mock.session = null
    mount()
    await toFront()
    await appToFront()
    expect([mock.entry.mock.calls.length, entry()]).toEqual([0, null])
  })

  it('it comes on the drive’s first day and goes once the drive is Verified, without a restart; a re-read that fails keeps it', async () => {
    mock.entry.mockResolvedValueOnce(NO)
    mount()
    await settled(1)
    mock.entry.mockResolvedValueOnce(YES)
    await toFront()
    await waitFor(() => expect(entry()).not.toBeNull())
    mock.entry.mockRejectedValueOnce(new TypeError('x')).mockRejectedValueOnce(new TypeError('x'))
    await appToFront()
    await settled(4)
    expect(entry()).not.toBeNull()
    mock.entry.mockResolvedValueOnce(NO)
    await appToFront()
    await waitFor(() => expect(entry()).toBeNull())
  })

  it('⛔ the next person on this phone does not see it: the account before is another key, and the change of account clears it', async () => {
    mock.entry.mockResolvedValueOnce(YES)
    const { rerender } = mount()
    await waitFor(() => expect(entry()).not.toBeNull())
    // Another account's answer is not this one's, even before anything is cleared.
    mock.session = { memberId: 'm-3', pariwarId: 'p-1' }
    mock.entry.mockReturnValueOnce(new Promise(() => undefined))
    rerender(tree('en'))
    expect(entry()).toBeNull()
    clearNomineeConsoleCache(client) // what each of the four account changes calls (`fee-status-cache-clear.test.ts`)
    expect(client.getQueryCache().find({ queryKey: statementEntryKey('p-1', 'm-1') })).toBeUndefined()
    mock.session = { memberId: 'm-2', pariwarId: 'p-1' }
    mock.entry.mockReturnValue(new Promise(() => undefined))
    rerender(tree('en'))
    expect(entry()).toBeNull()
  })

  it('⛔ only yes or no is kept, in memory: nothing of it is written to the phone', async () => {
    mock.entry.mockResolvedValue(YES)
    mount()
    await waitFor(() => expect(entry()).not.toBeNull())
    expect(client.getQueryData(statementEntryKey('p-1', 'm-1'))).toBe(true)
    client.setQueryData(['control'], 1)
    expect(dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS).queries.map((q) => q.queryKey)).toEqual([['control']])
  })

  it('on Home it stands right below the “My Pool” card and its two links (DL2)', () => {
    const home = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app/(tabs)/index.tsx'), 'utf8')
    const order = [...home.slice(home.indexOf('export default')).matchAll(/^ {8}<(\w+)[^>]*\/>/gm)].map((m) => m[1])
    expect(order.slice(0, 4)).toEqual(['ActiveContributionCard', 'ViewContributorsEntry', 'SahyogVivranEntry', 'StatementEntry'])
  })
})
