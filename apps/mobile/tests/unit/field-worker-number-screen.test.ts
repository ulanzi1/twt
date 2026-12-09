// @vitest-environment jsdom
// Story 13.3d (Task 7.3; AC10, AC11) — the joining-refusal screen EXECUTED in React DOM inside a REAL `<LocaleProvider>` with the REAL `t()`
// (⛔ a stubbed one — [[feedback_stub_must_call_not_transcribe]]): the Panel's RATIFIED joining line (`2026-12-07-559`) in a header-role
// element, in both languages; ONE button back to the login (two-line safe); nothing stored, no session. The scaffold is
// `field-worker-screens-render.test.ts`'s (tamagui / expo-router mocked to DOM). The words themselves are pinned in
// `packages/i18n/tests/catalog-registration.test.ts` (the English literal, the Hindi by code points, the back-key equality).
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))

vi.mock('expo-router', () => ({ useRouter: () => ({ replace: mock.replace, push: mock.push }) }))
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; accessibilityRole?: string; accessibilityLabel?: string; height?: unknown; minH?: unknown; py?: unknown; noTextWrap?: boolean }
  const attrs = (p: P) => ({ 'data-testid': p.testID, onClick: p.onPress, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const container = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: container,
    Paragraph: container,
    Text: container,
    // The D1 recipe's props surface as data attributes, so the two-line-safe shape is asserted on the rendered button.
    Button: (p: P) =>
      createElement(
        'button',
        { ...attrs(p), role: undefined, 'data-height': String(p.height), 'data-minh': String(p.minH), 'data-py': String(p.py), 'data-notextwrap': String(p.noTextWrap) },
        p.children,
      ),
  }
})

const { default: FieldWorkerNumberScreen } = await import('../../app/(auth)/field-worker-number')

const common = (key: string, locale: 'hi' | 'en') => t(key, undefined, { locale })

function renderIn(node: ReactNode, locale: 'hi' | 'en') {
  return render(createElement(LocaleProvider, { initialLocale: locale }, node))
}

beforeEach(() => {
  mock.replace.mockClear()
  mock.push.mockClear()
})
afterEach(() => cleanup())

describe('the joining-refusal screen (Story 13.3d)', () => {
  it.each(['hi', 'en'] as const)('[%s] shows ONLY the ratified joining line, as a header, and one button back to the login', (locale) => {
    renderIn(createElement(FieldWorkerNumberScreen), locale)
    const line = screen.getByTestId('field-worker-number-line')
    expect(line).toHaveTextContent(common('auth.field_worker_number_line', locale))
    expect(line).toHaveAttribute('role', 'header')
    const back = screen.getByTestId('field-worker-number-back')
    expect(back).toHaveTextContent(common('auth.field_worker_number_back', locale))
    expect(back).toHaveAttribute('aria-label', common('auth.field_worker_number_back', locale))
    expect(screen.getAllByRole('button')).toHaveLength(1)
    fireEvent.click(back)
    expect(mock.replace).toHaveBeenCalledWith('/(auth)/login')
    expect(mock.push).not.toHaveBeenCalled()
  })

  it('the real t() resolves the keys (⛔ the key echoed back) — the English line is the Panel’s, character for character', () => {
    renderIn(createElement(FieldWorkerNumberScreen), 'en')
    expect(screen.getByTestId('field-worker-number-line').textContent).toBe(
      'This number belongs to a field worker. To join as a member, please use a different mobile number.',
    )
    expect(screen.getByTestId('field-worker-number-back').textContent).toBe('Back to sign in')
  })

  it('the button is the two-line-safe recipe (13.3a D1): height auto, a minimum height, vertical padding, its own Text', () => {
    renderIn(createElement(FieldWorkerNumberScreen), 'hi')
    const back = screen.getByTestId('field-worker-number-back')
    expect(back).toHaveAttribute('data-height', 'auto')
    expect(back.getAttribute('data-minh')).toMatch(/^\d+$/)
    expect(back).toHaveAttribute('data-py', '$2')
    expect(back).toHaveAttribute('data-notextwrap', 'true')
  })
})
