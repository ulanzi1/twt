// RLS policy declarations for `member_invite_links` — Story 13.7, migration 0252 (Decision `2026-12-25-640` QE3 A / QE9 A).
// SELECT + INSERT + UPDATE, PER-COMMAND (⛔ `FOR ALL`, ⛔ a DELETE leg — a link row is never deleted; the only deletion is the
// `ON DELETE cascade` from `members`). The UPDATE leg is narrowed by 0252's column grant (`link_code` only) and its guard (the erasure
// alone) and is load-bearing: `anonymizeMember`'s scrub matches 0 rows under FORCE without it (`-279` A12).
// Story 1.6 closed-failure construct (unset scope → '' → nullif → NULL → 0 rows, quiet fail-closed).

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { memberInviteLinks } from '../schema/member_invite_links.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const memberInviteLinksTenantIsolationSelect = pgPolicy('member_invite_links_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memberInviteLinks);

export const memberInviteLinksTenantIsolationInsert = pgPolicy('member_invite_links_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memberInviteLinks);

export const memberInviteLinksTenantIsolationUpdate = pgPolicy('member_invite_links_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(memberInviteLinks);
