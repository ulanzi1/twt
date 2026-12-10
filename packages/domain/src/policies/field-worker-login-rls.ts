// RLS policy declarations for a field worker's LOGIN (Story 13.3a, Task 1.1) — migration 0232.
//   · `field_worker_login_index`, `field_worker_logins` — tenant-isolated, PER-COMMAND select + insert (⛔ `FOR ALL`, ⛔ delete —
//     `twt_app` holds no DELETE grant; the 0202 shape). Story 13.3e (migration 0235; `2026-12-09-572` QE3) adds ONE per-command UPDATE
//     policy on `field_worker_login_index`, with a COLUMN grant of `blind_index` only: the worker's one row is REPLACED when a Pariwar
//     Admin gives them a new number after an allowed appeal. `field_worker_logins` stays select + insert.
//   · `field_worker_refresh_tokens` — the GLOBAL member-auth carve-out posture (`member-auth-rls.ts`): `USING (true) WITH CHECK (true)`.
//     ⭐ DELIBERATE (code review 2026-12-07; checklist family 9): a table that carries `pariwar_id` and `field_worker_id` but is readable and
//     writable by ANY `twt_app` session in ANY tenant. The refresh route runs pre-scope (the client posts only an opaque token), so no
//     tenant can be set; the opaque 32-byte token (stored as its SHA-256) is the only key, and the route re-checks the worker's state on
//     the BYPASSRLS pool before it re-issues anything. The cost is that nothing at the DB layer stops a buggy `twt_app` writer from
//     inserting a row for the wrong worker. TODAY four paths touch the table, all on purpose: sign-in ISSUANCE (the member verify's worker
//     branch and the select step), the refresh route, logout (the chain revoke), and — Story 13.3e, re-examined under (a) / (b) below — the
//     new-number route's DELETE of every row of ONE worker (keyed by the worker id AND its Pariwar, on the scope transaction, returning
//     nothing — `deleteAllWorkerRefreshTokens`). Re-examine if (a) any route OUTSIDE those three reads or
//     writes it; (b) any read is keyed by anything but the presented token's SHA-256 or the token's own (user, device) — a lookup by worker,
//     user list or Pariwar is a new reader that would return another worker's row; (c) the refresh route is ever given a scope; or (d)
//     `member_refresh_tokens` moves off its global carve-out — the two are meant to move together.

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

/** Story 13.3e (0235) — the replace of the worker's one row (`blind_index` only — the column grant), in this Pariwar only. */
export const fieldWorkerLoginIndexTenantIsolationUpdate = pgPolicy('field_worker_login_index_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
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
