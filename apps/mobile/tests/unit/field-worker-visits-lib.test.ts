// Story 13.3c (Tasks 5.1, 6.1, 6.3, 6.4; AC8, AC9, AC10; I9, I10) — the visit plan's pure libraries, DB-free and render-free:
//   · `parseFutureDisplayDate` — today and +90 admitted, −1 and +91 refused, 31-02 refused, Devanagari digits accepted, the IST day;
//   · the visits offline copy — its own key, field by field, 24 h with the negative-age guard, malformed ⇒ gone, its OWN sweep (purge /
//     clear-all / clear-other), touching no other key;
//   · the widened HOME snapshot — `nextVisits` field by field; ABSENT for a 13.3b-era copy (⛔ malformed); present but malformed ⇒ the
//     whole copy cleared;
//   · `visitFailure` — AC9's table, row by row; `parseVisitParams`; `withVisit`;
//   · the query key and the mutation options (I9).
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined, getAllKeys: () => [] } }))

const { parseFutureDisplayDate, addDays } = await import('../../lib/future-date')
const { todayInIst } = await import('../../lib/peer-request')
const v = await import('../../lib/field-worker-visits-snapshot')
const home = await import('../../lib/field-worker-snapshot')
const form = await import('../../lib/field-worker-visit-form')
const cache = await import('../../lib/field-worker-visits-cache')
const { ApiError, createFieldWorkerClient } = await import('@twt/api-client')
const { CallTimeoutError } = await import('../../lib/with-timeout')
const contracts = await import('@twt/contracts')

function memory() {
  const map = new Map<string, string>()
  return {
    map,
    storage: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, val: string) => void map.set(k, val),
      removeItem: (k: string) => void map.delete(k),
      getAllKeys: () => [...map.keys()],
    },
  }
}

// TR17 — Devanagari digits built from char codes, ⛔ typed or escaped in this file.
const deva = (ascii: string) => ascii.replace(/\d/g, (d) => String.fromCharCode(0x0966 + Number(d)))
const ID = '55555555-5555-4555-8555-555555555555'
const ID2 = '66666666-6666-4666-8666-666666666666'
const NOW = Date.parse('2026-12-08T10:00:00.000Z')
const visit = { visitId: ID, plannedOn: '2026-12-10', kind: 'school_visit', expectedPeople: 12, status: 'planned', metPeople: null } as const

describe('parseFutureDisplayDate (Task 6.1)', () => {
  const today = '2026-12-08'
  it('today and +90 admitted; −1 and +91 refused', () => {
    expect(parseFutureDisplayDate('08-12-2026', today)).toBe('2026-12-08')
    expect(parseFutureDisplayDate('08-03-2027', today)).toBe(addDays(today, 90))
    expect(parseFutureDisplayDate('07-12-2026', today)).toBeNull()
    expect(parseFutureDisplayDate('09-03-2027', today)).toBeNull()
  })
  it('a not-real date is refused; the separators and the short forms of the member field are accepted; Devanagari digits accepted', () => {
    expect(parseFutureDisplayDate('31-02-2027', today)).toBeNull()
    expect(parseFutureDisplayDate('9/1/2027', today)).toBe('2027-01-09')
    expect(parseFutureDisplayDate('9.1.2027', today)).toBe('2027-01-09')
    expect(parseFutureDisplayDate(deva('10-12-2026'), today)).toBe('2026-12-10')
    expect(parseFutureDisplayDate('2026-12-10', today)).toBeNull()
    expect(parseFutureDisplayDate('', today)).toBeNull()
  })
  it('judged by the IST day: 23:30 UTC on 07-12 is already 08-12 in IST', () => {
    const ist = todayInIst(new Date('2026-12-07T23:30:00Z'))
    expect(ist).toBe('2026-12-08')
    expect(parseFutureDisplayDate('07-12-2026', ist)).toBeNull()
    expect(parseFutureDisplayDate('08-12-2026', ist)).toBe('2026-12-08')
  })
})

describe('the visits offline copy (AC10, C6)', () => {
  it('its own key per worker; the six fields only (a place, a district dropped)', () => {
    const { map, storage } = memory()
    v.writeFieldWorkerVisitsSnapshot('w-1', [{ ...visit, place: 'school', district: 'Patna' } as never], new Date(NOW), storage)
    expect([...map.keys()]).toEqual(['field-worker-visits:w-1'])
    expect(JSON.parse(map.get('field-worker-visits:w-1')!)).toEqual({ writtenAt: '2026-12-08T10:00:00.000Z', items: [visit] })
    expect(v.readFieldWorkerVisitsSnapshot('w-1', NOW, storage)).toEqual({ writtenAt: '2026-12-08T10:00:00.000Z', items: [visit] })
  })
  it('24 h life; a FUTURE writtenAt expired; malformed (incl. JSON null, a bad visit) gone', () => {
    const { map, storage } = memory()
    v.writeFieldWorkerVisitsSnapshot('w-1', [visit], new Date(NOW), storage)
    expect(v.readFieldWorkerVisitsSnapshot('w-1', NOW + 24 * 3600_000, storage)).toBeNull()
    expect(map.size).toBe(0)
    v.writeFieldWorkerVisitsSnapshot('w-1', [visit], new Date(NOW + 60_000), storage)
    expect(v.readFieldWorkerVisitsSnapshot('w-1', NOW, storage)).toBeNull()
    for (const raw of ['null', '{bad', JSON.stringify({ writtenAt: new Date(NOW).toISOString(), items: [{ ...visit, kind: 'market' }] }), JSON.stringify({ writtenAt: new Date(NOW).toISOString(), items: [{ ...visit, status: 'done', metPeople: null }] })]) {
      map.set('field-worker-visits:w-1', raw)
      expect(v.readFieldWorkerVisitsSnapshot('w-1', NOW, storage), raw).toBeNull()
      expect(map.has('field-worker-visits:w-1')).toBe(false)
    }
  })
  it('its OWN sweep: purge removes an expired / malformed copy (any worker id) and keeps a fresh or future-dated one; clear-all; clear-other; ⛔ another key touched', () => {
    const { map, storage } = memory()
    const at = (ms: number) => JSON.stringify({ writtenAt: new Date(ms).toISOString(), items: [visit] })
    map.set('field-worker-visits:w-old', at(NOW - 25 * 3600_000))
    map.set('field-worker-visits:w-bad', '{bad')
    map.set('field-worker-visits:w-fresh', at(NOW - 3600_000))
    map.set('field-worker-visits:w-future', at(NOW + 3600_000))
    map.set('field-worker-people:w-old', 'people') // not this sweep's
    map.set('field-worker-home:w-old', 'home')
    v.purgeStaleFieldWorkerVisitsSnapshots(null, NOW, storage)
    expect([...map.keys()].sort()).toEqual(['field-worker-home:w-old', 'field-worker-people:w-old', 'field-worker-visits:w-fresh', 'field-worker-visits:w-future'])
    v.clearOtherFieldWorkerVisitsSnapshots('w-fresh', storage)
    expect([...map.keys()].sort()).toEqual(['field-worker-home:w-old', 'field-worker-people:w-old', 'field-worker-visits:w-fresh'])
    v.clearAllFieldWorkerVisitsSnapshots(storage)
    expect([...map.keys()].sort()).toEqual(['field-worker-home:w-old', 'field-worker-people:w-old'])
  })
  it('VISIT_KINDS is the contract’s tuple (LOCKSTEP)', () => {
    expect([...v.VISIT_KINDS]).toEqual([...contracts.FIELD_WORKER_VISIT_KINDS])
  })
})

describe('the widened HOME snapshot (I10)', () => {
  const next = { visitId: ID, plannedOn: '2026-12-10', kind: 'union_hall', expectedPeople: 3 } as const
  it('writes nextVisits field by field (extra keys dropped)', () => {
    const { map, storage } = memory()
    home.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', counts: null, nextVisits: [{ ...next, status: 'planned' } as never] }, new Date(NOW), storage)
    expect(JSON.parse(map.get('field-worker-home:w-1')!).data).toEqual({ district: 'Patna', code: '123456', counts: null, nextVisits: [next] })
    expect(home.readFieldWorkerSnapshot('w-1', NOW, storage)?.data.nextVisits).toEqual([next])
  })
  it('code review 2026-12-09 — a SHORT list that carries the partial marker is NOT saved (it would read back as complete); a full or an unmarked one is', () => {
    const save = (data: Record<string, unknown>) => {
      const { map, storage } = memory()
      home.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', counts: null, ...data } as never, new Date(NOW), storage)
      return JSON.parse(map.get('field-worker-home:w-1')!).data as Record<string, unknown>
    }
    const three = [next, { ...next, visitId: ID2 }, { ...next, visitId: '88888888-8888-4888-8888-888888888888' }]
    // a list that SHRANK from three after a write (the cache's marker): saved without the list — the entry only, offline
    expect('nextVisits' in save({ nextVisits: [next], nextVisitsPartial: true })).toBe(false)
    expect('nextVisits' in save({ nextVisits: [], nextVisitsPartial: true })).toBe(false)
    // three items read back as full (partial by length), marked or not; a short UNMARKED list is a complete real answer
    expect(save({ nextVisits: three, nextVisitsPartial: true })['nextVisits']).toHaveLength(3)
    expect(save({ nextVisits: three })['nextVisits']).toHaveLength(3)
    expect(save({ nextVisits: [next] })['nextVisits']).toEqual([next])
    expect(save({ nextVisits: [next], nextVisitsPartial: false })['nextVisits']).toEqual([next])
    // and the marker itself is never written
    expect('nextVisitsPartial' in save({ nextVisits: three, nextVisitsPartial: true })).toBe(false)
  })
  it('decision -567 — a live answer whose list is `null` ("could not be read just now") is NOT saved: the copy has no list (the entry only, offline) — ⛔ null, ⛔ []', () => {
    const { map, storage } = memory()
    home.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', counts: null, nextVisits: null }, new Date(NOW), storage)
    expect(JSON.parse(map.get('field-worker-home:w-1')!).data).toEqual({ district: 'Patna', code: '123456', counts: null })
    const got = home.readFieldWorkerSnapshot('w-1', NOW, storage)
    expect(got?.data).toEqual({ district: 'Patna', code: '123456', counts: null })
    expect(got && 'nextVisits' in got.data).toBe(false)
    // …and it REPLACES a good saved copy (the live answer wins): the earlier list is gone, not kept beside an unknown
    home.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', counts: null, nextVisits: [next] }, new Date(NOW), storage)
    expect(home.readFieldWorkerSnapshot('w-1', NOW, storage)?.data.nextVisits).toEqual([next])
    home.writeFieldWorkerSnapshot('w-1', { district: 'Patna', code: '123456', counts: null, nextVisits: null }, new Date(NOW), storage)
    expect(home.readFieldWorkerSnapshot('w-1', NOW, storage)?.data.nextVisits).toBeUndefined()
  })
  it('a 13.3b-era copy WITHOUT nextVisits reads them as ABSENT — ⛔ malformed, ⛔ an empty list', () => {
    const { map, storage } = memory()
    map.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(NOW).toISOString(), data: { district: 'Patna', code: '123456', counts: null } }))
    const got = home.readFieldWorkerSnapshot('w-1', NOW, storage)
    expect(got?.data).toEqual({ district: 'Patna', code: '123456', counts: null })
    expect(got && 'nextVisits' in got.data).toBe(false)
  })
  it('nextVisits present but malformed (a bad kind, four items, not a list) ⇒ the WHOLE copy is malformed and cleared', () => {
    for (const bad of [[{ ...next, kind: 'market' }], [next, next, next, next], 'x', null]) {
      const { map, storage } = memory()
      map.set('field-worker-home:w-1', JSON.stringify({ writtenAt: new Date(NOW).toISOString(), data: { district: 'Patna', code: '123456', counts: null, nextVisits: bad } }))
      expect(home.readFieldWorkerSnapshot('w-1', NOW, storage), JSON.stringify(bad)).toBeNull()
      expect(map.size).toBe(0)
    }
  })
})

describe('visitFailure — AC9’s table', () => {
  const api = (status: number, code: string) => new ApiError(status, code, 'x')
  it.each([
    ['a timeout', new CallTimeoutError(), { line: 'unknown', keepKey: true, lock: true }],
    ['offline-class (TypeError)', new TypeError('Network request failed'), { line: 'unknown', keepKey: true, lock: true }],
    ['a 503', api(503, 'x'), { line: 'busy', keepKey: true, lock: false }],
    ['a 500', api(500, 'x'), { line: 'busy', keepKey: true, lock: false }],
    ['a 429', api(429, 'rate_limit.exceeded'), { line: 'busy', keepKey: true, lock: false }],
    ['409 in progress', api(409, 'field_worker.idempotency_in_progress'), { line: 'busy', keepKey: true, lock: false }],
    ['404', api(404, 'field_worker.visit_not_found'), { line: 'not_found', keepKey: false, lock: false }],
    ['409 visit_closed', api(409, 'field_worker.visit_closed'), { line: 'closed', keepKey: false, lock: false }],
    ['422 visit_invalid', api(422, 'field_worker.visit_invalid'), { line: 'invalid', keepKey: false, lock: false }],
    ['422 visit_limit', api(422, 'field_worker.visit_limit'), { line: 'limit', keepKey: false, lock: false }],
    ['400', api(400, 'request.validation'), { line: 'error', keepKey: false, lock: false }],
    ['403 not_active', api(403, 'field_worker.not_active'), { line: 'session', keepKey: false, lock: false }],
    ['a dead 401', api(401, 'auth.session_required'), { line: 'session', keepKey: false, lock: false }],
    ['an answer that did not parse', new SyntaxError('Unexpected token <'), { line: 'unknown', keepKey: true, lock: false }],
  ])('%s', (_what, err, expected) => {
    expect(form.visitFailure(err)).toEqual(expected)
  })
})

describe('parseVisitParams / withVisit', () => {
  it('plan needs only the mode; an act needs the visit’s four closed fields; anything missing or malformed ⇒ null', () => {
    expect(form.parseVisitParams({ mode: 'plan', offline: '1' })).toEqual({ mode: 'plan', visit: null, offline: true })
    const ok = { mode: 'change', visitId: ID, plannedOn: '2026-12-10', kind: 'other', expectedPeople: '12', offline: '0' }
    expect(form.parseVisitParams(ok)).toEqual({ mode: 'change', visit: { visitId: ID, plannedOn: '2026-12-10', kind: 'other', expectedPeople: 12 }, offline: false })
    for (const bad of [{}, { mode: 'delete' }, { ...ok, visitId: 'x' }, { ...ok, plannedOn: '10-12-2026' }, { ...ok, kind: 'market' }, { ...ok, expectedPeople: '1000' }, { ...ok, expectedPeople: undefined }, { ...ok, mode: ['change'] }]) {
      expect(form.parseVisitParams(bad as never), JSON.stringify(bad)).toBeNull()
    }
  })
  it('withVisit: a planned visit from today enters in date order (≤ 3); a done, cancelled or date-passed one leaves', () => {
    const a = { visitId: ID, plannedOn: '2026-12-12', kind: 'other', expectedPeople: 1 } as const
    const b = { visitId: ID2, plannedOn: '2026-12-09', kind: 'other', expectedPeople: 2 } as const
    const ids = (r: { items: { visitId: string }[] }) => r.items.map((x) => x.visitId)
    expect(ids(form.withVisit([a], { ...b, status: 'planned', metPeople: null }, '2026-12-08'))).toEqual([ID2, ID])
    expect(ids(form.withVisit([a, b], { ...a, status: 'done', metPeople: 1 }, '2026-12-08'))).toEqual([ID2])
    expect(ids(form.withVisit([a, b], { ...a, plannedOn: '2026-12-07', status: 'planned', metPeople: null }, '2026-12-08'))).toEqual([ID2])
    expect(form.withVisit([a, b], { ...a, plannedOn: '2026-12-08', kind: 'union_hall', status: 'planned', metPeople: null }, '2026-12-08').items[0]).toEqual({
      visitId: ID,
      plannedOn: '2026-12-08',
      kind: 'union_hall',
      expectedPeople: 1,
    })
  })

  // Code review 2026-12-09 (P1) — the home's list is a PREFIX of the true one: short is accepted (V2), wrong is not.
  describe('withVisit — the list stays a prefix of the true next visits', () => {
    const TODAY = '2026-12-08'
    const vid = (n: number) => `77777777-7777-4777-8777-${String(n).padStart(12, '0')}`
    const at = (n: number, plannedOn: string) => ({ visitId: vid(n), plannedOn, kind: 'other' as const, expectedPeople: n })
    const asVisit = (n: number, plannedOn: string, status: 'planned' | 'done' | 'cancelled' = 'planned') => ({
      ...at(n, plannedOn),
      status,
      metPeople: status === 'done' ? 1 : null,
    })
    const ids = (r: { items: { visitId: string }[] }) => r.items.map((x) => x.visitId)
    // The worker holds d1..d4; the home shows d1..d3 and d4 (12-13) is HIDDEN.
    const shown = [at(1, '2026-12-10'), at(2, '2026-12-11'), at(3, '2026-12-12')]

    it('a visit moved to a date AFTER the hidden ones is left out — ⛔ shown ahead of a sooner hidden one', () => {
      const r = form.withVisit(shown, asVisit(1, '2026-12-20'), TODAY)
      expect(ids(r)).toEqual([vid(2), vid(3)]) // short; the old code showed [2, 3, 1'] and hid the 12-13 visit
      expect(r.partial).toBe(true)
    })

    it('a visit moved or planned at or before the OLD last item enters (and displaces the last); after it, it does not', () => {
      // 12-10: ties break on the visit id (vid(1) < vid(9)); the old last item (12-12) is displaced
      const sameDay = form.withVisit(shown, asVisit(9, '2026-12-10'), TODAY)
      expect(ids(sameDay)).toEqual([vid(1), vid(9), vid(2)])
      expect(sameDay.partial).toBe(true)
      const before = form.withVisit(shown, asVisit(9, '2026-12-11'), TODAY)
      expect(ids(before)).toEqual([vid(1), vid(2), vid(9)])
      expect(before.partial).toBe(true)
      // after the old last item (12-12) it is left out, even though d4 (12-13) is still hidden
      expect(ids(form.withVisit(shown, asVisit(9, '2026-12-13'), TODAY))).toEqual([vid(1), vid(2), vid(3)])
      // the old last item itself, changed to an EARLIER date, stays and re-sorts
      expect(ids(form.withVisit(shown, asVisit(3, '2026-12-10'), TODAY))).toEqual([vid(1), vid(3), vid(2)])
      // the old last item ITSELF, only its people count changed (same date, same id): it fits — the boundary is INCLUSIVE (`<= 0`; round 2:
      // `< 0` dropped it from the home and every test stayed green)
      expect(ids(form.withVisit(shown, { ...asVisit(3, '2026-12-12'), expectedPeople: 40 }, TODAY))).toEqual([vid(1), vid(2), vid(3)])
      // …and moved to just before its OLD place it still fits: the boundary is the OLD last item, ⛔ the last of what is left
      expect(ids(form.withVisit(shown, asVisit(3, '2026-12-11'), TODAY))).toEqual([vid(1), vid(2), vid(3)])
    })

    it('a visit that leaves a full list leaves the list SHORT and still partial — a later visit is then not added to it (the shrink trap)', () => {
      const cancelled = form.withVisit(shown, asVisit(1, '2026-12-10', 'cancelled'), TODAY)
      expect(ids(cancelled)).toEqual([vid(2), vid(3)])
      expect(cancelled.partial).toBe(true)
      // 2 items LOOKS complete, but the 12-13 visit is hidden: a new visit on 12-20 must NOT appear ahead of it.
      expect(ids(form.withVisit(cancelled.items, asVisit(8, '2026-12-20'), TODAY, cancelled.partial))).toEqual([vid(2), vid(3)])
      // CONTROL: the same two items as a SERVER answer (not full) are complete — the new visit enters.
      expect(ids(form.withVisit(cancelled.items, asVisit(8, '2026-12-20'), TODAY))).toEqual([vid(2), vid(3), vid(8)])
      // and an emptied partial list can certify nothing
      expect(ids(form.withVisit([], asVisit(8, '2026-12-20'), TODAY, true))).toEqual([])
      expect(ids(form.withVisit([], asVisit(8, '2026-12-20'), TODAY, false))).toEqual([vid(8)])
    })

    it('a complete list that grows past three is cut at three and becomes partial', () => {
      const complete = [at(1, '2026-12-10'), at(2, '2026-12-11'), at(3, '2026-12-12')]
      const r = form.withVisit(complete, asVisit(4, '2026-12-09'), TODAY, false)
      expect(ids(r)).toEqual([vid(4), vid(1), vid(2)])
      expect(r.partial).toBe(true)
      expect(form.withVisit([at(1, '2026-12-10')], asVisit(2, '2026-12-11'), TODAY).partial).toBe(false)
    })

    it('nextVisitsPartial — a full real answer may hide more; a short real answer cannot; the marker wins; no list is unknown', () => {
      expect(form.nextVisitsPartial({ nextVisits: shown })).toBe(true)
      expect(form.nextVisitsPartial({ nextVisits: shown.slice(0, 2) })).toBe(false)
      expect(form.nextVisitsPartial({ nextVisits: [] })).toBe(false)
      expect(form.nextVisitsPartial({ nextVisits: shown.slice(0, 2), nextVisitsPartial: true })).toBe(true)
      expect(form.nextVisitsPartial({ nextVisits: shown, nextVisitsPartial: false })).toBe(false)
      expect(form.nextVisitsPartial({})).toBe(true)
      expect(form.nextVisitsPartial(null)).toBe(true)
      // decision `-567` — `null` (the server could not read the list) is as unknown as an absent list
      expect(form.nextVisitsPartial({ nextVisits: null })).toBe(true)
    })

    it('the phone’s cap is the contract’s — ONE constant, used by the saved copy’s reader and writer and by the form', () => {
      expect(v.NEXT_VISITS_MAX).toBe(contracts.FIELD_WORKER_NEXT_VISITS_MAX)
      expect(form.NEXT_VISITS_MAX).toBe(v.NEXT_VISITS_MAX)
    })

    // Round 3 — the check above is `3 === 3`: a SECOND `export const NEXT_VISITS_MAX = 3` in the form, or a literal 3 in the reader or the
    // writer, left it green (proven by running both). "ONE constant" is a statement about the SOURCE.
    it('ONE definition of the cap, imported by the saved copy’s reader and writer and by the form — no literal 3 compared or sliced beside it (source pin)', () => {
      const LIB = fileURLToPath(new URL('../../lib/', import.meta.url))
      const read = (f: string) => readFileSync(`${LIB}${f}`, 'utf8')
      const defining = readdirSync(LIB).filter((f) => /\.(ts|tsx)$/.test(f) && /\bexport const NEXT_VISITS_MAX\b/.test(read(f)))
      expect(defining).toEqual(['field-worker-visits-snapshot.ts'])
      for (const f of ['field-worker-snapshot.ts', 'field-worker-visit-form.ts']) {
        const src = read(f)
        expect(src, f).toMatch(/import \{[^}]*\bNEXT_VISITS_MAX\b[^}]*\} from '\.\/field-worker-visits-snapshot'/)
        expect(src, f).not.toMatch(/\.length\s*(?:>=|<=|===|!==|>|<)\s*3\b/)
        expect(src, f).not.toMatch(/\.slice\(\s*0\s*,\s*3\s*\)/)
      }
    })
  })
})

describe('the cache (I9)', () => {
  it('the query key per worker and view; the prefix; the mutation options are the constant, never-queued shape', () => {
    expect(cache.fieldWorkerVisitsQueryKey('w-1', 'upcoming')).toEqual(['field-worker', 'w-1', 'visits', 'upcoming'])
    expect(cache.fieldWorkerVisitsPrefix('w-1')).toEqual(['field-worker', 'w-1', 'visits'])
    expect(cache.FIELD_WORKER_VISIT_MUTATION_OPTIONS).toEqual({ mutationKey: ['field-worker', 'visit'], gcTime: 0, networkMode: 'always', meta: { persist: false } })
  })
  it('the api-client client exposes the five visit methods (the phone’s calls exist)', () => {
    const c = createFieldWorkerClient({ baseUrl: 'https://x' })
    for (const m of ['visits', 'planVisit', 'changeVisit', 'completeVisit', 'cancelVisit']) expect(typeof (c as Record<string, unknown>)[m], m).toBe('function')
  })
})
