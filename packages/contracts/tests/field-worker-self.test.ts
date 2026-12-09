// Story 13.3a — the field worker's own-app DTOs: the two new verify answers on the member union and the worker's home. Strict shapes;
// the code is six digits; nothing money (I11). Story 13.3b widens the home with `counts` (nullable — the switch) and adds the people
// page: the line is EXACTLY six fields (I2), red against a phone / UTR / member id / captured_at mutant (I8).

import { describe, expect, it } from 'vitest';

import {
  FieldWorkerNextVisit,
  FieldWorkerSelfHome,
  FieldWorkerVisit,
  FieldWorkerVisitCancelBody,
  FieldWorkerVisitChangeBody,
  FieldWorkerVisitCompleteBody,
  FieldWorkerVisitParams,
  FieldWorkerVisitPlanBody,
  FieldWorkerVisitResponse,
  FieldWorkerVisitsPage,
  FieldWorkerVisitsQuery,
  FieldWorkerSelfPeoplePage,
  FieldWorkerSelfPeopleQuery,
  FieldWorkerSelfPersonLine,
  MemberOtpVerifyResponse,
} from '../src/index.js';

const UUID = '0b6f6f3e-1c1d-4d3a-9a51-4f6c3b0e9a01';

describe('Story 13.3a — field worker DTOs', () => {
  it('the member verify union accepts the worker session and the worker Pariwar choice', () => {
    expect(
      MemberOtpVerifyResponse.parse({
        sessionType: 'field_worker_session',
        accessToken: 'a',
        accessTokenExpiresAt: '2026-12-07T10:00:00.000Z',
        refreshToken: 'r',
        deviceId: 'd',
        fieldWorkerId: UUID,
        pariwarId: UUID,
      }).sessionType,
    ).toBe('field_worker_session');
    expect(
      MemberOtpVerifyResponse.parse({
        sessionType: 'field_worker_pariwar_select',
        registrations: [{ pariwarId: UUID, pariwarName: 'P', district: 'Patna' }],
        selectToken: 's',
      }).sessionType,
    ).toBe('field_worker_pariwar_select');
  });

  it('a worker session carries ⛔ memberId (strict)', () => {
    expect(() =>
      MemberOtpVerifyResponse.parse({
        sessionType: 'field_worker_session',
        accessToken: 'a',
        accessTokenExpiresAt: '2026-12-07T10:00:00.000Z',
        refreshToken: 'r',
        deviceId: 'd',
        fieldWorkerId: UUID,
        pariwarId: UUID,
        memberId: UUID,
      }),
    ).toThrow();
  });

  // Story 13.3b (AC7) — EDITED BY NAME: the home is now { district, code, counts }; `counts` is required (nullable) so a 13.3a-shaped
  // body without it fails — the installed-client premise is I12's. Story 13.3c (AC6, I10) — EDITED BY NAME: + `nextVisits` (a REQUIRED
  // key; an array of at most 3, or `null` since `-567` — "could not be read just now"), added to each home below; a 13.3b-shaped body
  // without it fails (13.3c I10).
  it('the home is exactly { district, code, counts, nextVisits } with a six-digit code; counts null or four non-negative integers', () => {
    const counts = { usedCode: 3, identityChecked: 2, feePaid: 1, firstContribution: 0 };
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null, nextVisits: [] })).toEqual({ district: 'Patna', code: '123456', counts: null, nextVisits: [] });
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts, nextVisits: [] })).toEqual({ district: 'Patna', code: '123456', counts, nextVisits: [] });
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', nextVisits: [] })).toThrow();
    // Code review 2026-12-09 — I10's premise: a 13.3a / 13.3b-shaped body (NO `nextVisits`) must FAIL to parse. The line above lost this
    // negative when `nextVisits: []` was added to it; `nextVisits: null` throws under `.optional()` too, so only THIS leg tells them apart.
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '12345', counts: null, nextVisits: [] })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null, nextVisits: [], earned: 0 })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, earned: 0 }, nextVisits: [] })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, usedCode: -1 }, nextVisits: [] })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, feePaid: 1.5 }, nextVisits: [] })).toThrow();
  });
});

describe('Story 13.3b — the people page (I2, I8)', () => {
  const line = { attributionId: UUID, name: 'Sita Devi', joinedOn: '2026-12-01', identityChecked: true, fee: 'paid', firstContribution: false } as const;

  it('a line is exactly the six fields; name and joinedOn nullable; an EMPTY name parses (⛔ .min(1) — a stored empty name must not 500)', () => {
    expect(FieldWorkerSelfPersonLine.parse(line)).toEqual(line);
    expect(FieldWorkerSelfPersonLine.parse({ ...line, name: null, joinedOn: null })).toEqual({ ...line, name: null, joinedOn: null });
    expect(FieldWorkerSelfPersonLine.parse({ ...line, name: '' }).name).toBe('');
    for (const fee of ['paid', 'not_paid', 'not_paid_optional']) expect(FieldWorkerSelfPersonLine.parse({ ...line, fee }).fee).toBe(fee);
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, fee: 'waived' })).toThrow();
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, joinedOn: '2026-12-01T10:00:00Z' })).toThrow();
    const missing: Record<string, unknown> = { ...line };
    delete missing['name'];
    expect(() => FieldWorkerSelfPersonLine.parse(missing)).toThrow();
  });

  it.each([
    ['a phone', { mobile: '9876543210' }],
    ['a UTR', { utr: '123456789012' }],
    ['a member id', { memberId: UUID }],
    ['the code-entry time', { capturedAt: '2026-12-01T10:00:00.000Z' }],
    ['a state', { state: 'withdrawn' }],
    ['an amount', { amountInr: 110 }],
  ])('I8 — a line with %s is refused (strict)', (_what, extra) => {
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, ...extra })).toThrow();
  });

  it('the page is exactly { items (≤ 25), nextCursor }', () => {
    expect(FieldWorkerSelfPeoplePage.parse({ items: [line], nextCursor: null })).toEqual({ items: [line], nextCursor: null });
    expect(FieldWorkerSelfPeoplePage.parse({ items: [], nextCursor: 'abc' }).nextCursor).toBe('abc');
    expect(() => FieldWorkerSelfPeoplePage.parse({ items: Array.from({ length: 26 }, () => line), nextCursor: null })).toThrow();
    expect(() => FieldWorkerSelfPeoplePage.parse({ items: [], nextCursor: null, total: 3 })).toThrow();
  });

  it('the query takes `cursor` (NO format check — the codec decides, one body for malformed and foreign) and a bounded `limit`', () => {
    expect(FieldWorkerSelfPeopleQuery.parse({})).toEqual({});
    expect(FieldWorkerSelfPeopleQuery.parse({ cursor: '!!not base64!!' })).toEqual({ cursor: '!!not base64!!' });
    expect(() => FieldWorkerSelfPeopleQuery.parse({ cursor: 'a', fieldWorkerId: UUID })).toThrow();
    // `limit` (forced pagination, Story 1.14 AC-3): 1–25, coerced from the query string; 26, 0, a fraction and `all` refused.
    expect(FieldWorkerSelfPeopleQuery.parse({ limit: '10' })).toEqual({ limit: 10 });
    for (const bad of ['26', '0', '1.5', 'all']) expect(() => FieldWorkerSelfPeopleQuery.parse({ limit: bad })).toThrow();
  });
});

describe('Story 13.3c — the visit plan DTOs (QC2 (h); I1, AC7; C7)', () => {
  const visit = { visitId: UUID, plannedOn: '2026-12-10', kind: 'school_visit', expectedPeople: 12, status: 'planned', metPeople: null } as const;
  const next = { visitId: UUID, plannedOn: '2026-12-10', kind: 'union_hall', expectedPeople: 0 } as const;
  const body = { plannedOn: '2026-12-10', kind: 'teacher_meetup', expectedPeople: 999 } as const;

  it('each DTO is EXACTLY its keys (QC2 (h))', () => {
    expect(Object.keys(FieldWorkerVisit.shape).sort()).toEqual(['expectedPeople', 'kind', 'metPeople', 'plannedOn', 'status', 'visitId']);
    expect(Object.keys(FieldWorkerNextVisit.shape).sort()).toEqual(['expectedPeople', 'kind', 'plannedOn', 'visitId']);
    expect(Object.keys(FieldWorkerVisitParams.shape)).toEqual(['visitId']);
    expect(Object.keys(FieldWorkerVisitPlanBody.shape).sort()).toEqual(['expectedPeople', 'kind', 'plannedOn']);
    expect(Object.keys(FieldWorkerVisitChangeBody.shape).sort()).toEqual(['expectedPeople', 'kind', 'plannedOn']);
    expect(Object.keys(FieldWorkerVisitCompleteBody.shape)).toEqual(['metPeople']);
    expect(Object.keys(FieldWorkerVisitCancelBody.shape)).toEqual([]);
    expect(Object.keys(FieldWorkerVisitResponse.shape)).toEqual(['visit']);
    expect(Object.keys(FieldWorkerVisitsQuery.shape).sort()).toEqual(['cursor', 'limit', 'view']);
    expect(Object.keys(FieldWorkerVisitsPage.shape).sort()).toEqual(['items', 'nextCursor']);
  });

  it.each([
    ['a place', { place: 'Govt school' }],
    ['a note', { note: 'bring forms' }],
    ['a name', { name: 'Sita Devi' }],
    ['the district', { district: 'Patna' }],
    ['GPS', { lat: 25.6 }],
    ['a timestamp', { createdAt: '2026-12-08T10:00:00.000Z' }],
  ])('I1 / AC7 — a visit, a next visit and each body with %s is refused (strict)', (_what, extra) => {
    expect(() => FieldWorkerVisit.parse({ ...visit, ...extra })).toThrow();
    expect(() => FieldWorkerNextVisit.parse({ ...next, ...extra })).toThrow();
    expect(() => FieldWorkerVisitPlanBody.parse({ ...body, ...extra })).toThrow();
    expect(() => FieldWorkerVisitChangeBody.parse({ ...body, ...extra })).toThrow();
    expect(() => FieldWorkerVisitCompleteBody.parse({ metPeople: 1, ...extra })).toThrow();
    expect(() => FieldWorkerVisitCancelBody.parse({ ...extra })).toThrow();
  });

  it('C7 — a kind outside the four, a count outside 0–999, an unreal date, metPeople where it must not be, a non-UUID id: all refused', () => {
    expect(FieldWorkerVisitPlanBody.parse(body)).toEqual(body);
    expect(FieldWorkerVisitPlanBody.parse({ ...body, expectedPeople: 0 }).expectedPeople).toBe(0);
    for (const bad of [
      { ...body, kind: 'market' },
      { ...body, expectedPeople: 1000 },
      { ...body, expectedPeople: -1 },
      { ...body, expectedPeople: 2.5 },
      { ...body, plannedOn: '2026-02-31' },
      { ...body, plannedOn: '10-12-2026' },
      { ...body, plannedOn: '2026-12-10T00:00:00Z' },
      { ...body, metPeople: 3 },
      { plannedOn: '2026-12-10', kind: 'other' },
    ]) {
      expect(() => FieldWorkerVisitPlanBody.parse(bad), JSON.stringify(bad)).toThrow();
      expect(() => FieldWorkerVisitChangeBody.parse(bad), JSON.stringify(bad)).toThrow();
    }
    expect(FieldWorkerVisitCompleteBody.parse({ metPeople: 999 })).toEqual({ metPeople: 999 });
    for (const bad of [{}, { metPeople: 1000 }, { metPeople: -1 }, { metPeople: '3' }]) expect(() => FieldWorkerVisitCompleteBody.parse(bad)).toThrow();
    expect(FieldWorkerVisitCancelBody.parse({})).toEqual({});
    expect(() => FieldWorkerVisitCancelBody.parse({ metPeople: 1 })).toThrow();
    expect(FieldWorkerVisitParams.parse({ visitId: UUID })).toEqual({ visitId: UUID });
    for (const bad of ['not-a-uuid', '123', '']) expect(() => FieldWorkerVisitParams.parse({ visitId: bad })).toThrow();
  });

  it('a visit: metPeople a number or null; status one of three; the response wraps exactly one visit', () => {
    expect(FieldWorkerVisit.parse({ ...visit, status: 'done', metPeople: 7 }).metPeople).toBe(7);
    expect(() => FieldWorkerVisit.parse({ ...visit, status: 'expired' })).toThrow();
    expect(FieldWorkerVisitResponse.parse({ visit })).toEqual({ visit });
    expect(() => FieldWorkerVisitResponse.parse({ visit, extra: 1 })).toThrow();
  });

  it('the query: view REQUIRED (upcoming | past), cursor free text (the codec decides), limit 1–25; the page ≤ 25; the home ≤ 3 next visits', () => {
    expect(FieldWorkerVisitsQuery.parse({ view: 'upcoming' })).toEqual({ view: 'upcoming' });
    expect(FieldWorkerVisitsQuery.parse({ view: 'past', cursor: '!!', limit: '5' })).toEqual({ view: 'past', cursor: '!!', limit: 5 });
    for (const bad of [{}, { view: 'all' }, { view: 'past', limit: '26' }, { view: 'past', limit: '0' }, { view: 'past', fieldWorkerId: UUID }]) {
      expect(() => FieldWorkerVisitsQuery.parse(bad), JSON.stringify(bad)).toThrow();
    }
    expect(() => FieldWorkerVisitsPage.parse({ items: Array.from({ length: 26 }, () => visit), nextCursor: null })).toThrow();
    const home = { district: 'Patna', code: '123456', counts: null };
    expect(FieldWorkerSelfHome.parse({ ...home, nextVisits: [next, next, next] }).nextVisits).toHaveLength(3);
    expect(() => FieldWorkerSelfHome.parse({ ...home, nextVisits: [next, next, next, next] })).toThrow();
    // Decision `2026-12-09-567` (code review D1, superseding `-565` QC2 (g)'s "never null" BY NAME): `null` is "could not be read just now" —
    // ⛔ "none planned" (`[]`) — and the KEY stays required (a 13.3b-shaped body without it still fails, above).
    expect(FieldWorkerSelfHome.parse({ ...home, nextVisits: null }).nextVisits).toBeNull();
    expect(FieldWorkerSelfHome.parse({ ...home, nextVisits: [] }).nextVisits).toEqual([]);
    expect(() => FieldWorkerSelfHome.parse({ ...home, nextVisits: undefined })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ ...home, nextVisits: 'none' })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ ...home, nextVisits: [{ ...next, status: 'planned' }] })).toThrow();
  });
});
