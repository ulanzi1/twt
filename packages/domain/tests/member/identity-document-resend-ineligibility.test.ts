// Story 3.16a (Task 2.2; AC 4) — THE "may send the photos again" rule (DL3, I3): every row of DL3's table, under DL3's order, and
// the `routeClosed` legs. DB-FREE. A source pin shows the rule exists ONCE, calls 3.13's rule, and is called by every reader.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  identityDocumentResendIneligibility,
  type IdentityDocumentResendFacts,
} from '../../src/member/identity-validation.js';

/** The ONE population that may re-send: a `lock-in` member, uploads, not verified, live row "could not be read", no newer set. */
const MAY: IdentityDocumentResendFacts = {
  state: 'lock-in',
  moderationStatus: 'none',
  kyc: { verificationStrength: 'documents_uploaded', trusteeVerified: false },
  digilockerProfile: false,
  live: { outcome: 'not_confirmed', notConfirmedReason: 'documents_unreadable' },
  currentSetSentAfterLiveDecision: false,
  deathReported: false,
  routeClosed: false,
};
const rule = (over: Partial<IdentityDocumentResendFacts>) => identityDocumentResendIneligibility({ ...MAY, ...over });

describe('Story 3.16a DL3 — identityDocumentResendIneligibility, one leg per population', () => {
  it('⭐ lock-in / pending-valid, live "could not be read", no newer set ⇒ null (may re-send)', () => {
    expect(rule({})).toBeNull();
    expect(rule({ state: 'pending-valid' })).toBeNull();
  });

  it('⭐ the same, suspended ⇒ null (3.13 checks a suspended member)', () => {
    expect(rule({ moderationStatus: 'suspended' })).toBeNull();
  });

  it('pending-kyc (still joining) ⇒ not_joined — FIRST, before every other fact', () => {
    expect(rule({ state: 'pending-kyc' })).toBe('not_joined');
    expect(rule({ state: 'pending-kyc', deathReported: true, digilockerProfile: true, live: null })).toBe('not_joined');
  });

  it('pending-fee (photos sent, joining not finished) ⇒ not_awaited (3.13: state_not_eligible)', () => {
    expect(rule({ state: 'pending-fee', live: null })).toBe('not_awaited');
    expect(rule({ state: 'pending-fee' })).toBe('not_awaited');
  });

  it('a standing death report ⇒ death_reported — before the route and 3.13’s rule', () => {
    expect(rule({ deathReported: true })).toBe('death_reported');
    expect(rule({ deathReported: true, digilockerProfile: true, state: 'terminated' as never })).toBe('death_reported');
  });

  it('a DigiLocker profile, or a strength other than documents_uploaded, or no KYC row ⇒ not_documents_route (before 3.13’s rule)', () => {
    expect(rule({ digilockerProfile: true })).toBe('not_documents_route');
    expect(rule({ digilockerProfile: true, kyc: { verificationStrength: 'aadhaar_kyc', trusteeVerified: true } })).toBe('not_documents_route');
    expect(rule({ kyc: { verificationStrength: 'self_declared', trusteeVerified: false } })).toBe('not_documents_route');
    expect(rule({ kyc: null })).toBe('not_documents_route');
  });

  it('verified (incl. a confirmed live row — the writer sets both in one transaction) ⇒ already_verified (step 4)', () => {
    expect(rule({ kyc: { verificationStrength: 'documents_uploaded', trusteeVerified: true } })).toBe('already_verified');
    expect(
      rule({ kyc: { verificationStrength: 'documents_uploaded', trusteeVerified: true }, live: { outcome: 'confirmed', notConfirmedReason: null } }),
    ).toBe('already_verified');
  });

  it('terminated, active, and every later state ⇒ not_awaited', () => {
    expect(rule({ moderationStatus: 'terminated' })).toBe('not_awaited');
    for (const state of ['active', 'active-in-grace', 'lapsed-unpaid', 'withdrawn', 'anonymized'] as const) {
      expect(rule({ state }), state).toBe('not_awaited');
    }
  });

  it('no live row (never reviewed) ⇒ not_awaited (step 5); a confirmed live row in a pure leg ⇒ not_awaited', () => {
    expect(rule({ live: null })).toBe('not_awaited');
    expect(rule({ live: { outcome: 'confirmed', notConfirmedReason: null } })).toBe('not_awaited');
  });

  it('a live not_confirmed row with ANY other reason ⇒ other_reason', () => {
    for (const reason of ['aadhaar_number_visible', 'member_not_reached', 'no_document_shown', 'details_do_not_match', 'photo_does_not_match'] as const) {
      expect(rule({ live: { outcome: 'not_confirmed', notConfirmedReason: reason } }), reason).toBe('other_reason');
    }
  });

  it('⭐ the current set was sent AFTER the live row was decided ⇒ awaiting_review — whatever the seam says (true, false, undefined)', () => {
    for (const routeClosed of [true, false, undefined]) {
      expect(rule({ currentSetSentAfterLiveDecision: true, routeClosed }), String(routeClosed)).toBe('awaiting_review');
    }
  });

  it('⭐ the seam says the photos route is closed, no new photos waiting ⇒ route_closed (PQ5 A); undefined ⇒ as if open', () => {
    expect(rule({ routeClosed: true })).toBe('route_closed');
    expect(rule({ routeClosed: undefined })).toBeNull();
  });
});

describe('Story 3.16a DL3 — ONE rule (I3), a source pin', () => {
  const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
  const validation = read('../../src/member/identity-validation.ts');
  const body = (src: string, name: string): string => {
    const start = src.indexOf(`export function ${name}(`) >= 0 ? src.indexOf(`export function ${name}(`) : src.indexOf(`export async function ${name}(`);
    expect(start, name).toBeGreaterThanOrEqual(0);
    const end = src.indexOf('\n}\n', start);
    return src.slice(start, end);
  };

  it('is defined exactly once, in member/identity-validation.ts, and CALLS identityValidationIneligibility', () => {
    expect(validation.match(/export function identityDocumentResendIneligibility\(/g)).toHaveLength(1);
    expect(body(validation, 'identityDocumentResendIneligibility')).toContain('identityValidationIneligibility(facts)');
  });

  it('the notice read, the queue page read and the staff detail read each call it', () => {
    for (const name of ['readMemberIdentityCheckNotice', 'listIdentityCheckQueuePage', 'readIdentityCheckDetail']) {
      expect(body(validation, name), name).toContain('identityDocumentResendIneligibility(');
    }
  });

  it('the member gate (and so the resend route) calls it — apps/api/src/modules/kyc-documents/handlers.ts', () => {
    const handlers = read('../../../../apps/api/src/modules/kyc-documents/handlers.ts');
    expect(handlers).toContain('identityDocumentResendIneligibility(');
  });
});
