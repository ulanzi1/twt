// RLS policy declarations for `member_designations` — Story 3.20, migration 0248 (Decision `2026-12-24-632` DL1 A).
// SELECT + INSERT + UPDATE, PER-COMMAND (⛔ `FOR ALL`, ⛔ a DELETE leg — a designation row is never deleted; the only deletion is the
// `ON DELETE cascade` from `members`). The UPDATE leg is narrowed by 0248's column grant (`designation` only) and its guard (the
// erasure alone) and is load-bearing: `anonymizeMember`'s scrub matches 0 rows under FORCE without it (`-279` A12).
// Story 1.6 closed-failure construct (unset scope → '' → nullif → NULL → 0 rows, quiet fail-closed).

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { memberDesignations } from '../schema/member_designations.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const memberDesignationsTenantIsolationSelect = pgPolicy('member_designations_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memberDesignations);

export const memberDesignationsTenantIsolationInsert = pgPolicy('member_designations_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memberDesignations);

export const memberDesignationsTenantIsolationUpdate = pgPolicy('member_designations_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(memberDesignations);
