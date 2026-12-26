// RLS policy declarations for `claim_lapse_exceptions` (Story 6.39c, Task 4.1; DL5).
//
// TENANT-ISOLATED, and ⛔ never one `FOR ALL` policy (it carries a DELETE leg; the table is append-only). SELECT + INSERT + a tenant-scoped
// UPDATE leg, which the COLUMN-LEVEL grant in migration 0260 narrows to the three columns the erasure writes (⚠ without this UPDATE leg the
// scrub matches 0 rows under FORCE — the 6.23a trap); a column-aware trigger backs the grant for every role.
// The SELECT leg is the plain tenant one: the approval gate reads this table on every approval path (DL4), for whoever approves.
// ⛔ No `twt_service` leg: every read and write runs in the caller's Pariwar scope.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { claimLapseExceptions } from '../schema/claim_lapse_exceptions.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const claimLapseExceptionsTenantIsolationSelect = pgPolicy('claim_lapse_exceptions_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimLapseExceptions);

export const claimLapseExceptionsTenantIsolationInsert = pgPolicy('claim_lapse_exceptions_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimLapseExceptions);

export const claimLapseExceptionsTenantIsolationUpdate = pgPolicy('claim_lapse_exceptions_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimLapseExceptions);
