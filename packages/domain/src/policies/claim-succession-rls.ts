// RLS policy declarations for `claim_succession_claims` and `claim_succession_proofs` (Story 6.22c; DL8; migration 0256).
//
// TENANT-ISOLATED, per command, ⛔ one `FOR ALL` policy (a DELETE leg: neither table is ever deleted from). The UPDATE legs are narrowed by 0256's
// column-level grants and guard triggers. ⛔ No `twt_service` leg: every read and write runs in the caller's Pariwar scope.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { claimSuccessionClaims, claimSuccessionProofs } from '../schema/claim_succession.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const claimSuccessionClaimsTenantIsolationSelect = pgPolicy('claim_succession_claims_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimSuccessionClaims);

export const claimSuccessionClaimsTenantIsolationInsert = pgPolicy('claim_succession_claims_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimSuccessionClaims);

export const claimSuccessionClaimsTenantIsolationUpdate = pgPolicy('claim_succession_claims_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimSuccessionClaims);

export const claimSuccessionProofsTenantIsolationSelect = pgPolicy('claim_succession_proofs_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimSuccessionProofs);

export const claimSuccessionProofsTenantIsolationInsert = pgPolicy('claim_succession_proofs_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimSuccessionProofs);

export const claimSuccessionProofsTenantIsolationUpdate = pgPolicy('claim_succession_proofs_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimSuccessionProofs);
