// Story 13.3a (Task 4.1; AC3, AC7) — the worker session module: its OWN SecureStore keys (the member's are never touched), the refresh
// rules (403 `field_worker.not_active` ⇒ the refusal; any other 4xx ⇒ the session is lost; a network error keeps the session), ONE refresh
// in flight, and `force`. Code review 2026-12-07: the three refresh OUTCOMES (renewed / dead / transient — a failed refresh is no longer
// one `null`), the SESSION EPOCH (a refresh in flight never re-saves a cleared session nor overwrites another worker's sign-in, and
// raises nothing), and the sign-out's silent refresh. Round 2: the REGULAR refresh is NEVER aborted (a late answer still saves the rotated
// pair; only the silent one is aborted at 15 s); `refreshInFlight` is keyed to the epoch (a new session never joins a stale refresh); a
// non-forced transient failure falls back to the still-valid stored token; `settleWorkerRefresh` is bounded.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, string>())
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => store.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => {
    store.set(k, v)
  },
  deleteItemAsync: async (k: string) => {
    store.delete(k)
  },
}))

const ws = await import('../../lib/worker-session')

const FAR = new Date(Date.now() + 10 * 60_000).toISOString()
const NEAR = new Date(Date.now() + 5_000).toISOString()
const session = (expiresAt = FAR) => ({
  accessToken: 'at-1',
  accessTokenExpiresAt: expiresAt,
  refreshToken: 'rt-1',
  fieldWorkerId: 'w-1',
  pariwarId: 'p-1',
})

const json = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response

let notActive: ReturnType<typeof vi.fn>
let lost: ReturnType<typeof vi.fn>
beforeEach(() => {
  store.clear()
  store.set('twt.accessToken', 'MEMBER')
  notActive = vi.fn()
  lost = vi.fn()
  ws.setWorkerNotActiveHandler(notActive)
  ws.setWorkerSessionLostHandler(lost)
})
afterEach(() => {
  vi.unstubAllGlobals()
  ws.setWorkerNotActiveHandler(null)
  ws.setWorkerSessionLostHandler(null)
})

describe('worker-session (Story 13.3a)', () => {
  it('saves under twt.fw.* keys; loads only when all five are present; clears only its own keys', async () => {
    await ws.saveWorkerSession(session())
    expect([...store.keys()].filter((k) => k.startsWith('twt.fw.')).sort()).toEqual([
      'twt.fw.accessToken',
      'twt.fw.accessTokenExpiresAt',
      'twt.fw.fieldWorkerId',
      'twt.fw.pariwarId',
      'twt.fw.refreshToken',
    ])
    expect(await ws.loadWorkerSession()).toEqual(session())
    store.delete('twt.fw.pariwarId')
    expect(await ws.loadWorkerSession()).toBeNull()
    await ws.clearWorkerSession()
    expect([...store.keys()]).toEqual(['twt.accessToken'])
  })

  it('a fresh token is returned as is; ⛔ fetch', async () => {
    await ws.saveWorkerSession(session())
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    expect(await ws.getWorkerAccessToken()).toBe('at-1')
    expect(f).not.toHaveBeenCalled()
  })

  it('near expiry ⇒ ONE refresh for concurrent callers, the rotated pair saved; `force` refreshes a fresh token', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const f = vi.fn(async () => json(200, { ...session(FAR), accessToken: 'at-2', refreshToken: 'rt-2' }))
    vi.stubGlobal('fetch', f)
    const [a, b] = await Promise.all([ws.getWorkerAccessToken(), ws.getWorkerAccessToken()])
    expect([a, b]).toEqual(['at-2', 'at-2'])
    expect(f).toHaveBeenCalledTimes(1)
    expect(String((f.mock.calls[0] as unknown[])[0])).toMatch(/\/api\/v1\/field-worker\/auth\/token\/refresh$/)
    expect(store.get('twt.fw.refreshToken')).toBe('rt-2')
    f.mockResolvedValueOnce(json(200, { ...session(FAR), accessToken: 'at-3' }))
    expect(await ws.getWorkerAccessToken({ force: true })).toBe('at-3')
  })

  it('a refresh refused 403 field_worker.not_active ⇒ cleared + the REFUSAL handler (not the lost one)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(403, { error: { code: 'field_worker.not_active' } })))
    expect(await ws.getWorkerAccessToken()).toBeNull()
    expect(await ws.loadWorkerSession()).toBeNull()
    expect(notActive).toHaveBeenCalledTimes(1)
    expect(lost).not.toHaveBeenCalled()
    expect(store.get('twt.accessToken')).toBe('MEMBER')
  })

  it('any other 4xx ⇒ cleared + the LOST handler (⛔ the ratified line)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { error: { code: 'auth.invalid_refresh' } })))
    expect(await ws.getWorkerAccessToken()).toBeNull()
    expect(await ws.loadWorkerSession()).toBeNull()
    expect(lost).toHaveBeenCalledTimes(1)
    expect(notActive).not.toHaveBeenCalled()
  })

  it('a network error keeps the session (offline is not signed out); the still-valid stored token is used (round 2)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Network request failed')
    }))
    // NEAR is inside the 30 s skew window but has not expired: the refresh could not be reached, the token is still good.
    expect(await ws.getWorkerAccessToken()).toBe('at-1')
    expect(await ws.loadWorkerSession()).not.toBeNull()
    expect(lost).not.toHaveBeenCalled()
    expect(notActive).not.toHaveBeenCalled()
  })

})

describe('a transient refresh failure and the stored token (code review round 2, patch 1)', () => {
  const offline = () =>
    vi.fn(async () => {
      throw new TypeError('Network request failed')
    })

  it('NON-forced, the stored token not yet expired locally ⇒ the stored token, session kept', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', offline())
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'token', token: 'at-1' })
  })

  it('NON-forced, the stored token already EXPIRED locally ⇒ transient (⛔ a token the server would refuse)', async () => {
    await ws.saveWorkerSession(session(new Date(Date.now() - 1_000).toISOString()))
    vi.stubGlobal('fetch', offline())
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'transient' })
    expect(await ws.getWorkerAccessToken()).toBeNull()
    expect(await ws.loadWorkerSession()).not.toBeNull()
  })

  it('FORCED (after a 401 the stored token is the one the server just refused) ⇒ transient, ⛔ the stored token', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', offline())
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'transient' })
  })

  it('a DEAD refresh never falls back to the stored token, even when it is locally valid', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { error: { code: 'auth.invalid_refresh' } })))
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'dead' })
    expect(lost).toHaveBeenCalledTimes(1)
  })
})

describe('the three refresh outcomes (code review 2026-12-07)', () => {
  it('no stored session ⇒ none; a fresh token ⇒ token; ⛔ fetch for either', async () => {
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'none' })
    await ws.saveWorkerSession(session())
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'token', token: 'at-1' })
    expect(f).not.toHaveBeenCalled()
  })

  it('a renewed refresh ⇒ token, the rotated pair saved', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(200, { ...session(FAR), accessToken: 'at-2', refreshToken: 'rt-2' })))
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'token', token: 'at-2' })
    expect(store.get('twt.fw.refreshToken')).toBe('rt-2')
  })

  it.each([500, 502, 503])('a %i answer is TRANSIENT: the session is KEPT and no handler fires', async (status) => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(status, { error: { code: 'server.error' } })))
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'transient' })
    expect(await ws.loadWorkerSession()).toEqual(session(NEAR))
    expect(lost).not.toHaveBeenCalled()
    expect(notActive).not.toHaveBeenCalled()
  })

  it('a network error, and a 200 whose body is not a session, are TRANSIENT too (⛔ a wipe)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Network request failed')
    }))
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'transient' })
    vi.stubGlobal('fetch', vi.fn(async () => json(200, { accessToken: 'only-this' })))
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'transient' })
    expect(store.get('twt.fw.refreshToken')).toBe('rt-1')
    expect(lost).not.toHaveBeenCalled()
  })

  it('a refused refresh is DEAD and its handler fires ONCE — the caller raises nothing more', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(403, { error: { code: 'field_worker.not_active' } })))
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'dead' })
    expect(notActive).toHaveBeenCalledTimes(1)
    expect(lost).not.toHaveBeenCalled()
  })

  it('⭐ a 429 is TRANSIENT (Story 14.10, `2026-12-31-766` DL4): the session is KEPT, no handler fires, the next call tries again', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const f = vi.fn(async () => json(429, { error: { code: 'rate_limit.exceeded' } }))
    vi.stubGlobal('fetch', f)
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'transient' })
    expect(await ws.loadWorkerSession()).toEqual(session(NEAR))
    // Not forced, the stored token has not expired yet: it is used, as after a lost network.
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'token', token: 'at-1' })
    expect(f).toHaveBeenCalledTimes(2)
    expect(lost).not.toHaveBeenCalled()
    expect(notActive).not.toHaveBeenCalled()
  })

  it.each([400, 401, 403, 404, 409])('⛔ any other 4xx stays DEAD: %i clears the session and the lost handler fires', async (status) => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => json(status, { error: { code: 'auth.invalid_refresh' } })))
    expect(await ws.resolveWorkerAccessToken()).toEqual({ kind: 'dead' })
    expect(await ws.loadWorkerSession()).toBeNull()
    expect(lost).toHaveBeenCalledTimes(1)
    expect(notActive).not.toHaveBeenCalled()
  })

  it('an access token with NO refresh token is DEAD: cleared + the lost handler', async () => {
    await ws.saveWorkerSession(session(NEAR))
    store.delete('twt.fw.refreshToken')
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    expect(await ws.resolveWorkerAccessToken({ force: true })).toEqual({ kind: 'dead' })
    expect(f).not.toHaveBeenCalled()
    expect(lost).toHaveBeenCalledTimes(1)
    expect([...store.keys()].filter((k) => k.startsWith('twt.fw.'))).toEqual([])
  })
})

describe('a slow refresh (code review round 2, patch 3)', () => {
  afterEach(() => vi.useRealTimers())

  /** A fetch the test answers by hand; it records the `signal` it was given (an ABORT is only possible when there is one). */
  function slowFetch() {
    let settle!: (r: Response) => void
    const signals: Array<AbortSignal | undefined> = []
    const f = vi.fn((_url: unknown, init?: { signal?: AbortSignal }) => {
      signals.push(init?.signal)
      return new Promise<Response>((resolve, reject) => {
        settle = resolve
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
      })
    })
    return { f, signals, settle: (r: Response) => settle(r) }
  }

  it('the REGULAR refresh is never aborted: an answer 30 s late still SAVES the rotated pair (⛔ a forced re-login)', async () => {
    vi.useFakeTimers()
    await ws.saveWorkerSession(session(NEAR))
    const d = slowFetch()
    vi.stubGlobal('fetch', d.f)
    const pending = ws.resolveWorkerAccessToken({ force: true })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(d.signals).toEqual([undefined]) // no AbortSignal at all
    d.settle(json(200, { ...session(FAR), accessToken: 'at-2', refreshToken: 'rt-2' }))
    expect(await pending).toEqual({ kind: 'token', token: 'at-2' })
    expect(store.get('twt.fw.refreshToken')).toBe('rt-2')
    expect(lost).not.toHaveBeenCalled()
  })

  it('the SILENT refresh IS aborted at 15 s (its rotated pair is discarded, so an abort loses nothing) ⇒ null', async () => {
    vi.useFakeTimers()
    const d = slowFetch()
    vi.stubGlobal('fetch', d.f)
    const pending = ws.refreshWorkerAccessTokenSilently('rt-1')
    await vi.advanceTimersByTimeAsync(14_999)
    expect(d.signals[0]?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(d.signals[0]?.aborted).toBe(true)
    expect(await pending).toBeNull()
  })

  it('a refresh started under an EARLIER epoch is never joined by a LATER session (⛔ a stale answer for the new worker)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const first = slowFetch()
    vi.stubGlobal('fetch', first.f)
    const stale = ws.resolveWorkerAccessToken({ force: true })
    await vi.waitFor(() => expect(first.f).toHaveBeenCalledTimes(1))
    // Sign-out, then ANOTHER worker signs in: the epoch has moved twice.
    await ws.clearWorkerSession()
    await ws.saveWorkerSession({ ...session(NEAR), fieldWorkerId: 'w-2', accessToken: 'at-w2', refreshToken: 'rt-w2' })
    const second = slowFetch()
    vi.stubGlobal('fetch', second.f)
    const fresh = ws.resolveWorkerAccessToken({ force: true })
    await vi.waitFor(() => expect(second.f).toHaveBeenCalledTimes(1)) // a NEW fetch — it did not join the stale one
    expect(JSON.parse(String((second.f.mock.calls[0] as unknown[][])[1]!['body' as never]))).toEqual({ refreshToken: 'rt-w2' })
    // The stale one answers FIRST, while the new worker's refresh is still in flight: it saves nothing, raises nothing (the epoch) — and it
    // must NOT clear the new refresh's slot, so a later caller still JOINS the new refresh (one fetch, not two).
    first.settle(json(200, { ...session(FAR), accessToken: 'at-stale', refreshToken: 'rt-stale' }))
    expect(await stale).toEqual({ kind: 'dead' })
    expect(store.get('twt.fw.refreshToken')).toBe('rt-w2')
    const joined = ws.resolveWorkerAccessToken({ force: true })
    await new Promise((r) => setTimeout(r, 0))
    expect(second.f).toHaveBeenCalledTimes(1)
    second.settle(json(200, { ...session(FAR), fieldWorkerId: 'w-2', accessToken: 'at-w2b', refreshToken: 'rt-w2b' }))
    expect(await fresh).toEqual({ kind: 'token', token: 'at-w2b' })
    expect(await joined).toEqual({ kind: 'token', token: 'at-w2b' })
    expect(second.f).toHaveBeenCalledTimes(1)
    expect(store.get('twt.fw.refreshToken')).toBe('rt-w2b')
    expect(store.get('twt.fw.fieldWorkerId')).toBe('w-2')
    expect(lost).not.toHaveBeenCalled()
  })
})

describe('settleWorkerRefresh (code review round 2, patch 2)', () => {
  afterEach(() => vi.useRealTimers())

  it('no refresh in flight ⇒ resolves at once', async () => {
    await expect(ws.settleWorkerRefresh()).resolves.toBeUndefined()
  })

  it('waits for a refresh in flight to settle — and NOT for the whole bound', async () => {
    vi.useFakeTimers()
    await ws.saveWorkerSession(session(NEAR))
    let settle!: (r: Response) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (settle = r))))
    const refresh = ws.resolveWorkerAccessToken({ force: true })
    await vi.advanceTimersByTimeAsync(0)
    let settled = false
    const waiting = ws.settleWorkerRefresh().then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(5_000)
    expect(settled).toBe(false) // still waiting for the refresh
    settle(json(200, { ...session(FAR), accessToken: 'at-2', refreshToken: 'rt-2' }))
    await waiting
    expect(settled).toBe(true)
    expect(await refresh).toEqual({ kind: 'token', token: 'at-2' })
  })

  it('a PINNED refresh never holds it longer than 15 s', async () => {
    vi.useFakeTimers()
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)))
    void ws.resolveWorkerAccessToken({ force: true })
    await vi.advanceTimersByTimeAsync(0)
    let settled = false
    void ws.settleWorkerRefresh().then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(14_999)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(settled).toBe(true)
  })
})

describe('the session epoch (code review 2026-12-07)', () => {
  /** A fetch the test settles by hand; `reached` resolves once the refresh has actually called it. */
  function deferredFetch() {
    let settle!: (r: Response) => void
    const f = vi.fn(() => new Promise<Response>((r) => (settle = r)))
    return { f, settle: (r: Response) => settle(r), reached: () => vi.waitFor(() => expect(f).toHaveBeenCalled()) }
  }

  it('a refresh in flight when the session is CLEARED saves nothing and raises nothing (a slow refresh cannot undo Sign out)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const d = deferredFetch()
    vi.stubGlobal('fetch', d.f)
    const pending = ws.resolveWorkerAccessToken({ force: true })
    await d.reached()
    await ws.clearWorkerSession()
    d.settle(json(200, { ...session(FAR), accessToken: 'at-late', refreshToken: 'rt-late' }))
    expect(await pending).toEqual({ kind: 'dead' })
    expect([...store.keys()].filter((k) => k.startsWith('twt.fw.'))).toEqual([])
    expect(lost).not.toHaveBeenCalled()
    expect(notActive).not.toHaveBeenCalled()
  })

  it('another worker signing in while a refresh is in flight is NOT overwritten by it', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const d = deferredFetch()
    vi.stubGlobal('fetch', d.f)
    const pending = ws.resolveWorkerAccessToken({ force: true })
    await d.reached()
    await ws.saveWorkerSession({ ...session(FAR), fieldWorkerId: 'w-2', accessToken: 'at-w2', refreshToken: 'rt-w2' })
    d.settle(json(200, { ...session(FAR), accessToken: 'at-late', refreshToken: 'rt-late' }))
    expect(await pending).toEqual({ kind: 'dead' })
    expect(store.get('twt.fw.fieldWorkerId')).toBe('w-2')
    expect(store.get('twt.fw.refreshToken')).toBe('rt-w2')
  })

  it('a refusal that arrives after the session was cleared raises NOTHING (no refusal screen after a sign-out)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const d = deferredFetch()
    vi.stubGlobal('fetch', d.f)
    const pending = ws.resolveWorkerAccessToken({ force: true })
    await d.reached()
    await ws.clearWorkerSession()
    d.settle(json(403, { error: { code: 'field_worker.not_active' } }))
    expect(await pending).toEqual({ kind: 'dead' })
    expect(notActive).not.toHaveBeenCalled()
    expect(lost).not.toHaveBeenCalled()
  })
})

describe('the sign-out refresh (decision B, code review 2026-12-07)', () => {
  it('returns the new access token — and SAVES nothing: the stored pair is untouched', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const f = vi.fn(async () => json(200, { ...session(FAR), accessToken: 'at-2', refreshToken: 'rt-2' }))
    vi.stubGlobal('fetch', f)
    expect(await ws.refreshWorkerAccessTokenSilently('rt-1')).toBe('at-2')
    expect(JSON.parse(String((f.mock.calls[0] as unknown[][])[1]!['body' as never]))).toEqual({ refreshToken: 'rt-1' })
    expect(store.get('twt.fw.refreshToken')).toBe('rt-1')
    expect(store.get('twt.fw.accessToken')).toBe('at-1')
  })

  it.each([
    ['403 not_active', () => json(403, { error: { code: 'field_worker.not_active' } })],
    ['401', () => json(401, { error: { code: 'auth.invalid_refresh' } })],
    ['503', () => json(503, {})],
  ])('a %s answer ⇒ null, ⛔ a handler, ⛔ a clear', async (_name, answer) => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => answer()))
    expect(await ws.refreshWorkerAccessTokenSilently('rt-1')).toBeNull()
    expect(notActive).not.toHaveBeenCalled()
    expect(lost).not.toHaveBeenCalled()
    expect(await ws.loadWorkerSession()).not.toBeNull()
  })

  it('a network error ⇒ null', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Network request failed')
    }))
    expect(await ws.refreshWorkerAccessTokenSilently('rt-1')).toBeNull()
  })
})
