// Migration 0260 — `claim_lapse_exceptions`: RLS + DB-level backstops (Story 6.39c, Task 4.1 / AC6, AC11).
//
// ⚠ These assert the CONSTRAINTS DIRECTLY — ⛔ never inferred through the writer (its own spec is `claim/lapse-exception.spec.ts`).
// ⭐ The load-bearing ones: a decision is never changed or deleted, by `twt_app` (grants) or the table owner (the guard); the erasure may write three columns,
// one way only; one decision per claim and lapse; an exception cannot be stored without its reason, its proof and a family that was asked.
//
// Live DB only; each test runs in its own rolled-back transaction.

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
  seedAcceptedDeathCertificate,
  seedClaim,
  seedMember,
  seedMembershipCheck,
} from '../_helpers.js';

const TABLE = 'claim_lapse_exceptions';
type Insert = typeof schema.claimLapseExceptions.$inferInsert;

const pgCode = (err: unknown): string | undefined => (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
const pgConstraint = (err: unknown): string | undefined =>
  (err as { constraint?: string }).constraint ?? (err as { cause?: { constraint?: string } }).cause?.constraint;
const failure = (p: Promise<unknown>): Promise<unknown> =>
  p.then(
    () => undefined,
    (e: unknown) => e,
  );

async function seedChecked() {
  const { tx, client } = getTx();
  const memberId = await seedMember(tx, PARIWAR_A, { state: 'active' });
  const claimCaseId = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: memberId, currentState: 'verifier_review' });
  await enterAppScope(client, PARIWAR_A);
  const lapse = randomUUID();
  const checkId = await seedMembershipCheck(tx, {
    pariwarId: PARIWAR_A,
    claimCaseId,
    deceasedMemberId: memberId,
    reviewId: await seedAcceptedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId }),
    lapseOutcome: 'lapsed_within_90_days',
    graceExpiredEventId: lapse,
  });
  return { tx, client, memberId, claimCaseId, checkId, lapse };
}
type Seeded = Awaited<ReturnType<typeof seedChecked>>;

const allowed = { decision: 'allowed', reasonCode: 'hospital_stay', exceptionProofCiphertext: 'enc:v1:proof', familyContact: 'asked' } as const;
const refused = { decision: 'refused', reasonCode: null, exceptionProofCiphertext: null, familyContact: 'asked' } as const;
const checkAgain = { decision: 'check_again', reasonCode: null, exceptionProofCiphertext: null, familyContact: null } as const;

const row = (s: Seeded, over: Partial<Insert> = {}): Insert => ({
  exceptionId: randomUUID() as never,
  claimCaseId: s.claimCaseId as never,
  pariwarId: PARIWAR_A,
  deceasedMemberId: s.memberId as never,
  membershipCheckId: s.checkId as never,
  graceExpiredEventId: s.lapse as never,
  exceptionReasonsCiphertext: 'enc:v1:reasons',
  notInvolvedConfirmed: true,
  decidedByActorId: randomUUID(),
  decidedByDisplay: 'Test Trustee',
  ...allowed,
  ...over,
});
const insert = (s: Seeded, over: Partial<Insert> = {}) => s.tx.insert(schema.claimLapseExceptions).values(row(s, over)).returning();

describe.skipIf(!hasDatabase)('migration 0260 — claim_lapse_exceptions: RLS + DB backstops', { timeout: 20000 }, () => {
  setupLiveDb();

  it('RLS is enabled AND forced; exactly SELECT + INSERT + UPDATE policies; the grants are exactly the writer’s and the erasure’s', async () => {
    const { client } = getTx();
    const rls = await client.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = $1`, [TABLE]);
    expect(rls.rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
    const pols = await client.query<{ cmd: string }>(`SELECT cmd FROM pg_policies WHERE tablename = $1`, [TABLE]);
    expect(pols.rows.map((p) => p.cmd).sort()).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    const table = await client.query<{ privilege_type: string }>(
      `SELECT privilege_type FROM information_schema.role_table_grants WHERE table_name = $1 AND grantee = 'twt_app'`,
      [TABLE],
    );
    expect(table.rows.map((r) => r.privilege_type).sort()).toEqual(['INSERT', 'SELECT']);
    const cols = await client.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.role_column_grants WHERE table_name = $1 AND grantee = 'twt_app' AND privilege_type = 'UPDATE'`,
      [TABLE],
    );
    expect(cols.rows.map((r) => r.column_name).sort()).toEqual(['exception_proof_ciphertext', 'exception_reasons_ciphertext', 'reason_code']);
  });

  it('⭐ visible in-scope; ZERO rows from another Pariwar or with an unset scope; a foreign stamp is refused (42501)', async () => {
    const s = await seedChecked();
    await insert(s);
    const count = () => s.client.query<{ n: string }>(`SELECT count(*) AS n FROM ${TABLE} WHERE claim_case_id = $1`, [s.claimCaseId]).then((r) => Number(r.rows[0]!.n));
    expect(await count()).toBe(1);
    await s.client.query('SAVEPOINT f');
    expect(pgCode(await failure(insert(s, { pariwarId: PARIWAR_B, graceExpiredEventId: randomUUID() as never })))).toBe('42501');
    await s.client.query('ROLLBACK TO SAVEPOINT f');
    await enterAppScope(s.client, PARIWAR_B);
    expect(await count()).toBe(0);
    await enterAppRoleNoScope(s.client);
    await s.client.query("SET LOCAL app.pariwar_id = ''");
    expect(await count()).toBe(0);
  });

  it('each well-formed decision is accepted; both FOREIGN KEYS refuse an orphan (23503)', async () => {
    const s = await seedChecked();
    for (const shape of [allowed, { ...refused, familyContact: 'could_not_reach' as const }, checkAgain]) {
      await insert(s, { ...shape, graceExpiredEventId: randomUUID() as never });
    }
    for (const over of [{ claimCaseId: randomUUID() as never }, { membershipCheckId: randomUUID() as never }]) {
      await s.client.query('SAVEPOINT fk');
      expect(pgCode(await failure(insert(s, over)))).toBe('23503');
      await s.client.query('ROLLBACK TO SAVEPOINT fk');
    }
  });

  it('⭐ every CHECK refuses by its OWN name (23514), the NULL traps included', async () => {
    const s = await seedChecked();
    const legs: [string, string, Partial<Insert>][] = [
      // Every coherence CHECK also refuses an unknown decision, and Postgres names the first by name order — so this leg names one of them.
      ['an unknown decision', '', { decision: 'maybe' as never }],
      ['allowed with NO reason code (the NULL trap)', 'claim_lapse_exceptions_reason_coherence_check', { reasonCode: null }],
      ['allowed with an unknown reason code', 'claim_lapse_exceptions_reason_coherence_check', { reasonCode: 'because' as never }],
      ['refused WITH a reason code', 'claim_lapse_exceptions_reason_coherence_check', { ...refused, reasonCode: 'hospital_stay' }],
      ['blank reasons', 'claim_lapse_exceptions_reasons_check', { exceptionReasonsCiphertext: '  ' }],
      ['allowed with NO proof note (the NULL trap)', 'claim_lapse_exceptions_proof_coherence_check', { exceptionProofCiphertext: null }],
      ['refused WITH a proof note', 'claim_lapse_exceptions_proof_coherence_check', { ...refused, exceptionProofCiphertext: 'enc:v1:proof' }],
      ['allowed, the family not reached', 'claim_lapse_exceptions_family_contact_coherence_check', { familyContact: 'could_not_reach' }],
      ['allowed, nothing recorded (the NULL trap)', 'claim_lapse_exceptions_family_contact_coherence_check', { familyContact: null }],
      ['refused, nothing recorded (the NULL trap)', 'claim_lapse_exceptions_family_contact_coherence_check', { ...refused, familyContact: null }],
      ['check_again WITH a contact', 'claim_lapse_exceptions_family_contact_coherence_check', { ...checkAgain, familyContact: 'asked' }],
      ['not confirmed', 'claim_lapse_exceptions_not_involved_check', { notInvolvedConfirmed: false }],
      ['a blank display name', 'claim_lapse_exceptions_display_check', { decidedByDisplay: '  ' }],
    ];
    for (const [label, constraint, over] of legs) {
      await s.client.query('SAVEPOINT ck');
      const err = await failure(insert(s, over));
      expect(pgCode(err), label).toBe('23514');
      if (constraint !== '') expect(pgConstraint(err), label).toBe(constraint);
      await s.client.query('ROLLBACK TO SAVEPOINT ck');
    }
  });

  it('⭐ one decision per claim and lapse; one `check_again` per check — and the two do not block each other', async () => {
    const s = await seedChecked();
    await insert(s, checkAgain);
    await insert(s, refused);
    for (const [over, constraint] of [
      [allowed, 'claim_lapse_exceptions_one_decision_per_claim_lapse_uq'],
      [checkAgain, 'claim_lapse_exceptions_one_check_again_per_check_uq'],
    ] as const) {
      await s.client.query('SAVEPOINT u');
      const err = await failure(insert(s, over));
      expect(pgCode(err)).toBe('23505');
      expect(pgConstraint(err)).toBe(constraint);
      await s.client.query('ROLLBACK TO SAVEPOINT u');
    }
    // Another lapse on the same claim (a corrected date) is another question.
    await insert(s, { graceExpiredEventId: randomUUID() as never });
  });

  it('⭐⭐ the erasure, as twt_app: reasons and proof → sentinel, the code → `erased`; everything else stands (AC11)', async () => {
    const s = await seedChecked();
    const [r] = await insert(s);
    const done = await s.client.query(
      `UPDATE ${TABLE} SET exception_reasons_ciphertext = 's', exception_proof_ciphertext = 's', reason_code = 'erased' WHERE exception_id = $1`,
      [r!.exceptionId],
    );
    expect(done.rowCount).toBe(1);
    const [after] = await s.tx.select().from(schema.claimLapseExceptions).where(eq(schema.claimLapseExceptions.exceptionId, r!.exceptionId));
    expect(after).toEqual({ ...r!, exceptionReasonsCiphertext: 's', exceptionProofCiphertext: 's', reasonCode: 'erased' });
  });

  it('⛔ twt_app can change nothing else and delete nothing (42501); the guard holds the table OWNER to the same (23000)', async () => {
    const s = await seedChecked();
    const [r] = await insert(s);
    const [no] = await insert(s, { ...refused, graceExpiredEventId: randomUUID() as never });
    const frozen: [string, string][] = [
      ['claim_case_id', 'gen_random_uuid()'],
      ['pariwar_id', 'gen_random_uuid()'],
      ['deceased_member_id', 'gen_random_uuid()'],
      ['membership_check_id', 'gen_random_uuid()'],
      ['grace_expired_event_id', 'gen_random_uuid()'],
      ['decision', "'refused'"],
      ['family_contact', "'could_not_reach'"],
      ['not_involved_confirmed', 'false'],
      ['decided_by_actor_id', "'x'"],
      ['decided_by_display', "'Someone Else'"],
      ['decided_at', "decided_at - interval '1 day'"],
    ];
    const attempt = async (label: string, code: string, text: string, id: string) => {
      await s.client.query('SAVEPOINT g');
      expect(pgCode(await failure(s.client.query(text, [id]))), label).toBe(code);
      await s.client.query('ROLLBACK TO SAVEPOINT g');
    };
    for (const role of ['42501', '23000']) {
      if (role === '23000') await s.client.query('RESET ROLE');
      for (const [column, value] of frozen) await attempt(`${column} (${role})`, role, `UPDATE ${TABLE} SET ${column} = ${value} WHERE exception_id = $1`, r!.exceptionId);
      await attempt(`DELETE (${role})`, role, `DELETE FROM ${TABLE} WHERE exception_id = $1`, r!.exceptionId);
    }
    // The three erasable columns, one way only — refused for EVERY role.
    await attempt('another real reason code', '23000', `UPDATE ${TABLE} SET reason_code = 'payment_failed' WHERE exception_id = $1`, r!.exceptionId);
    await attempt('a code invented on a refusal', '23000', `UPDATE ${TABLE} SET reason_code = 'erased' WHERE exception_id = $1`, no!.exceptionId);
    await attempt('a proof invented on a refusal', '23000', `UPDATE ${TABLE} SET exception_proof_ciphertext = 's' WHERE exception_id = $1`, no!.exceptionId);
  });

  it('⛔ TRUNCATE is refused (23000); a deleted claim still takes its decisions with it', { timeout: 60000 }, async () => {
    const s = await seedChecked();
    await insert(s);
    await s.client.query('RESET ROLE');
    await s.client.query('SAVEPOINT tr');
    expect(await lockTruncateSetNowait(s.client, TABLE, { attempts: 300 })).toEqual([TABLE]);
    expect(pgCode(await failure(s.client.query(`TRUNCATE ${TABLE} CASCADE`)))).toBe('23000');
    await s.client.query('ROLLBACK TO SAVEPOINT tr');
    await s.client.query(`DELETE FROM claims WHERE claim_case_id = $1`, [s.claimCaseId]);
    expect((await s.client.query(`SELECT 1 FROM ${TABLE} WHERE claim_case_id = $1`, [s.claimCaseId])).rows).toHaveLength(0);
  });
});
