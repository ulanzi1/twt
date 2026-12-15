// The disaster-window throttle — TRUE two-connection races (Story 14.1, Task 4.4; AC4, TR3, TR18, TR19).
//
// ⚠ Own-committing (⛔ `setupLiveDb`): a race needs REAL concurrent transactions on SEPARATE pool clients. Every leg uses a
// FRESH random Pariwar, so its committed rows touch no other spec; cleanup is best-effort by Pariwar (events_log through the
// replica role — the append-only trigger).
//
// The interleaving is FORCED, ⛔ left to timing: transaction 1 runs its act and stays OPEN (holding its locks); transaction 2
// is started and given time to block; then 1 commits and 2 is awaited. Each leg is the one AC4 names:
//   · two commits with DIFFERENT commit_ids ⇒ total committed ≤ cap (RED with the Pariwar lock removed — the count is taken
//     BEFORE Phase 1's claim locks, TR19, so the second would read a stale `remaining`);
//   · two commits with the SAME commit_id (a double-click) ⇒ one commit + one replay of it, ⛔ a 409;
//   · a confirm that commits while a commit waits on the Pariwar lock ⇒ the commit applies the new window (RED reading the
//     tx-start `now()` — TR18).

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DisasterBudgetExhaustedError, commitCycleFreeze } from '../../../src/claim/index.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { confirmDisasterWindow, proposeDisasterWindow, readClockNow } from '../../../src/disaster-window/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { ClaimId, CycleFreezeCommitId, PariwarId } from '../../../src/ids/index.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const TRUSTEE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const ALICE = '0a000000-0000-4000-8000-00000000000a';
const BOB = '0b000000-0000-4000-8000-00000000000b';
const BLOCK_MS = 400;

describe.skipIf(!hasDatabase)('disaster-window throttle — two-connection races (own-committing)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const t of [
        'cycle_freeze_commits',
        'pariwar_disaster_window_signatures',
        'pariwar_disaster_windows',
        'claim_state_trustee_decisions',
        'events_log',
      ]) {
        await admin.query(`DELETE FROM ${t} WHERE pariwar_id = ANY($1::uuid[])`, [pariwars]).catch(() => undefined);
      }
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[throttle-concurrency.spec] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  /** An OPEN transaction as twt_app under `pid`'s scope. */
  async function openTx(pid: string): Promise<{ client: pg.PoolClient; commit: () => Promise<void>; rollback: () => Promise<void> }> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, pid);
    let done = false;
    return {
      client,
      commit: async () => {
        if (done) return;
        done = true;
        await client.query('COMMIT');
        client.release();
      },
      rollback: async () => {
        if (done) return;
        done = true;
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      },
    };
  }

  async function onOwnTx<T>(pid: string, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const t = await openTx(pid);
    try {
      const out = await fn(t.client);
      await t.commit();
      return out;
    } catch (err) {
      await t.rollback();
      throw err;
    }
  }

  async function freshPariwar(): Promise<PariwarId> {
    const pid = toPariwarId(randomUUID());
    pariwars.push(pid);
    return pid;
  }

  /** `n` committable claims, each in its OWN committed tx (so their filing instants differ — seed order = priority order). */
  async function seed(pid: PariwarId, n: number): Promise<ClaimId[]> {
    const ids: ClaimId[] = [];
    for (let i = 0; i < n; i++) {
      ids.push(await onOwnTx(pid, (c) => claimAt(c, pid, toMemberId(randomUUID()), 'state_trustee_approved')));
    }
    return ids;
  }

  async function proposeOnly(pid: PariwarId, cap: number) {
    return onOwnTx(pid, async (c) => {
      const db = bindScopedDb(c);
      return proposeDisasterWindow(db, {
        pariwarId: pid,
        actorId: ALICE,
        actorDisplay: 'Alice',
        disasterLabel: 'Flood race test',
        effectiveFrom: await readClockNow(db),
        expectedDurationMonths: 3,
        monthlyClaimCap: cap,
        reason: 'Many members died in the flood.',
      });
    });
  }

  async function declare(pid: PariwarId, cap: number): Promise<string> {
    const w = await proposeOnly(pid, cap);
    await onOwnTx(pid, (c) => confirmDisasterWindow(bindScopedDb(c), { pariwarId: pid, windowId: w.windowId, actorId: BOB, actorDisplay: 'Bob' }));
    return w.windowId;
  }

  const commitOn = (client: pg.PoolClient, pid: PariwarId, commitId: string) =>
    commitCycleFreeze(client, {
      pariwarId: pid,
      commitId: commitId as unknown as CycleFreezeCommitId,
      actorId: TRUSTEE,
      actorDisplay: 'Trustee One',
      actor: 'trustee',
    });

  async function committedTotal(pid: string): Promise<number> {
    const c = await pool.connect();
    try {
      const { rows } = await c.query<{ n: string }>(
        `SELECT coalesce(sum(cardinality(committed_claim_ids)), 0) AS n FROM cycle_freeze_commits WHERE pariwar_id = $1`,
        [pid],
      );
      return Number(rows[0]!.n);
    } finally {
      c.release();
    }
  }

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  it('two concurrent commits with DIFFERENT commit_ids ⇒ total committed ≤ cap; the second is refused', async () => {
    const pid = await freshPariwar();
    await seed(pid, 4);
    await declare(pid, 2);

    const t1 = await openTx(pid);
    const t2 = await openTx(pid);
    try {
      const r1 = await commitOn(t1.client, pid, randomUUID());
      expect(r1.committedClaimIds).toHaveLength(2);
      const second = commitOn(t2.client, pid, randomUUID()).then(
        (v) => ({ ok: true as const, v }),
        (e: unknown) => ({ ok: false as const, e }),
      );
      await sleep(BLOCK_MS);
      await t1.commit();
      const r2 = await second;
      await (r2.ok ? t2.commit() : t2.rollback());
      expect(await committedTotal(pid)).toBeLessThanOrEqual(2);
      expect(r2.ok).toBe(false);
      if (!r2.ok) expect(r2.e).toBeInstanceOf(DisasterBudgetExhaustedError);
    } finally {
      await t1.rollback();
      await t2.rollback();
    }
  });

  it('two concurrent commits with the SAME commit_id (a double-click) ⇒ one commit + one replay of it, ⛔ a 409', async () => {
    const pid = await freshPariwar();
    await seed(pid, 3);
    await declare(pid, 2);
    const id = randomUUID();

    const t1 = await openTx(pid);
    const t2 = await openTx(pid);
    try {
      const r1 = await commitOn(t1.client, pid, id);
      const second = commitOn(t2.client, pid, id);
      await sleep(BLOCK_MS);
      await t1.commit();
      const r2 = await second;
      await t2.commit();
      expect(r1.idempotentReplay).toBe(false);
      expect(r2.idempotentReplay).toBe(true);
      expect(r2.committedClaimIds).toEqual(r1.committedClaimIds);
      expect(r2.commit.heldClaimIds).toEqual(r1.commit.heldClaimIds);
      expect(await committedTotal(pid)).toBe(2);
    } finally {
      await t1.rollback();
      await t2.rollback();
    }
  });

  it('TR18 — a confirm that commits while a commit waits on the Pariwar lock ⇒ the commit applies the NEW window', async () => {
    const pid = await freshPariwar();
    await seed(pid, 3);
    const w = await proposeOnly(pid, 1);

    const tConfirm = await openTx(pid);
    const tCommit = await openTx(pid);
    try {
      // Start the commit's tx FIRST (its tx-start now() predates the activation), then the confirm takes the locks.
      await tCommit.client.query('SELECT now()');
      await confirmDisasterWindow(bindScopedDb(tConfirm.client), {
        pariwarId: pid,
        windowId: w.windowId,
        actorId: BOB,
        actorDisplay: 'Bob',
      });
      const pending = commitOn(tCommit.client, pid, randomUUID());
      await sleep(BLOCK_MS);
      await tConfirm.commit();
      const out = await pending;
      await tCommit.commit();
      expect(out.commit.disasterWindowId).toBe(w.windowId);
      expect(out.committedClaimIds).toHaveLength(1);
      expect(out.commit.heldClaimIds).toHaveLength(2);
    } finally {
      await tConfirm.rollback();
      await tCommit.rollback();
    }
  });
});
