// Story 13.3b (I2, I8; AC10's mutants) — the people reads SELECT none of the withheld columns. A source scan over the directory's
// files (comments stripped): every column the worker must never see, by name. The scan is proved RED against planted mutants, so a
// green run means the columns are absent, not that the regex is blind.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const DIR = join(__dirname, '../../src/member-attribution');

/** Every column a worker's line withholds (I2): the receipt's, the identity's, the person's contact and health data, and positions. */
const WITHHELD = [
  // the receipt (only its EXISTENCE is read)
  'tr',
  'utr',
  'amount_inr',
  'payment_method',
  'paid_at',
  'valid_through',
  'receipt_id',
  // identity and contact
  'mobile_ciphertext',
  'mobile_blind_index',
  'aadhaar_masked_id',
  'dob_ciphertext',
  'photo_ciphertext',
  'address_line_ciphertext',
  // nominee / health
  'nominee_name_ciphertext',
  'answers_ciphertext',
];

/** Strip `//` and block comments (a crude scanner — the directory holds no string with `//` in it). */
function code(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function hits(src: string): string[] {
  const body = code(src);
  return WITHHELD.filter((col) => new RegExp(`(?<![A-Za-z0-9_])(?:[a-z]+\\.)?${col}(?![A-Za-z0-9_])`).test(body));
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.ts'));

describe('the people reads select no withheld column (I2, I8)', () => {
  it('the directory has the read and the cursor', () => {
    expect(files.sort()).toEqual(['cursor.ts', 'index.ts', 'read.ts']);
  });

  it.each(files)('%s names none of them', (f) => {
    expect(hits(readFileSync(join(DIR, f), 'utf8'))).toEqual([]);
  });

  it('RED against planted mutants — a receipt UTR, an amount, a mobile, the captured_at stamp in a line', () => {
    const read = readFileSync(join(DIR, 'read.ts'), 'utf8');
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, r.utr,'))).toEqual(['utr']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, amount_inr,'))).toEqual(['amount_inr']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, mi.mobile_ciphertext,'))).toEqual(['mobile_ciphertext']);
    // The line's six fields are fixed by the type; a timestamp in it is caught by the live spec's exact key set and by the contracts.
    expect(read).toMatch(/readonly attributionId: MemberAttributionId;/);
    expect(read).not.toMatch(/readonly capturedAt/);
    expect(read).not.toMatch(/readonly memberId/);
  });
});
