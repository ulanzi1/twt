// ⭐ A bank statement added to the WRONG drive, from the mistake to Verified — Story 7.16 (AC10). Live DB, the real routes, the real reader, the real matcher in
// a process of its own, the real sweeps. ⛔ No seeded drive state and no hand-inserted upload, withdrawal or decision.
//
//   B's file is added to drive A → it confirms a member of A who paid B's family, tells B's member "wrong pool", and offers A's own payer for rejection →
//   a reviewer withdraws it → nothing about any member changes until a person decides → A's own file, one reversal, and A is Verified.

import { pdfFile, WRAPS_ABOVE, type PdfShape } from '@twt/bank-parsers/tests/support/files.js';
import { ReconciliationCaseDetail, ReconciliationQueueResponse, StatementDrivesResponse, StatementWithdrawalCount } from '@twt/contracts';
import { alert, contribution, cycleCalendar, ids, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { LAST_DAY_IS_TODAY, createJourney, logCollector, type Drive, type Journey } from './_journey.js';
import { listOf, officeWorker, said, type OfficeWorker } from './_office.js';

/** The numbers above their lines, and no reference column that says whose they are: the system does not read it by itself. */
const BY_HAND: PdfShape = { ...WRAPS_ABOVE, refColumn: false };

describe.skipIf(!hasDatabase)('Story 7.16 — a statement in the wrong drive, end to end', { timeout: 90_000 }, () => {
  let app: TestApp;
  let j: Journey;
  let next = 0;
  const webauthn = new FakeWebAuthnProvider();
  const { logs, logStream } = logCollector();
  /** A payment number nobody else in this file uses. */
  const number = (): string => String(913_000_000_000 + (next += 1));

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream });
    j = createJourney(app, logs);
  });
  afterAll(async () => {
    await teardown(app);
  });

  const deposits = (...utrs: readonly string[]) => j.payments(utrs.map((utr) => [0, `UPI/CR/${utr}/A PAYER/SBIN/payer@oksbi/Sahyog`, 500] as const));
  const file = async (...utrs: readonly string[]) => j.excel(await deposits(...utrs));
  /** Added to this drive, whoever's it is; its id. */
  async function add(d: Drive, bytes: Uint8Array, expected: 'parsed' | 'fallback' = 'parsed'): Promise<string> {
    expect(await j.family(d, bytes)).toEqual({ status: 200, said: expected });
    const rows = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`, d.poolId);
    return rows[0]!.id;
  }
  const linesOf = async (id: string) => (await j.rowsOf(`SELECT 1 FROM bank_statement_entries WHERE statement_event_id = $1`, id)).length;
  const stateOf = async (d: Drive) => (await j.rowsOf<{ s: string }>('SELECT current_state AS s FROM pools WHERE pool_id = $1', d.poolId))[0]!.s;
  const tailOf = async (d: Drive): Promise<Date> => {
    const [closed] = await j.rowsOf<{ at: Date }>(`SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'alert.closed'`, d.alertId);
    return cycleCalendar.reconciliationTailDeadline(closed!.at, []).tailDeadlineAt;
  };
  /** The checking period is over: what the settle sweep does, and what it still waits for. */
  const sweep = async (d: Drive) => {
    const now = await tailOf(d);
    const { waiting } = await withPariwarScope(app.pool, d.pariwarId, (_db, client) => alert.settleCycleIfReconciled(client, { cycleId: d.cycleId, now }));
    return Object.fromEntries(Object.entries(waiting).filter(([, n]) => n > 0));
  };
  /** The API's clock, moved past the checking period: only then is a payment that no statement shows offered to a reviewer. */
  async function afterTheCheckingPeriod<T>(d: Drive, work: () => Promise<T>): Promise<T> {
    const { clock } = app.deps;
    const over = (await tailOf(d)).getTime() - Date.now() + 60_000;
    Object.assign(app.deps, { clock: () => new Date(Date.now() + over) });
    try {
      return await work();
    } finally {
      Object.assign(app.deps, { clock });
    }
  }
  const officer = (d: Drive) => officeWorker(app, webauthn, d.pariwarId, 'finance_officer', 'Bina Officer');
  const key = (d: Drive, who: number) => `mismatch:${d.poolId}:${d.contributors[who]!}`;
  const reasons = async (who: OfficeWorker) =>
    Object.fromEntries(ReconciliationQueueResponse.parse((await who.queue()).json()).rows.filter((r) => r.member_id !== null).map((r) => [r.case_key, r.mismatch_reason]));
  const caseOf = async (who: OfficeWorker, caseKey: string) => ReconciliationCaseDetail.parse((await who.caseOf(caseKey)).json());
  const driveOf = async (who: OfficeWorker, d: Drive) => StatementDrivesResponse.parse((await who.drives()).json()).drives.find((x) => x.pool_id === d.poolId);
  const count = async (who: OfficeWorker, id: string) => StatementWithdrawalCount.parse((await who.withdrawal(id)).json()).confirmed_payments;
  /** What a member reads about their own payment. */
  const reads = async (d: Drive, who: number) =>
    (await withPariwarScope(app.pool, d.pariwarId, (db) => contribution.listMemberContributionHistory(db, { pariwarId: ids.pariwarId(d.pariwarId), memberId: ids.memberId(d.contributors[who]!) })))
      .find((c) => c.poolId === d.poolId)?.status;
  const confirmations = async (d: Drive) => (await j.eventsOf(d.alertId, 'contribution.confirmed')).filter((p) => p['poolId'] === d.poolId).map((p) => p['memberId']);
  const twoDrives = async (opts: { closed: boolean }): Promise<[Drive, Drive]> => (await j.openDrives(2, opts.closed ? { frozenAgoMs: LAST_DAY_IS_TODAY } : {})) as [Drive, Drive];

  it('⭐ AC10 — withdrawn, decided by a person, and Verified on the right file', async () => {
    const [a, b] = await twoDrives({ closed: true });
    const [A1, A2, B1] = [0, 1, 2];
    const [paidA, paidB, ofB] = [number(), number(), number()];
    await j.enterNumber(a, A1, paidA);
    await j.enterNumber(a, A2, paidB); // a member of A who paid B's family
    await j.enterNumber(b, B1, ofB);
    await j.close(a);
    const before = await reads(b, B1);

    // 1. B's file is added to A by mistake, and read.
    const wrong = await add(a, await file(paidB, ofB));
    expect(await j.match(a)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    expect(await confirmations(a)).toEqual([a.contributors[A2]]);
    expect(await reads(b, B1)).toBe('red');
    await afterTheCheckingPeriod(a, async () => {
      const bina = await officer(a);
      expect(await reasons(bina)).toEqual({ [key(a, A1)]: 'no_statement_entry', [key(b, B1)]: 'wrong_pool' });
      expect((await bina.reject(key(a, A1))).statusCode).toBe(201); // the harm: their family's statement was never read
      // ⚠ No sweep here: with A1 rejected and A2 confirmed, A would be Verified on B's file.

      // 2. It is withdrawn.
      expect(await count(bina, wrong)).toBe(1);
      expect(said(await bina.withdraw(wrong, 'other_drive'))).toBe('201');
      expect((await driveOf(bina, a))!).toMatchObject({ missing_statement: 'after_close', statements: [{ status: 'withdrawn', withdrawn: { reason_code: 'other_drive', by: 'Bina Officer' } }] });
      expect(await reasons(bina)).toEqual({ [key(a, A2)]: 'statement_withdrawn' });
      expect(await caseOf(bina, key(a, A2))).toMatchObject({ status: 'confirmed', mismatch_reason: 'statement_withdrawn', payment_unsearchable: false, statements_checked: false, withdrawn_statements: [{ reason_code: 'other_drive' }], bank_entries: [] });
    });
    expect(await sweep(a)).toEqual({ no_statement: 2 });
    // Nothing about a member changed before a person decided; and B's member reads what they read before the mistake.
    expect([await reads(a, A2), await reads(b, B1)]).toEqual(['green', before]);

    // 3. A's own file: A1 is confirmed, in spite of the rejection (F6). The sweep waits, because of A2.
    await add(a, await file(paidA));
    expect(await j.match(a)).toMatchObject({ confirmed: 1, statementsRead: 1 });
    expect(await sweep(a)).toEqual({ no_statement: 1, unresolved_contributions: 1 });

    // 4. A reviewer reverses A2, and rejects them, on the screen's own routes.
    await afterTheCheckingPeriod(a, async () => {
      const bina = await officer(a);
      const open = await caseOf(bina, key(a, A2));
      expect(open).toMatchObject({ statements_checked: true, status: 'confirmed' });
      expect((await bina.reject(key(a, A2))).statusCode).toBe(409); // still confirmed: reversed first
      expect((await bina.reverse(key(a, A2), open.confirmed_event_id!)).statusCode).toBe(201);
      expect(await caseOf(bina, key(a, A2))).toMatchObject({ status: 'open', mismatch_reason: null });
      expect((await bina.reject(key(a, A2))).statusCode).toBe(201);
    });
    expect(await sweep(a)).toEqual({ no_statement: 1 });
    expect([await stateOf(a), await stateOf(b)]).toEqual(['settled', 'closed']);
  });

  it('AC9 — the right file FIRST, then the wrong one is withdrawn: the case says that the statement from after the close has been read', async () => {
    const [a] = await twoDrives({ closed: true });
    const paidB = number();
    await j.enterNumber(a, 0, paidB);
    await j.close(a);
    const wrong = await add(a, await file(paidB));
    await add(a, await file(number()));
    expect(await j.match(a)).toMatchObject({ confirmed: 1, statementsRead: 2 });
    const bina = await officer(a);
    expect(said(await bina.withdraw(wrong, 'not_family_account'))).toBe('201');
    expect(await caseOf(bina, key(a, 0))).toMatchObject({ mismatch_reason: 'statement_withdrawn', statements_checked: true });
  });

  it('a wrong line: the list is withdrawn, the file is added again with a correct list, and only the wrong line’s payment is still a case', async () => {
    const [d] = [await j.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY })];
    const [good, printed, mistyped] = [number(), number(), number()];
    await j.enterNumber(d, 0, good);
    await j.enterNumber(d, 1, mistyped); // it is in the list by mistake only
    await j.close(d);
    const payments = await deposits(good, printed);
    const [bytes, today] = [pdfFile(payments, BY_HAND), payments[0]!.date];
    const asha = await officeWorker(app, webauthn, d.pariwarId, 'helpline_operator', 'Asha Helpline');
    const bina = await officer(d);
    const first = await add(d, bytes, 'fallback');
    const lines = listOf(payments, today).map((l) => (l.payment_number === printed ? { ...l, payment_number: mistyped } : l));
    const sent = await asha.send(first, { lines, second_person: true });
    expect(said(sent), sent.body).toBe('200 waiting');
    expect(said(await bina.withdraw(first, 'list_line_wrong'))).toBe('409 statement_list_waits');
    const version = (await bina.list(first)).json<{ transcription_id: string }>().transcription_id;
    expect(said(await bina.accept(first, version))).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ confirmed: 2, statementsRead: 1 });

    expect(await count(bina, first)).toBe(2);
    expect(said(await bina.withdraw(first, 'list_line_wrong'))).toBe('201');
    expect(await reasons(bina)).toEqual({ [key(d, 0)]: 'statement_withdrawn', [key(d, 1)]: 'statement_withdrawn' });
    const second = await add(d, bytes, 'fallback');
    const correct = await asha.send(second, { lines: listOf(payments, today) });
    expect(said(correct), correct.body).toBe('200 accepted');
    expect(await j.match(d)).toMatchObject({ confirmed: 0, statementsRead: 1 });
    expect(await reasons(bina)).toEqual({ [key(d, 1)]: 'statement_withdrawn' });
    expect(await confirmations(d)).toHaveLength(2); // nobody's confirmation was touched
  });

  it('two withdrawals: files 1 and 2 share the line; the first leaves no case, and the count before the second says so', async () => {
    const [d] = await twoDrives({ closed: false });
    const shared = number();
    await j.enterNumber(d, 0, shared);
    const one = await add(d, await file(shared));
    const two = await add(d, await file(shared, number()));
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 2 });
    const bina = await officer(d);
    expect(await count(bina, one)).toBe(0);
    expect(said(await bina.withdraw(one, 'other_drive'))).toBe('201');
    expect(await reasons(bina)).toEqual({});
    expect(await count(bina, two)).toBe(1);
    expect(said(await bina.withdraw(two, 'other_drive'))).toBe('201');
    expect(await reasons(bina)).toEqual({ [key(d, 0)]: 'statement_withdrawn' });
    expect((await caseOf(bina, key(d, 0))).statements_checked).toBeNull(); // the drive is open
  });

  it('a Verified neighbour: B’s member was "wrong pool" on a line in A; the file is withdrawn, A is Verified, and the mismatch still does not count', async () => {
    const [a, b] = await twoDrives({ closed: true });
    const [ofA, ofB] = [number(), number()];
    await j.enterNumber(a, 0, ofA);
    await j.enterNumber(b, 1, ofB);
    await j.close(a);
    const wrong = await add(a, await file(ofB));
    await j.match(a);
    const bina = await officer(a);
    expect(await reasons(bina)).toEqual({ [key(b, 1)]: 'wrong_pool' });
    expect(said(await bina.withdraw(wrong, 'other_drive'))).toBe('201');
    await add(a, await file(ofA));
    expect(await j.match(a)).toMatchObject({ confirmed: 1 });
    expect(await sweep(a)).toEqual({ no_statement: 1 });
    expect(await stateOf(a)).toBe('settled');
    expect(await reasons(bina)).toEqual({});
    expect(await caseOf(bina, key(b, 1))).toMatchObject({ mismatch_reason: null, status: 'open' });
    expect(await reads(b, 1)).not.toBe('red');
  });

  it('⭐ the mistaken withdrawal: a right file is withdrawn, then the SAME bytes are added again — lines saved, no case left, no confirmation touched, Verified', async () => {
    const d = await j.openDrive({ frozenAgoMs: LAST_DAY_IS_TODAY });
    const [one, two] = [number(), number()];
    await j.enterNumber(d, 0, one);
    await j.enterNumber(d, 1, two);
    await j.close(d);
    const bytes = await file(one, two);
    const right = await add(d, bytes);
    expect(await j.match(d)).toMatchObject({ confirmed: 2, statementsRead: 1 });
    const bina = await officer(d);
    expect(await count(bina, right)).toBe(2); // "stop, this may be the right file"
    expect(said(await bina.withdraw(right, 'other_drive'))).toBe('201');
    expect(Object.values(await reasons(bina))).toEqual(['statement_withdrawn', 'statement_withdrawn']);
    expect(await sweep(d)).toEqual({ no_statement: 1 });

    const again = await add(d, bytes);
    expect(await j.match(d)).toMatchObject({ confirmed: 0, statementsRead: 1 });
    expect([await linesOf(right), await linesOf(again)]).toEqual([2, 2]);
    expect(await reasons(bina)).toEqual({});
    expect(await confirmations(d)).toHaveLength(2);
    expect(await j.eventsOf(d.alertId, 'reconciliation.confirmation-reversed')).toEqual([]);
    expect(await j.settle(d, 'at')).toBe('settled/settled');
  });

  it('F2 — two good files share lines, and the first is withdrawn: a payment in both stays resolved, and one not matched yet is confirmed from the second', async () => {
    const [d] = await twoDrives({ closed: false });
    const [early, late] = [number(), number()];
    await j.enterNumber(d, 0, early);
    const one = await add(d, await file(early, late));
    const two = await add(d, await file(early, late, number()));
    expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 2 });
    const bina = await officer(d);
    expect(said(await bina.withdraw(one, 'other_drive'))).toBe('201');
    expect(await reasons(bina)).toEqual({});
    await j.enterNumber(d, 1, late);
    expect(await j.match(d)).toMatchObject({ confirmed: 1 });
    expect(await confirmations(d)).toHaveLength(2);
    const [line] = await j.rowsOf<{ s: string }>(
      `SELECT e.statement_event_id AS s FROM events_log c JOIN bank_statement_entries e ON e.entry_id = (c.payload -> 'matchProvenance' ->> 'bankStatementEntryId')::uuid
        WHERE c.stream_id = $1 AND c.event_type = 'contribution.confirmed' AND c.payload ->> 'memberId' = $2`, d.alertId, d.contributors[1]!,
    );
    expect(line!.s).toBe(two);
  });
});
