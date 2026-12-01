// Story 12.3 (Task 3; QE8, QE9) — the details digest: stable over key order, and different for any change to any of the four.

import { describe, expect, it } from 'vitest';

import { leadDetailsDigest, type LeadFormDetails } from '../../src/marketplace/lead-form.js';

const base: LeadFormDetails = { full_name: 'रीना कुमारी सिंह', mobile: '+919876543210', district: 'Patna', preferred_language: 'hi' };

describe('leadDetailsDigest (QE8)', () => {
  it('is 64 hex characters and independent of the object\'s key order', () => {
    const d = leadDetailsDigest(base);
    expect(d).toMatch(/^[0-9a-f]{64}$/);
    const reordered = { preferred_language: 'hi', district: 'Patna', mobile: '+919876543210', full_name: 'रीना कुमारी सिंह' } as const;
    expect(leadDetailsDigest(reordered)).toBe(d);
  });

  it.each([
    ['the name (one matra)', { full_name: 'रीना कुमारि सिंह' }],
    ['the name (a trailing space — never trimmed)', { full_name: 'रीना कुमारी सिंह ' }],
    ['the mobile', { mobile: '+919876543211' }],
    ['the district', { district: 'Gaya' }],
    ['the district becoming null', { district: null }],
    ['the language', { preferred_language: 'en' }],
    ['the language never chosen (null)', { preferred_language: null }],
  ] as const)('changes when %s changes', (_label, change) => {
    expect(leadDetailsDigest({ ...base, ...change })).not.toBe(leadDetailsDigest(base));
  });
});
