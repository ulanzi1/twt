// Story 7.23 (AC10) — run INSIDE the api image (`node --import tsx /check/probe-scanner.mts answers|stopped`): the api's own code asks the REAL file scanner,
// which has the settings of infra/dokploy/compose.yaml. Both ways: what must be refused is refused, and what families send passes, locked files too. It also
// refuses the order to shut down.
// Ends with code 1 when one answer is not the right one.
//
// ⛔ The harmless test text all scanners know (EICAR) stands here in three pieces: written whole, an antivirus program on a developer's machine removes this file.
// ⛔ Nothing here comes from a real statement; the files are made here, the statements by packages/bank-parsers' own test helper.

import { connect } from 'node:net';
import { crc32, deflateRawSync, deflateSync } from 'node:zlib';

import type { FileScanVerdict } from '/app/packages/contracts/src/index.ts';

const { resolveFileScanner } = await import('/app/packages/platform-adapters/src/statement-scanner/resolve.ts');
const reported: string[] = [];
const scanner = resolveFileScanner(process.env, (line: string) => reported.push(line));
const scan = async (bytes: Uint8Array): Promise<string> => {
  const verdict: FileScanVerdict = await scanner.scan(bytes);
  if (verdict.outcome === 'clean') return 'clean';
  return verdict.outcome === 'refused' ? `${verdict.reason} (${verdict.signature})` : `unfinished (${verdict.detail})`;
};

if (process.argv[2] === 'stopped') {
  const seen = await scan(Buffer.from('a clean file')).catch((error: unknown) => `no answer (${String((error as Error).message).slice(0, 200)})`);
  const right = seen.startsWith('no answer');
  console.log(`${right ? 'ok   ' : 'WRONG'} with the scanner stopped: ${seen}`);
  process.exit(right ? 0 : 1);
}

const text = (s: string): Buffer => Buffer.from(s, 'latin1');
const u16 = (n: number): Buffer => Buffer.from([n & 255, n >> 8]);
const u32 = (n: number): Buffer => Buffer.from([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, n >>> 24]);
const testText = text(['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE', '!$H+H*'].join(''));

/** A zip with one file in it. */
function zip(name: string, bytes: Uint8Array): Buffer {
  const packed = deflateRawSync(bytes, { level: 9 });
  const both = Buffer.concat([u16(20), u16(0), u16(8), u32(0), u32(crc32(bytes)), u32(packed.length), u32(bytes.length), u16(name.length), u16(0)]);
  const file = Buffer.concat([u32(0x04034b50), both, text(name), packed]);
  const list = Buffer.concat([u32(0x02014b50), u16(20), both, u16(0), u16(0), u16(0), u32(0), u32(0), text(name)]);
  return Buffer.concat([file, list, u32(0x06054b50), u32(0), u16(1), u16(1), u32(list.length), u32(file.length), u16(0)]);
}

/** A PDF with the bytes attached. */
function pdfWith(bytes: Uint8Array): Buffer {
  const packed = deflateSync(bytes);
  return Buffer.concat([
    text(
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R/Names<</EmbeddedFiles<</Names[(a.txt)4 0 R]>>>>>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
        '3 0 obj<</Type/Page/Parent 2 0 R>>endobj\n4 0 obj<</Type/Filespec/F(a.txt)/EF<</F 5 0 R>>>>endobj\n' +
        `5 0 obj<</Type/EmbeddedFile/Filter/FlateDecode/Length ${String(packed.length)}>>stream\n`,
    ),
    packed,
    text('\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF'),
  ]);
}

const XLSX = await import('/app/packages/bank-parsers/node_modules/@e965/xlsx/xlsx.mjs');
const statements = await import('/app/packages/bank-parsers/tests/support/files.ts');
const { default: sharp } = await import('/app/apps/api/node_modules/sharp/lib/index.js');

/** An Excel file with a macro project that holds no macro: the least that Excel's format, and the scanner, call one ([MS-OVBA] 2.3.4.2). */
function withMacros(): Buffer {
  const record = (id: number, bytes: Uint8Array): Buffer => Buffer.concat([u16(id), u32(bytes.length), bytes]);
  const none = Buffer.alloc(0);
  const module = text('M');
  const wide = Buffer.from('M', 'utf16le');
  const list = Buffer.concat([
    record(1, u32(1)), record(2, u32(0x409)), record(0x14, u32(0x409)), record(3, u16(1252)), record(4, text('P')), record(5, none), record(0x40, none),
    record(6, none), record(0x3d, none), record(7, u32(0)), record(8, u32(0)), Buffer.concat([u16(9), u32(4), u32(1), u16(1)]), record(0xc, none), record(0x3c, none),
    record(0xf, u16(1)), record(0x13, u16(0xffff)), record(0x19, module), record(0x47, wide), record(0x1a, module), record(0x32, wide), record(0x1c, none),
    record(0x48, none), record(0x31, u32(0)), record(0x1e, u32(0)), record(0x2c, u16(0xffff)), record(0x21, none), record(0x2b, none), record(0x10, none),
  ]); // prettier-ignore
  // Its own packing, without anything repeated: a zero before every eight bytes.
  const eights = Array.from({ length: Math.ceil(list.length / 8) }, (_, i) => Buffer.concat([Buffer.of(0), list.subarray(i * 8, i * 8 + 8)]));
  const packed = Buffer.concat(eights);
  const project = XLSX.CFB.utils.cfb_new();
  XLSX.CFB.utils.cfb_add(project, '/VBA/_VBA_PROJECT', Buffer.from([0xcc, 0x61, 0xff, 0xff, 0, 0, 0]));
  XLSX.CFB.utils.cfb_add(project, '/VBA/dir', Buffer.concat([Buffer.of(1), u16(0xb000 | (packed.length - 1)), packed]));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Date', 'Amount']]), 'S');
  book.vbaraw = Buffer.from(XLSX.CFB.write(project, { type: 'buffer' }));
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsm', bookVBA: true });
}

const rows = { S: [statements.CSV_HEADINGS, ...statements.excelRows()] };
const shape = { wrap: (t: string) => ({ lines: [t], on: 0 }) };
const lines = Array.from({ length: 20_000 }, (_, i) => `01-01-2027 UPI CR ${String(100_000_000_000 + i * 7919)} MEMBER ${String(i)} 500.00 ${String(1000 + i * 500)}.00`);
const longPdf = statements.pdf(Array.from({ length: 200 }, (_, page) => lines.slice(page * 100, page * 100 + 100).map((t, i) => ({ x: 40, y: 820 - i * 8, text: t, size: 6 }))));

const FILES: readonly (readonly [what: string, bytes: Uint8Array, right: string])[] = [
  ['the test text', testText, 'harmful'],
  ['the test text in a zip', zip('a.txt', testText), 'harmful'],
  ['the test text attached to a PDF', pdfWith(testText), 'harmful'],
  ['an Excel file with macros', withMacros(), 'macros'],
  ['a small zip that holds 450 MB', zip('a.bin', Buffer.alloc(450 * 1024 * 1024)), 'not_checkable'],
  ['a statement as CSV', statements.csvFile(statements.csvRows()), 'clean'],
  ['a statement as .xlsx', statements.workbook(rows), 'clean'],
  ['a statement as .xls', statements.workbook(rows, { bookType: 'biff8' }), 'clean'],
  ['a statement as PDF', statements.pdfFile(statements.PAYMENTS, shape), 'clean'],
  ['a PDF of 20,000 lines', longPdf, 'clean'],
  ['a locked Excel file', statements.lockExcel(statements.workbook(rows), 'RAME1987'), 'clean'],
  ['a locked PDF', statements.pdf(statements.pdfPages(statements.PAYMENTS, shape), { lock: { user: 'RAME1987', owner: 'bank' } }), 'clean'],
  ['a photo', await sharp({ create: { width: 3000, height: 2000, channels: 3, background: 'red' } }).jpeg().toBuffer(), 'clean'],
];

const answers = await Promise.all(
  FILES.map(async ([what, bytes, right]) => {
    const from = Date.now();
    const seen = await scan(bytes).catch((error: unknown) => `no answer (${String((error as Error).message)})`);
    const ok = seen === right || seen.startsWith(`${right} (`);
    console.log(`${ok ? 'ok   ' : 'WRONG'} ${what} (${String(bytes.length)} bytes): ${seen}${ok ? '' : `, not ${right}`}, ${String(Date.now() - from)} ms`);
    return ok;
  }),
);

// ⛔ The scanner has no password: whoever reaches its port could stop it, if its settings allowed that (F10). Asked LAST: a scanner that obeys is gone.
const order = (command: string): Promise<string> =>
  new Promise((resolve) => {
    const [host, port] = process.env.FILE_SCANNER_ADDRESS!.split(':');
    const socket = connect(Number(port), host, () => socket.write(`z${command}\0`));
    let heard = '';
    socket.setTimeout(5_000, () => socket.destroy());
    socket.on('data', (piece) => (heard += String(piece)));
    socket.on('error', () => {});
    socket.on('close', () => resolve(heard.replaceAll('\0', '').trim()));
  });
const toShutdown = await order('SHUTDOWN');
const stays = toShutdown === 'COMMAND UNAVAILABLE' && (await order('PING')) === 'PONG';
console.log(`${stays ? 'ok   ' : 'WRONG'} the order to shut down: "${toShutdown}"`);

for (const line of reported) console.log(`the log would say: ${line}`);
process.exit(answers.every(Boolean) && stays ? 0 : 1);
