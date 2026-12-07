// The field worker's LOGIN index writer — Story 13.3a (Task 1.4; decision `2026-12-07-557` item 1).
//
// ONE row per worker id, inserted by the registration route INSIDE the same transaction as `registerFieldWorker` and the code allocation
// (both or neither). The hash is computed by the CALLER (apps/api `fieldWorkerLoginIndexFor` → `encryption.fieldWorkerLoginIndex`) from the
// SAME normalised E.164 the registration seals (TR37); this writer only stores it. ⛔ `ON CONFLICT`: a new worker id has no row, so a
// conflict is a broken invariant and must fail the registration loudly. (The one-off backfill writes `ON CONFLICT DO NOTHING` itself —
// it is idempotent by design.) Runs on the caller's scope transaction (`SET LOCAL ROLE twt_app` + the Pariwar scope — the insert policy).

import type pg from 'pg';

import type { FieldWorkerId, PariwarId } from '../ids/index.js';

export interface InsertFieldWorkerLoginIndexInput {
  readonly fieldWorkerId: FieldWorkerId;
  readonly pariwarId: PariwarId;
  /** `encryption.fieldWorkerLoginIndex(e164, enc)` — ⛔ any other hash. */
  readonly blindIndex: string;
}

export async function insertLoginIndex(client: pg.PoolClient, i: InsertFieldWorkerLoginIndexInput): Promise<void> {
  await client.query(`INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index) VALUES ($1, $2, $3)`, [
    i.fieldWorkerId,
    i.pariwarId,
    i.blindIndex,
  ]);
}
