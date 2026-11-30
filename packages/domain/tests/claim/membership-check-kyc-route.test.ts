// Story 3.16 (DL2 (c), AC 15; code review R13) — the staff label of how the deceased's identity record stands. DB-FREE.
//
// `membershipCheckKycRoute` had NO test. Story 3.16 added its `documents_unchecked` arm; delete that line and a member who sent
// photos falls through to `unverified` — the false label DL2 (c) forbids (the identity check IS still required, and "unverified"
// says the enum's never-written third value). These legs run every strength × trustee flag, and pin the lockstep with
// `isIdentityCheckRequired` (which must treat the photos route like the typed-in one: required until staff confirm).

import { describe, expect, it } from 'vitest';

import {
  MEMBERSHIP_CHECK_KYC_ROUTES,
  isIdentityCheckRequired,
  membershipCheckKycRoute,
} from '../../src/claim/membership-check-approval.js';

describe('membershipCheckKycRoute (DL2 (c))', () => {
  const cases: ReadonlyArray<[string, boolean, (typeof MEMBERSHIP_CHECK_KYC_ROUTES)[number], boolean]> = [
    // [verificationStrength, trusteeVerified, route, identity check required?]
    ['aadhaar_kyc', false, 'digilocker', false],
    ['aadhaar_kyc', true, 'digilocker', false], // DigiLocker wins over the staff flag
    ['self_declared', false, 'typed_in_unchecked', true],
    ['self_declared', true, 'trustee_verified', false],
    ['documents_uploaded', false, 'documents_unchecked', true], // ⭐ the arm Story 3.16 added
    ['documents_uploaded', true, 'trustee_verified', false], // ⭐ a confirmed E member keeps the existing label (DL12 (g))
    ['unverified', false, 'unverified', true],
    ['unverified', true, 'trustee_verified', false],
  ];

  for (const [strength, trusteeVerified, route, required] of cases) {
    it(`${strength} · trustee ${trusteeVerified ? 'verified' : 'not verified'} → ${route} (identity check ${required ? 'required' : 'not required'})`, () => {
      expect(membershipCheckKycRoute({ verificationStrength: strength, trusteeVerified })).toBe(route);
      expect(isIdentityCheckRequired({ verificationStrength: strength, trusteeVerified })).toBe(required);
    });
  }

  it('no KYC row → `no_record` and the check is required (fails closed)', () => {
    expect(membershipCheckKycRoute(null)).toBe('no_record');
    expect(isIdentityCheckRequired(null)).toBe(true);
  });

  it('every route the function can return is in the registry (a new arm cannot hide from `MEMBERSHIP_CHECK_KYC_ROUTES`)', () => {
    const returned = new Set(
      [...cases.map(([strength, trusteeVerified]) => membershipCheckKycRoute({ verificationStrength: strength, trusteeVerified })), membershipCheckKycRoute(null)],
    );
    for (const route of returned) expect(MEMBERSHIP_CHECK_KYC_ROUTES).toContain(route);
    expect(returned).toContain('documents_unchecked');
  });
});
