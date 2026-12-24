// Story 3.20 (AC2) — the SERVER half of the designation rule: `normaliseDesignationText` + `isValidDesignationText` give exactly
// the answer of every case in the shared fixture (`packages/contracts/tests/fixtures/designation-cases.json`). The app half is
// `apps/mobile/tests/unit/designation.test.ts` (the app ⛔ cannot import the domain). No DB.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  DESIGNATION_MAX,
  DESIGNATION_MIN,
  isValidDesignationText,
  normaliseDesignationText,
} from '../../src/member/designation.js';

interface DesignationCase {
  name: string;
  input: string;
  valid: boolean;
  stored?: string;
  sides: 'both' | 'server';
}

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../contracts/tests/fixtures/designation-cases.json');
const { cases } = JSON.parse(readFileSync(FIXTURE, 'utf-8')) as { cases: DesignationCase[] };

const ZWJ = String.fromCharCode(0x200d);

describe('the designation rule — the shared fixture (server half)', () => {
  it('has accepted and refused cases, and a server-only leg', () => {
    expect(cases.filter((c) => c.valid).length).toBeGreaterThan(5);
    expect(cases.filter((c) => !c.valid).length).toBeGreaterThan(10);
    expect(cases.some((c) => c.sides === 'server')).toBe(true);
    // every accepted case says what is stored
    for (const c of cases) if (c.valid) expect(c.stored, c.name).toBeDefined();
  });

  it.each(cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const stored = normaliseDesignationText(c.input);
    expect(isValidDesignationText(stored)).toBe(c.valid);
    if (c.valid) expect(stored).toBe(c.stored);
  });

  it('the bounds are the 0248 CHECK bounds', () => {
    expect([DESIGNATION_MIN, DESIGNATION_MAX]).toEqual([2, 80]);
  });

  it('⭐ the strip is a TEST, ⛔ a transform: an interior ZWJ is KEPT in the stored value (the normalisePublicName bug)', () => {
    const pragya = `प्रज्${ZWJ}ञा`;
    expect(normaliseDesignationText(pragya)).toBe(pragya);
    expect([...normaliseDesignationText(pragya)]).toContain(ZWJ);
  });

  it('⛔ truncation: an 81-code-point value is refused whole, never cut', () => {
    const v = 'क'.repeat(81);
    expect(normaliseDesignationText(v)).toBe(v);
    expect(isValidDesignationText(v)).toBe(false);
  });
});
