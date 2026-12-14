---
baseline_commit: d57ef856
---

# Story 3.14b: A Removed Member Receives No Messages or Asks `[GUARD]`

Status: ready-for-dev

<!-- Created by `bmad-create-story 3.14b` on 2026-12-14, on `story/3-14b-removed-member-receives-no-messages-or-asks` (own worktree
     `.claude/worktrees/3-14b-removed-member-no-messages`, from `origin/main` `d57ef856`, fetched; created with `--no-track` — the branch has
     NO upstream, so a bare `git push` fails instead of reaching `main`).
     ⚠ `epics.md` has NO Story 3.14b section — only the Story 3.14 block's LANDED line names the row. The scope lives in decision
     `2026-12-12-584` item 3 (Trustee-ratified, Q3 A), the 3.14 note's Q3, `-587` item 9 (order: after 3.19), `-589` (3.14a's coordination),
     the `sprint-status.yaml` comment block above row `3-14b-…` (cite by row block, never by line number), `deferred-work.md` `3.14-N5` and
     roster Row 66 leg (c). Task 0.6 adds the missing `epics.md` block (3.14a's Task 0.6 precedent). -->

## Story

As a member of the Trust,
I want a person the Trust has removed to stop receiving the Trust's news, surveys and renewal reminders, and to stop being asked —
or able to ask — through "people who know me", nominee links and a family's death asks,
so that the Trust's messages and asks go to its members only, as the Trustees ruled (`-584` Q3 A) — and so that the lock-in expiry step
(Story 3.14), which makes a removed member `active` like anyone else, can go live (roster Row 66 leg (c)).

⚠ Scope, said plainly: a SUSPENDED member is unchanged everywhere (the ruling's second half). This story stops SIX readers for a removed
member; it does not change who is covered, who is on the donor roster, or anything a claim decides.

## Why this exists (the observed gap — read it before anything else)

The Trustees ruled (`2026-12-12-584` item 3, DR + KB, *"Q3 A"*), as put: *"**A removed member gets none of them; a suspended member keeps all of
them.** A removed member is not sent news, surveys or renewal reminders, cannot use "people who know me" or answer nominee-link requests, and is
not asked by a family whether they knew a member who died. A suspended member — still a member, waiting for a decision — is unchanged."* ⚠ Cost as
put, accepted: *"New work before this goes live. A removed member who knew a deceased member can no longer be asked about them."* The entry adds:
*"Removed" = a member whose moderation status is `terminated` (a restoration ends it). It applies to ANY such member, ⛔ only one whose lock-in ended.*
And it names the build: *"ONE "removed" predicate, read by news dispatch, survey dispatch, the 3.8 renewal steps, "people who know me" (both sides),
nominee-link answering and the peer-mesh send gate."*

Moderation never touches `members.state` (Story 10.10 Decision 1 — a second, orthogonal machine folded from the member's own `events_log` stream;
`member/moderation/overlay.ts:1-30`; there is NO `moderation_status` column — `schema/member_moderation_actions.ts:3-12`). So every reader below,
which selects by `members.state`, reaches a removed member exactly as it reaches anyone. Today nobody is reached only because nobody is `active`
— Story 3.14 (landed 2026-12-12, PR #392) made `active` reachable once its cron is deployed (Row 66), whatever overlay stands (`-582` DL4 A).

| # | Reader | Where (at `d57ef856`) | Selects today |
|---|---|---|---|
| 1 | News dispatch | `packages/domain/src/news-blog/audience.ts` `resolveAudienceMemberIds` — `members-all` arm (~:117-124), `state` arm (~:181-198); 3.14a's death conjunct ends each `and(…)` (~:122, ~:197); doc ~:99-102 *"Row `3-14b` adds a sibling conjunct."* Called by `apps/jobs/src/scheduler/news-publish.ts` (~:193) | `active` / `active-in-grace`, no standing death report |
| 2 | Survey dispatch | `packages/domain/src/surveys/read.ts` `resolveSurveyAudienceMemberIds` — fast path (~:295-308, death conjunct ~:304), geo path (~:325-345, ~:343); "ONE AUTHORITY" header ~:247-265 (*"its own conjunct in BOTH queries below, never a rule inside the predicate"*) | the same |
| 3 | Renewal reminders (3.8, rewritten by 3.19, guarded by 3.14a) | `packages/domain/src/member/renewal-scheduler.ts` `runRenewalLifecycleTick` — step (b) `const deathReported = await lockAndReadDeathReport(…)` (~:406); step (3) offset loop (~:465-482), the 3.14a guard (~:470-473) before `remindersDue.push` (~:474); `RenewalTickResult.deathReported` (~:116-123: *"row `3-14b` adds its own exclusion, ⛔ to this list"*). Jobs glue `apps/jobs/src/member-renewal-lifecycle.ts` (info line ~:236-254, return object ~:290-303) | every due member on `P + 30 / 60 / 75 / 89`, where the fee is required |
| 4 | "People who know me" (6.36 family; live, unflagged — `apps/api/src/server.ts` ~:331-333) | `packages/domain/src/member/known-people.ts` — USER side `knownPeopleCallerSql` (~:124-126) via `isKnownPeopleCaller` (~:129-134), every route's ONE gate (`askKnownPerson` ~:429, `answerKnownPersonRequest` ~:709, `removeKnownPerson` ~:739, `withdrawKnownPerson` ~:755, `chargeContactMatch` ~:209, `chargeKnownPersonAsk` ~:230; the API envelope `apps/api/src/modules/known-people/handlers.ts` ~:129, ~:242, ~:304; prompts `known-people-prompts.ts` ~:94); ASKED side `knownPersonEligibleSql` (~:108-112: `matchedContactPositions` ~:299, the ask check ~:453-455); asks already sent by a now-ineligible namer hidden (`listRequestsNamingMe` ~:663-666) and refused (the answer UPDATE ~:714-720) | user: `active`, not named by any claim; asked: `active` / `active-in-grace`, not named, not the caller |
| 5 | Nominee-link answering (6.36b/e) | `packages/domain/src/nominee/member-links.ts` `nomineeLinkAnswererSql` (~:372-374) via `isNomineeLinkAnswerer` (~:377-382) — `listNomineeLinkRequests` (~:444-482) and `answerNomineeLinkRequest` (~:494-511, gate ~:499); API `apps/api/src/modules/nominee-links/handlers.ts` (~:92, ~:152-153, ~:180) | `active` / `active-in-grace`, not named by any claim |
| 6 | Peer-mesh death asks (6.27c) | `packages/domain/src/claim/peer-mesh-read.ts` `peerMeshEligibleMemberSql` (~:511-527; doc ~:507 *"a member under a moderation SUSPENSION stays eligible (6.27a F3)"*) — read at SELECTION (`getPeerMeshWorkplaceSnapshot` ~:626, `getPeerMeshNamedSnapshot` ~:671), at SEND (`claim/peer-mesh-request.ts` `readPeerMeshRequestEligibility` ~:172-212, from `beginPeerMeshRequest` ~:433-448), at REPLACEMENT (`insertPeerMeshReplacementPing` ~:242) and at the WhatsApp reminder's recheck (`claim/peer-mesh-wa-reminder.ts` ~:381) | `active`, no standing report, an identity row, not the deceased / a filer / a nominee |

Readers 1, 2 and 6 run in `apps/jobs` on the BYPASSRLS service login ([[feedback_story_validate_footguns]] #83 (b)); readers 4 and 5 run in
`apps/api` under `twt_app` RLS; reader 3 runs in jobs inside a per-candidate `withPariwarScope`.

**A removed member cannot sign in** — member login and token refresh refuse `terminated` with `auth.member_terminated`
(`apps/api/src/modules/auth/member/member-auth.handlers.ts` ~:163-170, ~:535-541) — but an access JWT issued before the termination stays valid
until it expires (*"there is no denylist"*, ~:105; `MEMBER_ACCESS_TTL_MS` default 15 minutes, `apps/api/src/config.ts` ~:422). So the USER sides
of readers 4 and 5 bite only on such a token (and on any future non-session path); the ASKED sides (4, 6) and the pushes (1–3) bite on every
removed member. Niyamavali §8.4 says the same of termination: *"ending all membership privileges and authenticated member access"*.

**AI-7-2 — superseded by name for reader 6 ONLY.** `packages/validity-service/src/payload.ts:61-65`: *"⚠ DO NOT add a moderation predicate to
`assignable-roster.ts`, `peer-mesh-read.ts`, the niyamavali `member_state_in` operator, or any of the five `TERMINAL_STATES` Sets…"*. `-584` item 3:
*"SUPERSEDES BY NAME, for the death-ask reader only (`claim/peer-mesh-read.ts`) … AI-7-2 stands for the donor roster (`assignable-roster.ts` reads
`is_assignable` only), the niyamavali operator and the `TERMINAL_STATES` Sets."* The comment is amended by name in this story (AC7). No source fence
enforces AI-7-2 today (the only test text is the roster leg, `packages/validity-service/tests/integration/moderation-validity.spec.ts` ~:302-320).

**Nothing is in production** ([[project_not_in_production_merge_is_not_golive]]): every reader selects `active` (or `active-in-grace`), and nobody is
`active` until the lock-in expiry cron is deployed (Row 66); the renewal half additionally needs the renewal job deployed (Row 67), a fee-required
Pariwar (Row 59) and a delivering reminder sink (a no-op until Epic 5, `member-renewal-lifecycle.ts` ~:272-282). News, survey and peer-mesh sends
are REAL once reached (`fanOutAlert`, `news-publish.ts` ~:193-237; SMS for the peer mesh). This row is a go-live guard: Row 66 (c).

## The rule, in one place (every AC below refers back here — ⛔ a second definition anywhere)

**"Removed"** for a member = their moderation status is `terminated`: the LATEST of the three moderation action events
(`MODERATION_EVENT_TYPES` — `member.moderation.suspended` / `.terminated` / `.restored`, `member/moderation/status.ts` ~:79-94) on the member's own
`events_log` stream, **in the same Pariwar**, is `member.moderation.terminated`. A later `member.moderation.restored` ends it; a suspension is NOT
removal. ⚠ Other events share the `member.moderation.` prefix (`ground-appended`, `appeal-filed`, `appeal-decided` — `member/events.ts` ~:406,
~:414-415): filter on `MODERATION_EVENT_TYPES` by value, ⛔ `LIKE 'member.moderation.%'` — an appeal filed after a termination must not end it
(§8.8: an allowed appeal DIRECTS a restore, it does not perform one — `status.ts` header).

Why "latest event" equals the overlay's fold: `getCurrentMemberModerationOverlay` (`overlay.ts` ~:150) folds with `nextModerationStatus`, treating an
ILLEGAL transition as identity; the writer (`member/moderation/write.ts`) refuses every illegal transition with a 409 BEFORE any write, and only
`none → suspended → terminated → none` (and `suspended → none`) are legal (`status.ts` ~:50-66). So for every stream the writer can produce, "the
latest action event is `terminated`" ⇔ the fold says `terminated`. A hand-inserted lone `terminated` (illegal — some test fixtures do it:
`member-attribution/read.spec.ts` ~:114-116) is the one place the two disagree; the fold is the authority, every fixture here goes through
suspend THEN terminate (`lock-in-expiry.spec.ts` ~:332-345, 3.14 R2-P2).

**The ONE predicate (NEW — DL1 (A)), in a leaf module `packages/domain/src/member/moderation/removed.ts`:**

| Form | Use it for | Signature |
|---|---|---|
| Set form | a conjunct inside a query over `members` | `notRemovedSql(pariwarId: SQL, memberId: SQL): SQL` → `COALESCE((SELECT e.event_type FROM events_log e WHERE e.pariwar_id = ${pariwarId} AND e.stream_id = ${memberId} AND e.event_type IN (…MODERATION_EVENT_TYPES) ORDER BY e.event_version DESC LIMIT 1), 'none') <> 'member.moderation.terminated'` — the shape of the existing copy `member/identity-validation.ts` ~:733-738, built from the `status.ts` constants (⛔ a string literal of an event type). Callers pass their OWN column references with LITERAL qualifiers (`` sql`"members"."pariwar_id"` `` in the un-aliased dispatch arms; `` sql`${m}.pariwar_id` `` where the reader already takes an alias `m`). The inner alias is `rm_e` (⛔ `e` — avoid capturing a caller's alias). |
| Single member | the renewal tick (inside its candidate transaction); test pre-checks | `isMemberRemoved(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean>` — one `SELECT NOT (notRemovedSql(...))` over the same fragment |

The module imports `drizzle-orm` and `./status.js` at runtime (both leaves — `status.ts` has no imports) and `../../db.js` / `../../ids/index.js`
TYPE-ONLY (the `claim/death-report.ts` leaf rule), so news / surveys / claim / known-people / nominee can import it with no runtime init cycle
([[project_type_only_import_cycle_trap]]). Exported through the `member.moderation` namespace (`member/moderation/index.ts`) AND imported by
relative path inside `packages/domain` (the death-report precedent).

⛔ NOT `member_moderation_actions` (the directory's `NOT_UNDER_SANCTION`, `member/directory-read.ts` ~:248-257 — a second source, kept by its own
ruled sentence, ⛔ touched); ⛔ NOT `getCurrentMemberModerationOverlay` inside a set query (N+1); ⛔ NOT a suspension check anywhere.

**What is ratified and what is OUR reading** (quote these exactly; ⛔ call any of them "ratified" beyond its words):
- **Ratified (`-584` item 3):** the six reaches; *"Removed" = moderation status `terminated` (a restoration ends it)*; ANY such member; suspended
  unchanged; AI-7-2 superseded for `peer-mesh-read.ts` only.
- **OUR reading — "cannot use "people who know me"" covers EVERY known-people act of the removed member** (ask, match, answer, remove, withdraw,
  read the lists, the home prompts), since the feature has ONE user gate (`isKnownPeopleCaller`) — and *"(both sides)"* (`-584` item 3's build line)
  means the removed person can also not be matched or asked, and an ask they sent before removal is no longer shown or answerable (the death
  rule's existing shape at ~:666 / ~:719).
- **OUR reading — "is not asked by a family" means a NEW ask** (selection, send, replacement, the WhatsApp reminder); an answer to an ask sent
  BEFORE the removal is still accepted (DL6).
- **OUR reading — "renewal reminders" means the reminder pushes only**, as 3.14a built for a death report (`-589` item 4 narrowed `-582` item 4 to
  the reminders BY NAME for the death half; `-584` item 3's build line says *"the 3.8 renewal steps"*, but its option text — what the Panel was shown
  — says *"renewal reminders"*). Grace and lapse run as for anyone: a removed member is not covered whatever their renewal state
  (`deriveIsValid` — moderation-aware; `payload.ts` ~:52-57) and cannot pay (no session). ⚠ This NARROWS the row-block / build-line wording
  *"the 3.8 renewal steps"* — the decision entry names it BY NAME (DL5), as `-589` did ([[feedback_story_validate_footguns]] #83 (f)).

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **adds a predicate to who receives the Trust's messages and who may ask or be asked** (six readers). It does **NOT** gate a benefit —
traced at `d57ef856`: a removed member is already outside coverage (`is_valid` false — `payload.ts` ~:52-57) and the donor roster
(`is_assignable` false for `terminated`, ~:55; `assignable-roster.ts` reads it alone); a claim's approval does not wait on the peer mesh (a SIGNAL,
⛔ a gate — `-263` FQ10; approval needs a COMPLETE inspection, `-263` FQ9 A, built by 6.26a); and a "people who know me" link decides nothing a
member is paid. The one cost to ANOTHER member's family is ratified and accepted: *"A removed member who knew a deceased member can no longer be
asked about them"* (`-584` item 3).

**The one sentence, in the member's terms — RATIFIED, quoted from `-584`'s Policy meaning (⛔ re-worded):**
> *"If the Trust removes you, you no longer get the Trust's news, surveys, renewal reminders or requests from other members."*

Plus, for a suspended member (`-584` item 3, as put): *"A suspended member — still a member, waiting for a decision — is unchanged."*

**Checked against the Niyamavali? YES, at creation (2026-12-14, `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` — the private corpus,
[[project_legal_corpus_private_repo_split]]):** **§8.4 CONSISTENT** (~:186: *"Termination ends membership, not history … while ending all membership
privileges and authenticated member access"*); §8.4 / §8.7 (~:184, ~:190: restoration from termination is an act of the Trustee Panel — matches "a
restoration ends it"); §8.8 (appeal directs, does not perform, a restore — matches the event-type filter); R10(B) (~:164, the in-app surface is the
channel of record) — moot for a removed person, who cannot sign in. The Niyamavali is a rulebook, not ratified — it never blocks
([[feedback_niyamavali_rulebook_not_spec]]). Task 0.3 re-reads it and records the result in the decision entry.

⚠ If BigDev picks DL3 (B) (the shared known-people predicates edited in place), nominee-link MARKING changes too — a declarer could no longer link
a removed member as their nominee: Task 0.2b re-runs this note for the nominee path before any code.

## Acceptance Criteria

1. **ONE "removed" predicate, matching the overlay.** `packages/domain/src/member/moderation/removed.ts` exports `notRemovedSql` and `isMemberRemoved`
   exactly as "The rule" says; re-exported from `member/moderation/index.ts`. Pinned on a live DB by a NEW
   `packages/domain/tests/integration/member/moderation-removed.spec.ts`, each leg asserting BOTH `isMemberRemoved` AND
   `getCurrentMemberModerationOverlay(...).status` (parity), every moderated fixture written through the real writer path or as legal
   suspend-then-terminate events (3.14 R2-P2 — a lone `terminated` is inert):
   (a) never moderated ⇒ not removed (`'none'`); (b) suspended ⇒ NOT removed (`'suspended'` — the ruling's second half); (c) suspended → terminated
   ⇒ removed; (d) … → restored ⇒ not removed; (e) restored → suspended → terminated again ⇒ removed; (f) terminated, then a
   `member.moderation.appeal-filed` (and a `ground-appended`) event on the same stream ⇒ STILL removed (the type filter); (g) a terminated member in
   Pariwar B, read with Pariwar A's id ⇒ not removed — run **as superuser** (production's jobs pool is BYPASSRLS; under `twt_app` RLS hides B's
   events and the leg could not fail — #83 (b)); (h) a terminated OTHER member ⇒ no effect (a CONTROL, ⛔ "proven RED"). A set-form leg:
   `SELECT member_id FROM members WHERE pariwar_id = $A AND ${notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)}` over (a)–(e)
   returns exactly the not-removed ones.
2. **News dispatch skips a removed member — both arms.** `resolveAudienceMemberIds` adds
   `notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)` as ITS OWN element of the `members-all` arm's and the `state` arm's
   `.where(and(…))` — a SIBLING of 3.14a's death conjunct, which is ⛔ edited. Legs (each with a control member in the same Pariwar asserted present,
   each fixture's pre-check — `isMemberRemoved` — asserted BEFORE the resolver runs): (a) terminated ⇒ absent; (b) SUSPENDED ⇒ present; (c)
   terminated then restored ⇒ present (pre-check true, then false); (d) terminated in Pariwar B ⇒ no effect — **as superuser, BEFORE
   `enterAppScope`** (pre-check `isMemberRemoved(B, m)` true, `(A, m)` false); (e) the `state` arm excludes a terminated member whose posting district
   IS in the target state; (f) `state`-arm Pariwar binding as superuser (the 3.14a "f-d" leg's shape). Files: `news-blog/news-blog.spec.ts`
   (`members-all`) and `member-geo/news-blog-state-audience.spec.ts` (`state`).
3. **Survey dispatch skips the same members — both paths.** The SAME conjunct, its own element, on the fast path and the geo path of
   `resolveSurveyAudienceMemberIds` (so a removed member is never fetched, never lifted). `SURVEY_DISPATCH_MEMBER_STATES` and
   `isMemberInSurveyAudience` are unchanged. The "ONE AUTHORITY" header's push-exclusion list gains *"a removed member (moderation status
   `terminated` — Story 3.14b, `-584` Q3 A)"* beside the death report (a removed member cannot sign in, so the read never shows them the survey
   either — say so). Legs (a), (b), (c), (d) of AC2 for the fast path and one `state` leg + its superuser binding leg for the geo path, seeded
   BEFORE `enterAppScope` (3.14a AC2's ⚠).
4. **The renewal tick sends no reminder to a removed member — and its lifecycle carries on.** In step (3)'s offset loop, on a MATCHING offset,
   AFTER 3.14a's death guard (unchanged, first): `if (await isMemberRemoved(tx, pariwarId, memberId)) { result.removed.push(c.memberId); continue; }`
   before `remindersDue.push`. So the moderation read runs only when a reminder is due (⛔ one extra query per candidate), and a member both reported
   and removed is counted in `deathReported` ONLY (DL5 — every withheld reminder counted exactly once). NEW `RenewalTickResult.removed: string[]`
   (doc: "a reminder due today was WITHHELD: the member is removed (moderation status `terminated`, Story 3.14b) — ⛔ a suspended member; counted
   only when a reminder day matched and no death report stands; ⛔ alarmed; counted inside the candidate transaction (`3.19-CR2-W4`)"), initialised
   with the others; `deathReported`'s doc *"(row `3-14b` adds its own exclusion, ⛔ to this list)"* becomes *"(a removed member is listed in `removed`,
   Story 3.14b)"*. The read is UNLOCKED (the moderation writer takes no advisory lock — 3.13 R3-W3): a termination committed during the tick can miss
   that tick's reminder by one — recorded, ⛔ fixed (DL5). Pinned on a live DB (the 3.14a `renewal-death-report.spec.ts` harness — copy it to a NEW
   `renewal-removed.spec.ts`; fee required by injection, whole history shifted, every tick `pariwarIds: [p]`, assertions on THIS run's ids, and
   `skippedLockTimeout` / `failed` / `skippedRaced` empty for them):
   (a) a removed `active` member at P + 30 ⇒ `grace_entered` appended, no reminder, `removed` holds them; a control member at P + 30 ⇒ grace and one
   reminder; (b) a SUSPENDED member at P + 30 ⇒ the reminder is pushed, `removed` empty; (c) removed at P + 2 d ⇒ `removed` does NOT hold them;
   (d) removed AND a standing death report at P + 30 ⇒ in `deathReported`, NOT in `removed`, no reminder; (e) restored at P + 30 ⇒ reminder pushed.
5. **The jobs glue reports it, without an alarm.** `apps/jobs/src/member-renewal-lifecycle.ts` adds `removed: result.removed.length` to the
   `console.info` JSON (beside `deathReported`) AND the worker's return object; the header's "⛔ an alarm for …" sentence names it.
   `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts`: `emptyResult()` gains `removed: []` (else `tsc` fails — `tests/**` is in the
   tsconfig), the R15 all-distinct leg a non-zero `removed` and its `toEqual` the key, and the 3.14a `console.info` spy leg asserts `removed` too.
6. **"People who know me" — both sides (DL3 (A), DL7 (A)).** In `member/known-people.ts`, two NEW exported compositions (⛔ edit the two shared
   predicates — nominee links import them, DL3):
   - `knownPeopleUserSql(m)` = `knownPeopleCallerSql(m) AND notRemovedSql(sql`${m}.pariwar_id`, sql`${m}.member_id`)` + `isKnownPeopleUser(db,
     pariwarId, memberId)`; EVERY known-people use of `isKnownPeopleCaller` / `knownPeopleCallerSql` moves to it — the six domain call sites
     (~:209, ~:230, ~:429, ~:709, ~:739, ~:755), the prompts (`known-people-prompts.ts` ~:94) and the API envelope (`known-people/handlers.ts` ~:129,
     ~:242, ~:304) — so a removed member gets the feature's ONE refusal (the existing 403 / `not_available`, ⛔ a new code, ⛔ a new message);
   - `knownPersonAskableSql(m, callerMemberId)` = `knownPersonEligibleSql(...) AND notRemovedSql(...)`; `matchedContactPositions` (~:299) and the ask
     check (~:453-455) move to it — a removed person is never matched and never asked (ONE answer — absent, as for any ineligible number);
   - asks ALREADY SENT by a namer who is now removed: hidden from `listRequestsNamingMe` (~:663-666) and refused by the answer UPDATE (~:714-720) —
     a sibling `AND ${notRemovedSql(sql`member_known_people.pariwar_id`, sql`member_known_people.namer_member_id`)}` beside the existing
     `namedByClaimSql` line in each (the death shape);
   - (DL7 (A)) `namedUnavailableSql` (~:136-143) gains the removed named person: an accepted link to a person since removed reads `unavailable`
     in the namer's list and drives the home prompt's `replaceNeeded`, exactly as withdrawn / reported dead do (⛔ a new label — `unavailable` is the
     ONE word for all three, so it discloses no reason).
   Nominee links keep `isKnownPeopleCaller` (`member-links.ts` ~:63) and `knownPersonEligibleSql` (~:98) UNCHANGED. Legs on a live DB in the
   existing known-people integration specs (find them: `grep -rl knownPeopleCaller\|askKnownPerson packages/domain/tests apps/api/tests`), each with a
   suspended control and a pre-check: a removed member's ask / match / answer / list / remove / withdraw / prompts each refused (one domain leg per
   entry + one API route leg for the 403 envelope); a removed person absent from a match and refused as an ask target; a pending ask from a namer
   since removed hidden and unanswerable; an accepted link to a person since removed reads `unavailable`; a SUSPENDED member and target unchanged on
   every one; a nominee-link mark of a removed member STILL resolves (DL3 (A) pinned — the coupling cannot drift).
7. **Nominee-link answering.** `nomineeLinkAnswererSql` (`nominee/member-links.ts` ~:372-374 — nominee-only; its users are `isNomineeLinkAnswerer`
   and the list) gains the conjunct in place; its doc names Story 3.14b and `-584` Q3 A, and drops *"so a member who could be MARKED can always
   answer"* for a removed member (marking stays open under DL3 (A); the request then simply waits — DL3's recorded cost). Legs: a removed member's
   `GET /requests` and `POST /requests/:linkId/answer` refused (domain + one API route leg); suspended unchanged; restored ⇒ allowed again.
8. **Peer-mesh death asks — the send gate (AI-7-2 superseded here, by name).** `peerMeshEligibleMemberSql` gains
   `AND ${notRemovedSql(sql`${m}.pariwar_id`, sql`${m}.member_id`)}`, so selection, send, replacement and the WhatsApp reminder's recheck all skip
   a removed member. The doc at ~:507 keeps *"a member under a moderation SUSPENSION stays eligible (6.27a F3)"* and adds *"⛔ a REMOVED member
   (`terminated`) — Story 3.14b, `2026-12-12-584` item 3, which supersedes AI-7-2 for this reader BY NAME"*. `readPeerMeshRequestEligibility` maps a
   removed neighbour to **`peer_not_eligible`** (DL4 (A) — the existing replaceable fallback, so the next person of the group is asked; ⛔ migration);
   the spec that pins *"five labels cover today's predicate"* (`claim/peer-mesh-request.spec.ts` ~:469-505) gains a removed fixture asserting
   `peer_not_eligible` + replaced, and its header comment names the fallback's second meaning. `payload.ts:61-65` is amended: *"⚠ DO NOT add a
   moderation predicate to `assignable-roster.ts`, the niyamavali … ⭐ `peer-mesh-read.ts` EXCEPTED for termination only — `2026-12-12-584` item 3
   (Trustee-ratified) superseded this invariant for the death-ask reader by name (Story 3.14b); a SUSPENDED member stays eligible there."*
   Legs (live DB, the jobs posture — superuser): a removed member is absent from the workplace AND the named snapshot; a send to a member removed
   after selection records `no_target:peer_not_eligible` and is replaced; a removed member's pending WhatsApp reminder is not sent (the recheck);
   suspended / restored unchanged; the Pariwar binding as superuser. ⛔ The reply path (`peer-mesh-reply.ts` `listOpenPeerRequestsForMember`,
   `savePeerAnswer`) — DL6 (A).
9. **ONE predicate, fenced; comments that are now false corrected.**
   - (DL2 (A)) A NEW source fence in the API unit suite (where fences live — [[project_source_fence_lives_in_api_unit_suite]]),
     `apps/api/tests/unit/moderation-removed-fence.test.ts`: in `packages/*/src` and `apps/*/src`, a non-comment use of
     `MODERATION_ACTION_EVENT_TYPES.terminate` or the literal `'member.moderation.terminated'` appears only in an ALLOW-LIST written down with its
     expected count and a class per file. At `d57ef856` exactly six files hit (grepped 2026-12-14): DEFINITIONS / REGISTRY — `member/moderation/status.ts`,
     `member/moderation/events.ts`, `member/events.ts`, `packages/events/src/registry.ts`; PRE-EXISTING PREDICATE COPIES left as they are (DL2 (A)) —
     `member/identity-validation.ts` (~:733-738, the staff check queue) and `member-attribution/identity-step.ts` (~:95-99, the worker list's 3-valued
     status); plus the NEW `member/moderation/removed.ts`. Any other hit fails until classified with its reason (⛔ silently allow-listed). A check on
     the overlay's `.status === 'terminated'` (auth, intake door) is a single-member read, not a SQL copy — out of the fence. Run it at the pin and
     record the hits in the Debug Log ([[feedback_story_validate_footguns]] #82 (d) — key a fence on the VALUE).
   - `news-blog/audience.ts` header (*"deliberately moderation-blind … a suspended member still receives Pariwar news, which is the intended
     reach"*): the suspension sentence STAYS (now ratified — `-584` Q3 A); "moderation-blind" gains *"⛔ for a REMOVED member (Story 3.14b)"*; the
     `NEWS_DISPATCH_MEMBER_STATES` doc and the ~:99-102 / survey ~:279-282 *"Row `3-14b` adds a sibling conjunct"* lines become present-tense records.
   - `renewal-scheduler.ts` header step (f) and the `RenewalTickResult` docs; `known-people.ts` header (~:6-8) and the two predicates' docs (the new
     compositions named; nominee links keep the originals — DL3); `member-links.ts` answerer doc; `peer-mesh-read.ts` ~:507; `payload.ts:61-65`.
10. **Records (governance before code; nothing written ahead of its evidence; closure at landing only).**
    - **Task 0 (before code):** decision entry `-591` (author-commit; id re-derived live) committed ALONE — DL1–DL7, the build of `-584` item 3, the
      NARROWING of *"the 3.8 renewal steps"* (the `-584` item 3 build line, the `3-14b` row block) to the renewal REMINDERS by name (DL5), OUR readings
      ("The rule"), the Niyamavali result, the AI-7-2 amendment (the supersession is `-584`'s — this entry only records the comment edit), "Not
      decided here" (DL6's reply path; contribution pushes to a member terminated mid-cycle — `3.14b-D1`; the directory's second source). `epics.md`
      gains a Story 3.14b block after 3.14a. `deferred-work.md`: a dated line on `3.14-N5` *"owner: Story 3.14b (`-591`), in progress — stays
      OPEN; Closed by only at landing"* (⛔ "built"); NEW `3.14b-D1` (below). Roster: a correcting dated line on Row 66 — the 3.14a landing line says
      *"Row 66 stays OPEN on legs (a), (b), (c), (e), (f)"* but (a) and (b) are MET (the `-584` line and the 3.14 LANDED line) ⇒ *"OPEN on (c), (e)"*,
      with (f) re-read live (the 3.14 landing line read it ✅ for that code) — ⛔ an edit of the 3.14a line ([[feedback_supersede_never_reinterpret]]).
    - **Landing only:** "**Closed by** Story 3.14b" on `3.14-N5` (naming what stays OPEN: `3.14b-D1`, DL6's reply path); the "Story 3.14 LANDED …
      NOT closed" list; roster Row 66 — leg (c) read as **MET as narrowed by `-591`** (the renewal half: reminders only — never plain MET) — and a
      Row 67 dated line (its "owned by other rows" names *"the per-member guards of rows `3-14a` / `3-14b`"*); the `epics.md` LANDED line.

## Decisions this story PROPOSES (answered at Task 0 — the dev agent asks BigDev; never assumes)

Template §0 gate applied to each: the Panel ruled WHO is reached (`-584` Q3 A); every DL below is HOW it is built, or a reading that stays inside
the ruled words — the author's. DL3 (B) and DL5 (B) would reach beyond the ruled words (a nominee path; the renewal transitions) — each says so.

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | Where "removed" is read from, and its home | **(A)** a NEW leaf `member/moderation/removed.ts` — `notRemovedSql` over the latest `MODERATION_EVENT_TYPES` event on `events_log` (the overlay's own source), + `isMemberRemoved` ("The rule"). (B) the latest `member_moderation_actions` row (the directory's `NOT_UNDER_SANCTION` source). (C) a materialised column / view. | (A) reads the source the overlay folds and the writer appends in the same transaction (`write.ts` ~:306-321 then ~:323-345); it is the shape an existing copy already uses (`identity-validation.ts` ~:733-738), so no new semantics. (B) is a second source — fixtures seed only one or the other (`peer-mesh-workplace-snapshot.spec.ts` ~:576-605 seeds only an action row), so a test could pass for the wrong reason; the directory's choice stays its own. (C) needs a projector and a migration for one predicate. Cost of (A): a per-member backward scan of the member's stream (`events_log_pariwar_stream_idx` (pariwar_id, stream_id, event_version)) — Task 5.2 measures it; an index only with evidence. |
| DL2 | The two pre-existing hand copies of "terminated" (`identity-validation.ts` — the staff identity-check queue; `member-attribution/identity-step.ts` — a 3-valued status for the field worker's list) | **(A)** leave them as they are; a NEW source fence allow-lists them by name with their count, so a seventh copy fails CI (AC9). (B) migrate `identity-validation.ts` to `notRemovedSql` too (`identity-step.ts` needs all three statuses, so it cannot) + the fence. (C) neither — no fence. | The row's *"ONE "removed" predicate"* is about the six readers; migrating a staff queue widens this story's blast radius for no member-visible change. (A) stops the drift that made the death predicate need its N1 fence. (B) is a small extra refactor with its own regression legs. (C) leaves the next copy unseen. |
| DL3 | "People who know me" shares `isKnownPeopleCaller` (`member-links.ts` ~:63, the declarer's resolve charge) and `knownPersonEligibleSql` (~:98, who a declarer may MARK as a nominee) with nominee links | **(A)** new known-people-only compositions (`knownPeopleUserSql` / `isKnownPeopleUser`, `knownPersonAskableSql`); nominee links keep the originals — a declarer can still mark a removed member, whose request then waits unanswered (AC7). (B) edit the two shared predicates in place — nominee marking also excludes a removed member. | The ruling names nominee-link ANSWERING only. (B) changes who a member may link as their NOMINEE — a nominee path, which re-opens AI-10-1 (Task 0.2b) and may be the Panel's (§0: a ruled audience narrowed). (A) keeps the ruling's exact reach; its cost — a mark to a removed person that is never confirmed — is visible to the declarer as an unanswered link (and a removed person cannot sign in to answer anyway). |
| DL4 | What a peer-mesh ping records when the neighbour is removed | **(A)** the existing replaceable fallback `peer_not_eligible` (no migration; the label-coverage spec gains the case). (B) a NEW label `peer_removed` — `PEER_MESH_REQUEST_REPLACEABLE_REASONS`, `PEER_MESH_REQUEST_DETAIL_PATTERN` and a migration `0238` re-adding 0166's CHECKs and replacement guard (the 0180 shape). | The District Admin sees the code verbatim (`claim_peer_mesh_pings.ts` ~:63). (B) tells an admin working an UNRELATED death claim that a neighbour was removed by the Trust — a disclosure no ruling asked for ([[feedback_withholding_must_be_uniform]]: one word for every "cannot be asked" that is not about this death). (A) costs nothing but a spec edit; the fallback already means "not eligible for a reason not listed". (B) is the 0180 precedent and is more precise for an admin. |
| DL5 | What the renewal tick withholds from a removed member, and how it is counted | **(A)** the reminders only (AC4) — grace and lapse run on; a NEW `removed` list; death checked first, so a member both reported and removed is counted once, in `deathReported`; the read unlocked, only on a matching offset. (B) the reminders AND the transitions (the member is held where they are while removed). | (A) is what the Panel was SHOWN (*"is not sent news, surveys or renewal reminders"*) — a MATCH of the ruling as put. The wider *"the 3.8 renewal steps"* is the SESSION's build line inside `-584` item 3 (and the row block), ⛔ words put to the Panel; `-591` names both BY NAME as built to the option text (#83 (f)) and ⛔ edits `-584`. ⚠ If BigDev reads that build line as ratified text, narrowing it is the Panel's (template §0; #81 (a)) — then route a one-line non-blocking confirm in the next note (`-508`'s shape) and build (A) meanwhile (nothing is reachable before Row 66). Holding the transitions (B) keeps a removed member `active` — moot for cover (moderation already makes `is_valid` false) but it changes lifecycle facts the restore path and exports read, and nothing asks for it. An unlocked read can miss one reminder against a termination committed mid-tick — a removed member gets one last reminder at worst; recorded, ⛔ fixed (the moderation writer would need the intake key — out of scope). |
| DL6 | An ask sent BEFORE the removal: the peer mesh's reply path (`listOpenPeerRequestsForMember`, `savePeerAnswer` — member session, and the helpline route staff use) | **(A)** unchanged — an answer to an earlier ask is still accepted (OUR reading: "is not asked" covers new asks; new asks and reminders already stop via the send gate). (B) refuse a reply from a now-removed member. | A removed person cannot sign in, so (A) bites only on the HELPLINE route (staff record a call) or a pre-removal token. The answer is a signal staff weigh, not a gate. (B) narrows further than the ruling — the author may, but it loses a reply the family may want (the ruling's own noted tension, option B of Q3). The known-people asks already sent are NOT in this DL: AC6 hides and refuses them (the death shape), since the removed person can no longer "use" the feature. |
| DL7 | An ACCEPTED "people who know me" link to a person since removed | **(A)** reads `unavailable` and prompts a replacement (AC6, `namedUnavailableSql`) — as withdrawn / reported dead do. (B) unchanged; a NEW deferred item. | Under the ruling the removed person can no longer be asked on the member's behalf (the peer mesh skips them), so the link is dead weight the member cannot see. `unavailable` is the ONE word for all three causes, so no reason leaks. (B) leaves a member counting a link that will never be used. |

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each — ⛔ none left pointing at "3-14b lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-14) | Disposition (PROPOSED) |
|---|---|---|
| `3.14-N5` (~16510) | Readers of `active` with no moderation check: the six; RULED Q3 A; owner row `3-14b`; OPEN | Task 0.5: dated line *"owner: Story 3.14b (`-591`), in progress — stays OPEN"*. Landing: **Closed by** Story 3.14b (the renewal half as narrowed by `-591`), naming what stays OPEN |
| "Story 3.14 LANDED … NOT closed" list (~16545) and the 3.14a closure lines (~16509, ~16624) | name `3.14-N5` / row `3-14b` | Dated line AT landing |
| Contribution pushes to a member TERMINATED MID-CYCLE (NEW `3.14b-D1`) | `is_assignable` is false for `terminated` at the NEXT freeze, but a pool frozen before the termination keeps them; the cycle-open and day 5 / 10 / 13 / 14 reminders go to every assigned member (3.14a "Senders this story does NOT change"). `-584` Q3's option text listed the six reaches, ⛔ contribution | NEW item, owner BigDev; likely a Panel question (who is asked to contribute — AI-7-2 stands for the roster); trigger *"before the lock-in expiry cron is deployed (Row 66)"* — a termination of an `active` member in a frozen pool is reachable from then; ⛔ code here |
| roster Row 66 leg (c) (`docs/launch-gate-inventory/inventory-roster.md`) | *"the Panel's answer to Q3 … and any row it needs landed"*; ruled; OPEN until row `3-14b` lands | Task 0.5: the correcting dated line (AC10). Landing: (c) **MET as narrowed by `-591`** |
| roster Row 67 | "owned by other rows" names the per-member guards of rows `3-14a` / `3-14b` | Landing: a dated line (the removed-member reminder guard landed); ⛔ a leg |
| `sprint-status.yaml` row `3-14b` block | the six readers; coordination with 3-14a | Task 0.5: a dated line naming `-591` and the narrowed renewal half |
| `packages/validity-service/src/payload.ts:61-65` (AI-7-2) | forbids a moderation predicate in `peer-mesh-read.ts` | AC8: amended by name (code comment, in the code commit) |
| The directory's second moderation source (`member_moderation_actions`) | `NOT_UNDER_SANCTION` reads the latest action row | ⛔ item — recorded in the decision entry's "Not decided here" (DL1) |

### Coordination with 3.14a (landed — same files)
3.14a's death conjunct is an element of each `and(…)`; add the removed conjunct as a SIBLING element, ⛔ edit it. `deathReported` keeps meaning ONLY a
standing death report. In the renewal step (3) loop, 3.14a's guard stays FIRST and unchanged.

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry is committed FIRST, alone, on this branch, before any code. Per
> [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [ ] **Task 0 — Preflight and records (BEFORE any code)** (AC: 10)
  - [ ] 0.1 Work ONLY in this worktree, by absolute path ([[feedback_worktree_session_never_cd_to_main_checkout]]); `git branch --show-current` before EVERY
        commit ([[feedback_concurrent_review_agents_mutate_tree]]). `git fetch origin`; rebase onto `origin/main` if it moved. Re-derive LIVE on every ref
        and worktree (`git worktree list` immediately before each commit): the next decision id (`-591` at `d57ef856`; peer `story/14-5-…` at `-581`), the
        ledger letter (`2026-12-14a` is this story's creation line ⇒ next `2026-12-14b`, unless it moved), the next migration (high-water `0237` — none
        expected under DL4 (A)).
  - [ ] 0.2 Put DL1–DL7 to BigDev (recommended first, `AskUserQuestion` rounds of ≤ 4). Record the answers in the decision entry.
  - [ ] 0.2b If any answer differs from the recommended option, amend "The rule", every AC, every Task, the triggers table and the Policy-meaning note
        that carry the old answer BEFORE any code, and grep the file for the old wording ([[feedback_re_rank_options_after_validate_findings]]). DL3 (B):
        re-run the AI-10-1 note for nominee marking and apply the template §0 gate (a ruled audience narrowed is the Panel's). DL4 (B): add the
        migration task (0180 shape) and its policy spec. DL5 (B): the narrowing changes — re-word AC4 and the decision entry.
  - [ ] 0.3 Re-read the Niyamavali (§8.4, §8.4a, §8.7, §8.8, R10(B), and a search for news / survey / notice / reminder / निष्कासन / termination) and record
        the result in the decision entry (at creation: §8.4 consistent; nothing on messages to a removed person).
  - [ ] 0.4 Decision entry `2026-12-14-591` (author-commit) — DL1–DL7, the narrowing of the `-584` item 3 build line's and the row block's *"the 3.8
        renewal steps"* to the reminders BY NAME (⛔ the ratified option text, which already says "renewal reminders"), OUR readings ("The rule"), the
        Policy-meaning sentence quoted from `-584`, the Niyamavali result, "Not decided here" — written FIRST, committed ALONE (`governance(3.14b): …`).
        Anchor the insert on `^### Decision ` with `re.M` (the preamble quotes the heading); try the write first, ask once if refused
        ([[project_decision_log_writes_user_inserted]]).
  - [ ] 0.5 Dispose every row of "Everything this landing triggers" that says "Task 0.5": the `3.14-N5` in-progress line, NEW `3.14b-D1` (owner + trigger),
        the Row 66 correcting dated line, the `3-14b` row-block dated line. ⛔ "built" or "Closed by" before landing ([[feedback_record_unattested_no_backfill]]).
  - [ ] 0.6 Add the **Story 3.14b** block to `epics.md` after Story 3.14a (this story's ACs, summarised; the renewal half narrowed to reminders by `-591`).
  - [ ] 0.7 Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; read first, guard on size, verify `yaml.safe_load`
        and the row count); row `ready-for-dev → in-progress`. `records(3.14b): …` committed alone.

- [ ] **Task 1 — The ONE predicate** (AC: 1, 9)
  - [ ] 1.1 `packages/domain/src/member/moderation/removed.ts` (NEW): `notRemovedSql`, `isMemberRemoved` — the constants from `./status.js`, inner alias
        `rm_e`, a header naming `-584` Q3 A, the event-type filter rule, the fold-equivalence argument and the leaf import rule. Re-export from
        `member/moderation/index.ts`.
  - [ ] 1.2 `packages/domain/tests/integration/member/moderation-removed.spec.ts` (NEW): AC1 (a)–(h) + the set-form leg; (g) as superuser. Seed moderation
        through the real writer if its harness is cheap (`member/moderation/write.ts` — find its spec), else legal raw `events_log` inserts copied from
        `lock-in-expiry.spec.ts` ~:332-345 (suspend THEN terminate; `event_version` contiguous per stream). For (f) append a raw
        `member.moderation.appeal-filed` row (its registry entry: `member/events.ts` ~:414).

- [ ] **Task 2 — News and survey dispatch** (AC: 2, 3, 9)
  - [ ] 2.1 `news-blog/audience.ts`: import `notRemovedSql` from `../member/moderation/removed.js`; the sibling conjunct in both arms (inline the call —
        ⛔ a local wrapper: 3.14a R1-P1); header + doc lines (AC9).
  - [ ] 2.2 `surveys/read.ts`: the same on both paths; the "ONE AUTHORITY" list (AC3).
  - [ ] 2.3 Legs (AC2, AC3) beside 3.14a's in `news-blog.spec.ts`, `news-blog-state-audience.spec.ts`, `surveys.spec.ts` — seed BEFORE `enterAppScope`;
        the (d) / binding legs as superuser.

- [ ] **Task 3 — Renewal reminders** (AC: 4, 5, 9)
  - [ ] 3.1 `renewal-scheduler.ts`: the guard in step (3) after 3.14a's; `removed: string[]` on `RenewalTickResult` + initialiser; docs. ⛔ Change the scan,
        the pre-classification, the read order, the intake key, `RENEWAL_REMINDER_OFFSETS`, the `FeeRequiredReader` contract or 3.14a's guard.
  - [ ] 3.2 `member-renewal-lifecycle.ts`: `removed` on the info line and the return object; header. Wrapper test: fixture, R15 leg, `toEqual`, spy leg.
  - [ ] 3.3 `packages/domain/tests/integration/member/renewal-removed.spec.ts` (NEW) — AC4 (a)–(e) on the 3.14a harness (`renewal-death-report.spec.ts`;
        mind `3.14a-CR2-W1`: read the clock once, subtract 365 days from the same `now`, if you copy its helper).

- [ ] **Task 4 — People who know me and nominee links** (AC: 6, 7, 9)
  - [ ] 4.1 `known-people.ts`: `knownPeopleUserSql` / `isKnownPeopleUser`, `knownPersonAskableSql`; move every KNOWN-PEOPLE call site (domain ×6, prompts,
        API envelope ×3 — grep `isKnownPeopleCaller\|knownPeopleCallerSql\|knownPersonEligibleSql` in `packages/domain/src apps/api/src` and list every hit
        in the Debug Log with "moved" or "kept — nominee links (DL3)"); the two namer-side conjuncts (~:666, ~:719); `namedUnavailableSql` (DL7); docs.
  - [ ] 4.2 `nominee/member-links.ts`: `nomineeLinkAnswererSql` + doc (AC7). ⛔ `chargeNomineeLinkResolve` / `resolveNomineeLinkTargets`.
  - [ ] 4.3 Legs (AC6, AC7) — domain + one API route leg per feature for the refusal envelope; suspended controls; the DL3 (A) coupling leg.

- [ ] **Task 5 — Peer mesh** (AC: 8, 9)
  - [ ] 5.1 `peer-mesh-read.ts`: the conjunct + doc; `peer-mesh-request.ts`: the fallback's second meaning in the `readPeerMeshRequestEligibility` doc
        (no code change under DL4 (A) — the fallback already returns `peer_not_eligible`); `payload.ts:61-65` amended (AC8).
  - [ ] 5.2 Legs (AC8): both snapshots, the send-time `no_target:peer_not_eligible` + replacement, the WA reminder recheck, the label-coverage spec's new case,
        suspended / restored controls, the binding as superuser.

- [ ] **Task 6 — The fence, proofs and gates** (AC: 1–9)
  - [ ] 6.1 `apps/api/tests/unit/moderation-removed-fence.test.ts` (DL2 (A)) — run at the pin; hits and counts in the Debug Log.
  - [ ] 6.2 Every new leg run against a mutant of the code it protects; say "proven RED" only for legs actually mutated
        ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). Mutants: the conjunct removed from ONE site at a time (news ×2, survey ×2, renewal,
        known-people user, known-people askable, namer-side ×2, `namedUnavailableSql`, nominee answerer, peer mesh); the predicate's Pariwar binding broken
        (`` sql`rm_e.pariwar_id` `` — a tautology) — RED only on the superuser legs; the type filter widened to `LIKE 'member.moderation.%'` (RED on AC1
        (f)); the predicate reading `suspended` too (RED on every suspended control); the renewal guard moved BEFORE the death guard (RED on AC4 (d)).
        ⛔ "pass the Column object" as a mutant — equivalent in a `.where()` (#83 (c)). `vitest -t` is a regex — a name with `(a)` matches nothing
        ([[project_vitest_t_filter_regex_false_green]]).
  - [ ] 6.3 `EXPLAIN (ANALYZE, BUFFERS)` of the news `members-all` query with BOTH conjuncts at ≥ 10k `active` members in one Pariwar, each with a realistic
        stream (≥ 15 events; ≥ 100 moderated, some restored), as the superuser inside `SET LOCAL app.pariwar_id` (the worker's posture), on `postgres:16.16`;
        and the known-people match under `twt_app` (the API's posture). Record both in the Debug Log. A partial index on `events_log` (moderation types)
        only with evidence — a migration then needs its own Task and BigDev's yes.
  - [ ] 6.4 The N1 fence (`erasure-and-death-report-fence.test.ts`) passes UNEDITED; the domain UNIT suite passes (the barrel import cycle); `typecheck` in
        domain, jobs, api; lint per package cwd ([[project_eslint_config_per_package_cwd]]).
  - [ ] 6.5 `ci:local` on a fresh dedicated container (`postgres:16.16-alpine`; known machine-load reds: [[index_ci_and_db_tests]]); the friction-budget gate
        may need a "Story 3.14b disposition" block ([[project_friction_budget_baseline_ratchet]]). GitHub `ci.yml` on the PR tip is the judge;
        `code-escrow-mirror` is red on every push ([[project_code_escrow_mirror_red_on_every_push]]).

- [ ] **Task 7 — Landing and records** (after code review, 3.14 / 3.14a practice)
  - [ ] 7.1 First push with an explicit refspec (`git push -u origin story/<key>:refs/heads/story/<key>` — no upstream; [[project_story_branch_upstream_is_main]]);
        PR; land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]).
  - [ ] 7.2 Records AT landing only (AC10 "Landing only").

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | Today | This story | Preserve |
|---|---|---|---|
| `packages/domain/src/member/moderation/removed.ts` (NEW) + `moderation/index.ts` (UPDATE) | — | the ONE predicate | leaf imports |
| `packages/domain/src/news-blog/audience.ts` (UPDATE) | state + death conjunct | + the removed sibling, both arms; docs | 3.14a's conjunct and comments, literal qualifiers, fail-closed, no `.limit()`, the suspension sentence |
| `packages/domain/src/surveys/read.ts` (UPDATE) | the same | + the sibling, both paths; "ONE AUTHORITY" list | `isMemberInSurveyAudience`, the in-memory lift, the re-declared state list |
| `packages/domain/src/member/renewal-scheduler.ts` (UPDATE) | death guard in step (3) | + removed guard after it; `removed` | everything 3.14a's file table listed |
| `apps/jobs/src/member-renewal-lifecycle.ts` + wrapper test (UPDATE) | `deathReported` reported | + `removed` | alarm kinds, no-op sink |
| `packages/domain/src/member/known-people.ts`, `known-people-prompts.ts`, `apps/api/src/modules/known-people/handlers.ts` (UPDATE) | one user gate, one target predicate | the compositions; namer-side conjuncts; `unavailable` | `idempotent()` order (caller check → claim → stored result — #76 (a)), the ONE 403, rate-limit charges, the erasure path |
| `packages/domain/src/nominee/member-links.ts` (UPDATE) | answerer gate | + the conjunct | marking / resolve (DL3) |
| `packages/domain/src/claim/peer-mesh-read.ts`, `peer-mesh-request.ts` (doc), `packages/validity-service/src/payload.ts` (comment) (UPDATE) | AI-7-2 forbids moderation here | the conjunct; AI-7-2 amended by name | the five labels, the nominee match, `standingReportNamesSql` |
| Specs (UPDATE) + `moderation-removed.spec.ts`, `renewal-removed.spec.ts`, `moderation-removed-fence.test.ts` (NEW) | — | the legs | existing legs |

### ⛔ Do not touch (each is fenced or ruled; a reviewer treats a change here as a finding)
- `assignable-roster.ts`, `deriveIsValid` / `deriveIsAssignable` / `VALID_STATES`, the niyamavali `member_state_in` operator, the five `TERMINAL_STATES`
  Sets — AI-7-2 STANDS for them (`-584` item 3).
- Any SUSPENSION check anywhere (`-584` Q3 A: a suspended member is unchanged).
- `member/directory-read.ts` `NOT_UNDER_SANCTION` and its action-row source; `member/overlay.ts` (account-frozen).
- `claim/death-report.ts`, 3.14a's conjuncts and guard, `deathReported`'s meaning; the N1 fence's allow-list.
- `apps/jobs/src/scheduler/moderation-notify.ts` — the member's OWN termination notice must still be sent; the new predicate never reaches it.
- `packages/channels/src/dispatch.ts` and the `suppression:` deps (C2-D4 / Row 40 — 3.14a DL4's reasoning holds); the contribution loop (`3.14b-D1`).
- The peer-mesh reply path (DL6 (A)); the 6.38 / withdrawal / erasure paths; the lock-in expiry tick (DL4 A of 3.14 — a removed member's lock-in still ends).
- `members.state`, the reducer, the event registry, payload schemas.

### Facts already established (do not re-investigate)
- Moderation: `events_log` fold, no column (`member_moderation_actions.ts:3-12`); legal arms `status.ts` ~:50-66; the writer appends the event via
  `projectMemberState` then inserts the action row, one transaction, NO advisory lock (`write.ts` ~:306-345; 3.13 R3-W3); `members.state` unchanged
  (`from_state = to_state`, `write.ts` ~:300-313).
- Existing single-member reader: `getCurrentMemberModerationOverlay(db, memberId)` (`overlay.ts` ~:150) — used by `claim/intake-door.ts` (its
  `removed` refusal) and `member/identity-validation.ts` ~:120.
- The jobs pool is the BYPASSRLS service login in production (`apps/jobs/src/boot.ts:12`); `withPariwarScope` sets only `app.pariwar_id`. Readers 1, 2, 6
  run there — the predicate's `e.pariwar_id = <caller's pariwar column>` is the ONLY tenant guard there. `events_log` is already read by both pools.
- Peer-mesh label lockstep: `PEER_MESH_REQUEST_REPLACEABLE_REASONS` (`schema/claim_peer_mesh_pings.ts` ~:68-76) and `PEER_MESH_REQUEST_DETAIL_PATTERN`
  (~:97-98) already include `peer_not_eligible`; `readPeerMeshRequestEligibility` returns it when no listed reason matched (~:211).
- `getPeerMeshCandidateSnapshot` (`peer-mesh-read.ts` ~:93-125) has no production caller — ⛔ edit it.
- Reply path exists: `recordPeerMeshResponse` (`peer-mesh-persist.ts` ~:270) ← `savePeerAnswer` (`peer-mesh-reply.ts` ~:426, ~:542) ←
  `apps/api/src/modules/claims/claims.peer-request.handlers.ts` (member + helpline routes).
- Delivery: news / surveys fan out through `fanOutAlert` with env-gated real providers (`boot.ts` ~:803-812, ~:1008, ~:1017); renewal reminders go to a
  no-op sink; peer asks are SMS.
- `project-context.md` does not exist; persistent facts are `_bmad/custom/bmad-create-story.toml`; the review checklist is
  `_bmad/custom/load-bearing-invariant-checklist.md` (families 3 tenant boundary, 9 deliberate-vs-oversight, 10 closure honesty, 11 AI-10-1 apply).

### Existing patterns to reuse (do not reinvent)
- `member/identity-validation.ts` ~:733-738 — the latest-moderation-event SQL (the predicate's shape).
- 3.14a's legs: `news-blog.spec.ts` ~:296-330 (BYPASSRLS leg (d)), `news-blog-state-audience.spec.ts` ~:248-253, `surveys.spec.ts` ~:681-701,
  `renewal-death-report.spec.ts` (whole file), `member-renewal-lifecycle-wrapper.test.ts` ~:130, ~:153.
- Termination fixtures: `lock-in-expiry.spec.ts` ~:332-345 (raw, suspend then terminate), `claim/intake-door.spec.ts` ~:62-77 (`MODERATION` map +
  `seedMemberAt`, restore leg ~:131-132), `apps/api/tests/integration/_death-report-fixture.ts` ~:320 (`terminate(t, pariwarId, memberId)` — API side).
  There is no shared domain helper — a local helper per spec is fine; ⛔ export one from `src`.
- Shared helpers: `packages/domain/tests/integration/_helpers.ts` `seedMember` ~:393, `seedClaim` ~:432, `enterAppScope` ~:654.
- Fences: `apps/api/tests/unit/erasure-and-death-report-fence.test.ts` (the N1 shape), `known-people-number-fence.test.ts`.

### Traps recorded by earlier stories
- A lone `member.moderation.terminated` is an ILLEGAL transition — the overlay folds it as identity, so a "removed" fixture built that way is inert
  for the overlay but NOT for a latest-event SQL: always suspend first, and assert the pre-check with BOTH readers (AC1).
- A tenant leg under `enterAppScope` passes with the binding removed — run it as superuser (#83 (b)); EXPLAIN on the worker's posture.
- A refusal placed on a shared gate reaches every path that shares it (#79) — that is DL3; list every call site you move.
- An idempotent route's step order: caller check → claim → stored result (#76 (a)); a removed member replaying an earlier key must get the refusal —
  add that leg to the known-people API route leg.
- Live specs run in parallel forks: scope ticks (`pariwarIds`), assert on THIS run's ids; never assert on the Day-0 marker (`3.19-CR3-W3`).
- Markdown `**…**` inside a JSDoc can close it ([[project_markdown_emphasis_closes_jsdoc]]); Prettier not enforced — hand-format.

### Project Structure Notes
- One new domain module (`member/moderation/removed.ts`), three new spec files, one new fence; no route, contract, copy key, flag or migration
  (DL4 (A)). If 6.3's EXPLAIN demands an index, that is a migration `0238` — ask first.

### Previous-story intelligence (3.14a, landed 2026-12-13, PR #394)
- 3.14a left the exact hooks for this story (the sibling-conjunct notes, the `deathReported` doc, the survey header's extendable list). Its round 1
  flagged local wrappers around the shared fragment (R1-P1) — inline the call. Its round 2 asked for a control member on every (d) leg (R2-P2).
- Its Debug Log shows the working proof shape: red-first per leg, a numbered mutant table, EXPLAIN as superuser, `ci:local` on a fresh container.
- Commit titles: `records(3.14b): …`, `governance(3.14b): …`, `feat(3.14b): …` / `fix(3.14b): …` — governance and records each committed alone.

### References
- `.decision-log.md` `2026-12-12-584` (item 3 — Q3 A, the "removed" definition, the AI-7-2 supersession, the build line; Policy meaning), `-582`
  (DL4 A), `-587` item 9 (order), `-589` (items 4, the narrowing precedent), `-590`; `-263` FQ9 / FQ10 (peer mesh a signal).
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md` (Q3, ~:142-166; E2 ~:252-255).
- `_bmad-output/implementation-artifacts/3-14a-reported-dead-member-skipped-by-news-surveys-renewal.md` ("Coordination with row 3-14b", AC1–AC4, Debug Log).
- `_bmad-output/implementation-artifacts/deferred-work.md` `3.14-N5`; `docs/launch-gate-inventory/inventory-roster.md` Rows 66, 67.
- Niyamavali §8.4, §8.4a, §8.7, §8.8, R10(B).

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-14 — Ultimate context engine analysis completed - comprehensive developer guide created (`bmad-create-story 3.14b`, v1.0). Ready AT TASK 0:
  DL1–DL7 are BigDev's to answer; no code until the decision entry is committed.

### File List

- `_bmad-output/implementation-artifacts/3-14b-removed-member-receives-no-messages-or-asks.md` (NEW — this story)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — ledger `2026-12-14a`; row `3-14b` backlog → ready-for-dev; a dated line in the 3-14b block

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-14 | v1.0 | Created (`bmad-create-story 3.14b`) on `story/3-14b-…` (own worktree, off `origin/main` `d57ef856`). Scope from `-584` item 3 (Q3 A), the 3.14 note's Q3, `-587` item 9, the row block, `3.14-N5`, Row 66 (c). Traced the six readers, the moderation fold, the sign-in refusal and AI-7-2. DL1–DL7 PROPOSED. A record error found: the 3.14a landing line on Row 66 lists (a) and (b) as open — a correcting dated line at Task 0.5. |
