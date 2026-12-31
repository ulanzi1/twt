// <BankStatementUpload> pure view-resolver unit tests (Story 9.3, Task 6; AC1/AC2). DB-free, node-testable: the surface's render decisions live
// in upload-view.ts and are pinned here (the 9.1 console-view.test.ts precedent). What stands on screen is in `bank-statement-upload-render.test.ts`.

import { describe, expect, it } from 'vitest'

import { ApiError } from '@twt/api-client'
import type { BankStatementUploadResponse, NomineeConsoleAccount, ParseResultSummary } from '@twt/contracts'

import {
  STATEMENT_PICKER_TYPES,
  accountPromptKey,
  accountToSend,
  isAccountListOld,
  fallbackReasonCopyKey,
  resolveUploadFailure,
  resolveUploadOutcomeView,
  resolveUploadRefusal,
  stageForOutcome,
  summaryCounts,
} from '../../components/nominee-console/upload-view'
import { CallTimeoutError } from '../../lib/with-timeout'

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

describe('resolveUploadFailure — "try again in a little while" only where waiting helps (Story 7.25, AC6)', () => {
  const api = (status: number, code: string) => new ApiError(status, `reconciliation.${code}`, 'x')
  /** [what came back, the words, where it leads with no password typed, final?, the helpline's button?] */
  const rows: readonly (readonly [string, unknown, string | null, string, boolean, boolean])[] = [
    ['the drive was Verified', api(404, 'no_active_pool'), 'upload.error.checked', 'checked', true, false],
    ['no statement', api(422, 'not_a_statement_file'), null, 'refused', true, false],
    ['too large', api(413, 'too_large'), 'upload.error.too_large', 'default', true, false],
    ['a bare 413, from a server in front of ours', new ApiError(413, 'http.413', 'x'), 'upload.error.too_large', 'default', true, false],
    ['quarantined', api(400, 'file_quarantined'), 'upload.error.quarantined', 'default', true, false],
    ['empty', api(400, 'empty'), 'upload.error.quarantined', 'default', true, false],
    ['no file', api(400, 'no_file'), 'upload.error.quarantined', 'default', true, false],
    ['a 400 this app does not know', api(400, 'some_future_code'), 'upload.error.call_us', 'default', true, true],
    ['a 403', new ApiError(403, 'auth.step_up_required', 'x'), 'upload.error.call_us', 'default', true, true],
    ['a 404 that is not the drive’s', new ApiError(404, 'http.404', 'x'), 'upload.error.call_us', 'default', true, true],
    ['locked', api(422, 'password_needed'), null, 'password', false, false],
    ['a wrong password', api(422, 'password_wrong'), 'upload.password.wrong', 'password', false, false],
    ['a password the server cannot use', api(400, 'password_malformed'), 'upload.password.wrong', 'password', false, false],
    ...['account_required', 'account_not_on_claim', 'bank_required', 'bank_not_on_claim'].map((code) => [code, api(400, code), 'upload.error.generic', 'default', false, false] as const),
    ['the store is down', api(503, 'storage_unavailable'), 'upload.error.unavailable', 'default', false, false],
    ['two at once', api(503, 'append_contention'), 'upload.error.generic', 'default', false, false],
    ['too many in a minute', new ApiError(429, 'http.429', 'x'), 'upload.error.generic', 'default', false, false],
    ['a 408', new ApiError(408, 'http.408', 'x'), 'upload.error.generic', 'default', false, false],
    ['a 401: on a poor connection the app sends no token', new ApiError(401, 'auth.session_required', 'x'), 'upload.error.generic', 'default', false, false],
    ['a 500', new ApiError(500, 'internal', 'x'), 'upload.error.generic', 'default', false, false],
    ['a 5xx this app does not know', api(503, 'some_future_code'), 'upload.error.generic', 'default', false, false],
    ['no connection', new TypeError('Network request failed'), 'upload.error.generic', 'default', false, false],
    ['no answer in time', new CallTimeoutError(), 'upload.error.generic', 'default', false, false],
  ]

  it.each(rows)('%s', (_name, err, words, stage, final, callUs) => {
    expect(resolveUploadFailure(err, false)).toMatchObject({ words, stage, final, callUs })
    // With a password typed only what may still succeed stays on the password screen: ⛔ a file refused for good is not left there, to be sent again in vain.
    expect(resolveUploadFailure(err, true)).toMatchObject({ words, stage: final ? stage : 'password', final, callUs })
  })

  it('the typed password is emptied only where it was the wrong one, ⛔ not after a lost connection', () => {
    expect(rows.filter(([, err]) => resolveUploadFailure(err, true).asksPassword).map(([name]) => name)).toEqual(['locked', 'a wrong password', 'a password the server cannot use'])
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
