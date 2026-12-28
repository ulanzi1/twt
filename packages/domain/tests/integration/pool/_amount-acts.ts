// The three amount acts, for tests about the SCHEDULE itself: which row is in force, notice, versions, the lock (Stories 7.5, 7.20, 11b.24).
//
// ⚠ They run as the tables' OWNER with no approval. Since Story 7.21 a request cannot do that: migration 0264 refuses the app role an amount
// that no second trustee approved. The way a request does it — enter, then approve, as `twt_app` — is `fixed-amount-proposals.spec.ts`.

import type pg from 'pg';

import type { Db } from '../../../src/db.js';
import * as pool from '../../../src/pool/index.js';
import { asTableOwner } from '../_helpers.js';

/** `client`: how to get the connection `tx` runs on (the per-test one is only known inside a test). */
export const amountActs = (client: () => pg.PoolClient) => ({
  scheduleStandardChange: (tx: Db, input: Omit<pool.ScheduleStandardChangeInput, 'proposalId'>) =>
    asTableOwner(client(), () => pool.scheduleStandardChange(tx, { ...input, proposalId: null })),
  applyEmergencyOverride: (tx: Db, input: Omit<pool.ApplyEmergencyOverrideInput, 'proposalId'>) =>
    asTableOwner(client(), () => pool.applyEmergencyOverride(tx, { ...input, proposalId: null })),
  setFirstFixedAmount: (tx: Db, input: Omit<pool.SetFirstFixedAmountInput, 'proposalId'>) =>
    asTableOwner(client(), () => pool.setFirstFixedAmount(tx, { ...input, proposalId: null })),
});
