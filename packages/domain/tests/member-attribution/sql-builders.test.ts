// Story 13.4 (Task 2.1; I1; TR2) — the 13.3b step fragments became BUILDERS that take their placeholders and aliases. Built with 13.3b's
// own arguments (`ma` / `l`, `$1` Pariwar, `$3` joining types) each must be TEXTUALLY the constant 13.3b ran — the SNAPSHOT below was
// captured from the pre-refactor file (`ad83cdd8`). A change here is a change to 13.3b's statements: STOP and re-check its EXPLAIN proofs.

import { describe, expect, it } from 'vitest';

import {
  contributionExistsSql,
  erasedSql,
  hasJoinedSql,
  IDENTITY_CHECKED_SQL,
  LINE_FILTER_SQL,
  lineFilterSql,
  receiptExistsSql,
  stepsFromSql,
  TODAY_IST_SQL,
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
