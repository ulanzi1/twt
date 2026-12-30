// @vitest-environment jsdom
// Story 13.3a (Tasks 5.1–5.3, 5.5, 6.1; AC1, AC3, AC9, AC10, AC12) — the worker's three surfaces EXECUTED in React DOM inside a REAL
// `<LocaleProvider>` with the REAL `t()` (⛔ a stubbed one — every copy assertion resolves the real key), the language-screen scaffold's
// tamagui / react-native mocks, and the worker API, session and share sheet mocked:
//   · the refusal screen — the Panel's RATIFIED line, verbatim, in both languages; one button back to the login;
//   · the inline Pariwar choice — each row the Pariwar's name AND the district; a choice signs in and ⛔ navigates; a 403 goes to the
//     refusal; a timeout locks the list and "Try again" resends the SAME choice; a used token offers "Back to sign in";
//   · the worker home — the live answer (district, code, the digit-by-digit label); the fresh snapshot while loading with its "last
//     updated" line; offline keeps the snapshot with the offline line and Share; any other failure is the error state with "Try
//     again"; Share sends the worker's own words with the code; Sign out calls `signOutWorker`.
// Code review 2026-12-07: every state a worker can reach is ANNOUNCED (the bare loading spinner, the error line, offline with nothing
// saved); offline WITH a saved code also offers "Try again"; a failed sign-out says so; a failed LOCAL save of the session is not a retry
// of a spent select token (and it clears the half-written `twt.fw.*` keys); a 408 / 429 / 500 / 502 / 503 / 504 is an UNKNOWN outcome
// (nothing was spent, or the answer was lost — like a timeout), so it is retried. Round 2: a "Try again" pressed with the SAVED code on
// screen is ANNOUNCED (no spinner shows then).
// Native layout, TalkBack and the share sheet itself still need the device (Task 8).
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settleWith } from './_settle'

const mock = vi.hoisted(() => ({
  store: new Map<string, string>(),
  replace: vi.fn(),
  push: vi.fn(),
  me: vi.fn(),
  selectPariwar: vi.fn(),
  share: vi.fn(async () => ({})),
  announce: vi.fn(),
  signOutWorker: vi.fn(async () => undefined),
  clearNotice: vi.fn(),
  clearWorker: vi.fn(async () => undefined),
  workerSession: { fieldWorkerId: 'w-1' } as { fieldWorkerId: string } | null,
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
// `WorkerPariwarSelect` clears the half-written session keys after a failed local save: the SecureStore-backed module is a boundary.
vi.mock('../../lib/worker-session', () => ({ clearWorkerSession: mock.clearWorker }))
vi.mock('../../lib/trust-name', () => ({ configuredTrustName: () => 'Test Trust' }))
vi.mock('../../lib/worker-session-context', () => ({
  useWorkerSession: () => ({ workerSession: mock.workerSession, signOutWorker: mock.signOutWorker, clearWorkerRefusalNotice: mock.clearNotice }),
}))
vi.mock('../../lib/field-worker-api', async () => {
  const { ApiError } = await import('@twt/api-client')
  return {
    fieldWorkerApi: { me: mock.me, selectPariwar: mock.selectPariwar },
    isWorkerNotActive: (e: unknown) => e instanceof ApiError && e.status === 403 && e.code === 'field_worker.not_active',
  }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ replace: mock.replace, push: mock.push }) }))
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    Share: { share: mock.share },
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
    accessible?: boolean
  }
  const attrs = (p: P) => ({ 'data-testid': p.testID, onClick: p.onPress, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const container = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: container,
    XStack: container,
    Paragraph: container,
    Text: container,
    H1: container,
    H2: container,
    Spinner: (p: P) => createElement('div', { 'data-testid': p.testID ?? 'spinner', 'aria-label': p.accessibilityLabel }),
    Button: (p: P) => createElement('button', { ...attrs(p), role: undefined, disabled: p.disabled }, p.children),
  }
})

const { ApiError } = await import('@twt/api-client')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const { default: RefusedScreen } = await import('../../app/(auth)/field-worker-refused')
const { WorkerPariwarSelect } = await import('../../components/field-worker/WorkerPariwarSelect')
const { default: HomeScreen } = await import('../../app/(field-worker)/field-worker/index')

const fw = (key: string, locale: 'hi' | 'en', params?: Record<string, string>) => t(key, params, { locale, namespace: 'field_worker_app' })
/** The client of the latest render, for `settle`. */
let shown: QueryClient | undefined
const settle = settleWith(() => shown)

function renderIn(node: ReactNode, locale: 'hi' | 'en' = 'hi') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  shown = qc
  return render(createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: locale }, node)))
}

beforeEach(() => {
  mock.store.clear()
  for (const f of [mock.replace, mock.push, mock.me, mock.selectPariwar, mock.share, mock.announce, mock.signOutWorker, mock.clearWorker]) f.mockClear()
  mock.clearWorker.mockResolvedValue(undefined)
  mock.me.mockReset()
  mock.selectPariwar.mockReset()
  mock.workerSession = { fieldWorkerId: 'w-1' }
})
afterEach(() => cleanup())

describe('the refusal screen (AC3)', () => {
  it.each(['hi', 'en'] as const)('[%s] shows ONLY the ratified line and one button back to the login', (locale) => {
    renderIn(createElement(RefusedScreen), locale)
    expect(screen.getByTestId('field-worker-refused-line')).toHaveTextContent(fw('refused.line', locale))
    fireEvent.click(screen.getByTestId('field-worker-refused-back'))
    expect(mock.replace).toHaveBeenCalledWith('/(auth)/login')
  })

  it('clears the root guard’s refusal notice on mount', () => {
    mock.clearNotice.mockClear()
    renderIn(createElement(RefusedScreen))
    expect(mock.clearNotice).toHaveBeenCalledTimes(1)
  })

  it('the English line is the Panel’s, character for character', () => {
    expect(fw('refused.line', 'en')).toBe('You cannot sign in. Please ask your District Admin.')
  })
})

describe('the inline Pariwar choice (AC1; TR13, TR36)', () => {
  const regs = [
    { pariwarId: 'p-a', pariwarName: 'Alpha Pariwar', district: 'Patna' },
    { pariwarId: 'p-b', pariwarName: 'Beta Pariwar', district: 'Gaya' },
  ]

  it('each row is the Pariwar name AND the district; a choice signs in and does NOT navigate', async () => {
    const onSignedIn = vi.fn(async () => undefined)
    mock.selectPariwar.mockResolvedValueOnce({ sessionType: 'field_worker_session' })
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn }))
    expect(screen.getByText(fw('select.title', 'hi'))).toBeInTheDocument()
    expect(screen.getByTestId('worker-pariwar-p-a')).toHaveAttribute('aria-label', 'Alpha Pariwar, Patna')
    fireEvent.click(screen.getByTestId('worker-pariwar-p-b'))
    await settle()
    expect(mock.selectPariwar).toHaveBeenCalledWith('tok', 'p-b')
    expect(onSignedIn).toHaveBeenCalledTimes(1)
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('403 field_worker.not_active ⇒ the refusal screen', async () => {
    mock.selectPariwar.mockRejectedValueOnce(new ApiError(403, 'field_worker.not_active', 'x'))
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn: vi.fn() }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(mock.replace).toHaveBeenCalledWith('/(auth)/field-worker-refused')
  })

  it('a timeout locks the list; "Try again" resends the SAME choice', async () => {
    mock.selectPariwar.mockRejectedValueOnce(new CallTimeoutError()).mockResolvedValueOnce({})
    const onSignedIn = vi.fn(async () => undefined)
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(screen.getByTestId('worker-pariwar-p-b')).toBeDisabled()
    expect(screen.getByText(fw('error_generic', 'hi'))).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    fireEvent.click(screen.getByTestId('worker-pariwar-retry'))
    await settle()
    expect(mock.selectPariwar.mock.calls).toEqual([
      ['tok', 'p-a'],
      ['tok', 'p-a'],
    ])
    expect(onSignedIn).toHaveBeenCalledTimes(1)
  })

  it('a used token (401) ⇒ "Back to sign in", ⛔ a retry', async () => {
    mock.selectPariwar.mockRejectedValueOnce(new ApiError(401, 'auth.select_token_consumed', 'x'))
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn: vi.fn() }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(screen.queryByTestId('worker-pariwar-retry')).toBeNull()
    fireEvent.click(screen.getByTestId('worker-pariwar-start-over'))
    expect(mock.replace).toHaveBeenCalledWith('/(auth)/login')
  })
})

describe('the inline Pariwar choice — failures (code review 2026-12-07)', () => {
  const regs = [
    { pariwarId: 'p-a', pariwarName: 'Alpha Pariwar', district: 'Patna' },
    { pariwarId: 'p-b', pariwarName: 'Beta Pariwar', district: 'Gaya' },
  ]

  it('the phone’s OWN save failing (onSignedIn rejects) after the server spent the token ⇒ "Back to sign in", ⛔ a retry of the spent token', async () => {
    mock.selectPariwar.mockResolvedValueOnce({ sessionType: 'field_worker_session' })
    const onSignedIn = vi.fn(async () => {
      throw new Error('secure store write failed')
    })
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(screen.queryByTestId('worker-pariwar-retry')).toBeNull()
    expect(screen.getByTestId('worker-pariwar-start-over')).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    expect(mock.selectPariwar).toHaveBeenCalledTimes(1)
    // A save that failed part-way leaves some `twt.fw.*` keys behind: they are cleared, once.
    expect(mock.clearWorker).toHaveBeenCalledTimes(1)
  })

  it('…and a clear that ALSO fails is swallowed: the same "Back to sign in", ⛔ an unhandled rejection', async () => {
    mock.selectPariwar.mockResolvedValueOnce({ sessionType: 'field_worker_session' })
    mock.clearWorker.mockRejectedValueOnce(new Error('secure store delete failed'))
    const onSignedIn = vi.fn(async () => {
      throw new Error('secure store write failed')
    })
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(screen.getByTestId('worker-pariwar-start-over')).toBeInTheDocument()
    expect(mock.clearWorker).toHaveBeenCalledTimes(1)
  })

  it('a SERVER answer that fails the select (not a local save) does ⛔ clear the session keys', async () => {
    mock.selectPariwar.mockRejectedValueOnce(new ApiError(401, 'auth.select_token_consumed', 'x'))
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn: vi.fn() }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(mock.clearWorker).not.toHaveBeenCalled()
  })

  it.each([408, 429, 500, 502, 503, 504])('an ApiError %i (nothing spent, or the answer lost — an UNKNOWN outcome like a timeout) ⇒ "Try again" resends the SAME choice', async (status) => {
    mock.selectPariwar.mockRejectedValueOnce(new ApiError(status, 'x.transient', 'x')).mockResolvedValueOnce({})
    const onSignedIn = vi.fn(async () => undefined)
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-b'))
    await settle()
    expect(screen.queryByTestId('worker-pariwar-start-over')).toBeNull()
    fireEvent.click(screen.getByTestId('worker-pariwar-retry'))
    await settle()
    expect(mock.selectPariwar.mock.calls).toEqual([
      ['tok', 'p-b'],
      ['tok', 'p-b'],
    ])
    expect(onSignedIn).toHaveBeenCalledTimes(1)
  })

  it.each([400, 401, 404, 409, 422])('an ApiError %i is a verdict ⇒ still "Back to sign in", ⛔ a retry', async (status) => {
    mock.selectPariwar.mockRejectedValueOnce(new ApiError(status, 'x.verdict', 'x'))
    renderIn(createElement(WorkerPariwarSelect, { selectToken: 'tok', registrations: regs, onSignedIn: vi.fn() }))
    fireEvent.click(screen.getByTestId('worker-pariwar-p-a'))
    await settle()
    expect(screen.queryByTestId('worker-pariwar-retry')).toBeNull()
    expect(screen.getByTestId('worker-pariwar-start-over')).toBeInTheDocument()
  })
})

describe('the worker home (AC4, AC9, AC10, AC12)', () => {
  const writeSnapshot = (writtenAt: Date) =>
    mock.store.set('field-worker-home:w-1', JSON.stringify({ writtenAt: writtenAt.toISOString(), data: { district: 'Saved District', code: '111111' } }))

  it('Story 13.9 — the way to the registrations shows from a LIVE answer that says so, and never from the saved copy (QE12 A, QE13 A)', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', canStartRegistrations: true })
    renderIn(createElement(HomeScreen))
    await settle()
    fireEvent.click(screen.getByTestId('field-worker-open-registrations'))
    expect(mock.push).toHaveBeenCalledWith('/(field-worker)/field-worker/registrations')
    expect([...mock.store.values()].join()).not.toContain('canStartRegistrations')
    cleanup()
    mock.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-offline')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-open-registrations')).toBeNull()
    cleanup()
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', canStartRegistrations: false })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-open-registrations')).toBeNull()
  })

  it('the live answer: greeting, district, the code with a digit-by-digit label; the snapshot is written', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByText(fw('home.greeting', 'hi'))).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-district')).toHaveTextContent('Patna')
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('123456')
    expect(screen.getByLabelText(`${fw('home.code_label', 'hi')}: 1 2 3 4 5 6`)).toBeInTheDocument()
    // Device pass (TalkBack): the district is ONE focusable group, read with its label, as the code is.
    expect(screen.getByLabelText(`${fw('home.district_label', 'hi')}: Patna`)).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-last-updated')).toBeNull()
    // Story 13.3b — EDITED BY NAME: the snapshot carries `counts` (null — this answer has none).
    expect(JSON.parse(mock.store.get('field-worker-home:w-1')!).data).toEqual({ district: 'Patna', code: '123456', counts: null })
  })

  it('while loading, a FRESH snapshot shows with its "last updated" line, then the answer replaces it', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    let resolve!: (v: unknown) => void
    mock.me.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    renderIn(createElement(HomeScreen))
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    expect(screen.getByTestId('field-worker-last-updated')).toBeInTheDocument()
    await act(async () => resolve({ district: 'Patna', code: '123456' }))
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('123456')
    expect(screen.queryByTestId('field-worker-last-updated')).toBeNull()
  })

  it('OFFLINE (TypeError) keeps the snapshot with the offline line; Share stays', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    expect(screen.getByTestId('field-worker-offline')).toHaveTextContent(fw('home.offline', 'hi'))
    expect(screen.getByTestId('field-worker-share')).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('home.offline', 'hi'))
  })

  it('a STALE snapshot (older than 24 h) is not shown; offline with nothing fresh ⇒ the error state', async () => {
    writeSnapshot(new Date(Date.now() - 25 * 3600_000))
    mock.me.mockRejectedValueOnce(new CallTimeoutError())
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-code')).toBeNull()
    expect(screen.getByTestId('field-worker-error')).toBeInTheDocument()
  })

  it('any other failure (a SyntaxError from a captive portal) is the ERROR state, never offline — even with a snapshot', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockRejectedValueOnce(new SyntaxError('Unexpected token <'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-offline')).toBeNull()
    expect(screen.getByTestId('field-worker-error')).toHaveTextContent(fw('error_generic', 'hi'))
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    fireEvent.click(screen.getByTestId('field-worker-retry'))
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('123456')
  })

  it.each(['hi', 'en'] as const)('[%s] Share sends the worker’s own words with the Trust name and the code', async (locale) => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    renderIn(createElement(HomeScreen), locale)
    await settle()
    fireEvent.click(screen.getByTestId('field-worker-share'))
    await settle()
    expect(mock.share).toHaveBeenCalledWith({ message: fw('home.share_message', locale, { trustName: 'Test Trust', code: '123456' }) })
  })

  it('Sign out calls signOutWorker', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    renderIn(createElement(HomeScreen))
    await settle()
    fireEvent.click(screen.getByTestId('field-worker-sign-out'))
    await settle()
    expect(mock.signOutWorker).toHaveBeenCalledTimes(1)
  })

  it('the bare loading spinner is NAMED and ANNOUNCED with the common "Loading…" (family 13 (d))', async () => {
    mock.me.mockReturnValueOnce(new Promise(() => undefined))
    renderIn(createElement(HomeScreen))
    const loading = t('loading', undefined, { locale: 'hi', namespace: 'common' })
    expect(screen.getByTestId('field-worker-loading')).toHaveAttribute('aria-label', loading)
    expect(mock.announce).toHaveBeenCalledWith(loading)
  })

  it('a loading spinner with a snapshot already on screen is ⛔ announced (the saved code is the content)', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockReturnValueOnce(new Promise(() => undefined))
    renderIn(createElement(HomeScreen))
    expect(screen.queryByTestId('field-worker-loading')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it('a failed load (the error block) is ANNOUNCED with the error line (family 13 (d))', async () => {
    mock.me.mockRejectedValueOnce(new SyntaxError('Unexpected token <'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-error')).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
  })

  it('offline with NOTHING saved is the error block — also ANNOUNCED with the error line, ⛔ the offline line', async () => {
    mock.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-error')).toBeInTheDocument()
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    expect(mock.announce).not.toHaveBeenCalledWith(fw('home.offline', 'hi'))
  })

  it('offline WITH a saved code offers "Try again"; pressing it fetches again and the live answer replaces the snapshot', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-offline')).toBeInTheDocument()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    fireEvent.click(screen.getByTestId('field-worker-retry'))
    await settle()
    expect(mock.me).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('123456')
    expect(screen.queryByTestId('field-worker-offline')).toBeNull()
    expect(screen.queryByTestId('field-worker-retry')).toBeNull()
  })

  it('offline WITH a saved code: pressing "Try again" is ANNOUNCED (the common "Loading…") — no spinner shows then; a settled retry is ⛔ announced again', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    renderIn(createElement(HomeScreen))
    await settle()
    const loading = t('loading', undefined, { locale: 'hi', namespace: 'common' })
    expect(mock.announce).not.toHaveBeenCalledWith(loading) // nothing before the press (mounting with a snapshot announces no "Loading…")
    let resolve!: (v: unknown) => void
    mock.me.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    fireEvent.click(screen.getByTestId('field-worker-retry'))
    await settle()
    expect(screen.queryByTestId('field-worker-loading')).toBeNull() // the saved code is the content, so no bare spinner
    expect(mock.announce.mock.calls.filter((c) => c[0] === loading)).toHaveLength(1)
    await act(async () => resolve({ district: 'Patna', code: '123456' }))
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('123456')
    expect(mock.announce.mock.calls.filter((c) => c[0] === loading)).toHaveLength(1)
  })

  it('no "Try again" while the live answer is on screen', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-retry')).toBeNull()
  })

  it('a FAILED sign-out says so (announced), keeps the worker here, and the button is usable again — ⛔ an unhandled rejection', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    renderIn(createElement(HomeScreen))
    await settle()
    mock.signOutWorker.mockRejectedValueOnce(new Error('secure store delete failed'))
    fireEvent.click(screen.getByTestId('field-worker-sign-out'))
    await settle()
    expect(screen.getByTestId('field-worker-sign-out-failed')).toHaveTextContent(fw('error_generic', 'hi'))
    expect(mock.announce).toHaveBeenCalledWith(fw('error_generic', 'hi'))
    expect(screen.getByTestId('field-worker-sign-out')).not.toBeDisabled()
    // The line clears on the next try.
    fireEvent.click(screen.getByTestId('field-worker-sign-out'))
    await settle()
    expect(screen.queryByTestId('field-worker-sign-out-failed')).toBeNull()
    expect(mock.signOutWorker).toHaveBeenCalledTimes(2)
  })

  it('I11 — nothing money on the home (no ₹, commission, earned, payment, credit, qualified)', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    const { container } = renderIn(createElement(HomeScreen), 'en')
    await settle()
    expect(container.textContent).not.toMatch(/₹|commission|earned|payment|credit|qualified/i)
  })

  // ── Story 13.3c (Task 5.1; AC11) — 13.3b-F-R4-1: the saved copy is read WHENEVER the worker id becomes known, not once ──
  function renderHomeTree(locale: 'hi' | 'en' = 'hi') {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    shown = qc
    const tree = () => createElement(QueryClientProvider, { client: qc }, createElement(LocaleProvider, { initialLocale: locale }, createElement(HomeScreen)))
    const r = render(tree())
    return { ...r, rerenderTree: () => r.rerender(tree()) }
  }

  it('13.3c AC11 (a) — mounted before the worker id is known, then given it (offline): the SAVED code is shown', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.workerSession = null
    mock.me.mockRejectedValue(new TypeError('Network request failed'))
    const r = renderHomeTree()
    await settle()
    expect(screen.queryByTestId('field-worker-code')).toBeNull()
    mock.workerSession = { fieldWorkerId: 'w-1' }
    r.rerenderTree()
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    expect(screen.getByTestId('field-worker-offline')).toBeInTheDocument()
  })

  it('13.3c AC11 (c) — offline with the saved code, the offline line is announced EXACTLY ONCE across re-renders', async () => {
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockRejectedValue(new TypeError('Network request failed'))
    const r = renderHomeTree()
    await settle()
    r.rerenderTree()
    await settle()
    r.rerenderTree()
    await settle()
    expect(mock.announce.mock.calls.filter((c) => c[0] === fw('home.offline', 'hi'))).toHaveLength(1)
  })

  // ── Story 13.3c (Task 5.2; AC8; I10) — "Your visits", OUTSIDE the counts block ──
  const istToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)
  const dayOffset = (n: number) => {
    const d = new Date(`${istToday()}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + n)
    return d.toISOString().slice(0, 10)
  }
  const dmy = (iso: string) => iso.split('-').reverse().join('-')
  const NV = (n: number, day: number) => ({ visitId: `00000000-0000-4000-8000-00000000000${n}`, plannedOn: dayOffset(day), kind: 'union_hall', expectedPeople: 3 })

  it.each(['hi', 'en'] as const)('13.3c AC8 [%s] — the next visits (filtered AT RENDER to today or later), each ONE labelled line; the entry opens the visits screen — with the counts OFF', async (locale) => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [NV(1, -1), NV(2, 0), NV(3, 5)] })
    renderIn(createElement(HomeScreen), locale)
    await settle()
    expect(screen.queryByTestId('field-worker-counts')).toBeNull()
    expect(screen.getByTestId('field-worker-visits')).toHaveTextContent(fw('home.visits_title', locale))
    expect(screen.queryByTestId(`field-worker-next-visit-${NV(1, -1).visitId}`)).toBeNull() // a day old (an offline copy may be)
    const line = fw('home.visit_line', locale, { date: dmy(dayOffset(0)), kind: fw('visit.kind_union_hall', locale), count: '3' })
    expect(screen.getByLabelText(line)).toBeInTheDocument()
    expect(screen.getByTestId(`field-worker-next-visit-${NV(3, 5).visitId}`)).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('field-worker-open-visits'))
    expect(mock.push).toHaveBeenCalledWith('/(field-worker)/field-worker/visits')
    expect(JSON.parse(mock.store.get('field-worker-home:w-1')!).data.nextVisits).toHaveLength(3)
  })

  it('13.3c AC8 — none planned ⇒ "No visits planned"; a SAVED 13.3b-era copy (no nextVisits) ⇒ the entry ONLY (I10)', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [] })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-visits-none')).toHaveTextContent(fw('home.visits_none', 'hi'))
    cleanup()
    writeSnapshot(new Date(Date.now() - 60_000))
    mock.me.mockReturnValueOnce(new Promise(() => undefined))
    renderIn(createElement(HomeScreen))
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    expect(screen.getByTestId('field-worker-open-visits')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-visits-none')).toBeNull()
  })

  it('13.3c review (P11) — a list cut at three that now filters to NOTHING is ⛔ "No visits planned" (a later visit may exist): the entry only; a SHORT list that filters to nothing IS "none"', async () => {
    // The app kept alive past IST midnight: the three soonest visits are a day old — a 4th may exist that the answer never carried.
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [NV(1, -1), NV(2, -1), NV(3, -1)] })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-visits-none')).toBeNull()
    expect(screen.getByTestId('field-worker-open-visits')).toBeInTheDocument()
    cleanup()
    // Two, a day old: the server said there were only two — nothing is hidden.
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [NV(1, -1), NV(2, -1)] })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-visits-none')).toHaveTextContent(fw('home.visits_none', 'hi'))
    cleanup()
    // A list that SHRANK from three after a write (the phone's marker): short, but ⛔ complete.
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [NV(1, -1)], nextVisitsPartial: true })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-visits-none')).toBeNull()
    // …and the SAVED copy of that short, marked list carries ⛔ the list (it would read back as complete) and ⛔ the marker — the home's
    // effect → the writer, end to end (round 2: a hand-built object that dropped the marker left every test green).
    const saved = JSON.parse(mock.store.get('field-worker-home:w-1')!).data as Record<string, unknown>
    expect(saved).toEqual({ district: 'Patna', code: '123456', counts: null })
    cleanup()
    mock.store.clear()
    // An OFFLINE copy of three, all a day old.
    mock.store.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), data: { district: 'Saved', code: '111111', counts: null, nextVisits: [NV(1, -1), NV(2, -1), NV(3, -1)] } }))
    mock.me.mockRejectedValue(new TypeError('Network request failed'))
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    expect(screen.queryByTestId('field-worker-visits-none')).toBeNull()
    expect(screen.getByTestId('field-worker-open-visits')).toBeInTheDocument()
  })

  it('decision -567 — a live /me whose next visits are `null` ("could not be read just now") shows the code and the visits ENTRY only — ⛔ "No visits planned", ⛔ a list; the saved copy has no list', async () => {
    // a good saved copy exists; the live answer wins and replaces it
    mock.store.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), data: { district: 'Saved', code: '111111', counts: null, nextVisits: [NV(4, 2)] } }))
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: null })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('123456')
    expect(screen.getByTestId('field-worker-open-visits')).toBeInTheDocument()
    expect(screen.queryByTestId('field-worker-visits-none')).toBeNull()
    expect(screen.queryByTestId(`field-worker-next-visit-${NV(4, 2).visitId}`)).toBeNull()
    expect(JSON.parse(mock.store.get('field-worker-home:w-1')!).data).toEqual({ district: 'Patna', code: '123456', counts: null })
  })

  it('13.3c AC10 — opening the home purges a STALE visits copy (any worker id), and keeps a fresh one', async () => {
    const aged = (hours: number) => JSON.stringify({ writtenAt: new Date(Date.now() - hours * 3_600_000).toISOString(), items: [] })
    mock.store.set('field-worker-visits:w-1', aged(25)) // the current worker's, past 24 h
    mock.store.set('field-worker-visits:w-gone', aged(30)) // a worker id this phone has forgotten
    mock.store.set('field-worker-visits:w-other', aged(1)) // fresh — not the home's to remove
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [] })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(mock.store.has('field-worker-visits:w-1')).toBe(false)
    expect(mock.store.has('field-worker-visits:w-gone')).toBe(false)
    expect(mock.store.has('field-worker-visits:w-other')).toBe(true)
  })

  it('13.3c AC11 (b) — after the widening: mounted before the worker id is known, then given it (offline), the SAVED next visits are shown', async () => {
    mock.store.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), data: { district: 'Saved', code: '111111', counts: null, nextVisits: [NV(4, 2)] } }))
    mock.workerSession = null
    mock.me.mockRejectedValue(new TypeError('Network request failed'))
    const r = renderHomeTree()
    await settle()
    mock.workerSession = { fieldWorkerId: 'w-1' }
    r.rerenderTree()
    await settle()
    expect(screen.getByTestId(`field-worker-next-visit-${NV(4, 2).visitId}`)).toBeInTheDocument()
  })

  it('13.3c I7 — nothing money on the home with the visits section showing (English)', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null, nextVisits: [NV(2, 0)] })
    const { container } = renderIn(createElement(HomeScreen), 'en')
    await settle()
    expect(screen.getByTestId('field-worker-visits')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/₹|commission|earned|payment|credit|qualified/i)
  })

  // ── Story 13.3b (Task 3.1, Task 6.4; AC10, AC14) ──
  const COUNTS = { usedCode: 1234, identityChecked: 7, feePaid: 3 }

  it('13.3b AC14 — WITH counts: the allowed line "This is not a payment statement." occurs EXACTLY once; stripped, nothing money remains', async () => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: COUNTS })
    const { container } = renderIn(createElement(HomeScreen), 'en')
    await settle()
    // The fixture really renders the counts block (⛔ a vacuous scan over a home without it).
    expect(screen.getByTestId('field-worker-counts')).toBeInTheDocument()
    const allowed = fw('home.not_a_payment_statement', 'en')
    const text = container.textContent ?? ''
    expect(text.split(allowed).length - 1).toBe(1)
    expect(text.replace(allowed, '')).not.toMatch(/₹|commission|earned|payment|credit|qualified/i)
  })

  // Story 13.3f (DL6) — EDITED BY NAME: three counts; "First contribution made" is gone (`-578` Q2 C), its key removed from the catalogs.
  it.each(['hi', 'en'] as const)('13.3b AC10 [%s] — counts: the three counts (Latin digits, en-IN grouping), each one labelled unit; the not-a-payment line; "See the people" opens the people page', async (locale) => {
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: COUNTS })
    renderIn(createElement(HomeScreen), locale)
    await settle()
    expect(screen.getByLabelText(`${fw('home.counts_used_code', locale)}: 1,234`)).toBeInTheDocument()
    expect(screen.getByLabelText(`${fw('home.counts_identity_checked', locale)}: 7`)).toBeInTheDocument()
    expect(screen.getByLabelText(`${fw('home.counts_fee_paid', locale)}: 3`)).toBeInTheDocument()
    expect(Array.from(document.querySelectorAll('[data-testid^="field-worker-count-"]')).map((e) => e.getAttribute('data-testid'))).toEqual([
      'field-worker-count-used-code',
      'field-worker-count-identity-checked',
      'field-worker-count-fee-paid',
    ])
    expect(screen.queryByTestId('field-worker-count-first-contribution')).toBeNull()
    expect(screen.getByTestId('field-worker-counts-note')).toHaveTextContent(fw('home.not_a_payment_statement', locale))
    fireEvent.click(screen.getByTestId('field-worker-see-people'))
    expect(mock.push).toHaveBeenCalledWith('/(field-worker)/field-worker/people')
    expect(JSON.parse(mock.store.get('field-worker-home:w-1')!).data.counts).toEqual(COUNTS)
  })

  it('13.3b AC10 / I11 — counts NULL (the list is off): none of the three, and the people page’s offline copy is CLEARED', async () => {
    mock.store.set('field-worker-people:w-1', JSON.stringify({ writtenAt: new Date().toISOString(), items: [] }))
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: null })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(screen.queryByTestId('field-worker-counts')).toBeNull()
    expect(screen.queryByTestId('field-worker-counts-note')).toBeNull()
    expect(screen.queryByTestId('field-worker-see-people')).toBeNull()
    expect(mock.store.has('field-worker-people:w-1')).toBe(false)
  })

  // Code review 2026-12-08 — the home's mount is one of three sweep points for the people copy's 24 h (the provider's launch and foreground
  // sweeps are the guarantee): opening the home PURGES a stale copy, the
  // current worker's AND one whose worker id this phone no longer knows; a fresh copy stays (the reader, not the home, decides to show it).
  it('13.3b review — opening the home purges a STALE people copy (any worker id), and keeps a fresh one', async () => {
    const aged = (hours: number) => JSON.stringify({ writtenAt: new Date(Date.now() - hours * 3_600_000).toISOString(), items: [] })
    mock.store.set('field-worker-people:w-1', aged(25)) // the current worker's, past 24 h
    mock.store.set('field-worker-people:w-gone', aged(30)) // a worker id this phone has forgotten
    mock.store.set('field-worker-people:w-other', aged(1)) // fresh — not the home's to remove
    mock.me.mockResolvedValueOnce({ district: 'Patna', code: '123456', counts: COUNTS })
    renderIn(createElement(HomeScreen))
    await settle()
    expect(mock.store.has('field-worker-people:w-1')).toBe(false)
    expect(mock.store.has('field-worker-people:w-gone')).toBe(false)
    expect(mock.store.has('field-worker-people:w-other')).toBe(true)
  })

  it('13.3b — the counts come back from a SNAPSHOT while loading (a 13.3a-shaped snapshot shows none)', async () => {
    mock.store.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), data: { district: 'Saved', code: '111111', counts: COUNTS } }))
    mock.me.mockReturnValueOnce(new Promise(() => undefined))
    renderIn(createElement(HomeScreen))
    expect(screen.getByTestId('field-worker-counts')).toBeInTheDocument()
    cleanup()
    mock.store.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(Date.now() - 60_000).toISOString(), data: { district: 'Saved', code: '111111' } }))
    mock.me.mockReturnValueOnce(new Promise(() => undefined))
    renderIn(createElement(HomeScreen))
    expect(screen.getByTestId('field-worker-code')).toHaveTextContent('111111')
    expect(screen.queryByTestId('field-worker-counts')).toBeNull()
  })
})
