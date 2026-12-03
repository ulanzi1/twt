// Migration 0223 — `member_identity_document_sets` + `member_identity_documents`, and 3.13's record gaining route E: RLS +
// DB-level backstops (Story 3.16, Task 2.3; AC 7, AC 8). The shape of 3.13's `member-identity-validation-policy-regression`.
//
// ⚠ These assert the CONSTRAINTS DIRECTLY — ⛔ never inferred through a writer. Every refusal leg names the rule that refused
// it, and sits beside a passing control.
//
// ⭐ The load-bearing ones:
//   · a copy is DESTROYED, never deleted as a row, and a destruction is ONE-WAY — for `twt_app` (the column grants) AND for
//     the table owner (the column-aware trigger): a destroyed copy is never revived, and a NULLed key never comes back;
//   · one OPEN and one SUBMITTED set per member, one HELD copy per (set, kind);
//   · the coherence CHECK: held ⇔ a key and ⛔ destruction stamp; destroyed ⇒ a reason, and the key kept until the object is
//     deleted;
//   · 3.13's coherence CHECK, every route-E arm allowed and refused — incl. the NULL trap a first draft of 0223 missed.
//
// Live DB only (the story's own container); each test runs in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  PARIWAR_B,
  enterAppRoleNoScope,
  enterAppScope,
  lockTruncateSetNowait,
  seedMember,
} from '../_helpers.js';

const SETS = 'member_identity_document_sets';
const DOCS = 'member_identity_documents';
const VALIDATIONS = 'member_identity_validations';

function pgCode(err: unknown): string | undefined {
  return (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
}
function pgMessage(err: unknown): string {
  const cause = (err as { cause?: { message?: string } }).cause;
  return String(cause?.message ?? (err as { message?: string }).message ?? '');
}
function pgConstraint(err: unknown): string | undefined {
  return (err as { constraint?: string }).constraint ?? (err as { cause?: { constraint?: string } }).cause?.constraint;
}

const SETS_GUARD_UPDATE = /member_identity_document_sets is append-only — only the submit stamp may change/;
const SETS_ONE_WAY = /member_identity_document_sets submit is one-way/;
const SETS_GUARD_DELETE = /member_identity_document_sets is append-only — a set is never deleted/;
const DOCS_GUARD_UPDATE = /member_identity_documents is append-only — only the destruction and the object's deletion may be recorded/;
const DOCS_ONE_WAY = /member_identity_documents destruction is one-way/;
const DOCS_GUARD_DELETE = /member_identity_documents is append-only — a copy is never deleted as a row/;

/** Seed a member (as the superuser), then enter PARIWAR_A's app scope — RAW rows: this spec tests the TABLES. */
async function seed() {
  const { tx, client } = getTx();
  const memberId = await seedMember(tx, PARIWAR_A, { state: 'pending-kyc' });
  await enterAppScope(client, PARIWAR_A);
  return { tx, client, memberId };
}
type Seeded = Awaited<ReturnType<typeof seed>>;

async function openSet(s: Seeded, over: Partial<typeof schema.memberIdentityDocumentSets.$inferInsert> = {}) {
  const [row] = await s.tx
    .insert(schema.memberIdentityDocumentSets)
    .values({ pariwarId: PARIWAR_A, memberId: s.memberId as never, ...over })
    .returning();
  return row!;
}

function copy(s: Seeded, setId: string, over: Partial<schema.MemberIdentityDocumentInsert> = {}): schema.MemberIdentityDocumentInsert {
  return {
    pariwarId: PARIWAR_A,
    memberId: s.memberId as never,
    setId: setId as never,
    kind: 'pan_card',
    storageObjectKeyCiphertext: 'enc:v1:object-key',
    byteSize: 1234,
    ...over,
  };
}

/** Run each attempt in its own savepoint and return its error (or `undefined` when it succeeded). */
async function attempt(s: Seeded, run: () => Promise<unknown>): Promise<unknown> {
  await s.client.query('SAVEPOINT a');
  const err = await run().then(
    () => undefined,
    (e: unknown) => e,
  );
  await s.client.query('ROLLBACK TO SAVEPOINT a');
  return err;
}

describe.skipIf(!hasDatabase)('migration 0223 — the identity-document tables: RLS + DB backstops', { timeout: 20000 }, () => {
  setupLiveDb();

  it('FORCE ROW LEVEL SECURITY is enabled on both tables (the catalog guard)', async () => {
    const { client } = getTx();
    const rls = await client.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1) ORDER BY relname`,
      [[SETS, DOCS]],
    );
    expect(rls.rows).toEqual([
      { relname: SETS, relrowsecurity: true, relforcerowsecurity: true },
      { relname: DOCS, relrowsecurity: true, relforcerowsecurity: true },
    ]);
  });

  it('⛔ no FOR ALL / DELETE policy; exactly SELECT + INSERT + UPDATE on each table', async () => {
    const { client } = getTx();
    for (const table of [SETS, DOCS]) {
      const pols = await client.query<{ cmd: string }>(`SELECT cmd FROM pg_policies WHERE tablename = $1`, [table]);
      expect(pols.rows.map((p) => p.cmd).sort(), table).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    }
  });

  it('twt_app holds exactly SELECT + INSERT, and UPDATE on the granted columns only', async () => {
    const { client } = getTx();
    const tableGrants = (t: string) =>
      client
        .query<{ privilege_type: string }>(
          `SELECT privilege_type FROM information_schema.role_table_grants WHERE table_name = $1 AND grantee = 'twt_app'`,
          [t],
        )
        .then((r) => r.rows.map((x) => x.privilege_type).sort());
    const updateColumns = (t: string) =>
      client
        .query<{ column_name: string }>(
          `SELECT column_name FROM information_schema.role_column_grants
            WHERE table_name = $1 AND grantee = 'twt_app' AND privilege_type = 'UPDATE'`,
          [t],
        )
        .then((r) => r.rows.map((x) => x.column_name).sort());
    expect(await tableGrants(SETS)).toEqual(['INSERT', 'SELECT']);
    expect(await tableGrants(DOCS)).toEqual(['INSERT', 'SELECT']);
    expect(await updateColumns(SETS)).toEqual(['submitted_at', 'superseded_at']);
    expect(await updateColumns(DOCS)).toEqual([
      'destroyed_at',
      'destroyed_by_actor_id',
      'destroyed_reason',
      'object_deleted_at',
      'storage_object_key_ciphertext',
    ]);
  });

  it('⭐ AC 5 / I3 — ⛔ column is named for a PAN or Aadhaar number, its digits, OCR text or a barcode payload', async () => {
    const { client } = getTx();
    const cols = await client.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns WHERE table_name = ANY($1)`,
      [[SETS, DOCS]],
    );
    expect(cols.rows.length).toBeGreaterThan(14); // the control: the query reads both tables
    // whole words of the snake_case name (so `storage_object_key_ciphertext` is not "text")
    const banned = new Set(['number', 'no', 'digits', 'aadhaar', 'pan', 'uid', 'vid', 'ocr', 'text', 'payload', 'qr', 'barcode']);
    expect(cols.rows.map((r) => r.column_name).filter((c) => c.split('_').some((w) => banned.has(w)))).toEqual([]);
    expect(['pan_number', 'ocr_text', 'aadhaar_digits'].filter((c) => c.split('_').some((w) => banned.has(w)))).toHaveLength(3);
  });

  it('⭐ visible in-scope, ZERO rows from another Pariwar’s session, ZERO rows with an unset scope', async () => {
    const s = await seed();
    const set = await openSet(s);
    await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId));
    const count = (t: string) =>
      s.client.query<{ n: number }>(`SELECT count(*) AS n FROM ${t} WHERE member_id = $1`, [s.memberId]).then((r) => Number(r.rows[0]!.n));
    expect([await count(SETS), await count(DOCS)]).toEqual([1, 1]);
    await enterAppScope(s.client, PARIWAR_B);
    expect([await count(SETS), await count(DOCS)]).toEqual([0, 0]);
    await enterAppRoleNoScope(s.client);
    await s.client.query("SET LOCAL app.pariwar_id = ''");
    expect([await count(SETS), await count(DOCS)]).toEqual([0, 0]);
  });

  it("⛔ a row stamped with ANOTHER Pariwar's id is refused by the WITH CHECK (42501) — and the own-Pariwar control passes", async () => {
    const s = await seed();
    expect(pgCode(await attempt(s, () => openSet(s, { pariwarId: PARIWAR_B })))).toBe('42501');
    const set = await openSet(s);
    expect(pgCode(await attempt(s, () => s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId, { pariwarId: PARIWAR_B }))))).toBe(
      '42501',
    );
    expect(await attempt(s, () => s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId)))).toBeUndefined();
  });

  it('the foreign keys refuse an orphan member and an orphan set (23503)', async () => {
    const s = await seed();
    expect(pgCode(await attempt(s, () => openSet(s, { memberId: randomUUID() as never })))).toBe('23503');
    const set = await openSet(s);
    expect(pgCode(await attempt(s, () => s.tx.insert(schema.memberIdentityDocuments).values(copy(s, randomUUID()))))).toBe('23503');
    expect(
      pgCode(await attempt(s, () => s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId, { memberId: randomUUID() as never })))),
    ).toBe('23503');
  });

  it('⭐ every CHECK refuses by its OWN name (23514), including the NULL-in-CHECK traps', async () => {
    const s = await seed();
    const set = await openSet(s);
    const coherence = 'member_identity_documents_coherence_check';
    const now = new Date();
    const legs: [string, string, Partial<schema.MemberIdentityDocumentInsert>][] = [
      ['an unknown kind', 'member_identity_documents_kind_check', { kind: 'voter_id' as never }],
      ['a zero byte size', 'member_identity_documents_byte_size_check', { byteSize: 0 }],
      ['an unknown destroyed reason', 'member_identity_documents_destroyed_reason_check', { destroyedAt: now, destroyedReason: 'because' as never }],
      ['held with NO key (the NULL trap)', coherence, { storageObjectKeyCiphertext: null }],
      ['held, yet a reason', coherence, { destroyedReason: 'erased' }],
      ['held, yet an actor', coherence, { destroyedByActorId: 'staff-1' }],
      ['held, yet the object deleted', coherence, { objectDeletedAt: now }],
      ['destroyed with NO reason (the NULL trap)', coherence, { destroyedAt: now }],
      ['destroyed, the object NOT deleted, and NO key', coherence, { destroyedAt: now, destroyedReason: 'erased', storageObjectKeyCiphertext: null }],
      ['destroyed, the object deleted, and STILL a key', coherence, { destroyedAt: now, destroyedReason: 'erased', objectDeletedAt: now }],
    ];
    for (const [label, constraint, over] of legs) {
      const err = await attempt(s, () => s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId, over)));
      expect(pgCode(err), label).toBe('23514');
      expect(pgConstraint(err), label).toBe(constraint);
    }
  });

  it('each well-formed shape is accepted: held (each kind); destroyed for each reason, with and without an actor; the object deleted', async () => {
    const s = await seed();
    const set = await openSet(s);
    const now = new Date();
    const shapes: Partial<schema.MemberIdentityDocumentInsert>[] = [
      ...schema.IDENTITY_DOCUMENT_KINDS.map((kind) => ({ kind })),
      ...schema.IDENTITY_DOCUMENT_DESTROYED_REASONS.map((destroyedReason) => ({ destroyedAt: now, destroyedReason })),
      { destroyedAt: now, destroyedReason: 'aadhaar_number_visible', destroyedByActorId: 'staff-1', kind: 'aadhaar_masked' },
      { destroyedAt: now, destroyedReason: 'erased', objectDeletedAt: now, storageObjectKeyCiphertext: null },
    ];
    for (const over of shapes) await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId, over));
    const rows = await s.client.query(`SELECT 1 FROM ${DOCS} WHERE set_id = $1`, [set.setId]);
    expect(rows.rows).toHaveLength(shapes.length);
  });

  it('⭐ R22 — each single-column CHECK vocabulary equals its TS tuple BOTH ways (a value the DB would accept that the code does not know is as wrong as the reverse)', async () => {
    const { client } = getTx();
    // The literals of one named CHECK, read from the catalog: `'x'::text` inside its ARRAY — the DB's own list, ⛔ a copy of it.
    const literals = async (table: string, constraint: string): Promise<string[]> => {
      const r = await client.query<{ def: string }>(
        `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = $1::regclass AND conname = $2`,
        [table, constraint],
      );
      expect(r.rows, `${constraint} exists`).toHaveLength(1);
      return [...r.rows[0]!.def.matchAll(/'([a-z0-9_]+)'::text/g)].map((m) => m[1]!).sort(); // digit-safe: a value with a digit is not silently dropped
    };
    const pairs: [string, string, readonly string[]][] = [
      [DOCS, 'member_identity_documents_kind_check', schema.IDENTITY_DOCUMENT_KINDS],
      [DOCS, 'member_identity_documents_destroyed_reason_check', schema.IDENTITY_DOCUMENT_DESTROYED_REASONS],
      [VALIDATIONS, 'member_identity_validations_outcome_check', schema.IDENTITY_VALIDATION_OUTCOMES],
      [VALIDATIONS, 'member_identity_validations_evidence_kind_check', schema.IDENTITY_VALIDATION_EVIDENCE_KINDS],
      [VALIDATIONS, 'member_identity_validations_document_kind_check', schema.IDENTITY_VALIDATION_DOCUMENT_KINDS],
    ];
    for (const [table, constraint, tuple] of pairs) {
      expect(await literals(table, constraint), constraint).toEqual([...tuple].sort());
    }
    // The control: the reader is not vacuous — it sees an extra literal as an extra.
    expect(await literals(DOCS, 'member_identity_documents_kind_check')).not.toEqual([...schema.IDENTITY_DOCUMENT_KINDS, 'voter_id'].sort());
    // The not-confirmed reasons live inside 3.13's coherence CHECK: every TS reason must appear in its definition.
    const coherence = await client.query<{ def: string }>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = $1::regclass AND conname = 'member_identity_validations_outcome_coherence_check'`,
      [VALIDATIONS],
    );
    for (const reason of schema.IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS) expect(coherence.rows[0]!.def, reason).toContain(`'${reason}'`);
    // … and the OTHER way (code review R45): a literal in that CHECK the code does not know — a reason only the SQL accepts — fails.
    const known = new Set<string>([
      ...schema.IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS,
      ...schema.IDENTITY_VALIDATION_OUTCOMES,
      ...schema.IDENTITY_VALIDATION_EVIDENCE_KINDS,
      ...schema.IDENTITY_VALIDATION_DOCUMENT_KINDS,
    ]);
    const inCheck = [...coherence.rows[0]!.def.matchAll(/'([^']+)'::text/g)].map((m) => m[1]!); // ANY text literal — ⛔ only [a-z0-9_] (a hyphen or a capital passed unseen)
    expect(inCheck.length, 'the coherence CHECK has literals to compare').toBeGreaterThan(0);
    for (const literal of inCheck) expect(known.has(literal), `'${literal}' is in the coherence CHECK and unknown to the code`).toBe(true);
    // The control runs the SAME extraction on a planted definition: a literal with a hyphen and a capital is read, and is unknown.
    const planted = [..."CHECK (x = ANY (ARRAY['confirmed'::text, 'Not-A-Reason'::text]))".matchAll(/'([^']+)'::text/g)].map((m) => m[1]!);
    expect(planted).toEqual(['confirmed', 'Not-A-Reason']);
    expect(planted.filter((l) => !known.has(l))).toEqual(['Not-A-Reason']);
  });

  it('⭐ ONE open set and ONE submitted set per member (23505, by name) — an open set beside a submitted one is fine', async () => {
    const s = await seed();
    await openSet(s);
    const second = await attempt(s, () => openSet(s));
    expect(pgCode(second)).toBe('23505');
    expect(pgConstraint(second)).toBe('member_identity_document_sets_one_open_per_member_uq');
    await openSet(s, { submittedAt: new Date() });
    const secondSubmitted = await attempt(s, () => openSet(s, { submittedAt: new Date() }));
    expect(pgCode(secondSubmitted)).toBe('23505');
    expect(pgConstraint(secondSubmitted)).toBe('member_identity_document_sets_one_current_per_member_uq');
  });

  it('⭐ ONE held copy per (set, kind) (23505); once the first is destroyed a re-take is accepted (the replace path)', async () => {
    const s = await seed();
    const set = await openSet(s);
    const [first] = await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId)).returning();
    const dup = await attempt(s, () => s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId)));
    expect(pgCode(dup)).toBe('23505');
    expect(pgConstraint(dup)).toBe('member_identity_documents_one_held_per_set_kind_uq');
    // another kind in the same set — the control
    await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId, { kind: 'selfie' }));
    await s.tx
      .update(schema.memberIdentityDocuments)
      .set({ destroyedAt: new Date(), destroyedReason: 'replaced_before_submit', destroyedByActorId: 'member' })
      .where(eq(schema.memberIdentityDocuments.documentId, first!.documentId));
    await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId));
  });

  it('⛔ twt_app cannot UPDATE a frozen column (column-level grants, 42501); the granted columns match ONE row', async () => {
    const s = await seed();
    const set = await openSet(s);
    const [d] = await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId)).returning();
    const byDoc = eq(schema.memberIdentityDocuments.documentId, d!.documentId);
    const bySet = eq(schema.memberIdentityDocumentSets.setId, set.setId);
    const legs: [string, () => Promise<unknown>][] = [
      ['documents.kind', () => s.tx.update(schema.memberIdentityDocuments).set({ kind: 'selfie' }).where(byDoc)],
      ['documents.byte_size', () => s.tx.update(schema.memberIdentityDocuments).set({ byteSize: 1 }).where(byDoc)],
      ['documents.captured_at', () => s.tx.update(schema.memberIdentityDocuments).set({ capturedAt: new Date(0) }).where(byDoc)],
      ['documents.set_id', () => s.tx.update(schema.memberIdentityDocuments).set({ setId: randomUUID() as never }).where(byDoc)],
      ['documents.member_id', () => s.tx.update(schema.memberIdentityDocuments).set({ memberId: randomUUID() as never }).where(byDoc)],
      ['documents.pariwar_id', () => s.tx.update(schema.memberIdentityDocuments).set({ pariwarId: PARIWAR_B }).where(byDoc)],
      ['sets.member_id', () => s.tx.update(schema.memberIdentityDocumentSets).set({ memberId: randomUUID() as never }).where(bySet)],
      ['sets.created_at', () => s.tx.update(schema.memberIdentityDocumentSets).set({ createdAt: new Date(0) }).where(bySet)],
    ];
    for (const [label, run] of legs) expect(pgCode(await attempt(s, run)), label).toBe('42501');
    const marked = await s.client.query(
      `UPDATE ${DOCS} SET destroyed_at = clock_timestamp(), destroyed_reason = 'aadhaar_number_visible', destroyed_by_actor_id = 'staff-1'
        WHERE document_id = $1`,
      [d!.documentId],
    );
    expect(marked.rowCount).toBe(1);
    const deleted = await s.client.query(
      `UPDATE ${DOCS} SET object_deleted_at = clock_timestamp(), storage_object_key_ciphertext = NULL WHERE document_id = $1`,
      [d!.documentId],
    );
    expect(deleted.rowCount).toBe(1);
    expect((await s.client.query(`UPDATE ${SETS} SET submitted_at = clock_timestamp() WHERE set_id = $1`, [set.setId])).rowCount).toBe(1);
  });

  it('⛔ twt_app holds no DELETE on either table (42501)', async () => {
    const s = await seed();
    const set = await openSet(s);
    const [d] = await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId)).returning();
    expect(
      pgCode(await attempt(s, () => s.tx.delete(schema.memberIdentityDocuments).where(eq(schema.memberIdentityDocuments.documentId, d!.documentId)))),
    ).toBe('42501');
    expect(
      pgCode(await attempt(s, () => s.tx.delete(schema.memberIdentityDocumentSets).where(eq(schema.memberIdentityDocumentSets.setId, set.setId)))),
    ).toBe('42501');
  });

  it('⭐⭐ the append-only TRIGGER refuses the table OWNER too (23000), and lets the destruction and the deletion through', async () => {
    const s = await seed();
    const set = await openSet(s);
    const [d] = await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId)).returning();
    await s.client.query('RESET ROLE'); // the Docker superuser — grants no longer protect the tables
    const docLegs: [string, string][] = [
      ['DELETE', `DELETE FROM ${DOCS} WHERE document_id = $1`],
      ['UPDATE kind', `UPDATE ${DOCS} SET kind = 'selfie' WHERE document_id = $1`],
      ['UPDATE byte_size', `UPDATE ${DOCS} SET byte_size = 1 WHERE document_id = $1`],
      ['UPDATE captured_at', `UPDATE ${DOCS} SET captured_at = captured_at - interval '1 day' WHERE document_id = $1`],
      ['UPDATE set_id', `UPDATE ${DOCS} SET set_id = gen_random_uuid() WHERE document_id = $1`],
      ['UPDATE member_id', `UPDATE ${DOCS} SET member_id = gen_random_uuid() WHERE document_id = $1`],
      ['UPDATE pariwar_id', `UPDATE ${DOCS} SET pariwar_id = gen_random_uuid() WHERE document_id = $1`],
      ['UPDATE document_id', `UPDATE ${DOCS} SET document_id = gen_random_uuid() WHERE document_id = $1`],
    ];
    for (const [label, text] of docLegs) {
      const err = await attempt(s, () => s.client.query(text, [d!.documentId]));
      expect(pgCode(err), label).toBe('23000');
      expect(pgMessage(err), label).toMatch(label === 'DELETE' ? DOCS_GUARD_DELETE : DOCS_GUARD_UPDATE);
    }
    const setLegs: [string, string][] = [
      ['DELETE', `DELETE FROM ${SETS} WHERE set_id = $1`],
      ['UPDATE member_id', `UPDATE ${SETS} SET member_id = gen_random_uuid() WHERE set_id = $1`],
      ['UPDATE created_at', `UPDATE ${SETS} SET created_at = created_at - interval '1 day' WHERE set_id = $1`],
    ];
    for (const [label, text] of setLegs) {
      const err = await attempt(s, () => s.client.query(text, [set.setId]));
      expect(pgCode(err), label).toBe('23000');
      expect(pgMessage(err), label).toMatch(label === 'DELETE' ? SETS_GUARD_DELETE : SETS_GUARD_UPDATE);
    }
    // the control: the granted transitions go through for the owner too
    await s.client.query(
      `UPDATE ${DOCS} SET destroyed_at = clock_timestamp(), destroyed_reason = 'erased' WHERE document_id = $1`,
      [d!.documentId],
    );
    await s.client.query(
      `UPDATE ${DOCS} SET object_deleted_at = clock_timestamp(), storage_object_key_ciphertext = NULL WHERE document_id = $1`,
      [d!.documentId],
    );
    const after = await s.client.query(`SELECT destroyed_reason, storage_object_key_ciphertext FROM ${DOCS} WHERE document_id = $1`, [
      d!.documentId,
    ]);
    expect(after.rows[0]).toEqual({ destroyed_reason: 'erased', storage_object_key_ciphertext: null });
  });

  it('⭐⭐ a destruction is ONE-WAY (23000): never revived, re-stamped or re-reasoned; a deletion never re-stamped; a key never swapped or restored', async () => {
    const s = await seed();
    const set = await openSet(s);
    const [held] = await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId, { kind: 'selfie' })).returning();
    const [d] = await s.tx
      .insert(schema.memberIdentityDocuments)
      .values(copy(s, set.setId, { destroyedAt: new Date(), destroyedReason: 'aadhaar_number_visible', destroyedByActorId: 'staff-1' }))
      .returning();
    const [gone] = await s.tx
      .insert(schema.memberIdentityDocuments)
      .values(copy(s, set.setId, { kind: 'aadhaar_masked', destroyedAt: new Date(), destroyedReason: 'erased', objectDeletedAt: new Date(), storageObjectKeyCiphertext: null }))
      .returning();
    await s.client.query('RESET ROLE');
    const legs: [string, string, string][] = [
      ['un-destroy (back to held)', `UPDATE ${DOCS} SET destroyed_at = NULL, destroyed_reason = NULL, destroyed_by_actor_id = NULL WHERE document_id = $1`, d!.documentId],
      ['re-stamp destroyed_at', `UPDATE ${DOCS} SET destroyed_at = destroyed_at - interval '1 day' WHERE document_id = $1`, d!.documentId],
      ['change the reason', `UPDATE ${DOCS} SET destroyed_reason = 'erased' WHERE document_id = $1`, d!.documentId],
      ['change the actor', `UPDATE ${DOCS} SET destroyed_by_actor_id = 'someone-else' WHERE document_id = $1`, d!.documentId],
      ['swap the key of a held copy', `UPDATE ${DOCS} SET storage_object_key_ciphertext = 'enc:v1:other' WHERE document_id = $1`, held!.documentId],
      ['re-stamp object_deleted_at', `UPDATE ${DOCS} SET object_deleted_at = object_deleted_at - interval '1 day' WHERE document_id = $1`, gone!.documentId],
      ['restore a NULLed key', `UPDATE ${DOCS} SET object_deleted_at = NULL, storage_object_key_ciphertext = 'enc:v1:back' WHERE document_id = $1`, gone!.documentId],
    ];
    for (const [label, text, id] of legs) {
      const err = await attempt(s, () => s.client.query(text, [id]));
      expect(pgCode(err), label).toBe('23000');
      expect(pgMessage(err), label).toMatch(DOCS_ONE_WAY);
    }
    // the control: the destroyed copy's object can still be recorded deleted
    await s.client.query(`UPDATE ${DOCS} SET object_deleted_at = clock_timestamp(), storage_object_key_ciphertext = NULL WHERE document_id = $1`, [
      d!.documentId,
    ]);
  });

  it('⭐ a submit is ONE-WAY (23000): a submitted set is never re-stamped or re-opened', async () => {
    const s = await seed();
    const set = await openSet(s);
    await s.client.query(`UPDATE ${SETS} SET submitted_at = clock_timestamp() WHERE set_id = $1`, [set.setId]); // the control
    await s.client.query('RESET ROLE');
    for (const [label, text] of [
      ['re-open', `UPDATE ${SETS} SET submitted_at = NULL WHERE set_id = $1`],
      ['re-stamp', `UPDATE ${SETS} SET submitted_at = submitted_at + interval '1 day' WHERE set_id = $1`],
    ] as const) {
      const err = await attempt(s, () => s.client.query(text, [set.setId]));
      expect(pgCode(err), label).toBe('23000');
      expect(pgMessage(err), label).toMatch(SETS_ONE_WAY);
    }
  });

  it('⛔ TRUNCATE is refused on both tables (23000)', { timeout: 60000 }, async () => {
    const { client } = getTx();
    for (const [table, guard] of [
      [DOCS, DOCS_GUARD_DELETE],
      [SETS, SETS_GUARD_DELETE],
    ] as const) {
      await client.query('SAVEPOINT tr');
      expect(await lockTruncateSetNowait(client, table, { attempts: 300 })).toContain(table);
      const err = await client.query(`TRUNCATE ${table} CASCADE`).then(
        () => undefined,
        (e: unknown) => e,
      );
      expect(pgCode(err), table).toBe('23000');
      expect(pgMessage(err), table).toMatch(guard);
      await client.query('ROLLBACK TO SAVEPOINT tr');
    }
  });

  it('the ON DELETE cascade from `members` still removes the sets and the copies (pg_trigger_depth > 1)', async () => {
    const s = await seed();
    const set = await openSet(s);
    await s.tx.insert(schema.memberIdentityDocuments).values(copy(s, set.setId));
    await s.client.query('RESET ROLE');
    await s.client.query('DELETE FROM members WHERE member_id = $1', [s.memberId]);
    expect((await s.client.query(`SELECT 1 FROM ${SETS} WHERE member_id = $1`, [s.memberId])).rows).toEqual([]);
    expect((await s.client.query(`SELECT 1 FROM ${DOCS} WHERE member_id = $1`, [s.memberId])).rows).toEqual([]);
  });
});

// ── 3.13's record gains route E (DL2 (d), (e)) — every arm allowed and refused ─────────────────────────────────────────────

function act(memberId: string, over: Partial<schema.MemberIdentityValidationInsert>): schema.MemberIdentityValidationInsert {
  return {
    pariwarId: PARIWAR_A,
    memberId: memberId as never,
    outcome: 'confirmed',
    evidenceKind: 'uploaded_documents',
    documentKind: null,
    notConfirmedReason: null,
    noteCiphertext: null,
    kycProfileUpdatedAt: new Date('2026-11-01T00:00:00Z'),
    decidedByActorId: randomUUID(),
    decidedByDisplay: 'Test District Admin',
    // superseded at birth so the one-live index does not interfere with the next row
    supersededAt: new Date(),
    supersededReason: 're_checked',
    ...over,
  };
}

describe.skipIf(!hasDatabase)('migration 0223 — `member_identity_validations` gains route E (every coherence arm)', { timeout: 20000 }, () => {
  setupLiveDb();

  const NC = { outcome: 'not_confirmed' as const, noteCiphertext: 'enc:v1:note' };
  const UP = { evidenceKind: 'uploaded_documents' as const, documentKind: null };
  const coherence = 'member_identity_validations_outcome_coherence_check';

  it('⭐ the allowed route-E shapes', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await enterAppScope(client, PARIWAR_A);
    const shapes: [string, Partial<schema.MemberIdentityValidationInsert>][] = [
      ['confirmed from uploads, ⛔ document', { ...UP }],
      ['confirmed from uploads, with a note', { ...UP, noteCiphertext: 'enc:v1:note' }],
      ['details mismatch from uploads', { ...NC, ...UP, notConfirmedReason: 'details_do_not_match' }],
      ['photo mismatch from uploads', { ...NC, ...UP, notConfirmedReason: 'photo_does_not_match' }],
      ['unreadable', { ...NC, ...UP, notConfirmedReason: 'documents_unreadable' }],
      ['whole number visible', { ...NC, ...UP, notConfirmedReason: 'aadhaar_number_visible' }],
    ];
    for (const [label, over] of shapes) {
      await client.query('SAVEPOINT ok');
      const err = await tx.insert(schema.memberIdentityValidations).values(act(memberId, over)).then(
        () => undefined,
        (e: unknown) => e,
      );
      expect(err, label).toBeUndefined();
      await client.query('RELEASE SAVEPOINT ok');
    }
    expect((await client.query(`SELECT 1 FROM ${VALIDATIONS} WHERE member_id = $1`, [memberId])).rows).toHaveLength(shapes.length);
  });

  it('⭐ every refused route-E shape is refused by the coherence CHECK (23514), incl. the NULL traps', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await enterAppScope(client, PARIWAR_A);
    const legs: [string, Partial<schema.MemberIdentityValidationInsert>][] = [
      ['confirmed from uploads WITH a document kind', { ...UP, documentKind: 'pan_card' }],
      ['confirmed with NO evidence kind and NO document (the NULL trap)', { evidenceKind: null, documentKind: null }],
      ['confirmed in person with NO document', { evidenceKind: 'photo_id_in_person', documentKind: null }],
      ['a mismatch from uploads WITH a document kind', { ...NC, notConfirmedReason: 'details_do_not_match', evidenceKind: 'uploaded_documents', documentKind: 'pan_card' }],
      ['a mismatch with NO evidence kind but a document (the NULL trap)', { ...NC, notConfirmedReason: 'details_do_not_match', evidenceKind: null, documentKind: 'voter_id' }],
      ['unreadable, met in person', { ...NC, notConfirmedReason: 'documents_unreadable', evidenceKind: 'photo_id_in_person', documentKind: null }],
      ['unreadable, with a document kind', { ...NC, notConfirmedReason: 'documents_unreadable', evidenceKind: 'uploaded_documents', documentKind: 'pan_card' }],
      ['unreadable, NO evidence kind (the NULL trap)', { ...NC, notConfirmedReason: 'documents_unreadable', evidenceKind: null, documentKind: null }],
      ['whole number visible, on a video call', { ...NC, notConfirmedReason: 'aadhaar_number_visible', evidenceKind: 'photo_id_video_call', documentKind: null }],
      ['whole number visible, with NO note', { notConfirmedReason: 'aadhaar_number_visible', outcome: 'not_confirmed', ...UP }],
      ['no ID shown, from uploads', { ...NC, notConfirmedReason: 'no_document_shown', ...UP }],
      ['no ID shown, NO evidence kind (the NULL trap)', { ...NC, notConfirmedReason: 'no_document_shown', evidenceKind: null, documentKind: null }],
      ['not reached, from uploads', { ...NC, notConfirmedReason: 'member_not_reached', ...UP }],
    ];
    for (const [label, over] of legs) {
      await client.query('SAVEPOINT ck');
      const err = await tx.insert(schema.memberIdentityValidations).values(act(memberId, over)).then(
        () => undefined,
        (e: unknown) => e,
      );
      expect(pgCode(err), label).toBe('23514');
      expect(pgConstraint(err), label).toBe(coherence);
      await client.query('ROLLBACK TO SAVEPOINT ck');
    }
  });
});
