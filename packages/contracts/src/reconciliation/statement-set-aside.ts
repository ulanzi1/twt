// packages/contracts/src/reconciliation/statement-set-aside.ts
//
// Why a person set a bank statement aside — Story 7.14 (DL4). A contracts SOURCE file must not import `@twt/domain` (the browser-bundle
// rule), so the three codes are declared again here; `packages/contracts/tests/reconciliation.test.ts` pins the two lists together.

import { z } from 'zod';

/** Fixed reasons, ⛔ free text: the log is permanent, and free text can carry personal data. */
export const STATEMENT_SET_ASIDE_REASON_CODES = ['stored_file_missing', 'file_unreadable', 'good_copy_added'] as const;
export const StatementSetAsideReasonCode = z.enum(STATEMENT_SET_ASIDE_REASON_CODES);
export type StatementSetAsideReasonCode = z.output<typeof StatementSetAsideReasonCode>;
