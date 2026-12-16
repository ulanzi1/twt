// The Trustee Panel's recorded decision — live-DB (Story 14.1a; AC1 (a), AC2, AC11; DL1 A, DL2 "D-two", N2).
//
// Per-test BEGIN/ROLLBACK (`setupLiveDb`). The DOMAIN legs assert the error CLASS (each refusal is a pre-check the handler runs
// before the audit wrapper); the DB legs are raw SQL — every CHECK / UNIQUE by NAME with a CONTROL of the same shape, the guard
// trigger as the role it binds (`twt_app`), RLS fail-closed with the scope setting CLEARED. Every SQLSTATE is asserted BEFORE the
// savepoint rollback ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).

import { sql } from 'drizzle-orm';
import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import type { Db } from '../../../src/db.js';
import {
  DisasterDecisionDuplicateRefError,
  DisasterDecisionInvalidError,
  DisasterDecisionNotPendingError,
  DisasterDecisionNotRevocableError,
  DisasterDecisionNotTrusteeError,
  DisasterDecisionSelfConfirmError,
  DisasterDecisionStaleError,
  DisasterWindowDecisionNotLiveError,
  DisasterWindowSignerDisplayMissingError,
  assertDecisionRecordable,
  confirmDisasterDecision,
  decisionMaxValidUntilSql,
  disasterDecisionStatusAt,
  expiresAtSql,
  listDisasterDecisions,
  listLiveDisasterDecisions,
  readClockNow,
  recordDisasterDecision,
  revokeDisasterDecision,
  withdrawDisasterDecision,
} from '../../../src/disaster-window/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import {
  ALICE,
  TRUSTEE_1,
  TRUSTEE_2,
  TRUSTEE_3,
  declareWindow,
  displayOf,
  proposeOnDecision,
  recordLiveDecision,
  seedDisasterActors,
  seedGrant,
} from './_fixtures.js';

const DAY = 24 * 60 * 60 * 1000;
const SUPER = '0e000000-0000-4000-8000-0000000000e1';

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

async function record(tx: Db, pariwarId: PariwarId, actor: string, over: Partial<Parameters<typeof recordDisasterDecision>[1]> = {}) {
  const now = await readClockNow(tx);
  return recordDisasterDecision(tx, {
    pariwarId,
    actorId: actor,
    actorDisplay: displayOf(actor),
    decisionRef: `Minute ${Math.random().toString(36).slice(2, 8)}`,
    maxMonthlyClaimCap: 10,
    validFrom: new Date(now.getTime() - 60_000),
    validUntil: new Date(now.getTime() + 200 * DAY),
    summary: 'The Panel decided to pace collections after the flood.',
    ...over,
  });
}
const confirmBy = (tx: Db, pariwarId: PariwarId, decisionId: string, actor: string) =>
  confirmDisasterDecision(tx, { pariwarId, decisionId, actorId: actor, actorDisplay: displayOf(actor) });

describe.skipIf(!hasDatabase)('recorded Panel decisions — the domain (live DB)', () => {
  setupLiveDb();

  it('DL2 D-two — one trustee records (PENDING, ⛔ live), ANOTHER confirms (LIVE); a window cannot rest on the pending one', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const d = await record(tx, PARIWAR_A, TRUSTEE_1);
    const now = await readClockNow(tx);
    expect(disasterDecisionStatusAt(d, now)).toBe('pending');
    expect((await listLiveDisasterDecisions(tx, PARIWAR_A, now)).map((x) => x.decisionId)).toEqual([]);
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId })).rejects.toBeInstanceOf(DisasterWindowDecisionNotLiveError);
    const c = await confirmBy(tx, PARIWAR_A, d.decisionId, TRUSTEE_2);
    expect(c.confirmedByActorId).toBe(TRUSTEE_2);
    expect(c.confirmedByDisplay).toBe('Trustee Two');
    expect(disasterDecisionStatusAt(c, await readClockNow(tx))).toBe('live');
    expect((await listLiveDisasterDecisions(tx, PARIWAR_A, await readClockNow(tx))).map((x) => x.decisionId)).toEqual([d.decisionId]);
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId })).resolves.toBeDefined();
  });

  it('a third trustee may confirm what either of two others recorded', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const d1 = await record(tx, PARIWAR_A, TRUSTEE_1);
    const d2 = await record(tx, PARIWAR_A, TRUSTEE_2);
    expect((await confirmBy(tx, PARIWAR_A, d1.decisionId, TRUSTEE_3)).confirmedByActorId).toBe(TRUSTEE_3);
    expect((await confirmBy(tx, PARIWAR_A, d2.decisionId, TRUSTEE_3)).confirmedByActorId).toBe(TRUSTEE_3);
  });

  it('the recorder cannot confirm their own decision — the domain refuses; the DB CHECK refuses it too (23514)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const d = await record(tx, PARIWAR_A, TRUSTEE_1);
    await expect(confirmBy(tx, PARIWAR_A, d.decisionId, TRUSTEE_1)).rejects.toBeInstanceOf(DisasterDecisionSelfConfirmError);
    const upd = `UPDATE pariwar_disaster_decisions SET confirmed_by_actor_id = $2, confirmed_by_display = 'X', confirmed_at = clock_timestamp() WHERE decision_id = $1`;
    const e = await tryInSavepoint(client, upd, [d.decisionId, TRUSTEE_1]);
    expect(e?.code).toBe('23514');
    expect(e?.constraint).toBe('pariwar_disaster_decisions_confirmer_differs_ck');
    expect(await tryInSavepoint(client, upd, [d.decisionId, TRUSTEE_2]), 'control').toBeNull();
  });

  it('a super_admin (global grant) and a pariwar_admin can neither record nor confirm a decision (DisasterDecisionNotTrusteeError)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    await seedGrant(tx, PARIWAR_A, SUPER, 'super_admin');
    for (const actor of [SUPER, ALICE]) {
      await expect(record(tx, PARIWAR_A, actor)).rejects.toBeInstanceOf(DisasterDecisionNotTrusteeError);
    }
    const d = await record(tx, PARIWAR_A, TRUSTEE_1);
    for (const actor of [SUPER, ALICE]) {
      await expect(confirmBy(tx, PARIWAR_A, d.decisionId, actor)).rejects.toBeInstanceOf(DisasterDecisionNotTrusteeError);
      await expect(
        withdrawDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: d.decisionId, actorId: actor, actorDisplay: 'X' }),
      ).rejects.toBeInstanceOf(DisasterDecisionNotTrusteeError);
    }
    const c = await confirmBy(tx, PARIWAR_A, d.decisionId, TRUSTEE_2);
    await expect(
      revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: c.decisionId, actorId: SUPER, actorDisplay: 'X', reason: 'The flood is over now.' }),
    ).rejects.toBeInstanceOf(DisasterDecisionNotTrusteeError);
    // A trustee grant at ANOTHER Pariwar does not reach this one (cross-Pariwar).
    await enterAppScope(client, PARIWAR_B);
    await seedGrant(tx, PARIWAR_B, '0d000000-0000-4000-8000-0000000000d9', 'trustee_panel');
    await enterAppScope(client, PARIWAR_A);
    await expect(record(tx, PARIWAR_A, '0d000000-0000-4000-8000-0000000000d9')).rejects.toBeInstanceOf(DisasterDecisionNotTrusteeError);
  });

  it('a pending decision older than 7 days cannot be confirmed; the next record closes it `proposal_stale`, naming nobody', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const d = await record(tx, PARIWAR_A, TRUSTEE_1);
    await client.query('RESET ROLE');
    await client.query(`UPDATE pariwar_disaster_decisions SET recorded_at = recorded_at - interval '8 days' WHERE decision_id = $1`, [d.decisionId]);
    await enterAppScope(client, PARIWAR_A);
    await expect(confirmBy(tx, PARIWAR_A, d.decisionId, TRUSTEE_2)).rejects.toBeInstanceOf(DisasterDecisionStaleError);
    await record(tx, PARIWAR_A, TRUSTEE_2);
    const [row] = (await client.query('SELECT withdraw_reason, withdrawn_by_actor_id, withdrawn_at FROM pariwar_disaster_decisions WHERE decision_id = $1', [d.decisionId])).rows;
    expect(row).toMatchObject({ withdraw_reason: 'proposal_stale', withdrawn_by_actor_id: null });
    expect(row.withdrawn_at).not.toBeNull();
  });

  it('withdraw: ANY trustee withdraws a PENDING decision; a confirmed one is not withdrawn (it is revoked)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const d = await record(tx, PARIWAR_A, TRUSTEE_1);
    const w = await withdrawDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: d.decisionId, actorId: TRUSTEE_3, actorDisplay: 'Trustee Three' });
    expect(w).toMatchObject({ withdrawReason: 'withdrawn', withdrawnByActorId: TRUSTEE_3, withdrawnByDisplay: 'Trustee Three' });
    await expect(confirmBy(tx, PARIWAR_A, d.decisionId, TRUSTEE_2)).rejects.toBeInstanceOf(DisasterDecisionNotPendingError);
    const live = await recordLiveDecision(tx, PARIWAR_A);
    await expect(
      withdrawDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: live.decisionId, actorId: TRUSTEE_3, actorDisplay: 'Trustee Three' }),
    ).rejects.toBeInstanceOf(DisasterDecisionNotPendingError);
  });

  it('revoke: ONE trustee revokes a CONFIRMED decision (⛔ live from then); a pending or already-revoked one is not revocable', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const pending = await record(tx, PARIWAR_A, TRUSTEE_1);
    const revoke = (decisionId: string) =>
      revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId, actorId: TRUSTEE_3, actorDisplay: 'Trustee Three', reason: 'The Panel lifted its decision.' });
    await expect(revoke(pending.decisionId)).rejects.toBeInstanceOf(DisasterDecisionNotRevocableError);
    const live = await recordLiveDecision(tx, PARIWAR_A);
    const r = await revoke(live.decisionId);
    expect(r).toMatchObject({ revokedByActorId: TRUSTEE_3, revokeReason: 'The Panel lifted its decision.' });
    expect(disasterDecisionStatusAt(r, await readClockNow(tx))).toBe('revoked');
    await expect(revoke(live.decisionId)).rejects.toBeInstanceOf(DisasterDecisionNotRevocableError);
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: live.decisionId })).rejects.toBeInstanceOf(DisasterWindowDecisionNotLiveError);
    await expect(
      revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: pending.decisionId, actorId: TRUSTEE_3, actorDisplay: 'T', reason: 'short' }),
    ).rejects.toBeInstanceOf(DisasterDecisionInvalidError);
  });

  it('a duplicate Panel reference at the Pariwar is refused BEFORE the INSERT (⛔ a raw 23505); another Pariwar may reuse it', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    await record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: 'Minute 2026/14' });
    await expect(record(tx, PARIWAR_A, TRUSTEE_2, { decisionRef: '  Minute 2026/14 ' })).rejects.toBeInstanceOf(DisasterDecisionDuplicateRefError);
    await enterAppScope(client, PARIWAR_B);
    await seedDisasterActors(tx, PARIWAR_B);
    await expect(record(tx, PARIWAR_B, TRUSTEE_1, { decisionRef: 'Minute 2026/14' })).resolves.toBeDefined();
  });

  it('the domain refuses out-of-range fields (code points, NUL, cap, period, summary, the display name) before any write', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const now = await readClockNow(tx);
    const em = String.fromCodePoint(0x1f600);
    for (const over of [
      { decisionRef: '   ' },
      { decisionRef: em.repeat(65) },
      { decisionRef: `a${String.fromCharCode(0)}b` },
      { maxMonthlyClaimCap: 0 },
      { maxMonthlyClaimCap: 501 },
      { maxMonthlyClaimCap: 2.5 },
      { validUntil: new Date(now.getTime() - 120_000) },
      { validFrom: new Date(now.getTime() + DAY), validUntil: new Date(now.getTime() + DAY) },
      { validUntil: new Date(now.getTime() + 500 * DAY) }, // beyond 30 days + 12 months
      { summary: 'too short' },
    ]) {
      await expect(record(tx, PARIWAR_A, TRUSTEE_1, over), JSON.stringify(over)).rejects.toBeInstanceOf(DisasterDecisionInvalidError);
    }
    await expect(record(tx, PARIWAR_A, TRUSTEE_1, { actorDisplay: null })).rejects.toThrow(/display name/);
    expect(await listDisasterDecisions(tx, PARIWAR_A)).toHaveLength(0);
    // Control: 64 emoji is 64 code points (128 UTF-16 units) — accepted by the validator AND the DB CHECK.
    await expect(record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: em.repeat(64) })).resolves.toBeDefined();
    // The pre-check is the same function the handler runs (a refused act writes ⛔ chain line).
    await expect(
      assertDecisionRecordable(tx, { pariwarId: PARIWAR_A, actorId: TRUSTEE_1, actorDisplay: 'T', decisionRef: 'x', maxMonthlyClaimCap: 0, validFrom: now, validUntil: new Date(now.getTime() + DAY), summary: 'long enough summary' }, now),
    ).rejects.toBeInstanceOf(DisasterDecisionInvalidError);
  });

  it('⭐ DL1 — the period bound on PINNED instants (31 Jan 2027 IST, before the leap February 2028): 30 days THEN 12 IST months, and a 12-month window at the full lead fits EXACTLY', async () => {
    const { tx } = getTx();
    const at = async (frag: ReturnType<typeof sql>): Promise<string> => {
      const v = (await tx.execute<{ e: Date | string }>(sql`SELECT ${frag} AS e`)).rows[0]!.e;
      return (v instanceof Date ? v : new Date(v)).toISOString();
    };
    const validFrom = new Date('2027-01-30T18:30:00Z'); // 31 Jan 2027 00:00 IST
    const max = await at(decisionMaxValidUntilSql(validFrom));
    // +720 h = 2 Mar 2027 00:00 IST; +12 IST months = 2 Mar 2028 00:00 IST (= 1 Mar 18:30Z). The OTHER order (months first: 31 Jan 2028,
    // then +30 days through the leap February) would give 1 Mar 2028 IST — one day SHORT, and a full-lead 12-month window would not fit.
    expect(max).toBe('2028-03-01T18:30:00.000Z');
    const windowStart = new Date(validFrom.getTime() + 30 * DAY);
    expect(await at(expiresAtSql(windowStart, 12))).toBe(max);
  });

  it('listDecisions is newest first and bounded; listLiveDecisions excludes pending, revoked and a decision already resting a window (DL10 B)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const used = await recordLiveDecision(tx, PARIWAR_A);
    await declareWindow(tx, PARIWAR_A, { decisionId: used.decisionId });
    const free = await recordLiveDecision(tx, PARIWAR_A);
    const revoked = await recordLiveDecision(tx, PARIWAR_A);
    await revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: revoked.decisionId, actorId: TRUSTEE_3, actorDisplay: 'T3', reason: 'Lifted by the Panel.' });
    const pending = await recordLiveDecision(tx, PARIWAR_A, { confirmer: null });
    const now = await readClockNow(tx);
    expect((await listLiveDisasterDecisions(tx, PARIWAR_A, now)).map((d) => d.decisionId)).toEqual([free.decisionId]);
    const all = (await listDisasterDecisions(tx, PARIWAR_A)).map((d) => d.decisionId);
    expect(all).toEqual([pending.decisionId, revoked.decisionId, free.decisionId, used.decisionId]);
    expect(await listDisasterDecisions(tx, PARIWAR_A, 2)).toHaveLength(2);
    expect(await listDisasterDecisions(tx, PARIWAR_A, 10_000)).toHaveLength(4); // clamped, ⛔ an error
  });
});

describe.skipIf(!hasDatabase)('recorded Panel decisions — the DB backstops (live DB)', () => {
  setupLiveDb();

  const INS = `INSERT INTO pariwar_disaster_decisions (pariwar_id, decision_ref, max_monthly_claim_cap, valid_from, valid_until, summary,
                 recorded_by_actor_id, recorded_by_display) VALUES ($1, $2, $3, $4::timestamptz, $5::timestamptz, $6, $7, $8)`;

  it('every INSERT-side CHECK refuses by NAME; the control row passes (as the owner)', async () => {
    const { client } = getTx();
    await client.query('RESET ROLE');
    const from = '2027-01-30T18:30:00Z';
    const ok = [PARIWAR_A, 'Minute 1', 10, from, '2027-06-01T00:00:00Z', 'The Panel decided to pace.', TRUSTEE_1, 'Trustee One'];
    const withAt = (i: number, v: unknown) => ok.map((x, j) => (j === i ? v : x));
    const cases: [string, unknown[], string][] = [
      ['ref empty', withAt(1, ''), 'pariwar_disaster_decisions_ref_ck'],
      ['ref untrimmed', withAt(1, ' Minute 1'), 'pariwar_disaster_decisions_ref_ck'],
      ['ref 65', withAt(1, 'x'.repeat(65)), 'pariwar_disaster_decisions_ref_ck'],
      ['cap 0', withAt(2, 0), 'pariwar_disaster_decisions_cap_ck'],
      ['cap 501', withAt(2, 501), 'pariwar_disaster_decisions_cap_ck'],
      ['until = from', withAt(4, from), 'pariwar_disaster_decisions_period_ck'],
      ['until one ms past the bound', withAt(4, '2028-03-01T18:30:00.001Z'), 'pariwar_disaster_decisions_period_ck'],
      ['summary short', withAt(5, 'too short'), 'pariwar_disaster_decisions_summary_ck'],
      ['summary untrimmed', withAt(5, ' The Panel decided to pace.'), 'pariwar_disaster_decisions_summary_ck'],
      ['display blank', withAt(7, '  '), 'pariwar_disaster_decisions_recorded_display_ck'],
    ];
    for (const [name, params, constraint] of cases) {
      const e = await tryInSavepoint(client, INS, params);
      expect(e?.code, name).toBe('23514');
      expect(e?.constraint, name).toBe(constraint);
    }
    expect(await tryInSavepoint(client, INS, ok), 'control').toBeNull();
    expect(await tryInSavepoint(client, INS, withAt(4, '2028-03-01T18:30:00Z')), 'control at the exact bound').toBeNull();
  });

  it('every lifecycle CHECK refuses by NAME; each control passes (as the owner)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const pending = await recordLiveDecision(tx, PARIWAR_A, { confirmer: null });
    const live = await recordLiveDecision(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    const upd = (set: string) => `UPDATE pariwar_disaster_decisions SET ${set} WHERE decision_id = $1`;
    const legs: [string, 'pending' | 'live', string, string, string][] = [
      ['confirmed group', 'pending', 'pariwar_disaster_decisions_confirmed_group_ck', `confirmed_at = clock_timestamp()`,
        `confirmed_at = clock_timestamp(), confirmed_by_actor_id = '${TRUSTEE_3}', confirmed_by_display = 'T3'`],
      ['confirmed after recorded', 'pending', 'pariwar_disaster_decisions_confirmed_after_recorded_ck',
        `confirmed_at = recorded_at - interval '1 second', confirmed_by_actor_id = '${TRUSTEE_3}', confirmed_by_display = 'T3'`,
        `confirmed_at = recorded_at, confirmed_by_actor_id = '${TRUSTEE_3}', confirmed_by_display = 'T3'`],
      ['withdraw reason', 'pending', 'pariwar_disaster_decisions_withdraw_reason_ck', `withdrawn_at = clock_timestamp(), withdraw_reason = 'bogus'`,
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['withdraw pair', 'pending', 'pariwar_disaster_decisions_withdraw_pair_ck', `withdrawn_at = clock_timestamp()`,
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['withdraw actor (a person names the person)', 'pending', 'pariwar_disaster_decisions_withdraw_actor_ck',
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn'`,
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn', withdrawn_by_actor_id = 'x', withdrawn_by_display = 'X'`],
      ['withdraw actor (the stale close names nobody)', 'pending', 'pariwar_disaster_decisions_withdraw_actor_ck',
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale', withdrawn_by_actor_id = 'x', withdrawn_by_display = 'X'`,
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['confirmed or withdrawn', 'live', 'pariwar_disaster_decisions_confirmed_or_withdrawn_ck',
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`,
        `revoked_at = clock_timestamp(), revoked_by_actor_id = 'x', revoked_by_display = 'X', revoke_reason = 'Lifted by the Panel.'`],
      ['revoked group', 'live', 'pariwar_disaster_decisions_revoked_group_ck', `revoked_at = clock_timestamp()`,
        `revoked_at = clock_timestamp(), revoked_by_actor_id = 'x', revoked_by_display = 'X', revoke_reason = 'Lifted by the Panel.'`],
      ['revoked was confirmed', 'pending', 'pariwar_disaster_decisions_revoked_was_confirmed_ck',
        `revoked_at = clock_timestamp(), revoked_by_actor_id = 'x', revoked_by_display = 'X', revoke_reason = 'Lifted by the Panel.'`,
        `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['revoke reason', 'live', 'pariwar_disaster_decisions_revoke_reason_ck',
        `revoked_at = clock_timestamp(), revoked_by_actor_id = 'x', revoked_by_display = 'X', revoke_reason = 'short'`,
        `revoked_at = clock_timestamp(), revoked_by_actor_id = 'x', revoked_by_display = 'X', revoke_reason = 'Lifted by the Panel.'`],
    ];
    for (const [name, target, constraint, bad, good] of legs) {
      const id = target === 'pending' ? pending.decisionId : live.decisionId;
      const e = await tryInSavepoint(client, upd(bad), [id]);
      expect(e?.code, name).toBe('23514');
      expect(e?.constraint, name).toBe(constraint);
      expect(await tryInSavepoint(client, upd(good), [id]), `${name} (control)`).toBeNull();
    }
    // UNIQUE (pariwar_id, decision_ref) — the DB backstop of the duplicate pre-check.
    const dup = await tryInSavepoint(client, INS, [PARIWAR_A, live.decisionRef, 10, new Date(), new Date(Date.now() + DAY), 'The Panel decided to pace.', TRUSTEE_1, 'T1']);
    expect(dup?.code).toBe('23505');
    expect(dup?.constraint).toBe('pariwar_disaster_decisions_ref_uq');
  });

  it('the decision instants stay inside the representable range (1970 … year 9999): a year-10000 or a pre-1970 instant is refused as invalid — ⛔ a response that cannot be written, ⛔ a raw Postgres range error', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const now = await readClockNow(tx);
    const far = new Date('+010000-01-01T00:00:00Z');
    const past = new Date('1969-12-31T23:59:59Z');
    // The DETAIL is asserted too: the period check ("at most 30 days and 12 months") raises the same FIELD for a far `valid_until`, so the
    // field alone cannot tell the new bound from the old check.
    for (const [name, over, field, detail] of [
      ['year 10000 valid_from', { validFrom: far, validUntil: new Date(far.getTime() + 30 * DAY) }, 'valid_from', '1970 and 9999'],
      ['pre-1970 valid_from', { validFrom: past, validUntil: new Date(now.getTime() + DAY) }, 'valid_from', '1970 and 9999'],
      ['year 10000 valid_until', { validUntil: far }, 'valid_until', '1970 and 9999'],
      ['an invalid instant', { validFrom: new Date(Number.NaN) }, 'valid_from', 'not a valid instant'],
    ] as const) {
      const e = await record(tx, PARIWAR_A, TRUSTEE_1, over).catch((x: unknown) => x);
      expect(e, name).toBeInstanceOf(DisasterDecisionInvalidError);
      expect((e as DisasterDecisionInvalidError).field, name).toBe(field);
      expect((e as DisasterDecisionInvalidError).detail, name).toContain(detail);
    }
    await expect(record(tx, PARIWAR_A, TRUSTEE_1), 'control').resolves.toBeDefined();
  });

  it('a withdrawn or stale-closed decision frees its Panel reference (the same minute is recorded again); a pending, live or revoked one keeps it', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const keeps = (ref: string) => expect(record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: ref })).rejects.toBeInstanceOf(DisasterDecisionDuplicateRefError);
    // A PENDING decision keeps its reference; a typo, WITHDRAWN, frees it.
    const typo = await record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: 'Minute 14' });
    await keeps('Minute 14');
    await withdrawDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: typo.decisionId, actorId: TRUSTEE_2, actorDisplay: displayOf(TRUSTEE_2) });
    const again = await record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: 'Minute 14' });
    expect(again.decisionId).not.toBe(typo.decisionId);
    // A LIVE decision keeps it — and so does a REVOKED one (it took effect).
    await confirmBy(tx, PARIWAR_A, again.decisionId, TRUSTEE_2);
    await keeps('Minute 14');
    await revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: again.decisionId, actorId: TRUSTEE_3, actorDisplay: 'T3', reason: 'Lifted by the Panel.' });
    await keeps('Minute 14');
    // The DATABASE says the same (the partial unique index, as `twt_app`, ⛔ only the domain pre-check): a REVOKED decision keeps its
    // reference (23505 on the index), a WITHDRAWN one frees it (the same INSERT passes — a control that the index is partial).
    const rawIns = (ref: string) =>
      tryInSavepoint(client, INS, [PARIWAR_A, ref, 10, new Date(), new Date(Date.now() + DAY), 'The Panel decided to pace.', TRUSTEE_1, 'T1']);
    const revokedRaw = await rawIns('Minute 14');
    expect(revokedRaw?.code, 'a revoked decision keeps its reference').toBe('23505');
    expect(revokedRaw?.constraint).toBe('pariwar_disaster_decisions_ref_uq');
    const gone = await record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: 'Minute 16' });
    await withdrawDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: gone.decisionId, actorId: TRUSTEE_2, actorDisplay: displayOf(TRUSTEE_2) });
    expect(await rawIns('Minute 16'), 'a withdrawn decision frees its reference').toBeNull();
    // STALE (8 days, never confirmed, not yet closed): the route's PRE-CHECK agrees with the act — the reference is free; the act then
    // closes the old one `proposal_stale` and records the new; the old one reads `stale`, ⛔ `withdrawn`.
    const old = await record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: 'Minute 15' });
    await keeps('Minute 15'); // fresh: still held (control)
    await client.query('RESET ROLE');
    await client.query(`UPDATE pariwar_disaster_decisions SET recorded_at = recorded_at - interval '8 days' WHERE decision_id = $1`, [old.decisionId]);
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    await expect(
      assertDecisionRecordable(
        tx,
        {
          pariwarId: PARIWAR_A,
          actorId: TRUSTEE_1,
          actorDisplay: displayOf(TRUSTEE_1),
          decisionRef: 'Minute 15',
          maxMonthlyClaimCap: 10,
          validFrom: new Date(now.getTime() - 60_000),
          validUntil: new Date(now.getTime() + 200 * DAY),
          summary: 'The Panel decided to pace collections after the flood.',
        },
        now,
      ),
    ).resolves.toBeUndefined();
    const fresh = await record(tx, PARIWAR_A, TRUSTEE_1, { decisionRef: 'Minute 15' });
    expect(fresh.decisionId).not.toBe(old.decisionId);
    const closed = (await listDisasterDecisions(tx, PARIWAR_A)).find((x) => x.decisionId === old.decisionId)!;
    expect(closed.withdrawReason).toBe('proposal_stale');
    expect(closed.withdrawnByActorId).toBeNull();
    expect(disasterDecisionStatusAt(closed, await readClockNow(tx))).toBe('stale');
  });

  it('checklist family 8 — the display-name snapshot FAILS CLOSED on every act: record, confirm, withdraw, revoke (the domain error, ⛔ a raw 23514)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const missing = DisasterWindowSignerDisplayMissingError;
    const pending = await record(tx, PARIWAR_A, TRUSTEE_1);
    for (const blank of [null, '   ']) {
      await expect(confirmDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: pending.decisionId, actorId: TRUSTEE_2, actorDisplay: blank })).rejects.toBeInstanceOf(missing);
      await expect(withdrawDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: pending.decisionId, actorId: TRUSTEE_2, actorDisplay: blank })).rejects.toBeInstanceOf(missing);
    }
    const live = await confirmBy(tx, PARIWAR_A, pending.decisionId, TRUSTEE_2); // the pending one was untouched by the refusals (control)
    for (const blank of [null, '   ']) {
      await expect(
        revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: live.decisionId, actorId: TRUSTEE_3, actorDisplay: blank, reason: 'Lifted by the Panel.' }),
      ).rejects.toBeInstanceOf(missing);
    }
    await expect(record(tx, PARIWAR_A, TRUSTEE_1, { actorDisplay: null })).rejects.toBeInstanceOf(missing);
    // Controls: the same acts with a name succeed.
    await expect(
      revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: live.decisionId, actorId: TRUSTEE_3, actorDisplay: 'T3', reason: 'Lifted by the Panel.' }),
    ).resolves.toBeDefined();
  });

  it('the guard (twt_app): a decision is born pending; every actor holds `trustee_panel` at THIS Pariwar; confirmed / withdrawn / revoked are set once — the owner is exempt', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedDisasterActors(tx, PARIWAR_A);
    const now = new Date();
    const params = (actor: string) => [PARIWAR_A, `Minute ${Math.random()}`, 10, now, new Date(now.getTime() + DAY), 'The Panel decided to pace.', actor, 'Someone'];
    // Born pending.
    const born = await tryInSavepoint(client, INS.replace('recorded_by_display)', 'recorded_by_display, confirmed_by_actor_id, confirmed_by_display, confirmed_at)').replace('$8)', `$8, '${TRUSTEE_2}', 'T2', clock_timestamp())`), params(TRUSTEE_1));
    expect(born?.code).toBe('23000');
    expect(born?.message).toMatch(/born pending/);
    // The recorder's grant.
    const notTrustee = await tryInSavepoint(client, INS, params(ALICE));
    expect(notTrustee?.code).toBe('23000');
    expect(notTrustee?.message).toMatch(/pariwar_disaster_decisions_guard: the recorder holds no trustee_panel grant/);
    expect(await tryInSavepoint(client, INS, params(TRUSTEE_1)), 'control').toBeNull();
    // The confirmer's / withdrawer's / revoker's grant.
    const pending = await recordLiveDecision(tx, PARIWAR_A, { confirmer: null });
    const confirmAs = (actor: string) => `UPDATE pariwar_disaster_decisions SET confirmed_by_actor_id = '${actor}', confirmed_by_display = 'X', confirmed_at = clock_timestamp() WHERE decision_id = $1`;
    expect((await tryInSavepoint(client, confirmAs(ALICE), [pending.decisionId]))?.message).toMatch(/only a trustee_panel account/);
    expect((await tryInSavepoint(client, `UPDATE pariwar_disaster_decisions SET withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn', withdrawn_by_actor_id = '${ALICE}', withdrawn_by_display = 'X' WHERE decision_id = $1`, [pending.decisionId]))?.code).toBe('23000');
    expect(await tryInSavepoint(client, confirmAs(TRUSTEE_3), [pending.decisionId]), 'control').toBeNull();
    // Set once.
    const live = await recordLiveDecision(tx, PARIWAR_A);
    for (const set of [`confirmed_at = confirmed_at + interval '1 second'`, `confirmed_by_actor_id = '${TRUSTEE_3}'`]) {
      const e = await tryInSavepoint(client, `UPDATE pariwar_disaster_decisions SET ${set} WHERE decision_id = $1`, [live.decisionId]);
      expect(e?.code, set).toBe('23000');
      expect(e?.message, set).toMatch(/set once/);
    }
    // The REVOKER's grant — the third clause of the same guard (a non-trustee revoke, as `twt_app`; the domain refuses it first, so only raw SQL reaches it).
    const revokeAs = (actor: string) =>
      `UPDATE pariwar_disaster_decisions SET revoked_at = clock_timestamp(), revoked_by_actor_id = '${actor}', revoked_by_display = 'X', revoke_reason = 'Lifted by the Panel.' WHERE decision_id = $1`;
    const badRevoke = await tryInSavepoint(client, revokeAs(ALICE), [live.decisionId]);
    expect(badRevoke?.code).toBe('23000');
    expect(badRevoke?.message).toMatch(/only a trustee_panel account/);
    expect(await tryInSavepoint(client, revokeAs(TRUSTEE_3), [live.decisionId]), 'control').toBeNull();
    await revokeDisasterDecision(tx, { pariwarId: PARIWAR_A, decisionId: live.decisionId, actorId: TRUSTEE_3, actorDisplay: 'T3', reason: 'Lifted by the Panel.' });
    const unrevoke = await tryInSavepoint(client, `UPDATE pariwar_disaster_decisions SET revoked_at = NULL, revoked_by_actor_id = NULL, revoked_by_display = NULL, revoke_reason = NULL WHERE decision_id = $1`, [live.decisionId]);
    expect(unrevoke?.code).toBe('23000');
    // The owner is exempt (fixtures, a migration's repairs).
    await client.query('RESET ROLE');
    expect(await tryInSavepoint(client, `UPDATE pariwar_disaster_decisions SET revoked_at = NULL, revoked_by_actor_id = NULL, revoked_by_display = NULL, revoke_reason = NULL WHERE decision_id = $1`, [live.decisionId]), 'owner').toBeNull();
  });

  it('grants: twt_app SELECT / INSERT + a COLUMN-level UPDATE of the lifecycle columns only, ⛔ DELETE; twt_service SELECT; RLS enabled + forced on both new tables', async () => {
    const { client } = getTx();
    const cols = async (table: string) =>
      (
        await client.query<{ attname: string }>(
          `SELECT a.attname FROM pg_attribute a WHERE a.attrelid = $1::regclass AND a.attnum > 0 AND NOT a.attisdropped
              AND has_column_privilege('twt_app', $1, a.attname, 'UPDATE') ORDER BY a.attname`,
          [table],
        )
      ).rows.map((r) => r.attname);
    expect(await cols('pariwar_disaster_decisions')).toEqual([
      'confirmed_at', 'confirmed_by_actor_id', 'confirmed_by_display', 'revoke_reason', 'revoked_at', 'revoked_by_actor_id',
      'revoked_by_display', 'withdraw_reason', 'withdrawn_at', 'withdrawn_by_actor_id', 'withdrawn_by_display',
    ]);
    expect(await cols('pariwar_disaster_window_end_proposals')).toEqual([
      'confirmed_at', 'confirmed_by_actor_id', 'confirmed_by_display', 'withdraw_reason', 'withdrawn_at', 'withdrawn_by_actor_id',
      'withdrawn_by_display',
    ]);
    const { rows } = await client.query<Record<string, boolean>>(`SELECT
      has_table_privilege('twt_app', 'pariwar_disaster_decisions', 'INSERT') AS d_ins,
      has_table_privilege('twt_app', 'pariwar_disaster_decisions', 'DELETE') AS d_del,
      has_table_privilege('twt_app', 'pariwar_disaster_window_end_proposals', 'INSERT') AS p_ins,
      has_table_privilege('twt_app', 'pariwar_disaster_window_end_proposals', 'DELETE') AS p_del,
      has_table_privilege('twt_service', 'pariwar_disaster_decisions', 'SELECT') AS svc_d,
      has_table_privilege('twt_service', 'pariwar_disaster_window_end_proposals', 'SELECT') AS svc_p,
      has_table_privilege('twt_service', 'pariwar_disaster_decisions', 'INSERT') AS svc_d_ins`);
    expect(rows[0]).toEqual({ d_ins: true, d_del: false, p_ins: true, p_del: false, svc_d: true, svc_p: true, svc_d_ins: false });
    const rls = await client.query<{ ok: boolean }>(
      `SELECT bool_and(relrowsecurity AND relforcerowsecurity) AS ok FROM pg_class
        WHERE relname IN ('pariwar_disaster_decisions', 'pariwar_disaster_window_end_proposals')`,
    );
    expect(rls.rows[0]!.ok).toBe(true);
  });

  it('the app role cannot rewrite a decision\'s terms (42501) — append-only', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A);
    for (const set of ['max_monthly_claim_cap = 500', `valid_until = valid_until + interval '1 day'`, `summary = 'Rewritten after the vote.'`, `decision_ref = 'X'`, `recorded_by_actor_id = 'x'`]) {
      expect((await tryInSavepoint(client, `UPDATE pariwar_disaster_decisions SET ${set} WHERE decision_id = $1`, [d.decisionId]))?.code, set).toBe('42501');
    }
    expect((await tryInSavepoint(client, 'DELETE FROM pariwar_disaster_decisions WHERE decision_id = $1', [d.decisionId]))?.code).toBe('42501');
  });

  it('RLS — fail-closed with the scope CLEARED, and cross-tenant WITH CHECK, on the decisions table', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await recordLiveDecision(tx, PARIWAR_A);
    const count = async () => Number((await client.query<{ n: string }>('SELECT count(*) AS n FROM pariwar_disaster_decisions')).rows[0]!.n);
    expect(await count()).toBeGreaterThanOrEqual(1); // control
    await enterAppScope(client, PARIWAR_B);
    expect(await count()).toBe(0);
    await client.query('RESET ROLE');
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    await enterAppRoleNoScope(client);
    expect((await client.query<{ s: string }>("SELECT current_setting('app.pariwar_id', true) AS s")).rows[0]!.s).toBe('');
    expect(await count()).toBe(0);
    // An INSERT with no scope is refused. ⚠ The BEFORE guard answers FIRST (23000): RLS hides every `role_grants` row too, so no
    // recorder holds a trustee grant — fail-closed either way (RLS `WITH CHECK` runs after BEFORE ROW triggers).
    const ins = (p: string) => tryInSavepoint(client, INS, [p, `Minute ${Math.random()}`, 10, new Date(), new Date(Date.now() + DAY), 'The Panel decided to pace.', TRUSTEE_1, 'T1']);
    const noScope = await ins(PARIWAR_A);
    expect(noScope?.code).toBe('23000');
    expect(noScope?.message).toMatch(/holds no trustee_panel grant/);
    // Cross-tenant: scope B cannot write a decision naming A (refused), nor UPDATE A's decision (the write policy's USING — 0 rows).
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_B);
    expect((await ins(PARIWAR_A))?.code).toBe('23000');
    const upd = await client.query(
      `UPDATE pariwar_disaster_decisions SET revoked_at = clock_timestamp(), revoked_by_actor_id = 'x', revoked_by_display = 'X', revoke_reason = 'Lifted by the Panel.' WHERE pariwar_id = $1`,
      [PARIWAR_A],
    );
    expect(upd.rowCount).toBe(0);
    // Control: under A's own scope the same INSERT by a trustee of A passes.
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_A);
    expect(await ins(PARIWAR_A), 'control').toBeNull();
  });
});
