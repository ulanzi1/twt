// The claim's live bank-date record as staff see it — Story 6.39a, shared since Story 6.39d by the membership check's preview and the trustee's case. ⛔ The note.

import type { ConsideredBankDateRecord } from '@twt/contracts';
import type { claim } from '@twt/domain';

export function consideredBankDateView(record: claim.LiveFeeBankDate | null): ConsideredBankDateRecord | null {
  return record === null
    ? null
    : {
        record_id: record.recordId,
        bank_credit_date: record.bankCreditDate,
        reason_code: record.reasonCode,
        recorded_by_display: record.decidedByDisplay,
        recorded_at: record.decidedAt.toISOString(),
      };
}
