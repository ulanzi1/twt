// Story 13.4 (Task 2.1; I1; TR2) — the 13.3b step fragments became BUILDERS that take their placeholders and aliases. Built with 13.3b's
// own arguments (`ma` / `l`, `$1` Pariwar, `$3` joining types) each must be TEXTUALLY the constant 13.3b ran — the SNAPSHOT below was
// captured from the pre-refactor file (`ad83cdd8`). A change here is a change to 13.3b's statements: STOP and re-check its EXPLAIN proofs.

import { describe, expect, it } from 'vitest';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { FEE_WINDOW_DAYS as BROUGHT_IN_FEE_WINDOW_DAYS } from '../../src/attribution-code/index.js';
import {
  contributionExistsSql,
  erasedSql,
  FEE_WINDOW_DAYS,
  feeDaysLeftSql,
  hasJoinedSql,
  healthFormFilledSql,
  IDENTITY_CHECKED_SQL,
  latestReachCheckSql,
  LINE_FILTER_SQL,
  lineFilterSql,
  nomineesGivenSql,
  notDisownedSql,
  receiptExistsSql,
  stepsFromSql,
  termsAcceptedSql,
  TODAY_IST_SQL,
  workplaceGivenSql,
  designationGivenSql,
} from '../../src/member-attribution/read.js';

/** The pre-refactor constants, verbatim (JSON-escaped). */
const SNAPSHOT = {
  ERASED_SQL: "coalesce((SELECT m.state = 'anonymized' FROM members m WHERE m.member_id = ma.member_id AND m.pariwar_id = ma.pariwar_id), false)",
  HAS_JOINED_SQL: "EXISTS (\n      SELECT 1 FROM events_log e\n       WHERE e.pariwar_id = ma.pariwar_id AND e.stream_id = ma.member_id\n         AND e.event_type = ANY($3::text[]) AND e.payload->>'from_state' = 'pending-fee')",
  LINE_FILTER_SQL: "NOT (coalesce((SELECT m.state = 'anonymized' FROM members m WHERE m.member_id = ma.member_id AND m.pariwar_id = ma.pariwar_id), false) AND NOT EXISTS (\n      SELECT 1 FROM events_log e\n       WHERE e.pariwar_id = ma.pariwar_id AND e.stream_id = ma.member_id\n         AND e.event_type = ANY($3::text[]) AND e.payload->>'from_state' = 'pending-fee'))",
  IDENTITY_CHECKED_SQL: "coalesce(k.verification_strength::text = 'aadhaar_kyc' OR k.trustee_verified, false)",
  STEPS_FROM_SQL: "lines l\n  LEFT JOIN LATERAL (\n    SELECT e.event_type, (e.occurred_at AT TIME ZONE 'Asia/Kolkata')::date AS joined_on\n      FROM events_log e\n     WHERE e.pariwar_id = $1 AND e.stream_id = l.member_id\n       AND e.event_type = ANY($3::text[]) AND e.payload->>'from_state' = 'pending-fee'\n     ORDER BY e.event_version\n     LIMIT 1\n  ) j ON true\n  LEFT JOIN member_kyc_profiles k ON k.member_id = l.member_id AND k.pariwar_id = $1",
  RECEIPT_EXISTS_SQL: "EXISTS (SELECT 1 FROM vyawastha_shulk_receipts r WHERE r.pariwar_id = $1 AND r.member_id = l.member_id)",
  CONTRIBUTION_EXISTS_SQL: "EXISTS (\n    SELECT 1 FROM member_contribution_ledger c WHERE c.pariwar_id = $1 AND c.member_id = l.member_id AND c.reversed_at IS NULL)",
  TODAY_IST_SQL: "(now() AT TIME ZONE 'Asia/Kolkata')::date",
} as const;

describe('Story 13.4 Task 2.1 — the builders reproduce 13.3b\'s SQL text exactly', () => {
  it('each fragment, built with 13.3b\'s placeholders and aliases, equals the snapshot', () => {
    expect(erasedSql('ma')).toBe(SNAPSHOT.ERASED_SQL);
    expect(hasJoinedSql('ma', '$3')).toBe(SNAPSHOT.HAS_JOINED_SQL);
    expect(lineFilterSql('ma', '$3')).toBe(SNAPSHOT.LINE_FILTER_SQL);
    expect(LINE_FILTER_SQL).toBe(SNAPSHOT.LINE_FILTER_SQL);
    expect(IDENTITY_CHECKED_SQL).toBe(SNAPSHOT.IDENTITY_CHECKED_SQL);
    expect(stepsFromSql({ lines: 'lines', l: 'l', pariwar: '$1', joiningTypes: '$3' })).toBe(SNAPSHOT.STEPS_FROM_SQL);
    expect(receiptExistsSql('l', '$1')).toBe(SNAPSHOT.RECEIPT_EXISTS_SQL);
    expect(contributionExistsSql('l', '$1')).toBe(SNAPSHOT.CONTRIBUTION_EXISTS_SQL);
    expect(TODAY_IST_SQL).toBe(SNAPSHOT.TODAY_IST_SQL);
  });

  it('other placeholders and aliases land where 13.3b\'s were — and nowhere else', () => {
    const built = stepsFromSql({ lines: 'judged_lines', l: 'x', pariwar: '$7', joiningTypes: '$9' });
    expect(built).toBe(
      SNAPSHOT.STEPS_FROM_SQL.replace(/^lines l/, 'judged_lines x')
        .replaceAll('l.member_id', 'x.member_id')
        .replaceAll('$1', '$7')
        .replaceAll('$3', '$9'),
    );
    expect(lineFilterSql('m2', '$5')).not.toContain('$3');
    expect(lineFilterSql('m2', '$5')).not.toMatch(/\bma\./);
  });

  it('refuses anything but a bare alias or a positional placeholder (internal callers; ⛔ SQL injected through a builder)', () => {
    expect(() => erasedSql('ma; DROP')).toThrow(TypeError);
    expect(() => hasJoinedSql('ma', '3')).toThrow(TypeError);
    expect(() => receiptExistsSql('l', '$0')).toThrow(TypeError);
    expect(() => stepsFromSql({ lines: 'Lines', l: 'l', pariwar: '$1', joiningTypes: '$3' })).toThrow(TypeError);
  });
});

// Story 13.3f (AC2, AC3; DL1, DL4) — the checklist's four record steps are NEW builders beside the snapshot-pinned ones (the snapshot above
// is unchanged), existence only; the 30-day window is ONE number shared with 13.4.
describe('Story 13.3f — the checklist builders', () => {
  // Story 3.20 (`-633` Q5 A) — `member_designations`, a fifth record step.
  const STEP_TABLES = ['consent_records', 'member_postings', 'member_designations', 'member_nominees', 'member_medical_disclosures'] as const;
  const BUILT = {
    consent_records: termsAcceptedSql('l', '$1'),
    member_postings: workplaceGivenSql('l', '$1'),
    member_designations: designationGivenSql('l', '$1'),
    member_nominees: nomineesGivenSql('l', '$1'),
    member_medical_disclosures: healthFormFilledSql('l', '$1'),
  } as const;

  it.each(STEP_TABLES)('%s — the fragment begins `EXISTS (SELECT 1 FROM <table> ` (existence only — ⛔ a column is selected)', (table) => {
    expect(BUILT[table].startsWith(`EXISTS (SELECT 1 FROM ${table} `)).toBe(true);
    expect(BUILT[table]).toContain('pariwar_id = $1');
    expect(BUILT[table]).toMatch(/= l\.member_id/);
  });

  it('Story 3.20 — designation counts only a row WITH a value (an erased row is NULL)', () => {
    expect(BUILT.member_designations).toContain('mdg.designation IS NOT NULL');
  });

  it('terms is a VALID tc_acceptance consent on the DB clock (granted ≤ now < revoked — `consentExists` without `validAt`)', () => {
    expect(BUILT.consent_records).toContain(`cr.consent_type = 'tc_acceptance'`);
    expect(BUILT.consent_records).toContain('cr.granted_at <= now()');
    expect(BUILT.consent_records).toContain('(cr.revoked_at IS NULL OR now() < cr.revoked_at)');
  });

  it('by a source count, the four step tables appear in read.ts ONLY inside their builders (once each)', () => {
    const src = readFileSync(join(__dirname, '../../src/member-attribution/read.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const t of STEP_TABLES) expect({ t, n: src.split(`FROM ${t} `).length - 1 }).toEqual({ t, n: 1 });
    for (const t of STEP_TABLES) expect({ t, n: src.split(t).length - 1 }).toEqual({ t, n: 1 });
  });

  it('the builders refuse anything but a bare alias / placeholder', () => {
    expect(() => termsAcceptedSql('l; DROP', '$1')).toThrow(TypeError);
    expect(() => nomineesGivenSql('l', '1')).toThrow(TypeError);
    expect(() => feeDaysLeftSql('J')).toThrow(TypeError);
  });

  it('DL4 — the countdown: NULL before Submit (explicitly — `LEAST` ignores a NULL), capped at the window, on the IST "today"', () => {
    expect(feeDaysLeftSql('j')).toBe(
      `CASE WHEN j.joined_on IS NULL THEN NULL ELSE LEAST(30, (j.joined_on + 30) - ${TODAY_IST_SQL}) END`,
    );
  });

  it('DL4 — `FEE_WINDOW_DAYS` is declared ONCE (read.ts) and 13.4 re-exports the same binding', () => {
    expect(FEE_WINDOW_DAYS).toBe(30);
    expect(BROUGHT_IN_FEE_WINDOW_DAYS).toBe(FEE_WINDOW_DAYS);
    const broughtIn = readFileSync(join(__dirname, '../../src/attribution-code/brought-in.ts'), 'utf8');
    expect(broughtIn).toContain(`export { FEE_WINDOW_DAYS } from '../member-attribution/read.js';`);
    expect(broughtIn).not.toMatch(/const FEE_WINDOW_DAYS\s*=/);
  });

  // Story 13.9 (I20) — the mark is a reason to leave the worker's list and the officers' counts, ⛔ 13.6's patterns: they read `lineFilterSql`.
  it('a disowned line is its own predicate, on the outer alias, and not part of the shared line filter', () => {
    expect(notDisownedSql('ma')).toBe('(SELECT mad.attribution_id FROM member_attribution_disowned mad WHERE mad.attribution_id = ma.attribution_id) IS DISTINCT FROM ma.attribution_id');
    expect(() => notDisownedSql('ma; DROP')).toThrow(TypeError);
    expect(lineFilterSql('ma', '$2')).not.toContain('disowned');
    const src = (f: string): string => readFileSync(join(__dirname, '../../src/attribution-code', f), 'utf8');
    expect(src('brought-in.ts')).toContain("notDisownedSql('ma')");
    expect(src('signals.ts')).not.toMatch(/disowned/i);
  });
});

// Story 13.6a (Task 2.3; F1, F4; I2, I3) — the latest reach check is its own builder: ⛔ inside the shared steps (13.4's counts would read it), ⛔ in the
// keyset statement (1), whose plan AC1 pins.
describe('Story 13.6a — the latest reach check builder', () => {
  it('reads one row, newest ask first, of this line in this Pariwar; ⛔ the officer, ⛔ the outcome', () => {
    const built = latestReachCheckSql('l', '$1');
    expect(built).toContain('FROM field_worker_reach_checks c');
    expect(built).toContain('c.pariwar_id = $1 AND c.attribution_id = l.attribution_id');
    expect(built).toContain('ORDER BY c.asked_at DESC, c.check_id DESC');
    expect(built).toContain('LIMIT 1');
    expect(built).not.toMatch(/outcome|checked_by|checked_at/);
    expect(() => latestReachCheckSql('l; DROP', '$1')).toThrow(TypeError);
    expect(() => latestReachCheckSql('l', '1')).toThrow(TypeError);
  });

  it('⛔ in the shared steps, the line filter or the keyset statement', () => {
    expect(stepsFromSql({ lines: 'lines', l: 'l', pariwar: '$1', joiningTypes: '$3' })).not.toContain('reach');
    expect(LINE_FILTER_SQL).not.toContain('reach');
    const src = readFileSync(join(__dirname, '../../src/member-attribution/read.ts'), 'utf8');
    const keyset = src.slice(src.indexOf('const LINES_FROM_SQL'), src.indexOf('export const IDENTITY_CHECKED_SQL'));
    expect(keyset.length).toBeGreaterThan(200);
    expect(keyset).not.toMatch(/reach/i);
  });
});
