// pool_fixed_amount_proposals — migration 0269 + RLS policy regression (Story 7.21, code review R3; checklist family 5). FORCE RLS, the two
// policies, positive / negative reads, the fail-closed probes, cross-tenant writes, the grants — PLUS what 0269 adds around the table: one open
// change per Pariwar, an amount that can only name an approval of ITS Pariwar (composite FK), one amount per approval, and every CHECK.
//
// ⚠ EACH LAYER ALONE. The guard trigger runs BEFORE the policy's WITH CHECK, and it refuses another Pariwar's row first: a plain cross-tenant
// INSERT is refused even with the policy gone. So the policy is asked with the triggers off (`withoutTriggers`, this transaction only), and
// every refusal is named: its code, and its constraint or its message. Each has a control that passes.
//
// The guards themselves, and what the domain does, are in `../pool/fixed-amount-proposals.spec.ts`. Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppRoleNoScope, enterAppScope, seedRoleGrant } from '../_helpers.js';
import { type Client, expectAccepted, expectPgError, onFreshBackend } from './_field-worker-login-shared.js';

const TABLE = 'pool_fixed_amount_proposals';

/** The columns a test changes; the rest make a first amount that waits. Values are SQL text, so that the instants are the database's. */
type Row = Partial<Record<
  | 'kind' | 'fixed_amount' | 'requested_from' | 'reason' | 'base_version' | 'in_force_version' | 'entered_by_actor_id' | 'entered_by_display' | 'entered_at'
  | 'approved_by_actor_id' | 'approved_by_display' | 'approved_at' | 'closed_at' | 'close_reason' | 'closed_by_actor_id' | 'closed_by_display',
  string
>>;
const WAITING: Row = { kind: "'first'", fixed_amount: '310', reason: "'reserve adequacy'", entered_by_actor_id: "'one'", entered_by_display: "'Trustee One'", entered_at: 'now()' };
const APPROVED: Row = { approved_by_actor_id: "'two'", approved_by_display: "'Trustee Two'", approved_at: 'now()' };
const WITHDRAWN: Row = { closed_at: 'now()', close_reason: "'withdrawn'", closed_by_actor_id: "'two'", closed_by_display: "'Trustee Two'" };
const EXPIRED: Row = { closed_at: 'now()', close_reason: "'expired'" };
const CHANGE: Row = { kind: "'standard'", base_version: '1', in_force_version: '1' };

const insertSql = (over: Row): string => {
  const row = { ...WAITING, ...over };
  return `INSERT INTO ${TABLE} (pariwar_id, ${Object.keys(row).join(', ')}) VALUES ($1, ${Object.values(row).join(', ')})`;
};
/** One row, as whatever role is set. ⚠ ⛔ No RETURNING: it also asks the SELECT policy, which refuses with the same words, so a write policy
 *  that lets everything in would not be seen. */
const insert = (client: Client, pariwarId: string, over: Row = {}) => client.query(insertSql(over), [pariwarId]);
const seed = async (client: Client, pariwarId: string, over: Row = {}): Promise<string> =>
  (await client.query<{ proposal_id: string }>(`${insertSql(over)} RETURNING proposal_id`, [pariwarId])).rows[0]!.proposal_id;
const seen = async (client: Client): Promise<string[]> => (await client.query<{ proposal_id: string }>(`SELECT proposal_id FROM ${TABLE}`)).rows.map((r) => r.proposal_id);

/** Turn this transaction's triggers off, as the login role. ⛔ Not `ALTER TABLE … DISABLE TRIGGER`: that locks the table for every other test.
 *  ⚠ It also turns the foreign keys off. Row security, the CHECKs and the unique indexes stay. */
const withoutTriggers = (client: Client) => client.query(`SET LOCAL session_replication_role = 'replica'`);

const RLS = { code: '42501', message: expect.stringMatching(/new row violates row-level security policy/) };
const DENIED = { code: '42501', message: expect.stringMatching(/permission denied/) };
const GUARD = { code: '23000', message: expect.stringMatching(/pool_fixed_amount_proposals_guard: only a trustee_panel account at this Pariwar/) };

describe.skipIf(!hasDatabase)(`${TABLE} — migration 0269 + RLS policy regression`, { timeout: 20_000 }, () => {
  setupLiveDb();

  // ── row security ──
  it('FORCE RLS, and exactly the two tenant policies for the app role, reading and writing by the same rule', async () => {
    const { client } = getTx();
    const cls = await client.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = $1::regclass`, [TABLE]);
    expect(cls.rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
    const pol = await client.query<{ cmd: string; permissive: string; roles: string; qual: string; with_check: string | null }>(
      `SELECT cmd, permissive, roles::text, qual, with_check FROM pg_policies WHERE tablename = $1 ORDER BY cmd`,
      [TABLE],
    );
    expect(pol.rows.map((r) => [r.cmd, r.permissive, r.roles])).toEqual([['ALL', 'PERMISSIVE', '{twt_app}'], ['SELECT', 'PERMISSIVE', '{twt_app}']]);
    const [all, select] = pol.rows;
    expect(all!.with_check).toBe(all!.qual);
    expect(select!.qual).toBe(all!.qual);
  });

  it('positive + negative: scope A shows only A`s change, scope B only B`s', async () => {
    const { client } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const inA = await seed(client, a);
    const inB = await seed(client, b);
    await enterAppScope(client, a);
    expect(await seen(client)).toEqual([inA]);
    await enterAppScope(client, b);
    expect(await seen(client)).toEqual([inB]);
  });

  it('fail-closed: with an EMPTY scope the app role sees no row, changes none and writes none', async () => {
    const { client } = getTx();
    const a = randomUUID();
    const id = await seed(client, a);
    await withoutTriggers(client);
    await enterAppRoleNoScope(client);
    await client.query(`SELECT set_config('app.pariwar_id', '', true)`);
    expect(await seen(client)).toEqual([]);
    expect((await client.query(`UPDATE ${TABLE} SET closed_at = now(), close_reason = 'expired' WHERE proposal_id = $1`, [id])).rowCount).toBe(0);
    await expectPgError(client, () => insert(client, randomUUID()), RLS);
  });

  it('fail-closed: on a connection where a scope was NEVER set, the same', async () => {
    await onFreshBackend(async (client) => {
      const a = randomUUID();
      await seed(client, a);
      await withoutTriggers(client);
      await enterAppRoleNoScope(client as never);
      expect((await client.query<{ s: string | null }>(`SELECT current_setting('app.pariwar_id', true) AS s`)).rows[0]!.s).toBeNull();
      expect(await seen(client)).toEqual([]);
      await expectPgError(client, () => insert(client, randomUUID()), RLS);
    });
  });

  it('⭐⭐ another Pariwar`s change cannot be ENTERED: the policy refuses it by itself, and the guard does too', async () => {
    const { client, tx } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    // A trustee of BOTH: the only thing wrong is the scope.
    const both = await seedRoleGrant(tx, a, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: a });
    await seedRoleGrant(tx, b, { userId: both, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: b });
    const by: Row = { entered_by_actor_id: `'${both}'` };
    await client.query('SAVEPOINT guarded');
    await enterAppScope(client, a);
    await expectPgError(client, () => insert(client, b, by), GUARD);
    await expectAccepted(client, () => insert(client, a, by));
    await client.query('ROLLBACK TO SAVEPOINT guarded'); // back to the login role, which alone may turn the triggers off
    await withoutTriggers(client);
    await enterAppScope(client, a);
    await expectPgError(client, () => insert(client, b, by), RLS);
    await expectAccepted(client, () => insert(client, a, by));
  });

  it('⭐⭐ another Pariwar`s change cannot be approved or closed: the row is not there for the app role', async () => {
    const { client } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const inA = await seed(client, a);
    const inB = await seed(client, b);
    await withoutTriggers(client);
    await enterAppScope(client, a);
    for (const set of [`approved_by_actor_id = 'two', approved_by_display = 'T', approved_at = now()`, `closed_at = now(), close_reason = 'expired'`]) {
      const act = (id: string) => client.query(`UPDATE ${TABLE} SET ${set} WHERE proposal_id = $1`, [id]);
      expect((await act(inB)).rowCount, set).toBe(0);
      await expectAccepted(client, () => act(inA));
    }
    await expectPgError(client, () => client.query(`UPDATE ${TABLE} SET pariwar_id = $2 WHERE proposal_id = $1`, [inA, b]), DENIED);
  });

  it('⭐ the grants: the app role reads, adds, and updates only the approval and the closing; the service role only reads; nobody deletes', async () => {
    const { client } = getTx();
    const table = async (name: string, role: string) =>
      (await client.query<{ p: string }>(`SELECT privilege_type AS p FROM information_schema.role_table_grants WHERE table_name = $1 AND grantee = $2 ORDER BY 1`, [name, role])).rows.map((r) => r.p);
    const updatable = async (name: string) =>
      (await client.query<{ c: string }>(`SELECT column_name AS c FROM information_schema.role_column_grants WHERE table_name = $1 AND grantee = 'twt_app' AND privilege_type = 'UPDATE' ORDER BY 1`, [name])).rows.map((r) => r.c);
    expect(await table(TABLE, 'twt_app')).toEqual(['INSERT', 'SELECT']);
    expect(await updatable(TABLE)).toEqual(['approved_at', 'approved_by_actor_id', 'approved_by_display', 'close_reason', 'closed_at', 'closed_by_actor_id', 'closed_by_display']);
    expect(await table(TABLE, 'twt_service')).toEqual(['SELECT']);
    // 0269 (e): of a stored amount, only its end.
    expect(await table('pool_fixed_amount_schedule', 'twt_app')).toEqual(['INSERT', 'SELECT']);
    expect(await updatable('pool_fixed_amount_schedule')).toEqual(['effective_until']);
  });

  it('⭐ the tenant index is there, on the Pariwar and when the change was entered', async () => {
    const { client } = getTx();
    const found = await client.query<{ d: string }>(`SELECT indexdef AS d FROM pg_indexes WHERE tablename = $1 AND indexname = 'pool_fixed_amount_proposals_pariwar_entered_idx'`, [TABLE]);
    expect(found.rows.map((r) => r.d.slice(r.d.indexOf('USING')))).toEqual(['USING btree (pariwar_id, entered_at)']);
  });

  // ── what holds whoever writes ──
  it('⭐⭐ one open change per Pariwar: the index refuses a second one, without the domain`s own check', async () => {
    const { client, tx } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const trustee = await seedRoleGrant(tx, a, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: a });
    const by: Row = { entered_by_actor_id: `'${trustee}'` };
    const open = { code: '23505', constraint: 'pool_fixed_amount_proposals_one_open_uq' };
    // As the app role, a trustee, in scope: every other layer lets it pass.
    await client.query('SAVEPOINT app');
    await enterAppScope(client, a);
    await insert(client, a, by);
    await expectPgError(client, () => insert(client, a, by), open);
    await client.query('ROLLBACK TO SAVEPOINT app');
    // As the owner: approved and closed ones do not count, nor does another Pariwar's.
    await seed(client, a, APPROVED);
    await seed(client, a, WITHDRAWN);
    await seed(client, b);
    await seed(client, a);
    await expectPgError(client, () => insert(client, a), open);
  });

  it('⭐⭐ an amount can name only an approval of ITS OWN Pariwar (composite FK), and only once', async () => {
    const { client } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const inA = await seed(client, a, APPROVED);
    // As the owner, whom the guard does not bind: the constraint alone. Each row is closed, so "one open amount" is not what refuses.
    const amount = (pariwarId: string, version: number, proposalId: string | null) =>
      client.query(
        `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, effective_until, change_type, created_by_actor, proposal_id)
         VALUES ($1, $2, 310, now(), now(), 'standard', 'one', $3)`,
        [pariwarId, version, proposalId],
      );
    const fk = { code: '23503', constraint: 'pool_fixed_amount_schedule_proposal_fk' };
    await expectPgError(client, () => amount(b, 1, inA), fk);
    await expectPgError(client, () => amount(a, 1, randomUUID()), fk);
    await expectAccepted(client, () => amount(b, 1, null)); // an amount from before this story names none
    expect((await amount(a, 1, inA)).rowCount).toBe(1);
    await expectPgError(client, () => amount(a, 2, inA), { code: '23505', constraint: 'pool_fixed_amount_schedule_one_per_proposal_uq' });
    // The approval behind an amount cannot be taken away, by the owner either.
    await expectPgError(client, () => client.query(`DELETE FROM ${TABLE} WHERE proposal_id = $1`, [inA]), fk);
  });

  it('the rows that are right pass every CHECK', async () => {
    const { client } = getTx();
    for (const row of [
      {}, APPROVED, WITHDRAWN, EXPIRED, { ...EXPIRED, close_reason: "'overtaken'" },
      { base_version: '3' }, // a first amount, with one planned ahead
      CHANGE, { ...CHANGE, kind: "'emergency'", base_version: '4', requested_from: 'now()' },
      { fixed_amount: '1' }, { fixed_amount: '10000000' }, { reason: "repeat('x', 1000)" },
      { ...APPROVED, entered_at: "now() - interval '168 hours' + interval '1 millisecond'" },
    ] satisfies Row[]) {
      await expectAccepted(client, () => insert(client, randomUUID(), row));
    }
  });

  it.each<[string, Row]>([
    ['kind_ck', { ...CHANGE, kind: "'other'" }],
    ['amount_ck', { fixed_amount: '0' }],
    ['amount_ck', { fixed_amount: '10000001' }],
    ['reason_ck', { reason: "''" }],
    ['reason_ck', { reason: "' x'" }],
    ['reason_ck', { reason: "repeat('x', 1001)" }],
    ['first_ck', { base_version: '1', in_force_version: '1' }],
    ['first_ck', { kind: "'standard'" }],
    ['first_no_date_ck', { requested_from: 'now()' }],
    ['versions_ck', { base_version: '0' }],
    ['versions_ck', { ...CHANGE, base_version: 'NULL' }],
    ['versions_ck', { ...CHANGE, in_force_version: '2' }],
    ['versions_ck', { ...CHANGE, in_force_version: '0' }],
    ['entered_display_ck', { entered_by_display: "' '" }],
    ['approved_group_ck', { ...APPROVED, approved_by_display: 'NULL' }],
    ['approved_group_ck', { ...APPROVED, approved_by_display: "' '" }],
    ['approved_group_ck', { ...APPROVED, approved_by_actor_id: 'NULL' }],
    ['approved_group_ck', { ...APPROVED, approved_at: 'NULL' }],
    ['approver_differs_ck', { ...APPROVED, approved_by_actor_id: "'one'" }],
    ['approved_in_time_ck', { ...APPROVED, entered_at: "now() - interval '168 hours'" }],
    ['approved_in_time_ck', { ...APPROVED, entered_at: "now() + interval '1 millisecond'" }],
    ['close_reason_ck', { ...EXPIRED, close_reason: "'other'" }],
    ['close_pair_ck', { closed_at: 'now()' }],
    ['close_pair_ck', { ...EXPIRED, closed_at: 'NULL' }],
    ['close_actor_ck', { ...WITHDRAWN, closed_by_actor_id: 'NULL' }],
    ['close_actor_ck', { ...WITHDRAWN, closed_by_display: 'NULL' }],
    ['close_actor_ck', { ...WITHDRAWN, closed_by_display: "' '" }],
    ['close_actor_ck', { ...EXPIRED, closed_by_actor_id: "'two'" }],
    ['approved_or_closed_ck', { ...APPROVED, ...EXPIRED }],
  ])('%s refuses %o', async (check, row) => {
    const { client } = getTx();
    await expectPgError(client, () => insert(client, randomUUID(), row), { code: '23514', constraint: `${TABLE}_${check}` });
  });
});
