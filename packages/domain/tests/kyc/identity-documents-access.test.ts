// Story 3.16 (DL8a, AC 10; code review R13) — which held photos staff may view and destroy. DB-FREE, EXHAUSTIVE.
//
// `identityDocumentAccessIneligibility` is the ONE pure function behind the photo link and the destroy act (the O8 cost line
// promised it "its own legs"; none existed). It runs over every lifecycle state × death-report flag × photo kind, against a rule
// stated here in words, not copied from the code:
//   · a member whose record is erased (`anonymized`) is refused every photo — and that wins over a death report;
//   · otherwise, under a standing death report, ONLY the Aadhaar photo is reachable (`-531` Q4 A);
//   · otherwise every state — including `pending-fee`, a confirmed member and `active` — may be viewed and destroyed (O8,
//     "any held copy"; ⛔ 3.13's "awaiting a check" rule).

import { describe, expect, it } from 'vitest';

import { identityDocumentAccessIneligibility } from '../../src/kyc/identity-documents.js';
import { MEMBER_LIFECYCLE_STATES } from '../../src/member/state.js';
import { IDENTITY_DOCUMENT_KINDS } from '../../src/schema/member_identity_documents.js';

describe('identityDocumentAccessIneligibility (DL8a)', () => {
  it('the grid is not vacuous: every lifecycle state, both report flags and all three kinds are walked', () => {
    expect(MEMBER_LIFECYCLE_STATES).toContain('anonymized');
    expect(MEMBER_LIFECYCLE_STATES).toContain('pending-fee');
    expect(MEMBER_LIFECYCLE_STATES.length).toBeGreaterThan(5);
    expect([...IDENTITY_DOCUMENT_KINDS]).toEqual(['pan_card', 'aadhaar_masked', 'selfie']);
  });

  for (const state of MEMBER_LIFECYCLE_STATES) {
    for (const deathReported of [false, true]) {
      for (const kind of IDENTITY_DOCUMENT_KINDS) {
        const expected = state === 'anonymized' ? 'anonymized' : deathReported && kind !== 'aadhaar_masked' ? 'death_reported' : null;
        it(`${state} · ${deathReported ? 'death reported' : 'no report'} · ${kind} → ${expected ?? 'allowed'}`, () => {
          expect(identityDocumentAccessIneligibility({ state, deathReported, kind })).toBe(expected);
        });
      }
    }
  }

  it('an erased member under a death report is still `anonymized` (the erasure reason wins — nothing is left to show)', () => {
    expect(identityDocumentAccessIneligibility({ state: 'anonymized', deathReported: true, kind: 'pan_card' })).toBe('anonymized');
    expect(identityDocumentAccessIneligibility({ state: 'anonymized', deathReported: true, kind: 'aadhaar_masked' })).toBe('anonymized');
  });
});
