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
// shipped default; Submit then answers its own 503 if the switch is still unreadable, or 409 `fee_required`
// where it reads required).
//
// ⭐ THE PER-READ TRACE (AC5c; code review 2026-11-28, R32): like the termination-access and KYC seams, every read
// passes the flag evaluator an `onAccess` observer — it fires on every resolution, cache hit and miss alike, and on a
// failed lookup (`reason: 'lookup_error'`). The callers hand it `joiningFeeAccessLogger(request.log)`: ONE structured
// debug line carrying the flag key, the reason, `enabled` and the source — never a member id or a Pariwar id. The argument
// is OPTIONAL, so a caller with no request log (a test, a job) reads exactly as before.

import { featureFlags, ids } from '@twt/domain';

import type { AppDeps } from '../../context.js';

/** The capability-bar-admitted flag key (`governance_boundary.yaml`, `member_flow`). */
export const JOINING_FEE_REQUIRED_FLAG = 'joining_fee_required';

/** The per-read observer — the shape `termination-block-seam.ts` / the KYC seams pass the flag evaluator (`onAccess`). */
export type JoiningFeeAccessObserver = (decision: { reason: string; enabled: boolean }, source: string | null) => void;

/**
 * The request-log observer the three callers pass: ONE structured debug line per read — the flag key, the reason, `enabled`
 * and the source. Never a member id or a Pariwar id: the line says how the switch was resolved, not for whom.
 * ⚠ A FAILED LOOKUP (`reason: 'lookup_error'`) carries no decision — the evaluator reports the caller's default there, which each
 * caller then overrides (the payer's Confirm treats an unreadable switch as REQUIRED) — so `enabled` is left OUT of that line.
 */
export function joiningFeeAccessLogger(log: { debug: (obj: object, msg: string) => void }): JoiningFeeAccessObserver {
  return (d, source) =>
    log.debug(
      { flag: JOINING_FEE_REQUIRED_FLAG, reason: d.reason, ...(d.reason === 'lookup_error' ? {} : { enabled: d.enabled }), source },
      d.reason === 'lookup_error' ? 'joining-fee: flag lookup FAILED' : 'joining-fee: flag resolved',
    );
}

/**
 * Is the joining fee REQUIRED in this Pariwar at `now`? Throws when the switch cannot be read.
 *
 * `callerDefault` is passed as `false` (optional) for completeness only: a REGISTERED key always resolves
 * (tier 3 is the code default), so it is never used for a real answer; a lookup failure THROWS after the
 * access observer fires with `reason: 'lookup_error'`.
 */
export async function readJoiningFeeRequired(
  deps: AppDeps,
  pariwarIdStr: string,
  now: Date,
  onAccess?: JoiningFeeAccessObserver,
): Promise<boolean> {
  const resolve = deps.joiningFeeFlagRead ?? featureFlags.resolveFlagAudited;
  const decision = await resolve(
    deps.serviceDb,
    JOINING_FEE_REQUIRED_FLAG,
    ids.pariwarId(pariwarIdStr),
    { pariwarId: pariwarIdStr },
    now,
    false,
    { ...(onAccess ? { onAccess } : {}) },
  );
  return decision.enabled === true;
}
