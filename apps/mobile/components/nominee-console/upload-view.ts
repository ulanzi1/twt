// <BankStatementUpload> — the PURE view-decision logic (Story 9.3, Task 6; AC1/AC2/AC5).
//
// The mobile app has NO component-render harness (vitest = node-testable PURE logic only), so the upload
// surface's states + the parse-outcome → view mapping live HERE as pure functions the unit tests pin, and
// the `<BankStatementUpload>` component is a thin projection of them (the 9.1 console-view.ts precedent).
//
// Server-authoritative: the client resolves NOTHING about whether a file can be read — it POSTs the bytes and maps the answer to a view. A
// `parsed` outcome shows the summary; a `fallback` outcome shows the dignified "Hum aapke liye padh lenge" state + the two AC2 paths (retry /
// accept the human help). A file that is no statement, or a locked one, comes back as a typed refusal ({@link resolveUploadRefusal}): nothing
// was stored, and the Panel's words say what to do (Story 7.19, `2026-12-27-683`). NEVER "Error/Invalid/Failed" copy — every reason maps to a
// Pattern-4 i18n key.

import { ApiError } from '@twt/api-client'
import { BANK_STATEMENT_REFUSALS, type BankStatementUploadResponse, type NomineeConsoleAccount, type ParseResultSummary } from '@twt/contracts'

/**
 * The upload flow stages (UX-DR36, adapted to the CSV-first-with-fallback reality — no OCR path, D1):
 *   · `default`            — nothing picked yet (the file-source chooser).
 *   · `upload-in-progress` — the multipart POST is in flight.
 *   · `parse-processing`   — the server is parsing inline (~5s; the same request, a UI sub-phase).
 *   · `parse-success`      — the file was read → the summary preview.
 *   · `parse-failure`      — a real file a person must read → the dignified fallback + the two AC2 paths.
 *   · `refused`            — a photo, a scan or no statement: what to send, how to get it, and that we help.
 *   · `password`           — the file is locked: the picked file waits in memory for its password.
 *   · `save-and-resume`    — a paused/partial upload restored from the MMKV draft (UX-DR50).
 *   · `resume-failed`      — the local draft could not be restored → the helpline fallback (UX-DR50).
 */
export type BankStatementUploadStage =
  | 'default'
  | 'upload-in-progress'
  | 'parse-processing'
  | 'parse-success'
  | 'parse-failure'
  | 'refused'
  | 'password'
  | 'save-and-resume'
  | 'resume-failed'

/** The view the surface renders after an upload resolves — success (summary) or the human fallback. */
export type UploadOutcomeView =
  | { readonly kind: 'parse-success'; readonly summary: ParseResultSummary; readonly parsedRowsLabelKey: string }
  | {
      readonly kind: 'parse-failure'
      /** The i18n key for the dignified reason line (Pattern-4 — never "error"). */
      readonly reasonCopyKey: string
      /** The staff-transcription SLA in hours (the surface renders the 24–48h range from it). */
      readonly slaHours: number
      /** Present when a CSV parsed to zero usable rows — the surface can still show "0 of N read". */
      readonly summary: ParseResultSummary | null
    }

/** Map a fallback reason to its dignified i18n copy key (never a raw machine token in the UI). The
 *  `default` branch is a defensive neutral fallback for a reason token this client build doesn't
 *  recognize (forward-compat with a server ahead of the client) — not a distinct reachable reason today. */
export function fallbackReasonCopyKey(reason: string): string {
  switch (reason) {
    case 'unsupported_file':
      return 'upload.fallback.reason_unsupported'
    case 'unknown_bank':
      return 'upload.fallback.reason_unknown_bank'
    case 'parse_failed':
      return 'upload.fallback.reason_parse_failed'
    default:
      return 'upload.fallback.reason_requested'
  }
}

/**
 * Map the server's discriminated upload response to the outcome view. A `parsed` outcome → the summary
 * preview; a `fallback` outcome → the dignified human-fallback view + the reason copy key + the SLA. Total
 * over the union (the `.strict()` discriminated response makes this exhaustive).
 */
export function resolveUploadOutcomeView(response: BankStatementUploadResponse): UploadOutcomeView {
  if (response.outcome === 'parsed') {
    return {
      kind: 'parse-success',
      summary: response.summary,
      parsedRowsLabelKey: 'upload.success.rows',
    }
  }
  return {
    kind: 'parse-failure',
    reasonCopyKey: fallbackReasonCopyKey(response.fallback.reason),
    slaHours: response.fallback.slaHours,
    summary: response.fallback.summary ?? null,
  }
}

/** What a typed refusal asks of the family; `null` when the failure is something else ({@link uploadErrorNoticeKey}). */
export type UploadRefusal = 'not-a-statement' | 'password-needed' | 'password-wrong'

export function resolveUploadRefusal(err: unknown): UploadRefusal | null {
  if (!(err instanceof ApiError)) return null
  switch (err.code) {
    case BANK_STATEMENT_REFUSALS.notAStatementFile:
      return 'not-a-statement'
    case BANK_STATEMENT_REFUSALS.passwordNeeded:
      return 'password-needed'
    case BANK_STATEMENT_REFUSALS.passwordWrong:
      return 'password-wrong'
    default:
      return null
  }
}

const ACCOUNT_LIST_OLD: readonly string[] = [
  BANK_STATEMENT_REFUSALS.accountRequired, BANK_STATEMENT_REFUSALS.accountNotOnClaim, BANK_STATEMENT_REFUSALS.bankRequired, BANK_STATEMENT_REFUSALS.bankNotOnClaim,
]
/** The server's accounts are not the ones on screen: an old answer on the phone, or the claim was changed. The console must be asked again. */
export function isAccountListOld(err: unknown): boolean {
  return err instanceof ApiError && ACCOUNT_LIST_OLD.includes(err.code)
}

/** The account a file goes to (Story 7.18, AC8): the only one, or the one of two that was picked. `ask` holds the file button until one is. */
export function accountToSend(accounts: readonly NomineeConsoleAccount[], chosen: 1 | 2 | null): { readonly ask: boolean; readonly account: NomineeConsoleAccount | undefined } {
  if (accounts.length < 2) return { ask: false, account: accounts[0] }
  return { ask: true, account: accounts.find((a) => a.accountRank === chosen) }
}

/** "Which account?" where both are at one bank; where the banks differ, the bank question stays as it is (AC8). */
export function accountPromptKey(accounts: readonly NomineeConsoleAccount[]): 'upload.account_prompt' | 'upload.bank_prompt' {
  const banks = new Set(accounts.map((a) => a.bankName.trim().replace(/\s+/g, ' ').toLowerCase()))
  return banks.size < accounts.length ? 'upload.account_prompt' : 'upload.bank_prompt'
}

type Translate = (key: string, params?: Record<string, string>) => string
/**
 * "{bank}, account {number}" (F1, `2026-12-31-747`: the whole number). Where the number cannot be had just now, the branch; and where that does not tell the two
 * apart either, their place, in the words the drive's own page has for it.
 */
export function accountLabel({ bankName, accountNumber, branch, accountRank }: NomineeConsoleAccount, t: Translate, placeOf: (rank: string) => string): string {
  if (accountNumber !== null) return t('upload.account_label', { bank: bankName, number: accountNumber })
  return `${bankName}, ${branch ?? placeOf(String(accountRank))}`
}

/** What is asked of the family, account by account: F2 or F3, and F6 after F3. Empty when nothing is. */
export function askLines(accounts: readonly NomineeConsoleAccount[], label: (a: NomineeConsoleAccount) => string, t: Translate): readonly { readonly accountRank: 1 | 2; readonly lines: readonly string[] }[] {
  return accounts.flatMap((a) => {
    if (a.ask === null) return []
    const { why, from, printsNoDays } = a.ask
    return [{ accountRank: a.accountRank, lines: [t(`upload.ask.${why}`, { account: label(a), from: dayMonthYear(from) }), ...(why === 'days' && printsNoDays ? [t('upload.ask.prints_no_days')] : [])] }]
  })
}

/** `2026-12-24` as `24-12-2026`: the app's own form, in Latin digits, the same in both languages. */
export function dayMonthYear(day: string): string {
  return day.split('-').reverse().join('-')
}

/**
 * What the phone's file window offers. ⚠ Phones label files badly, so this only helps: the SERVER decides, from the bytes. ⛔ No pictures
 * (`2026-12-27-678`).
 */
export const STATEMENT_PICKER_TYPES: string[] = [
  'text/csv',
  'text/comma-separated-values',
  'text/x-csv',
  'application/csv',
  'text/tab-separated-values',
  'text/plain',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/pdf',
  'application/octet-stream',
]

/** Map an upload-request failure to a dignified i18n copy key (Pattern-4 — never "Error/Invalid/Failed").
 *  Keys on the server's `error.code` (the api-client doc contract for this endpoint: a 413/400/503
 *  surfaces as `ApiError`) so a quarantined file, an oversized file, and a storage outage each get their
 *  own honest copy instead of one generic "try again" that would invite resubmitting a rejected file.
 *  Anything unrecognized (a network failure, a code this client build doesn't know) falls back to the
 *  generic dignified retry copy. */
export function uploadErrorNoticeKey(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case 'reconciliation.too_large':
        return 'upload.error.too_large'
      case 'reconciliation.file_quarantined':
        return 'upload.error.quarantined'
      case 'reconciliation.storage_unavailable':
        return 'upload.error.unavailable'
      default:
        return 'upload.error.generic'
    }
  }
  return 'upload.error.generic'
}

/** The stage a resolved outcome drives (`parse-success` vs `parse-failure`). */
export function stageForOutcome(response: BankStatementUploadResponse): BankStatementUploadStage {
  return response.outcome === 'parsed' ? 'parse-success' : 'parse-failure'
}

/**
 * The interpolation values for the success summary line ("{parsed} rows read, {rejected} set aside"). The
 * numbers come STRAIGHT from the server summary — the client never recomputes a count (server-authoritative).
 */
export function summaryCounts(summary: ParseResultSummary): { parsed: number; rejected: number } {
  return { parsed: summary.rows_parsed, rejected: summary.rows_rejected }
}
