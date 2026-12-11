// Story 13.3a (Task 5.5; AC10) — the worker's offline snapshot: 24 hours, the negative-age guard (a `writtenAt` in the future is
// expired), malformed ⇒ gone, the district and the code ONLY; the offline rule (TypeError | CallTimeoutError — nothing else); the
// "last updated" time in Latin digits.
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))

const s = await import('../../lib/field-worker-snapshot')
const { CallTimeoutError } = await import('../../lib/with-timeout')

function memory() {
  const map = new Map<string, string>()
  return { map, storage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) } }
}

const NOW = Date.parse('2026-12-07T10:00:00.000Z')

describe('field worker snapshot (Story 13.3a)', () => {
  // Story 13.3b — EDITED BY NAME: the snapshot now also carries `counts` (null when the answer has none).
  it('writes the district, the code and the counts only, under the worker’s own key', () => {
    const { map, storage } = memory()
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', extra: 'x' } as never, new Date(NOW), storage)
    expect([...map.keys()]).toEqual(['field-worker-home:w-1'])
    expect(JSON.parse(map.get('field-worker-home:w-1')!)).toEqual({ writtenAt: '2026-12-07T10:00:00.000Z', data: { district: 'Patna', code: '123456', counts: null } })
  })

  it('fresh for 24 hours, expired at 24 h, and a FUTURE writtenAt is expired (the negative-age guard); stale ones are removed', () => {
    const { map, storage } = memory()
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456' }, new Date(NOW), storage)
    expect(s.readFieldWorkerSnapshot('w-1', NOW + 23 * 3600_000, storage)?.data).toEqual({ district: 'Patna', code: '123456', counts: null }) // 13.3b: counts
    expect(s.readFieldWorkerSnapshot('w-1', NOW + 24 * 3600_000, storage)).toBeNull()
    expect(map.size).toBe(0)
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456' }, new Date(NOW + 60_000), storage)
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)).toBeNull()
  })

  it('malformed ⇒ null and removed; another worker’s key is never read', () => {
    const { map, storage } = memory()
    map.set('field-worker-home:w-1', '{not json')
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)).toBeNull()
    expect(map.size).toBe(0)
    s.writeFieldWorkerSnapshot('w-2', { district: 'Gaya', code: '654321' }, new Date(NOW), storage)
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)).toBeNull()
  })

  it.each(['null', '123', '"text"', 'true', '[]'])('a stored JSON value that is not a snapshot (%s) ⇒ null and removed, ⛔ a throw (a literal null used to crash the home on every launch)', (raw) => {
    const { map, storage } = memory()
    map.set('field-worker-home:w-1', raw)
    expect(() => s.readFieldWorkerSnapshot('w-1', NOW, storage)).not.toThrow()
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)).toBeNull()
    expect(map.size).toBe(0)
  })

  it('clear removes it', () => {
    const { map, storage } = memory()
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456' }, new Date(NOW), storage)
    s.clearFieldWorkerSnapshot('w-1', storage)
    expect(map.size).toBe(0)
  })

  it('offline = TypeError or CallTimeoutError ONLY (a SyntaxError, a schema error or an API answer is not)', () => {
    expect(s.isOfflineFailure(new TypeError('Network request failed'))).toBe(true)
    expect(s.isOfflineFailure(new CallTimeoutError())).toBe(true)
    expect(s.isOfflineFailure(new SyntaxError('Unexpected token <'))).toBe(false)
    expect(s.isOfflineFailure(new Error('schema'))).toBe(false)
    expect(s.isOfflineFailure({ status: 403, code: 'field_worker.not_active' })).toBe(false)
  })

  it('the "last updated" time uses Latin digits in Hindi and English', () => {
    for (const locale of ['hi', 'en']) {
      const out = s.formatUpdatedAt(new Date(NOW), locale)
      expect(out, locale).toMatch(/[0-9]/)
      expect(out, locale).not.toMatch(/[०-९]/)
    }
  })

  it('a snapshot from an EARLIER calendar day shows the date as well as the time; one from today shows the time only', () => {
    // Local calendar dates (the worker reads "today" on the phone's clock): built from parts, so the test is timezone-independent.
    const written = new Date(2026, 11, 7, 10, 0)
    const sameDay = new Date(2026, 11, 7, 18, 30)
    const nextMorning = new Date(2026, 11, 8, 9, 0)
    for (const locale of ['hi', 'en']) {
      const today = s.formatUpdatedAt(written, locale, sameDay)
      const earlier = s.formatUpdatedAt(written, locale, nextMorning)
      expect(today, locale).not.toMatch(/Dec|दिस/)
      expect(earlier, locale).toMatch(/7/)
      expect(earlier.length, locale).toBeGreaterThan(today.length)
      expect(earlier, locale).not.toMatch(/[०-९]/)
      expect(today, locale).not.toMatch(/[०-९]/)
    }
    expect(s.formatUpdatedAt(written, 'en', nextMorning)).toMatch(/Dec/)
  })

  it('a snapshot from the day BEFORE crosses midnight: 23:30 read at 00:10 carries the date', () => {
    const written = new Date(2026, 11, 7, 23, 30)
    const justAfterMidnight = new Date(2026, 11, 8, 0, 10)
    expect(s.formatUpdatedAt(written, 'en', justAfterMidnight)).toMatch(/Dec/)
    expect(s.formatUpdatedAt(written, 'en', new Date(2026, 11, 7, 23, 59))).not.toMatch(/Dec/)
  })

  it('the query key is the worker’s own', () => {
    expect(s.fieldWorkerHomeQueryKey('w-1')).toEqual(['field-worker', 'w-1', 'me'])
  })

  // ── Story 13.3b (Task 3.2; AC10) ──
  it('13.3b — the counts are copied FIELD BY FIELD (extra keys dropped); a 13.3a-shaped entry (no counts) reads as counts: null, ⛔ malformed', () => {
    const { map, storage } = memory()
    const counts = { usedCode: 3, identityChecked: 2, feePaid: 1 }
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', counts: { ...counts, earned: 9 } } as never, new Date(NOW), storage)
    expect(JSON.parse(map.get('field-worker-home:w-1')!).data.counts).toEqual(counts)
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)?.data.counts).toEqual(counts)
    map.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(NOW).toISOString(), data: { district: 'Patna', code: '123456' } }))
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)?.data).toEqual({ district: 'Patna', code: '123456', counts: null })
  })

  it('13.3f — a SAVED 13.3b entry (four counts) reads with the three, the first contribution dropped by the field-by-field copy', () => {
    const { map, storage } = memory()
    map.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(NOW).toISOString(), data: { district: 'Patna', code: '123456', counts: { usedCode: 3, identityChecked: 2, feePaid: 1, firstContribution: 1 } } }))
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)?.data.counts).toEqual({ usedCode: 3, identityChecked: 2, feePaid: 1 })
  })

  it.each([
    ['a negative count', { usedCode: -1, identityChecked: 0, feePaid: 0 }],
    ['a fraction', { usedCode: 1.5, identityChecked: 0, feePaid: 0 }],
    // Story 13.3f — three counts: the "missing" leg omits `feePaid` (the old leg's object is now VALID).
    ['a missing count', { usedCode: 1, identityChecked: 0 }],
    ['a string', 'three'],
  ])('13.3b — counts that are not three non-negative integers (%s) ⇒ the snapshot is malformed: null and removed', (_name, counts) => {
    const { map, storage } = memory()
    map.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(NOW).toISOString(), data: { district: 'Patna', code: '123456', counts } }))
    expect(s.readFieldWorkerSnapshot('w-1', NOW, storage)).toBeNull()
    expect(map.size).toBe(0)
  })
})
