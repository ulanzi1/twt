// Story 6.22f (DL1, DL4) — the words of the approval WAIT for an OPEN fraud flag, ONCE, for the four approval mappers
// (`claims.verification-decision`, `claims.cycle-freeze` — which also serves `resolveEscalation`, `claims.r9-voting`,
// `claims.correction-closure` — which also serves `claims.correction-escalation`). Each maps `claim.FraudFlagOpenError` to 409
// `<prefix>.fraud_flag_closure_required` `{ reason }`. The 6.19c closure surfaces show this message AS WRITTEN (the admin's
// `closureErrorText`), so it is the staff line BigDev approved word for word (`2026-12-25-635`, DL4). ⛔ It never says the claim is
// refused — the claim WAITS (`2026-11-21-477` Q7 A).

import type { claim } from '@twt/domain';

// Exhaustive — a new `FraudFlagWaitReason` is a compile error here, never a silently wrong message on the approval routes.
const FRAUD_FLAG_CLOSURE_REQUIRED_MESSAGES: Record<claim.FraudFlagWaitReason, string> = {
  flag_open: 'Waiting — a District Admin must record a finding or confirm the death is real.',
};

export function fraudFlagClosureRequiredMessage(reason: claim.FraudFlagWaitReason): string {
  return FRAUD_FLAG_CLOSURE_REQUIRED_MESSAGES[reason];
}
