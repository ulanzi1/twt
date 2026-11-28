// Story 3.17 — make the joining fee REQUIRED in ONE Pariwar, for a spec of today's (fee-required) path
// (AC 13 (vii); BigDev 2026-11-28, "3 A").
//
// The fee ships OPTIONAL by default (`joining_fee_required` off), so a spec that joins a member through the
// confirm, and expects today's `member.vyawastha_shulk_paid`, seeds a Pariwar-scoped `joining_fee_required`
// version at `full` for its Pariwar — its assertions unchanged. Written DIRECTLY (the
// `termination-access-block.spec.ts` precedent): `full` serves everyone, so the cohort is irrelevant, and the
// flip API's ladder (`off → canary → rollout → full`) tests the flip, not this path. Persisted rows start at
// the version after the code default's.
//
// ⚠ TR13 — the flag cache (5 s, keyed per Pariwar per 1-second bucket): seed BEFORE the first read of that
// Pariwar in this process. Every caller mints a fresh `randomUUID()` Pariwar, so no earlier read exists.

import { featureFlags } from '@twt/domain';
import type pg from 'pg';

export const JOINING_FEE_REQUIRED_FLAG = 'joining_fee_required';

/** Seed `joining_fee_required` at `full` for `pariwarId` (the fee REQUIRED there — today's joining). */
export async function requireJoiningFee(pool: pg.Pool, pariwarId: string): Promise<void> {
  const version = featureFlags.DEFAULT_FLAG_VERSION + 1;
  await pool.query(
    `INSERT INTO feature_flag_versions
       (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by,
        effective_from, effective_until, rationale)
     VALUES ($1, $2, $3, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31',
             now() - interval '1 minute', NULL, 'Story 3.17 test: the joining fee required in this Pariwar')`,
    [JOINING_FEE_REQUIRED_FLAG, pariwarId, version],
  );
}
