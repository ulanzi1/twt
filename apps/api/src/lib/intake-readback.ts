// Story 3.16 (code review R29, R30) — the read-back after a COMMIT whose outcome is unknown, ONE shape for the photo routes.
//
// A COMMIT that throws is AMBIGUOUS: its acknowledgement may be all that was lost. Until the original transaction's backend has
// finished (committed or aborted) it still HOLDS the member's intake advisory lock — so a read-back that WAITS for that lock
// (bounded) answers definitively, which is what the memorial handlers' Z1 does with the pool lock. ⛔ A read-back on a bare fresh
// transaction can see "not landed" while the old one is still about to commit.
//
// The lock is taken through `claim.lockAndReadDeathReport` (the one place the intake lock is minted); a standing death report is
// ⛔ this read's business — the act being read back already passed its own gate.

import { claim, type ids } from '@twt/domain';

import type { AppDeps } from '../context.js';
import { closeScopeTx, openScopeTx } from '../modules/multi-tenant/scope-tx.js';
import type { ScopeTx } from '../types.js';

/** The bound on the wait for the intake lock: a stuck backend must not hang the request (a timeout is a failed read-back). */
export const INTAKE_READBACK_LOCK_TIMEOUT = '5s';

/**
 * Run `read` on a FRESH scope transaction, after waiting (bounded) for the member's intake lock. Never swallows its own failure:
 * the caller treats a throw as "outcome unknown".
 */
export async function readAfterAmbiguousCommit<T>(
  deps: AppDeps,
  pariwarIdStr: string,
  pariwarId: ids.PariwarId,
  memberId: ids.MemberId,
  read: (tx: ScopeTx) => Promise<T>,
): Promise<T> {
  const tx = await openScopeTx(deps, pariwarIdStr);
  try {
    await tx.client.query(`SET LOCAL lock_timeout = '${INTAKE_READBACK_LOCK_TIMEOUT}'`);
    await claim.lockAndReadDeathReport(tx.client, pariwarId, memberId);
    return await read(tx);
  } finally {
    // ROLLBACK, ⛔ COMMIT (code review round 2, S2): nothing is written here, and a COMMIT that failed in this `finally` would REPLACE
    // an answer already read with an exception — a destruction that stands would then be answered as a failure. `closeScopeTx`
    // swallows a failed ROLLBACK.
    await closeScopeTx(tx, false);
  }
}
