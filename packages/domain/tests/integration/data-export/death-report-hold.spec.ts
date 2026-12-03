// Story 12.4b — the download HOLD (`2026-12-03-549` Q2 B, Trustee-ratified; `2026-12-03-550` QE11, QE13; AC10 (a)). Live DB.
//
// HELD ⇔ the member's death report stands AND (the persisted offer-gate verdict is not `true`, OR the export has no build instant, OR
// the standing list is at its cap, OR a standing claim was filed at or after the export's `ready_at`) — `2026-12-03-551` item 3, which
// supersedes `-550` QE11's rule (legs (1)–(9) below set the verdict `true`, so they exercise the timestamp leg). Cancelled ⇒
// `status = 'expired'`, artifact NULLED. Per-test ROLLBACK; one transaction has ONE `now()`, so the claim's `created_at` is the
// transaction's start and every `ready_at` below is written RELATIVE to it in SQL ([[project_db_clock_ordering_tests_tie]]).
//
//   leg | the export was built …                      | claim / finding            | held?
//   (1) | (any)                                       | no claim                   | no  — and the claims are ⛔ read
//   (2) | AFTER the claim was filed (now() + 1 hour)  | standing                   | no  — ⭐ the guard against holding every download
//   (3) | BEFORE the claim was filed (2000-01-01)     | standing                   | YES — flipped to expired, artifact nulled
//   (4) | at the claim's own instant                  | standing                   | YES (">=": a claim filed during a build)
//   (5) | before                                      | released (innocent finding)| no
//   (6) | before                                      | GUILTY finding             | YES
//   (7) | before                                      | another member's / another Pariwar's claim | no
//   (8) | a consumed or a pending export              | standing                   | untouched
//   (9) | `ready` with NO build instant (hand-made)   | standing                   | YES (fail closed)
//   (10)| (pure) the standing list at its cap         | —                          | YES (fail closed)
//   (11)| a CANCELLED download, consumed afterwards   | (cancelled above)          | markExportConsumed loses — ⛔ overwritten (review round 2, P1)

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  flagClaimForFraudInvestigation,
  recordFraudFinding,
  STANDING_DEATH_REPORTS_LIMIT,
  type FraudFindingOutcome,
} from '../../../src/claim/index.js';
import { cancelHeldExportsForMember, isExportHeldByDeathReport, markExportConsumed } from '../../../src/data-export/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimNomineeFindingId as toFindingId,
  dataExportId as toDataExportId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { driveClaimTo, enterAppScope, seedClaim } from '../_helpers.js';
import { seedMemberRow } from '../marketplace/_lead-handoff-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const OPERATOR = 'a6a6a6a6-0000-4000-8000-0000000000aa';
const DA = 'd6d6d6d6-0000-4000-8000-0000000000bb';

/** A `ready`, uncollected export whose `ready_at` is the SQL expression given (relative to the transaction's `now()`). */
async function readyExport(client: Client, p: string, memberId: string, readyAtSql: string | null): Promise<string> {
  const res = await client.query<{ export_id: string }>(
    `INSERT INTO data_exports (member_id, pariwar_id, status, requested_at, ready_at, expires_at, artifact_ciphertext, artifact_bytes, offer_sections_withheld)
     VALUES ($1, $2, 'ready', now(), ${readyAtSql ?? 'NULL'}, now() + interval '1 day', 'enc:v1:fixture', 3, true) RETURNING export_id`,
    [memberId, p],
  );
  return res.rows[0]!.export_id;
}

async function exportRow(client: Client, exportId: string): Promise<{ status: string; artifact_ciphertext: string | null }> {
  return (await client.query('SELECT status, artifact_ciphertext FROM data_exports WHERE export_id = $1', [exportId])).rows[0];
}

async function investigate(client: Client, p: PariwarId, cid: ClaimId, outcome: FraudFindingOutcome): Promise<void> {
  const base = { claimCaseId: cid, pariwarId: p, noteCiphertext: 'enc:v1:note', actor: 'operator' as const };
  await flagClaimForFraudInvestigation(client, { ...base, stepId: toStepId(randomUUID()), actorId: OPERATOR, actorDisplay: 'Helpline Operator' });
  await recordFraudFinding(client, {
    ...base,
    outcome,
    aliveConfirmation: 'in_person',
    stepId: toStepId(randomUUID()),
    findingId: toFindingId(randomUUID()),
    actorId: DA,
    actorDisplay: 'District Admin',
  });
}

const cancel = (client: Client, p: PariwarId, memberId: string) =>
  cancelHeldExportsForMember(bindScopedDb(client), { pariwarId: p, memberId: toMemberId(memberId) });

describe.skipIf(!hasDatabase)('Story 12.4b — the download hold (-549 Q2 B; -550 QE11, QE13; AC10 (a))', { timeout: 60000 }, () => {
  setupLiveDb();

  it('(1) no claim ⇒ not held', async () => {
    const { client } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    expect(await cancel(client, p, memberId)).toEqual([]);
    expect((await exportRow(client, id)).status).toBe('ready');
  });

  it('⭐ (2) built AFTER the claim was filed ⇒ NOT held (its offer sections are already empty) — the guard against holding every download', async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    await seedClaim(tx, p, { deceasedMemberId: memberId });
    const id = await readyExport(client, p, memberId, `now() + interval '1 hour'`);
    expect(await cancel(client, p, memberId)).toEqual([]);
    expect((await exportRow(client, id)).status).toBe('ready');
  });

  it('⭐ (3) built BEFORE the claim was filed ⇒ HELD: flipped to expired, the artifact nulled', async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    await seedClaim(tx, p, { deceasedMemberId: memberId });
    expect(await cancel(client, p, memberId)).toEqual([id]);
    expect(await exportRow(client, id)).toEqual({ status: 'expired', artifact_ciphertext: null });
    expect(await cancel(client, p, memberId)).toEqual([]); // a second call finds nothing left to cancel
  });

  it('(4) built at the claim\'s own instant ⇒ HELD (a claim filed during a build over-cancels, safely)', async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    await seedClaim(tx, p, { deceasedMemberId: memberId });
    const id = await readyExport(client, p, memberId, 'now()');
    expect(await cancel(client, p, memberId)).toEqual([id]);
  });

  it('(5) the claim released by an innocent finding ⇒ not held', async () => {
    const { client } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    await enterAppScope(client, p);
    const cid = randomUUID() as ClaimId;
    await driveClaimTo(client, p, cid, memberId, 'verifier_review');
    await investigate(client, p, cid, 'innocent');
    expect(await cancel(client, p, memberId)).toEqual([]);
    expect((await exportRow(client, id)).status).toBe('ready');
  });

  it('(6) a GUILTY finding does not release the report ⇒ HELD', async () => {
    const { client } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    await enterAppScope(client, p);
    const cid = randomUUID() as ClaimId;
    await driveClaimTo(client, p, cid, memberId, 'verifier_review');
    await investigate(client, p, cid, 'guilty');
    expect(await cancel(client, p, memberId)).toEqual([id]);
  });

  it("(7) a claim naming ANOTHER member, and one in ANOTHER Pariwar naming this member's id ⇒ not held", async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const other = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    await seedClaim(tx, p, { deceasedMemberId: other });
    await seedClaim(tx, toPariwarId(randomUUID()), { deceasedMemberId: memberId });
    expect(await cancel(client, p, memberId)).toEqual([]);
    expect((await exportRow(client, id)).status).toBe('ready');
  });

  it('(8) a consumed export and a pending export are untouched', async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const consumed = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    await client.query("UPDATE data_exports SET status = 'consumed', consumed_at = now() WHERE export_id = $1", [consumed]);
    const pending = (
      await client.query<{ export_id: string }>(
        `INSERT INTO data_exports (member_id, pariwar_id, status, requested_at) VALUES ($1, $2, 'pending', now()) RETURNING export_id`,
        [memberId, p],
      )
    ).rows[0]!.export_id;
    await seedClaim(tx, p, { deceasedMemberId: memberId });
    expect(await cancel(client, p, memberId)).toEqual([]);
    expect((await exportRow(client, consumed)).status).toBe('consumed');
    expect((await exportRow(client, pending)).status).toBe('pending');
  });

  it('(9) a READY export with no build instant (hand-made) ⇒ HELD while a report stands (fail closed)', async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, null);
    expect(await cancel(client, p, memberId)).toEqual([]); // no report yet — not held
    await seedClaim(tx, p, { deceasedMemberId: memberId });
    expect(await cancel(client, p, memberId)).toEqual([id]);
  });

  it('⭐ (11) a CANCELLED download cannot be consumed afterwards — `markExportConsumed` matches only a `ready` row (review round 2, P1)', async () => {
    const { client, tx } = getTx();
    const p = toPariwarId(randomUUID());
    const memberId = await seedMemberRow(client, p);
    const id = await readyExport(client, p, memberId, `'2000-01-01T00:00:00Z'::timestamptz`);
    await seedClaim(tx, p, { deceasedMemberId: memberId });
    expect(await cancel(client, p, memberId)).toEqual([id]);
    // The shape of the race: a download read the row `ready`, is still waiting on the KMS decrypt, and only now stamps `consumed_at` —
    // AFTER another request's cancellation committed. The cancellation leaves `consumed_at` NULL, so only the status guard stops this.
    expect(await markExportConsumed(bindScopedDb(client), toDataExportId(id), toMemberId(memberId), new Date())).toBe(false); // ⭐ RED without `status = 'ready'`: true
    expect(await exportRow(client, id)).toEqual({ status: 'expired', artifact_ciphertext: null }); // the cancellation stands, ⛔ overwritten as `consumed`
    // CONTROL — the same call on a `ready` row wins, and a second call loses (the one-time guard is intact).
    const fresh = await readyExport(client, p, memberId, `now() + interval '1 hour'`);
    expect(await markExportConsumed(bindScopedDb(client), toDataExportId(fresh), toMemberId(memberId), new Date())).toBe(true);
    expect(await markExportConsumed(bindScopedDb(client), toDataExportId(fresh), toMemberId(memberId), new Date())).toBe(false);
    expect((await exportRow(client, fresh)).status).toBe('consumed');
  });

  it('the persisted build verdict overrides an older claim timestamp; legacy verdicts fail closed', () => {
    const readyAt = new Date('2026-12-03T10:00:01Z');
    const standing = [{ claimCaseId: randomUUID(), currentState: 'intake_pending', filedAt: new Date('2026-12-03T10:00:00Z') }];
    expect(isExportHeldByDeathReport(readyAt, standing, false)).toBe(true);
    expect(isExportHeldByDeathReport(readyAt, standing, null)).toBe(true);
    expect(isExportHeldByDeathReport(readyAt, standing, true)).toBe(false);
    expect(isExportHeldByDeathReport(readyAt, [], null)).toBe(false);
  });

  it('(10) the standing list at its cap ⇒ HELD (it may be truncated — fail closed); one claim before the build ⇒ not', () => {
    const builtAt = new Date('2026-12-03T10:00:00Z');
    const old = (n: number) =>
      Array.from({ length: n }, () => ({ claimCaseId: randomUUID(), currentState: 'settled', filedAt: new Date('2026-01-01T00:00:00Z') }));
    expect(isExportHeldByDeathReport(builtAt, old(1), true)).toBe(false);
    expect(isExportHeldByDeathReport(builtAt, old(STANDING_DEATH_REPORTS_LIMIT), true)).toBe(true);
    expect(isExportHeldByDeathReport(builtAt, [])).toBe(false);
  });
});
