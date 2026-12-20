// Story 11b.5c — the members' app reads of the family memorial, against the LIVE database (Task 3.4; AC1 / AC2 / AC3 domain half;
// MC2 / MC4 of `2026-12-19-617`). The drive must be visible under the drive detail's OWN tuple (`MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES`)
// in the session's Pariwar; the memorial is the version the PUBLIC page shows, kept only when THAT version's permission names the
// members' app (`-432` R1 A — "memorials sent earlier … never appear in the app"). The domain ⛔ never decrypts: ciphertexts are opaque
// strings here. Every visibility leg starts from a non-null control. Timestamps pinned in the past. A fresh Pariwar per drive.
// Live DB only — skips when DATABASE_URL is unset. Per-test BEGIN/ROLLBACK (setupLiveDb).

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import type { MemberId, PariwarId, PoolId } from '../../../src/ids/index.js';
import {
  readMembersAppMemorial,
  readMembersAppMemorialPhotoTarget,
  readPublicMemorial,
  readPublicMemorialPhotoTarget,
} from '../../../src/memorial/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedClaim, seedMember, seedPool } from '../_helpers.js';

const V3 = '2026-10-25.v3-pending-hi-review';
const V4 = '2026-10-31.v4-pending-hi-review';

/** A = approved · O = approved_with_omissions · P = pending · T = approved, then withdrawn by the Trust. */
type Code = 'A' | 'O' | 'P' | 'T';
interface Step {
  readonly code: Code;
  readonly copyVersion?: string;
}

interface Drive {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
  readonly poolId: PoolId;
  readonly driveToken: string;
  readonly versions: string[];
}

const BASE = Date.parse('2026-11-05T00:00:00Z');
let minute = 0;
const at = (): Date => new Date(BASE + (minute += 1) * 60_000);

/** As the superuser: a deceased member, a claim, a pool (`closed` by default) and the chain, oldest first (v4 unless stated). */
async function seedDrive(
  steps: readonly (Code | Step)[],
  opts: { pariwarId?: string; poolState?: 'closed' | 'settled' | 'live' | 'spawned'; photo?: boolean } = {},
): Promise<Drive> {
  const { tx } = getTx();
  const pariwarId = (opts.pariwarId ?? randomUUID()) as PariwarId;
  const memberId = (await seedMember(tx, pariwarId, { state: 'active' })) as MemberId;
  const claimCaseId = await seedClaim(tx, pariwarId, { deceasedMemberId: memberId });
  const poolId = randomUUID() as PoolId;
  const driveToken = `tok-${randomUUID()}`;
  await seedPool(tx, pariwarId, {
    poolId,
    claimCaseId,
    currentState: opts.poolState ?? 'closed',
    poolCanonicalIdentifier: `P-2026-11-${poolId.slice(0, 8)}`,
    publicToken: driveToken,
  });
  const d: Drive = { pariwarId, memberId, poolId, driveToken, versions: [] };
  for (const s of steps) await appendVersion(d, typeof s === 'string' ? { code: s } : s, { photo: opts.photo });
  return d;
}

async function appendVersion(d: Drive, step: Step, opts: { photo?: boolean } = {}): Promise<string> {
  const { client } = getTx();
  const id = randomUUID();
  const claim = await client.query<{ claim_case_id: string }>(`SELECT claim_case_id FROM pools WHERE pool_id = $1`, [d.poolId]);
  await client.query(
    `INSERT INTO memorial_submissions (submission_id, pariwar_id, pool_id, claim_case_id, deceased_member_id, supersedes_submission_id,
       body_ciphertext, alt_text_ciphertext, photo_object_key, photo_mime, kinship_ciphertext, authorisation_copy_version,
       authorisation_locale, handover_recipient, handover_nominee_ref, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'enc:v1:body', $7, $8, $9, $10, $11, 'hi', 'latest', $12, $13)`,
    [
      id,
      d.pariwarId,
      d.poolId,
      claim.rows[0]!.claim_case_id,
      d.memberId,
      d.versions.at(-1) ?? null,
      opts.photo ? 'enc:v1:alt' : null,
      opts.photo ? `pariwar/${d.pariwarId}/memorial/${id}.jpg` : null,
      opts.photo ? 'image/jpeg' : null,
      `enc:v1:list-${id}`,
      step.copyVersion ?? V4,
      randomUUID(),
      at(),
    ],
  );
  const action = step.code === 'A' || step.code === 'T' ? 'approved' : step.code === 'O' ? 'approved_with_omissions' : null;
  if (action !== null) {
    await client.query(
      `INSERT INTO memorial_review_decisions (submission_id, pariwar_id, action, omissions, reason_code, actor_id, actor_display, decided_at)
       VALUES ($1, $2, $3, $4, NULL, $5, 'Panel Member', $6)`,
      [
        id,
        d.pariwarId,
        action,
        action === 'approved_with_omissions' ? '[{"field":"body","start":0,"end":3,"reason":"against_the_law"}]' : '[]',
        randomUUID(),
        at(),
      ],
    );
  }
  if (step.code === 'T') await trustWithdraw(d, id);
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

describe.skipIf(!hasDatabase)('Story 11b.5c — the members’ app memorial reads (domain, live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('readMembersAppMemorial (Task 3.2)', () => {
    it('a visible drive with a v4 shown version ⇒ the SAME version the public read returns, with its copy version', async () => {
      const d = await seedDrive(['O']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      const pub = await readPublicMemorial(tx, d);
      expect(pub?.submissionId).toBe(d.versions[0]);
      expect(pub?.authorisationCopyVersion).toBe(V4);
      const out = await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken });
      expect(out).toEqual({ poolId: d.poolId, version: pub });
    });

    it('every drive-detail visible state reads (live, closed, settled); `spawned`, an unknown token and another Pariwar’s drive are `null` (⇒ the 404) — each after a control', async () => {
      for (const poolState of ['live', 'closed', 'settled'] as const) {
        const d = await seedDrive(['A'], { poolState });
        const { tx, client } = getTx();
        await enterAppScope(client, d.pariwarId);
        expect((await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken }))?.poolId, poolState).toBe(d.poolId);
        await client.query('RESET ROLE');
      }
      const d = await seedDrive(['A']);
      const other = await seedDrive(['A']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken }))?.version).not.toBeNull();
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: 'no-such-token' })).toBeNull();
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: other.driveToken })).toBeNull();
      // ⭐ The EXPLICIT `pariwar_id` predicate, proven WITHOUT RLS (as the superuser — RLS alone would hide the other drive under
      // `twt_app`, so the leg above cannot fail on its own): the other drive's token resolves under ITS Pariwar (the control) and is
      // `null` under this one.
      await client.query('RESET ROLE');
      expect((await readMembersAppMemorial(tx, { pariwarId: other.pariwarId, driveToken: other.driveToken }))?.poolId).toBe(other.poolId);
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: other.driveToken })).toBeNull();
      await tx.execute(sql.raw("SET LOCAL app.pool_state_writer = 'on'"));
      await client.query(`UPDATE pools SET current_state = 'spawned' WHERE pool_id = $1`, [d.poolId]);
      await tx.execute(sql.raw("SET LOCAL app.pool_state_writer = 'off'"));
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken })).toBeNull();
    });

    it('a v3 shown version ⇒ `{poolId, version: null}` while the PUBLIC read still returns it', async () => {
      const d = await seedDrive([{ code: 'A', copyVersion: V3 }]);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await readPublicMemorial(tx, d))?.submissionId).toBe(d.versions[0]);
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken })).toEqual({ poolId: d.poolId, version: null });
    });

    it('a v3 shown version with a v4 head still with the Trust ⇒ `version: null` (the version SHOWN governs, ⛔ never the head)', async () => {
      const d = await seedDrive([{ code: 'O', copyVersion: V3 }, 'P']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await readPublicMemorial(tx, d))?.submissionId).toBe(d.versions[0]);
      expect((await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken }))?.version).toBeNull();
    });

    it('the Trust withdraws the shown v4 ⇒ the public page FALLS BACK to the older v3, and the members’ app shows nothing', async () => {
      const d = await seedDrive([{ code: 'O', copyVersion: V3 }, 'A']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken }))?.version?.submissionId).toBe(d.versions[1]);
      await client.query('RESET ROLE');
      await trustWithdraw(d, d.versions[1]!);
      await enterAppScope(client, d.pariwarId);
      expect((await readPublicMemorial(tx, d))?.submissionId).toBe(d.versions[0]);
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken })).toEqual({ poolId: d.poolId, version: null });
    });

    it('⛔ no shown version (only a pending one) ⇒ `{poolId, version: null}`', async () => {
      const d = await seedDrive(['P']);
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorial(tx, { pariwarId: d.pariwarId, driveToken: d.driveToken })).toEqual({ poolId: d.poolId, version: null });
    });
  });

  describe('readMembersAppMemorialPhotoTarget (Task 3.3)', () => {
    it('a v4 shown photo ⇒ the public target; v3 shown ⇒ `null` while the public target still returns it', async () => {
      const d4 = await seedDrive(['A'], { photo: true });
      const d3 = await seedDrive([{ code: 'A', copyVersion: V3 }], { photo: true, pariwarId: d4.pariwarId });
      const { tx, client } = getTx();
      await enterAppScope(client, d4.pariwarId);
      const pub4 = await readPublicMemorialPhotoTarget(tx, d4.pariwarId, d4.driveToken);
      expect(pub4).toMatchObject({ mime: 'image/jpeg' });
      // Note 15 — the members' target is the public one PLUS the shown version's submission id (the marker's input).
      expect(await readMembersAppMemorialPhotoTarget(tx, d4.pariwarId, d4.driveToken)).toEqual({ ...pub4, submissionId: d4.versions[0] });
      expect(await readPublicMemorialPhotoTarget(tx, d3.pariwarId, d3.driveToken)).toMatchObject({ mime: 'image/jpeg' });
      expect(await readMembersAppMemorialPhotoTarget(tx, d3.pariwarId, d3.driveToken)).toBeNull();
    });

    it('`spawned`, an unknown token, another Pariwar’s drive and a photo the Trust left out are `null` — after a control', async () => {
      // `O` (approved_with_omissions): a left-out photo needs that action (CHECK `…_omissions_iff_action`).
      const d = await seedDrive(['O'], { photo: true });
      const other = await seedDrive(['A'], { photo: true });
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken)).not.toBeNull();
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, 'no-such-token')).toBeNull();
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, other.driveToken)).toBeNull();
      await client.query('RESET ROLE');
      // The explicit predicate WITHOUT RLS (superuser): the control under the other Pariwar, then `null` under this one.
      expect(await readMembersAppMemorialPhotoTarget(tx, other.pariwarId, other.driveToken)).not.toBeNull();
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, other.driveToken)).toBeNull();
      await client.query(`UPDATE memorial_review_decisions SET photo_left_out_reason = 'identifies_a_child' WHERE submission_id = $1`, [d.versions[0]]);
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken)).toBeNull();
      await client.query('RESET ROLE');
      await client.query(`UPDATE memorial_review_decisions SET photo_left_out_reason = NULL WHERE submission_id = $1`, [d.versions[0]]);
      await tx.execute(sql.raw("SET LOCAL app.pool_state_writer = 'on'"));
      await client.query(`UPDATE pools SET current_state = 'spawned' WHERE pool_id = $1`, [d.poolId]);
      await tx.execute(sql.raw("SET LOCAL app.pool_state_writer = 'off'"));
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken)).toBeNull();
    });

    it('an ERASED deceased ⇒ `null` (the object was deleted best-effort) — after a control', async () => {
      const d = await seedDrive(['A'], { photo: true });
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken)).toMatchObject({ mime: 'image/jpeg' });
      await client.query('RESET ROLE');
      await tx.execute(sql.raw("SET LOCAL app.member_state_writer = 'on'"));
      await client.query(`UPDATE members SET state = 'anonymized' WHERE member_id = $1`, [d.memberId]);
      await enterAppScope(client, d.pariwarId);
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken)).toBeNull();
    });

    it('the Trust withdraws the shown v4 photo ⇒ the public target FALLS BACK to the older v3 photo, and the members\u2019 app target is `null` (Trap 1)', async () => {
      const d = await seedDrive([{ code: 'O', copyVersion: V3 }, 'A'], { photo: true });
      const { tx, client } = getTx();
      await enterAppScope(client, d.pariwarId);
      expect((await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken))?.objectKey).toContain(d.versions[1]);
      await client.query('RESET ROLE');
      await trustWithdraw(d, d.versions[1]!);
      await enterAppScope(client, d.pariwarId);
      expect((await readPublicMemorialPhotoTarget(tx, d.pariwarId, d.driveToken))?.objectKey).toContain(d.versions[0]);
      expect(await readMembersAppMemorialPhotoTarget(tx, d.pariwarId, d.driveToken)).toBeNull();
    });
  });

  describe('the drive detail\u2019s 404 set includes a pool with ⛔ no claim row (the INNER join)', () => {
    it('a pool whose `claim_case_id` names ⛔ no claim (the column is un-FK\u2019d) ⇒ `null` (the 404) — after a control', async () => {
      const control = await seedDrive(['A']);
      const { tx, client } = getTx();
      const pariwarId = control.pariwarId;
      const orphan = `tok-${randomUUID()}`;
      await seedPool(tx, pariwarId, { poolId: randomUUID(), claimCaseId: randomUUID(), currentState: 'closed', poolCanonicalIdentifier: `P-2026-11-${randomUUID().slice(0, 8)}`, publicToken: orphan });
      await enterAppScope(client, pariwarId);
      expect((await readMembersAppMemorial(tx, { pariwarId, driveToken: control.driveToken }))?.poolId).toBe(control.poolId);
      expect(await readMembersAppMemorial(tx, { pariwarId, driveToken: orphan })).toBeNull();
    });
  });
});
