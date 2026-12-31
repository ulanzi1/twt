// @vitest-environment jsdom
// Story 13.3a (Task 4.2, Task 6.1; AC3, AC10, AC12) — the REAL `<WorkerSessionProvider>` EXECUTED (code review 2026-12-07: the two earlier
// suites mocked it, so nothing proved any of this). Mocked: the SecureStore, the MMKV store and `fieldWorkerApi.logout` — the module
// boundaries. REAL: the provider, `worker-session.ts` (so the refresh and the epoch run), the snapshot module and the shared `queryClient`.
//   · sign-out CLEARS THE PHONE FIRST (round 2, patch 5), then ends the server login in the BACKGROUND with the STORED token — ⛔ a
//     refresh to find one: a logout that never settles, or an app killed mid-way, leaves the phone signed out;
//   · a logout that fails (offline, a timeout, a 5xx) still clears locally;
//   · decision B: a logout answered 401 (the stored access token EXPIRED) ⇒ ONE silent refresh and the logout retried with the new token;
//     whatever the refresh does — refused, dead, unreachable — the phone is cleared, NO refusal notice is set (the REAL not-active handler
//     the provider registered on mount is left in place, so a regression that raised it shows as the real notice), the session-lost
//     handler is a spy, and the rotated pair is NOT saved;
//   · round 2, patch 2: ONE sign-out at a time (overlapping calls JOIN), and a refresh already in flight is waited for (BOUNDED) first;
//   · every exit forgets the worker: sign-out, a refused refresh (the notice IS set), a lost session (the notice is NOT), a DIFFERENT worker
//     signing in (the same worker keeps their snapshot);
//   · a refresh still in flight cannot undo a sign-out.
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  secure: new Map<string, string>(),
  mmkv: new Map<string, string>(),
  logout: vi.fn(),
  emptied: vi.fn(),
  // The app-foreground seam (code review round 2): the handlers the provider registered, so a test can bring the app back to the front.
  foreground: new Set<() => void>(),
  // Can the storage LIST its keys? (A leg turns it off, so the sweep must name the worker it purges — the ref, ⛔ a stale closure.)
  listKeys: true,
  // When set, a SecureStore READ captures its value immediately and RESOLVES only when the gate opens — a slow keychain: the provider's
  // load can then finish AFTER a sign-in that happened while it was pending, with the value it read BEFORE (`null`).
  gate: null as Promise<void> | null,
}))

vi.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => {
    const value = mock.secure.get(k) ?? null
    if (mock.gate) await mock.gate
    return value
  },
  setItemAsync: async (k: string, v: string) => {
    mock.secure.set(k, v)
  },
  deleteItemAsync: async (k: string) => {
    mock.secure.delete(k)
  },
}))
vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: {
    getItem: (k: string) => mock.mmkv.get(k) ?? null,
    setItem: (k: string, v: string) => void mock.mmkv.set(k, v),
    removeItem: (k: string) => void mock.mmkv.delete(k),
    getAllKeys: () => {
      if (!mock.listKeys) throw new Error('this storage cannot list keys')
      return [...mock.mmkv.keys()]
    },
  },
}))
vi.mock('../../lib/field-worker-api', () => ({ fieldWorkerApi: { logout: mock.logout } }))
// Story 13.9a — loaded only when a session ends; the real one brings the phone's file system.
vi.mock('../../components/identity-documents/capture-files', () => ({ emptyIdentityDocumentCaches: mock.emptied }))
vi.mock('../../lib/app-foreground', () => ({
  onAppForeground: (fn: () => void) => {
    mock.foreground.add(fn)
    return () => void mock.foreground.delete(fn)
  },
}))

const { ApiError } = await import('@twt/api-client')
const ws = await import('../../lib/worker-session')
const { WorkerSessionProvider, useWorkerSession } = await import('../../lib/worker-session-context')
const { queryClient } = await import('../../lib/query-client')
const { writeFieldWorkerSnapshot, fieldWorkerHomeQueryKey } = await import('../../lib/field-worker-snapshot')

type Ctx = ReturnType<typeof useWorkerSession>
let ctx!: Ctx
function Probe(): ReactNode {
  ctx = useWorkerSession()
  return null
}

const NEAR = new Date(Date.now() + 5_000).toISOString() // within the 30 s skew: `getWorkerAccessToken` WOULD refresh on it
const FAR = new Date(Date.now() + 10 * 60_000).toISOString()
const stored = (over: Partial<ws.StoredWorkerSession> = {}): ws.StoredWorkerSession => ({
  accessToken: 'at-1',
  accessTokenExpiresAt: NEAR,
  refreshToken: 'rt-1',
  fieldWorkerId: 'w-1',
  pariwarId: 'p-1',
  ...over,
})
const json = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response
const api = (status: number, code: string) => new ApiError(status, code, 'x')

const SNAPSHOT_KEY = (id: string) => `field-worker-home:${id}`
// Story 13.3b (AC12) — the people page's offline copy: every way out forgets it too (a named edit — `mount` seeds it, `expectForgotten`
// checks it, so EVERY exit leg below pins both keys).
const PEOPLE_KEY = (id: string) => `field-worker-people:${id}`
const workerKeys = () => [...mock.secure.keys()].filter((k) => k.startsWith('twt.fw.'))
const queryKey = (id: string) => fieldWorkerHomeQueryKey(id)

/** Seed a signed-in worker (SecureStore + snapshot + a cached query), mount the REAL provider and wait for the load. */
async function mount(session: ws.StoredWorkerSession = stored()): Promise<void> {
  await ws.saveWorkerSession(session)
  writeFieldWorkerSnapshot(session.fieldWorkerId, { district: 'Patna', code: '123456', counts: null })
  mock.mmkv.set(PEOPLE_KEY(session.fieldWorkerId), JSON.stringify({ writtenAt: new Date().toISOString(), items: [] }))
  queryClient.setQueryData(queryKey(session.fieldWorkerId), { district: 'Patna', code: '123456' })
  render(createElement(WorkerSessionProvider, null, createElement(Probe)))
  await waitFor(() => expect(ctx.isLoading).toBe(false))
  expect(ctx.workerSession?.fieldWorkerId).toBe(session.fieldWorkerId)
}

function expectForgotten(id: string): void {
  expect(mock.mmkv.has(SNAPSHOT_KEY(id))).toBe(false)
  expect(mock.mmkv.has(PEOPLE_KEY(id))).toBe(false)
  expect(queryClient.getQueryData(queryKey(id))).toBeUndefined()
}

beforeEach(() => {
  mock.secure.clear()
  mock.mmkv.clear()
  mock.foreground.clear()
  mock.listKeys = true
  mock.gate = null
  mock.logout.mockReset()
  mock.logout.mockResolvedValue(undefined)
  mock.emptied.mockReset()
  queryClient.clear()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('sign-out (AC12)', () => {
  it('sends the STORED token — ⛔ a refresh to find one, even on a token near expiry — and clears the phone, the snapshot and the queries', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    await mount()
    await act(async () => ctx.signOutWorker())
    expect(mock.logout).toHaveBeenCalledTimes(1)
    expect(mock.logout).toHaveBeenCalledWith('at-1')
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(workerKeys()).toEqual([])
    expect(ctx.workerSession).toBeNull()
    expectForgotten('w-1')
  })

  it.each([
    ['offline', () => new TypeError('Network request failed')],
    ['a 503', () => api(503, 'server.unavailable')],
    ['a refusal', () => api(403, 'field_worker.not_active')],
  ])('a logout that fails (%s) still clears locally — and asks for ⛔ a refresh', async (_name, failure) => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    mock.logout.mockRejectedValueOnce(failure())
    await mount()
    await act(async () => ctx.signOutWorker())
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(workerKeys()).toEqual([])
    expect(ctx.workerSession).toBeNull()
    expect(ctx.workerRefusalNotice).toBe(false)
    expectForgotten('w-1')
  })
})

describe('sign-out with an EXPIRED access token — decision B (code review 2026-12-07)', () => {
  it('a 401 from the logout ⇒ ONE silent refresh, the logout RETRIED with the new token, then cleared; the rotated pair is ⛔ saved; ⛔ a handler', async () => {
    const fetchSpy = vi.fn(async () => json(200, { ...stored({ accessTokenExpiresAt: FAR }), accessToken: 'at-2', refreshToken: 'rt-2' }))
    vi.stubGlobal('fetch', fetchSpy)
    mock.logout.mockRejectedValueOnce(api(401, 'auth.session_required'))
    await mount()
    // ⛔ `setWorkerNotActiveHandler` is NOT replaced: the provider's own handler stays, so `ctx.workerRefusalNotice` below is the REAL notice.
    const lost = vi.fn()
    ws.setWorkerSessionLostHandler(lost)
    await act(async () => ctx.signOutWorker())
    await waitFor(() => expect(mock.logout.mock.calls).toEqual([['at-1'], ['at-2']]))
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(JSON.parse(String(((fetchSpy.mock.calls[0] as unknown[])[1] as { body: string }).body))).toEqual({ refreshToken: 'rt-1' })
    expect(workerKeys()).toEqual([])
    expect(ctx.workerSession).toBeNull()
    expect(ctx.workerRefusalNotice).toBe(false)
    expect(lost).not.toHaveBeenCalled()
    expectForgotten('w-1')
  })

  it.each([
    ['refused 403 not_active', () => json(403, { error: { code: 'field_worker.not_active' } })],
    ['dead 401', () => json(401, { error: { code: 'auth.invalid_refresh' } })],
    ['dead 429', () => json(429, { error: { code: 'rate_limit.exceeded' } })],
    ['unavailable 500', () => json(500, {})],
    ['unreachable', () => {
      throw new TypeError('Network request failed')
    }],
  ])('the refresh is %s ⇒ the phone is STILL cleared, the logout is not retried, NO handler fires, NO notice is set', async (_name, answer) => {
    vi.stubGlobal('fetch', vi.fn(async () => answer()))
    mock.logout.mockRejectedValueOnce(api(401, 'auth.session_required'))
    await mount()
    // The REAL not-active handler stays registered: a regression that raised the refusal on the way out would set the real notice.
    const lost = vi.fn()
    ws.setWorkerSessionLostHandler(lost)
    const fetchSpy = vi.mocked(globalThis.fetch)
    await act(async () => ctx.signOutWorker())
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1)) // the background leg has run to its refresh
    await act(async () => undefined)
    expect(mock.logout).toHaveBeenCalledTimes(1)
    expect(workerKeys()).toEqual([])
    expect(ctx.workerSession).toBeNull()
    expect(ctx.workerRefusalNotice).toBe(false)
    expect(lost).not.toHaveBeenCalled()
    expectForgotten('w-1')
  })

  it('the retried logout failing too (401 again) still clears', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(200, { ...stored({ accessTokenExpiresAt: FAR }), accessToken: 'at-2' })))
    mock.logout.mockRejectedValue(api(401, 'auth.session_required'))
    await mount()
    await act(async () => ctx.signOutWorker())
    await waitFor(() => expect(mock.logout).toHaveBeenCalledTimes(2))
    expect(workerKeys()).toEqual([])
    expectForgotten('w-1')
  })
})

describe('every way out forgets the worker (AC10)', () => {
  it('a refused refresh (the not-active handler): the phone, the snapshot and the queries go AND the refusal notice is SET', async () => {
    await mount()
    await act(async () => ws.raiseWorkerNotActive())
    expect(ctx.workerSession).toBeNull()
    expect(ctx.workerRefusalNotice).toBe(true)
    expect(workerKeys()).toEqual([])
    expectForgotten('w-1')
  })

  it('a lost session (the session-lost handler): the same exit WITHOUT the notice (⛔ the ratified line)', async () => {
    await mount()
    await act(async () => ws.raiseWorkerSessionLost())
    expect(ctx.workerSession).toBeNull()
    expect(ctx.workerRefusalNotice).toBe(false)
    expect(workerKeys()).toEqual([])
    expectForgotten('w-1')
  })

  // Code review 2026-12-08 — a session that ends with NO worker id to clear by (a wiped SecureStore): the people copy's key carries the
  // worker id, so by-id clearing can never find it; with no signed-in worker no copy has an owner, so EVERY copy goes.
  it('a lost session with NO worker id on the phone clears every people copy (the key carries an id nobody can name)', async () => {
    render(createElement(WorkerSessionProvider, null, createElement(Probe))) // nothing in SecureStore: no worker id is known
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    expect(ctx.workerSession).toBeNull()
    // Seeded AFTER the launch's own sweep (a launch with no session clears every copy — below), so only `forgetWorker(null)` can clear these.
    mock.mmkv.set(PEOPLE_KEY('w-orphan'), JSON.stringify({ writtenAt: new Date().toISOString(), items: [] }))
    mock.mmkv.set(PEOPLE_KEY('w-other'), JSON.stringify({ writtenAt: new Date().toISOString(), items: [] }))
    mock.mmkv.set('some-other-key', 'kept')
    await act(async () => ws.raiseWorkerSessionLost())
    expect(mock.mmkv.has(PEOPLE_KEY('w-orphan'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-other'))).toBe(false)
    expect(mock.mmkv.get('some-other-key')).toBe('kept')
  })

  it('a DIFFERENT worker signing in forgets the previous worker; the same worker keeps their snapshot; a sign-in clears a standing notice', async () => {
    await mount()
    writeFieldWorkerSnapshot('w-2', { district: 'Gaya', code: '654321' })
    const full = (id: string) => ({ ...stored({ fieldWorkerId: id, accessTokenExpiresAt: FAR }) }) as never
    await act(async () => ctx.signInWorker(full('w-1')))
    expect(mock.mmkv.has(SNAPSHOT_KEY('w-1'))).toBe(true)
    expect(queryClient.getQueryData(queryKey('w-1'))).toBeDefined()
    await act(async () => ctx.signInWorker(full('w-2')))
    expectForgotten('w-1')
    expect(mock.mmkv.has(SNAPSHOT_KEY('w-2'))).toBe(true)
    expect(ctx.workerSession?.fieldWorkerId).toBe('w-2')
    await act(async () => ws.raiseWorkerNotActive())
    expect(ctx.workerRefusalNotice).toBe(true)
    await act(async () => ctx.signInWorker(full('w-3')))
    expect(ctx.workerRefusalNotice).toBe(false)
  })
})

// Code review 2026-12-08, round 2 — the people copy's 24 hours are enforced at EVERY launch and foreground return, not only where the
// home mounts: a phone with no worker session never mounts the home, and a process the OS keeps alive for days never remounts it.
describe('the people copy sweep — launch, foreground, sign-in (code review round 2)', () => {
  const copy = (hoursAgo: number) => JSON.stringify({ writtenAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), items: [] })

  it('a LAUNCH with NO session clears every people copy — fresh ones too (no copy has an owner) — and nothing else', async () => {
    mock.mmkv.set(PEOPLE_KEY('w-a'), copy(1))
    mock.mmkv.set(PEOPLE_KEY('w-b'), copy(30))
    mock.mmkv.set('field-worker-home:w-a', 'a home snapshot — not a people copy')
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    expect(ctx.workerSession).toBeNull()
    expect(mock.mmkv.has(PEOPLE_KEY('w-a'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-b'))).toBe(false)
    expect(mock.mmkv.get('field-worker-home:w-a')).toBe('a home snapshot — not a people copy')
  })

  it('a LAUNCH with a session purges what has aged out, whichever worker id it carries, and keeps what is fresh', async () => {
    await ws.saveWorkerSession(stored())
    mock.mmkv.set(PEOPLE_KEY('w-1'), copy(25)) // the signed-in worker's, expired
    mock.mmkv.set(PEOPLE_KEY('w-gone'), copy(48)) // a worker this phone has forgotten, expired
    mock.mmkv.set(PEOPLE_KEY('w-fresh'), copy(1)) // fresh — not the launch's to remove
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    expect(mock.mmkv.has(PEOPLE_KEY('w-1'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-gone'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-fresh'))).toBe(true)
  })

  it('the app returning to the FOREGROUND purges a copy that aged out while the process stayed alive; the listener is removed on unmount', async () => {
    await mount() // seeds a FRESH copy for w-1
    expect(mock.foreground.size).toBe(1)
    mock.mmkv.set(PEOPLE_KEY('w-1'), copy(26)) // the same warm process, a day later
    mock.mmkv.set(PEOPLE_KEY('w-fresh'), copy(1))
    for (const f of mock.foreground) f()
    expect(mock.mmkv.has(PEOPLE_KEY('w-1'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-fresh'))).toBe(true)
    cleanup()
    expect(mock.foreground.size).toBe(0)
  })

  it('the foreground sweep NAMES the signed-in worker (the ref, read NOW) — proved with a storage that cannot list keys, where only the id finds the copy', async () => {
    await mount() // worker w-1 signed in
    mock.listKeys = false
    mock.mmkv.set(PEOPLE_KEY('w-1'), copy(26)) // the signed-in worker's, aged out
    mock.mmkv.set(PEOPLE_KEY('w-other'), copy(26)) // aged out too, but unlistable and unnamed: out of reach by design
    for (const f of mock.foreground) f()
    expect(mock.mmkv.has(PEOPLE_KEY('w-1'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-other'))).toBe(true)
  })

  it('a slow keychain: the load read NO session, a worker signed in while it was pending, and it resolves `null` afterwards — that worker’s own copy is NOT cleared (the ref, ⛔ "no session")', async () => {
    let open!: () => void
    mock.gate = new Promise<void>((resolve) => { open = resolve })
    mock.mmkv.set(PEOPLE_KEY('w-1'), copy(1)) // written after the sign-in in real life; here it is simply present
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await act(async () => ctx.signInWorker({ ...stored({ fieldWorkerId: 'w-1', accessTokenExpiresAt: FAR }) } as never)) // the load is still pending, holding `null`
    mock.mmkv.set(PEOPLE_KEY('w-1'), copy(1))
    mock.mmkv.set(PEOPLE_KEY('w-old'), copy(30)) // aged out — the purge (by the ref's worker) still sweeps it
    await act(async () => { open(); await Promise.resolve() })
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    expect(mock.mmkv.has(PEOPLE_KEY('w-1'))).toBe(true)
    expect(mock.mmkv.has(PEOPLE_KEY('w-old'))).toBe(false)
  })

  it('a SIGN-IN keeps only the incoming worker’s own copy — another worker’s fresh orphan goes, whatever the phone remembers', async () => {
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    mock.mmkv.set(PEOPLE_KEY('w-orphan'), copy(1)) // left by a worker the in-memory state no longer knows
    mock.mmkv.set(PEOPLE_KEY('w-1'), copy(1))
    await act(async () => ctx.signInWorker({ ...stored({ fieldWorkerId: 'w-1', accessTokenExpiresAt: FAR }) } as never))
    expect(mock.mmkv.has(PEOPLE_KEY('w-orphan'))).toBe(false)
    expect(mock.mmkv.has(PEOPLE_KEY('w-1'))).toBe(true) // the same worker keeps their own copy
  })
})

describe('sign-out order and single-flight (code review round 2, patches 2 and 5)', () => {
  afterEach(() => vi.useRealTimers())

  it('the phone is cleared BEFORE the server logout resolves — a logout that NEVER settles does not hold the sign-out, and the phone stays signed out', async () => {
    mock.logout.mockReturnValue(new Promise(() => undefined))
    await mount()
    await act(async () => ctx.signOutWorker()) // resolves although the logout never will
    expect(workerKeys()).toEqual([])
    expect(ctx.workerSession).toBeNull()
    expectForgotten('w-1')
    await waitFor(() => expect(mock.logout).toHaveBeenCalledWith('at-1')) // the background leg DID start, with the STORED token
    // The app "killed" now = nothing else runs: a cold start finds no session.
    expect(await ws.loadWorkerSession()).toBeNull()
  })

  it('the server login is ended with the credentials loaded BEFORE the clear (the clear cannot starve the background leg)', async () => {
    let seenAtLogout: string[] = []
    mock.logout.mockImplementation(async () => {
      seenAtLogout = workerKeys() // by now the phone is already clear
    })
    await mount()
    await act(async () => ctx.signOutWorker())
    await waitFor(() => expect(mock.logout).toHaveBeenCalledWith('at-1'))
    expect(seenAtLogout).toEqual([])
  })

  it('ONE sign-out at a time: two overlapping calls JOIN — one logout leg, one silent refresh, one clear', async () => {
    const fetchSpy = vi.fn(async () => json(200, { ...stored({ accessTokenExpiresAt: FAR }), accessToken: 'at-2', refreshToken: 'rt-2' }))
    vi.stubGlobal('fetch', fetchSpy)
    mock.logout.mockRejectedValueOnce(api(401, 'auth.session_required'))
    await mount()
    let a!: Promise<void>
    let b!: Promise<void>
    await act(async () => {
      a = ctx.signOutWorker()
      b = ctx.signOutWorker()
      await Promise.all([a, b])
    })
    expect(a).toBe(b)
    await waitFor(() => expect(mock.logout.mock.calls).toEqual([['at-1'], ['at-2']]))
    expect(fetchSpy).toHaveBeenCalledTimes(1) // ⛔ two silent refreshes presenting the same rt-1
    expect(workerKeys()).toEqual([])
    // A LATER sign-out is a new one (the in-flight slot was released).
    await mount(stored({ fieldWorkerId: 'w-9', accessToken: 'at-9', refreshToken: 'rt-9' }))
    mock.logout.mockResolvedValueOnce(undefined)
    await act(async () => ctx.signOutWorker())
    await waitFor(() => expect(mock.logout).toHaveBeenLastCalledWith('at-9'))
  })

  it('a refresh IN FLIGHT is waited for: the sign-out loads the ROTATED pair and never presents the token that refresh is rotating', async () => {
    let settle!: (r: Response) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (settle = r))))
    await mount()
    const refresh = ws.resolveWorkerAccessToken({ force: true })
    await waitFor(() => expect(vi.mocked(globalThis.fetch)).toHaveBeenCalled())
    let done = false
    let signOut!: Promise<void>
    await act(async () => {
      signOut = ctx.signOutWorker().then(() => {
        done = true
      })
    })
    expect(done).toBe(false) // waiting for the refresh
    expect(mock.logout).not.toHaveBeenCalled()
    await act(async () => {
      settle(json(200, { ...stored({ accessTokenExpiresAt: FAR }), accessToken: 'at-rotated', refreshToken: 'rt-rotated' }))
      await refresh
      await signOut
    })
    await waitFor(() => expect(mock.logout).toHaveBeenCalledWith('at-rotated')) // the freshest pair, not at-1
    expect(mock.logout.mock.calls).toEqual([['at-rotated']])
    expect(workerKeys()).toEqual([])
  })

  it('a PINNED refresh never holds the sign-out longer than 15 s; its late answer then saves nothing and raises nothing', async () => {
    let settle!: (r: Response) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (settle = r))))
    await mount()
    vi.useFakeTimers()
    const pending = ws.resolveWorkerAccessToken({ force: true })
    await vi.advanceTimersByTimeAsync(0)
    let done = false
    let signOut!: Promise<void>
    await act(async () => {
      signOut = ctx.signOutWorker().then(() => {
        done = true
      })
      await vi.advanceTimersByTimeAsync(14_999)
    })
    expect(done).toBe(false)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
      await signOut
    })
    expect(done).toBe(true)
    expect(workerKeys()).toEqual([])
    expect(ctx.workerSession).toBeNull()
    // The pinned refresh finally answers: the epoch has moved (the sign-out cleared) — nothing is saved, nothing is raised.
    settle(json(200, { ...stored({ accessTokenExpiresAt: FAR }), accessToken: 'at-late', refreshToken: 'rt-late' }))
    expect(await pending).toEqual({ kind: 'dead' })
    expect(workerKeys()).toEqual([])
    expect(await ws.loadWorkerSession()).toBeNull()
    expect(ctx.workerRefusalNotice).toBe(false)
  })

  it('a refresh landing AFTER the clear cannot undo it (the session epoch)', async () => {
    let settle!: (r: Response) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (settle = r))))
    await mount()
    const pending = ws.resolveWorkerAccessToken({ force: true })
    await waitFor(() => expect(vi.mocked(globalThis.fetch)).toHaveBeenCalled())
    await ws.clearWorkerSession() // the clear lands first (as when the refresh was pinned past the sign-out's bound)
    settle(json(200, { ...stored({ accessTokenExpiresAt: FAR }), accessToken: 'at-late', refreshToken: 'rt-late' }))
    expect(await pending).toEqual({ kind: 'dead' })
    expect(workerKeys()).toEqual([])
  })
})

// ── Story 13.3b (Task 4.1; AC13) — the refusal LATCH (R13.3a-5), on the REAL provider ────────────────────────────────────────────
// The home and the people queries can be in flight together; each captured the session epoch when it STARTED (`workerCall`). The
// first refusal clears the session (the epoch moves) and sets the notice; a second refusal — together with it, or after the refused
// screen cleared the notice ("Back to sign in") — finds the epoch moved and raises NOTHING. A late refusal from an OLD worker never
// clears a NEW worker's stored session.
describe('the refusal latch (Story 13.3b, AC13; R13.3a-5)', () => {
  it('raise → the refused screen clears the notice → the SECOND query’s refusal (the same epoch) ⇒ the notice stays false', async () => {
    await mount()
    const epoch = ws.currentWorkerSessionEpoch()
    await act(async () => ws.raiseWorkerNotActive(epoch))
    expect(ctx.workerRefusalNotice).toBe(true)
    expect(workerKeys()).toEqual([])
    act(() => ctx.clearWorkerRefusalNotice())
    expect(ctx.workerRefusalNotice).toBe(false)
    await act(async () => ws.raiseWorkerNotActive(epoch))
    expect(ctx.workerRefusalNotice).toBe(false)
  })

  it('two refusals TOGETHER (both queries refused at once) ⇒ the session cleared and the notice set exactly once', async () => {
    await mount()
    const epoch = ws.currentWorkerSessionEpoch()
    const before = epoch
    await act(async () => {
      await Promise.all([ws.raiseWorkerNotActive(epoch), ws.raiseWorkerNotActive(epoch)])
    })
    expect(ctx.workerRefusalNotice).toBe(true)
    // ONE clear: the epoch moved once (each clear bumps it).
    expect(ws.currentWorkerSessionEpoch()).toBe(before + 1)
    act(() => ctx.clearWorkerRefusalNotice())
    expect(ctx.workerRefusalNotice).toBe(false)
  })

  it('a LATE refusal (and a late lost-session) from the OLD worker, after a NEW worker signed in ⇒ the new worker’s session is kept', async () => {
    await mount()
    const oldEpoch = ws.currentWorkerSessionEpoch()
    await act(async () => ctx.signOutWorker())
    await act(async () =>
      ctx.signInWorker({
        sessionType: 'field_worker_session',
        accessToken: 'at-2',
        accessTokenExpiresAt: FAR,
        refreshToken: 'rt-2',
        deviceId: 'd',
        fieldWorkerId: 'w-2',
        pariwarId: 'p-1',
      } as never),
    )
    await act(async () => ws.raiseWorkerNotActive(oldEpoch))
    await act(async () => ws.raiseWorkerSessionLost(oldEpoch))
    expect(ctx.workerRefusalNotice).toBe(false)
    expect(ctx.workerSession?.fieldWorkerId).toBe('w-2')
    expect(mock.secure.get('twt.fw.accessToken')).toBe('at-2')
    // The CURRENT epoch still raises (the guard is not a blanket mute).
    await act(async () => ws.raiseWorkerNotActive(ws.currentWorkerSessionEpoch()))
    expect(ctx.workerRefusalNotice).toBe(true)
    expect(workerKeys()).toEqual([])
  })
})

// ── Story 13.3c (Task 6.4; AC10; I9) — the VISITS copy has its OWN sweep at every people-sweep call site, every way out forgets it, and
// `forgetWorker` removes the worker's MUTATIONS too (`removeQueries` does not reach them). The HOME copy's null-branch survival is unchanged.
describe('Story 13.3c — the visits copy and the visit mutations', () => {
  const VISITS_KEY = (id: string) => `field-worker-visits:${id}`
  const vcopy = (hoursAgo: number) => JSON.stringify({ writtenAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), items: [] })
  const seedMutation = () =>
    queryClient
      .getMutationCache()
      .build(queryClient, { mutationKey: ['field-worker', 'visit'], mutationFn: async () => undefined, gcTime: Infinity })

  it('every way out (sign-out, refusal, lost session) forgets the worker’s visits copy AND removes the field-worker mutations — ⛔ another key', async () => {
    for (const exit of ['sign-out', 'refused', 'lost'] as const) {
      cleanup()
      mock.mmkv.clear()
      mock.secure.clear()
      queryClient.clear()
      await mount()
      mock.mmkv.set(VISITS_KEY('w-1'), vcopy(1))
      seedMutation()
      queryClient.getMutationCache().build(queryClient, { mutationKey: ['offers'], mutationFn: async () => undefined, gcTime: Infinity })
      if (exit === 'sign-out') await act(async () => ctx.signOutWorker())
      if (exit === 'refused') await act(async () => ws.raiseWorkerNotActive())
      if (exit === 'lost') await act(async () => ws.raiseWorkerSessionLost())
      expect(mock.mmkv.has(VISITS_KEY('w-1')), exit).toBe(false)
      expect(queryClient.getMutationCache().getAll().map((m) => m.options.mutationKey), exit).toEqual([['offers']])
    }
  })

  it.each(['sign-out', 'refused', 'lost', 'a lost session with no worker id', 'a different worker'])(
    'Story 13.9a (AC12) — %s: the photos’ two folders are emptied; ⛔ before the session ends, ⛔ by the same worker signing in again',
    async (exit) => {
      await mount()
      const same = { ...stored({ accessTokenExpiresAt: FAR }), sessionType: 'field_worker_session' } as never
      await act(async () => ctx.signInWorker(same))
      await act(() => new Promise((r) => setTimeout(r, 0)))
      expect(mock.emptied).not.toHaveBeenCalled()
      if (exit === 'sign-out') await act(async () => ctx.signOutWorker())
      if (exit === 'refused') await act(async () => ws.raiseWorkerNotActive())
      if (exit === 'lost') await act(async () => ws.raiseWorkerSessionLost())
      if (exit === 'a lost session with no worker id') {
        mock.secure.clear()
        await act(async () => ws.raiseWorkerSessionLost())
      }
      if (exit === 'a different worker') await act(async () => ctx.signInWorker({ ...(same as object), fieldWorkerId: 'w-2' } as never))
      await waitFor(() => expect(mock.emptied).toHaveBeenCalledTimes(1))
    },
  )

  it('Story 13.9a — a phone whose file system cannot be loaded still signs the worker out', async () => {
    mock.emptied.mockImplementation(() => {
      throw new Error('no file system')
    })
    await mount()
    await act(async () => ctx.signOutWorker())
    await waitFor(() => expect(mock.emptied).toHaveBeenCalled())
    expect(ctx.workerSession).toBeNull()
  })

  it('a lost session with NO worker id clears EVERY visits copy (the null branch) — and, unchanged, NOT the home copy', async () => {
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    mock.mmkv.set(VISITS_KEY('w-orphan'), vcopy(1))
    mock.mmkv.set('field-worker-home:w-orphan', 'a home snapshot')
    await act(async () => ws.raiseWorkerSessionLost())
    expect(mock.mmkv.has(VISITS_KEY('w-orphan'))).toBe(false)
    expect(mock.mmkv.get('field-worker-home:w-orphan')).toBe('a home snapshot')
  })

  it('a LAUNCH with no session clears every visits copy; a launch with a session purges what aged out and keeps what is fresh', async () => {
    mock.mmkv.set(VISITS_KEY('w-a'), vcopy(1))
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    expect(mock.mmkv.has(VISITS_KEY('w-a'))).toBe(false)
    cleanup()
    await ws.saveWorkerSession(stored())
    mock.mmkv.set(VISITS_KEY('w-1'), vcopy(25))
    mock.mmkv.set(VISITS_KEY('w-fresh'), vcopy(1))
    render(createElement(WorkerSessionProvider, null, createElement(Probe)))
    await waitFor(() => expect(ctx.isLoading).toBe(false))
    expect(mock.mmkv.has(VISITS_KEY('w-1'))).toBe(false)
    expect(mock.mmkv.has(VISITS_KEY('w-fresh'))).toBe(true)
  })

  it('the FOREGROUND sweep purges an aged-out visits copy; a SIGN-IN keeps only the incoming worker’s', async () => {
    await mount()
    mock.mmkv.set(VISITS_KEY('w-1'), vcopy(26))
    for (const f of mock.foreground) f()
    expect(mock.mmkv.has(VISITS_KEY('w-1'))).toBe(false)
    mock.mmkv.set(VISITS_KEY('w-orphan'), vcopy(1))
    mock.mmkv.set(VISITS_KEY('w-1'), vcopy(1))
    await act(async () => ctx.signInWorker({ ...stored({ fieldWorkerId: 'w-1', accessTokenExpiresAt: FAR }) } as never))
    expect(mock.mmkv.has(VISITS_KEY('w-orphan'))).toBe(false)
    expect(mock.mmkv.has(VISITS_KEY('w-1'))).toBe(true)
  })
})
