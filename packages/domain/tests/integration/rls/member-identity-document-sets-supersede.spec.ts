// Migration 0228 — a member may hold MORE THAN ONE submitted set, at most ONE of them current (Story 3.16a, Task 1.2; AC 2;
// author-commit `2026-12-02-546` DL1). The shape of `member-identity-documents-policy-regression.spec.ts` (0223's spec), which
// keeps its own legs with exactly two edits (the column grant, the index's new name).
//
// ⚠ These assert the CONSTRAINTS DIRECTLY — ⛔ never inferred through a writer. Every refusal names the rule that refused it and
// sits beside a passing control. Live DB only; each test runs in its own rolled-back transaction.

import { describe, expect, it } from 'vitest';

import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedMember } from '../_helpers.js';

const SETS = 'member_identity_document_sets';
const CURRENT_UQ = 'member_identity_document_sets_one_current_per_member_uq';
const SUPERSEDED_CHECK = 'member_identity_document_sets_superseded_needs_submitted_check';
const SUPERSEDE_ONE_WAY = /member_identity_document_sets supersede is one-way — only a submitted set is superseded, once/;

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

async function seed() {
  const { tx, client } = getTx();
  const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
  await enterAppScope(client, PARIWAR_A);
  return { tx, client, memberId };
}
type Seeded = Awaited<ReturnType<typeof seed>>;

async function insertSet(s: Seeded, over: Partial<typeof schema.memberIdentityDocumentSets.$inferInsert> = {}) {
  const [row] = await s.tx
    .insert(schema.memberIdentityDocumentSets)
    .values({ pariwarId: PARIWAR_A, memberId: s.memberId as never, ...over })
    .returning();
  return row!;
}

async function attempt(s: Seeded, run: () => Promise<unknown>): Promise<unknown> {
  await s.client.query('SAVEPOINT a');
  const err = await run().then(
    () => undefined,
    (e: unknown) => e,
  );
  await s.client.query('ROLLBACK TO SAVEPOINT a');
  return err;
}

describe.skipIf(!hasDatabase)('migration 0228 — one CURRENT submitted set per member', { timeout: 20000 }, () => {
  setupLiveDb();

  it('⭐ two CURRENT submitted sets for one member → 23505 naming the new index; a superseded + a current → allowed', async () => {
    const s = await seed();
    await insertSet(s, { submittedAt: new Date() });
    const second = await attempt(s, () => insertSet(s, { submittedAt: new Date() }));
    expect(pgCode(second)).toBe('23505');
    expect(pgConstraint(second)).toBe(CURRENT_UQ);
    // the control: an earlier, SUPERSEDED set beside the current one
    await insertSet(s, { submittedAt: new Date(Date.now() - 86_400_000), supersededAt: new Date() });
    const rows = await s.client.query<{ current: boolean }>(
      `SELECT superseded_at IS NULL AS current FROM ${SETS} WHERE member_id = $1 ORDER BY current`,
      [s.memberId],
    );
    expect(rows.rows).toEqual([{ current: false }, { current: true }]);
  });

  it('⭐ the supersede-then-submit order as the app role: the earlier set superseded, the draft stamped — in ONE transaction', async () => {
    const s = await seed();
    const earlier = await insertSet(s, { submittedAt: new Date() });
    const draft = await insertSet(s);
    // the wrong order first: stamping the draft while the earlier set is still current is the index's 23505 (Trap 1)
    const wrongOrder = await attempt(s, () =>
      s.client.query(`UPDATE ${SETS} SET submitted_at = clock_timestamp() WHERE set_id = $1`, [draft.setId]),
    );
    expect(pgCode(wrongOrder)).toBe('23505');
    expect(pgConstraint(wrongOrder)).toBe(CURRENT_UQ);
    const sup = await s.client.query(`UPDATE ${SETS} SET superseded_at = clock_timestamp() WHERE set_id = $1`, [earlier.setId]);
    expect(sup.rowCount).toBe(1);
    const stamp = await s.client.query(`UPDATE ${SETS} SET submitted_at = clock_timestamp() WHERE set_id = $1`, [draft.setId]);
    expect(stamp.rowCount).toBe(1);
  });

  it('⛔ an UPDATE superseding an OPEN set is refused by the guard (23000, its own message) — before the CHECK', async () => {
    const s = await seed();
    const open = await insertSet(s);
    const err = await attempt(s, () =>
      s.client.query(`UPDATE ${SETS} SET superseded_at = clock_timestamp() WHERE set_id = $1`, [open.setId]),
    );
    expect(pgCode(err)).toBe('23000');
    expect(pgMessage(err)).toMatch(SUPERSEDE_ONE_WAY);
    // nor in the same UPDATE that submits it
    const both = await attempt(s, () =>
      s.client.query(`UPDATE ${SETS} SET submitted_at = clock_timestamp(), superseded_at = clock_timestamp() WHERE set_id = $1`, [
        open.setId,
      ]),
    );
    expect(pgCode(both)).toBe('23000');
    expect(pgMessage(both)).toMatch(SUPERSEDE_ONE_WAY);
  });

  it('⛔ an INSERT of an OPEN set with `superseded_at` set → 23514 naming the CHECK', async () => {
    const s = await seed();
    const err = await attempt(s, () => insertSet(s, { supersededAt: new Date() }));
    expect(pgCode(err)).toBe('23514');
    expect(pgConstraint(err)).toBe(SUPERSEDED_CHECK);
    await insertSet(s, { submittedAt: new Date(), supersededAt: new Date() }); // the control
  });

  it('⛔ re-stamping or clearing `superseded_at` is refused by the guard — for the app role AND the table owner', async () => {
    const s = await seed();
    const set = await insertSet(s, { submittedAt: new Date() });
    await s.client.query(`UPDATE ${SETS} SET superseded_at = clock_timestamp() WHERE set_id = $1`, [set.setId]); // the control
    const legs: [string, string][] = [
      ['clear', `UPDATE ${SETS} SET superseded_at = NULL WHERE set_id = $1`],
      ['re-stamp', `UPDATE ${SETS} SET superseded_at = superseded_at + interval '1 day' WHERE set_id = $1`],
    ];
    for (const role of ['app', 'owner'] as const) {
      if (role === 'owner') await s.client.query('RESET ROLE');
      for (const [label, text] of legs) {
        const err = await attempt(s, () => s.client.query(text, [set.setId]));
        expect(pgCode(err), `${role} ${label}`).toBe('23000');
        expect(pgMessage(err), `${role} ${label}`).toMatch(SUPERSEDE_ONE_WAY);
      }
    }
  });
});
