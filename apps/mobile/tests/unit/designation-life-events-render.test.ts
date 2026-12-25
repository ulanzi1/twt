// @vitest-environment jsdom
// Story 3.20 (Task 6; AC6) — Life Events → My designation (`app/(life-events)/designation.tsx`) and its card on the panel
// (`app/(life-events)/index.tsx`), EXECUTED with React DOM and mocked native primitives. The `t` is locale- and namespace-DISTINCT so a
// leg that reads words proves WHICH key in WHICH namespace. Native layout and a real screen reader still need a device.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'

const mock = vi.hoisted(() => ({
  announce: vi.fn(),
  get: vi.fn(),
  update: vi.fn(),
  push: vi.fn(),
  screenOptions: [] as { title?: string }[],
  keys: 0,
}))

vi.mock('../../lib/member-api', () => ({ memberAuth: { lifeEventsDesignation: mock.get, lifeEventsUpdateDesignation: mock.update } }))
vi.mock('../../lib/idempotency-key', () => ({ newIdempotencyKey: () => `key-${++mock.keys}` }))
vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../components/peer-request/announce', async () => {
  const { createElement, useEffect } = await import('react')
  return {
    AnnouncedText: ({ text, testID }: { text: string; testID?: string }) => {
      useEffect(() => {
        mock.announce(text)
      }, [text])
      return createElement('p', { 'data-testid': testID }, text)
    },
  }
})
vi.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: { title?: string } }) => {
      mock.screenOptions.push(options)
      return null
    },
  },
  useRouter: () => ({ push: mock.push, replace: vi.fn(), back: vi.fn() }),
}))
vi.mock('../../lib/designation-i18n', () => ({
  useDesignationT: () => (key: string, _p?: unknown, opts?: { namespace: string }) => `${opts?.namespace ?? 'designation'}:${key}`,
}))
vi.mock('@twt/i18n/react', () => ({
  useT: () => (key: string, _p?: unknown, opts?: { namespace?: string }) => `${opts?.namespace ?? 'common'}:${key}`,
}))
vi.mock('../../components/life-events/useLifeEventsSummaryQuery', () => ({ useLifeEventsSummaryQuery: () => ({ data: undefined }) }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return { ScrollView: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children), Platform: { OS: 'ios' } }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: React.ReactNode; accessibilityRole?: string; accessibilityLabel?: string; testID?: string; onPress?: () => void; disabled?: boolean }
  const container = (p: P) => createElement('div', { role: p.accessibilityRole === 'alert' ? 'alert' : undefined, 'data-testid': p.testID }, p.children)
  return {
    H2: container,
    Paragraph: container,
    Text: container,
    YStack: container,
    Spinner: () => createElement('span', null, 'spinner'),
    Input: ({ value, onChangeText, testID }: { value?: string; onChangeText?: (v: string) => void; testID?: string }) =>
      createElement('input', { value, 'data-testid': testID, onChange: (e: { target: { value: string } }) => onChangeText?.(e.target.value) }),
    Button: (p: P) => createElement('button', { onClick: p.onPress, disabled: p.disabled, 'aria-label': p.accessibilityLabel, 'data-testid': p.testID }, p.children),
  }
})

import LifeEventsDesignationScreen from '../../app/(life-events)/designation'
import LifeEventsIndexScreen from '../../app/(life-events)/index'

const flush = async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })
}
const field = () => screen.getByTestId('designation-field') as HTMLInputElement
const button = () => screen.getByTestId('designation-continue') as HTMLButtonElement
const type = (v: string) => fireEvent.change(field(), { target: { value: v } })

beforeEach(() => {
  mock.keys = 0
  mock.screenOptions.length = 0
  mock.announce.mockReset()
  mock.push.mockReset()
  mock.get.mockReset().mockResolvedValue({ designation: 'सहायक अध्यापक' })
  mock.update.mockReset().mockImplementation(async (input: { designation: string }) => ({ designation: input.designation }))
})
afterEach(() => cleanup())

describe('Life Events → My designation (AC6)', () => {
  it('titles its header "My designation" and prefills the current value', async () => {
    render(createElement(LifeEventsDesignationScreen))
    await waitFor(() => expect(field().value).toBe('सहायक अध्यापक'))
    expect(mock.screenOptions.map((o) => o.title)).toContain('designation:life_events.row')
  })

  it('saved ⇒ the screen STAYS and shows "updated", spoken once; a second save is spoken again; an edit clears the line', async () => {
    render(createElement(LifeEventsDesignationScreen))
    await waitFor(() => expect(field().value).toBe('सहायक अध्यापक'))
    type('प्रधानाध्यापक')
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByTestId('designation-saved')).toHaveTextContent('designation:life_events.saved'))
    expect(mock.update).toHaveBeenCalledWith({ designation: 'प्रधानाध्यापक' }, { idempotencyKey: 'key-1' })
    expect(mock.announce.mock.calls.filter((c) => c[0] === 'designation:life_events.saved')).toHaveLength(1)
    fireEvent.click(button())
    await waitFor(() => expect(mock.update).toHaveBeenCalledTimes(2))
    await flush()
    expect(mock.announce.mock.calls.filter((c) => c[0] === 'designation:life_events.saved')).toHaveLength(2)
    type('प्रधानाध्यापक (सेवानिवृत्त)')
    expect(screen.queryByTestId('designation-saved')).toBeNull()
  })

  it('CR2-P2 — a second save that FAILS clears the earlier "updated" line', async () => {
    render(createElement(LifeEventsDesignationScreen))
    await waitFor(() => expect(field().value).toBe('सहायक अध्यापक'))
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByTestId('designation-saved')).toBeInTheDocument())
    mock.update.mockRejectedValueOnce(new TypeError('Network request failed'))
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('designation:save_failed'))
    expect(screen.queryByTestId('designation-saved')).toBeNull()
  })

  it('CR1-P2 — an edit while the save runs: ⛔ "updated" beside text that was not saved', async () => {
    let resolve!: (v: { designation: string }) => void
    mock.update.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    render(createElement(LifeEventsDesignationScreen))
    await waitFor(() => expect(field().value).toBe('सहायक अध्यापक'))
    type('लिपिक')
    fireEvent.click(button())
    type('प्रधानाध्यापक')
    await act(async () => resolve({ designation: 'लिपिक' }))
    expect(screen.queryByTestId('designation-saved')).toBeNull()
    expect(mock.announce).not.toHaveBeenCalled()
    expect(field().value).toBe('प्रधानाध्यापक')
  })

  it('a claim filed for the member’s death refuses the change — the common after-death line, ⛔ "updated"', async () => {
    mock.update.mockRejectedValue(new ApiError(409, 'life_events.death_reported', 'x'))
    render(createElement(LifeEventsDesignationScreen))
    await waitFor(() => expect(field().value).toBe('सहायक अध्यापक'))
    type('प्रधानाध्यापक')
    fireEvent.click(button())
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('common:lifeEvents.error_death_reported'))
    expect(screen.queryByTestId('designation-saved')).toBeNull()
  })
})

describe('the Life Events panel card (AC6)', () => {
  it('"My designation" with its description, opening the screen; ⛔ an on-record status line (the known-people pattern)', () => {
    render(createElement(LifeEventsIndexScreen))
    const label = screen.getByText('designation:life_events.row')
    expect(screen.getByText('designation:life_events.desc')).toBeInTheDocument()
    const card = label.closest('button')!
    // The card's own status line is absent: the panel's status words appear for the summary-backed cards only.
    expect(card.textContent).not.toContain('common:lifeEvents.recorded')
    expect(card.textContent).not.toContain('common:lifeEvents.not_recorded')
    fireEvent.click(card)
    expect(mock.push).toHaveBeenCalledWith('/(life-events)/designation')
  })
})
