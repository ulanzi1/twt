// The disaster-window throttle at the cycle-freeze commit — live-DB (Story 14.1, Task 4.4; AC4, DL2, DL3, N3, N5, TR2, TR18).
//
// Each leg uses a FRESH Pariwar (the commit's candidate set is Pariwar-wide). Committable claims come from the Story 6.28
// `claimAt(…, 'state_trustee_approved')` fixture (every approval fixture seeded through the real writers). Filing instants are
// set EXPLICITLY (`claims.created_at` — the priority order, PQ1's interim option B): inside one test tx `now()` is frozen,
// so without this every claim would tie. "Next month" is simulated by moving the earlier commit and the window back in time
// (the clock cannot be moved) — the budget is computed from `committed_at`, so that is the input that matters.
// Two-connection races live in `throttle-concurrency.spec.ts`.
// ⭐ Story 14.1a (N5 — the WORLDS and ASSERTIONS unchanged; only the FIXTURES): `declare` records a fresh live Panel decision
// first (`_fixtures.ts` — the signers are seeded `pariwar_admin` accounts, the recorder a different `trustee_panel` one), and the
// two early ends are the two-account end (`proposeDisasterWindowEnd` + `confirmDisasterWindowEnd`).

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { DisasterBudgetExhaustedError, commitCycleFreeze, flagClaimForFraudInvestigation, getCycleFreezeDisasterThrottle } from '../../../src/claim/index.js';
import type { Db } from '../../../src/db.js';
import {
  computeDisasterBudget,
  confirmDisasterWindowEnd,
  disasterPriorityOrderBy,
  getActiveDisasterWindow,
  istMonthBounds,
  orderClaimsForDisasterBudget,
  proposeDisasterWindowEnd,
  readClockNow,
} from '../../../src/disaster-window/index.js';
import { claims } from '../../../src/schema/claims.js';
import { claimFraudInvestigationStepId as toStepId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { ClaimId, CycleFreezeCommitId, PariwarId } from '../../../src/ids/index.js';
import { deriveFreezeMonth } from '../../../src/pool/spawn.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedContributionAmount } from '../_helpers.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';
import { ALICE, BOB, declareWindow } from './_fixtures.js';

const TRUSTEE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const DAY = 24 * 60 * 60 * 1000;

type Client = ReturnType<typeof getTx>['client'];

async function freshScope(): Promise<PariwarId> {
  const pid = toPariwarId(randomUUID());
  await enterAppScope(getTx().client, pid);
  return pid;
}

/** `n` committable claims of distinct deaths, filed at t0, t0+1h, … (index order = priority order). */
async function seedCommittable(client: Client, pid: PariwarId, n: number, t0 = new Date('2026-01-01T00:00:00Z')): Promise<ClaimId[]> {
  const ids: ClaimId[] = [];
  for (let i = 0; i < n; i++) {
    const cid = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
    await setFiledAt(client, pid, cid, new Date(t0.getTime() + i * 3_600_000));
    ids.push(cid);
  }
  return ids;
}

async function setFiledAt(client: Client, pid: PariwarId, cid: string, at: Date): Promise<void> {
  await client.query('RESET ROLE');
  await client.query('UPDATE claims SET created_at = $2 WHERE claim_case_id = $1', [cid, at]);
  await enterAppScope(client, pid);
}

async function declare(tx: Db, pid: PariwarId, cap: number, effectiveFrom?: Date) {
  return (await declareWindow(tx, pid, { cap, months: 6, label: 'Flood test', ...(effectiveFrom ? { effectiveFrom } : {}) })).window;
}

/** The two-account early end (Story 14.1a): ALICE proposes, BOB confirms. */
async function endEarly(tx: Db, pid: PariwarId, windowId: string, reason: string) {
  const p = await proposeDisasterWindowEnd(tx, { pariwarId: pid, windowId, actorId: ALICE, actorDisplay: 'Alice', reason });
  await confirmDisasterWindowEnd(tx, { pariwarId: pid, proposalId: p.proposalId, actorId: BOB, actorDisplay: 'Bob' });
}

const commit = async (client: Client, pid: PariwarId, commitId: string = randomUUID()) => {
  await seedContributionAmount(client, pid);
  return commitCycleFreeze(client, {
    pariwarId: pid,
    commitId: commitId as unknown as CycleFreezeCommitId,
    actorId: TRUSTEE,
    actorDisplay: 'Trustee One',
    actor: 'trustee',
  });
};

async function stateOf(client: Client, cid: string): Promise<string> {
  return (await client.query<{ s: string }>('SELECT current_state::text AS s FROM claims WHERE claim_case_id = $1', [cid])).rows[0]!.s;
}
async function commitRows(client: Client, pid: string) {
  return (
    await client.query<{ commit_id: string; committed_claim_ids: string[]; disaster_window_id: string | null; disaster_budget_before: number | null; held_claim_ids: string[] | null; committed_at: Date }>(
      'SELECT commit_id, committed_claim_ids, disaster_window_id, disaster_budget_before, held_claim_ids, committed_at FROM cycle_freeze_commits WHERE pariwar_id = $1 ORDER BY committed_at',
      [pid],
    )
  ).rows;
}
async function approvedEvents(client: Client, cid: string): Promise<number> {
  return Number(
    (await client.query<{ n: string }>(`SELECT count(*) AS n FROM events_log WHERE stream_id = $1 AND event_type = 'claim.approved'`, [cid]))
      .rows[0]!.n,
  );
}
async function commitDecisionRows(client: Client, cid: string): Promise<number> {
  return Number(
    (await client.query<{ n: string }>(`SELECT count(*) AS n FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND phase = 'commit'`, [cid]))
      .rows[0]!.n,
  );
}

/** Move every existing commit of `pid` and its windows ~40 days into the past — "last month" (superuser). */
async function moveToLastMonth(client: Client, pid: PariwarId): Promise<void> {
  await client.query('RESET ROLE');
  await client.query(`UPDATE cycle_freeze_commits SET committed_at = committed_at - interval '40 days' WHERE pariwar_id = $1`, [pid]);
  await client.query(
    `UPDATE pariwar_disaster_windows SET effective_from = effective_from - interval '40 days', activated_at = activated_at - interval '40 days',
            proposed_at = proposed_at - interval '40 days' WHERE pariwar_id = $1`,
    [pid],
  );
  await enterAppScope(client, pid);
}

describe.skipIf(!hasDatabase)('the disaster-window throttle at the commit (live DB)', { timeout: 60000 }, () => {
  setupLiveDb();

  it('orderClaimsForDisasterBudget — earliest filed first, ties by id; pure (input untouched)', () => {
    const t = new Date('2026-03-01T00:00:00Z');
    const later = new Date(t.getTime() + 1);
    const input = [
      { claimCaseId: 'c', createdAt: later },
      { claimCaseId: 'b', createdAt: t },
      { claimCaseId: 'a', createdAt: later },
    ];
    const out = orderClaimsForDisasterBudget(input);
    expect(out.map((c) => c.claimCaseId)).toEqual(['b', 'a', 'c']);
    expect(input.map((c) => c.claimCaseId)).toEqual(['c', 'b', 'a']);
  });

  it('the SQL IST month agrees with deriveFreezeMonth at the month edges', async () => {
    const { tx } = getTx();
    for (const iso of ['2026-11-30T18:29:59.999Z', '2026-11-30T18:30:00.000Z', '2026-12-15T10:00:00Z', '2026-12-31T18:30:00Z']) {
      const at = new Date(iso);
      const { start, end } = await istMonthBounds(tx, at);
      const m = deriveFreezeMonth(at);
      expect(deriveFreezeMonth(start)).toEqual(m);
      expect(deriveFreezeMonth(new Date(start.getTime() - 1))).not.toEqual(m);
      expect(deriveFreezeMonth(new Date(end.getTime() - 1))).toEqual(m);
      expect(deriveFreezeMonth(end)).not.toEqual(m);
      expect(start.getTime() <= at.getTime() && at.getTime() < end.getTime()).toBe(true);
    }
  });

  it('cap 2 with 5 committable ⇒ the 2 earliest filed committed, 3 held (unchanged), recorded on the commit row', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 5);
    const w = await declare(tx, pid, 2);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([ids[0], ids[1]]);
    expect(out.idempotentReplay).toBe(false);
    expect(out.commit.disasterWindowId).toBe(w.windowId);
    expect(out.commit.disasterBudgetBefore).toBe(2);
    expect(out.commit.heldClaimIds).toEqual([ids[2], ids[3], ids[4]]);
    for (const cid of ids.slice(0, 2)) {
      expect(await stateOf(client, cid)).toBe('approved');
      expect(await approvedEvents(client, cid)).toBe(1);
      expect(await commitDecisionRows(client, cid)).toBe(1);
    }
    for (const cid of ids.slice(2)) {
      expect(await stateOf(client, cid)).toBe('state_trustee_approved');
      expect(await approvedEvents(client, cid)).toBe(0);
      expect(await commitDecisionRows(client, cid)).toBe(0);
    }
    // N5 — committed_at is the commit's own instant, read after the lock (⛔ the tx-start now()).
    const { rows } = await client.query<{ txstart: Date }>('SELECT now() AS txstart');
    expect(out.commit.committedAt.getTime()).toBeGreaterThan(rows[0]!.txstart.getTime());
    // A replay of the same commit_id reads the row — ⛔ recomputed.
    const replay = await commit(client, pid, out.commit.commitId);
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.commit.heldClaimIds).toEqual([ids[2], ids[3], ids[4]]);
  });

  it('a second commit the same month ⇒ DisasterBudgetExhaustedError — ⛔ row, ⛔ claim touched', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 4);
    await declare(tx, pid, 2);
    await commit(client, pid);
    await client.query('SAVEPOINT second');
    await expect(commit(client, pid)).rejects.toBeInstanceOf(DisasterBudgetExhaustedError);
    // ⭐ ASSERT BEFORE the rollback: the rollback below would ERASE a commit row or a claim move the refused commit had written
    // first, and the assertions would pass over it (an assertion after a savepoint rollback cannot fail).
    expect(await commitRows(client, pid)).toHaveLength(1);
    expect(await stateOf(client, ids[2]!)).toBe('state_trustee_approved');
    expect(await stateOf(client, ids[3]!)).toBe('state_trustee_approved');
    expect(await approvedEvents(client, ids[2]!)).toBe(0);
    expect(await commitDecisionRows(client, ids[3]!)).toBe(0);
    await client.query('ROLLBACK TO SAVEPOINT second');
  });

  it('remaining 0 with ZERO committable claims ⇒ an ordinary empty commit (⛔ refusal)', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    await seedCommittable(client, pid, 2);
    await declare(tx, pid, 2);
    await commit(client, pid);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([]);
    expect(out.commit.heldClaimIds).toEqual([]);
    expect(out.commit.disasterBudgetBefore).toBe(0);
  });

  it('a supersede to cap 3 mid-month INHERITS the month ⇒ exactly ONE more that month', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 5);
    await declare(tx, pid, 2);
    await commit(client, pid);
    await declare(tx, pid, 3);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([ids[2]]);
    expect(out.commit.disasterBudgetBefore).toBe(1);
    expect(out.commit.heldClaimIds).toEqual([ids[3], ids[4]]);
  });

  it('a supersede to a LOWER cap (5 with 4 used → 2) ⇒ remaining 0 (⛔ −2) ⇒ refused — ⛔ an empty row holding every claim', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const first = await seedCommittable(client, pid, 4);
    await declare(tx, pid, 5);
    expect((await commit(client, pid)).committedClaimIds).toEqual(first);
    const more = await seedCommittable(client, pid, 2, new Date('2026-02-01T00:00:00Z'));
    const w2 = await declare(tx, pid, 2);
    const budget = await computeDisasterBudget(tx, pid, w2, await readClockNow(tx));
    expect(budget).toEqual({ monthlyClaimCap: 2, committedThisMonth: 4, remaining: 0 });
    await client.query('SAVEPOINT lower');
    await expect(commit(client, pid)).rejects.toBeInstanceOf(DisasterBudgetExhaustedError);
    // Assert BEFORE the rollback (see the leg above) — the refused commit wrote ⛔ row and moved ⛔ claim.
    expect(await commitRows(client, pid)).toHaveLength(1);
    for (const cid of more) {
      expect(await stateOf(client, cid)).toBe('state_trustee_approved');
      expect(await approvedEvents(client, cid)).toBe(0);
    }
    await client.query('ROLLBACK TO SAVEPOINT lower');
  });

  it('an ENDED predecessor breaks the chain — the new window counts only from its own start', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    await seedCommittable(client, pid, 2);
    const w1 = await declare(tx, pid, 2);
    await commit(client, pid);
    await endEarly(tx, pid, w1.windowId, 'ended for this test leg');
    const ids = await seedCommittable(client, pid, 3, new Date('2026-02-01T00:00:00Z'));
    await declare(tx, pid, 2);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([ids[0], ids[1]]);
    expect(out.commit.disasterBudgetBefore).toBe(2);
  });

  it('an EXPIRED predecessor breaks the chain too — a window aged past its `expires_at` is closed `expired` by the next confirm, and the successor counts from its own start', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    await seedCommittable(client, pid, 2);
    const w1 = await declare(tx, pid, 2);
    await commit(client, pid);
    // Age w1 into the PAST and past its expiry (the superuser — the app role cannot move activated_at or the signed terms).
    await client.query('RESET ROLE');
    await client.query(
      `UPDATE pariwar_disaster_windows SET effective_from = now() - interval '40 days', activated_at = now() - interval '40 days',
         proposed_at = now() - interval '41 days', expires_at = now() - interval '1 day' WHERE window_id = $1`,
      [w1.windowId],
    );
    await enterAppScope(client, pid);
    const ids = await seedCommittable(client, pid, 3, new Date('2026-02-01T00:00:00Z'));
    const w2 = await declare(tx, pid, 2);
    const closed = (await client.query<{ end_reason: string; superseded_by_window_id: string | null }>(
      'SELECT end_reason, superseded_by_window_id FROM pariwar_disaster_windows WHERE window_id = $1', [w1.windowId])).rows[0]!;
    expect(closed).toEqual({ end_reason: 'expired', superseded_by_window_id: null }); // ⛔ `superseded` — that WOULD chain
    const out = await commit(client, pid);
    expect(out.commit.disasterWindowId).toBe(w2.windowId);
    expect(out.committedClaimIds).toEqual([ids[0], ids[1]]);
    expect(out.commit.disasterBudgetBefore).toBe(2);
  });

  it('a MULTI-HOP supersede chain (W3 → W2 → W1) inherits the WHOLE month — a single hop would read 3 left, not 1', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 6);
    await declare(tx, pid, 2);
    expect((await commit(client, pid)).committedClaimIds).toEqual([ids[0], ids[1]]); // W1: 2 used
    await declare(tx, pid, 3); // W2 supersedes W1 — 1 left
    const second = await commit(client, pid);
    expect(second.committedClaimIds).toEqual([ids[2]]);
    await declare(tx, pid, 4); // W3 supersedes W2 (which superseded W1): used = 3 across the chain ⇒ 1 left
    const third = await commit(client, pid);
    expect(third.commit.disasterBudgetBefore).toBe(1);
    expect(third.committedClaimIds).toEqual([ids[3]]);
    expect(third.commit.heldClaimIds).toEqual([ids[4], ids[5]]);
  });

  it('a legacy two-voted pair of ONE death, cap ≥ 2 ⇒ exactly one committed, the other skipped and ⛔ counted (G19, TR2)', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const mid = toMemberId(randomUUID());
    const a = await claimAt(client, pid, mid, 'state_trustee_approved');
    const b = await claimAt(client, pid, mid, 'state_trustee_approved');
    await setFiledAt(client, pid, a, new Date('2026-01-01T00:00:00Z'));
    await setFiledAt(client, pid, b, new Date('2026-01-01T01:00:00Z'));
    const [other] = await seedCommittable(client, pid, 1, new Date('2026-01-01T02:00:00Z'));
    await declare(tx, pid, 2);
    const out = await commit(client, pid);
    // a (earlier filed) commits; b is skipped (its death is now paid) and does ⛔ use budget, so `other` commits too.
    expect(out.committedClaimIds).toEqual([a, other]);
    expect(out.commit.heldClaimIds).toEqual([]);
    expect(await stateOf(client, b)).toBe('state_trustee_approved');
    expect(await approvedEvents(client, b)).toBe(0);
  });

  it('the same pair with cap 1 ⇒ one committed and held_claim_ids EMPTY (the remainder is re-checked)', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const mid = toMemberId(randomUUID());
    const a = await claimAt(client, pid, mid, 'state_trustee_approved');
    const b = await claimAt(client, pid, mid, 'state_trustee_approved');
    await setFiledAt(client, pid, a, new Date('2026-01-01T00:00:00Z'));
    await setFiledAt(client, pid, b, new Date('2026-01-01T01:00:00Z'));
    await declare(tx, pid, 1);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([a]);
    expect(out.commit.heldClaimIds).toEqual([]);
  });

  it('the next IST month ⇒ the next 2 in priority order (held or new)', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 5);
    await declare(tx, pid, 2);
    await commit(client, pid);
    await moveToLastMonth(client, pid);
    const w = await getActiveDisasterWindow(tx, pid, await readClockNow(tx));
    expect(w).not.toBeNull();
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([ids[2], ids[3]]);
    expect(out.commit.heldClaimIds).toEqual([ids[4]]);
  });

  it('window ended mid-month ⇒ the next commit takes every committable claim (the no-window path)', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 5);
    const w = await declare(tx, pid, 2);
    await commit(client, pid);
    await endEarly(tx, pid, w.windowId, 'the flood has receded');
    const out = await commit(client, pid);
    expect([...out.committedClaimIds].sort()).toEqual([ids[2], ids[3], ids[4]].sort());
    expect(out.commit.disasterWindowId).toBeNull();
    expect(out.commit.heldClaimIds).toBeNull();
  });

  it('AC6 — the pending PREVIEW names what the next commit would hold; the commit then holds exactly that', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    expect(await getCycleFreezeDisasterThrottle(tx, pid)).toBeNull();
    const ids = await seedCommittable(client, pid, 5);
    const w = await declare(tx, pid, 2);
    const preview = await getCycleFreezeDisasterThrottle(tx, pid);
    expect(preview).toEqual({
      windowId: w.windowId,
      monthlyClaimCap: 2,
      committedThisMonth: 0,
      remaining: 2,
      wouldHoldClaimIds: [ids[2], ids[3], ids[4]],
    });
    const out = await commit(client, pid);
    expect(out.commit.heldClaimIds).toEqual(preview!.wouldHoldClaimIds);
    expect(await getCycleFreezeDisasterThrottle(tx, pid)).toMatchObject({ committedThisMonth: 2, remaining: 0, wouldHoldClaimIds: [ids[2], ids[3], ids[4]] });
  });

  it('⭐ Story 6.22f AC3 — a claim with an OPEN fraud flag is a SKIP in the preview (⛔ held, ⛔ using a place) and in the commit', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 3);
    await declare(tx, pid, 1);
    expect((await getCycleFreezeDisasterThrottle(tx, pid))!.wouldHoldClaimIds).toEqual([ids[1], ids[2]]);
    await flagClaimForFraudInvestigation(client, {
      claimCaseId: ids[0]!, pariwarId: pid, stepId: toStepId(randomUUID()), noteCiphertext: 'enc:v1:n', actorId: randomUUID(), actorDisplay: 'Helpline', actor: 'operator',
    });
    // The first claim waits, so the one place goes to the second and only the third is held.
    expect((await getCycleFreezeDisasterThrottle(tx, pid))!.wouldHoldClaimIds).toEqual([ids[2]]);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([ids[1]]);
    expect(out.commit.heldClaimIds).toEqual([ids[2]]);
  });

  it('AC6 — the preview applies the in-run one-payment-per-death rule (a later claim of a death it would commit is a skip, ⛔ a hold)', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const mid = toMemberId(randomUUID());
    const a = await claimAt(client, pid, mid, 'state_trustee_approved');
    const b = await claimAt(client, pid, mid, 'state_trustee_approved');
    await setFiledAt(client, pid, a, new Date('2026-01-01T00:00:00Z'));
    await setFiledAt(client, pid, b, new Date('2026-01-01T01:00:00Z'));
    await declare(tx, pid, 1);
    expect((await getCycleFreezeDisasterThrottle(tx, pid))!.wouldHoldClaimIds).toEqual([]);
    expect((await commit(client, pid)).commit.heldClaimIds).toEqual([]);
  });

  it('PQ1 order parity — filing order beats id order, and two claims filed inside ONE millisecond tie (⛔ the µs value) — in the SQL helper, the JS order, the commit AND the preview', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids: ClaimId[] = [];
    for (let i = 0; i < 3; i++) ids.push(await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved'));
    const [i0, i1, i2] = [...ids].sort() as [ClaimId, ClaimId, ClaimId]; // ascending claim_case_id
    // i2 (the LARGEST id) filed FIRST; i0 and i1 an hour later INSIDE one millisecond — i1 100 µs EARLIER than i0 (a µs-precise SQL
    // order would put i1 first; the ms tie puts the smaller id, i0, first).
    await client.query('RESET ROLE');
    await client.query(`UPDATE claims SET created_at = '2026-01-01 00:00:00.000000+00' WHERE claim_case_id = $1`, [i2]);
    await client.query(`UPDATE claims SET created_at = '2026-01-01 01:00:00.000100+00' WHERE claim_case_id = $1`, [i1]);
    await client.query(`UPDATE claims SET created_at = '2026-01-01 01:00:00.000200+00' WHERE claim_case_id = $1`, [i0]);
    await enterAppScope(client, pid);
    // (1) the SQL helper both selects use: filing order first (i2), then the ms tie by id (i0, i1).
    const sqlOrder = await tx.select({ id: claims.claimCaseId }).from(claims).where(eq(claims.pariwarId, pid)).orderBy(...disasterPriorityOrderBy());
    expect(sqlOrder.map((r) => r.id)).toEqual([i2, i0, i1]);
    // (2) the JS order agrees on the same rows as `Date`s.
    const js = orderClaimsForDisasterBudget([
      { claimCaseId: i1, createdAt: new Date('2026-01-01T01:00:00.000Z') },
      { claimCaseId: i0, createdAt: new Date('2026-01-01T01:00:00.000Z') },
      { claimCaseId: i2, createdAt: new Date('2026-01-01T00:00:00.000Z') },
    ]);
    expect(js.map((c) => c.claimCaseId)).toEqual([i2, i0, i1]);
    // (3) cap 1: the preview and the commit both commit i2 and hold the SAME two claims, in the same order.
    await declare(tx, pid, 1);
    const preview = await getCycleFreezeDisasterThrottle(tx, pid);
    expect(preview!.wouldHoldClaimIds).toEqual([i0, i1]);
    const out = await commit(client, pid);
    expect(out.committedClaimIds).toEqual([i2]);
    expect(out.commit.heldClaimIds).toEqual(preview!.wouldHoldClaimIds);
  });

  it('a window not yet started (future effective_from) does not throttle', async () => {
    const { client, tx } = getTx();
    const pid = await freshScope();
    const ids = await seedCommittable(client, pid, 3);
    const now = await readClockNow(tx);
    await declare(tx, pid, 1, new Date(now.getTime() + 2 * DAY));
    const out = await commit(client, pid);
    expect([...out.committedClaimIds].sort()).toEqual([...ids].sort());
    expect(out.commit.disasterWindowId).toBeNull();
  });
});
