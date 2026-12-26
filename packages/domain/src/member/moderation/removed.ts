// "This member is REMOVED" — the ONE predicate (Story 3.14b, `2026-12-19-613` DL1 A). Transport-free.
//
// `2026-12-12-584` item 3 (Trustee-ratified, Q3 A, as put): *"A removed member is not sent news, surveys or renewal reminders,
// cannot use "people who know me" or answer nominee-link requests, and is not asked by a family whether they knew a member who
// died. A suspended member — still a member, waiting for a decision — is unchanged."* Its recorded reading: *"\"Removed\" = a
// member whose moderation status is `terminated` (a restoration ends it). It applies to ANY such member"*. The build note: ONE
// predicate, read by news dispatch, survey dispatch, the renewal reminders, "people who know me" (both sides), nominee-link
// answering and the peer-mesh send gate — every one of them calls THIS file (`-613`; the source fence
// `apps/api/tests/unit/moderation-removed-fence.test.ts` fails a seventh hand copy of "terminated").
// Later readers: a member's invite link (`member/invite-link.ts`, Story 13.7) and whether the app offers inviting at all
// (`member/known-people-prompts.ts` `canInvite`, Story 13.7a — `2026-12-25-650`: a removed member cannot invite from the app).
//
// ── The rule ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// REMOVED ⇔ the LATEST of the three moderation ACTION events (`MODERATION_EVENT_TYPES` — suspended / terminated / restored) on the
// member's own `events_log` stream, IN THE SAME PARIWAR, is `member.moderation.terminated`. A later `restored` ends it; a
// suspension is ⛔ removal (`-584` Q3 A's second half).
// ⚠ Filter by the three VALUES, ⛔ `LIKE 'member.moderation.%'`: `ground-appended`, `appeal-filed` and `appeal-decided` share
// the prefix, and an appeal filed after a termination must not end it (Niyamavali §8.8 — an allowed appeal DIRECTS a restore,
// it does not perform one; `status.ts` header).
//
// ── Why "latest event" equals the overlay's fold ───────────────────────────────────────────────────────────────────────────
// `getCurrentMemberModerationOverlay` (`overlay.ts`) folds with `nextModerationStatus`, treating an ILLEGAL transition as identity.
// The ONE writer (`write.ts`) refuses every illegal transition BEFORE it writes, and only none → suspended → terminated → none
// (and suspended → none) are legal — so for every stream the writer can produce, "the latest action event is `terminated`" ⇔
// the fold says `terminated`. Two shapes disagree, both recorded (`-613`): a hand-inserted lone `terminated` (illegal; some test
// fixtures), and the writer's unlocked race (a terminate appended after a concurrent restore — 3.13 R3-W3; the existing
// `identity-validation.ts` copy shares it). The overlay binds only `stream_id` and relies on RLS for tenancy; this predicate
// ALSO binds `pariwar_id` — the only tenant guard on the BYPASSRLS jobs login (news, surveys, the peer mesh, the renewal tick).
//
// ⛔ NOT the latest `member_moderation_actions` row — a SECOND source (the directory's `NOT_UNDER_SANCTION`, `read.ts`, the
// sign-in lookup keep their own). ⛔ NOT `getCurrentMemberModerationOverlay` inside a set query (N+1).
//
// ⚠⚠ A LEAF: this file imports ONLY `drizzle-orm` and `./status.js` at runtime (both leaves) and `../../db.js` /
// `../../ids/index.js` TYPE-ONLY — news, surveys, claim, known-people and nominee code import it by RELATIVE path (⛔ the
// `moderation/index.ts` barrel, which re-exports `write.js` and more), so no runtime init cycle can form
// ([[project_type_only_import_cycle_trap]]; the `claim/death-report.ts` rule). The fence pins the import list.

import { type SQL, sql } from 'drizzle-orm';

import type { Db } from '../../db.js';
import type { MemberId, PariwarId } from '../../ids/index.js';

import { MODERATION_ACTION_EVENT_TYPES, MODERATION_EVENT_TYPES } from './status.js';

/**
 * THE predicate, ONCE, for a SET read: TRUE when the member a row of the caller's query names is NOT removed. `pariwarId` /
 * `memberId` are SQL EXPRESSIONS — the caller's own column references, with LITERAL qualifiers (`` sql`"members"."pariwar_id"` ``
 * in an un-aliased query, `` sql`m.pariwar_id` `` where the caller has an alias). The inner alias `rm_e` is this fragment's own
 * (⛔ `e` — it would capture a caller's alias).
 *
 * A member never moderated has no such event ⇒ `COALESCE(…, 'none')` ⇒ TRUE. Raw SQL, ⛔ a Drizzle correlated subquery
 * ([[project_epic6_drizzle_correlated_subquery_bug]]).
 *
 * `opts.asOf` (an SQL timestamptz expression) reads the SAME rule AS OF an instant — only events with `occurred_at <= asOf` —
 * for the one reader that must know whether a member was removed at a past moment: the DPDP export's known-people
 * `hiddenWhileOpen` (Story 3.14b AC6 — was the OTHER member, or (code review R1-P1) the exporter themself, removed when the request
 * stopped being open?). Absent ⇒ now.
 */
export function notRemovedSql(pariwarId: SQL, memberId: SQL, opts: { readonly asOf?: SQL } = {}): SQL {
  const moderationTypes = sql.join(
    MODERATION_EVENT_TYPES.map((t) => sql`${t}`),
    sql`, `,
  );
  const asOf = opts.asOf === undefined ? sql`` : sql` AND rm_e.occurred_at <= ${opts.asOf}`;
  return sql`(COALESCE((
      SELECT rm_e.event_type
        FROM events_log rm_e
       WHERE rm_e.pariwar_id = ${pariwarId}
         AND rm_e.stream_id = ${memberId}
         AND rm_e.event_type IN (${moderationTypes})${asOf}
       ORDER BY rm_e.event_version DESC
       LIMIT 1), 'none') <> ${MODERATION_ACTION_EVENT_TYPES.terminate})`;
}

/**
 * The same predicate for ONE member, by value (the renewal tick inside its candidate transaction; the reply path's lock; test
 * pre-checks). Reads the raw value: a NULL (the predicate broken) throws, ⛔ coerced to "not removed".
 */
export async function isMemberRemoved(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  const rows = await db.execute<{ not_removed: boolean | null }>(
    sql`SELECT ${notRemovedSql(sql`${pariwarId}::uuid`, sql`${memberId}::uuid`)} AS not_removed`,
  );
  const notRemoved = rows.rows?.[0]?.not_removed;
  if (typeof notRemoved !== 'boolean') {
    throw new Error('isMemberRemoved: the removed predicate returned no boolean');
  }
  return !notRemoved;
}
