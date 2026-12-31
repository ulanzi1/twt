// A drive's journey through the REAL routes, the real reader, the real matcher (in a process of its own) and the real sweeps — Story 7.19, shared with Story
// 7.17. ⛔ No seeded drive state and no hand-inserted upload. The members' numbers go in through the domain's own write (Story 8.5's route is a device flow
// of its own). Own-committing, a fresh Pariwar per drive.

import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { CSV_HEADINGS, excelRows, workbook, type Payment } from '@twt/bank-parsers/tests/support/files.js';
import { CYCLE_WINDOW_DAYS } from '@twt/contracts';
import { contribution, cycleCalendar, ids, pool as poolDomain, withPariwarScope } from '@twt/domain';
import { runCloseCycleAlertSweep } from '@twt/jobs/src/scheduler/close-cycle-alert.js';
import { runCycleOpenAlert } from '@twt/jobs/src/scheduler/cycle-open-alert.js';
import { runSettleCycleSweep } from '@twt/jobs/src/scheduler/settle-cycle.js';
import { seedPoolCohort } from '@twt/jobs/tests/pool-cohort-seed.js';
import type { InMemoryBankStatementStorage } from '@twt/platform-adapters';
import { expect } from 'vitest';

import { encryptNomineeBankField } from '../../../src/modules/claims/nominee-bank-crypto.js';
import { handover, memberInject, multipart, seedMemorialWorld, type MemorialWorld } from '../memorial/_fixture.js';
import type { TestApp } from '../_setup.js';

export const BANK = 'Uttar Bihar Gramin Bank';
const DAY_MS = 24 * 60 * 60 * 1000;
const jobsRoot = fileURLToPath(new URL('../../../../jobs', import.meta.url));

export interface DriveOptions {
  /**
   * How long ago its cycle was frozen. ⭐ By default {@link LAST_DAY_IS_TODAY}: its last day to pay is today, so that a file with a line of today covers it (Story
   * 7.18). Its first day is today too.
   */
  readonly frozenAgoMs?: number;
  /** The banks of the family's accounts on the claim, in their order. */
  readonly banks?: readonly string[];
  /** Their account numbers, really encrypted, as the claim's own route stores them (Story 7.18). Without: ciphertext nobody can read. */
  readonly numbers?: readonly string[];
  /** ⭐ Its FIRST day is this many days ago: one more `alert.live` event, dated then. The code that opens a drive always dates it now. */
  readonly openedDaysAgo?: number;
  /** How many members pay into each drive. */
  readonly members?: number;
}
/** Story 7.18 — a drive whose fifteen days are over: Day 1 is fifteen days ago, Day 15 is yesterday, and today's file shows them all. */
export const FIFTEEN_DAYS_OVER = { frozenAgoMs: 16 * DAY_MS, openedDaysAgo: 15 } as const;
/** More than a test database holds: a page that is cut short must not hide the drive. */
const EVERY_CYCLE = 100_000;
export const LAST_DAY_IS_TODAY = CYCLE_WINDOW_DAYS * DAY_MS + 1000;

export interface Drive extends MemorialWorld {
  readonly cycleId: string;
  readonly alertId: string;
  readonly contributors: readonly string[];
}

/** Collects every log line of the API and of the matcher's process. */
export function logCollector(): { readonly logs: string[]; readonly logStream: Writable } {
  const logs: string[] = [];
  return { logs, logStream: new Writable({ write: (chunk, _enc, done) => (logs.push(String(chunk)), done()) }) };
}

export function createJourney(app: TestApp, logs: string[]) {
  const store = (app.deps.bankStatementStorage as InMemoryBankStatementStorage).store;
  /**
   * ⭐ The sweeps work through EVERY Pariwar's cycles, and spec files run side by side on one database: another file's sweep would close or settle this one's
   * drive in the middle of a test. So they get a pool that lists only this Pariwar's cycles; everything else they do is the shipped code.
   */
  const onlyCyclesOf = ({ pariwarId }: Pick<Drive, 'pariwarId'>): typeof app.pool =>
    new Proxy(app.pool, {
      get(pool, prop) {
        if (prop !== 'query') {
          const value: unknown = Reflect.get(pool, prop);
          return typeof value === 'function' ? value.bind(pool) : value;
        }
        return async (...args: Parameters<typeof pool.query>) => {
          const result = (await pool.query(...args)) as unknown as { rows: { pariwar_id?: string }[] };
          return { ...result, rows: result.rows.filter((row) => row.pariwar_id === undefined || row.pariwar_id === pariwarId) };
        };
      },
    });
  /** A drive frozen fifteen days ago, spawned and opened by the shipped code, whose nominee is signed in and stepped up. */
  async function openDrive(opts: DriveOptions = {}): Promise<Drive> {
    return (await openDrives(1, opts))[0]!;
  }

  /** `count` drives of ONE Pariwar and ONE cycle: what a single matcher run works through together. */
  async function openDrives(count: number, { frozenAgoMs = LAST_DAY_IS_TODAY, banks = [BANK], numbers, openedDaysAgo, members = 2 }: DriveOptions = {}): Promise<Drive[]> {
    const worlds: MemorialWorld[] = [];
    for (let i = 0; i < count; i += 1) {
      const w = await seedMemorialWorld(app, { poolState: 'settled', legalName: null, ...(worlds[0] ? { intoPariwar: worlds[0].pariwarId } : {}) });
      await handover(app, w);
      for (const [i, bank] of banks.entries()) {
        await app.pool.query(
          `INSERT INTO claim_nominee_bank_accounts
             (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext, account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
           VALUES ($1, $2, $3, 'enc', $5, 'enc', $4, NULL)`,
          [w.claimCaseId, w.pariwarId, i + 1, bank, numbers?.[i] === undefined ? 'enc' : await encryptNomineeBankField(numbers[i]!, w.pariwarId, app.deps.encryption)],
        );
      }
      worlds.push(w);
    }
    const own = worlds[0]!.pariwarId;
    const cohort = await seedPoolCohort(app.pool, { scale: members * count, n: 1, cycleCount: 1, pariwarId: own });
    const cycle = randomUUID();
    await app.pool.query(
      `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids, committed_at)
       VALUES ($1, $2, $3, 'Test Trustee', $4::uuid[], $5)`,
      [cycle, own, randomUUID(), worlds.map((w) => w.claimCaseId), new Date(Date.now() - frozenAgoMs)],
    );
    const pariwarId = ids.pariwarId(own);
    const cycleId = ids.cycleFreezeCommitId(cycle);
    const plan = await withPariwarScope(app.pool, own, (db) => poolDomain.planCycleSpawn(db, { pariwarId, cycleId, frozenClaims: worlds.map((w) => ({ claimCaseId: w.claimCaseId })) }));
    for (const child of plan.children) {
      await withPariwarScope(app.pool, own, (_db, client) => poolDomain.spawnChildPool(client, child, poolDomain.createPoolAssignmentSeam(), cohort.memberIds, true));
    }
    await withPariwarScope(app.pool, own, (_db, client) => poolDomain.finalizeCycleIfComplete(client, { pariwarId, cycleId, poolCount: count }));
    const { alertId } = await runCycleOpenAlert({ pool: app.pool }, { requestId: 'e2e', pariwarId: own, actorId: null, traceId: 'e2e', payload: { cycleId: cycle } });
    if (openedDaysAgo !== undefined) {
      await app.pool.query(
        `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
         SELECT gen_random_uuid(), stream_id, event_type, payload, 900, pariwar_id, now() - make_interval(days => $2) FROM events_log WHERE stream_id = $1 AND event_type = 'alert.live'`,
        [alertId, openedDaysAgo],
      );
    }
    return Promise.all(
      worlds.map(async (w) => {
        const { rows } = await app.pool.query<{ pool_id: string }>('SELECT pool_id FROM pools WHERE cycle_id = $1 AND claim_case_id = $2', [cycle, w.claimCaseId]);
        return { ...w, poolId: rows[0]!.pool_id, cycleId: cycle, alertId, contributors: cohort.memberIds };
      }),
    );
  }

  const enterNumber = (d: Drive, who: number, utr: string) =>
    withPariwarScope(app.pool, d.pariwarId, (_db, client) => {
      const memberId = ids.memberId(d.contributors[who]!);
      const alertId = ids.alertId(d.alertId);
      return contribution.attestContributionUtr(client, {
        pariwarId: ids.pariwarId(d.pariwarId), alertId, poolId: ids.poolId(d.poolId), memberId, utr, actorId: memberId,
        tr: poolDomain.deriveContributionReference({ memberId, alertId }),
      });
    });
  const close = (d: Drive) => runCloseCycleAlertSweep({ pool: onlyCyclesOf(d), sweepLimit: EVERY_CYCLE, now: () => new Date(Date.now() + (CYCLE_WINDOW_DAYS + 1) * DAY_MS) });
  const state = async (d: Drive): Promise<string> => {
    const { rows } = await app.pool.query<{ s: string }>(
      `SELECT a.current_state || '/' || p.current_state AS s FROM alerts a JOIN pools p ON p.cycle_id = a.cycle_id WHERE a.cycle_id = $1`, [d.cycleId],
    );
    return rows[0]!.s;
  };
  /** The payments of a statement, on the last days in India — the database's days. ⚠ A member's is dated TODAY: the drive opened today. */
  async function payments(rows: readonly (readonly [daysAgo: number, text: string, amount: number])[]): Promise<Payment[]> {
    const { rows: days } = await app.pool.query<{ d: string }>(
      `SELECT to_char((now() AT TIME ZONE 'Asia/Kolkata')::date - n, 'YYYY-MM-DD') AS d FROM generate_series(0, 40) AS n ORDER BY n`,
    );
    return rows.map(([ago, text, amount]) => ({ date: days[ago]!.d, text, amount }));
  }
  const excel = (list: readonly Payment[]) => workbook({ Statement: [[BANK], ['Account Statement'], CSV_HEADINGS, ...excelRows(list)] });

  type Answer = { readonly status: number; readonly said: string };
  const answerOf = (status: number, body: unknown): Answer => {
    const b = body as { outcome?: string; error?: { code: string } };
    return { status, said: b.outcome ?? b.error!.code };
  };
  const parts = (bytes: Uint8Array, password?: string) =>
    multipart([
      ...(password === undefined ? [] : [{ kind: 'field' as const, name: 'password', value: password }]),
      { kind: 'file', name: 'file', filename: 'statement', contentType: 'application/octet-stream', bytes: Buffer.from(bytes) },
    ]);
  /** `account`: the one the family picked, by its place on the claim (Story 7.18); `bankName`: what an app from before sends. */
  async function family(d: Drive, bytes: Uint8Array, password?: string, bankName?: string, account?: number): Promise<Answer> {
    const { body, ct } = parts(bytes, password);
    const query = new URLSearchParams({ ...(bankName === undefined ? {} : { bank_name: bankName }), ...(account === undefined ? {} : { account_rank: String(account) }) }).toString();
    const res = await memberInject(app, 'POST', `/api/v1/member/reconciliation/statements${query === '' ? '' : `?${query}`}`, { payload: body, token: d.token, headers: { 'content-type': ct } });
    return answerOf(res.status, res.body);
  }
  const rowsOf = async <T extends object>(sql: string, ...values: unknown[]): Promise<T[]> => (await app.pool.query<T>(sql, values)).rows;
  const eventsOf = async (streamId: string, type: string) =>
    (await rowsOf<{ p: Record<string, unknown> }>('SELECT payload AS p FROM events_log WHERE stream_id = $1 AND event_type = $2 ORDER BY event_version', streamId, type)).map((r) => r.p);
  const uploads = (d: Drive) => eventsOf(d.poolId, 'reconciliation.statement-uploaded');
  const keptPasswords = async (d: Drive) => (await rowsOf('SELECT 1 FROM statement_file_passwords WHERE pool_id = $1', d.poolId)).length;
  const confirmed = async (d: Drive) => (await eventsOf(d.alertId, 'contribution.confirmed')).map((p) => p['memberId']).sort();

  /** The real matcher in a new process: what it knows is in the database and in the stored files. */
  async function match(d: Drive): Promise<{ ran: boolean; confirmed: number; statementsRead: number }> {
    const files = mkdtempSync(join(tmpdir(), 'twt-statements-'));
    try {
      for (const [key, value] of store) writeFileSync(join(files, encodeURIComponent(key)), (value as { bytes: Uint8Array }).bytes);
      const child = spawn(process.execPath, ['--import', 'tsx', 'tests/support/match-once.ts'], { cwd: jobsRoot, stdio: ['pipe', 'pipe', 'pipe'] });
      let out = '';
      let err = '';
      child.stdout.on('data', (chunk: Buffer) => (out += String(chunk)));
      child.stderr.on('data', (chunk: Buffer) => (err += String(chunk)));
      child.stdin.end(JSON.stringify({ databaseUrl: process.env['DATABASE_URL'], pepper: app.deps.pepper.toString('utf-8'), files, pariwarId: d.pariwarId, cycleId: d.cycleId }));
      const code = await new Promise((resolve) => child.on('close', resolve));
      logs.push(out, err);
      expect(code, err).toBe(0);
      return JSON.parse(out.trimEnd().split('\n').at(-1)!) as { ran: boolean; confirmed: number; statementsRead: number };
    } finally {
      rmSync(files, { recursive: true, force: true });
    }
  }

  /** The settle sweep, just before the end of the checking period and at it. */
  async function settle(d: Drive, moment: 'before' | 'at'): Promise<string> {
    const { rows } = await app.pool.query<{ at: Date }>(`SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'alert.closed'`, [d.alertId]);
    const { tailDeadlineAt } = cycleCalendar.reconciliationTailDeadline(rows[0]!.at, []);
    await runSettleCycleSweep({ pool: onlyCyclesOf(d), pageSize: EVERY_CYCLE, now: () => new Date(tailDeadlineAt.getTime() - (moment === 'before' ? 1 : 0)) });
    return state(d);
  }

  return { store, openDrive, openDrives, enterNumber, close, state, payments, excel, answerOf, parts, family, rowsOf, eventsOf, uploads, keptPasswords, confirmed, match, settle };
}
export type Journey = ReturnType<typeof createJourney>;
