// Story 6.39 (DL5, DL12; G16) — the words of the approval WAIT for the membership check, ONCE, for the four approval
// mappers (`claims.verification-decision`, `claims.cycle-freeze`, `claims.r9-voting`, `claims.correction-closure` — which
// also serves `claims.correction-escalation`). Each maps `claim.MembershipCheckRequiredError` to 409
// `<prefix>.membership_check_required` `{ reason }`; the 6.19c closure surfaces show this message AS WRITTEN (the admin's
// `closureErrorText`), so it is written for a reader — the staff copy BigDev approved word for word (`2026-11-21-472`
// DL12). ⛔ It never says the claim is refused — the claim WAITS (N5) — and for a fee paid after the death it carries
// ⛔ instruction: neither denial on the closure / R9 surfaces takes the `fee_paid_after_death` reason (the console and
// the cycle-freeze page add their own instruction, in the admin's copy).

import type { claim } from '@twt/domain';

// Exhaustive — a new `MembershipCheckWaitReason` must say why: a missing case is a compile error here, never a
// silently wrong message on all the approval routes.
const MEMBERSHIP_CHECK_REQUIRED_MESSAGES: Record<claim.MembershipCheckWaitReason, string> = {
  not_checked: 'Membership check needed before approval.',
  stale: 'The certificate changed since the membership check — check again.',
  // Story 6.39a (DL7 — `2026-11-27-510`, approved word for word). ⛔ `stale`: the certificate did NOT change.
  bank_date_recorded: "The finance officer recorded the bank's date for the joining fee — check again.",
  // ⭐ Story 3.17 (DL11 item 5; Decision `2026-11-28-524` item 9, amending `-474` item 3) — true for a payer and a Submit-joiner.
  fee_after_death:
    'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim.',
  // ⭐ Story 6.39b (DL10 items 2 and 1c — `2026-12-01-535` item 2, approved word for word). 1c carries ⛔ instruction: the R9 and
  // closure surfaces show it as written, and neither takes the `died_within_joining_wait` reason there.
  wait_not_checked: 'This membership check was recorded before the joining wait was checked — check again.',
  within_joining_wait: 'The membership check found the member died within the joining wait. No drive can open for this claim.',
  identity_not_confirmed: "The person's identity has not been confirmed.",
};

export function membershipCheckRequiredMessage(reason: claim.MembershipCheckWaitReason): string {
  return MEMBERSHIP_CHECK_REQUIRED_MESSAGES[reason];
}

/** The deny-reason guard's refusal (DL9, DL12) — `<prefix>.fee_paid_after_death_not_shown`. */
// ⭐ Story 3.17 (DL11 item 6; `-524` item 9, amending `-476`).
export const FEE_PAID_AFTER_DEATH_NOT_SHOWN_MESSAGE =
  'This reason can be used only when the membership check found the fee was not paid before the date of death, or — for a member judged by the day of Submit — that Submit was on or after the date of death.';

/** ⭐ Story 6.39b (DL10 item 7 — `2026-12-01-535` item 2, approved word for word) — `<prefix>.died_within_joining_wait_not_shown`. */
export const DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_MESSAGE =
  'This reason can be used only while the membership check shows the member died within the joining wait.';
