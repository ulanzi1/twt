// `member_designations` — a member's DESIGNATION (their post, e.g. "सहायक अध्यापक"), asked at joining and changeable in Life
// Events (Story 3.20, Task 1; migration 0248; Decision `2026-12-24-632` DL1 A, built to `2026-12-24-626` F1 / `2026-12-24-633`).
//
// ONE detail every member gives, the same in every Pariwar — ⛔ a Pariwar-selected directory attribute (`-133` cl.2 is ⛔ engaged;
// the directory, `/sahyog` and the Sahyog Vivran page keep excluding it) and ⛔ an RBAC scope (`-132` cl.3 / `-133` cl.3:
// designation is PERMANENTLY RBAC-ineligible). It departs from `architecture.md` §2.7's *"`School` and `Designation` are not fixed
// member columns"* — carried to the Trustee Panel as confirm line C1 (`-632` DL1).
//
// APPEND-ONLY history: each save is a NEW row; the CURRENT value is the newest `created_at`, then `designation_id`. `designation`
// is Tier 3 plaintext, member-typed free text (the rule: `member/designation.ts`), NULLABLE — NULL ONLY after erasure (DL5 A:
// `anonymizeMember` NULLs it). 0248's guard admits an INSERT with text and, as the ONLY update, that erasure. ⛔ Never in an event,
// audit line or log (the logger censors the key `designation`).
//
// TENANT-ISOLATED; RLS in `policies/member-designations-rls.ts`. ⛔ DELETE granted to anyone; the FK cascades from `members`.

import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import type { MemberDesignationId, MemberId, PariwarId } from '../ids/index.js';
import { members } from './members.js';

export const memberDesignations = pgTable(
  'member_designations',
  {
    /** Per-row address — a NEW id per save (append-only history). */
    designationId: uuid('designation_id').defaultRandom().primaryKey().$type<MemberDesignationId>(),
    /** SINGLE-COLUMN member FK (SF14), cascade for RTBF row deletes. */
    memberId: uuid('member_id')
      .$type<MemberId>()
      .notNull()
      .references(() => members.memberId, { onDelete: 'cascade' }),
    /** Multi-tenant scope (the RLS predicate column). */
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    /** The designation as typed (stored normalised — `normaliseDesignationText`); NULL only after erasure. Tier 3. */
    designation: piiColumn(3, 'member_designation')('designation'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    // The current-value read (newest first) and the export / erasure walk of one member.
    index('member_designations_pariwar_member_created_idx').on(t.pariwarId, t.memberId, t.createdAt.desc(), t.designationId.desc()),
  ],
);

export type MemberDesignationRow = typeof memberDesignations.$inferSelect;
