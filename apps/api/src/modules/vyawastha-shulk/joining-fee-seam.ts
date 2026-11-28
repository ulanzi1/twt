// The joining-fee switch seam — Story 3.17 (DL2, DL3; Decision `2026-11-28-524`).
//
// ONE read of `joining_fee_required` for this module's three readers (the payer's Confirm, Submit, and
// `GET /status`), shaped like `auth/member/termination-block-seam.ts`: on `deps.serviceDb`, OUTSIDE any
// scope transaction (TR14 — a SQL failure inside a scope tx leaves Postgres at 25P02 even when JS catches
// it, so a "read error ⇒ required" there would become a 500), context `{ pariwarId }` ONLY.
//
// ⚠ NAMED FOR THE NON-DEFAULT (TR15). `true` = the fee is REQUIRED in this Pariwar (today's joining);
// `false` = optional — the shipped default (no version row, `off`, `rolled_back`). Every caller names its
// local `feeRequired`; `feeOptional` exists only as `!feeRequired` at the `/status` boundary.
//
// ⛔ The context is `{ pariwarId }` and NOTHING ELSE (DL3): with `memberState` in it, a `member_state`
// clause could answer Submit (`pending-fee`) and renewal (`active`) differently for the same Pariwar.
//
// ⚠ A FAILED READ THROWS — each caller decides what an error means for it, never against the member (I8):
// Submit → 503 `vyawastha_shulk.fee_switch_unavailable` (retryable); the payer's Confirm → the fee
// REQUIRED (today's event, judged by the fee date — never less generous); `/status` → optional (the
// shipped default; Submit re-checks).

import { featureFlags, ids } from '@twt/domain';

import type { AppDeps } from '../../context.js';

/** The capability-bar-admitted flag key (`governance_boundary.yaml`, `member_flow`). */
export const JOINING_FEE_REQUIRED_FLAG = 'joining_fee_required';

/**
 * Is the joining fee REQUIRED in this Pariwar at `now`? Throws when the switch cannot be read.
 *
 * `callerDefault` is passed as `false` (optional) for completeness only: a REGISTERED key always resolves
 * (tier 3 is the code default), so it is never used for a real answer; a lookup failure THROWS after the
 * access observer fires with `reason: 'lookup_error'`.
 */
export async function readJoiningFeeRequired(deps: AppDeps, pariwarIdStr: string, now: Date): Promise<boolean> {
  const resolve = deps.joiningFeeFlagRead ?? featureFlags.resolveFlagAudited;
  const decision = await resolve(
    deps.serviceDb,
    JOINING_FEE_REQUIRED_FLAG,
    ids.pariwarId(pariwarIdStr),
    { pariwarId: pariwarIdStr },
    now,
    false,
  );
  return decision.enabled === true;
}
