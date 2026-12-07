// Story 13.3a (Task 4.4; AC3) — the worker client wrapper: 403 `field_worker.not_active` ⇒ the refusal path (the ratified line); a 401 ⇒
// ONE forced refresh and ONE retry, then the lost path (⛔ the ratified line); anything else passes through untouched.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  me: vi.fn(),
  getToken: vi.fn(),
  notActive: vi.fn(async () => undefined),
  lost: vi.fn(async () => undefined),
}))

vi.mock('@twt/api-client', async () => {
  class ApiError extends Error {
    constructor(
      public readonly status: number,
      public readonly code: string,
    ) {
      super(code)
    }
  }
  return {
    ApiError,
    createFieldWorkerClient: () => ({ me: m.me, selectPariwar: vi.fn(), logout: vi.fn() }),
  }
})
vi.mock('../../lib/worker-session', () => ({
  getWorkerAccessToken: m.getToken,
  raiseWorkerNotActive: m.notActive,
  raiseWorkerSessionLost: m.lost,
}))

const { ApiError } = await import('@twt/api-client')
const { fieldWorkerApi } = await import('../../lib/field-worker-api')

const err = (status: number, code: string) => new (ApiError as unknown as new (s: number, c: string) => Error)(status, code)

beforeEach(() => {
  m.me.mockReset()
  m.getToken.mockReset()
  m.notActive.mockClear()
  m.lost.mockClear()
})

describe('field-worker-api (Story 13.3a)', () => {
  it('403 field_worker.not_active ⇒ the refusal path, ⛔ a retry', async () => {
    m.me.mockRejectedValueOnce(err(403, 'field_worker.not_active'))
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ code: 'field_worker.not_active' })
    expect(m.notActive).toHaveBeenCalledTimes(1)
    expect(m.lost).not.toHaveBeenCalled()
    expect(m.me).toHaveBeenCalledTimes(1)
  })

  it('another 403 (authz.forbidden) is ⛔ the refusal path', async () => {
    m.me.mockRejectedValueOnce(err(403, 'authz.forbidden'))
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ code: 'authz.forbidden' })
    expect(m.notActive).not.toHaveBeenCalled()
  })

  it('401 ⇒ ONE forced refresh and ONE retry that succeeds', async () => {
    m.me.mockRejectedValueOnce(err(401, 'auth.session_required')).mockResolvedValueOnce({ district: 'Patna', code: '123456' })
    m.getToken.mockResolvedValueOnce('fresh')
    await expect(fieldWorkerApi.me()).resolves.toEqual({ district: 'Patna', code: '123456' })
    expect(m.getToken).toHaveBeenCalledWith({ force: true })
    expect(m.me).toHaveBeenCalledTimes(2)
    expect(m.lost).not.toHaveBeenCalled()
  })

  it('401, the retry 401 too ⇒ the lost path (⛔ the ratified line)', async () => {
    m.me.mockRejectedValue(err(401, 'auth.session_required'))
    m.getToken.mockResolvedValueOnce('fresh')
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ status: 401 })
    expect(m.lost).toHaveBeenCalledTimes(1)
    expect(m.notActive).not.toHaveBeenCalled()
  })

  it('401 and no token after the forced refresh ⇒ the lost path, ⛔ a retry', async () => {
    m.me.mockRejectedValueOnce(err(401, 'auth.session_required'))
    m.getToken.mockResolvedValueOnce(null)
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ status: 401 })
    expect(m.lost).toHaveBeenCalledTimes(1)
    expect(m.me).toHaveBeenCalledTimes(1)
  })

  it('a network failure passes through untouched (the caller decides offline)', async () => {
    m.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    await expect(fieldWorkerApi.me()).rejects.toBeInstanceOf(TypeError)
    expect(m.notActive).not.toHaveBeenCalled()
    expect(m.lost).not.toHaveBeenCalled()
  })
})
