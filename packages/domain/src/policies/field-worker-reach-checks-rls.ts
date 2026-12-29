// `field_worker_reach_checks` tenant-isolation policies — Story 13.6a (Task 1.2; migration 0268). Per-command select / insert / update (⛔
// `FOR ALL`, ⛔ DELETE — no grant, and the no-delete trigger). The write guard (0268's trigger) is ORTHOGONAL: it pins the row's life (I6).
// ⚠ The member's data download reads this table on the BYPASSRLS jobs login (0268 grants `twt_service` SELECT), so these policies do ⛔
// separate ITS Pariwars — that read's explicit `pariwar_id` predicate does.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { fieldWorkerReachChecks } from '../schema/field_worker_reach_checks.js';
import { appRole } from './_roles.js';

/** SELECT isolation — the worker's line, the officers' list and its count. */
export const fieldWorkerReachChecksTenantIsolationSelect = pgPolicy('field_worker_reach_checks_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerReachChecks);

/** INSERT isolation — the worker's ask. */
export const fieldWorkerReachChecksTenantIsolationInsert = pgPolicy('field_worker_reach_checks_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerReachChecks);

/** UPDATE isolation — the worker's take-back and the officer's answer. No DELETE policy exists. */
export const fieldWorkerReachChecksTenantIsolationUpdate = pgPolicy('field_worker_reach_checks_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerReachChecks);
