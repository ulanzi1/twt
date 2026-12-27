// RLS policies for `statement_transcriptions` — Story 7.17 (AC11; migration 0262). One per command, each on the caller's own Pariwar. ⛔ DELETE: a list is
// never deleted (a trigger refuses it to everyone). ⛔ No `twt_service` leg: the jobs login has no grant on this table.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { statementTranscriptions } from '../schema/statement_transcriptions.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const statementTranscriptionsTenantIsolationSelect = pgPolicy('statement_transcriptions_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(statementTranscriptions);

export const statementTranscriptionsTenantIsolationInsert = pgPolicy('statement_transcriptions_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(statementTranscriptions);

export const statementTranscriptionsTenantIsolationUpdate = pgPolicy('statement_transcriptions_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(statementTranscriptions);
