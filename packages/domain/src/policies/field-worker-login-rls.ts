// RLS policy declarations for a field worker's LOGIN (Story 13.3a, Task 1.1) — migration 0232.
//   · `field_worker_login_index`, `field_worker_logins` — tenant-isolated, PER-COMMAND select + insert (⛔ `FOR ALL`, ⛔ update / delete —
//     `twt_app` holds neither grant; the 0202 shape).
//   · `field_worker_refresh_tokens` — the GLOBAL member-auth carve-out posture (`member-auth-rls.ts`): `USING (true) WITH CHECK (true)`.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { fieldWorkerLoginIndex } from '../schema/field_worker_login_index.js';
import { fieldWorkerLogins } from '../schema/field_worker_logins.js';
import { fieldWorkerRefreshTokens } from '../schema/field_worker_refresh_tokens.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const fieldWorkerLoginIndexTenantIsolationSelect = pgPolicy('field_worker_login_index_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(fieldWorkerLoginIndex);

export const fieldWorkerLoginIndexTenantIsolationInsert = pgPolicy('field_worker_login_index_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(fieldWorkerLoginIndex);

export const fieldWorkerLoginsTenantIsolationSelect = pgPolicy('field_worker_logins_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(fieldWorkerLogins);

export const fieldWorkerLoginsTenantIsolationInsert = pgPolicy('field_worker_logins_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(fieldWorkerLogins);

export const fieldWorkerRefreshTokensGlobalAccess = pgPolicy('field_worker_refresh_tokens_global_access', {
  as: 'permissive',
  for: 'all',
  to: appRole,
  using: sql`true`,
  withCheck: sql`true`,
}).link(fieldWorkerRefreshTokens);
