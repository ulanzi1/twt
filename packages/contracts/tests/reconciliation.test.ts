// packages/contracts/tests/reconciliation.test.ts — Story 9.2 (Task 5).
//
// Guards the parse-result summary contract: `.strict()`, a bank by its name (Story 7.19), and the
// no-shadow discipline (the summary carries NO full BankStatementEntry / UTR / sender data).

import { reconciliation } from '@twt/domain';
import { describe, expect, it } from 'vitest';
import { assertStrict } from '../src/_common/strict.js';
import {
  BankStatementFallbackAck,
  BankStatementFallbackReason,
  STATEMENT_SET_ASIDE_REASON_CODES,
  STATEMENT_STATUSES,
  BankStatementUploadRequest,
  BankStatementUploadResponse,
  ParseResultSummary,
  RejectedRowBreakdown,
} from '../src/reconciliation/index.js';

describe('reconciliation parse-result contract', () => {
  const valid = {
    bank_code: 'sbi',
    rows_parsed: 48,
    rows_rejected: 2,
    rejected_breakdown: {
      'unparseable-date': 1,
      'missing-amount': 1,
      'empty-row': 0,
      'ambiguous-direction': 0,
      'ambiguous-amount': 0,
    },
    parser_version: 'sbi@1',
  };

  it('accepts a well-formed summary', () => {
    expect(ParseResultSummary.parse(valid)).toBeTruthy();
  });

  it('is .strict() (summary + breakdown)', () => {
    expect(() => assertStrict(ParseResultSummary)).not.toThrow();
    expect(() => assertStrict(RejectedRowBreakdown)).not.toThrow();
    expect(() => ParseResultSummary.parse({ ...valid, surprise: 1 })).toThrow();
  });

  it('rejects a negative / non-integer count', () => {
    expect(() => ParseResultSummary.parse({ ...valid, rows_parsed: -1 })).toThrow();
    expect(() => ParseResultSummary.parse({ ...valid, rows_rejected: 1.5 })).toThrow();
  });

  it('the bank is a name: any bank in India, 1 to 100 characters (Story 7.19, AC7)', () => {
    for (const bank_code of ['Uttar Bihar Gramin Bank', 'sbi']) expect(ParseResultSummary.parse({ ...valid, bank_code }).bank_code).toBe(bank_code);
    for (const bank_code of ['', '  ', 'x'.repeat(101)]) expect(() => ParseResultSummary.parse({ ...valid, bank_code })).toThrow();
  });

  it('NO-SHADOW teeth: the summary carries no full-entry / PII field', () => {
    for (const field of ['entries', 'raw_row', 'transaction_id_utr', 'sender_name', 'sender_vpa', 'amount']) {
      expect(() => ParseResultSummary.parse({ ...valid, [field]: 'x' })).toThrow();
    }
  });
});

// ── Story 9.3 — the upload-transport shapes ───────────────────────────────────────────────────────────
describe('reconciliation upload-transport contract (Story 9.3)', () => {
  const validSummary = {
    bank_code: 'sbi',
    rows_parsed: 48,
    rows_rejected: 2,
    rejected_breakdown: {
      'unparseable-date': 1,
      'missing-amount': 1,
      'empty-row': 0,
      'ambiguous-direction': 0,
      'ambiguous-amount': 0,
    },
    parser_version: 'sbi@1',
  };

  it('the upload request is .strict(); a bank is named only when it must be; ⛔ a password in the address', () => {
    expect(() => assertStrict(BankStatementUploadRequest)).not.toThrow();
    expect(BankStatementUploadRequest.parse({})).toEqual({});
    const claim_case_id = '11111111-1111-1111-1111-111111111111';
    expect(BankStatementUploadRequest.parse({ bank_name: ' HDFC Bank ', claim_case_id })).toEqual({ bank_name: 'HDFC Bank', claim_case_id });
    expect(BankStatementUploadRequest.parse({ bank_code: 'sbi' })).toEqual({ bank_code: 'sbi' }); // an app from before 7.19
    for (const bad of [{ bank_name: '' }, { bank_code: 'axis' }, { password: 'x' }]) expect(() => BankStatementUploadRequest.parse(bad)).toThrow();
  });

  it('the upload response is a discriminated union — parsed carries the summary, fallback the ack', () => {
    const parsed = BankStatementUploadResponse.parse({ outcome: 'parsed', summary: validSummary });
    expect(parsed.outcome).toBe('parsed');
    const fb = BankStatementUploadResponse.parse({
      outcome: 'fallback',
      fallback: { reason: 'unsupported_file', slaHours: 48 },
    });
    expect(fb.outcome).toBe('fallback');
    // A parsed arm may not carry a fallback (and vice-versa) — the discriminant + .strict() enforce it.
    expect(() =>
      BankStatementUploadResponse.parse({ outcome: 'parsed', summary: validSummary, fallback: {} }),
    ).toThrow();
  });

  it('the fallback ack is .strict(); slaHours must be a positive integer', () => {
    expect(() => assertStrict(BankStatementFallbackAck)).not.toThrow();
    expect(() => BankStatementFallbackAck.parse({ reason: 'parse_failed', slaHours: 0 })).toThrow();
    expect(() =>
      BankStatementFallbackAck.parse({ reason: 'parse_failed', slaHours: 48, surprise: 1 }),
    ).toThrow();
  });

  it('LOCKSTEP: the contracts BankStatementFallbackReason matches the domain ReconciliationFallbackReason', () => {
    // Contracts cannot import @twt/domain at SOURCE (the bundle boundary), so the enum is re-declared and
    // kept in lockstep by THIS test-only cross-import ([[project_contracts_domain_bundle_boundary]]).
    expect([...BankStatementFallbackReason.options].sort()).toEqual(
      [...reconciliation.ReconciliationFallbackReason.options].sort(),
    );
  });

  it('LOCKSTEP: the reasons for setting a statement aside are the domain’s, in the same order (Story 7.14)', () => {
    expect(STATEMENT_SET_ASIDE_REASON_CODES).toEqual(reconciliation.STATEMENT_SET_ASIDE_REASON_CODES);
  });

  it('LOCKSTEP: a statement’s statuses are the domain’s, in the same order (Story 7.14)', () => {
    expect(STATEMENT_STATUSES).toEqual(reconciliation.STATEMENT_STATUSES);
  });
});
