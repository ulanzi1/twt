// ⛔ Story 7.17 must not change a single answer of `readStatementFile` (its Trap 6). Pinned on the code as it stood BEFORE that story: the outcome, the
// reason, and two hashes of the lines. The first leaves out the saved id and the version: a change there means that a file reads differently, and needs a
// new `READER_VERSION`. The second holds them, so it moves with every new version. ⭐ Story 7.24 (`table@2`): the first ones were pinned on the code before
// it, and none of them moved.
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

const hashOf = (value: unknown): string => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

describe('readStatementFile answers as it did before Story 7.17', () => {
  it('on every shape', async () => {
    const answers: Record<string, string> = {};
    for (const [name, file] of Object.entries(FILES)) {
      const got = await readStatementFile({ bytes: file(), context: CONTEXT, passwords: async () => ['wrong', 'right'] });
      answers[name] =
        got.outcome === 'read'
          ? `read ${got.entries.length}/${got.rejected.length} ${got.password ?? '-'} ${hashOf(got.entries.map((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== 'entry_id' && key !== 'parser_version'))))} ${hashOf(got.entries)}`
          : `${got.outcome} ${'reason' in got ? got.reason : ''}`.trim();
    }
    expect(READER_VERSION).toBe('table@2');
    expect(answers).toMatchInlineSnapshot(`
      {
        "csv": "read 8/0 - 8428b3238bbb3d10 f277de46c5299cc1",
        "csv, a channel and no number": "not_proved payment_number",
        "csv, a damaged balance": "not_proved balance",
        "csv, headings only": "read 0/0 - 4f53cda18c2baa0c 4f53cda18c2baa0c",
        "csv, many": "read 30/0 - 8d9de1da69052b29 5df745ed9ba2759a",
        "csv, no headings": "not_proved no_headings",
        "excel": "read 8/0 - 201c2fba3b70fcd5 9dd828685efd74f2",
        "excel, locked": "read 8/0 right 201c2fba3b70fcd5 9dd828685efd74f2",
        "pdf, a number that is nobody’s": "not_proved ambiguous",
        "pdf, above": "read 30/0 - d1bd5a32f8387ade c39e8b5cfbf4492a",
        "pdf, above, no reference": "not_proved ambiguous",
        "pdf, below": "read 30/0 - 65d90cb8677e29ea 4c75326cdadf043d",
        "pdf, below, no reference": "not_proved ambiguous",
        "pdf, cut in the middle": "not_proved ambiguous",
        "pdf, headings as shapes": "read 8/0 - b07437d53c9ff0d6 5cc13d0b1157daaa",
        "pdf, headings as shapes, gaps too even": "not_proved ambiguous",
        "pdf, headings as shapes, newest first": "read 30/0 - 8f107ac5222ea802 5b2e08ad3c1661f5",
        "pdf, locked": "read 8/0 right 51c56b22c3162e61 ffd4436ba2121665",
        "pdf, one line each": "read 8/0 - 1c7e931f88861dcf 25bacf33d0fcfee1",
      }
    `);
  });
});
