// ⭐ A late statement for each of the family's accounts — END TO END. Story 7.18 (AC2, AC5, AC8, AC9; `2026-12-31-745`, `-746`, `-747`). Live DB.
//
// Real routes, the real reader, the real matcher in a process of its own, and the real sweeps. The drive's fifteen days are over: Day 1 is fifteen days ago and
// Day 15 is yesterday, so that a file taken today can show all of them. Own-committing, a fresh Pariwar per drive.

import { randomUUID } from 'node:crypto';

import { CSV_HEADINGS, excelRows, workbook, type Payment } from '@twt/bank-parsers/tests/support/files.js';
import { NomineeConsoleResponse, ReconciliationCaseDetail, StatementDrivesResponse, type ValidatedNomineeConsole } from '@twt/contracts';
import { alert, cycleCalendar, ids, reconciliation, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { memberInject } from '../memorial/_fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { BANK, FIFTEEN_DAYS_OVER, createJourney, logCollector, type Drive, type DriveOptions, type Journey } from './_journey.js';
import { officeWorker, said, type OfficeWorker } from './_office.js';

const [ONE, TWO] = ['30918273645501', '30918273645502'];
const TRUSTEE = randomUUID();
const AT_ONE_BANK = { banks: [BANK, BANK], numbers: [ONE, TWO] } as const;
const label = (number: string): string => `${BANK}, account ${number}`;

describe.skipIf(!hasDatabase)('a late statement for each account — END TO END (Story 7.18)', { timeout: 90_000 }, () => {
  let app: TestApp;
  let j: Journey;
  /** `days[n]`: n days ago. Day n of the drive is `day(n)`. */
  let ago: string[];
  const webauthn = new FakeWebAuthnProvider();
  const { logs, logStream } = logCollector();
  const drives: Drive[] = [];
  let utrs = 0;
  /** A payment number that no other test uses. */
  const newNumber = (): string => `7${String(18_000_000_000 + (utrs += 1))}`;

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream });
    j = createJourney(app, logs);
    ago = (await j.payments(Array.from({ length: 41 }, (_, n) => [n, '', 0] as const))).map((p) => p.date);
  });
  afterAll(async () => {
    await teardown(app);
  });

  /** Day n of the drive, 1 to 15; 16 is today, 0 the day before it opened. */
  const day = (n: number): string => ago[16 - n]!;
  const dmy = (iso: string): string => iso.split('-').reverse().join('/');
  type Line = readonly [day: number, text: string, amount: number];
  const paid = (n: number, utr: string): Line => [n, `UPI/CR/${utr}/A MEMBER/SBIN/m@oksbi/Sahyog`, 500];
  let files = 0;
  /** A bank's Excel file. `period`: the days it prints above its headings. ⭐ Each has a withdrawal of its own, so that no two files are the same. */
  function file(lines: readonly Line[], period?: readonly [number, number]): Uint8Array {
    files += 1;
    const list: Payment[] = lines.map(([n, text, amount]) => ({ date: day(n), text, amount }));
    if (list.length > 0) list.push({ date: list.at(-1)!.date, text: `ATM WDL ${String(files)}`, amount: -files });
    return workbook({ S: [[BANK], ...(period ? [[`Statement From : ${dmy(day(period[0]))} To : ${dmy(day(period[1]))}`]] : []), CSV_HEADINGS, ...excelRows(list)] });
  }
  async function drive(numbers: readonly string[], opts: DriveOptions & { readonly leaveOpen?: boolean } = {}): Promise<Drive> {
    const { leaveOpen, ...rest } = opts;
    const d = await j.openDrive({ ...FIFTEEN_DAYS_OVER, ...AT_ONE_BANK, members: Math.max(numbers.length, 2), ...rest });
    drives.push(d);
    for (const [who, number] of numbers.entries()) await j.enterNumber(d, who, number);
    if (!leaveOpen) {
      await j.close(d);
      expect(await j.state(d)).toBe('closed/closed');
    }
    return d;
  }
  const send = async (d: Drive, account: 1 | 2, bytes: Uint8Array, expected: 'parsed' | 'fallback' = 'parsed'): Promise<string> => {
    expect(await j.family(d, bytes, undefined, undefined, account)).toEqual({ status: 200, said: expected });
    const rows = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`, d.poolId);
    return rows[0]!.id;
  };
  const tailOf = async (d: Drive): Promise<Date> => {
    const [closed] = await j.rowsOf<{ at: Date }>(`SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'alert.closed'`, d.alertId);
    return cycleCalendar.reconciliationTailDeadline(closed!.at, []).tailDeadlineAt;
  };
  /** Who would be offered for rejection once the checking period is over. */
  const listed = async (d: Drive): Promise<string[]> => {
    const now = await tailOf(d);
    const { rows } = await withPariwarScope(app.pool, d.pariwarId, (db) => reconciliation.listOpenReconciliationCases(db, { pariwarId: ids.pariwarId(d.pariwarId), now, limit: 200 }));
    return rows.filter((r) => r.mismatchReason === 'no_statement_entry').map((r) => r.memberId!);
  };
  /** What the settle sweep waits for; it settles the drive when that is nothing. */
  const why = async (d: Drive): Promise<string> => {
    const now = await tailOf(d);
    const { waiting, poolsSettled } = await withPariwarScope(app.pool, d.pariwarId, (_db, client) => alert.settleCycleIfReconciled(client, { cycleId: d.cycleId, now }));
    return poolsSettled > 0 ? 'settled' : Object.entries(waiting).flatMap(([reason, n]) => (n > 0 ? [reason] : [])).join();
  };
  const reviewer = (d: Drive) => officeWorker(app, webauthn, d.pariwarId, 'pariwar_admin', 'Bina Admin');
  const page = async (who: OfficeWorker, d: Drive) => {
    const res = await who.drives();
    expect([res.statusCode, res.headers['cache-control']], res.body).toEqual([200, 'no-store']);
    return StatementDrivesResponse.parse(res.json()).drives.find((x) => x.pool_id === d.poolId)!;
  };
  /** The family's own page, as an app that knows its accounts asks for it. */
  const family = async (d: Drive, withWhat = 'accounts'): Promise<ValidatedNomineeConsole> => {
    const res = await memberInject(app, 'GET', `/api/v1/member/nominee-console?with=${withWhat}`, { token: d.token });
    const body = NomineeConsoleResponse.parse(res.body);
    if (!body.isNominee) throw new Error('no console');
    return body;
  };
  const asked = async (d: Drive) => (await family(d)).accounts!.map((a) => a.ask?.why ?? null);

  it('⭐ AC9 — account 1 read: nobody is listed; account 2 stops early, then leaves one day, then is whole: the one who paid is confirmed, and only the one who did not is listed', async () => {
    const [m1, m2, m3] = [newNumber(), newNumber(), newNumber()];
    const d = await drive([m1, m2, m3]);
    const bina = await reviewer(d);
    expect(await asked(d)).toEqual(['none', 'none']);

    // 1. Account 1, for all the days. Until it is matched nobody is asked for another file (Trap 12).
    await send(d, 1, file([paid(3, m1)], [0, 16]));
    expect(await asked(d)).toEqual([null, null]);
    await j.match(d);
    expect(await j.confirmed(d)).toEqual([d.contributors[0]]);
    expect([await listed(d), await why(d)]).toEqual([[], 'no_statement']);
    const from = ago[22]!; // seven days before Day 1
    expect(await page(bina, d)).toMatchObject({
      missing_statement: 'after_close', both_accounts_needed: true,
      accounts: [
        { account_rank: 1, label: label(ONE), state: 'covered', ask: null },
        { account_rank: 2, label: label(TWO), state: 'after_close', ask: { from, prints_no_days: false } },
      ],
      statements: [{ account_label: label(ONE), covers: { from: day(0), to: day(16), printed: true } }],
    });
    expect((await family(d)).accounts).toEqual([
      { accountRank: 1, bankName: BANK, accountNumber: ONE, branch: null, ask: null },
      { accountRank: 2, bankName: BANK, accountNumber: TWO, branch: null, ask: { why: 'none', from, printsNoDays: false } },
    ]);

    // 2. Account 2, Days 1 to 10, by its first and last line.
    await send(d, 2, file([[1, 'INTEREST CREDIT', 3], [10, 'INTEREST CREDIT', 4]]));
    await j.match(d);
    expect([await listed(d), await why(d)]).toEqual([[], 'no_statement']);
    expect((await page(bina, d)).accounts[1]).toMatchObject({ state: 'stops_early', stops: { on: day(10), last_day: day(15) }, ask: { from, prints_no_days: true } });
    expect((await family(d)).accounts![1]!.ask).toEqual({ why: 'days', from, printsNoDays: true });

    // 3. Days 12 to 16: one day is left.
    await send(d, 2, file([[12, 'INTEREST CREDIT', 5]], [12, 16]));
    await j.match(d);
    expect([await listed(d), await why(d)]).toEqual([[], 'no_statement']);
    const third = await page(bina, d);
    expect(third).toMatchObject({ missing_statement: 'days_missing', accounts: [{ state: 'covered' }, { state: 'days_missing', gap: { from: day(11), to: day(11) }, ask: { prints_no_days: false } }] });
    const key = `mismatch:${d.poolId}:${d.contributors[1]!}`;
    const caseNow = await bina.caseOf(key);
    expect(caseNow.headers['cache-control']).toBe('no-store');
    expect(ReconciliationCaseDetail.parse(caseNow.json())).toMatchObject({ statements_checked: false, statement_accounts: [{ label: label(ONE), state: 'covered' }, { label: label(TWO), state: 'days_missing' }] });

    // 4. Day 11: member 2 had paid.
    await send(d, 2, file([paid(11, m2)]));
    await j.match(d);
    expect(await j.confirmed(d)).toEqual([d.contributors[0], d.contributors[1]].sort());
    expect(await listed(d)).toEqual([d.contributors[2]]);
    expect(await page(bina, d)).toMatchObject({ missing_statement: null, both_accounts_needed: true, accounts: [{ state: 'covered' }, { state: 'covered', ask: null }] });
    expect(await why(d)).toBe('unresolved_contributions');
    await rejectNow(d, 2);
    expect(await why(d)).toBe('settled');
    expect(await j.state(d)).toBe('settled/settled');
  });

  /** A trustee rejects this member's payment, by the domain's own write: the route asks the clock, and the checking period is still running. */
  async function rejectNow(d: Drive, who: number): Promise<void> {
    await withPariwarScope(app.pool, d.pariwarId, (_db, client) =>
      reconciliation.appendReconciliationReject(client, {
        pariwarId: ids.pariwarId(d.pariwarId), alertId: ids.alertId(d.alertId), actorId: TRUSTEE,
        payload: { poolId: d.poolId, memberId: d.contributors[who]!, alertId: d.alertId, reasonCode: 'no_statement_entry', attestedByActorIds: [TRUSTEE], rejectedAt: new Date().toISOString() },
      }),
    );
  }

  it('⭐ DL1 B — everybody confirmed on account 1: it settles, the page says that no other is needed, and the family is not asked', async () => {
    const m1 = newNumber();
    const d = await drive([m1]);
    await send(d, 1, file([paid(3, m1)], [0, 16]));
    await j.match(d);
    expect(await page(await reviewer(d), d)).toMatchObject({ missing_statement: null, both_accounts_needed: false, accounts: [{ ask: null }, { ask: null }] });
    expect(await asked(d)).toEqual([null, null]);
    expect(await why(d)).toBe('settled');
  });

  it('⭐ … but a member REJECTED before any statement was read is not confirmed: the drive waits, account 2 confirms them, and it settles', async () => {
    const [m1, m2] = [newNumber(), newNumber()];
    const d = await drive([m1, m2]);
    await rejectNow(d, 1);
    await send(d, 1, file([paid(3, m1)], [0, 16]));
    await j.match(d);
    expect([await why(d), await asked(d)]).toEqual(['no_statement', [null, 'none']]);
    await send(d, 2, file([paid(12, m2)], [0, 16]));
    await j.match(d);
    expect(await j.confirmed(d)).toEqual([...d.contributors].sort());
    expect(await why(d)).toBe('settled');
  });

  it('⭐ DL10, DL5 — the same file under both accounts: nobody is listed and nobody is asked; withdrawn as "wrong account", the payment stays confirmed and account 2 is asked for', async () => {
    const [m1, m2] = [newNumber(), newNumber()];
    const d = await drive([m1, m2]);
    const same = file([paid(3, m1)], [0, 16]);
    await send(d, 1, same);
    const second = await send(d, 2, same);
    await j.match(d);
    const bina = await reviewer(d);
    expect([await listed(d), await why(d), await asked(d)]).toEqual([[], 'no_statement', [null, null]]);
    expect(await page(bina, d)).toMatchObject({ missing_statement: 'same_payments', accounts: [{ state: 'same_payments', ask: null }, { state: 'same_payments', ask: null }] });
    expect((await bina.withdrawal(second)).json()).toEqual({ confirmed_payments: 0 });
    expect(said(await bina.withdraw(second, 'wrong_account'))).toBe('201');
    expect(await j.confirmed(d)).toEqual([d.contributors[0]]);
    expect([await listed(d), await asked(d)]).toEqual([[], [null, 'none']]);
    expect(await page(bina, d)).toMatchObject({ missing_statement: 'after_close', accounts: [{ state: 'covered' }, { state: 'after_close' }], statements: [{ withdrawn: { reason_code: 'wrong_account' } }, {}] });
  });

  it('`-746` — on the FIRST day, both accounts’ files, each under its own; after the close one from after it is still needed', async () => {
    const [m1, m2] = [newNumber(), newNumber()];
    const d = await drive([m1, m2], { frozenAgoMs: 60_000, leaveOpen: true });
    expect(await family(d)).toMatchObject({ driveClosed: false, accounts: [{ accountNumber: ONE, ask: null }, { accountNumber: TWO, ask: null }] });
    await send(d, 1, file([paid(16, m1)]));
    await send(d, 2, file([paid(16, m2)]));
    expect((await j.uploads(d)).map((p) => [p['accountRank'], p['coversTo'], p['daysPrinted']])).toEqual([[1, day(16), false], [2, day(16), false]]);
    await j.match(d);
    expect(await j.confirmed(d)).toEqual([...d.contributors].sort());
    await j.close(d);
    expect(await family(d)).toMatchObject({ driveClosed: true });
    const bina = await reviewer(d);
    expect((await page(bina, d)).missing_statement).toBe('after_close');
    expect(await why(d)).toBe('no_statement');
  });

  it('⭐ DL6 — a quiet account: one member of staff says "no deposit", the printed period proves the days, and no second person is asked', async () => {
    const [m1, m2] = [newNumber(), newNumber()];
    const d = await drive([m1, m2]);
    await send(d, 1, file([paid(3, m1)], [0, 16]));
    const quiet = await send(d, 2, file([], [0, 16]), 'fallback');
    await j.match(d);
    expect((await j.uploads(d))[1]).not.toHaveProperty('coversFrom'); // its list brings them
    const bina = await reviewer(d);
    expect([(await page(bina, d)).accounts[1]!.state, await asked(d)]).toEqual(['by_hand', [null, null]]);
    const asha = await officeWorker(app, webauthn, d.pariwarId, 'helpline_operator', 'Asha Helpline');
    expect(said(await asha.send(quiet, { lines: [], no_deposits: true }))).toBe('200 accepted');
    await j.match(d);
    expect(await page(bina, d)).toMatchObject({ missing_statement: null, accounts: [{ state: 'covered' }, { state: 'covered' }] });
    expect(await listed(d)).toEqual([d.contributors[1]]);
  });

  it('AC7 — a list whose file PRINTS that it stops early says so', async () => {
    const d = await drive([newNumber()]);
    const id = await send(d, 2, file([], [0, 9]), 'fallback');
    const asha = await officeWorker(app, webauthn, d.pariwarId, 'helpline_operator', 'Asha Helpline');
    expect((await asha.send(id, { lines: [], no_deposits: true })).json()).toEqual({ outcome: 'stops_early', last_line: day(9), last_day: day(15), printed: true });
  });

  describe('AC2 — which account?', () => {
    it('two accounts at one bank and none named: 400, and nothing is stored; one that is not on the claim: 400', async () => {
      const d = await drive([], { leaveOpen: true });
      const before = j.store.size;
      expect(await j.family(d, file([[16, 'INTEREST CREDIT', 1]]))).toEqual({ status: 400, said: 'reconciliation.account_required' });
      expect(await j.family(d, file([[16, 'INTEREST CREDIT', 1]]), undefined, BANK)).toEqual({ status: 400, said: 'reconciliation.account_required' }); // the bank says nothing here
      const one = await drive([], { banks: [BANK], numbers: [ONE], leaveOpen: true });
      expect(await j.family(one, file([[16, 'INTEREST CREDIT', 1]]), undefined, undefined, 2)).toEqual({ status: 400, said: 'reconciliation.account_not_on_claim' });
      expect([j.store.size, await j.uploads(d), await j.uploads(one)]).toEqual([before, [], []]);
      expect(await j.family(one, file([[16, 'INTEREST CREDIT', 1]]))).toEqual({ status: 200, said: 'parsed' });
      expect((await j.uploads(one))[0]).toMatchObject({ accountRank: 1 }); // the only one: nobody is asked
    });

    it('two banks: the bank’s name says which account, as an app from before sends it', async () => {
      const d = await drive([], { banks: [BANK, 'Canara Bank'], numbers: [ONE, TWO], leaveOpen: true });
      expect(await j.family(d, file([[16, 'INTEREST CREDIT', 1]]), undefined, 'canara  bank')).toEqual({ status: 200, said: 'parsed' });
      expect((await j.uploads(d))[0]).toMatchObject({ accountRank: 2, bankCode: 'Canara Bank' });
    });
  });

  it('⛔ AC5 — staff at two banks read no number, and none is decrypted; the family reads both of its own', async () => {
    const d = await drive([newNumber()], { banks: [BANK, 'Canara Bank'], numbers: [ONE, TWO] });
    const same = await drive([newNumber()]); // the same drive with both accounts at one bank
    const kms = vi.spyOn(app.deps.encryption.kms, 'decryptDek');
    /** How many values are decrypted to draw this drive's page. */
    const decrypts = async (who: OfficeWorker): Promise<number> => {
      const before = kms.mock.calls.length;
      await who.drives();
      return kms.mock.calls.length - before;
    };
    const [bina, atOne] = [await reviewer(d), await reviewer(same)];
    const [two, one] = [await decrypts(bina), await decrypts(atOne)];
    expect(one - two).toBe(2); // the two account numbers, and only where the label needs them
    kms.mockRestore();
    const res = await bina.drives();
    expect(res.body).not.toContain(ONE);
    expect(res.body).not.toContain(TWO);
    expect((await page(bina, d)).accounts.map((a) => a.label)).toEqual([BANK, 'Canara Bank']);
    // … and the case page the same.
    const caseNow = await bina.caseOf(`mismatch:${d.poolId}:${d.contributors[0]!}`);
    expect(caseNow.body).not.toContain(ONE);
    expect(caseNow.body).not.toContain(TWO);
    expect(ReconciliationCaseDetail.parse(caseNow.json()).statement_accounts!.map((a) => a.label)).toEqual([BANK, 'Canara Bank']);
    expect((await family(d)).accounts!.map((a) => [a.bankName, a.accountNumber])).toEqual([[BANK, ONE], ['Canara Bank', TWO]]);
  });

  it('AC8 — an app that does not ask for the accounts gets neither them nor the request; a fault in the request hides it and nothing else', async () => {
    const d = await drive([newNumber()]);
    const older = await family(d, 'banks');
    expect(older).toMatchObject({ banks: [BANK] });
    expect(older).not.toHaveProperty('accounts');
    expect(older).not.toHaveProperty('driveClosed');
    const broken = vi.spyOn(reconciliation, 'readFamilyDriveCoverage').mockRejectedValue(new Error('the database is slow'));
    const got = await family(d).finally(() => broken.mockRestore());
    expect(got).toMatchObject({ driveClosed: true, accounts: [{ accountNumber: ONE, ask: null }, { accountNumber: TWO, ask: null }] });
  });

  it('DL5 — "wrong account" is refused for a claim that has not two', async () => {
    const d = await drive([], { banks: [BANK], numbers: [ONE] });
    expect(await j.family(d, file([[3, 'INTEREST CREDIT', 1]]))).toEqual({ status: 200, said: 'parsed' });
    const id = (await page(await reviewer(d), d)).statements[0]!.statement_event_id;
    expect(said(await (await reviewer(d)).withdraw(id, 'wrong_account'))).toBe('409 statement_not_two_accounts');
  });

  it('⛔ no account number in an event, an audit line or a log, in all of the above', async () => {
    const pariwars = drives.map((d) => d.pariwarId);
    const events = await j.rowsOf<{ t: string }>('SELECT payload::text AS t FROM events_log WHERE pariwar_id = ANY($1::uuid[])', pariwars);
    const audits = app.auditSink.events.filter((e) => e.pariwarId && pariwars.includes(e.pariwarId)).map((e) => JSON.stringify(e));
    expect([events.length, audits.length, logs.length].every((n) => n > 0)).toBe(true);
    for (const text of [...events.map((e) => e.t), ...audits, ...logs]) for (const number of [ONE, TWO]) expect(text.includes(number)).toBe(false);
  });
});
