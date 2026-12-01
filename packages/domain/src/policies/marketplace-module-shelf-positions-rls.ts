// RLS policy declarations for `marketplace_module_shelf_positions` — Story 12.3 (Task 1; Decision `2026-12-01-538` QE3 A), migration 0227.
//
// TENANT-ISOLATED, three per-command policies (⛔ `for: 'all'`; ⛔ DELETE): `setModuleShelfPosition`'s UPSERT needs INSERT and UPDATE,
// and the shelf read and the admin detail read SELECT.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { marketplaceModuleShelfPositions } from '../schema/marketplace_module_shelf_positions.js';
import { appRole } from './_roles.js';

export const marketplaceModuleShelfPositionsTenantIsolationSelect = pgPolicy('marketplace_module_shelf_positions_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(marketplaceModuleShelfPositions);

export const marketplaceModuleShelfPositionsTenantIsolationInsert = pgPolicy('marketplace_module_shelf_positions_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(marketplaceModuleShelfPositions);

export const marketplaceModuleShelfPositionsTenantIsolationUpdate = pgPolicy('marketplace_module_shelf_positions_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(marketplaceModuleShelfPositions);
