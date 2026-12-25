// RLS policy declarations for `claim_nominee_investigation_steps` (Story 6.22c; DL2; migration 0254).
//
// TENANT-ISOLATED, per command, ⛔ one `FOR ALL` policy (a DELETE leg on an append-only table): SELECT + INSERT + a tenant-scoped UPDATE leg,
// which 0254's COLUMN-LEVEL grant narrows to the two Tier-1 columns (the DPDPA-RTBF scrub); a column-aware trigger backs the grant.
// ⛔ No `twt_service` leg: every read and write runs in the caller's Pariwar scope.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { claimNomineeInvestigationSteps } from '../schema/claim_nominee_investigation_steps.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const claimNomineeInvestigationStepsTenantIsolationSelect = pgPolicy('claim_nominee_investigation_steps_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimNomineeInvestigationSteps);

export const claimNomineeInvestigationStepsTenantIsolationInsert = pgPolicy('claim_nominee_investigation_steps_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimNomineeInvestigationSteps);

export const claimNomineeInvestigationStepsTenantIsolationUpdate = pgPolicy('claim_nominee_investigation_steps_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimNomineeInvestigationSteps);
