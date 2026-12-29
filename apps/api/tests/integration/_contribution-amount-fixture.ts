// Give a Pariwar a contribution amount, so that a drive can be approved (Story 7.20: the approval is refused without one).
// The sibling of the domain suite's `seedContributionAmount`: the same row, but these tests COMMIT, so each file deletes its rows.
//
// ⚠ Written on the login connection, with no approval: migration 0269 binds the app role only.
// ⚠ A RANDOM HIGH `version` and a FAR-FUTURE `effective_until` (⛔ NULL): neither unique index can collide, whatever else writes there.

import type { Pool } from 'pg';

export async function seedContributionAmount(pool: Pool, pariwarId: string, fixedAmount = 500): Promise<void> {
  await pool.query(
    `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, effective_until, change_type, created_by_actor)
     VALUES ($1, 1000000 + floor(random() * 2000000000)::int, $2, '2020-01-01T00:00:00Z', '2999-01-01T00:00:00Z', 'standard', 'system:test-seed')`,
    [pariwarId, fixedAmount],
  );
}

export async function deleteContributionAmounts(pool: Pool, pariwarIds: readonly string[]): Promise<void> {
  if (pariwarIds.length === 0) return;
  // The amount names its approval (0269), so it goes first.
  for (const table of ['pool_fixed_amount_schedule', 'pool_fixed_amount_proposals']) {
    await pool.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1::uuid[])`, [pariwarIds]);
  }
}
