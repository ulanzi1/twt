// Story 12.4 (Task 2; AC2, QE10) — the home-sections contract: exactly `{ offers }`, `.strict()`, and the frozen-key rule in its header.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { MemberHomeSectionsResponse } from '../src/index.js';

describe('Story 12.4 — MemberHomeSectionsResponse', () => {
  it('`{ offers: true }` and `{ offers: false }` parse', () => {
    expect(MemberHomeSectionsResponse.parse({ offers: true })).toEqual({ offers: true });
    expect(MemberHomeSectionsResponse.parse({ offers: false })).toEqual({ offers: false });
  });

  it('the key set is EXACTLY { offers } — an extra key, a missing key and a non-boolean are refused', () => {
    expect(Object.keys(MemberHomeSectionsResponse.shape)).toEqual(['offers']);
    expect(MemberHomeSectionsResponse.safeParse({ offers: true, reason: 'frozen' }).success).toBe(false);
    expect(MemberHomeSectionsResponse.safeParse({ offers: false, news: true }).success).toBe(false);
    expect(MemberHomeSectionsResponse.safeParse({}).success).toBe(false);
    expect(MemberHomeSectionsResponse.safeParse({ offers: 'false' }).success).toBe(false);
    expect(MemberHomeSectionsResponse.safeParse({ offers: null }).success).toBe(false);
  });

  it('QE10 — the contract header carries the frozen-key rule', () => {
    const src = readFileSync(fileURLToPath(new URL('../src/members/home-sections.ts', import.meta.url)), 'utf8');
    expect(src).toContain('THE KEY SET IS FROZEN: a new home section is a NEW endpoint, NEVER a new key on this one.');
  });
});
