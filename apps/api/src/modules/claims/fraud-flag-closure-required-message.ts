// Story 6.22f (DL1, DL4) — the words of the approval WAIT for an OPEN fraud flag, ONCE, for the four approval mappers
// (`claims.verification-decision`, `claims.cycle-freeze` — which also serves `resolveEscalation`, `claims.r9-voting`,
// `claims.correction-closure` — which also serves `claims.correction-escalation`). Each maps `claim.FraudFlagOpenError` to 409
// `<prefix>.fraud_flag_closure_required` with `fraudFlagClosureRequiredDetails`. Each sentence is a staff line BigDev approved word
// for word (`2026-12-25-635` DL4 and its dated line — lines 58–60; the opened-again line — `2026-12-25-638`). The admin words the
// wait itself, from the 409's `details`, on all five surfaces (review round 3, CR3-P4); this message is the same sentence for any
// other reader of the API. ⛔ It never says the claim is refused — the claim WAITS (`2026-11-21-477` Q7 A).
//
// Review round 2 (CR2-D1): the sentence follows WHO can end the wait (`reason`) and whether the doubt was opened again
// (`reopened_at`) — the same four sentences, by the same two facts, as the admin's flag line (`FraudFlagLine.tsx`).

import type { claim } from '@twt/domain';

/** The admin's `formatIstDate` — a date on the Indian calendar, e.g. "25 Nov 2026" (the month's short form is the runtime's own). */
const IST_DATE = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

// Exhaustive — a new `FraudFlagWaitReason` is a compile error here, never a silently wrong message on the approval routes.
const FRAUD_FLAG_CLOSURE_REQUIRED_MESSAGES: Record<claim.FraudFlagWaitReason, (reopened: string | null) => string> = {
  flag_open: (reopened) =>
    reopened === null
      ? 'Waiting — a District Admin must record a finding or confirm the death is real.'
      : `Waiting — the doubt was opened again on ${reopened}. A District Admin must record a finding, or the death must be confirmed again.`,
  flag_open_no_district_admin: (reopened) =>
    reopened === null
      ? 'Waiting — the only District Admin for this district raised the doubt. The Pariwar Admin or the Super Admin must confirm the death is real, or the Super Admin must record a finding.'
      : `Waiting — the doubt was opened again on ${reopened}. This district’s only District Admin cannot confirm the death, so the Pariwar Admin or the Super Admin must confirm it again, or a finding must be recorded.`,
  // `2026-12-25-635`, dated line, its lines 65–66 — a district with ⛔ active District Admin.
  flag_open_super_admin_only: (reopened) =>
    reopened === null
      ? 'Waiting — this district has no District Admin. The Super Admin must record a finding or confirm the death is real.'
      : `Waiting — the doubt was opened again on ${reopened}. This district has no District Admin, so the Super Admin must record a finding or confirm the death again.`,
};

export function fraudFlagClosureRequiredMessage(reason: claim.FraudFlagWaitReason, reopenedAt: Date | null = null): string {
  return FRAUD_FLAG_CLOSURE_REQUIRED_MESSAGES[reason](reopenedAt === null ? null : IST_DATE.format(reopenedAt));
}

/** The 409's `details`: the reason, and — only after a re-open — when the doubt was opened again (the admin words the wait from both). */
export function fraudFlagClosureRequiredDetails(err: claim.FraudFlagOpenError): { reason: claim.FraudFlagWaitReason; reopened_at?: string } {
  return err.reopenedAt === null ? { reason: err.reason } : { reason: err.reason, reopened_at: err.reopenedAt.toISOString() };
}
