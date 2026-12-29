// Story 13.3b (Task 3.3, Task 6.2; AC12; I11; TR2) — the people page's offline copy: its own key per worker; page-1 lines copied FIELD BY
// FIELD (the six fields; extra keys dropped); 24 h with the negative-age guard; malformed (incl. `JSON.parse('null')`) ⇒ cleared, ⛔ a
// throw; and ⭐ names only on the SAME IST DAY as the copy — judged in IST (a fixed +5:30), ⛔ the device's zone: a copy written at 23:50
// IST loses its names at 00:00 IST, whatever zone the phone is set to. Story 13.3f (AC5) — the line is the checklist (ELEVEN fields, `removed` since DL8), a copy
// saved by the 13.3b build reads as malformed and is cleared, and the READER adjusts the fee countdown by the IST days since the stamp.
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
  termsAccepted: true,
  identity: 'waiting_for_check',
  workplaceGiven: true,
  designationGiven: true,
  nomineesGiven: false,
  healthFormFilled: true,
  fee: 'not_paid_optional',
  feeDaysLeft: 12,
  removed: false,
  reach: { state: 'none', askedOn: null, mayAsk: true },
  ...over,
})
const NO_REACH = { state: 'none', askedOn: null, mayAsk: false }

describe('the people offline copy (Story 13.3b)', () => {
  it('its own key per worker; the thirteen fields only (Story 13.6a — `reach`) (a phone, a member id, an old first-contribution step dropped)', () => {
    const { map, storage } = memory()
    const at = new Date('2026-12-08T10:00:00+05:30')
    p.writeFieldWorkerPeopleSnapshot('w-1', [line({ mobile: '9876543210', memberId: 'm', firstContribution: true })] as never, at, storage)
    expect([...map.keys()]).toEqual(['field-worker-people:w-1'])
    expect(JSON.parse(map.get('field-worker-people:w-1')!)).toEqual({ writtenAt: at.toISOString(), items: [line()] })
    expect(p.readFieldWorkerPeopleSnapshot('w-2', at, storage)).toBeNull()
  })

  it('13.3f DL8 — a removed person round-trips through the copy: `removed: true` is kept, with no days left, the next IST day too', () => {
    const { storage } = memory()
    const removed = line({ removed: true, feeDaysLeft: null })
    p.writeFieldWorkerPeopleSnapshot('w-1', [removed] as never, new Date('2026-12-08T10:00:00+05:30'), storage)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T11:00:00+05:30'), storage)?.items[0]).toEqual(removed)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-09T00:00:01+05:30'), storage)?.items[0]).toEqual({ ...removed, name: null, reach: NO_REACH })
  })

  it('I11 — names on the SAME IST day; the NEXT IST day the lines stay WITHOUT names (the day and the steps)', () => {
    const { storage } = memory()
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, new Date('2026-12-08T23:50:00+05:30'), storage)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T23:59:59+05:30'), storage)?.items[0]?.name).toBe('Sita Devi')
    const next = p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-09T00:00:01+05:30'), storage)
    expect(next?.items[0]).toEqual({ ...line(), name: null, reach: NO_REACH, feeDaysLeft: 11 })
  })

  it('13.6a I3 — `reach` round-trips on the copy’s own IST day and is dropped WITH the name the next; a nameless line is never SAVED with one', () => {
    const { map, storage } = memory()
    const asked = { state: 'asked', askedOn: '2026-12-07', mayAsk: false }
    p.writeFieldWorkerPeopleSnapshot('w-1', [line({ reach: { ...asked, outcome: 'reached' } }), line({ name: null, reach: asked })] as never, new Date('2026-12-08T10:00:00+05:30'), storage)
    expect(JSON.parse(map.get('field-worker-people:w-1')!).items.map((i: { reach: unknown }) => i.reach)).toEqual([asked, NO_REACH]) // an extra key is dropped too
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T23:59:59+05:30'), storage)?.items[0]?.reach).toEqual(asked)
    expect(p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-09T00:00:01+05:30'), storage)?.items[0]).toMatchObject({ name: null, reach: NO_REACH })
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
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ joinedOn: 'yesterday' })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ fee: 'waived' })] })],
    // Story 13.3f — each starts from a VALID checklist line and changes ONE thing.
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ identity: 'verified' })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ identity: 'details_do_not_match' })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ feeDaysLeft: 31 })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ feeDaysLeft: -1 })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ feeDaysLeft: 1.5 })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ termsAccepted: 'yes' })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ healthFormFilled: undefined })] })],
    // Story 13.3f DL8 (`-581` C) — a copy saved by the build BEFORE the removed-person line has no `removed`: cleared (accepted: not live).
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ removed: undefined })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ removed: 'yes' })] })],
    // Story 13.6a — a copy saved by the build BEFORE the reach line has none: cleared (accepted: not live); and off-shape ones.
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ reach: undefined })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ reach: { state: 'reached', askedOn: null, mayAsk: false } })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ reach: { state: 'asked', askedOn: 'yesterday', mayAsk: false } })] })],
    // Story 3.20 (`-633` Q5 A) — a copy saved BEFORE the designation line has no `designationGiven`: cleared (accepted: not live).
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ designationGiven: undefined })] })],
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [line({ designationGiven: 'yes' })] })],
    // A copy saved by the 13.3b build (its six fields) — cleared, accepted: the phone is not live.
    [JSON.stringify({ writtenAt: '2026-12-08T04:30:00.000Z', items: [{ attributionId: 'a', name: 'x', joinedOn: null, identityChecked: true, fee: 'paid', firstContribution: false }] })],
  ])('malformed (%s) ⇒ null and removed, ⛔ a throw', (raw) => {
    const { map, storage } = memory()
    map.set('field-worker-people:w-1', raw)
    expect(() => p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T10:00:00+05:30'), storage)).not.toThrow()
    expect(map.size).toBe(0)
  })

  // Story 13.3f (AC5) — the countdown the copy shows is the phone's IST day's: unchanged on the stamp's day, one less the next day;
  // a copy written on D+30 (0 days left) and read on D+31 shows the plain words (`null`), ⛔ "-1".
  it('13.3f — the countdown: the same IST day unchanged; the next IST day one less; written on D+30, read on D+31 ⇒ null; null stays null', () => {
    const { storage } = memory()
    const written = new Date('2026-12-08T23:50:00+05:30')
    p.writeFieldWorkerPeopleSnapshot(
      'w-1',
      [line({ feeDaysLeft: 12 }), line({ attributionId: 'b', feeDaysLeft: 0 }), line({ attributionId: 'c', feeDaysLeft: null, fee: 'paid' })] as never,
      written,
      storage,
    )
    const same = p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-08T23:59:59+05:30'), storage)!
    expect(same.items.map((l) => l.feeDaysLeft)).toEqual([12, 0, null])
    const next = p.readFieldWorkerPeopleSnapshot('w-1', new Date('2026-12-09T00:00:01+05:30'), storage)!
    expect(next.items.map((l) => l.feeDaysLeft)).toEqual([11, null, null])
    // The STORED value is untouched (a display rule, like the names).
    expect(JSON.parse(storage.getItem('field-worker-people:w-1')!).items.map((l: { feeDaysLeft: number | null }) => l.feeDaysLeft)).toEqual([12, 0, null])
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

  // ── Code review 2026-12-08 — the 24 h is enforced by SWEEPS (the provider's launch and foreground, the home's mount), not only where the copy is read ──
  function keyed() {
    const m = memory()
    return { ...m, storage: { ...m.storage, getAllKeys: () => [...m.map.keys()] } }
  }
  const AT = new Date('2026-12-08T10:00:00+05:30')
  const hoursAgo = (h: number) => new Date(AT.getTime() - h * 3_600_000)

  it('purge — removes an EXPIRED copy of any worker id (incl. one the phone has forgotten), keeps a fresh one, touches no other key', () => {
    const { map, storage } = keyed()
    p.writeFieldWorkerPeopleSnapshot('w-old', [line()] as never, hoursAgo(25), storage)
    p.writeFieldWorkerPeopleSnapshot('w-gone', [line()] as never, hoursAgo(48), storage)
    p.writeFieldWorkerPeopleSnapshot('w-fresh', [line()] as never, hoursAgo(1), storage)
    map.set('field-worker-home:w-old', 'not a people copy')
    p.purgeStaleFieldWorkerPeopleSnapshots('w-old', AT, storage)
    expect([...map.keys()].sort()).toEqual(['field-worker-home:w-old', 'field-worker-people:w-fresh'])
  })

  it('purge — a malformed copy goes; a FUTURE-dated one STAYS (a clock that stepped back after a reboot must not cost a fresh copy — the READER still refuses to show it); the home’s own copy is checked even with no key listing', () => {
    const { map, storage } = keyed()
    p.writeFieldWorkerPeopleSnapshot('w-future', [line()] as never, new Date(AT.getTime() + 3_600_000), storage)
    map.set('field-worker-people:w-bad', '{not json')
    map.set('field-worker-people:w-offshape', JSON.stringify({ writtenAt: AT.toISOString(), items: 'x' }))
    map.set('field-worker-people:w-badline', JSON.stringify({ writtenAt: AT.toISOString(), items: [{ nope: true }] }))
    map.set('field-worker-people:w-nodate', JSON.stringify({ writtenAt: 'yesterday', items: [] }))
    p.purgeStaleFieldWorkerPeopleSnapshots(null, AT, storage)
    expect([...map.keys()]).toEqual(['field-worker-people:w-future'])
    expect(p.readFieldWorkerPeopleSnapshot('w-future', AT, storage)).toBeNull() // …and the reader, asked, does refuse to show it
    const plain = memory() // a storage that cannot list keys: the named worker is still purged, nothing throws
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, hoursAgo(26), plain.storage)
    p.writeFieldWorkerPeopleSnapshot('w-2', [line()] as never, hoursAgo(26), plain.storage)
    expect(() => p.purgeStaleFieldWorkerPeopleSnapshots('w-1', AT, plain.storage)).not.toThrow()
    expect([...plain.map.keys()]).toEqual(['field-worker-people:w-2'])
  })

  it('purge — a storage that throws on listing never throws out', () => {
    const broken = { ...memory().storage, getAllKeys: () => { throw new Error('x') } }
    expect(() => p.purgeStaleFieldWorkerPeopleSnapshots('w-1', AT, broken)).not.toThrow()
    expect(() => p.clearAllFieldWorkerPeopleSnapshots(broken)).not.toThrow()
  })

  it('clear-all — every people copy goes, fresh or not, and nothing else', () => {
    const { map, storage } = keyed()
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, hoursAgo(1), storage)
    p.writeFieldWorkerPeopleSnapshot('w-2', [line()] as never, hoursAgo(2), storage)
    map.set('field-worker-home:w-1', 'x')
    p.clearAllFieldWorkerPeopleSnapshots(storage)
    expect([...map.keys()]).toEqual(['field-worker-home:w-1'])
  })

  it('clear-other — every copy but the named worker’s goes, and nothing else', () => {
    const { map, storage } = keyed()
    p.writeFieldWorkerPeopleSnapshot('w-1', [line()] as never, hoursAgo(1), storage)
    p.writeFieldWorkerPeopleSnapshot('w-2', [line()] as never, hoursAgo(1), storage)
    p.writeFieldWorkerPeopleSnapshot('w-3', [line()] as never, hoursAgo(50), storage)
    map.set('field-worker-home:w-2', 'x')
    p.clearOtherFieldWorkerPeopleSnapshots('w-2', storage)
    expect([...map.keys()].sort()).toEqual(['field-worker-home:w-2', 'field-worker-people:w-2'])
    expect(() => p.clearOtherFieldWorkerPeopleSnapshots('w-2', { ...memory().storage })).not.toThrow() // no key listing: a no-op
  })

  it('msUntilNextIstMidnight — counts to 00:00 IST', () => {
    expect(p.msUntilNextIstMidnight(new Date('2026-12-08T23:59:59+05:30'))).toBe(1000)
    expect(p.msUntilNextIstMidnight(new Date('2026-12-08T00:00:00+05:30'))).toBe(24 * 3600_000)
  })

  it('the query key is the worker’s', () => {
    expect(p.fieldWorkerPeopleQueryKey('w-1')).toEqual(['field-worker', 'w-1', 'people'])
  })
})
