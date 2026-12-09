// RLS policy declarations for `field_worker_visit_plans` — Story 13.3c (Task 1.1; migration 0234).
//
// TENANT-ISOLATED read + write — mirrors `field-worker-move-requests-rls.ts`. A visit belongs to exactly one Pariwar and is read / written
// under that Pariwar's `app.pariwar_id` (Story 1.6's fail-closed construct: unset scope → NULL → 0 rows). Three per-command policies,
// ⛔ `FOR ALL` (it would grant DELETE). RLS separates PARIWARS, ⛔ workers: every domain read and lock filters `field_worker_id` from the
// grant in SQL (I2). Orthogonal to 0234's guard trigger, which decides WHAT may change regardless of tenant.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { fieldWorkerVisitPlans } from '../schema/field_worker_visit_plans.js';
import { appRole } from './_roles.js';

/** SELECT isolation. */
export const fieldWorkerVisitPlansTenantIsolationSelect = pgPolicy('field_worker_visit_plans_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerVisitPlans);

/** INSERT isolation — the visit projector's opening INSERT. */
export const fieldWorkerVisitPlansTenantIsolationInsert = pgPolicy('field_worker_visit_plans_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerVisitPlans);

/** UPDATE isolation — the visit projector's re-projection, and the visit's `FOR UPDATE` read. No DELETE policy exists. */
export const fieldWorkerVisitPlansTenantIsolationUpdate = pgPolicy('field_worker_visit_plans_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(fieldWorkerVisitPlans);
