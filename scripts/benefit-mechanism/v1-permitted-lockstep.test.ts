// Story 14.5 (D2 = A (iv); AC-3 / AC-5) — the runtime write guard and the CI gate agree on what v1 may write.
//
// The domain constant `V1_PERMITTED_BENEFIT_MECHANISMS` (packages/domain/src/schema/clause_versions.ts) is
// what the API refuses against; `benefit-mechanism.yaml` is what the CI gate checks rule files against.
// Two copies of one fact, so they are pinned together:
//
//   while `v1_only: true`  → the constant == `v1_permitted`
//   once  `v1_only: false` → the constant == `mechanisms`
//
// ⇒ the v2 flip (setting `v1_only: false`) goes RED here until the constant is widened in the same change —
// and that change must also drop migration 0238's three CHECKs (the migration header says so). The flip is
// ⛔ Story 14.5's: its owner is unassigned and put to the Trustee Panel (routing note of 2026-12-12).
//
// The domain file is loaded by relative path (the scripts/governance-boundary precedent); it imports only
// drizzle-orm and a sibling schema file.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { V1_PERMITTED_BENEFIT_MECHANISMS } from '../../packages/domain/src/schema/clause_versions.js';
import { parseBenefitMechanismConfig, type BenefitMechanismConfig } from './lib.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function loadConfig(): BenefitMechanismConfig {
  return parseBenefitMechanismConfig(fs.readFileSync(path.join(repoRoot, 'benefit-mechanism.yaml'), 'utf8'));
}

/** The set the domain constant must equal under a given config. */
export function requiredDomainPermitted(config: Pick<BenefitMechanismConfig, 'v1Only' | 'v1Permitted' | 'mechanisms'>): string[] {
  return [...(config.v1Only ? config.v1Permitted : config.mechanisms)].sort();
}

describe('V1_PERMITTED_BENEFIT_MECHANISMS × benefit-mechanism.yaml (Story 14.5 lockstep)', () => {
  it('the domain constant equals the set the yaml requires today', () => {
    const config = loadConfig();
    expect([...V1_PERMITTED_BENEFIT_MECHANISMS].sort()).toEqual(requiredDomainPermitted(config));
  });

  it('today that set is exactly [pool] — v1_only is true (the flip is ⛔ performed)', () => {
    const config = loadConfig();
    expect(config.v1Only).toBe(true);
    expect([...V1_PERMITTED_BENEFIT_MECHANISMS]).toEqual(['pool']);
  });

  it('the rule bites on the flip: with v1_only false the required set is every mechanism, so today\'s constant would be RED', () => {
    const flipped = { ...loadConfig(), v1Only: false };
    expect(requiredDomainPermitted(flipped)).toEqual(['pool', 'reserve']);
    expect([...V1_PERMITTED_BENEFIT_MECHANISMS].sort()).not.toEqual(requiredDomainPermitted(flipped));
  });
});
