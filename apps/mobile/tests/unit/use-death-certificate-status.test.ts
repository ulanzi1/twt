// @vitest-environment jsdom
// Story 6.44, code review (`2027-01-01-786` item 2) — the certificate read: bounded, and the phone's own "I just sent one" applied before the next read lands.
// The marker's rules are `death-certificate-view.test.ts`'s; here the REAL resolver runs behind a fake store and a fake client.
import { act, cleanup, renderHook } from '@testing-library/react'
import type { MemberDeathCertificateStatusResponse } from '@twt/contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ read: vi.fn<(id: string) => Promise<unknown>>(), marker: null as unknown, clear: vi.fn() }))
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove: () => undefined }) } }))
vi.mock('../../lib/claim-api', () => ({ claimApi: { getDeathCertificateStatus: (id: string) => mock.read(id) } }))
vi.mock('../../lib/filed-claim', () => ({ loadCertificatePendingMarker: () => mock.marker, clearCertificatePendingMarker: mock.clear }))

import { useDeathCertificateStatus } from '../../lib/use-death-certificate-status'
import { CALL_TIMEOUT_MS } from '../../lib/with-timeout'

const CLAIM = '11111111-1111-4111-8111-111111111111'
const MISSING = {
  status: 'missing', replacement_reason: null, replacement_allowed: false, upload_allowed: true, certificate_token: null, claim_live: true, reassurance: null, identity_check_waiting: false,
} as unknown as MemberDeathCertificateStatusResponse
const sentNow = () => ({ writtenAt: new Date().toISOString(), serverStatusAtWrite: 'missing', tokenAtWrite: null })
const turns = () => act(async () => { await vi.advanceTimersByTimeAsync(0) })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-01-01T06:00:00Z') })
  mock.read.mockReset()
  mock.clear.mockReset()
  mock.marker = null
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useDeathCertificateStatus', () => {
  it('⭐ a call that never settles is a failed read after the app’s usual limit, ⛔ "loading" for ever', async () => {
    mock.read.mockReturnValue(new Promise(() => undefined))
    const { result } = renderHook(() => useDeathCertificateStatus(CLAIM))
    await act(async () => { await vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS - 1) })
    expect(result.current.phase).toBe('loading')
    await act(async () => { await vi.advanceTimersByTimeAsync(1) })
    expect(result.current).toMatchObject({ phase: 'error', freshRead: null, notice: null })
  })

  it('⭐ an answer that comes after the limit still lands; one from an OLDER read does ⛔', async () => {
    let late!: (v: unknown) => void
    mock.read.mockReturnValueOnce(new Promise((resolve) => { late = resolve }))
    const { result } = renderHook(() => useDeathCertificateStatus(CLAIM))
    await act(async () => { await vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS) })
    expect(result.current.phase).toBe('error')
    await act(async () => { late(MISSING); await vi.advanceTimersByTimeAsync(0) })
    expect(result.current).toMatchObject({ phase: 'ready', freshRead: MISSING, notice: { status: 'missing' } })

    let older!: (v: unknown) => void
    mock.read.mockReturnValueOnce(new Promise((resolve) => { older = resolve }))
    act(() => void result.current.refetch())
    mock.read.mockResolvedValueOnce({ ...MISSING, status: 'accepted', upload_allowed: false })
    act(() => void result.current.refetch())
    await turns()
    await act(async () => { older(MISSING); await vi.advanceTimersByTimeAsync(0) })
    expect(result.current.notice).toMatchObject({ status: 'accepted' })
  })

  it('⭐ just sent one: the notice stops asking as soon as the page reads again, ⛔ only when the answer lands; the marker is ⛔ cleared by it', async () => {
    mock.read.mockResolvedValueOnce(MISSING)
    const { result } = renderHook(() => useDeathCertificateStatus(CLAIM))
    await turns()
    expect(result.current).toMatchObject({ phase: 'ready', notice: { status: 'missing', uploadAllowed: true } })
    mock.marker = sentNow()
    mock.read.mockReturnValueOnce(new Promise(() => undefined))
    act(() => void result.current.refetch())
    expect(result.current).toMatchObject({ phase: 'loading', freshRead: MISSING, notice: { status: 'awaiting_review', uploadAllowed: false } })
    expect(mock.clear).not.toHaveBeenCalled()
  })

  it('⛔ marker ⇒ the notice stands while the page reads again; ⛔ read yet ⇒ ⛔ notice, marker or not', async () => {
    mock.read.mockResolvedValueOnce(MISSING)
    const { result } = renderHook(() => useDeathCertificateStatus(CLAIM))
    await turns()
    mock.read.mockReturnValue(new Promise(() => undefined))
    act(() => void result.current.refetch())
    expect(result.current).toMatchObject({ phase: 'loading', notice: { status: 'missing', uploadAllowed: true } })
    mock.marker = sentNow()
    const fresh = renderHook(() => useDeathCertificateStatus(CLAIM))
    expect(fresh.result.current).toMatchObject({ phase: 'loading', freshRead: null, notice: null })
  })
})
