// Story 13.3f (AC1 "a table-driven unit test walks DL3's order"; DL3) — the identity word of a checklist line, pure. Each row differs from
// a base fact set by what it names; the expected word is the FIRST DL3 step that applies.

import { describe, expect, it } from 'vitest';

import {
  ATTRIBUTED_IDENTITY_STEPS,
  attributedIdentityStep,
  type AttributedIdentityFacts,
  type AttributedIdentityStep,
} from '../../src/member-attribution/index.js';
import { IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS } from '../../src/schema/member_identity_validations.js';

/** A typed-in member with photos, joined, on the Trust's list, never reviewed; the route OPEN. */
const BASE: AttributedIdentityFacts = {
  state: 'lock-in',
  moderationStatus: 'none',
  kyc: { verificationStrength: 'documents_uploaded', trusteeVerified: false },
  digilockerProfile: false,
  live: null,
  currentSetSentAfterLiveDecision: false,
  routeClosed: false,
};

const unreadable = { outcome: 'not_confirmed', notConfirmedReason: 'documents_unreadable' } as const;

const ROWS: ReadonlyArray<readonly [string, Partial<AttributedIdentityFacts>, AttributedIdentityStep]> = [
  // 1. no KYC row
  ['1 — no KYC row', { kyc: null }, 'not_yet'],
  ['1 — no KYC row wins over a live not_confirmed row', { kyc: null, live: unreadable }, 'not_yet'],
  // 2. verified
  ['2 — DigiLocker', { kyc: { verificationStrength: 'aadhaar_kyc', trusteeVerified: false }, digilockerProfile: true }, 'checked'],
  ['2 — staff confirmed a typed-in identity', { kyc: { verificationStrength: 'self_declared', trusteeVerified: true } }, 'checked'],
  ['2 — verified wins over a stale not_confirmed row and TERMINATED', { kyc: { verificationStrength: 'self_declared', trusteeVerified: true }, live: unreadable, moderationStatus: 'terminated' }, 'checked'],
  ['2 — verified even when erased', { state: 'anonymized', kyc: { verificationStrength: 'aadhaar_kyc', trusteeVerified: false } }, 'checked'],
  // 3. may send photos again
  ['3 — "could not be read", route open', { live: unreadable }, 'new_photos_needed'],
  ['3 — suspended still may (3.13: identity is a fact)', { live: unreadable, moderationStatus: 'suspended' }, 'new_photos_needed'],
  // 4. new photos sent, waiting
  ['4 — new photos sent after "could not be read"', { live: unreadable, currentSetSentAfterLiveDecision: true }, 'waiting_for_check'],
  ['4 — sent wins over a CLOSED route (photos already held)', { live: unreadable, currentSetSentAfterLiveDecision: true, routeClosed: true }, 'waiting_for_check'],
  // 5. could not confirm, still on the list
  ['5 — "could not be read", route CLOSED', { live: unreadable, routeClosed: true }, 'could_not_confirm'],
  ['5 — "could not be read", no resolver ⇒ CLOSED (fail closed)', { live: unreadable, routeClosed: undefined }, 'could_not_confirm'],
  ...IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS.filter((r) => r !== 'documents_unreadable').map(
    (reason): readonly [string, Partial<AttributedIdentityFacts>, AttributedIdentityStep] => [
      `5 — not_confirmed: ${reason}`,
      { kyc: { verificationStrength: 'self_declared', trusteeVerified: false }, live: { outcome: 'not_confirmed', notConfirmedReason: reason } },
      'could_not_confirm',
    ],
  ),
  ['5 — at pending-valid', { state: 'pending-valid', kyc: { verificationStrength: 'self_declared', trusteeVerified: false }, live: { outcome: 'not_confirmed', notConfirmedReason: 'member_not_reached' } }, 'could_not_confirm'],
  ['5 ✗ — TERMINATED is off the list ⇒ falls to 7', { kyc: { verificationStrength: 'self_declared', trusteeVerified: false }, live: { outcome: 'not_confirmed', notConfirmedReason: 'details_do_not_match' }, moderationStatus: 'terminated' }, 'not_yet'],
  ['5 ✗ — withdrawn is off the list ⇒ 7', { state: 'withdrawn', kyc: { verificationStrength: 'self_declared', trusteeVerified: false }, live: { outcome: 'not_confirmed', notConfirmedReason: 'details_do_not_match' } }, 'not_yet'],
  ['5 ✗ — erased ⇒ 7', { state: 'anonymized', kyc: { verificationStrength: 'self_declared', trusteeVerified: false }, live: { outcome: 'not_confirmed', notConfirmedReason: 'details_do_not_match' } }, 'not_yet'],
  // 6. on the list, or will be at Submit
  ['6 — typed in, joined, never reviewed', { kyc: { verificationStrength: 'self_declared', trusteeVerified: false } }, 'waiting_for_check'],
  ['6 — photos, joined, never reviewed', {}, 'waiting_for_check'],
  ['6 — typed in at pending-fee (enters the list at Submit)', { state: 'pending-fee', kyc: { verificationStrength: 'self_declared', trusteeVerified: false } }, 'waiting_for_check'],
  ['6 ✗ — pending-fee but TERMINATED ⇒ 7', { state: 'pending-fee', kyc: { verificationStrength: 'self_declared', trusteeVerified: false }, moderationStatus: 'terminated' }, 'not_yet'],
  // 7. else
  ['7 — pending-kyc with a typed-in row', { state: 'pending-kyc', kyc: { verificationStrength: 'self_declared', trusteeVerified: false } }, 'not_yet'],
  ['7 — the `unverified` headroom strength (not checkable)', { kyc: { verificationStrength: 'unverified', trusteeVerified: false } }, 'not_yet'],
  ['7 — active (unreachable for a typed-in member) fails closed', { state: 'active', kyc: { verificationStrength: 'self_declared', trusteeVerified: false } }, 'not_yet'],
];

describe('Story 13.3f DL3 — attributedIdentityStep (pure, first match wins)', () => {
  it.each(ROWS)('%s', (_name, over, expected) => {
    expect(attributedIdentityStep({ ...BASE, ...over })).toBe(expected);
  });

  it('every one of the five words is reached by some row (the table is not lopsided)', () => {
    const reached = new Set(ROWS.map(([, over]) => attributedIdentityStep({ ...BASE, ...over })));
    expect([...reached].sort()).toEqual([...ATTRIBUTED_IDENTITY_STEPS].sort());
  });

  it('the five words, in DL7 order', () => {
    expect(ATTRIBUTED_IDENTITY_STEPS).toEqual(['checked', 'not_yet', 'waiting_for_check', 'new_photos_needed', 'could_not_confirm']);
  });

  it('⛔ a death report — the facts carry none; a caller smuggling `deathReported: true` changes nothing (uniform withholding)', () => {
    const smuggled = { ...BASE, live: unreadable, deathReported: true } as AttributedIdentityFacts;
    expect(attributedIdentityStep(smuggled)).toBe('new_photos_needed');
  });
});
