// Made-up statement files in the real shapes — Story 7.19 (AC14). ⛔ Nothing in here comes from a real statement: every name, number and
// amount is invented. The shapes are those measured on BigDev's samples (story, F3 to F7, F15).

import { createHash } from 'node:crypto';

import * as XLSX from '@e965/xlsx';
import officeCrypto from 'officecrypto-tool';

/** One payment, as the member's bank and ours both know it. */
export interface Payment {
  /** `YYYY-MM-DD` */
  readonly date: string;
  readonly text: string;
  readonly ref?: string;
  /** Rupees; below zero is a withdrawal. */
  readonly amount: number;
}

export const OPENING = 1_000;

/** Eight payments over a drive's days: two members, a withdrawal, a charge, interest. */
export const PAYMENTS: readonly Payment[] = [
  { date: '2026-12-02', text: 'UPI/CR/512345678901/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog', amount: 500 },
  { date: '2026-12-03', text: 'UPI/CR/512345678902/SITA DEVI/PUNB/sita@okaxis/Sahyog fee', amount: 500 },
  { date: '2026-12-03', text: 'ATM WDL PATNA MAIN BRANCH', amount: -300 },
  { date: '2026-12-05', text: 'IMPS/P2A/512345678903/MOHAN LAL/HDFC/contribution', amount: 500 },
  { date: '2026-12-08', text: 'SMS CHARGES QTR', amount: -17.7 },
  { date: '2026-12-09', text: 'UPI/DR/512345678904/KIRANA STORE/YESB/shop@ybl/milk', amount: -120.5 },
  { date: '2026-12-12', text: 'INTEREST CREDIT', amount: 12.25 },
  { date: '2026-12-14', text: 'UPI/CR/512345678905/GEETA SINGH/BARB/geeta@okicici/Sahyog', amount: 500 },
];

const paise = (rupees: number): number => Math.round(rupees * 100);
export const inr = (rupees: number): string => {
  const [whole, fraction] = (paise(Math.abs(rupees)) / 100).toFixed(2).split('.') as [string, string];
  return `${rupees < 0 ? '-' : ''}${Number(whole).toLocaleString('en-IN')}.${fraction}`;
};
export const plain = (rupees: number): string => (paise(rupees) / 100).toFixed(2);
export const dmy = (iso: string, separator = '/'): string => iso.split('-').reverse().join(separator);
export const dMonY = (iso: string): string => {
  const [y, m, d] = iso.split('-') as [string, string, string];
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${y}`;
};

/** The balance after each payment. */
export function balances(payments: readonly Payment[], opening = OPENING): number[] {
  let at = paise(opening);
  return payments.map((p) => (at += paise(p.amount)) / 100);
}

const quoted = (cell: string): string => (/[",\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);
export const csv = (rows: readonly (readonly string[])[], separator = ','): string => rows.map((r) => r.map(quoted).join(separator)).join('\r\n');
export const utf8 = (text: string): Uint8Array => new TextEncoder().encode(text);

export const CSV_HEADINGS = ['Txn Date', 'Description', 'Ref No./Cheque No.', 'Debit', 'Credit', 'Balance'];
/** The plainest shape: date, text, reference, two amounts, balance. */
export function csvRows(payments: readonly Payment[] = PAYMENTS, date: (iso: string) => string = dmy): string[][] {
  const after = balances(payments);
  return payments.map((p, i) => [date(p.date), p.text, p.ref ?? '', p.amount < 0 ? plain(-p.amount) : '', p.amount > 0 ? plain(p.amount) : '', plain(after[i]!)]);
}
export const csvFile = (rows: readonly (readonly string[])[], headings: readonly string[] = CSV_HEADINGS): Uint8Array => utf8(csv([headings, ...rows]));

// ── Excel ─────────────────────────────────────────────────────────────────────

type SheetCell = string | number | null | XLSX.CellObject;
/** A real Excel date cell: a day number with a date format. */
export const excelDate = (iso: string, format = 'dd/mm/yyyy', date1904 = false): XLSX.CellObject => ({
  t: 'n',
  v: Math.round(Date.parse(iso) / 86_400_000) + 25_569 - (date1904 ? 1_462 : 0),
  z: format,
});

export function workbook(
  sheets: Readonly<Record<string, readonly (readonly SheetCell[])[]>>,
  { bookType = 'xlsx', date1904 = false }: { readonly bookType?: 'xlsx' | 'biff8' | 'html'; readonly date1904?: boolean } = {},
): Uint8Array {
  const book = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows as unknown[][]), name);
  book.Workbook = { WBProps: { date1904 } };
  return new Uint8Array(XLSX.write(book, { type: 'buffer', bookType }) as Buffer);
}

/** Excel with number cells and date cells. */
export function excelRows(payments: readonly Payment[] = PAYMENTS, date: (iso: string) => SheetCell = excelDate): SheetCell[][] {
  const after = balances(payments);
  return payments.map((p, i) => [date(p.date), p.text, p.ref ?? null, p.amount < 0 ? -p.amount : null, p.amount > 0 ? p.amount : null, after[i]!]);
}

export const lockExcel = (bytes: Uint8Array, password: string): Uint8Array => new Uint8Array(officeCrypto.encrypt(Buffer.from(bytes), { password }));

// ── PDF ───────────────────────────────────────────────────────────────────────

/** A text at a place; `y` grows upwards. */
export interface Placed {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly size?: number;
}

const md5 = (...parts: readonly Uint8Array[]): Buffer => parts.reduce((h, p) => h.update(p), createHash('md5')).digest();
function rc4(key: Uint8Array, data: Uint8Array): Buffer {
  const s = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i += 1) {
    j = (j + s[i]! + key[i % key.length]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
  }
  let i = 0;
  let j = 0;
  return Buffer.from(
    data.map((byte) => {
      i = (i + 1) & 255;
      j = (j + s[i]!) & 255;
      [s[i], s[j]] = [s[j]!, s[i]!];
      return byte ^ s[(s[i]! + s[j]!) & 255]!;
    }),
  );
}
const PADDING = Buffer.from('28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a', 'hex');
const padded = (password: string): Buffer => Buffer.concat([Buffer.from(password, 'latin1'), PADDING]).subarray(0, 32);

/**
 * A small PDF in Courier (every letter 0.6 of its size wide). `lock`: the old 40-bit lock; `user` is the password asked for when opening, and an
 * empty one leaves only the owner's lock, which opens without a password.
 */
export function pdf(
  pages: readonly (readonly Placed[])[],
  { lock, content }: { readonly lock?: { readonly user: string; readonly owner: string }; readonly content?: Uint8Array } = {},
): Uint8Array {
  const id = Buffer.from('0123456789abcdef');
  const ownerEntry = lock ? rc4(md5(padded(lock.owner)).subarray(0, 5), padded(lock.user)) : null;
  const permissions = Buffer.from([0xc0, 0xff, 0xff, 0xff]);
  const key = lock ? md5(padded(lock.user), ownerEntry!, permissions, id).subarray(0, 5) : null;
  const objects: Buffer[] = [];
  const stream = (n: number, data: Uint8Array, extra = ''): Buffer => {
    const own = key ? rc4(md5(key, Buffer.from([n & 255, (n >> 8) & 255, 0, 0, 0])).subarray(0, 10), data) : Buffer.from(data);
    return Buffer.concat([Buffer.from(`<< /Length ${own.length} ${extra}>>\nstream\n`), own, Buffer.from('\nendstream')]);
  };
  const first = 4;
  objects[1] = Buffer.from('<< /Type /Catalog /Pages 2 0 R >>');
  objects[2] = Buffer.from(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`);
  objects[3] = Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
  pages.forEach((words, i) => {
    const n = first + i * 2;
    objects[n] = Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${n + 1} 0 R >>`);
    const text = words.map((w) => `BT /F1 ${w.size ?? 8} Tf ${w.x} ${w.y} Td (${w.text.replace(/[\\()]/g, '\\$&')}) Tj ET`).join('\n');
    objects[n + 1] = content ? stream(n + 1, content, '/Filter /FlateDecode ') : stream(n + 1, Buffer.from(text, 'latin1'));
  });
  let encrypt = '';
  if (lock) {
    const hex = (b: Uint8Array): string => `<${Buffer.from(b).toString('hex')}>`;
    objects.push(Buffer.from(`<< /Filter /Standard /V 1 /R 2 /O ${hex(ownerEntry!)} /U ${hex(rc4(key!, PADDING))} /P -64 >>`));
    encrypt = ` /Encrypt ${objects.length - 1} 0 R /ID [${hex(id)} ${hex(id)}]`;
  }
  const out: Buffer[] = [Buffer.from('%PDF-1.4\n')];
  const at: number[] = [];
  for (let n = 1; n < objects.length; n += 1) {
    at[n] = out.reduce((sum, b) => sum + b.length, 0);
    out.push(Buffer.from(`${n} 0 obj\n`), objects[n]!, Buffer.from('\nendobj\n'));
  }
  const table = out.reduce((sum, b) => sum + b.length, 0);
  out.push(
    Buffer.from(
      `xref\n0 ${objects.length}\n0000000000 65535 f \n${at.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}` +
        `trailer\n<< /Size ${objects.length} /Root 1 0 R${encrypt} >>\nstartxref\n${table}\n%%EOF\n`,
    ),
  );
  return new Uint8Array(Buffer.concat(out));
}

/** Where a PDF statement's columns stand, and how its text wraps. */
export interface PdfShape {
  /** The payment's text in lines, top to bottom; `on` is the one beside the date. */
  readonly wrap: (text: string) => { readonly lines: readonly string[]; readonly on: number };
  readonly date?: (iso: string) => string;
  readonly perPage?: number;
  /** Two-line headings, "Withdrawal" above "Amount (INR)". */
  readonly tallHeadings?: boolean;
  /** Letters 45 points high across the table. */
  readonly watermark?: boolean;
  /** Between the bank's name and the headings, on every page. */
  readonly head?: readonly Placed[];
  /** A reference column with the payment number padded to sixteen digits (HDFC). */
  readonly refColumn?: boolean;
  /** The headings stand on the first page only (HDFC). */
  readonly headingsOnce?: boolean;
  /** Below the last page's payments. */
  readonly footer?: readonly Placed[];
}
const right = (x1: number, text: string, size = 8): number => x1 - text.length * size * 0.6;

export function pdfPages(payments: readonly Payment[], shape: PdfShape): Placed[][] {
  const { wrap, date = (iso) => dmy(iso, '-'), perPage = 20, tallHeadings = false, watermark = false, head = [], headingsOnce = false, refColumn = false, footer = [] } = shape;
  const after = balances(payments);
  const pages: Placed[][] = [];
  for (let from = 0; from < payments.length; from += perPage) {
    const page: Placed[] = [{ x: 40, y: 810, text: 'EXAMPLE BANK LIMITED' }, ...head];
    if (headingsOnce && pages.length > 0) {
      // the payments go on right below the page's head
    } else if (tallHeadings) {
      page.push({ x: 40, y: 780, text: 'Transaction' }, { x: 560, y: 780, text: 'Withdrawal' }, { x: 650, y: 780, text: 'Deposit' }, { x: 740, y: 780, text: 'Balance' });
      page.push({ x: 150, y: 775, text: 'Transaction Remarks' });
      page.push({ x: 40, y: 770, text: 'Date' }, { x: 555, y: 770, text: 'Amount (INR)' }, { x: 645, y: 770, text: 'Amount (INR)' }, { x: 740, y: 770, text: '(INR)' });
      if (refColumn) page.push({ x: 450, y: 770, text: 'Chq./Ref.No.' });
    } else {
      page.push({ x: 40, y: 775, text: 'Tran Date' }, { x: 300, y: 775, text: 'Particulars' }, { x: 570, y: 775, text: 'Debit' }, { x: 650, y: 775, text: 'Credit' }, { x: 740, y: 775, text: 'Balance' });
      if (refColumn) page.push({ x: 450, y: 775, text: 'Chq./Ref.No.' });
    }
    if (watermark) page.push({ x: 120, y: 640, text: 'EXAMPLE', size: 45 }, { x: 420, y: 640, text: 'BANK', size: 45 });
    let y = 750;
    payments.slice(from, from + perPage).forEach((p, i) => {
      const { lines, on } = wrap(p.text);
      lines.forEach((text, k) => page.push({ x: 130, y: y - k * 10, text }));
      const dated = y - on * 10;
      if (refColumn) page.push({ x: 450, y: dated, text: (/\d{12}/.exec(p.text)?.[0] ?? '').padStart(16, '0') });
      const amount = inr(Math.abs(p.amount));
      const balance = inr(after[from + i]!);
      page.push({ x: 40, y: dated, text: date(p.date) }, { x: right(p.amount < 0 ? 620 : 700, amount), y: dated, text: amount }, { x: right(790, balance), y: dated, text: balance });
      y -= lines.length * 10 + 5;
    });
    page.push({ x: 700, y: 20, text: `Page ${pages.length + 1} of ${Math.ceil(payments.length / perPage)}` });
    pages.push(page);
  }
  pages[pages.length - 1]!.push(...footer);
  return pages;
}
export const pdfFile = (payments: readonly Payment[], shape: PdfShape): Uint8Array => pdf(pdfPages(payments, shape));

/**
 * SBI's shape (`2026-12-27-684`): the headings are drawn as shapes, all but "Balance"; two dates; a dash for nothing; the text runs above AND below its
 * date, and the gaps between payments are wider than those inside one.
 */
export function pdfWithoutHeadings(
  payments: readonly Payment[],
  {
    balanceHeading = 'Balance',
    valueDate = (iso: string) => iso,
    gap = 13,
    perPage = 12,
    creditFirst = false,
    newestFirst = false,
  }: {
    readonly balanceHeading?: string;
    readonly valueDate?: (iso: string, index: number) => string;
    /** From one payment's last text line to the next one's first; inside a payment it is 9. */
    readonly gap?: number;
    readonly perPage?: number;
    readonly creditFirst?: boolean;
    readonly newestFirst?: boolean;
  } = {},
): Placed[][] {
  const after = balances(payments);
  const rows = payments.map((p, i) => ({ p, i }));
  if (newestFirst) rows.reverse();
  const pages: Placed[][] = [];
  for (let from = 0; from < rows.length; from += perPage) {
    const page: Placed[] = [{ x: 514, y: 804, text: balanceHeading, size: 10 }, { x: 269, y: 30, text: `Page no. ${pages.length + 1}`, size: 10 }];
    if (from === 0) page.push({ x: 66, y: 830, text: 'Clear Balance' }, { x: 203, y: 820, text: 'Statement From : 01-12-2026 to 31-12-2026', size: 10 });
    let y = 770;
    for (const { p, i } of rows.slice(from, from + perPage)) {
      const lines = ['DEP TFR', p.text.slice(0, 24), p.text.slice(24, 48), p.text.slice(48), 'AT 01234 PATNA'].filter((t) => t !== '');
      lines.forEach((text, k) => page.push({ x: 138, y: y - k * 9, text }));
      const dated = y - [7, 3, 16][i % 3]!; // two points above the second line or the third (one line for the reader), or between two
      const amount = inr(Math.abs(p.amount));
      const [own, other] = p.amount > 0 !== creditFirst ? [480, 383] : [383, 480];
      page.push(
        { x: 27, y: dated, text: dmy(p.date) }, { x: 82, y: dated, text: dmy(valueDate(p.date, i)) }, { x: 304, y: dated, text: '-' },
        { x: right(own, amount), y: dated, text: amount }, { x: right(other, '-'), y: dated, text: '-' }, { x: right(548, inr(after[i]!)), y: dated, text: inr(after[i]!) },
      );
      y -= (lines.length - 1) * 9 + gap;
    }
    pages.push(page);
  }
  return pages;
}

/**
 * ⭐ A wrapped number is read only where the bank's own reference column proves the side (`2026-12-27-689`), so both wrapped shapes have one.
 * Axis's shape: the text starts ABOVE its date, the payment number first.
 */
export const WRAPS_ABOVE: PdfShape = { refColumn: true, wrap: (text) => (text.length > 32 ? { lines: [text.slice(0, 32), text.slice(32)], on: 1 } : { lines: [text], on: 0 }) };
/** The text runs on BELOW its date, and the payment number with it. */
export const WRAPS_BELOW: PdfShape = {
  refColumn: true,
  wrap: (text) => {
    const parts = text.split('/');
    return parts.length > 2 ? { lines: [`${parts[0]}/${parts[1]}/`, parts.slice(2).join('/')], on: 0 } : { lines: [text], on: 0 };
  },
};

// ── The old lock of an `.xls` ─────────────────────────────────────────────────

/**
 * An `.xls` locked the way old Excel does it (MS-XLS 2.2.6.2.1, RC4): a FilePass record after the first one, then every record's content
 * enciphered in blocks of 1,024 bytes. ⭐ By hand, because no library we have can WRITE this lock.
 */
export function lockOldExcel(bytes: Uint8Array, password: string): Uint8Array {
  const book = XLSX.CFB.read(Buffer.from(bytes), { type: 'buffer' });
  const entry = XLSX.CFB.find(book, 'Workbook')!;
  const source = Buffer.from(entry.content as Uint8Array);
  const salt = Buffer.from('00112233445566778899aabbccddeeff', 'hex');
  const intermediate = md5(...Array.from({ length: 16 }, () => [md5(Buffer.from(password, 'utf16le')).subarray(0, 5), salt]).flat()).subarray(0, 5);
  const blockKey = (n: number): Buffer => {
    const number = Buffer.alloc(4);
    number.writeUInt32LE(n);
    return md5(intermediate, number);
  };
  const verifier = Buffer.from('0f1e2d3c4b5a69788796a5b4c3d2e1f0', 'hex');
  const check = rc4(blockKey(0), Buffer.concat([verifier, md5(verifier)]));
  const filePass = Buffer.concat([Buffer.from([0x2f, 0, 54, 0, 1, 0, 1, 0, 1, 0]), salt, check]);

  const records: { type: number; body: Buffer }[] = [];
  for (let at = 0; at + 4 <= source.length; ) {
    const size = source.readUInt16LE(at + 2);
    records.push({ type: source.readUInt16LE(at), body: Buffer.from(source.subarray(at + 4, at + 4 + size)) });
    at += 4 + size;
    if (size === 0 && records[records.length - 1]!.type === 0) break;
  }
  const plainText: Buffer[] = [];
  const open: boolean[] = []; // which bytes stay as they are
  const put = (part: Buffer, isOpen: boolean): void => {
    plainText.push(part);
    for (let i = 0; i < part.length; i += 1) open.push(isOpen);
  };
  records.forEach(({ type, body }, i) => {
    if (type === 0x85) body.writeUInt32LE(body.readUInt32LE(0) + filePass.length, 0); // where a sheet starts
    const head = Buffer.alloc(4);
    head.writeUInt16LE(type, 0);
    head.writeUInt16LE(body.length, 2);
    put(head, true);
    put(body.subarray(0, type === 0x85 ? 4 : 0), true);
    put(body.subarray(type === 0x85 ? 4 : 0), type === 0x809);
    if (i === 0) put(filePass, true);
  });
  const all = Buffer.concat(plainText);
  const locked = Buffer.concat(Array.from({ length: Math.ceil(all.length / 1024) }, (_, n) => rc4(blockKey(n), all.subarray(n * 1024, (n + 1) * 1024))));
  for (let i = 0; i < all.length; i += 1) if (open[i]) locked[i] = all[i]!;
  entry.content = locked;
  entry.size = locked.length;
  return new Uint8Array(XLSX.CFB.write(book, { type: 'buffer', fileType: 'cfb' }) as Buffer);
}
