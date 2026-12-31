// @vitest-environment jsdom
// Story 3.16 (AC 19, DL5, Trap 20) — the entry points in the REAL `app/(signup)/kyc.tsx` under a REAL `<LocaleProvider>`. The
// photos flow itself is stubbed (it has its own legs); what is proved here is the WIRING: the new `kyc.documents_cta` opens the
// flow through an EXPLICIT `documents` branch (an unknown step would silently show `choose`), the flow's alternative opens the
// typed-in step, the typed-in step's "Send photos instead" opens the flow, and the seam that hides the typed-in route hides this
// one too. `kyc.manual_cta` keeps opening the typed-in step (its own test, `kyc-manual-render.test.ts`, is unchanged).

import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { getCatalog } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ kycStatus: vi.fn(), announce: vi.fn() }))

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
// Story 13.9 — this suite is not about a registration someone else started: ⛔ one here (`registration-draft-render.test.ts` runs the real thing).
vi.mock('../../components/registration-draft/useRegistrationDraft', () => ({
  useStepDraft: () => ({ ready: true, draft: null, formKey: 'first' }),
  useDraftGone: () => async () => undefined,
  useDraftPhotosSignal: () => ({ kinds: [], workerName: null, possible: false, gone: false }),
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { kycStatus: mock.kycStatus } }))
vi.mock('expo-router', () => ({ useRouter: () => ({ replace: vi.fn() }), useFocusEffect: () => undefined }))
vi.mock('expo-web-browser', () => ({ openBrowserAsync: vi.fn() }))
vi.mock('react-native', () => ({ AccessibilityInfo: { announceForAccessibility: mock.announce }, Platform: { OS: 'android' }, ScrollView: ({ children }: { children?: unknown }) => children }))
vi.mock('../../components/identity-documents/IdentityDocumentsFlow', async () => {
  const { createElement: h } = await import('react')
  return {
    IdentityDocumentsFlow: (p: { onUseTypedRoute: () => void }) =>
      h('div', { 'data-testid': 'documents-flow' }, h('button', { onClick: p.onUseTypedRoute }, 'stub-alternative')),
  }
})
vi.mock('tamagui', async () => {
  const { createElement: h } = await import('react')
  type P = { children?: ReactNode; accessibilityRole?: string; accessibilityLabel?: string }
  const c = (p: P) => h('div', { role: p.accessibilityRole === 'header' ? 'heading' : p.accessibilityRole === 'alert' ? 'alert' : undefined, 'aria-label': p.accessibilityLabel }, p.children)
  return {
    YStack: c, Paragraph: c, Text: c, H2: c,
    Spinner: () => h('div', { 'data-testid': 'spinner' }),
    Input: (p: { accessibilityLabel?: string; value?: string; onChangeText?: (v: string) => void }) =>
      h('input', { 'aria-label': p.accessibilityLabel, value: p.value ?? '', onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    Button: (p: { children?: ReactNode; onPress?: () => void; disabled?: boolean; accessibilityLabel?: string }) =>
      h('button', { onClick: p.onPress, disabled: p.disabled, 'aria-label': p.accessibilityLabel }, p.children),
  }
})

import KycScreen from '../../app/(signup)/kyc'

const words = getCatalog('en', 'common')!
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
async function open() {
  render(createElement(LocaleProvider, { initialLocale: 'en' }, createElement(KycScreen)))
  await settle()
}

beforeEach(() => {
  mock.kycStatus.mockResolvedValue({ manualFallbackEnabled: true })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Story 3.16 — the KYC step’s entry points (AC 19)', () => {
  it('⭐ the new button opens the photos flow through its OWN branch — ⛔ the `choose` view again (Trap 20)', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: words['kyc.documents_cta'] }))
    await settle()
    await settle()
    expect(screen.getByTestId('documents-flow')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: words['kyc.digilocker_cta'] })).toBeNull()
  })

  it('⭐ the flow’s alternative opens the typed-in step (the name and date fields)', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: words['kyc.documents_cta'] }))
    await settle()
    await settle()
    fireEvent.click(screen.getByRole('button', { name: 'stub-alternative' }))
    await settle()
    expect(screen.getByLabelText(words['kyc.manual_name']!)).toBeInTheDocument()
  })

  it('⭐ the typed-in step offers "Send photos instead", which opens the flow; `kyc.manual_cta` still opens the typed-in step', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: words['kyc.manual_cta'] }))
    expect(screen.getByLabelText(words['kyc.manual_name']!)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: words['kyc.documents_instead'] }))
    await settle()
    await settle()
    expect(screen.getByTestId('documents-flow')).toBeInTheDocument()
  })

  it('⭐ the seam that hides the typed-in route hides the photos button too (F2 — the same seam)', async () => {
    mock.kycStatus.mockResolvedValue({ manualFallbackEnabled: false })
    await open()
    expect(screen.queryByRole('button', { name: words['kyc.documents_cta'] })).toBeNull()
    expect(screen.queryByRole('button', { name: words['kyc.manual_cta'] })).toBeNull()
  })

  it('the KYC step’s heading is a header (AC 16)', async () => {
    await open()
    expect(screen.getByRole('heading')).toHaveTextContent(words['kyc.title']!)
  })
})
