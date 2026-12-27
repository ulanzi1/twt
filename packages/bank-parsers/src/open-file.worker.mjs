// Opens ONE statement file, in a thread of its own — Story 7.19 (AC3, AC10; DL6, DL7).
//
// ⛔ Plain JavaScript that imports only the libraries. A `.ts` worker that imports another file starts neither under `tsx` nor under vitest
// (F21), so everything that decides something (the kind, the headings, the proof, the payment number) is our TypeScript, on what comes back.
// Bytes in; rows of cells out, or placed words for a PDF. ⛔ Never an error's own text: a library may quote the file or the password.
//
// The parent (`open-file.ts`) ends this thread on time or memory. Nothing here waits for a network, a font or a script.

import { parentPort, workerData } from 'node:worker_threads';

/** What `open-file.ts` passes: `{ kind, bytes, text, passwords, limits }`. */
const { kind, bytes, text, passwords, limits } = workerData;

/** An answer that ends the reading early. */
class Stop extends Error {
  constructor(answer) {
    super(answer.outcome);
    this.answer = answer;
  }
}
const overLimit = () => new Stop({ outcome: 'limits' });
/** The file is open: what stops the reading from here on is not its lock. */
const sayOpen = (passwordIndex) => parentPort.postMessage({ open: { passwordIndex } });

function checkRows(count) {
  if (count > limits.rows) throw overLimit();
}
let cells = 0;
let chars = 0;
function checkCell(value) {
  cells += 1;
  chars += value.length;
  if (value.length > limits.cellChars || cells > limits.cells || chars > limits.chars) throw overLimit();
  return value;
}

// ── Text: one set of rows per separator ───────────────────────────────────────

async function openText() {
  const { parse } = await import('csv-parse/sync');
  const tables = [];
  for (const delimiter of [',', '\t', ';', '|']) {
    if (!text.includes(delimiter)) continue;
    let rows;
    try {
      rows = parse(text, {
        bom: true,
        delimiter,
        relax_column_count: true,
        relax_quotes: true,
        skip_empty_lines: false, // a blank line ends a table (`prove.ts`)
        trim: false,
        to: limits.rows + 1,
      });
    } catch {
      continue; // not a table with this separator
    }
    checkRows(rows.length);
    [cells, chars] = [0, 0]; // the same text again
    for (const row of rows) for (const cell of row) checkCell(cell);
    tables.push({ name: delimiter, rows });
  }
  return { outcome: 'opened', tables };
}

// ── Excel, old and new, and the HTML table some banks call `.xls` ─────────────

/** The sizes a ZIP says it holds. ⚠ They are the sender's claim: the parent's memory stop is the real guard. */
function checkZip(buffer) {
  let entries = 0;
  let total = 0;
  for (let at = buffer.indexOf('PK\x01\x02', 0, 'latin1'); at !== -1; at = buffer.indexOf('PK\x01\x02', at + 4, 'latin1')) {
    if (at + 46 > buffer.length) break;
    entries += 1;
    total += buffer.readUInt32LE(at + 24);
    if (entries > limits.zipEntries || total > limits.zipBytes) throw overLimit();
  }
}

const isZip = (buffer) => buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
const isOle = (buffer) => buffer.length > 8 && buffer.readUInt32BE(0) === 0xd0cf11e0;

/** Unlock with the first password that fits. ⛔ Never says which one failed, or why. */
async function unlockExcel(buffer) {
  const { default: officeCrypto } = await import('officecrypto-tool');
  if (!officeCrypto.isEncrypted(buffer)) return { buffer, passwordIndex: null };
  for (const [passwordIndex, password] of passwords.entries()) {
    try {
      const opened = Buffer.from(await officeCrypto.decrypt(buffer, { password }));
      return { buffer: opened, passwordIndex };
    } catch {
      // the next one
    }
  }
  throw new Stop({ outcome: 'locked' });
}

const two = (n) => String(n).padStart(2, '0');

async function openExcel() {
  let buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let passwordIndex = null;
  if (isOle(buffer)) ({ buffer, passwordIndex } = await unlockExcel(buffer));
  if (isZip(buffer)) {
    checkZip(buffer);
    // A locked Word file looks like a locked Excel file until it is open.
    if (!buffer.includes('xl/workbook', 0, 'latin1')) throw new Stop({ outcome: 'not_excel' });
  }
  sayOpen(passwordIndex);
  const XLSX = await import('@e965/xlsx');
  const book = XLSX.read(buffer, {
    type: 'buffer',
    dense: true,
    raw: true, // an HTML table: leave its texts alone, ⛔ "2/1/26" read the American way
    cellNF: true,
    cellText: false,
    cellHTML: false,
    cellFormula: false, // ⛔ worked out: the saved value is used
    cellDates: false,
    bookVBA: false,
    sheetRows: limits.rows + 1,
  });
  const date1904 = book.Workbook?.WBProps?.date1904 === true;
  /** A date cell from its VALUE, never from its shown text (F7). */
  const toCell = (cell) => {
    cells += 1; // an empty one costs as much as any other
    if (cells > limits.cells) throw overLimit();
    if (cell === undefined || cell === null || cell.v === undefined || cell.t === 'e' || cell.t === 'z') return '';
    if (cell.t === 'n') {
      if (typeof cell.z === 'string' && XLSX.SSF.is_date(cell.z)) {
        const d = XLSX.SSF.parse_date_code(cell.v, { date1904 });
        if (!d) return '';
        return { date: `${String(d.y).padStart(4, '0')}-${two(d.m)}-${two(d.d)}` };
      }
      return cell.v;
    }
    return checkCell(String(cell.v));
  };
  const tables = book.SheetNames.map((name) => {
    const rows = [];
    for (const row of book.Sheets[name]?.['!data'] ?? []) rows.push(Array.from(row ?? [], toCell));
    checkRows(rows.length);
    return { name, rows };
  });
  return { outcome: 'opened', tables, passwordIndex };
}

// ── PDF: every word with its place ────────────────────────────────────────────

/** One text item may hold several words; its width is shared out by letter count. */
function* wordsOf(item) {
  const [, , , height, x, y] = item.transform;
  const perChar = item.str.length > 0 ? item.width / item.str.length : 0;
  for (const match of item.str.matchAll(/\S+/g)) {
    yield { text: checkCell(match[0]), x0: x + match.index * perChar, x1: x + (match.index + match[0].length) * perChar, y, h: Math.abs(height) };
  }
}

async function openPdf() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const open = async (password) => {
    const task = pdfjs.getDocument({
      data: new Uint8Array(bytes), // a copy: PDF.js takes the bytes over, and the next password needs them
      ...(password === undefined ? {} : { password }),
      verbosity: 0,
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      useWasm: false,
      enableXfa: false,
      disableAutoFetch: true,
      disableStream: true,
      disableRange: true,
    });
    try {
      return await task.promise;
    } catch (err) {
      await task.destroy().catch(() => undefined);
      if (err?.name === 'PasswordException') return null;
      throw err;
    }
  };
  let passwordIndex = null;
  let doc = await open(undefined);
  for (let i = 0; doc === null && i < passwords.length; i += 1) {
    doc = await open(passwords[i]);
    if (doc !== null) passwordIndex = i;
  }
  if (doc === null) throw new Stop({ outcome: 'locked' });
  sayOpen(passwordIndex);
  if (doc.numPages > limits.pages) throw overLimit();
  const pages = [];
  let count = 0;
  for (let n = 1; n <= doc.numPages; n += 1) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent({ includeMarkedContent: false });
    const words = [];
    for (const item of content.items) {
      for (const word of wordsOf(item)) words.push(word);
    }
    count += words.length;
    if (words.length > limits.pageWords || count > limits.words) throw overLimit();
    pages.push({ words });
    page.cleanup();
  }
  return { outcome: 'opened', pages, passwordIndex };
}

const OPEN = { text: openText, excel: openExcel, pdf: openPdf };

try {
  parentPort.postMessage(await OPEN[kind]());
} catch (err) {
  // A file the library cannot open, or one made to break it: the same answer as a limit, and ⛔ the library's words stay here.
  parentPort.postMessage(err instanceof Stop ? err.answer : { outcome: 'limits' });
}
