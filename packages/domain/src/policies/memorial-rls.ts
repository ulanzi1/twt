// RLS policy declarations for the family memorial's three tables — Story 11b.4, migration 0182 (MA9 / MA15) — and (Story 11b.5b, 0236) the helpline's kinship removal markers (at the end).
// SELECT + INSERT + UPDATE on each, PER-COMMAND (⛔ never `FOR ALL`; ⛔ no DELETE leg — a version, a decision and a
// withdrawal are ⛔ never deleted). Each UPDATE leg is narrowed by 0182's column-level grant to the Tier-1 ciphertext
// columns ONLY and is load-bearing: without it `anonymizeMember`'s scrub silently updates 0 rows under FORCE
// (`2026-10-04-279` A12).

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { memorialKinshipRemovals } from '../schema/memorial_kinship_removals.js';
import { memorialReviewDecisions } from '../schema/memorial_review_decisions.js';
import { memorialSubmissions } from '../schema/memorial_submissions.js';
import { memorialWithdrawals } from '../schema/memorial_withdrawals.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const memorialSubmissionsTenantIsolationSelect = pgPolicy('memorial_submissions_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memorialSubmissions);

export const memorialSubmissionsTenantIsolationInsert = pgPolicy('memorial_submissions_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memorialSubmissions);

export const memorialSubmissionsTenantIsolationUpdate = pgPolicy('memorial_submissions_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(memorialSubmissions);

export const memorialReviewDecisionsTenantIsolationSelect = pgPolicy(
  'memorial_review_decisions_tenant_isolation_select',
  { as: 'permissive', for: 'select', to: appRole, using: SCOPE },
).link(memorialReviewDecisions);

export const memorialReviewDecisionsTenantIsolationInsert = pgPolicy(
  'memorial_review_decisions_tenant_isolation_insert',
  { as: 'permissive', for: 'insert', to: appRole, withCheck: SCOPE },
).link(memorialReviewDecisions);

export const memorialReviewDecisionsTenantIsolationUpdate = pgPolicy(
  'memorial_review_decisions_tenant_isolation_update',
  { as: 'permissive', for: 'update', to: appRole, using: SCOPE, withCheck: SCOPE },
).link(memorialReviewDecisions);

export const memorialWithdrawalsTenantIsolationSelect = pgPolicy('memorial_withdrawals_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memorialWithdrawals);

export const memorialWithdrawalsTenantIsolationInsert = pgPolicy('memorial_withdrawals_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memorialWithdrawals);

export const memorialWithdrawalsTenantIsolationUpdate = pgPolicy('memorial_withdrawals_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(memorialWithdrawals);

// Story 11b.5b, migration 0236 — the helpline's kinship removal markers. SELECT + INSERT only, PER-COMMAND (⛔ no UPDATE, ⛔ no
// DELETE, ⛔ never `FOR ALL` — append-only by grants, ⛔ no undo). It lives HERE, ⛔ not in a new policies file: this is the only
// policies file in the kinship purpose pin's `ALLOWED` (packages/domain/tests/memorial/kinship-purpose-pin.test.ts).
export const memorialKinshipRemovalsTenantIsolationSelect = pgPolicy(
  'memorial_kinship_removals_tenant_isolation_select',
  { as: 'permissive', for: 'select', to: appRole, using: SCOPE },
).link(memorialKinshipRemovals);

export const memorialKinshipRemovalsTenantIsolationInsert = pgPolicy(
  'memorial_kinship_removals_tenant_isolation_insert',
  { as: 'permissive', for: 'insert', to: appRole, withCheck: SCOPE },
).link(memorialKinshipRemovals);
