// `field_worker_login_index` — a field worker's LOGIN index (Story 13.3a, Task 1.1; migration 0232; decisions `2026-12-06-554` item 5,
// `2026-12-07-557`).
//
// ONE row per worker id, written at REGISTRATION in the registration's own transaction (both or neither — `-557` item 1) and by a one-off
// backfill for workers registered before it (`-557` item 3). `blind_index` is the keyed hash of the worker's NORMALISED E.164 number
// under the class `field_worker_login` and the FIXED namespace `FIELD_WORKER_LOGIN_NAMESPACE` (encryption/field-worker-login.ts), so the
// member login can find it before any Pariwar is known. ⛔ UNIQUE on the hash: one number may be live in two Pariwars, or sit on an ended
// row and a new one in the same Pariwar. The LOGIN decides by `field_workers.current_state = 'active'` at that moment (`-557` item 2).
// Tenant-isolated (select + insert, ⛔ update / delete); the pre-scope lookup reads on the BYPASSRLS service login. GRANTs in 0232.

import { sql } from 'drizzle-orm';
import { foreignKey, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import type { FieldWorkerId, PariwarId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';

export const fieldWorkerLoginIndex = pgTable(
  'field_worker_login_index',
  {
    fieldWorkerId: uuid('field_worker_id').primaryKey().$type<FieldWorkerId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    /** Tier-2 keyed hash (class `field_worker_login`, fixed namespace). ⛔ Never logged, ⛔ never in an event or audit context. */
    blindIndex: piiColumn(2, 'field_worker_login')('blind_index').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  },
  (t) => [
    foreignKey({
      name: 'field_worker_login_index_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    index('field_worker_login_index_blind_index_idx').on(t.blindIndex),
  ],
);

export type FieldWorkerLoginIndexRow = typeof fieldWorkerLoginIndex.$inferSelect;
