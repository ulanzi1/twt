// Migrations 0253, 0254, 0256 — a nominee finding's person columns, the nominee investigation STEPS, the succession people and their papers:
// RLS + DB-level backstops (Story 6.22c). ⚠ The CONSTRAINTS directly — ⛔ inferred through the writers.
// Live DB only; each test runs in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope, lockTruncateSetNowait, seedClaim, seedNomineeDeclaration } from '../_helpers.js';

const TABLES = ['claim_nominee_investigation_steps', 'claim_succession_claims', 'claim_succession_proofs'] as const;
type Client = ReturnType<typeof getTx>['client'];

const code = (e: unknown) => (e as { code?: string } | undefined)?.code;
const constraint = (e: unknown) => (e as { constraint?: string } | undefined)?.constraint;
async function failure(client: Client, attempt: () => Promise<unknown>): Promise<unknown> {
  await client.query('SAVEPOINT leg');
  const err = await attempt().then(() => undefined, (e: unknown) => e);
  await client.query('ROLLBACK TO SAVEPOINT leg');
  return err;
}

/** Insert one row from a record of column → value, as whoever the session is. */
function insert(client: Client, table: string, row: Record<string, unknown>) {
  const cols = Object.keys(row);
  return client.query(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(row));
}

async function world() {
  const { client, tx } = getTx();
  const mid = randomUUID();
  const versions = await seedNomineeDeclaration(tx, PARIWAR_A, mid, { nominees: [{}, {}] });
  const cid = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: mid, currentState: 'verification_in_progress' });
  await enterAppScope(client, PARIWAR_A);
  const [v1, v2] = [versions[0]!.versionId as string, versions[1]!.versionId as string];
  const inv = randomUUID();
  const step = (over: Record<string, unknown> = {}) => ({
    step_id: randomUUID(), investigation_id: inv, claim_case_id: cid, pariwar_id: PARIWAR_A, deceased_member_id: mid, nominee_version_id: v1,
    nominee_root_version_id: v1, step: 'raised', note_ciphertext: 'enc:v1:n', actor_id: 'a', actor_display: 'A', ...over,
  });
  const finding = (over: Record<string, unknown> = {}) => ({
    finding_id: randomUUID(), claim_case_id: cid, pariwar_id: PARIWAR_A, kind: 'nominee_disqualified', rank: 1, nominee_version_id: v1, nominee_root_version_id: v1,
    beside_root_version_id: v2, recorded_by_actor_id: 'a', recorded_by_display: 'A', ...over,
  });
  const person = (over: Record<string, unknown> = {}) => ({
    succession_claim_id: randomUUID(), claim_case_id: cid, pariwar_id: PARIWAR_A, deceased_member_id: mid, name_ciphertext: 'enc:v1:n', mobile_ciphertext: 'enc:v1:m',
    address_ciphertext: 'enc:v1:a', relationship: 'son', not_a_person_found: true, recorded_by_actor_id: 'a', recorded_by_display: 'A', ...over,
  });
  await insert(client, 'claim_nominee_investigation_steps', step({ step_id: inv }));
  const personId = randomUUID();
  await insert(client, 'claim_succession_claims', person({ succession_claim_id: personId }));
  const proof = (over: Record<string, unknown> = {}) => ({
    proof_id: randomUUID(), succession_claim_id: personId, claim_case_id: cid, pariwar_id: PARIWAR_A, deceased_member_id: mid, object_key_ciphertext: 'enc:v1:k',
    content_type: 'application/pdf', size_bytes: 10, uploaded_by_actor_id: 'a', uploaded_by_display: 'A', ...over,
  });
  await insert(client, 'claim_succession_proofs', proof());
  return { client, tx, mid, cid, v1, v2, inv, step, finding, person, personId, proof };
}
const yes = { status: 'authorised', decided_by_actor_id: 't', decided_by_display: 'T', decided_at: new Date(), decision_note_ciphertext: 'enc:v1:d', declaration_token: 'tok' };

describe.skipIf(!hasDatabase)('Story 6.22c — RLS + DB backstops of the nominee investigation and the succession payment', { timeout: 20000 }, () => {
  setupLiveDb();

  it('FORCE RLS on all three, and exactly SELECT / INSERT / UPDATE policies (⛔ FOR ALL, ⛔ DELETE)', async () => {
    const { client } = getTx();
    for (const t of TABLES) {
      const { rows } = await client.query('SELECT relrowsecurity AS r, relforcerowsecurity AS f FROM pg_class WHERE relname = $1', [t]);
      expect(rows, t).toEqual([{ r: true, f: true }]);
      const p = await client.query<{ cmd: string }>('SELECT cmd FROM pg_policies WHERE tablename = $1 ORDER BY cmd', [t]);
      expect(p.rows.map((x) => x.cmd), t).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    }
  });

  it('⭐ visible in-scope; ZERO rows cross-tenant and with an unset scope; a row stamped with another Pariwar is refused (42501)', async () => {
    const w = await world();
    const counts = async () => Promise.all(TABLES.map(async (t) => Number((await w.client.query(`SELECT count(*) AS n FROM ${t} WHERE claim_case_id = $1`, [w.cid])).rows[0].n)));
    const seen: number[][] = [];
    for (const enter of [() => Promise.resolve(), () => enterAppScope(w.client, PARIWAR_B), async () => { await enterAppRoleNoScope(w.client); await w.client.query("SET LOCAL app.pariwar_id = ''"); }]) {
      await enter();
      seen.push(await counts());
    }
    expect(seen).toEqual([[1, 1, 1], [0, 0, 0], [0, 0, 0]]);
    await enterAppScope(w.client, PARIWAR_A);
    for (const [t, row] of [[TABLES[0], w.step({ step: 'nominee_told', pariwar_id: PARIWAR_B })], [TABLES[1], w.person({ pariwar_id: PARIWAR_B })], [TABLES[2], w.proof({ pariwar_id: PARIWAR_B })]] as const) {
      expect(code(await failure(w.client, () => insert(w.client, t, row))), t).toBe('42501');
    }
  });

  it('⭐ 0253 — a nominee finding names its version AND its root, a member finding neither; ⛔ "beside" itself (23514 by name)', async () => {
    const w = await world();
    const legs: [string, Record<string, unknown>][] = [
      ['⛔ version', w.finding({ nominee_version_id: null })],
      ['⛔ root', w.finding({ nominee_root_version_id: null })],
      ['beside itself', w.finding({ beside_root_version_id: w.v1 })],
      ['a member finding WITH a version', w.finding({ kind: 'member_found_innocent', rank: null, beside_root_version_id: null })],
    ];
    for (const [label, row] of legs) {
      const e = await failure(w.client, () => insert(w.client, 'claim_nominee_findings', row));
      expect([code(e), constraint(e)], label).toEqual(['23514', 'claim_nominee_findings_rank_coherence_check']);
    }
    await insert(w.client, 'claim_nominee_findings', w.finding({ beside_root_version_id: null }));
  });

  it('⭐ 0254 — every CHECK, by name (23514); one finding, one answer and one review decision per person (23505)', async () => {
    const w = await world();
    const T = TABLES[0];
    const f = w.finding();
    await insert(w.client, 'claim_nominee_findings', f);
    const took = { step: 'found_took_part', finding_id: f.finding_id, told_reason_ciphertext: 'enc:v1:r' };
    const COHERENCE = 'claim_nominee_investigation_steps_coherence_check';
    const bad: [string, string, Record<string, unknown>][] = [
      ['blank display', 'claim_nominee_investigation_steps_display_check', { step: 'nominee_told', actor_display: ' ' }],
      ['a raise that is ⛔ its own investigation', 'claim_nominee_investigation_steps_raise_is_the_investigation_ch', { step: 'raised' }],
      ['took part ⛔ finding', COHERENCE, { ...took, finding_id: null }],
      ['took part ⛔ reason to read out', COHERENCE, { ...took, told_reason_ciphertext: null }],
      ['did not, WITH a finding', COHERENCE, { step: 'found_not_took_part', finding_id: f.finding_id }],
      ['a review decision ⛔ note', COHERENCE, { step: 'review_upheld', note_ciphertext: null }],
      ['two failed calls', COHERENCE, { step: 'nominee_not_reached', failed_call_dates: ['2026-06-01', '2026-06-02'] }],
      ['three calls, two on one day', COHERENCE, { step: 'nominee_not_reached', failed_call_dates: ['2026-06-01', '2026-06-01', '2026-06-02'] }],
      ['told WITH call dates', COHERENCE, { step: 'nominee_told', failed_call_dates: ['2026-06-01', '2026-06-02', '2026-06-03'] }],
    ];
    for (const [label, name, over] of bad) {
      const e = await failure(w.client, () => insert(w.client, T, w.step(over)));
      expect([code(e), constraint(e)], label).toEqual(['23514', name]);
    }
    await insert(w.client, T, w.step(took));
    await insert(w.client, T, w.step({ step: 'version_same_person', nominee_version_id: w.v2, nominee_root_version_id: w.v2 }));
    await insert(w.client, T, w.step({ step: 'review_upheld' }));
    const twice: [string, string, Record<string, unknown>][] = [
      ['a second finding', 'claim_nominee_investigation_steps_one_finding_uq', { step: 'found_not_took_part' }],
      ['the other answer about the same person', 'claim_nominee_investigation_steps_one_answer_per_person_uq', { step: 'version_different_person', nominee_version_id: w.v2, nominee_root_version_id: w.v2 }],
      ['the other review decision', 'claim_nominee_investigation_steps_one_review_per_person_uq', { step: 'review_set_aside' }],
    ];
    for (const [label, name, over] of twice) {
      const e = await failure(w.client, () => insert(w.client, T, w.step(over)));
      expect([code(e), constraint(e)], label).toEqual(['23505', name]);
    }
    // …while the person ADDED by "same person" has a review of their own (`-649` Q1 (b) A).
    await insert(w.client, T, w.step({ step: 'review_set_aside', nominee_version_id: w.v2, nominee_root_version_id: w.v2 }));
  });

  it('⭐ 0254 — a finding step points at ITS OWN claim’s nominee finding; every other step belongs to a raise (23503)', async () => {
    const w = await world();
    const member = w.finding({ kind: 'member_found_innocent', rank: null, nominee_version_id: null, nominee_root_version_id: null, beside_root_version_id: null });
    await insert(w.client, 'claim_nominee_findings', member);
    const took = (finding_id: unknown) => w.step({ step: 'found_took_part', told_reason_ciphertext: 'enc:v1:r', finding_id });
    for (const [label, row] of [['a MEMBER finding', took(member.finding_id)], ['a ghost finding', took(randomUUID())], ['⛔ raise', w.step({ step: 'nominee_told', investigation_id: randomUUID() })]] as const) {
      expect(code(await failure(w.client, () => insert(w.client, TABLES[0], row))), label).toBe('23503');
    }
  });

  it('⭐ 0256 — the status carries what it must (23514); forward only, and a decision is ⛔ edited (23000); ONE live yes per claim (23505)', async () => {
    const w = await world();
    const T = TABLES[1];
    const set = (over: Record<string, unknown>, id = w.personId) => {
      const cols = Object.keys(over);
      return w.client.query(`UPDATE ${T} SET ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE succession_claim_id = $1`, [id, ...Object.values(over)]);
    };
    expect(constraint(await failure(w.client, () => insert(w.client, T, w.person({ not_a_person_found: false }))))).toBe('claim_succession_claims_not_a_person_found_check');
    expect(constraint(await failure(w.client, () => insert(w.client, T, w.person({ relationship: 'friend' }))))).toBe('claim_succession_claims_relationship_check');
    for (const [label, over] of [['a yes ⛔ token', { ...yes, declaration_token: null }], ['a no ⛔ told what was missing', { ...yes, status: 'declined', declaration_token: null }], ['a yes ⛔ note', { ...yes, decision_note_ciphertext: null }]] as const) {
      expect(constraint(await failure(w.client, () => set(over))), label).toBe('claim_succession_claims_status_coherence_check');
    }
    expect(constraint(await failure(w.client, () => set({ yields_to_id: w.personId, yield_basis: 'agrees', yield_note_ciphertext: 'e', yielded_by_actor_id: 'a', yielded_by_display: 'A', yielded_at: new Date() })))).toBe('claim_succession_claims_yield_check');
    // `twt_app` has ⛔ UPDATE grant on what a record is about (42501); the guard refuses it for the owner too (23000).
    expect(code(await failure(w.client, () => set({ relationship: 'spouse' })))).toBe('42501');
    await set(yes);
    expect(code(await failure(w.client, () => set({ status: 'recorded' })))).toBe('23000');
    expect(code(await failure(w.client, () => set({ declaration_token: 'other' })))).toBe('23000');
    const two = randomUUID();
    await insert(w.client, T, w.person({ succession_claim_id: two }));
    const e = await failure(w.client, () => set(yes, two));
    expect([code(e), constraint(e)]).toEqual(['23505', 'claim_succession_claims_one_live_authorisation_uq']);
    await set({ voided_at: new Date() });
    expect(code(await failure(w.client, () => set({ voided_at: null })))).toBe('23000');
    await set(yes, two); // the void one ⛔ longer counts
  });

  it('⭐ 0256 — "gives way" is written ⛔ only while the person waits, and a taking-back ⛔ only by the move to withdrawn (23000)', async () => {
    const w = await world();
    const T = TABLES[1];
    const two = randomUUID();
    await insert(w.client, T, w.person({ succession_claim_id: two }));
    const set = (over: Record<string, unknown>, id = w.personId) => {
      const cols = Object.keys(over);
      return w.client.query(`UPDATE ${T} SET ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE succession_claim_id = $1`, [id, ...Object.values(over)]);
    };
    const gave = { yields_to_id: two, yield_basis: 'agrees', yield_note_ciphertext: 'e', yielded_by_actor_id: 'a', yielded_by_display: 'A', yielded_at: new Date() };
    const cleared = Object.fromEntries(Object.keys(gave).map((k) => [k, null]));
    // While the person waits it is written, re-pointed and cleared.
    await set(gave);
    await set(cleared);
    await set(yes);
    expect(code(await failure(w.client, () => set(gave)))).toBe('23000');
    await set({ status: 'withdrawn', withdrawn_by_actor_id: 't', withdrawn_by_display: 'T', withdrawn_at: new Date(), withdrawal_note_ciphertext: 'e' });
    expect(code(await failure(w.client, () => set({ withdrawn_at: new Date(0) })))).toBe('23000');
    expect(code(await failure(w.client, () => set({ withdrawn_by_actor_id: 'someone else' })))).toBe('23000');
    // The scrub replaces the note's VALUE.
    await set({ withdrawal_note_ciphertext: 'scrubbed' });
  });

  it('⭐ append-only for EVERY role: ⛔ DELETE, ⛔ TRUNCATE, ⛔ edit; only the scrub’s columns move; the `claims` cascade removes them', async () => {
    const w = await world();
    for (const t of TABLES) expect(code(await failure(w.client, () => w.client.query(`DELETE FROM ${t}`))), t).toBe('42501');
    await w.client.query(`UPDATE ${TABLES[0]} SET note_ciphertext = 'enc:v1:gone'`);
    await w.client.query(`UPDATE ${TABLES[2]} SET object_key_ciphertext = 'enc:v1:gone'`);
    await w.client.query('RESET ROLE');
    for (const t of TABLES) expect(code(await failure(w.client, () => w.client.query(`DELETE FROM ${t} WHERE claim_case_id = $1`, [w.cid]))), t).toBe('23000');
    expect(code(await failure(w.client, () => w.client.query(`UPDATE ${TABLES[0]} SET step = 'nominee_told' WHERE claim_case_id = $1`, [w.cid])))).toBe('23000');
    // The scrub may replace a note, ⛔ clear one or invent one.
    expect(code(await failure(w.client, () => w.client.query(`UPDATE ${TABLES[0]} SET note_ciphertext = NULL WHERE claim_case_id = $1`, [w.cid])))).toBe('23000');
    expect(code(await failure(w.client, () => w.client.query(`UPDATE ${TABLES[2]} SET content_type = 'image/png' WHERE claim_case_id = $1`, [w.cid])))).toBe('23000');
    expect(code(await failure(w.client, () => w.client.query(`UPDATE ${TABLES[1]} SET relationship = 'spouse' WHERE claim_case_id = $1`, [w.cid])))).toBe('23000');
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
