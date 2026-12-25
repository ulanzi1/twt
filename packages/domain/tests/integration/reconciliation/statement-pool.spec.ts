// Story 7.12 (AC4; F3) — which pool a bank statement is filed against, for the family and for staff: `live` first, else `closed`;
// ⛔ `spawned`, ⛔ `settled`. Per-test rollback.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { claimId as toClaimId, memberId as toMemberId } from '../../../src/ids/index.js';
import { resolveActiveNomineePool } from '../../../src/nominee-console/read.js';
import { resolveStatementPoolByClaim } from '../../../src/reconciliation/read.js';
import type { PoolLifecycleState } from '../../../src/schema/pools.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedClaim, seedPool } from '../_helpers.js';

describe.skipIf(!hasDatabase)('Story 7.12 — the pool a statement is filed against', () => {
  setupLiveDb();

  async function family(states: readonly PoolLifecycleState[], pariwar: string = PARIWAR_A) {
    const { client, tx } = getTx();
    const deceasedMemberId = randomUUID();
    const claimCaseId = await seedClaim(tx, pariwar, { deceasedMemberId, currentState: 'approved' });
    const poolIds: string[] = [];
    for (const [i, currentState] of states.entries()) {
      poolIds.push(await seedPool(tx, pariwar, { claimCaseId, currentState, poolIndex: i }));
    }
    await enterAppScope(client, PARIWAR_A);
    const nominee = await resolveActiveNomineePool(tx, { pariwarId: PARIWAR_A, memberId: toMemberId(deceasedMemberId) });
    const staff = await resolveStatementPoolByClaim(tx, { pariwarId: PARIWAR_A, claimCaseId: toClaimId(claimCaseId) });
    return { poolIds, nominee, staff };
  }

  for (const state of ['live', 'closed'] as const) {
    it(`a \`${state}\` pool accepts a statement from the family and from staff`, async () => {
      const { poolIds, nominee, staff } = await family([state]);
      expect(nominee?.pool.poolId).toBe(poolIds[0]);
      expect(nominee?.liveCount).toBe(1);
      expect(staff?.poolId).toBe(poolIds[0]);
    });
  }

  for (const state of ['spawned', 'settled'] as const) {
    it(`a \`${state}\` pool does not`, async () => {
      const { nominee, staff } = await family([state]);
      expect(nominee).toBeNull();
      expect(staff).toBeNull();
    });
  }

  it('a `live` pool is chosen before a `closed` one, whatever their order, and only its own state is counted', async () => {
    const { poolIds, nominee, staff } = await family(['closed', 'live', 'settled']);
    expect(nominee?.pool.poolId).toBe(poolIds[1]);
    expect(nominee?.liveCount).toBe(1);
    expect(staff?.poolId).toBe(poolIds[1]);
  });

  it('another Pariwar’s closed pool is never found', async () => {
    const { nominee, staff } = await family(['closed'], PARIWAR_B);
    expect(nominee).toBeNull();
    expect(staff).toBeNull();
  });
});
