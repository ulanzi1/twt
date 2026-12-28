// The first contribution amount, and the line on every console page, over HTTP — Story 7.20 (`2026-12-26-670`, `2026-12-28-696`, `-697`) as
// changed by Story 7.21 (AC 9, 15; `2026-12-29-707`): two trustees set a first amount, and the line also names the changes that wait.
// Every act's retries, lost answers and refusals are in `fixed-amount.spec.ts`; the refused drive in `claims/cycle-freeze.spec.ts`.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase, makeClient } from '../_setup.js';
import { amountWorld, codeOf, inDays, type AmountWorld, type Client } from './_world.js';

interface Missing {
  items: { pariwar_id: string; display_name: string; can_set: boolean }[];
  limit: number;
  truncated: boolean;
  waiting: { pariwar_id: string; display_name: string; proposal_id: string; fixed_amount: number; expires_at: string }[];
}
const MISSING = '/api/v1/admin/pool-fixed-amount/missing';

describe.skipIf(!hasDatabase)('the first contribution amount and the line on every page, over HTTP (live DB)', { timeout: 60_000 }, () => {
  let w: AmountWorld;
  beforeAll(async () => {
    w = await amountWorld();
  });
  afterAll(() => w.close());

  const missing = async (client: Client, query = ''): Promise<Missing> => {
    const res = await client.inject({ method: 'GET', url: MISSING + query });
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as Missing;
  };

  it('⭐ in force at the approval, with only an amount and a reason given', async () => {
    const t = await w.two();
    const res = await w.decide(t, 'first', null);
    expect(res.json()).toMatchObject({ entry: { version: 1, fixed_amount: 310, change_type: 'standard', effective_until: null, created_by_actor: t.one.userId } });
    expect((await w.view(t.one.client, t.p)).json()).toMatchObject({ effective_amount: 310, effective_version: 1 });
  });

  it('⭐ with an amount in force a first amount is a 409, and with none a change is: nothing is entered', async () => {
    const t = await w.two({ elevated: true });
    for (const kind of ['standard', 'emergency'] as const) {
      const res = await w.enter(t.one.client, t.p, kind, null);
      expect([res.statusCode, codeOf(res)], kind).toEqual([409, 'pool.fixed_amount_version_conflict']);
    }
    await w.decide(t, 'first', null);
    for (const version of [1, null, 2]) {
      const res = await w.enter(t.one.client, t.p, 'first', version, { body: { fixed_amount: 900 } });
      expect([res.statusCode, codeOf(res)]).toEqual([409, 'pool.fixed_amount_version_conflict']);
    }
    expect(await w.stored(t.p)).toEqual({ amounts: [310], records: [], changes: ['first:approved'] });
  });

  it('⭐ two changes planned ahead do not lock a Pariwar out, and neither comes back afterwards', async () => {
    const t = await w.two();
    // Such rows can only be older than Story 7.21: with nothing in force, only a first amount can be entered now.
    for (const [i, d] of [95, 125].entries()) {
      await w.td.pool.query(
        `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, effective_until, change_type, created_by_actor) VALUES ($1, $2, 700, $3, $4, 'standard', 'old')`,
        [t.p, i + 1, inDays(d), i === 0 ? inDays(125) : null],
      );
    }
    expect((await w.enter(t.one.client, t.p, 'first', null)).statusCode).toBe(409); // the page had not seen them
    await w.decide(t, 'first', 2);
    expect((await w.view(t.one.client, t.p)).json()).toMatchObject({ effective_amount: 310, upcoming: null });
  });

  it('⭐ two trustees enter a first amount at the same moment: one 201, one 409, one change', async () => {
    const t = await w.two();
    const res = await Promise.all([t.one, t.other].map((x, i) => w.enter(x.client, t.p, 'first', null, { key: randomUUID(), body: { fixed_amount: 310 + i } })));
    expect(res.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    expect(codeOf(res.find((r) => r.statusCode === 409)!)).toBe('pool.fixed_amount_already_waiting');
    expect((await w.stored(t.p)).changes).toEqual(['first:open']);
  });

  it('a date, or an amount outside the limits, is a 400 and enters nothing', async () => {
    const t = await w.two();
    for (const body of [{ requested_from: null }, { effective_from: inDays(1) }, { fixed_amount: 0 }, { fixed_amount: 310.5 }, { fixed_amount: 10_000_001 }, { fixed_amount: '310' }]) {
      expect((await w.enter(t.one.client, t.p, 'first', null, { body })).statusCode, JSON.stringify(body)).toBe(400);
    }
    expect((await w.stored(t.p)).changes).toEqual([]);
  });

  // ── the line on every console page: Pariwars with no amount ──

  it('⭐⭐ who sees a Pariwar with no amount: a trustee there, someone who approves drives there, a global holder; no 403 and no denial line', async () => {
    const [empty, set, elsewhere] = [await w.pariwar('Asha'), await w.two({ name: 'Deep' }), await w.pariwar('Kiran')];
    await w.decide(set, 'first', null);
    const trustee = await w.holder(empty);
    await w.grant(trustee.userId, set.p, 'trustee_panel');
    // ⭐ A Pariwar Admin holds `cycle.freeze` ALONE since Story 7.21: the case that no test could show in 7.20.
    const admin = await w.holder(empty, 'pariwar_admin');
    const other = await w.holder(elsewhere);
    const nobody = await w.signIn('No Role');
    const helpline = await w.holder(empty, 'helpline_operator');
    const global = await w.holder(elsewhere, 'super_admin', 'Super Admin'); // ONE row, in ONE Pariwar

    const from = w.td.auditSink.events.length;
    const none = { limit: 500, truncated: false, waiting: [] };
    // One Pariwar with an amount and one without, in the same read: only the second.
    expect(await missing(trustee.client)).toEqual({ items: [{ pariwar_id: empty, display_name: 'Asha', can_set: true }], ...none });
    expect(await missing(admin.client)).toEqual({ items: [{ pariwar_id: empty, display_name: 'Asha', can_set: false }], ...none });
    expect((await missing(other.client)).items.map((i) => i.pariwar_id)).toEqual([elsewhere]);
    for (const c of [nobody.client, helpline.client]) expect(await missing(c)).toEqual({ items: [], ...none });

    // ⭐ A Super Admin holds the KEY everywhere and can set the amount nowhere, not even where their role is.
    const all = (await missing(global.client)).items.filter((i) => [empty, set.p, elsewhere].includes(i.pariwar_id));
    expect(Object.fromEntries(all.map((i) => [i.pariwar_id, i.can_set]))).toEqual({ [empty]: false, [elsewhere]: false });
    expect(w.td.auditSink.events.slice(from).filter((e) => e.type === 'authz.denied')).toEqual([]);
    expect((await makeClient(w.app).inject({ method: 'GET', url: MISSING })).statusCode).toBe(401);
  });

  it('⭐ a Pariwar whose first amount is only ENTERED is still listed; right after the approval it is not', async () => {
    const t = await w.two();
    const id = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    expect((await missing(t.one.client)).items.map((i) => i.pariwar_id)).toEqual([t.p]);
    await w.approve(t.other.client, t.p, id);
    expect((await missing(t.one.client)).items).toEqual([]);
  });

  it('⭐ "in force" and "until when" are asked of the database, not of this server: the app clock an hour behind changes nothing', async () => {
    const t = await w.two();
    await w.decide(t, 'first', null);
    const id = w.idOf(await w.enter(t.one.client, t.p, 'standard', 1));
    // 168 hours less 30 minutes ago... and then 168 hours ago: a clock an hour behind would still show it.
    await w.td.pool.query(`UPDATE pool_fixed_amount_proposals SET entered_at = clock_timestamp() - interval '168 hours' WHERE proposal_id = $1`, [id]);
    const real = Date.now;
    const RealDate = globalThis.Date;
    class SlowDate extends RealDate {
      constructor(...args: [] | [number | string | Date]) {
        if (args.length === 0) super(real() - 3_600_000);
        else super(args[0]);
      }
    }
    globalThis.Date = SlowDate as DateConstructor;
    try {
      expect(await missing(t.other.client)).toMatchObject({ items: [], waiting: [] });
    } finally {
      globalThis.Date = RealDate;
    }
  });

  it('a cut-off list says so, and never cuts the changes that wait', async () => {
    const [one, two] = [await w.two({ name: 'One' }), await w.two({ name: 'Two' })];
    await w.grant(one.other.userId, two.p, 'trustee_panel');
    for (const t of [one, two]) await w.enter(t.one.client, t.p, 'first', null);
    const cut = await missing(one.other.client, '?limit=1');
    expect([cut.items.length, cut.limit, cut.truncated, cut.waiting.length]).toEqual([1, 1, true, 2]);
    expect((await missing(one.other.client, '?limit=2')).truncated).toBe(false);
    for (const bad of ['?limit=0', '?limit=501', '?x=1']) expect((await one.other.client.inject({ method: 'GET', url: MISSING + bad })).statusCode).toBe(400);
  });

  // ── the line on every console page: changes that wait (Story 7.21, AC 15) ──

  it('⭐⭐ a change that waits is shown to the OTHER trustees of that Pariwar, and to nobody else', async () => {
    const t = await w.two({ name: 'Asha' });
    const elsewhere = await w.two({ name: 'Kiran' });
    const id = w.idOf(await w.enter(t.one.client, t.p, 'first', null));
    const admin = await w.holder(t.p, 'pariwar_admin');
    const superAdmin = await w.holder(t.p, 'super_admin');
    const third = await w.holder(t.p, 'trustee_panel');
    const shown = (await missing(t.other.client)).waiting;
    expect(shown).toEqual([{ pariwar_id: t.p, display_name: 'Asha', proposal_id: id, fixed_amount: 310, expires_at: expect.any(String) as string }]);
    const enteredAt = (await w.td.pool.query<{ t: Date }>('SELECT entered_at AS t FROM pool_fixed_amount_proposals WHERE proposal_id = $1', [id])).rows[0]!.t;
    expect(Date.parse(shown[0]!.expires_at) - enteredAt.getTime()).toBe(168 * 3_600_000);
    expect((await missing(third.client)).waiting).toEqual(shown);
    for (const who of [t.one, elsewhere.one, admin, superAdmin]) expect((await missing(who.client)).waiting).toEqual([]);
    // A trustee whose role there was removed is not told either.
    await w.revoke(third.userId, t.p);
    expect((await missing(third.client)).waiting).toEqual([]);
  });

  it('⭐⭐ it goes once the change is approved, withdrawn, too old or overtaken — and a new one shows again', async () => {
    const t = await w.two({ elevated: true });
    const waits = async () => (await missing(t.other.client)).waiting.map((x) => x.proposal_id);
    const enter = async (kind: 'first' | 'standard' | 'emergency', version: number | null) => w.idOf(await w.enter(t.one.client, t.p, kind, version));
    let id = await enter('first', null);
    expect(await waits()).toEqual([id]);
    await w.withdraw(t.one.client, t.p, id);
    expect(await waits()).toEqual([]);
    id = await enter('first', null);
    await w.td.pool.query(`UPDATE pool_fixed_amount_proposals SET entered_at = entered_at - interval '168 hours' WHERE proposal_id = $1`, [id]);
    expect(await waits()).toEqual([]);
    id = await enter('first', null);
    expect(await waits()).toEqual([id]);
    await w.approve(t.other.client, t.p, id);
    expect(await waits()).toEqual([]);
    await w.decide(t, 'standard', 1);
    id = await enter('emergency', 2);
    expect(await waits()).toEqual([id]);
    // The planned change starts by itself.
    await w.td.pool.query(`UPDATE pool_fixed_amount_schedule SET effective_until = clock_timestamp() - interval '1 minute' WHERE pariwar_id = $1 AND version = 1`, [t.p]);
    await w.td.pool.query(`UPDATE pool_fixed_amount_schedule SET effective_from = clock_timestamp() - interval '1 minute' WHERE pariwar_id = $1 AND version = 2`, [t.p]);
    expect(await waits()).toEqual([]);
  });
});
