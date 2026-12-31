// <BankStatementUpload> pure view-resolver unit tests (Story 9.3, Task 6; AC1/AC2). DB-free, node-testable —
// the mobile app has no render harness, so the surface's render decisions live in upload-view.ts and are
// pinned here (the 9.1 console-view.test.ts precedent).

import { describe, expect, it } from 'vitest'

import { ApiError } from '@twt/api-client'
import type { BankStatementUploadResponse, NomineeConsoleAccount, ParseResultSummary } from '@twt/contracts'

import {
  STATEMENT_PICKER_TYPES,
  accountPromptKey,
  accountToSend,
  isAccountListOld,
  fallbackReasonCopyKey,
  resolveUploadOutcomeView,
  resolveUploadRefusal,
  stageForOutcome,
  summaryCounts,
  uploadErrorNoticeKey,
} from '../../components/nominee-console/upload-view'

const summary: ParseResultSummary = {
  bank_code: 'Uttar Bihar Gramin Bank',
  rows_parsed: 12,
  rows_rejected: 2,
  rejected_breakdown: {
    'unparseable-date': 1,
    'missing-amount': 1,
    'empty-row': 0,
    'ambiguous-direction': 0,
    'ambiguous-amount': 0,
  },
  parser_version: 'table@2',
}

describe('resolveUploadOutcomeView', () => {
  it('a parsed outcome → parse-success view carrying the summary + a copy key (never a raw count)', () => {
    const res: BankStatementUploadResponse = { outcome: 'parsed', summary }
    const view = resolveUploadOutcomeView(res)
    expect(view.kind).toBe('parse-success')
    if (view.kind === 'parse-success') {
      expect(view.summary.rows_parsed).toBe(12)
      expect(view.parsedRowsLabelKey).toBe('upload.success.rows')
    }
    expect(stageForOutcome(res)).toBe('parse-success')
  })

  it('a fallback outcome → parse-failure view with a dignified reason copy key + the SLA (never "error")', () => {
    const res: BankStatementUploadResponse = {
      outcome: 'fallback',
      fallback: { reason: 'unsupported_file', slaHours: 48 },
    }
    const view = resolveUploadOutcomeView(res)
    expect(view.kind).toBe('parse-failure')
    if (view.kind === 'parse-failure') {
      expect(view.reasonCopyKey).toBe('upload.fallback.reason_unsupported')
      expect(view.slaHours).toBe(48)
      expect(view.summary).toBeNull()
      // The copy key never leaks a raw machine token / the word "error".
      expect(view.reasonCopyKey).not.toMatch(/error|invalid|failed[^_]/i)
    }
    expect(stageForOutcome(res)).toBe('parse-failure')
  })

  it('a parse_failed fallback carries the summary through so the surface can still explain "0 of N read"', () => {
    const zero: ParseResultSummary = { ...summary, rows_parsed: 0, rows_rejected: 5 }
    const res: BankStatementUploadResponse = {
      outcome: 'fallback',
      fallback: { reason: 'parse_failed', slaHours: 48, summary: zero },
    }
    const view = resolveUploadOutcomeView(res)
    expect(view.kind).toBe('parse-failure')
    if (view.kind === 'parse-failure') {
      expect(view.summary?.rows_parsed).toBe(0)
      expect(view.reasonCopyKey).toBe('upload.fallback.reason_parse_failed')
    }
  })
})

describe('fallbackReasonCopyKey — every reason maps to a Pattern-4 key (dignified, never "error")', () => {
  it.each([
    ['unsupported_file', 'upload.fallback.reason_unsupported'],
    ['unknown_bank', 'upload.fallback.reason_unknown_bank'],
    ['parse_failed', 'upload.fallback.reason_parse_failed'],
    ['anything-else', 'upload.fallback.reason_requested'], // total (unknown → the neutral default)
  ])('%s → %s', (reason, key) => {
    expect(fallbackReasonCopyKey(reason)).toBe(key)
  })
})

describe('summaryCounts', () => {
  it('surfaces the SERVER counts verbatim (the client never recomputes)', () => {
    expect(summaryCounts(summary)).toEqual({ parsed: 12, rejected: 2 })
  })
})

describe('uploadErrorNoticeKey — each server error.code gets its own dignified copy (never one generic message for everything)', () => {
  it.each([
    ['reconciliation.too_large', 'upload.error.too_large'],
    ['reconciliation.file_quarantined', 'upload.error.quarantined'],
    ['reconciliation.storage_unavailable', 'upload.error.unavailable'],
    ['reconciliation.empty', 'upload.error.generic'], // a recognized ApiError with no dedicated copy yet
    ['some-future-code', 'upload.error.generic'], // forward-compat: an unrecognized code never crashes
  ])('ApiError(%s) → %s', (code, key) => {
    expect(uploadErrorNoticeKey(new ApiError(400, code, 'message'))).toBe(key)
  })

  it('a non-ApiError failure (e.g. a network error) falls back to the generic dignified copy', () => {
    expect(uploadErrorNoticeKey(new TypeError('Network request failed'))).toBe('upload.error.generic')
  })

  it('a virus-quarantined file never gets the same copy as a transient storage outage', () => {
    const quarantined = uploadErrorNoticeKey(new ApiError(400, 'reconciliation.file_quarantined', 'x'))
    const unavailable = uploadErrorNoticeKey(new ApiError(503, 'reconciliation.storage_unavailable', 'x'))
    expect(quarantined).not.toBe(unavailable)
  })
})

describe('Story 7.19 — a refusal is not a failure: nothing was stored, and the family can do something about it', () => {
  it.each([
    ['reconciliation.not_a_statement_file', 'not-a-statement'],
    ['reconciliation.password_needed', 'password-needed'],
    ['reconciliation.password_wrong', 'password-wrong'],
    ['reconciliation.too_large', null],
    ['reconciliation.storage_unavailable', null],
  ])('%s → %s', (code, refusal) => {
    expect(resolveUploadRefusal(new ApiError(422, code, 'x'))).toBe(refusal)
  })
  it('a lost connection is no refusal', () => expect(resolveUploadRefusal(new TypeError('Network request failed'))).toBeNull())

  const one = (accountRank: 1 | 2, over: Partial<NomineeConsoleAccount> = {}): NomineeConsoleAccount => ({ accountRank, bankName: 'Axis Bank', accountNumber: `3091827364550${accountRank}`, branch: null, ask: null, ...over })

  it('the account is asked only of a family with two, and only one of THEM is sent; the only one is known (Story 7.18)', () => {
    const [a, b] = [one(1), one(2)]
    expect(accountToSend([], null)).toEqual({ ask: false, account: undefined })
    expect(accountToSend([a], null)).toEqual({ ask: false, account: a })
    expect(accountToSend([a, b], null)).toEqual({ ask: true, account: undefined })
    expect(accountToSend([a, b], 2)).toEqual({ ask: true, account: b })
  })

  it('"which account" where both are at one bank; where the banks differ, the bank question stays', () => {
    expect(accountPromptKey([one(1), one(2, { bankName: ' axis  bank' })])).toBe('upload.account_prompt')
    expect(accountPromptKey([one(1), one(2, { bankName: 'Canara Bank' })])).toBe('upload.bank_prompt')
  })

  it('any refusal about the account or the bank asks the console again', () => {
    for (const code of ['account_required', 'account_not_on_claim', 'bank_required', 'bank_not_on_claim']) expect(isAccountListOld(new ApiError(400, `reconciliation.${code}`, 'x'))).toBe(true)
    expect(isAccountListOld(new ApiError(400, 'reconciliation.empty', 'x'))).toBe(false)
  })

  it('every label a phone puts on a text statement is offered', () => {
    for (const type of ['text/csv', 'application/csv', 'text/x-csv', 'text/tab-separated-values', 'text/plain']) expect(STATEMENT_PICKER_TYPES).toContain(type)
  })

  it('the phone is not offered pictures (`2026-12-27-678`)', () => {
    expect(STATEMENT_PICKER_TYPES.filter((type) => type.startsWith('image/') || type === '*/*')).toEqual([])
  })
})
