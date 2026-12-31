// @vitest-environment jsdom
// Story 2.8 (Task 4; AC 9; `2026-12-31-755` DL6) — the way back to the terms after joining: the "Terms & Conditions" entry on Home,
// directly under the language entry; a LINK to the public terms page in the app's language; a phone that cannot open it breaks nothing.
// EXECUTED with the REAL `t()` inside a REAL `<LocaleProvider>` and the REAL address builder.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ openURL: vi.fn<(url: string) => Promise<unknown>>() }))

vi.mock('react-native', () => ({ Linking: { openURL: mock.openURL } }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; accessibilityLabel?: string; accessible?: boolean; role?: string }
  return {
    YStack: (p: P) => createElement('div', null, p.children),
    // As tamagui's `Button` does: `role` is 'button' unless the caller says otherwise, and `role` wins over `accessibilityRole`.
    Button: (p: P) =>
      createElement(
        'button',
        { 'data-testid': p.testID, 'data-accessible': String(p.accessible), onClick: p.onPress, role: p.role ?? 'button', 'aria-label': p.accessibilityLabel },
        p.children,
      ),
  }
})

const { TermsEntry } = await import('../../components/settings/TermsEntry')
const { publicSiteHomeUrl, termsUrl } = await import('../../lib/public-site')

const LABEL = { en: 'Terms & Conditions', hi: 'नियम एवं शर्तें' } as const
const renderIn = (locale: 'hi' | 'en') => render(createElement(LocaleProvider, { initialLocale: locale }, createElement(TermsEntry)))

beforeEach(() => {
  mock.openURL.mockReset()
  mock.openURL.mockResolvedValue(true)
})
afterEach(() => cleanup())

describe('termsUrl', () => {
  it.each(['hi', 'en'] as const)('[%s] the public terms page, in the language', (locale) => {
    const url = new URL(termsUrl(locale))
    expect(url.pathname).toBe('/terms')
    expect([...url.searchParams]).toEqual([['lang', locale]])
    expect(url.origin).toBe(new URL(publicSiteHomeUrl(locale)).origin)
  })
})

describe('TermsEntry', () => {
  it('Home places it directly under the language entry', () => {
    const home = readFileSync(join(__dirname, '../../app/(tabs)/index.tsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    expect(home).toMatch(/<LanguageSettingsEntry \/>\s*<TermsEntry \/>/)
    expect(home.match(/<TermsEntry \/>/g)).toHaveLength(1)
  })

  it.each(['hi', 'en'] as const)('[%s] a link, named in the language, that opens the terms page in it', (locale) => {
    renderIn(locale)
    const link = screen.getByRole('link', { name: LABEL[locale] })
    expect(link).toHaveTextContent(LABEL[locale])
    expect(link).toHaveAttribute('data-accessible', 'true')
    expect(mock.openURL).not.toHaveBeenCalled()
    fireEvent.click(link)
    expect(mock.openURL.mock.calls).toEqual([[termsUrl(locale)]])
  })

  it('a phone that cannot open it: the promise is handled, the entry stays and can be pressed again', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    try {
      mock.openURL.mockRejectedValueOnce(new Error('no browser'))
      renderIn('en')
      fireEvent.click(screen.getByTestId('terms-entry'))
      await act(() => new Promise((r) => setTimeout(r, 10))) // `unhandledRejection` fires after the microtasks, in a later turn
      expect(unhandled).not.toHaveBeenCalled()
      fireEvent.click(screen.getByTestId('terms-entry'))
      expect(mock.openURL).toHaveBeenCalledTimes(2)
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })
})
