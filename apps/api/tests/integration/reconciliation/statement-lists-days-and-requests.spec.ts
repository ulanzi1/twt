// Story 7.17 (AC8, AC9, AC10, AC12) — a second person where the file proves nothing, the days that a list covers, and which requests are still open: each up
// to the drive's end, with the real matcher and the real sweeps. The first journeys: `statement-lists-end-to-end.spec.ts`.

import { CSV_HEADINGS, csv, csvFile, csvRows, excelRows, pdfFile, utf8, workbook, WRAPS_BELOW, type Payment, type PdfShape } from '@twt/bank-parsers/tests/support/files.js';
import { ReconciliationCaseDetail, SendStatementListResponse, StatementDrivesResponse } from '@twt/contracts';
import { alert, cycleCalendar, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { LAST_DAY_IS_TODAY, createJourney, logCollector, type Drive, type Journey } from './_journey.js';
import { listOf, officeWorker, said, type OfficeWorker } from './_office.js';

/** The numbers below their lines and no reference column that says whose they are. */
const BELOW: PdfShape = { ...WRAPS_BELOW, refColumn: false };
const [ONE, TWO, OTHER] = ['812345678901', '812345678902', '812345678903'];

describe.skipIf(!hasDatabase)('Story 7.17 — the days covered, and the requests to staff', { timeout: 60_000 }, () => {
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

  it('⭐ a CSV with one damaged balance: it proves nothing; the count, a second person, and Verified', async () => {
    const d = await closedDrive({ numbers: [ONE] });
    const rows = csvRows(list);
    rows[2]![5] = '1.00';
    const id = await send(d, csvFile(rows));
    const sent = SendStatementListResponse.parse((await (await helpline(d)).send(id, { lines: listOf(list, today), covers: { from: list[0]!.date, to: today } })).json());
    if (sent.outcome !== 'waiting') throw new Error(sent.outcome);
    const bina = await officer(d);
    expect((await bina.list(id)).json()).toMatchObject({ waits_for: 'not_proved', count: 'needed', lines: null });
    expect(said(await bina.accept(id, sent.transcription_id, { deposits_counted: 2 }))).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    await verified(d);
  });

  it('a file with no deposit in the drive’s days: said so, checked, and READ — it is the statement from after the close', async () => {
    const d = await closedDrive({ numbers: [] });
    const old = await j.payments([[6, 'ATM WDL PATNA', -200], [5, `UPI/CR/${ONE}/RAMESH/SBIN/note`, 500], [0, 'ATM WDL PATNA', -100]]);
    // The number of the payment BEFORE the drive's days is broken over two lines: whose text that is, the system does not guess.
    const id = await send(d, pdfFile(old, { ...BELOW, wrap: (t) => ({ lines: [t.slice(0, 7), t.slice(7)], on: 0 }) }));
    const asha = await helpline(d);
    expect(said(await asha.send(id, { lines: [], no_deposits: true }))).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ statementsRead: 1 });
    expect((await j.eventsOf(d.poolId, 'reconciliation.statement-read'))[0]).not.toHaveProperty('empty');
    await verified(d);
  });

  it('⭐ DL7 — a list that stops one day short: the member is confirmed, and the drive still waits; one covering only the last days counts, and says so', async () => {
    const d = await closedDrive({ numbers: [ONE] });
    // The drive opened yesterday: its days are two.
    await app.pool.query(`INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id, occurred_at) SELECT gen_random_uuid(), $1, 'alert.live', payload, 900, pariwar_id, now() - interval '1 day' FROM events_log WHERE stream_id = $1 AND event_type = 'alert.live'`, [d.alertId]);
    const [asha, bina] = [await helpline(d), await officer(d)];
    const early = await j.payments([[1, `UPI/CR/${ONE}/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog`, 500], [1, `UPI/CR/${OTHER}/SITA DEVI/PUNB/sita@okaxis/note`, 500]]);
    const yesterday = early[0]!.date;
    const short = await send(d, pdfFile(early, BELOW));
    // -694: asked first, for an accepted list is never replaced. Nothing is saved by the question; sent again as it is, it is accepted.
    const asked = SendStatementListResponse.parse((await asha.send(short, { lines: listOf(early, yesterday) })).json());
    expect(asked).toEqual({ outcome: 'stops_early', last_line: yesterday, last_day: today, printed: false });
    expect(await j.eventsOf(d.poolId, 'reconciliation.statement-transcribed')).toEqual([]);
    expect(said(await asha.send(short, { lines: listOf(early, yesterday), confirmed_stops_early: true }))).toBe('200 accepted');
    expect((await j.eventsOf(d.poolId, 'reconciliation.statement-transcribed'))[0]).toMatchObject({ coversTo: yesterday, coversClose: false });
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    expect([await missing(asha, d), await why(d)]).toEqual(['stops_early', 'no_statement']);

    const last = await j.payments([[0, 'UPI/CR/812345678904/GEETA/SBIN/g@oksbi/x', 500], [0, 'UPI/CR/812345678905/MOHAN/SBIN/m@oksbi/x', 500]]);
    const id = await send(d, pdfFile(last, BELOW));
    expect(said(await asha.send(id, { lines: listOf(last, today) }))).toBe('200 accepted');
    await j.match(d);
    expect(await missing(bina, d)).toBeNull();
    await verified(d);
  });

  it('-694 — a short file added BEFORE the close is not asked about: it could never be the statement from after it', async () => {
    const d = await j.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY });
    drives.push(d);
    await app.pool.query(`INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id, occurred_at) SELECT gen_random_uuid(), $1, 'alert.live', payload, 900, pariwar_id, now() - interval '1 day' FROM events_log WHERE stream_id = $1 AND event_type = 'alert.live'`, [d.alertId]);
    const early = await j.payments([[1, `UPI/CR/${ONE}/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog`, 500], [1, `UPI/CR/${OTHER}/SITA DEVI/PUNB/sita@okaxis/note`, 500]]);
    const id = await send(d, pdfFile(early, BELOW));
    await j.close(d);
    expect(said(await (await helpline(d)).send(id, { lines: listOf(early, early[0]!.date) }))).toBe('200 accepted');
  });

  it('-694 — days typed that are the file’s own are asked about too; swapped numbers confirm both; a late start is told on the case', async () => {
    const [d, e] = [await closedDrive({ numbers: [ONE, OTHER] }), await closedDrive({ numbers: [TWO] })];
    for (const x of [d, e]) {
      await app.pool.query(`INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id, occurred_at) SELECT gen_random_uuid(), $1, 'alert.live', payload, 900, pariwar_id, now() - interval '1 day' FROM events_log WHERE stream_id = $1 AND event_type = 'alert.live'`, [x.alertId]);
    }
    const early = await j.payments([[1, `UPI/CR/${ONE}/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog`, 500], [1, `UPI/CR/${OTHER}/SITA DEVI/PUNB/sita@okaxis/note`, 500]]);
    const day = early[0]!.date;
    const asha = await helpline(d);
    const short = await send(d, pdfFile(early, BELOW));
    const lines = listOf(early, day);
    expect(said(await asha.send(short, { lines, covers: { from: day, to: day } }))).toBe('200 stops_early');
    // The two numbers on each other's lines: the same day and amount, so both members are confirmed either way.
    const swapped = [{ ...lines[0]!, payment_number: OTHER }, { ...lines[1]!, payment_number: ONE }];
    expect(said(await asha.send(short, { lines: swapped, covers: { from: day, to: day }, confirmed_stops_early: true }))).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ confirmed: 2 });

    const late = await j.payments([[0, 'UPI/CR/812345678904/GEETA/SBIN/g@oksbi/x', 500], [0, 'UPI/CR/812345678905/MOHAN/SBIN/m@oksbi/x', 500]]);
    const id = await send(e, pdfFile(late, BELOW));
    expect(said(await (await helpline(e)).send(id, { lines: listOf(late, today) }))).toBe('200 accepted');
    expect(await j.match(e)).toMatchObject({ statementsRead: 1 });
    expect((await caseOf(await officer(e), e, 0)).hand_read_statements).toEqual([expect.objectContaining({ covers_from: today, starts_late: true })]);
  });

  it('⭐ F4 — a second file’s list, accepted when all else is done, holds the drive as `unread_statement` until the matcher has finished it', async () => {
    const d = await closedDrive({ numbers: [ONE] });
    await send(d, csvFile(csvRows(list)), 'parsed');
    const second = await send(d, pdfFile(await j.payments([[0, 'UPI/CR/812345678906/X/SBIN/x@oksbi/x', 500], [0, 'UPI/CR/812345678907/Y/SBIN/y@oksbi/y', 500]]), BELOW));
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    expect(await why(d)).toBe('settled'); // a file that waits for a person holds nothing …
    const e = await closedDrive({ numbers: [ONE] });
    await send(e, csvFile(csvRows(list)), 'parsed');
    const id = await send(e, pdfFile(await j.payments([[0, 'UPI/CR/812345678906/X/SBIN/x@oksbi/x', 500], [0, 'UPI/CR/812345678907/Y/SBIN/y@oksbi/y', 500]]), BELOW));
    await j.match(e);
    const asha = await helpline(e);
    const lines = [{ date: today, amount_paise: 50_000, payment_number: '812345678906' }, { date: today, amount_paise: 50_000, payment_number: '812345678907' }];
    expect(said(await asha.send(id, { lines }))).toBe('200 accepted');
    expect(await why(e)).toBe('unread_statement'); // … and one whose lines are saved does
    expect(await j.match(e)).toMatchObject({ statementsRead: 1 });
    await verified(e);
    expect(said(await (await helpline(d)).send(second, { lines }))).toBe('409 list_drive_settled');
  });

  it('⭐ 7.14-CR-W2 — a file of the second bank added as the first, then again under the right one: only closing the first clears the trustee’s warning', async () => {
    const d = await closedDrive({ banks: ['Canara Bank', 'HDFC Bank'] });
    const [bina, asha] = [await officer(d), await helpline(d)];
    // Under the wrong bank it was a copy without headings, which nobody can prove; under the right one, the bank's own file.
    const wrong = await send(d, utf8(csv(csvRows(list))), 'fallback', undefined, 'Canara Bank');
    const good = await send(d, workbook({ S: [CSV_HEADINGS, ...excelRows(list)] }), 'parsed', undefined, 'HDFC Bank');
    await j.match(d);
    const awaiting = async (x: Drive) => (await caseOf(bina, x, 1)).unchecked_statements!.awaiting_transcription;
    expect(await awaiting(d)).toBe(1);
    expect(said(await asha.closeRequest(wrong, { reason_code: 'read_in_another_statement', read_statement_event_id: good }))).toMatch(/^403/);
    expect((await bina.closeRequest(wrong, { reason_code: 'read_in_another_statement', read_statement_event_id: good })).statusCode).toBe(201);
    expect([await awaiting(d), (await caseOf(bina, d, 1)).unchecked_statements!.set_aside]).toEqual([0, 0]);
    // The control: a LATER statement of the first bank that is read clears it too.
    const c = await closedDrive({ banks: ['Canara Bank', 'HDFC Bank'] });
    const reviewer = await officer(c);
    const of = async () => (await reviewer.caseOf(caseKey(c, 1))).json<ReconciliationCaseDetail>().unchecked_statements!.awaiting_transcription;
    await send(c, utf8(csv(csvRows(list))), 'fallback', undefined, 'Canara Bank');
    await send(c, csvFile(csvRows(list)), 'parsed', undefined, 'Canara Bank');
    await j.match(c);
    expect(await of()).toBe(0);
  });
});
