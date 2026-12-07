// Story 13.3a (Task 4.1; AC3, AC7) — the worker session module: its OWN SecureStore keys (the member's are never touched), the refresh
// rules (403 `field_worker.not_active` ⇒ the refusal; any other 4xx ⇒ the session is lost; a network error keeps the session), ONE refresh
// in flight, and `force`.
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

  it('a network error keeps the session (offline is not signed out)', async () => {
    await ws.saveWorkerSession(session(NEAR))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Network request failed')
    }))
    expect(await ws.getWorkerAccessToken()).toBeNull()
    expect(await ws.loadWorkerSession()).not.toBeNull()
    expect(lost).not.toHaveBeenCalled()
    expect(notActive).not.toHaveBeenCalled()
  })

  it('peekWorkerAccessToken never refreshes', async () => {
    await ws.saveWorkerSession(session(NEAR))
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    expect(await ws.peekWorkerAccessToken()).toBe('at-1')
    expect(f).not.toHaveBeenCalled()
  })
})
