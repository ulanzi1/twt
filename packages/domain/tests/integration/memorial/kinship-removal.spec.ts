// Story 11b.5b — a named relative's own name removed through the helpline: the domain half against the LIVE database (Task 3;
// AC1's splice pin, AC2's refusals and one-entry-per-act, AC4 under `-575` Q2 A (the shown version only), KR5's reads).
// Every write goes through the REAL writer (`recordMemorialKinshipRemoval`) and is read back through the REAL readers
// (`readPublicMemorial`, `readMemorialTakedownDrive`, `readMemorialKinshipRemovals`). Lists are opaque ciphertext strings here (the
// domain ⛔ never decrypts) — `entryCount` stands for the length the API decrypted. Timestamps pinned in the past
// ([[project_db_clock_ordering_tests_tie]]). A fresh Pariwar per test.
// Live DB only — skips when DATABASE_URL is unset. Per-test BEGIN/ROLLBACK (setupLiveDb).

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import type { MemberId, PariwarId, PoolId, UserId } from '../../../src/ids/index.js';
import {
  kinshipRemovedIndexesOf,
  readMemorialChain,
  readMemorialKinshipRemovals,
  readMemorialTakedownDrive,
  readPublicMemorial,
  recordMemorialKinshipRemoval,
  shownMemorialLink,
} from '../../../src/memorial/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedClaim, seedMember, seedPool, seedUser } from '../_helpers.js';

/** A = approved · O = approved_with_omissions (leaves out list entry 0) · N = not_approved · P = pending · T = A, then trust-withdrawn. */
type Code = 'A' | 'O' | 'N' | 'P' | 'T';

interface Drive {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
  readonly poolId: PoolId;
  readonly versions: string[];
  readonly operator: UserId;
}

const BASE = Date.parse('2026-11-01T00:00:00Z');
let minute = 0;
const at = (): Date => new Date(BASE + (minute += 1) * 60_000);

async function seedDrive(codes: readonly Code[], opts: { list?: boolean } = {}): Promise<Drive> {
  const { tx } = getTx();
  const pariwarId = randomUUID() as PariwarId;
  const memberId = (await seedMember(tx, pariwarId, { state: 'active' })) as MemberId;
  const claimCaseId = await seedClaim(tx, pariwarId, { deceasedMemberId: memberId });
  const poolId = randomUUID() as PoolId;
  await seedPool(tx, pariwarId, { poolId, claimCaseId, currentState: 'closed', poolCanonicalIdentifier: `P-2026-11-${poolId.slice(0, 8)}` });
  const operator = (await seedUser(tx)) as UserId;
  const d: Drive = { pariwarId, memberId, poolId, versions: [], operator };
  for (const c of codes) await appendVersion(d, c, opts);
  return d;
}

async function appendVersion(d: Drive, code: Code, opts: { list?: boolean } = {}): Promise<string> {
  const { client } = getTx();
  const id = randomUUID();
  const claim = await client.query<{ claim_case_id: string }>(`SELECT claim_case_id FROM pools WHERE pool_id = $1`, [d.poolId]);
  await client.query(
    `INSERT INTO memorial_submissions (submission_id, pariwar_id, pool_id, claim_case_id, deceased_member_id, supersedes_submission_id,
       body_ciphertext, kinship_ciphertext, authorisation_copy_version, authorisation_locale, handover_recipient, handover_nominee_ref, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'enc:v1:body', $7, '2026-10-31.v4-pending-hi-review', 'hi', 'latest', $8, $9)`,
    [id, d.pariwarId, d.poolId, claim.rows[0]!.claim_case_id, d.memberId, d.versions.at(-1) ?? null, opts.list === false ? null : `enc:v1:list-${id}`, randomUUID(), at()],
  );
  const action = code === 'A' || code === 'T' ? 'approved' : code === 'O' ? 'approved_with_omissions' : code === 'N' ? 'not_approved' : null;
  if (action !== null) {
    await client.query(
      `INSERT INTO memorial_review_decisions (submission_id, pariwar_id, action, omissions, kinship_omissions, reason_code, actor_id, actor_display, decided_at)
       VALUES ($1, $2, $3, '[]', $4, $5, $6, 'Panel Member', $7)`,
      [
        id,
        d.pariwarId,
        action,
        action === 'approved_with_omissions' ? '[{"index":0,"reason":"against_the_law"}]' : '[]',
        action === 'not_approved' ? 'against_the_law' : null,
        randomUUID(),
        at(),
      ],
    );
  }
  if (code === 'T') await trustWithdraw(d, id);
  d.versions.push(id);
  return id;
}

async function trustWithdraw(d: Drive, submissionId: string): Promise<void> {
  await getTx().client.query(
    `INSERT INTO memorial_withdrawals (submission_id, pariwar_id, withdrawn_by, reason_code, actor_id, actor_display, withdrawn_at)
     VALUES ($1, $2, 'trust', 'against_the_law', $3, 'Panel Member', $4)`,
    [submissionId, d.pariwarId, randomUUID(), at()],
  );
}

function remove(d: Drive, index: number, over: { shownSubmissionId?: string; entryCount?: number } = {}) {
  const { tx } = getTx();
  return (async () => {
    const shown = shownMemorialLink(await readMemorialChain(tx, d));
    return recordMemorialKinshipRemoval(tx, {
      pariwarId: d.pariwarId,
      poolId: d.poolId,
      shownSubmissionId: over.shownSubmissionId ?? shown?.submission.submissionId ?? d.versions.at(-1)!,
      entryCount: over.entryCount ?? 4,
      index,
      actorId: d.operator,
      actorDisplay: 'Helpline Operator',
    });
  })();
}

describe.skipIf(!hasDatabase)('Story 11b.5b — the kinship removal (domain, live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('AC2 — ONE marker for the chosen position; the public read and the drive view carry its index; `carried` is 0', async () => {
    const d = await seedDrive(['A']);
    const { tx, client } = getTx();
    await enterAppScope(client, d.pariwarId);
    expect((await readPublicMemorial(tx, d))?.kinshipRemovedIndexes).toEqual([]);
    const out = await remove(d, 2);
    expect(out).toMatchObject({ ok: true, carried: 0 });
    if (!out.ok) return;
    expect(out.removal).toMatchObject({ submissionId: d.versions[0], entryIndex: 2, pariwarId: d.pariwarId, poolId: d.poolId, actorId: d.operator, actorDisplay: 'Helpline Operator' });
    expect((await readMemorialKinshipRemovals(tx, d)).map((r) => [r.submissionId, r.entryIndex])).toEqual([[d.versions[0], 2]]);
    expect((await readPublicMemorial(tx, d))?.kinshipRemovedIndexes).toEqual([2]);
    expect((await readMemorialTakedownDrive(tx, d))?.kinshipRemovedIndexes).toEqual([2]);
  });

  it('AC1 — the splice pin (11b.5a RD2): after two removals the stored list is byte-identical to before', async () => {
    const d = await seedDrive(['A']);
    const { client } = getTx();
    const read = async () => (await client.query<{ k: string }>(`SELECT kinship_ciphertext AS k FROM memorial_submissions WHERE submission_id = $1`, [d.versions[0]])).rows[0]!.k;
    const before = await read();
    await enterAppScope(client, d.pariwarId);
    expect((await remove(d, 0)).ok).toBe(true);
    expect((await remove(d, 3)).ok).toBe(true);
    await client.query('RESET ROLE');
    expect(await read()).toBe(before);
    expect(before).toBe(`enc:v1:list-${d.versions[0]}`);
  });

  it('AC2 — one entry per act: removing position 1 leaves position 3 (an identical entry is the API\'s to know) on the version', async () => {
    const d = await seedDrive(['A']);
    const { tx, client } = getTx();
    await enterAppScope(client, d.pariwarId);
    expect((await remove(d, 1)).ok).toBe(true);
    expect((await readPublicMemorial(tx, d))?.kinshipRemovedIndexes).toEqual([1]);
    expect((await remove(d, 3)).ok).toBe(true);
    expect((await readPublicMemorial(tx, d))?.kinshipRemovedIndexes).toEqual([1, 3]);
  });

  describe('AC2 — the refusals, in `recordMemorialTakedownRequest`\'s order, writing ⛔ no row', () => {
    it('nothing shown — no approval yet, or every version withdrawn ⇒ `not_found`', async () => {
      for (const codes of [['P'], ['N'], ['T']] as const) {
        const d = await seedDrive(codes);
        const { tx, client } = getTx();
        await enterAppScope(client, d.pariwarId);
        expect(await remove(d, 0, { shownSubmissionId: d.versions[0]! })).toEqual({ ok: false, refusal: 'not_found' });
        expect(await readMemorialKinshipRemovals(tx, d)).toEqual([]);
        await client.query('RESET ROLE');
      }
    });

    it('the deceased ERASED ⇒ `not_found` (before `shown_changed`)', async () => {
      const d = await seedDrive(['A']);
      const { tx, client } = getTx();
      await tx.execute(sql.raw("SET LOCAL app.member_state_writer = 'on'"));
      await client.query(`UPDATE members SET state = 'anonymized' WHERE member_id = $1`, [d.memberId]);
      await enterAppScope(client, d.pariwarId);
      expect(await remove(d, 0, { shownSubmissionId: randomUUID() })).toEqual({ ok: false, refusal: 'not_found' });
      expect(await readMemorialKinshipRemovals(tx, d)).toEqual([]);
    });

    it('the shown version changed (a newer approval, or a withdraw-approval fell back to an older one) ⇒ `shown_changed`', async () => {
      const d = await seedDrive(['O', 'A']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect(await remove(d, 1, { shownSubmissionId: d.versions[0]! })).toEqual({ ok: false, refusal: 'shown_changed' });
      await client.query('RESET ROLE');
      await trustWithdraw(d, d.versions[1]!);
      await enterAppScope(client, d.pariwarId);
      expect(await remove(d, 1, { shownSubmissionId: d.versions[1]! })).toEqual({ ok: false, refusal: 'shown_changed' });
      expect(await readMemorialKinshipRemovals(tx, d)).toEqual([]);
    });

    it('a position ⛔ visible now — out of range, negative, non-integer, left out by review, already removed, or a version with ⛔ no list ⇒ `entry_not_shown`', async () => {
      const d = await seedDrive(['O']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      for (const index of [4, 19, -1, 1.5]) expect(await remove(d, index)).toEqual({ ok: false, refusal: 'entry_not_shown' });
      expect(await remove(d, 0)).toEqual({ ok: false, refusal: 'entry_not_shown' }); // the review left entry 0 out
      expect((await remove(d, 2)).ok).toBe(true);
      expect(await remove(d, 2)).toEqual({ ok: false, refusal: 'entry_not_shown' }); // already removed — the lock re-read sees it
      expect((await readMemorialKinshipRemovals(tx, d)).map((r) => r.entryIndex)).toEqual([2]);
      await client.query('RESET ROLE');
      const noList = await seedDrive(['A'], { list: false });
      await enterAppScope(client, noList.pariwarId);
      expect(await remove(noList, 0, { entryCount: 0 })).toEqual({ ok: false, refusal: 'entry_not_shown' });
    });

    it('a COUNT the caller got wrong (NaN, fractional, negative, infinite) ⇒ `entry_not_shown` — ⛔ never a marker, ⛔ never a raw `23514` (code review P1)', async () => {
      const d = await seedDrive(['A']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      // `index >= NaN` is false, so a NaN count used to let ANY index through to the INSERT.
      for (const entryCount of [Number.NaN, 1.5, -1, Number.POSITIVE_INFINITY]) {
        expect(await remove(d, 1, { entryCount }), String(entryCount)).toEqual({ ok: false, refusal: 'entry_not_shown' });
      }
      expect(await readMemorialKinshipRemovals(tx, d)).toEqual([]);
      expect((await remove(d, 1)).ok).toBe(true); // control: the honest count writes
    });
  });

  describe('AC4 — `-575` Q2 A: the shown version only', () => {
    it('v1 (with omissions) and v2 (approved, shown) both list the person: the marker is on v2 ONLY; after a Trust withdraw-approval of v2 the page shows v1 WITH the entry (the ratified cost, ⛔ not a bug)', async () => {
      const d = await seedDrive(['O', 'A']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await readPublicMemorial(tx, d))?.submissionId).toBe(d.versions[1]);
      const out = await remove(d, 2);
      expect(out).toMatchObject({ ok: true, carried: 0 });
      const removals = await readMemorialKinshipRemovals(tx, d);
      expect(kinshipRemovedIndexesOf(removals, d.versions[1]!)).toEqual([2]);
      expect(kinshipRemovedIndexesOf(removals, d.versions[0]!)).toEqual([]);
      await client.query('RESET ROLE');
      await trustWithdraw(d, d.versions[1]!);
      await enterAppScope(client, d.pariwarId);
      const back = await readPublicMemorial(tx, d);
      expect(back?.submissionId).toBe(d.versions[0]);
      expect(back?.kinshipRemovedIndexes).toEqual([]);
      expect(back?.kinshipOmissions.map((k) => k.index)).toEqual([0]);
    });

    it('a NEWER version approved after a removal shows its own list in full — the marker stays on the version it was made on (`-575` Q1 A: the reviewer is told, ⛔ not the entry left out)', async () => {
      const d = await seedDrive(['O']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await remove(d, 3)).ok).toBe(true);
      await client.query('RESET ROLE');
      await appendVersion(d, 'A');
      await enterAppScope(client, d.pariwarId);
      const now = await readPublicMemorial(tx, d);
      expect(now?.submissionId).toBe(d.versions[1]);
      expect(now?.kinshipRemovedIndexes).toEqual([]);
      expect(kinshipRemovedIndexesOf(await readMemorialKinshipRemovals(tx, d), d.versions[0]!)).toEqual([3]);
    });

    it('the SAME position can be removed again on the NEWER version — one marker per version, ⛔ none carried (`-575` Q1 A: the person may call again)', async () => {
      const d = await seedDrive(['A']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await remove(d, 3)).ok).toBe(true);
      await client.query('RESET ROLE');
      await appendVersion(d, 'A');
      await enterAppScope(client, d.pariwarId);
      // The newer version shows the person's name again (its own list in full): the position is removable once more.
      const again = await remove(d, 3);
      expect(again).toMatchObject({ ok: true, carried: 0 });
      if (!again.ok) return;
      expect(again.removal).toMatchObject({ submissionId: d.versions[1], entryIndex: 3, actorId: d.operator });
      const removals = await readMemorialKinshipRemovals(tx, d);
      expect(removals.map((r) => `${r.submissionId}:${r.entryIndex}`).sort()).toEqual([`${d.versions[0]}:3`, `${d.versions[1]}:3`].sort());
      expect(kinshipRemovedIndexesOf(removals, d.versions[0]!)).toEqual([3]);
      expect(kinshipRemovedIndexesOf(removals, d.versions[1]!)).toEqual([3]);
      expect((await readPublicMemorial(tx, d))?.kinshipRemovedIndexes).toEqual([3]);
      // …and once is once: the same position on the same (newer) version is refused.
      expect(await remove(d, 3)).toEqual({ ok: false, refusal: 'entry_not_shown' });
    });
  });
});
