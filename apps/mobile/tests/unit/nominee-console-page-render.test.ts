// @vitest-environment jsdom
// Story 7.25 (AC2, AC3, AC7, AC8) — the family's statement page EXECUTED: a REAL query client and the REAL upload under it; only the transport, the phone's
// file window and the native primitives are stood in for. The bar, cut words and the keyboard need the emulator.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ApiError } from '@twt/api-client'
import type { NomineeConsoleResponse } from '@twt/contracts'
import { getCatalog } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ read: vi.fn(), upload: vi.fn(), pick: vi.fn(), announce: vi.fn(), stored: new Map<string, string>(), keyboard: new Map<string, () => void>(), os: 'android' }))
vi.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    exists = true
    size = 3
    bytes() { return Promise.resolve(new Uint8Array([1, 2, 3])) }
    delete() {}
  },
}))
vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: { getItem: (k: string) => mock.stored.get(k) ?? null, setItem: (k: string, v: string) => void mock.stored.set(k, v), removeItem: (k: string) => void mock.stored.delete(k) },
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { memberNomineeConsole: mock.read, memberUploadBankStatement: mock.upload } }))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('expo-document-picker', () => ({ getDocumentAsync: mock.pick }))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
vi.mock('react-native', () => {
  const box = ({ children }: { children?: ReactNode }) => createElement('div', null, children)
  const KeyboardAvoidingView = ({ children, enabled }: { children?: ReactNode; enabled?: boolean }) => createElement('div', { 'data-testid': 'room-for-keyboard', 'data-enabled': String(enabled) }, children)
  return {
    StyleSheet: { hairlineWidth: 1 }, KeyboardAvoidingView, ScrollView: box, View: box, Platform: { get OS() { return mock.os } },
    Keyboard: { addListener: (event: string, run: () => void) => (mock.keyboard.set(event, run), { remove: () => void mock.keyboard.delete(event) }) },
  }
})
vi.mock('tamagui', async () => {
  const { createElement, forwardRef, useImperativeHandle } = await import('react')
  type Props = Record<string, unknown> & { children?: ReactNode; testID?: string }
  const box = (props: Props) => createElement('div', { 'data-testid': props.testID }, props.children)
  return {
    YStack: box, XStack: box, View: box, Text: box, Spinner: () => null,
    Input: forwardRef((props: Props & { value?: string; onChangeText?: (v: string) => void }, ref) => {
      useImperativeHandle(ref, () => ({ focus: () => undefined }))
      return createElement('input', { 'data-testid': props.testID, value: props.value ?? '', onChange: (e: { target: { value: string } }) => props.onChangeText?.(e.target.value) })
    }),
    Button: (props: Props & { onPress?: () => void; disabled?: boolean }) => createElement('button', { onClick: props.onPress, disabled: props.disabled, 'data-testid': props.testID }, props.children),
  }
})

import { NomineeConsole } from '../../components/nominee-console/NomineeConsole'
import { nomineeConsoleKey } from '../../components/nominee-console/nominee-console-cache'
import { CALL_TIMEOUT_MS } from '../../lib/with-timeout'

const YES: NomineeConsoleResponse = {
  isNominee: true,
  pool: { letterCode: 'F', name: null, canonicalIdentifier: 'P-1' },
  takeover: { eligible: true, daysSinceEngagement: 9 },
  poolOpenAtIso: '2026-12-01T00:00:00.000Z',
  lastUpdatedIso: '2026-12-31T06:00:00.000Z',
  accounts: [{ accountRank: 1, bankName: 'Uttar Bihar Gramin Bank', accountNumber: '30918273645501', branch: null, ask: null }],
  driveClosed: false,
}
const KEPT: NomineeConsoleResponse = { ...YES, accounts: undefined, driveClosed: undefined }
const NO: NomineeConsoleResponse = { isNominee: false }
const LOST = new TypeError('Network request failed')
const words = (locale: 'en' | 'hi' = 'en') => getCatalog(locale, 'nominee-console')!
const HELP = (locale: 'en' | 'hi' = 'en') => getCatalog(locale, 'common')!['call_helpline.label']!

let client: QueryClient
const mount = (locale: 'en' | 'hi' = 'en') =>
  render(createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: locale }, createElement(NomineeConsole))))
/** The read of every 60 seconds, now. */
const reread = () => act(async () => void (await client.refetchQueries({ queryKey: nomineeConsoleKey })))
const press = (el: HTMLElement) => act(async () => void fireEvent.click(el))
const line = () => screen.queryByTestId('statement-page-line')?.textContent ?? null
const opened = (locale: 'en' | 'hi' = 'en') => waitFor(() => expect(screen.getByText(words(locale)['upload.choose_file']!)).toBeInTheDocument())
const chooseFile = () => press(screen.getByText(words()['upload.choose_file']!))
const said = () => mock.announce.mock.calls.map(([text]) => text as string)
/** An old answer, as the phone gives it back: dated 0. */
const kept = (data: NomineeConsoleResponse) => client.setQueryData(nomineeConsoleKey, data, { updatedAt: 0 })

beforeEach(() => {
  vi.clearAllMocks()
  mock.read.mockReset()
  mock.upload.mockReset()
  mock.stored.clear()
  mock.os = 'android'
  mock.pick.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///cache/s.pdf', name: 's.pdf', mimeType: 'application/pdf' }] })
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1, refetchOnWindowFocus: false } } })
  vi.stubGlobal('FormData', class { append() {} })
})
afterEach(() => {
  cleanup()
  client.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe.each(['en', 'hi'] as const)('the page opens on something, always (AC2) — %s', (locale) => {
  const w = words(locale)
  it('while the read is on its way: the loading line, and nothing to press', async () => {
    mock.read.mockReturnValue(new Promise(() => undefined))
    mount(locale)
    expect(line()).toBe(w['loading_a11y'])
    expect(said()).toEqual([])
  })
  it('the read failed: text 3, “Try again” and the helpline, said aloud', async () => {
    mock.read.mockRejectedValue(LOST)
    mount(locale)
    await waitFor(() => expect(line()).toBe(`${w['page.not_opened']}${w['page.retry']}${HELP(locale)}`))
    expect(said()).toEqual([w['page.not_opened']])
  })
  it('the server says no: text 4, “Try again” and the helpline, said aloud', async () => {
    mock.read.mockResolvedValue(NO)
    mount(locale)
    await waitFor(() => expect(line()).toBe(`${w['page.nothing_here']}${w['page.retry']}${HELP(locale)}`))
    expect(said()).toEqual([w['page.nothing_here']])
  })
  it('the page: ⛔ no list of helpers, no “being prepared”, no “looking after”, though the server still sends that (AC7)', async () => {
    mock.read.mockResolvedValue(YES)
    const { container } = mount(locale)
    await opened(locale)
    // Everything on it, so that a box that comes back is seen.
    expect(container.textContent).toBe(
      [w['title'], w['pool_label']!.replace('{code}', 'F'), w['last_updated']!.replace('{time}', '31-12 11:30'), w['upload.title'], w['upload.intro'], w['upload.choose_file'], w['helpline_intro'], HELP(locale)].join(''),
    )
    expect(said()).toEqual([])
  })
})

describe('an answer the phone kept (AC2)', () => {
  it('⛔ an old “no” is not shown: the loading line stands until the new answer is there', async () => {
    let answer: (v: unknown) => void = () => undefined
    kept(NO)
    mock.read.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    mount()
    expect(line()).toBe(words()['loading_a11y'])
    await act(async () => answer(YES))
    await opened()
  })

  it.each([['nothing', undefined], ['a page without its accounts', KEPT], ['an old “no”', NO]] as const)('%s, and the read fails: text 3, ⛔ no file button that cannot be pressed — also while it is read again', async (_name, old) => {
    if (old !== undefined) kept(old)
    mock.read.mockRejectedValue(LOST)
    mount()
    await waitFor(() => expect(line()).toContain(words()['page.not_opened']))
    expect(screen.queryByText(words()['upload.choose_file']!)).toBeNull()
    mock.read.mockReturnValue(new Promise(() => undefined))
    act(() => void client.refetchQueries({ queryKey: nomineeConsoleKey }))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(line()).toContain(words()['page.not_opened'])
    expect(said()).toEqual([words()['page.not_opened']])
  })

  it('one read in this run of the app, with its accounts, stays when a later read fails', async () => {
    mock.read.mockResolvedValueOnce(YES).mockRejectedValue(LOST)
    mount()
    await opened()
    await reread()
    expect(screen.getByText(words()['upload.choose_file']!)).toBeInTheDocument()
  })

  it('the page asks afresh each time it opens, however new the last answer is', async () => {
    mock.read.mockResolvedValue(YES)
    const { unmount } = mount()
    await opened()
    unmount()
    mock.read.mockResolvedValue(NO)
    mount()
    await waitFor(() => expect(line()).toContain(words()['page.nothing_here']))
    expect(mock.read).toHaveBeenCalledTimes(2)
  })
})

describe('the read has a limit, and “Try again”', () => {
  it('no answer: text 3 when the limit is over, ⛔ not after a second try of the same length', async () => {
    vi.useFakeTimers()
    mock.read.mockReturnValue(new Promise(() => undefined))
    mount()
    await act(async () => vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS - 1))
    expect(line()).toBe(words()['loading_a11y'])
    await act(async () => vi.advanceTimersByTimeAsync(10))
    expect(line()).toContain(words()['page.not_opened'])
    expect(mock.read).toHaveBeenCalledTimes(1)
  })

  it.each([['a failure', LOST, 'page.not_opened'], ['a “no”', NO, 'page.nothing_here']] as const)('after %s: the loading line at once, one read for two taps, and the answer said again though it is the same', async (_name, answer, key) => {
    const give = () => (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer))
    mock.read.mockImplementation(give)
    mount()
    await waitFor(() => expect(line()).toContain(words()[key]))
    const before = mock.read.mock.calls.length
    let go: () => void = () => undefined
    mock.read.mockImplementationOnce(() => new Promise((resolve, reject) => (go = () => void give().then(resolve, reject))))
    const button = screen.getByTestId('statement-page-retry')
    act(() => {
      fireEvent.click(button)
      fireEvent.click(button)
    })
    expect(line()).toContain(words()['loading_a11y'])
    expect(line()).not.toContain(words()[key])
    expect(screen.getByTestId('statement-page-retry')).toBeDisabled()
    await waitFor(() => expect(mock.read).toHaveBeenCalledTimes(before + 1))
    await act(async () => go())
    await waitFor(() => expect(line()).toContain(words()[key]))
    expect(screen.getByTestId('statement-page-retry')).toBeEnabled()
    expect(said()).toEqual([words()[key], words()['loading_a11y'], words()[key]])
  })

  it('it brings the page: that is said too', async () => {
    mock.read.mockResolvedValueOnce(NO).mockResolvedValue(YES)
    mount()
    await waitFor(() => expect(line()).toContain(words()['page.nothing_here']))
    await press(screen.getByTestId('statement-page-retry'))
    await opened()
    await waitFor(() => expect(said().at(-1)).toBe(words()['title']))
  })

  it('⛔ the read of every 60 seconds neither shows the loading line nor says anything', async () => {
    mock.read.mockResolvedValue(NO)
    mount()
    await waitFor(() => expect(line()).toContain(words()['page.nothing_here']))
    mock.announce.mockClear()
    let answer: (v: unknown) => void = () => undefined
    mock.read.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    act(() => void client.refetchQueries({ queryKey: nomineeConsoleKey }))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(line()).toContain(words()['page.nothing_here'])
    await act(async () => answer(NO))
    expect(said()).toEqual([])
  })
})

describe('room for the keyboard (code review 2026-12-31)', () => {
  it('⛔ is made only while the keyboard is up: Android puts a hidden one short of the bottom, and a band stayed under the page', async () => {
    mock.read.mockResolvedValue(YES)
    const view = mount()
    await opened()
    const room = () => screen.getByTestId('room-for-keyboard').getAttribute('data-enabled')
    expect(room()).toBe('false')
    await act(async () => mock.keyboard.get('keyboardDidShow')!())
    expect(room()).toBe('true')
    await act(async () => mock.keyboard.get('keyboardDidHide')!())
    expect(room()).toBe('false')
    view.unmount()
    expect(mock.keyboard.size).toBe(0)
  })
  it('on iOS, which takes the room away itself, it is made from the start', async () => {
    mock.os = 'ios'
    mock.read.mockResolvedValue(YES)
    mount()
    await opened()
    expect(screen.getByTestId('room-for-keyboard').getAttribute('data-enabled')).toBe('true')
  })
})

describe('nothing takes the upload away (AC3)', () => {
  const NEXT = [['says no', () => mock.read.mockResolvedValue(NO)], ['fails', () => mock.read.mockRejectedValue(LOST)]] as const

  it.each(NEXT)('a file on its way, then its password, while the console %s: file and password stay, and are sent', async (_name, next) => {
    let answer: (e: unknown) => void = () => undefined
    mock.read.mockResolvedValueOnce(YES)
    mock.upload.mockReturnValueOnce(new Promise((_, reject) => (answer = reject))).mockResolvedValueOnce({ outcome: 'parsed', summary: { rows_parsed: 4, rows_rejected: 0 } })
    mount()
    await opened()
    await chooseFile()
    next()
    await reread()
    expect(screen.getByTestId('statement-busy')).toBeInTheDocument()
    await act(async () => answer(new ApiError(422, 'reconciliation.password_needed', 'x')))
    fireEvent.change(screen.getByTestId('statement-password-input'), { target: { value: 'RAME1987' } })
    await reread()
    expect(screen.getByTestId('statement-password-input')).toHaveValue('RAME1987')
    await press(screen.getByTestId('statement-password-send'))
    expect([mock.pick.mock.calls.length, mock.upload.mock.calls.length]).toEqual([1, 2])
    expect(screen.getByText(words()['upload.success.title']!)).toBeInTheDocument()
  })

  it.each([
    ['the drive was Verified (text 2)', new ApiError(404, 'reconciliation.no_active_pool', 'x'), 'upload.error.checked'],
    ['read', { outcome: 'parsed', summary: { rows_parsed: 4, rows_rejected: 0 } }, 'upload.success.title'],
    ['text 1', new ApiError(400, 'reconciliation.x', 'x'), 'upload.error.call_us'],
  ] as const)('⭐ %s, and then the console says “no”: the answer stays, also a minute later', async (_name, answer, key) => {
    mock.read.mockResolvedValueOnce(YES).mockResolvedValue(NO)
    if (answer instanceof Error) mock.upload.mockRejectedValueOnce(answer)
    else mock.upload.mockResolvedValueOnce(answer)
    mount()
    await opened()
    await chooseFile()
    await waitFor(() => expect(mock.read).toHaveBeenCalledTimes(2)) // asked again after the upload
    await reread()
    expect(client.getQueryData(nomineeConsoleKey)).toEqual(NO)
    expect(screen.getByText(words()[key]!)).toBeInTheDocument()
    expect([line(), said()].flat()).not.toContain(words()['page.nothing_here'])
  })

  it('the file window is open and the console says “no”: the file picked then is still sent', async () => {
    let picked: (v: unknown) => void = () => undefined
    mock.read.mockResolvedValueOnce(YES).mockResolvedValue(NO)
    mock.pick.mockReturnValueOnce(new Promise((resolve) => (picked = resolve)))
    mock.upload.mockReturnValueOnce(new Promise(() => undefined))
    mount()
    await opened()
    await chooseFile()
    await reread()
    await act(async () => picked({ canceled: false, assets: [{ uri: 'file:///cache/s.pdf', name: 's.pdf' }] }))
    expect(mock.upload).toHaveBeenCalledTimes(1)
  })

  it('with nothing held the page follows the console: text 4', async () => {
    mock.read.mockResolvedValueOnce(YES).mockResolvedValue(NO)
    mount()
    await opened()
    await reread()
    await waitFor(() => expect(line()).toContain(words()['page.nothing_here']))
  })
})
