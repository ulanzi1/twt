// Story 13.3a — the field worker's own-app DTOs: the two new verify answers on the member union and the worker's home. Strict shapes;
// the code is six digits; nothing money (I11). Story 13.3b widens the home with `counts` (nullable — the switch) and adds the people
// page: the line is EXACTLY six fields (I2), red against a phone / UTR / member id / captured_at mutant (I8).

import { describe, expect, it } from 'vitest';

import {
  FieldWorkerSelfHome,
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
  // body without it fails — the installed-client premise is I12's.
  it('the home is exactly { district, code, counts } with a six-digit code; counts null or four non-negative integers', () => {
    const counts = { usedCode: 3, identityChecked: 2, feePaid: 1, firstContribution: 0 };
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null })).toEqual({ district: 'Patna', code: '123456', counts: null });
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts })).toEqual({ district: 'Patna', code: '123456', counts });
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456' })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '12345', counts: null })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: null, earned: 0 })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, earned: 0 } })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, usedCode: -1 } })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', counts: { ...counts, feePaid: 1.5 } })).toThrow();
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
