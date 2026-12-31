// Story 7.14 (AC8, F4) — a family's statement added to the WRONG drive, then to the right one. Live DB (:5433), the REAL matcher.
//
// Staff now choose the drive, so the mistake is possible. Until 7.14 a bank line's saved id had no drive in it: the lines stayed with the
// first drive, adding the file to the right one saved nothing, and its members were told "wrong pool" for good.
//
// Story 7.16 — … and taken back again: see the last tests; the whole journey is `apps/api/tests/integration/reconciliation/statement-withdraw-end-to-end.spec.ts`.
//
// Own-committing, under a fresh Pariwar; membership, never global counts.

import { randomUUID } from 'node:crypto';

import type { BankStatementStorage } from '@twt/contracts';
import { createDb, ids, pool as poolDomain, reconciliation, withPariwarScope, type CreatedDb } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { runReconciliationMatch } from '../src/matcher/matcher-worker.js';
import { runCycleOpenAlert } from '../src/scheduler/cycle-open-alert.js';
import { cleanupPoolCohort, seedPoolCohort, type SeededPoolCohort } from './pool-cohort-seed.js';

const encryption = buildJobsEncryptionDeps('statement-wrong-drive-live-pepper');
const DATABASE_URL = process.env['DATABASE_URL'];

describe.skipIf(!DATABASE_URL)('a statement added to the wrong drive (live DB :5433)', () => {
  let created: CreatedDb;
  let pool: pg.Pool;
  let cohort: SeededPoolCohort;
  const pariwarId = randomUUID();
  const pariwar = ids.pariwarId(pariwarId);
  const files = new Map<string, Uint8Array>();
  const storage = { getBytes: async (key: string) => files.get(key)! } as unknown as BankStatementStorage;

  beforeAll(async () => {
    created = createDb(DATABASE_URL!, { ssl: false, max: 6 });
    pool = created.pool;
    cohort = await seedPoolCohort(pool, { scale: 3, n: 2, cycleCount: 6, pariwarId, committedAt: new Date() });
  }, 60_000);

  afterAll(async () => {
    if (!pool) return;
    for (const table of ['bank_statement_entries', 'alerts']) {
      await pool.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwarId]).catch((err: unknown) => {
        console.warn('[statement-wrong-drive-live] cleanup residue:', String(err));
      });
    }
    await cleanupPoolCohort(pool, pariwarId);
    await pool.end();
  }, 60_000);

  type Cycle = SeededPoolCohort['cycles'][number];
  interface Drive {
    readonly poolId: string;
    readonly claimCaseId: string;
  }
  const envelope = (cycleId: string) => ({ requestId: 'f4', pariwarId, actorId: null, traceId: 'f4', payload: { cycleId } });
  const match = (cycle: Cycle) => runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(cycle.cycleId));

  /** One cycle with two live drives, through the real spawn and open. */
  async function openTwoDrives(cycle: Cycle): Promise<{ alertId: string; a: Drive; b: Drive }> {
    const cycleId = ids.cycleFreezeCommitId(cycle.cycleId);
    const plan = await withPariwarScope(pool, pariwarId, (db) =>
      poolDomain.planCycleSpawn(db, { pariwarId: pariwar, cycleId, frozenClaims: cycle.frozenClaims }),
    );
    for (const child of plan.children) {
      await withPariwarScope(pool, pariwarId, (_db, client) =>
        poolDomain.spawnChildPool(client, child, poolDomain.createPoolAssignmentSeam(), cohort.memberIds, true),
      );
    }
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      poolDomain.finalizeCycleIfComplete(client, { pariwarId: pariwar, cycleId, poolCount: 2 }),
    );
    const { alertId } = await runCycleOpenAlert({ pool }, envelope(cycle.cycleId));
    const { rows } = await pool.query<{ pool_id: string; claim_case_id: string }>(
      'SELECT pool_id, claim_case_id FROM pools WHERE cycle_id = $1 ORDER BY pool_index',
      [cycle.cycleId],
    );
    const [a, b] = rows.map((r) => ({ poolId: r.pool_id, claimCaseId: r.claim_case_id }));
    return { alertId, a: a!, b: b! };
  }

  async function put(streamId: string, type: string, payload: unknown): Promise<void> {
    await pool.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, $2, $3::jsonb, max(event_version) + 1, NULL, $4 FROM events_log WHERE stream_id = $1`,
      [streamId, type, JSON.stringify(payload), pariwarId],
    );
  }

  const enterUtr = (alertId: string, drive: Drive, memberId: string, utr: string) =>
    put(alertId, 'contribution.utr-attested', {
      actor: 'member', trigger: 'contribution.utr_attested', poolId: drive.poolId, memberId, utr, attestation_only: true,
      tr: poolDomain.deriveContributionReference({ memberId: ids.memberId(memberId), alertId: ids.alertId(alertId) }),
    });

  /** One statement file, stored once per upload as the API does, with the SAME bytes. */
  async function statement(utrs: readonly string[]): Promise<Uint8Array> {
    const { rows } = await pool.query<{ d: string }>(`SELECT to_char(now() AT TIME ZONE 'Asia/Kolkata', 'DD/MM/YYYY') AS d`);
    const day = rows[0]!.d;
    return Buffer.from(
      [
        'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance',
        ...utrs.map((utr, i) => `${day},${day},UPI/CR/${utr}/PAYER/fmt@oksbi/Contribution,${utr},,Rs. 500.00,${String(1000 + 500 * i)}.00`),
      ].join('\n'),
    );
  }
  async function addTo(drive: Drive, bytes: Uint8Array, parserVersion = 'sbi@1'): Promise<void> {
    const objectKey = `f4/${randomUUID()}`;
    files.set(objectKey, bytes);
    await put(
      drive.poolId,
      reconciliation.RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
      reconciliation.ReconciliationStatementUploadedPayloadSchema.parse({
        poolId: drive.poolId, claimCaseId: drive.claimCaseId, bankCode: 'sbi', objectKey, parsed: true, parserVersion,
        rowsParsed: 1, rowsRejected: 0, uploadedByRole: 'staff', coversFrom: '2000-01-01', coversTo: '2099-12-31', daysPrinted: true, // more than the drive's days (Story 7.18)
      }),
    );
  }

  async function verdicts(alertId: string): Promise<{ type: string; pool: string; member: string; reason: string | null }[]> {
    const { rows } = await pool.query<{ type: string; pool: string; member: string; reason: string | null }>(
      `SELECT event_type AS type, payload ->> 'poolId' AS pool, payload ->> 'memberId' AS member, payload ->> 'reason' AS reason
         FROM events_log
        WHERE stream_id = $1 AND event_type IN ('contribution.confirmed', 'contribution.reconciliation-mismatch') ORDER BY event_version`,
      [alertId],
    );
    return rows;
  }
  const confirmed = async (alertId: string) =>
    (await verdicts(alertId)).filter((v) => v.type === 'contribution.confirmed').map(({ pool: p, member }) => ({ pool: p, member }));
  async function linesOf(drive: Drive): Promise<number> {
    const { rows } = await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM bank_statement_entries WHERE pool_id = $1', [drive.poolId]);
    return rows[0]!.n;
  }

  it('⭐ F4 — wrong drive first, read, then the right drive: its members are confirmed', async () => {
    const cycle = cohort.cycles[0]!;
    const { alertId, a, b } = await openTwoDrives(cycle);
    const [m1, m2] = [cohort.memberIds[0]!, cohort.memberIds[1]!];
    await enterUtr(alertId, b, m1, '820000000001');
    await enterUtr(alertId, b, m2, '820000000002');
    const bytes = await statement(['820000000001', '820000000002']);

    await addTo(a, bytes); // the mistake
    await match(cycle);
    expect(await confirmed(alertId)).toEqual([]);
    // Until the file is added to the right drive, "wrong pool" is what the matcher can tell (DL6 (iii)).
    expect((await verdicts(alertId)).map((v) => v.reason)).toEqual(['wrong_pool', 'wrong_pool']);

    await addTo(b, bytes); // the repair
    await match(cycle);
    expect([await linesOf(a), await linesOf(b)]).toEqual([2, 2]);
    const after = await confirmed(alertId);
    expect(after).toHaveLength(2);
    expect(after).toEqual(expect.arrayContaining([{ pool: b.poolId, member: m1 }, { pool: b.poolId, member: m2 }]));

    await match(cycle); // reading the same files for the same drives adds nothing
    expect([await linesOf(a), await linesOf(b)]).toEqual([2, 2]);
    expect(await confirmed(alertId)).toHaveLength(2);
  }, 60_000);

  it('F4 — right drive first, then the wrong one as well: still confirmed in the right drive, once each', async () => {
    const cycle = cohort.cycles[1]!;
    const { alertId, a, b } = await openTwoDrives(cycle);
    const [m1, m2] = [cohort.memberIds[0]!, cohort.memberIds[1]!];
    await enterUtr(alertId, b, m1, '820000000011');
    await enterUtr(alertId, b, m2, '820000000012');
    const bytes = await statement(['820000000011', '820000000012']);
    await addTo(b, bytes);
    await addTo(a, bytes);
    await match(cycle);
    const after = await confirmed(alertId);
    expect(after).toHaveLength(2);
    expect(after).toEqual(expect.arrayContaining([{ pool: b.poolId, member: m1 }, { pool: b.poolId, member: m2 }]));
    expect((await verdicts(alertId)).filter((v) => v.type !== 'contribution.confirmed')).toEqual([]);
  }, 60_000);

  it('a number found ONLY in another drive is still `wrong_pool`', async () => {
    const cycle = cohort.cycles[2]!;
    const { alertId, a, b } = await openTwoDrives(cycle);
    await enterUtr(alertId, a, cohort.memberIds[0]!, '820000000021');
    await addTo(b, await statement(['820000000021']));
    await match(cycle);
    expect(await verdicts(alertId)).toEqual([
      { type: 'contribution.reconciliation-mismatch', pool: a.poolId, member: cohort.memberIds[0]!, reason: 'wrong_pool' },
    ]);
  }, 60_000);

  // ⛔ The system cannot find a wrong file by itself: nothing in one says whose account it is (F10), so a member of A who paid B's family by mistake is
  // confirmed in A for as long as B's file sits in A too. A PERSON notices, and withdraws it (Story 7.16, the next test).
  it('without a withdrawal: a member of A who paid B’s family is confirmed in A while B’s file sits in A', async () => {
    const cycle = cohort.cycles[3]!;
    const { alertId, a, b } = await openTwoDrives(cycle);
    await enterUtr(alertId, a, cohort.memberIds[0]!, '820000000031');
    const bytes = await statement(['820000000031']);
    await addTo(a, bytes);
    await addTo(b, bytes);
    await match(cycle);
    expect(await confirmed(alertId)).toEqual([{ pool: a.poolId, member: cohort.memberIds[0]! }]);
  }, 60_000);

  it('⭐ Story 7.16 — withdrawn from A: its lines match nobody any more, there or in B; the confirmation it gave stands until a person decides; added again, it works again', async () => {
    const cycle = cohort.cycles[5]!;
    const { alertId, a, b } = await openTwoDrives(cycle);
    const [m1, m2, m3] = [cohort.memberIds[0]!, cohort.memberIds[1]!, cohort.memberIds[2]!];
    await enterUtr(alertId, a, m1, '820000000051');
    await enterUtr(alertId, b, m2, '820000000052');
    const bytes = await statement(['820000000051', '820000000052', '820000000053']);
    await addTo(a, bytes);
    await match(cycle);
    expect((await verdicts(alertId)).map((v) => [v.pool, v.reason])).toEqual(expect.arrayContaining([[a.poolId, null], [b.poolId, 'wrong_pool']]));

    const { rows } = await pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded'`, [a.poolId]);
    const withdrawn = await withPariwarScope(pool, pariwarId, (_db, client) =>
      reconciliation.withdrawStatement(client, { pariwarId: pariwar, statementEventId: rows[0]!.id, reasonCode: 'other_drive', actorId: randomUUID(), now: new Date() }),
    );
    expect(withdrawn).toEqual({ outcome: 'withdrawn', poolId: a.poolId, cycleId: cycle.cycleId });
    await enterUtr(alertId, a, m3, '820000000053');
    const before = await verdicts(alertId);
    await match(cycle);
    expect(await verdicts(alertId)).toEqual(before); // nothing new, and nothing taken back
    expect(await confirmed(alertId)).toEqual([{ pool: a.poolId, member: m1 }]);

    await addTo(b, bytes); // to the right drive
    await match(cycle);
    expect(await confirmed(alertId)).toEqual(expect.arrayContaining([{ pool: a.poolId, member: m1 }, { pool: b.poolId, member: m2 }]));
    const wrongPool = { type: 'contribution.reconciliation-mismatch', pool: a.poolId, member: m3, reason: 'wrong_pool' };
    const ofM3 = async () => (await verdicts(alertId)).filter((v) => v.member === m3);
    expect(await ofM3()).toEqual([wrongPool]);
    // F8 — the SAME reason is said again when a line that counts shows it: B's statement, which m3's "wrong pool" rests on, is withdrawn and added again.
    const inB = await pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded'`, [b.poolId]);
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      reconciliation.withdrawStatement(client, { pariwarId: pariwar, statementEventId: inB.rows[0]!.id, reasonCode: 'other_drive', actorId: randomUUID(), now: new Date() }),
    );
    await addTo(b, bytes);
    await match(cycle);
    expect(await ofM3()).toEqual([wrongPool, wrongPool]);
  }, 60_000);

  // Story 7.19 (code review): the files the five old readers accepted, still waiting when today's reader takes over (ADR-0033).
  it('a file accepted before 7.19: read if it proves itself; if not, recorded for staff, the run goes on, and the file sent again is read', async () => {
    const cycle = cohort.cycles[4]!;
    const { alertId, a, b } = await openTwoDrives(cycle);
    const [m1, m2] = [cohort.memberIds[0]!, cohort.memberIds[1]!];
    await enterUtr(alertId, a, m1, '820000000041');
    await enterUtr(alertId, b, m2, '820000000042');
    const good = await statement(['820000000041']);
    const [headings, line] = new TextDecoder().decode(good).split('\n');
    await addTo(a, Buffer.from([headings, line, line].join('\n'))); // one line twice: the old reader took it, and its balance does not follow
    await addTo(b, await statement(['820000000042']));
    const alarms: string[] = [];
    await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage, onAlarm: (m) => alarms.push(m) }, envelope(cycle.cycleId));
    expect(await confirmed(alertId)).toEqual([{ pool: b.poolId, member: m2 }]);
    expect(await linesOf(a)).toBe(0);
    const { rows } = await pool.query<{ stage: string }>(
      `SELECT payload ->> 'stage' AS stage FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-read-failed'`, [a.poolId],
    );
    expect(rows).toEqual([{ stage: 'parse' }]);
    expect(alarms.filter((m) => m.includes('not_proved:balance (accepted by an older reader: sbi@1)'))).toHaveLength(1);

    await addTo(a, good, 'table@2');
    await match(cycle);
    expect(await confirmed(alertId)).toEqual(expect.arrayContaining([{ pool: a.poolId, member: m1 }]));
  }, 60_000);
});
