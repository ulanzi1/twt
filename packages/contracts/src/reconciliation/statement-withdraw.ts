// packages/contracts/src/reconciliation/statement-withdraw.ts
//
// A reviewer withdraws a bank statement that should not have been in the drive — Story 7.16 (AC2, AC3; `2026-12-30-729`):
//   · POST /api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/withdraw
//   · GET  /api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/withdrawal
//
// ⛔ Undo: the file is added again. A contracts SOURCE file must not import `@twt/domain` (the browser-bundle rule), so the codes are declared again
// here; `packages/contracts/tests/reconciliation.test.ts` pins the two lists together.

import { z } from 'zod';

/** Another drive's; not from this family's account; read from a list with a wrong line; added under the wrong one of its two accounts (Story 7.18). Fixed reasons, ⛔ free text: it can carry names, and the log is permanent. */
export const STATEMENT_WITHDRAW_REASON_CODES = ['other_drive', 'not_family_account', 'list_line_wrong', 'wrong_account'] as const;
export const StatementWithdrawReasonCode = z.enum(STATEMENT_WITHDRAW_REASON_CODES);
export type StatementWithdrawReasonCode = z.output<typeof StatementWithdrawReasonCode>;

export const StatementWithdrawRequest = z.object({ reason_code: StatementWithdrawReasonCode }).strict();
export type StatementWithdrawRequest = z.output<typeof StatementWithdrawRequest>;

export const StatementWithdrawResponse = z
  .object({
    statement_event_id: z.string().uuid(),
    pool_id: z.string().uuid(),
    reason_code: StatementWithdrawReasonCode,
    withdrawn_at: z.string().datetime(),
    actor_display: z.string(),
  })
  .strict();
export type StatementWithdrawResponse = z.output<typeof StatementWithdrawResponse>;

/** What withdrawing it would leave behind (DL10). ⛔ A member: a number only. */
export const StatementWithdrawalCount = z
  .object({
    /** Confirmed payments of this drive that no other statement of it would show. */
    confirmed_payments: z.number().int().nonnegative(),
  })
  .strict();
export type StatementWithdrawalCount = z.output<typeof StatementWithdrawalCount>;
