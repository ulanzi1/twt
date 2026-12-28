// No drive is approved without a contribution amount — Story 7.20 (AC 2, 3, 4, 5; Decision `2026-12-26-670` items 2 and 3).

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { commitCycleFreeze } from '../../../src/claim/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { ClaimId, CycleFreezeCommitId, PariwarId } from '../../../src/ids/index.js';
import {
  getEffectiveFixedAmount,
  planCycleSpawn,
  PoolFixedAmountNotConfiguredError,
  resolveEffectiveFixedAmountRow,
} from '../../../src/pool/index.js';
import { cycleFreezeCommits } from '../../../src/schema/cycle_freeze_commits.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { asTableOwner, enterAppScope } from '../_helpers.js';
import { declareWindow } from '../disaster-window/_fixtures.js';
import { amountActs } from '../pool/_amount-acts.js';
import { claimAt } from './_one-payment-fixtures.js';

const TRUSTEE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
type Client = ReturnType<typeof getTx>['client'];
/** ⚠ As the owner, with no approval: these legs are about the drive. The amount a REQUEST sets is `fixed-amount-proposals.spec.ts`. */
const { setFirstFixedAmount } = amountActs(() => getTx().client);

const approve = (client: Client, pid: PariwarId, commitId: string = randomUUID()) =>
  commitCycleFreeze(client, { pariwarId: pid, commitId: commitId as unknown as CycleFreezeCommitId, actorId: TRUSTEE, actorDisplay: 'Trustee One', actor: 'trustee' });

async function waitingClaim(): Promise<{ pid: PariwarId; cid: ClaimId }> {
  const { client } = getTx();
  const pid = toPariwarId(randomUUID());
  await enterAppScope(client, pid);
  return { pid, cid: await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved') };
}

/** Everything a commit writes for a Pariwar: the claims' states, the commit rows, the commit decisions, the events. */
async function written(client: Client, pid: PariwarId) {
  const q = async (text: string) => (await client.query<{ v: unknown }>(text, [pid])).rows.map((r) => r.v);
  return {
    states: await q('SELECT current_state::text AS v FROM claims WHERE pariwar_id = $1 ORDER BY claim_case_id'),
    commits: await q('SELECT commit_id AS v FROM cycle_freeze_commits WHERE pariwar_id = $1'),
    decisions: await q(`SELECT claim_case_id AS v FROM claim_state_trustee_decisions WHERE pariwar_id = $1 AND phase = 'commit'`),
    events: await q('SELECT count(*)::int AS v FROM events_log WHERE pariwar_id = $1'),
  };
}

async function amountRow(client: Client, pid: PariwarId, fromSql: string): Promise<void> {
  await asTableOwner(client, () =>
    client.query(
      `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, effective_until, change_type, created_by_actor)
       VALUES ($1, 1, 640, ${fromSql}, NULL, 'standard', 'seed')`,
      [pid],
    ),
  );
}

describe.skipIf(!hasDatabase)('Story 7.20 — a drive is approved only when a contribution amount is in force', { timeout: 60_000 }, () => {
  setupLiveDb();

  it('⭐⭐ no amount: refused with nothing recorded; once it is set, the SAME approval passes and the drive opens at that amount', async () => {
    const { client, tx } = getTx();
    const { pid, cid } = await waitingClaim();
    const before = await written(client, pid);
    const commitId = randomUUID();
    await expect(approve(client, pid, commitId)).rejects.toBeInstanceOf(PoolFixedAmountNotConfiguredError);
    expect(await written(client, pid)).toEqual(before);
    expect(before.states).toEqual(['state_trustee_approved']);

    await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: TRUSTEE });
    const out = await approve(client, pid, commitId);
    expect(out.idempotentReplay).toBe(false);
    expect(out.committedClaimIds).toEqual([cid]);
    expect((await written(client, pid)).states).toEqual(['approved']);
    // AC 3 — the spawn job reads the amount at the stored `committed_at`.
    const plan = await planCycleSpawn(tx, { pariwarId: pid, cycleId: out.commit.commitId, frozenClaims: [{ claimCaseId: cid }] });
    expect(plan.children[0]!.fixedAmount).toBe(310);
    expect(await getEffectiveFixedAmount(tx, pid, out.commit.committedAt)).toBe(310);
  });

  it('⭐ an amount that starts one minute from now is not in force: refused; one that started a minute ago passes', async () => {
    const { client } = getTx();
    const { pid } = await waitingClaim();
    await amountRow(client, pid, "clock_timestamp() + interval '1 minute'");
    await expect(approve(client, pid)).rejects.toBeInstanceOf(PoolFixedAmountNotConfiguredError);
    await asTableOwner(client, () =>
      client.query("UPDATE pool_fixed_amount_schedule SET effective_from = clock_timestamp() - interval '1 minute' WHERE pariwar_id = $1", [pid]),
    );
    expect((await approve(client, pid)).committedClaimIds).toHaveLength(1);
  });

  it('⭐ the check reads the instant stored as `committed_at`: an amount set after the transaction began, and before the approval, counts', async () => {
    // `now()` is the transaction's start here, BEFORE this amount: a check that used it would refuse.
    const { client, tx } = getTx();
    const { pid } = await waitingClaim();
    const row = await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: TRUSTEE });
    const out = await approve(client, pid);
    expect(out.commit.committedAt.getTime()).toBeGreaterThanOrEqual(row.effectiveFrom.getTime());
    expect((await resolveEffectiveFixedAmountRow(tx, pid, out.commit.committedAt))?.version).toBe(1);
  });

  it('⭐ an approval already recorded still answers, even with no amount any more', async () => {
    const { client, tx } = getTx();
    const { pid, cid } = await waitingClaim();
    await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: TRUSTEE });
    const commitId = randomUUID();
    await approve(client, pid, commitId);
    await client.query('RESET ROLE');
    await client.query('DELETE FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [pid]);
    await enterAppScope(client, pid);
    expect(await approve(client, pid, commitId)).toMatchObject({ idempotentReplay: true, committedClaimIds: [cid] });
    // Control: a NEW approval in the same state is refused.
    await expect(approve(client, pid)).rejects.toBeInstanceOf(PoolFixedAmountNotConfiguredError);
  });

  it('refused with no claim waiting too (DL4 A), and no commit row is left', async () => {
    const { client, tx } = getTx();
    const pid = toPariwarId(randomUUID());
    await enterAppScope(client, pid);
    await expect(approve(client, pid)).rejects.toBeInstanceOf(PoolFixedAmountNotConfiguredError);
    expect(await tx.select().from(cycleFreezeCommits).where(eq(cycleFreezeCommits.pariwarId, pid))).toEqual([]);
  });

  it('the same with a disaster window in force: the missing amount is what is said', async () => {
    const { client, tx } = getTx();
    const { pid } = await waitingClaim();
    await declareWindow(tx, pid, { cap: 1, months: 6, label: 'Flood test' });
    await enterAppScope(client, pid);
    await expect(approve(client, pid)).rejects.toBeInstanceOf(PoolFixedAmountNotConfiguredError);
    expect((await written(client, pid)).commits).toEqual([]);
  });
});
