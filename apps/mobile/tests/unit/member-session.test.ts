// Story 14.10 (AC5; `2026-12-31-766` DL4) — the member's session when a renewal is refused. Until now no test RAN this file, they only read
// its text (`link-target.test.ts`). The real `lib/session`, and the real api client over a counted `fetch`; only the phone's store is a stand-in.
//   · 429: too many requests from this address. The session stays, nobody is sent to sign-in, and no request goes out without a token.
//   · every other 4xx: the token is dead, as before. A lost network and a 5xx: `null`, as before.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, string>())
// ⚠ The api client keeps the `fetch` it finds when it is made, so this one is in place before that. ⛔ Not `vi.stubGlobal` in a test: the
// session would use the stub and the client the real network, and "no request went out" would pass by itself.
const net = vi.hoisted(() => {
  const now: { answer: (...args: unknown[]) => unknown } = { answer: () => undefined }
  globalThis.fetch = (async (...args: unknown[]) => now.answer(...args)) as unknown as typeof fetch
  return now
})
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => store.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => {
    store.set(k, v)
  },
  deleteItemAsync: async (k: string) => {
    store.delete(k)
  },
}))

const session = await import('../../lib/session')
const { memberAuth } = await import('../../lib/member-api')

const at = (ms: number) => new Date(Date.now() + ms).toISOString()
const FAR = at(10 * 60_000)
/** Inside the last 30 seconds: renewed before use, and still good. */
const NEAR = at(15_000)
const PAST = at(-1_000)
const stored = (accessTokenExpiresAt: string) => ({ accessToken: 'at-1', accessTokenExpiresAt, refreshToken: 'rt-1', memberId: 'm-1', pariwarId: 'p-1' })

const json = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, statusText: '', json: async () => body }) as unknown as Response
const LIMITED = () => json(429, { error: { code: 'rate_limit.exceeded' } })
const urls = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map((call) => String((call as unknown[])[0]).replace(/^.*\/api\/v1/, ''))

let terminated: ReturnType<typeof vi.fn>
let rejected: ReturnType<typeof vi.fn>
beforeEach(() => {
  store.clear()
  terminated = vi.fn()
  rejected = vi.fn()
  session.setTerminatedDuringRefreshHandler(terminated)
  session.setRefreshRejectedHandler(rejected)
})
afterEach(() => {
  session.setTerminatedDuringRefreshHandler(null)
  session.setRefreshRejectedHandler(null)
})

function answers(...all: Array<() => Response>) {
  let n = 0
  const f = vi.fn(async () => all[Math.min(n++, all.length - 1)]!())
  net.answer = f
  return f
}

describe('a renewal refused with 429', () => {
  it('⭐ keeps the stored session and calls neither handler', async () => {
    await session.saveSession(stored(PAST))
    answers(LIMITED)
    await expect(session.getAccessToken()).rejects.toBeInstanceOf(TypeError)
    expect(await session.loadSession()).toEqual(stored(PAST))
    expect(rejected).not.toHaveBeenCalled()
    expect(terminated).not.toHaveBeenCalled()
  })

  it('the stored token is used while it has time left', async () => {
    await session.saveSession(stored(at(15_000)))
    const f = answers(LIMITED)
    expect(await session.getAccessToken()).toBe('at-1')
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('⛔ a token with only a few seconds left is not used: it could lapse on the way and get a 401', async () => {
    await session.saveSession(stored(at(3_000)))
    const f = answers(LIMITED)
    await expect(session.getAccessToken()).rejects.toBeInstanceOf(TypeError)
    expect(urls(f)).toEqual(['/member/auth/token/refresh'])
  })

  it.each(['', 'not-a-date'])('⛔ a token whose end is not known (%j) is not used', async (expiresAt) => {
    await session.saveSession(stored(expiresAt))
    answers(LIMITED)
    await expect(session.getAccessToken()).rejects.toBeInstanceOf(TypeError)
  })

  it('⭐ no request goes out without a token, and the caller sees no `ApiError` (the screens take that for a lost network)', async () => {
    await session.saveSession(stored(PAST))
    const f = answers(LIMITED)
    await expect(memberAuth.memberContributionAttest({ tr: 'tr-1', utr: '512345678901' })).rejects.toBeInstanceOf(TypeError)
    expect(urls(f)).toEqual(['/member/auth/token/refresh'])
  })

  it('control: with a good token the same call does go out, and carries it', async () => {
    await session.saveSession(stored(FAR))
    const f = answers(() => json(401, { error: { code: 'auth.session_required' } }))
    await expect(memberAuth.memberContributionAttest({ tr: 'tr-1', utr: '512345678901' })).rejects.toMatchObject({ status: 401 })
    expect(urls(f)).toEqual(['/member/contribution/attest'])
    expect((f.mock.calls[0] as unknown as [string, { headers: Record<string, string> }])[1].headers['authorization']).toBe('Bearer at-1')
  })

  it('⭐ two calls at once share ONE refused renewal, and both throw', async () => {
    await session.saveSession(stored(PAST))
    const f = answers(LIMITED)
    const both = await Promise.allSettled([session.getAccessToken(), session.getAccessToken()])
    expect(both.map((r) => r.status === 'rejected' && r.reason instanceof TypeError)).toEqual([true, true])
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('the next call tries again, and the renewed session is saved', async () => {
    await session.saveSession(stored(PAST))
    const f = answers(LIMITED, () => json(200, { ...stored(FAR), accessToken: 'at-2', refreshToken: 'rt-2' }))
    await expect(session.getAccessToken()).rejects.toBeInstanceOf(TypeError)
    expect(await session.getAccessToken()).toBe('at-2')
    expect(f).toHaveBeenCalledTimes(2)
    expect(await session.loadSession()).toEqual({ ...stored(FAR), accessToken: 'at-2', refreshToken: 'rt-2' })
  })
})

describe('every other answer, as before', () => {
  it.each([400, 401, 403, 404, 409])('⛔ a %i ends the session: cleared, `null`, the sign-in handler called', async (status) => {
    await session.saveSession(stored(NEAR))
    answers(() => json(status, { error: { code: 'auth.invalid_refresh' } }))
    expect(await session.getAccessToken()).toBeNull()
    expect(await session.loadSession()).toBeNull()
    expect(rejected).toHaveBeenCalledTimes(1)
    expect(terminated).not.toHaveBeenCalled()
  })

  it('a termination is told first, then the sign-in handler', async () => {
    await session.saveSession(stored(PAST))
    answers(() => json(403, { error: { code: 'auth.member_terminated', details: { ground_label_key: 'ground.x', banned: true } } }))
    expect(await session.getAccessToken()).toBeNull()
    expect(terminated).toHaveBeenCalledWith({ groundLabelKey: 'ground.x', effectiveAt: undefined, hasFurtherCommunication: false, banned: true })
    expect(terminated.mock.invocationCallOrder[0]!).toBeLessThan(rejected.mock.invocationCallOrder[0]!)
    expect(await session.loadSession()).toBeNull()
  })

  it.each<[string, () => Response]>([
    ['a 500', () => json(500, {})],
    ['a 503', () => json(503, {})],
    ['a lost network', () => {
      throw new TypeError('Network request failed')
    }],
  ])('%s: `null`, and the session stays', async (_what, answer) => {
    await session.saveSession(stored(NEAR))
    answers(answer)
    expect(await session.getAccessToken()).toBeNull()
    expect(await session.loadSession()).toEqual(stored(NEAR))
    expect(rejected).not.toHaveBeenCalled()
  })

  it('a good token is given without asking; without a session there is none', async () => {
    const f = answers(LIMITED)
    expect(await session.getAccessToken()).toBeNull()
    await session.saveSession(stored(FAR))
    expect(await session.getAccessToken()).toBe('at-1')
    expect(f).not.toHaveBeenCalled()
  })
})
