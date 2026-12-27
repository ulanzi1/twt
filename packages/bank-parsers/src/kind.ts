// What kind of file is it? — Story 7.19 (AC1). From its BYTES. ⛔ Never the browser's type or the file's name: phones label files badly,
// and "the library opened it" is no test either (SheetJS returns one row for a photo's bytes, F8). Row 7-17 reuses this function.

/** `picture` and `other` (a Word file included) are refused and never stored (`2026-12-27-678` item 1). */
export const STATEMENT_FILE_KINDS = ['excel', 'text', 'pdf', 'picture', 'other'] as const;
export type StatementFileKind = (typeof STATEMENT_FILE_KINDS)[number];

const latin1 = (bytes: Uint8Array, from: number, to: number): string => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('latin1', from, to);

function isPicture(bytes: Uint8Array): boolean {
  const head = latin1(bytes, 0, 16);
  return (
    head.startsWith('\xff\xd8\xff') || // JPEG
    head.startsWith('\x89PNG') ||
    head.startsWith('GIF8') ||
    (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') ||
    head.startsWith('II*\0') || // TIFF, both byte orders
    head.startsWith('MM\0*') ||
    (head.startsWith('BM') && head.slice(6, 10) === '\0\0\0\0') ||
    (head.slice(4, 8) === 'ftyp' && /^(?:hei[cfmsx]|hev[cmsx]|mif1|msf1|avif|avis)$/.test(head.slice(8, 12))) // HEIC and its family
  );
}

/** Does a ZIP hold an entry whose name starts like this? Read from its directory records. */
function zipHolds(bytes: Uint8Array, prefix: string): boolean {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = buffer.indexOf('PK\x01\x02', 0, 'latin1'); at !== -1; at = buffer.indexOf('PK\x01\x02', at + 4, 'latin1')) {
    if (at + 46 + prefix.length <= buffer.length && buffer.toString('latin1', at + 46, at + 46 + prefix.length).toLowerCase() === prefix) return true;
  }
  return false;
}

/** Does an OLE file hold one of these streams? Its directory records are 128 bytes long, on 128-byte steps after the 512-byte header. */
function oleHolds(bytes: Uint8Array, names: readonly string[]): boolean {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 512; at + 128 <= buffer.length; at += 128) {
    const size = buffer.readUInt16LE(at + 64);
    if (size < 4 || size > 64 || buffer[at + 66] !== 2) continue;
    if (names.includes(buffer.toString('utf16le', at, at + size - 2))) return true;
  }
  return false;
}

// eslint-disable-next-line no-control-regex -- the control characters are what this looks for
const CONTROL_CHARACTER = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;

/** The file as text: UTF-8, UTF-16 with its byte-order mark, else latin1. `null` when it holds a control character other than tab, CR, LF. */
export function decodeStatementText(bytes: Uint8Array): string | null {
  let text: string;
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) {
    if (bytes.byteLength % 2 !== 0) return null;
    text = new TextDecoder(bytes[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(bytes);
  } else {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      text = latin1(bytes, 0, bytes.byteLength);
    }
  }
  return CONTROL_CHARACTER.test(text) ? null : text;
}

/** An SVG: a drawing in words. Its first element is `<svg`, whatever is declared or noted before it; a table inside it does not make it Excel. */
const DRAWING = /^\s*(?:<\?[^>]*>\s*|<!--(?:[^-]|-(?!->))*-->\s*|<!DOCTYPE[^>[]*(?:\[[^\]]*\]\s*)?>\s*)*<(?:[\w-]+:)?svg[\s>]/i;

export function statementFileKind(bytes: Uint8Array): StatementFileKind {
  if (latin1(bytes, 0, 1024).includes('%PDF-')) return 'pdf';
  if (isPicture(bytes)) return 'picture';
  const head = latin1(bytes, 0, 8);
  if (head.startsWith('PK\x03\x04')) return zipHolds(bytes, 'xl/workbook') ? 'excel' : 'other';
  if (head === '\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1') return oleHolds(bytes, ['Workbook', 'Book', 'EncryptedPackage']) ? 'excel' : 'other';
  const text = decodeStatementText(bytes);
  if (text === null) return 'other';
  if (text.startsWith('%!PS') || DRAWING.test(text.slice(0, 65_536))) return 'picture';
  if (!/^\s*</.test(text)) return 'text';
  // Some banks call an HTML table `.xls`. A page that has no table and only draws is a picture too.
  return /<table/i.test(text) ? 'excel' : /<svg[\s>]/i.test(text) ? 'picture' : 'text';
}

/**
 * Does the file SAY that it is locked? Asked only when the thread was ended before it could tell. ⚠ A PDF with only an owner's lock says so too,
 * and the old lock of an `.xls` does not show here.
 */
export function saysLocked(bytes: Uint8Array): boolean {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return latin1(bytes, 0, 1024).includes('%PDF-') ? buffer.includes('/Encrypt', 0, 'latin1') : oleHolds(bytes, ['EncryptedPackage']);
}

/**
 * The ending of a stored file's name, from its bytes (Story 7.17, AC2): what a computer needs to open it. ⚠ A locked `.xlsx` is an OLE file, like an
 * old `.xls`; its `EncryptedPackage` tells them apart. A bank's HTML table is `.xls`, as banks name it. `null`: a kind that is never stored.
 */
export function statementFileEnding(bytes: Uint8Array): 'pdf' | 'txt' | 'xlsx' | 'xls' | null {
  const kind = statementFileKind(bytes);
  if (kind === 'pdf') return 'pdf';
  if (kind === 'text') return 'txt';
  if (kind !== 'excel') return null;
  return latin1(bytes, 0, 4) === 'PK\x03\x04' || oleHolds(bytes, ['EncryptedPackage']) ? 'xlsx' : 'xls';
}
