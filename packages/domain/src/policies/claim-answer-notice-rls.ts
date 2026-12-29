// RLS policy declarations for `claim_answer_notices` — Story 6.42, migration 0266 (Task 2.3). SELECT + INSERT + UPDATE — the UPDATE leg is the compare-and-set `attempting` → final.
//
// TENANT-ISOLATED, the `claim-suspicion-notice-rls.ts` template — PER-COMMAND, ⛔ never `FOR ALL` (which would carry a
// DELETE leg: ⛔ no notice is ever deleted by `twt_app`; the only deletion is the `ON DELETE cascade` from `claims`).
// Story 1.6's closed-failure construct: an unset scope → '' → nullif → NULL → 0 rows.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { claimAnswerNotices } from '../schema/claim_answer_notices.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const claimAnswerNoticesTenantIsolationSelect = pgPolicy('claim_answer_notices_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(claimAnswerNotices);

export const claimAnswerNoticesTenantIsolationInsert = pgPolicy('claim_answer_notices_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(claimAnswerNotices);

export const claimAnswerNoticesTenantIsolationUpdate = pgPolicy('claim_answer_notices_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(claimAnswerNotices);
