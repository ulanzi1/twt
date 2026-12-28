// Two trustees decide the contribution amount, over HTTP — Story 7.21 (AC 1 to 4, 8 to 14, 16 to 18; `2026-12-27-673`, `2026-12-29-707`),
// and the protections of Stories 7.5, 10.13, 8.15, 11b.24 and 11b.18 on the routes that took the old ones' place.
//
// The first amount's own legs and the line on every console page are in `first-amount.spec.ts`; the rules themselves, against the database,
// in the domain's `fixed-amount-proposals.spec.ts`.

import { randomUUID } from 'node:crypto';

import { idempotency, pool as poolDomain, schema } from '@twt/domain';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createAuditLogSink } from '../../../src/audit/audit-log-sink.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { fromTrigger } from '../../../src/modules/pool-fixed-amount/handlers.js';
import { buildServer } from '../../../src/server.js';
import { hasDatabase, makeClient } from '../_setup.js';
import { amountWorld, codeOf, inDays, type AmountWorld, type Client, type Kind, type Person, type Response } from './_world.js';

// One armed COMMIT really happens (`lost`) or is really undone (`undone`), and then throws (Story 11b.18 review; the shape of
// `../settings/failed-commit.spec.ts`). Not armed: the real function.
const commit = vi.hoisted(() => ({ armed: null as 'lost' | 'undone' | null }));
vi.mock('../../../src/modules/multi-tenant/scope-tx.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/multi-tenant/scope-tx.js')>();
  return {
    ...actual,
    closeScopeTx: async (tx: Parameters<typeof actual.closeScopeTx>[0], doCommit: boolean): Promise<void> => {
      if (!doCommit || commit.armed === null || tx.closed) return actual.closeScopeTx(tx, doCommit);
      const lands = commit.armed === 'lost';
      commit.armed = null;
      await actual.closeScopeTx(tx, lands);
      throw new Error('Connection terminated unexpectedly (test)');
    },
  };
});

interface View {
  effective_amount: number | null;
  effective_version: number | null;
  upcoming: { version: number; fixed_amount: number; change_type: string } | null;
  schedule: { version: number; fixed_amount: number; effective_from: string; effective_until: string | null; decided_by: unknown; emergency_record: { panel: unknown } | null }[];
  can_act: boolean;
  waiting: { proposal_id: string; fixed_amount: number; approve_block: string | null; cancels: { fixed_amount: number }[]; start_rule: string } | null;
  last_closed: { outcome: string; fixed_amount: number; withdrawn_by_display: string | null } | null;
}

describe.skipIf(!hasDatabase)('two trustees decide the contribution amount, over HTTP (live DB)', { timeout: 60_000 }, () => {
  let w: AmountWorld;
  beforeAll(async () => {
    w = await amountWorld();
  });
  afterAll(() => w.close());

  const see = async (who: Person, p: string): Promise<View> => {
    const res = await w.view(who.client, p);
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as View;
  };

  // ── the six acts, each ready to be sent once ─────────────────────────────────────────────
  interface Ready {
    readonly p: string;
    readonly actor: Person;
    readonly send: (opts?: { key?: string; client?: Client }) => Promise<Response>;
    readonly key: (clientKey: string) => string;
    /** What the act leaves behind, beside what was there before it. */
    readonly landed: { event: string; hook: [number, string][] };
  }
  const ACTS = ['enter first', 'enter standard', 'enter emergency', 'approve first', 'approve standard', 'approve emergency', 'withdraw'] as const;
  type Act = (typeof ACTS)[number];
  const statusOf = (act: Act) => (act === 'withdraw' ? 200 : 201);

  async function ready(act: Act): Promise<Ready> {
    const t = await w.two({ elevated: true });
    const [verb, named] = act.split(' ') as [string, Kind | undefined];
    const kind = named ?? 'standard';
    const version = kind === 'first' ? null : 1;
    if (version === 1) await w.decide(t, 'first', null, { fixed_amount: 500 });
    if (verb === 'enter') {
      return {
        p: t.p, actor: t.one,
        send: (o = {}) => w.enter(o.client ?? t.one.client, t.p, kind, version, o.key === undefined ? {} : { key: o.key }),
        key: (k) => `pool-fixed-amount:enter-${kind}:${t.p}:${k}`,
        landed: { event: 'entered', hook: [] },
      };
    }
    const id = w.idOf(await w.enter(t.one.client, t.p, kind, version));
    if (verb === 'withdraw') {
      return {
        p: t.p, actor: t.one,
        send: (o = {}) => w.withdraw(o.client ?? t.one.client, t.p, id, o.key === undefined ? {} : { key: o.key }),
        key: (k) => `pool-fixed-amount:withdraw:${id}:${t.p}:${k}`,
        landed: { event: 'withdrawn', hook: [] },
      };
    }
    const emergency = kind === 'emergency';
    return {
      p: t.p, actor: t.other,
      send: (o = {}) => w.approve(o.client ?? t.other.client, t.p, id, { emergency, ...(o.key === undefined ? {} : { key: o.key }) }),
      key: (k) => `pool-fixed-amount:${emergency ? 'approve-emergency' : 'approve'}:${id}:${t.p}:${k}`,
      landed: {
        event: { first: 'first', standard: 'schedule', emergency: 'emergency' }[kind],
        hook: [[{ first: 310, standard: 600, emergency: 750 }[kind], emergency ? 'immediate' : 'queued']],
      },
    };
  }
  const nothing = { audits: [], hooks: [] };

  // ── AC 1, 2, 11, 18 ──
  it.each(['first', 'standard', 'emergency'] as const)('⭐⭐ %s: entering sets nothing and tells nobody; the approval sets it, with its own event, one notification and both names', async (kind) => {
    const t = await w.two({ elevated: true });
    const version = kind === 'first' ? null : 1;
    if (version === 1) await w.decide(t, 'first', null, { fixed_amount: 500 });
    const [amounts, got] = [(await w.stored(t.p)).amounts, w.since(t.p)];

    const entered = await w.enter(t.one.client, t.p, kind, version, { body: { fixed_amount: 700 } });
    const id = w.idOf(entered);
    expect(entered.json()).toEqual({ proposal_id: id, fixed_amount: 700 });
    expect((await w.stored(t.p)).amounts).toEqual(amounts);
    expect(got()).toEqual({ audits: [['entered', null]], hooks: [] });
    const before = await see(t.other, t.p);
    expect([before.effective_amount, before.upcoming]).toEqual([version === 1 ? 500 : null, null]);
    expect(before.waiting).toMatchObject({ proposal_id: id, fixed_amount: 700, approve_block: null });

    const res = await w.approve(t.other.client, t.p, id, { emergency: kind === 'emergency' });
    expect(res.statusCode, res.body).toBe(201);
    const event = { first: 'first', standard: 'schedule', emergency: 'emergency' }[kind];
    expect(got()).toEqual({ audits: [['entered', null], [event, null]], hooks: [[700, kind === 'emergency' ? 'immediate' : 'queued']] });
    const after = await see(t.one, t.p);
    expect(after.waiting).toBeNull();
    expect(after.schedule[0]).toMatchObject({ fixed_amount: 700, decided_by: { entered_by: 'Trustee One', approved_by: 'Trustee Two' } });
    expect(res.json()).toEqual({ proposal_id: id, entry: { ...after.schedule[0], effective_until: null } });
    expect(kind === 'standard' ? after.upcoming?.fixed_amount : after.effective_amount).toBe(700);
    if (kind === 'emergency') {
      expect(after.schedule[0]!.emergency_record).toMatchObject({
        attested_by_actor: t.one.userId, attested_display: 'Trustee One', documented_reason: 'reserve adequacy',
        panel: [
          { actor_id: t.one.userId, actor_display: 'Trustee One' },
          { actor_id: t.other.userId, actor_display: 'Trustee Two' },
        ],
      });
      const line = w.td.auditSink.events.filter((e) => e.pariwarId === t.p && e.type === 'admin_pool_fixed_amount.emergency').at(-1);
      expect(line?.context).toMatchObject({ documented_reason: 'reserve adequacy', panel_actor_ids: [t.one.userId, t.other.userId], entered_by_actor_id: t.one.userId });
    } else {
      expect(after.schedule[0]!.emergency_record).toBeNull();
    }
  });

  it('⭐ an amount written before two trustees decided is shown as it was: no names beside it, its record untouched', async () => {
    const t = await w.two();
    await w.td.pool.query(
      `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, change_type, created_by_actor) VALUES ($1, 1, 500, '2026-01-01T00:00:00Z', 'emergency', 'old')`,
      [t.p],
    );
    const panel = [1, 2, 3].map((n) => ({ actor_id: `old-${String(n)}`, actor_display: `Old ${String(n)}` }));
    await w.td.pool.query(
      `INSERT INTO pool_fixed_amount_emergency_attestations (pariwar_id, schedule_version, fixed_amount, panel, attested_by_actor, attested_display, documented_reason) VALUES ($1, 1, 500, $2, 'old-1', 'Old 1', 'x')`,
      [t.p, JSON.stringify(panel)],
    );
    expect((await see(t.one, t.p)).schedule[0]).toMatchObject({ decided_by: null, emergency_record: { panel } });
  });

  // ── AC 4: the old ways are gone ──
  it.each([['POST', '/first'], ['POST', '/schedule'], ['POST', '/emergency'], ['GET', '/eligible-attestors']] as const)('⭐⭐ %s …%s answers 404 to a trustee', async (method, tail) => {
    const t = await w.two({ elevated: true });
    const payload = { expected_version: null, fixed_amount: 310, effective_from: inDays(120), documented_reason: 'x', panel_actor_ids: [t.one.userId, t.other.userId] };
    const res = await t.one.client.inject({ method, url: w.url(t.p, tail), ...(method === 'POST' ? { payload } : {}) });
    expect(res.statusCode).toBe(404);
    expect(await w.stored(t.p)).toEqual({ amounts: [], records: [], changes: [] });
  });

  // ── AC 3: who ──
  it('⭐⭐ a Pariwar Admin, a Super Admin with a role there, a trustee elsewhere and the same person are each refused, for their own reason', async () => {
    const t = await w.two({ elevated: true });
    const admin = await w.holder(t.p, 'pariwar_admin', 'Admin');
    const superAdmin = await w.holder(t.p, 'super_admin', 'Super');
    const elsewhere = await w.holder(await w.pariwar(), 'trustee_panel', 'Elsewhere');
    for (const c of [admin, superAdmin, elsewhere]) await w.elevate(c.client);
    /** A Pariwar Admin no longer holds the key; a Super Admin does, and is refused by GRANT; the third has no role here at all. */
    const expected: [string, Person, number, string][] = [
      ['pariwar admin', admin, 403, 'authz.forbidden'],
      ['super admin', superAdmin, 403, 'pool.fixed_amount_not_trustee'],
      ['elsewhere', elsewhere, 404, ''],
    ];
    const check = async (label: string, send: (c: Client) => Promise<Response>) => {
      for (const [who, person, status, code] of expected) {
        const res = await send(person.client);
        expect(res.statusCode, `${who} · ${label} · ${res.body}`).toBe(status);
        if (code !== '') expect(codeOf(res), `${who} · ${label}`).toBe(code);
      }
    };
    await check('enter first', (c) => w.enter(c, t.p, 'first', null));
    const first = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    await check('approve', (c) => w.approve(c, t.p, first));
    await check('withdraw', (c) => w.withdraw(c, t.p, first));
    const same = await w.approve(t.one.client, t.p, first);
    expect([same.statusCode, codeOf(same)]).toEqual([409, 'pool.fixed_amount_same_person']);
    expect((await w.approve(t.other.client, t.p, first)).statusCode).toBe(201); // the control

    for (const kind of ['standard', 'emergency'] as const) await check(`enter ${kind}`, (c) => w.enter(c, t.p, kind, 1));
    const urgent = w.idOf(await w.enter(t.one.client, t.p, 'emergency', 1));
    await check('approve emergency', (c) => w.approve(c, t.p, urgent, { emergency: true }));
    const sameAgain = await w.approve(t.one.client, t.p, urgent, { emergency: true });
    expect([sameAgain.statusCode, codeOf(sameAgain)]).toEqual([409, 'pool.fixed_amount_same_person']);
    expect(await w.stored(t.p)).toEqual({ amounts: [310], records: [], changes: ['first:approved', 'emergency:open'] });
  });

  // ── AC 10: the first trustee has left ──
  it('⭐ the first trustee has left: the page says so without a press, the approval is refused, the withdrawal works', async () => {
    const t = await w.two();
    const id = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    expect((await see(t.one, t.p)).waiting?.approve_block).toBe('entered_by_you');
    await w.revoke(t.one.userId, t.p);
    expect((await see(t.other, t.p)).waiting?.approve_block).toBe('first_trustee_left');
    const res = await w.approve(t.other.client, t.p, id);
    expect([res.statusCode, codeOf(res)]).toEqual([409, 'pool.fixed_amount_first_trustee_left']);
    expect((await w.withdraw(t.other.client, t.p, id)).statusCode).toBe(200);
    expect(await see(t.other, t.p)).toMatchObject({ waiting: null, last_closed: { outcome: 'withdrawn', fixed_amount: 310, withdrawn_by_display: 'Trustee Two' } });
  });

  it("⭐ a grant removed between the check and the write: the database's own refusal is told as the same words, ⛔ a 500", () => {
    const pg = (message: string) => Object.assign(new Error('Failed query'), { cause: { code: '23000', message } });
    const guard = 'pool_fixed_amount_proposals_guard: ';
    expect(fromTrigger(pg(`${guard}only a trustee_panel account at this Pariwar enters`))).toBeInstanceOf(poolDomain.PoolFixedAmountNotTrusteeError);
    expect(fromTrigger(pg(`${guard}the person who entered this change is no longer a trustee`))).toBeInstanceOf(poolDomain.PoolFixedAmountFirstTrusteeLeftError);
    expect(fromTrigger(pg(`${guard}an approved or closed change never changes again`))).toBeInstanceOf(poolDomain.PoolFixedAmountProposalSettledError);
    const other = pg('something else');
    expect(fromTrigger(other)).toBe(other);
    expect(fromTrigger(null)).toBeNull();
  });

  it('⭐⭐ …and with the REAL error, as the database and the query builder hand it over', async () => {
    const t = await w.two();
    const outsider = await w.signIn('No Grant');
    const id = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    const write = async (set: Record<string, unknown>): Promise<unknown> => {
      const tx = await openScopeTx(w.deps, t.p);
      try {
        return await tx.tx.update(schema.poolFixedAmountProposals).set(set as never).then(() => null, (err: unknown) => fromTrigger(err));
      } finally {
        await closeScopeTx(tx, false);
      }
    };
    const approval = { approvedByDisplay: 'X', approvedAt: sql`clock_timestamp()` };
    expect(await write({ ...approval, approvedByActorId: outsider.userId })).toBeInstanceOf(poolDomain.PoolFixedAmountNotTrusteeError);
    expect(await write({ ...approval, approvedByActorId: t.other.userId })).toBeNull(); // the control
    await w.revoke(t.one.userId, t.p);
    expect(await write({ ...approval, approvedByActorId: t.other.userId })).toBeInstanceOf(poolDomain.PoolFixedAmountFirstTrusteeLeftError);
    expect((await w.withdraw(t.other.client, t.p, id)).statusCode).toBe(200);
    expect(await write({ ...approval, approvedByActorId: t.other.userId })).toBeInstanceOf(poolDomain.PoolFixedAmountProposalSettledError);
  });

  // ── AC 5, 6, 7, 8, 9 over HTTP ──
  it('⭐ a normal change asked for too early, and an emergency dated back, are no longer refused: they move to the first allowed moment', async () => {
    const t = await w.two({ elevated: true });
    await w.decide(t, 'first', null);
    const before = Date.now();
    const normal = (await w.decide(t, 'standard', 1, { requested_from: inDays(10) })).json() as { entry: { effective_from: string } };
    const days = (Date.parse(normal.entry.effective_from) - before) / 86_400_000;
    expect(days).toBeGreaterThan(89.99);
    expect(days).toBeLessThan(90.01);
    const urgent = (await w.decide(t, 'emergency', 2, { requested_from: inDays(-3) })).json() as { entry: { effective_from: string } };
    expect(Date.parse(urgent.entry.effective_from)).toBeGreaterThan(before - 60_000);
  });

  it('⭐ too late, overtaken, settled and one already waiting: each its own 409, with one rejected event and nothing written', async () => {
    const t = await w.two({ elevated: true });
    const refused = async (send: Promise<Response>) => {
      const res = await send;
      expect(res.statusCode, res.body).toBe(409);
      return codeOf(res);
    };
    const late = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    const got = w.since(t.p);
    expect(await refused(w.enter(t.other.client, t.p, 'first', null))).toBe('pool.fixed_amount_already_waiting');
    await w.td.pool.query(`UPDATE pool_fixed_amount_proposals SET entered_at = entered_at - interval '168 hours' WHERE proposal_id = $1`, [late]);
    expect(await refused(w.approve(t.other.client, t.p, late))).toBe('pool.fixed_amount_proposal_expired');
    expect(await refused(w.withdraw(t.other.client, t.p, late))).toBe('pool.fixed_amount_proposal_expired');
    expect(got()).toEqual({
      audits: [
        ['rejected', 'PoolFixedAmountAlreadyWaitingError'],
        ['rejected', 'PoolFixedAmountProposalExpiredError'],
        ['rejected', 'PoolFixedAmountProposalExpiredError'],
      ],
      hooks: [],
    });
    expect(await see(t.other, t.p)).toMatchObject({ waiting: null, last_closed: { outcome: 'expired', withdrawn_by_display: null } });
    await w.decide(t, 'first', null); // it does not block a new one
    expect(await refused(w.approve(t.other.client, t.p, late))).toBe('pool.fixed_amount_proposal_settled');

    await w.decide(t, 'standard', 1);
    const over = w.idOf(await w.enter(t.one.client, t.p, 'emergency', 2));
    // The planned change starts by itself: the newest version stays 2.
    await w.td.pool.query(`UPDATE pool_fixed_amount_schedule SET effective_until = clock_timestamp() - interval '1 minute' WHERE pariwar_id = $1 AND version = 1`, [t.p]);
    await w.td.pool.query(`UPDATE pool_fixed_amount_schedule SET effective_from = clock_timestamp() - interval '1 minute' WHERE pariwar_id = $1 AND version = 2`, [t.p]);
    expect(await refused(w.approve(t.other.client, t.p, over, { emergency: true }))).toBe('pool.fixed_amount_proposal_overtaken');
    expect((await see(t.other, t.p)).last_closed).toMatchObject({ outcome: 'overtaken' });
    const missing = await w.approve(t.other.client, t.p, randomUUID());
    expect([missing.statusCode, codeOf(missing)]).toEqual([404, 'pool.fixed_amount_proposal_not_found']);
  });

  // ── AC 14: looking ──
  it('⭐⭐ someone who approves drives but is not a trustee sees the page and may do nothing, and leaves no denial line', async () => {
    const t = await w.two();
    await w.enter(t.one.client, t.p, 'first', null);
    const admin = await w.holder(t.p, 'pariwar_admin', 'Admin');
    const superAdmin = await w.holder(t.p, 'super_admin', 'Super');
    const from = w.td.auditSink.events.length;
    for (const who of [admin, superAdmin]) expect(await see(who, t.p)).toMatchObject({ can_act: false, waiting: { fixed_amount: 310, approve_block: null } });
    expect(await see(t.other, t.p)).toMatchObject({ can_act: true });
    expect(w.td.auditSink.events.slice(from).filter((e) => e.type === 'authz.denied')).toEqual([]);
  });

  it('401 without a session, 404 without a role in the Pariwar, 403 without either key', async () => {
    const p = await w.pariwar();
    expect((await w.view(makeClient(w.app), p)).statusCode).toBe(401);
    expect((await w.view((await w.signIn()).client, p)).statusCode).toBe(404);
    const denied = await w.view((await w.holder(p, 'helpline_operator')).client, p);
    expect([denied.statusCode, codeOf(denied)]).toEqual([403, 'authz.forbidden']);
  });

  // ── AC 16: a code for an emergency, for both people ──
  it('⭐⭐ entering and approving an emergency each need a code; the plain approval refuses an emergency, which still waits', async () => {
    const t = await w.two();
    await w.decide(t, 'first', null); // no code for a first amount, or a new Pariwar could not set one
    const noCode = await w.enter(t.one.client, t.p, 'emergency', 1);
    expect([noCode.statusCode, codeOf(noCode)]).toEqual([403, 'auth.step_up_required']);
    await w.elevate(t.one.client);
    const id = w.idOf(await w.enter(t.one.client, t.p, 'emergency', 1));
    const still = await w.approve(t.other.client, t.p, id, { emergency: true });
    expect([still.statusCode, codeOf(still)]).toEqual([403, 'auth.step_up_required']);
    const wrong = await w.approve(t.other.client, t.p, id);
    expect([wrong.statusCode, codeOf(wrong)]).toEqual([409, 'pool.fixed_amount_wrong_approval']);
    expect((await see(t.other, t.p)).waiting?.proposal_id).toBe(id);
    await w.elevate(t.other.client);
    expect((await w.approve(t.other.client, t.p, id, { emergency: true })).statusCode).toBe(201);
    // And the other way round: a normal change is not approved by the emergency act.
    const normal = w.idOf(await w.enter(t.one.client, t.p, 'standard', 2));
    const other = await w.approve(t.other.client, t.p, normal, { emergency: true });
    expect([other.statusCode, codeOf(other)]).toEqual([409, 'pool.fixed_amount_wrong_approval']);
  });

  it('⭐ an emergency is withdrawn without a code', async () => {
    const t = await w.two({ elevated: true });
    await w.decide(t, 'first', null);
    const id = w.idOf(await w.enter(t.one.client, t.p, 'emergency', 1));
    const third = await w.holder(t.p, 'trustee_panel', 'Trustee Three'); // never elevated
    expect((await w.withdraw(third.client, t.p, id)).statusCode).toBe(200);
  });

  // ── Stories 10.13, 8.15: what is planned ──
  it('⭐ `upcoming` appears at the approval; one cancelled before it began leaves it but stays in the history; the page said so first', async () => {
    const t = await w.two({ elevated: true });
    expect((await see(t.one, t.p)).upcoming).toBeNull();
    await w.decide(t, 'first', null, { fixed_amount: 500 });
    await w.decide(t, 'standard', 1, { fixed_amount: 640, requested_from: inDays(400) });
    expect(await see(t.one, t.p)).toMatchObject({ effective_amount: 500, upcoming: { fixed_amount: 640, change_type: 'standard' } });
    const id = w.idOf(await w.enter(t.one.client, t.p, 'emergency', 2));
    expect((await see(t.other, t.p)).waiting?.cancels.map((c) => c.fixed_amount)).toEqual([640]);
    expect((await w.approve(t.other.client, t.p, id, { emergency: true })).statusCode).toBe(201);
    const after = await see(t.one, t.p);
    expect([after.effective_amount, after.upcoming]).toEqual([750, null]);
    const moot = after.schedule.find((e) => e.fixed_amount === 640)!;
    expect(moot.effective_until).toBe(moot.effective_from);
  });

  // ── Story 11b.24: a stale page ──
  it.each(['standard', 'emergency'] as const)('⭐⭐ enter %s: a STALE version is a 409, with one rejected event and nothing written', async (kind) => {
    const t = await w.two({ elevated: true });
    await w.decide(t, 'first', null);
    await w.decide(t, 'standard', 1);
    const before = await w.stored(t.p);
    expect((await see(t.one, t.p)).effective_version).toBe(1); // ⚠ the version IN FORCE is not the newest
    for (const stale of [1, null, 3]) {
      const got = w.since(t.p);
      const res = await w.enter(t.one.client, t.p, kind, stale);
      expect([res.statusCode, codeOf(res)]).toEqual([409, 'pool.fixed_amount_version_conflict']);
      expect(got()).toEqual({ audits: [['rejected', 'PoolFixedAmountVersionConflictError']], hooks: [] });
    }
    expect(await w.stored(t.p)).toEqual(before);
    expect((await w.enter(t.one.client, t.p, kind, 2)).statusCode).toBe(201); // the control
  });

  it.each(['first', 'standard', 'emergency'] as const)('enter %s: a missing version, reason or amount is a 400 that names it, and nothing is written', async (kind) => {
    const t = await w.two({ elevated: true });
    for (const [field, res] of [
      ['expected_version', await w.enter(t.one.client, t.p, kind, undefined)],
      ['reason', await w.enter(t.one.client, t.p, kind, null, { body: { reason: '  ' } })],
      ['fixed_amount', await w.enter(t.one.client, t.p, kind, null, { body: { fixed_amount: 0 } })],
    ] as const) {
      expect(res.statusCode, field).toBe(400);
      expect(res.body).toContain(field);
    }
    expect((await w.stored(t.p)).changes).toEqual([]);
  });

  // ── Stories 11b.24, 11b.18: every act keeps its promises about retries and lost answers ──
  it.each(ACTS)('⭐⭐ %s: the COMMIT landed and only its answer was lost — the normal answer, its event and its notification; the key replays it', async (act) => {
    const r = await ready(act);
    const got = w.since(r.p);
    const key = randomUUID();
    commit.armed = 'lost';
    const res = await r.send({ key });
    expect(commit.armed).toBeNull();
    expect(res.statusCode, res.body).toBe(statusOf(act));
    const after = await w.stored(r.p);
    expect(got()).toEqual({ audits: [[r.landed.event, null]], hooks: r.landed.hook });
    expect((await r.send({ key })).json()).toEqual(res.json());
    expect(await w.stored(r.p)).toEqual(after);
  });

  it.each(ACTS)('⭐ %s: a COMMIT that was undone is still an error — nothing stored, no event, no notification; the key is free', async (act) => {
    const r = await ready(act);
    const [before, got] = [await w.stored(r.p), w.since(r.p)];
    const key = randomUUID();
    commit.armed = 'undone';
    expect((await r.send({ key })).statusCode).toBe(500);
    expect(await w.stored(r.p)).toEqual(before);
    expect(got()).toEqual(nothing);
    expect((await r.send({ key })).statusCode).toBe(statusOf(act));
  });

  it.each(ACTS)('⭐⭐ %s: Postgres cannot be asked either — a 503, ⛔ nothing claimed, and the key is ⛔ not freed', async (act) => {
    const r = await ready(act);
    const got = w.since(r.p);
    const ask = w.deps.pool.query.bind(w.deps.pool) as (...args: unknown[]) => unknown;
    const unreachable = vi.spyOn(w.deps.pool, 'query').mockImplementation(((...args: unknown[]) =>
      String(args[0]).includes('pg_xact_status') ? Promise.reject(new Error('unreachable (test)')) : ask(...args)) as never);
    commit.armed = 'lost';
    const key = randomUUID();
    const res = await r.send({ key }).finally(() => unreachable.mockRestore());
    expect([res.statusCode, codeOf(res)]).toEqual([503, 'pool.fixed_amount_outcome_unknown']);
    expect(got()).toEqual(nothing);
    const after = await w.stored(r.p); // it had landed, and its answer with it: the retry reads that answer
    expect((await r.send({ key })).statusCode).toBe(statusOf(act));
    expect(await w.stored(r.p)).toEqual(after);
  });

  it.each(ACTS)('⭐⭐ %s: the same key twice returns the first answer — one change, one event, one notification', async (act) => {
    const r = await ready(act);
    const got = w.since(r.p);
    const key = randomUUID();
    const first = await r.send({ key });
    const after = await w.stored(r.p);
    const retry = await r.send({ key });
    expect([first.statusCode, retry.statusCode]).toEqual([statusOf(act), statusOf(act)]);
    expect(retry.json()).toEqual(first.json());
    expect(got()).toEqual({ audits: [[r.landed.event, null]], hooks: r.landed.hook });
    expect(await w.stored(r.p)).toEqual(after);
    // Without the key the same request is refused: the replay came from the key and nothing else.
    expect((await r.send()).statusCode).toBe(409);
  });

  // Code review 2026-12-27. The key is NOT tied to the body (`optional-idempotency.ts`, its header): pinned so a change is seen.
  it.each(['first', 'standard', 'emergency'] as const)('enter %s: the same key with a DIFFERENT body gets the first answer, and the second change is not entered', async (kind) => {
    const t = await w.two({ elevated: true });
    if (kind !== 'first') await w.decide(t, 'first', null);
    const version = kind === 'first' ? null : 1;
    const key = randomUUID();
    const first = await w.enter(t.one.client, t.p, kind, version, { key });
    const [after, got] = [await w.stored(t.p), w.since(t.p)];
    const other = await w.enter(t.one.client, t.p, kind, version, { key, body: { fixed_amount: 999 } });
    expect([other.statusCode, other.json()]).toEqual([201, first.json()]);
    expect(got()).toEqual(nothing);
    expect(await w.stored(t.p)).toEqual(after);
  });

  it.each(ACTS)('%s: a bad key from a trustee with no display name is the 400, with no event; with a usable key the name is what refuses, audited', async (act) => {
    const r = await ready(act);
    await w.td.pool.query('UPDATE users SET display_name = NULL WHERE id = $1', [r.actor.userId]);
    const [before, got] = [await w.stored(r.p), w.since(r.p)];
    const bad = await r.send({ key: ' ' });
    expect([bad.statusCode, codeOf(bad)]).toEqual([400, 'pool.fixed_amount_idempotency_key_invalid']);
    expect(got()).toEqual(nothing);
    const good = await r.send({ key: randomUUID() });
    expect([good.statusCode, codeOf(good)]).toEqual([409, 'admin.display_name_missing']);
    expect(got()).toEqual({ audits: [['rejected', 'AdminDisplayNameMissingError']], hooks: [] });
    expect(await w.stored(r.p)).toEqual(before);
  });

  it.each(ACTS)('⭐ %s: 401 without a session, 404 without a role, 403 without the key — with a fresh key and with one that already holds an answer', async (act) => {
    const r = await ready(act);
    const noRole = await w.signIn('No Grant');
    const helpline = await w.holder(r.p, 'helpline_operator', 'Helpline Op');
    const denied = async (key: string) => {
      const before = await w.stored(r.p);
      expect((await r.send({ key, client: makeClient(w.app) })).statusCode).toBe(401);
      expect((await r.send({ key, client: noRole.client })).statusCode).toBe(404);
      const res = await r.send({ key, client: helpline.client });
      // ⚠ The CODE too: the emergency routes' step-up gate also answers 403, and this leg must fail if the permission check is removed.
      expect([res.statusCode, codeOf(res)]).toEqual([403, 'authz.forbidden']);
      expect(await w.stored(r.p)).toEqual(before);
    };
    await denied(randomUUID());
    const key = randomUUID();
    const first = await r.send({ key });
    expect(first.statusCode).toBe(statusOf(act));
    await denied(key);
    expect((await r.send({ key })).json()).toEqual(first.json()); // the control: the person who did it still gets the first answer
  });

  it.each(ACTS)('%s: bad and busy keys are refused with no event; a recorded answer is kept for about 24 hours', async (act) => {
    const r = await ready(act);
    const [before, got] = [await w.stored(r.p), w.since(r.p)];
    for (const bad of [' ', 'a, b', 'k'.repeat(256)]) {
      const res = await r.send({ key: bad });
      expect([res.statusCode, codeOf(res)]).toEqual([400, 'pool.fixed_amount_idempotency_key_invalid']);
    }
    const store = idempotency.createKeyedStore(w.td.pool);
    const busy = randomUUID();
    await store.claim(r.key(busy), 60);
    const res = await r.send({ key: busy });
    expect([res.statusCode, codeOf(res)]).toEqual([409, 'pool.fixed_amount_idempotency_in_progress']);
    expect(got()).toEqual(nothing);
    expect(await w.stored(r.p)).toEqual(before);

    const key = randomUUID();
    expect((await r.send({ key })).statusCode).toBe(statusOf(act));
    const row = await store.inspect(r.key(key));
    expect(row?.status).toBe('completed');
    const hoursLeft = ((row?.expiresAt.getTime() ?? 0) - Date.now()) / 3_600_000;
    expect(hoursLeft).toBeGreaterThan(23);
    expect(hoursLeft).toBeLessThanOrEqual(24.1);
  });

  it('⭐ a refused attempt frees its key; one key never answers for another act, or for another change', async () => {
    const t = await w.two({ elevated: true });
    const key = randomUUID();
    expect((await w.enter(t.one.client, t.p, 'first', 9, { key })).statusCode).toBe(409); // stale
    const id = w.idOf(await w.enter(t.one.client, t.p, 'first', null, { key })); // the same key, corrected
    expect((await w.approve(t.one.client, t.p, id, { key })).statusCode).toBe(409); // the same person
    expect((await w.approve(t.other.client, t.p, id, { key })).statusCode).toBe(201);
    const second = w.idOf(await w.enter(t.one.client, t.p, 'standard', 1, { key }));
    expect(second).not.toBe(id);
    const approved = await w.approve(t.other.client, t.p, second, { key });
    expect((approved.json() as { proposal_id: string }).proposal_id).toBe(second);
    const third = w.idOf(await w.enter(t.one.client, t.p, 'emergency', 2, { key }));
    expect((await w.withdraw(t.one.client, t.p, third, { key })).json()).toEqual({ proposal_id: third, fixed_amount: 750 });
    expect((await w.stored(t.p)).changes).toEqual(['first:approved', 'standard:approved', 'emergency:withdrawn']);
  });

  it('⭐⭐ two approvals sent together: exactly one 201, one amount, one notification', async () => {
    const t = await w.two();
    const third = await w.holder(t.p, 'trustee_panel', 'Trustee Three');
    const id = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    const got = w.since(t.p);
    const res = await Promise.all([t.other, third].map((x) => w.approve(x.client, t.p, id, { key: randomUUID() })));
    expect(res.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    expect(codeOf(res.find((r) => r.statusCode === 409)!)).toBe('pool.fixed_amount_proposal_settled');
    expect((await w.stored(t.p)).amounts).toEqual([310]);
    expect(got().hooks).toEqual([[310, 'queued']]);
  });

  // ── AC 18 ──
  it('⭐ the STORED audit rows say what each act was (`action`), which is all that can be read back', async () => {
    const app = await buildServer({ ...w.deps, auditSink: createAuditLogSink(w.deps.servicePool) });
    try {
      const p = await w.pariwar();
      const [one, other] = [await w.holder(p, 'trustee_panel', 'One', app), await w.holder(p, 'trustee_panel', 'Two', app)];
      for (const x of [one, other]) await w.elevate(x.client);
      const t = { p, one, other };
      const actions = async () =>
        (await w.td.pool.query<{ action: string }>(`SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'admin_pool_fixed_amount.%' ORDER BY seq`, [p])).rows.map((r) =>
          r.action.replace('admin_pool_fixed_amount.', ''),
        );
      // ⚠ The sink writes after the answer: wait for each act's rows before the next, or two acts can be stored in either order.
      const expected: string[] = [];
      const settle = async (...more: string[]) => {
        expected.push(...more);
        await expect.poll(async () => [...(await actions())].sort(), { timeout: 10_000 }).toEqual([...expected].sort());
      };
      await w.decide(t, 'first', null);
      await settle('entered', 'first');
      await w.decide(t, 'standard', 1);
      await settle('entered', 'schedule');
      await w.decide(t, 'emergency', 2);
      await settle('entered', 'emergency');
      const id = w.idOf(await w.enter(one.client, p, 'standard', 3));
      await w.approve(one.client, p, id); // refused: the same person
      await w.withdraw(one.client, p, id);
      await settle('entered', 'rejected', 'withdrawn');
    } finally {
      await app.close();
    }
  });
});
