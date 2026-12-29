// Story 13.3a — the field worker's own-app DTOs: the two new verify answers on the member union and the worker's home. Strict shapes;
// the code is six digits; nothing money (I11). Story 13.3b widens the home with `counts` (nullable — the switch) and adds the people
// page: the line is EXACTLY six fields (I2), red against a phone / UTR / member id / captured_at mutant (I8). Story 13.3f (AC4; DL7) —
// the line is the joining checklist, EXACTLY eleven fields (`removed`, DL8); the counts are three; every negative leg starts from a VALID new-shape line and
// changes ONE thing (a 13.3b-shaped body failing would prove nothing).

import { describe, expect, it } from 'vitest';

import {
  FIELD_WORKER_SELF_IDENTITY_STEPS,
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
  FIELD_WORKER_SELF_REACH_STATES,
  FieldWorkerSelfPersonLine,
  FieldWorkerSelfPersonParams,
  FieldWorkerSelfReachCheckBody,
  FieldWorkerSelfReachCheckResponse,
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
  // Story 13.3f (DL6) — EDITED BY NAME: three counts; `firstContribution` is refused (strict).
  it('the home is exactly { district, code, counts, nextVisits, canStartRegistrations } with a six-digit code; counts null or three non-negative integers', () => {
    const counts = { usedCode: 3, identityChecked: 2, feePaid: 1 };
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null, nextVisits: [], canStartRegistrations: false })).toEqual({ district: 'Patna', code: '123456', counts: null, nextVisits: [], canStartRegistrations: false });
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts, nextVisits: [], canStartRegistrations: false })).toEqual({ district: 'Patna', code: '123456', counts, nextVisits: [], canStartRegistrations: false });
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', nextVisits: [], canStartRegistrations: false })).toThrow();
    // Code review 2026-12-09 — I10's premise: a 13.3a / 13.3b-shaped body (NO `nextVisits`) must FAIL to parse. The line above lost this
    // negative when `nextVisits: [], canStartRegistrations: false` was added to it; `nextVisits: null` throws under `.optional()` too, so only THIS leg tells them apart.
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '12345', counts: null, nextVisits: [], canStartRegistrations: false })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null, nextVisits: [], canStartRegistrations: false, earned: 0 })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, earned: 0 }, nextVisits: [], canStartRegistrations: false })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, usedCode: -1 }, nextVisits: [], canStartRegistrations: false })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, feePaid: 1.5 }, nextVisits: [], canStartRegistrations: false })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, firstContribution: 0 }, nextVisits: [], canStartRegistrations: false })).toThrow();
    expect(Object.keys(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts, nextVisits: [], canStartRegistrations: false }).counts!).sort()).toEqual(['feePaid', 'identityChecked', 'usedCode']);
    // Story 13.9 — REQUIRED: a body without it fails, whatever else is right.
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts, nextVisits: [] })).toThrow();
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts, nextVisits: [], canStartRegistrations: true }).canStartRegistrations).toBe(true);
  });
});

describe('Story 13.3b — the people page (I2, I8); Story 13.3f — the joining checklist (AC4, DL7)', () => {
  const line = {
    attributionId: UUID,
    name: 'Sita Devi',
    joinedOn: '2026-12-01',
    termsAccepted: true,
    identity: 'waiting_for_check',
    workplaceGiven: true,
    designationGiven: true,
    nomineesGiven: true,
    healthFormFilled: true,
    fee: 'not_paid_optional',
    feeDaysLeft: 12,
    removed: false,
    reach: { state: 'asked', askedOn: '2026-12-20', mayAsk: false },
  } as const;

  it('a line is exactly the thirteen fields (Story 13.6a — `reach`); name and joinedOn nullable; an EMPTY name parses (⛔ .min(1) — a stored empty name must not 500)', () => {
    expect(FieldWorkerSelfPersonLine.parse(line)).toEqual(line);
    expect(Object.keys(FieldWorkerSelfPersonLine.parse(line)).sort()).toEqual([
      'attributionId',
      'designationGiven',
      'fee',
      'feeDaysLeft',
      'healthFormFilled',
      'identity',
      'joinedOn',
      'name',
      'nomineesGiven',
      'reach',
      'removed',
      'termsAccepted',
      'workplaceGiven',
    ]);
    expect(FieldWorkerSelfPersonLine.parse({ ...line, name: null, joinedOn: null })).toEqual({ ...line, name: null, joinedOn: null });
    expect(FieldWorkerSelfPersonLine.parse({ ...line, name: '' }).name).toBe('');
    for (const fee of ['paid', 'not_paid', 'not_paid_optional']) expect(FieldWorkerSelfPersonLine.parse({ ...line, fee }).fee).toBe(fee);
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, fee: 'waived' })).toThrow();
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, joinedOn: '2026-12-01T10:00:00Z' })).toThrow();
    const missing: Record<string, unknown> = { ...line };
    delete missing['name'];
    expect(() => FieldWorkerSelfPersonLine.parse(missing)).toThrow();
  });

  it('13.3f — the five identity words parse, in DL7 order; anything else is refused', () => {
    expect(FIELD_WORKER_SELF_IDENTITY_STEPS).toEqual(['checked', 'not_yet', 'waiting_for_check', 'new_photos_needed', 'could_not_confirm']);
    for (const identity of FIELD_WORKER_SELF_IDENTITY_STEPS) expect(FieldWorkerSelfPersonLine.parse({ ...line, identity }).identity).toBe(identity);
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, identity: 'verified' })).toThrow();
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, identity: 'details_do_not_match' })).toThrow(); // ⛔ the reason
  });

  it('13.3f — the erased line: the four step booleans accept null; feeDaysLeft 0–30 or null', () => {
    const erased = { ...line, name: null, termsAccepted: null, workplaceGiven: null, designationGiven: null, nomineesGiven: null, healthFormFilled: null };
    expect(FieldWorkerSelfPersonLine.parse(erased)).toEqual(erased);
    for (const n of [0, 1, 30, null]) expect(FieldWorkerSelfPersonLine.parse({ ...line, feeDaysLeft: n }).feeDaysLeft).toBe(n);
  });

  // 13.3f DL8 (`-581` C) — `removed` is a REQUIRED boolean: a removed person's line says so; ⛔ a reason, who, when.
  it('13.3f DL8 — `removed` is a required boolean (true and false parse; a string, null or absence is refused); ⛔ a reason beside it', () => {
    for (const removed of [true, false]) expect(FieldWorkerSelfPersonLine.parse({ ...line, removed, feeDaysLeft: null }).removed).toBe(removed);
    for (const bad of ['yes', null, 1]) expect(() => FieldWorkerSelfPersonLine.parse({ ...line, removed: bad })).toThrow();
    for (const extra of [{ removedReason: 'misconduct' }, { removedOn: '2026-12-01' }, { removedBy: 'x' }]) {
      expect(() => FieldWorkerSelfPersonLine.parse({ ...line, removed: true, ...extra })).toThrow();
    }
  });

  // Story 13.6a (AC4; `-722` Q3 A) — the worker's own ask; ⛔ what the officer found, who they are or when.
  it('13.6a — `reach` is exactly `{ state, askedOn, mayAsk }`, three states; ⛔ the answer beside it', () => {
    expect(FIELD_WORKER_SELF_REACH_STATES).toEqual(['none', 'asked', 'looked_into']);
    for (const state of FIELD_WORKER_SELF_REACH_STATES) expect(FieldWorkerSelfPersonLine.parse({ ...line, reach: { state, askedOn: null, mayAsk: true } }).reach.state).toBe(state);
    for (const bad of [
      { state: 'reached', askedOn: null, mayAsk: false },
      { state: 'looked_into', askedOn: '2026-12-20', mayAsk: true, outcome: 'not_reached' },
      { state: 'looked_into', askedOn: '2026-12-20', mayAsk: true, checkedOn: '2026-12-21' },
      { state: 'asked', askedOn: '2026-12-20T10:00:00Z', mayAsk: false },
      { state: 'none', askedOn: null },
      null,
    ]) {
      expect(() => FieldWorkerSelfPersonLine.parse({ ...line, reach: bad }), JSON.stringify(bad)).toThrow();
    }
    expect(FieldWorkerSelfReachCheckBody.parse({})).toEqual({});
    expect(() => FieldWorkerSelfReachCheckBody.parse({ reason: 'moved away' })).toThrow(); // ⛔ anything typed
    expect(() => FieldWorkerSelfPersonParams.parse({ attributionId: 'x' })).toThrow();
    const answer = { attributionId: UUID, reach: { state: 'none', askedOn: null, mayAsk: true } };
    expect(FieldWorkerSelfReachCheckResponse.parse(answer)).toEqual(answer);
    expect(() => FieldWorkerSelfReachCheckResponse.parse({ ...answer, checkId: UUID })).toThrow();
  });

  it.each([
    ['the old first-contribution step', { firstContribution: false }],
    ['the old identity boolean', { identityChecked: true }],
  ])('13.3f — a VALID line plus %s is refused (strict)', (_what, extra) => {
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, ...extra })).toThrow();
  });

  it.each([
    ['31 days left', { feeDaysLeft: 31 }],
    ['-1 days left', { feeDaysLeft: -1 }],
    ['1.5 days left', { feeDaysLeft: 1.5 }],
    ['an identity outside the five', { identity: 'verified' }],
    ['a step as a string', { termsAccepted: 'yes' }],
  ])('13.3f — a VALID line with %s is refused', (_what, change) => {
    expect(() => FieldWorkerSelfPersonLine.parse({ ...line, ...change })).toThrow();
  });

  it.each(['termsAccepted', 'identity', 'workplaceGiven', 'designationGiven', 'nomineesGiven', 'healthFormFilled', 'feeDaysLeft', 'removed', 'reach'])('13.3f — a VALID line WITHOUT %s is refused (every key required)', (key) => {
    const missing: Record<string, unknown> = { ...line };
    delete missing[key];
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
    const home = { district: 'Patna', code: '123456', counts: null, canStartRegistrations: false };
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
