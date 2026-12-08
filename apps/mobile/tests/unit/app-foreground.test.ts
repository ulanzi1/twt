// Story 13.3b (code review round 3) — the REAL `onAppForeground` seam, with `react-native`'s AppState as the fake. The session provider's
// foreground sweep of the people copy is tested through a MOCK of this module; this is the only test that runs the seam itself, so a
// changed filter (`'active'`) or a dropped `remove()` would otherwise leave every other test green and bring back a process that holds
// plaintext names for days.
import { describe, expect, it, vi } from 'vitest'

const app = vi.hoisted(() => ({
  listeners: new Set<(state: string) => void>(),
  removed: 0,
  subscribed: [] as string[],
}))

vi.mock('react-native', () => ({
  AppState: {
    addEventListener: (type: string, listener: (state: string) => void) => {
      app.subscribed.push(type)
      app.listeners.add(listener)
      return { remove: () => { app.removed += 1; app.listeners.delete(listener) } }
    },
  },
}))

const { onAppForeground } = await import('../../lib/app-foreground')
const emit = (state: string) => { for (const l of [...app.listeners]) l(state) }

describe('onAppForeground (the real seam)', () => {
  it('subscribes to AppState `change`; calls ONLY when the app becomes `active`, once per event; not at registration', () => {
    const onActive = vi.fn()
    const off = onAppForeground(onActive)
    expect(app.subscribed).toEqual(['change'])
    expect(onActive).not.toHaveBeenCalled()
    emit('background')
    emit('inactive')
    expect(onActive).not.toHaveBeenCalled()
    emit('active')
    expect(onActive).toHaveBeenCalledTimes(1)
    emit('active')
    expect(onActive).toHaveBeenCalledTimes(2)
    off()
  })

  it('the returned function UNSUBSCRIBES: `remove()` runs once and no later event calls the handler', () => {
    const onActive = vi.fn()
    const before = app.removed
    const off = onAppForeground(onActive)
    off()
    expect(app.removed).toBe(before + 1)
    emit('active')
    expect(onActive).not.toHaveBeenCalled()
  })
})
