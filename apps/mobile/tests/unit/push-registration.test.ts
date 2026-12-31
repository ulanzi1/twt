// Story 5.15 (AC 4 to 8, 16; DL5, DL6) — `reconcile()`: this phone has an address at Google only while a member is signed in and notifications are on.
//
// A small world: Google (one address for the installed app, new after each deletion), our server (who has which address), the phone's storage, a clock.
// ⭐ What is asserted is what the WORLD holds afterwards, ⛔ only which function was called: whose messages would reach this phone?
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }))
vi.mock('expo-notifications', () => ({}))
vi.mock('react-native', () => ({ AppState: {}, Platform: { OS: 'android' } }))
vi.mock('expo-constants', () => ({ default: { expoConfig: {} } }))
vi.mock('@twt/i18n/react', () => ({ useT: () => (k: string) => k }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({}) }))
vi.mock('../../lib/member-api', () => ({ memberAuth: {} }))
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
// A call that never ends is given up after this, ⛔ 15 seconds of the test's time.
vi.mock('../../lib/with-timeout', async (orig) => ({ ...(await orig<typeof import('../../lib/with-timeout')>()), CALL_TIMEOUT_MS: 25 }))

import { createPushRegistration, PUSH_NOTE_KEY, SEND_AGAIN_AFTER_MS, type PushNote, type PushPorts } from '../../lib/push-registration'

const HOUR = 3_600_000
const never = () => new Promise<never>(() => undefined)

function phone() {
  const store = new Map<string, string>()
  let made = 0
  const w = {
    store,
    member: 'A' as string | null | undefined,
    available: true,
    status: 'granted' as string,
    blocked: false,
    now: 1_000 * HOUR,
    /** Google's side: the address of this installed app. */
    google: null as string | null,
    /** Our server's side: member → address. */
    server: new Map<string, string>(),
    calls: { read: 0, delete: 0, register: 0 },
    /** The notices on the screen, by whose they are. */
    tray: [] as string[],
    /** Runs instead of, or before, one of the calls. Taken once. */
    next: {} as Partial<Record<'status' | 'blocked' | 'read' | 'delete' | 'register', () => unknown>>,
    note: (): PushNote | null => JSON.parse(store.get(PUSH_NOTE_KEY) ?? 'null') as PushNote | null,
    /** Whose messages reach this phone. */
    reached: (): string[] => [...w.server].filter(([, address]) => address === w.google).map(([m]) => m),
    ports: undefined as unknown as PushPorts,
    start: () => createPushRegistration(w.ports),
  }
  const step = async (name: keyof typeof w.next): Promise<void> => {
    const hook = w.next[name]
    delete w.next[name]
    await hook?.()
  }
  w.ports = {
    available: () => w.available,
    member: () => w.member,
    status: async () => (await step('status'), w.status),
    channelBlocked: async () => (await step('blocked'), w.blocked),
    readAddress: async () => {
      w.calls.read += 1
      await step('read')
      return (w.google ??= `address-${(made += 1)}`)
    },
    deleteAddress: async () => {
      w.calls.delete += 1
      await step('delete')
      w.google = null
    },
    clearTray: async () => void (w.tray.length = 0),
    register: async (token) => {
      w.calls.register += 1
      const member = w.member
      await step('register')
      if (typeof member === 'string') w.server.set(member, token)
    },
    now: () => w.now,
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) },
  }
  return w
}
const fails = () => {
  throw new Error('no internet')
}
let w: ReturnType<typeof phone>
beforeEach(() => {
  w = phone()
})

describe('when the address is sent (AC 4)', () => {
  it('⭐ the first time; then not again that day; again after 24 hours', async () => {
    const r = w.start()
    await r.reconcile()
    expect([w.reached(), w.calls.register, r.lastRun(), r.connected('A')]).toEqual([['A'], 1, 'done', true])
    w.now += SEND_AGAIN_AFTER_MS - 1
    await r.reconcile()
    expect(w.calls.register).toBe(1)
    w.now += 1
    await w.start().reconcile()
    expect(w.calls.register).toBe(2)
  })

  it('⭐ at once when Google changed it, also within the day', async () => {
    const r = w.start()
    await r.reconcile()
    w.google = 'rolled'
    r.addressChanged('rolled')
    await r.reconcile()
    expect([w.server.get('A'), w.calls.register]).toEqual(['rolled', 2])
  })

  it('⭐ the library reports every read as a new address: that ends by itself, also on a phone that cannot store the note', async () => {
    const r = w.start()
    const read = w.ports.readAddress.bind(w.ports)
    Object.assign(w.ports, { readAddress: async () => { const a = await read(); setTimeout(() => r.addressChanged(a), 0); return a } })
    w.ports.storage.setItem = fails
    await r.reconcile()
    for (let i = 0; i < 20; i += 1) await new Promise((done) => setTimeout(done, 0))
    expect(w.calls.read).toBeLessThanOrEqual(2)
    expect([w.calls.register, w.reached(), r.lastRun()]).toEqual([0, [], 'failed']) // ⛔ never registered without a note of it
  })

  it('a clock that was set back: sent again, ⛔ silent for as long as it was wrong', async () => {
    const r = w.start()
    await r.reconcile()
    w.now -= 100 * HOUR
    await r.reconcile()
    expect(w.calls.register).toBe(2)
  })

  it('the server fails, then works: silent, not connected, and right at the next opening', async () => {
    const r = w.start()
    w.next.register = fails
    await expect(r.reconcile()).resolves.toBeUndefined()
    expect([r.lastRun(), r.connected('A'), w.note()?.at]).toEqual(['failed', false, null])
    await r.reconcile()
    expect([r.lastRun(), r.connected('A'), w.reached()]).toEqual(['done', true, ['A']])
  })

  it('⭐ F14: the address cannot be read once, then can, in the SAME run of the app', async () => {
    const r = w.start()
    w.next.read = fails
    await r.reconcile()
    expect([r.lastRun(), w.reached()]).toEqual(['failed', []])
    await r.reconcile()
    expect(w.reached()).toEqual(['A'])
  })

  it.each(['read', 'delete', 'register', 'status', 'blocked'] as const)('⭐⭐ a "%s" that never ends: the next run still comes', async (call) => {
    if (call === 'delete') {
      w.store.set(PUSH_NOTE_KEY, JSON.stringify({ memberId: 'B', token: 'old', at: 1 } satisfies PushNote))
      w.google = 'old'
      w.server.set('B', 'old')
    }
    const r = w.start()
    w.next[call] = never
    const [first, second] = [r.reconcile(), r.reconcile()]
    await first
    expect(w.reached()).not.toContain('A')
    await second
    expect(w.reached()).toEqual(['A'])
  })
})

describe('without permission (AC 5)', () => {
  it.each([
    ['the permission', () => (w.status = 'denied')],
    ['only our channel', () => (w.blocked = true)],
  ])('⭐ %s switched off: the address is deleted at the next opening, and it comes back with a yes', async (_what, off) => {
    const r = w.start()
    await r.reconcile()
    off()
    await r.reconcile()
    expect([w.reached(), w.note(), r.lastRun(), await r.notificationsOn()]).toEqual([[], null, 'done', false])
    Object.assign(w, { status: 'granted', blocked: false })
    await r.reconcile()
    expect(w.reached()).toEqual(['A'])
  })

  it('never allowed: no address is ever read, and nothing is deleted', async () => {
    w.status = 'denied'
    await w.start().reconcile()
    expect(w.calls).toEqual({ read: 0, delete: 0, register: 0 })
  })

  it.each(['status', 'blocked'] as const)('⭐⭐ "%s" cannot be read: ⛔ that is not "off" — nothing is deleted, nothing registered', async (call) => {
    const r = w.start()
    await r.reconcile()
    w.now += 48 * HOUR
    w.next[call] = fails
    await r.reconcile()
    expect([w.reached(), w.calls, r.lastRun()]).toEqual([['A'], { read: 1, delete: 0, register: 1 }, 'failed'])
    w.next[call] = fails
    expect(await r.notificationsOn()).toBeNull()
  })
})

describe('one phone, one member (AC 6, 7)', () => {
  it('⭐ signed out: the address is gone and so is the note; without internet it is tried at each opening', async () => {
    const r = w.start()
    await r.reconcile()
    w.member = null
    w.next.delete = fails
    await r.reconcile()
    expect([w.reached(), r.lastRun()]).toEqual([['A'], 'failed']) // the known cost of DL5
    await w.start().reconcile()
    expect([w.reached(), w.google, w.note()]).toEqual([[], null, null])
    await w.start().reconcile()
    expect(w.calls.delete).toBe(2)
  })

  it('⭐⭐ the second member is registered only after the first one\'s address is gone: a failed deletion registers nobody', async () => {
    await w.start().reconcile()
    w.member = 'B'
    w.next.delete = fails
    await w.start().reconcile()
    expect([w.reached(), w.calls.register]).toEqual([['A'], 1])
    await w.start().reconcile()
    expect(w.reached()).toEqual(['B'])
  })

  it('⭐ the first one\'s address goes also when the second one\'s permission cannot be read', async () => {
    await w.start().reconcile()
    w.member = 'B'
    w.next.status = fails
    await w.start().reconcile()
    expect([w.reached(), w.note()]).toEqual([[], null])
  })

  it('⭐⭐ the app is killed after the note and before the call, or after the call and before `at`: the next member still finds it', async () => {
    for (const when of ['before the server has it', 'after'] as const) {
      w = phone()
      w.next.register = () => {
        if (when === 'after') w.server.set('A', w.google!)
        return never() // this run of the app ends here
      }
      void w.start().reconcile()
      await vi.waitFor(() => expect(w.calls.register).toBe(1))
      expect(w.note()).toEqual({ memberId: 'A', token: w.google, at: null })
      w.member = 'B'
      await w.start().reconcile()
      expect(w.reached(), when).toEqual(['B'])
    }
  })

  it.each(['status', 'blocked', 'read', 'register'] as const)('⭐⭐ the member changes during "%s": the next run leaves only the new one', async (call) => {
    for (const to of ['B', null]) {
      w = phone()
      const r = w.start()
      let after!: Promise<void>
      w.next[call] = () => {
        w.member = to
        after = r.reconcile() // the change brings a run, as the session does
      }
      await r.reconcile()
      await after
      expect(w.reached(), String(to)).toEqual(to === null ? [] : [to])
      expect(w.note()?.memberId ?? null).toBe(to)
    }
  })

  it.each([
    ['status', { read: 0, register: 0 }],
    ['blocked', { read: 0, register: 0 }],
    ['read', { read: 1, register: 0 }],
    ['register', { read: 1, register: 1 }],
  ] as const)('⭐ and the run in which it happens stops there ("%s"): nothing more is asked or sent in the name of the one who left', async (call, calls) => {
    w.next[call] = () => void (w.member = 'B')
    await w.start().reconcile()
    expect(w.calls).toEqual({ ...calls, delete: 0 })
    expect(w.note()).toEqual(call === 'register' ? { memberId: 'A', token: w.google, at: null } : null)
  })

  it('⭐ the member changes during the deletion', async () => {
    await w.start().reconcile()
    const r = w.start()
    let after!: Promise<void>
    w.member = null
    w.next.delete = () => {
      w.member = 'A'
      after = r.reconcile()
    }
    await r.reconcile()
    await after
    expect(w.reached()).toEqual(['A'])
  })

  it('⭐ two at once: one after the other, never side by side; a third shares the one that waits', async () => {
    let [inside, most] = [0, 0]
    const status = w.ports.status.bind(w.ports)
    const seen = vi.fn(async () => {
      most = Math.max(most, (inside += 1))
      await new Promise((r) => setTimeout(r, 0))
      inside -= 1
      return status()
    })
    Object.assign(w.ports, { status: seen })
    const r = w.start()
    await Promise.all([r.reconcile(), r.reconcile(), r.reconcile()])
    expect([most, seen.mock.calls.length, w.calls.register, r.lastRun()]).toEqual([1, 2, 1, 'done'])
  })

  it('⛔ nothing is decided while the session is still being read', async () => {
    await w.start().reconcile()
    w.member = undefined
    await w.start().reconcile()
    expect([w.reached(), w.calls.delete]).toEqual([['A'], 0])
  })

  it.each(['{broken', '7', '{"memberId":"A"}'])('a note nobody can read (%s) is somebody\'s: deleted first, then this member is registered', async (raw) => {
    w.store.set(PUSH_NOTE_KEY, raw)
    w.google = 'unknown'
    w.server.set('B', 'unknown')
    await w.start().reconcile()
    expect([w.calls.delete, w.reached()]).toEqual([1, ['A']])
  })
})

describe('the last member\'s notices (AC 6)', () => {
  it('⭐⭐ they signed out without internet, notices kept coming, the next one signs in: cleared also while the deletion fails', async () => {
    const r = w.start()
    await r.reconcile()
    w.member = null
    w.next.delete = fails
    await r.reconcile()
    w.tray.push('A')
    w.member = 'B'
    w.next.delete = fails
    await r.reconcile()
    expect([w.tray, r.lastRun()]).toEqual([[], 'failed'])
  })

  it('⭐ cleared when a later return deletes the address, with nobody signed in', async () => {
    await w.start().reconcile()
    w.member = null
    w.tray.push('A')
    await w.start().reconcile()
    expect([w.tray, w.note()]).toEqual([[], null])
  })

  it('⭐ one that arrives while the address is being deleted is cleared too', async () => {
    await w.start().reconcile()
    w.member = 'B'
    w.next.delete = () => void w.tray.push('A')
    await w.start().reconcile()
    expect([w.tray, w.reached()]).toEqual([[], ['B']])
  })

  it('⛔ a member\'s own notices stay: at a later opening, and when they switch notifications off', async () => {
    await w.start().reconcile()
    w.tray.push('A')
    await w.start().reconcile()
    w.status = 'denied'
    await w.start().reconcile()
    expect([w.tray, w.google]).toEqual([['A'], null])
  })

  it('a tray that cannot be cleared does not keep the address', async () => {
    await w.start().reconcile()
    w.member = null
    w.ports = { ...w.ports, clearTray: async () => fails() }
    await w.start().reconcile()
    expect([w.google, w.note()]).toEqual([null, null])
  })
})

it('⭐ a build that cannot receive any still deletes an address an earlier one registered', async () => {
  await w.start().reconcile()
  w.available = false
  await w.start().reconcile()
  expect([w.reached(), w.google, w.note(), w.calls.register]).toEqual([[], null, null, 1])
})

it('⭐ AC 17 — a build that cannot receive any: Google\'s library is asked for nothing at all', async () => {
  w.available = false
  const r = w.start()
  await r.reconcile()
  expect([w.calls, r.lastRun(), await r.notificationsOn()]).toEqual([{ read: 0, delete: 0, register: 0 }, 'done', null])
})

it('says "running" until the last run in the queue has ended, and then how it ended', async () => {
  const r = w.start()
  const said: string[] = []
  r.onRun(() => said.push(r.lastRun()))
  w.next.register = fails
  await Promise.all([r.reconcile(), r.reconcile()])
  expect(said).toEqual(['running', 'done'])
})
