// packages/contracts/tests/reconciliation.test.ts — Story 9.2 (Task 5).
//
// Guards the parse-result summary contract: `.strict()`, a bank by its name (Story 7.19), and the
// no-shadow discipline (the summary carries NO full BankStatementEntry / UTR / sender data).

import { reconciliation, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';
import { assertStrict } from '../src/_common/strict.js';
import {
  BankStatementFallbackAck,
  BankStatementFallbackReason,
  STATEMENT_SET_ASIDE_REASON_CODES,
  STATEMENT_STATUSES,
  STATEMENT_WITHDRAW_REASON_CODES,
  StatementWithdrawRequest,
  StatementWithdrawalCount,
  ACCOUNT_STATES,
  MISSING_STATEMENTS,
  AcceptTranscriptionRequest,
  CloseTranscriptionRequest,
  HandReading,
  LIST_DOUBTS,
  OpenStatementResponse,
  STATEMENT_LIST_MAX_LINES,
  STATEMENT_LIST_MAX_PAISE,
  SendStatementListRequest,
  SendStatementListResponse,
  StatementListLine,
  TRANSCRIPTION_CLOSE_REASON_CODES,
  TRANSCRIPTION_SEND_BACK_REASONS,
  TRANSCRIPTION_WAITS,
  TranscriptionLine,
  TranscriptionQuery,
  TranscriptionResponse,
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
    expect(BankStatementUploadRequest.parse({ account_rank: '2' })).toEqual({ account_rank: 2 }); // Story 7.18: as an address carries it
    for (const bad of [{ bank_name: '' }, { bank_code: 'axis' }, { password: 'x' }, { account_rank: '3' }, { account_rank: '' }, { account_number: '1' }]) expect(() => BankStatementUploadRequest.parse(bad)).toThrow();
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
    expect(MISSING_STATEMENTS).toEqual(reconciliation.MISSING_STATEMENTS);
    expect(ACCOUNT_STATES).toEqual(reconciliation.ACCOUNT_STATES); // Story 7.18
  });

  it('LOCKSTEP: the reasons for withdrawing a statement are the domain’s, in the same order (Story 7.16); no free text, and a count is a number only', () => {
    expect(STATEMENT_WITHDRAW_REASON_CODES).toEqual(reconciliation.STATEMENT_WITHDRAW_REASON_CODES);
    for (const reason_code of STATEMENT_WITHDRAW_REASON_CODES) expect(StatementWithdrawRequest.safeParse({ reason_code }).success).toBe(true);
    for (const bad of [{}, { reason_code: 'file_unreadable' }, { reason_code: 'other_drive', note: 'Ramesh' }]) expect(StatementWithdrawRequest.safeParse(bad).success).toBe(false);
    expect(StatementWithdrawalCount.safeParse({ confirmed_payments: 0 }).success).toBe(true);
    for (const bad of [{ confirmed_payments: -1 }, { confirmed_payments: 1, members: [] }]) expect(StatementWithdrawalCount.safeParse(bad).success).toBe(false);
  });

  it('LOCKSTEP: a list for a statement — why it waits, what is in doubt, why it is sent back or closed, and its size (Story 7.17)', () => {
    expect(TRANSCRIPTION_WAITS).toEqual(schema.TRANSCRIPTION_WAITS);
    expect(LIST_DOUBTS).toEqual(schema.TRANSCRIPTION_DOUBTS);
    expect(TRANSCRIPTION_SEND_BACK_REASONS).toEqual(schema.TRANSCRIPTION_SEND_BACK_REASONS);
    expect(TRANSCRIPTION_CLOSE_REASON_CODES).toEqual(reconciliation.TRANSCRIPTION_CLOSE_REASON_CODES);
    expect(STATEMENT_LIST_MAX_LINES).toBe(reconciliation.MAX_LIST_LINES);
  });

  it('7.17 — every body is .strict(), and a list’s lines are what the bank can print', () => {
    for (const body of [SendStatementListRequest, StatementListLine, TranscriptionLine, TranscriptionQuery, TranscriptionResponse, AcceptTranscriptionRequest, HandReading, OpenStatementResponse]) {
      expect(() => assertStrict(body)).not.toThrow();
    }
    const line = { date: '2026-12-02', amount_paise: 50_000, payment_number: '512345678901' };
    expect(StatementListLine.safeParse(line).success).toBe(true);
    expect(StatementListLine.safeParse({ ...line, payment_number: null, amount_paise: STATEMENT_LIST_MAX_PAISE }).success).toBe(true);
    for (const wrong of [{ amount_paise: 0 }, { amount_paise: -1 }, { amount_paise: 1.5 }, { amount_paise: STATEMENT_LIST_MAX_PAISE + 1 }, { date: '2026-02-30' }, { date: '0000-01-01' }, { date: '02/12/2026' }, { payment_number: '' }, { balance: 1 }]) {
      expect([wrong, StatementListLine.safeParse({ ...line, ...wrong }).success]).toEqual([wrong, false]);
    }
    const doubt = { code: 'number_other_side', line: null, date: '2026-12-02' }; // Story 7.28: about the whole list
    expect(SendStatementListResponse.safeParse({ outcome: 'doubts', doubts: [doubt] }).success).toBe(true);
    // Story 7.27: the check ran out of time. ⛔ Nothing beside it: no line, no number, no days.
    expect(SendStatementListResponse.parse({ outcome: 'not_finished' })).toEqual({ outcome: 'not_finished' });
    expect(SendStatementListResponse.safeParse({ outcome: 'not_finished', line_count: 2 }).success).toBe(false);
    const seen = {
      transcription_id: '00000000-0000-4000-8000-000000000001', state: 'submitted', waits_for: 'numbers', sent_at: '2026-12-02T06:00:00.000Z', sent_by: 'Asha', covers: { from: '2026-12-01', to: '2026-12-15' },
      covers_entered: false, days: { from: null, to: null }, may_check: true, count: 'not_needed', lines: [], left_out_near: [], send_back_reason: null,
    };
    expect(TranscriptionResponse.parse(seen)).not.toHaveProperty('numbers_other_side'); // absent for whoever may not check
    for (const said of [true, false]) expect(TranscriptionResponse.parse({ ...seen, numbers_other_side: said }).numbers_other_side).toBe(said);
    for (const wrong of ['above', 3, null]) expect(TranscriptionResponse.safeParse({ ...seen, numbers_other_side: wrong }).success).toBe(false);
    const list = { transcription_id: '00000000-0000-4000-8000-000000000001', lines: Array(STATEMENT_LIST_MAX_LINES).fill(line), covers: null, no_deposits: false, second_person: false };
    expect(SendStatementListRequest.safeParse(list).success).toBe(true);
    expect(SendStatementListRequest.safeParse({ ...list, lines: [...list.lines, line] }).success).toBe(false);
  });

  it('7.17 — "read in another statement" names the other one, and nothing else does', () => {
    const other = '00000000-0000-4000-8000-000000000001';
    expect(CloseTranscriptionRequest.safeParse({ reason_code: 'read_in_another_statement', read_statement_event_id: other }).success).toBe(true);
    expect(CloseTranscriptionRequest.safeParse({ reason_code: 'read_in_another_statement' }).success).toBe(false);
    for (const reason_code of ['not_a_statement', 'cannot_be_read', 'stored_file_missing']) {
      expect(CloseTranscriptionRequest.safeParse({ reason_code }).success).toBe(true);
      expect(CloseTranscriptionRequest.safeParse({ reason_code, read_statement_event_id: other }).success).toBe(false);
    }
  });
});
