// Story 7.16 (AC1 to AC7) — a reviewer withdraws a bank statement that should not have been in the drive; and what had rested on it. Real commits on real
// connections (READ COMMITTED, as in production); a waiting backend is SEEN waiting, never timed. Own-committing, under a fresh Pariwar.
//
// End to end, through the real reader, matcher and sweeps: `apps/api/tests/integration/reconciliation/statement-withdraw-end-to-end.spec.ts`.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { closeCycleAlert, openCycleAlert, settleCycleIfReconciled } from '../../../src/alert/index.js';
import { getMemberAttestedContribution, listMemberContributionHistory, listPendingMatchMembersForPool } from '../../../src/contribution/history.js';
import { resolveMemberSelfVerifyState } from '../../../src/contribution/self-verify.js';
import { attestContributionUtr } from '../../../src/contribution/write.js';
import { bindScopedDb, setPariwarScope, type Db } from '../../../src/db.js';
import { claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId, statementTranscriptionId, type PoolId } from '../../../src/ids/index.js';
import { deriveContributionReference } from '../../../src/pool/index.js';
import { deriveStatementLineId, listEntriesForPools } from '../../../src/reconciliation/entries.js';
import { listExistingVerdictKeys, verdictKey } from '../../../src/reconciliation/matcher-reads.js';
import { appendConfirmedContribution, appendReconciliationMismatch } from '../../../src/reconciliation/matcher-write.js';
import { DepositWithdrawnError, claimMatcherVerdict } from '../../../src/reconciliation/payment-decision.js';
import { buildCaseKey, getReconciliationCaseDetail, listOpenReconciliationCases } from '../../../src/reconciliation/reconciliation-review-read.js';
import { appendConfirmationReversed } from '../../../src/reconciliation/reconciliation-review-write.js';
import { appendSelfVerifyScreenshotUploaded } from '../../../src/reconciliation/self-verify-write.js';
import { listStatementDrives } from '../../../src/reconciliation/statement-drives-read.js';
import {
  appendStatementRead,
  appendStatementReadFailed,
  persistStatementEntriesUnlessSetAside,
  setStatementAside,
} from '../../../src/reconciliation/statement-read-write.js';
import {
  closeTranscriptionRequest,
  sendBackStatementList,
  sendStatementList,
  transcriptionDigest,
} from '../../../src/reconciliation/statement-transcription-write.js';
import { withdrawStatement } from '../../../src/reconciliation/statement-withdraw-write.js';
import { countConfirmationsLosingStatement } from '../../../src/reconciliation/withdrawn-lines-read.js';
import type { BankStatementEntryInsertRow } from '../../../src/schema/bank_statement_entries.js';
import { ALL_DAYS } from '../_helpers.js';
import { CLOSE_AT, seedCycleCommit, spawnToFrozen, type SpawnedCycle } from '../pool/_cycle-fixture.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const AT = '2026-08-05T06:00:00.000Z';
const NOW = new Date(AT);
/** Past any checking period (at most 7 days). */
const past = () => new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

describe.skipIf(!DATABASE_URL)('Story 7.16 — withdrawing a statement (own-committing)', { timeout: 30_000 }, () => {
  const pariwar = randomUUID();
  const pariwarId = toPariwarId(pariwar);
  const actorId = randomUUID();
  let pool: pg.Pool;
  let seeded = false;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[statement-withdraw pool]', err.message));
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const table of ['statement_transcriptions', 'bank_statement_entries', 'events_log', 'alerts', 'pool_snapshots', 'pools', 'cycle_freeze_commits', 'pool_fixed_amount_schedule']) {
        await admin.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwar]);
      }
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[statement-withdraw] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  interface Conn {
    readonly client: pg.PoolClient;
    readonly pid: number;
  }
  async function open(scope: string = pariwar): Promise<Conn> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await setPariwarScope(client, scope);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    return { client, pid: rows[0]!.pid };
  }
  async function inTx<T>(fn: (client: pg.PoolClient) => Promise<T>, scope?: string): Promise<T> {
    const { client } = await open(scope);
    try {
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }
  const ask = <T>(fn: (db: Db) => Promise<T>): Promise<T> => inTx((c) => fn(bindScopedDb(c)));
  /** `first` does its work and holds it; `second` is seen to wait for it; then `first` commits. What `second` got. */
  async function firstThen<T>(first: (c: pg.PoolClient) => Promise<unknown>, second: (c: pg.PoolClient) => Promise<T>): Promise<T | Error> {
    const [a, b] = [await open(), await open()];
    try {
      await first(a.client);
      const waiting = second(b.client).catch((e: Error) => e);
      for (const deadline = Date.now() + 5000; ; ) {
        const { rows } = await pool.query<{ blocked: boolean }>('SELECT $2 = ANY(pg_blocking_pids($1)) AS blocked', [b.pid, a.pid]);
        if (rows[0]?.blocked) break;
        if (Date.now() > deadline) throw new Error('the second never waited for the first');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await a.client.query('COMMIT');
      const got = await waiting;
      await b.client.query(got instanceof Error ? 'ROLLBACK' : 'COMMIT');
      return got;
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
  }

  /** A live cycle with two drives, A and B. */
  async function drives() {
    const cycle: SpawnedCycle = await inTx(async (c) => {
      const spawned = await spawnToFrozen(c, pariwar, await seedCycleCommit(c, pariwar, 2, { seedAmount: !seeded }));
      seeded = true;
      return spawned;
    });
    await inTx((c) => openCycleAlert(c, { cycleId: cycle.cycleId }));
    const [a, b] = cycle.poolIds as [PoolId, PoolId];
    const alertId = cycle.alertId;
    const claimOf = (p: PoolId): string => cycle.claimIds[cycle.poolIds.indexOf(p)]!;

    async function upload(p: PoolId, parsed = true): Promise<string> {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         SELECT $1, $2, 'reconciliation.statement-uploaded', $3::jsonb, max(event_version) + 1, NULL, $4 FROM events_log WHERE stream_id = $2`,
        [id, p, JSON.stringify({ poolId: p, claimCaseId: claimOf(p), bankCode: 'sbi', objectKey: `k/${id}`, parsed, parserVersion: parsed ? 'table@2' : null, rowsParsed: 1, rowsRejected: 0, uploadedByRole: 'staff', ...(parsed ? ALL_DAYS : {}) }), pariwar],
      );
      return id;
    }
    /** One line of a statement. The parser's own id is the row's text: the same payment in two files has the same one. */
    const rowsOf = (p: PoolId, statementEventId: string, lines: readonly LineSpec[]): BankStatementEntryInsertRow[] =>
      lines.map(({ utr, amount = 50_000, type = 'credit', date = '2026-07-20', row = 0 }) => ({
        entryId: deriveStatementLineId(p, statementEventId, `${utr ?? 'none'}|${String(amount)}|${type}|${date}|${String(row)}`),
        pariwarId, poolId: p, statementEventId, claimCaseId: toClaimId(claimOf(p)), bankCode: 'sbi', transactionIdUtr: utr, senderVpa: null, amount,
        transactionDate: date, entryType: type, sourceAccount: null, parserVersion: 'table@2',
      }));
    const save = (c: pg.PoolClient, p: PoolId, id: string, lines: readonly LineSpec[]) =>
      persistStatementEntriesUnlessSetAside(c, { pariwarId, alertId, poolId: p, statementEventId: id, rows: rowsOf(p, id, lines) });
    const read = (c: pg.PoolClient, p: PoolId, id: string) => appendStatementRead(c, { pariwarId, poolId: p, payload: { poolId: p, statementEventId: id, readAt: AT } });
    /** Uploaded, its lines saved, and marked read. */
    async function statement(p: PoolId, lines: readonly LineSpec[]): Promise<{ id: string; line: (i?: number) => string }> {
      const id = await upload(p);
      await inTx((c) => save(c, p, id, lines));
      await inTx((c) => read(c, p, id));
      const ids = rowsOf(p, id, lines).map((r) => r.entryId as string);
      return { id, line: (i = 0) => ids[i]! };
    }
    function member(p: PoolId, utr: string) {
      const memberId = randomUUID();
      const who = { poolId: p, memberId, alertId } as const;
      return {
        memberId,
        key: buildCaseKey('mismatch', p, memberId),
        attest: () =>
          inTx((c) =>
            attestContributionUtr(c, {
              pariwarId, alertId, poolId: p, memberId: toMemberId(memberId), utr, actorId: memberId,
              tr: deriveContributionReference({ memberId: toMemberId(memberId), alertId }),
            }),
          ),
        confirm: (c: pg.PoolClient, lineId: string, typed = false) =>
          appendConfirmedContribution(c, {
            pariwarId, alertId,
            payload: {
              ...who, utr, confirmedAt: AT,
              matchProvenance: {
                bankStatementEntryId: lineId, idempotencyKey: 'k', matcherRun: 'r', senderVpaCheck: { available: false, reason: 'member_vpa_not_collected' },
                ...(typed ? { utrFromMember: true as const } : {}),
              },
            },
          }),
        mismatch: (lineId: string, reason: 'wrong_pool' | 'amount_mismatch' = 'wrong_pool', deposited = 60_000) =>
          inTx((c) =>
            appendReconciliationMismatch(c, {
              pariwarId, alertId,
              payload: {
                ...who, utr, reason, bankStatementEntryId: lineId, detectedAt: AT, matcherRun: 'r',
                ...(reason === 'amount_mismatch' ? { depositedAmountPaise: deposited, expectedAmountPaise: 50_000 } : {}),
              },
            }),
          ),
        screenshot: (mismatchReason: 'wrong_pool' | null) =>
          inTx((c) =>
            appendSelfVerifyScreenshotUploaded(c, {
              pariwarId, alertId, actorId: memberId, payload: { ...who, objectKey: `shot/${memberId}`, mismatchReason, contentType: 'image/png', uploadedAt: AT },
            }),
          ),
        reverse: (confirmedEventId: string) =>
          inTx((c) =>
            appendConfirmationReversed(c, {
              pariwarId, alertId, actorId, payload: { ...who, reversedConfirmedEventId: confirmedEventId, reasonCode: 'confirmed_in_error', attestedByActorIds: ['t'], reversedAt: AT },
            }),
          ),
      };
    }
    const count = (p: PoolId, id: string) => ask((db) => countConfirmationsLosingStatement(db, { pariwarId, alertId, poolId: p, statementEventId: id, now: NOW }));
    const queue = async (now = NOW) => (await ask((db) => listOpenReconciliationCases(db, { pariwarId, now, limit: 200 }))).rows.filter((r) => r.alertId === alertId);
    const rowOf = async (key: string, now?: Date) => (await queue(now)).find((r) => r.caseKey === key);
    const detail = async (caseKey: string, now = NOW) => (await ask((db) => getReconciliationCaseDetail(db, { pariwarId, caseKey, now })))!;
    const close = () => inTx((c) => closeCycleAlert(c, { cycleId: cycle.cycleId, closeAt: CLOSE_AT }));
    const settle = (c: pg.PoolClient) => settleCycleIfReconciled(c, { cycleId: cycle.cycleId, now: past() });
    const drive = async (p: PoolId) => (await ask((db) => listStatementDrives(db, { pariwarId, limit: 200 }))).drives.find((d) => d.poolId === p)!;
    const lineIds = async (p: PoolId) => (await ask((db) => listEntriesForPools(db, { pariwarId, poolIds: [p] }))).map((e) => e.entryId as string);
    return { cycle, alertId, a, b, upload, rowsOf, save, read, statement, member, count, queue, rowOf, detail, close, settle, drive, lineIds };
  }
  interface LineSpec {
    readonly utr: string | null;
    readonly amount?: number;
    readonly type?: string;
    readonly date?: string;
    readonly row?: number;
  }
  const withdraw = (c: pg.PoolClient, id: string, reasonCode: 'other_drive' | 'not_family_account' | 'list_line_wrong' = 'other_drive', scope = pariwarId) =>
    withdrawStatement(c, { pariwarId: scope, statementEventId: id, reasonCode, actorId, now: NOW });
  const eventsAbout = async (id: string): Promise<string[]> => {
    const { rows } = await pool.query<{ t: string }>(
      `SELECT event_type AS t FROM events_log WHERE pariwar_id = $1 AND payload ->> 'statementEventId' = $2 ORDER BY event_version`, [pariwar, id],
    );
    return rows.map((r) => r.t.replace('reconciliation.', ''));
  };

  describe('AC1 — each statement keeps its own lines, and one deposit is given once', () => {
    it('two statements that share lines each have all of theirs; read again, nothing is added; the shared deposit is given once, as the one saved FIRST', async () => {
      const d = await drives();
      const [shared, x, y] = [{ utr: '710000000001' }, { utr: '710000000002' }, { utr: '710000000003' }];
      const one = await d.statement(d.a, [shared, x]);
      const two = await d.statement(d.a, [shared, y]);
      const { rows } = await pool.query<{ id: string; n: number }>('SELECT statement_event_id AS id, count(*)::int AS n FROM bank_statement_entries WHERE pool_id = $1 GROUP BY 1', [d.a]);
      expect(rows).toEqual(expect.arrayContaining([{ id: one.id, n: 2 }, { id: two.id, n: 2 }]));
      expect(await inTx((c) => d.save(c, d.a, two.id, [shared, y]))).toBe(0);
      expect(one.line()).not.toBe(two.line());
      expect(await d.lineIds(d.a)).toEqual([one.line(), one.line(1), two.line(1)].sort());
      // A copy that arrives later never changes the one that is shown.
      for (let i = 0; i < 6; i += 1) await d.statement(d.a, [shared]);
      expect(await d.lineIds(d.a)).toContain(one.line());
      expect(await d.lineIds(d.a)).toHaveLength(3);
    });

    it('the one shown is the one saved FIRST, ⛔ the lowest id: here the first saved has the higher id', async () => {
      const d = await drives();
      const line = { utr: '710000000005' };
      const [x, y] = [await d.upload(d.a), await d.upload(d.a)];
      const idIn = (statement: string): string => d.rowsOf(d.a, statement, [line])[0]!.entryId;
      const [higher, lower] = idIn(x) > idIn(y) ? [x, y] : [y, x];
      await inTx((c) => d.save(c, d.a, higher, [line]));
      await inTx((c) => d.save(c, d.a, lower, [line]));
      expect(await d.lineIds(d.a)).toEqual([idIn(higher)]);
    });

    it('one deposit, though one file prints a time with the day and the other does not', async () => {
      const d = await drives();
      const utr = '710000000006';
      await d.statement(d.a, [{ utr, date: '2026-07-20' }]);
      await d.statement(d.a, [{ utr, date: '2026-07-20T10:15:00' }]);
      expect(await d.lineIds(d.a)).toHaveLength(1);
    });

    it('never merged: two lines with NO number, another amount, another type, another day, or another drive', async () => {
      const d = await drives();
      const utr = '710000000011';
      const s = await d.statement(d.a, [{ utr: null, row: 1 }, { utr: null, row: 2 }, { utr }, { utr, amount: 60_000 }, { utr, type: 'reversal' }, { utr, date: '2026-07-21' }]);
      await d.statement(d.b, [{ utr }]);
      expect(await d.lineIds(d.a)).toHaveLength(6);
      expect(s.line()).not.toBe(s.line(1));
      expect(await ask((db) => listEntriesForPools(db, { pariwarId, poolIds: [d.a, d.b] }))).toHaveLength(7);
    });
  });

  describe('AC2, AC4 — the act', () => {
    it('is written once, by the person, with the reason; the drive says nothing else about it; and its saved lines stay', async () => {
      const d = await drives();
      const s = await d.statement(d.a, [{ utr: '710000000021' }]);
      expect(await inTx((c) => withdraw(c, s.id.toUpperCase()))).toEqual({ outcome: 'withdrawn', poolId: d.a, cycleId: d.cycle.cycleId });
      expect(await inTx((c) => withdraw(c, s.id, 'not_family_account'))).toEqual({ outcome: 'refused', poolId: d.a, reason: 'already_withdrawn' });
      const { rows } = await pool.query(`SELECT actor_id, stream_id, payload FROM events_log WHERE event_type = 'reconciliation.statement-withdrawn' AND payload ->> 'statementEventId' = $1`, [s.id]);
      expect(rows).toEqual([{ actor_id: actorId, stream_id: d.a, payload: { poolId: d.a, statementEventId: s.id, reasonCode: 'other_drive', withdrawnAt: AT } }]);
      expect((await d.drive(d.a)).statements).toEqual([expect.objectContaining({ statementEventId: s.id, status: 'withdrawn', withdrawn: { reasonCode: 'other_drive', at: NOW, actorId } })]);
      expect(await d.lineIds(d.a)).toEqual([]);
      const kept = await pool.query('SELECT 1 FROM bank_statement_entries WHERE statement_event_id = $1', [s.id]);
      expect(kept.rows).toHaveLength(1);
    });

    it('DL5 — a statement that is waiting, empty, failed or waiting for staff can be withdrawn; nothing holds the drive for it any more', async () => {
      const d = await drives();
      const waiting = await d.upload(d.a);
      const empty = await d.upload(d.a);
      await inTx((c) => appendStatementRead(c, { pariwarId, poolId: d.a, payload: { poolId: d.a, statementEventId: empty, readAt: AT, empty: true } }));
      const failed = await d.upload(d.a);
      for (const day of ['2026-08-01', '2026-08-02']) {
        await inTx((c) => appendStatementReadFailed(c, { pariwarId, poolId: d.a, payload: { poolId: d.a, statementEventId: failed, stage: 'fetch', failedAt: `${day}T06:00:00.000Z` } }));
      }
      const forStaff = await d.upload(d.a, false);
      expect((await d.drive(d.a)).missing).toBe('failed');
      for (const id of [waiting, empty, failed, forStaff]) expect(await inTx((c) => withdraw(c, id))).toMatchObject({ outcome: 'withdrawn' });
      expect((await d.drive(d.a)).statements.map((s) => s.status)).toEqual(['withdrawn', 'withdrawn', 'withdrawn', 'withdrawn']);
      expect((await d.drive(d.a)).missing).toBeNull();
    });

    it('each refusal, and nothing written: unknown, another Pariwar’s, no upload; set aside; closed by staff; a wrong line without a list; a list that waits', async () => {
      const d = await drives();
      const good = await d.statement(d.a, [{ utr: '710000000031' }]);
      expect(await inTx((c) => withdraw(c, randomUUID()))).toEqual({ outcome: 'not_found' });
      expect(await inTx((c) => withdraw(c, good.id, 'other_drive', toPariwarId(randomUUID())))).toEqual({ outcome: 'not_found' });
      const { rows } = await pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-read'`, [d.a]);
      expect(await inTx((c) => withdraw(c, rows[0]!.id))).toEqual({ outcome: 'not_found' });
      const refused = (reason: string) => ({ outcome: 'refused', poolId: d.a, reason });
      expect(await inTx((c) => withdraw(c, good.id, 'list_line_wrong'))).toEqual(refused('not_from_list'));

      const aside = await d.upload(d.a);
      for (const day of ['2026-08-01', '2026-08-02']) {
        await inTx((c) => appendStatementReadFailed(c, { pariwarId, poolId: d.a, payload: { poolId: d.a, statementEventId: aside, stage: 'fetch', failedAt: `${day}T06:00:00.000Z` } }));
      }
      await inTx((c) => setStatementAside(c, { pariwarId, statementEventId: aside, reasonCode: 'file_unreadable', actorId, now: NOW }));
      expect(await inTx((c) => withdraw(c, aside))).toEqual(refused('no_longer_counts'));

      const closed = await d.upload(d.a, false);
      await inTx((c) => closeTranscriptionRequest(c, { pariwarId, statementEventId: closed, reasonCode: 'cannot_be_read', readStatementEventId: null, actorId, now: NOW }));
      expect(await inTx((c) => withdraw(c, closed))).toEqual(refused('no_longer_counts'));

      const listed = await d.upload(d.a, false);
      const list = sendList(listed, 'always');
      expect(await inTx((c) => sendStatementList(c, list))).toMatchObject({ outcome: 'waiting' });
      expect(await inTx((c) => withdraw(c, listed))).toEqual(refused('list_waits'));
      await inTx((c) => sendBackStatementList(c, { pariwarId, statementEventId: listed, transcriptionId: list.transcriptionId, reason: 'line_wrong', actorId: randomUUID(), actorName: 'Bina', now: NOW }));
      expect(await inTx((c) => withdraw(c, listed))).toMatchObject({ outcome: 'withdrawn' });
      for (const id of [good.id, aside, closed]) expect(await eventsAbout(id)).not.toContain('statement-withdrawn');
    });

    it('a statement read from a list: "its list has a wrong line" is taken', async () => {
      const d = await drives();
      const id = await d.upload(d.a, false);
      expect(await inTx((c) => sendStatementList(c, sendList(id, null)))).toMatchObject({ outcome: 'accepted' });
      expect(await d.lineIds(d.a)).toHaveLength(1);
      expect(await inTx((c) => withdraw(c, id, 'list_line_wrong'))).toMatchObject({ outcome: 'withdrawn' });
      expect(await d.lineIds(d.a)).toEqual([]);
    });

    it('afterwards nobody can do anything with it: no lines, no read event, no failure, no setting aside, no list, no closing', async () => {
      const d = await drives();
      const s = await d.upload(d.a);
      await inTx((c) => withdraw(c, s));
      expect(await inTx((c) => d.save(c, d.a, s, [{ utr: '710000000041' }]))).toBeNull();
      expect(await inTx((c) => d.read(c, d.a, s))).toBe(false);
      expect(await inTx((c) => appendStatementReadFailed(c, { pariwarId, poolId: d.a, payload: { poolId: d.a, statementEventId: s, stage: 'parse', failedAt: AT } }))).toBe(false);
      expect(await inTx((c) => setStatementAside(c, { pariwarId, statementEventId: s, reasonCode: 'file_unreadable', actorId, now: NOW }))).toEqual({ outcome: 'refused', poolId: d.a, reason: 'withdrawn' });
      expect(await eventsAbout(s)).toEqual(['statement-withdrawn']);

      const forStaff = await d.upload(d.a, false);
      await inTx((c) => withdraw(c, forStaff));
      expect(await inTx((c) => sendStatementList(c, sendList(forStaff, null)))).toMatchObject({ outcome: 'refused', reason: 'file_not_waiting' });
      expect(await inTx((c) => closeTranscriptionRequest(c, { pariwarId, statementEventId: forStaff, reasonCode: 'cannot_be_read', readStatementEventId: null, actorId, now: NOW }))).toMatchObject({ outcome: 'refused', reason: 'file_not_waiting' });
      // ⛔ No acceptance to try: a list that waits stops the withdrawal, and none can be sent afterwards.
      expect(await eventsAbout(forStaff)).toEqual(['statement-withdrawn']);
    });

    it('a drive that has settled refuses it, but one withdrawn before says "already withdrawn"', async () => {
      const d = await drives();
      const before = await d.statement(d.a, [{ utr: '710000000051' }]);
      await inTx((c) => withdraw(c, before.id));
      await d.close();
      const good = await d.statement(d.a, [{ utr: '710000000052' }]);
      await d.statement(d.b, [{ utr: '710000000053' }]);
      expect(await inTx(d.settle)).toMatchObject({ poolsSettled: 2 });
      expect(await inTx((c) => withdraw(c, good.id))).toEqual({ outcome: 'refused', poolId: d.a, reason: 'drive_settled' });
      expect(await inTx((c) => withdraw(c, before.id))).toEqual({ outcome: 'refused', poolId: d.a, reason: 'already_withdrawn' });
    });

    it('it is never the statement from after the close, and answers nobody’s request; a request closed because of it is unread again (F11)', async () => {
      const d = await drives();
      const m = d.member(d.a, '710000000061');
      await m.attest();
      const forStaff = await d.upload(d.a, false);
      const request = async (id: string) =>
        pool.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
           SELECT $1, 'reconciliation.manual_transcription_requested', $2::jsonb, max(event_version) + 1, $3 FROM events_log WHERE stream_id = $1`,
          [d.a, JSON.stringify({ poolId: d.a, objectKey: `k/${id}`, bankCode: 'sbi' }), pariwar],
        );
      await request(forStaff);
      await d.close();
      const late = await d.statement(d.a, [{ utr: '710000000062' }]);
      const requestRow = async () => (await d.queue()).some((r) => r.caseType === 'manual_transcription' && r.poolId === d.a);
      expect(await requestRow()).toBe(false); // a later statement answered it
      expect((await d.drive(d.a)).missing).toBeNull();
      expect(await d.rowOf(m.key, past())).toMatchObject({ mismatchReason: 'no_statement_entry' });
      await inTx((c) => closeTranscriptionRequest(c, { pariwarId, statementEventId: forStaff, reasonCode: 'read_in_another_statement', readStatementEventId: late.id, actorId, now: NOW }));
      expect((await d.detail(m.key)).uncheckedStatements.setAside).toBe(0);

      await inTx((c) => withdraw(c, late.id));
      expect((await d.drive(d.a)).missing).toBe('after_close');
      expect(await d.rowOf(m.key, past())).toBeUndefined(); // nobody is offered for rejection
      expect((await d.detail(m.key)).uncheckedStatements.setAside).toBe(1);
      expect(await inTx(d.settle)).toMatchObject({ poolsSettled: 0, waiting: { no_statement: 2 } });

      // A request whose OWN file is withdrawn is closed.
      const own = await d.upload(d.a, false);
      await request(own);
      expect(await requestRow()).toBe(true);
      await inTx((c) => withdraw(c, own));
      expect(await requestRow()).toBe(false);
    });
  });

  describe('AC3, AC5 — a confirmed payment that lost its statement', () => {
    it('raised at once, still confirmed, with its reversal target; the drive waits; a statement that shows it takes the case away', async () => {
      const d = await drives();
      const m = d.member(d.a, '710000000071');
      await m.attest();
      const s = await d.statement(d.a, [{ utr: '710000000071' }]);
      const confirmedId = await inTx((c) => m.confirm(c, s.line()));
      expect(await d.count(d.a, s.id)).toBe(1);
      expect(await d.rowOf(m.key)).toBeUndefined();
      await inTx((c) => withdraw(c, s.id));
      expect(await d.count(d.a, s.id)).toBe(0); // withdrawn already: nothing more would change
      // In a LIVE drive, at once (DL4).
      expect(await d.rowOf(m.key)).toMatchObject({ caseType: 'mismatch', mismatchReason: 'statement_withdrawn', derived: true, raisedAt: NOW, overpaymentExcessPaise: null });
      expect(await d.detail(m.key)).toMatchObject({
        status: 'confirmed', confirmedEventId: confirmedId, memberCaseExists: true, mismatchReason: 'statement_withdrawn', paymentUnsearchable: false, raisedAt: NOW, statementsChecked: null,
        withdrawnStatements: [{ at: NOW, reasonCode: 'other_drive' }], bankEntries: [],
      });
      // ⭐ Nothing changed for the member.
      expect(await ask((db) => listMemberContributionHistory(db, { pariwarId, memberId: toMemberId(m.memberId) }))).toEqual([expect.objectContaining({ status: 'green' })]);

      await d.close();
      await d.statement(d.b, [{ utr: '710000000072' }]);
      await d.statement(d.a, [{ utr: '710000000073' }]); // the right file, which does not show it
      expect(await d.rowOf(m.key, past())).toMatchObject({ mismatchReason: 'statement_withdrawn' }); // ⛔ as "no statement entry" as well
      expect((await d.queue(past())).filter((r) => r.memberId === m.memberId)).toHaveLength(1);
      expect((await d.detail(m.key)).statementsChecked).toBe(true);
      expect(await inTx(d.settle)).toMatchObject({ poolsSettled: 1, waiting: { unresolved_contributions: 1 } });
      await d.statement(d.a, [{ utr: '710000000071' }]);
      expect(await d.rowOf(m.key, past())).toBeUndefined();
      expect(await d.detail(m.key)).toMatchObject({ status: 'confirmed', mismatchReason: null });
      expect(await inTx(d.settle)).toMatchObject({ poolsSettled: 1, alertSettled: true });
    });

    it('DL3 — backed only by the same number AND amount, as money in, in the SAME drive; a number the member typed is never backed', async () => {
      const d = await drives();
      const [utr, other] = ['710000000081', '710000000082'];
      const [m, typed, unusable] = [d.member(d.a, utr), d.member(d.a, other), d.member(d.a, '710000000083')];
      const s = await d.statement(d.a, [{ utr }, { utr: null }, { utr: 'CHQ 000123' }]);
      await inTx((c) => m.confirm(c, s.line()));
      await inTx((c) => typed.confirm(c, s.line(1), true));
      await inTx((c) => unusable.confirm(c, s.line(2), true)); // the line shows something, but no payment number
      await d.statement(d.a, [{ utr: 'CHQ 000123' }]); // … and so does another: that proves nothing
      await d.statement(d.b, [{ utr }]); // another drive's
      await d.statement(d.a, [{ utr, amount: 60_000 }]); // another amount
      await d.statement(d.a, [{ utr, type: 'reversal' }]); // not money in
      await d.statement(d.a, [{ utr: other }]); // the number the member TYPED, not the deposit's
      expect(await d.count(d.a, s.id)).toBe(3);
      const copy = await d.statement(d.a, [{ utr, date: '2026-07-21' }]); // the bank may print another day
      expect(await d.count(d.a, s.id)).toBe(2);
      await inTx((c) => withdraw(c, s.id));
      expect(await d.rowOf(m.key)).toBeUndefined();
      for (const { key } of [typed, unusable]) {
        expect(await d.rowOf(key)).toMatchObject({ mismatchReason: 'statement_withdrawn' });
        expect(await d.detail(key)).toMatchObject({ paymentUnsearchable: true }); // nothing was searched for, and the case may not say otherwise
      }
      expect(await d.count(d.a, copy.id)).toBe(1); // ⭐ two withdrawals: only the copy still backs the first member
    });

    it('raised at the LATEST withdrawal of a statement that held the line or a copy of it', async () => {
      const d = await drives();
      const utr = '710000000091';
      const m = d.member(d.a, utr);
      const [one, two] = [await d.statement(d.a, [{ utr }]), await d.statement(d.a, [{ utr }])];
      await inTx((c) => m.confirm(c, one.line()));
      await inTx((c) => withdraw(c, one.id));
      const later = new Date('2026-08-06T06:00:00.000Z');
      await inTx((c) => withdrawStatement(c, { pariwarId, statementEventId: two.id, reasonCode: 'not_family_account', actorId, now: later }));
      expect((await d.rowOf(m.key))?.raisedAt).toEqual(later);
      expect((await d.detail(m.key)).withdrawnStatements).toEqual([{ at: NOW, reasonCode: 'other_drive' }, { at: later, reasonCode: 'not_family_account' }]);
    });

    it('one row for a member who already had one: this state wins, without the over-payment; the screenshot stays', async () => {
      const d = await drives();
      const utr = '710000000101';
      const m = d.member(d.a, utr);
      const good = await d.statement(d.a, [{ utr, amount: 60_000 }]);
      await m.mismatch(good.line(), 'amount_mismatch');
      await m.screenshot(null);
      expect(await d.rowOf(m.key)).toMatchObject({ mismatchReason: 'amount_mismatch', overpaymentExcessPaise: 10_000 });
      const s = await d.statement(d.a, [{ utr }]);
      await inTx((c) => m.confirm(c, s.line()));
      await inTx((c) => withdraw(c, s.id));
      const rows = (await d.queue()).filter((r) => r.memberId === m.memberId);
      expect(rows).toEqual([expect.objectContaining({ caseKey: m.key, mismatchReason: 'statement_withdrawn', overpaymentExcessPaise: null, derived: true, screenshotObjectKey: `shot/${m.memberId}` })]);
      expect(await d.detail(m.key)).toMatchObject({ mismatchReason: 'statement_withdrawn', amountMismatch: null, screenshotObjectKey: `shot/${m.memberId}` });
    });

    it('after the reversal it is an ordinary reversed payment', async () => {
      const d = await drives();
      const m = d.member(d.a, '710000000111');
      const s = await d.statement(d.a, [{ utr: '710000000111' }]);
      const confirmedId = await inTx((c) => m.confirm(c, s.line()));
      await inTx((c) => withdraw(c, s.id));
      await m.reverse(confirmedId);
      const row = await d.rowOf(m.key);
      expect(row).toMatchObject({ mismatchReason: null });
      expect(row?.derived).toBeUndefined();
      expect(await d.detail(m.key)).toMatchObject({ status: 'open', confirmedEventId: null, mismatchReason: null });
    });

    it('AC3 — a reversed confirmation is not counted', async () => {
      const d = await drives();
      const m = d.member(d.a, '710000000115');
      const s = await d.statement(d.a, [{ utr: '710000000115' }]);
      const confirmedId = await inTx((c) => m.confirm(c, s.line()));
      expect(await d.count(d.a, s.id)).toBe(1);
      await m.reverse(confirmedId);
      expect(await d.count(d.a, s.id)).toBe(0);
    });
  });

  describe('AC6 — a mismatch on a line of a withdrawn statement stops counting', () => {
    const readers = async (d: Awaited<ReturnType<typeof drives>>, p: PoolId, m: { memberId: string; key: string }) => {
      const memberId = toMemberId(m.memberId);
      const [entry] = await ask((db) => listMemberContributionHistory(db, { pariwarId, memberId }));
      return {
        list: entry?.status,
        note: (await ask((db) => getMemberAttestedContribution(db, { pariwarId, memberId, contributionId: entry!.contributionId })))?.status,
        screen: await ask((db) => resolveMemberSelfVerifyState(db, { pariwarId, memberId, poolId: p })),
        pending: (await ask((db) => listPendingMatchMembersForPool(db, { pariwarId, alertId: d.alertId, poolId: p }))).some((x) => x.memberId === m.memberId),
        queue: (await d.rowOf(m.key))?.mismatchReason,
        detail: (await d.detail(m.key)).memberCaseExists,
        said: [...(await ask((db) => listExistingVerdictKeys(db, { pariwarId, alertId: d.alertId }))).mismatched].filter((k) => k.includes(m.memberId)),
      };
    };

    it('⭐ "wrong pool" on a line in ANOTHER drive: every reader goes back to what it said before; a mismatch on any other line stays', async () => {
      const d = await drives();
      const [m, n] = [d.member(d.b, '710000000121'), d.member(d.b, '710000000122')];
      await m.attest();
      await n.attest();
      const wrong = await d.statement(d.a, [{ utr: '710000000121' }]); // B's file, in A
      const other = await d.statement(d.a, [{ utr: '710000000122' }]);
      const before = await readers(d, d.b, m);
      await m.mismatch(wrong.line());
      await n.mismatch(other.line());
      const told = { list: 'red', note: 'red', screen: expect.objectContaining({ mismatch: true, reason: 'wrong_pool' }), pending: false, queue: 'wrong_pool', detail: true };
      expect(await readers(d, d.b, m)).toEqual({ ...told, said: [verdictKey(d.b, m.memberId, 'wrong_pool')] });
      await inTx((c) => withdraw(c, wrong.id));
      expect(before).toMatchObject({ list: 'yellow', note: 'yellow', pending: true, queue: undefined, detail: false, said: [] });
      expect(await readers(d, d.b, m)).toEqual(before);
      expect(await readers(d, d.b, n)).toEqual({ ...told, said: [verdictKey(d.b, n.memberId, 'wrong_pool')] });
    });

    it('the newest mismatch that still COUNTS gives the reason, the date and the amounts; a screenshot alone keeps no reason of a dropped one', async () => {
      const d = await drives();
      const [m, alone] = [d.member(d.b, '710000000131'), d.member(d.b, '710000000132')];
      const good = await d.statement(d.b, [{ utr: '710000000131', amount: 60_000 }]);
      const wrong = await d.statement(d.a, [{ utr: '710000000131' }, { utr: '710000000132' }]);
      await m.mismatch(good.line(), 'amount_mismatch');
      await m.mismatch(wrong.line());
      await alone.mismatch(wrong.line(1));
      await alone.screenshot('wrong_pool');
      expect(await d.rowOf(m.key)).toMatchObject({ mismatchReason: 'wrong_pool', overpaymentExcessPaise: null });
      await inTx((c) => withdraw(c, wrong.id));
      expect(await d.rowOf(m.key)).toMatchObject({ mismatchReason: 'amount_mismatch', overpaymentExcessPaise: 10_000 });
      expect(await d.detail(m.key)).toMatchObject({ mismatchReason: 'amount_mismatch', amountMismatch: { direction: 'over', excessPaise: 10_000 } });
      expect(await ask((db) => resolveMemberSelfVerifyState(db, { pariwarId, memberId: toMemberId(m.memberId), poolId: d.b }))).toMatchObject({ reason: 'amount_mismatch', overpayment: { excessPaise: 10_000 } });
      expect(await d.rowOf(alone.key)).toBeUndefined();
      const shot = buildCaseKey('self_verify', d.b, alone.memberId);
      expect(await d.rowOf(shot)).toMatchObject({ mismatchReason: null, screenshotObjectKey: `shot/${alone.memberId}` });
      expect(await d.detail(shot)).toMatchObject({ mismatchReason: null });
    });

    it('a neighbour that became Verified after the withdrawal: the member’s mismatch still does not count', async () => {
      const d = await drives();
      const m = d.member(d.b, '710000000141');
      await m.attest();
      const wrong = await d.statement(d.a, [{ utr: '710000000141' }]);
      await m.mismatch(wrong.line());
      await inTx((c) => withdraw(c, wrong.id));
      await d.close();
      await d.statement(d.a, [{ utr: '710000000142' }]);
      expect(await inTx(d.settle)).toMatchObject({ poolsSettled: 1, waiting: { no_statement: 1 } });
      expect(await d.rowOf(m.key)).toBeUndefined();
      expect(await d.detail(m.key)).toMatchObject({ mismatchReason: null, memberCaseExists: false });
    });
  });

  describe('AC7 — whoever is second sees the first, on two connections', () => {
    const world = async (utr: string) => {
      const d = await drives();
      const m = d.member(d.a, utr);
      await m.attest();
      const id = await d.upload(d.a);
      const verdict = (lineId: string) => (c: pg.PoolClient) => claimMatcherVerdict(c, { pariwarId, alertId: d.alertId, poolId: d.a, memberId: m.memberId, lineId });
      return { d, m, id, verdict };
    };

    it('(a) the matcher’s save', async () => {
      const { d, id } = await world('710000000151');
      expect(await firstThen((c) => withdraw(c, id), (c) => d.save(c, d.a, id, [{ utr: '710000000151' }]))).toBeNull();
      const second = await d.upload(d.a);
      expect(await firstThen((c) => d.save(c, d.a, second, [{ utr: '710000000151' }]), (c) => withdraw(c, second))).toMatchObject({ outcome: 'withdrawn' });
      expect(await d.lineIds(d.a)).toEqual([]);
    });

    it('(b) its verdict: neither a confirmation nor a mismatch; (c) its read event', async () => {
      const { d, m, id, verdict } = await world('710000000161');
      await inTx((c) => d.save(c, d.a, id, [{ utr: '710000000161' }]));
      const [lineId] = await d.lineIds(d.a);
      expect(await inTx(verdict(lineId!))).toBe('write');
      expect(await firstThen((c) => withdraw(c, id), verdict(lineId!))).toBe('statement_withdrawn');
      expect(await inTx((c) => d.read(c, d.a, id))).toBe(false);

      const next = await d.statement(d.a, [{ utr: '710000000161' }]);
      // The read event first: the withdrawal waits for the stream's slot, asks again, and is written after it.
      const late = await d.upload(d.a);
      expect(await firstThen((c) => d.read(c, d.a, late), (c) => withdraw(c, late))).toMatchObject({ outcome: 'withdrawn' });
      expect(await eventsAbout(late)).toEqual(['statement-read', 'statement-withdrawn']);
      // … and the other way round.
      const later = await d.upload(d.a);
      expect(await firstThen((c) => withdraw(c, later), (c) => d.read(c, d.a, later))).toBe(false);
      // The confirmation first: the withdrawal follows it, and the payment goes to a person.
      expect(await firstThen((c) => m.confirm(c, next.line()), (c) => withdraw(c, next.id))).toMatchObject({ outcome: 'withdrawn' });
      expect(await d.rowOf(m.key)).toMatchObject({ mismatchReason: 'statement_withdrawn' });
    });

    it('⭐ (b) a "wrong pool" verdict: the line’s statement is asked in the LINE’s drive', async () => {
      const { d, id } = await world('710000000171');
      await inTx((c) => d.save(c, d.a, id, [{ utr: '710000000171' }]));
      const [lineId] = await d.lineIds(d.a);
      const memberOfB = (c: pg.PoolClient) => claimMatcherVerdict(c, { pariwarId, alertId: d.alertId, poolId: d.b, memberId: randomUUID(), lineId: lineId! });
      expect(await firstThen((c) => withdraw(c, id), memberOfB)).toBe('statement_withdrawn');
    });

    it('(d) a reviewer’s confirm, whatever the matcher’s own question said; the message names nobody', async () => {
      const { d, m, id } = await world('710000000181');
      await inTx((c) => d.save(c, d.a, id, [{ utr: '710000000181' }]));
      const [lineId] = await d.lineIds(d.a);
      const got = await firstThen((c) => withdraw(c, id), (c) => m.confirm(c, lineId!));
      expect(got).toBeInstanceOf(DepositWithdrawnError);
      for (const secret of ['710000000181', m.memberId, lineId!]) expect((got as Error).message).not.toContain(secret);
    });

    it('(e) settling: a withdrawal first, and the drive waits; settling first, and the withdrawal is refused', async () => {
      const { d, m } = await world('710000000191');
      await d.close();
      const [late, b] = [await d.statement(d.a, [{ utr: '710000000191' }]), await d.statement(d.b, [{ utr: '710000000192' }])];
      await inTx((c) => d.member(d.b, '710000000192').confirm(c, b.line()));
      await inTx((c) => m.confirm(c, late.line()));
      expect(await firstThen((c) => withdraw(c, late.id), d.settle)).toMatchObject({ poolsSettled: 1, waiting: { unread_statement: 1 } }); // `world`'s own file was never read

      const e = await drives();
      await e.close();
      const s = await e.statement(e.b, [{ utr: '710000000194' }]);
      expect(await firstThen(e.settle, (c) => withdraw(c, s.id))).toEqual({ outcome: 'refused', poolId: e.b, reason: 'drive_settled' });
    });
  });

  /** One deposit, with the days of the drive's last day. */
  function sendList(statementEventId: string, waitsFor: 'always' | null) {
    const lines = [{ date: '2026-07-20', amount_paise: 50_000, payment_number: '710000000999' }];
    const covers = { from: '2026-07-16', to: '2026-07-30' };
    return {
      pariwarId, statementEventId, transcriptionId: statementTranscriptionId(randomUUID()), lines, covers, coversEntered: false, doubts: [], waitsFor,
      contentDigest: transcriptionDigest({ statementEventId, lines, covers, secondPerson: waitsFor !== null }), windowDays: 15, now: NOW, actorId, actorName: 'Asha',
    };
  }
});
