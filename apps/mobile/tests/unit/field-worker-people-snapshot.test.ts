// Story 13.3b (Task 3.3, Task 6.2; AC12; I11; TR2) — the people page's offline copy: its own key per worker; page-1 lines copied FIELD BY
// FIELD (the six fields; extra keys dropped); 24 h with the negative-age guard; malformed (incl. `JSON.parse('null')`) ⇒ cleared, ⛔ a
// throw; and ⭐ names only on the SAME IST DAY as the copy — judged in IST (a fixed +5:30), ⛔ the device's zone: a copy written at 23:50
// IST loses its names at 00:00 IST, whatever zone the phone is set to.
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))

const p = await import('../../lib/field-worker-people-snapshot')

function memory() {
  const map = new Map<string, string>()
  return { map, storage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) } }
}
const line = (over: Record<string, unknown> = {}) => ({
  attributionId: '00000000-0000-4000-8000-000000000001',
  name: 'Sita Devi',
  joinedOn: '2026-12-01',
  identityChecked: true,
  fee: 'paid',
  firstContribution: false,
  ...over,
})

describe('the people offline copy (Story 13.3b)', () => {
  it('its own key per worker; the six fields only (a phone, a member id dropped)', () => {
    const { map, storage } = memory()
    const at = new Date('2026-12-08T10:00:00+05:30')
    p.writeFieldWorkerPeopleSnapshot('w-1', [line({ mobile: '9876543210', memberId: 'm' })] as never, at, storage)
    expect([...map.keys()]).toEqual(['field-worker-people:w-1'])
    expect(JSON.parse(map.get('field-worker-people:w-1')!)).toEqual({ writtenAt: at.toISOString(), items: [line()] })
    expect(p.readFieldWorkerPeopleSnapshot('w-2', at, storage)).toBeNull()
  })

  it('I11 — names on the SAME IST day; the NEXT IST day the lines stay WITHOUT names (the day and the steps)', () => {
    const { storage } = memory()
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, new Date('2026-12-08T23:50:00+05:30'), storage)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T23:59:59+05:30'), storage)?.items[0]?.name).toBe('Sita Devi')
    const next = p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-09T00:00:01+05:30'), storage)
    expect(next?.items[0]).toEqual({ ...line(), name: null })
  })

  it('I11 — the day is IST, ⛔ UTC: 04:00 IST (22:30 UTC the day before) and 23:00 IST the same IST day keep the names', () => {
    const { storage } = memory()
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, new Date('2026-12-08T04:00:00+05:30'), storage)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T23:00:00+05:30'), storage)?.items[0]?.name).toBe('Sita Devi')
  })

  it('24 h life, a FUTURE writtenAt expired; expired ones are removed', () => {
    const { map, storage } = memory()
    const at = new Date('2026-12-08T10:00:00+05:30')
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, at, storage)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date(at.getTime() + 24 * 3600_000), storage)).toBeNull()
    expect(map.size).toBe(0)
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, new Date(at.getTime() + 60_000), storage)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', at, storage)).toBeNull()
  })

  it.each([
    ['{not json'],
    ['null'],
    ['123'],
    ['[]'],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: 'x' })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [{ attributionId: 'a', name: 'x', joinedOn: 'yesterday', identityChecked: true, fee: 'paid', firstContribution: false }] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [{ attributionId: 'a', name: 'x', joinedOn: null, identityChecked: true, fee: 'waived', firstContribution: false }] })],
  ])('malformed (%s) ⇒ null and removed, ⛔ a throw', (raw) => {
    const { map, storage } = memory()
    map.set('field-worker-people:w-1', raw)
    expect(() => p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T10:00:00+05:30'), storage)).not.toThrow()
    expect(map.size).toBe(0)
  })

  it('clear removes it; a throwing storage never throws out', () => {
    const { map, storage } = memory()
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, new Date(), storage)
    p.clearFieldWorkerPeopleSnapshot('w-1', storage)
    expect(map.size).toBe(0)
    const broken = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => { throw new Error('x') } }
    expect(() => p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, new Date(), broken)).not.toThrow()
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date(), broken)).toBeNull()
    expect(() => p.clearFieldWorkerPeopleSnapshot('w-1', broken)).not.toThrow()
  })

  it('msUntilNextIstMidnight — counts to 00:00 IST', () => {
    expect(p.msUntilNextIstMidnight(new Date('2026-12-08T23:59:59+05:30'))).toBe(1000)
    expect(p.msUntilNextIstMidnight(new Date('2026-12-08T00:00:00+05:30'))).toBe(24 * 3600_000)
  })

  it('the query key is the worker’s', () => {
    expect(p.fieldWorkerPeopleQueryKey('w-1')).toEqual(['field-worker', 'w-1', 'people'])
  })
})
