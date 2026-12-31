// `registration_drafts`, `registration_draft_refusals` and `registration_draft_photos` — Story 13.9 (Task 1; decisions `2026-11-27-516`, `2026-12-26-661` QE4 A,
// `2026-12-29-709`, `2026-12-29-710`). Migration 0265 (hand-authored: GRANTs, per-command policies, FORCE RLS, the guard trigger).
//
// ⚠ PERSONAL DATA OF SOMEONE WHO IS NOT A MEMBER. A draft holds what a field worker typed for a person: never a health answer (I1), never a
// `members` row (I2). Tier-1 ciphertext of ONE class, `registration_draft`, bound to the draft (`rowKey = draft_id`). Deleted for real (I10),
// always through `registration-draft/remove.ts` (I18). `expires_at` = the start + 30 days and never moves (I8): past it the row counts as
// gone in every read and lock, before the hourly job has run (I17).
//
// A refusal's record (I19) keeps the typed name and the number until the draft's own `expires_at`, for the officer who was told.
//
// The photos (Story 13.9a, migration 0276) are one row and one object each; `registration-draft/photos.ts` is their only writer.

import { sql } from 'drizzle-orm';
import { check, foreignKey, index, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { REGISTRATION_DRAFT_FIELD_CLASS } from '../encryption/field-classes.js';
import type { FieldWorkerId, MemberId, PariwarId, RegistrationDraftId, RegistrationDraftPhotoId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';
import type { IdentityDocumentKind } from './member_identity_documents.js';
import { members } from './members.js';

/** `-516` Q2 A — how long a draft lives, from its start. ⚠ LOCKSTEP with 0265's `registration_drafts_expires_check`. */
export const REGISTRATION_DRAFT_LIFETIME_HOURS = 720;

export const registrationDrafts = pgTable(
  'registration_drafts',
  {
    /** Minted by the API BEFORE the write: the contents are encrypted under it. */
    draftId: uuid('draft_id').primaryKey().$type<RegistrationDraftId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    mobileCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('mobile_ciphertext').notNull(),
    /** The MEMBER index of the number (`encryption.mobileBlindIndex`) — the number lock's and the sign-in's key (F22). */
    mobileBlindIndex: text('mobile_blind_index').notNull(),
    /** NULL only on a stopped row. */
    personNameCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('person_name_ciphertext'),
    detailsCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('details_ciphertext'),
    workplaceCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('workplace_ciphertext'),
    designationCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('designation_ciphertext'),
    nomineesCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('nominees_ciphertext'),
    startedAt: timestamp('started_at', { withTimezone: true, mode: 'date' }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, mode: 'date' }),
    acceptedMemberId: uuid('accepted_member_id')
      .$type<MemberId>()
      .references(() => members.memberId, { onDelete: 'no action' }),
    stoppedAt: timestamp('stopped_at', { withTimezone: true, mode: 'date' }),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    unique('registration_drafts_pariwar_mobile_uq').on(t.pariwarId, t.mobileBlindIndex),
    foreignKey({
      name: 'registration_drafts_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    index('registration_drafts_worker_idx').on(t.pariwarId, t.fieldWorkerId, t.startedAt.desc(), t.draftId.desc()),
    index('registration_drafts_expires_at_idx').on(t.expiresAt),
    check('registration_drafts_expires_check', sql`${t.expiresAt} = ${t.startedAt} + interval '720 hours'`),
    check('registration_drafts_accepted_pair', sql`(${t.acceptedAt} IS NULL) = (${t.acceptedMemberId} IS NULL)`),
    check(
      'registration_drafts_stopped_bare_check',
      sql`${t.stoppedAt} IS NULL OR (${t.acceptedAt} IS NULL AND ${t.personNameCiphertext} IS NULL AND ${t.detailsCiphertext} IS NULL AND ${t.workplaceCiphertext} IS NULL AND ${t.designationCiphertext} IS NULL AND ${t.nomineesCiphertext} IS NULL)`,
    ),
    check('registration_drafts_live_named_check', sql`${t.stoppedAt} IS NOT NULL OR ${t.personNameCiphertext} IS NOT NULL`),
  ],
);

export type RegistrationDraftRow = typeof registrationDrafts.$inferSelect;

export const registrationDraftRefusals = pgTable(
  'registration_draft_refusals',
  {
    /** The deleted draft's id: one refusal per draft, and the `rowKey` of the two ciphertexts, COPIED from it. ⛔ FK. */
    draftId: uuid('draft_id').primaryKey().$type<RegistrationDraftId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    /** The name the WORKER typed — ⚠ not always the name of the person who refused (TR21). NULL when the draft was stopped. */
    personNameCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('person_name_ciphertext'),
    mobileCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('mobile_ciphertext').notNull(),
    /** For erasure. */
    mobileBlindIndex: text('mobile_blind_index').notNull(),
    /** The draft's own `expires_at`: past it no read answers (I19). */
    deleteAfter: timestamp('delete_after', { withTimezone: true, mode: 'date' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    foreignKey({
      name: 'registration_draft_refusals_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    index('registration_draft_refusals_delete_after_idx').on(t.deleteAfter),
    index('registration_draft_refusals_mobile_idx').on(t.pariwarId, t.mobileBlindIndex),
  ],
);

export type RegistrationDraftRefusalRow = typeof registrationDraftRefusals.$inferSelect;

/**
 * One photo the worker took of the person's PAN card, masked Aadhaar or face (Story 13.9a). PENDING until `storedAt`, HELD until `doomedAt`; then
 * the object goes, and the row after it. ⛔ FK to the draft: doomed photos outlive it. ⚠ Its object may become the person's own identity photo:
 * the row is deleted in that same transaction (P4), so ⛔ never delete an object by its path.
 */
export const registrationDraftPhotos = pgTable(
  'registration_draft_photos',
  {
    /** Minted by the API BEFORE the write: the object's name is made of it (P8). */
    photoId: uuid('photo_id').primaryKey().$type<RegistrationDraftPhotoId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    draftId: uuid('draft_id').notNull().$type<RegistrationDraftId>(),
    /** ⚠ LOCKSTEP with 0276's `registration_draft_photos_kind_check`. */
    kind: text('kind').notNull().$type<IdentityDocumentKind>(),
    storageObjectKeyCiphertext: piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)('storage_object_key_ciphertext').notNull(),
    byteSize: integer('byte_size').notNull(),
    capturedAt: timestamp('captured_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    storedAt: timestamp('stored_at', { withTimezone: true, mode: 'date' }),
    doomedAt: timestamp('doomed_at', { withTimezone: true, mode: 'date' }),
  },
  (t) => [
    uniqueIndex('registration_draft_photos_one_held_uq')
      .on(t.draftId, t.kind)
      .where(sql`stored_at IS NOT NULL AND doomed_at IS NULL`),
    index('registration_draft_photos_draft_idx').on(t.pariwarId, t.draftId),
    index('registration_draft_photos_doomed_idx')
      .on(t.doomedAt, t.photoId)
      .where(sql`stored_at IS NOT NULL AND doomed_at IS NOT NULL`),
    index('registration_draft_photos_never_stored_idx')
      .on(t.capturedAt, t.photoId)
      .where(sql`stored_at IS NULL`),
    check('registration_draft_photos_kind_check', sql`${t.kind} IN ('pan_card', 'aadhaar_masked', 'selfie')`),
    check('registration_draft_photos_byte_size_check', sql`${t.byteSize} > 0`),
  ],
);

export type RegistrationDraftPhotoRow = typeof registrationDraftPhotos.$inferSelect;
