// Story 13.3a (Task 4.4; AC3) — the worker client wrapper: 403 `field_worker.not_active` ⇒ the refusal path (the ratified line); a 401 ⇒
// ONE forced refresh and ONE retry, then the lost path (⛔ the ratified line); anything else passes through untouched. Code review
// 2026-12-07: what the forced refresh FOUND decides — a dead session was already raised by the refresh (⛔ a second raise); a TRANSIENT
// failure (network, 5xx) keeps the session and throws a NETWORK-CLASS error (round 2: the home then shows the SAVED code with the offline
// line — ⛔ a sign-out, ⛔ a wipe, ⛔ the original 401, which the home reads as "failed, never offline"); a refresh that outlasts its bound
// throws the `CallTimeoutError` (the refresh itself is not aborted). The REAL `fieldWorkerApi.logout` is bounded at 15 s too.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  me: vi.fn(),
  logout: vi.fn(),
  getToken: vi.fn(),
  resolve: vi.fn(),
  notActive: vi.fn(async () => undefined),
  lost: vi.fn(async () => undefined),
  people: vi.fn(),
  epoch: 7,
  // Story 13.3c — the visit calls (a mock EXTENSION, Task 4.1).
  visits: vi.fn(),
  planVisit: vi.fn(),
  changeVisit: vi.fn(),
  completeVisit: vi.fn(),
  cancelVisit: vi.fn(),
  uploadPhoto: vi.fn(),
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
    createFieldWorkerClient: () => ({
      me: m.me,
      people: m.people,
      selectPariwar: vi.fn(),
      logout: m.logout,
      visits: m.visits,
      planVisit: m.planVisit,
      changeVisit: m.changeVisit,
      completeVisit: m.completeVisit,
      cancelVisit: m.cancelVisit,
      uploadRegistrationPhoto: m.uploadPhoto,
    }),
  }
})
vi.mock('../../lib/worker-session', () => ({
  getWorkerAccessToken: m.getToken,
  resolveWorkerAccessToken: m.resolve,
  raiseWorkerNotActive: m.notActive,
  raiseWorkerSessionLost: m.lost,
  // Story 13.3b (AC13) — the epoch a guarded call captures at its START.
  currentWorkerSessionEpoch: () => m.epoch,
}))

const { ApiError } = await import('@twt/api-client')
const { fieldWorkerApi } = await import('../../lib/field-worker-api')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const { trackUpload, uploadIsOut, workerPhotoScope } = await import('../../lib/unsettled-uploads')

const err = (status: number, code: string) => new (ApiError as unknown as new (s: number, c: string) => Error)(status, code)

beforeEach(() => {
  m.me.mockReset()
  m.logout.mockReset()
  m.getToken.mockReset()
  m.resolve.mockReset()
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
    m.resolve.mockResolvedValueOnce({ kind: 'token', token: 'fresh' })
    await expect(fieldWorkerApi.me()).resolves.toEqual({ district: 'Patna', code: '123456' })
    expect(m.resolve).toHaveBeenCalledWith({ force: true })
    expect(m.me).toHaveBeenCalledTimes(2)
    expect(m.lost).not.toHaveBeenCalled()
  })

  it('401, the retry 401 too ⇒ the lost path (⛔ the ratified line)', async () => {
    m.me.mockRejectedValue(err(401, 'auth.session_required'))
    m.resolve.mockResolvedValueOnce({ kind: 'token', token: 'fresh' })
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ status: 401 })
    expect(m.lost).toHaveBeenCalledTimes(1)
    expect(m.notActive).not.toHaveBeenCalled()
  })

  it('401 and NO stored session at all ⇒ the lost path, ⛔ a retry', async () => {
    m.me.mockRejectedValueOnce(err(401, 'auth.session_required'))
    m.resolve.mockResolvedValueOnce({ kind: 'none' })
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ status: 401 })
    expect(m.lost).toHaveBeenCalledTimes(1)
    expect(m.me).toHaveBeenCalledTimes(1)
  })

  it('401 and the forced refresh found the session DEAD ⇒ the original 401, ⛔ a second raise (the refresh already raised), ⛔ a retry', async () => {
    m.me.mockRejectedValueOnce(err(401, 'auth.session_required'))
    m.resolve.mockResolvedValueOnce({ kind: 'dead' })
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ status: 401 })
    expect(m.lost).not.toHaveBeenCalled()
    expect(m.notActive).not.toHaveBeenCalled()
    expect(m.me).toHaveBeenCalledTimes(1)
  })

  it('401 and the forced refresh only TRANSIENTLY failed (network, 5xx) ⇒ a NETWORK-CLASS error (the home shows the SAVED code), the session KEPT — ⛔ a sign-out, ⛔ the 401', async () => {
    m.me.mockRejectedValueOnce(err(401, 'auth.session_required'))
    m.resolve.mockResolvedValueOnce({ kind: 'transient' })
    const e = await fieldWorkerApi.me().then(
      () => null,
      (x: unknown) => x,
    )
    expect(e).toBeInstanceOf(TypeError) // what `isOfflineFailure` reads as offline
    expect((e as { status?: number }).status).toBeUndefined() // ⛔ the original ApiError(401), which the home reads as "failed, never offline"
    expect(m.lost).not.toHaveBeenCalled()
    expect(m.notActive).not.toHaveBeenCalled()
    expect(m.me).toHaveBeenCalledTimes(1)
  })

  it('401 and the forced refresh HANGS ⇒ bounded at 15 s: the CallTimeoutError (offline-class), the session kept', async () => {
    vi.useFakeTimers()
    try {
      m.me.mockRejectedValueOnce(err(401, 'auth.session_required'))
      m.resolve.mockReturnValueOnce(new Promise(() => undefined))
      const result = fieldWorkerApi.me().then(
        () => 'resolved',
        (e: unknown) => e,
      )
      await vi.advanceTimersByTimeAsync(15_000)
      expect(await result).toBeInstanceOf(CallTimeoutError)
      expect(m.lost).not.toHaveBeenCalled()
      expect(m.me).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('401 and the refresh itself FAILS (the store threw) ⇒ the original 401 stands, the session kept', async () => {
    m.me.mockRejectedValueOnce(err(401, 'auth.session_required'))
    m.resolve.mockRejectedValueOnce(new Error('secure store read failed'))
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ status: 401 })
    expect(m.lost).not.toHaveBeenCalled()
  })

  it('the REAL logout is bounded at 15 s: a client that never settles ⇒ a CallTimeoutError, with the STORED token passed through', async () => {
    vi.useFakeTimers()
    try {
      m.logout.mockReturnValueOnce(new Promise(() => undefined))
      const result = fieldWorkerApi.logout('stored-token').then(
        () => 'resolved',
        (e: unknown) => e,
      )
      await vi.advanceTimersByTimeAsync(14_999)
      expect(m.logout).toHaveBeenCalledWith('stored-token')
      await vi.advanceTimersByTimeAsync(1)
      expect(await result).toBeInstanceOf(CallTimeoutError)
    } finally {
      vi.useRealTimers()
    }
  })

  it('a network failure passes through untouched (the caller decides offline)', async () => {
    m.me.mockRejectedValueOnce(new TypeError('Network request failed'))
    await expect(fieldWorkerApi.me()).rejects.toBeInstanceOf(TypeError)
    expect(m.notActive).not.toHaveBeenCalled()
    expect(m.lost).not.toHaveBeenCalled()
  })

  // ── Story 13.3b (Task 4.1; AC13) — the epoch captured at the START of the call rides every raise ──
  it('13.3b — a refusal raises WITH the epoch captured when the call started (a stale one is a no-op in worker-session)', async () => {
    m.epoch = 7
    m.me.mockImplementationOnce(async () => {
      m.epoch = 8 // another query's refusal cleared the session while this call was in flight
      throw err(403, 'field_worker.not_active')
    })
    await expect(fieldWorkerApi.me()).rejects.toMatchObject({ code: 'field_worker.not_active' })
    expect(m.notActive).toHaveBeenCalledWith(7)
    m.epoch = 7
  })

  it('13.3b — people(cursor) runs through the same wrapper (the cursor passed through; a 403 raises with the epoch)', async () => {
    m.people.mockResolvedValueOnce({ items: [], nextCursor: null })
    await expect(fieldWorkerApi.people('c-2')).resolves.toEqual({ items: [], nextCursor: null })
    expect(m.people).toHaveBeenCalledWith('c-2')
    m.people.mockRejectedValueOnce(err(403, 'field_worker.not_active'))
    await expect(fieldWorkerApi.people()).rejects.toMatchObject({ code: 'field_worker.not_active' })
    expect(m.notActive).toHaveBeenLastCalledWith(7)
  })
})

describe('field-worker-api — the visit plan (Story 13.3c, Task 4.1; AC9)', () => {
  const visit = { visitId: 'v-1', plannedOn: '2026-12-10', kind: 'other', expectedPeople: 1, status: 'planned', metPeople: null }
  beforeEach(() => {
    for (const f of [m.visits, m.planVisit, m.changeVisit, m.completeVisit, m.cancelVisit]) f.mockReset()
  })

  it('each call reaches the client with its arguments, through workerCall', async () => {
    m.visits.mockResolvedValueOnce({ items: [visit], nextCursor: null })
    m.planVisit.mockResolvedValueOnce({ visit })
    m.changeVisit.mockResolvedValueOnce({ visit })
    m.completeVisit.mockResolvedValueOnce({ visit: { ...visit, status: 'done', metPeople: 4 } })
    m.cancelVisit.mockResolvedValueOnce({ visit: { ...visit, status: 'cancelled' } })
    const fields = { plannedOn: '2026-12-10', kind: 'other', expectedPeople: 1 } as const
    await fieldWorkerApi.visits('past', 'c-1')
    await fieldWorkerApi.planVisit(fields, 'k-1')
    await fieldWorkerApi.changeVisit('v-1', fields, 'k-2')
    await fieldWorkerApi.completeVisit('v-1', 4, 'k-3')
    await fieldWorkerApi.cancelVisit('v-1', 'k-4')
    expect(m.visits).toHaveBeenCalledWith('past', 'c-1')
    expect(m.planVisit).toHaveBeenCalledWith(fields, 'k-1')
    expect(m.changeVisit).toHaveBeenCalledWith('v-1', fields, 'k-2')
    expect(m.completeVisit).toHaveBeenCalledWith('v-1', { metPeople: 4 }, 'k-3')
    expect(m.cancelVisit).toHaveBeenCalledWith('v-1', 'k-4')
  })

  it('a write answered 401 is refreshed ONCE and resent with the SAME key (the server replays a recorded answer)', async () => {
    m.planVisit.mockRejectedValueOnce(err(401, 'auth.session_required')).mockResolvedValueOnce({ visit })
    m.resolve.mockResolvedValueOnce({ kind: 'token', token: 'fresh' })
    await fieldWorkerApi.planVisit({ plannedOn: '2026-12-10', kind: 'other', expectedPeople: 1 }, 'k-same')
    expect(m.planVisit.mock.calls.map((c) => c[1])).toEqual(['k-same', 'k-same'])
  })

  it('a write answered 403 not_active takes the refusal path (13.3a’s, unchanged)', async () => {
    m.cancelVisit.mockRejectedValueOnce(err(403, 'field_worker.not_active'))
    await expect(fieldWorkerApi.cancelVisit('v-1', 'k')).rejects.toMatchObject({ code: 'field_worker.not_active' })
    expect(m.notActive).toHaveBeenCalledTimes(1)
  })
})

describe('a photo of someone’s registration (Story 13.9a, AC12)', () => {
  it('⭐ a send given up on at two minutes is still OUT until the request itself settles (BigDev 2026-12-31, 1A)', async () => {
    vi.useFakeTimers()
    try {
      let answer!: () => void
      m.getToken.mockResolvedValue('t')
      m.uploadPhoto.mockReset().mockImplementation(() => new Promise<void>((r) => { answer = r }))
      const result = fieldWorkerApi.uploadRegistrationPhoto('d-9', 'selfie', new FormData(), 'key-9').catch((e: unknown) => e)
      await vi.advanceTimersByTimeAsync(121_000)
      expect(await result).toBeInstanceOf(CallTimeoutError)
      expect([uploadIsOut(workerPhotoScope('d-9', 'selfie')), uploadIsOut(workerPhotoScope('d-9', 'pan_card'))]).toEqual([true, false])
      answer()
      await vi.advanceTimersByTimeAsync(0)
      expect(uploadIsOut(workerPhotoScope('d-9', 'selfie'))).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('the send stays OUT between a refused first try and its resend, while the token is renewed', async () => {
    let renewed!: (v: unknown) => void
    m.getToken.mockResolvedValue('t')
    m.uploadPhoto.mockReset().mockRejectedValueOnce(err(401, 'auth.session_required')).mockResolvedValue({})
    m.resolve.mockReset().mockImplementationOnce(() => new Promise((r) => { renewed = r }))
    const sent = fieldWorkerApi.uploadRegistrationPhoto('d-8', 'selfie', new FormData(), 'key-8')
    await new Promise((r) => setTimeout(r, 0))
    expect(uploadIsOut(workerPhotoScope('d-8', 'selfie'))).toBe(true)
    renewed({ kind: 'token', token: 'fresh' })
    await sent
    await new Promise((r) => setTimeout(r, 0))
    expect(uploadIsOut(workerPhotoScope('d-8', 'selfie'))).toBe(false)
  })

  it('a send that succeeds releases the abandoned one under the SAME key, ⛔ another key’s; a refused one releases only itself', async () => {
    const hang = () => new Promise<void>(() => undefined)
    const scope = workerPhotoScope('d-7', 'selfie')
    const tick = () => new Promise((r) => setTimeout(r, 0))
    void trackUpload(scope, hang(), 'k-1')
    await trackUpload(scope, Promise.reject(new Error('refused')), 'k-1').catch(() => undefined)
    await tick()
    expect(uploadIsOut(scope)).toBe(true)
    await trackUpload(scope, Promise.resolve(), 'k-2')
    await tick()
    expect(uploadIsOut(scope)).toBe(true)
    await trackUpload(scope, Promise.resolve(), 'k-1')
    await tick()
    expect(uploadIsOut(scope)).toBe(false)
  })

  it('has two minutes, ⛔ the fifteen seconds of every other call — also after a refresh; then a CallTimeoutError', async () => {
    vi.useFakeTimers()
    try {
      const form = new FormData()
      m.uploadPhoto.mockReset().mockRejectedValueOnce(err(401, 'auth.session_required')).mockImplementation(() => new Promise(() => undefined))
      m.resolve.mockResolvedValue({ kind: 'token', token: 'fresh' })
      const result = fieldWorkerApi.uploadRegistrationPhoto('d-1', 'selfie', form, 'key-1').catch((e: unknown) => e)
      let ended = false
      void result.then(() => { ended = true })
      await vi.advanceTimersByTimeAsync(119_000)
      expect(ended).toBe(false)
      expect(m.uploadPhoto.mock.calls).toEqual([['d-1', 'selfie', form, 'key-1'], ['d-1', 'selfie', form, 'key-1']])
      await vi.advanceTimersByTimeAsync(2_000)
      expect(await result).toBeInstanceOf(CallTimeoutError)
    } finally {
      vi.useRealTimers()
    }
  })
})
