// ⭐ THE END-TO-END GATE for a drive's whole life — Story 7.12 (AC9). Live DB (:5433).
//
//   spawn saga → `runCycleOpenAlert` → pool `live` → a member's UTR → `runCloseCycleAlertSweep` past Day 15 → pool `closed` → a statement
//   uploaded AFTER the close → `runReconciliationMatch` confirms it → the settle sweep before the checking period ends does nothing →
//   after it, pool and alert are `settled` — read back through the real public and member readers at every stage.
//
// ⛔ NO seeded pool or alert state and ⛔ NO hand-inserted lifecycle event. Every earlier suite seeded the state by hand, and stayed green
// for eleven epics while production had no way to reach it (`alert.closed`, Story 8.14, was the same defect). The one event appended
// here directly is `reconciliation.statement-uploaded`: an INPUT, with its real schema. Its HTTP half is
// `apps/api/tests/integration/reconciliation/upload-core.spec.ts`.
//
// ── The clock ────────────────────────────────────────────────────────────────────
// The sweeps take an injected `now`, but `events_log.occurred_at` is the database's. So the alert opens and closes at the REAL time,
// the checking period is counted from the stored `alert.closed`, and the deposit is dated from the DATABASE's Indian date.
// The cycles are frozen NOW, so today's deposit is inside the fifteen days: the last deposit date is Day 15 itself (`close_at`), ⛔ the
// day the close was recorded.
//
// Own-committing, under a fresh Pariwar per suite; membership, never global counts.

import { randomUUID } from 'node:crypto';

import { CYCLE_WINDOW_DAYS, type BankStatementStorage } from '@twt/contracts';
import {
  alert as alertDomain,
  contribution,
  createDb,
  cycleCalendar,
  ids,
  pool as poolDomain,
  reconciliation,
  withPariwarScope,
  type CreatedDb,
} from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { runReconciliationMatch } from '../src/matcher/matcher-worker.js';
import { runCloseCycleAlertSweep } from '../src/scheduler/close-cycle-alert.js';
import { pageClosedCycles } from '../src/scheduler/closed-cycles.js';
import { runCycleOpenAlert } from '../src/scheduler/cycle-open-alert.js';
import { runSettleCycleSweep } from '../src/scheduler/settle-cycle.js';
import { cleanupPoolCohort, seedPoolCohort, type SeededPoolCohort } from './pool-cohort-seed.js';

const encryption = buildJobsEncryptionDeps('pool-lifecycle-live-pepper');
const DATABASE_URL = process.env['DATABASE_URL'];
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const AMOUNT_INR = 500; // the cohort's fixed amount

describe.skipIf(!DATABASE_URL)('a drive’s whole life — END-TO-END (live DB :5433)', () => {
  let created: CreatedDb;
  let pool: pg.Pool;
  let cohort: SeededPoolCohort;
  const pariwarId = randomUUID();
  const pariwar = ids.pariwarId(pariwarId);
  const deceasedMemberId = randomUUID();
  const files = new Map<string, Uint8Array>();
  /** Every key storage was asked for, in order. */
  const asked: string[] = [];
  const storage = {
    getBytes: async (key: string) => {
      asked.push(key);
      const bytes = files.get(key);
      if (!bytes) throw new Error(`no such object ${key}`);
      return bytes;
    },
  } as unknown as BankStatementStorage;

  beforeAll(async () => {
    created = createDb(DATABASE_URL!, { ssl: false, max: 8 });
    pool = created.pool;
    // Frozen 15 days and one second ago: Day 15 is today, just past — so the date the drive shows ("Closed on") is in the past, as
    // it always is in production, and the window that takes a deposit still includes today.
    cohort = await seedPoolCohort(pool, {
      scale: 1, n: 1, cycleCount: 5, pariwarId, committedAt: new Date(Date.now() - CYCLE_WINDOW_DAYS * MS_PER_DAY - 1000),
    });
    // The claim each drive is for, and the person it is for: the public and member readers start from them.
    await pool.query(
      `INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`,
      [deceasedMemberId, pariwarId],
    );
    await setDistrict('Lucknow', new Date(Date.now() - 2 * MS_PER_DAY));
    await withPariwarScope(pool, pariwarId, async (_db, client) => {
      await client.query("SET LOCAL app.claim_state_writer = 'on'");
      for (const cycle of cohort.cycles) {
        await client.query(
          `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
           VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'approved', 1)`,
          [cycle.frozenClaims[0]!.claimCaseId, pariwarId, deceasedMemberId],
        );
      }
    });
  }, 60_000);

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const table of ['member_contribution_ledger', 'member_pool_assignments', 'bank_statement_entries', 'alerts', 'claims', 'member_postings']) {
        await admin.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwarId]);
      }
      await admin.query('COMMIT');
    } catch (err) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.warn('[pool-lifecycle-live] cleanup residue:', String(err));
    } finally {
      admin.release();
    }
    await cleanupPoolCohort(pool, pariwarId);
    await pool.end();
  }, 60_000);

  async function setDistrict(district: string, at?: Date): Promise<void> {
    await pool.query(
      'INSERT INTO member_postings (member_id, pariwar_id, district, created_at) VALUES ($1, $2, $3, coalesce($4::timestamptz, now()))',
      [deceasedMemberId, pariwarId, district, at ?? null],
    );
  }

  /** The real spawn saga, then the shipped cycle-open worker. */
  async function openDrive(cycle: SeededPoolCohort['cycles'][number]): Promise<{ alertId: string; poolId: string }> {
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
    const { rows } = await pool.query<{ pool_id: string; current_state: string }>(
      'SELECT pool_id, current_state FROM pools WHERE cycle_id = $1',
      [cycle.cycleId],
    );
    expect(rows).toEqual([{ pool_id: expect.any(String), current_state: 'spawned' }]);
    expect(await seenBy(rows[0]!.pool_id)).toEqual(NOT_LISTED); // a spawned drive is nowhere (`-196`)
    const opened = await runCycleOpenAlert({ pool }, envelope(cycle.cycleId));
    return { alertId: opened.alertId, poolId: rows[0]!.pool_id };
  }

  const envelope = (cycleId: string) => ({ requestId: 'e2e', pariwarId, actorId: null, traceId: 'e2e', payload: { cycleId } });

  const NOT_LISTED = { index: undefined, page: undefined, memberList: undefined, memberDetail: undefined };
  /** The drive as the public index, the public page, the member list and the member detail each show it. */
  async function seenBy(poolId: string) {
    const { rows } = await pool.query<{ public_token: string; identifier: string }>(
      'SELECT public_token, pool_canonical_identifier AS identifier FROM pools WHERE pool_id = $1',
      [poolId],
    );
    const { public_token: token, identifier } = rows[0]!;
    return withPariwarScope(pool, pariwarId, async (db) => {
      const shown = (e: { status: string; driveClosedAt: Date | null; district?: string | null } | null | undefined) =>
        e ? { status: e.status, closedAt: e.driveClosedAt?.toISOString() ?? null, district: e.district } : undefined;
      return {
        index: shown((await poolDomain.listPublicSahyogDrivePools(db, pariwar)).find((e) => e.poolCanonicalIdentifier === identifier)),
        page: shown(await poolDomain.readPublicSahyogVivran(db, pariwar, token)),
        memberList: shown((await poolDomain.listMemberPariwarDrives(db, pariwar)).find((e) => e.poolCanonicalIdentifier === identifier)),
        memberDetail: shown(await poolDomain.readMemberDriveDetail(db, pariwar, token)),
      };
    });
  }
  const everywhere = (status: string, closedAt: string | null) => {
    const row = expect.objectContaining({ status, closedAt });
    return { index: row, page: row, memberList: row, memberDetail: row };
  };

  async function states(cycleId: string): Promise<string> {
    const { rows } = await pool.query<{ s: string }>(
      `SELECT a.current_state || '/' || p.current_state AS s FROM alerts a JOIN pools p ON p.cycle_id = a.cycle_id WHERE a.cycle_id = $1`,
      [cycleId],
    );
    return rows.map((r) => r.s).join();
  }

  async function skips(): Promise<number> {
    const facts = await withPariwarScope(pool, pariwarId, (db) =>
      contribution.readContributionFactInputs(db, { pariwarId: pariwar, memberId: ids.memberId(cohort.memberIds[0]!) }, new Date()),
    );
    return facts.skipsCurrentYear;
  }

  async function payAndEnterUtr(drive: { alertId: string; poolId: string }, utr: string): Promise<void> {
    const memberId = ids.memberId(cohort.memberIds[0]!);
    const alertId = ids.alertId(drive.alertId);
    await withPariwarScope(pool, pariwarId, (_db, client) =>
      contribution.attestContributionUtr(client, {
        pariwarId: pariwar, alertId, poolId: ids.poolId(drive.poolId), memberId, utr, actorId: memberId,
        tr: poolDomain.deriveContributionReference({ memberId, alertId }),
      }),
    );
  }

  /** The family's statement: the file in storage, and the upload event the API writes. */
  async function uploadStatement(
    cycle: SeededPoolCohort['cycles'][number], poolId: string, utr: string, by: 'nominee' | 'staff' = 'nominee',
  ): Promise<{ statementEventId: string; objectKey: string }> {
    const { rows } = await pool.query<{ d: string }>(`SELECT to_char(now() AT TIME ZONE 'Asia/Kolkata', 'DD/MM/YYYY') AS d`);
    const day = rows[0]!.d;
    const objectKey = `e2e/${randomUUID()}`;
    files.set(
      objectKey,
      Buffer.from(
        [
          'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance',
          `${day},${day},UPI/CR/${utr}/PAYER/fmt@oksbi/Contribution,${utr},,Rs. ${String(AMOUNT_INR)}.00,99999.00`,
        ].join('\n'),
      ),
    );
    const payload = reconciliation.ReconciliationStatementUploadedPayloadSchema.parse({
      poolId, claimCaseId: cycle.frozenClaims[0]!.claimCaseId, bankCode: 'sbi', objectKey, parsed: true, parserVersion: 'sbi@1',
      rowsParsed: 1, rowsRejected: 0, uploadedByRole: by, coversFrom: '2000-01-01', coversTo: '2099-12-31', daysPrinted: true, // more than the drive's days (Story 7.18)
    });
    const { rows: saved } = await pool.query<{ id: string }>(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, $2, $3::jsonb, max(event_version) + 1, $4, $5 FROM events_log WHERE stream_id = $1 RETURNING event_id AS id`,
      [poolId, reconciliation.RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE, JSON.stringify(payload), deceasedMemberId, pariwarId],
    );
    return { statementEventId: saved[0]!.id, objectKey };
  }

  async function closedAt(alertId: string): Promise<Date> {
    const { rows } = await pool.query<{ at: Date }>(
      `SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'alert.closed'`,
      [alertId],
    );
    expect(rows).toHaveLength(1);
    return rows[0]!.at;
  }

  const pastDay15 = () => new Date(Date.now() + (CYCLE_WINDOW_DAYS + 1) * MS_PER_DAY);

  it('⭐ spawned → live → closed → settled, with no seeded state', async () => {
    const cycle = cohort.cycles[0]!;
    const utr = '800000000712';

    const drive = await openDrive(cycle);
    expect(await states(cycle.cycleId)).toBe('live/live');
    expect(await seenBy(drive.poolId)).toEqual(everywhere('live', null));

    await payAndEnterUtr(drive, utr);

    // One second before the member's own Day-15 deadline nothing closes; past it, alert and pool close together.
    const deadline = cohort.committedAt.getTime() + CYCLE_WINDOW_DAYS * MS_PER_DAY;
    await runCloseCycleAlertSweep({ pool, now: () => new Date(deadline - 1000) });
    expect(await states(cycle.cycleId)).toBe('live/live');
    await runCloseCycleAlertSweep({ pool, now: pastDay15 });
    expect(await states(cycle.cycleId)).toBe('closed/closed');
    const at = await closedAt(drive.alertId);
    // A posting dated between Day 15 and the recorded close: the district is read as of Day 15, so this one is ⛔ shown.
    await setDistrict('Agra', new Date(deadline + 1));
    const closed = await seenBy(drive.poolId);
    // "Closed on" is Day 15 (`close_at`), ⛔ the instant the job recorded the close.
    expect(closed).toEqual(everywhere('closed', new Date(deadline).toISOString()));
    expect(at.getTime()).toBeGreaterThan(deadline);
    expect(closed.index?.district).toBe('Lucknow');
    // Not confirmed yet — evaluated as of now. The count goes by the IST year the drive was ASSIGNED in, and this one opened 15 days ago: in the first half of January
    // that is last year, and it is ⛔ a miss of this one.
    const openedThisYear = cohort.committedAt >= contribution.istYearStartUtc(new Date());
    expect(await skips()).toBe(openedThisYear ? 1 : 0);

    // The statement arrives AFTER the close, and the payment still counts.
    await uploadStatement(cycle, drive.poolId, utr);
    const run = await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(cycle.cycleId));
    expect(run).toMatchObject({ ran: true, confirmed: 1, statementsRead: 1 });
    expect(await skips()).toBe(0);
    // A second run fetches nothing again and adds nothing.
    files.clear();
    expect(await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(cycle.cycleId))).toMatchObject({
      confirmed: 0, statementsRead: 0,
    });

    // The deceased's posting is corrected after the close: the drive keeps the district it closed with, before AND after it settles.
    await setDistrict('Kanpur');

    const { tailDeadlineAt } = cycleCalendar.reconciliationTailDeadline(at, []);
    await runSettleCycleSweep({ pool, now: () => new Date(tailDeadlineAt.getTime() - 1) });
    expect(await states(cycle.cycleId)).toBe('closed/closed');
    await runSettleCycleSweep({ pool, now: () => tailDeadlineAt });
    expect(await states(cycle.cycleId)).toBe('settled/settled');

    // AC7 — "Verified", with the same date and the same district as when it closed.
    const verified = await seenBy(drive.poolId);
    expect(verified).toEqual(everywhere('verified', new Date(deadline).toISOString()));
    expect(verified.index?.district).toBe('Lucknow');

    const { rows } = await pool.query<{ t: string }>('SELECT event_type AS t FROM events_log WHERE stream_id = $1 ORDER BY event_version', [
      drive.poolId,
    ]);
    expect(rows.map((r) => r.t)).toEqual([
      'pool.spawned', 'pool.opened_for_contributions', 'pool.closed',
      'reconciliation.statement-uploaded', 'reconciliation.statement-read', 'pool.settled',
    ]);
  }, 60_000);

  it('W3 — a close recorded two days late does not let in a payment made after Day 15', async () => {
    const cycle = { cycleId: randomUUID(), frozenClaims: [{ claimCaseId: randomUUID() }] };
    await pool.query(
      `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids, committed_at, created_at)
       VALUES ($1, $2, 'system:seed-7-12', 'System (7.12)', $3::uuid[], $4, now())`,
      [cycle.cycleId, pariwarId, [cycle.frozenClaims[0]!.claimCaseId], new Date(Date.now() - (CYCLE_WINDOW_DAYS + 2) * MS_PER_DAY)],
    );
    const drive = await openDrive(cycle);
    const utr = '800000000714';
    await payAndEnterUtr(drive, utr);
    await runCloseCycleAlertSweep({ pool });
    expect(await states(cycle.cycleId)).toBe('closed/closed');
    await uploadStatement(cycle, drive.poolId, utr); // the deposit is dated today; Day 15 was two days ago
    expect(await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(cycle.cycleId))).toMatchObject({
      ran: true, confirmed: 0, statementsRead: 1,
    });
  }, 60_000);

  it('Task 3.4 — with a page of ONE, an older drive that can never settle does not hide the next', async () => {
    const [stuck, ready] = [cohort.cycles[1]!, cohort.cycles[2]!];
    const stuckDrive = await openDrive(stuck);
    const readyDrive = await openDrive(ready);
    // Same millisecond, a microsecond apart: a cursor that loses the microseconds serves the first row for ever.
    await pool.query(`UPDATE alerts SET created_at = '2026-01-01 00:00:00.000100+00' WHERE alert_id = $1`, [stuckDrive.alertId]);
    await pool.query(`UPDATE alerts SET created_at = '2026-01-01 00:00:00.000200+00' WHERE alert_id = $1`, [readyDrive.alertId]);
    await runCloseCycleAlertSweep({ pool, now: pastDay15 });
    await uploadStatement(ready, readyDrive.poolId, '800000000713');
    await runReconciliationMatch({ pool, encryption, bankStatementStorage: storage }, envelope(ready.cycleId));

    const visited: string[] = [];
    for await (const page of pageClosedCycles(pool, 1)) {
      expect(page).toHaveLength(1);
      visited.push(page[0]!.cycle_id);
      if (visited.length > 10_000) throw new Error('the scan does not advance');
    }
    expect(new Set(visited).size).toBe(visited.length);
    expect(visited.indexOf(ready.cycleId)).toBeGreaterThan(visited.indexOf(stuck.cycleId));

    const swept = await runSettleCycleSweep({ pool, pageSize: 1, now: () => new Date(Date.now() + 10 * MS_PER_DAY) });
    expect(swept.waiting.no_statement).toBeGreaterThanOrEqual(1);
    expect(await states(stuck.cycleId)).toBe('closed/closed');
    expect(await states(ready.cycleId)).toBe('settled/settled');
    expect(alertDomain.deriveAlertId(ready.cycleId)).toBe(readyDrive.alertId);
  }, 60_000);

  // ── Story 7.14 (AC9) — a file nobody can read, and the person who sets it aside ──────────────────

  const DAY1 = new Date('2026-12-24T06:00:00.000Z');
  const DAY2 = new Date('2026-12-25T06:00:00.000Z');
  const quiet = () => undefined;
  const matchOn = (cycleId: string, now: Date) => runReconciliationMatch({ pool, encryption, bankStatementStorage: storage, now: () => now, onAlarm: quiet }, envelope(cycleId));
  const setAside = (statementEventId: string) =>
    withPariwarScope(pool, pariwarId, (_db, client) =>
      reconciliation.setStatementAside(client, { pariwarId: pariwar, statementEventId, reasonCode: 'stored_file_missing', actorId: deceasedMemberId, now: new Date() }),
    );
  /** What the settle sweep says about ONE closed cycle, and the drive's state after it. */
  async function settle(cycleId: string, alertId: string): Promise<string> {
    const { tailDeadlineAt } = cycleCalendar.reconciliationTailDeadline(await closedAt(alertId), []);
    const before = await states(cycleId);
    const { rows } = await pool.query<{ pool_id: string }>('SELECT pool_id FROM pools WHERE cycle_id = $1', [cycleId]);
    const poolId = ids.poolId(rows[0]!.pool_id);
    const verdicts = await withPariwarScope(pool, pariwarId, async (db) =>
      reconciliation.readPoolSettlement(db, { pariwarId: pariwar, alertId: ids.alertId(alertId), poolIds: [poolId], closedAt: await closedAt(alertId), tailDeadlineAt, now: tailDeadlineAt }),
    );
    const verdict = verdicts.get(poolId)!;
    await runSettleCycleSweep({ pool, now: () => tailDeadlineAt });
    const after = await states(cycleId);
    expect(after).toBe(verdict.ready ? 'settled/settled' : before); // the SWEEP did what the read behind it says
    return verdict.ready ? 'settled' : verdict.reason;
  }
  const failuresOf = async (statementEventId: string): Promise<number> => {
    const { rows } = await pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM events_log WHERE pariwar_id = $1 AND event_type = 'reconciliation.statement-read-failed' AND payload ->> 'statementEventId' = $2`,
      [pariwarId, statementEventId],
    );
    return rows[0]!.n;
  };

  it('⭐ 7.14 — a file that cannot be read holds the drive; staff add a good one, a person sets the bad one aside, and the drive settles', async () => {
    const cycle = cohort.cycles[3]!;
    const utr = '800000000715';
    const drive = await openDrive(cycle);
    await payAndEnterUtr(drive, utr);
    await runCloseCycleAlertSweep({ pool, now: pastDay15 });
    const bad = await uploadStatement(cycle, drive.poolId, utr);
    files.delete(bad.objectKey); // its stored bytes are gone

    await matchOn(cycle.cycleId, DAY1);
    await matchOn(cycle.cycleId, new Date(DAY1.getTime() + 60 * 60 * 1000)); // the same Indian day: ⛔ a second failure
    expect(await failuresOf(bad.statementEventId)).toBe(1);
    expect(await setAside(bad.statementEventId)).toMatchObject({ outcome: 'refused', reason: 'not_failed' });
    await matchOn(cycle.cycleId, DAY2);
    expect(await failuresOf(bad.statementEventId)).toBe(2);

    await uploadStatement(cycle, drive.poolId, utr, 'staff');
    expect(await matchOn(cycle.cycleId, DAY2)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    // The member is confirmed and a late statement was read: only the broken file is left.
    expect(await settle(cycle.cycleId, drive.alertId)).toBe('unread_statement');

    expect(await setAside(bad.statementEventId)).toMatchObject({ outcome: 'set_aside' });
    asked.length = 0;
    await matchOn(cycle.cycleId, new Date(DAY2.getTime() + MS_PER_DAY));
    expect(asked.filter((key) => key === bad.objectKey)).toEqual([]);
    expect(await settle(cycle.cycleId, drive.alertId)).toBe('settled');
  }, 60_000);

  it('7.14 — a drive with ONLY the broken file never settles: set aside, it still needs a statement from after the close', async () => {
    const cycle = cohort.cycles[4]!;
    const drive = await openDrive(cycle);
    await runCloseCycleAlertSweep({ pool, now: pastDay15 });
    const bad = await uploadStatement(cycle, drive.poolId, '800000000716');
    files.delete(bad.objectKey);
    await matchOn(cycle.cycleId, DAY1);
    await matchOn(cycle.cycleId, DAY2);
    expect(await settle(cycle.cycleId, drive.alertId)).toBe('unread_statement'); // Story 7.18 (AC3): `no_statement` only where nothing is unread
    expect(await setAside(bad.statementEventId)).toMatchObject({ outcome: 'set_aside' });
    expect(await settle(cycle.cycleId, drive.alertId)).toBe('no_statement');
    expect(await states(cycle.cycleId)).toBe('closed/closed');
  }, 60_000);
});
