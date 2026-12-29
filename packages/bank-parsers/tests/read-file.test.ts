// Any bank's CSV, text or Excel file: read, or not proved — Story 7.19 (AC3 to AC6). Made-up files in the real shapes.
// ⭐ Every rule of the proof has one file that breaks that rule and no other.
import { describe, expect, it } from 'vitest';

import { bankStatement } from '@twt/domain';

import { readStatementFile, type StatementFileReading } from '../src/index.js';
import {
  CSV_HEADINGS,
  PAYMENTS,
  balances,
  csv,
  csvFile,
  csvRows,
  dMonY,
  dmy,
  excelDate,
  excelRows,
  inr,
  lockExcel,
  lockOldExcel,
  plain,
  utf8,
  workbook,
  type Payment,
} from './support/files.js';

const CONTEXT = { bankName: 'Example Gramin Bank', addedOn: '2026-12-20', window: { startInclusive: '2026-12-01', endInclusive: '2026-12-15' } };
const read = (bytes: Uint8Array, context: Partial<typeof CONTEXT> = {}, passwords?: readonly string[]): Promise<StatementFileReading> =>
  readStatementFile({ bytes, context: { ...CONTEXT, ...context }, ...(passwords ? { passwords: async () => passwords } : {}) });

const NUMBERS = ['512345678901', '512345678902', null, '512345678903', null, '512345678904', null, '512345678905'];
const TYPES = ['credit', 'credit', 'debit', 'credit', 'charge', 'debit', 'credit', 'credit'];
/** What every good file must give, whatever its shape. */
const EXPECTED = PAYMENTS.map((p, i) => ({
  date: p.date,
  amount: Math.round(Math.abs(p.amount) * 100),
  number: NUMBERS[i],
  type: TYPES[i],
  balance: Math.round(balances(PAYMENTS)[i]! * 100),
}));
function lines(reading: StatementFileReading) {
  if (reading.outcome !== 'read') throw new Error(`not read: ${JSON.stringify(reading)}`);
  return reading.entries.map((e) => ({ date: e.transaction_date, amount: e.amount, number: e.transaction_id_utr, type: e.entry_type, balance: e.running_balance }));
}
const notProved = (reason: string) => expect.objectContaining({ outcome: 'not_proved', reason });
/** The plain CSV with one cell, or one line, changed. */
const changed = (change: (rows: string[][]) => void, payments: readonly Payment[] = PAYMENTS): Uint8Array => {
  const rows = csvRows(payments);
  change(rows);
  return csvFile(rows);
};
const after = balances(PAYMENTS);

describe('the shapes real banks use', () => {
  const above = [['EXAMPLE BANK LIMITED'], ['Account Statement from 01/12/2026 to 15/12/2026'], ['Account No', '000012345678'], []];
  const withAmount = (p: Payment, i: number) => ({ p, debit: p.amount < 0 ? -p.amount : null, credit: p.amount > 0 ? p.amount : null, balance: after[i]! });

  it.each<[string, () => Uint8Array]>([
    ['a plain CSV', () => csvFile(csvRows())],
    ['rows above the headings and a footer below', () => utf8(csv([...above, CSV_HEADINGS, ...csvRows(), [], ['This is a computer generated statement, page 1 of 1']]))],
    ['tabs', () => utf8(csv([CSV_HEADINGS, ...csvRows()], '\t'))],
    ['semicolons', () => utf8(csv([CSV_HEADINGS, ...csvRows()], ';'))],
    ['pipes', () => utf8(csv([CSV_HEADINGS, ...csvRows()], '|'))],
    ['UTF-16', () => new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(csv([CSV_HEADINGS, ...csvRows()]), 'utf16le')]))],
    [
      "HDFC's: padded cells, 0.00 for nothing, the number padded to sixteen digits, a two-digit year",
      () =>
        utf8(
          csv([
            ['  Date     ', 'Narration            ', 'Value Dat', 'Debit Amount       ', 'Credit Amount      ', 'Chq/Ref Number   ', 'Closing Balance'],
            ...PAYMENTS.map(withAmount).map(({ p, debit, credit, balance }, i) => {
              const date = dmy(p.date).replace('/2026', '/26');
              return [`  ${date}   `, p.text.replace(/\/\d{12}/, ''), date, `   ${plain(debit ?? 0)}`, `   ${plain(credit ?? 0)} `, `0000${NUMBERS[i] ?? '000000000000'}   `, `  ${plain(balance)}  `];
            }),
          ]),
        ),
    ],
    [
      "Canara's: a time after the date, a value date, lakh commas",
      () =>
        csvFile(
          PAYMENTS.map(withAmount).map(({ p, debit, credit, balance }) => [`${dmy(p.date, '-')} 14:05:09`, dMonY(p.date), '', p.text, '12', debit ? inr(debit) : '', credit ? inr(credit) : '', inr(balance)]),
          ['Txn Date', 'Value Date', 'Cheque No.', 'Description', 'Branch Code', 'Debit', 'Credit', 'Balance'],
        ),
    ],
    [
      'one amount with a Dr / Cr column',
      () => csvFile(PAYMENTS.map((p, i) => [dmy(p.date), p.text, plain(Math.abs(p.amount)), p.amount < 0 ? 'DR' : 'CR', `${plain(after[i]!)}Cr`]), ['Date', 'Particulars', 'Amount', 'Dr/Cr', 'Balance']),
    ],
    [
      'one amount with its Dr / Cr beside it',
      () => csvFile(PAYMENTS.map((p, i) => [dmy(p.date), p.text, `${plain(Math.abs(p.amount))} (${p.amount < 0 ? 'Dr' : 'Cr'})`, plain(after[i]!)]), ['Date', 'Particulars', 'Withdrawal (Dr) / Deposit (Cr)', 'Balance']),
    ],
    ['Excel with number and date cells', () => workbook({ Statement: [...above, CSV_HEADINGS, ...excelRows()] })],
    ["Excel whose dates show the American way (F7)", () => workbook({ Statement: [CSV_HEADINGS, ...excelRows(PAYMENTS, (d) => excelDate(d, 'm/d/yy'))] })],
    ['Excel that counts its days from 1904', () => workbook({ Statement: [CSV_HEADINGS, ...excelRows(PAYMENTS, (d) => excelDate(d, 'dd/mm/yyyy', true))] }, { date1904: true })],
    ['Excel with texts', () => workbook({ Statement: [CSV_HEADINGS, ...csvRows()] })],
    ["Indian Bank's: a balance with a third decimal and CR", () => workbook({ S: [CSV_HEADINGS, ...excelRows().map((r, i) => [...r.slice(0, 5), `${after[i]!.toFixed(3)} CR`])] })],
    ["SBI's: a text broken inside its cell", () => workbook({ S: [CSV_HEADINGS, ...excelRows().map((r) => [r[0]!, String(r[1]).replace(/(\d{12}\/\w{3})/, '$1\n'), ...r.slice(2)])] })],
    ['the old .xls', () => workbook({ Statement: [CSV_HEADINGS, ...excelRows()] }, { bookType: 'biff8' })],
    ['an HTML table called .xls', () => workbook({ Statement: [CSV_HEADINGS, ...csvRows()] }, { bookType: 'html' })],
    ['a second sheet without a statement', () => workbook({ Notes: [['Terms and conditions']], Statement: [CSV_HEADINGS, ...excelRows()] })],
  ])('%s', async (_name, file) => {
    expect(lines(await read(file()))).toEqual(EXPECTED);
  });

  it('newest first: the lines in the order of the file', async () => {
    expect(lines(await read(csvFile(csvRows().reverse())))).toEqual([...EXPECTED].reverse());
  });

  it('every line it gives is a valid canonical row, with the bank by its name', async () => {
    const reading = await read(csvFile(csvRows()));
    if (reading.outcome !== 'read') throw new Error('not read');
    for (const entry of reading.entries) expect(() => bankStatement.BankStatementEntry.parse(entry)).not.toThrow();
    expect(new Set(reading.entries.map((e) => [e.bank_code, e.parser_version].join()))).toEqual(new Set(['Example Gramin Bank,table@2']));
    expect(reading.entries[0]).toMatchObject({ sender_vpa: 'ramesh@oksbi', sender_name: 'RAMESH KUMAR' });
    expect(reading.rejected).toEqual([]);
  });

  it('the cells are kept as they were, a formula included: nothing here works one out', async () => {
    for (const text of ['=HYPERLINK("http://x")', '+1+1', '@SUM(A1)']) {
      const reading = await read(changed((r) => (r[2]![1] = text)));
      if (reading.outcome !== 'read') throw new Error('not read');
      expect(reading.entries[2]).toMatchObject({ description: text });
      expect(reading.entries[2]!.raw_row).toContain(text);
    }
  });

  it('a latin1 file keeps the payer’s name', async () => {
    const bytes = Buffer.from(new TextDecoder().decode(changed((r) => (r[0]![1] = 'UPI/CR/512345678901/JOSÉ KUMAR/SBIN'))), 'latin1');
    expect(await read(new Uint8Array(bytes))).toMatchObject({ outcome: 'read', entries: expect.arrayContaining([expect.objectContaining({ sender_name: 'JOSÉ KUMAR' })]) });
  });

  it('two readings of one file give the same lines and the same ids', async () => {
    const [a, b] = await Promise.all([read(workbook({ S: [CSV_HEADINGS, ...excelRows()] })), read(workbook({ S: [CSV_HEADINGS, ...excelRows()] }))]);
    expect(a).toEqual(b);
  });

  it('the transaction date, not the value date beside it (F5), whichever comes first', async () => {
    const rows = csvRows().map((r) => [r[0]!, '01/11/2026', ...r.slice(1)]);
    const [, ...rest] = CSV_HEADINGS;
    expect(lines(await read(csvFile(rows, ['Transaction Date', 'Value Date', ...rest])))).toEqual(EXPECTED);
    expect(lines(await read(csvFile(rows.map(([a, b, ...r]) => [b!, a!, ...r]), ['Value Date', 'Transaction Date', ...rest])))).toEqual(EXPECTED);
    expect(lines(await read(csvFile(rows.map(([a, b, ...r]) => [b!, a!, ...r]), ['Value Date', 'Date', ...rest])))).toEqual(EXPECTED);
    expect(lines(await read(csvFile(csvRows(), ['Value Date', ...rest])))).toEqual(EXPECTED);
  });
});

describe('the proof: what each rule refuses', () => {
  it('no headings, or two columns that claim one role', async () => {
    expect(await read(csvFile(csvRows(), ['A', 'B', 'C', 'D', 'E', 'F']))).toEqual(notProved('no_headings'));
    expect(await read(utf8('hello, this is not a statement'))).toEqual(notProved('no_headings'));
    expect(await read(csvFile(csvRows().map((r) => [...r, r[5]!]), [...CSV_HEADINGS, 'Available Balance']))).toEqual(notProved('ambiguous'));
    expect(await read(csvFile(csvRows().map((r) => [...r, r[4]!]), [...CSV_HEADINGS, 'Deposit']))).toEqual(notProved('ambiguous'));
  });

  it('rule 1: a balance that does not follow, or is missing', async () => {
    expect(await read(changed((r) => (r[3]![4] = '501.00')))).toEqual(notProved('balance'));
    expect(await read(changed((r) => (r[3]![5] = '')))).toEqual(notProved('balance'));
    expect(await read(changed((r) => r.splice(4, 1)))).toEqual(notProved('balance')); // a line in the middle left out
  });

  it('rule 1: signs are kept — a reversal printed as a negative withdrawal (F4), and an overdrawn balance', async () => {
    const payments: Payment[] = [
      { date: '2026-12-02', text: 'ATM WDL', amount: -1_500 },
      { date: '2026-12-03', text: 'ATM WDL REVERSED', amount: 1_500 },
      { date: '2026-12-04', text: 'UPI/CR/512345678901/RAM', amount: 500 },
    ];
    const rows = csvRows(payments);
    rows[0]![5] = '500.00 Dr';
    rows[1]!.splice(3, 2, '-1500.00', '');
    const got = lines(await read(csvFile(rows)));
    expect(got.map((l) => [l.type, l.amount, l.balance])).toEqual([
      ['debit', 150_000, -50_000],
      ['reversal', 150_000, 100_000],
      ['credit', 50_000, 150_000],
    ]);
  });

  it('rule 2: the printed opening and closing balances', async () => {
    const file = (opening: string, closing: string): Uint8Array => utf8(csv([['Opening Balance as on 01/12/2026', opening], CSV_HEADINGS, ...csvRows(), ['', 'Closing Balance', '', '', '', closing]]));
    const last = plain(after[after.length - 1]!);
    expect(lines(await read(file('1,000.00', last)))).toEqual(EXPECTED);
    expect(await read(file('900.00', last))).toEqual(notProved('balance')); // the first line was left out
    expect(await read(file('1,000.00', '99.00'))).toEqual(notProved('balance')); // the last one was
  });

  it('rule 2: an opening balance on a dated line of its own is no payment', async () => {
    const rows = [[dmy('2026-12-01'), 'OPENING BALANCE', '', '', '', '1000.00'], ...csvRows()];
    const reading = await read(csvFile(rows));
    expect(lines(reading)).toEqual(EXPECTED);
    expect(reading).toMatchObject({ rejected: [] });
  });

  it('rule 3: a line with an amount that could not be read, at the END where no balance shows it', async () => {
    const slipped = (cell: number, value: string): Uint8Array =>
      changed((r) => {
        r[7]![cell] = value;
      });
    expect(await read(slipped(0, 'soon'))).toEqual(notProved('line_unread'));
    expect(await read(slipped(0, ''))).toEqual(notProved('line_unread'));
    expect(await read(slipped(4, '5OO.00'))).toEqual(notProved('line_unread'));
    expect(await read(slipped(3, '500.00'))).toEqual(notProved('line_unread')); // money in and out at once
    expect(await read(csvFile([...csvRows(), ['14/12/2026 x', 'UPI/CR/512345678909/X', '', '', '500.00', '3074.05']]))).toEqual(notProved('line_unread'));
  });

  it('rule 3: a totals line is no payment, when its amounts ARE the sums', async () => {
    const totals = (debit: string, credit: string): Uint8Array => csvFile([...csvRows(), ['', 'TOTAL', '', debit, credit, '']]);
    expect(lines(await read(totals('438.20', '2012.25')))).toEqual(EXPECTED);
    expect(await read(totals('438.20', '2512.25'))).toEqual(notProved('line_unread'));
  });

  it("rule 3: Axis's little table of charges below the statement is not part of it; a line that only slipped is", async () => {
    const charges = ['Dec-26', '01-12-26', 'SMS Charges', '15.00', '15.00'];
    const under = (...rows: string[][]): Uint8Array => csvFile([...csvRows(), ...rows]);
    expect(lines(await read(under(['', '', '', '', '', ''], ['Period', 'Recover Date', 'Charge Type', 'Total(RS).', 'Charges(RS).'], charges)))).toEqual(EXPECTED);
    expect(await read(under(['', '', '', '', '', ''], charges))).toEqual(notProved('line_unread'));
    expect(await read(under(['Period', 'Recover Date', 'Charge Type', 'Total(RS).', 'Charges(RS).'], charges))).toEqual(notProved('line_unread'));
  });

  it('rule 3: a second table with other headings', async () => {
    expect(await read(csvFile([...csvRows(), [], ['Date', 'Particulars', 'Withdrawal', 'Deposit', 'Balance'], ['14/12/2026', 'x', '', '5.00', '5.00']]))).toEqual(notProved('ambiguous'));
    expect(lines(await read(csvFile([...csvRows().slice(0, 4), CSV_HEADINGS, ...csvRows().slice(4)])))).toEqual(EXPECTED); // the same ones again
  });

  it('rule 4: a day after the file was added, and more than 366 days', async () => {
    expect(await read(csvFile(csvRows()), { addedOn: '2026-12-13' })).toEqual(notProved('dates'));
    expect(lines(await read(csvFile(csvRows()), { addedOn: '2026-12-14' }))).toEqual(EXPECTED);
    const old = (date: string): Uint8Array => csvFile(csvRows([{ ...PAYMENTS[0]!, date }, ...PAYMENTS.slice(1)]));
    expect(await read(old('2025-12-12'))).toEqual(notProved('dates'));
    expect((await read(old('2025-12-13'))).outcome).toBe('read');
  });

  it('rule 4: printed month first, 1 to 12 December (F19): all in the past, all within a year', async () => {
    const payments = PAYMENTS.slice(0, 7); // to 12 December
    const american = (iso: string): string => `${iso.slice(5, 7)}/${iso.slice(8)}/${iso.slice(0, 4)}`;
    expect(await read(csvFile(csvRows(payments, american)))).toEqual(notProved('dates'));
    expect((await read(csvFile(csvRows(payments)))).outcome).toBe('read');
    // An Excel date is read from its value: nothing to doubt.
    expect((await read(workbook({ S: [CSV_HEADINGS, ...excelRows(payments, (d) => excelDate(d, 'm/d/yy'))] }))).outcome).toBe('read');
  });

  it("rule 5 (DL2): a deposit in the drive's days that names a channel and shows no number", async () => {
    const lost = changed((r) => (r[0]![1] = 'UPI/CR/RAMESH KUMAR/SBIN'));
    expect(await read(lost)).toEqual(notProved('payment_number'));
    expect((await read(lost, { window: { startInclusive: '2026-12-03', endInclusive: '2026-12-15' } })).outcome).toBe('read'); // before the drive
    expect((await read(changed((r) => (r[5]![1] = 'UPI/DR/KIRANA STORE')))).outcome).toBe('read'); // money out
    expect((await read(changed((r) => (r[0]![1] = 'CASH DEPOSIT RAMESH')))).outcome).toBe('read'); // no channel named
    // The channel stands under a heading we do not know, and the number with it: nothing of either is in the text we read.
    const apart = csvRows().map((r) => [r[0]!, r[1]!.startsWith('UPI') ? r[1]! : '', 'x', ...r.slice(2)]);
    expect(await read(csvFile(apart, ['Txn Date', 'Info', ...CSV_HEADINGS.slice(1)]))).toEqual(notProved('payment_number'));
  });

  /** The first deposit's text and reference. */
  const deposit = (text: string, ref = ''): Uint8Array => changed((r) => r[0]!.splice(1, 2, text, ref));
  const BEFORE = { window: { startInclusive: '2026-12-10', endInclusive: '2026-12-15' } };

  it('AC6 (Story 7.24): a NEFT deposit is saved with its 16-character number: in the text, in the reference column, and with the channel in a column of its own', async () => {
    for (const [text, ref] of [['NEFT CR-SBIN526010123456-RAMESH', ''], ['NEFT CR RAMESH', '123456789AB12345'], ['NEFT RTGS RAMESH ABCDE12345678901', '']] as const) {
      const number = /[A-Z0-9]*\d{5}$/.exec(ref === '' ? text.replace('-RAMESH', '') : ref)![0];
      expect(lines(await read(deposit(text, ref)))[0]).toMatchObject({ number, type: 'credit' });
    }
    const own = csvRows().map((r, i) => (i === 0 ? [r[0]!, 'NEFT', 'RAMESH KUMAR fee', 'SBIN526010123456', ...r.slice(3)] : [r[0]!, '', ...r.slice(1)]));
    expect(lines(await read(csvFile(own, ['Txn Date', 'Channel', ...CSV_HEADINGS.slice(1)])))[0]).toMatchObject({ number: 'SBIN526010123456', type: 'credit' });
  });

  it('⛔ AC6: in the drive’s days, a deposit whose only number is a 16-character word on a line that does not say NEFT sends the file to staff; outside them the line gets none', async () => {
    for (const [text, ref] of [['UPI/CR/RAMESH/SBIN526010123456', ''], ['IMPS RAMESH', 'SBIN526010123456'], ['RTGS RAMESH', 'SBIN526010123456'], ['CASH DEPOSIT RAMESH', 'SBIN526010123456']] as const) {
      expect(await read(deposit(text, ref)), text).toEqual(notProved('payment_number'));
      expect(lines(await read(deposit(text, ref), BEFORE))[0], text).toMatchObject({ number: null, type: 'credit' });
    }
    // Money out may carry such ids, and a masked card number is none.
    expect((await read(changed((r) => (r[2]![2] = 'SBIN526010123456')))).outcome).toBe('read');
    expect((await read(deposit('CASH DEPOSIT RAMESH', '123456XXXXXX1234'))).outcome).toBe('read');
  });

  it('⛔ AC6: two different 16-character numbers, in the column and right after NEFT', async () => {
    expect(await read(deposit('NEFT/SBIN526010123456/RAMESH', '123456789AB12345'))).toEqual(notProved('payment_number'));
    expect(await read(deposit('NEFT CR RAMESH'))).toEqual(notProved('payment_number'));
  });

  it('rule 5: two different numbers on a deposit in the drive; anywhere else the line only gets none', async () => {
    const two = (row: number): Uint8Array => changed((r) => (r[row]![1] = 'UPI/RAMESH/512345678901/512345678999'));
    expect(await read(two(0))).toEqual(notProved('payment_number'));
    expect(lines(await read(two(5)))[5]).toMatchObject({ number: null, type: 'debit' });
    expect(lines(await read(two(0), { window: { startInclusive: '2026-12-10', endInclusive: '2026-12-15' } }))[0]).toMatchObject({ number: null });
  });

  it('a file with one line: its headings and its printed balances are all there is', async () => {
    const one = csvFile(csvRows(PAYMENTS.slice(0, 1)));
    expect(lines(await read(one))).toEqual(EXPECTED.slice(0, 1));
    expect(await read(utf8(`Opening Balance,900.00\r\n${new TextDecoder().decode(one)}`))).toEqual(notProved('balance'));
  });

  it('two sheets with statements', async () => {
    expect(await read(workbook({ A: [CSV_HEADINGS, ...excelRows()], B: [CSV_HEADINGS, ...excelRows()] }))).toEqual(notProved('ambiguous'));
    expect((await read(workbook({ A: [CSV_HEADINGS], B: [CSV_HEADINGS, ...excelRows()] }))).outcome).toBe('read');
  });

  it('an Excel amount that is no whole number of paise', async () => {
    const rows = excelRows(PAYMENTS.slice(0, 1));
    rows[0]![4] = 500.005;
    expect(await read(workbook({ S: [CSV_HEADINGS, ...rows] }))).toEqual(notProved('line_unread'));
    rows[0]![4] = 0.1 + 0.2; // what a sum leaves behind
    expect((await read(workbook({ S: [CSV_HEADINGS, ...rows] }))).outcome).toBe('read');
  });

  it('headings and no payments: read, with nothing in it', async () => {
    expect(await read(csvFile([]))).toMatchObject({ outcome: 'read', entries: [] });
  });

  it('a dated line without an amount is set aside, by name', async () => {
    const rows = csvRows();
    rows.splice(2, 0, [dmy('2026-12-03'), 'STATEMENT FREQUENCY CHANGED', '', '', '', '']);
    const reading = await read(csvFile(rows));
    expect(lines(reading)).toEqual(EXPECTED);
    expect(reading).toMatchObject({ rejected: [{ rowIndex: 3, reason: 'missing-amount' }] });
  });
});

describe('code review of 2026-12-27: what the proof let through', () => {
  const withPrinted = (above: readonly (readonly string[])[], rows: readonly (readonly string[])[], below: readonly (readonly string[])[] = []): Uint8Array =>
    utf8(csv([...above, CSV_HEADINGS, ...rows, ...below]));
  const slippedPayment = ['soon', 'UPI/CR/512345678909/X', '', '', '500.00', '3074.05'];

  it('totals under the wrong column, with the closing balance beside them or not', async () => {
    const totals = (debit: string, credit: string, balance = ''): Uint8Array => csvFile([...csvRows(), ['', 'TOTAL', '', debit, credit, balance]]);
    expect(await read(totals('2012.25', '438.20'))).toEqual(notProved('line_unread'));
    expect(await read(totals('2012.25', '438.20', '2574.05'))).toEqual(notProved('line_unread'));
    expect(lines(await read(totals('438.20', '2012.25', '2574.05')))).toEqual(EXPECTED);
  });

  it('a blank line and three short words do not hide the rest of the file', async () => {
    const under = (...rows: string[][]): Promise<StatementFileReading> => read(csvFile([...csvRows(), ...rows]));
    const blank = ['', '', '', '', '', ''];
    const charges = [['Period', 'Recover Date', 'Charge Type', 'Total(RS).', 'Charges(RS).'], ['Dec-26', '01-12-26', 'SMS Charges', '15.00', '15.00']];
    expect(await under(blank, ['Page', 'Branch', 'Name'], slippedPayment)).toEqual(notProved('line_unread'));
    expect(await under(blank, charges[0]!, slippedPayment)).toEqual(notProved('line_unread')); // a balance, under none of that table's headings
    expect(await under(blank, charges[0]!, [...slippedPayment.slice(0, 5), ''])).toEqual(notProved('line_unread')); // no balance, but a payment number
    expect(await under(blank, ...charges, blank, slippedPayment)).toEqual(notProved('line_unread')); // that table has ended
    expect(lines(await under(blank, ...charges, blank, ['Legends', 'ICONN', 'Internet banking']))).toEqual(EXPECTED);
  });

  it('one payment without a balance: the printed opening and closing balances are asked', async () => {
    const row = csvRows(PAYMENTS.slice(0, 1)).map((r) => [...r.slice(0, 5), '']);
    const file = (closing: string): Uint8Array => withPrinted([['Opening Balance', '1000.00']], row, [['', 'Closing Balance', '', '', '', closing]]);
    expect(lines(await read(file('1500.00')))).toMatchObject([{ amount: 50_000, balance: null }]);
    expect(await read(file('1600.00'))).toEqual(notProved('balance'));
  });

  it('a printed balance without decimals counts; the day beside it does not', async () => {
    for (const [good, bad] of [
      [['Opening Balance', '1000'], ['Opening Balance', '900']],
      [['Opening Balance as on 01/12/2026', '1,000'], ['Opening Balance as on 01/12/2026', '900']],
      [['Opening Balance as on 1 Dec 2026: Rs. 1000'], ['Opening Balance as on 1 Dec 2026: Rs. 900']],
      [['Opening Balance : 1000 Cr'], ['Opening Balance : 1000 Dr']],
    ] as const) {
      expect(lines(await read(withPrinted([good], csvRows())))).toEqual(EXPECTED);
      expect(await read(withPrinted([bad], csvRows()))).toEqual(notProved('balance'));
    }
    expect(lines(await read(withPrinted([], csvRows(), [['Closing balance includes funds on hold; call 1800 220 or write to us']])))).toEqual(EXPECTED);
  });

  it('a printed balance that agrees does not hide one that does not; the balances carried over a page do agree', async () => {
    expect(await read(withPrinted([['Opening Balance', '1000.00'], ['Opening Balance', '900.00']], csvRows()))).toEqual(notProved('balance'));
    const last = plain(after.at(-1)!);
    expect(await read(withPrinted([], csvRows(), [['', 'Closing Balance', '', '', '', last], ['', 'Closing Balance', '', '', '', '99.00']]))).toEqual(notProved('balance'));
    const carried = [...csvRows().slice(0, 4), ['', 'Carried Forward', '', '', '', plain(after[3]!)], ['', 'Brought Forward', '', '', '', plain(after[3]!)], ...csvRows().slice(4)];
    expect(lines(await read(withPrinted([['Opening Balance', '1000.00']], carried, [['', 'Closing Balance', '', '', '', last]])))).toEqual(EXPECTED);
  });

  it('⛔ "Opening Balance" in a member’s note: the first payment into an empty account is still a payment', async () => {
    const text = 'UPI/CR/512345678901/RAMESH/Opening Balance';
    expect(lines(await read(csvFile([['02/12/2026', text, '', '', '500.00', '500.00']])))).toMatchObject([{ amount: 50_000, number: '512345678901' }]);
    expect(lines(await read(csvFile([['02/12/2026', 'CASH DEPOSIT Opening Balance', '', '', '500.00', '500.00']])))).toMatchObject([{ amount: 50_000 }]);
    for (const own of ['OPENING BALANCE', 'BALANCE B/F', 'By Opening Balance as on 02/12/2026']) {
      expect(lines(await read(csvFile([['02/12/2026', own, '', '', '1000.00', '1000.00'], ...csvRows()])))).toEqual(EXPECTED);
    }
    // In a longer file the note says nothing about the file's own balances, and a payment that lost its date is not taken for one.
    expect(lines(await read(changed((r) => (r[4]![1] = 'SMS CHARGES Closing Balance 77.00'))))).toEqual(EXPECTED);
    expect(await read(csvFile([...csvRows(), ['', text.replace('678901', '678909'), '', '', '500.00', '']]))).toEqual(notProved('line_unread'));
  });

  it('an amount that says Cr beside a column that says Dr', async () => {
    const file = (amount: string, side: string): Uint8Array => csvFile([['02/12/2026', 'CASH', amount, side, '1500.00']], ['Date', 'Particulars', 'Amount', 'Dr/Cr', 'Balance']);
    expect(await read(file('500.00 Cr', 'DR'))).toEqual(notProved('line_unread'));
    expect(await read(file('500.00 Dr', 'CR'))).toEqual(notProved('line_unread'));
    expect(lines(await read(file('500.00 Cr', 'CR')))).toMatchObject([{ type: 'credit' }]);
  });

  it('a second sheet whose dates cannot be read is a second sheet', async () => {
    const odd = [['soon', 'UPI/CR/512345678909/X', null, null, 500, 3074.05]];
    expect(await read(workbook({ A: [CSV_HEADINGS, ...excelRows()], B: [CSV_HEADINGS, ...odd] }))).toEqual(notProved('ambiguous'));
    expect(lines(await read(workbook({ A: [CSV_HEADINGS, ...excelRows()], B: [CSV_HEADINGS, ['', 'No transactions', null, null, null, null]] })))).toEqual(EXPECTED);
  });
});

describe('second code review of 2026-12-27', () => {
  const rest = [['03/12/2026', 'UPI/CR/512345678909/X', null, null, 500, 3074.05]];

  it('⛔ a sheet, or a second HTML table, with payments and no headings may be the rest of the statement', async () => {
    const sheets = { A: [CSV_HEADINGS, ...excelRows()], B: rest };
    expect(await read(workbook(sheets))).toEqual(notProved('ambiguous'));
    const table = (rows: readonly (readonly (string | number | null)[])[]): string => `<table>${rows.map((r) => `<tr>${r.map((c) => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
    expect(await read(utf8(`<html><body>${table([CSV_HEADINGS, ...csvRows()])}${table([['03/12/2026', 'UPI/CR/512345678909/X', '', '', '500.00', '3074.05']])}</body></html>`))).toEqual(notProved('ambiguous'));
    expect(lines(await read(utf8(`<html><body>${table([CSV_HEADINGS, ...csvRows()])}</body></html>`)))).toEqual(EXPECTED);
    expect(lines(await read(workbook({ A: [CSV_HEADINGS, ...excelRows()], B: [['Statement date', '01/12/2026'], ['Branch', 'PATNA', 'Cleared balance', 2574.05]] })))).toEqual(EXPECTED);
  });

  it('⛔ a payment above the headings is not dropped; a page head with a date and a balance is not one', async () => {
    const above = ['01/12/2026', 'UPI/CR/512345678909/X', '', '', '500.00', '1000.00'];
    expect(await read(utf8(csv([above, CSV_HEADINGS, ...csvRows()])))).toEqual(notProved('ambiguous'));
    expect(lines(await read(utf8(csv([['01/12/2026', 'Balance as on', '', '', '', '1000.00'], CSV_HEADINGS, ...csvRows()]))))).toEqual(EXPECTED);
  });

  it('⛔ a chain that follows only backwards in time: equal deposits under the debit heading', async () => {
    const rows = [2, 3, 4].map((day, i) => [`0${day}/12/2026`, 'CASH', '', '500.00', '', `${1500 + 500 * i}.00`]);
    expect(await read(csvFile(rows))).toEqual(notProved('balance'));
  });

  it('⛔ a last line whose amount slipped out of its columns', async () => {
    expect(await read(csvFile([...csvRows(), ['14/12/2026', 'CASH', '', '', '', '', '500.00', '3074.05']], ))).toEqual(notProved('line_unread'));
    expect(lines(await read(csvFile([...csvRows(), ['14/12/2026', 'CHEQUE BOOK ISSUED', '004512', '', '', '']])))).toEqual(EXPECTED);
  });

  it('⛔ whole rupees are payments too: above the headings, slipped out of their column, on a second table', async () => {
    const above = ['01/12/2026', 'UPI/CR/512345678909/X', '', '', '500', '1000'];
    expect(await read(utf8(csv([above, CSV_HEADINGS, ...csvRows()])))).toEqual(notProved('ambiguous'));
    expect(await read(csvFile([...csvRows(), ['14/12/2026', 'CASH', '', '', '', '', '500', '3074']]))).toEqual(notProved('line_unread'));
    const table = (rows: readonly (readonly string[])[]): string => `<table>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    expect(await read(utf8(`<html><body>${table([CSV_HEADINGS, ...csvRows()])}${table([['03/12/2026', 'UPI/CR/512345678909/X', '', '', '500', '3074']])}</body></html>`))).toEqual(notProved('ambiguous'));
  });

  it('a bank’s summary is not a payment: above the headings, or on a sheet or table of its own', async () => {
    const summary = ['01/12/2026', 'XX1234', '1000.00', '0.00', '500.00', '1500.00'];
    expect(lines(await read(utf8(csv([summary, CSV_HEADINGS, ...csvRows()]))))).toEqual(EXPECTED);
    const balancesSheet = [['As on', 'Available', 'Ledger'], ['01/12/2026', 2000, 2000]];
    expect(lines(await read(workbook({ A: [CSV_HEADINGS, ...excelRows()], B: balancesSheet })))).toEqual(EXPECTED);
  });

  it('⛔ a continuation sheet whose text holds no digit is still a continuation', async () => {
    for (const text of ['CASH DEPOSIT', 'UPI-RAMESH KUMAR-ramesh@oksbi']) {
      expect(await read(workbook({ A: [CSV_HEADINGS, ...excelRows()], B: [['15/12/2026', text, '512345678999', null, 500, 3574.05]] }))).toEqual(notProved('ambiguous'));
    }
  });

  it('a serial number or a branch code beside a row with no amount is no slipped amount', async () => {
    const headings = ['S No', ...CSV_HEADINGS];
    const rows = csvRows().map((r, i) => [String(i + 1), ...r]);
    expect(lines(await read(csvFile([...rows, ['9', '14/12/2026', 'CHEQUE BOOK ISSUED', '', '', '', '']], headings)))).toEqual(EXPECTED);
  });

  it('two amount columns: a Cr under the debit heading is not read', async () => {
    expect(await read(changed((r) => (r[2]![3] = '300.00 Cr')))).toEqual(notProved('line_unread'));
  });
});

describe('the words beside a payment do not change what it is (DL10)', () => {
  it.each(['Sahyog fee', 'refund', 'return', 'charges', 'GST'])('"%s" beside a payment number: a credit', async (word) => {
    const file = changed((r) => (r[0]![1] = `UPI/CR/512345678901/RAMESH/${word}`));
    expect(lines(await read(file))[0]).toMatchObject({ type: 'credit', number: '512345678901' });
  });
  it('without a number the words still count, and a NEFT number is a number', async () => {
    const typed = async (text: string) => lines(await read(changed((r) => (r[6]![1] = text))))[6]!.type;
    expect(await Promise.all(['SMS CHARGE REFUND', 'FEE WAIVED', 'NEFT CR-SBIN526010123456-RAM fee'].map(typed))).toEqual(['reversal', 'charge', 'credit']);
  });
});

describe('locked files, and files that are no statement', () => {
  const xlsx = workbook({ S: [CSV_HEADINGS, ...excelRows()] });
  const xls = workbook({ S: [CSV_HEADINGS, ...excelRows()] }, { bookType: 'biff8' });

  it.each<[string, () => Uint8Array]>([
    ['.xlsx', () => lockExcel(xlsx, 'MADEUP 1987')],
    ['.xls', () => lockOldExcel(xls, 'MADEUP 1987')],
  ])('a locked %s: asked for once, the second password opens it, a wrong one does not', async (_name, make) => {
    const file = make();
    expect(await read(file)).toEqual({ outcome: 'locked' });
    expect(await read(file, {}, ['madeup 1987'])).toEqual({ outcome: 'locked' });
    const opened = await read(file, {}, ['nope', 'MADEUP 1987']);
    expect(lines(opened)).toEqual(EXPECTED);
    expect(opened).toMatchObject({ password: 'MADEUP 1987' });
  });

  it('⛔ asks for no password when the file is not locked', async () => {
    let asked = 0;
    const reading = await readStatementFile({ bytes: xlsx, context: CONTEXT, passwords: async () => ((asked += 1), ['x']) });
    expect([asked, reading.outcome, 'password' in reading && reading.password]).toEqual([0, 'read', null]);
  });

  it('a locked file that opens and does not prove itself keeps the password that opened it', async () => {
    const rows = excelRows();
    rows[3]![5] = 1;
    expect(await read(lockExcel(workbook({ S: [CSV_HEADINGS, ...rows] }), 'x'), {}, ['x'])).toEqual({ outcome: 'not_proved', reason: 'balance', password: 'x' });
  });

  it('a picture, and a locked file that holds no workbook, are refused', async () => {
    expect(await read(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toEqual({ outcome: 'refused', reason: 'picture' });
    const word = lockExcel(new Uint8Array(Buffer.from('PK\x03\x04 word/document.xml, not a workbook', 'latin1')), 'x');
    expect(await read(word)).toEqual({ outcome: 'locked' });
    expect(await read(word, {}, ['x'])).toEqual({ outcome: 'refused', reason: 'other' });
  });
});
