// `claim_appeal_statements` / `claim_appeal_papers` — what a FAMILY writes and sends with its review (Story 6.43; DL2, DL3, DL14; Trustee-ratified
// `2026-12-28-699` items 3 to 5, `2026-12-30-737` Q1 to Q5). Migration 0273.
//
// Append-only: a family adds, ⛔ edits, ⛔ takes back. ONE edit exists, on a paper: a DARKENING swaps the stored file for a copy with the first 8 digits of an
// Aadhaar number blacked out, and the first file's key waits in `originalKeyCiphertext` until that file is really deleted.
//
// ⛔ WHO MAY READ is one definition, `claim/appeal-family.ts` — ⛔ a permission key alone (F4), and ⛔ the person who refused the claim (`-737` Q1 A).
//
// ── PII discipline ────────────────────────────────────────────────────────────────────────────────────────────────────
// ⚠ Private words, often about people who are ⛔ members. The text and both storage keys are Tier-1 ciphertext (`CLAIM_APPEAL_FAMILY_FIELD_CLASS`). ⛔ None of
// it, and ⛔ how much of it there is, in an event, an audit line, a log, a URL or a response to the helpline.
// ⚠ Erasure runs for a withdrawn or terminated member, ⛔ on a death with a claim: as built these rows have ⛔ end date (roster Row 80 (d)).

import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { CLAIM_APPEAL_FAMILY_FIELD_CLASS } from '../encryption/field-classes.js';
import type { AppealId, ClaimAppealPaperId, ClaimAppealStatementId, ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { claimAppeals } from './claim_appeals.js';

/** How a text reached us. */
export const APPEAL_STATEMENT_CHANNELS = ['member_app', 'helpline'] as const;
export type AppealStatementChannel = (typeof APPEAL_STATEMENT_CHANNELS)[number];

/** How a paper reached us: from the app, or by hand to a member of staff. */
export const APPEAL_PAPER_CHANNELS = ['member_app', 'staff'] as const;
export type AppealPaperChannel = (typeof APPEAL_PAPER_CHANNELS)[number];

/** The files a paper may be. ⚠ LOCKSTEP with 0273's CHECK and the contract's `APPEAL_PAPER_MIME_TYPES`. */
export const APPEAL_PAPER_CONTENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
export type AppealPaperContentType = (typeof APPEAL_PAPER_CONTENT_TYPES)[number];

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const claimAppealStatements = pgTable(
  'claim_appeal_statements',
  {
    // Minted by the page or the phone, so a save repeated after a lost answer is one row.
    statementId: uuid('statement_id').primaryKey().$type<ClaimAppealStatementId>(),
    appealId: uuid('appeal_id')
      .notNull()
      .$type<AppealId>()
      .references(() => claimAppeals.appealId, { onDelete: 'cascade' }),
    claimCaseId: uuid('claim_case_id').notNull().$type<ClaimId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),
    familyWordsCiphertext: piiColumn(1, CLAIM_APPEAL_FAMILY_FIELD_CLASS)('family_words_ciphertext').notNull(),
    channel: text('channel').notNull().$type<AppealStatementChannel>(),
    recordedByActorId: text('recorded_by_actor_id').notNull(),
    // NULL exactly for the app: we know a phone, ⛔ who held it (DL4).
    recordedByDisplay: text('recorded_by_display'),
    recordedAt: at('recorded_at').notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    index('claim_appeal_statements_appeal_idx').on(t.appealId),
    index('claim_appeal_statements_deceased_member_idx').on(t.pariwarId, t.deceasedMemberId),
    index('claim_appeal_statements_claim_idx').on(t.pariwarId, t.claimCaseId),
  ],
);

export type ClaimAppealStatementRow = typeof claimAppealStatements.$inferSelect;

export const claimAppealPapers = pgTable(
  'claim_appeal_papers',
  {
    paperId: uuid('paper_id').primaryKey().$type<ClaimAppealPaperId>(),
    appealId: uuid('appeal_id')
      .notNull()
      .$type<AppealId>()
      .references(() => claimAppeals.appealId, { onDelete: 'cascade' }),
    claimCaseId: uuid('claim_case_id').notNull().$type<ClaimId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),
    // The file as it opens NOW. ⛔ A file name is kept: people put names in them.
    objectKeyCiphertext: piiColumn(1, CLAIM_APPEAL_FAMILY_FIELD_CLASS)('object_key_ciphertext').notNull(),
    contentType: text('content_type').notNull().$type<AppealPaperContentType>(),
    sizeBytes: integer('size_bytes').notNull(),
    channel: text('channel').notNull().$type<AppealPaperChannel>(),
    uploadedByActorId: text('uploaded_by_actor_id').notNull(),
    uploadedByDisplay: text('uploaded_by_display'),
    uploadedAt: at('uploaded_at').notNull().default(sql`clock_timestamp()`),

    // ── The last darkening (all three, or none) ──
    darkenedAt: at('darkened_at'),
    darkenedByActorId: text('darkened_by_actor_id'),
    darkenedByDisplay: text('darkened_by_display'),
    /** The file it replaced, STILL TO DELETE. NULL once that file is gone (`originalDeletedAt`) — 0273's CHECK keeps exactly one of the two. */
    originalKeyCiphertext: piiColumn(1, CLAIM_APPEAL_FAMILY_FIELD_CLASS)('original_key_ciphertext'),
    originalDeletedAt: at('original_deleted_at'),
  },
  (t) => [
    index('claim_appeal_papers_appeal_idx').on(t.appealId),
    index('claim_appeal_papers_deceased_member_idx').on(t.pariwarId, t.deceasedMemberId),
    index('claim_appeal_papers_claim_idx').on(t.pariwarId, t.claimCaseId),
  ],
);

export type ClaimAppealPaperRow = typeof claimAppealPapers.$inferSelect;
