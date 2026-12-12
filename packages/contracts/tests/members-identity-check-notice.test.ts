// Story 3.13a (Task 2; AC3, DL5, N3) — the member's notice contract: the reason code ONLY, `.strict()` at both levels, the
// reason enum REUSED from 3.13's contract (⛔ a third copy) and in lockstep with the domain's.

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { IDENTITY_CHECK_NOT_CONFIRMED_REASONS, MemberIdentityCheckNoticeResponse } from '../src/index.js';

describe('Story 3.13a — MemberIdentityCheckNoticeResponse', () => {
  it.each(IDENTITY_CHECK_NOT_CONFIRMED_REASONS)('a notice with the reason `%s` parses', (reason) => {
    // Story 3.16a (AC 10 — an EXPECTED edit): `resend` is REQUIRED; `null` here.
    expect(MemberIdentityCheckNoticeResponse.parse({ notice: { reason, resend: null }, waiting: false })).toEqual({ notice: { reason, resend: null }, waiting: false });
  });

  it('`notice: null` parses (⛔ card)', () => {
    expect(MemberIdentityCheckNoticeResponse.parse({ notice: null, waiting: false })).toEqual({ notice: null, waiting: false });
  });

  it('the reasons are the domain\'s four, in order (the enum is 3.13\'s, reused)', () => {
    expect([...IDENTITY_CHECK_NOT_CONFIRMED_REASONS]).toEqual([...schema.IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS]);
  });

  it('⭐ N3 — an extra key is REFUSED on the notice (a note, a date, who checked) and on the envelope', () => {
    for (const extra of [{ note: 'x' }, { decidedAt: '2026-11-20T00:00:00.000Z' }, { decidedByDisplay: 'Asha' }]) {
      // Story 3.16a (AC 10 — an EXPECTED edit): the base carries `resend: null`, so the leg fails for the EXTRA key, ⛔ the missing one.
      expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason: 'photo_does_not_match', resend: null, ...extra }, waiting: false }).success).toBe(
        false,
      );
    }
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: null, waiting: false, extra: 1 }).success).toBe(false);
  });

  // Story 3.16 (AC 15 — an EXPECTED edit): `documents_unreadable` is now a KNOWN reason (`-532` DL2 (e); its words `-531`
  // Q1 (a)), so the unknown-reason leg moves to another value; the two new reasons parse.
  it('an unknown reason is refused (`3.13a-G3`), and a missing `notice` is refused', () => {
    // Story 3.16a (AC 10 — an EXPECTED edit): `resend: null` in each base, so each fails (or parses) for its OWN reason.
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason: 'photo_too_old', resend: null }, waiting: false }).success).toBe(false);
    for (const reason of ['documents_unreadable', 'aadhaar_number_visible']) {
      expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason, resend: null }, waiting: false }).success).toBe(true);
    }
    // Story 3.14 — `waiting` in the base, so the leg fails for the missing `notice` alone.
    expect(MemberIdentityCheckNoticeResponse.safeParse({ waiting: false }).success).toBe(false);
  });

  // Story 3.16a (DL9; AC 10) — `resend` is REQUIRED and closed: `available` | `sent` | `null`.
  it('⭐ resend: `available`, `sent` and `null` parse; a missing `resend` and an unknown value are refused', () => {
    for (const resend of ['available', 'sent', null]) {
      expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason: 'documents_unreadable', resend }, waiting: false }).success, String(resend)).toBe(true);
    }
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason: 'documents_unreadable' }, waiting: false }).success).toBe(false);
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason: 'documents_unreadable', resend: 'pending' }, waiting: false }).success).toBe(false);
  });

  // Story 3.14 (`-584` Q2 (b) A) — `waiting` is REQUIRED; `true` only with ⛔ notice.
  it('⭐ waiting: required; `true` parses with `notice: null`; `true` beside a notice is refused; a missing `waiting` is refused', () => {
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: null, waiting: true }).success).toBe(true);
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: null, waiting: false }).success).toBe(true);
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: { reason: 'member_not_reached', resend: null }, waiting: true }).success).toBe(false);
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: null }).success).toBe(false);
    expect(MemberIdentityCheckNoticeResponse.safeParse({ notice: null, waiting: 'yes' }).success).toBe(false);
  });
});
