// packages/contracts/src/reconciliation/statement-drives.ts
//
// The Bank statements page — Story 7.14 (AC1, AC4):
//   · GET  /api/v1/p/:pariwarId/admin/reconciliation/drives
//   · POST /api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/set-aside
//
// ⛔ Never on the wire: an IFSC, a holder's name, a stored file's key, a payment number, a statement line, an actor id. An account NUMBER only inside `label`,
// and only where both accounts are at one bank (Story 7.18; `2026-12-31-745`): the answer goes out with `no-store`.
// The enums are declared again because a contracts SOURCE file must not import `@twt/domain`; `reconciliation.test.ts` pins them together.

import { z } from 'zod';

import { StatementSetAsideReasonCode } from './statement-set-aside.js';
import { StatementWithdrawReasonCode } from './statement-withdraw.js';
import { StatementDays, TranscriptionCloseReasonCode, TranscriptionSendBackReason, TranscriptionWait } from './statement-transcription.js';

/** What became of one uploaded statement, in the order the first match wins. */
export const STATEMENT_STATUSES = ['withdrawn', 'set_aside', 'read', 'empty', 'closed_by_staff', 'needs_transcription', 'failed', 'waiting'] as const;
export const StatementStatus = z.enum(STATEMENT_STATUSES);
export type StatementStatus = z.output<typeof StatementStatus>;

/** What is wrong with a drive's statements, the first that holds; `null` when nothing is. Shared by the review queue and this page. */
export const MISSING_STATEMENTS = ['failed', 'unread', 'by_hand', 'stops_early', 'wrong_days', 'after_close', 'days_missing', 'same_payments'] as const;
export const MissingStatement = z.enum(MISSING_STATEMENTS);
export type MissingStatement = z.output<typeof MissingStatement>;

/** The bank and branch of ONE of the family's accounts. Two entries may name the same bank. */
export const FamilyBank = z.object({ bank_name: z.string(), branch: z.string().nullable() }).strict();
export type FamilyBank = z.output<typeof FamilyBank>;

/** What a closed drive's statements show of ONE account (Story 7.18, AC4). */
export const ACCOUNT_STATES = ['covered', 'unread', 'by_hand', 'after_close', 'wrong_days', 'stops_early', 'days_missing', 'same_payments'] as const;
export const AccountState = z.enum(ACCOUNT_STATES);
export type AccountState = z.output<typeof AccountState>;

/** One of the family's two accounts. */
export const StatementAccount = z
  .object({
    account_rank: z.union([z.literal(1), z.literal(2)]),
    /**
     * Made on the server, and it always tells the two apart: the bank's name; where both are at one bank, with the whole account number. ⛔ Shown on the page and
     * nowhere else: not in an address, a log, an error or anything that is kept.
     */
    label: z.string(),
    /** `null` while the drive is open. */
    state: AccountState.nullable(),
    /** On `stops_early`: the last day its statement covers, and the drive's last day to pay. */
    stops: z.object({ on: z.string(), last_day: z.string() }).strict().nullable(),
    /** On `days_missing`: the first days in a row that no statement shows. */
    gap: z.object({ from: z.string(), to: z.string() }).strict().nullable(),
    /**
     * Phone the family and ask for a statement from this day to today (`2026-12-31-746`): exactly while the app asks for it too. `prints_no_days`: the file of
     * its newest statement does not say which days it covers. `null`: nobody is to be asked.
     */
    ask: z.object({ from: z.string(), prints_no_days: z.boolean() }).strict().nullable(),
  })
  .strict();
export type StatementAccount = z.output<typeof StatementAccount>;

/** A file that waits for a person (Story 7.17). ⛔ A line, a payment number, an actor id. */
export const HandReading = z
  .object({
    state: z.enum(['to_add', 'to_check', 'sent_back']),
    /** The drive's first and last day: a list holds the deposits of these days and no others. `null` for one that is not known. */
    days: z.object({ from: z.string().nullable(), to: z.string().nullable() }).strict(),
    /** When the family was told it would be read by. `null`: nothing is due, or nothing was asked. */
    due_at: z.string().datetime().nullable(),
    /** A later statement has answered the request. */
    answered: z.boolean(),
    /** The latest list, once one was sent. */
    sent: z
      .object({
        at: z.string().datetime(),
        by: z.string(),
        /** ⛔ `null` for a file that proves nothing: whoever checks it counts the deposits themselves first. */
        line_count: z.number().int().nonnegative().nullable(),
        waits_for: TranscriptionWait,
      })
      .strict()
      .nullable(),
    send_back_reason: TranscriptionSendBackReason.nullable(),
  })
  .strict();
export type HandReading = z.output<typeof HandReading>;

export const DriveStatement = z
  .object({
    statement_event_id: z.string().uuid(),
    uploaded_at: z.string().datetime(),
    uploaded_by: z.enum(['family', 'staff']),
    /** The bank's name; one of five codes on a statement from before Story 7.19. */
    bank_code: z.string(),
    /** The label of the account it is from (Story 7.18); `null`: nobody knows which, or the claim has no two accounts. */
    account_label: z.string().nullable(),
    /**
     * On a statement that was read: the days it covers (Story 7.18). `printed`: the file prints them; `false`: they are its first and last line; `null`: a list
     * brought them, and nobody recorded it.
     */
    covers: z.object({ from: z.string(), to: z.string(), printed: z.boolean().nullable() }).strict().nullable(),
    /** For a statement read from a list: that list's deposits. */
    rows_read: z.number().int().nonnegative(),
    status: StatementStatus,
    /** On a failed or waiting statement: when it first and last could not be read. */
    failures: z.object({ first_at: z.string().datetime(), last_at: z.string().datetime() }).strict().nullable(),
    /** On a statement set aside. `by` is a display name; `null` when none is found (the page says "a member of staff"). */
    set_aside: z
      .object({ reason_code: StatementSetAsideReasonCode, at: z.string().datetime(), by: z.string().nullable() })
      .strict()
      .nullable(),
    /** Story 7.17 — on a statement waiting for a person. */
    hand_reading: HandReading.nullable(),
    /** Story 7.17 — it was read from a list that staff added: the days it covers. */
    from_list: StatementDays.nullable(),
    /** Story 7.17 — on a statement whose request a reviewer closed without a list. `by` as above. */
    closed_by_staff: z
      .object({ reason_code: TranscriptionCloseReasonCode, at: z.string().datetime(), by: z.string().nullable() })
      .strict()
      .nullable(),
    /** Story 7.16 — on a statement that a reviewer withdrew. `by` as above. */
    withdrawn: z
      .object({ reason_code: StatementWithdrawReasonCode, at: z.string().datetime(), by: z.string().nullable() })
      .strict()
      .nullable(),
  })
  .strict();
export type DriveStatement = z.output<typeof DriveStatement>;

export const StatementDrive = z
  .object({
    pool_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    pool_canonical_identifier: z.string(),
    /** `null` when it cannot be decrypted. */
    deceased_name: z.string().nullable(),
    state: z.enum(['live', 'closed']),
    closed_at: z.string().datetime().nullable(),
    family_banks: z.array(FamilyBank),
    /** The DIFFERENT banks among them (Story 7.19, AC7): with two or more, whoever adds a statement says which one it is from. */
    banks: z.array(z.string()),
    /** Its two accounts, in their order (Story 7.18): whoever adds a statement says which one it is from. Empty when the claim has not two. */
    accounts: z.array(StatementAccount),
    /** Closed, two accounts, and a payment that a member entered is not confirmed: then BOTH need a statement (`2026-12-31-745`, DL1). */
    both_accounts_needed: z.boolean(),
    missing_statement: MissingStatement.nullable(),
    statements: z.array(DriveStatement),
  })
  .strict();
export type StatementDrive = z.output<typeof StatementDrive>;

export const STATEMENT_DRIVES_MAX_LIMIT = 200;
export const StatementDrivesQuery = z
  .object({ limit: z.coerce.number().int().positive().max(STATEMENT_DRIVES_MAX_LIMIT).optional() })
  .strict();
export type StatementDrivesQuery = z.output<typeof StatementDrivesQuery>;

export const StatementDrivesResponse = z
  .object({
    drives: z.array(StatementDrive),
    truncated: z.boolean(),
    /** Whether THIS person may add a statement, and set one aside. For the buttons only: each route checks its own key. */
    can_upload: z.boolean(),
    can_set_aside: z.boolean(),
    /** Story 7.17 — whether they may open a waiting file and add a list, and check one or close a request. */
    can_add_list: z.boolean(),
    can_check: z.boolean(),
    /** Story 7.16 — whether they may withdraw one. */
    can_withdraw: z.boolean(),
  })
  .strict();
export type StatementDrivesResponse = z.output<typeof StatementDrivesResponse>;

export const StatementSetAsideRequest = z.object({ reason_code: StatementSetAsideReasonCode }).strict();
export type StatementSetAsideRequest = z.output<typeof StatementSetAsideRequest>;

export const StatementSetAsideResponse = z
  .object({
    statement_event_id: z.string().uuid(),
    pool_id: z.string().uuid(),
    reason_code: StatementSetAsideReasonCode,
    set_aside_at: z.string().datetime(),
    actor_display: z.string(),
  })
  .strict();
export type StatementSetAsideResponse = z.output<typeof StatementSetAsideResponse>;
