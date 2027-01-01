// Bank-statement upload CORE — live-DB integration (Story 9.3, Tasks 2/3/4; AC1–AC4).
//
// Exercises the shared upload core (`uploadBankStatement`) directly over a real scope tx + the in-memory
// BankStatementStorage / no-op FileScanner fakes — the scan→read→refuse or store→emit pipeline (Story 7.19, AC8), the
// reconciliation.* event shapes (statement-uploaded provenance/heartbeat + the manual_transcription_requested fallback task), the
// refusals that leave nothing behind, the passwords of locked files, the quarantine reject, and the AR-45 storage-outage → dignified 503. Driving the core directly (not the full
// HTTP auth stack) keeps the test focused on the transport logic; the routes themselves are driven in the
// Story 7.12 block at the end. Rolls back each tx (no persistence — assertions read within the tx).

import { randomUUID } from 'node:crypto';

import type { BankStatementStorage, FileScanner } from '@twt/contracts';
import { alert as alertDomain, ids, reconciliation } from '@twt/domain';
import { loadEvents } from '@twt/events';
import { createRejectingFileScanner } from '@twt/platform-adapters';
import { CSV_HEADINGS, csvFile, csvRows, excelRows, lockExcel, pdf, pdfPages, workbook, WRAPS_BELOW } from '@twt/bank-parsers/tests/support/files.js';
import * as bankParsers from '@twt/bank-parsers';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { authEventToAuditInput } from '../../../src/audit/audit-log-sink.js';
import type { AppDeps } from '../../../src/context.js';
import {
  createReconciliationHandlers,
  type InScope,
  type UploadTarget,
} from '../../../src/modules/reconciliation/handlers.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { handover, memberInject, memberToken, multipart, seedMemorialWorld } from '../memorial/_fixture.js';
import { expectScannedBeforeStored, saidByHandler, withScan } from '../_safety-scan.js';
import { buildTestDeps, createTestApp, hasDatabase, teardown, type TestApp, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { staffClient } from './_staff.js';

const PARIWAR = '11111111-1111-1111-1111-111111111111';

/** A statement with one UPI credit. */
const SBI_CSV = [
  'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance',
  '03/10/2026,03/10/2026,UPI/CR/800000000030/PAYER/fmt@oksbi/Contribution,800000000030,,Rs. 2000.50,99999.00',
].join('\n');

/** A minimal fake multipart FastifyRequest carrying `bytes` at `mimetype`. */
function fakeRequest(bytes: Uint8Array, mimetype: string, actorId: string, password?: string) {
  return {
    parts: async function* () {
      if (password !== undefined) yield { type: 'field', fieldname: 'password', value: password };
      yield { type: 'file', fieldname: 'file', mimetype, filename: 'Ramesh Kumar passbook.jpg', toBuffer: async () => Buffer.from(bytes), file: { truncated: false } };
    },
    requestContext: { actorId, pariwarId: PARIWAR, traceId: randomUUID() },
    log: { warn: () => undefined, error: () => undefined, info: () => undefined },
  } as unknown as import('fastify').FastifyRequest;
}

function makeTarget(poolId: string, actorId: string): UploadTarget {
  return {
    pariwarId: ids.pariwarId(PARIWAR),
    poolId: ids.poolId(poolId),
    claimCaseId: ids.claimId(randomUUID()),
    cycleId: randomUUID(),
    bankName: 'Example Gramin Bank',
    actorId,
    role: 'nominee',
  };
}

/** The core asks for its own short transactions; here they are all this one, which the test rolls back. */
const on =
  (scopeTx: Awaited<ReturnType<typeof openScopeTx>>): InScope =>
  (work) =>
    work(scopeTx);

describe.skipIf(!hasDatabase)('bank-statement upload core (PARIWAR scope)', { timeout: 20000 }, () => {
  let t: TestDeps;

  afterEach(async () => {
    await t?.pool.end().catch(() => undefined);
  });

  async function run(
    deps: AppDeps,
    req: import('fastify').FastifyRequest,
    target: UploadTarget,
  ): Promise<{ res: Awaited<ReturnType<ReturnType<typeof createReconciliationHandlers>['uploadBankStatement']>>; eventTypes: string[]; payloads: Record<string, unknown>[] }> {
    const h = createReconciliationHandlers(deps);
    const scopeTx = await openScopeTx(deps, PARIWAR);
    try {
      const res = await h.uploadBankStatement(req, target, on(scopeTx));
      const events = await loadEvents(scopeTx.tx, target.poolId);
      return {
        res,
        eventTypes: events.map((e) => e.eventType),
        payloads: events.map((e) => e.payload as Record<string, unknown>),
      };
    } finally {
      await closeScopeTx(scopeTx, false); // rollback — no persistence
    }
  }

  // Code review round 2 (`-652`, second dated line): settling waits for every readable statement, so an upload and a settle run take turns.
  it('a statement is filed only when no settle run or payment decision holds the cycle: it WAITS for one that does', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const actorId = randomUUID();
    const target = makeTarget(randomUUID(), actorId);
    const holder = await t.pool.connect();
    const scopeTx = await openScopeTx(t.deps, PARIWAR);
    try {
      await holder.query('BEGIN');
      await reconciliation.lockPaymentDecisions(holder, alertDomain.deriveAlertId(target.cycleId));
      const { rows: me } = await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
      const h = createReconciliationHandlers(t.deps);
      const uploading = h.uploadBankStatement(fakeRequest(Buffer.from(SBI_CSV), 'text/csv', actorId), target, on(scopeTx));
      const deadline = Date.now() + 8_000;
      for (;;) {
        const { rows } = await holder.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [me[0]!.pid]);
        if (rows.length > 0) break;
        if (Date.now() > deadline) throw new Error('the upload never waited');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await holder.query('COMMIT');
      expect((await uploading).outcome).toBe('parsed');
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
      await closeScopeTx(scopeTx, false);
    }
  });

  it('AC1: a statement that proves its reading → {outcome:parsed} + summary + statement-uploaded event + stored blob', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const poolId = randomUUID();
    const actorId = randomUUID();
    const { res, eventTypes, payloads } = await run(
      t.deps,
      fakeRequest(Buffer.from(SBI_CSV, 'utf8'), 'text/csv', actorId),
      makeTarget(poolId, actorId),
    );

    expect(res.outcome).toBe('parsed');
    if (res.outcome === 'parsed') {
      expect(res.summary.bank_code).toBe('Example Gramin Bank');
      expect(res.summary.rows_parsed).toBeGreaterThanOrEqual(1);
      expect(res.summary.parser_version).toBe('table@2');
    }
    // The metadata/heartbeat event landed (parsed:true), NOT a fallback task.
    expect(eventTypes).toContain('reconciliation.statement-uploaded');
    expect(eventTypes).not.toContain('reconciliation.manual_transcription_requested');
    const uploaded = payloads.find((p) => p['parsed'] === true);
    expect(uploaded).toBeTruthy();
    expect(uploaded!['objectKey']).toMatch(new RegExp(`^pariwar/${PARIWAR}/pool/${poolId}/`));
    // The raw bytes were stored under that key.
    expect(t.bankStatementStorage.store.get(uploaded!['objectKey'] as string)).toBeTruthy();
  });

  it('Story 7.19 (AC8) — a file that opens and does not prove its reading → stored, parsed:false, and one task for staff on the SAME blob', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const rows = csvRows();
    rows[3]![5] = '1.00'; // a balance that does not follow
    for (const [bytes, why] of [[csvFile(rows), 'balance'], [Buffer.from('a letter, not a table'), 'no_headings'], [csvFile([]), 'no_lines']] as const) {
      const target = makeTarget(randomUUID(), randomUUID());
      const { res, eventTypes, payloads } = await run(t.deps, fakeRequest(bytes, 'text/csv', target.actorId), target);
      expect(res).toMatchObject({ outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: 48 } });
      expect(eventTypes).toEqual(['reconciliation.statement-uploaded', 'reconciliation.manual_transcription_requested']);
      expect(payloads[0]).toMatchObject({ parsed: false, bankCode: 'Example Gramin Bank' });
      expect(payloads[1]).toMatchObject({ reason: 'parse_failed', objectKey: payloads[0]!['objectKey'], bankCode: 'Example Gramin Bank' });
      const line = t.auditSink.events.find((e) => e.type === 'member_reconciliation.statement_uploaded' && e.actorId === target.actorId)!;
      expect(line.context).toMatchObject({ not_proved: why });
      expect(authEventToAuditInput(line).resourceLocator).toBe(`statement-pool:${target.poolId}:not_proved:${why}`); // the ROW says it: the context is only hashed
    }
  });

  it('Story 7.19 (AC1, AC2, AC8) — a photo, a scan, nonsense text and a Word file are REFUSED: nothing stored, no event, one audit line without the file’s name', async () => {
    const nonsense = pdfPages([{ date: '2026-10-03', text: 'x', amount: 1 }], WRAPS_BELOW).map((page) =>
      page.map((w) => ({ ...w, text: w.text.replace(/[\x21-\x7e]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 128)) })),
    );
    const word = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(40), Buffer.from('word/document.xml')]);
    const files: [Uint8Array, string, string][] = [
      [Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]), 'text/csv', 'picture'], // ⛔ the type the phone claims
      [pdf([[]]), 'application/pdf', 'no_text'],
      [pdf(nonsense), 'application/pdf', 'no_text'],
      [word, 'application/vnd.ms-excel', 'other'],
    ];
    for (const role of ['nominee', 'staff'] as const) {
      for (const [bytes, mimetype, why] of files) {
        t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
        const target = { ...makeTarget(randomUUID(), randomUUID()), role };
        const h = createReconciliationHandlers(t.deps);
        const scopeTx = await openScopeTx(t.deps, PARIWAR);
        try {
          await expect(h.uploadBankStatement(fakeRequest(bytes, mimetype, target.actorId), target, on(scopeTx))).rejects.toMatchObject({
            statusCode: 422,
            code: 'reconciliation.not_a_statement_file',
          });
          expect(await loadEvents(scopeTx.tx, target.poolId)).toEqual([]);
        } finally {
          await closeScopeTx(scopeTx, false);
        }
        expect(t.bankStatementStorage.store.size).toBe(0);
        expect(t.auditSink.events).toHaveLength(1);
        expect(t.auditSink.events[0]).toMatchObject({
          type: `${role === 'staff' ? 'staff' : 'member'}_reconciliation.upload_rejected`,
          context: { reason: `not_a_statement_file:${why}` },
        });
        expect(authEventToAuditInput(t.auditSink.events[0]!).resourceLocator).toBe(`statement-pool:${target.poolId}:not_a_statement_file:${why}`);
        expect(JSON.stringify(t.auditSink.events)).not.toContain('Ramesh');
        await t.pool.end();
      }
    }
  });

  it('the stored file is served as what it IS, not as what the phone called it', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const types: string[] = [];
    const put = t.deps.bankStatementStorage.put.bind(t.deps.bankStatementStorage);
    t.deps.bankStatementStorage.put = async (key, bytes, opts) => (types.push(opts.contentType), put(key, bytes, opts));
    for (const bytes of [csvFile(csvRows()), workbook({ S: [CSV_HEADINGS, ...excelRows()] })]) {
      const target = makeTarget(randomUUID(), randomUUID());
      await run(t.deps, fakeRequest(bytes, 'text/html', target.actorId), target);
    }
    expect(types).toEqual(['text/plain', 'application/octet-stream']);
  });

  describe('Story 7.19 (AC9) — a locked file and its password', () => {
    const locked = (password: string) => lockExcel(workbook({ S: [CSV_HEADINGS, ...excelRows()] }), password);
    /** One drive's scope, kept open so that several uploads see each other; rolled back. */
    async function drive(fn: (up: (bytes: Uint8Array, opts?: { password?: string; role?: 'nominee' | 'staff'; poolId?: string }) => Promise<string>, tx: Awaited<ReturnType<typeof openScopeTx>>, poolId: string) => Promise<void>): Promise<void> {
      t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
      const h = createReconciliationHandlers(t.deps);
      const scopeTx = await openScopeTx(t.deps, PARIWAR);
      const base = makeTarget(randomUUID(), randomUUID());
      try {
        await fn(
          async (bytes, { password, role = 'nominee', poolId } = {}) => {
            const target = { ...base, role, ...(poolId ? { poolId: ids.poolId(poolId) } : {}) };
            try {
              return (await h.uploadBankStatement(fakeRequest(bytes, 'application/octet-stream', base.actorId, password), target, on(scopeTx))).outcome;
            } catch (err) {
              return `${(err as { statusCode?: number }).statusCode} ${(err as { code?: string }).code}`;
            }
          },
          scopeTx,
          base.poolId,
        );
      } finally {
        await closeScopeTx(scopeTx, false);
      }
    }
    const kept = async (scopeTx: Awaited<ReturnType<typeof openScopeTx>>, poolId: string) =>
      (await scopeTx.client.query<{ c: string; used: Date }>('SELECT password_ciphertext AS c, last_used_at AS used FROM statement_file_passwords WHERE pool_id = $1', [poolId])).rows;

    it('asked for once: needed, wrong, right — and the next file of the drive opens without it, for staff too', async () => {
      await drive(async (up, tx, poolId) => {
        expect(await up(locked('RAME1987'))).toBe('422 reconciliation.password_needed');
        expect(await up(locked('RAME1987'), { password: 'rame1987' })).toBe('422 reconciliation.password_wrong');
        expect([t.bankStatementStorage.store.size, (await loadEvents(tx.tx, poolId)).length, (await kept(tx, poolId)).length]).toEqual([0, 0, 0]);

        expect(await up(locked('RAME1987'), { password: 'RAME1987' })).toBe('parsed');
        const [row, ...more] = await kept(tx, poolId);
        expect(more).toEqual([]);
        expect(row!.c).not.toContain('RAME1987');

        await tx.client.query("UPDATE statement_file_passwords SET last_used_at = now() - interval '9 days' WHERE pool_id = $1", [poolId]);
        expect(await up(locked('RAME1987'))).toBe('parsed');
        const again = await kept(tx, poolId);
        expect(again).toHaveLength(1);
        expect(Date.now() - again[0]!.used.getTime()).toBeLessThan(9 * 86_400_000);
        expect(await up(locked('RAME1987'), { role: 'staff' })).toBe('parsed');
        expect(await kept(tx, poolId)).toHaveLength(1); // ⛔ kept a second time
      });
    });

    it('a second password is kept beside the first; one typed for a file that needs none is not', async () => {
      await drive(async (up, tx, poolId) => {
        expect(await up(csvFile(csvRows()), { password: 'not needed' })).toBe('parsed');
        expect(await kept(tx, poolId)).toEqual([]);
        expect(await up(locked('one'), { password: 'one' })).toBe('parsed');
        expect(await up(locked('two'))).toBe('422 reconciliation.password_needed');
        expect(await up(locked('two'), { password: 'two' })).toBe('parsed');
        expect(await kept(tx, poolId)).toHaveLength(2);
        expect([await up(locked('one')), await up(locked('two'))]).toEqual(['parsed', 'parsed']);
      });
    });

    /** A well-formed envelope whose ciphertext was altered: it cannot be decrypted, though the key service answers. */
    const damage = async (tx: Awaited<ReturnType<typeof openScopeTx>>, poolId: string) => {
      const [row] = await kept(tx, poolId);
      const envelope = JSON.parse(Buffer.from(row!.c.slice('enc:v1:'.length), 'base64').toString()) as { ciphertext: string };
      const bytes = Buffer.from(envelope.ciphertext, 'base64');
      bytes[0] = bytes[0]! ^ 1;
      return `enc:v1:${Buffer.from(JSON.stringify({ ...envelope, ciphertext: bytes.toString('base64') })).toString('base64')}`;
    };

    it('a damaged password row does not close every locked file of its drive, beside a good one or alone', async () => {
      await drive(async (up, tx, poolId) => {
        expect(await up(locked('one'), { password: 'one' })).toBe('parsed');
        const bad = await damage(tx, poolId);
        await tx.client.query('INSERT INTO statement_file_passwords (pariwar_id, pool_id, password_ciphertext) VALUES ($1, $2, $3)', [PARIWAR, poolId, bad]);
        await tx.client.query("INSERT INTO statement_file_passwords (pariwar_id, pool_id, password_ciphertext) VALUES ($1, $2, 'enc:v1:damaged')", [PARIWAR, poolId]);
        // … and one whose wrapped KEY the key service rejects.
        const envelope = JSON.parse(Buffer.from(bad.slice('enc:v1:'.length), 'base64').toString()) as { encryptedDek: string };
        const badKey = `enc:v1:${Buffer.from(JSON.stringify({ ...envelope, encryptedDek: Buffer.from('short').toString('base64') })).toString('base64')}`;
        await tx.client.query('INSERT INTO statement_file_passwords (pariwar_id, pool_id, password_ciphertext) VALUES ($1, $2, $3)', [PARIWAR, poolId, badKey]);
        expect(await up(locked('two'))).toBe('422 reconciliation.password_needed'); // ⛔ not “try again later”
        expect(await up(locked('one'))).toBe('parsed');
        expect(await up(locked('two'), { password: 'two' })).toBe('parsed');
        // Only damaged rows left: the family is asked again, and what it types opens the file and is kept.
        await tx.client.query('DELETE FROM statement_file_passwords WHERE pool_id = $1 AND password_ciphertext <> $2', [poolId, bad]);
        expect(await up(locked('one'))).toBe('422 reconciliation.password_needed');
        expect(await up(locked('one'), { password: 'one' })).toBe('parsed');
      });
    });

    it('the key service gives one of two passwords: a file the other does not open was ⛔ not tried — 503, not “wrong password”', async () => {
      await drive(async (up) => {
        expect(await up(locked('one'), { password: 'one' })).toBe('parsed');
        expect(await up(locked('two'), { password: 'two' })).toBe('parsed');
        const real = t.deps.encryption.kms.decryptDek.bind(t.deps.encryption.kms);
        let asked = 0;
        const kms = vi.spyOn(t.deps.encryption.kms, 'decryptDek').mockImplementation((...args) => ((asked += 1) === 1 ? Promise.reject(new Error('throttled')) : real(...args)));
        try {
          // The first one asked for is not given, the same row both times (which of the two it is, the ids decide).
          const answers: string[] = [];
          for (const password of ['one', 'two']) {
            asked = 0;
            answers.push(await up(locked(password)));
          }
          expect(answers.sort()).toEqual(['503 reconciliation.storage_unavailable', 'parsed']);
        } finally {
          kms.mockRestore();
        }
      });
    });

    it('⛔ another drive’s password is never tried', async () => {
      await drive(async (up) => {
        expect(await up(locked('one'), { password: 'one' })).toBe('parsed');
        expect(await up(locked('one'), { poolId: randomUUID() })).toBe('422 reconciliation.password_needed');
      });
    });

    it('staff: no password to give, and a file no kept password opens is locked', async () => {
      await drive(async (up) => {
        expect(await up(locked('one'), { role: 'staff' })).toBe('422 reconciliation.file_locked');
        expect(await up(locked('one'), { role: 'staff', password: 'one' })).toBe('400 reconciliation.password_not_accepted');
        expect(await up(csvFile(csvRows()), { role: 'staff', password: '' })).toBe('400 reconciliation.password_not_accepted'); // an empty field is a field
        expect(t.bankStatementStorage.store.size).toBe(0);
      });
    });

    it('a locked file that opens and does not prove its reading keeps its password; one longer than 128 characters is no password', async () => {
      await drive(async (up, tx, poolId) => {
        const rows = excelRows();
        rows[3]![5] = 1;
        expect(await up(lockExcel(workbook({ S: [CSV_HEADINGS, ...rows] }), 'one'), { password: 'one' })).toBe('fallback');
        expect(await kept(tx, poolId)).toHaveLength(1);
        expect(await up(locked('two'), { password: 'x'.repeat(129) })).toBe('400 reconciliation.password_malformed');
      });
    });

    it('⛔ a limit before a password opened the file: 503, nothing stored, and no password is called wrong — for staff neither', async () => {
      await drive(async (up, tx, poolId) => {
        const reader = vi.spyOn(bankParsers, 'readStatementFile').mockResolvedValue({ outcome: 'not_opened' });
        try {
          for (const opts of [{ password: 'RAME1987' }, { role: 'staff' as const }]) expect(await up(locked('RAME1987'), opts)).toBe('503 reconciliation.storage_unavailable');
        } finally {
          reader.mockRestore();
        }
        expect([t.bankStatementStorage.store.size, (await loadEvents(tx.tx, poolId)).length, (await kept(tx, poolId)).length]).toEqual([0, 0, 0]);
        expect(t.auditSink.events.map((e) => authEventToAuditInput(e).resourceLocator)).toEqual(Array.from({ length: 2 }, () => `statement-pool:${poolId}:statement-reader`));
      });
    });

    it('the key service is down: 503, nothing stored, and the password is in no log and no audit line', async () => {
      await drive(async (up) => {
        vi.spyOn(t.deps.encryption.kms, 'encryptDek').mockRejectedValue(new Error('RAME1987'));
        expect(await up(locked('RAME1987'), { password: 'RAME1987' })).toBe('503 reconciliation.storage_unavailable');
        expect(t.bankStatementStorage.store.size).toBe(0);
        expect(JSON.stringify(t.auditSink.events)).not.toContain('RAME1987');
      });
    });
  });

  it('a filing whose COMMIT fails keeps the stored file: nobody knows whether it landed', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const h = createReconciliationHandlers(t.deps);
    const target = makeTarget(randomUUID(), randomUUID());
    const scopeTx = await openScopeTx(t.deps, PARIWAR);
    let calls = 0;
    const commitFails: InScope = async (work) => {
      const result = await work(scopeTx);
      if ((calls += 1) === 2) throw new Error('the connection dropped at COMMIT'); // the first is the reading's, the second the filing's
      return result;
    };
    try {
      await expect(h.uploadBankStatement(fakeRequest(Buffer.from(SBI_CSV), 'text/csv', target.actorId), target, commitFails)).rejects.toThrow('COMMIT');
      expect(t.bankStatementStorage.store.size).toBe(1);
    } finally {
      await closeScopeTx(scopeTx, false);
    }
  });

  it('⭐ Story 7.23 — the safety scan stands between a statement and the store', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const [poolId, actorId] = [randomUUID(), randomUUID()];
    const h = createReconciliationHandlers(t.deps);
    const scopeTx = await openScopeTx(t.deps, PARIWAR);
    const upload = (bytes: Buffer) => saidByHandler(h.uploadBankStatement(fakeRequest(bytes, 'text/csv', actorId), makeTarget(poolId, actorId), on(scopeTx)));
    try {
      // ⛔ Before the reader opens it: this photo is no statement, and the scan is what refuses it. And ⛔ before today's own refusals.
      const refuse = vi.fn(async () => ({ outcome: 'refused', reason: 'harmful', signature: 'S' }) as const);
      expect(await withScan(t.deps, refuse, () => upload(Buffer.from([0xff, 0xd8, 0xff, 0xe0])))).toMatchObject({ code: 'reconciliation.file_quarantined' });
      expect(await withScan(t.deps, refuse, () => upload(Buffer.alloc(0)))).toMatchObject({ code: 'reconciliation.empty' });
      expect(refuse).toHaveBeenCalledTimes(1);
      const at = `statement-pool:${poolId}`;
      await expectScannedBeforeStored({
        deps: t.deps,
        auditSink: t.auditSink,
        store: t.bankStatementStorage,
        send: () => upload(Buffer.from(SBI_CSV)),
        traces: async () => (await loadEvents(scopeTx.tx, poolId)).length,
        refused: { status: 400, code: 'reconciliation.file_quarantined' },
        unavailable: { code: 'reconciliation.storage_unavailable', message: 'We could not process your statement just now — please try again in a little while' },
        at: { refused: ['member_reconciliation.upload_rejected', `${at}:quarantined`], unavailable: ['member_reconciliation.storage_unavailable', `${at}:scanner`] },
        clean: 200,
      });
    } finally {
      await closeScopeTx(scopeTx, false);
    }
  });

  it('AC4: a virus-flagged file is QUARANTINED — rejected before store/parse, no events, nothing stored', async () => {
    const scanner: FileScanner = createRejectingFileScanner({ reason: 'harmful' });
    t = buildTestDeps({ fileScanner: scanner, env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const poolId = randomUUID();
    const actorId = randomUUID();
    const h = createReconciliationHandlers(t.deps);
    const scopeTx = await openScopeTx(t.deps, PARIWAR);
    try {
      await expect(
        h.uploadBankStatement(fakeRequest(Buffer.from(SBI_CSV), 'text/csv', actorId), makeTarget(poolId, actorId), on(scopeTx)),
      ).rejects.toMatchObject({ code: 'reconciliation.file_quarantined' });
      const events = await loadEvents(scopeTx.tx, poolId);
      expect(events).toHaveLength(0);
      expect(t.bankStatementStorage.store.size).toBe(0);
    } finally {
      await closeScopeTx(scopeTx, false);
    }
  });

  it('AC4: a storage outage degrades to a dignified 503 (never a 500), audit-logged', async () => {
    const flaky: BankStatementStorage = {
      async put() {
        throw new Error('gcs unavailable');
      },
      async getBytes() {
        throw new Error('n/a');
      },
      async signedReadUrl() {
        return 'n/a';
      },
    };
    t = buildTestDeps({ bankStatementStorage: flaky as never, env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const poolId = randomUUID();
    const actorId = randomUUID();
    const h = createReconciliationHandlers(t.deps);
    const scopeTx = await openScopeTx(t.deps, PARIWAR);
    try {
      await expect(
        h.uploadBankStatement(fakeRequest(Buffer.from(SBI_CSV), 'text/csv', actorId), makeTarget(poolId, actorId), on(scopeTx)),
      ).rejects.toMatchObject({ statusCode: 503, code: 'reconciliation.storage_unavailable' });
    } finally {
      await closeScopeTx(scopeTx, false);
    }
    expect(t.auditSink.events.some((e) => e.type === 'member_reconciliation.storage_unavailable')).toBe(true);
  });

  it('AC1: an empty upload is a dignified 400, never stored', async () => {
    t = buildTestDeps({ env: { DATABASE_URL: process.env['DATABASE_URL'] } });
    const poolId = randomUUID();
    const actorId = randomUUID();
    const h = createReconciliationHandlers(t.deps);
    const scopeTx = await openScopeTx(t.deps, PARIWAR);
    try {
      await expect(
        h.uploadBankStatement(fakeRequest(Buffer.alloc(0), 'text/csv', actorId), makeTarget(poolId, actorId), on(scopeTx)),
      ).rejects.toMatchObject({ code: 'reconciliation.empty' });
      expect(t.bankStatementStorage.store.size).toBe(0);
    } finally {
      await closeScopeTx(scopeTx, false);
    }
  });
});

// ── Story 7.12 (AC4; AC9's HTTP half) — both upload routes, over real HTTP, by pool state ─────────
//
// Real server, real member / admin sessions, real step-up for staff. ⛔ The family has NO code in this block (Story 7.25): an upload that asked for one
// again would turn it red. A drive that has CLOSED still takes the family's statement and staff's;
// a `settled` one answers 404 as before, and so does a `spawned` one.

/** The routes run on their own committing transactions, so every world is its own Pariwar. */
describe.skipIf(!hasDatabase)('Story 7.12 — statement upload over HTTP, by pool state', { timeout: 60_000 }, () => {
  let app: TestApp;
  const webauthn = new FakeWebAuthnProvider();

  beforeAll(async () => {
    app = await createTestApp({ webauthn });
  });
  afterAll(async () => {
    await teardown(app);
  });

  const file = () =>
    multipart([{ kind: 'file', name: 'file', filename: 's.csv', contentType: 'text/csv', bytes: Buffer.from(SBI_CSV, 'utf8') }]);

  const uploads = async (poolId: string): Promise<string[]> => {
    const { rows } = await app.pool.query<{ role: string }>(
      `SELECT payload ->> 'uploadedByRole' AS role FROM events_log
        WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version`,
      [poolId],
    );
    return rows.map((r) => r.role);
  };

  it('a drive that settles while the upload is on its way takes nothing: 404, no event, no stored file left behind', async () => {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
    const { rows: pool } = await app.pool.query<{ cycle_id: string }>('SELECT cycle_id FROM pools WHERE pool_id = $1', [w.poolId]);
    const client = await staffClient(app, webauthn, { pariwarId: w.pariwarId, role: 'helpline_operator', actionContext: 'claim_file' });
    const stored = app.deps.bankStatementStorage as unknown as { store: Map<string, unknown> };
    const before = stored.store.size;
    const holder = await app.pool.connect();
    try {
      // What a settle run does: the cycle's payment lock, then the pool's state.
      await holder.query('BEGIN');
      await reconciliation.lockPaymentDecisions(holder, alertDomain.deriveAlertId(pool[0]!.cycle_id));
      await holder.query("SET LOCAL app.pool_state_writer = 'on'");
      await holder.query("UPDATE pools SET current_state = 'settled' WHERE pool_id = $1", [w.poolId]);
      const { rows: me } = await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
      const staff = file();
      const uploading = client.inject({
        method: 'POST',
        url: `/api/v1/p/${w.pariwarId}/reconciliation/statements?claim_case_id=${w.claimCaseId}`,
        payload: staff.body,
        headers: { 'content-type': staff.ct },
      });
      const deadline = Date.now() + 10_000;
      for (;;) {
        const { rows } = await app.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [me[0]!.pid]);
        if (rows.length > 0) break;
        if (Date.now() > deadline) throw new Error('the upload never waited');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await holder.query('COMMIT');
      const res = await uploading;
      expect(res.statusCode, res.body).toBe(404);
      expect(res.body).toContain('reconciliation.no_live_pool');
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect(await uploads(w.poolId)).toEqual([]);
    expect(stored.store.size).toBe(before);
  });

  for (const [poolState, status] of [['live', 200], ['closed', 200], ['settled', 404], ['spawned', 404]] as const) {
    it(`a \`${poolState}\` pool: the family's upload and staff's both answer ${String(status)}`, async () => {
      const w = await seedMemorialWorld(app, { poolState, legalName: null });
      const family = file();
      const asFamily = await memberInject(app, 'POST', '/api/v1/member/reconciliation/statements', {
        payload: family.body, token: w.token, headers: { 'content-type': family.ct },
      });
      expect(asFamily.status, asFamily.raw).toBe(status);

      const staff = file();
      const asStaff = await (await staffClient(app, webauthn, { pariwarId: w.pariwarId, role: 'helpline_operator', actionContext: 'claim_file' })).inject({
        method: 'POST',
        url: `/api/v1/p/${w.pariwarId}/reconciliation/statements?claim_case_id=${w.claimCaseId}`,
        payload: staff.body,
        headers: { 'content-type': staff.ct },
      });
      expect(asStaff.statusCode, asStaff.body).toBe(status);

      expect(await uploads(w.poolId)).toEqual(status === 200 ? ['nominee', 'staff'] : []);
      if (status === 404) {
        expect((asFamily.body as { error: { code: string } }).error.code).toBe('reconciliation.no_active_pool');
        expect(asStaff.json<{ error: { code: string } }>().error.code).toBe('reconciliation.no_live_pool');
      }
    });
  }

  describe('Story 7.25 (AC4) — a family sends its statement without the nominee’s code (`2026-12-31-763`)', () => {
    const send = async (token?: string) => {
      const body = file();
      return memberInject(app, 'POST', '/api/v1/member/reconciliation/statements', { payload: body.body, ...(token === undefined ? {} : { token }), headers: { 'content-type': body.ct } });
    };
    const codeOf = (res: { body: Record<string, unknown> }): unknown => (res.body as { error?: { code: string } }).error?.code;

    it('taken with no code, and with one that has lapsed; ⛔ the claim’s own routes still ask for a fresh one', async () => {
      const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
      const elevations = async (): Promise<number> =>
        (await app.pool.query('SELECT 1 FROM member_step_up_elevations WHERE member_id = $1 AND elevated_until > now()', [w.memberId])).rows.length;
      const claimRoutes = async (): Promise<unknown[]> => {
        const paper = file();
        const bank = (accountNumber: string) => ({ accountHolderName: 'Asha Devi', accountNumber, ifsc: 'SBIN0000001' });
        const answers = [
          await memberInject(app, 'POST', '/api/v1/member/claims/intake', { payload: { relationship: 'spouse' }, token: w.token }),
          await memberInject(app, 'POST', `/api/v1/member/claims/${w.claimCaseId}/documents?documentType=death_certificate`, { payload: paper.body, token: w.token, headers: { 'content-type': paper.ct } }),
          await memberInject(app, 'POST', `/api/v1/member/claims/${w.claimCaseId}/nominee-bank`, { payload: { accounts: [bank('30918273645501'), bank('30918273645502')] }, token: w.token }),
        ];
        return answers.map((res) => [res.status, codeOf(res)]);
      };
      const refused = [403, 'auth.step_up_required'];

      expect(await elevations()).toBe(0);
      expect((await send(w.token)).status).toBe(200);
      expect(await claimRoutes()).toEqual([refused, refused, refused]);

      await handover(app, w);
      expect(await elevations()).toBe(1); // a real code was typed …
      await app.pool.query(`UPDATE member_step_up_elevations SET elevated_until = now() - interval '1 minute' WHERE member_id = $1`, [w.memberId]);
      expect(await elevations()).toBe(0); // … and has lapsed
      expect((await send(w.token)).status).toBe(200);
      expect(await claimRoutes()).toEqual([refused, refused, refused]);
      expect(await uploads(w.poolId)).toEqual(['nominee', 'nominee']);
    });

    it('nobody signed in: 401; a member who has no such drive: 404; ⛔ neither leaves anything behind', async () => {
      const w = await seedMemorialWorld(app, { poolState: 'live', legalName: null });
      const stored = app.deps.bankStatementStorage as unknown as { store: Map<string, unknown> };
      const before = stored.store.size;
      expect((await send()).status).toBe(401);
      const other = await send(memberToken(app, randomUUID(), w.pariwarId)); // the same Pariwar: nothing but the drive’s own family separates them
      expect([other.status, codeOf(other)]).toEqual([404, 'reconciliation.no_active_pool']);
      // ⛔ The drive's own member id under ANOTHER Pariwar's session is refused.
      const elsewhere = await seedMemorialWorld(app, { poolState: 'live', legalName: null });
      expect(elsewhere.pariwarId).not.toBe(w.pariwarId);
      const across = await send(memberToken(app, w.memberId, elsewhere.pariwarId));
      expect([across.status, codeOf(across)]).toEqual([404, 'reconciliation.no_active_pool']);
      expect(await uploads(w.poolId)).toEqual([]);
      expect(stored.store.size).toBe(before);
    });

    it('10 a minute from one member: the 11th is a 429 before the file is read; ⛔ another family, and requests without a session, do not count', async () => {
      const w = await seedMemorialWorld(app, { poolState: 'live', legalName: null });
      const neighbour = await seedMemorialWorld(app, { poolState: 'live', legalName: null, intoPariwar: w.pariwarId });
      for (let i = 0; i < 12; i += 1) expect((await send()).status).toBe(401);
      const reader = vi.spyOn(bankParsers, 'readStatementFile');
      try {
        const answers: number[] = [];
        for (let i = 0; i < 11; i += 1) answers.push((await send(w.token)).status);
        expect(answers).toEqual([...Array.from({ length: 10 }, () => 200), 429]);
        expect(reader).toHaveBeenCalledTimes(10);
        expect((await send(neighbour.token)).status).toBe(200);
      } finally {
        reader.mockRestore();
      }
      expect(await uploads(w.poolId)).toHaveLength(10);
    });
  });

  it('Story 7.19 (AC7) — the bank: asked only when the claim’s accounts are at two banks, and then one of theirs', async () => {
    const w = await seedMemorialWorld(app, { poolState: 'live', legalName: null });
    const account = (rank: number, bank: string) =>
      app.pool.query(
        `INSERT INTO claim_nominee_bank_accounts
           (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext, account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
         VALUES ($1, $2, $3, 'enc', 'enc', 'enc', $4, NULL)`,
        [w.claimCaseId, w.pariwarId, rank, bank],
      );
    const send = async (query = '') => {
      const body = file();
      const res = await memberInject(app, 'POST', `/api/v1/member/reconciliation/statements${query}`, { payload: body.body, token: w.token, headers: { 'content-type': body.ct } });
      const { rows } = await app.pool.query<{ bank: string }>(
        `SELECT payload ->> 'bankCode' AS bank FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`,
        [w.poolId],
      );
      return res.status === 200 ? rows[0]!.bank : `${res.status} ${(res.body as { error: { code: string } }).error.code}`;
    };
    // The console shows itself only for a drive that has opened.
    await app.pool.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, 'pool.opened_for_contributions', '{}'::jsonb, coalesce(max(event_version), 0) + 1, NULL, $2 FROM events_log WHERE stream_id = $1`,
      [w.poolId, w.pariwarId],
    );
    const banks = async (): Promise<unknown> => (await memberInject(app, 'GET', '/api/v1/member/nominee-console?with=banks', { token: w.token })).body;

    expect(await send()).toBe('unknown'); // no account recorded: the file is taken all the same
    await account(1, ' Uttar Bihar  Gramin Bank');
    expect(await banks()).toMatchObject({ banks: ['Uttar Bihar Gramin Bank'] });
    expect(await send()).toBe('Uttar Bihar Gramin Bank');
    expect(await send('?bank_name=HDFC%20Bank')).toBe('400 reconciliation.bank_not_on_claim');

    await account(2, 'HDFC Bank');
    expect(await banks()).toMatchObject({ banks: ['Uttar Bihar Gramin Bank', 'HDFC Bank'] });
    expect(await send()).toBe('400 reconciliation.bank_required');
    expect(await send('?bank_name=hdfc%20%20bank')).toBe('HDFC Bank');
    expect(await send('?bank_name=SBI')).toBe('400 reconciliation.bank_not_on_claim');

    const old = await memberInject(app, 'GET', '/api/v1/member/nominee-console', { token: w.token });
    expect(old.body).toMatchObject({ isNominee: true });
    expect(old.body).not.toHaveProperty('banks'); // that app refuses an answer with a field it does not know
    // An app from before 7.19 always sends one of the five codes, and does not know what else the console says.
    expect(await send('?bank_code=sbi')).toBe('400 reconciliation.bank_required');
    await app.pool.query(`UPDATE claim_nominee_bank_accounts SET bank_name = 'State Bank of India' WHERE claim_case_id = $1 AND account_rank = 2`, [w.claimCaseId]);
    expect(await send('?bank_code=sbi')).toBe('State Bank of India');
    // The stored event has the name; that app reads an answer only with a code in it.
    const oldBody = file();
    const answered = await memberInject(app, 'POST', '/api/v1/member/reconciliation/statements?bank_code=sbi', { payload: oldBody.body, token: w.token, headers: { 'content-type': oldBody.ct } });
    expect((answered.body as { summary: { bank_code: string } }).summary.bank_code).toBe('sbi');
    expect(await send('?bank_code=axis')).toMatch(/^400 /);
  });

  it('⛔ no database connection is held while the file is read: the family’s upload, and staff’s (`2026-12-27-686`)', async () => {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
    const client = await staffClient(app, webauthn, { pariwarId: w.pariwarId, role: 'helpline_operator', actionContext: 'claim_file' });
    const read = bankParsers.readStatementFile;
    const held: number[] = [];
    const reader = vi.spyOn(bankParsers, 'readStatementFile').mockImplementation(async (input) => {
      held.push(app.deps.pool.totalCount - app.deps.pool.idleCount);
      return read(input);
    });
    try {
      const family = file();
      expect((await memberInject(app, 'POST', '/api/v1/member/reconciliation/statements', { payload: family.body, token: w.token, headers: { 'content-type': family.ct } })).status).toBe(200);
      const staff = file();
      const res = await client.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/reconciliation/statements?claim_case_id=${w.claimCaseId}`, payload: staff.body, headers: { 'content-type': staff.ct } });
      expect(res.statusCode, res.body).toBe(200);
    } finally {
      reader.mockRestore();
    }
    expect(held).toEqual([0, 0]);
    expect(await uploads(w.poolId)).toEqual(['nominee', 'staff']);
  });

  it('Story 7.19 (AC9) — over real HTTP the password is a form field before the file, and ⛔ in no address', async () => {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
    const bytes = Buffer.from(lockExcel(workbook({ S: [CSV_HEADINGS, ...excelRows()] }), 'RAME 1987'));
    const send = async (password?: string, query = '') => {
      const body = multipart([
        ...(password === undefined ? [] : [{ kind: 'field' as const, name: 'password', value: password }]),
        { kind: 'file', name: 'file', filename: 's.xlsx', contentType: 'application/octet-stream', bytes },
      ]);
      const res = await memberInject(app, 'POST', `/api/v1/member/reconciliation/statements${query}`, { payload: body.body, token: w.token, headers: { 'content-type': body.ct } });
      return res.status === 200 ? (res.body as { outcome: string }).outcome : `${res.status} ${(res.body as { error: { code: string } }).error.code}`;
    };
    expect(await send()).toBe('422 reconciliation.password_needed');
    expect(await send('RAME1987')).toBe('422 reconciliation.password_wrong');
    expect(await send('RAME 1987')).toBe('parsed');
    expect(await send()).toBe('parsed');
    expect(await send(undefined, '?password=x')).toMatch(/^400 /);

    // Staff: refused behind the file too, where the family's would not count.
    const staff = await staffClient(app, webauthn, { pariwarId: w.pariwarId, role: 'helpline_operator', actionContext: 'claim_file' });
    const field = (value: string) => ({ kind: 'field' as const, name: 'password', value });
    const it = { kind: 'file' as const, name: 'file', filename: 's.csv', contentType: 'text/csv', bytes: Buffer.from(SBI_CSV) };
    for (const order of [[field('x'), it], [it, field('x')], [it, field('')]]) {
      const body = multipart(order);
      const res = await staff.inject({
        method: 'POST', url: `/api/v1/p/${w.pariwarId}/reconciliation/statements?claim_case_id=${w.claimCaseId}`, payload: body.body, headers: { 'content-type': body.ct },
      });
      expect([res.statusCode, res.json<{ error: { code: string } }>().error.code]).toEqual([400, 'reconciliation.password_not_accepted']);
    }
    expect(await uploads(w.poolId)).toEqual(['nominee', 'nominee']);
  });

  describe('Story 7.19 (AC9, code review) — a password, and what happens to it while the file is read', () => {
    const PASSWORD = 'RAME 1987';
    const bytes = Buffer.from(lockExcel(workbook({ S: [CSV_HEADINGS, ...excelRows()] }), PASSWORD));
    async function family() {
      const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
      const send = async (password?: string): Promise<number> => {
        const body = multipart([
          ...(password === undefined ? [] : [{ kind: 'field' as const, name: 'password', value: password }]),
          { kind: 'file', name: 'file', filename: 's.xlsx', contentType: 'application/octet-stream', bytes },
        ]);
        return (await memberInject(app, 'POST', '/api/v1/member/reconciliation/statements', { payload: body.body, token: w.token, headers: { 'content-type': body.ct } })).status;
      };
      const kept = async () => (await app.pool.query<{ id: string; used: Date }>('SELECT password_id AS id, last_used_at AS used FROM statement_file_passwords WHERE pool_id = $1', [w.poolId])).rows;
      return { w, send, kept };
    }

    it('two files at once, both with the same new password: it is kept once', async () => {
      const { send, kept } = await family();
      expect(await Promise.all([send(PASSWORD), send(PASSWORD)])).toEqual([200, 200]);
      expect(await kept()).toHaveLength(1);
    });

    it('the daily job deletes it between the opening and the filing: it is kept again, or the matcher could never open the file', async () => {
      const { w, send, kept } = await family();
      expect(await send(PASSWORD)).toBe(200);
      const [before] = await kept();
      const { rows: drive } = await app.pool.query<{ cycle_id: string }>('SELECT cycle_id FROM pools WHERE pool_id = $1', [w.poolId]);
      const holder = await app.pool.connect();
      try {
        await holder.query('BEGIN');
        await reconciliation.lockPaymentDecisions(holder, alertDomain.deriveAlertId(drive[0]!.cycle_id));
        const { rows: me } = await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
        const sending = send(); // opened with the kept password, then it waits to be filed
        for (const deadline = Date.now() + 10_000; ; ) {
          if ((await app.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [me[0]!.pid])).rows.length > 0) break;
          if (Date.now() > deadline) throw new Error('the upload never waited');
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        await app.pool.query('DELETE FROM statement_file_passwords WHERE password_id = $1', [before!.id]);
        await holder.query('COMMIT');
        expect(await sending).toBe(200);
      } finally {
        await holder.query('ROLLBACK').catch(() => undefined);
        holder.release();
      }
      const after = await kept();
      expect(after).toHaveLength(1);
      expect(after[0]!.id).not.toBe(before!.id);
      expect(await send()).toBe(200); // it opens the next file
    });
  });
});
