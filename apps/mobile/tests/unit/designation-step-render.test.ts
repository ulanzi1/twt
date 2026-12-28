// @vitest-environment jsdom
// Story 3.20 (Task 4; AC4) — the designation step (`app/(signup)/designation.tsx`) and its shared form
// (`components/designation/DesignationForm.tsx`) EXECUTED with React DOM and mocked native primitives. The `t` is locale-DISTINCT
// (a fresh function each render) so a leg that reads words proves WHICH key in WHICH namespace; the tamagui mock carries the a11y
// props the legs assert (`accessibilityRole`, `accessibilityState.disabled`). A real-`t()` leg resolves every key the form uses in
// BOTH locales ([[feedback_stub_must_call_not_transcribe]]). Native layout and a real screen reader still need a device.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'

import { sentAs } from './announce-text'

const mock = vi.hoisted(() => ({
  os: 'ios' as 'ios' | 'android',
  locale: 'en',
  announce: vi.fn(),
  get: vi.fn(),
  update: vi.fn(),
  replace: vi.fn(),
  keys: 0,
}))

// Story 13.9 — this suite is not about a registration someone else started: ⛔ one here (`registration-draft-render.test.ts` runs the real thing).
vi.mock('../../components/registration-draft/useRegistrationDraft', () => ({
  useStepDraft: () => ({ ready: true, draft: null, formKey: 'first' }),
  useDraftGone: () => async () => undefined,
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { lifeEventsDesignation: mock.get, lifeEventsUpdateDesignation: mock.update } }))
vi.mock('../../lib/idempotency-key', () => ({ newIdempotencyKey: () => `key-${++mock.keys}` }))
vi.mock('expo-router', () => ({ useRouter: () => ({ replace: mock.replace, back: vi.fn() }) }))
// `<locale>|<namespace>:<key>` — locale- and namespace-DISTINCT; a NEW function per call, as the real hook is.
vi.mock('../../lib/designation-i18n', () => ({
  useDesignationT: () => (key: string, _p?: unknown, opts?: { namespace: string }) => `${mock.locale}|${opts?.namespace ?? 'designation'}:${key}`,
}))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
    Platform: {
      get OS() {
        return mock.os
      },
    },
    AccessibilityInfo: { announceForAccessibility: mock.announce },
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = {
    children?: React.ReactNode
    accessibilityRole?: string
    accessibilityLabel?: string
    accessibilityState?: { disabled?: boolean }
    testID?: string
    onPress?: () => void
    disabled?: boolean
  }
  const container = (p: P) =>
    createElement('div', { role: p.accessibilityRole === 'alert' || p.accessibilityRole === 'header' ? p.accessibilityRole : undefined, 'data-testid': p.testID }, p.children)
  return {
    H2: container,
    Paragraph: container,
    Text: container,
    YStack: container,
    Spinner: () => createElement('span', null, 'spinner'),
    // `submitBehavior` + `onSubmitEditing` are carried as RN's single-line input behaves: Enter submits, and it BLURS unless 'submit'.
    Input: ({ value, onChangeText, accessibilityLabel, testID, maxLength, disabled, submitBehavior, onSubmitEditing, onBlur }: { onBlur?: () => void; value?: string; onChangeText?: (v: string) => void; accessibilityLabel?: string; testID?: string; maxLength?: number; disabled?: boolean; submitBehavior?: string; onSubmitEditing?: () => void }) =>
      createElement('input', {
        value,
        'aria-label': accessibilityLabel,
        'data-testid': testID,
        'data-maxlength': maxLength,
        disabled,
        onBlur,
        onChange: (e: { target: { value: string } }) => onChangeText?.(e.target.value),
        onKeyDown: (e: { key: string; currentTarget: HTMLInputElement }) => {
          if (e.key !== 'Enter') return
          onSubmitEditing?.()
          if (submitBehavior !== 'submit') e.currentTarget.blur()
        },
      }),
    Button: (p: P) =>
      createElement(
        'button',
        { onClick: p.onPress, disabled: p.disabled, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel, 'aria-disabled': p.accessibilityState?.disabled, 'data-testid': p.testID },
        p.children,
      ),
  }
})

import { WIZARD_STEPS } from '../../lib/wizard-steps'
import SignupDesignationScreen from '../../app/(signup)/designation'

const ZWJ = String.fromCharCode(0x200d)
const flush = async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })
}
const field = () => screen.getByTestId('designation-field') as HTMLInputElement
const button = () => screen.getByTestId('designation-continue') as HTMLButtonElement
const type = (v: string) => fireEvent.change(field(), { target: { value: v } })

beforeEach(() => {
  mock.locale = 'en'
  mock.os = 'ios'
  mock.keys = 0
  mock.announce.mockReset()
  mock.get.mockReset().mockResolvedValue({ designation: null })
  mock.update.mockReset().mockImplementation(async (input: { designation: string }) => ({ designation: input.designation.trim() }))
  mock.replace.mockReset()
})
afterEach(() => cleanup())

describe('the step sits in the wizard', () => {
  it('right after workplace, before nominees — "Step N of M" counts it (5 of 9)', () => {
    expect(WIZARD_STEPS.indexOf('designation')).toBe(WIZARD_STEPS.indexOf('workplace') + 1)
    expect(WIZARD_STEPS.indexOf('nominees')).toBe(WIZARD_STEPS.indexOf('designation') + 1)
    expect([WIZARD_STEPS.indexOf('designation') + 1, WIZARD_STEPS.length]).toEqual([5, 9])
  })
})

describe('the designation step (render)', () => {
  it('shows the ruled words — title, question, retired hint, the purpose line ONLY (Q4 B), the label — in the designation namespace', async () => {
    render(createElement(SignupDesignationScreen))
    await flush()
    expect(screen.getByRole('header')).toHaveTextContent('en|designation:title')
    for (const k of ['body', 'retired_hint', 'field_label']) expect(screen.getAllByText(`en|designation:${k}`).length).toBeGreaterThan(0)
    expect(screen.getByTestId('designation-purpose')).toHaveTextContent('en|designation:purpose')
    expect(button()).toHaveTextContent('en|designation:continue')
    // ⛔ maxLength (a refusal, never a cut); the field is never disabled (focus kept — 3.15a)
    expect(field().getAttribute('data-maxlength')).toBeNull()
    expect(field()).not.toBeDisabled()
  })

  it('Continue is DISABLED until the value passes the rule (empty, one letter, a phone number, a URL); enabled by a valid value', async () => {
    render(createElement(SignupDesignationScreen))
    await flush()
    expect(button()).toBeDisabled()
    expect(button()).toHaveAttribute('aria-disabled', 'true')
    for (const bad of ['', 'क', 'Teacher 98765 43210', 'www.x.in', `${ZWJ}${ZWJ}`]) {
      type(bad)
      expect(button(), JSON.stringify(bad)).toBeDisabled()
    }
    type('सहायक अध्यापक')
    expect(button()).toBeEnabled()
    expect(button()).toHaveAttribute('aria-disabled', 'false')
  })

  it('saved ⇒ the request carries the typed text and a key; the step goes on to nominees (router.replace)', async () => {
    render(createElement(SignupDesignationScreen))
    await flush()
    type(`प्रज्${ZWJ}ञा प्रधानाध्यापक`)
    fireEvent.click(button())
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(signup)/nominees'))
    expect(mock.update).toHaveBeenCalledWith({ designation: `प्रज्${ZWJ}ञा प्रधानाध्यापक` }, { idempotencyKey: 'key-1' })
  })

  it('prefills a returning person’s value from GET — ⛔ over what they already typed', async () => {
    mock.get.mockResolvedValue({ designation: 'Head Teacher' })
    render(createElement(SignupDesignationScreen))
    await waitFor(() => expect(field().value).toBe('Head Teacher'))
    cleanup()
    let resolve!: (v: { designation: string }) => void
    mock.get.mockReturnValue(new Promise((r) => (resolve = r)))
    render(createElement(SignupDesignationScreen))
    type('Clerk')
    await act(async () => resolve({ designation: 'Head Teacher' }))
    expect(field().value).toBe('Clerk')
  })

  it.each([
    ['422 designation_invalid', new ApiError(422, 'life_events.designation_invalid', 'x'), 'en|designation:error_invalid'],
    ['409 death_reported', new ApiError(409, 'life_events.death_reported', 'x'), 'en|common:lifeEvents.error_death_reported'],
    ['409 member_terminal', new ApiError(409, 'life_events.member_terminal', 'x'), 'en|designation:save_failed'],
    ['500', new ApiError(500, 'internal', 'x'), 'en|designation:save_failed'],
    ['no network', new TypeError('Network request failed'), 'en|designation:save_failed'],
  ])('a failed save (%s) shows its words, spoken ONCE, and stays on the step', async (_n, err, words) => {
    mock.update.mockRejectedValue(err)
    render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(words))
    await flush()
    expect(sentAs(mock.announce.mock.calls, words)).toHaveLength(1)
    expect(mock.replace).not.toHaveBeenCalled()
    expect(field()).not.toBeDisabled()
  })

  it('CR1-P2 — an edit while the save runs: the first answer does ⛔ move on nor drop the newer text; the next Continue saves IT', async () => {
    let resolve!: (v: { designation: string }) => void
    mock.update.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.click(button())
    type('Head Teacher')
    await act(async () => resolve({ designation: 'Clerk' }))
    expect(mock.replace).not.toHaveBeenCalled()
    expect(field().value).toBe('Head Teacher')
    expect(button()).toBeEnabled()
    fireEvent.click(button())
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith('/(signup)/nominees'))
    expect(mock.update.mock.calls.map((c) => c[0])).toEqual([{ designation: 'Clerk' }, { designation: 'Head Teacher' }])
  })

  it('CR1-P2 — an edit while the save runs: the first save’s FAILURE says nothing about the newer text', async () => {
    let reject!: (e: unknown) => void
    mock.update.mockReturnValueOnce(new Promise((_r, j) => (reject = j)))
    render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.click(button())
    type('Head Teacher')
    await act(async () => reject(new ApiError(422, 'life_events.designation_invalid', 'x')))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalled()
    expect(button()).toBeEnabled()
  })

  it.each([
    ['success', (s: { resolve: (v: unknown) => void }) => s.resolve({ designation: 'Clerk' })],
    ['failure', (s: { reject: (e: unknown) => void }) => s.reject(new TypeError('Network request failed'))],
  ])('CR1-P3 — left the step while the save runs: its %s neither navigates nor speaks', async (_n, settle) => {
    const s = {} as { resolve: (v: unknown) => void; reject: (e: unknown) => void }
    mock.update.mockReturnValueOnce(new Promise((resolve, reject) => Object.assign(s, { resolve, reject })))
    const view = render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.click(button())
    expect(mock.update).toHaveBeenCalledTimes(1)
    view.unmount()
    await act(async () => settle(s))
    await flush()
    expect(mock.replace).not.toHaveBeenCalled()
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it.each([
    ['refused by the app', 'क', 0, 'error_short'],
    ['refused by the server', 'Clerk', 1, 'error_invalid'],
  ])('CR1-P5 — submitted from the keyboard and %s: the line is spoken and focus STAYS on the field', async (_n, text, calls, key) => {
    mock.update.mockRejectedValue(new ApiError(422, 'life_events.designation_invalid', 'x'))
    render(createElement(SignupDesignationScreen))
    await flush()
    type(text)
    field().focus()
    fireEvent.keyDown(field(), { key: 'Enter' })
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(`en|designation:${key}`))
    expect(mock.update).toHaveBeenCalledTimes(calls)
    expect(field()).toHaveFocus()
  })

  it.each([
    ['', 'error_empty'],
    ['क', 'error_short'],
    ['क'.repeat(81), 'error_long'],
    ['Clerk 9876543210', 'error_number'],
    ['www.example.in', 'error_contact'],
    ['1234', 'error_invalid'],
  ])('`2026-12-25-636` — leaving the field with %j says why (%s), once; ⛔ while typing', async (text, key) => {
    render(createElement(SignupDesignationScreen))
    await flush()
    type('x')
    type(text)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.blur(field())
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(`en|designation:${key}`))
    expect(sentAs(mock.announce.mock.calls, `en|designation:${key}`)).toHaveLength(1)
    expect(mock.update).not.toHaveBeenCalled()
  })

  it('`2026-12-25-636` — done, then leaving the field: the line is spoken ONCE', async () => {
    render(createElement(SignupDesignationScreen))
    await flush()
    type('क')
    fireEvent.keyDown(field(), { key: 'Enter' })
    fireEvent.blur(field())
    await flush()
    expect(sentAs(mock.announce.mock.calls, 'en|designation:error_short')).toHaveLength(1)
  })

  it('`2026-12-25-636` — a line raised over the empty field goes when the stored value arrives', async () => {
    let resolve!: (v: { designation: string }) => void
    mock.get.mockReturnValue(new Promise((r) => (resolve = r)))
    render(createElement(SignupDesignationScreen))
    fireEvent.blur(field())
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    await act(async () => resolve({ designation: 'Head Teacher' }))
    expect(field().value).toBe('Head Teacher')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each([
    ['leaving the field', () => fireEvent.blur(field())],
    ['the done key', () => fireEvent.keyDown(field(), { key: 'Enter' })],
  ])('`2026-12-25-636` — an edit made while a save runs is told why on %s', async (_n, act_) => {
    mock.update.mockReturnValueOnce(new Promise(() => {}))
    render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.click(button())
    type('क')
    act_()
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('en|designation:error_short'))
  })

  it('`2026-12-25-636` — leaving the field with an accepted value says nothing', async () => {
    render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.blur(field())
    await flush()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it('a retry of the SAME text reuses its key (the server replays); an edit mints a new one', async () => {
    mock.update.mockRejectedValueOnce(new TypeError('Network request failed'))
    render(createElement(SignupDesignationScreen))
    await flush()
    type('Clerk')
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    mock.update.mockRejectedValueOnce(new TypeError('Network request failed'))
    fireEvent.click(button())
    await waitFor(() => expect(mock.update).toHaveBeenCalledTimes(2))
    type('Head Clerk')
    fireEvent.click(button())
    await waitFor(() => expect(mock.update).toHaveBeenCalledTimes(3))
    expect(mock.update.mock.calls.map((c) => c[1])).toEqual([{ idempotencyKey: 'key-1' }, { idempotencyKey: 'key-1' }, { idempotencyKey: 'key-2' }])
  })

  it('a locale switch changes the words (the t is locale-distinct — a leg that reads words proves the key)', async () => {
    mock.locale = 'hi'
    render(createElement(SignupDesignationScreen))
    await flush()
    expect(screen.getByRole('header')).toHaveTextContent('hi|designation:title')
  })
})

describe('the real t() — every key the form uses resolves in BOTH locales (⛔ a transcription)', () => {
  const KEYS = ['title', 'body', 'retired_hint', 'purpose', 'field_label', 'continue', 'error_empty', 'error_invalid', 'error_short', 'error_long', 'error_number', 'error_contact', 'save_failed', 'life_events.row', 'life_events.desc', 'life_events.saved']
  it.each(['en', 'hi'] as const)('%s', (locale) => {
    for (const k of KEYS) {
      const s = realT(k, undefined, { locale, namespace: 'designation' })
      expect(s, k).not.toBe(k)
      expect(s.length, k).toBeGreaterThan(1)
    }
    expect(realT('lifeEvents.error_death_reported', undefined, { locale, namespace: 'common' })).not.toBe('lifeEvents.error_death_reported')
  })

  it('Q4 B — the purpose line names ⛔ the In Memoriam page (en / hi)', () => {
    expect(realT('purpose', undefined, { locale: 'en', namespace: 'designation' })).toBe('The Trust uses this to confirm who you are.')
    expect(realT('purpose', undefined, { locale: 'hi', namespace: 'designation' })).toBe('ट्रस्ट इससे आपकी पहचान की पुष्टि करता है।')
    for (const locale of ['en', 'hi'] as const) {
      expect(realT('purpose', undefined, { locale, namespace: 'designation' })).not.toMatch(/memoriam|श्रद्धांजलि|स्मृति|मृत्यु|death/i)
    }
  })

  it('`continue` is the workplace step’s own value (each step owns its key)', () => {
    for (const locale of ['en', 'hi'] as const) {
      expect(realT('continue', undefined, { locale, namespace: 'designation' })).toBe(realT('continue', undefined, { locale, namespace: 'workplace' }))
    }
  })
})
