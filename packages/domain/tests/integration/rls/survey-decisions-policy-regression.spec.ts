// survey_decisions (and the two older poll tables) — migration 0272 + RLS policy regression (Story 7.22; checklist family 5). FORCE RLS, the
// policies, positive / negative reads, the fail-closed probes, cross-tenant writes, the grants — PLUS what 0272 adds: one standing decision per
// poll, a decision that can only name a poll of ITS Pariwar (composite FK), the index the count reads, and every CHECK.
//
// ⚠ EACH LAYER ALONE. The guard trigger runs BEFORE the policy's WITH CHECK and refuses first, so the policy is asked with the triggers off
// (`withoutTriggers`, this transaction only). Every refusal is named, and each has a control that passes.
//
// The guards themselves are in `../surveys/poll-trustees.spec.ts`. Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import { type Client, expectAccepted, expectPgError, onFreshBackend } from './_field-worker-login-shared.js';

const TABLE = 'survey_decisions';
const OPTION = randomUUID();
const ONE = randomUUID();
const TWO = randomUUID();

/** Column → SQL text. */
type Row = Readonly<Record<string, string>>;
const insertSql = (table: string, row: Row) => `INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).join(', ')})`;

const POLL: Row = {
  status: `'published'`,
  published_at: `now() - interval '2 days'`,
  audience_scope: `'members-all'`,
  valid_from: `now() - interval '2 days'`,
  valid_until: `now() - interval '1 day'`,
  created_by_actor_id: `'${ONE}'`,
  writer_actor_ids: `ARRAY['${ONE}']::uuid[]`,
};
/** A poll that has ended, written by the owner. */
async function poll(client: Client, pariwarId: string, over: Row = {}): Promise<string> {
  const id = randomUUID();
  await client.query(insertSql('surveys', { ...POLL, survey_id: `'${id}'`, pariwar_id: `'${pariwarId}'`, ...over }));
  return id;
}
const WAITING: Row = { option_ids: `ARRAY['${OPTION}']::uuid[]`, entered_by_actor_id: `'${ONE}'`, entered_by_display: `'Trustee One'`, entered_at: 'now()' };
const APPROVED: Row = { approved_by_actor_id: `'${TWO}'`, approved_by_display: `'Trustee Two'`, approved_at: 'now()' };
const WITHDRAWN: Row = { withdrawn_by_actor_id: `'${TWO}'`, withdrawn_by_display: `'Trustee Two'`, withdrawn_at: 'now()' };
const OTHER: Row = { option_ids: 'NULL', other_text: `'We wait.'`, other_text_hi: `'हम रुकेंगे।'` };

/** ⚠ ⛔ No RETURNING: it also asks the SELECT policy, so a write policy that lets everything in would not be seen. */
const insert = (client: Client, pariwarId: string, surveyId: string, over: Row = {}) =>
  client.query(insertSql(TABLE, { pariwar_id: `'${pariwarId}'`, survey_id: `'${surveyId}'`, ...WAITING, ...over }));
async function seed(client: Client, pariwarId: string, over: Row = {}): Promise<{ surveyId: string; decisionId: string }> {
  const surveyId = await poll(client, pariwarId);
  const decisionId = randomUUID();
  await insert(client, pariwarId, surveyId, { decision_id: `'${decisionId}'`, ...over });
  return { surveyId, decisionId };
}
const seen = async (client: Client): Promise<string[]> => (await client.query<{ id: string }>(`SELECT decision_id AS id FROM ${TABLE}`)).rows.map((r) => r.id);

/** Turn this transaction's triggers off, as the login role. ⚠ It also turns the foreign keys off. */
const withoutTriggers = (client: Client) => client.query(`SET LOCAL session_replication_role = 'replica'`);

const RLS = { code: '42501', message: expect.stringMatching(/new row violates row-level security policy/) };
const DENIED = { code: '42501', message: expect.stringMatching(/permission denied/) };

describe.skipIf(!hasDatabase)(`${TABLE} — migration 0272 + RLS policy regression`, { timeout: 20_000 }, () => {
  setupLiveDb();

  it('FORCE RLS on the three poll tables, and their policies are for the app role, by the same rule for reading and writing', async () => {
    const { client } = getTx();
    for (const [table, commands] of [[TABLE, ['ALL', 'SELECT']], ['surveys', ['INSERT', 'SELECT', 'UPDATE']], ['survey_responses', ['INSERT', 'SELECT']]] as const) {
      const cls = await client.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = $1::regclass`, [table]);
      expect(cls.rows, table).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
      const pol = await client.query<{ cmd: string; permissive: string; roles: string; qual: string | null; with_check: string | null }>(
        `SELECT cmd, permissive, roles::text, qual, with_check FROM pg_policies WHERE tablename = $1 ORDER BY cmd`,
        [table],
      );
      expect(pol.rows.map((r) => [r.cmd, r.permissive, r.roles]), table).toEqual(commands.map((c) => [c, 'PERMISSIVE', '{twt_app}']));
      expect(new Set(pol.rows.flatMap((r) => [r.qual, r.with_check]).filter((x) => x !== null)).size, table).toBe(1);
    }
  });

  it('positive + negative: scope A shows only A`s decision, scope B only B`s', async () => {
    const { client } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const inA = await seed(client, a);
    const inB = await seed(client, b);
    await enterAppScope(client, a);
    expect(await seen(client)).toEqual([inA.decisionId]);
    await enterAppScope(client, b);
    expect(await seen(client)).toEqual([inB.decisionId]);
  });

  it('fail-closed: with an EMPTY scope, and on a connection where none was EVER set, the app role sees no row, changes none and writes none', async () => {
    const probe = async (client: Client, empty: boolean) => {
      const { decisionId, surveyId } = await seed(client, randomUUID());
      await withoutTriggers(client);
      await enterAppRoleNoScope(client as never);
      if (empty) await client.query(`SELECT set_config('app.pariwar_id', '', true)`);
      expect(await seen(client)).toEqual([]);
      expect((await client.query(`UPDATE ${TABLE} SET withdrawn_at = now() WHERE decision_id = $1`, [decisionId])).rowCount).toBe(0);
      await expectPgError(client, () => insert(client, randomUUID(), surveyId), RLS);
    };
    await probe(getTx().client, true);
    await onFreshBackend((client) => probe(client, false));
  });

  it('⭐⭐ another Pariwar`s decision cannot be entered, approved or withdrawn: the policy alone', async () => {
    const { client } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const inA = await seed(client, a);
    const inB = await seed(client, b);
    const freeA = await poll(client, a);
    await withoutTriggers(client);
    await enterAppScope(client, a);
    await expectPgError(client, () => insert(client, b, inB.surveyId), RLS);
    await expectAccepted(client, () => insert(client, a, freeA));
    for (const set of [APPROVED, WITHDRAWN]) {
      const act = (id: string) => client.query(`UPDATE ${TABLE} SET ${Object.entries(set).map(([k, v]) => `${k} = ${v}`).join(', ')} WHERE decision_id = $1`, [id]);
      expect((await act(inB.decisionId)).rowCount).toBe(0);
      await expectAccepted(client, () => act(inA.decisionId));
    }
  });

  it('⭐⭐ the grants: the app role updates only the approval and the withdrawal; the service role READS the three tables and nothing else; nobody deletes', async () => {
    const { client } = getTx();
    const held = async (table: string, role: string) =>
      (await client.query<{ p: string }>(`SELECT privilege_type AS p FROM information_schema.role_table_grants WHERE table_name = $1 AND grantee = $2 ORDER BY 1`, [table, role])).rows.map((r) => r.p);
    expect(await held(TABLE, 'twt_app')).toEqual(['INSERT', 'SELECT']);
    expect(await held('surveys', 'twt_app')).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    // ⛔ No UPDATE: a vote is final (10.15 LBD-6).
    expect(await held('survey_responses', 'twt_app')).toEqual(['INSERT', 'SELECT']);
    const columns = await client.query<{ c: string }>(`SELECT column_name AS c FROM information_schema.role_column_grants WHERE table_name = $1 AND grantee = 'twt_app' AND privilege_type = 'UPDATE' ORDER BY 1`, [TABLE]);
    expect(columns.rows.map((r) => r.c)).toEqual(['approved_at', 'approved_by_actor_id', 'approved_by_display', 'withdrawn_at', 'withdrawn_by_actor_id', 'withdrawn_by_display']);
    // ⭐ AC 13, 14: the lines on every page and the data download run as `twt_service`. ⚠ A development login is a superuser and hides a missing grant.
    for (const table of ['surveys', 'survey_responses', TABLE]) {
      expect(await held(table, 'twt_service'), table).toEqual(['SELECT']);
      expect((await client.query<{ ok: boolean }>(`SELECT has_table_privilege('twt_service', $1, 'SELECT') AS ok`, [table])).rows[0]!.ok, table).toBe(true);
    }
    const { decisionId } = await seed(client, randomUUID());
    await enterAppRoleNoScope(client);
    await expectPgError(client, () => client.query(`UPDATE ${TABLE} SET reason = 'x', reason_hi = 'x' WHERE decision_id = $1`, [decisionId]), DENIED);
  });

  it('⭐ the count of the votes has its index, and 0109`s narrower one is gone', async () => {
    const { client } = getTx();
    const found = await client.query<{ d: string }>(`SELECT indexdef AS d FROM pg_indexes WHERE tablename = 'survey_responses' AND indexname LIKE 'survey_responses\\_%\\_idx' ORDER BY 1`);
    expect(found.rows.map((r) => r.d.slice(r.d.indexOf('USING')))).toEqual(['USING btree (pariwar_id, survey_id) INCLUDE (option_ids)']);
  });

  // ── what holds whoever writes ──
  it('⭐⭐ one standing decision per poll, waiting or approved; a withdrawn one frees the place', async () => {
    const { client } = getTx();
    const standing = { code: '23505', constraint: 'survey_decisions_one_standing_uq' };
    const p = randomUUID();
    for (const first of [{}, APPROVED]) {
      const { surveyId } = await seed(client, p, first);
      await expectPgError(client, () => insert(client, p, surveyId), standing);
    }
    const { surveyId } = await seed(client, p, WITHDRAWN);
    await expectAccepted(client, () => insert(client, p, surveyId));
  });

  it('⭐⭐ a decision can name only a poll of ITS OWN Pariwar (composite FK), and the poll behind it cannot be taken away', async () => {
    const { client } = getTx();
    const [a, b] = [randomUUID(), randomUUID()];
    const fk = { code: '23503', constraint: 'survey_decisions_survey_fk' };
    const { surveyId } = await seed(client, a, WITHDRAWN);
    await expectPgError(client, () => insert(client, b, surveyId), fk);
    await expectPgError(client, () => insert(client, a, randomUUID()), fk);
    await expectPgError(client, () => client.query(`DELETE FROM surveys WHERE survey_id = $1`, [surveyId]), fk);
  });

  it('the rows that are right pass every CHECK', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const surveyId = await poll(client, p);
    for (const row of [{}, APPROVED, WITHDRAWN, OTHER, { reason: `'why'`, reason_hi: `'क्यों'` }, { reason: `repeat('x', 300)`, reason_hi: `repeat('क', 300)` }] satisfies Row[]) {
      await expectAccepted(client, () => insert(client, p, surveyId, row));
    }
  });

  it.each<[string, Row]>([
    ['what_ck', { option_ids: 'NULL' }],
    ['what_ck', { option_ids: `'{}'::uuid[]` }],
    ['what_ck', { option_ids: `ARRAY['${OPTION}', NULL]::uuid[]` }],
    ['what_ck', { ...OTHER, option_ids: `ARRAY['${OPTION}']::uuid[]` }],
    ['what_ck', { ...OTHER, other_text_hi: 'NULL' }],
    ['what_ck', { ...OTHER, other_text: `' x'` }],
    ['what_ck', { ...OTHER, other_text: `repeat('x', 301)` }],
    ['what_ck', { ...OTHER, other_text_hi: `''` }],
    ['reason_ck', { reason: `'why'` }],
    ['reason_ck', { reason_hi: `'क्यों'` }],
    ['reason_ck', { reason: `repeat('x', 301)`, reason_hi: `'क्यों'` }],
    ['reason_ck', { reason: `'why'`, reason_hi: `' '` }],
    ['entered_display_ck', { entered_by_display: `' '` }],
    ['approved_group_ck', { ...APPROVED, approved_by_display: 'NULL' }],
    ['approved_group_ck', { ...APPROVED, approved_by_actor_id: 'NULL' }],
    ['approved_group_ck', { ...APPROVED, approved_at: 'NULL' }],
    ['approved_group_ck', { ...APPROVED, approved_at: `now() - interval '1 second'` }],
    ['approver_differs_ck', { ...APPROVED, approved_by_actor_id: `'${ONE}'` }],
    ['withdrawn_group_ck', { ...WITHDRAWN, withdrawn_by_actor_id: 'NULL' }],
    ['withdrawn_group_ck', { ...WITHDRAWN, withdrawn_by_display: `' '` }],
    ['withdrawn_group_ck', { ...WITHDRAWN, withdrawn_at: 'NULL' }],
    ['approved_or_withdrawn_ck', { ...APPROVED, ...WITHDRAWN }],
  ])('%s refuses %o', async (check, row) => {
    const { client } = getTx();
    const p = randomUUID();
    const surveyId = await poll(client, p);
    await expectPgError(client, () => insert(client, p, surveyId, row), { code: '23514', constraint: `${TABLE}_${check}` });
  });

  // ── 0272's CHECKs on `surveys` ──
  const DRAFT: Row = { status: `'draft'`, published_at: 'NULL' };
  const SENT: Row = { ...DRAFT, submission: '1', submitted_at: 'now()', submitted_by_actor_id: `'${ONE}'` };
  const RETURNED: Row = { ...DRAFT, submission: '1', returned_at: 'now()', returned_by_actor_id: `'${TWO}'`, returned_by_display: `'T'`, returned_note: `'n'` };
  const SIGNED: Row = { approved_by_display: `'T'`, tone_signoff_reviewed_by: `'${TWO}'` };
  const STOPPED: Row = { ...SIGNED, status: `'closed'`, closed_at: 'now()', closed_by_actor_id: `'${TWO}'`, closed_by_display: `'T'`, closed_note: `'n'` };

  it('surveys: every state a poll can be in passes', async () => {
    const { client } = getTx();
    // ⚠ The last two are from before Story 7.22: published with nobody named, and closed by nobody.
    for (const row of [DRAFT, SENT, RETURNED, SIGNED, STOPPED, { ...DRAFT, status: `'closed'`, closed_at: 'now()' }, {}, { status: `'closed'`, closed_at: 'now()' }] satisfies Row[]) {
      await poll(client, randomUUID(), row);
    }
  });

  it.each<[string, Row]>([
    ['submission_ck', { ...DRAFT, submission: '-1' }],
    ['submitted_ck', { ...SENT, submitted_by_actor_id: 'NULL' }],
    ['submitted_ck', { ...SENT, submission: '0' }],
    ['submitted_ck', { ...SENT, ...SIGNED, status: `'published'`, published_at: 'now()' }],
    ['submitted_ck', { ...RETURNED, ...SENT }],
    ['returned_ck', { ...RETURNED, returned_note: 'NULL' }],
    ['returned_ck', { ...RETURNED, returned_note: `repeat('x', 501)` }],
    ['returned_ck', { ...RETURNED, returned_by_display: `' '` }],
    ['returned_ck', { ...DRAFT, returned_note: `'n'` }],
    ['approved_display_ck', { ...SIGNED, approved_by_display: `' '` }],
    ['approved_display_ck', { ...SIGNED, tone_signoff_reviewed_by: 'NULL' }],
    ['approved_display_ck', { ...SIGNED, ...DRAFT }],
    // ⭐ The approver is never one of the writers, whoever writes the row.
    ['approved_display_ck', { ...SIGNED, tone_signoff_reviewed_by: `'${ONE}'` }],
    ['approved_display_ck', { ...SIGNED, writer_actor_ids: `ARRAY['${ONE}', '${TWO}']::uuid[]` }],
    ['writers_ck', { writer_actor_ids: `'{}'::uuid[]` }],
    ['writers_ck', { writer_actor_ids: `ARRAY['${TWO}']::uuid[]` }],
    ['writers_ck', { writer_actor_ids: `ARRAY['${ONE}', NULL]::uuid[]` }],
    ['closed_by_ck', { ...STOPPED, closed_note: 'NULL' }],
    ['closed_by_ck', { ...STOPPED, closed_note: `' n'` }],
    ['closed_by_ck', { ...STOPPED, closed_by_display: 'NULL' }],
    ['closed_by_ck', { ...STOPPED, status: `'published'` }],
    ['closed_by_ck', { ...STOPPED, approved_by_display: 'NULL', published_at: 'NULL' }],
  ])('surveys_%s refuses %o', async (check, row) => {
    const { client } = getTx();
    await expectPgError(client, () => poll(client, randomUUID(), row), { code: '23514', constraint: `surveys_${check}` });
  });
});
