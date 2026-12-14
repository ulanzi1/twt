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
// the accident-assistance launch's, ⛔ Story 14.5's: Decision 2026-12-14-591 (the Trustee Panel, Q1 A, Q2 A);
// its owner is unassigned.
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
function requiredDomainPermitted(config: Pick<BenefitMechanismConfig, 'v1Only' | 'v1Permitted' | 'mechanisms'>): string[] {
  return [...(config.v1Only ? config.v1Permitted : config.mechanisms)].sort();
}

describe('V1_PERMITTED_BENEFIT_MECHANISMS × benefit-mechanism.yaml (Story 14.5 lockstep)', () => {
  it('the domain constant equals the set the yaml requires today', () => {
    const config = loadConfig();
    expect([...V1_PERMITTED_BENEFIT_MECHANISMS].sort()).toEqual(requiredDomainPermitted(config));
  });

  // Only meaningful while v1 holds. It is SKIPPED, not edited, once the flip sets `v1_only: false` — so a correct
  // flip (yaml + constant + the migration dropping the CHECKs) turns the whole file green. (14.5-CR2-P2)
  it.skipIf(!loadConfig().v1Only)('while v1_only is true, the permitted set is exactly [pool]', () => {
    expect([...V1_PERMITTED_BENEFIT_MECHANISMS]).toEqual(['pool']);
  });

  it('the rule bites on the flip: v1_only false requires every mechanism, which is not the v1 set', () => {
    // Pure — no reference to the live constant, so it stays green after a correct flip.
    const flipped = { ...loadConfig(), v1Only: false };
    expect(requiredDomainPermitted(flipped)).toEqual([...flipped.mechanisms].sort());
    expect(requiredDomainPermitted(flipped)).not.toEqual(['pool']);
    expect(requiredDomainPermitted({ ...flipped, v1Only: true })).toEqual([...flipped.v1Permitted].sort());
  });
});
