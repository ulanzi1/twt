// @vitest-environment jsdom
// Story 13.3d (Task 7.3; AC11) — `otp.tsx`, RENDERED: a number that belongs to a field worker is refused at the code check (403 on VERIFY —
// the OUTER catch) or at the creation (403 on signup/create — the INNER catch). Both land on the joining-refusal screen, ⛔ "That code isn't
// right" (the code was right) and ⛔ the generic signup failure; nothing is signed in. The verify refusal clears the link target. The REAL
// `t()` inside a REAL `<LocaleProvider>`; expo-router, the member API, both session hooks and the link-target holder are mocked
// (`otp-worker-save-failure-render.test.ts`'s scaffold).
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  replace: vi.fn(),
  verifyOtp: vi.fn(),
  signupCreate: vi.fn(),
  signIn: vi.fn(),
  signInWorker: vi.fn(),
  clearLinkTarget: vi.fn(),
}))

vi.mock('expo-router', () => ({
  useRouter: () => ({ replace: mock.replace, push: vi.fn() }),
  useLocalSearchParams: () => ({ mobile: '9876543210' }),
}))
vi.mock('../../lib/announce', () => ({ announce: vi.fn() }))
vi.mock('../../lib/member-api', () => ({ memberAuth: { verifyOtp: mock.verifyOtp, signupCreate: mock.signupCreate, requestOtp: vi.fn() } }))
vi.mock('../../lib/session', () => ({ getDeviceId: async () => 'device-1' }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ signIn: mock.signIn }) }))
vi.mock('../../lib/worker-session', () => ({ clearWorkerSession: vi.fn() }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ signInWorker: mock.signInWorker }) }))
vi.mock('../../lib/link-target', () => ({ clearLinkTarget: mock.clearLinkTarget, recordLinkTarget: vi.fn(), takeLinkTarget: () => null }))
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

const { ApiError } = await import('@twt/api-client')
const { default: OtpScreen } = await import('../../app/(auth)/otp')

const common = (key: string) => t(key, undefined, { locale: 'hi', namespace: 'common' })
const settle = () => act(() => new Promise((r) => setTimeout(r, 20)))
const refusal = () => new ApiError(403, 'auth.number_belongs_to_field_worker', 'This number belongs to a field worker')

async function submitCode() {
  render(createElement(LocaleProvider, { initialLocale: 'hi' }, createElement(OtpScreen)))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '123456' } })
  fireEvent.click(screen.getByText(common('auth.verify')))
  await settle()
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset()
})
afterEach(() => cleanup())

describe('otp.tsx — a field worker’s number cannot be used to join (Story 13.3d)', () => {
  it('refused at the VERIFY ⇒ the joining-refusal screen, the link target cleared — ⛔ "invalid code", ⛔ a sign-in', async () => {
    mock.verifyOtp.mockRejectedValueOnce(refusal())
    await submitCode()
    expect(mock.replace).toHaveBeenCalledWith('/(auth)/field-worker-number')
    expect(mock.clearLinkTarget).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(common('auth.otp_error_invalid'))).toBeNull()
    expect(mock.signIn).not.toHaveBeenCalled()
    expect(mock.signInWorker).not.toHaveBeenCalled()
  })

  it('refused at the CREATE (registered meanwhile) ⇒ the same screen — ⛔ the generic signup failure, ⛔ a sign-in', async () => {
    mock.verifyOtp.mockResolvedValueOnce({ sessionType: 'signup_continuation', signupContinuationToken: 'tok', expiresAt: '2026-12-09T12:00:00Z' })
    mock.signupCreate.mockRejectedValueOnce(refusal())
    await submitCode()
    expect(mock.signupCreate).toHaveBeenCalledTimes(1)
    expect(mock.replace).toHaveBeenCalledWith('/(auth)/field-worker-number')
    expect(screen.queryByText(common('signup.error_generic'))).toBeNull()
    expect(screen.queryByText(common('auth.otp_error_invalid'))).toBeNull()
    expect(mock.signIn).not.toHaveBeenCalled()
  })

  it('CONTROL: any other create failure is still the generic signup line, and any other verify 403 is still "invalid code"', async () => {
    mock.verifyOtp.mockResolvedValueOnce({ sessionType: 'signup_continuation', signupContinuationToken: 'tok', expiresAt: '2026-12-09T12:00:00Z' })
    mock.signupCreate.mockRejectedValueOnce(new ApiError(500, 'internal', 'boom'))
    await submitCode()
    expect(screen.getByText(common('signup.error_generic'))).toBeInTheDocument()
    expect(mock.replace).not.toHaveBeenCalledWith('/(auth)/field-worker-number')
    cleanup()
    mock.replace.mockReset()
    mock.verifyOtp.mockRejectedValueOnce(new ApiError(403, 'auth.something_else', 'x'))
    await submitCode()
    expect(screen.getByText(common('auth.otp_error_invalid'))).toBeInTheDocument()
    expect(mock.replace).not.toHaveBeenCalled()
  })
})
