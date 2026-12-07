// @vitest-environment jsdom
// Story 13.3a code review 2026-12-07 — `otp.tsx`, RENDERED: a field worker whose code was RIGHT (the server answered a session and spent the
// code) but whose phone could not SAVE it must not be told "That code isn't right". The save failure shows the worker's own generic line
// (announced); a save that works shows no error and ⛔ navigates (the root guard does — TR30). Round 2: the failed save also clears the
// half-written `twt.fw.*` keys and the code field (the code is SPENT — a second tap would only show "invalid code"). The REAL `t()` inside a
// REAL `<LocaleProvider>`; expo-router, the member API, both session hooks, the SecureStore-backed worker session and the share-free
// Pariwar choice are mocked.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  replace: vi.fn(),
  verifyOtp: vi.fn(),
  signInWorker: vi.fn(),
  signIn: vi.fn(),
  announce: vi.fn(),
  clearWorker: vi.fn(),
}))

vi.mock('expo-router', () => ({
  useRouter: () => ({ replace: mock.replace, push: vi.fn() }),
  useLocalSearchParams: () => ({ mobile: '9876543210' }),
}))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/member-api', () => ({ memberAuth: { verifyOtp: mock.verifyOtp, requestOtp: vi.fn() } }))
vi.mock('../../lib/session', () => ({ getDeviceId: async () => 'device-1' }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ signIn: mock.signIn }) }))
vi.mock('../../lib/worker-session', () => ({ clearWorkerSession: mock.clearWorker }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ signInWorker: mock.signInWorker }) }))
vi.mock('../../lib/link-target', () => ({ clearLinkTarget: vi.fn(), recordLinkTarget: vi.fn(), takeLinkTarget: () => null }))
vi.mock('../../components/field-worker/WorkerPariwarSelect', () => ({ WorkerPariwarSelect: () => null }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; onPress?: () => void; disabled?: boolean; onChangeText?: (v: string) => void; value?: string }
  const container = (p: P) => createElement('div', null, p.children)
  return {
    YStack: container,
    H2: container,
    Paragraph: container,
    Text: container,
    Spinner: () => createElement('div', { 'data-testid': 'spinner' }),
    Input: (p: P) => createElement('input', { value: p.value, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    Button: (p: P) => createElement('button', { onClick: p.onPress, disabled: p.disabled }, p.children),
  }
})

const { default: OtpScreen } = await import('../../app/(auth)/otp')

const common = (key: string) => t(key, undefined, { locale: 'hi', namespace: 'common' })
const worker = (key: string) => t(key, undefined, { locale: 'hi', namespace: 'field_worker_app' })
const settle = () => act(() => new Promise((r) => setTimeout(r, 20)))
const WORKER_SESSION = { sessionType: 'field_worker_session', accessToken: 'a', refreshToken: 'r' }

async function submitCode() {
  render(createElement(LocaleProvider, { initialLocale: 'hi' }, createElement(OtpScreen)))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '123456' } })
  fireEvent.click(screen.getByText(common('auth.verify')))
  await settle()
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset()
  mock.clearWorker.mockResolvedValue(undefined)
})
afterEach(() => cleanup())

describe('otp.tsx — a worker session the phone cannot save (code review 2026-12-07)', () => {
  it('a failed LOCAL save is the worker’s generic line, announced — ⛔ "invalid code"', async () => {
    mock.verifyOtp.mockResolvedValueOnce(WORKER_SESSION)
    mock.signInWorker.mockRejectedValueOnce(new Error('secure store write failed'))
    await submitCode()
    expect(mock.signInWorker).toHaveBeenCalledTimes(1)
    expect(screen.getByText(worker('error_generic'))).toBeInTheDocument()
    expect(screen.queryByText(common('auth.otp_error_invalid'))).toBeNull()
    expect(mock.announce).toHaveBeenCalledWith(worker('error_generic'))
    expect(mock.replace).not.toHaveBeenCalled()
    // The save failed part-way: the half-written keys are cleared, once — and the SPENT code leaves the field.
    expect(mock.clearWorker).toHaveBeenCalledTimes(1)
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('')
  })

  it('…and a clear that ALSO fails is swallowed: the same generic line, the field still cleared', async () => {
    mock.verifyOtp.mockResolvedValueOnce(WORKER_SESSION)
    mock.signInWorker.mockRejectedValueOnce(new Error('secure store write failed'))
    mock.clearWorker.mockRejectedValueOnce(new Error('secure store delete failed'))
    await submitCode()
    expect(screen.getByText(worker('error_generic'))).toBeInTheDocument()
    expect(screen.queryByText(common('auth.otp_error_invalid'))).toBeNull()
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('')
  })

  it('a save that works shows NO error and ⛔ navigates (the root guard does)', async () => {
    mock.verifyOtp.mockResolvedValueOnce(WORKER_SESSION)
    mock.signInWorker.mockResolvedValueOnce(undefined)
    await submitCode()
    expect(mock.signInWorker).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(worker('error_generic'))).toBeNull()
    expect(screen.queryByText(common('auth.otp_error_invalid'))).toBeNull()
    expect(mock.replace).not.toHaveBeenCalled()
    expect(mock.clearWorker).not.toHaveBeenCalled() // ⛔ a clear of a session that was saved
  })

  it('a verify that is genuinely refused is still "invalid code"', async () => {
    mock.verifyOtp.mockRejectedValueOnce(new Error('401'))
    await submitCode()
    expect(screen.getByText(common('auth.otp_error_invalid'))).toBeInTheDocument()
    expect(mock.signInWorker).not.toHaveBeenCalled()
    expect(mock.clearWorker).not.toHaveBeenCalled() // a refused code saved nothing — nothing to clear
  })
})
