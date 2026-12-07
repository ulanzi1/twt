// @vitest-environment jsdom
// Story 13.3a (Task 5.4; AC12; `2026-12-07-561` (2)) — every member's "Sign out" entry on Home: placed directly above withdrawal (which
// stays last); it ASKS FIRST with BigDev's approved line; Yes ⇒ the member's existing `signOut()`; a throw keeps the member here with a
// line; No closes the question. EXECUTED with the REAL `t()` inside a REAL `<LocaleProvider>`. Code review 2026-12-07: the busy "Yes"
// button keeps its accessible name while its text is a spinner. Round 2 (decision B2): the entry has NO timeout of its own — the bound is
// inside the member `signOut()` around the server logout (`member-sign-out-bounded.test.ts`), so the entry never claims a failure for a
// sign-out that is still running.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ signOut: vi.fn(async () => undefined), announce: vi.fn() }))

vi.mock('../../lib/session-context', () => ({ useSession: () => ({ signOut: mock.signOut }) }))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; disabled?: boolean; accessibilityLabel?: string }
  const container = (p: P) => createElement('div', { 'data-testid': p.testID }, p.children)
  return {
    YStack: container,
    XStack: container,
    Paragraph: container,
    Text: container,
    Spinner: () => createElement('div', { 'data-testid': 'spinner' }),
    Button: (p: P) => createElement('button', { 'data-testid': p.testID, onClick: p.onPress, disabled: p.disabled, 'aria-label': p.accessibilityLabel }, p.children),
  }
})

const { SignOutEntry } = await import('../../components/settings/SignOutEntry')

const c = (key: string, locale: 'hi' | 'en') => t(key, undefined, { locale, namespace: 'common' })
const settle = () => act(() => new Promise((r) => setTimeout(r, 10)))
const renderIn = (locale: 'hi' | 'en' = 'hi') => render(createElement(LocaleProvider, { initialLocale: locale }, createElement(SignOutEntry)))

beforeEach(() => {
  mock.signOut.mockReset()
  mock.signOut.mockResolvedValue(undefined)
  mock.announce.mockClear()
})
afterEach(() => cleanup())

describe('SignOutEntry (Story 13.3a)', () => {
  it('Home places it directly between the data-export entry and the withdrawal entry (withdrawal stays last)', () => {
    const home = readFileSync(join(__dirname, '../../app/(tabs)/index.tsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    expect(home).toMatch(/<DataExportEntry \/>\s*<SignOutEntry \/>\s*<WithdrawalEntry \/>\s*<\/YStack>/)
    const entry = readFileSync(join(__dirname, '../../components/settings/SignOutEntry.tsx'), 'utf8')
    // Round 2 (decision B2): a plain `await signOut()` — ⛔ a timeout of the entry's own (it would show "failed" for a sign-out whose
    // destructive steps had already run and which could still finish; the bound lives inside `signOut()`).
    const code = entry.replace(/^\s*\/\/.*$/gm, '') // the header explains the removed timeout BY NAME — read the code, ⛔ the comments
    expect(code).toContain('await signOut()')
    expect(code).not.toMatch(/withTimeout|CALL_TIMEOUT_MS/)
  })

  it.each(['hi', 'en'] as const)('[%s] asks first with the approved line; No closes the question; ⛔ sign-out', (locale) => {
    renderIn(locale)
    expect(screen.queryByTestId('sign-out-confirm')).toBeNull()
    fireEvent.click(screen.getByTestId('sign-out-entry'))
    expect(screen.getByTestId('sign-out-confirm')).toHaveTextContent(c('settings.sign_out.confirm', locale))
    expect(mock.announce).toHaveBeenCalledWith(c('settings.sign_out.confirm', locale))
    fireEvent.click(screen.getByTestId('sign-out-no'))
    expect(screen.queryByTestId('sign-out-confirm')).toBeNull()
    expect(mock.signOut).not.toHaveBeenCalled()
  })

  it('the approved English words, verbatim', () => {
    expect(c('settings.sign_out.confirm', 'en')).toBe('Sign out? Anything you have not sent on this phone will be lost.')
    expect(c('settings.sign_out.entry', 'en')).toBe('Sign out')
    expect(c('settings.sign_out.yes', 'en')).toBe('Yes, sign out')
    expect(c('settings.sign_out.no', 'en')).toBe('No')
  })

  it('Yes ⇒ the member’s existing signOut()', async () => {
    renderIn()
    fireEvent.click(screen.getByTestId('sign-out-entry'))
    fireEvent.click(screen.getByTestId('sign-out-yes'))
    await settle()
    expect(mock.signOut).toHaveBeenCalledTimes(1)
  })

  it('while busy the "Yes" button keeps its ACCESSIBLE NAME (its text is a bare spinner)', async () => {
    mock.signOut.mockReturnValueOnce(new Promise(() => undefined))
    renderIn('en')
    fireEvent.click(screen.getByTestId('sign-out-entry'))
    fireEvent.click(screen.getByTestId('sign-out-yes'))
    expect(screen.getByTestId('spinner')).toBeInTheDocument()
    expect(screen.getByTestId('sign-out-yes')).toHaveAttribute('aria-label', c('settings.sign_out.yes', 'en'))
    expect(screen.getByTestId('sign-out-yes')).toBeDisabled()
  })

  it('a sign-out that is STILL RUNNING is never reported as failed by the entry itself (the bound is inside signOut())', async () => {
    vi.useFakeTimers()
    try {
      mock.signOut.mockReturnValueOnce(new Promise(() => undefined))
      renderIn()
      fireEvent.click(screen.getByTestId('sign-out-entry'))
      fireEvent.click(screen.getByTestId('sign-out-yes'))
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120_000)
      })
      // Two minutes on: still busy, ⛔ a "failed" line (the member is still signed in until `signOut()` itself says otherwise).
      expect(screen.queryByTestId('sign-out-failed')).toBeNull()
      expect(screen.getByTestId('sign-out-yes')).toBeDisabled()
      expect(mock.announce).not.toHaveBeenCalledWith(c('lifeEvents.error_generic', 'hi'))
    } finally {
      vi.useRealTimers()
    }
  })

  it('a throw ⇒ stays here and says so', async () => {
    mock.signOut.mockRejectedValueOnce(new Error('secure store'))
    renderIn()
    fireEvent.click(screen.getByTestId('sign-out-entry'))
    fireEvent.click(screen.getByTestId('sign-out-yes'))
    await settle()
    expect(screen.getByTestId('sign-out-failed')).toHaveTextContent(c('lifeEvents.error_generic', 'hi'))
    expect(screen.getByTestId('sign-out-confirm')).toBeInTheDocument()
  })
})
