// Story 7.17 (AC1 to AC5, AC9, AC12) — a statement the system could not read, over real HTTP and a real database: opening it, adding a list, the system's
// check, the second person, closing the request. The journeys to "Verified": `statement-lists-end-to-end.spec.ts`. Two at once: the domain's own spec.

import { randomUUID } from 'node:crypto';

import { CSV_HEADINGS, csvFile, csvRows, excelRows, lockExcel, pdf, pdfFile, pdfPages, workbook, WRAPS_BELOW, type Payment, type PdfShape } from '@twt/bank-parsers/tests/support/files.js';
import type { ListCheck } from '@twt/bank-parsers';
import { OpenStatementResponse, SendStatementListResponse, StatementDrivesResponse, TranscriptionResponse } from '@twt/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { BANK, LAST_DAY_IS_TODAY, createJourney, logCollector, type Drive, type Journey } from './_journey.js';
import { listOf, officeWorker, said, type OfficeWorker } from './_office.js';

/** `check`: what the check of a list answers instead of its own work (Story 7.27). */
const seam = vi.hoisted(() => ({ check: null as ListCheck | null, auditFails: false, busyReader: false, markFails: false, order: [] as string[], onRead: (): void => undefined }));
vi.mock('@twt/bank-parsers', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/bank-parsers')>();
  const orBusy = <A extends unknown[], R>(work: (...args: A) => Promise<R>) => (...args: A): Promise<R> => {
    seam.order.push('read');
    seam.onRead();
    return seam.busyReader ? Promise.reject(new actual.StatementReaderBusyError()) : work(...args);
  };
  return { ...actual, statementPasswordFor: orBusy(actual.statementPasswordFor), checkListAgainstFile: orBusy((...args: Parameters<typeof actual.checkListAgainstFile>) => (seam.check === null ? actual.checkListAgainstFile(...args) : Promise.resolve(seam.check))) };
});
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    reconciliation: {
      ...actual.reconciliation,
      markStatementPasswordUsed: (...args: Parameters<typeof actual.reconciliation.markStatementPasswordUsed>) =>
        seam.markFails ? Promise.reject(new Error('the database blinked')) : actual.reconciliation.markStatementPasswordUsed(...args),
    },
    audit: {
      ...actual.audit,
      writeAuditEntry: (...args: Parameters<typeof actual.audit.writeAuditEntry>) => {
        if ((args[1] as { action: string }).action === 'admin_reconciliation.statement_file_opened') {
          seam.order.push('audit');
          if (seam.auditFails) return Promise.reject(new Error('the audit table is not to be had'));
        }
        return actual.audit.writeAuditEntry(...args);
      },
    },
  };
});

type Line = ReturnType<typeof listOf>[number];
/** The payment numbers stand below their lines, and no reference column says whose they are: staff's. */
const BELOW: PdfShape = { ...WRAPS_BELOW, refColumn: false };

describe.skipIf(!hasDatabase)('Story 7.17 — a statement the system could not read', { timeout: 60_000 }, () => {
  let app: TestApp;
  let j: Journey;
  const webauthn = new FakeWebAuthnProvider();
  const { logs, logStream } = logCollector();
  const matcherTold: unknown[] = [];
  let d: Drive;
  let today: string;
  let list: Payment[];
  let helpline: OfficeWorker;
  let officer: OfficeWorker;
  let both: OfficeWorker;
  /**
   * ⭐ Five families, who take turns: one may send ten files a minute (Story 7.25), and the tests of this file send about thirty in a few seconds. Each has a
   * Pariwar and an office of its own; `d`, `helpline`, `officer` and `both` are those of the test's turn. ⛔ Do not raise the number on the route instead.
   */
  const FAMILIES = 5;
  const families: { readonly d: Drive; readonly helpline: OfficeWorker; readonly officer: OfficeWorker; readonly both: OfficeWorker }[] = [];
  let turn = 0;
  beforeEach(() => {
    ({ d, helpline, officer, both } = families[turn % FAMILIES]!);
    turn += 1;
  });

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream });
    j = createJourney(app, logs);
    Object.assign(app.deps, { reconciliationMatchQueue: { enqueueMatch: async (input: unknown) => void matcherTold.push(input), close: async () => undefined } });
    list = await j.payments([
      [4, 'ATM WDL PATNA MAIN BRANCH', -200],
      [0, 'UPI/CR/712345678901/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog', 500],
      [0, 'UPI/DR/712345678909/KIRANA STORE/YESB/shop@ybl/milk', -120.5],
      [0, 'UPI/CR/712345678902/SITA DEVI/PUNB/sita@okaxis/Sahyog', 500],
    ]);
    today = list[1]!.date;
    for (let i = 0; i < FAMILIES; i += 1) {
      const drive = await j.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY });
      await j.enterNumber(drive, 0, '712345678901');
      await j.enterNumber(drive, 1, '712345678902');
      families.push({
        d: drive,
        helpline: await officeWorker(app, webauthn, drive.pariwarId, 'helpline_operator', 'Asha Helpline'),
        officer: await officeWorker(app, webauthn, drive.pariwarId, 'finance_officer', 'Bina Officer'),
        both: await officeWorker(app, webauthn, drive.pariwarId, 'super_admin', 'Chitra Admin'),
      });
    }
  }, 120_000);
  afterAll(async () => {
    await teardown(app);
  });

  /** The family sends a file that the system cannot prove; its statement's id. */
  async function unread(bytes: Uint8Array = pdfFile(list, BELOW), password?: string): Promise<string> {
    expect(await j.family(d, bytes, password)).toEqual({ status: 200, said: 'fallback' });
    const { rows } = await app.pool.query<{ id: string }>(
      `SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`, [d.poolId],
    );
    return rows[0]!.id;
  }
  const damaged = (): Uint8Array => {
    const rows = csvRows(list);
    rows[2]![5] = '1.00';
    return csvFile(rows);
  };
  const right = () => listOf(list, today);
  const saved = async (id: string) => (await j.rowsOf('SELECT 1 FROM bank_statement_entries WHERE statement_event_id = $1', id)).length;
  const versions = async (id: string) => (await j.rowsOf<{ s: string }>('SELECT state AS s FROM statement_transcriptions WHERE statement_event_id = $1 ORDER BY version_no', id)).map((r) => r.s);
  /** What a person can read later in the audit table about this statement. */
  const recorded = async (id: string) =>
    (await j.rowsOf<{ l: string }>(`SELECT action || ' ' || resource_locator AS l FROM audit_log_entries WHERE resource_locator LIKE $1 ORDER BY seq`, `statement:${id}:%`)).map((r) => r.l.replace('admin_reconciliation.', '').replace(`statement:${id}:`, ''));
  const audits = (id: string) => app.auditSink.events.filter((e) => e.resourceLocator?.startsWith(`statement:${id}:`)).map((e) => `${e.type.replace('admin_reconciliation.', '')} ${e.resourceLocator!.split(':')[2]!}`);
  const statementOf = async (who: OfficeWorker, id: string) => StatementDrivesResponse.parse((await who.drives()).json()).drives.find((x) => x.pool_id === d.poolId)!.statements.find((s) => s.statement_event_id === id)!;

  // ── AC2 ─────────────────────────────────────────────────────────────────────

  it('⭐ AC2 — opened: a download under our own name for five minutes, one audit line that a person can read, written BEFORE the link; no connection held', async () => {
    const id = await unread();
    seam.order.length = 0;
    const held: number[] = [];
    const storage = app.deps.bankStatementStorage;
    const realGet = storage.getBytes.bind(storage);
    const spyGet = vi.spyOn(storage, 'getBytes').mockImplementation(async (key) => {
      held.push(app.deps.pool.totalCount - app.deps.pool.idleCount);
      spyGet.mockRestore();
      return realGet(key);
    });
    const link = vi.spyOn(storage, 'signedReadUrl').mockImplementation(async (key, ttl, as) => {
      seam.order.push('link');
      return `memory://${ttl}/${as!.responseType}/${as!.attachmentName}/${String(key.length > 0)}`;
    });
    seam.onRead = () => void held.push(app.deps.pool.totalCount - app.deps.pool.idleCount);
    const res = await helpline.open(id.toUpperCase());
    link.mockRestore();
    expect(res.statusCode, res.body).toBe(200);
    const body = OpenStatementResponse.parse(res.json());
    expect(body.file_name).toMatch(/^statement-P-[A-Za-z0-9-]+\.pdf$/);
    expect(body).toMatchObject({ url: `memory://300/application/octet-stream/${body.file_name}/true`, locked: false, password: null, days: { from: today, to: today } });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(seam.order).toEqual(['read', 'audit', 'link']);
    seam.onRead = () => undefined;
    expect(held).toEqual([0, 0]); // while it is fetched, and while it is read
    expect(await recorded(id)).toEqual(['statement_file_opened password_not_shown']);
    expect(res.body).not.toContain('pariwar/'); // ⛔ the stored file's key
    const { rows } = await app.pool.query<{ by: string }>(`SELECT actor_id AS by FROM audit_log_entries WHERE resource_locator = $1`, [`statement:${id}:password_not_shown`]);
    expect(rows[0]!.by).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('⭐ AC2 — a locked file: only the ONE kept password that opens it, and the line says that it was shown', async () => {
    const lock = (password: string) => pdf(pdfPages(list, BELOW), { lock: { user: password, owner: 'o' } });
    const [first, other] = [await unread(lock('FIRST 1'), 'FIRST 1'), await unread(lock('OTHER 2'), 'OTHER 2')];
    const res = await officer.open(first); // the checking key opens it too
    expect(res.json()).toMatchObject({ locked: true, password: 'FIRST 1' });
    expect(res.body).not.toContain('OTHER 2');
    expect((await helpline.open(other)).json()).toMatchObject({ locked: true, password: 'OTHER 2' });
    expect(await recorded(first)).toEqual(['statement_file_opened password_shown']);
    // Its password is gone (180 days without use): the file downloads all the same.
    await app.pool.query(`DELETE FROM statement_file_passwords WHERE pool_id = $1`, [d.poolId]);
    expect((await helpline.open(first)).json()).toMatchObject({ locked: true, password: null });
    expect(await recorded(first)).toEqual(['statement_file_opened password_shown', 'statement_file_opened password_not_shown']);
  });

  it('AC2 — no audit line, no link; no free thread; a file that cannot be had is never called missing; then nothing says "opened"', async () => {
    const id = await unread();
    const link = vi.spyOn(app.deps.bankStatementStorage, 'signedReadUrl');
    seam.auditFails = true;
    expect(said(await helpline.open(id))).toBe('503 list_audit_unavailable');
    seam.auditFails = false;
    seam.busyReader = true;
    const busy = await helpline.open(id);
    seam.busyReader = false;
    expect([said(busy), busy.json<{ error: { message: string } }>().error.message]).toEqual(['503 list_reader_busy', 'The system is busy. Try again in a minute.']);
    const gone = vi.spyOn(app.deps.bankStatementStorage, 'getBytes').mockRejectedValue(new Error(`no object at key 'pariwar/secret'`));
    const res = await helpline.open(id);
    gone.mockRestore();
    expect(said(res)).toBe('503 list_file_unavailable');
    expect(res.body).not.toContain('secret');
    expect(link).not.toHaveBeenCalled();
    link.mockRestore();
    expect(await recorded(id)).toEqual([]);
    expect(audits(id)).toEqual(['statement_file_open_rejected reader_busy', 'statement_file_open_rejected file_unavailable']);
  });

  it('AC2 — a password that opened a file, at opening or with a list, is marked used; a failed mark throws nothing away (7.17)', async () => {
    const id = await unread(pdf(pdfPages(list, BELOW), { lock: { user: 'USED 7', owner: 'o' } }), 'USED 7');
    const age = () => app.pool.query(`UPDATE statement_file_passwords SET last_used_at = now() - interval '9 days' WHERE pool_id = $1`, [d.poolId]);
    const recent = async () => (await j.rowsOf<{ n: string }>(`SELECT count(*) AS n FROM statement_file_passwords WHERE pool_id = $1 AND last_used_at > now() - interval '1 day'`, d.poolId))[0]!.n;
    await age();
    expect((await helpline.open(id)).json()).toMatchObject({ password: 'USED 7', password_unavailable: false });
    expect(await recent()).toBe('1');
    await age();
    seam.markFails = true;
    const sent = await helpline.send(id, { lines: right() });
    seam.markFails = false;
    expect(said(sent)).toBe('200 accepted');
    const second = await unread(pdf(pdfPages(list, BELOW), { lock: { user: 'USED 7', owner: 'o' } }), 'USED 7');
    await age();
    expect(said(await helpline.send(second, { lines: right() }))).toBe('200 accepted');
    expect(await recent()).toBe('1');
  });

  it('⛔ -695 — the key service gives one password and not the file’s: "not to be had just now", recorded so, and a list is not judged', async () => {
    const own = await j.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY });
    const locked = async (password: string): Promise<string> => {
      expect(await j.family(own, pdf(pdfPages(list, BELOW), { lock: { user: password, owner: 'o' } }), password)).toEqual({ status: 200, said: 'fallback' });
      return (await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`, own.poolId))[0]!.id;
    };
    const first = await locked('ONE OF 2');
    await locked('TWO OF 2');
    const who = await officeWorker(app, webauthn, own.pariwarId, 'helpline_operator', 'Asha');
    const real = app.deps.encryption.kms.decryptDek.bind(app.deps.encryption.kms);
    /** The kept passwords are asked newest first: the second one is the first file's. */
    const oneDown = () => vi.spyOn(app.deps.encryption.kms, 'decryptDek').mockImplementationOnce(real).mockRejectedValue(new Error('the key service is down'));
    let down = oneDown();
    const opened = (await who.open(first)).json();
    down.mockRestore();
    expect(opened).toMatchObject({ locked: true, password: null, password_unavailable: true });
    expect(await recorded(first)).toEqual(['statement_file_opened password_unavailable']); // readable later, not only hashed
    down = oneDown();
    expect(said(await who.send(first, { lines: right() }))).toBe('503 list_check_unavailable');
    down.mockRestore();
    expect(await versions(first)).toEqual([]);
    expect((await who.open(first)).json()).toMatchObject({ password: 'ONE OF 2', password_unavailable: false });
  });

  it('⛔ AC2 — files that are not to be had stop opening files, never the families’ uploads', async () => {
    const own = await createTestApp({ webauthn }); // a server of its own: its breaker stays open for half a minute
    try {
      const journey = createJourney(own, []);
      const drive = await journey.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY });
      expect(await journey.family(drive, pdfFile(list, BELOW))).toEqual({ status: 200, said: 'fallback' });
      const { rows } = await own.pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded'`, [drive.poolId]);
      const who = await officeWorker(own, webauthn, drive.pariwarId, 'helpline_operator', 'Asha');
      const gone = vi.spyOn(own.deps.bankStatementStorage, 'getBytes').mockRejectedValue(new Error('gone'));
      for (let i = 0; i < 5; i += 1) await who.open(rows[0]!.id);
      expect(gone.mock.calls.length).toBe(10); // twice each
      expect(said(await who.open(rows[0]!.id))).toBe('503 list_file_unavailable');
      expect(gone.mock.calls.length).toBe(10); // its breaker is open …
      expect(await journey.family(drive, pdfFile(list, BELOW))).toEqual({ status: 200, said: 'fallback' }); // … and the upload's is not
      // … nor is another Pariwar's staff: the breaker is each Pariwar's own.
      gone.mockRestore();
      const other = await journey.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY });
      expect(await journey.family(other, pdfFile(list, BELOW))).toEqual({ status: 200, said: 'fallback' });
      const theirs = await own.pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded'`, [other.poolId]);
      expect((await (await officeWorker(own, webauthn, other.pariwarId, 'helpline_operator', 'Bina')).open(theirs.rows[0]!.id)).statusCode).toBe(200);
    } finally {
      await teardown(own);
    }
  });

  it.each([
    ['helpline_operator', { open: 200, send: 200, accept: 403, close: 403 }, { can_add_list: true, can_check: false }],
    ['finance_officer', { open: 200, send: 403, accept: 404, close: 201 }, { can_add_list: false, can_check: true }],
    ['pariwar_admin', { open: 200, send: 403, accept: 404, close: 201 }, { can_add_list: false, can_check: true }],
    ['district_admin', { open: 403, send: 403, accept: 403, close: 403 }, null],
  ])('PQ1 A — %s', async (role, expected, can) => {
    const id = await unread(damaged());
    const who = await officeWorker(app, webauthn, d.pariwarId, role, 'Somebody');
    const got = {
      open: (await who.open(id)).statusCode,
      send: (await who.send(id, { lines: right(), covers: { from: today, to: today } })).statusCode,
      accept: (await who.accept(id, randomUUID())).statusCode,
      close: 0,
    };
    const other = await unread(damaged());
    got.close = (await who.closeRequest(other, { reason_code: 'cannot_be_read' })).statusCode;
    expect(got).toEqual(expected);
    const drives = await who.drives();
    if (can === null) expect(drives.statusCode).toBe(403);
    else expect(drives.json()).toMatchObject(can);
    if (role === 'helpline_operator') await officer.sendBack(id, (await officer.list(id)).json<{ transcription_id: string }>().transcription_id);
  });
  it('⛔ each of the five acts asks for a fresh code of ITS kind; accepting, sending back and closing need a name too', async () => {
    const id = await unread();
    const who = await officeWorker(app, webauthn, d.pariwarId, 'super_admin', 'Esha Admin'); // both keys: only the code can refuse
    const at = (path: string) => `/api/v1/p/${d.pariwarId}/admin/reconciliation/statements/${id}/${path}`;
    const version = randomUUID();
    const bodies: [string, string, Record<string, unknown>][] = [
      ['statement_hand_reading', 'open', {}],
      ['statement_file_open', 'transcriptions', { transcription_id: version, lines: right(), covers: null, no_deposits: false, second_person: false }],
      ['statement_file_open', `transcriptions/${version}/accept`, {}],
      ['statement_file_open', `transcriptions/${version}/send-back`, { reason: 'line_wrong' }],
      ['statement_file_open', 'close-request', { reason_code: 'cannot_be_read' }],
    ];
    for (const [otherCode, path, payload] of bodies) {
      await who.confirm(otherCode);
      expect([path, said(await who.client.inject({ method: 'POST', url: at(path), payload }))]).toEqual([path, expect.stringMatching(/^403 .*step_up_required/)]);
    }
    expect(await versions(id)).toEqual([]);

    const nameless = await officeWorker(app, webauthn, d.pariwarId, 'finance_officer', undefined);
    const waiting = randomUUID();
    expect(said(await helpline.send(id, { transcription_id: waiting, lines: right(), covers: { from: '2026-01-01', to: today } }))).toBe('200 waiting');
    for (const res of [await nameless.accept(id, waiting), await nameless.sendBack(id, waiting)]) expect(said(res)).toBe('409 admin.display_name_missing');
    expect(await versions(id)).toEqual(['submitted']);
    // ⚠ On a file with NOTHING waiting: a waiting list would refuse the close by itself, name or no name.
    const free = await unread();
    expect(said(await nameless.closeRequest(free, { reason_code: 'cannot_be_read' }))).toBe('409 admin.display_name_missing');
    expect(await j.eventsOf(d.poolId, 'reconciliation.transcription-closed')).not.toContainEqual(expect.objectContaining({ statementEventId: free }));
  });

  it('without a name, unknown or another Pariwar’s: refused, and nothing written', async () => {
    const id = await unread();
    const before = await j.rowsOf('SELECT 1 FROM statement_transcriptions WHERE pool_id = $1', d.poolId);
    const nameless = await officeWorker(app, webauthn, d.pariwarId, 'helpline_operator', undefined);
    expect((await nameless.send(id, { lines: right() })).statusCode).toBe(409);
    for (const act of [() => helpline.open(randomUUID()), () => helpline.send(randomUUID(), { lines: right() }), () => helpline.list(randomUUID()), () => officer.closeRequest(randomUUID(), { reason_code: 'cannot_be_read' })]) {
      expect(said(await act())).toBe('404 statement_not_found');
    }
    const elsewhere = await j.openDrive();
    const stranger = await officeWorker(app, webauthn, elsewhere.pariwarId, 'helpline_operator', 'Stranger');
    for (const act of [() => stranger.open(id), () => stranger.send(id, { lines: right() }), () => stranger.list(id)]) expect(said(await act())).toBe('404 statement_not_found');
    expect(await j.rowsOf('SELECT 1 FROM statement_transcriptions WHERE pool_id = $1', d.poolId)).toHaveLength(before.length);
  });

  // ── AC3, AC4 ────────────────────────────────────────────────────────────────

  it('AC3 — refused before the bank’s file is asked, each with its own code; the server keeps its own rules', async () => {
    const id = await unread();
    const yesterday = list[0]!.date;
    const get = vi.spyOn(app.deps.bankStatementStorage, 'getBytes');
    const line = right()[0]!;
    const day = { from: today, to: today };
    const cases: [string, Parameters<OfficeWorker['send']>[1]][] = [
      ['422 list_empty', { lines: [], no_deposits: false }],
      ['422 list_not_empty', { lines: right(), no_deposits: true }],
      ['422 list_date_outside', { lines: [{ ...line, date: yesterday }] }],
      ['422 list_number_unusable', { lines: [{ ...line, payment_number: '71234567890' }] }],
      ['422 list_number_unusable', { lines: [{ ...line, payment_number: '0000000000000000' }] }],
      ['422 list_days_reversed', { lines: right(), covers: { from: today, to: yesterday } }],
      ['422 list_days_after_file', { lines: right(), covers: { from: today, to: '2099-01-01' } }],
      ['400', { lines: [{ ...line, amount_paise: 0 }] }],
      ['400', { lines: [{ ...line, amount_paise: 2_147_483_648 }] }],
      ['400', { lines: Array.from({ length: 5_001 }, () => line) }],
    ];
    for (const [answer, body] of cases) expect([answer, said(await helpline.send(id, body))]).toEqual([answer, expect.stringContaining(answer)]);
    expect((await helpline.send(id, { lines: right(), covers: day, surprise: 1 } as never)).statusCode).toBe(400);
    // Story 7.24 — a person may type a NEFT number in small letters: the first line passes, so it is the SECOND that is named.
    const typed = await helpline.send(id, { lines: [{ ...line, payment_number: ' sbin526010123456 ' }, { ...line, payment_number: '71234567890' }] });
    expect(typed.json<{ error: { message: string } }>().error.message).toContain('Line 2:');
    expect(get).not.toHaveBeenCalled();
    get.mockRestore();
    expect(await versions(id)).toEqual([]);
    expect(JSON.stringify(audits(id))).not.toMatch(/\d{11}/);
  });

  it('AC3 — a line, or the last day, later than the day the file was added; days that do not hold the lines', async () => {
    const open = await j.openDrive({ frozenAgoMs: 10 * 86_400_000 }); // its last day to pay is still to come
    expect(await j.family(open, pdfFile(list, BELOW))).toEqual({ status: 200, said: 'fallback' });
    const [row] = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded'`, open.poolId);
    const who = await officeWorker(app, webauthn, open.pariwarId, 'helpline_operator', 'Asha');
    const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);
    const line = right()[0]!;
    expect(said(await who.send(row!.id, { lines: [{ ...line, date: tomorrow }] }))).toBe('422 list_date_after_file');
    expect(said(await who.send(row!.id, { lines: right(), covers: { from: today, to: tomorrow } }))).toBe('422 list_days_after_file');
    expect(said(await who.send(row!.id, { lines: right(), covers: { from: list[0]!.date, to: list[0]!.date } }))).toBe('422 list_days_too_short');
    expect(await versions(row!.id)).toEqual([]);
  });

  it('⛔ AC2, AC4 — the key service is down: the file still downloads, with no password; a list is not judged by a file nobody could open, and nothing is saved', async () => {
    const id = await unread(pdf(pdfPages(list, BELOW), { lock: { user: 'KEYS 4', owner: 'o' } }), 'KEYS 4');
    const down = vi.spyOn(app.deps.encryption.kms, 'decryptDek').mockRejectedValue(new Error('the key service is down'));
    expect((await helpline.open(id)).json()).toMatchObject({ locked: true, password: null });
    expect(said(await helpline.send(id, { lines: right() }))).toBe('503 list_check_unavailable');
    down.mockRestore();
    expect(await versions(id)).toEqual([]);
    expect(said(await helpline.send(id, { lines: right() }))).toBe('200 accepted');
  });

  it('⭐ AC4 — one list each, and nothing saved: left out, added, one paisa, one digit, a neighbour’s number; the right list goes through', async () => {
    const id = await unread();
    const [a, b] = right() as [ReturnType<typeof right>[number], ReturnType<typeof right>[number]];
    const answer = async (lines: ReturnType<typeof right>) => {
      const res = await helpline.send(id, { lines });
      expect(res.statusCode, res.body).toBe(200);
      return { raw: res.body, body: SendStatementListResponse.parse(res.json()) };
    };
    expect((await answer([a])).body).toEqual({ outcome: 'disagrees', missing: [{ date: today, amount_paise: 50_000 }], added: [] });
    expect((await answer([a, b, { ...a, payment_number: null }])).body).toEqual({ outcome: 'disagrees', missing: [], added: [2] });
    expect((await answer([a, { ...b, amount_paise: 50_001 }])).body).toEqual({ outcome: 'disagrees', missing: [{ date: today, amount_paise: 50_000 }], added: [1] });
    expect((await answer([a, { ...b, payment_number: '712345678903' }])).body).toEqual({
      outcome: 'doubts', doubts: [{ code: 'number_not_beside', line: 1, date: today }, { code: 'number_left_out', line: null, date: today }], // a member entered the right one
    });
    // The withdrawal's number stands between the two deposits: the member's own is missing, and the answer says neither that nor the number.
    const taken = await answer([a, { ...b, payment_number: '712345678909' }]);
    expect(taken.body).toEqual({ outcome: 'doubts', doubts: [{ code: 'number_left_out', line: null, date: today }] });
    expect(taken.raw).not.toMatch(/7123456789/);
    expect([await versions(id), await saved(id)]).toEqual([[], 0]);

    const swapped = await answer([{ ...a, payment_number: `0000${b.payment_number!}` }, { ...b, payment_number: a.payment_number }]); // padded, and the two swapped
    expect(swapped.body).toMatchObject({ outcome: 'accepted', line_count: 2 });
    expect((await j.rowsOf<{ u: string }>('SELECT transaction_id_utr AS u FROM bank_statement_entries WHERE statement_event_id = $1 ORDER BY 1', id)).map((r) => r.u)).toEqual(['712345678901', '712345678902']);
    expect(matcherTold.at(-1)).toMatchObject({ cycleId: d.cycleId, pariwarId: d.pariwarId }); // the matcher is told
    expect(audits(id)).toEqual(['statement_list_sent disagrees', 'statement_list_sent disagrees', 'statement_list_sent disagrees', 'statement_list_sent doubts', 'statement_list_sent doubts', 'statement_list_sent accepted']);
  });

  it('AC3 — a lost answer: the same list again answers as it did, without the bank’s file; other content under its id does not', async () => {
    const id = await unread();
    const body = { transcription_id: randomUUID(), lines: right() };
    expect(said(await helpline.send(id, body))).toBe('200 accepted');
    const get = vi.spyOn(app.deps.bankStatementStorage, 'getBytes');
    expect(said(await helpline.send(id, body))).toBe('200 accepted');
    expect(said(await helpline.send(id, { ...body, second_person: true }))).toBe('409 list_id_used');
    expect(said(await helpline.send(id, { lines: right() }))).toBe('409 list_file_not_waiting');
    expect(get).not.toHaveBeenCalled();
    get.mockRestore();
    expect([await versions(id), await saved(id)]).toEqual([['accepted'], 2]);
    expect(said(await helpline.open(id))).toBe('409 list_file_not_waiting'); // nobody browses a statement that was dealt with
    expect(said(await helpline.list(id))).toBe('409 list_file_not_waiting');
  });

  it('⛔ no connection is held while a list is checked, and nothing is saved when it could not be', async () => {
    const id = await unread();
    const held: number[] = [];
    const storage = app.deps.bankStatementStorage;
    const real = storage.getBytes.bind(storage);
    const get = vi.spyOn(storage, 'getBytes').mockImplementation(async (key) => (held.push(app.deps.pool.totalCount - app.deps.pool.idleCount), real(key)));
    seam.onRead = () => void held.push(app.deps.pool.totalCount - app.deps.pool.idleCount);
    seam.busyReader = true;
    expect(said(await helpline.send(id, { lines: right() }))).toBe('503 list_reader_busy');
    seam.busyReader = false;
    seam.onRead = () => undefined;
    get.mockRestore();
    expect(held).toEqual([0, 0]);
    expect(await versions(id)).toEqual([]);
  });

  // ── AC5 ─────────────────────────────────────────────────────────────────────

  it('⭐ AC5 — a doubt goes on to a second person: they see what is in doubt and what members entered; the sender, whatever keys they hold, does not', async () => {
    const id = await unread();
    const [a, b] = right() as [ReturnType<typeof right>[number], ReturnType<typeof right>[number]];
    const version = randomUUID();
    expect((await both.send(id, { transcription_id: version, lines: [a, { ...b, payment_number: '712345678903' }], second_person: true })).json()).toEqual({ outcome: 'waiting', transcription_id: version, line_count: 2, waits_for: 'numbers' });
    expect(said(await helpline.send(id, { lines: right() }))).toBe('409 list_another_waits');

    const mine = TranscriptionResponse.parse((await both.list(id)).json());
    expect(mine).toMatchObject({ may_check: false, count: 'not_needed', waits_for: 'numbers', sent_by: 'Chitra Admin' });
    expect(mine.lines).toEqual([a, { ...b, payment_number: '712345678903' }]); // absent, not false
    expect(mine).not.toHaveProperty('left_out_near');
    expect(TranscriptionResponse.parse((await helpline.list(id)).json()).lines![0]).toEqual(a); // no checking key
    const theirs = TranscriptionResponse.parse((await officer.list(id)).json());
    expect(theirs).toMatchObject({ may_check: true, left_out_near: [today], numbers_other_side: false });
    expect(theirs.lines).toEqual([{ ...a, doubts: [], matches_a_member: true, amount_differs: false }, { ...b, payment_number: '712345678903', doubts: ['number_not_beside'], matches_a_member: false, amount_differs: false }]);

    expect(said(await both.accept(id, version))).toBe('409 list_is_sender');
    expect(await statementOf(helpline, id)).toMatchObject({ hand_reading: { state: 'to_check', sent: { by: 'Chitra Admin', line_count: 2, waits_for: 'numbers' } } });
    expect(said(await officer.closeRequest(id, { reason_code: 'cannot_be_read' }))).toBe('409 list_list_waits');
    expect(said(await officer.sendBack(id, version, 'I think it is wrong'))).toMatch(/^400/);
    expect(said(await officer.sendBack(id, version))).toBe('200 sent_back');
    expect(said(await officer.sendBack(id, version))).toBe('409 list_already_sent_back');
    expect(audits(id)).toEqual(expect.arrayContaining(['statement_list_read read', 'statement_list_sent_back line_wrong']));
    expect(await statementOf(helpline, id)).toMatchObject({ hand_reading: { state: 'sent_back', send_back_reason: 'line_wrong' } });
    expect(said(await helpline.send(id, { lines: right() }))).toBe('200 accepted');
    expect(await versions(id)).toEqual(['sent_back', 'accepted']);
    expect(await statementOf(helpline, id)).toMatchObject({ status: 'waiting', rows_read: 2, from_list: { from: list[0]!.date, to: today }, hand_reading: null });
  });

  it('⭐ 7.28 — the numbers may stand on the wrong payments: said without a line; the second person is told so, the sender is not; nobody is told a number or a side', async () => {
    // Two deposits of two different amounts (this drive's only day is today): of one day AND one amount, either way would confirm both members.
    const two = (await j.payments([[0, 'BY UPI CR/712345678901/RAMESH KUMAR/SBIN', 501], [0, 'BY UPI CR/712345678902/SITA DEVI/PUNB', 500]])) as [Payment, Payment];
    const below: PdfShape = { wrap: (t) => ({ lines: [t.slice(0, t.indexOf('/')), t.slice(t.indexOf('/') + 1)], on: 0 }) };
    // With numbers that no member entered, this doubt stands alone.
    const nobodys = (await j.payments([[0, 'BY UPI CR/712345678911/MEENA KUMARI/SBIN', 501], [0, 'BY UPI CR/712345678912/GITA DEVI/PUNB', 500]])) as [Payment, Payment];
    const aloneId = await unread(pdfFile(nobodys, below));
    const [c, e] = nobodys.map((p): Line => ({ date: p.date, amount_paise: p.amount * 100, payment_number: /\d{12}/.exec(p.text)![0] })) as [Line, Line];
    const alone = await helpline.send(aloneId, { lines: [{ ...c, payment_number: null }, { ...e, payment_number: c.payment_number }] });
    expect(SendStatementListResponse.parse(alone.json())).toEqual({ outcome: 'doubts', doubts: [{ code: 'number_other_side', line: null, date: c.date }] });
    const id = await unread(pdfFile(two, below));
    const [a, b] = two.map((p): Line => ({ date: p.date, amount_paise: p.amount * 100, payment_number: /\d{12}/.exec(p.text)![0] })) as [Line, Line];
    const wrong = [{ ...a, payment_number: null }, { ...b, payment_number: a.payment_number }]; // each the number of the payment above it
    const res = await helpline.send(id, { lines: wrong });
    expect(res.statusCode, res.body).toBe(200);
    const other = { code: 'number_other_side', line: null, date: a.date };
    expect(SendStatementListResponse.parse(res.json())).toEqual({ outcome: 'doubts', doubts: [{ code: 'number_left_out', line: null, date: b.date }, other] }); // a member entered b's
    expect(res.body).not.toMatch(/7123456789|above|below/);
    expect([await versions(id), await saved(id)]).toEqual([[], 0]);

    const version = randomUUID();
    expect((await both.send(id, { transcription_id: version, lines: wrong, second_person: true })).json()).toEqual({ outcome: 'waiting', transcription_id: version, line_count: 2, waits_for: 'numbers' });
    for (const who of [both, helpline]) expect(TranscriptionResponse.parse((await who.list(id)).json())).not.toHaveProperty('numbers_other_side'); // the sender; no checking key
    const theirs = TranscriptionResponse.parse((await officer.list(id)).json());
    expect(theirs).toMatchObject({ may_check: true, numbers_other_side: true, left_out_near: [b.date] });
    expect(theirs.lines!.map((l) => l.doubts)).toEqual([[], ['number_left_out']]); // ⛔ `number_other_side` beside no line
    expect((await recorded(id)).join('|')).not.toMatch(/other_side|above|below/);
    expect(said(await officer.sendBack(id, version))).toBe('200 sent_back');
    expect(said(await helpline.send(id, { lines: [a, b] }))).toBe('200 accepted');
  });

  it('⭐ AC4, AC5 — a file that proves nothing: the days are needed, a second person counts first, and nothing says the right count before', async () => {
    const id = await unread(damaged());
    const covers = { from: list[0]!.date, to: today };
    expect(said(await helpline.send(id, { lines: right() }))).toBe('422 list_days_required');
    const sent = SendStatementListResponse.parse((await helpline.send(id, { lines: right(), covers })).json());
    if (sent.outcome !== 'waiting') throw new Error(sent.outcome);
    expect(sent.waits_for).toBe('not_proved');
    expect((await statementOf(officer, id)).hand_reading!.sent).toMatchObject({ waits_for: 'not_proved', line_count: null });
    const first = await officer.list(id);
    expect(TranscriptionResponse.parse(first.json())).toMatchObject({ may_check: true, count: 'needed', lines: null, covers, covers_entered: true });
    expect(TranscriptionResponse.parse((await officer.list(id, 3)).json())).toMatchObject({ count: 'differs', lines: null });
    expect(TranscriptionResponse.parse((await officer.list(id, 2)).json())).toMatchObject({ count: 'agrees', lines: { length: 2 } });
    expect(said(await officer.accept(id, sent.transcription_id))).toBe('409 list_count_required');
    const wrong = await officer.accept(id, sent.transcription_id, { deposits_counted: 3 });
    expect(said(wrong)).toBe('409 list_count_differs');
    expect(wrong.json<{ error: { message: string } }>().error.message).not.toMatch(/\d/);
    expect(await saved(id)).toBe(0);
    const told = matcherTold.length;
    expect(said(await officer.accept(id, sent.transcription_id, { deposits_counted: 2 }))).toBe('200 accepted');
    await vi.waitFor(() => expect(matcherTold.length).toBe(told + 1)); // after the answer
    expect(matcherTold.at(-1)).toMatchObject({ cycleId: d.cycleId });
    expect(said(await officer.accept(id, sent.transcription_id, { deposits_counted: 2 }))).toBe('409 list_already_accepted');
    expect(await saved(id)).toBe(2);
    expect(audits(id).filter((l) => l.startsWith('statement_list_accept'))).toEqual(['statement_list_accept_rejected count_required', 'statement_list_accept_rejected count_differs', 'statement_list_accepted accepted', 'statement_list_accept_rejected already_accepted']);
  });

  // ── Story 7.27: the check did not finish ────────────────────────────────────

  const LIMITS = { outcome: 'not_proved', reason: 'limits', password: null } as const;
  /** Do this while the check of a list answers so. */
  async function whileTheCheckSays<T>(check: ListCheck, work: () => Promise<T>): Promise<T> {
    seam.check = check;
    try {
      return await work();
    } finally {
      seam.check = null;
    }
  }
  const outOfTime = <T>(work: () => Promise<T>): Promise<T> => whileTheCheckSays({ ...LIMITS, outOfTime: true }, work);

  it('⭐ 7.27 AC4 — the time ran out: said so, nothing saved and no days asked; the same list later goes through, and is saved once', async () => {
    const id = await unread();
    const body = { transcription_id: randomUUID(), lines: right() };
    const days = { from: list[0]!.date, to: today };
    await outOfTime(async () => {
      for (const covers of [null, null, days]) {
        const res = await helpline.send(id, { ...body, covers });
        expect([res.statusCode, SendStatementListResponse.parse(res.json())]).toEqual([200, { outcome: 'not_finished' }]);
      }
    });
    expect([await versions(id), await saved(id)]).toEqual([[], 0]);
    expect(audits(id)).toEqual(Array(3).fill('statement_list_sent not_finished'));
    expect((await statementOf(helpline, id)).hand_reading).toMatchObject({ state: 'to_add', sent: null });
    expect(said(await helpline.send(id, body))).toBe('200 accepted');
    expect([await versions(id), await saved(id)]).toEqual([['accepted'], 2]);
  });

  it('⭐ 7.27 AC4, AC5 — on to a second person: the days first; it waits as "not finished"; they count blind, and nobody says the right count before', async () => {
    const id = await unread();
    const covers = { from: list[0]!.date, to: today };
    const sent = await outOfTime(async () => {
      expect(said(await helpline.send(id, { lines: right(), second_person: true }))).toBe('422 list_days_required');
      expect(await versions(id)).toEqual([]);
      return SendStatementListResponse.parse((await helpline.send(id, { lines: right(), covers, second_person: true })).json());
    });
    if (sent.outcome !== 'waiting') throw new Error(sent.outcome);
    expect(sent).toMatchObject({ line_count: 2, waits_for: 'not_finished' });
    expect((await statementOf(officer, id)).hand_reading!.sent).toMatchObject({ waits_for: 'not_finished', line_count: null });
    expect(TranscriptionResponse.parse((await officer.list(id)).json())).toMatchObject({ waits_for: 'not_finished', may_check: true, count: 'needed', lines: null, covers, covers_entered: true });
    expect(TranscriptionResponse.parse((await officer.list(id, 3)).json())).toMatchObject({ count: 'differs', lines: null });
    expect(TranscriptionResponse.parse((await officer.list(id, 2)).json())).toMatchObject({ count: 'agrees', lines: { length: 2 } });
    expect(said(await officer.accept(id, sent.transcription_id))).toBe('409 list_count_required');
    expect(said(await officer.accept(id, sent.transcription_id, { deposits_counted: 3 }))).toBe('409 list_count_differs');
    expect(await saved(id)).toBe(0);
    expect(said(await officer.accept(id, sent.transcription_id, { deposits_counted: 2 }))).toBe('200 accepted');
    expect(await saved(id)).toBe(2);
  });

  it('7.27 AC4 — sent to a second person, and this time the check finishes: its answer counts like any other', async () => {
    const [id, other, wrong] = [await unread(), await unread(), await unread()];
    for (const each of [id, other]) expect(await outOfTime(async () => said(await helpline.send(each, { lines: right() })))).toBe('200 not_finished');
    expect(said(await helpline.send(id, { lines: right(), covers: { from: list[0]!.date, to: today }, second_person: true }))).toBe('200 accepted');
    expect((await helpline.send(other, { lines: right(), covers: { from: '2026-01-01', to: today }, second_person: true })).json()).toMatchObject({ outcome: 'waiting', waits_for: 'days' });
    expect(said(await helpline.send(wrong, { lines: right().slice(1), covers: { from: list[0]!.date, to: today }, second_person: true }))).toBe('200 disagrees');
  });

  it('⛔ 7.27 AC6 — a file that nothing can open, and a fault of ours, never "finish later": the days are asked, and it waits as before', async () => {
    const covers = { from: list[0]!.date, to: today };
    const broken = await unread(new TextEncoder().encode('%PDF-1.4 and nothing else')); // ⭐ not through the seam
    expect(said(await helpline.send(broken, { lines: right() }))).toBe('422 list_days_required');
    expect((await helpline.send(broken, { lines: right(), covers })).json()).toMatchObject({ outcome: 'waiting', waits_for: 'not_proved' });
    const id = await unread();
    const before = logs.length;
    await whileTheCheckSays({ ...LIMITS, fault: 'TypeError' }, async () => {
      expect(said(await helpline.send(id, { lines: right() }))).toBe('422 list_days_required');
      expect((await helpline.send(id, { lines: right(), covers })).json()).toMatchObject({ outcome: 'waiting', waits_for: 'not_proved' });
    });
    expect(logs.slice(before).filter((l) => l.includes('a fault of ours while a list was checked') && l.includes('TypeError'))).toHaveLength(2);
  });

  it('DL7 — days other than the file’s own lines need a second person; the file’s own days, entered, do not', async () => {
    const [id, other] = [await unread(), await unread()];
    expect((await helpline.send(id, { lines: right(), covers: { from: '2026-01-01', to: today } })).json()).toMatchObject({ outcome: 'waiting', waits_for: 'days' });
    await officer.sendBack(id, (await officer.list(id)).json<{ transcription_id: string }>().transcription_id, 'days_wrong');
    expect((await helpline.send(other, { lines: right(), covers: { from: list[0]!.date, to: today } })).json()).toMatchObject({ outcome: 'accepted' });
  });

  // ── AC9, AC1 ────────────────────────────────────────────────────────────────

  it('AC9, AC1 — closed with a fixed reason: who, when and why stand on the page; again, it says so; "read in another statement" names one that was', async () => {
    const id = await unread();
    expect((await statementOf(helpline, id)).hand_reading).toMatchObject({ state: 'to_add', answered: false, sent: null, days: { from: today, to: today } });
    expect((await officer.closeRequest(id, { reason_code: 'read_in_another_statement' })).statusCode).toBe(400);
    expect(said(await officer.closeRequest(id, { reason_code: 'read_in_another_statement', read_statement_event_id: id }))).toBe('409 list_other_not_read');
    const done = await officer.closeRequest(id, { reason_code: 'not_a_statement' });
    expect([done.statusCode, done.json()]).toEqual([201, { statement_event_id: id, reason_code: 'not_a_statement', closed_at: expect.any(String), actor_display: 'Bina Officer' }]);
    expect(said(await officer.closeRequest(id, { reason_code: 'not_a_statement' }))).toBe('409 list_already_closed');
    expect(await statementOf(helpline, id)).toMatchObject({ status: 'closed_by_staff', closed_by_staff: { reason_code: 'not_a_statement', by: 'Bina Officer' }, hand_reading: null });
    expect(audits(id)).toEqual(['statement_request_close_rejected other_not_read', 'statement_request_closed not_a_statement', 'statement_request_close_rejected already_closed']);
  });

  it('a locked Excel file goes through as well: the server opens it with the password the family gave', async () => {
    const rows = excelRows(list.map((p) => (p.amount > 0 ? { ...p, text: p.text.replace(/\/\d{12}/, '') } : p))); // UPI lines without their number
    const id = await unread(lockExcel(workbook({ Statement: [[BANK], CSV_HEADINGS, ...rows] }), 'EXCEL 3'), 'EXCEL 3');
    expect((await helpline.open(id)).json()).toMatchObject({ password: 'EXCEL 3', file_name: expect.stringMatching(/\.xlsx$/) });
    expect((await helpline.send(id, { lines: right().map((l) => ({ ...l, payment_number: null })) })).json()).toMatchObject({ outcome: 'accepted' });
  });

  it('⛔ last: no password, and no payment number of a list, is in a log line, an audit row or an event about these files', async () => {
    const text = logs.join('\n');
    expect(text).toContain('/transcriptions');
    const { rows } = await app.pool.query<{ x: string }>(
      `SELECT e::text AS x FROM events_log e WHERE stream_id = ANY($1) UNION ALL SELECT a::text FROM audit_log_entries a WHERE resource_locator LIKE 'statement:%'`, [families.map((f) => f.d.poolId)],
    );
    expect(rows.length).toBeGreaterThan(30);
    const all = [text, JSON.stringify(app.auditSink.events), ...rows.map((r) => r.x)];
    for (const secret of ['FIRST 1', 'OTHER 2', 'EXCEL 3', 'KEYS 4', '712345678901', '712345678902', '712345678903', '712345678909']) expect([secret, all.some((s) => s.includes(secret))]).toEqual([secret, false]);
  });
});
