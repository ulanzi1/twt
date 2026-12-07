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
  it('writes the district and the code only, under the worker’s own key', () => {
    const { map, storage } = memory()
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', extra: 'x' } as never, new Date(NOW), storage)
    expect([...map.keys()]).toEqual(['field-worker-home:w-1'])
    expect(JSON.parse(map.get('field-worker-home:w-1')!)).toEqual({ writtenAt: '2026-12-07T10:00:00.000Z', data: { district: 'Patna', code: '123456' } })
  })

  it('fresh for 24 hours, expired at 24 h, and a FUTURE writtenAt is expired (the negative-age guard); stale ones are removed', () => {
    const { map, storage } = memory()
    s.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456' }, new Date(NOW), storage)
    expect(s.readFieldWorkerSnapshot('w-1', NOW + 23 * 3600_000, storage)?.data).toEqual({ district: 'Patna', code: '123456' })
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

  it('the query key is the worker’s own', () => {
    expect(s.fieldWorkerHomeQueryKey('w-1')).toEqual(['field-worker', 'w-1', 'me'])
  })
})
