// Story 3.20 (Task 8; AC9; Decision `2026-12-24-632` DL5 A) — RTBF over a member's designations, live. Per-test ROLLBACK.
// Rows are written the way production writes them (`recordMemberDesignation`, as `twt_app` in the member's Pariwar scope); the erasure
// runs as `twt_app` too (`anonymizeMember` under the caller's scope tx). Proves: the text gone, the ROWS kept (when each was recorded),
// another member's row untouched, a SECOND erasure runs (the `IS NOT NULL` filter — the guard would otherwise abort it), and 0248's guard
// refusing (23000 as the owner; 42501 first as `twt_app`, the column-scoped grant) any other UPDATE and a non-NULL value written back onto an erased row — each refusal paired with a control that
// succeeds in the same savepoint shape (a post-savepoint assertion alone cannot fail).
import { describe, expect, it } from 'vitest';

import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { memberId as toMemberId, type PariwarId } from '../../../src/ids/index.js';
import { anonymizeMember } from '../../../src/member/anonymize.js';
import { recordMemberDesignation } from '../../../src/member/designation.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedMember } from '../_helpers.js';

const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const kekRef = { resourceName: 'fake:rtbf-3-20-kek' };
const PID = PARIWAR_A as PariwarId;

/** The SQLSTATE of a refusal, whether the driver or drizzle's query wrapper raised it. */
const sqlState = (e: unknown): string | undefined => {
  const err = e as { code?: string; cause?: { code?: string } } | undefined;
  return err?.code ?? err?.cause?.code;
};

describe.skipIf(!hasDatabase)('Story 3.20 — RTBF over member_designations (AC9; DL5 A)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('⭐ the text → NULL, the rows kept; another member untouched; a second erasure runs; the guard refuses any other UPDATE and an un-erase (23000)', async () => {
    const { client, tx } = getTx();
    // The members first, as the superuser.
    const mid = toMemberId(await seedMember(tx, PID, { state: 'withdrawn' }));
    const other = toMemberId(await seedMember(tx, PID, { state: 'active' }));
    await enterAppScope(client, PID);
    for (const d of ['सहायक अध्यापक', 'प्रधानाध्यापक']) expect((await recordMemberDesignation(tx, { pariwarId: PID, memberId: mid, designation: d })).kind).toBe('recorded');
    expect((await recordMemberDesignation(tx, { pariwarId: PID, memberId: other, designation: 'लिपिक' })).kind).toBe('recorded');
    const rows = async (m: string) =>
      (await client.query<Record<string, unknown>>('SELECT * FROM member_designations WHERE member_id = $1 ORDER BY designation_id', [m])).rows;
    const before = await rows(mid);
    expect(before.map((r) => r.designation).sort()).toEqual(['प्रधानाध्यापक', 'सहायक अध्यापक']);

    await anonymizeMember(tx, { kms, kekRef }, { memberId: mid, pariwarId: PID });

    const after = await rows(mid);
    expect(after).toHaveLength(2);
    expect(after.map((r) => r.designation)).toEqual([null, null]);
    const withoutText = (r: Record<string, unknown>) => Object.fromEntries(Object.entries(r).filter(([c]) => c !== 'designation'));
    expect(after.map(withoutText)).toEqual(before.map(withoutText));
    expect((await rows(other)).map((r) => r.designation)).toEqual(['लिपिक']);

    // A SECOND erasure (a re-run) completes — the filter skips the erased rows the guard would otherwise refuse.
    await anonymizeMember(tx, { kms, kekRef }, { memberId: mid, pariwarId: PID });
    expect((await rows(mid)).map((r) => r.designation)).toEqual([null, null]);

    const refused = async (statement: string, params: unknown[]): Promise<string | undefined> => {
      await client.query('SAVEPOINT guard');
      let err: unknown;
      try {
        await client.query(statement, params);
      } catch (e) {
        err = e;
      }
      await client.query('ROLLBACK TO SAVEPOINT guard');
      return sqlState(err);
    };
    // An un-erase (a value written back onto an erased row) and any other column are refused by the guard.
    expect(await refused(`UPDATE member_designations SET designation = 'वापस' WHERE member_id = $1`, [mid])).toBe('23000');
    // Another column: as `twt_app` the column-scoped UPDATE grant refuses it first (42501); as the owner the guard does (23000).
    const otherColumn = `UPDATE member_designations SET created_at = created_at - interval '1 day' WHERE member_id = $1`;
    expect(await refused(otherColumn, [mid])).toBe('42501');
    await client.query('RESET ROLE');
    expect(await refused(otherColumn, [mid])).toBe('23000');
    expect(await refused(`UPDATE member_designations SET designation = 'वापस' WHERE member_id = $1`, [mid])).toBe('23000');
    await enterAppScope(client, PID);
    // CONTROL — the same savepoint shape admits the erasure arm on the other member's live row (non-NULL → NULL).
    expect(await refused(`UPDATE member_designations SET designation = NULL WHERE member_id = $1`, [other])).toBeUndefined();
  });
});
