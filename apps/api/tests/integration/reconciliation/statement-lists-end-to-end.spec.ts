// ⭐ A file the system cannot read by itself, from Closed to VERIFIED — Story 7.17 (AC12). Live DB, the real routes, the real reader, the real matcher in a
// process of its own, the real sweeps. ⛔ No seeded drive state and no hand-inserted upload or list.
//
//   the drive closes → the family sends a PDF whose payment numbers stand off their lines → staff open it and add a list → the system checks it against
//   the bank's own file → the matcher confirms → the sweep makes the drive Verified. And with a second person, where the file proves nothing.

import { pdf, pdfFile, pdfPages, WRAPS_ABOVE, WRAPS_BELOW, type Payment, type PdfShape } from '@twt/bank-parsers/tests/support/files.js';
import { ReconciliationCaseDetail, SendStatementListResponse, StatementDrivesResponse } from '@twt/contracts';
import { alert, cycleCalendar, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { BANK, LAST_DAY_IS_TODAY, createJourney, logCollector, type Drive, type Journey } from './_journey.js';
import { listOf, officeWorker, said, type OfficeWorker } from './_office.js';

const policy = vi.hoisted(() => ({ acceptWithoutSecondPerson: true }));
vi.mock('../../../src/modules/reconciliation/statement-list.policy.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/reconciliation/statement-list.policy.js')>();
  expect(actual.ACCEPT_WITHOUT_SECOND_PERSON).toBe(true); // the Panel's PQ2 A is what ships
  return Object.defineProperty({ ...actual }, 'ACCEPT_WITHOUT_SECOND_PERSON', { get: () => policy.acceptWithoutSecondPerson, enumerable: true });
});

/** The numbers below their lines, or above them, and no reference column that says whose they are. */
const BELOW: PdfShape = { ...WRAPS_BELOW, refColumn: false };
const ABOVE: PdfShape = { ...WRAPS_ABOVE, refColumn: false };
const [ONE, TWO, OTHER] = ['812345678901', '812345678902', '812345678903'];

describe.skipIf(!hasDatabase)('Story 7.17 — from a file the system cannot read to Verified', { timeout: 60_000 }, () => {
  let app: TestApp;
  let j: Journey;
  let list: Payment[];
  let today: string;
  const webauthn = new FakeWebAuthnProvider();
  const { logs, logStream } = logCollector();
  const drives: Drive[] = [];

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream });
    j = createJourney(app, logs);
    list = await j.payments([
      [6, 'ATM WDL PATNA MAIN BRANCH', -200],
      [0, `UPI/CR/${ONE}/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog`, 500],
      [0, 'UPI/DR/812345678909/KIRANA STORE/YESB/shop@ybl/milk', -120.5],
      [0, `UPI/CR/${OTHER}/SITA DEVI/PUNB/sita@okaxis/Sahyog`, 500],
    ]);
    today = list[1]!.date;
  });
  afterAll(async () => {
    await teardown(app);
  });

  /** A closed drive whose last day to pay is today: member 0 entered a number that is in the file, member 1 one that is not. */
  async function closedDrive(opts: { banks?: readonly string[]; numbers?: readonly string[] } = {}): Promise<Drive> {
    const d = await j.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY, ...(opts.banks ? { banks: opts.banks } : {}) });
    drives.push(d);
    for (const [who, number] of (opts.numbers ?? [ONE, TWO]).entries()) await j.enterNumber(d, who, number);
    await j.close(d);
    expect(await j.state(d)).toBe('closed/closed');
    return d;
  }
  async function send(d: Drive, bytes: Uint8Array, expected: 'parsed' | 'fallback' = 'fallback', password?: string, bank?: string): Promise<string> {
    expect(await j.family(d, bytes, password, bank)).toEqual({ status: 200, said: expected });
    const rows = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`, d.poolId);
    return rows[0]!.id;
  }
  const helpline = (d: Drive) => officeWorker(app, webauthn, d.pariwarId, 'helpline_operator', 'Asha Helpline');
  const officer = (d: Drive) => officeWorker(app, webauthn, d.pariwarId, 'finance_officer', 'Bina Officer');
  const missing = async (who: OfficeWorker, d: Drive) => StatementDrivesResponse.parse((await who.drives()).json()).drives.find((x) => x.pool_id === d.poolId)?.missing_statement;
  const caseKey = (d: Drive, who: number) => `mismatch:${d.poolId}:${d.contributors[who]!}`;
  const caseOf = async (who: OfficeWorker, d: Drive, member: number) => ReconciliationCaseDetail.parse((await who.caseOf(caseKey(d, member))).json());
  const tailOf = async (d: Drive): Promise<Date> => {
    const [closed] = await j.rowsOf<{ at: Date }>(`SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'alert.closed'`, d.alertId);
    return cycleCalendar.reconciliationTailDeadline(closed!.at, []).tailDeadlineAt;
  };
  /** What the settle sweep waits for once the checking period is over; it settles the drive when that is nothing. */
  const why = async (d: Drive): Promise<string> => {
    const now = await tailOf(d);
    const { waiting, poolsSettled } = await withPariwarScope(app.pool, d.pariwarId, (_db, client) => alert.settleCycleIfReconciled(client, { cycleId: d.cycleId, now }));
    return poolsSettled > 0 ? 'settled' : Object.entries(waiting).flatMap(([reason, n]) => (n > 0 ? [reason] : [])).join();
  };
  const verified = async (d: Drive): Promise<void> => {
    expect(await j.settle(d, 'before')).toBe('closed/closed');
    expect(await j.settle(d, 'at')).toBe('settled/settled');
  };

  it('⭐ numbers off their lines, one person: by_hand → opened → the list → accepted by the system → confirmed → Verified', async () => {
    const d = await closedDrive({ numbers: [ONE] });
    const id = await send(d, pdfFile(list, ABOVE));
    const [asha, bina] = [await helpline(d), await officer(d)];
    expect([await missing(asha, d), await why(d)]).toEqual(['by_hand', 'no_statement']);
    expect(await j.match(d)).toMatchObject({ confirmed: 0, statementsRead: 0 });

    const opened = (await asha.open(id)).json<{ url: string }>();
    expect(opened.url).toContain('attachment=statement-');
    expect(said(await asha.send(id, { lines: listOf(list, today) }))).toBe('200 accepted');
    expect((await j.eventsOf(d.poolId, 'reconciliation.statement-transcribed'))[0]).toMatchObject({ checkedBy: 'system', lineCount: 2, coversClose: true, daysPrinted: false });
    expect([await missing(asha, d), await why(d)]).toEqual(['unread', 'unread_statement']); // saved, and the matcher has not run

    j.store.clear(); // the matcher never asks storage for that file
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    expect(await j.eventsOf(d.poolId, 'reconciliation.statement-read-failed')).toEqual([]);
    expect(await j.confirmed(d)).toEqual([d.contributors[0]]);
    expect(await missing(bina, d)).toBeNull();
    await verified(d);
    expect(said(await asha.open(id))).toBe('409 list_drive_settled');
  });

  it('the member whose number is in no statement becomes a trustee’s case; the trustee reads which days the list covers; rejected, the drive settles', async () => {
    const d = await closedDrive();
    const id = await send(d, pdfFile(list, BELOW));
    const asha = await helpline(d);
    expect(said(await asha.send(id, { lines: listOf(list, today) }))).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    expect(await why(d)).toBe('unresolved_contributions');
    // The case exists once the checking period is over: the API's clock is moved past it, before the trustee signs in.
    const { clock } = app.deps;
    const over = (await tailOf(d)).getTime() - Date.now() + 60_000;
    Object.assign(app.deps, { clock: () => new Date(Date.now() + over) });
    try {
      const admin = await officeWorker(app, webauthn, d.pariwarId, 'pariwar_admin', 'Trustee One');
      expect(await caseOf(admin, d, 1)).toMatchObject({
        mismatch_reason: 'no_statement_entry', unchecked_statements: { set_aside: 0, empty: 0, awaiting_transcription: 0, not_yet_read: 0 }, statement_accounts: [], // the claim has one account
        hand_read_statements: [{ bank_code: BANK, covers_from: list[0]!.date, covers_to: today, starts_late: false }],
      });
      const rejected = await admin.reject(caseKey(d, 1));
      expect(rejected.statusCode, rejected.body).toBeLessThan(300);
    } finally {
      Object.assign(app.deps, { clock });
    }
    await verified(d);
  });
  it('⭐ the same file LOCKED: two kept passwords, only the one that opens it is shown; the server opens the file with it too', async () => {
    const d = await closedDrive({ numbers: [ONE] });
    await send(d, pdf(pdfPages(await j.payments([[0, 'INTEREST CREDIT', 12.25]]), BELOW), { lock: { user: 'OLD PASS 1', owner: 'o' } }), 'parsed', 'OLD PASS 1');
    const id = await send(d, pdf(pdfPages(list, BELOW), { lock: { user: 'THIS PASS 2', owner: 'o' } }), 'fallback', 'THIS PASS 2');
    expect(await j.keptPasswords(d)).toBe(2);
    const asha = await helpline(d);
    const opened = await asha.open(id);
    expect(opened.json()).toMatchObject({ locked: true, password: 'THIS PASS 2' });
    expect(opened.body).not.toContain('OLD PASS');
    expect(await j.rowsOf('SELECT 1 FROM audit_log_entries WHERE resource_locator = $1', `statement:${id}:password_shown`)).toHaveLength(1);
    expect(said(await asha.send(id, { lines: listOf(list, today) }))).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 2 });
    await verified(d);
    expect(await j.keptPasswords(d)).toBe(0);
  });

  it('PQ2 — with a second person always asked: the same list waits (`always`); its sender’s own yes is refused though they hold both keys', async () => {
    const d = await closedDrive({ numbers: [ONE] });
    const id = await send(d, pdfFile(list, BELOW));
    const both = await officeWorker(app, webauthn, d.pariwarId, 'super_admin', 'Chitra Admin');
    policy.acceptWithoutSecondPerson = false;
    const sent = SendStatementListResponse.parse((await both.send(id, { lines: listOf(list, today) })).json());
    policy.acceptWithoutSecondPerson = true;
    if (sent.outcome !== 'waiting') throw new Error(sent.outcome);
    expect(sent.waits_for).toBe('always');
    expect(said(await both.accept(id, sent.transcription_id))).toBe('409 list_is_sender');
    expect(await j.match(d)).toMatchObject({ confirmed: 0, statementsRead: 0 });
    expect(said(await (await officer(d)).accept(id, sent.transcription_id))).toBe('200 accepted');
    expect((await j.eventsOf(d.poolId, 'reconciliation.statement-transcribed'))[0]).toMatchObject({ checkedBy: 'person' });
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    await verified(d);
  });

  it('⛔ last: no password and no payment number of a list is in a log line, an audit row, or an event about the files', async () => {
    const ids = drives.map((d) => d.poolId);
    const { rows } = await app.pool.query<{ x: string }>(
      `SELECT e::text AS x FROM events_log e WHERE stream_id = ANY($1) UNION ALL SELECT a::text FROM audit_log_entries a WHERE resource_locator LIKE 'statement%'`, [ids],
    );
    expect(rows.length).toBeGreaterThan(15);
    const all = [logs.join('\n'), JSON.stringify(app.auditSink.events), ...rows.map((r) => r.x)];
    for (const secret of ['OLD PASS 1', 'THIS PASS 2', ONE, OTHER]) expect([secret, all.some((s) => s.includes(secret))]).toEqual([secret, false]);
  });
});
