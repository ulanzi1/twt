// Story 13.3a — the field worker's own-app DTOs: the two new verify answers on the member union and the worker's home. Strict shapes;
// the code is six digits; nothing money (I11) — the home carries exactly `district` and `code`.

import { describe, expect, it } from 'vitest';

import { FieldWorkerSelfHome, MemberOtpVerifyResponse } from '../src/index.js';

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

  it('the home is exactly { district, code } with a six-digit code', () => {
    expect(FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456' })).toEqual({ district: 'Patna', code: '123456' });
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '12345' })).toThrow();
    expect(() => FieldWorkerSelfHome.parse({ district: 'Patna', code: '123456', earned: 0 })).toThrow();
  });
});
