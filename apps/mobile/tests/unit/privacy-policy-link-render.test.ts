// @vitest-environment jsdom
// Story 2.9 (Task 5.6; AC 9 to 11; `2027-01-01-775` DL3, DL4) — the link to the Privacy Policy: its address, its words, that a screen reader
// calls it a link, that a phone which cannot open it breaks nothing; and the sign-in page, the terms step and the claim's consent page
// themselves, EXECUTED: the link is there with its words, and pressing it changes nothing on the page (AC 10) and records nothing (AC 11).
// REAL `t()`, `<LocaleProvider>`, `useClaimT` and address builder. That Android keeps a page while the browser is in front is the
// emulator pass's (Task 7.3), ⛔ this file's.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ComponentType, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  openURL: vi.fn<(url: string) => Promise<unknown>>(),
  memberTerms: vi.fn(),
  memberTermsAccept: vi.fn(),
  requestOtp: vi.fn(),
  consentStatus: vi.fn(),
  recordConsent: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('../../lib/member-api', () => ({
  memberAuth: { memberTerms: mock.memberTerms, memberTermsAccept: mock.memberTermsAccept, requestOtp: mock.requestOtp },
}))
vi.mock('../../lib/claim-api', () => ({ claimApi: { dpdpaConsentStatus: mock.consentStatus, recordDpdpaConsent: mock.recordConsent } }))
vi.mock('../../lib/claim-draft', () => ({ loadClaimDraft: () => ({ claimCaseId: 'c-1' }), saveClaimDraft: vi.fn() }))
vi.mock('../../lib/use-claim-member-name', () => ({ useClaimMemberName: () => 'Made Up' }))
vi.mock('../../lib/app-language', () => ({ chooseLanguage: vi.fn() }))
vi.mock('../../components/claim/CallHelplineCTA', () => ({ CallHelplineCTA: () => null }))
vi.mock('../../components/claim/ClaimProxyFlowShell', () => ({ ClaimProxyFlowShell: (p: { children?: ReactNode }) => p.children }))
// One object for the whole file: a screen's effect may depend on it.
vi.mock('../../lib/session-context', () => {
  const session = { memberId: 'm-1' }
  return { useSession: () => ({ session }) }
})
vi.mock('expo-router', () => {
  const router = { push: mock.push, replace: mock.replace }
  return { useRouter: () => router }
})
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 0, left: 0 }) }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  type Scroll = { children?: ReactNode; onScroll?: (e: unknown) => void; keyboardShouldPersistTaps?: string }
  return {
    Linking: { openURL: mock.openURL },
    ScrollView: (p: Scroll) =>
      createElement(
        'div',
        {
          'data-testid': 'scroll',
          'data-persist-taps': p.keyboardShouldPersistTaps,
          // The member reaches the end of the page.
          onScroll: () => p.onScroll?.({ nativeEvent: { layoutMeasurement: { height: 600 }, contentOffset: { y: 1400 }, contentSize: { height: 2000 } } }),
        },
        p.children,
      ),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = {
    children?: ReactNode
    testID?: string
    onPress?: () => void
    disabled?: boolean
    accessible?: boolean
    role?: string
    accessibilityRole?: string
    accessibilityLabel?: string
    accessibilityState?: { checked?: boolean }
    pt?: number
  }
  const attrs = (p: P) => ({
    'data-pt': p.pt,
    'data-testid': p.testID,
    'data-accessible': String(p.accessible),
    'aria-label': p.accessibilityLabel,
    'aria-checked': p.accessibilityState?.checked === undefined ? undefined : p.accessibilityState.checked,
    onClick: p.onPress,
  })
  const box = (p: P) => createElement('div', { ...attrs(p), role: p.role ?? p.accessibilityRole }, p.children)
  return {
    YStack: box,
    XStack: box,
    Paragraph: box,
    Text: box,
    H2: box,
    Spinner: () => null,
    Input: (p: { value?: string; onChangeText?: (v: string) => void; accessibilityLabel?: string }) =>
      createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    // As tamagui's `Button` does: `role` is 'button' unless the caller says otherwise, and `role` wins over `accessibilityRole`.
    Button: (p: P) => createElement('button', { ...attrs(p), role: p.role ?? 'button', disabled: p.disabled }, p.children),
  }
})

const { PrivacyPolicyLink } = await import('../../components/settings/PrivacyPolicyLink')
const { privacyUrl, termsUrl } = await import('../../lib/public-site')
const LoginScreen = (await import('../../app/(auth)/login')).default
const TcScreen = (await import('../../app/(signup)/tc')).default
const ConsentScreen = (await import('../../app/(claim)/consent')).default

type Lang = 'hi' | 'en'
const TITLE = { en: 'Privacy Policy', hi: 'गोपनीयता नीति' } as const
const LINK = { en: 'Privacy Policy: how we use your information', hi: 'गोपनीयता नीति: हम आपकी जानकारी का उपयोग कैसे करते हैं' } as const
const common = (key: string, locale: Lang) => t(key, undefined, { locale, namespace: 'common' })
const claim = (key: string, locale: Lang) => t(key, undefined, { locale, namespace: 'claim' })
const renderIn = <P extends object>(locale: Lang, component: ComponentType<P>, props?: P) =>
  render(createElement(LocaleProvider, { initialLocale: locale }, createElement(component as ComponentType<object>, props)))
/** The one link of the page, by its words; pressed, it opens the policy in the page's language and nothing else. */
function press(name: string, locale: Lang): void {
  fireEvent.click(screen.getByRole('link', { name }))
  expect(mock.openURL.mock.calls).toEqual([[privacyUrl(locale)]])
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset()
  mock.openURL.mockResolvedValue(true)
  mock.memberTerms.mockResolvedValue({ tcVersionId: 'tc-1', effectiveFrom: '2026-01-01T00:00:00.000Z', html: '<p>Made-up terms.</p>', locale: 'hi' })
  mock.consentStatus.mockResolvedValue({ granted: [] })
})
afterEach(() => cleanup())

describe('privacyUrl', () => {
  it.each(['hi', 'en'] as const)('[%s] the public policy page, in the language, on the same site as the terms', (locale) => {
    const url = new URL(privacyUrl(locale))
    expect(url.pathname).toBe('/privacy')
    expect([...url.searchParams]).toEqual([['lang', locale]])
    expect(url.origin).toBe(new URL(termsUrl(locale)).origin)
  })
})

describe('PrivacyPolicyLink', () => {
  it.each([
    ['title', 'hi', TITLE.hi],
    ['title', 'en', TITLE.en],
    ['link', 'hi', LINK.hi],
    ['link', 'en', LINK.en],
  ] as const)('words="%s" [%s]: a link with those words that opens the policy in the language', (words, locale, text) => {
    renderIn(locale, PrivacyPolicyLink, { words })
    const link = screen.getByRole('link', { name: text })
    expect(link).toHaveTextContent(text)
    expect(link).toHaveAttribute('data-accessible', 'true')
    expect(mock.openURL).not.toHaveBeenCalled()
    press(text, locale)
  })

  it('a phone that cannot open it: the promise is handled, the link stays and can be pressed again', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    try {
      mock.openURL.mockRejectedValueOnce(new Error('no browser'))
      renderIn('en', PrivacyPolicyLink, { words: 'title' as const })
      fireEvent.click(screen.getByRole('link'))
      await act(() => new Promise((r) => setTimeout(r, 10))) // `unhandledRejection` fires after the microtasks, in a later turn
      expect(unhandled).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('link'))
      expect(mock.openURL).toHaveBeenCalledTimes(2)
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })
})

describe('Home', () => {
  it('has it once, directly after the terms entry, with the short words', () => {
    const home = readFileSync(join(__dirname, '../../app/(tabs)/index.tsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    expect(home).toMatch(/<TermsEntry \/>\s*<YStack [^>]*>\s*<PrivacyPolicyLink words="title" \/>\s*<\/YStack>/)
    expect(home.match(/<PrivacyPolicyLink /g)).toHaveLength(1)
  })
})

describe.each(['hi', 'en'] as const)('the three pages [%s]', (locale) => {
  it('sign-in: under the language switch; the number typed stays, no code is asked for', () => {
    renderIn(locale, LoginScreen)
    const number = screen.getByLabelText(common('auth.mobile_prompt', locale))
    fireEvent.change(number, { target: { value: '98765 43210' } })
    const order = screen.getByTestId('login-language-switch').compareDocumentPosition(screen.getByRole('link'))
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Code review: the page scrolls, so a large font cannot push the heading under the status bar; one tap still presses a button.
    // The status bar's room is round the scroll, ⛔ inside it, so nothing slides under the bar.
    const scroll = screen.getByTestId('scroll')
    expect(scroll.parentElement).toHaveAttribute('data-pt', '24')
    expect(scroll.firstElementChild).not.toHaveAttribute('data-pt') // once, ⛔ a second gap inside
    const heading = screen.getByText(common('auth.mobile_prompt', locale))
    for (const part of [heading, number, screen.getByRole('link'), screen.getByText(common('auth.send_otp', locale))]) expect(scroll).toContainElement(part)
    expect(scroll).toHaveAttribute('data-persist-taps', 'handled')
    press(TITLE[locale], locale)
    expect(number).toHaveValue('98765 43210')
    expect(mock.requestOtp).not.toHaveBeenCalled()
    expect(mock.push).not.toHaveBeenCalled()
  })

  it('the terms step: directly above the tick-box; "read to the end" and the tick stay, nothing is accepted', async () => {
    renderIn(locale, TcScreen)
    const box = await screen.findByLabelText(common('tc.accept_cta', locale))
    const next = screen.getByLabelText(common('tc.continue', locale))
    expect(screen.getByRole('link').nextElementSibling).toBe(box)
    expect(box).toBeDisabled()
    fireEvent.scroll(screen.getByTestId('scroll'))
    fireEvent.click(box)
    expect(box).toHaveAttribute('aria-checked', 'true')
    press(LINK[locale], locale)
    await act(async () => undefined)
    expect(box).toBeEnabled()
    expect(box).toHaveAttribute('aria-checked', 'true')
    expect(next).toBeEnabled()
    expect(mock.memberTerms).toHaveBeenCalledTimes(1)
    expect(mock.memberTermsAccept).not.toHaveBeenCalled()
  })

  it('the terms step: pressing the link alone neither opens nor ticks the box', async () => {
    renderIn(locale, TcScreen)
    const box = await screen.findByLabelText(common('tc.accept_cta', locale))
    press(LINK[locale], locale)
    expect(box).toBeDisabled()
    expect(box).toHaveAttribute('aria-checked', 'false')
  })

  it('the claim’s consent page: under its ONE box, in words the claim file does not hold; the box stays, nothing is recorded', async () => {
    renderIn(locale, ConsentScreen)
    await waitFor(() => expect(mock.consentStatus).toHaveBeenCalledTimes(1))
    await act(async () => undefined)
    const box = screen.getByRole('checkbox')
    expect(box).toHaveAttribute('aria-label', claim('dpdpa.processing', locale))
    expect(box.nextElementSibling).toBe(screen.getByRole('link'))
    // `-780`: the box, the link and "Continue" scroll together, so a large font cannot push "Continue" under the shell's footer.
    const scroll = screen.getByTestId('scroll')
    for (const part of [box, screen.getByRole('link'), screen.getByText(claim('dpdpa.continue', locale))]) expect(scroll).toContainElement(part)
    press(LINK[locale], locale)
    expect(box).toHaveAttribute('aria-checked', 'false') // the link is ⛔ an agreement
    fireEvent.click(box)
    fireEvent.click(screen.getByRole('link'))
    await act(async () => undefined)
    expect(box).toHaveAttribute('aria-checked', 'true')
    expect(mock.consentStatus).toHaveBeenCalledTimes(1)
    expect(mock.recordConsent).not.toHaveBeenCalled()
  })
})
