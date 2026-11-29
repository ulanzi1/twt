// RLS policy declarations for `member_identity_document_sets` + `member_identity_documents` (Story 3.16, migration 0223) — the
// shape of 3.13's `member-identity-validation-rls.ts`.
//
// TENANT-ISOLATED, and ⛔ never one `FOR ALL` policy: a `FOR ALL` policy carries a DELETE leg, and both tables are append-only —
// a copy is DESTROYED (a row transition), never deleted as a row. SELECT + INSERT + a tenant-scoped UPDATE leg, which 0223's
// COLUMN-LEVEL grants narrow to the submit stamp (sets) and the destruction / object-deleted columns (documents) — ⚠ without the
// UPDATE leg a mark matches 0 rows under FORCE (the 6.23a trap). A column-aware trigger backs the grants for every role.
// ⛔ No `twt_service` leg: the sweep runs on the jobs' BYPASSRLS login and names `pariwar_id` in every query.
//
// Uses Story 1.6's closed-failure construct (unset scope → '' → nullif → NULL → 0 rows, quiet fail-closed).

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { memberIdentityDocumentSets, memberIdentityDocuments } from '../schema/member_identity_documents.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const memberIdentityDocumentSetsTenantIsolationSelect = pgPolicy('member_identity_document_sets_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memberIdentityDocumentSets);

export const memberIdentityDocumentSetsTenantIsolationInsert = pgPolicy('member_identity_document_sets_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memberIdentityDocumentSets);

export const memberIdentityDocumentSetsTenantIsolationUpdate = pgPolicy('member_identity_document_sets_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(memberIdentityDocumentSets);

export const memberIdentityDocumentsTenantIsolationSelect = pgPolicy('member_identity_documents_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memberIdentityDocuments);

export const memberIdentityDocumentsTenantIsolationInsert = pgPolicy('member_identity_documents_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memberIdentityDocuments);

export const memberIdentityDocumentsTenantIsolationUpdate = pgPolicy('member_identity_documents_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(memberIdentityDocuments);
