// RLS policy declarations for Story 13.9's four tables (migration 0265) and Story 13.9a's photos (0276). Per command, each on the caller's own Pariwar (⛔ `FOR ALL`).
//   registration_drafts            select / insert / update / delete (a draft is really deleted)
//   registration_draft_sms_sends   select / insert (only the sweep's login moves a row)
//   registration_draft_refusals    select / insert / delete (erasure; ⛔ an update for anyone)
//   member_attribution_disowned    select / insert (insert-only)
//   registration_draft_photos      select / insert / update / delete
// ⛔ A `twt_service` leg: the jobs login passes RLS by BYPASSRLS and has its own grants (0265).

import { sql } from 'drizzle-orm';
import { pgPolicy } from 'drizzle-orm/pg-core';

import { memberAttributionDisowned } from '../schema/member_attribution_disowned.js';
import { registrationDraftSmsSends } from '../schema/registration_draft_sms_sends.js';
import { registrationDraftPhotos, registrationDraftRefusals, registrationDrafts } from '../schema/registration_drafts.js';
import { appRole } from './_roles.js';

const SCOPE = sql`pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;

export const registrationDraftsTenantIsolationSelect = pgPolicy('registration_drafts_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(registrationDrafts);

export const registrationDraftsTenantIsolationInsert = pgPolicy('registration_drafts_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(registrationDrafts);

export const registrationDraftsTenantIsolationUpdate = pgPolicy('registration_drafts_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(registrationDrafts);

export const registrationDraftsTenantIsolationDelete = pgPolicy('registration_drafts_tenant_isolation_delete', {
  as: 'permissive',
  for: 'delete',
  to: appRole,
  using: SCOPE,
}).link(registrationDrafts);

export const registrationDraftSmsSendsTenantIsolationSelect = pgPolicy('registration_draft_sms_sends_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(registrationDraftSmsSends);

export const registrationDraftSmsSendsTenantIsolationInsert = pgPolicy('registration_draft_sms_sends_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(registrationDraftSmsSends);

export const registrationDraftRefusalsTenantIsolationSelect = pgPolicy('registration_draft_refusals_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(registrationDraftRefusals);

export const registrationDraftRefusalsTenantIsolationInsert = pgPolicy('registration_draft_refusals_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(registrationDraftRefusals);

export const registrationDraftRefusalsTenantIsolationDelete = pgPolicy('registration_draft_refusals_tenant_isolation_delete', {
  as: 'permissive',
  for: 'delete',
  to: appRole,
  using: SCOPE,
}).link(registrationDraftRefusals);

export const memberAttributionDisownedTenantIsolationSelect = pgPolicy('member_attribution_disowned_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(memberAttributionDisowned);

export const memberAttributionDisownedTenantIsolationInsert = pgPolicy('member_attribution_disowned_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(memberAttributionDisowned);

export const registrationDraftPhotosTenantIsolationSelect = pgPolicy('registration_draft_photos_tenant_isolation_select', {
  as: 'permissive',
  for: 'select',
  to: appRole,
  using: SCOPE,
}).link(registrationDraftPhotos);

export const registrationDraftPhotosTenantIsolationInsert = pgPolicy('registration_draft_photos_tenant_isolation_insert', {
  as: 'permissive',
  for: 'insert',
  to: appRole,
  withCheck: SCOPE,
}).link(registrationDraftPhotos);

export const registrationDraftPhotosTenantIsolationUpdate = pgPolicy('registration_draft_photos_tenant_isolation_update', {
  as: 'permissive',
  for: 'update',
  to: appRole,
  using: SCOPE,
  withCheck: SCOPE,
}).link(registrationDraftPhotos);

export const registrationDraftPhotosTenantIsolationDelete = pgPolicy('registration_draft_photos_tenant_isolation_delete', {
  as: 'permissive',
  for: 'delete',
  to: appRole,
  using: SCOPE,
}).link(registrationDraftPhotos);
