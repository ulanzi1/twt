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

/**
 * Story 13.3e (`2026-12-09-572` QE3 A; I3; migration 0235) — the worker's sign-in row FOLLOWS a new number: the ONE row of this worker gets
 * the new login hash (`-557` item 1, "one row per worker", kept; item 2 and 0232's "⛔ UPDATE" superseded BY NAME for this act). Called in
 * the SAME transaction as the restore on a new number (both or neither — I2). When the worker has NO row (a pre-13.3a worker the backfill has
 * not reached — 13.3d-CR-D2) it is INSERTED (13.3e KD5); never two rows (the PK). A race with the backfill's own INSERT answers an unmapped
 * 23505 on the PK ⇒ 500, nothing written (fail closed, recorded). Runs on the caller's scope transaction (`twt_app`, the Pariwar scope — the
 * UPDATE policy and the `blind_index` column grant).
 */
export async function replaceLoginIndex(client: pg.PoolClient, i: InsertFieldWorkerLoginIndexInput): Promise<void> {
  const updated = await client.query(`UPDATE field_worker_login_index SET blind_index = $3 WHERE field_worker_id = $1 AND pariwar_id = $2`, [
    i.fieldWorkerId,
    i.pariwarId,
    i.blindIndex,
  ]);
  if (updated.rowCount === 0) await insertLoginIndex(client, i);
}
