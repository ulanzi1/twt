// RLS policy declarations for `claim_appeal_statements` and `claim_appeal_papers` (Story 6.43; DL2; migration 0273).
//
// TENANT-ISOLATED, per command, ⛔ one `FOR ALL` policy (a DELETE leg: neither table is ever deleted from). The UPDATE legs are narrowed by 0273's
// column-level grants and guard triggers. ⚠ RLS does ⛔ say who may READ within a Pariwar: `claim/appeal-family.ts` does.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { claimAppealPapers, claimAppealStatements } from '../schema/claim_appeal_family.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const claimAppealStatementsTenantIsolationSelect = pgPolicy('claim_appeal_statements_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimAppealStatements);

export const claimAppealStatementsTenantIsolationInsert = pgPolicy('claim_appeal_statements_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimAppealStatements);

export const claimAppealStatementsTenantIsolationUpdate = pgPolicy('claim_appeal_statements_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimAppealStatements);

export const claimAppealPapersTenantIsolationSelect = pgPolicy('claim_appeal_papers_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimAppealPapers);

export const claimAppealPapersTenantIsolationInsert = pgPolicy('claim_appeal_papers_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimAppealPapers);

export const claimAppealPapersTenantIsolationUpdate = pgPolicy('claim_appeal_papers_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimAppealPapers);
