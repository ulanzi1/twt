// @vitest-environment jsdom
// Story 7.19 (AC7, AC9, AC12) — <BankStatementUpload> EXECUTED with React DOM and mocked native primitives, inside a REAL `<LocaleProvider>`.
// What the pure view tests cannot show: which words stand on screen, that the password goes before the file, that the SAME file is sent again,
// and that the password is written nowhere. Native layout and a real screen reader still need the emulator.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ApiError } from '@twt/api-client'
import { BANK_STATEMENT_MAX_BYTES } from '@twt/contracts'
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
  const box = (props: Props) => createElement('div', { 'data-testid': props.testID }, props.children)
  return {
    YStack: box, XStack: box, Text: box, Paragraph: box, Spinner: () => null,
    Input: forwardRef((props: Props & { value?: string; onChangeText?: (v: string) => void }, ref) => {
      mock.input = props
      useImperativeHandle(ref, () => ({ focus: mock.focus }))
      return createElement('input', { 'data-testid': props.testID, value: props.value ?? '', onChange: (e: { target: { value: string } }) => props.onChangeText?.(e.target.value) })
    }),
    Button: (props: Props & { onPress?: () => void; disabled?: boolean }) =>
      createElement('button', { onClick: props.onPress, disabled: props.disabled, 'data-testid': props.testID }, props.children),
  }
})

import { BankStatementUpload } from '../../components/nominee-console/BankStatementUpload'

const FILE = { uri: 'file:///cache/s.pdf', name: 's.pdf', mimeType: 'application/pdf' }
const refusal = (code: string) => new ApiError(422, `reconciliation.${code}`, 'x')
const parsed = { outcome: 'parsed', summary: { rows_parsed: 4, rows_rejected: 0 } }
const mount = (locale: 'en' | 'hi' = 'en', banks: string[] = ['Uttar Bihar Gramin Bank']) =>
  render(createElement(LocaleProvider, { initialLocale: locale }, createElement(BankStatementUpload, { poolCanonicalIdentifier: 'P-1', banks, onBankListOld: mock.askAgain })))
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
    expect(mock.upload.mock.calls.map((c) => c[1])).toEqual([undefined, undefined])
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

describe('the bank (DL1)', () => {
  it('one bank: not asked, none sent', async () => {
    mock.upload.mockResolvedValue(parsed)
    mount()
    expect(screen.queryByText(words()['upload.bank_prompt']!)).toBeNull()
    await chooseFile()
    expect(mock.upload.mock.calls[0]![1]).toBeUndefined()
  })

  it('two banks: asked with the existing question, by their own names; the choice is sent and remembered', async () => {
    mock.upload.mockRejectedValue(new TypeError('Network request failed'))
    mount('en', ['Uttar Bihar Gramin Bank', 'HDFC Bank'])
    expect(screen.getByText(words()['upload.bank_prompt']!)).toBeInTheDocument()
    expect(screen.getByText(words()['upload.choose_file']!).closest('button')).toBeDisabled()
    await press(screen.getByText('HDFC Bank'))
    await chooseFile()
    expect(mock.upload.mock.calls[0]![1]).toBe('HDFC Bank')
    expect(mock.stored.get('nominee-console.resume.v1.P-1')).toContain('"bankName":"HDFC Bank"')
    expect(mock.askAgain).not.toHaveBeenCalled()
  })

  it('⛔ the banks change while a locked file waits: the question stands on the password screen, and the file can still be sent', async () => {
    mock.upload
      .mockRejectedValueOnce(refusal('password_needed'))
      .mockRejectedValueOnce(new ApiError(400, 'reconciliation.bank_required', 'x'))
      .mockResolvedValueOnce(parsed)
    const { rerender } = mount('en', ['Uttar Bihar Gramin Bank'])
    await chooseFile()
    await send('RAME1987')
    const banks = ['Uttar Bihar Gramin Bank', 'HDFC Bank']
    rerender(createElement(LocaleProvider, { initialLocale: 'en' }, createElement(BankStatementUpload, { poolCanonicalIdentifier: 'P-1', banks, onBankListOld: mock.askAgain })))
    expect(screen.getByTestId('statement-password')).toHaveTextContent(words()['upload.bank_prompt']!)
    expect(screen.queryByText(words()['upload.error.generic']!)).toBeNull()
    expect(mock.announce).toHaveBeenLastCalledWith(words()['upload.bank_prompt'])
    expect(screen.getByTestId('statement-password-send')).toBeDisabled()
    await press(screen.getByText('HDFC Bank'))
    await press(screen.getByTestId('statement-password-send'))
    expect(mock.upload.mock.calls[2]![1]).toBe('HDFC Bank')
    expect(screen.getByText(words()['upload.success.title']!)).toBeInTheDocument()
  })

  it('⛔ the server refuses the chosen bank and the list comes back the same: the question is asked again, and nothing says “try later”', async () => {
    mock.upload.mockRejectedValue(new ApiError(400, 'reconciliation.bank_not_on_claim', 'x'))
    mount('en', ['Uttar Bihar Gramin Bank', 'HDFC Bank'])
    await press(screen.getByText('HDFC Bank'))
    await chooseFile()
    expect(screen.getByText(words()['upload.bank_prompt']!)).toBeInTheDocument()
    expect(screen.getByText(words()['upload.choose_file']!).closest('button')).toBeDisabled()
    expect(screen.queryByText(words()['upload.error.generic']!)).toBeNull()
    expect(mock.announce).toHaveBeenLastCalledWith(words()['upload.bank_prompt'])
    await press(screen.getByText('Uttar Bihar Gramin Bank'))
    expect(screen.queryByText(words()['upload.error.generic']!)).toBeNull() // ⛔ nor once it is answered
  })

  it('two banks, after a refused file: the question stands again before the next one is chosen', async () => {
    mock.upload.mockRejectedValue(refusal('not_a_statement_file'))
    mount('en', ['Uttar Bihar Gramin Bank', 'HDFC Bank'])
    await press(screen.getByText('HDFC Bank'))
    await chooseFile()
    await press(screen.getByTestId('statement-refused-again'))
    expect(screen.getByText(words()['upload.bank_prompt']!)).toBeInTheDocument()
    expect(mock.pick).toHaveBeenCalledTimes(1)
  })

  it.each(['bank_required', 'bank_not_on_claim'])('the server knows other banks than the phone (%s): the console is asked again, and the question can be answered', async (code) => {
    mock.upload.mockRejectedValueOnce(new ApiError(400, `reconciliation.${code}`, 'x')).mockResolvedValueOnce(parsed)
    const { rerender } = mount('en', [])
    await chooseFile()
    expect(mock.askAgain).toHaveBeenCalledTimes(1)
    const banks = ['Uttar Bihar Gramin Bank', 'HDFC Bank']
    rerender(createElement(LocaleProvider, { initialLocale: 'en' }, createElement(BankStatementUpload, { poolCanonicalIdentifier: 'P-1', banks, onBankListOld: mock.askAgain })))
    await press(screen.getByText('HDFC Bank'))
    await chooseFile()
    expect(mock.upload.mock.calls[1]![1]).toBe('HDFC Bank')
  })
})
