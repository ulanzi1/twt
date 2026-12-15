// Disaster-window declarations — live-DB (Story 14.1, Task 1.3; AC1, DL4, DL6, N2, N4, TR6, TR8).
//
// Per-test BEGIN/ROLLBACK envelope (`setupLiveDb`). Writes run as `twt_app` under the Pariwar scope (RLS); the legs that
// must bypass the app's own checks (the DB backstops, the swapped order, an aged proposal) `RESET ROLE` to the superuser.
// ⚠ Every SQLSTATE leg runs inside a SAVEPOINT and asserts the code AND the constraint name, plus a CONTROL that the same
// statement shape succeeds without the offending value ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).

import { randomUUID } from 'node:crypto';

import { and, asc, eq } from 'drizzle-orm';
import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import type { Db } from '../../../src/db.js';
import {
  DisasterWindowAlreadyEndedError,
  DisasterWindowNotActiveError,
  DisasterWindowPendingExistsError,
  DisasterWindowProposalStaleError,
  DisasterWindowSameSignerError,
  DisasterWindowInvalidError,
  confirmDisasterWindow,
  endDisasterWindow,
  getActiveDisasterWindow,
  listActiveDisasterWindows,
  proposeDisasterWindow,
  readClockNow,
  withdrawDisasterWindow,
} from '../../../src/disaster-window/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope } from '../_helpers.js';

const DAY = 24 * 60 * 60 * 1000;
const ALICE = '0a000000-0000-4000-8000-00000000000a';
const BOB = '0b000000-0000-4000-8000-00000000000b';
const CAROL = '0c000000-0000-4000-8000-00000000000c';

async function propose(
  tx: Db,
  pariwarId: PariwarId,
  opts: { actor?: string; effectiveFrom?: Date; months?: number; cap?: number; label?: string } = {},
) {
  const now = await readClockNow(tx);
  return proposeDisasterWindow(tx, {
    pariwarId,
    actorId: opts.actor ?? ALICE,
    actorDisplay: 'Alice Admin',
    disasterLabel: opts.label ?? 'Flood, test district',
    effectiveFrom: opts.effectiveFrom ?? now,
    expectedDurationMonths: opts.months ?? 3,
    monthlyClaimCap: opts.cap ?? 2,
    reason: 'Many members died in the flood this week.',
  });
}

async function confirm(tx: Db, pariwarId: PariwarId, windowId: string, actor = BOB) {
  return confirmDisasterWindow(tx, { pariwarId, windowId, actorId: actor, actorDisplay: 'Bob Admin' });
}

/** Propose (Alice) + confirm (Bob) ⇒ an ACTIVE window. */
async function declare(tx: Db, pariwarId: PariwarId, opts: Parameters<typeof propose>[2] = {}) {
  const w = await propose(tx, pariwarId, opts);
  const r = await confirm(tx, pariwarId, w.windowId);
  return r;
}

async function activeIdsAt(tx: Db, pariwarId: PariwarId, at: Date): Promise<string[]> {
  return (await listActiveDisasterWindows(tx, { pariwarIds: [pariwarId] }, at)).map((w) => w.windowId);
}

async function windowRow(tx: Db, windowId: string) {
  const [row] = await tx
    .select()
    .from(schema.pariwarDisasterWindows)
    .where(eq(schema.pariwarDisasterWindows.windowId, windowId as never));
  return row!;
}

async function streamEvents(tx: Db, streamId: string) {
  return tx
    .select()
    .from(schema.eventsLog)
    .where(eq(schema.eventsLog.streamId, streamId))
    .orderBy(asc(schema.eventsLog.eventVersion));
}

/** Run `sqlText` in a SAVEPOINT; return the pg error (or null on success), rolling the savepoint back either way. */
async function tryInSavepoint(client: pg.PoolClient, sqlText: string, params: unknown[] = []): Promise<{ code?: string; constraint?: string; message: string } | null> {
  await client.query('SAVEPOINT leg');
  try {
    await client.query(sqlText, params);
    await client.query('ROLLBACK TO SAVEPOINT leg');
    return null;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT leg');
    const e = err as { code?: string; constraint?: string; message: string };
    return { code: e.code, constraint: e.constraint, message: e.message };
  }
}

describe.skipIf(!hasDatabase)('disaster windows — declare / supersede / end (live DB)', () => {
  setupLiveDb();

  it('propose ⇒ pending, ⛔ active; a DIFFERENT account confirms ⇒ active + one disaster.declared', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    expect(w.activatedAt).toBeNull();
    expect(await getActiveDisasterWindow(tx, PARIWAR_A, await readClockNow(tx))).toBeNull();

    const { window, closed } = await confirm(tx, PARIWAR_A, w.windowId);
    expect(window.activatedAt).not.toBeNull();
    expect(closed).toEqual([]);
    expect((await getActiveDisasterWindow(tx, PARIWAR_A, await readClockNow(tx)))?.windowId).toBe(w.windowId);

    const events = await streamEvents(tx, w.windowId);
    expect(events.map((e) => e.eventType)).toEqual(['disaster.declared']);
    expect(events[0]!.payload).toMatchObject({
      window_id: w.windowId,
      monthly_claim_cap: 2,
      proposer_actor_id: ALICE,
      confirmer_actor_id: BOB,
      supersedes: [],
    });
    const sigs = await tx
      .select()
      .from(schema.pariwarDisasterWindowSignatures)
      .where(eq(schema.pariwarDisasterWindowSignatures.windowId, w.windowId));
    expect(sigs.map((s) => [s.role, s.signerActorId]).sort()).toEqual([
      ['confirmer', BOB],
      ['proposer', ALICE],
    ]);
  });

  it('expires_at = effective_from + months in IST', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A, { months: 2 });
    const { rows } = await client.query<{ expected: Date }>(
      `SELECT ((($1::timestamptz) AT TIME ZONE 'Asia/Kolkata') + interval '2 months') AT TIME ZONE 'Asia/Kolkata' AS expected`,
      [w.effectiveFrom],
    );
    expect(w.expiresAt.getTime()).toBe(rows[0]!.expected.getTime());
  });

  it('N4 — the proposer cannot confirm (domain refusal); the DB refuses a second signature by the same account (23505)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    await expect(confirm(tx, PARIWAR_A, w.windowId, ALICE)).rejects.toBeInstanceOf(DisasterWindowSameSignerError);

    const insert = `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role)
                    VALUES ($1, $2, $3, 'X', 'confirmer')`;
    const same = await tryInSavepoint(client, insert, [w.windowId, PARIWAR_A, ALICE]);
    expect(same?.code).toBe('23505');
    expect(same?.constraint).toBe('pariwar_disaster_window_signatures_one_per_signer_uq');
    // Control: the same statement by a different account succeeds.
    expect(await tryInSavepoint(client, insert, [w.windowId, PARIWAR_A, CAROL])).toBeNull();
    // A second PROPOSER role is refused by the role unique.
    const role = await tryInSavepoint(
      client,
      `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role)
       VALUES ($1, $2, $3, 'X', 'proposer')`,
      [w.windowId, PARIWAR_A, CAROL],
    );
    expect(role?.code).toBe('23505');
    expect(role?.constraint).toBe('pariwar_disaster_window_signatures_one_per_role_uq');
  });

  it('N2 — a cap of 0 or 501 is refused by the DB (23514); 1 and 500 are accepted', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const ins = `INSERT INTO pariwar_disaster_windows
                   (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason)
                 VALUES ($1, 'Flood test', now(), 1, now() + interval '1 month', $2, 'a reason of ten')`;
    for (const cap of [0, 501]) {
      const e = await tryInSavepoint(client, ins, [PARIWAR_A, cap]);
      expect(e?.code).toBe('23514');
      expect(e?.constraint).toBe('pariwar_disaster_windows_monthly_claim_cap_ck');
    }
    expect(await tryInSavepoint(client, ins, [PARIWAR_A, 1])).toBeNull();
    expect(await tryInSavepoint(client, ins, [PARIWAR_A, 500])).toBeNull();
  });

  it('the domain refuses out-of-range fields before any write', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await expect(propose(tx, PARIWAR_A, { cap: 0 })).rejects.toBeInstanceOf(DisasterWindowInvalidError);
    await expect(propose(tx, PARIWAR_A, { months: 13 })).rejects.toBeInstanceOf(DisasterWindowInvalidError);
    const now = await readClockNow(tx);
    await expect(propose(tx, PARIWAR_A, { effectiveFrom: new Date(now.getTime() - 10 * 60 * 1000) })).rejects.toBeInstanceOf(
      DisasterWindowInvalidError,
    );
    await expect(propose(tx, PARIWAR_A, { effectiveFrom: new Date(now.getTime() + 31 * DAY) })).rejects.toBeInstanceOf(
      DisasterWindowInvalidError,
    );
    const rows = await tx.select().from(schema.pariwarDisasterWindows).where(eq(schema.pariwarDisasterWindows.pariwarId, PARIWAR_A));
    expect(rows).toHaveLength(0);
  });

  it('a stale (> 7 days) proposal cannot be confirmed; the next propose closes it as proposal_stale', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    await client.query(`UPDATE pariwar_disaster_windows SET proposed_at = proposed_at - interval '8 days' WHERE window_id = $1`, [w.windowId]);
    await enterAppScope(client, PARIWAR_A);
    await expect(confirm(tx, PARIWAR_A, w.windowId)).rejects.toBeInstanceOf(DisasterWindowProposalStaleError);

    const next = await propose(tx, PARIWAR_A, { label: 'Second proposal' });
    const old = await windowRow(tx, w.windowId);
    expect(old.withdrawReason).toBe('proposal_stale');
    expect(old.withdrawnAt).not.toBeNull();
    expect(next.activatedAt).toBeNull();
  });

  it('DL6 — one PENDING per Pariwar: the domain refuses; the DB refuses (23505 on the pending index)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    await expect(propose(tx, PARIWAR_A, { actor: CAROL })).rejects.toBeInstanceOf(DisasterWindowPendingExistsError);
    const ins = `INSERT INTO pariwar_disaster_windows
                   (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason)
                 VALUES ($1, 'Flood test', now(), 1, now() + interval '1 month', 2, 'a reason of ten')`;
    const e = await tryInSavepoint(client, ins, [PARIWAR_A]);
    expect(e?.code).toBe('23505');
    expect(e?.constraint).toBe('pariwar_disaster_windows_one_pending_uq');
    // Control: once the pending one is withdrawn, the same insert succeeds.
    await withdrawDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: CAROL });
    expect(await tryInSavepoint(client, ins, [PARIWAR_A])).toBeNull();
    // Another Pariwar is unaffected (the index is per Pariwar).
    await enterAppScope(client, PARIWAR_B);
    expect(await tryInSavepoint(client, ins, [PARIWAR_B])).toBeNull();
  });

  it('supersede now: propose while active, confirm ⇒ the old ends `superseded` at the confirm instant; exactly one active', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { cap: 3, label: 'Flood, cap raised' });
    const { window: a2, closed } = await confirm(tx, PARIWAR_A, w2.windowId);
    const old = await windowRow(tx, w1.windowId);
    expect(old.endReason).toBe('superseded');
    expect(old.supersededByWindowId).toBe(w2.windowId);
    expect(old.endedAt!.getTime()).toBe(a2.activatedAt!.getTime());
    expect(closed).toEqual([{ windowId: w1.windowId, endReason: 'superseded', endedAt: old.endedAt }]);
    expect(await activeIdsAt(tx, PARIWAR_A, await readClockNow(tx))).toEqual([w2.windowId]);
    const ended = (await streamEvents(tx, w1.windowId)).map((e) => e.eventType);
    expect(ended).toEqual(['disaster.declared', 'disaster.ended']);
    const declared = (await streamEvents(tx, w2.windowId))[0]!;
    expect(declared.payload).toMatchObject({ supersedes: [w1.windowId] });
  });

  it('a future-dated supersede (+10 d) leaves the old cap in force until the boundary — EXACTLY ONE window at every probe', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    const boundary = new Date(now.getTime() + 10 * DAY);
    const w2 = await propose(tx, PARIWAR_A, { effectiveFrom: boundary, cap: 5 });
    await confirm(tx, PARIWAR_A, w2.windowId);
    expect((await windowRow(tx, w1.windowId)).endedAt!.getTime()).toBe(boundary.getTime());

    const probe = async (at: Date) => activeIdsAt(tx, PARIWAR_A, at);
    expect(await probe(await readClockNow(tx))).toEqual([w1.windowId]);
    expect(await probe(new Date(now.getTime() + 5 * DAY))).toEqual([w1.windowId]);
    expect(await probe(new Date(boundary.getTime() - 1))).toEqual([w1.windowId]);
    expect(await probe(boundary)).toEqual([w2.windowId]);
    expect(await probe(new Date(now.getTime() + 11 * DAY))).toEqual([w2.windowId]);
  });

  it('two successive future supersedes, the second dated EARLIER ⇒ both earlier rows re-closed — exactly one window at every probe', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { effectiveFrom: new Date(now.getTime() + 10 * DAY), cap: 5 });
    await confirm(tx, PARIWAR_A, w2.windowId);
    const b3 = new Date(now.getTime() + 5 * DAY);
    const w3 = await propose(tx, PARIWAR_A, { effectiveFrom: b3, cap: 4 });
    const { closed } = await confirm(tx, PARIWAR_A, w3.windowId);
    expect(closed.map((c) => c.windowId).sort()).toEqual([w1.windowId, w2.windowId].sort());

    for (const [offset, expected] of [
      [0, w1.windowId],
      [4 * DAY, w1.windowId],
      [5 * DAY, w3.windowId],
      [6 * DAY, w3.windowId],
      [11 * DAY, w3.windowId],
    ] as const) {
      const at = offset === 0 ? await readClockNow(tx) : new Date(now.getTime() + offset);
      expect(await activeIdsAt(tx, PARIWAR_A, at)).toEqual([expected]);
    }
    const r2 = await windowRow(tx, w2.windowId);
    expect(r2.endedAt!.getTime()).toBe(b3.getTime());
    expect(r2.supersededByWindowId).toBe(w3.windowId);
    // w1 was re-closed: its stream carries a second disaster.ended with the earlier end.
    const w1Ends = (await streamEvents(tx, w1.windowId)).filter((e) => e.eventType === 'disaster.ended');
    expect(w1Ends).toHaveLength(2);
    expect((w1Ends[1]!.payload as { ended_at: string }).ended_at).toBe(b3.toISOString());
  });

  it('an old window that expires before the new one starts is closed `expired` at its expires_at — ⛔ superseded', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const { window: w1 } = await declare(tx, PARIWAR_A, { months: 1 });
    await client.query('RESET ROLE');
    const oldExpiry = new Date(now.getTime() + 2 * DAY);
    await client.query('UPDATE pariwar_disaster_windows SET expires_at = $2 WHERE window_id = $1', [w1.windowId, oldExpiry]);
    await enterAppScope(client, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { effectiveFrom: new Date(now.getTime() + 10 * DAY) });
    const { closed } = await confirm(tx, PARIWAR_A, w2.windowId);
    const old = await windowRow(tx, w1.windowId);
    expect(old.endReason).toBe('expired');
    expect(old.supersededByWindowId).toBeNull();
    expect(old.endedAt!.getTime()).toBe(oldExpiry.getTime());
    expect(closed).toEqual([{ windowId: w1.windowId, endReason: 'expired', endedAt: old.endedAt }]);
    expect((await streamEvents(tx, w2.windowId))[0]!.payload).toMatchObject({ supersedes: [] });
  });

  it('TR8 — an expired-but-open active window is closed `expired` by the next confirm (disaster.ended emitted then)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    await client.query(
      `UPDATE pariwar_disaster_windows SET effective_from = now() - interval '40 days', activated_at = now() - interval '40 days',
         expires_at = now() - interval '9 days' WHERE window_id = $1`,
      [w1.windowId],
    );
    await enterAppScope(client, PARIWAR_A);
    expect(await getActiveDisasterWindow(tx, PARIWAR_A, await readClockNow(tx))).toBeNull();
    const w2 = await propose(tx, PARIWAR_A);
    await confirm(tx, PARIWAR_A, w2.windowId);
    const old = await windowRow(tx, w1.windowId);
    expect(old.endReason).toBe('expired');
    expect(old.endedAt!.getTime()).toBe(old.expiresAt.getTime());
    const ends = (await streamEvents(tx, w1.windowId)).filter((e) => e.eventType === 'disaster.ended');
    expect(ends.map((e) => (e.payload as { end_reason: string }).end_reason)).toEqual(['expired']);
  });

  it('the swapped order (activate before closing the old) fails 23505 on the ACTIVE index — the index doing its job', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await declare(tx, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { cap: 3 });
    const e = await tryInSavepoint(client, 'UPDATE pariwar_disaster_windows SET activated_at = clock_timestamp() WHERE window_id = $1', [
      w2.windowId,
    ]);
    expect(e?.code).toBe('23505');
    expect(e?.constraint).toBe('pariwar_disaster_windows_one_active_uq');
    // Control: the confirm (close-then-activate) succeeds.
    await expect(confirm(tx, PARIWAR_A, w2.windowId)).resolves.toBeDefined();
  });

  it('END: early end by one holder ⇒ ended_early now; END on a row scheduled to end ⇒ 409; END on a pending ⇒ refused', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { effectiveFrom: new Date(now.getTime() + 10 * DAY) });
    await expect(
      endDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w2.windowId, actorId: CAROL, note: 'not yet confirmed one' }),
    ).rejects.toBeInstanceOf(DisasterWindowNotActiveError);
    await confirm(tx, PARIWAR_A, w2.windowId);
    // w1 is scheduled to end at w2's start ⇒ its end is set ⇒ 409.
    await expect(
      endDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w1.windowId, actorId: CAROL, note: 'the flood has receded' }),
    ).rejects.toBeInstanceOf(DisasterWindowAlreadyEndedError);
    // w2 is activated but not yet started ⇒ ended now (ended_early); w1 keeps its own end.
    const ended = await endDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w2.windowId, actorId: CAROL, note: 'not needed after all' });
    expect(ended.endReason).toBe('ended_early');
    expect(ended.endedByActorId).toBe(CAROL);
    expect((await windowRow(tx, w1.windowId)).endedAt!.getTime()).toBe(w2.effectiveFrom.getTime());
    const evts = (await streamEvents(tx, w2.windowId)).map((e) => [e.eventType, (e.payload as { ended_by?: string }).ended_by]);
    expect(evts).toEqual([
      ['disaster.declared', undefined],
      ['disaster.ended', CAROL],
    ]);
  });

  it('END on an expired-but-open window closes it `expired` (⛔ ended_early, ⛔ the holder)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    await client.query(
      `UPDATE pariwar_disaster_windows SET effective_from = now() - interval '40 days', activated_at = now() - interval '40 days',
         expires_at = now() - interval '1 day' WHERE window_id = $1`,
      [w1.windowId],
    );
    await enterAppScope(client, PARIWAR_A);
    const r = await endDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w1.windowId, actorId: CAROL, note: 'closing an old one' });
    expect(r.endReason).toBe('expired');
    expect(r.endedByActorId).toBeNull();
    expect(r.endedAt!.getTime()).toBe(r.expiresAt.getTime());
  });

  it('getActiveDisasterWindow binds pariwar_id explicitly — AS SUPERUSER (⛔ RLS) it still returns only that Pariwar', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: a } = await declare(tx, PARIWAR_A);
    await enterAppScope(client, PARIWAR_B);
    const { window: b } = await declare(tx, PARIWAR_B, { cap: 7 });
    await client.query('RESET ROLE');
    const { rows } = await client.query<{ r: string }>('SELECT current_user AS r');
    expect(rows[0]!.r).not.toBe('twt_app');
    const now = await readClockNow(tx);
    expect((await getActiveDisasterWindow(tx, PARIWAR_A, now))?.windowId).toBe(a.windowId);
    expect((await getActiveDisasterWindow(tx, PARIWAR_B, now))?.windowId).toBe(b.windowId);
    expect((await listActiveDisasterWindows(tx, { pariwarIds: [PARIWAR_B] }, now)).map((w) => w.windowId)).toEqual([b.windowId]);
    const all = (await listActiveDisasterWindows(tx, 'all', now)).map((w) => w.windowId);
    expect(all).toEqual(expect.arrayContaining([a.windowId, b.windowId]));
    expect(await listActiveDisasterWindows(tx, { pariwarIds: [] }, now)).toEqual([]);
    // Under twt_app scope A, B's window is invisible (RLS).
    await enterAppScope(client, PARIWAR_A);
    expect(await getActiveDisasterWindow(tx, PARIWAR_B, now)).toBeNull();
  });

  it('withdraw: a pending proposal is withdrawn by any holder; a withdrawn one cannot be confirmed', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    const r = await withdrawDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: CAROL });
    expect(r.withdrawReason).toBe('withdrawn');
    expect(r.withdrawnByActorId).toBe(CAROL);
    await expect(confirm(tx, PARIWAR_A, w.windowId)).rejects.toThrow(/not a pending proposal/);
    expect(await streamEvents(tx, w.windowId)).toHaveLength(0);
  });
});

describe.skipIf(!hasDatabase)('disaster windows — grants, FK, RLS and the cycle_freeze_commits guard (live DB)', () => {
  setupLiveDb();

  it('twt_app holds ⛔ DELETE on either table and ⛔ UPDATE on signatures; twt_service holds SELECT on both', async () => {
    const { client } = getTx();
    const { rows } = await client.query<Record<string, boolean>>(`SELECT
      has_table_privilege('twt_app', 'pariwar_disaster_windows', 'SELECT') AS w_sel,
      has_table_privilege('twt_app', 'pariwar_disaster_windows', 'UPDATE') AS w_upd,
      has_table_privilege('twt_app', 'pariwar_disaster_windows', 'DELETE') AS w_del,
      has_table_privilege('twt_app', 'pariwar_disaster_window_signatures', 'INSERT') AS s_ins,
      has_table_privilege('twt_app', 'pariwar_disaster_window_signatures', 'UPDATE') AS s_upd,
      has_table_privilege('twt_app', 'pariwar_disaster_window_signatures', 'DELETE') AS s_del,
      has_table_privilege('twt_service', 'pariwar_disaster_windows', 'SELECT') AS svc_w,
      has_table_privilege('twt_service', 'pariwar_disaster_window_signatures', 'SELECT') AS svc_s,
      has_table_privilege('twt_service', 'pariwar_disaster_windows', 'UPDATE') AS svc_w_upd`);
    expect(rows[0]).toEqual({
      w_sel: true,
      w_upd: true,
      w_del: false,
      s_ins: true,
      s_upd: false,
      s_del: false,
      svc_w: true,
      svc_s: true,
      svc_w_upd: false,
    });
    const rls = await client.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class
        WHERE relname IN ('pariwar_disaster_windows', 'pariwar_disaster_window_signatures') ORDER BY relname`,
    );
    expect(rls.rows.every((r) => r.relrowsecurity && r.relforcerowsecurity)).toBe(true);
  });

  it('a signature cannot name another Pariwar than its window (23503 on the composite FK)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    const ins = `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role)
                 VALUES ($1, $2, $3, 'X', 'confirmer')`;
    const e = await tryInSavepoint(client, ins, [w.windowId, PARIWAR_B, BOB]);
    expect(e?.code).toBe('23503');
    expect(e?.constraint).toBe('pariwar_disaster_window_signatures_window_fk');
    expect(await tryInSavepoint(client, ins, [w.windowId, PARIWAR_A, BOB])).toBeNull();
  });

  it('a missing signer display fails closed (23514 on the display CHECK)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    const e = await tryInSavepoint(
      client,
      `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role)
       VALUES ($1, $2, $3, '  ', 'confirmer')`,
      [w.windowId, PARIWAR_A, BOB],
    );
    expect(e?.code).toBe('23514');
    expect(e?.constraint).toBe('pariwar_disaster_window_signatures_display_ck');
  });

  it('TR6 — the three disaster columns of cycle_freeze_commits are LOCKED after insert; trigger_delivered stays updatable', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window } = await declare(tx, PARIWAR_A);
    const commitId = randomUUID();
    await client.query(
      `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids,
          disaster_window_id, disaster_budget_before, held_claim_ids)
       VALUES ($1, $2, $3, 'Bob Admin', '{}', $4, 2, '{}')`,
      [commitId, PARIWAR_A, BOB, window.windowId],
    );
    for (const set of [
      'disaster_window_id = NULL, disaster_budget_before = NULL, held_claim_ids = NULL',
      'disaster_budget_before = 5',
      `held_claim_ids = ARRAY['${randomUUID()}']::uuid[]`,
    ]) {
      const e = await tryInSavepoint(client, `UPDATE cycle_freeze_commits SET ${set} WHERE commit_id = $1`, [commitId]);
      expect(e?.code).toBe('23000');
      expect(e?.message).toMatch(/cycle_freeze_commits_disaster_columns_immutable/);
    }
    // The post-commit trigger_delivered flip still succeeds.
    expect(await tryInSavepoint(client, 'UPDATE cycle_freeze_commits SET trigger_delivered = true WHERE commit_id = $1', [commitId])).toBeNull();
    // Positive control (the mutant): with the trigger dropped, the same UPDATE succeeds — the trigger is what refuses it.
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT mutant');
    await client.query('DROP TRIGGER cycle_freeze_commits_disaster_columns_immutable ON cycle_freeze_commits');
    await client.query('UPDATE cycle_freeze_commits SET disaster_budget_before = 5 WHERE commit_id = $1', [commitId]);
    await client.query('ROLLBACK TO SAVEPOINT mutant');
    const [row] = await tx
      .select()
      .from(schema.cycleFreezeCommits)
      .where(and(eq(schema.cycleFreezeCommits.commitId, commitId as never)));
    expect(row!.disasterBudgetBefore).toBe(2);
  });

  it('the three columns are all-or-none (23514)', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const e = await tryInSavepoint(
      client,
      `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids, disaster_budget_before)
       VALUES ($1, $2, $3, 'Bob', '{}', 2)`,
      [randomUUID(), PARIWAR_A, BOB],
    );
    expect(e?.code).toBe('23514');
    expect(e?.constraint).toBe('cycle_freeze_commits_disaster_all_or_none_ck');
  });
});
