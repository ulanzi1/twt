// RLS policy declarations for `survey_decisions` — Story 7.22 (migration 0272). TENANT-ISOLATED read + write, the shape of
// pool-fixed-amount-proposals-rls.ts: with no scope set, the app role sees 0 rows and writes none.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { surveyDecisions } from '../schema/survey_decisions.js';
import { appRole } from './_roles.js';

export const surveyDecisionsTenantIsolationSelect = pgPolicy('survey_decisions_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(surveyDecisions);

export const surveyDecisionsTenantIsolationWrite = pgPolicy('survey_decisions_tenant_isolation_write', {
  as: 'permissive',
  for: 'all',
  to: appRole,
  using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
}).link(surveyDecisions);
