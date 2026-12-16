// Disaster-window declarations — live-DB (Story 14.1, Task 1.3; AC1, DL4, DL6, N2, N4, TR6, TR8).
//
// Per-test BEGIN/ROLLBACK envelope (`setupLiveDb`). Writes run as `twt_app` under the Pariwar scope (RLS); the legs that
// must bypass the app's own checks (the DB backstops, the swapped order, an aged proposal) `RESET ROLE` to the superuser.
// ⚠ Every SQLSTATE leg runs inside a SAVEPOINT and asserts the code AND the constraint name, plus a CONTROL that the same
// statement shape succeeds without the offending value ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).
//
// ⭐ Story 14.1a (0240 — F14): every window now rests on a LIVE recorded Panel decision and is signed by `pariwar_admin` accounts
// that neither recorded nor confirmed it; the fixtures (`_fixtures.ts`) seed the actors and record a FRESH decision per window
// (DL10 B). Only the `good` controls changed — each raw window INSERT names a live decision; the `bad` SQLSTATEs and constraint
// names did not (the decision check is an AFTER trigger, so CHECKs, RLS and FKs still answer first). The one-holder end is gone:
// the end legs propose (one carrier) and confirm (another). The three app-role `ended_early` writes seed a CONFIRMED end
// proposal first (`seedConfirmedEnd`, AC1 (f)); the `LEGS` table runs as the superuser, which AC1 (f) exempts.

import { randomUUID } from 'node:crypto';

import { and, asc, eq, sql } from 'drizzle-orm';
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
  confirmDisasterWindowEnd,
  expiresAtSql,
  getActiveDisasterWindow,
  listActiveDisasterWindows,
  proposeDisasterWindowEnd,
  readClockNow,
  withdrawDisasterWindow,
} from '../../../src/disaster-window/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import {
  ALICE,
  BOB,
  CAROL,
  confirmWindow as confirm,
  declareWindow as declare,
  displayOf,
  proposeOnDecision as propose,
  recordLiveDecision,
} from './_fixtures.js';

const DAY = 24 * 60 * 60 * 1000;

/** The two-account end (Story 14.1a): `proposer` proposes with `reason`, `confirmer` confirms. */
async function endWindow(tx: Db, pariwarId: PariwarId, windowId: string, reason: string, proposer = CAROL, confirmer = ALICE) {
  const p = await proposeDisasterWindowEnd(tx, { pariwarId, windowId, actorId: proposer, actorDisplay: displayOf(proposer), reason });
  return (await confirmDisasterWindowEnd(tx, { pariwarId, proposalId: p.proposalId, actorId: confirmer, actorDisplay: displayOf(confirmer) })).window;
}

/** A fresh LIVE decision's id at `pariwarId` (for a raw window INSERT — DL10 B, one window per decision). */
async function liveDecisionId(tx: Db, pariwarId: PariwarId): Promise<string> {
  return (await recordLiveDecision(tx, pariwarId)).decisionId;
}

/**
 * A CONFIRMED end proposal of `windowId`, written as the OWNER (the guard is the app role's) and restoring the app scope — what an
 * app-role `ended_early` write needs under 0240 (`pariwar_disaster_windows_end_check`, AC1 (f)).
 */
async function seedConfirmedEnd(client: pg.PoolClient, pariwarId: PariwarId, windowId: string): Promise<void> {
  await client.query('RESET ROLE');
  await client.query(
    `INSERT INTO pariwar_disaster_window_end_proposals (window_id, pariwar_id, proposed_by_actor_id, proposed_by_display, reason,
        confirmed_by_actor_id, confirmed_by_display, confirmed_at)
     VALUES ($1, $2, $3, 'Carol Admin', 'The flood waters have gone down.', $4, 'Alice Admin', clock_timestamp())`,
    [windowId, pariwarId, CAROL, ALICE],
  );
  await enterAppScope(client, pariwarId);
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
    // AC8 — the producer ALWAYS writes `decision_id` (the schema field is optional only so 14.1-era events still parse).
    expect(w.decisionId).not.toBeNull();
    expect(events[0]!.payload).toMatchObject({
      window_id: w.windowId,
      decision_id: w.decisionId,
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

  it('expires_at = effective_from + months in IST — the propose path stores EXACTLY the one `expiresAtSql` fragment', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A, { months: 2 });
    const { rows } = await client.query<{ expected: Date }>(
      `SELECT ((($1::timestamptz) AT TIME ZONE 'Asia/Kolkata') + interval '2 months') AT TIME ZONE 'Asia/Kolkata' AS expected`,
      [w.effectiveFrom],
    );
    expect(w.expiresAt.getTime()).toBe(rows[0]!.expected.getTime());
  });

  it('⭐ the IST month arithmetic on PINNED instants where IST and UTC DISAGREE — 30 Jan 20:00Z is 31 Jan IST, so +1 month is 28 Feb IST (27 Feb 20:00Z), ⛔ 28 Feb 20:00Z', async () => {
    // The propose path's own date is "now" — on most run dates a UTC-arithmetic mutant gives the SAME instant, so the leg above cannot
    // tell the zones apart. The expiry fragment is exported precisely so it can be run on a date where they differ.
    const { tx } = getTx();
    const at = async (iso: string, months: number): Promise<string> => {
      const r = await tx.execute<{ e: Date | string }>(sql`SELECT ${expiresAtSql(new Date(iso), months)} AS e`);
      const v = r.rows[0]!.e;
      return (v instanceof Date ? v : new Date(v)).toISOString();
    };
    expect(await at('2026-01-30T20:00:00Z', 1)).toBe('2026-02-27T20:00:00.000Z'); // IST: 31 Jan 01:30 + 1 month = 28 Feb 01:30
    expect(await at('2026-12-31T20:00:00Z', 2)).toBe('2027-02-28T20:00:00.000Z'); // IST: 1 Jan 01:30 + 2 months = 1 Mar 01:30
    expect(await at('2026-12-15T10:00:00Z', 3)).toBe('2027-03-15T10:00:00.000Z'); // an ordinary date — a control that the fragment is sane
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
    const d = await liveDecisionId(getTx().tx, PARIWAR_A);
    const ins = `INSERT INTO pariwar_disaster_windows
                   (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason, decision_id)
                 VALUES ($1, 'Flood test', now(), 1, now() + interval '1 month', $2, 'a reason of ten', $3)`;
    for (const cap of [0, 501]) {
      const e = await tryInSavepoint(client, ins, [PARIWAR_A, cap, d]);
      expect(e?.code).toBe('23514');
      expect(e?.constraint).toBe('pariwar_disaster_windows_monthly_claim_cap_ck');
    }
    expect(await tryInSavepoint(client, ins, [PARIWAR_A, 1, d])).toBeNull();
    expect(await tryInSavepoint(client, ins, [PARIWAR_A, 500, d])).toBeNull();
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
    // Text length is counted in CODE POINTS (the DB's `char_length` — ⛔ UTF-16 units), and a NUL is a 422, ⛔ a raw 22021 (500).
    const em = String.fromCodePoint(0x1f600); // one code point, TWO UTF-16 units
    await expect(propose(tx, PARIWAR_A, { label: em.repeat(2) })).rejects.toBeInstanceOf(DisasterWindowInvalidError); // 2 < 3
    await expect(propose(tx, PARIWAR_A, { label: `ab${String.fromCharCode(0)}c` })).rejects.toBeInstanceOf(DisasterWindowInvalidError);
    await expect(propose(tx, PARIWAR_A, { label: em.repeat(121) })).rejects.toBeInstanceOf(DisasterWindowInvalidError); // 121 > 120
    const rows = await tx.select().from(schema.pariwarDisasterWindows).where(eq(schema.pariwarDisasterWindows.pariwarId, PARIWAR_A));
    expect(rows).toHaveLength(0);
    // Control: 3 emoji is 3 code points (6 UTF-16 units) — the validator passes it AND the DB CHECK accepts it.
    await expect(propose(tx, PARIWAR_A, { label: em.repeat(3) })).resolves.toBeDefined();
  });

  it('an end note is counted in code points and refuses a NUL — a 400 before any write, ⛔ the DB CHECK (a 500)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declare(tx, PARIWAR_A);
    const em = String.fromCodePoint(0x1f600);
    for (const note of [em.repeat(9), `${'x'.repeat(12)}${String.fromCharCode(0)}`]) {
      await expect(
        proposeDisasterWindowEnd(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: CAROL, actorDisplay: 'Carol Admin', reason: note }),
      ).rejects.toBeInstanceOf(DisasterWindowInvalidError);
    }
    // Control: 10 emoji = 10 code points (20 UTF-16 units) ends the window (two accounts).
    const r = await endWindow(tx, PARIWAR_A, w.windowId, em.repeat(10));
    expect(r.endReason).toBe('ended_early');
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
                   (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason, decision_id)
                 VALUES ($1, 'Flood test', now(), 1, now() + interval '1 month', 2, 'a reason of ten', $2)`;
    const d2 = await liveDecisionId(tx, PARIWAR_A); // a SECOND decision — DL10 B's index is not what answers
    const e = await tryInSavepoint(client, ins, [PARIWAR_A, d2]);
    expect(e?.code).toBe('23505');
    expect(e?.constraint).toBe('pariwar_disaster_windows_one_pending_uq');
    // Control: once the pending one is withdrawn, the same insert succeeds.
    await withdrawDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: CAROL });
    expect(await tryInSavepoint(client, ins, [PARIWAR_A, d2])).toBeNull();
    // Another Pariwar is unaffected (the index is per Pariwar).
    await enterAppScope(client, PARIWAR_B);
    expect(await tryInSavepoint(client, ins, [PARIWAR_B, await liveDecisionId(tx, PARIWAR_B)])).toBeNull();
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
    // A supersede is nobody's early end: no proposer, no confirmer on the event (`end_proposed_by` is ⛔ written).
    const endedPayload = (await streamEvents(tx, w1.windowId)).find((e) => e.eventType === 'disaster.ended')!.payload as Record<string, unknown>;
    expect(endedPayload.end_reason).toBe('superseded');
    expect(endedPayload.end_proposed_by ?? null).toBeNull();
    expect(endedPayload.ended_by ?? null).toBeNull();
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
         proposed_at = now() - interval '41 days', expires_at = now() - interval '9 days' WHERE window_id = $1`,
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
    // An expiry is nobody's early end either.
    expect((ends[0]!.payload as Record<string, unknown>).end_proposed_by ?? null).toBeNull();
    expect((ends[0]!.payload as Record<string, unknown>).ended_by ?? null).toBeNull();
  });

  it('the swapped order (activate before closing the old) fails 23505 on the ACTIVE index — the index doing its job', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await declare(tx, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { cap: 3 });
    const act = 'UPDATE pariwar_disaster_windows SET activated_at = clock_timestamp() WHERE window_id = $1';
    // Without the confirmer's signature the activation GUARD answers first (23000) — see the guard legs below.
    expect((await tryInSavepoint(client, act, [w2.windowId]))?.code).toBe('23000');
    // With both signatures present, only the ACTIVE unique index stands in the way.
    await client.query('SAVEPOINT with_signature');
    await client.query(
      `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role)
       VALUES ($1, $2, $3, 'Bob Admin', 'confirmer')`,
      [w2.windowId, PARIWAR_A, BOB],
    );
    const e = await tryInSavepoint(client, act, [w2.windowId]);
    await client.query('ROLLBACK TO SAVEPOINT with_signature');
    expect(e?.code).toBe('23505');
    expect(e?.constraint).toBe('pariwar_disaster_windows_one_active_uq');
    // Control: the confirm (close-then-activate) succeeds.
    await expect(confirm(tx, PARIWAR_A, w2.windowId)).resolves.toBeDefined();
  });

  it('END (two accounts): ⇒ ended_early now, ended_by = the CONFIRMER, end_note = the proposer\'s reason; on a row scheduled to end ⇒ 409; on a pending ⇒ refused', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    const w2 = await propose(tx, PARIWAR_A, { effectiveFrom: new Date(now.getTime() + 10 * DAY) });
    const endIt = (windowId: string, reason: string) =>
      proposeDisasterWindowEnd(tx, { pariwarId: PARIWAR_A, windowId, actorId: CAROL, actorDisplay: 'Carol Admin', reason });
    await expect(endIt(w2.windowId, 'not yet confirmed one')).rejects.toBeInstanceOf(DisasterWindowNotActiveError);
    await confirm(tx, PARIWAR_A, w2.windowId);
    // w1 is scheduled to end at w2's start ⇒ its end is set ⇒ 409.
    await expect(endIt(w1.windowId, 'the flood has receded')).rejects.toBeInstanceOf(DisasterWindowAlreadyEndedError);
    // w2 is activated but not yet started ⇒ ended now (ended_early); w1 keeps its own end.
    const ended = await endWindow(tx, PARIWAR_A, w2.windowId, 'not needed after all');
    expect(ended.endReason).toBe('ended_early');
    expect(ended.endedByActorId).toBe(ALICE); // the confirmer — the closing act's actor
    expect(ended.endNote).toBe('not needed after all');
    expect((await windowRow(tx, w1.windowId)).endedAt!.getTime()).toBe(w2.effectiveFrom.getTime());
    const evts = (await streamEvents(tx, w2.windowId)).map((e) => [
      e.eventType,
      (e.payload as { ended_by?: string }).ended_by,
      (e.payload as { end_proposed_by?: string }).end_proposed_by,
    ]);
    expect(evts).toEqual([
      ['disaster.declared', undefined, undefined],
      ['disaster.ended', ALICE, CAROL],
    ]);
  });

  it('END (two accounts) on an expired-but-open window closes it `expired` (⛔ ended_early, ⛔ the holder)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w1 } = await declare(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    await client.query(
      `UPDATE pariwar_disaster_windows SET effective_from = now() - interval '40 days', activated_at = now() - interval '40 days',
         proposed_at = now() - interval '41 days', expires_at = now() - interval '1 day' WHERE window_id = $1`,
      [w1.windowId],
    );
    await enterAppScope(client, PARIWAR_A);
    const r = await endWindow(tx, PARIWAR_A, w1.windowId, 'closing an old one');
    expect(r.endReason).toBe('expired');
    expect(r.endedByActorId).toBeNull();
    expect(r.endedAt!.getTime()).toBe(r.expiresAt.getTime());
    // AC4 — the two accounts DID act: the proposal reads CONFIRMED (by the second account), though the window closes `expired`.
    const { rows } = await client.query<{ confirmed_by_actor_id: string | null; confirmed_at: Date | null }>(
      'SELECT confirmed_by_actor_id, confirmed_at FROM pariwar_disaster_window_end_proposals WHERE window_id = $1',
      [w1.windowId],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.confirmed_by_actor_id).toBe(ALICE);
    expect(rows[0]!.confirmed_at).not.toBeNull();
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
      w_upd: false, // ⛔ table-level — the app role's UPDATE is COLUMN-level (below)
      w_del: false,
      s_ins: true,
      s_upd: false,
      s_del: false,
      svc_w: true,
      svc_s: true,
      svc_w_upd: false,
    });
    // Column-level UPDATE: the lifecycle columns only — ⛔ the signed terms (review 2026-12-16, 14.1 chunk 1).
    const cols = await client.query<{ attname: string; can: boolean }>(
      `SELECT a.attname, has_column_privilege('twt_app', 'pariwar_disaster_windows', a.attname, 'UPDATE') AS can
         FROM pg_attribute a WHERE a.attrelid = 'pariwar_disaster_windows'::regclass AND a.attnum > 0 AND NOT a.attisdropped
        ORDER BY a.attname`,
    );
    const updatable = cols.rows.filter((r) => r.can).map((r) => r.attname);
    expect(updatable).toEqual([
      'activated_at', 'end_note', 'end_reason', 'ended_at', 'ended_by_actor_id', 'superseded_by_window_id',
      'withdraw_reason', 'withdrawn_at', 'withdrawn_by_actor_id',
    ]);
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
    // ⭐ ASSERT BEFORE the rollback: with the trigger gone the UPDATE LANDED — the trigger is what refused it above.
    expect((await client.query('SELECT disaster_budget_before AS v FROM cycle_freeze_commits WHERE commit_id = $1', [commitId])).rows[0]!.v).toBe(5);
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

// ── AI-6-5 family 5 — the DB backstops asserted DIRECTLY (policy-regression), never only through the domain ─────────────────
// Added by the 14.1 code review (2026-12-16, chunk 1): every CHECK / FK of 0239 by NAME, the activation guard, the column-level
// UPDATE grant, and RLS (fail-closed, cross-tenant WITH CHECK, the signatures table). Each BAD statement is run in a SAVEPOINT
// and must fail with its SQLSTATE AND constraint name; each has a CONTROL statement of the same shape that succeeds.
describe.skipIf(!hasDatabase)('disaster windows — DB backstops: every CHECK, FK, the activation guard, the column grants and RLS (live DB)', () => {
  setupLiveDb();

  type Leg = {
    name: string;
    constraint: string;
    code: string;
    bad: string;
    /** The CONTROL — the same shape with the offending value fixed; must succeed. */
    good: string;
    target: 'active' | 'pending';
    goodTarget?: 'active' | 'pending';
    /** `$2` = the OTHER window (the pending one for an active target, and vice versa). */
    extra?: unknown[];
  };
  const NOTE = `'a long enough note'`;
  const upd = (set: string) => `UPDATE pariwar_disaster_windows SET ${set} WHERE window_id = $1`;
  const LEGS: Leg[] = [
    { name: 'end_reason', constraint: 'pariwar_disaster_windows_end_reason_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'bogus'`), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
    { name: 'end_pair', constraint: 'pariwar_disaster_windows_end_pair_ck', code: '23514', target: 'active',
      bad: upd('ended_at = expires_at'), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
    { name: 'withdrawn_not_active', constraint: 'pariwar_disaster_windows_withdrawn_not_active_ck', code: '23514', target: 'active', goodTarget: 'pending',
      bad: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`), good: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`) },
    { name: 'superseded_by', constraint: 'pariwar_disaster_windows_superseded_by_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'superseded'`), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
    { name: 'ended_early', constraint: 'pariwar_disaster_windows_ended_early_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early'`),
      good: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`) },
    { name: 'end_actor (a supersession or expiry names nobody)', constraint: 'pariwar_disaster_windows_end_actor_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'expired', ended_by_actor_id = 'x'`), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
    { name: 'end_note', constraint: 'pariwar_disaster_windows_end_note_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = 'short'`),
      good: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`) },
    { name: 'ended_after_activated', constraint: 'pariwar_disaster_windows_ended_after_activated_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = activated_at - interval '1 second', end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`),
      good: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`) },
    { name: 'ended_by_expiry', constraint: 'pariwar_disaster_windows_ended_by_expiry_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = expires_at + interval '1 day', end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`),
      good: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`) },
    { name: 'superseded_by composite FK (an unknown window)', constraint: 'pariwar_disaster_windows_superseded_by_fk', code: '23503', target: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'superseded', superseded_by_window_id = gen_random_uuid()`),
      good: upd(`ended_at = expires_at, end_reason = 'superseded', superseded_by_window_id = $2`), extra: ['pending'] },
    { name: 'withdraw_reason', constraint: 'pariwar_disaster_windows_withdraw_reason_ck', code: '23514', target: 'pending',
      bad: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'bogus'`), good: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`) },
    { name: 'withdraw_pair', constraint: 'pariwar_disaster_windows_withdraw_pair_ck', code: '23514', target: 'pending',
      bad: upd('withdrawn_at = clock_timestamp()'), good: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`) },
    { name: 'withdraw_actor (a person withdrawal names the person)', constraint: 'pariwar_disaster_windows_withdraw_actor_ck', code: '23514', target: 'pending',
      bad: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn'`), good: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn', withdrawn_by_actor_id = 'x'`) },
    { name: 'withdraw_actor (the automatic stale close names nobody)', constraint: 'pariwar_disaster_windows_withdraw_actor_ck', code: '23514', target: 'pending',
      bad: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale', withdrawn_by_actor_id = 'x'`), good: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`) },
    { name: 'withdraw_pair (a reason with no instant)', constraint: 'pariwar_disaster_windows_withdraw_pair_ck', code: '23514', target: 'pending',
      bad: upd(`withdraw_reason = 'withdrawn', withdrawn_by_actor_id = 'x'`), good: upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn', withdrawn_by_actor_id = 'x'`) },
    { name: 'end_pair (a reason with no instant)', constraint: 'pariwar_disaster_windows_end_pair_ck', code: '23514', target: 'active',
      bad: upd(`end_reason = 'expired'`), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
    { name: 'superseded_by (a successor named on a NON-superseded end)', constraint: 'pariwar_disaster_windows_superseded_by_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'expired', superseded_by_window_id = $2`), good: upd(`ended_at = expires_at, end_reason = 'superseded', superseded_by_window_id = $2`), extra: ['pending'] },
    { name: 'ended_early (a holder with NO note)', constraint: 'pariwar_disaster_windows_ended_early_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x'`),
      good: upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`) },
    { name: 'end_actor (a NOTE on an expiry)', constraint: 'pariwar_disaster_windows_end_actor_ck', code: '23514', target: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'expired', end_note = ${NOTE}`), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
    { name: 'ended_was_active', constraint: 'pariwar_disaster_windows_ended_was_active_ck', code: '23514', target: 'pending', goodTarget: 'active',
      bad: upd(`ended_at = expires_at, end_reason = 'expired'`), good: upd(`ended_at = expires_at, end_reason = 'expired'`) },
  ];

  it('every lifecycle CHECK / FK of 0239 refuses its violation by name, and passes its control', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: active } = await declare(tx, PARIWAR_A);
    const pending = await propose(tx, PARIWAR_A, { cap: 3 });
    await client.query('RESET ROLE'); // the superuser — the legs probe the DB, not the app role's grants
    const idOf = (t: 'active' | 'pending') => (t === 'active' ? active.windowId : pending.windowId);
    for (const leg of LEGS) {
      const otherOf = (t: 'active' | 'pending') => idOf(t === 'active' ? 'pending' : 'active');
      const badErr = await tryInSavepoint(client, leg.bad, leg.bad.includes('$2') ? [idOf(leg.target), otherOf(leg.target)] : [idOf(leg.target)]);
      expect(badErr?.code, leg.name).toBe(leg.code);
      expect(badErr?.constraint, leg.name).toBe(leg.constraint);
      const goodTarget = leg.goodTarget ?? leg.target;
      const goodParams = leg.extra ? [idOf(goodTarget), idOf(leg.extra[0] === 'pending' ? 'pending' : 'active')] : [idOf(goodTarget)];
      expect(await tryInSavepoint(client, leg.good, goodParams), `${leg.name} (control)`).toBeNull();
    }
  });

  it('a superseded_by link cannot cross Pariwars (composite FK 23503) — a window of ANOTHER Pariwar is refused', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: a } = await declare(tx, PARIWAR_A);
    await enterAppScope(client, PARIWAR_B);
    const b = await propose(tx, PARIWAR_B, { cap: 3 });
    await client.query('RESET ROLE');
    const e = await tryInSavepoint(client, upd(`ended_at = expires_at, end_reason = 'superseded', superseded_by_window_id = $2`), [a.windowId, b.windowId]);
    expect(e?.code).toBe('23503');
    expect(e?.constraint).toBe('pariwar_disaster_windows_superseded_by_fk');
  });

  it('activated_at cannot precede proposed_at (23514) — checked with BOTH signatures present, so the guard is not what answers', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT signed');
    await client.query(
      `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role) VALUES ($1, $2, $3, 'Bob Admin', 'confirmer')`,
      [w.windowId, PARIWAR_A, BOB],
    );
    const bad = await tryInSavepoint(client, upd(`activated_at = proposed_at - interval '1 day'`), [w.windowId]);
    const good = await tryInSavepoint(client, upd('activated_at = clock_timestamp()'), [w.windowId]);
    await client.query('ROLLBACK TO SAVEPOINT signed');
    expect(bad?.code).toBe('23514');
    expect(bad?.constraint).toBe('pariwar_disaster_windows_activated_after_proposed_ck');
    expect(good).toBeNull();
  });

  it('a signature\'s role is one of proposer / confirmer (23514 on the role CHECK); the control row passes', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    const ins = `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role) VALUES ($1, $2, $3, 'Bob Admin', $4)`;
    const bad = await tryInSavepoint(client, ins, [w.windowId, PARIWAR_A, BOB, 'observer']);
    expect(bad?.code).toBe('23514');
    expect(bad?.constraint).toBe('pariwar_disaster_window_signatures_role_ck');
    expect(await tryInSavepoint(client, ins, [w.windowId, PARIWAR_A, BOB, 'confirmer']), 'control').toBeNull();
  });

  it('the APP role can never UN-END or UN-WITHDRAW a window (23000) — ⛔ clearing `ended_at` + `end_reason` together, which the pair CHECK alone allows; the owner can', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: ended } = await declare(tx, PARIWAR_A);
    await seedConfirmedEnd(client, PARIWAR_A, ended.windowId); // 0240 — an app-role early end needs a confirmed end proposal
    await client.query(`UPDATE pariwar_disaster_windows SET ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE} WHERE window_id = $1`, [ended.windowId]);
    const withdrawn = await propose(tx, PARIWAR_A);
    await client.query(`UPDATE pariwar_disaster_windows SET withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale' WHERE window_id = $1`, [withdrawn.windowId]);
    const unEnd = await tryInSavepoint(client, upd('ended_at = NULL, end_reason = NULL, ended_by_actor_id = NULL, end_note = NULL'), [ended.windowId]);
    expect(unEnd?.code).toBe('23000');
    expect(unEnd?.message).toMatch(/never un-ended or un-withdrawn/);
    const unWithdraw = await tryInSavepoint(client, upd('withdrawn_at = NULL, withdraw_reason = NULL'), [withdrawn.windowId]);
    expect(unWithdraw?.code).toBe('23000');
    // Controls: MOVING ended_at (the supersede rewrite) is still allowed to the app role; the OWNER may clear it.
    expect(await tryInSavepoint(client, upd(`ended_at = ended_at + interval '1 second'`), [ended.windowId]), 'app role moves it').toBeNull();
    await client.query('RESET ROLE');
    expect(await tryInSavepoint(client, upd('ended_at = NULL, end_reason = NULL, ended_by_actor_id = NULL, end_note = NULL'), [ended.windowId]), 'owner clears it').toBeNull();
  });

  it('the APP role can never move or clear `activated_at` once set (23000) — the owner can (time-travel fixtures); the lifecycle columns still update', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declare(tx, PARIWAR_A);
    for (const set of [`activated_at = NULL`, `activated_at = activated_at + interval '1 day'`, `activated_at = activated_at - interval '1 day'`]) {
      const e = await tryInSavepoint(client, upd(set), [w.windowId]);
      expect(e?.code, set).toBe('23000');
      expect(e?.message, set).toMatch(/pariwar_disaster_windows_activation_guard/);
    }
    // Controls: the SAME statement as the owner succeeds; the app role's own lifecycle write (an end) succeeds.
    await seedConfirmedEnd(client, PARIWAR_A, w.windowId);
    expect(await tryInSavepoint(client, upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`), [w.windowId])).toBeNull();
    await client.query('RESET ROLE');
    expect(await tryInSavepoint(client, upd(`activated_at = activated_at + interval '1 minute'`), [w.windowId]), 'owner control').toBeNull();
  });

  it('the INSERT-side CHECKs: duration, label, reason and expires-after-effective each refuse by name; the control row passes', async () => {
    const { client } = getTx();
    await client.query('RESET ROLE');
    const d = await liveDecisionId(getTx().tx, PARIWAR_B);
    const ins = `INSERT INTO pariwar_disaster_windows (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason, decision_id)
                 VALUES ($1, $2, now(), $3, $4::timestamptz, 2, $5, '${d}')`;
    const okLabel = 'Flood, test';
    const okReason = 'Many members died in the flood.';
    const okExpiry = new Date(Date.now() + 30 * DAY).toISOString();
    const cases: [string, unknown[], string][] = [
      ['duration 13', [PARIWAR_B, okLabel, 13, okExpiry, okReason], 'pariwar_disaster_windows_duration_ck'],
      ['duration 0', [PARIWAR_B, okLabel, 0, okExpiry, okReason], 'pariwar_disaster_windows_duration_ck'],
      ['label too short', [PARIWAR_B, 'ab', 3, okExpiry, okReason], 'pariwar_disaster_windows_label_ck'],
      ['label not trimmed', [PARIWAR_B, ' Flood ', 3, okExpiry, okReason], 'pariwar_disaster_windows_label_ck'],
      ['reason too short', [PARIWAR_B, okLabel, 3, okExpiry, 'too short'], 'pariwar_disaster_windows_reason_ck'],
      ['reason not trimmed', [PARIWAR_B, okLabel, 3, okExpiry, ' Many members died in the flood. '], 'pariwar_disaster_windows_reason_ck'],
      ['expires before effective_from', [PARIWAR_B, okLabel, 3, new Date(Date.now() - DAY).toISOString(), okReason], 'pariwar_disaster_windows_expires_after_effective_ck'],
    ];
    for (const [name, params, constraint] of cases) {
      const e = await tryInSavepoint(client, ins, params);
      expect(e?.code, name).toBe('23514');
      expect(e?.constraint, name).toBe(constraint);
    }
    expect(await tryInSavepoint(client, ins, [PARIWAR_B, okLabel, 3, okExpiry, okReason]), 'control').toBeNull();
  });

  it('the activation guard: a window is born pending, and activated_at needs BOTH signatures (23000)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    await client.query('RESET ROLE'); // the guard binds the superuser too — it is a trigger, ⛔ a privilege
    const dB = await liveDecisionId(tx, PARIWAR_B);
    const insActive = `INSERT INTO pariwar_disaster_windows (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason, decision_id, activated_at)
                       VALUES ($1, 'Flood, test', now(), 3, now() + interval '30 days', 2, 'Many members died in the flood.', '${dB}', $2)`;
    const born = await tryInSavepoint(client, insActive, [PARIWAR_B, new Date().toISOString()]);
    expect(born?.code).toBe('23000');
    expect(born?.message).toMatch(/pariwar_disaster_windows_activation_guard/);
    expect(await tryInSavepoint(client, insActive.replace(', activated_at', '').replace(', $2)', ')'), [PARIWAR_B])).toBeNull(); // control: pending is fine
    // Only the proposer signed ⇒ refused; the confirmer's row present ⇒ allowed.
    const e = await tryInSavepoint(client, upd('activated_at = clock_timestamp()'), [w.windowId]);
    expect(e?.code).toBe('23000');
    expect(e?.message).toMatch(/pariwar_disaster_windows_activation_guard/);
    await client.query('SAVEPOINT signed');
    await client.query(
      `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role) VALUES ($1, $2, $3, 'Bob Admin', 'confirmer')`,
      [w.windowId, PARIWAR_A, BOB],
    );
    expect(await tryInSavepoint(client, upd('activated_at = clock_timestamp()'), [w.windowId])).toBeNull();
    await client.query('ROLLBACK TO SAVEPOINT signed');
  });

  it('the app role cannot rewrite a window\'s signed terms (42501, column-level UPDATE); the lifecycle columns still update', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: active } = await declare(tx, PARIWAR_A);
    const pending = await propose(tx, PARIWAR_A, { cap: 3 });
    for (const set of [
      'monthly_claim_cap = 500',
      `reason = 'rewritten after the signers approved'`,
      `disaster_label = 'Rewritten'`,
      `effective_from = effective_from + interval '1 day'`,
      `expires_at = expires_at + interval '30 days'`,
      'expected_duration_months = 12',
      'proposed_at = proposed_at',
      'pariwar_id = pariwar_id',
    ]) {
      const e = await tryInSavepoint(client, upd(set), [active.windowId]);
      expect(e?.code, set).toBe('42501');
    }
    // 0240 — `decision_id` is a signed term too (⛔ in the column grant).
    expect((await tryInSavepoint(client, upd('decision_id = decision_id'), [active.windowId]))?.code, 'decision_id').toBe('42501');
    // Controls: the lifecycle columns the confirm / end / withdraw paths write.
    await seedConfirmedEnd(client, PARIWAR_A, active.windowId);
    expect(await tryInSavepoint(client, upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`), [pending.windowId])).toBeNull();
    expect(await tryInSavepoint(client, upd(`ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = 'x', end_note = ${NOTE}`), [active.windowId])).toBeNull();
  });

  it('cycle_freeze_commits: a negative budget is refused (23514), and a commit cannot name ANOTHER Pariwar\'s window (23503, composite FK)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window } = await declare(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    const ins = `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids, disaster_window_id, disaster_budget_before, held_claim_ids)
                 VALUES ($1, $2, $3, 'Bob Admin', '{}', $4, $5, '{}')`;
    const neg = await tryInSavepoint(client, ins, [randomUUID(), PARIWAR_A, BOB, window.windowId, -1]);
    expect(neg?.code).toBe('23514');
    expect(neg?.constraint).toBe('cycle_freeze_commits_disaster_budget_nonneg_ck');
    const cross = await tryInSavepoint(client, ins, [randomUUID(), PARIWAR_B, BOB, window.windowId, 1]);
    expect(cross?.code).toBe('23503');
    expect(cross?.constraint).toBe('cycle_freeze_commits_disaster_window_fk');
    expect(await tryInSavepoint(client, ins, [randomUUID(), PARIWAR_A, BOB, window.windowId, 0]), 'control').toBeNull();
  });

  it('RLS — fail-closed (no scope ⇒ nothing visible, nothing writable), cross-tenant WITH CHECK, and the signatures table', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const w = await propose(tx, PARIWAR_A);
    const dA = await liveDecisionId(tx, PARIWAR_A);
    await enterAppScope(client, PARIWAR_B);
    const dB = await liveDecisionId(tx, PARIWAR_B);
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_A);
    const count = async (table: string) => Number((await client.query<{ n: string }>(`SELECT count(*) AS n FROM ${table}`)).rows[0]!.n);
    // Control: the owning Pariwar sees its rows.
    expect(await count('pariwar_disaster_windows')).toBe(1);
    expect(await count('pariwar_disaster_window_signatures')).toBe(1);
    // Another Pariwar's scope sees NONE of them, on either table.
    await enterAppScope(client, PARIWAR_B);
    expect(await count('pariwar_disaster_windows')).toBe(0);
    expect(await count('pariwar_disaster_window_signatures')).toBe(0);
    // No scope at all ⇒ fail-closed: zero rows, and an INSERT is refused by the policy. ⭐ The setting is CLEARED first: `SET LOCAL
    // app.pariwar_id` (PARIWAR_B, just above) survives `RESET ROLE` / `SET LOCAL ROLE` in the same transaction, and without this the
    // zero rows below are the CROSS-TENANT policy answering — the leg would pass a policy that fell back to the row's own pariwar_id.
    await client.query('RESET ROLE');
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    await enterAppRoleNoScope(client);
    expect((await client.query<{ s: string }>("SELECT current_setting('app.pariwar_id', true) AS s")).rows[0]!.s).toBe('');
    expect(await count('pariwar_disaster_windows')).toBe(0);
    expect(await count('pariwar_disaster_window_signatures')).toBe(0);
    const insWindow = `INSERT INTO pariwar_disaster_windows (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason, decision_id)
                       VALUES ($1, 'Flood, test', now(), 3, now() + interval '30 days', 2, 'Many members died in the flood.', $2)`;
    expect((await tryInSavepoint(client, insWindow, [PARIWAR_A, dA]))?.code).toBe('42501');
    // WITH CHECK: scope A cannot INSERT a window (or a signature) naming Pariwar B; naming itself passes (control).
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_B);
    expect((await tryInSavepoint(client, insWindow, [PARIWAR_A, dA]))?.code).toBe('42501');
    expect(await tryInSavepoint(client, insWindow, [PARIWAR_B, dB]), 'control').toBeNull();
    const insSig = `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role) VALUES ($1, $2, $3, 'X', 'confirmer')`;
    expect((await tryInSavepoint(client, insSig, [w.windowId, PARIWAR_A, BOB]))?.code).toBe('42501'); // scope B writing A's signature
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_A);
    expect(await tryInSavepoint(client, insSig, [w.windowId, PARIWAR_A, BOB]), 'control').toBeNull();
  });
});
