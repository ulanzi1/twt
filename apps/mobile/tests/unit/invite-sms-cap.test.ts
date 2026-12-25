// Story 13.7 (Task 4; AC4; QE6 A) — the SMS cap kept on this phone: 100 composer openings per account per IST day.
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))

import { INVITE_SMS_DAILY_CAP, inviteSmsKey, isInviteSmsCapMet, recordInviteSmsOpened } from '../../lib/invite-sms-cap'
import { msUntilNextIstMidnight, todayInIst } from '../../lib/ist-day'
import { msUntilNextIstMidnight as fromSnapshot } from '../../lib/field-worker-people-snapshot'
import { todayInIst as fromPeerRequest } from '../../lib/peer-request'

const memory = () => {
  const map = new Map<string, string>()
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) }
}
// 23:59:30 IST on 24 December = 18:29:30 UTC — still 24 December in both; 00:00 IST is 18:30 UTC, when UTC has ⛔ turned over.
const LATE = new Date('2026-12-24T18:29:30.000Z')
const NEXT = new Date('2026-12-24T18:30:00.000Z')

describe('the cap', () => {
  it('met at the 100th opening, ⛔ the 99th; free again at 00:00 IST (⛔ UTC midnight)', () => {
    const s = memory()
    for (let i = 0; i < INVITE_SMS_DAILY_CAP - 1; i += 1) recordInviteSmsOpened('a', LATE, s)
    expect(isInviteSmsCapMet('a', LATE, s)).toBe(false)
    recordInviteSmsOpened('a', LATE, s)
    expect(isInviteSmsCapMet('a', LATE, s)).toBe(true)
    expect(isInviteSmsCapMet('a', NEXT, s)).toBe(false)
    recordInviteSmsOpened('a', NEXT, s)
    expect(JSON.parse(s.map.get(inviteSmsKey('a'))!)).toEqual({ date: '2026-12-25', count: 1 }) // a date and a number, ⛔ else
  })
  it('per account', () => {
    const s = memory()
    for (let i = 0; i < INVITE_SMS_DAILY_CAP; i += 1) recordInviteSmsOpened('a', LATE, s)
    expect(isInviteSmsCapMet('a', LATE, s)).toBe(true)
    expect(isInviteSmsCapMet('b', LATE, s)).toBe(false)
  })
  it.each([
    ['not JSON', '{'],
    ['null', 'null'],
    ['an array', '[]'],
    ['a future date (the clock was ahead)', JSON.stringify({ date: '2026-12-26', count: 100 })],
    ['a count that is ⛔ a whole number', JSON.stringify({ date: '2026-12-24', count: '100' })],
    ['a fraction', JSON.stringify({ date: '2026-12-24', count: 100.5 })],
    ['a negative count', JSON.stringify({ date: '2026-12-24', count: -5 })],
  ])('%s counts as 0 — and the next opening writes a clean 1', (_label, raw) => {
    const s = memory()
    s.map.set(inviteSmsKey('a'), raw)
    expect(isInviteSmsCapMet('a', LATE, s)).toBe(false)
    recordInviteSmsOpened('a', LATE, s)
    expect(JSON.parse(s.map.get(inviteSmsKey('a'))!)).toEqual({ date: '2026-12-24', count: 1 })
  })
  it('a storage that throws: ⛔ met, ⛔ an error', () => {
    const boom = () => {
      throw new Error('storage')
    }
    const s = { getItem: boom, setItem: boom, removeItem: boom }
    expect(isInviteSmsCapMet('a', LATE, s)).toBe(false)
    expect(() => recordInviteSmsOpened('a', LATE, s)).not.toThrow()
  })
})

describe('the IST day — ONE copy, re-exported where it was', () => {
  it('the old names are the same functions', () => {
    expect(fromPeerRequest).toBe(todayInIst)
    expect(fromSnapshot).toBe(msUntilNextIstMidnight)
  })
  it('30 s before midnight IST; a whole day at midnight', () => {
    expect(msUntilNextIstMidnight(LATE)).toBe(30_000)
    expect(msUntilNextIstMidnight(NEXT)).toBe(86_400_000)
  })
})
