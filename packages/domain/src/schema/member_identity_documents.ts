// `member_identity_document_sets` + `member_identity_documents` — the photos a person sends when DigiLocker does not work:
// their PAN card, their Aadhaar showing only its last four digits, and their face (Story 3.16, migration 0223;
// author-commit `2026-11-29-532`, building `2026-11-25-502` item 2 (follow-up Q1 E) and item 3 (Q4 B, the retention)).
//
// ── Shape ─────────────────────────────────────────────────────────────────────────────────────────────────────────
//   · A SET is one attempt: uploads land in the member's OPEN set; Submit stamps `submitted_at` (one-way). At most one
//     open and one CURRENT submitted set per member (partial-unique indexes). A re-send (Story 3.16a) stamps the earlier
//     set's `superseded_at` in the same transaction that submits the new one; the earlier set stays held.
//   · A DOCUMENT is one stored photo, HELD until DESTROYED. A destruction is a one-way row transition (`destroyed_at`,
//     `destroyed_reason`, `destroyed_by_actor_id` — NULL for a system mark); deleting the OBJECT happens after commit and is
//     recorded by `object_deleted_at` + the key NULLed (`recordIdentityDocumentObjectDeleted`, the ONLY writer — a fence).
//   · One HELD copy per (set, kind): a re-take destroys the earlier one (`replaced_before_submit`) in the same transaction.
//   · ⛔ PAN number, ⛔ Aadhaar digits, ⛔ OCR text, ⛔ barcode payload — ever (I3). Only the object's key, Tier-1.
//
// ── PII discipline ────────────────────────────────────────────────────────────────────────────────────────────────
//   · storage_object_key_ciphertext → Tier-1 (`member_identity_document`); NULL once the object is deleted.
//   · kind / destroyed_reason → plaintext closed enums (they reach the member's data download — PQ5, `-531` Q5 A).

import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS } from '../encryption/field-classes.js';
import type { IdentityDocumentId, IdentityDocumentSetId, MemberId, PariwarId } from '../ids/index.js';
import { members } from './members.js';

/** The three photos (DL3). ⚠ LOCKSTEP with 0223's `member_identity_documents_kind_check` and the contracts mirror. */
export const IDENTITY_DOCUMENT_KINDS = ['pan_card', 'aadhaar_masked', 'selfie'] as const;
export type IdentityDocumentKind = (typeof IDENTITY_DOCUMENT_KINDS)[number];

/**
 * Why a copy was destroyed (DL2 (g), DL7, DL8). Authority: the store's mechanics inside the follow-up note's §0 split
 * (`-503` item 3) — ⛔ `-210` cl.2 (they reach the member's download). ⚠ LOCKSTEP with 0223's
 * `member_identity_documents_destroyed_reason_check` and the contracts mirror.
 *   · replaced_before_submit — the person re-took that photo before Submit.
 *   · draft_abandoned        — an UNSUBMITTED set whose newest copy is older than 30 days (the sweep; DL7 (a2)).
 *   · aadhaar_number_visible — staff destroyed an Aadhaar photo that showed the whole number (the destroy act, DL8).
 *   · member_withdrew        — the withdrawal handler (DL7 (b)).
 *   · erased                 — `anonymizeMember` (DL7 (c)).
 *   · signup_not_finished    — a SUBMITTED set of a person still in `pending-fee` 30 days on (the sweep; `-531` Q2 A).
 */
export const IDENTITY_DOCUMENT_DESTROYED_REASONS = [
  'replaced_before_submit',
  'draft_abandoned',
  'aadhaar_number_visible',
  'member_withdrew',
  'erased',
  'signup_not_finished',
] as const;
export type IdentityDocumentDestroyedReason = (typeof IDENTITY_DOCUMENT_DESTROYED_REASONS)[number];

export const memberIdentityDocumentSets = pgTable(
  'member_identity_document_sets',
  {
    setId: uuid('set_id').defaultRandom().primaryKey().$type<IdentityDocumentSetId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    memberId: uuid('member_id')
      .notNull()
      .$type<MemberId>()
      .references(() => members.memberId, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`clock_timestamp()`),
    // NULL = the OPEN set (uploads land here). One-way once stamped.
    submittedAt: timestamp('submitted_at', { withTimezone: true, mode: 'date' }),
    // NULL = the CURRENT submitted set (or still open). Stamped once, when a newer set is submitted in the same transaction
    // (Story 3.16a, migration 0228; a CHECK keeps it on submitted sets only).
    supersededAt: timestamp('superseded_at', { withTimezone: true, mode: 'date' }),
  },
  (t) => [
    index('member_identity_document_sets_pariwar_id_idx').on(t.pariwarId),
    index('member_identity_document_sets_member_idx').on(t.pariwarId, t.memberId),
    uniqueIndex('member_identity_document_sets_one_open_per_member_uq')
      .on(t.memberId)
      .where(sql`submitted_at IS NULL`),
    uniqueIndex('member_identity_document_sets_one_current_per_member_uq')
      .on(t.memberId)
      .where(sql`submitted_at IS NOT NULL AND superseded_at IS NULL`),
  ],
);

export const memberIdentityDocuments = pgTable(
  'member_identity_documents',
  {
    documentId: uuid('document_id').defaultRandom().primaryKey().$type<IdentityDocumentId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    memberId: uuid('member_id')
      .notNull()
      .$type<MemberId>()
      .references(() => members.memberId, { onDelete: 'cascade' }),
    setId: uuid('set_id')
      .notNull()
      .$type<IdentityDocumentSetId>()
      .references(() => memberIdentityDocumentSets.setId, { onDelete: 'cascade' }),
    kind: text('kind').notNull().$type<IdentityDocumentKind>(),
    // Tier-1 — the object's key in the identity-document bucket. NULL once the object is deleted (the coherence CHECK).
    storageObjectKeyCiphertext: piiColumn(1, MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS)('storage_object_key_ciphertext'),
    byteSize: integer('byte_size').notNull(),
    capturedAt: timestamp('captured_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`clock_timestamp()`),
    destroyedAt: timestamp('destroyed_at', { withTimezone: true, mode: 'date' }),
    destroyedReason: text('destroyed_reason').$type<IdentityDocumentDestroyedReason>(),
    destroyedByActorId: text('destroyed_by_actor_id'),
    objectDeletedAt: timestamp('object_deleted_at', { withTimezone: true, mode: 'date' }),
  },
  (t) => [
    index('member_identity_documents_pariwar_id_idx').on(t.pariwarId),
    index('member_identity_documents_member_idx').on(t.pariwarId, t.memberId),
    index('member_identity_documents_set_idx').on(t.setId),
    uniqueIndex('member_identity_documents_one_held_per_set_kind_uq')
      .on(t.setId, t.kind)
      .where(sql`destroyed_at IS NULL`),
    index('member_identity_documents_object_pending_idx')
      .on(t.destroyedAt)
      .where(sql`destroyed_at IS NOT NULL AND object_deleted_at IS NULL`),
  ],
);

export type MemberIdentityDocumentSetRow = typeof memberIdentityDocumentSets.$inferSelect;
export type MemberIdentityDocumentRow = typeof memberIdentityDocuments.$inferSelect;
export type MemberIdentityDocumentInsert = typeof memberIdentityDocuments.$inferInsert;
