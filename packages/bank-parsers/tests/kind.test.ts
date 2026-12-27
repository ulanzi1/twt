// What kind of file is it, from its bytes — Story 7.19 (AC1).
import { describe, expect, it } from 'vitest';

import { decodeStatementText, statementFileKind } from '../src/index.js';
import { csvFile, csvRows, lockExcel, lockOldExcel, pdf, utf8, workbook } from './support/files.js';

const bytes = (...parts: (string | number[])[]): Uint8Array =>
  new Uint8Array(Buffer.concat(parts.map((p) => (typeof p === 'string' ? Buffer.from(p, 'latin1') : Buffer.from(p)))));
const sheet = workbook({ S: [['a', 'b']] });
/** A ZIP directory record with this name. */
const zipWith = (name: string): Uint8Array => {
  const record = Buffer.alloc(46);
  record.write('PK\x01\x02', 0, 'latin1');
  record.writeUInt16LE(name.length, 28);
  return bytes('PK\x03\x04', Array.from({ length: 30 }, () => 0), [...record], name);
};

describe('statementFileKind', () => {
  it.each([
    ['a CSV', csvFile(csvRows()), 'text'],
    ['UTF-8 with its mark', bytes([0xef, 0xbb, 0xbf], 'Date,Balance'), 'text'],
    ['UTF-16 with its mark', new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Date\tराशि', 'utf16le')])), 'text'],
    ['latin1', bytes('Date,JOS\xc9'), 'text'],
    ['an .xlsx', sheet, 'excel'],
    ['an old .xls', workbook({ S: [['a', 'b']] }, { bookType: 'biff8' }), 'excel'],
    ['a locked .xlsx', lockExcel(sheet, 'x'), 'excel'],
    ['a locked .xls', lockOldExcel(workbook({ S: [['a', 'b']] }, { bookType: 'biff8' }), 'x'), 'excel'],
    ['an HTML table called .xls', utf8('\n<html><body><TABLE><tr><td>Date</td></tr></TABLE></body></html>'), 'excel'],
    ['a PDF', pdf([[{ x: 1, y: 1, text: 'a' }]]), 'pdf'],
    ['a PDF with something before it', bytes(' '.repeat(900), '%PDF-1.7'), 'pdf'],
    ['a JPEG', bytes([0xff, 0xd8, 0xff, 0xe0, 0, 16], 'JFIF'), 'picture'],
    ['a PNG', bytes([0x89], 'PNG\r\n', [0x1a, 0x0a]), 'picture'],
    ['a GIF', bytes('GIF89a', [1, 0]), 'picture'],
    ['a WebP', bytes('RIFF', [1, 2, 3, 4], 'WEBPVP8 '), 'picture'],
    ['a TIFF', bytes('II*', [0, 8, 0, 0, 0]), 'picture'],
    ['a BMP', bytes('BM', [1, 2, 3, 4, 0, 0, 0, 0, 54, 0]), 'picture'],
    ['an iPhone HEIC', bytes([0, 0, 0, 24], 'ftypheic', [0, 0, 0, 0]), 'picture'],
    ['an SVG drawing', utf8('<svg xmlns="http://www.w3.org/2000/svg"><text>01/12/2026 500.00</text></svg>'), 'picture'],
    [
      'an SVG after its declaration, a comment and a DOCTYPE, with a table inside',
      utf8('<?xml version="1.0"?>\n<!-- made up -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x.dtd">\n<svg:svg><foreignObject><table></table></foreignObject></svg:svg>'),
      'picture',
    ],
    ['a web page that only draws', utf8('<html><body><svg></svg></body></html>'), 'picture'],
    ['PostScript', utf8('%!PS-Adobe-3.0 EPSF-3.0\n(Balance) show'), 'picture'],
    ['an HTML table with a drawn logo', utf8('<html><svg></svg><table><tr><td>Date</td></tr></table></html>'), 'excel'],
    ['a Word file', zipWith('word/document.xml'), 'other'],
    ['a ZIP of anything', zipWith('statement.csv'), 'other'],
    ['a workbook in a ZIP', zipWith('xl/workbook.xml'), 'excel'],
    ['a ZIP cut off before its directory', bytes('PK\x03\x04', [1, 2, 3]), 'other'],
    ['bytes', bytes([0, 1, 2, 3, 4, 5]), 'other'],
    ['text with a control character', bytes('Date,Balance', [7]), 'other'],
  ])('%s → %s', (_name, file, kind) => {
    expect(statementFileKind(file)).toBe(kind);
  });

  it('a text that starts with BM or holds "<table" in a cell stays a text', () => {
    expect(statementFileKind(utf8('BMW dealer,Date,Balance'))).toBe('text');
    expect(statementFileKind(utf8('Date,Narration\n01/01/2026,<table'))).toBe('text');
  });

  it('is asked of the bytes it was given, not of the buffer they stand in', () => {
    const whole = Buffer.concat([Buffer.from('%PDF-1.4'), Buffer.from('Date,Balance')]);
    expect(statementFileKind(new Uint8Array(whole.buffer, whole.byteOffset + 8, 12))).toBe('text');
  });
});

describe('decodeStatementText', () => {
  it('keeps Hindi from both encodings, and refuses control characters', () => {
    expect(decodeStatementText(utf8('नाम'))).toBe('नाम');
    expect(decodeStatementText(new Uint8Array(Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from('नाम', 'utf16le').swap16()])))).toBe('नाम');
    expect(decodeStatementText(bytes('a', [0]))).toBeNull();
  });
});
