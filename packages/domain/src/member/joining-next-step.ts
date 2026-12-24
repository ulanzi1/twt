// The step a person who has not joined stopped at — Story 3.18 (Task 1; AC1; DL2).
//
// ONE rule, server-computed, read by the Home card "Finish joining" (DL1) through
// `GET /api/v1/member/joining/next-step` (DL3). Navigation only: it records nothing and changes nothing.
//
// ⭐ NOT JOINED ⇔ the member's state is `pending-kyc` or `pending-fee`. Every other state ⇒ `null` — joined (`lock-in` and
//   past) or terminal (`withdrawn` / `anonymized`). A joining-fee RECEIPT is ⛔ "joined": Confirm commits the receipt in its own
//   transaction even when the lock-in gate is unmet, so a person who paid with a step missing is still `pending-fee` and gets
//   that step. (`LOCK_IN_OR_PAST` / `TERMINAL_STATES` live in `apps/api` — the domain tests the positive set instead.)
// ⭐ For a member who has not joined, the FIRST of (the wizard's order, `apps/mobile/lib/wizard-steps.ts`):
//     1. `tc`        — the gate's `tc` is outstanding (no valid `tc_acceptance` consent);
//     2. `assisted`  — the gate's `kyc` is outstanding (still `pending-kyc`) AND no `member_attribution` row — the helper's
//                      question is asked again only before identity, where it sits (3.15 D1, F3);
//     3. `kyc`       — the gate's `kyc` is outstanding;
//     4. `workplace` — no `member_postings` row (any row, no filter);
//     5. `designation` — no `member_designations` row with a value (Story 3.20 — `2026-12-24-633` Q2 A; `-632` DL3 A). A RESUME
//                    requirement only, as the workplace is — ⛔ in `evaluateLockInGate`. An erased (NULL) value cannot occur in a
//                    not-joined state (erasure moves the member to `anonymized`, which answers `null` above);
//     6. `nominees`  — the gate's `nominees` is outstanding;
//     7. `medical`   — the gate's `medical` is outstanding;
//     8. else `payment`.
//   `whatsapp` is ⛔ resumed (optional; asked on the first pass; the WhatsApp settings screen is the way to it).
// ⭐ The gate is read ONCE (`evaluateLockInGate`) and its `outstanding` list is the source of `tc` / `kyc` / `nominees` /
//   `medical` — the rule and the gate share ONE meaning per step by construction (`-579` consequence (a)); ⛔ re-calling the
//   gate's four readers here. Story 13.3f's checklist pins its step reads to these (its Task 0.4 — it lands second).
// ⭐ "Identity" here means the person got PAST the identity step (state ≠ `pending-kyc`; a typed-in or photo identity counts),
//   ⛔ "the Trust CHECKED it" (13.3f's `isKycIdentityVerified`) — by design (DL2).
//
// DB-light read-only PRIMITIVE: NO HTTP, NO audit, NO write. Tenant-scoped (the caller has set `app.pariwar_id`).

import type { Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { readMemberAttributionForMember } from '../payment/attribution-write.js';
import { evaluateLockInGate } from './lock-in-gate.js';
import { getMemberDesignationLatest } from './designation.js';
import { getMemberPostingLatest } from './posting.js';
import { getMemberStateAt } from './read.js';

/** The steps a returning person can be sent back to, in the wizard's order (⛔ `whatsapp` — DL2). */
export const JOINING_NEXT_STEPS = ['tc', 'assisted', 'kyc', 'workplace', 'designation', 'nominees', 'medical', 'payment'] as const;
export type JoiningNextStep = (typeof JOINING_NEXT_STEPS)[number];

/** The two states of a person who has not joined (DL2) — every other state answers `null`. */
export const NOT_JOINED_STATES = ['pending-kyc', 'pending-fee'] as const;

/**
 * The step a member who has not joined should be taken back to, or `null` when they have joined or are terminal (DL2).
 * Read-only; tenant-scoped; `now` is the caller's clock (the same instant the gate is evaluated at).
 */
export async function getJoiningNextStep(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  now: Date,
): Promise<JoiningNextStep | null> {
  const state = await getMemberStateAt(db, memberId, now);
  if (!(NOT_JOINED_STATES as readonly string[]).includes(state)) return null;

  const { outstanding } = await evaluateLockInGate(db, pariwarId, memberId, now);
  if (outstanding.includes('tc')) return 'tc';
  if (outstanding.includes('kyc')) {
    const attribution = await readMemberAttributionForMember(db, memberId);
    return attribution === null ? 'assisted' : 'kyc';
  }
  if ((await getMemberPostingLatest(db, pariwarId, memberId)) === null) return 'workplace';
  if ((await getMemberDesignationLatest(db, pariwarId, memberId)) === null) return 'designation';
  if (outstanding.includes('nominees')) return 'nominees';
  if (outstanding.includes('medical')) return 'medical';
  return 'payment';
}
