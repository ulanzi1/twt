// ⭐ A family at a bank nobody wrote a parser for — END TO END. Story 7.19 (AC15). Live DB (:5433).
//
//   the spawn saga → the drive opens → members enter their payment numbers → it closes → over real HTTP the family sends a photo (refused), then
//   its LOCKED Excel file, and gives the password once → a second locked file is not asked about → the real matcher, in a process of its own,
//   confirms the payments → the settle sweep makes the drive Verified → the password is gone, and the file can no longer be opened.
//
// ⛔ No seeded drive state and no hand-inserted upload. The members' numbers go in through the domain's own write (Story 8.5's route is a
// device flow of its own). Own-committing, a fresh Pariwar per test; membership, never global counts.

import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { readStatementFile } from '@twt/bank-parsers';
import {
  CSV_HEADINGS, csvFile, csvRows, dMonY, excelRows, lockExcel, pdf, pdfFile, workbook, WRAPS_ABOVE, WRAPS_BELOW, type Payment,
} from '@twt/bank-parsers/tests/support/files.js';
import { CYCLE_WINDOW_DAYS } from '@twt/contracts';
import { alert as alertDomain, contribution, cycleCalendar, ids, pool as poolDomain, reconciliation, withPariwarScope } from '@twt/domain';
import { runCloseCycleAlertSweep } from '@twt/jobs/src/scheduler/close-cycle-alert.js';
import { runCycleOpenAlert } from '@twt/jobs/src/scheduler/cycle-open-alert.js';
import { runSettleCycleSweep } from '@twt/jobs/src/scheduler/settle-cycle.js';
import { seedPoolCohort } from '@twt/jobs/tests/pool-cohort-seed.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { InMemoryBankStatementStorage } from '@twt/platform-adapters';

import { handover, memberInject, multipart, seedMemorialWorld, type MemorialWorld } from '../memorial/_fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { staffClient } from './_staff.js';

const BANK = 'Uttar Bihar Gramin Bank';
const DAY_MS = 24 * 60 * 60 * 1000;
const jobsRoot = fileURLToPath(new URL('../../../../jobs', import.meta.url));

interface Drive extends MemorialWorld {
  readonly cycleId: string;
  readonly alertId: string;
  readonly contributors: readonly string[];
}

describe.skipIf(!hasDatabase)('a statement from any bank — END TO END (Story 7.19)', { timeout: 60_000 }, () => {
  let app: TestApp;
  let store: InMemoryBankStatementStorage['store'];
  const webauthn = new FakeWebAuthnProvider();
  /** Every log line of both processes. */
  const logs: string[] = [];
  /** Every password of this suite: searched for at the end. */
  const passwords: string[] = [];
  const newPassword = (): string => {
    const password = `RAME ${randomUUID().slice(0, 8)}`;
    passwords.push(password);
    return password;
  };

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream: new Writable({ write: (chunk, _enc, done) => (logs.push(String(chunk)), done()) }) });
    store = (app.deps.bankStatementStorage as InMemoryBankStatementStorage).store;
  });
  afterAll(async () => {
    await teardown(app);
  });

  /** A drive frozen ten days ago, spawned and opened by the shipped code, whose nominee is signed in and stepped up. */
  async function openDrive(): Promise<Drive> {
    return (await openDrives(1))[0]!;
  }

  /** `count` drives of ONE Pariwar and ONE cycle: what a single matcher run works through together. */
  async function openDrives(count: number): Promise<Drive[]> {
    const worlds: MemorialWorld[] = [];
    for (let i = 0; i < count; i += 1) {
      const w = await seedMemorialWorld(app, { poolState: 'settled', legalName: null, ...(worlds[0] ? { intoPariwar: worlds[0].pariwarId } : {}) });
      await handover(app, w);
      await app.pool.query(
        `INSERT INTO claim_nominee_bank_accounts
           (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext, account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
         VALUES ($1, $2, 1, 'enc', 'enc', 'enc', $3, NULL)`,
        [w.claimCaseId, w.pariwarId, BANK],
      );
      worlds.push(w);
    }
    const own = worlds[0]!.pariwarId;
    const cohort = await seedPoolCohort(app.pool, { scale: 2 * count, n: 1, cycleCount: 1, pariwarId: own });
    const cycle = randomUUID();
    await app.pool.query(
      `INSERT INTO cycle_freeze_commits (commit_id, pariwar_id, actor_id, actor_display, committed_claim_ids, committed_at)
       VALUES ($1, $2, $3, 'Test Trustee', $4::uuid[], $5)`,
      [cycle, own, randomUUID(), worlds.map((w) => w.claimCaseId), new Date(Date.now() - 10 * DAY_MS)],
    );
    const pariwarId = ids.pariwarId(own);
    const cycleId = ids.cycleFreezeCommitId(cycle);
    const plan = await withPariwarScope(app.pool, own, (db) => poolDomain.planCycleSpawn(db, { pariwarId, cycleId, frozenClaims: worlds.map((w) => ({ claimCaseId: w.claimCaseId })) }));
    for (const child of plan.children) {
      await withPariwarScope(app.pool, own, (_db, client) => poolDomain.spawnChildPool(client, child, poolDomain.createPoolAssignmentSeam(), cohort.memberIds, true));
    }
    await withPariwarScope(app.pool, own, (_db, client) => poolDomain.finalizeCycleIfComplete(client, { pariwarId, cycleId, poolCount: count }));
    const { alertId } = await runCycleOpenAlert({ pool: app.pool }, { requestId: 'e2e', pariwarId: own, actorId: null, traceId: 'e2e', payload: { cycleId: cycle } });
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
  const close = () => runCloseCycleAlertSweep({ pool: app.pool, now: () => new Date(Date.now() + (CYCLE_WINDOW_DAYS + 1) * DAY_MS) });
  const state = async (d: Drive): Promise<string> => {
    const { rows } = await app.pool.query<{ s: string }>(
      `SELECT a.current_state || '/' || p.current_state AS s FROM alerts a JOIN pools p ON p.cycle_id = a.cycle_id WHERE a.cycle_id = $1`, [d.cycleId],
    );
    return rows[0]!.s;
  };
  /** The payments of a statement, on the last days in India — the database's days. ⚠ A member's is dated TODAY: the drive opened today. */
  async function payments(rows: readonly (readonly [daysAgo: number, text: string, amount: number])[]): Promise<Payment[]> {
    const { rows: days } = await app.pool.query<{ d: string }>(
      `SELECT to_char((now() AT TIME ZONE 'Asia/Kolkata')::date - n, 'YYYY-MM-DD') AS d FROM generate_series(0, 9) AS n ORDER BY n`,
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
  async function family(d: Drive, bytes: Uint8Array, password?: string): Promise<Answer> {
    const { body, ct } = parts(bytes, password);
    const res = await memberInject(app, 'POST', '/api/v1/member/reconciliation/statements', { payload: body, token: d.token, headers: { 'content-type': ct } });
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

  it('⭐ a locked Excel file from any bank → the password once → confirmed → Verified → the password is gone', async () => {
    const d = await openDrive();
    await enterNumber(d, 0, '612345678901');
    await enterNumber(d, 1, '612345678902');
    await close();
    expect(await state(d)).toBe('closed/closed');

    // Signed in and stepped up, the family is told what kind of file is needed; nothing is kept of the photo.
    const before = store.size;
    expect(await family(d, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toEqual({ status: 422, said: 'reconciliation.not_a_statement_file' });

    const password = newPassword();
    const first = await payments([
      [5, 'ATM WDL PATNA', -200],
      [0, 'UPI/CR/612345678901/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog', 500],
      [0, 'UPI/CR/612345678902/SITA DEVI/PUNB/sita@okaxis/Sahyog fee', 500], // DL10: her own word does not make it a charge
    ]);
    const locked = lockExcel(excel(first), password);
    expect(await family(d, locked)).toEqual({ status: 422, said: 'reconciliation.password_needed' });
    expect(await family(d, locked, `${password}x`)).toEqual({ status: 422, said: 'reconciliation.password_wrong' });
    expect([store.size, await uploads(d), await keptPasswords(d)]).toEqual([before, [], 0]);
    expect(await family(d, locked, password)).toEqual({ status: 200, said: 'parsed' });
    expect(await keptPasswords(d)).toBe(1);

    // The next file has the same password: nobody is asked again, and it is not kept twice.
    const second = lockExcel(excel(await payments([[0, 'INTEREST CREDIT', 12.25]])), password);
    expect(await family(d, second)).toEqual({ status: 200, said: 'parsed' });
    expect(await keptPasswords(d)).toBe(1);
    expect((await uploads(d)).map((p) => [p['bankCode'], p['parsed']])).toEqual([[BANK, true], [BANK, true]]);

    expect(await match(d)).toMatchObject({ ran: true, confirmed: 2, statementsRead: 2 });
    expect(await confirmed(d)).toEqual([...d.contributors].sort());

    const { rows } = await app.pool.query<{ at: Date }>(`SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'alert.closed'`, [d.alertId]);
    const { tailDeadlineAt } = cycleCalendar.reconciliationTailDeadline(rows[0]!.at, []);
    await runSettleCycleSweep({ pool: app.pool, now: () => new Date(tailDeadlineAt.getTime() - 1) });
    expect([await state(d), await keptPasswords(d)]).toEqual(['closed/closed', 1]);
    await runSettleCycleSweep({ pool: app.pool, now: () => tailDeadlineAt });
    expect([await state(d), await keptPasswords(d)]).toEqual(['settled/settled', 0]);

    // The file is still stored, and nobody can open it.
    const stored = (store.get((await uploads(d))[0]!['objectKey'] as string) as { bytes: Uint8Array }).bytes;
    const passwordsLeft = await withPariwarScope(app.pool, d.pariwarId, (db) =>
      reconciliation.readStatementPasswords(db, app.deps.encryption, { pariwarId: ids.pariwarId(d.pariwarId), poolId: ids.poolId(d.poolId) }),
    );
    expect(passwordsLeft).toEqual([]);
    const reading = await readStatementFile({ bytes: stored, context: { bankName: BANK, addedOn: first[0]!.date, window: {} }, passwords: async () => passwordsLeft.map((k) => k.password) });
    expect(reading.outcome).toBe('locked');
    expect(await family(d, second, password)).toEqual({ status: 404, said: 'reconciliation.no_active_pool' });
  });

  it('the same payments as CSV and as PDF, text wrapped below or above: the same date, amount and number on every line', async () => {
    const list = await payments([
      [6, 'UPI/CR/612345678912/A LONG NAME THAT WRAPS/PUNB/longname@okaxis/Sahyog', 500],
      [5, 'ATM WDL PATNA', -200],
      [3, 'IMPS/P2A/612345678913/MOHAN LAL/HDFC/contribution for the family', 500],
      [1, 'UPI/DR/612345678914/KIRANA STORE/YESB/shop@ybl/milk', -120.5],
      [0, 'UPI/CR/612345678911/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog', 500],
    ]);
    // A drive for each file: within ONE drive, a line whose cells are the same in two files is saved once (Story 9.4).
    // Opened one after the other: a sign-in reads the LAST code that was sent.
    const drives: { readonly d: Drive; readonly bytes: Uint8Array }[] = [];
    for (const bytes of [csvFile(csvRows(list, dMonY)), pdfFile(list, WRAPS_BELOW), pdfFile(list, WRAPS_ABOVE)]) {
      const d = await openDrive();
      await enterNumber(d, 0, '612345678911');
      drives.push({ d, bytes });
    }
    const read = await Promise.all(
      drives.map(async ({ d, bytes }) => {
        expect(await family(d, bytes)).toEqual({ status: 200, said: 'parsed' });
        expect(await match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
        return (
          await rowsOf<{ line: string }>(
            `SELECT concat_ws('|', transaction_date, amount, transaction_id_utr, entry_type) AS line
               FROM bank_statement_entries WHERE pool_id = $1 ORDER BY transaction_date`, d.poolId,
          )
        ).map((r) => r.line);
      }),
    );
    expect(read[0]).toHaveLength(list.length);
    expect(read[1]).toEqual(read[0]);
    expect(read[2]).toEqual(read[0]);
  });

  it('a photo, a scan and a Word file: refused for the family and for staff; nothing stored, no event', async () => {
    const d = await openDrive();
    const client = await staffClient(app, webauthn, { pariwarId: d.pariwarId, role: 'helpline_operator', actionContext: 'claim_file' });
    const before = store.size;
    const word = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(40), Buffer.from('word/document.xml')]);
    for (const bytes of [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pdf([[]]), word]) {
      expect(await family(d, bytes)).toEqual({ status: 422, said: 'reconciliation.not_a_statement_file' });
      const { body, ct } = parts(bytes);
      const res = await client.inject({
        method: 'POST', url: `/api/v1/p/${d.pariwarId}/reconciliation/statements?claim_case_id=${d.claimCaseId}`, payload: body, headers: { 'content-type': ct },
      });
      expect(answerOf(res.statusCode, res.json())).toEqual({ status: 422, said: 'reconciliation.not_a_statement_file' });
    }
    expect([store.size, await uploads(d)]).toEqual([before, []]);
  });

  it('another drive’s kept password is never tried: not by the upload, not by the matcher', async () => {
    // ⛔ The SAME Pariwar and the SAME cycle: across Pariwars RLS would hide the other's row, and across cycles no run ever holds both.
    const [a, b] = (await openDrives(2)) as [Drive, Drive];
    const password = newPassword();
    const locked = lockExcel(excel(await payments([[0, 'INTEREST CREDIT', 12.25]])), password);
    expect(await family(a, locked, password)).toEqual({ status: 200, said: 'parsed' });
    expect(await family(b, locked)).toEqual({ status: 422, said: 'reconciliation.password_needed' });
    expect(await family(b, locked, password)).toEqual({ status: 200, said: 'parsed' });
    // B's own is lost; A's opens the same file, and is ⛔ B's to use.
    await app.pool.query('DELETE FROM statement_file_passwords WHERE pool_id = $1', [b.poolId]);
    expect(await match(b)).toMatchObject({ statementsRead: 1 });
    expect(await keptPasswords(a)).toBe(1);
    expect(await eventsOf(a.poolId, 'reconciliation.statement-read-failed')).toHaveLength(0);
    expect(await eventsOf(b.poolId, 'reconciliation.statement-read-failed')).toHaveLength(1);
  });

  it('a drive that settles while a locked file is on its way: 404, no file, no password left', async () => {
    const d = await openDrive();
    await close();
    const password = newPassword();
    const locked = lockExcel(excel(await payments([[3, 'INTEREST CREDIT', 12.25]])), password);
    const before = store.size;
    const holder = await app.pool.connect();
    try {
      // What a settle run does: the cycle's payment lock, then the drive's state.
      await holder.query('BEGIN');
      await reconciliation.lockPaymentDecisions(holder, alertDomain.deriveAlertId(d.cycleId));
      await holder.query("SET LOCAL app.pool_state_writer = 'on'");
      await holder.query("UPDATE pools SET current_state = 'settled' WHERE pool_id = $1", [d.poolId]);
      const { rows: me } = await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
      const sending = family(d, locked, password);
      for (const deadline = Date.now() + 10_000; ; ) {
        if ((await rowsOf('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', me[0]!.pid)).length > 0) break;
        if (Date.now() > deadline) throw new Error('the upload never waited');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await holder.query('COMMIT');
      expect(await sending).toEqual({ status: 404, said: 'reconciliation.no_active_pool' });
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect([store.size, await uploads(d), await keptPasswords(d)]).toEqual([before, [], 0]);
  });

  it('⛔ last: no password of this run is in a log line, an audit row, an event, or any other row of the database', async () => {
    expect(passwords).toHaveLength(3);
    const said = logs.join('\n');
    expect(said).toContain('/member/reconciliation/statements'); // the log WAS captured
    const audits = JSON.stringify(app.auditSink.events);
    expect(audits).toContain('statement_uploaded');
    for (const password of passwords) {
      for (const form of [password, encodeURIComponent(password), password.replace(' ', '+'), Buffer.from(password).toString('base64')]) {
        expect(said.includes(form)).toBe(false);
        expect(audits.includes(form)).toBe(false);
      }
    }
    const tables = await rowsOf<{ t: string }>(`SELECT format('%I.%I', schemaname, tablename) AS t FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')`);
    const hits: string[] = [];
    for (const { t } of tables) {
      const found = await rowsOf(`SELECT 1 FROM ${t} AS x WHERE EXISTS (SELECT 1 FROM unnest($1::text[]) AS p WHERE position(p IN x::text) > 0) LIMIT 1`, passwords);
      if (found.length > 0) hits.push(t);
    }
    expect(tables.length).toBeGreaterThan(50);
    expect(hits).toEqual([]);
  });
});
