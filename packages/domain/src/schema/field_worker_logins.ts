// `field_worker_logins` — the LINK from a field worker's registration to their principal (Story 13.3a, Task 1.1; migration 0232; decision
// `2026-12-06-554` items 1-2).
//
// Written ONCE, at the worker's first successful sign-in, in the same scope transaction as the `users` row (`identity_type =
// 'field_worker'`, set explicitly) and the `role_grants` self grant, under a per-worker ADVISORY lock (TR28 — ⛔ `FOR UPDATE`: no UPDATE
// grant or policy exists on this table). `field_workers` gets ⛔ column (its guard freezes later columns — TR2). ⭐ Every read or write of
// this table lives in apps/api `modules/auth/` (ADR-0009 §5 / ADR-0040 as read by `2026-12-07-558` item 5 — TR38).
// Tenant-isolated (select + insert). KD10: ⛔ a cascade from `field_workers` ever fires; Story 13.1e clears this row explicitly.

import { sql } from 'drizzle-orm';
import { foreignKey, pgTable, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import type { FieldWorkerId, PariwarId, UserId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';
import { users } from './users.js';

export const fieldWorkerLogins = pgTable(
  'field_worker_logins',
  {
    fieldWorkerId: uuid('field_worker_id').primaryKey().$type<FieldWorkerId>(),
    userId: uuid('user_id')
      .notNull()
      .$type<UserId>()
      .references(() => users.id, { onDelete: 'cascade' }),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`now()`),
  },
  (t) => [
    unique('field_worker_logins_user_uq').on(t.userId),
    foreignKey({
      name: 'field_worker_logins_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
  ],
);

export type FieldWorkerLoginRow = typeof fieldWorkerLogins.$inferSelect;
