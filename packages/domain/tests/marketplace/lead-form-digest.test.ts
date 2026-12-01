// Story 12.3 (Task 3; QE8, QE9; code review P16, Decision `2026-12-01-539` item 2) — the details digest is a KEYED HMAC bound to the member
// and the offer: stable over key order (the canonical input is sorted), different for any change to any of the four, to the member, to
// the offer, and to the key — and it is NOT the unkeyed SHA-256 of the details.

import { createHash, randomBytes } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { createFakeKmsProvider, type KmsKeyRef } from '../../src/encryption/index.js';
import type { FieldCryptoDeps } from '../../src/encryption/field-classes.js';
import type { MemberId, ModuleId, PariwarId } from '../../src/ids/index.js';
import {
  LEAD_DETAILS_DIGEST_FIELD_CLASS,
  leadDetailsDigest,
  leadDetailsDigestInput,
  type LeadFormDetails,
} from '../../src/marketplace/lead-form.js';

const REF: KmsKeyRef = { resourceName: 'projects/twt-dev/locations/asia-south1/keyRings/twt-dev-keyring/cryptoKeys/pii-tier-2-hmac' };
const kekBytes = randomBytes(32);
const enc = (hmacKeyBytes: Buffer): FieldCryptoDeps => ({ kms: createFakeKmsProvider({ kekBytes, hmacKeyBytes }), kekRef: REF, hmacKeyRef: REF });
const keyA = enc(randomBytes(32));
const keyB = enc(randomBytes(32));

const P = '11111111-1111-4111-8111-111111111111' as PariwarId;
const M = '22222222-2222-4222-8222-222222222222' as MemberId;
const MOD = '33333333-3333-4333-8333-333333333333' as ModuleId;
const binding = { pariwarId: P, memberId: M, moduleId: MOD };

const base: LeadFormDetails = { full_name: 'रीना कुमारी सिंह', mobile: '+919876543210', district: 'Patna', preferred_language: 'hi' };

describe('leadDetailsDigestInput (QE8) — the canonical input', () => {
  it('is independent of the object\'s key order and carries the member and the offer', () => {
    const reordered = { preferred_language: 'hi', district: 'Patna', mobile: '+919876543210', full_name: 'रीना कुमारी सिंह' } as const;
    expect(leadDetailsDigestInput(reordered, binding)).toBe(leadDetailsDigestInput(base, binding));
    const parsed = JSON.parse(leadDetailsDigestInput(base, binding)) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual([...Object.keys(parsed)].sort()); // the canonical form sorts its keys — the test calls the real canonicaliser
    expect(parsed).toMatchObject({ member_id: M, module_id: MOD });
  });

  it('lower-cases the ids it binds (the route may see either case)', () => {
    const upper = { memberId: M.toUpperCase() as MemberId, moduleId: MOD.toUpperCase() as ModuleId };
    expect(leadDetailsDigestInput(base, upper)).toBe(leadDetailsDigestInput(base, binding));
  });
});

describe('leadDetailsDigest (QE8, as superseded by -539) — the keyed digest', () => {
  it('is 64 lower-case hex characters, stable, and ⛔ the unkeyed SHA-256 of the details', async () => {
    const d = await leadDetailsDigest(base, binding, keyA);
    expect(d).toMatch(/^[0-9a-f]{64}$/);
    expect(await leadDetailsDigest(base, binding, keyA)).toBe(d);
    const input = leadDetailsDigestInput(base, binding);
    expect(d).not.toBe(createHash('sha256').update(input, 'utf8').digest('hex'));
    expect(d).not.toBe(createHash('sha256').update(`${LEAD_DETAILS_DIGEST_FIELD_CLASS}:${input}`, 'utf8').digest('hex'));
  });

  it('depends on the key: another HMAC key gives another digest, so the details cannot be confirmed without it', async () => {
    expect(await leadDetailsDigest(base, binding, keyB)).not.toBe(await leadDetailsDigest(base, binding, keyA));
  });

  it.each([
    ['the name (one matra)', { full_name: 'रीना कुमारि सिंह' }],
    ['the name (a trailing space — never trimmed)', { full_name: 'रीना कुमारी सिंह ' }],
    ['the mobile', { mobile: '+919876543211' }],
    ['the district', { district: 'Gaya' }],
    ['the district becoming null', { district: null }],
    ['the language', { preferred_language: 'en' }],
    ['the language never chosen (null)', { preferred_language: null }],
  ] as const)('changes when %s changes', async (_label, change) => {
    expect(await leadDetailsDigest({ ...base, ...change }, binding, keyA)).not.toBe(await leadDetailsDigest(base, binding, keyA));
  });

  it('changes with the member and with the offer — a digest cannot be carried to another member or offer', async () => {
    const d = await leadDetailsDigest(base, binding, keyA);
    expect(await leadDetailsDigest(base, { ...binding, memberId: '44444444-4444-4444-8444-444444444444' as MemberId }, keyA)).not.toBe(d);
    expect(await leadDetailsDigest(base, { ...binding, moduleId: '55555555-5555-4555-8555-555555555555' as ModuleId }, keyA)).not.toBe(d);
  });
});
