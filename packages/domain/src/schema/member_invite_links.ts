// `member_invite_links` — the ONE opaque code in the link a member may send to a colleague (Story 13.7, Task 1; migration 0252;
// Decision `2026-12-25-640` QE1 A / QE3 A / QE9 A).
//
// One row per member (`member_id` UNIQUE), created on first use by `member/invite-link.ts` (the ONE writer); the same code ever after.
// `link_code` is the app-link grammar's 12-character base62 code (`-312` AL2 — `<origin>/invite?c=<code>`): ⛔ a name, ⛔ a member id, ⛔ a
// credential. NULLABLE — NULL ONLY after erasure (`anonymizeMember`). 0252's guard admits an INSERT with a code and, as the ONLY update,
// that erasure. ⛔ A record of INVITING: ⛔ a count, ⛔ a recipient, ⛔ when the link was used (I2, I3). ⛔ Never in an event, audit line or
// log (I4 — the logger censors the key `linkCode`). Story 13.8 resolves the code and writes `member_attribution`; ⛔ anything here does (I6).
//
// TENANT-ISOLATED; RLS in `policies/member-invite-links-rls.ts`. ⛔ DELETE granted to anyone; the FK cascades from `members`.

import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { MemberId, MemberInviteLinkId, PariwarId } from '../ids/index.js';
import { members } from './members.js';

/**
 * The form of `link_code` (12 base62). ⚠ LOCKSTEP with 0252's `member_invite_links_link_code_check` and the contracts'
 * `APP_LINK_CODE_PATTERN` (the domain may ⛔ import contracts — a contracts test holds the two equal).
 */
export const MEMBER_INVITE_LINK_CODE_PATTERN = '^[0-9A-Za-z]{12}$';

export const memberInviteLinks = pgTable('member_invite_links', {
  /** Per-row address. ⛔ The code in the link. */
  inviteLinkId: uuid('invite_link_id').defaultRandom().primaryKey().$type<MemberInviteLinkId>(),
  /** ONE row per member. SINGLE-COLUMN member FK (SF14), cascade for RTBF row deletes. */
  memberId: uuid('member_id')
    .$type<MemberId>()
    .notNull()
    .unique('member_invite_links_member_id_uq')
    .references(() => members.memberId, { onDelete: 'cascade' }),
  /** Multi-tenant scope (the RLS predicate column). */
  pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
  /** The 12-character base62 code in the link — written ONCE; NULL only after erasure. ⛔ Never logged. */
  linkCode: text('link_code').unique('member_invite_links_link_code_uq'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
});

export type MemberInviteLinkRow = typeof memberInviteLinks.$inferSelect;
