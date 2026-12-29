// Two trustees decide the contribution amount — Story 7.21 (AC 1 to 12, 15; `2026-12-27-673`, `2026-12-29-707`, migration 0269).
//
// Every act runs as `twt_app`, the way a request does. Each leg has a FRESH Pariwar inside the per-test BEGIN / ROLLBACK. Races need real
// commits: `fixed-amount-proposals-concurrency.spec.ts`.
//
// ⚠ A refusal must say WHICH one. Several share a class of error, and a wrong seed looks the same: so every direct-SQL leg checks the
// trigger's own message, and every "refused" leg has a control that passes.

import { randomUUID } from 'node:crypto';

import { asc, eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { commitCycleFreeze } from '../../../src/claim/index.js';
import type { Db } from '../../../src/db.js';
import {
  type CycleFreezeCommitId,
  type FixedAmountProposalId,
  type PariwarId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
} from '../../../src/ids/index.js';
import * as pool from '../../../src/pool/index.js';
import { poolFixedAmountEmergencyAttestations } from '../../../src/schema/pool_fixed_amount_emergency_attestations.js';
import { type FixedAmountProposalKind, poolFixedAmountProposals } from '../../../src/schema/pool_fixed_amount_proposals.js';
import { poolFixedAmountSchedule } from '../../../src/schema/pool_fixed_amount_schedule.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';
import { asTableOwner, enterAppScope, seedPassport, seedRoleGrant } from '../_helpers.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const inDays = (from: Date, n: number): Date => new Date(from.getTime() + n * DAY_MS);

const db = (): Db => getTx().tx;
const q = async <T extends object>(text: string, params: unknown[] = []): Promise<T[]> =>
  (await getTx().client.query<T & Record<string, unknown>>(text, params)).rows;
const owner = <T extends object>(text: string, params: unknown[] = []): Promise<T[]> => asTableOwner(getTx().client, () => q<T>(text, params));
const clock = async (): Promise<Date> => (await q<{ t: Date }>('SELECT clock_timestamp() AS t'))[0]!.t;

const grant = (pid: string, role: string): Promise<string> =>
  seedRoleGrant(db(), pid, { role, scopeDimension: role === 'super_admin' ? 'global' : 'pariwar', scopeValue: pid });
const removeGrant = (pid: PariwarId, userId: string) => owner('DELETE FROM role_grants WHERE user_id = $1 AND pariwar_id = $2', [userId, pid]);

interface World {
  readonly pid: PariwarId;
  readonly first: string;
  readonly second: string;
}
/** A fresh Pariwar with two trustees, in app scope. */
async function world(): Promise<World> {
  const pid = toPariwarId(randomUUID());
  const first = await grant(pid, 'trustee_panel');
  const second = await grant(pid, 'trustee_panel');
  await enterAppScope(getTx().client, pid);
  return { pid, first, second };
}

const newest = async (pid: PariwarId): Promise<number | null> =>
  (await q<{ v: number | null }>('SELECT max(version) AS v FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [pid]))[0]!.v;

interface EnterOpts {
  readonly amount?: number;
  readonly from?: Date | null;
  readonly by?: string;
  readonly version?: number | null;
  readonly reason?: string;
}
const enter = async (w: World, kind: FixedAmountProposalKind, o: EnterOpts = {}) =>
  pool.enterFixedAmountProposal(db(), {
    pariwarId: w.pid,
    kind,
    expectedVersion: o.version === undefined ? await newest(w.pid) : o.version,
    fixedAmount: o.amount ?? 310,
    requestedFrom: o.from ?? null,
    reason: o.reason ?? 'reserve adequacy',
    actorId: o.by ?? w.first,
    actorDisplay: 'Trustee One',
  });
const approve = (w: World, p: { proposalId: FixedAmountProposalId; kind: FixedAmountProposalKind }, by: string = w.second) =>
  pool.approveFixedAmountProposal(db(), { pariwarId: w.pid, proposalId: p.proposalId, actorId: by, actorDisplay: 'Trustee Two', emergency: p.kind === 'emergency' });
const withdraw = (w: World, p: { proposalId: FixedAmountProposalId }, by: string = w.first) =>
  pool.withdrawFixedAmountProposal(db(), { pariwarId: w.pid, proposalId: p.proposalId, actorId: by, actorDisplay: 'Trustee One' });
const decide = async (w: World, kind: FixedAmountProposalKind, o: EnterOpts = {}) => (await approve(w, await enter(w, kind, o))).schedule;

const rows = (pid: PariwarId) =>
  db().select().from(poolFixedAmountSchedule).where(eq(poolFixedAmountSchedule.pariwarId, pid)).orderBy(asc(poolFixedAmountSchedule.version));
const proposals = (pid: PariwarId) =>
  db().select().from(poolFixedAmountProposals).where(eq(poolFixedAmountProposals.pariwarId, pid)).orderBy(asc(poolFixedAmountProposals.enteredAt));
const inForce = async (pid: PariwarId, at?: Date) => (await pool.resolveEffectiveFixedAmountRow(db(), pid, at ?? (await clock())))?.fixedAmount ?? null;
const standing = async (w: World, reader: string) => pool.readFixedAmountStanding(db(), w.pid, reader, await clock());

/** Pretend a waiting change was entered `ms` earlier. As the owner: the app role cannot. */
const age = (p: { proposalId: string }, ms: number) =>
  owner(`UPDATE pool_fixed_amount_proposals SET entered_at = entered_at - ($2 || ' milliseconds')::interval WHERE proposal_id = $1`, [p.proposalId, String(ms)]);
/** The change planned for later starts now, by itself: no version is written. */
async function plannedOneStarts(pid: PariwarId): Promise<void> {
  await owner(
    `UPDATE pool_fixed_amount_schedule s SET effective_until = clock_timestamp() - interval '1 minute'
      WHERE pariwar_id = $1 AND effective_from <= clock_timestamp() AND effective_until > clock_timestamp()`,
    [pid],
  );
  await owner(`UPDATE pool_fixed_amount_schedule SET effective_from = clock_timestamp() - interval '1 minute' WHERE pariwar_id = $1 AND effective_from > clock_timestamp()`, [pid]);
}

/** Run one statement as `twt_app`; say what refused it. The transaction stays usable. */
async function refusal(text: string, params: unknown[] = []): Promise<{ code: string; message: string } | null> {
  await q('SAVEPOINT s');
  expect((await q<{ u: string }>('SELECT current_user AS u'))[0]!.u).toBe('twt_app');
  try {
    await q(text, params);
    await q('RELEASE SAVEPOINT s');
    return null;
  } catch (err) {
    await q('ROLLBACK TO SAVEPOINT s');
    const e = err as { code: string; message: string };
    return { code: e.code, message: e.message };
  }
}

const NOT_TRUSTEE = /pool_fixed_amount_proposals_guard: only a trustee_panel account at this Pariwar/;
const FIRST_LEFT = /pool_fixed_amount_proposals_guard: the person who entered this change is no longer a trustee/;
const NEVER_CHANGES = /pool_fixed_amount_proposals_guard: an approved or closed change never changes again/;
const DB_CLOCK = /pool_fixed_amount_proposals_guard: entered_at and approved_at are the database clock/;
const CLOSE_CLOCK = /pool_fixed_amount_proposals_guard: closed_at is the database clock/;
const NOT_EXPIRED = /pool_fixed_amount_proposals_guard: a change is expired only 168 hours after it was entered/;
const NOT_OVERTAKEN = /pool_fixed_amount_proposals_guard: a change is overtaken only when another amount is in force/;
const NEEDS_APPROVAL = /pool_fixed_amount_schedule_guard: an amount needs the approval of a second trustee/;
const NEVER_BEFORE = /pool_fixed_amount_schedule_guard: an amount never starts before its approval/;
const END_EARLIER = /pool_fixed_amount_schedule_guard: the end of an amount only moves earlier/;

const ENTER_SQL = `INSERT INTO pool_fixed_amount_proposals (pariwar_id, kind, fixed_amount, reason, entered_by_actor_id, entered_by_display, entered_at)
  VALUES ($1, 'first', 310, 'direct', $2, 'X', clock_timestamp())`;
const APPROVE_SQL = `UPDATE pool_fixed_amount_proposals SET approved_by_actor_id = $2, approved_by_display = 'X', approved_at = clock_timestamp() WHERE proposal_id = $1`;
const WITHDRAW_SQL = `UPDATE pool_fixed_amount_proposals SET closed_at = clock_timestamp(), close_reason = 'withdrawn', closed_by_actor_id = $2, closed_by_display = 'X'
  WHERE proposal_id = $1`;

describe.skipIf(!hasDatabase)('Story 7.21 — two trustees decide the contribution amount', { timeout: 60_000 }, () => {
  setupLiveDb();

  // ── AC 1, 2, 11 ──
  for (const kind of ['first', 'standard', 'emergency'] as const) {
    it(`⭐⭐ ${kind}: entering sets nothing; a second trustee's approval sets it, and the record names the two who acted`, async () => {
      const w = await world();
      if (kind !== 'first') await decide(w, 'first', { amount: 500 });
      const before = await rows(w.pid);
      const at = await clock();

      const p = await enter(w, kind, { amount: 700 });
      expect(await rows(w.pid)).toEqual(before);
      expect(await inForce(w.pid)).toBe(kind === 'first' ? null : 500);
      expect(await pool.resolveUpcomingFixedAmountChange(db(), w.pid, at)).toBeNull(); // what the member's card reads
      expect(p).toMatchObject({ kind, fixedAmount: 700, enteredByActorId: w.first, enteredByDisplay: 'Trustee One', approvedAt: null, closedAt: null });
      expect(p).toMatchObject(kind === 'first' ? { baseVersion: null, inForceVersion: null } : { baseVersion: 1, inForceVersion: 1 });

      const { proposal, schedule, attestation } = await approve(w, p);
      expect(proposal).toMatchObject({ approvedByActorId: w.second, approvedByDisplay: 'Trustee Two' });
      expect(schedule).toMatchObject({
        fixedAmount: 700,
        changeType: kind === 'emergency' ? 'emergency' : 'standard',
        proposalId: p.proposalId,
        createdByActor: w.first,
        effectiveUntil: null,
      });
      expect(await rows(w.pid)).toHaveLength(before.length + 1);
      if (kind === 'emergency') {
        expect(attestation).toMatchObject({
          scheduleVersion: schedule.version,
          fixedAmount: 700,
          documentedReason: 'reserve adequacy',
          attestedByActor: w.first,
          attestedDisplay: 'Trustee One',
          panel: [
            { actor_id: w.first, actor_display: 'Trustee One' },
            { actor_id: w.second, actor_display: 'Trustee Two' },
          ],
        });
        expect(await db().select().from(poolFixedAmountEmergencyAttestations).where(eq(poolFixedAmountEmergencyAttestations.pariwarId, w.pid))).toHaveLength(1);
      } else {
        expect(attestation).toBeNull();
      }
      const names = await pool.listFixedAmountApprovers(db(), w.pid, [p.proposalId]);
      expect(names.get(p.proposalId)).toEqual({ enteredBy: 'Trustee One', approvedBy: 'Trustee Two' });
    });
  }

  it('⭐ a drive approved while an emergency change waits opens at the OLD amount', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    await enter(w, 'emergency', { amount: 900 });
    const cid = await claimAt(getTx().client, w.pid, toMemberId(randomUUID()), 'state_trustee_approved');
    const out = await commitCycleFreeze(getTx().client, {
      pariwarId: w.pid, commitId: randomUUID() as unknown as CycleFreezeCommitId, actorId: w.second, actorDisplay: 'Trustee Two', actor: 'trustee',
    });
    const plan = await pool.planCycleSpawn(db(), { pariwarId: w.pid, cycleId: out.commit.commitId, frozenClaims: [{ claimCaseId: cid }] });
    expect(plan.children[0]!.fixedAmount).toBe(500);
  });

  // ── AC 2, 3 ──
  it('⭐⭐ only a trustee of THIS Pariwar enters, approves or withdraws: refused by the domain and by the database, each time', async () => {
    const w = await world();
    const elsewhere = toPariwarId(randomUUID());
    const outsiders: [string, string][] = [];
    await asTableOwner(getTx().client, async () => {
      outsiders.push(['a Pariwar Admin', await grant(w.pid, 'pariwar_admin')]);
      outsiders.push(['a Super Admin', await grant(w.pid, 'super_admin')]);
      outsiders.push(['a trustee of another Pariwar', await grant(elsewhere, 'trustee_panel')]);
    });
    for (const [who, id] of outsiders) {
      await expect(enter(w, 'first', { by: id }), who).rejects.toBeInstanceOf(pool.PoolFixedAmountNotTrusteeError);
      expect((await refusal(ENTER_SQL, [w.pid, id]))?.message, who).toMatch(NOT_TRUSTEE);
    }
    expect(await proposals(w.pid)).toEqual([]);

    const p = await enter(w, 'first');
    for (const [who, id] of outsiders) {
      await expect(approve(w, p, id), who).rejects.toBeInstanceOf(pool.PoolFixedAmountNotTrusteeError);
      await expect(withdraw(w, p, id), who).rejects.toBeInstanceOf(pool.PoolFixedAmountNotTrusteeError);
      expect((await refusal(APPROVE_SQL, [p.proposalId, id]))?.message, who).toMatch(NOT_TRUSTEE);
      expect((await refusal(WITHDRAW_SQL, [p.proposalId, id]))?.message, who).toMatch(NOT_TRUSTEE);
    }
    expect(await rows(w.pid)).toEqual([]);
    // Controls: the same statements by the second trustee pass.
    await q('SAVEPOINT control');
    expect(await refusal(WITHDRAW_SQL, [p.proposalId, w.second])).toBeNull();
    await q('ROLLBACK TO SAVEPOINT control');
    expect(await refusal(APPROVE_SQL, [p.proposalId, w.second])).toBeNull();
  });

  it('⭐ an account that is a trustee AND a Pariwar Admin of the same Pariwar may act: it acts as a trustee', async () => {
    const w = await world();
    await asTableOwner(getTx().client, () => seedRoleGrant(db(), w.pid, { userId: w.second, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: w.pid }));
    expect((await decide(w, 'first')).fixedAmount).toBe(310);
  });

  it('⭐⭐ the person who entered it cannot approve it: refused by the domain and by the database', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    await expect(approve(w, p, w.first)).rejects.toBeInstanceOf(pool.PoolFixedAmountSamePersonError);
    const r = await refusal(APPROVE_SQL, [p.proposalId, w.first]);
    expect(r?.code).toBe('23514');
    expect(r?.message).toContain('pool_fixed_amount_proposals_approver_differs_ck');
    expect(await rows(w.pid)).toEqual([]);
  });

  it('⭐ a first trustee who has left: it cannot be approved, the page is told why, and it can still be withdrawn', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    await removeGrant(w.pid, w.first);
    await expect(approve(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountFirstTrusteeLeftError);
    expect((await refusal(APPROVE_SQL, [p.proposalId, w.second]))?.message).toMatch(FIRST_LEFT);
    expect((await standing(w, w.second)).waiting?.approveBlock).toBe('first_trustee_left');
    expect(await withdraw(w, p, w.second)).toMatchObject({ closeReason: 'withdrawn', closedByActorId: w.second });
  });

  it('⭐ a second trustee whose grant was removed cannot approve', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    await removeGrant(w.pid, w.second);
    await expect(approve(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountNotTrusteeError);
  });

  // ── AC 4: no other way in ──
  it('⭐⭐ the database refuses the app role an amount without a matching approval, and accepts the matching one ONCE', async () => {
    const w = await world();
    const insert = (o: { proposal: string | null; amount?: number; type?: string; by?: string; from?: string }) =>
      refusal(
        `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, change_type, created_by_actor, proposal_id)
         VALUES ($1, (SELECT coalesce(max(version), 0) + 1 FROM pool_fixed_amount_schedule WHERE pariwar_id = $1), $2,
                 ${o.from ?? "(SELECT approved_at FROM pool_fixed_amount_proposals WHERE proposal_id = $5)"}, $3::pool_fixed_amount_change_type, $4, $5)`,
        [w.pid, o.amount ?? 310, o.type ?? 'standard', o.by ?? w.first, o.proposal],
      );
    expect((await insert({ proposal: null, from: 'clock_timestamp()' }))?.message).toMatch(NEEDS_APPROVAL);
    const p = await enter(w, 'first');
    expect((await insert({ proposal: p.proposalId, from: 'clock_timestamp()' }))?.message, 'not approved yet').toMatch(NEEDS_APPROVAL);
    expect(await refusal(APPROVE_SQL, [p.proposalId, w.second])).toBeNull();
    expect((await insert({ proposal: randomUUID(), from: 'clock_timestamp()' }))?.message, 'unknown').toMatch(NEEDS_APPROVAL);
    expect((await insert({ proposal: p.proposalId, amount: 311 }))?.message, 'another amount').toMatch(NEEDS_APPROVAL);
    expect((await insert({ proposal: p.proposalId, type: 'emergency' }))?.message, 'another kind').toMatch(NEEDS_APPROVAL);
    expect((await insert({ proposal: p.proposalId, by: w.second }))?.message, 'another person').toMatch(NEEDS_APPROVAL);
    const early = "(SELECT approved_at - interval '1 second' FROM pool_fixed_amount_proposals WHERE proposal_id = $5)";
    expect((await insert({ proposal: p.proposalId, from: early }))?.message, 'before the approval').toMatch(NEVER_BEFORE);
    expect(await insert({ proposal: p.proposalId }), 'control').toBeNull();
    await owner('UPDATE pool_fixed_amount_schedule SET effective_until = effective_from WHERE pariwar_id = $1', [w.pid]);
    const twice = await insert({ proposal: p.proposalId });
    expect(twice?.code, 'one approval, one amount').toBe('23505');
    expect(twice?.message).toContain('pool_fixed_amount_schedule_one_per_proposal_uq');
  });

  it('⭐ the database refuses an amount dated before the date the first trustee asked for', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    const p = await enter(w, 'emergency', { from: inDays(await clock(), 5) });
    expect(await refusal(APPROVE_SQL, [p.proposalId, w.second])).toBeNull();
    const at = (days: number) =>
      refusal(
        `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, effective_until, change_type, created_by_actor, proposal_id)
         VALUES ($1, 2, 310, $2, $2, 'emergency', $3, $4)`,
        [w.pid, inDays(p.requestedFrom!, days), w.first, p.proposalId],
      );
    expect((await at(-1))?.message).toMatch(NEVER_BEFORE);
    expect(await at(0)).toBeNull();
  });

  it('⭐⭐ a stored amount never changes: only its end moves, earlier, and never into the past', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    await decide(w, 'standard', { amount: 700 });
    for (const [col, val] of [['fixed_amount', '1'], ['effective_from', 'now()'], ['proposal_id', 'NULL'], ['version', '9'], ['created_by_actor', "'x'"]] as const) {
      expect((await refusal(`UPDATE pool_fixed_amount_schedule SET ${col} = ${val} WHERE pariwar_id = $1 AND version = 1`, [w.pid]))?.code, col).toBe('42501');
    }
    const end = (version: number, to: string) => refusal(`UPDATE pool_fixed_amount_schedule SET effective_until = ${to} WHERE pariwar_id = $1 AND version = ${String(version)}`, [w.pid]);
    expect((await end(1, "effective_until + interval '1 day'"))?.message, 'later').toMatch(END_EARLIER);
    expect((await end(1, 'NULL'))?.message, 'removed').toMatch(END_EARLIER);
    expect((await end(1, "clock_timestamp() - interval '1 minute'"))?.message, 'in the past').toMatch(END_EARLIER);
    expect(await end(1, 'effective_until'), 'unchanged').toBeNull();
    expect(await end(2, 'effective_from'), 'a planned one, at its own start').toBeNull();
    expect(await end(1, 'clock_timestamp()'), 'the one in force, now').toBeNull();
    expect((await refusal('DELETE FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [w.pid]))?.code).toBe('42501');
  });

  it('⭐ what was entered never changes, an approved or closed change never changes again, and the instants are the database clock', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    for (const set of ['fixed_amount = 1', "reason = 'x'", "entered_by_actor_id = 'x'", 'entered_at = now()', 'requested_from = now()', 'base_version = 1']) {
      expect((await refusal(`UPDATE pool_fixed_amount_proposals SET ${set} WHERE proposal_id = $1`, [p.proposalId]))?.code, set).toBe('42501');
    }
    const at = (expr: string) => refusal(APPROVE_SQL.replace('clock_timestamp()', expr), [p.proposalId, w.second]);
    expect((await at("clock_timestamp() + interval '1 hour'"))?.message).toMatch(DB_CLOCK);
    await age(p, 2 * HOUR_MS);
    expect((await at("clock_timestamp() - interval '1 hour'"))?.message).toMatch(DB_CLOCK);
    const enterAt = (expr: string) => refusal(ENTER_SQL.replace('clock_timestamp()', expr), [w.pid, w.first]);
    expect((await enterAt("clock_timestamp() + interval '1 hour'"))?.message).toMatch(DB_CLOCK);
    expect((await enterAt("clock_timestamp() - interval '1 hour'"))?.message).toMatch(DB_CLOCK);

    await approve(w, p);
    expect((await refusal(WITHDRAW_SQL, [p.proposalId, w.second]))?.message).toMatch(NEVER_CHANGES);
    expect((await refusal(APPROVE_SQL, [p.proposalId, w.second]))?.message).toMatch(NEVER_CHANGES);
    const closed = await enter(w, 'standard');
    await withdraw(w, closed);
    expect((await refusal(APPROVE_SQL, [closed.proposalId, w.second]))?.message).toMatch(NEVER_CHANGES);
    expect((await refusal('DELETE FROM pool_fixed_amount_proposals WHERE proposal_id = $1', [p.proposalId]))?.code).toBe('42501');
    // Born approved: refused too.
    const born = `INSERT INTO pool_fixed_amount_proposals (pariwar_id, kind, fixed_amount, reason, base_version, in_force_version, entered_by_actor_id, entered_by_display, entered_at,
      approved_by_actor_id, approved_by_display, approved_at) VALUES ($1, 'standard', 1, 'r', 1, 1, $2, 'A', clock_timestamp(), $3, 'B', clock_timestamp())`;
    expect((await refusal(born, [w.pid, w.first, w.second]))?.message).toMatch(/a change is born waiting/);
  });

  // ── AC 5: when it starts ──
  it('⭐⭐ normal: 90 days after the APPROVAL; a date asked for that is too early by then moves to the 90th day, a later one is kept', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    const p = await enter(w, 'standard', { amount: 700, from: inDays(await clock(), 91) });
    // Approved 3 days after it was entered: the date asked for is then 88 days ahead.
    await age(p, 3 * DAY_MS);
    await owner(`UPDATE pool_fixed_amount_proposals SET requested_from = requested_from - interval '3 days' WHERE proposal_id = $1`, [p.proposalId]);
    const { proposal, schedule } = await approve(w, p);
    expect(schedule.effectiveFrom.getTime()).toBe(proposal.approvedAt!.getTime() + 90 * DAY_MS);

    const later = inDays(await clock(), 200);
    expect((await decide(w, 'standard', { amount: 800, from: later })).effectiveFrom).toEqual(later);
  });

  it('⭐⭐ emergency: at the approval, also when an earlier date was asked for; on a later date asked for', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    for (const from of [inDays(await clock(), -1), new Date('0000-01-01T00:00:00Z')]) {
      const p = await enter(w, 'emergency', { amount: 700, from });
      const { proposal, schedule } = await approve(w, p);
      expect(schedule.effectiveFrom).toEqual(proposal.approvedAt);
    }
    // A date that was ahead when it was entered, and is past at the approval.
    const soon = await enter(w, 'emergency', { amount: 710, from: inDays(await clock(), 1) });
    await owner(`UPDATE pool_fixed_amount_proposals SET requested_from = clock_timestamp() - interval '1 hour' WHERE proposal_id = $1`, [soon.proposalId]);
    const done = await approve(w, soon);
    expect(done.schedule.effectiveFrom).toEqual(done.proposal.approvedAt);
    const later = inDays(await clock(), 5);
    expect((await decide(w, 'emergency', { amount: 800, from: later })).effectiveFrom).toEqual(later);
  });

  it('⭐ the database clock decides: with the app clock an hour behind, the start and the 90 days do not move', async () => {
    const w = await world();
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const before = await clock();
      vi.setSystemTime(before.getTime() - HOUR_MS);
      const first = await decide(w, 'first', { amount: 500 });
      const standard = await decide(w, 'standard', { amount: 700 });
      const after = await clock();
      expect(first.effectiveFrom.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(first.effectiveFrom.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(standard.effectiveFrom.getTime()).toBeGreaterThanOrEqual(inDays(before, 90).getTime());
      expect(standard.effectiveFrom.getTime()).toBeLessThanOrEqual(inDays(after, 90).getTime());
    } finally {
      vi.useRealTimers();
    }
  });

  // ── AC 6: seven days ──
  it('⭐⭐ from 168 hours a change cannot be approved or withdrawn; it does not block a new one, which closes it naming nobody', async () => {
    const w = await world();
    const young = await enter(w, 'first');
    await age(young, 168 * HOUR_MS - 60_000);
    expect((await standing(w, w.second)).waiting?.proposal.proposalId).toBe(young.proposalId);
    await q('SAVEPOINT s1');
    await approve(w, young); // still in time
    await q('ROLLBACK TO SAVEPOINT s1');

    await age(young, 60_000); // 168 hours and a little
    await expect(approve(w, young)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalExpiredError);
    await expect(withdraw(w, young)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalExpiredError);
    expect(await standing(w, w.second)).toMatchObject({ waiting: null, lastClosed: { status: 'expired', proposal: { fixedAmount: 310 } } });
    const next = await enter(w, 'first', { amount: 320 });
    const [old] = await proposals(w.pid);
    expect(old).toMatchObject({ proposalId: young.proposalId, closeReason: 'expired', closedByActorId: null, closedByDisplay: null });
    expect((await standing(w, w.second)).waiting?.proposal.proposalId).toBe(next.proposalId);
  });

  it('⭐ the limit itself: one millisecond before 168 hours is in time, 168 hours is not — in the code and in the table', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    const limit = p.enteredAt.getTime() + 168 * HOUR_MS;
    expect(pool.fixedAmountProposalStatus(p, null, new Date(limit - 1))).toBe('waiting');
    expect(pool.fixedAmountProposalStatus(p, null, new Date(limit))).toBe('expired');
    expect(pool.fixedAmountProposalExpiresAt(p).getTime()).toBe(limit);
    // The CHECK, as the owner (the app role cannot state the instant).
    const at = (ms: number) => [p.proposalId, w.second, new Date(limit + ms)];
    const sqlText = APPROVE_SQL.replace('clock_timestamp()', '$3');
    await q('SAVEPOINT s2');
    await expect(asTableOwner(getTx().client, () => q(sqlText, at(0)))).rejects.toMatchObject({ code: '23514', constraint: 'pool_fixed_amount_proposals_approved_in_time_ck' });
    await q('ROLLBACK TO SAVEPOINT s2');
    await expect(owner(sqlText, at(-1))).resolves.toEqual([]);
  });

  // Code review P6 — closing without a name is the system's act, so it must be true: else it is a withdrawal by nobody.
  it('⭐⭐ the database closes no change on a say-so: "expired" needs 168 hours, "overtaken" another amount in force, both at its clock', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    await decide(w, 'standard', { amount: 600 });
    const p = await enter(w, 'emergency', { amount: 700 });
    const close = (reason: 'expired' | 'overtaken', at = 'clock_timestamp()') =>
      refusal(`UPDATE pool_fixed_amount_proposals SET closed_at = ${at}, close_reason = '${reason}' WHERE proposal_id = $1`, [p.proposalId]);
    expect((await close('expired'))?.message).toMatch(NOT_EXPIRED);
    expect((await close('overtaken'))?.message).toMatch(NOT_OVERTAKEN);
    expect((await close('expired', `clock_timestamp() - interval '1 day'`))?.message).toMatch(CLOSE_CLOCK);
    expect((await close('expired', `clock_timestamp() + interval '8 days'`))?.message).toMatch(CLOSE_CLOCK);
    // The controls: each passes once it is true.
    await q('SAVEPOINT expired');
    await age(p, 168 * HOUR_MS);
    expect(await close('expired')).toBeNull();
    await q('ROLLBACK TO SAVEPOINT expired');
    await plannedOneStarts(w.pid);
    expect(await close('overtaken')).toBeNull();
  });

  // ── AC 7: overtaken ──
  // Code review P7 — a change still reads as waiting (the amount in force is the same), and the ACT finds the newest version moved.
  it('⭐ the newest version moves while the amount in force does not: the act`s version conflict is said as "overtaken"', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    const p = await enter(w, 'emergency', { amount: 700 });
    await owner(`UPDATE pool_fixed_amount_schedule SET effective_until = clock_timestamp() + interval '10 days' WHERE pariwar_id = $1 AND version = 1`, [w.pid]);
    await owner(
      `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, change_type, created_by_actor)
       SELECT pariwar_id, 2, 640, effective_until, 'standard', 'seed' FROM pool_fixed_amount_schedule WHERE pariwar_id = $1 AND version = 1`,
      [w.pid],
    );
    expect((await standing(w, w.second)).waiting?.proposal.proposalId).toBe(p.proposalId);
    await expect(approve(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalOvertakenError);
  });

  it('⭐⭐ a change planned earlier STARTS BY ITSELF while this one waits: refused as overtaken although the newest version did not move', async () => {
    const w = await world();
    await decide(w, 'first', { amount: 500 });
    await decide(w, 'standard', { amount: 600 });
    const p = await enter(w, 'emergency', { amount: 700 });
    expect(p).toMatchObject({ baseVersion: 2, inForceVersion: 1 });
    await seedPassportOf(w.pid);
    expect(await line(w, w.second)).toHaveLength(1);

    await plannedOneStarts(w.pid);
    expect(await newest(w.pid)).toBe(p.baseVersion);
    expect(await inForce(w.pid)).toBe(600);
    await expect(approve(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalOvertakenError);
    await expect(withdraw(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalOvertakenError);
    expect(await standing(w, w.second)).toMatchObject({ waiting: null, lastClosed: { status: 'overtaken' } });
    expect(await line(w, w.second)).toEqual([]);

    await enter(w, 'emergency', { amount: 710 });
    expect((await proposals(w.pid)).find((x) => x.proposalId === p.proposalId)).toMatchObject({ closeReason: 'overtaken', closedByActorId: null });
  });

  it('⭐ a first amount entered while one was planned ahead: it is overtaken when that one starts', async () => {
    const w = await world();
    await owner(
      `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, change_type, created_by_actor) VALUES ($1, 1, 640, clock_timestamp() + interval '10 days', 'standard', 'seed')`,
      [w.pid],
    );
    const p = await enter(w, 'first');
    expect(p).toMatchObject({ baseVersion: 1, inForceVersion: null });
    await plannedOneStarts(w.pid);
    await expect(approve(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalOvertakenError);
  });

  // ── AC 8, 9, 10 ──
  it('⭐ one waits at a time; any trustee withdraws it; a settled one is refused as settled', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    await expect(enter(w, 'first', { by: w.second })).rejects.toBeInstanceOf(pool.PoolFixedAmountAlreadyWaitingError);
    const gone = await withdraw(w, p, w.second);
    expect(gone).toMatchObject({ closeReason: 'withdrawn', closedByActorId: w.second, closedByDisplay: 'Trustee One' });
    expect(await standing(w, w.first)).toMatchObject({ waiting: null, lastClosed: { status: 'withdrawn' } });
    await expect(approve(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalSettledError);
    await expect(withdraw(w, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalSettledError);
    const next = await enter(w, 'first');
    await approve(w, next);
    await expect(approve(w, next)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalSettledError);
    // After an approval, the change that came to nothing before it is old news.
    expect(await standing(w, w.first)).toMatchObject({ waiting: null, lastClosed: null });
    await expect(approve(w, { proposalId: randomUUID() as FixedAmountProposalId, kind: 'first' })).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalNotFoundError);
  });

  it('⭐ a change of ANOTHER Pariwar cannot be reached', async () => {
    const w = await world();
    const p = await enter(w, 'first');
    await q('RESET ROLE');
    const other = await world();
    await expect(approve(other, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalNotFoundError);
    await expect(withdraw(other, p)).rejects.toBeInstanceOf(pool.PoolFixedAmountProposalNotFoundError);
  });

  it('⭐ with nothing in force only a first amount can be entered; with one in force only a change; a stale version is refused', async () => {
    const w = await world();
    for (const kind of ['standard', 'emergency'] as const) await expect(enter(w, kind)).rejects.toBeInstanceOf(pool.PoolFixedAmountVersionConflictError);
    await expect(enter(w, 'first', { version: 3 })).rejects.toBeInstanceOf(pool.PoolFixedAmountVersionConflictError);
    await decide(w, 'first', { amount: 500 });
    await expect(enter(w, 'first')).rejects.toBeInstanceOf(pool.PoolFixedAmountVersionConflictError);
    for (const version of [null, 2]) await expect(enter(w, 'standard', { version })).rejects.toBeInstanceOf(pool.PoolFixedAmountVersionConflictError);
    expect(await proposals(w.pid)).toHaveLength(1);
    expect((await enter(w, 'standard')).baseVersion).toBe(1); // control
  });

  it('every kind has a reason of 1 to 1,000 characters, and a whole amount within the limits', async () => {
    const w = await world();
    for (const reason of ['', '   ', 'x'.repeat(1001)]) await expect(enter(w, 'first', { reason })).rejects.toBeInstanceOf(pool.PoolFixedAmountReasonRequiredError);
    for (const amount of [0, -1, 1.5, pool.MAX_POOL_FIXED_AMOUNT_INR + 1]) await expect(enter(w, 'first', { amount })).rejects.toBeInstanceOf(pool.PoolFixedAmountInvalidError);
    expect((await enter(w, 'first', { reason: ` ${'x'.repeat(1000)} ` })).reason).toHaveLength(1000);
  });

  it('⭐ an emergency is approved only by the act that asks for a code, and the other kinds only by the other one; it still waits after', async () => {
    const w = await world();
    const wrong = (p: { proposalId: FixedAmountProposalId }, emergency: boolean) =>
      pool.approveFixedAmountProposal(db(), { pariwarId: w.pid, proposalId: p.proposalId, actorId: w.second, actorDisplay: 'T', emergency });
    const first = await enter(w, 'first');
    await expect(wrong(first, true)).rejects.toBeInstanceOf(pool.PoolFixedAmountWrongApprovalError);
    await approve(w, first);
    const p = await enter(w, 'emergency');
    await expect(wrong(p, false)).rejects.toBeInstanceOf(pool.PoolFixedAmountWrongApprovalError);
    expect((await standing(w, w.second)).waiting?.proposal.proposalId).toBe(p.proposalId);
    expect((await approve(w, p)).schedule.changeType).toBe('emergency');
  });

  it('⭐ what the page is told: who may act, why not, the start, the rule behind it, until when', async () => {
    const w = await world();
    const admin = await asTableOwner(getTx().client, () => grant(w.pid, 'pariwar_admin'));
    expect(await standing(w, w.first)).toEqual({ canAct: true, waiting: null, lastClosed: null });
    expect(await standing(w, admin)).toEqual({ canAct: false, waiting: null, lastClosed: null });
    const first = await enter(w, 'first');
    expect((await standing(w, w.first)).waiting).toMatchObject({ approveBlock: 'entered_by_you', start: { rule: 'at_approval' } });
    expect((await standing(w, w.second)).waiting).toMatchObject({ approveBlock: null, expiresAt: new Date(first.enteredAt.getTime() + 168 * HOUR_MS) });
    await approve(w, first);

    const at = await clock();
    const readAt = async () => (await pool.readFixedAmountStanding(db(), w.pid, w.second, at)).waiting?.start;
    for (const [kind, from, expected] of [
      ['standard', null, { rule: 'notice', startsAt: inDays(at, 90) }],
      ['standard', inDays(at, 10), { rule: 'notice', startsAt: inDays(at, 90) }],
      ['standard', inDays(at, 100), { rule: 'on_date', startsAt: inDays(at, 100) }],
      ['emergency', null, { rule: 'at_approval', startsAt: at }],
      ['emergency', inDays(at, -3), { rule: 'at_approval', startsAt: at }],
      ['emergency', inDays(at, 3), { rule: 'on_date', startsAt: inDays(at, 3) }],
    ] as const) {
      const p = await enter(w, kind, { from });
      expect(await readAt(), `${kind} ${String(from)}`).toEqual(expected);
      await withdraw(w, p);
    }
  });

  // ── AC 12: it cancels what was planned later ──
  for (const kind of ['standard', 'emergency'] as const) {
    it(`⭐⭐ ${kind}: with two changes planned after its start, the page names both, the approval cancels both, and neither comes back`, async () => {
      const w = await world();
      const now = await clock();
      await decide(w, 'first', { amount: 500 });
      await decide(w, 'standard', { amount: 600, from: inDays(now, 120) });
      await decide(w, 'standard', { amount: 650, from: inDays(now, 150) });
      expect(await inForce(w.pid, inDays(now, 130))).toBe(600); // both are really planned
      const p = await enter(w, kind, { amount: 700 });
      const told = (await standing(w, w.second)).waiting!;
      expect(told.cancels.map((r) => r.fixedAmount)).toEqual([600, 650]);
      await approve(w, p);
      for (const d of [kind === 'standard' ? 91 : 1, 120, 121, 150, 151, 400]) expect(await inForce(w.pid, inDays(now, d)), `day ${String(d)}`).toBe(700);
      expect(await pool.listAmountsPlannedFrom(db(), w.pid, inDays(now, 95))).toEqual([]);
    });
  }

  it('⭐ a change planned BEFORE its start stays, and the page does not say it is cancelled; one at the same instant is cancelled', async () => {
    const w = await world();
    const now = await clock();
    await decide(w, 'first', { amount: 500 });
    await decide(w, 'standard', { amount: 600, from: inDays(now, 100) });
    await decide(w, 'standard', { amount: 650, from: inDays(now, 200) });
    const p = await enter(w, 'standard', { amount: 700, from: inDays(now, 200) });
    expect((await standing(w, w.second)).waiting!.cancels.map((r) => r.fixedAmount)).toEqual([650]);
    await approve(w, p);
    expect(await inForce(w.pid, inDays(now, 101))).toBe(600);
    expect(await inForce(w.pid, inDays(now, 201))).toBe(700);
  });

  // ── AC 15: the line on every console page ──
  const seedPassportOf = (pid: PariwarId) => asTableOwner(getTx().client, () => seedPassport(db(), pid, { displayNameEn: `P ${pid.slice(0, 4)}` }));
  const line = async (w: World, reader: string, pids: string[] = [w.pid]) => pool.listFixedAmountProposalsWaitingFor(db(), pids, reader, await clock());

  it('⭐⭐ the line and the page agree on what still waits, over many Pariwars in one read', async () => {
    const made: [string, World, boolean][] = [];
    const build = async (name: string, waits: boolean, make: (w: World) => Promise<unknown>) => {
      await q('RESET ROLE');
      const w = await world();
      await seedPassportOf(w.pid);
      await make(w);
      made.push([name, w, waits]);
    };
    await build('nothing entered', false, () => Promise.resolve());
    await build('a first amount', true, (w) => enter(w, 'first'));
    await build('a change', true, async (w) => (await decide(w, 'first', { amount: 500 }), enter(w, 'standard')));
    await build('approved', false, (w) => decide(w, 'first'));
    await build('withdrawn', false, async (w) => withdraw(w, await enter(w, 'first')));
    await build('168 hours old', false, async (w) => age(await enter(w, 'first'), 168 * HOUR_MS));
    await build('overtaken', false, async (w) => {
      await decide(w, 'first', { amount: 500 });
      await decide(w, 'standard', { amount: 600 });
      await enter(w, 'emergency');
      await plannedOneStarts(w.pid);
    });
    await build('the first trustee has left', true, async (w) => (await enter(w, 'first'), removeGrant(w.pid, w.first)));

    // One reader who is a trustee everywhere (the handler binds the set to the person's own trustee grants), on the service connection.
    await q('RESET ROLE');
    const reader = randomUUID();
    const found = await line(made[0]![1], reader, made.map(([, w]) => w.pid));
    expect(found.map((r) => r.pariwarId).sort()).toEqual(made.filter(([, , waits]) => waits).map(([, w]) => w.pid).sort());
    for (const [name, w, waits] of made) expect((await standing(w, reader)).waiting !== null, name).toBe(waits);
    const [, change] = made[2]!;
    const p = (await proposals(change.pid)).at(-1)!;
    expect(found.find((r) => r.pariwarId === change.pid)).toEqual({
      pariwarId: change.pid, displayNameEn: `P ${change.pid.slice(0, 4)}`, proposalId: p.proposalId, fixedAmount: 310, expiresAt: new Date(p.enteredAt.getTime() + 168 * HOUR_MS),
    });
    // The person who entered it is not told; nor is anybody about a Pariwar outside their set.
    expect(await line(change, change.first)).toEqual([]);
    expect(await line(change, reader, [])).toEqual([]);
    expect(await line(change, reader, [made[0]![1].pid])).toEqual([]);
  });

  it('⭐ the service role may read the changes entered (a development login hides a missing grant)', async () => {
    const [r] = await q<{ ok: boolean; w: boolean }>(
      `SELECT has_table_privilege('twt_service', 'pool_fixed_amount_proposals', 'SELECT') AS ok, has_table_privilege('twt_service', 'pool_fixed_amount_proposals', 'INSERT, UPDATE, DELETE') AS w`,
    );
    expect(r).toEqual({ ok: true, w: false });
  });

  it('another Pariwar sees none of it, and a request with no Pariwar set sees nothing', async () => {
    const w = await world();
    await enter(w, 'first');
    await enterAppScope(getTx().client, randomUUID());
    expect(await proposals(w.pid)).toEqual([]);
    await q(`SELECT set_config('app.pariwar_id', '', true)`);
    expect(await q('SELECT 1 FROM pool_fixed_amount_proposals')).toEqual([]);
  });
});
