// No drive is approved while the Pariwar has no contribution amount — Story 7.20 (Decision `2026-12-26-670` item 2, `2026-12-28-696` DL4).
//
// `commitCycleFreeze` calls this with the ONE instant it stores as `committed_at`, which is the instant the spawn job resolves the
// amount at (`planCycleSpawn`): an approval that passes here never produces a spawn that finds none. It only READS.
//
// ⚠ Its own file, ⛔ an import of the amount in `state-trustee-decision-persist.ts`: the `disaster-mode-invariant` gate, leg (iv), bars money
// modules from the file that runs the throttle. The check does not look at the disaster window and is the same with or without one
// (recorded in that gate's README).
// ⚠ Import `../pool/fixed-amount.js`, ⛔ `../pool/index.js`: other `pool/` files import from `claim/`, and the index would make a runtime cycle.

import type { Db } from '../db.js';
import type { PariwarId } from '../ids/index.js';
import { PoolFixedAmountNotConfiguredError } from '../pool/errors.js';
import { resolveEffectiveFixedAmountRow } from '../pool/fixed-amount.js';

/** @throws PoolFixedAmountNotConfiguredError when no contribution amount is in force for the Pariwar at `at`. */
export async function assertDriveAmountSet(db: Db, pariwarId: PariwarId, at: Date): Promise<void> {
  if ((await resolveEffectiveFixedAmountRow(db, pariwarId, at)) === null) {
    throw new PoolFixedAmountNotConfiguredError(pariwarId, at.toISOString());
  }
}
