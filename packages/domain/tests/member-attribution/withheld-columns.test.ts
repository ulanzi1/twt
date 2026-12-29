// Story 13.3b (I2, I8; AC10's mutants) — the people reads SELECT none of the withheld columns. A source scan over the directory's
// files (comments stripped): every column the worker must never see, by name. The scan is proved RED against planted mutants, so a
// green run means the columns are absent, not that the regex is blind.
// Story 13.3f (AC3) — the checklist reads four more tables (existence only) and the identity facts: the list gained the REAL Tier-1 and
// step columns (13.3b's `nominee_name_ciphertext` / `answers_ciphertext` exist nowhere); a nominee's name is banned by ALIAS (a bare
// `name_ciphertext` is the KYC row's, `k.`), and every `name_ciphertext` in read.ts is pinned to `k.` or the row field.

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
  // nominee / health (13.3b's two names, which exist nowhere, are kept as a harmless belt)
  'nominee_name_ciphertext',
  'answers_ciphertext',
  // Story 13.3f — the step tables' real columns (existence only is read) and the identity act's note
  'address_ciphertext',
  'relationship',
  'split_pct',
  'disclosed_conditions_ciphertext',
  'additional_context_ciphertext',
  'condition_count',
  'consent_payload',
  'consent_artifact_ref',
  'district',
  'workplace_id',
  'note_ciphertext',
  // Story 13.6a (`-722` Q3 A) — who answered and when (what they found is its own leg below): the worker is told only that the Trust looked
  'checked_by',
  'checked_by_display',
  'checked_at',
];

/** A nominee's / anyone's name through an alias other than the KYC row's `k` (or the TS row field `r.`) — 13.3f AC3. */
const FOREIGN_NAME = /(?<![A-Za-z0-9_])([a-z_][a-z0-9_]*)\.name_ciphertext(?![A-Za-z0-9_])/g;
/** The claim module's death predicates — ⛔ read on this surface (13.3f DL3, uniform withholding). */
const DEATH_PREDICATES = ['noStandingDeathReportSql', 'isDeathReportStanding'];

/** Strip `//` and block comments (a crude scanner — the directory holds no string with `//` in it). */
function code(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function hits(src: string): string[] {
  const body = code(src);
  const columns = WITHHELD.filter((col) => new RegExp(`(?<![A-Za-z0-9_])(?:[a-z]+\\.)?${col}(?![A-Za-z0-9_])`).test(body));
  const names = [...body.matchAll(FOREIGN_NAME)].map((m) => m[1]!).filter((a) => a !== 'k' && a !== 'r').map((a) => `${a}.name_ciphertext`);
  const death = DEATH_PREDICATES.filter((f) => body.includes(f));
  return [...columns, ...names, ...death];
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.ts'));

describe('the people reads select no withheld column (I2, I8)', () => {
  // Amended by Story 13.3f: `identity-step.ts` holds DL3's facts statement and its pure rule (one place for the five words); it is scanned
  // like the rest.
  it('the directory has the read, the cursor and the identity step', () => {
    expect(files.sort()).toEqual(['cursor.ts', 'identity-step.ts', 'index.ts', 'read.ts']);
  });

  it.each(files)('%s names none of them', (f) => {
    expect(hits(readFileSync(join(DIR, f), 'utf8'))).toEqual([]);
  });

  it('RED against planted mutants — a receipt UTR, an amount, a mobile, the captured_at stamp in a line', () => {
    const read = readFileSync(join(DIR, 'read.ts'), 'utf8');
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, r.utr,'))).toEqual(['utr']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, amount_inr,'))).toEqual(['amount_inr']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, mi.mobile_ciphertext,'))).toEqual(['mobile_ciphertext']);
    // Story 13.3f — a nominee's relationship, a health answer, a nominee's name through ANY alias, a death predicate.
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, mn.relationship,'))).toEqual(['relationship']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, md.disclosed_conditions_ciphertext,'))).toEqual(['disclosed_conditions_ciphertext']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, mn.name_ciphertext,'))).toEqual(['mn.name_ciphertext']);
    expect(hits(read.replace('SELECT l.attribution_id,', 'SELECT l.attribution_id, x9.name_ciphertext,'))).toEqual(['x9.name_ciphertext']);
    expect(hits(read.replace('SELECT c.check_id,', 'SELECT c.check_id, c.checked_by_display,'))).toEqual(['checked_by_display']); // Story 13.6a
    const step = readFileSync(join(DIR, 'identity-step.ts'), 'utf8');
    expect(hits(step.replace('SELECT m.member_id,', 'SELECT m.member_id, v.note_ciphertext,'))).toEqual(['note_ciphertext']);
    expect(hits(`${step}\nconst x = isDeathReportStanding;`)).toEqual(['isDeathReportStanding']);
    // The line's eleven fields are fixed by the type; a timestamp in it is caught by the live spec's exact key set and by the contracts.
    expect(read).toMatch(/readonly attributionId: MemberAttributionId;/);
    expect(read).not.toMatch(/readonly capturedAt/);
    expect(read).not.toMatch(/readonly memberId/);
  });

  it('every `name_ciphertext` in read.ts is the KYC row\'s (`k.`) or the row field — once each where it is read', () => {
    const body = code(readFileSync(join(DIR, 'read.ts'), 'utf8'));
    const aliased = [...body.matchAll(FOREIGN_NAME)].map((m) => m[0]);
    expect(aliased.sort()).toEqual(['k.name_ciphertext', 'r.name_ciphertext']);
    expect(body).toContain('nameCiphertext: r.name_ciphertext');
  });

  // Story 13.6a (`-722` Q3 A) — read.ts names no `outcome` at all (identity-step.ts reads the identity act's own, so the shared list cannot ban it).
  it('read.ts never reads what the officer found about a person the worker cannot reach', () => {
    const read = code(readFileSync(join(DIR, 'read.ts'), 'utf8'));
    expect(read).toContain('FROM field_worker_reach_checks c'); // it does read the check
    expect(read).not.toMatch(/outcome/);
    expect(read.replace('SELECT c.check_id,', 'SELECT c.check_id, c.outcome,')).toMatch(/outcome/); // the replace lands: the leg can fail
  });
});
