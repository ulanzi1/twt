// Migration 0273 — what a family writes and sends with its review: RLS + DB-level backstops (Story 6.43, Task 1.1; DL2, DL14).
// ⚠ The CONSTRAINTS and the GUARDS directly — ⛔ inferred through the writers. Live DB only; each test runs in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope, lockTruncateSetNowait, seedClaim } from '../_helpers.js';

const TEXTS = 'claim_appeal_statements';
const PAPERS = 'claim_appeal_papers';
const TABLES = [TEXTS, PAPERS] as const;
type Client = ReturnType<typeof getTx>['client'];
type Row = Record<string, unknown>;

const code = (e: unknown) => (e as { code?: string } | undefined)?.code;
const constraint = (e: unknown) => (e as { constraint?: string } | undefined)?.constraint;
async function failure(client: Client, attempt: () => Promise<unknown>): Promise<unknown> {
  await client.query('SAVEPOINT leg');
  const err = await attempt().then(() => undefined, (e: unknown) => e);
  await client.query('ROLLBACK TO SAVEPOINT leg');
  return err;
}
function insert(client: Client, table: string, row: Row) {
  const cols = Object.keys(row);
  return client.query(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(row));
}

async function world() {
  const { client, tx } = getTx();
  const mid = randomUUID();
  const cid = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: mid, currentState: 'appeal_stage_1' });
  const appealId = randomUUID();
  await insert(client, 'claim_appeals', { appeal_id: appealId, claim_case_id: cid, pariwar_id: PARIWAR_A, current_stage: '1', initiated_by_actor: mid });
  await enterAppScope(client, PARIWAR_A);
  const about = { appeal_id: appealId, claim_case_id: cid, pariwar_id: PARIWAR_A, deceased_member_id: mid };
  const text = (over: Row = {}) => ({ statement_id: randomUUID(), ...about, family_words_ciphertext: 'enc:v1:w', channel: 'member_app', recorded_by_actor_id: mid, ...over });
  const paper = (over: Row = {}) => ({
    paper_id: randomUUID(), ...about, object_key_ciphertext: 'enc:v1:k', content_type: 'application/pdf', size_bytes: 10, channel: 'member_app', uploaded_by_actor_id: mid, ...over,
  });
  const paperId = randomUUID();
  await insert(client, TEXTS, text());
  await insert(client, PAPERS, paper({ paper_id: paperId }));
  const set = (over: Row, table: string = PAPERS) => {
    const cols = Object.keys(over);
    return client.query(`UPDATE ${table} SET ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE claim_case_id = $1`, [cid, ...Object.values(over)]);
  };
  /** A darkening of the file now under `from`, which is put aside. */
  const dark = (n: number, from: string, over: Row = {}): Row => ({
    object_key_ciphertext: `enc:v1:dark${n}`, original_key_ciphertext: from, original_deleted_at: null, size_bytes: 20 + n, content_type: 'application/pdf',
    darkened_at: new Date(Date.UTC(2030, 0, n)), darkened_by_actor_id: 'r', darkened_by_display: 'R', ...over,
  });
  return { client, cid, mid, appealId, text, paper, paperId, set, dark };
}

describe.skipIf(!hasDatabase)('Story 6.43 — RLS + DB backstops of what a family sends with its review', { timeout: 20000 }, () => {
  setupLiveDb();

  it('FORCE RLS on both, and exactly SELECT / INSERT / UPDATE policies (⛔ FOR ALL, ⛔ DELETE)', async () => {
    const { client } = getTx();
    for (const t of TABLES) {
      const { rows } = await client.query('SELECT relrowsecurity AS r, relforcerowsecurity AS f FROM pg_class WHERE relname = $1', [t]);
      expect(rows, t).toEqual([{ r: true, f: true }]);
      const p = await client.query<{ cmd: string }>('SELECT cmd FROM pg_policies WHERE tablename = $1 ORDER BY cmd', [t]);
      expect(p.rows.map((x) => x.cmd), t).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    }
  });

  it('⭐ visible in scope; ZERO rows cross-tenant and with an unset scope; a row stamped with another Pariwar is refused (42501)', async () => {
    const w = await world();
    const counts = async () => Promise.all(TABLES.map(async (t) => Number((await w.client.query(`SELECT count(*) AS n FROM ${t} WHERE claim_case_id = $1`, [w.cid])).rows[0].n)));
    const seen: number[][] = [];
    for (const enter of [() => Promise.resolve(), () => enterAppScope(w.client, PARIWAR_B), async () => { await enterAppRoleNoScope(w.client); await w.client.query("SET LOCAL app.pariwar_id = ''"); }]) {
      await enter();
      seen.push(await counts());
    }
    expect(seen).toEqual([[1, 1], [0, 0], [0, 0]]);
    await enterAppScope(w.client, PARIWAR_B);
    expect((await w.set({ family_words_ciphertext: 'x' }, TEXTS)).rowCount).toBe(0);
    await enterAppScope(w.client, PARIWAR_A);
    for (const [t, row] of [[TEXTS, w.text({ pariwar_id: PARIWAR_B })], [PAPERS, w.paper({ pariwar_id: PARIWAR_B })]] as const) {
      expect(code(await failure(w.client, () => insert(w.client, t, row))), t).toBe('42501');
    }
  });

  it('⭐ a name exactly where staff wrote or took it; the closed values; a file has a size (23514, by name)', async () => {
    const w = await world();
    const bad: [string, string, string, Row][] = [
      ['a name on the app’s own text', TEXTS, 'claim_appeal_statements_display_check', { recorded_by_display: 'A' }],
      ['the helpline ⛔ name', TEXTS, 'claim_appeal_statements_display_check', { channel: 'helpline' }],
      ['the helpline, a blank name', TEXTS, 'claim_appeal_statements_display_check', { channel: 'helpline', recorded_by_display: ' ' }],
      ['another channel', TEXTS, 'claim_appeal_statements_channel_check', { channel: 'staff', recorded_by_display: 'A' }],
      ['staff ⛔ name', PAPERS, 'claim_appeal_papers_display_check', { channel: 'staff' }],
      ['a name on the app’s own paper', PAPERS, 'claim_appeal_papers_display_check', { uploaded_by_display: 'A' }],
      ['another channel', PAPERS, 'claim_appeal_papers_channel_check', { channel: 'helpline', uploaded_by_display: 'A' }],
      ['another file type', PAPERS, 'claim_appeal_papers_content_type_check', { content_type: 'image/heic' }],
      ['an empty file', PAPERS, 'claim_appeal_papers_size_check', { size_bytes: 0 }],
      ['darkened by nobody', PAPERS, 'claim_appeal_papers_darkening_check', { darkened_at: new Date(), original_key_ciphertext: 'k' }],
      ['darkened, and ⛔ word on the first file', PAPERS, 'claim_appeal_papers_darkening_check', { darkened_at: new Date(), darkened_by_actor_id: 'r', darkened_by_display: 'R' }],
      ['a first file waiting on a paper ⛔ darkened', PAPERS, 'claim_appeal_papers_darkening_check', { original_key_ciphertext: 'k' }],
    ];
    for (const [label, t, name, over] of bad) {
      const e = await failure(w.client, () => insert(w.client, t, t === TEXTS ? w.text(over) : w.paper(over)));
      expect([code(e), constraint(e)], label).toEqual(['23514', name]);
    }
    await insert(w.client, TEXTS, w.text({ channel: 'helpline', recorded_by_display: 'A' }));
    await insert(w.client, PAPERS, w.paper({ channel: 'staff', uploaded_by_display: 'A' }));
    expect(code(await failure(w.client, () => insert(w.client, TEXTS, w.text({ appeal_id: randomUUID() }))))).toBe('23503');
    expect(code(await failure(w.client, () => insert(w.client, PAPERS, w.paper({ paper_id: w.paperId }))))).toBe('23505');
  });

  it('⭐ a darkening swaps the file ONCE, the first file goes ONCE, and only then may it be darkened again', async () => {
    const w = await world();
    const refused = async (label: string, over: Row) => expect(code(await failure(w.client, () => w.set(over))), label).toBe('23000');
    await refused('a key swapped ⛔ darkening is the scrub’s; with a new size it is ⛔', { object_key_ciphertext: 'enc:v1:x', size_bytes: 11 });
    await refused('a darkening that keeps the same file', w.dark(1, 'enc:v1:k', { object_key_ciphertext: 'enc:v1:k' }));
    await refused('a darkening that puts ⛔ first file aside', w.dark(1, 'enc:v1:k', { original_key_ciphertext: null, original_deleted_at: new Date() }));
    await refused('a darkening that puts ANOTHER key aside: the replaced file would be lost', w.dark(1, 'enc:v1:other'));
    await w.set(w.dark(1, 'enc:v1:k'));
    await refused('a second darkening while the first file waits', w.dark(2, 'enc:v1:dark1'));
    await refused('the name of who did it, changed', { darkened_by_display: 'Somebody else' });
    await refused('the first file gone, and the file swapped with it', { original_key_ciphertext: null, original_deleted_at: new Date(), object_key_ciphertext: 'enc:v1:x' });
    await w.set({ original_key_ciphertext: null, original_deleted_at: new Date() });
    await refused('the moment it went, changed', { original_deleted_at: new Date(0) });
    await refused('a darkening dated before the last', w.dark(2, 'enc:v1:dark1', { darkened_at: new Date(Date.UTC(2029, 0, 1)) }));
    await w.set(w.dark(3, 'enc:v1:dark1'));
    await w.set({ original_key_ciphertext: null, original_deleted_at: new Date() });
    expect((await w.client.query(`SELECT object_key_ciphertext AS k, size_bytes AS n FROM ${PAPERS} WHERE paper_id = $1`, [w.paperId])).rows).toEqual([{ k: 'enc:v1:dark3', n: 23 }]);
  });

  it('⭐ append-only for EVERY role: ⛔ DELETE, ⛔ edit of any other column; the scrub replaces a value, ⛔ clears or invents one; the `claims` cascade removes them', async () => {
    const w = await world();
    for (const t of TABLES) expect(code(await failure(w.client, () => w.client.query(`DELETE FROM ${t}`))), t).toBe('42501');
    const fixed: Record<(typeof TABLES)[number], Row> = {
      [TEXTS]: { statement_id: randomUUID(), appeal_id: randomUUID(), claim_case_id: randomUUID(), pariwar_id: PARIWAR_B, deceased_member_id: randomUUID(), channel: 'helpline', recorded_by_actor_id: 'x', recorded_by_display: 'X', recorded_at: new Date(0) },
      [PAPERS]: { paper_id: randomUUID(), appeal_id: randomUUID(), claim_case_id: randomUUID(), pariwar_id: PARIWAR_B, deceased_member_id: randomUUID(), channel: 'staff', uploaded_by_actor_id: 'x', uploaded_by_display: 'X', uploaded_at: new Date(0) },
    };
    // ⛔ Grant for the application role on what a row IS…
    for (const t of TABLES) for (const [col, v] of Object.entries(fixed[t])) expect(code(await failure(w.client, () => w.set({ [col]: v }, t))), `${t}.${col}`).toBe('42501');
    await w.set({ family_words_ciphertext: 'enc:v1:gone' }, TEXTS);
    await w.set({ object_key_ciphertext: 'enc:v1:gone' });
    await w.set(w.dark(1, 'enc:v1:gone'));
    await w.set({ object_key_ciphertext: 'enc:v1:gone', original_key_ciphertext: 'enc:v1:gone' });
    // …and the guard refuses it for the owner too.
    await w.client.query('RESET ROLE');
    for (const t of TABLES) {
      for (const [col, v] of Object.entries(fixed[t])) expect(code(await failure(w.client, () => w.set({ [col]: v }, t))), `owner ${t}.${col}`).toBe('23000');
      expect(code(await failure(w.client, () => w.client.query(`DELETE FROM ${t} WHERE claim_case_id = $1`, [w.cid]))), t).toBe('23000');
    }
    expect(code(await failure(w.client, () => w.set({ original_key_ciphertext: null })))).toBe('23000');
    await w.client.query('DELETE FROM claims WHERE claim_case_id = $1', [w.cid]);
    for (const t of TABLES) expect((await w.client.query(`SELECT 1 FROM ${t} WHERE claim_case_id = $1`, [w.cid])).rowCount, t).toBe(0);
  });

  it('⛔ TRUNCATE is refused for every role, by the table’s OWN guard (23000)', { timeout: 60000 }, async () => {
    const { client } = getTx();
    for (const t of TABLES) {
      await client.query('SAVEPOINT tr');
      expect(await lockTruncateSetNowait(client, t, { attempts: 300 }), t).toContain(t);
      const err = await client.query(`TRUNCATE ${t} CASCADE`).then(() => undefined, (e: unknown) => e);
      expect(code(err), t).toBe('23000');
      await client.query('ROLLBACK TO SAVEPOINT tr');
    }
  });
});
