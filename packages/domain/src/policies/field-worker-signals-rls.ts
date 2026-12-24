// `field_worker_signals` tenant-isolation policies — Story 13.6 (Task 2.1; migration 0246). Per-command select / insert / update (⛔ `FOR
// ALL`, ⛔ DELETE — no grant, and the no-delete trigger). The write guard (0246's trigger) is ORTHOGONAL: it pins the row's life (I6).
// ⚠ The sweep runs on the BYPASSRLS jobs login, so these policies do ⛔ separate ITS Pariwars — the explicit `pariwar_id` predicate of
// every sweep statement and the composite FK do (I4, TR7). They separate the API's reads, made as `twt_app`.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { fieldWorkerSignals } from '../schema/field_worker_signals.js';
import { appRole } from './_roles.js';

/** SELECT isolation — the queue, the count and the worker's panel. */
export const fieldWorkerSignalsTenantIsolationSelect = pgPolicy('field_worker_signals_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerSignals);

/** INSERT isolation — a pattern opened under the app role (the sweep itself runs on the jobs login). */
export const fieldWorkerSignalsTenantIsolationInsert = pgPolicy('field_worker_signals_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerSignals);

/** UPDATE isolation — the officer's review. No DELETE policy exists. */
export const fieldWorkerSignalsTenantIsolationUpdate = pgPolicy('field_worker_signals_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerSignals);
