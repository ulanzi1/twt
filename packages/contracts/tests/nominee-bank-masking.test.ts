// The masking PUT's request contract — Story 11b.24 (AC 1). `expectedVersion` is required and nullable.

import { describe, expect, it } from 'vitest';

import { SetNomineeBankMaskingRequest } from '../src/nominee-bank-masking/index.js';

const valid = { setting: { mode: 'permanent' as const }, rationale: 'Board resolution', expectedVersion: 3 };

/** The top-level fields the refusal names. Without this, a body refused for a missing version would pass as any other refusal. */
function refusedFor(body: unknown): string[] {
  const parsed = SetNomineeBankMaskingRequest.safeParse(body);
  if (parsed.success) return [];
  return parsed.error.issues.map((i) => (i.code === 'unrecognized_keys' ? i.keys.join() : String(i.path[0])));
}

describe('SetNomineeBankMaskingRequest', () => {
  it('accepts a version, and null for "no schedule yet"', () => {
    expect(SetNomineeBankMaskingRequest.parse(valid).expectedVersion).toBe(3);
    expect(SetNomineeBankMaskingRequest.parse({ ...valid, expectedVersion: null }).expectedVersion).toBeNull();
  });

  it('REQUIRES the version — leaving it out is refused, not read as null', () => {
    expect(refusedFor({ setting: valid.setting, rationale: valid.rationale })).toEqual(['expectedVersion']);
  });

  it.each([0, -1, 1.5, '3'])('refuses the version %j', (expectedVersion) => {
    expect(refusedFor({ ...valid, expectedVersion })).toEqual(['expectedVersion']);
  });

  it('still refuses a blank reason and an unknown field, each for its own reason', () => {
    expect(refusedFor({ ...valid, rationale: '  ' })).toEqual(['rationale']);
    expect(refusedFor({ ...valid, effectiveFrom: '2020-01-01T00:00:00.000Z' })).toEqual(['effectiveFrom']);
  });
});
