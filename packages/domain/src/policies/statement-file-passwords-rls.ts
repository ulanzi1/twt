// RLS policies for `statement_file_passwords` — Story 7.19 (AC11; migration 0261). One per command, each on the caller's own Pariwar.
// ⛔ No `twt_service` leg: the jobs login passes RLS by BYPASSRLS (it has its own grants, 0261), and each of its statements names the Pariwar.
// The one read across Pariwars is the daily job's (`listPariwarsWithUnusedStatementPasswords`: ids only). ⚠ Look at both again when Row 26
// (`jobs-db-role`) gives the jobs login another posture, or when that read is to return anything but ids.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { statementFilePasswords } from '../schema/statement_file_passwords.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const statementFilePasswordsTenantIsolationSelect = pgPolicy('statement_file_passwords_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(statementFilePasswords);

export const statementFilePasswordsTenantIsolationInsert = pgPolicy('statement_file_passwords_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(statementFilePasswords);

export const statementFilePasswordsTenantIsolationUpdate = pgPolicy('statement_file_passwords_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(statementFilePasswords);

export const statementFilePasswordsTenantIsolationDelete = pgPolicy('statement_file_passwords_tenant_isolation_delete', {
  as: 'permissive',
  for: 'delete',
  to: appRole,
  using: SCOPE,
}).link(statementFilePasswords);
