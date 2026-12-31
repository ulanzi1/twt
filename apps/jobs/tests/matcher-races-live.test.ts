// Story 7.12, code review round 1 (P2, P4) — a matcher run that is overtaken while it fetches a file. Live DB (:5433), REAL
// `runReconciliationMatch` workers, settle sweep and writers; the run is held at its blob fetch, never timed.
//
// The lock and the reads underneath: `packages/domain/tests/integration/alert/payment-decision-races.spec.ts`.
//
// Own-committing, under a fresh Pariwar; membership, never global counts.

import { randomUUID } from 'node:crypto';

import { CYCLE_WINDOW_DAYS, type BankStatementStorage } from '@twt/contracts';
import { createDb, ids, pool as poolDomain, reconciliation, withPariwarScope, type CreatedDb } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { runReconciliationMatch } from '../src/matcher/matcher-worker.js';
import { runCloseCycleAlertSweep } from '../src/scheduler/close-cycle-alert.js';
import { runCycleOpenAlert } from '../src/scheduler/cycle-open-alert.js';
import { runSettleCycleSweep } from '../src/scheduler/settle-cycle.js';
import { cleanupPoolCohort, seedPoolCohort, type SeededPoolCohort } from './pool-cohort-seed.js';

const encryption = buildJobsEncryptionDeps('matcher-races-live-pepper');
const DATABASE_URL = process.env['DATABASE_URL'];
const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe.skipIf(!DATABASE_URL)('a matcher run overtaken while it fetches a file (live DB :5433)', () => {
  let created: CreatedDb;
  let pool: pg.Pool;
  let cohort: SeededPoolCohort;
  const pariwarId = randomUUID();
  const pariwar = ids.pariwarId(pariwarId);
  const files = new Map<string, Uint8Array>();
  const storage = { getBytes: async (key: string) => files.get(key)! } as unknown as BankStatementStorage;

  beforeAll(async () => {
    created = createDb(DATABASE_URL!, { ssl: false, max: 8 });
    pool = created.pool;
    cohort = await seedPoolCohort(pool, { scale: 2, n: 1, cycleCount: 2, pariwarId, committedAt: new Date() });
  }, 60_000);

  afterAll(async () => {
    if (!pool) return;
    for (const table of ['bank_statement_entries', 'alerts']) {
      await pool.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwarId]).catch((err: unknown) => {
        console.warn('[matcher-races-live] cleanup residue:', String(err));
      });
    }
    await cleanupPoolCohort(pool, pariwarId);
    await pool.end();
  }, 60_000);

  type Cycle = SeededPoolCohort['cycles'][number];
  const envelope = (cycleId: string) => ({ requestId: 'race', pariwarId, actorId: null, traceId: 'race', payload: { cycleId } });

  /** Storage that stops the run at its fetch until `release()`; `reached` resolves once the run is there. */
  function heldStorage() {
    let release!: () => void;
    let arrived!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const reached = new Promise<void>((resolve) => (arrived = resolve));
    const held = {
      getBytes: async (key: string) => {
        arrived();
        await gate;
        return files.get(key)!;
      },
    } as unknown as BankStatementStorage;
    return { held, reached, release };
  }

  async function openDrive(cycle: Cycle): Promise<{ alertId: string; poolId: string }> {
    const cycleId = ids.cycleFreezeCommitId(cycle.cycleId);
    const plan = await withPariwarScope(pool, pariwarId, (db) =>
      poolDomain.planCycleSpawn(db, { pariwarId: pariwar, cycleId, frozenClaims: cycle.frozenClaims }),
    );
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      poolDomain.spawnChildPool(client, plan.children[0]!, poolDomain.createPoolAssignmentSeam(), cohort.memberIds, true),
    );
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      poolDomain.finalizeCycleIfComplete(client, { pariwarId: pariwar, cycleId, poolCount: 1 }),
    );
    const { alertId } = await runCycleOpenAlert({ pool }, envelope(cycle.cycleId));
    const { rows } = await pool.query<{ pool_id: string }>('SELECT pool_id FROM pools WHERE cycle_id = $1', [cycle.cycleId]);
    return { alertId, poolId: rows[0]!.pool_id };
  }

  async function put(streamId: string, type: string, payload: unknown, eventId: string = randomUUID()): Promise<string> {
    await pool.query(
      `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, $2, $3, $4::jsonb, max(event_version) + 1, NULL, $5 FROM events_log WHERE stream_id = $2`,
      [eventId, streamId, type, JSON.stringify(payload), pariwarId],
    );
    return eventId;
  }
  /** The matcher takes the FIRST attestation by event id, so the test chooses the id. */
  const attest = (drive: { alertId: string; poolId: string }, memberId: string, utr: string, eventId: string) =>
    put(
      drive.alertId,
      'contribution.utr-attested',
      {
        actor: 'member', trigger: 'contribution.utr_attested', poolId: drive.poolId, memberId, utr, attestation_only: true,
        tr: poolDomain.deriveContributionReference({ memberId: ids.memberId(memberId), alertId: ids.alertId(drive.alertId) }),
      },
      eventId,
    );

  async function uploadStatement(cycle: Cycle, poolId: string, utr: string): Promise<string> {
    const { rows } = await pool.query<{ d: string }>(`SELECT to_char(now() AT TIME ZONE 'Asia/Kolkata', 'DD/MM/YYYY') AS d`);
    const day = rows[0]!.d;
    const objectKey = `race/${randomUUID()}`;
    files.set(
      objectKey,
      Buffer.from(
        [
          'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance',
          `${day},${day},UPI/CR/${utr}/PAYER/fmt@oksbi/Contribution,${utr},,Rs. 500.00,99999.00`,
        ].join('\n'),
      ),
    );
    return put(
      poolId,
      reconciliation.RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
      reconciliation.ReconciliationStatementUploadedPayloadSchema.parse({
        poolId, claimCaseId: cycle.frozenClaims[0]!.claimCaseId, bankCode: 'sbi', objectKey, parsed: true, parserVersion: 'sbi@1',
        rowsParsed: 1, rowsRejected: 0, uploadedByRole: 'nominee', coversFrom: '2000-01-01', coversTo: '2099-12-31', daysPrinted: true, // more than the drive's days (Story 7.18)
      }),
    );
  }

  async function verdicts(alertId: string): Promise<{ type: string; member: string; reason: string | null }[]> {
    const { rows } = await pool.query<{ type: string; member: string; reason: string | null }>(
      `SELECT event_type AS type, payload ->> 'memberId' AS member, payload ->> 'reason' AS reason FROM events_log
        WHERE stream_id = $1 AND event_type IN ('contribution.confirmed', 'contribution.reconciliation-mismatch') ORDER BY event_version`,
      [alertId],
    );
    return rows;
  }
  const readStatements = async (poolId: string): Promise<string[]> => {
    const { rows } = await pool.query<{ id: string }>(
      `SELECT payload ->> 'statementEventId' AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-read'`,
      [poolId],
    );
    return rows.map((r) => r.id);
  };

  it('P2 — two overlapping runs pick a different first member for one UTR: ONE confirmation, and the other member is flagged', async () => {
    const cycle = cohort.cycles[0]!;
    const [late, early] = [cohort.memberIds[0]!, cohort.memberIds[1]!];
    const utr = '810000000712';
    const drive = await openDrive(cycle);
    await attest(drive, late, utr, `ffffffff${randomUUID().slice(8)}`);
    await uploadStatement(cycle, drive.poolId, utr);

    const { held, reached, release } = heldStorage();
    const onAlarm = vi.fn();
    const enqueueConfirmedNotify = vi.fn().mockResolvedValue(undefined);
    const older = runReconciliationMatch({ pool, encryption, bankStatementStorage: held, onAlarm, enqueueConfirmedNotify }, envelope(cycle.cycleId));
    await reached; // the older run has read its attestations: `late` only
    await attest(drive, early, utr, `00000000${randomUUID().slice(8)}`);
    expect(await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(cycle.cycleId))).toMatchObject({ confirmed: 1 });
    release();
    expect(await older).toMatchObject({ ran: true, confirmed: 0, noop: 1 });
    expect(await verdicts(drive.alertId)).toEqual([
      { type: 'contribution.confirmed', member: early, reason: null },
      { type: 'contribution.reconciliation-mismatch', member: late, reason: 'entry_already_claimed' },
    ]);
    expect(enqueueConfirmedNotify).not.toHaveBeenCalled(); // ⛔ told "confirmed" when nothing was
    expect(onAlarm).not.toHaveBeenCalled(); // losing the race is not a fault
  }, 60_000);

  it('P4 — a drive that settles while a run is fetching gets no verdict from that run', async () => {
    const cycle = cohort.cycles[1]!;
    const memberId = cohort.memberIds[0]!;
    const utr = '810000000713';
    const drive = await openDrive(cycle);
    await attest(drive, memberId, utr, randomUUID());
    await runCloseCycleAlertSweep({ pool, now: () => new Date(Date.now() + (CYCLE_WINDOW_DAYS + 1) * MS_PER_DAY) });

    // A first late statement without the payment; a trustee rejects it: the drive is ready to settle.
    await uploadStatement(cycle, drive.poolId, '810000000999');
    expect(await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(cycle.cycleId))).toMatchObject({ statementsRead: 1 });
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      reconciliation.appendReconciliationReject(client, {
        pariwarId: pariwar, alertId: ids.alertId(drive.alertId), actorId: randomUUID(),
        payload: {
          poolId: drive.poolId, memberId, alertId: drive.alertId, reasonCode: 'no_statement_entry',
          attestedByActorIds: ['t'], rejectedAt: new Date().toISOString(),
        },
      }),
    );

    // A second statement DOES hold the payment. The run that would confirm it stops at the fetch, and the drive settles.
    const second = await uploadStatement(cycle, drive.poolId, utr);
    const { held, reached, release } = heldStorage();
    const enqueueConfirmedNotify = vi.fn().mockResolvedValue(undefined);
    const paused = runReconciliationMatch({ pool, encryption, bankStatementStorage: held, enqueueConfirmedNotify }, envelope(cycle.cycleId));
    await reached;
    const settleThenState = async (): Promise<string> => {
      await runSettleCycleSweep({ pool, now: () => new Date(Date.now() + 10 * MS_PER_DAY) });
      const { rows } = await pool.query<{ s: string }>('SELECT current_state AS s FROM pools WHERE pool_id = $1', [drive.poolId]);
      return rows[0]!.s;
    };
    // The unread file holds the drive (`-652`, second dated line)…
    expect(await settleThenState()).toBe('closed');
    // …until something else finishes with it. The paused run does ⛔ know that, or that the drive then settled.
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      reconciliation.appendStatementRead(client, {
        pariwarId: pariwar, poolId: ids.poolId(drive.poolId),
        payload: { poolId: drive.poolId, statementEventId: second, readAt: new Date().toISOString() },
      }),
    );
    expect(await settleThenState()).toBe('settled');
    release();
    expect(await paused).toMatchObject({ ran: true, confirmed: 0, mismatched: 0, noop: 1 });
    expect(await verdicts(drive.alertId)).toEqual([]);
    expect(enqueueConfirmedNotify).not.toHaveBeenCalled();
    // Nothing more is owed on it, so the file is not fetched again — as for a drive settled before the run began.
    expect(await readStatements(drive.poolId)).toContain(second);
  }, 60_000);
});
