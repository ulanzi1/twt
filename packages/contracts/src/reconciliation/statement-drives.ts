// packages/contracts/src/reconciliation/statement-drives.ts
//
// The Bank statements page — Story 7.14 (AC1, AC4):
//   · GET  /api/v1/p/:pariwarId/admin/reconciliation/drives
//   · POST /api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/set-aside
//
// ⛔ Never on the wire: an account number, an IFSC, a holder's name, a stored file's key, a payment number, a statement line, an actor id.
// The enums are declared again because a contracts SOURCE file must not import `@twt/domain`; `reconciliation.test.ts` pins them together.

import { z } from 'zod';

import { StatementSetAsideReasonCode } from './statement-set-aside.js';

/** What became of one uploaded statement, in the order the first match wins. */
export const STATEMENT_STATUSES = ['set_aside', 'read', 'empty', 'needs_transcription', 'failed', 'waiting'] as const;
export const StatementStatus = z.enum(STATEMENT_STATUSES);
export type StatementStatus = z.output<typeof StatementStatus>;

/** What is wrong with a drive's statements; `null` when nothing is. Shared by the review queue and this page. */
export const MISSING_STATEMENTS = ['failed', 'after_close', 'unread'] as const;
export const MissingStatement = z.enum(MISSING_STATEMENTS);
export type MissingStatement = z.output<typeof MissingStatement>;

/** The bank and branch of ONE of the family's accounts. Two entries may name the same bank. */
export const FamilyBank = z.object({ bank_name: z.string(), branch: z.string().nullable() }).strict();
export type FamilyBank = z.output<typeof FamilyBank>;

export const DriveStatement = z
  .object({
    statement_event_id: z.string().uuid(),
    uploaded_at: z.string().datetime(),
    uploaded_by: z.enum(['family', 'staff']),
    /** The bank's name; one of five codes on a statement from before Story 7.19. */
    bank_code: z.string(),
    rows_read: z.number().int().nonnegative(),
    status: StatementStatus,
    /** On a failed or waiting statement: when it first and last could not be read. */
    failures: z.object({ first_at: z.string().datetime(), last_at: z.string().datetime() }).strict().nullable(),
    /** On a statement set aside. `by` is a display name; `null` when none is found (the page says "a member of staff"). */
    set_aside: z
      .object({ reason_code: StatementSetAsideReasonCode, at: z.string().datetime(), by: z.string().nullable() })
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
