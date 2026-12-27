// ⛔ Story 7.17 must not change a single answer of `readStatementFile` (its Trap 6). Pinned on the code as it stood BEFORE that story: the outcome, the
// reason, and a hash of every line with its saved id. A change here means that a file reads differently: that needs a new `READER_VERSION`.
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { READER_VERSION, readStatementFile } from '../src/index.js';
import {
  CSV_HEADINGS, PAYMENTS, WRAPS_ABOVE, WRAPS_BELOW, csv, csvFile, csvRows, excelRows, lockExcel, pdf, pdfFile, pdfPages, pdfWithoutHeadings, utf8, workbook,
  type Payment, type PdfShape, type Placed,
} from './support/files.js';

const CONTEXT = { bankName: 'Example Bank', addedOn: '2026-12-31', window: { startInclusive: '2026-12-01', endInclusive: '2026-12-31' } };
const MANY: readonly Payment[] = Array.from({ length: 30 }, (_, i) => ({
  date: `2026-12-${String(i + 1).padStart(2, '0')}`,
  ...(i % 7 === 6 ? { text: 'ATM WDL PATNA', amount: -100 } : { text: `UPI/CR/5${String(10_000_000_000 + i * 7_919)}/MEMBER ${String.fromCharCode(65 + i)}/SBIN/note`, amount: 500 }),
}));
const NEAR: PdfShape['wrap'] = (text) => ({ lines: [text.slice(0, 7), text.slice(7)], on: 0 });
const damaged = (): Uint8Array => {
  const rows = csvRows();
  rows[3]![5] = '1.00';
  return csvFile(rows);
};
const orphan = (): Placed[][] => {
  const pages = pdfPages(MANY, { ...WRAPS_BELOW, perPage: 9 });
  pages[0]!.push({ x: 130, y: 760, text: '512345678999/WHOSE' });
  return pages;
};

const FILES: Readonly<Record<string, () => Uint8Array>> = {
  csv: () => csvFile(csvRows()),
  'csv, many': () => csvFile(csvRows(MANY)),
  'csv, a damaged balance': damaged,
  'csv, no headings': () => utf8(csv(csvRows())),
  'csv, headings only': () => csvFile([]),
  'csv, a channel and no number': () => csvFile(csvRows(PAYMENTS.map((p, i) => (i === 0 ? { ...p, text: 'UPI/CR/RAMESH KUMAR' } : p)))),
  excel: () => workbook({ S: [CSV_HEADINGS, ...excelRows()] }),
  'excel, locked': () => lockExcel(workbook({ S: [CSV_HEADINGS, ...excelRows()] }), 'right'),
  'pdf, above': () => pdfFile(MANY, { ...WRAPS_ABOVE, perPage: 9 }),
  'pdf, below': () => pdfFile(MANY, { ...WRAPS_BELOW, perPage: 9 }),
  'pdf, above, no reference': () => pdfFile(MANY, { ...WRAPS_ABOVE, refColumn: false, perPage: 9 }),
  'pdf, below, no reference': () => pdfFile(MANY, { ...WRAPS_BELOW, refColumn: false, perPage: 9 }),
  'pdf, cut in the middle': () => pdfFile(MANY, { wrap: NEAR }),
  'pdf, one line each': () => pdfFile(PAYMENTS, { wrap: (text) => ({ lines: [text], on: 0 }) }),
  'pdf, a number that is nobody’s': () => pdf(orphan()),
  'pdf, locked': () => pdf(pdfPages(PAYMENTS, WRAPS_BELOW), { lock: { user: 'right', owner: 'o' } }),
  'pdf, headings as shapes': () => pdf(pdfWithoutHeadings(PAYMENTS)),
  'pdf, headings as shapes, newest first': () => pdf(pdfWithoutHeadings(MANY, { newestFirst: true })),
  'pdf, headings as shapes, gaps too even': () => pdf(pdfWithoutHeadings(PAYMENTS, { gap: 9 })),
};

describe('readStatementFile answers as it did before Story 7.17', () => {
  it('on every shape', async () => {
    const answers: Record<string, string> = {};
    for (const [name, file] of Object.entries(FILES)) {
      const got = await readStatementFile({ bytes: file(), context: CONTEXT, passwords: async () => ['wrong', 'right'] });
      answers[name] =
        got.outcome === 'read'
          ? `read ${got.entries.length}/${got.rejected.length} ${got.password ?? '-'} ${createHash('sha256').update(JSON.stringify(got.entries)).digest('hex').slice(0, 16)}`
          : `${got.outcome} ${'reason' in got ? got.reason : ''}`.trim();
    }
    expect(READER_VERSION).toBe('table@1');
    expect(answers).toMatchInlineSnapshot(`
      {
        "csv": "read 8/0 - 4b69c2acf24a790c",
        "csv, a channel and no number": "not_proved payment_number",
        "csv, a damaged balance": "not_proved balance",
        "csv, headings only": "read 0/0 - 4f53cda18c2baa0c",
        "csv, many": "read 30/0 - f2bedb41aaa510ac",
        "csv, no headings": "not_proved no_headings",
        "excel": "read 8/0 - 49d1b64d1b1925d7",
        "excel, locked": "read 8/0 right 49d1b64d1b1925d7",
        "pdf, a number that is nobody’s": "not_proved ambiguous",
        "pdf, above": "read 30/0 - cded3e936f32d25e",
        "pdf, above, no reference": "not_proved ambiguous",
        "pdf, below": "read 30/0 - 67eea5c5ce5f2385",
        "pdf, below, no reference": "not_proved ambiguous",
        "pdf, cut in the middle": "not_proved ambiguous",
        "pdf, headings as shapes": "read 8/0 - 66841a8aecf5297a",
        "pdf, headings as shapes, gaps too even": "not_proved ambiguous",
        "pdf, headings as shapes, newest first": "read 30/0 - e0e8eddf7f1ff670",
        "pdf, locked": "read 8/0 right 7a85f7b75602b149",
        "pdf, one line each": "read 8/0 - ee11600c1399bf26",
      }
    `);
  });
});
