// RLS policy declarations for `pool_fixed_amount_proposals` — Story 7.21 (migration 0264). TENANT-ISOLATED read + write, the shape of
// pool-fixed-amount-schedule-rls.ts: with no scope set, the app role sees 0 rows and writes none.

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { poolFixedAmountProposals } from '../schema/pool_fixed_amount_proposals.js';
import { appRole } from './_roles.js';

export const poolFixedAmountProposalsTenantIsolationSelect = pgPolicy(
  'pool_fixed_amount_proposals_tenant_isolation_select',
  {
    as: 'permissive',
    for: 'select',
    to: appRole,
    using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  },
).link(poolFixedAmountProposals);

export const poolFixedAmountProposalsTenantIsolationWrite = pgPolicy(
  'pool_fixed_amount_proposals_tenant_isolation_write',
  {
    as: 'permissive',
    for: 'all',
    to: appRole,
    using: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
    withCheck: sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`,
  },
).link(poolFixedAmountProposals);
