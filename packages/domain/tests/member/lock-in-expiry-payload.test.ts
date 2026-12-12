// Story 3.14 Task 5.1 — the `member.lock_in_expired` payload the tick builds, DB-free (code review R2-P7: the live spec checked
// these only behind `skipIf(!DATABASE_URL)`, so a run without a database proved none of them).
//
//   · the payload parses the STRICT schema, and `to_state` agrees with what the reducer does with `kyc_verified`;
//   · `kyc_verified` is a BOOLEAN — the 10.19 trap: a payload that omits it (or sends anything else) makes the reducer return
//     IDENTITY, so a member would stay in `lock-in` and nothing would fail;
//   · `kyc_verified` over the identity standing the tick feeds it: strength × `trustee_verified` × no row.

import { describe, expect, it } from 'vitest';

import { isKycIdentityVerified } from '../../src/kyc/identity-verified.js';
import { LockInExpiredPayloadSchema } from '../../src/member/events.js';
import { lockInExpiredPayload } from '../../src/member/lock-in-expiry.js';
import { memberStateMachine } from '../../src/member/state.js';

/** The reducer's answer to `payload`, from `lock-in` (the Submit path: signup → manual KYC → joining submitted → lock-in). */
const foldFrom = (payload: unknown) =>
  memberStateMachine.fold([
    { type: 'member.signup_initiated', payload: {} },
    { type: 'member.kyc_manual_fallback', payload: {} },
    { type: 'member.joining_submitted', payload: {} },
    { type: 'member.lock_in_expired', payload },
  ]);

describe('lockInExpiredPayload', () => {
  it.each([
    [true, 'active'],
    [false, 'pending-valid'],
  ] as const)('kyc_verified=%s — parses the strict schema and the reducer lands on `to_state` (%s)', (kycVerified, want) => {
    const payload = lockInExpiredPayload(kycVerified);
    expect(LockInExpiredPayloadSchema.parse(payload)).toEqual({
      from_state: 'lock-in',
      to_state: want,
      trigger: 'lock_in_expired',
      actor: 'system',
      kyc_verified: kycVerified,
    });
    expect(payload.to_state).toBe(want);
    expect(foldFrom(payload)).toBe(want);
  });

  it('kyc_verified is a boolean — a payload without it, or with a non-boolean, is REFUSED by the schema and is identity in the reducer', () => {
    const without: Record<string, unknown> = { ...lockInExpiredPayload(true) };
    delete without['kyc_verified'];
    expect(LockInExpiredPayloadSchema.safeParse(without).success).toBe(false);
    expect(foldFrom(without)).toBe('lock-in'); // the trap: nothing throws, the member just never leaves
    for (const bad of ['true', 1, null, undefined]) {
      const payload = { ...lockInExpiredPayload(true), kyc_verified: bad };
      expect(LockInExpiredPayloadSchema.safeParse(payload).success).toBe(false);
      expect(foldFrom(payload)).toBe('lock-in');
    }
  });

  it('the schema is strict — an extra key is refused', () => {
    expect(LockInExpiredPayloadSchema.safeParse({ ...lockInExpiredPayload(true), extra: 1 }).success).toBe(false);
  });
});

describe('kyc_verified = isKycIdentityVerified(standing) — the tick fails CLOSED', () => {
  const strengths = ['aadhaar_kyc', 'self_declared', 'documents_uploaded', 'unverified'] as const;
  it.each(strengths.flatMap((s) => [true, false].map((trusteeVerified) => [s, trusteeVerified] as const)))(
    'strength %s, trustee_verified %s',
    (verificationStrength, trusteeVerified) => {
      const verified = isKycIdentityVerified({ verificationStrength, trusteeVerified });
      expect(verified).toBe(verificationStrength === 'aadhaar_kyc' || trusteeVerified);
      expect(foldFrom(lockInExpiredPayload(verified))).toBe(verified ? 'active' : 'pending-valid');
    },
  );

  it('no KYC row ⇒ not verified ⇒ pending-valid', () => {
    const verified = isKycIdentityVerified(null);
    expect(verified).toBe(false);
    expect(foldFrom(lockInExpiredPayload(verified))).toBe('pending-valid');
  });
});
