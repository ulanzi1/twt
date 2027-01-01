// News/Blog audience member-resolution — Story 10.5 (AC5, Load-Bearing Decision 4).
//
// Resolves which MEMBERS a published post dispatches to, per its `audience_scope`:
//   · `members-all` → ⭐ every member who has JOINED (Story 10.31, `2026-12-31-752` DL4): the same list as for polls,
//     `SURVEY_VOTER_STATES`, so also during the waiting period and when the fee has lapsed. ⛔ Not one who has not joined yet
//     (`pending-kyc`, `pending-fee`) or has left (`withdrawn`, `anonymized`). Until then it was `active` and `active-in-grace`
//     only, and a new Pariwar's first news would have reached nobody.
//     NOTE: this is a LIFECYCLE-state scan and is deliberately moderation-blind
//     (⛔ for a REMOVED member — Story 3.14b, below) —
//     it is neither `is_valid` (coverage) nor `is_assignable` (roster), which Story 10.17 split apart;
//     a suspended member still receives Pariwar news, which is the intended reach.
//     (2026-12-20, Story 3.14b: a suspended member is unchanged — `2026-12-12-584` Q3 A; whether that reach is "intended" is
//     ⛔ ruled — `-584` "What it does NOT cover".)
//     ⭐ EXCEPT a member whose DEATH REPORT STANDS (Story 3.14a, AC1; `2026-12-13-589` DL4 A, `-590`): both the
//     `members-all` and the `state` arm add the claim module's ONE predicate (`claim/death-report.ts`
//     `noStandingDeathReportSql` — a claim naming the member in this Pariwar, in ANY state, that no
//     `member_found_innocent` finding has released) as its own conjunct, so the family is not pushed the Trust's news
//     on the dead member's phone. That chooses the AUDIENCE; it suppresses no delivery already addressed
//     (`channels/dispatch.ts` stays the single suppression boundary).
//     ⭐ EXCEPT, too, a REMOVED member (Story 3.14b; `2026-12-12-584` item 3, Q3 A — *"A removed member is not sent news"*;
//     `2026-12-19-613` DL1 A): both arms add the ONE "removed" predicate (`member/moderation/removed.ts` `notRemovedSql` —
//     the latest moderation action event on the member's own stream, in this Pariwar, is `terminated`) as a SIBLING
//     conjunct of the death one. A SUSPENDED member is unchanged (`-584` Q3 A). The PUSH only (Story 3.14b, -613 DL8;
//     `2026-12-19-618` Q3 A: "only the pushes stop … until the sign-in switch is turned on"). ⚠ There is no page or feed for news in
//     the app, and no route a member could read one by (Story 10.31, F6): row `10-32` builds it, and must ask who may read it.
//     Look again at `3.14b-D2` or the `termination_access_block` flip.
//   · `public`      → the EMPTY member set: a public post renders on apps/public (web), no push.
//
// ── ⭐ `state` RESOLVES (Story 1.19). `role` / `cohort` DO NOT — NOT THE SAME PROBLEM ───────────
// ⛔ Do not collapse these arms into one pointer: they have genuinely different dispositions.
//
//   · `state`            → **DELIVERED by Story 1.19.** The district set beneath the target state is
//     computed IN MEMORY from Story 1.18's published tree, and ONE bounded query selects the members
//     whose NEWEST posting district falls in it. Typed-absent, never guessed; a member with no
//     posting row resolves to NO geo and is read as "in no audience", never "in all" — FAIL-CLOSED.
//   · `role` / `cohort`  → **NOT ADDRESSED, and no story owns them.** There is NO member `role` or
//     `cohort` attribute at ANY layer — the `members` table carries only `state` (LIFECYCLE, not
//     geography) + `pariwar_id` (schema/members.ts). ⚠ This is a DIFFERENT situation from the one
//     `state` was in: `state` was "resolvable, not yet wired"; these are "there is nothing to
//     resolve against". Story 1.19 verified at `9fa4e31` that no story owns the attribute and
//     deliberately MINTED NO SUCCESSOR (Decision `2026-08-13-103`, D8).
//     **Re-trigger: the first surface that must target members by `role` or `cohort`** — that
//     surface raises it WITH ITS LIVE REQUIREMENT ATTACHED.
//     ⛔ Do NOT re-point these at Story 10.8 (`done`; its "cohort" is a FLAG-TARGETING tag, not a
//     member attribute — a pointer at a `done` story reads as already-delivered) or Story 12.2 (a
//     CONSUMER of the filter, not the OWNER of the attribute).
//     They resolve to the empty set + a logged note
//     ([[project_rbac_geo_scope_containment]] "resolve only what exists" discipline).

import { and, eq, inArray, sql } from 'drizzle-orm';

import { getLogger } from '@twt/logger';

import { noStandingDeathReportSql } from '../claim/death-report.js';
import type { Db } from '../db.js';
import type { LoadedGeoTree } from '../geo-tree/resolver.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { districtsBeneathState } from '../member-geo/resolve.js';
import { notRemovedSql } from '../member/moderation/removed.js';
import { type MemberLifecycleState, members } from '../schema/members.js';
import { memberPostings } from '../schema/member_postings.js';
import type { NewsAudienceScope } from '../schema/news_posts.js';
import { SURVEY_VOTER_STATES } from '../surveys/audience.js';

/**
 * The member lifecycle states that are told of news: everyone who has joined, the SAME list as for polls (Story 10.31, `2026-12-31-752` DL4).
 * ⛔ Imported, not copied: the two must not drift apart.
 * ⚠ A STATE filter only — it is not the whole audience: from Story 3.14a both dispatch arms also leave out a member
 * whose death report stands (`noStandingDeathReportSql` below), whatever their state; from Story 3.14b, a REMOVED member
 * (`notRemovedSql` below — moderation status `terminated`; a suspended member is unchanged).
 */
export const NEWS_DISPATCH_MEMBER_STATES: readonly MemberLifecycleState[] = SURVEY_VOTER_STATES;

/** Optional structured-log sink so the seam note is observable in tests + prod without a console dep. */
export interface AudienceResolveLogger {
  info(message: string, context?: Record<string, unknown>): void;
}

const defaultLogger: AudienceResolveLogger = {
  info(message, context) {
    getLogger().info({ ...context, component: 'news-audience' }, message);
  },
};

/**
 * Resolve the member ids a published post dispatches to. `members-all` → everyone who has joined, less any member
 * whose death report stands (Story 3.14a) and any REMOVED member (Story 3.14b);
 * `public` → `[]`; `state` → those of them whose newest posting district sits beneath
 * the target state in the published tree; `role`/`cohort` → `[]` + a logged note. The caller (the
 * pg-boss publish worker) sends each one an app notification, and nothing else (`-752` DL0).
 *
 * ⚠ `geo` is OPTIONAL by design (the Story 1.18 `BulkActorContext`/`ReportScopeCtx` posture): every
 * existing caller keeps today's behaviour with no edit, because a caller that supplies none resolves
 * `state` to the empty set — exactly as before. That is what let this land without a flag day.
 *
 * ⛔ `tree` and `now` travel TOGETHER in one object rather than as two optional positionals, and
 * that is deliberate. `now` must be INJECTED — this module may never call `new Date()`
 * (`banners/read.ts:6-7`) — and an optional `now` would need a clock default to fall back on. More
 * importantly, the READ-TIME banners predicate bounds the newest-posting lookup by its own `now`; if
 * this dispatch selector did not, the two consumers could DISAGREE about a member's current
 * district, dispatching a post to someone the banner predicate then denies. Binding them into one
 * argument makes supplying a tree without an instant unrepresentable.
 */
export interface NewsAudienceGeoContext {
  /** The in-force tree, loaded ONCE by the caller on its own scoped tx. `null` = none published. */
  tree: LoadedGeoTree | null;
  /** The dispatch instant; bounds the newest-posting lookup so it is as-of correct. */
  now: Date;
}

/**
 * Story 3.14a (AC1): both arms use the shared death-report fragment directly, at call time, as their own conjunct.
 * Both select FROM "members" un-aliased; literal outer qualifiers keep the fragment's inner `claims c` / findings `f`
 * correlated. The worker runs BYPASSRLS: `c.pariwar_id = "members"."pariwar_id"` is the claim read's tenant guard.
 * Story 3.14b (AC2) added the SIBLING conjunct `notRemovedSql` (a removed member is not in the audience), with the same
 * literal qualifiers; its `rm_e.pariwar_id = "members"."pariwar_id"` is that read's tenant guard on the same login.
 */
export async function resolveAudienceMemberIds(
  db: Db,
  pariwarId: PariwarId,
  audienceScope: NewsAudienceScope,
  scopeValue: string | null,
  logger: AudienceResolveLogger = defaultLogger,
  geo?: NewsAudienceGeoContext,
): Promise<MemberId[]> {
  switch (audienceScope) {
    case 'members-all': {
      const rows = await db
        .select({ memberId: members.memberId })
        .from(members)
        .where(
          and(
            eq(members.pariwarId, pariwarId),
            inArray(members.state, [...NEWS_DISPATCH_MEMBER_STATES]),
            // Story 3.14a (AC1) — a member whose death report stands is not in the audience.
            noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`),
            // Story 3.14b (AC2) — a REMOVED member (moderation status `terminated`) is not in the audience.
            notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`),
          ),
        );
      return rows.map((r) => r.memberId);
    }
    case 'public':
      // Public posts render on apps/public (web); no member push.
      return [];
    case 'state': {
      // ── Step 1: the district set, computed IN MEMORY from the in-force tree ──────────────────
      // ⛔ There is nothing to join to in SQL — the tree is a JSONB DOCUMENT, not a table. It is
      // bounded by `MAX_NODES = 5000` (`geo-tree/document.ts:29`), so this pass is cheap and runs
      // ONCE per dispatch, never per member.
      const districts =
        scopeValue === null || geo === undefined ? [] : districtsBeneathState(geo.tree, scopeValue);

      // ── Step 2: an empty set is "NO AUDIENCE" ───────────────────────────────────────────────
      // ⛔ NEVER fall back to `members-all`. A Pariwar with no published tree, an unknown state, or
      // a state with no districts beneath it must dispatch to NOBODY — turning a targeting mistake
      // into a Pariwar-wide broadcast is the one failure mode worse than sending nothing.
      //
      // ⚠ `geo === undefined` is re-tested here rather than inferred from `districts.length === 0`.
      // The two conditions coincide today, but only the explicit test lets the compiler prove
      // `geo.now` is defined below — and an inference that happens to hold is not a guarantee.
      if (geo === undefined || districts.length === 0) {
        logger.info('state-scoped dispatch resolved to an EMPTY audience — fail-closed', {
          pariwar_id: pariwarId,
          audience_scope: audienceScope,
          audience_scope_value: scopeValue,
          // Distinguishes "no tree published" from "tree published, but this state is not in it".
          geo_tree_version: geo?.tree?.version ?? null,
        });
        return [];
      }

      // ── Step 3: ONE query, no N+1 (AC7) ─────────────────────────────────────────────────────
      // ⭐ THE CORRELATED SUBQUERY USES **LITERAL** OUTER-TABLE QUALIFIERS, and that is not a style
      // choice — it is the fix for a live bug. Interpolating the `members.memberId` Column object
      // here renders as a BARE `"member_id"` (Drizzle drops the table prefix inside a projection
      // scoped to that table), and because the subquery's own `FROM member_postings p` has a column
      // of that exact name, Postgres binds it to the INNER `p.member_id` (nearest scope wins),
      // collapsing the correlation into an always-true tautology. The subquery would then return
      // the latest posting across EVERY member in the tenant — a reproducible ~30-40% wrong-district
      // bug that DB-free tests cannot see ([[project_epic6_drizzle_correlated_subquery_bug]];
      // `claim/peer-mesh-read.ts:60-73`, the proven template this copies).
      //
      // ⚠ The `ORDER BY p.created_at DESC, p.posting_id DESC` tie-break below is the SAME D3 rule
      // `member-geo/resolve.ts`'s `getMemberCurrentDistrict` implements via Drizzle's `.orderBy()` —
      // a second, independent copy in raw SQL. Change one, check the other (`resolve.ts:30-42`).
      //
      // ⛔ NOT a freshly-invented `DISTINCT ON`: that additionally carries the 42P10 trap (the
      // `ORDER BY` must lead with the `DISTINCT ON` expressions).
      //
      // ⛔ NO `.limit()` — mirrors the `members-all` arm above. The domain-accessor-invariants gate
      // clamps every DYNAMIC `.limit()`; it does not require one to exist, and a fan-out that
      // silently truncated its audience would drop real members from a real announcement.
      const rows = await db
        .select({ memberId: members.memberId })
        .from(members)
        .where(
          and(
            eq(members.pariwarId, pariwarId),
            inArray(members.state, [...NEWS_DISPATCH_MEMBER_STATES]),
            inArray(
              sql`(
                SELECT p.district
                FROM ${memberPostings} p
                WHERE p.member_id = "members"."member_id" AND p.pariwar_id = "members"."pariwar_id"
                  AND p.created_at <= ${geo.now}
                ORDER BY p.created_at DESC, p.posting_id DESC
                LIMIT 1
              )`,
              districts,
            ),
            // Story 3.14a (AC1) — a member whose death report stands is not in the audience, whatever their district.
            noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`),
            // Story 3.14b (AC2) — a REMOVED member is not in the audience, whatever their district.
            notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`),
          ),
        );
      // ⭐ A member with NO posting row yields a NULL subquery result, and `NULL IN (...)` is NULL,
      // never TRUE — so they are excluded. Fail-closed falls out of SQL's own semantics here, but it
      // is asserted by test rather than left to be inferred.
      return rows.map((r) => r.memberId);
    }
    case 'role':
    case 'cohort':
      // ⛔ NOT the same disposition as `state` — see the file header. No member attribute exists at
      // any layer, so there is nothing to resolve against; this is not "not yet wired".
      logger.info('audience selector not resolvable — no member attribute exists', {
        pariwar_id: pariwarId,
        audience_scope: audienceScope,
        audience_scope_value: scopeValue,
      });
      return [];
    default: {
      // Exhaustiveness guard — a new scope must add its own arm.
      const _exhaustive: never = audienceScope;
      return _exhaustive;
    }
  }
}
