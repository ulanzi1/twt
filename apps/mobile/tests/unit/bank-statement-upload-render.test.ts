// @vitest-environment jsdom
// Story 7.19 (AC7, AC9, AC12) — <BankStatementUpload> EXECUTED with React DOM and mocked native primitives, inside a REAL `<LocaleProvider>`.
// What the pure view tests cannot show: which words stand on screen, that the password goes before the file, that the SAME file is sent again,
// and that the password is written nowhere. Native layout and a real screen reader still need the emulator.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ApiError } from '@twt/api-client'
import { BANK_STATEMENT_MAX_BYTES, type NomineeConsoleAccount } from '@twt/contracts'
import { getCatalog } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  upload: vi.fn(),
  pick: vi.fn(),
  announce: vi.fn(),
  focus: vi.fn(),
  askAgain: vi.fn(),
  stored: new Map<string, string>(),
  full: false,
  short: false,
  input: {} as Record<string, unknown>,
  files: new Map<string, Uint8Array>(),
}))
vi.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string
    constructor(...at: string[]) { this.uri = at.join('/') }
    get exists() { return mock.files.has(this.uri) }
    get size() { return mock.files.get(this.uri)?.length ?? 0 }
    bytes() { const b = mock.files.get(this.uri); return b ? Promise.resolve(b) : Promise.reject(new Error('gone')) }
    create() { mock.files.set(this.uri, new Uint8Array()) }
    write(b: Uint8Array) {
      if (mock.full) throw new Error('no space left on device')
      mock.files.set(this.uri, mock.short ? b.slice(0, b.length - 1) : b)
    }
    delete() { mock.files.delete(this.uri) }
  },
}))
vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: { getItem: (k: string) => mock.stored.get(k) ?? null, setItem: (k: string, v: string) => void mock.stored.set(k, v), removeItem: (k: string) => void mock.stored.delete(k) },
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { memberUploadBankStatement: mock.upload } }))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('expo-document-picker', () => ({ getDocumentAsync: mock.pick }))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
vi.mock('react-native', () => ({ StyleSheet: { hairlineWidth: 1 } }))
vi.mock('tamagui', async () => {
  const { createElement, forwardRef, useImperativeHandle } = await import('react')
  type Props = Record<string, unknown> & { children?: ReactNode; testID?: string }
  const box = (props: Props) => createElement('div', { 'data-testid': props.testID, 'data-spoken': props['accessibilityLabel'] as string | undefined }, props.children)
  return {
    YStack: box, XStack: box, Text: box, Paragraph: box, Spinner: () => null,
    Input: forwardRef((props: Props & { value?: string; onChangeText?: (v: string) => void }, ref) => {
      mock.input = props
      useImperativeHandle(ref, () => ({ focus: mock.focus }))
      return createElement('input', { 'data-testid': props.testID, value: props.value ?? '', onChange: (e: { target: { value: string } }) => props.onChangeText?.(e.target.value) })
    }),
    Button: (props: Props & { onPress?: () => void; disabled?: boolean }) =>
      createElement('button', { onClick: props.onPress, disabled: props.disabled, 'data-testid': props.testID, 'data-selected': String((props['accessibilityState'] as { selected?: boolean } | undefined)?.selected) }, props.children),
  }
})

import { BankStatementUpload } from '../../components/nominee-console/BankStatementUpload'

const FILE = { uri: 'file:///cache/s.pdf', name: 's.pdf', mimeType: 'application/pdf' }
const refusal = (code: string) => new ApiError(422, `reconciliation.${code}`, 'x')
const parsed = { outcome: 'parsed', summary: { rows_parsed: 4, rows_rejected: 0 } }
const [GRAMIN, HDFC] = ['Uttar Bihar Gramin Bank', 'HDFC Bank']
const account = (accountRank: 1 | 2, bankName: string, over: Partial<NomineeConsoleAccount> = {}): NomineeConsoleAccount => ({ accountRank, bankName, accountNumber: `3091827364550${accountRank}`, branch: null, ask: null, ...over })
/** At two banks, and at one. */
const TWO_BANKS = [account(1, GRAMIN), account(2, HDFC)]
const ONE_BANK = [account(1, GRAMIN), account(2, GRAMIN)]
const label = (a: NomineeConsoleAccount, locale: 'en' | 'hi' = 'en') => (locale === 'en' ? `${a.bankName}, account ${a.accountNumber}` : `${a.bankName}, खाता संख्या ${a.accountNumber}`)
interface Given { readonly accounts?: readonly NomineeConsoleAccount[]; readonly accountsKnown?: boolean; readonly driveClosed?: boolean; readonly answeredAt?: string }
const page = (locale: 'en' | 'hi', { accounts = [account(1, GRAMIN)], accountsKnown = true, driveClosed = false, answeredAt = '2026-12-31T06:00:00.000Z' }: Given) =>
  createElement(LocaleProvider, { initialLocale: locale }, createElement(BankStatementUpload, { poolCanonicalIdentifier: 'P-1', accounts, accountsKnown, driveClosed, answeredAt, onAskAgain: mock.askAgain }))
const mount = (locale: 'en' | 'hi' = 'en', given: Given = {}) => {
  const view = render(page(locale, given))
  return { ...view, answer: (next: Given) => view.rerender(page(locale, next)) }
}
const press = async (el: HTMLElement) => act(async () => void fireEvent.click(el))
const words = (locale: 'en' | 'hi' = 'en') => getCatalog(locale, 'nominee-console')!
const chooseFile = (locale: 'en' | 'hi' = 'en') => press(screen.getByText(words(locale)['upload.choose_file']!))
/** The fields of the n-th upload, in the order they were appended. */
const fields = (n: number) => [...(mock.upload.mock.calls[n]![0] as { parts: [string, unknown][] }).parts]
const send = async (password: string) => {
  fireEvent.change(screen.getByTestId('statement-password-input'), { target: { value: password } })
  await press(screen.getByTestId('statement-password-send'))
}

beforeEach(() => {
  vi.clearAllMocks()
  mock.upload.mockReset()
  mock.stored.clear()
  mock.pick.mockResolvedValue({ canceled: false, assets: [FILE] })
  mock.files.clear()
  mock.full = false
  mock.short = false
  mock.files.set(FILE.uri, new Uint8Array([1, 2, 3]))
  // React Native's FormData keeps `{ uri, name, type }` as it is; jsdom's would turn it into "[object Object]".
  vi.stubGlobal('FormData', class { parts: [string, unknown][] = []; append(name: string, value: unknown) { this.parts.push([name, value]) } })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'hi'] as const)('the ratified words on screen (%s)', (locale) => {
  it('a photo or a scan: what to send, that we help, a button to choose again and one to call us', async () => {
    mock.upload.mockRejectedValue(refusal('not_a_statement_file'))
    mount(locale)
    await chooseFile(locale)
    const w = words(locale)
    const box = screen.getByTestId('statement-refused')
    for (const key of ['title', 'body', 'paper']) expect(box).toHaveTextContent(w[`upload.refused.${key}`]!)
    expect(box).toHaveTextContent(getCatalog(locale, 'common')!['call_helpline.label']!)
    expect(mock.announce).toHaveBeenCalledWith(w['upload.refused.title'])
    expect(mock.stored.get('nominee-console.resume.v1.P-1') ?? '').not.toContain('s.pdf') // that file is no use: nothing to come back to
    // Straight to the file window; with nothing chosen, the words stay.
    mock.pick.mockResolvedValue({ canceled: true })
    await press(screen.getByTestId('statement-refused-again'))
    expect(mock.pick).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('statement-refused')).toHaveTextContent(w['upload.refused.body']!)
  })

  it('a locked file: its password, that we keep it, and that staff never ask for it — ⛔ no tick box', async () => {
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount(locale)
    await chooseFile(locale)
    const w = words(locale)
    const box = screen.getByTestId('statement-password')
    for (const key of ['title', 'ask', 'kept', 'never']) expect(box).toHaveTextContent(w[`upload.password.${key}`]!)
    expect(screen.queryByText(w['upload.password.wrong']!)).toBeNull()
    // ⛔ A screen reader is told that we keep it, before the person types: focus goes past those words.
    const said = ['title', 'kept', 'never'].map((key) => w[`upload.password.${key}`]).join(' ')
    expect([mock.announce.mock.calls, mock.focus.mock.calls.length]).toEqual([[[said]], 1])
  })
})

describe('the password', () => {
  it('goes BEFORE the file, with the SAME file, exactly as typed; a wrong one asks again and keeps the file', async () => {
    mock.upload.mockRejectedValueOnce(refusal('password_needed')).mockRejectedValueOnce(refusal('password_wrong')).mockResolvedValueOnce(parsed)
    mount()
    await chooseFile()
    expect(fields(0).map(([name]) => name)).toEqual(['file'])
    expect(screen.getByTestId('statement-password-send')).toBeDisabled()

    await send('RAME 1987')
    expect(screen.getByText(words()['upload.password.wrong']!)).toBeInTheDocument()
    expect(mock.announce).toHaveBeenLastCalledWith(words()['upload.password.wrong'])
    expect(screen.getByTestId('statement-password-input')).toHaveValue('') // what is typed next is not added to the masked text
    await send(' RAME1987 ')
    const file = { uri: FILE.uri, name: 's.pdf', type: 'application/pdf' }
    expect(fields(1)).toEqual([['password', 'RAME 1987'], ['file', file]])
    expect(fields(2)).toEqual([['password', ' RAME1987 '], ['file', file]])
    expect(mock.pick).toHaveBeenCalledTimes(1)
    expect(screen.getByText(words()['upload.success.title']!)).toBeInTheDocument()
  })

  it('⛔ is in no draft and no address, whatever happens to the upload', async () => {
    mock.upload.mockRejectedValueOnce(refusal('password_needed')).mockRejectedValueOnce(new TypeError('Network request failed'))
    mount()
    await chooseFile()
    const saved: string[] = []
    const set = mock.stored.set.bind(mock.stored)
    mock.stored.set = (k, v) => (saved.push(v), set(k, v))
    await send('RAME1987')
    expect(saved.length).toBeGreaterThan(0)
    expect(saved.join()).not.toContain('RAME1987')
    expect(mock.upload.mock.calls.map((c) => c[1])).toEqual([1, 1]) // the only account, by its rank
    // The connection was lost: the file and what was typed stay, so nobody types it a second time.
    expect(screen.getByTestId('statement-password-input')).toHaveValue('RAME1987')
    expect(screen.getByText(words()['upload.error.generic']!)).toBeInTheDocument()
  })

  it('is hidden until the person asks to see it, and the phone neither corrects nor stores it', async () => {
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount()
    await chooseFile()
    expect(mock.input).toMatchObject({ secureTextEntry: true, autoCorrect: false, autoCapitalize: 'none', autoComplete: 'off', importantForAutofill: 'no', maxLength: 128 })
    await press(screen.getByTestId('statement-password-show'))
    expect(mock.input).toMatchObject({ secureTextEntry: false })
  })

  it('the keyboard’s own key sends it too, and never an empty one', async () => {
    mock.upload.mockRejectedValueOnce(refusal('password_needed')).mockResolvedValueOnce(parsed)
    mount()
    await chooseFile()
    const done = () => act(async () => (mock.input['onSubmitEditing'] as () => void)())
    await done()
    expect(mock.upload).toHaveBeenCalledTimes(1)
    fireEvent.change(screen.getByTestId('statement-password-input'), { target: { value: 'RAME1987' } })
    await done()
    expect(fields(1)[0]).toEqual(['password', 'RAME1987'])
  })

  it('⭐ the phone deletes its copy while the password is looked for: the same bytes are sent all the same, and no copy is left', async () => {
    const sentBytes: (Uint8Array | undefined)[] = []
    mock.upload.mockImplementation(async (form: { parts: [string, { uri: string }][] }) => {
      sentBytes.push(mock.files.get(form.parts.at(-1)![1].uri))
      if (sentBytes.length === 1) throw refusal('password_needed')
      if (sentBytes.length === 2) throw refusal('password_wrong')
      return parsed
    })
    mount()
    await chooseFile()
    mock.files.clear() // Android, when the phone is nearly full
    await send('RAME 1987')
    await send('RAME1987')
    const bytes = new Uint8Array([1, 2, 3])
    expect(sentBytes).toEqual([bytes, bytes, bytes])
    expect(screen.getByText(words()['upload.success.title']!)).toBeInTheDocument()
    expect(mock.files.size).toBe(0)
  })

  it('⭐ the copy goes while the FIRST request is on its way: the password screen can still send the file', async () => {
    const sentBytes: (Uint8Array | undefined)[] = []
    mock.upload.mockImplementation(async (form: { parts: [string, { uri: string }][] }) => {
      sentBytes.push(mock.files.get(form.parts.at(-1)![1].uri))
      mock.files.clear() // during the wait for the answer
      if (sentBytes.length === 1) throw refusal('password_needed')
      return parsed
    })
    mount()
    await chooseFile()
    await send('RAME1987')
    expect(sentBytes).toEqual([new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])])
  })

  it('gone and never held (too large to hold): back to choosing, ⛔ not a screen that can never send', async () => {
    mock.files.set(FILE.uri, new Uint8Array(BANK_STATEMENT_MAX_BYTES + 1))
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount()
    await chooseFile()
    mock.files.clear()
    await send('RAME1987')
    expect(mock.upload).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('statement-password')).toBeNull()
    expect(screen.getByText(words()['upload.choose_file']!)).toBeInTheDocument()
    expect(screen.getByText(words()['upload.error.generic']!)).toBeInTheDocument()
  })

  it('gone, and no room to write it back: back to choosing, and no half of a statement stays on the phone', async () => {
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount()
    await chooseFile()
    mock.files.clear()
    mock.full = true
    await send('RAME1987')
    expect(mock.upload).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('statement-password')).toBeNull()
    expect(screen.getByText(words()['upload.choose_file']!)).toBeInTheDocument()
    expect(mock.announce).toHaveBeenLastCalledWith(words()['upload.error.generic'])
    expect(mock.files.size).toBe(0)
  })

  it('gone, and only part of it could be written back: the cut file is ⛔ sent, and ⛔ left on the phone', async () => {
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount()
    await chooseFile()
    mock.files.clear()
    mock.short = true // Android's one channel write can stop part way and say nothing
    await send('RAME1987')
    expect(mock.upload).toHaveBeenCalledTimes(1)
    expect(screen.getByText(words()['upload.choose_file']!)).toBeInTheDocument()
    expect(mock.files.size).toBe(0)
  })

  it('a new choice never sends the bytes of the one before', async () => {
    mock.upload.mockRejectedValueOnce(new TypeError('Network request failed')).mockRejectedValueOnce(refusal('password_needed'))
    mount()
    await chooseFile()
    mock.files.clear()
    mock.files.set('file:///cache/other.pdf', new Uint8Array([9]))
    mock.pick.mockResolvedValue({ canceled: false, assets: [{ ...FILE, uri: 'file:///cache/other.pdf' }] })
    await chooseFile()
    mock.files.clear() // the second copy goes too: what is sent now is what was held
    let sent: Uint8Array | undefined
    mock.upload.mockImplementation(async (form: { parts: [string, { uri: string }][] }) => ((sent = mock.files.get(form.parts.at(-1)![1].uri)), parsed))
    await send('RAME1987')
    expect(sent).toEqual(new Uint8Array([9]))
  })

  it('choosing another file forgets both', async () => {
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount()
    await chooseFile()
    fireEvent.change(screen.getByTestId('statement-password-input'), { target: { value: 'x' } })
    await press(screen.getByTestId('statement-password-other-file'))
    await chooseFile()
    expect(screen.getByTestId('statement-password-input')).toHaveValue('')
  })
})

describe('which account (Story 7.18, AC8)', () => {
  const pickButton = () => screen.getByText(words()['upload.choose_file']!).closest('button')!
  const isPicked = () => [1, 2].map((rank) => screen.queryByTestId(`statement-account-${rank}`)?.getAttribute('data-selected'))

  it('one account: not asked; its rank is sent, and its label stands above the answer', async () => {
    mock.upload.mockResolvedValue(parsed)
    mount()
    expect(screen.queryByTestId('statement-account-1')).toBeNull()
    await chooseFile()
    expect(mock.upload.mock.calls[0]![1]).toBe(1)
    expect(screen.getByTestId('statement-sent-to')).toHaveTextContent(label(account(1, GRAMIN)))
  })

  it.each([
    ['at one bank: the ruled question', ONE_BANK, 'upload.account_prompt'],
    ['at two banks: the bank question stays as it is', TWO_BANKS, 'upload.bank_prompt'],
  ] as const)('two accounts %s; each choice names its bank AND its whole number', async (_name, accounts, prompt) => {
    for (const locale of ['en', 'hi'] as const) {
      mount(locale, { accounts })
      expect(screen.getByText(words(locale)[prompt]!)).toBeInTheDocument()
      expect(accounts.map((a) => screen.getByTestId(`statement-account-${a.accountRank}`).textContent)).toEqual(accounts.map((a) => label(a, locale)))
      cleanup()
    }
    mount('en', { accounts })
    expect(pickButton()).toBeDisabled()
  })

  it('the choice is sent by its rank and remembered by it; ⛔ its digits are in no draft', async () => {
    mock.upload.mockRejectedValue(new TypeError('Network request failed'))
    mount('en', { accounts: ONE_BANK })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(mock.upload.mock.calls[0]![1]).toBe(2)
    const draft = mock.stored.get('nominee-console.resume.v1.P-1')!
    expect(draft).toContain('"accountRank":2')
    expect(draft).not.toContain('3091827364550')
  })

  it.each([['read', parsed], ['for staff', { outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: 48 } }]] as const)(
    '⭐ F24, Trap 11 — after a file is sent (%s) the question stands below the answer with NOTHING picked, and the second file goes under the second account',
    async (_name, answer) => {
      mock.upload.mockResolvedValue(answer)
      mount('en', { accounts: ONE_BANK })
      await press(screen.getByTestId('statement-account-1'))
      expect(isPicked()).toEqual(['true', 'false'])
      await chooseFile()
      const sentTo = screen.getByTestId('statement-sent-to')
      expect(sentTo).toHaveTextContent(label(ONE_BANK[0]!))
      expect(sentTo.compareDocumentPosition(screen.getByTestId('statement-chooser')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(isPicked()).toEqual(['false', 'false'])
      expect(pickButton()).toBeDisabled()
      await press(screen.getByTestId('statement-account-2'))
      await chooseFile()
      expect(mock.upload.mock.calls.map((c) => c[1])).toEqual([1, 2])
      expect(screen.getByTestId('statement-sent-to')).toHaveTextContent(label(ONE_BANK[1]!))
    },
  )

  it('⛔ "Share a different file instead" keeps no pick either, after an answer and on the password screen', async () => {
    mock.upload.mockResolvedValueOnce({ outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: 48 } }).mockRejectedValueOnce(refusal('password_needed'))
    mount('en', { accounts: ONE_BANK })
    await press(screen.getByTestId('statement-account-1'))
    await chooseFile()
    await press(screen.getByTestId('statement-account-1')) // picked again below the answer, then thought better of
    await press(screen.getByText(words()['upload.fallback.retry']!))
    expect(isPicked()).toEqual(['false', 'false'])
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(screen.getByTestId('statement-password')).toHaveTextContent(label(ONE_BANK[1]!))
    await press(screen.getByTestId('statement-password-other-file'))
    expect(isPicked()).toEqual(['false', 'false'])
  })

  it('the label stands there while the file is on its way, and on the password screen', async () => {
    let answer: (v: unknown) => void = () => undefined
    mock.upload.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    mount()
    await chooseFile()
    expect(screen.getByTestId('statement-sent-to')).toHaveTextContent(label(account(1, GRAMIN)))
    await act(async () => answer(parsed))
    cleanup()
    mock.upload.mockRejectedValue(refusal('password_needed'))
    mount()
    await chooseFile()
    expect(screen.getByTestId('statement-sent-to')).toHaveTextContent(label(account(1, GRAMIN)))
  })

  it('a number that cannot be had: the branch, and else their place, in the words of the drive’s own page', () => {
    const lost = ONE_BANK.map((a) => ({ ...a, accountNumber: null }))
    mount('en', { accounts: [{ ...lost[0]!, branch: 'Gaya' }, lost[1]!] })
    expect([1, 2].map((r) => screen.getByTestId(`statement-account-${r}`).textContent)).toEqual([`${GRAMIN}, Gaya`, `${GRAMIN}, Account 2`])
    cleanup()
    mount('hi', { accounts: lost })
    expect(screen.getByTestId('statement-account-1')).toHaveTextContent(`${GRAMIN}, खाता 1`)
  })

  it('⛔ the accounts change while a locked file waits: the question stands on the password screen, and the file can still be sent', async () => {
    mock.upload.mockRejectedValueOnce(refusal('password_needed')).mockRejectedValueOnce(new ApiError(400, 'reconciliation.account_required', 'x')).mockResolvedValueOnce(parsed)
    const { answer } = mount()
    await chooseFile()
    await send('RAME1987')
    answer({ accounts: ONE_BANK, answeredAt: '2026-12-31T06:01:00.000Z' })
    expect(screen.getByTestId('statement-password')).toHaveTextContent(words()['upload.account_prompt']!)
    expect(screen.queryByText(words()['upload.error.generic']!)).toBeNull()
    expect(mock.announce).toHaveBeenLastCalledWith(words()['upload.account_prompt'])
    expect(screen.getByTestId('statement-password-send')).toBeDisabled()
    await press(screen.getByTestId('statement-account-2'))
    await press(screen.getByTestId('statement-password-send'))
    expect(mock.upload.mock.calls[2]![1]).toBe(2)
    expect(screen.getByText(words()['upload.success.title']!)).toBeInTheDocument()
  })

  it('⛔ the server refuses the chosen account and the list comes back the same: the question is asked again, and nothing says “try later”', async () => {
    mock.upload.mockRejectedValue(new ApiError(400, 'reconciliation.account_not_on_claim', 'x'))
    mount('en', { accounts: ONE_BANK })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(screen.getByText(words()['upload.account_prompt']!)).toBeInTheDocument()
    expect(pickButton()).toBeDisabled()
    expect(screen.queryByText(words()['upload.error.generic']!)).toBeNull()
    expect(mock.announce).toHaveBeenLastCalledWith(words()['upload.account_prompt'])
    await press(screen.getByTestId('statement-account-1'))
    expect(screen.queryByText(words()['upload.error.generic']!)).toBeNull() // ⛔ nor once it is answered
  })

  it('⛔ from the copy kept on the phone, which has no accounts, no file is taken until the console has answered', async () => {
    const { answer } = mount('en', { accounts: [], accountsKnown: false })
    expect(pickButton()).toBeDisabled()
    answer({ accounts: ONE_BANK, answeredAt: '2026-12-31T06:01:00.000Z' })
    await press(screen.getByTestId('statement-account-2'))
    expect(pickButton()).toBeEnabled()
  })

  it('⛔ after a lost answer the account is not left picked: that file may have been filed, and the next may be the other account’s', async () => {
    mock.upload.mockRejectedValueOnce(new TypeError('Network request failed'))
    mount('en', { accounts: ONE_BANK })
    await press(screen.getByTestId('statement-account-1'))
    await chooseFile()
    expect([isPicked(), pickButton().disabled]).toEqual([['false', 'false'], true])
  })

  it('⛔ "start again" on a paused upload keeps no pick', async () => {
    mock.stored.set('nominee-console.resume.v1.P-1', JSON.stringify({ uploadDraft: { pickedFileName: 's.pdf', pickedFileType: 'application/pdf', accountRank: 1, stage: 'default', savedIso: '2026-12-31T06:00:00.000Z' } }))
    mount('en', { accounts: ONE_BANK })
    await press(screen.getByText(words()['upload.resume.discard']!))
    expect([isPicked(), pickButton().disabled]).toEqual([['false', 'false'], true])
  })

  it('after a refused file: the question stands again before the next one is chosen, with nothing picked', async () => {
    mock.upload.mockRejectedValue(refusal('not_a_statement_file'))
    mount('en', { accounts: ONE_BANK })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    await press(screen.getByTestId('statement-refused-again'))
    expect(isPicked()).toEqual(['false', 'false'])
    expect(mock.pick).toHaveBeenCalledTimes(1)
  })

  it.each(['account_required', 'account_not_on_claim', 'bank_required', 'bank_not_on_claim'])('the server knows other accounts than the phone (%s): the console is asked again, and the question can be answered', async (code) => {
    mock.upload.mockRejectedValueOnce(new ApiError(400, `reconciliation.${code}`, 'x')).mockResolvedValueOnce(parsed)
    const { answer } = mount('en', { accounts: [] })
    await chooseFile()
    expect(mock.upload.mock.calls[0]![1]).toBeUndefined()
    expect(mock.askAgain).toHaveBeenCalledTimes(1)
    answer({ accounts: ONE_BANK, answeredAt: '2026-12-31T06:01:00.000Z' })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(mock.upload.mock.calls[1]![1]).toBe(2)
  })
})

describe('what the family is asked for (`2026-12-31-746`; F2, F3, F6)', () => {
  const asked = (ask: NomineeConsoleAccount['ask']) => [ONE_BANK[0]!, { ...ONE_BANK[1]!, ask }]
  const said = (rank: 1 | 2) => screen.queryByTestId(`statement-ask-${rank}`)?.textContent ?? null
  const from = '2026-12-24'

  it('F2 and F3, by the account’s label and from which day; F6 after F3; in the ruled words', () => {
    const second = ONE_BANK[1]!
    const cases = [
      [{ why: 'none', from, printsNoDays: false }, `We also need a statement for this account: ${label(second)}. It should show 24-12-2026 to today, even if no money came in.`],
      [{ why: 'days', from, printsNoDays: false }, `The statement for this account does not show all the days we need: ${label(second)}. Please share one from 24-12-2026 to today.`],
      [{ why: 'days', from, printsNoDays: true }, `The statement for this account does not show all the days we need: ${label(second)}. Please share one from 24-12-2026 to today.The file you sent does not say which days it covers. If your bank also gives a PDF, please share that one.`],
    ] as const
    for (const [ask, sentence] of cases) {
      mount('en', { accounts: asked(ask), driveClosed: true })
      expect([said(1), said(2)]).toEqual([null, sentence])
      cleanup()
    }
    mount('hi', { accounts: asked({ why: 'none', from, printsNoDays: false }), driveClosed: true })
    expect(said(2)).toBe(`हमें इस खाते का स्टेटमेंट भी चाहिए: ${label(second, 'hi')}। इसमें 24-12-2026 से आज तक के दिन होने चाहिए, चाहे कोई पैसा न आया हो।`)
    cleanup()
    mount('en', { accounts: ONE_BANK, driveClosed: true })
    expect([said(1), said(2)]).toEqual([null, null])
  })

  it('a request that appears while the page is open is said aloud, after what is being said; ⛔ not one that stands there when the page opens', () => {
    const accounts = asked({ why: 'none', from, printsNoDays: false })
    mount('en', { accounts, driveClosed: true })
    expect(mock.announce).not.toHaveBeenCalled()
    cleanup()
    const { answer } = mount('en', { accounts: ONE_BANK, driveClosed: true, answeredAt: 'T1' })
    answer({ accounts, driveClosed: true, answeredAt: 'T2' })
    expect(mock.announce.mock.calls).toEqual([[said(2), { queue: true }]])
    answer({ accounts, driveClosed: true, answeredAt: 'T3' })
    expect(mock.announce).toHaveBeenCalledTimes(1) // the same request is not said again
  })

  it('⛔ a request that was off the screen while a photo was refused is not said again over the refusal', async () => {
    mock.upload.mockRejectedValueOnce(refusal('not_a_statement_file'))
    const { answer } = mount('en', { accounts: ONE_BANK, driveClosed: true, answeredAt: 'T1' })
    answer({ accounts: asked({ why: 'none', from, printsNoDays: false }), driveClosed: true, answeredAt: 'T2' })
    const request = said(2)
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(said(2)).toBe(request)
    expect(mock.announce.mock.calls.filter(([text]) => text === request)).toHaveLength(1)
  })

  it('⛔ a request is not said while it is off the screen, over the password field', async () => {
    mock.upload.mockRejectedValueOnce(refusal('password_needed'))
    const { answer } = mount('en', { accounts: ONE_BANK, driveClosed: true, answeredAt: 'T1' })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    mock.announce.mockClear()
    answer({ accounts: asked({ why: 'none', from, printsNoDays: false }), driveClosed: true, answeredAt: 'T2' })
    expect([said(2), mock.announce.mock.calls]).toEqual([null, []])
  })

  it.each([['read', parsed, 'success'], ['for staff', { outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: 48 } }, 'fallback']] as const)(
    'the answer to a file (%s) is spoken as one group, and what comes next is in its words, on a closed drive and an open one',
    async (_name, answer, kind) => {
      for (const driveClosed of [true, false]) {
        mock.upload.mockResolvedValueOnce(answer)
        const { container } = mount('en', { driveClosed })
        await chooseFile()
        const body = words()[`upload.${kind}.body${driveClosed ? '_closed' : ''}`]!
        const group = container.querySelector('[data-spoken]')!
        const spoken = group.getAttribute('data-spoken')!
        expect(spoken.startsWith(words()[`upload.${kind}.a11y`]!)).toBe(true)
        expect(spoken.endsWith(body)).toBe(true)
        // … and the line between them that stands on screen: the counts of what was read, or why a person must read it.
        const between = kind === 'success' ? '4' : words()['upload.fallback.reason_parse_failed']!
        expect(spoken.slice(words()[`upload.${kind}.a11y`]!.length, -body.length)).toContain(between)
        cleanup()
        mock.stored.clear()
      }
    },
  )

  it('⭐ Trap 12 — hidden from the moment a file is sent until the console has answered AFTER it; ⛔ an answer from before it does not bring it back', async () => {
    const accounts = asked({ why: 'none', from, printsNoDays: false })
    let filed: (v: unknown) => void = () => undefined
    mock.upload.mockReturnValueOnce(new Promise((resolve) => (filed = resolve)))
    const { answer } = mount('en', { accounts, driveClosed: true, answeredAt: 'T1' })
    expect(said(2)).not.toBeNull()
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(said(2)).toBeNull()
    answer({ accounts, driveClosed: true, answeredAt: 'T2' }) // the console's own clock, while the file is on its way
    await act(async () => filed(parsed))
    expect([said(2), mock.askAgain.mock.calls.length]).toEqual([null, 1])
    answer({ accounts, driveClosed: true, answeredAt: 'T2' })
    expect(said(2)).toBeNull()
    answer({ accounts: asked({ why: 'days', from, printsNoDays: false }), driveClosed: true, answeredAt: 'T3' })
    expect(said(2)).toContain('does not show all the days we need')
  })

  it('a photo is kept nowhere, so what is asked for stands there again at once; after a lost answer it waits for the console', async () => {
    const accounts = asked({ why: 'none', from, printsNoDays: false })
    mock.upload.mockRejectedValueOnce(refusal('not_a_statement_file'))
    mount('en', { accounts, driveClosed: true })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect(said(2)).not.toBeNull()
    cleanup()
    mock.upload.mockRejectedValueOnce(new TypeError('Network request failed'))
    mount('en', { accounts, driveClosed: true })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    expect([said(2), mock.askAgain.mock.calls.length]).toEqual([null, 1])
  })

  it('⛔ a photo right after a file does not bring back what was asked for before that file', async () => {
    const accounts = asked({ why: 'none', from, printsNoDays: false })
    mock.upload.mockResolvedValueOnce(parsed)
    const { answer } = mount('en', { accounts, driveClosed: true, answeredAt: 'T1' })
    await press(screen.getByTestId('statement-account-2'))
    await chooseFile()
    mock.upload.mockRejectedValueOnce(refusal('not_a_statement_file'))
    await press(screen.getByTestId('statement-account-1'))
    await chooseFile()
    expect([said(2), mock.upload.mock.calls.length]).toEqual([null, 2])
    answer({ accounts, driveClosed: true, answeredAt: 'T2' })
    expect(said(2)).not.toBeNull()
  })

  it.each(['en', 'hi'] as const)('F4 and F5 — on a CLOSED drive nobody is told that nothing more is needed; on an open one the words stay (%s)', async (locale) => {
    const w = words(locale)
    const answers = [[parsed, 'upload.success.body'], [{ outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: 48 } }, 'upload.fallback.body']] as const
    for (const [answer, key] of answers) {
      for (const driveClosed of [false, true]) {
        mock.upload.mockResolvedValueOnce(answer)
        mount(locale, { driveClosed })
        await chooseFile(locale)
        expect([screen.queryByText(w[key]!) !== null, screen.queryByText(w[`${key}_closed`]!) !== null]).toEqual([!driveClosed, driveClosed])
        cleanup()
      }
    }
  })
})
