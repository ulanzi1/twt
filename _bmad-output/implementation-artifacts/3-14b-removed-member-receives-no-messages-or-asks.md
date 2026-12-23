---
baseline_commit: d57ef856
---

# Story 3.14b: A Removed Member Receives No Messages or Asks `[GUARD]`

Status: done

<!-- Created by `bmad-create-story 3.14b` on 2026-12-14, on `story/3-14b-removed-member-receives-no-messages-or-asks` (own worktree
     `.claude/worktrees/3-14b-removed-member-no-messages`, from `origin/main` `d57ef856`, fetched; created with `--no-track` — the branch has
     NO upstream, so a bare `git push` fails instead of reaching `main`).
     ⚠ `epics.md` has NO Story 3.14b section — only the Story 3.14 block's LANDED line and the end of the 3.14a block (*"⛔ A moderation
     filter (row `3-14b`)"*) name the row. The scope lives in decision `2026-12-12-584` item 3 (Trustee-ratified, Q3 A), the 3.14 note's Q3,
     `-587` item 9 (order: after 3.19 — MET: row `3-19` is done, landed 2026-12-13, PR #393; its rewritten tick is on `main`), `-589` (3.14a's coordination),
     the `sprint-status.yaml` comment block above row `3-14b-…` (cite by row block, never by line number), `deferred-work.md` `3.14-N5` and
     roster Row 66 leg (c). Task 0.6 adds the missing `epics.md` block (3.14a's Task 0.6 precedent) — DONE 2026-12-19, `epics.md` ~:2185.
     Code facts below were traced at `d57ef856` and RE-TRACED on `origin/main` `23466be5` (2026-12-20): ~95 cites still hold; the moved and
     changed ones are corrected in place. -->

<!-- ⭐ STATUS AT A GLANCE (for the dev agent): Task 0 is COMPLETE. DL1–DL10 are ANSWERED (all A, `-613`); the three Panel confirms
     (DL5, DL7, DL8) are RULED — `2026-12-19-618`, Q1 A / Q2 A / Q3 A, every answer what this story builds. ⛔ re-ask, re-route or
     re-record any of it. Next: Task 1. Wording below that still reads "PROPOSED", "confirm" or "routed, unanswered" describes what
     Task 0 did; the ruling is `-618`. -->

## Story

As a member of the Trust,
I want a person the Trust has removed to stop receiving the Trust's news, surveys and renewal reminders, and to stop being asked —
or able to ask — through "people who know me", nominee links and a family's death asks,
so that the Trust's messages and asks go to its members only, as the Trustees ruled (`-584` Q3 A) — and so that the lock-in expiry step
(Story 3.14), which makes a removed member `active` like anyone else, can go live (roster Row 66 leg (c)).

⚠ Scope, said plainly: a SUSPENDED member is unchanged everywhere (the ruling's second half). This story stops SIX readers for a removed
member; it does not change who is covered, who is on the donor roster, or anything a claim decides.

## Why this exists (the observed gap — read it before anything else)

The Trustees ruled (`2026-12-12-584` item 3, DR + KB, *"Q3 A"*), A as put: *"**A removed member gets none of them; a suspended member keeps all of
them.**"* — *"A removed member is not sent news, surveys or renewal reminders, cannot use "people who know me" or answer nominee-link requests,
and is not asked by a family whether they knew a member who died. A suspended member — still a member, waiting for a decision — is unchanged."*
⚠ Cost as put, accepted: *"New work before this goes live. A removed member who knew a deceased member can no longer be asked about them."* The
entry's own session bullets (recorded readings and a build note inside the ratified entry — ⛔ shown to the Panel; the question as put said *"a
member suspended or removed during their lock-in"*) add: *"\"Removed\" = a member whose moderation status is `terminated` (a restoration ends it). It
applies to ANY such member, ⛔ only one whose lock-in ended."* — and the build note: *"ONE "removed" predicate, read by news dispatch, survey
dispatch, the 3.8 renewal steps, "people who know me" (both sides), nominee-link answering and the peer-mesh send gate."*

Moderation never touches `members.state` (Story 10.10 Decision 1 — a second, orthogonal machine folded from the member's own `events_log` stream;
`member/moderation/overlay.ts:1-30`; there is NO `moderation_status` column — `schema/member_moderation_actions.ts:3-12`). So every reader below,
which selects by `members.state`, reaches a removed member exactly as it reaches anyone. Today nobody is reached only because nobody is `active`
— Story 3.14 (landed 2026-12-12, PR #392) made `active` reachable once its cron is deployed (Row 66), whatever overlay stands (`-582` DL4 A).

| # | Reader | Where (at `d57ef856`) | Selects today |
|---|---|---|---|
| 1 | News dispatch | `packages/domain/src/news-blog/audience.ts` `resolveAudienceMemberIds` — `members-all` arm (~:117-124), `state` arm (~:181-198); 3.14a's death conjunct ends each `and(…)` (~:122, ~:197); doc ~:99-102 *"Row `3-14b` adds a sibling conjunct."* Called by `apps/jobs/src/scheduler/news-publish.ts` (~:193) | `active` / `active-in-grace`, no standing death report |
| 2 | Survey dispatch | `packages/domain/src/surveys/read.ts` `resolveSurveyAudienceMemberIds` — fast path (~:295-308, death conjunct ~:304), geo path (~:325-345, ~:343); "ONE AUTHORITY" header ~:247-265 (*"its own conjunct in BOTH queries below, never a rule inside the predicate"*) | the same |
| 3 | Renewal reminders (3.8, rewritten by 3.19, guarded by 3.14a) | `packages/domain/src/member/renewal-scheduler.ts` `runRenewalLifecycleTick` — step (b) `const deathReported = await lockAndReadDeathReport(…)` (~:406); step (3) offset loop (~:465-482), the 3.14a guard (~:470-473) before `remindersDue.push` (~:474); `RenewalTickResult.deathReported` (~:116-123: *"row `3-14b` adds its own exclusion, ⛔ to this list"*). Jobs glue `apps/jobs/src/member-renewal-lifecycle.ts` (the `getLogger().info` payload ~:236-255, return object ~:291-304) | every due member on `P + 30 / 60 / 75 / 89`, where the fee is required |
| 4 | "People who know me" (6.36 family; live, unflagged — `apps/api/src/server.ts` ~:378, `registerKnownPeopleModule`; nominee links ~:384) | `packages/domain/src/member/known-people.ts` — USER side `knownPeopleCallerSql` (~:124-126) via `isKnownPeopleCaller` (~:129-134), every route's ONE gate (`askKnownPerson` ~:429, `answerKnownPersonRequest` ~:709, `removeKnownPerson` ~:739, `withdrawKnownPerson` ~:755, `chargeContactMatch` ~:209, `chargeKnownPersonAsk` ~:230; the API envelope `apps/api/src/modules/known-people/handlers.ts` ~:129, ~:242, ~:304; prompts `known-people-prompts.ts` ~:94); ASKED side `knownPersonEligibleSql` (~:108-112: `matchedContactPositions` ~:299, the ask check ~:453-455); asks already sent by a now-ineligible namer hidden (`listRequestsNamingMe` ~:663-666) and refused (the answer UPDATE ~:714-720) | user: `active`, not named by any claim; asked: `active` / `active-in-grace`, not named, not the caller |
| 5 | Nominee-link answering (6.36b/e) | `packages/domain/src/nominee/member-links.ts` `nomineeLinkAnswererSql` (~:372-374) via `isNomineeLinkAnswerer` (~:377-382) — the domain answer gate (`answerNomineeLinkRequest` ~:494-511, gate ~:499) and the API envelope (`apps/api/src/modules/nominee-links/handlers.ts` ~:92, ~:152-153, ~:180); `listNomineeLinkRequests` (~:444-482) itself has NO gate. ⚠ A THIRD user of the SQL: the DPDP data export's `listed` column — `getNomineeLinksForExport` (~:609-632) ← `data-export/assemble.ts` ~:456, served off-portal to a terminated member (Story 10.21) — DL9 | `active` / `active-in-grace`, not named by any claim |
| 6 | Peer-mesh death asks (6.27c) | `packages/domain/src/claim/peer-mesh-read.ts` `peerMeshEligibleMemberSql` (~:511-527; doc ~:507 *"a member under a moderation SUSPENSION stays eligible (6.27a F3)"*) — read at SELECTION (`getPeerMeshWorkplaceSnapshot` ~:626, `getPeerMeshNamedSnapshot` ~:671), at SEND (`claim/peer-mesh-request.ts` `readPeerMeshRequestEligibility` ~:172-212, from `beginPeerMeshRequest` ~:433-448), at REPLACEMENT (`insertPeerMeshReplacementPing` ~:242) and at the WhatsApp reminder's recheck (`claim/peer-mesh-wa-reminder.ts` ~:381) | `active`, no standing report, an identity row, not the deceased / a filer / a nominee |

Readers 1, 2 and 6 run in `apps/jobs` on the BYPASSRLS service login ([[feedback_story_validate_footguns]] #83 (b)); readers 4 and 5 run in
`apps/api` under `twt_app` RLS; reader 3 runs in jobs inside a per-candidate `withPariwarScope`.

**A removed member CAN still sign in today.** Member login and token refresh refuse `terminated` with `auth.member_terminated`
(`apps/api/src/modules/auth/member/member-auth.handlers.ts` ~:163-170, ~:535-541) ONLY when the `termination_access_block` flag is enabled — it
ships `state: 'off'` and FAILS OPEN on every degraded path (`member-auth.handlers.ts` ~:123-125: *"`termination_access_block`, DEFAULT OFF. Every
degraded path yields a normal session"*; `packages/domain/src/feature-flags/registry.ts` ~:283; `termination-block-seam.ts` ~:159-162;
`member-auth.repo.ts` ~:438-440: *"As shipped today, a terminated member can still sign in"*). The Panel AUTHORISED the control for all Pariwars
(`2026-08-17-127` cl.6, Trustee-ratified; `2026-08-18-128` cl.1: *"ONE Decision authorises the WHOLE walk to `full`"*) — ⛔ executed: the ruled
walk (`-128` rungs; `-130`: production only, `super_admin`, after a staging rehearsal whose cohort is still an open item) has not been run, and the
flag is `off`. Termination
revokes the member's refresh tokens (`member-moderation/handlers.ts` ~:432), but a fresh OTP login gets a normal session; and even with the flag
on, an access JWT issued before the termination lives up to `MEMBER_ACCESS_TTL_MS` (15 min, `apps/api/src/config.ts` ~:422; *"there is no
denylist"* — `member-auth.handlers.ts` ~:105, `member-auth.repo.ts` ~:446). The Niyamavali says so in terms — §8.4a (~:216): *"authenticated access is ended by a control that is **built but not enabled**;
until it is enabled, a terminated member retains portal access."* So at `d57ef856` EVERY reader above — user sides and asked sides alike — bites on
every removed member, and a removed member who signs in can still pay and still reads the in-app surfaces this story does not change ("Surfaces this
story does NOT change", DL8). §8.4's *"ending all membership privileges and authenticated member access"* is the rule; its access half is not yet
enforced in the system.

**AI-7-2 — superseded by name for reader 6 ONLY.** `packages/validity-service/src/payload.ts:61-65`: *"⚠ DO NOT add a moderation predicate to
`assignable-roster.ts`, `peer-mesh-read.ts`, the niyamavali `member_state_in` operator, or any of the five `TERMINAL_STATES` Sets…"*. `-584` item 3:
*"SUPERSEDES BY NAME, for the death-ask reader only (`claim/peer-mesh-read.ts`) … AI-7-2 stands for the donor roster (`assignable-roster.ts` reads
`is_assignable` only), the niyamavali operator and the `TERMINAL_STATES` Sets."* The comment is amended by name in this story (AC8). No source fence
enforces AI-7-2 today (its test texts are the roster legs — `packages/validity-service/tests/integration/moderation-validity.spec.ts` ~:302-320 and
`apps/jobs/tests/assignable-roster*.test.ts`); none covers `peer-mesh-read.ts`.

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
suspend THEN terminate (`lock-in-expiry.spec.ts` ~:332-345, 3.14 R2-P2). The equivalence is per stream WITHIN ONE Pariwar: the overlay binds only
`stream_id` (`overlay.ts` ~:161-165) and relies on RLS for tenancy, which the jobs pool's superuser posture bypasses; this predicate also binds
`pariwar_id` — stricter by design.

⚠ **Recorded residual (with 3.13 R3-W3) — ⛔ fixed here:** the writer's legality read (`write.ts` ~:193-198) and its append (`projectMemberState`
re-reads the stream head, `member/project.ts` ~:83-88) are unlocked. A restore committed between a concurrent terminate's two reads lets the terminate
append after it (suspended → restored → terminated): the fold reads `none` (terminate from `none` is identity), this predicate reads removed — a
restored member would get no messages until the next legal moderation action. The existing `identity-validation.ts` copy shares it; closing it needs
a per-member lock in the writer — out of scope (DL1's cost). It is the only stream shape where the two disagree besides a hand-inserted lone
`terminated`.

**The ONE predicate (NEW — DL1 (A)), in a leaf module `packages/domain/src/member/moderation/removed.ts`:**

| Form | Use it for | Signature |
|---|---|---|
| Set form | a conjunct inside a query over `members` | `notRemovedSql(pariwarId: SQL, memberId: SQL): SQL` → `COALESCE((SELECT rm_e.event_type FROM events_log rm_e WHERE rm_e.pariwar_id = ${pariwarId} AND rm_e.stream_id = ${memberId} AND rm_e.event_type IN (…MODERATION_EVENT_TYPES) ORDER BY rm_e.event_version DESC LIMIT 1), 'none') <> MODERATION_ACTION_EVENT_TYPES.terminate` — the shape of the existing copy `member/identity-validation.ts` ~:733-738, built from the `status.ts` constants (⛔ a string literal of an event type). Callers pass their OWN column references with LITERAL qualifiers (`` sql`"members"."pariwar_id"` `` in the un-aliased dispatch arms; `` sql`${m}.pariwar_id` `` where the reader already takes an alias `m`). The inner alias is `rm_e` (⛔ `e` — avoid capturing a caller's alias). |
| Single member | the renewal tick (inside its candidate transaction); test pre-checks | `isMemberRemoved(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean>` — one `SELECT NOT (notRemovedSql(...))` over the same fragment |

The module imports `drizzle-orm` and `./status.js` at runtime (both leaves — `status.ts` has no imports) and `../../db.js` / `../../ids/index.js`
TYPE-ONLY (the `claim/death-report.ts` leaf rule), so news / surveys / claim / known-people / nominee can import it with no runtime init cycle
([[project_type_only_import_cycle_trap]]). Exported through the `member.moderation` namespace (`member/moderation/index.ts`) for outside
packages; inside `packages/domain` every reader imports it by RELATIVE path (`…/member/moderation/removed.js`), ⛔ the barrel (it re-exports
`write.js` and more — the death-report precedent). The leaf rule is pinned by the fence (AC9).

⛔ NOT `member_moderation_actions` — the latest ACTION row is a SECOND SOURCE, read today by the directory's `NOT_UNDER_SANCTION`
(`member/directory-read.ts` ~:248-257, kept by its own ruled sentence), `member/moderation/read.ts` ~:263-273 and the sign-in lookup
`apps/api/src/modules/auth/member/member-auth.repo.ts` ~:105-133 — all ⛔ touched, named in the fence's header as outside it; ⛔ NOT
`getCurrentMemberModerationOverlay` inside a set query (N+1); ⛔ NOT a suspension check anywhere.

**What is ratified, what is `-584`'s own recorded reading, and what is OUR reading** (quote these exactly; ⛔ call any of them "ratified" beyond
its words):
- **Ratified, as put (`-584` item 3, A as put):** *"A removed member is not sent news, surveys or renewal reminders, cannot use "people who know me"
  or answer nominee-link requests, and is not asked by a family whether they knew a member who died. A suspended member — still a member, waiting
  for a decision — is unchanged."*
- **`-584`'s own recorded readings (session bullets inside the ratified entry — ⛔ shown to the Panel):** *"\"Removed\" = a member whose moderation
  status is `terminated` (a restoration ends it). It applies to ANY such member, ⛔ only one whose lock-in ended."* — consistent with `-581`'s ruled
  *"a member under the Trust's termination overlay"*, and widening the question as put (*"during their lock-in"*) to option A's unqualified *"A removed
  member"*; the AI-7-2 supersession for `peer-mesh-read.ts` only; and the build note *"the 3.8 renewal steps"* (DL5).
- **The Panel's reading (`2026-12-19-618` Q3 A — first ours, `-613` item 3 (b), now RULED) — "is not sent news, surveys" means the PUSHES** (news
  and survey dispatch). As put and ratified: *"Only the pushes stop. The news feed, the survey list and the fee cards inside the app stay as they are
  until the sign-in switch is turned on."* `-618`'s gloss on the member sentence: *"under Q3 A, "get" means what the Trust sends to the phone."* The
  gap stays recorded as `3.14b-D2` (OPEN, its trigger as written). Code comments that state this reading cite `-618` Q3 A, ⛔ "our reading".
- **OUR reading — "cannot use "people who know me"" covers every act that REACHES ANOTHER PERSON** (ask, match, answer, the home prompts that
  invite them) — and *"(both sides)"* (the build note) means the removed person can also not be matched or asked, and an ask they sent before
  removal is no longer shown or answerable (the death rule's existing shape at ~:666 / ~:719). Seeing their own lists and the two EXITS —
  withdrawing an acceptance, removing a person they named — stay open to a removed member: an exit is ⛔ a use, and the app reaches the exits only
  through the lists (DL10: refusing a consent exit is §0's "legal or consent basis" class, the Panel's). Only the KNOWN-PEOPLE purpose changes:
  the shared contact-match endpoint's nominee purpose is DL3's.
- **OUR reading — "is not asked by a family" covers a NEW ask** (selection, send, replacement, the WhatsApp reminder) **AND a pending one**: an ask
  sent before the removal is hidden from the removed member's list, cannot be opened, and their reply is refused (DL6 (A)). Keeping it open would
  keep exactly the behaviour of Q3's REJECTED option B — *"As A, but a removed member can still be asked by a family whether they knew a member who
  died."* — whose cost was *"A person the Trust removed still hears of a member's death and can still answer."*
- **"renewal reminders" means the reminder pushes only — the option text AS PUT, a MATCH (DL5).** Only the session's build note says *"the 3.8
  renewal steps"*; the question, option A, the RULED block, roster Row 66 leg (c) and the `3-14b` row block all say "renewal reminders". `-613`
  records it as built to the as-put text, ⛔ editing `-584` (the `-589` precedent differs: it narrowed `-582`, an author-commit). Grace and lapse run
  as for anyone: a removed member cannot claim whatever their renewal state (the claim intake door refuses `removed` — `claim/intake-door.ts`;
  `is_valid` is false too, but it is display coverage — `payload.ts` ~:57: *"Claim eligibility runs the HUMAN R5/R8 ladder and never reads
  `is_valid`"*). ⚠ Cost (DL5): a member graced and lapsed while removed is still lapsed if later restored — not covered until they pay (`-588`
  Q3 A), and the withheld reminder was their warning.

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **adds a predicate to who receives the Trust's messages and who may ask or be asked** (six readers). It does **NOT** gate a benefit
directly — traced at `d57ef856`: a removed member cannot claim (the intake door's `removed` refusal) and is off the donor roster (`is_assignable`
false for `terminated`, `payload.ts` ~:55; `assignable-roster.ts` reads it alone); a claim's approval does not wait on the peer mesh (a SIGNAL,
⛔ a gate — `-263` FQ10; approval needs a COMPLETE inspection, `-263` FQ9 A, built by 6.26a); and a "people who know me" link decides nothing a
member is paid. Three edges reach a benefit or another member, each named in its DL:
- **DL5 (A):** a member graced and lapsed while removed, and later RESTORED (§8.4 ~:190), is lapsed and not covered until they pay (`-588` Q3 A) —
  and the reminder they did not get was the warning that protects eligibility (`-589`'s Policy meaning). ⛔ shown to the Panel (`-584`'s cost
  names only the death ask) ⇒ put to the Panel and ACCEPTED: `-618` Q1 A (*"A member who is removed, lapses while removed, and is
  then restored is not covered until they pay"*).
- **DL7 (A):** a member who named a since-removed person sees `unavailable` and a replace prompt; a replacement they make can surface as a staff
  signal on a later claim (`getPeerMeshNamedChangeBeforeFiling`, `-331` SC1 A — a signal, ⛔ a gate, `-263` FQ10). RULED: `-618` Q2 A (*"No longer
  available"* and an invitation to name someone else).
- **The ratified cost to ANOTHER member's family:** *"A removed member who knew a deceased member can no longer be asked about them"* (`-584` item 3).

**The one sentence, in the member's terms — quoted from `-584`'s Policy meaning (the session's AI-10-1 sentence inside a ratified entry — ⛔ shown
to the Panel; consistent with option A as put) (⛔ re-worded):**
> *"If the Trust removes you, you no longer get the Trust's news, surveys, renewal reminders or requests from other members."*

Plus, for a suspended member (`-584` item 3, A as put): *"A suspended member — still a member, waiting for a decision — is unchanged."* Under DL8
(A) the sentence is true of what the Trust SENDS; a removed member who signs in still reads the in-app feed and cards until `3.14b-D2` or the
`termination_access_block` flip. Re-read against the answers at Task 0.2b (all A) and the Panel's ruling (`-618`, Q1 A / Q2 A / Q3 A — *"⛔ new
  predicate. The member sentence stays `-584`'s … under Q3 A, "get" means what the Trust sends to the phone"*): unchanged.

**Checked against the Niyamavali? YES, at creation (2026-12-14, `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` — the private corpus,
[[project_legal_corpus_private_repo_split]]):** **§8.4 CONSISTENT in rule** (~:186: *"Termination ends membership, not history … while ending all
membership privileges and authenticated member access"*); §8.4 (~:184, ~:190: restoration from termination is an act of the Trustee Panel, sitting
under §8.7 — matches "a restoration ends it"); **§8.4a (~:216): access NOT yet ended in the system** — *"built but not enabled; until it is enabled, a
terminated member retains portal access"*; §8.8 (appeal directs, does not perform, a restore — matches the event-type filter); R10(B) (~:164, the
in-app surface is the channel of record) — NOT moot: a removed member can still sign in, so the in-app surfaces still reach them (DL8). Nothing on
news, surveys, reminders or notices to a removed person. The Niyamavali is a rulebook, not ratified — it never blocks
([[feedback_niyamavali_rulebook_not_spec]]). Task 0.3 re-read it 2026-12-19 and recorded the same result in `-613` item 5.

DL3 is (A) (`-613`): the shared known-people predicates are NOT edited, so nominee-link MARKING is unchanged — this note needed no nominee re-run. DL9 (A) and AC6's `hiddenWhileOpen` change
what a DPDP export says — each by applying an existing ruled rule (`-399` call 2; `-334` / `-335` call 1: the export follows the app's list).

## Acceptance Criteria

1. **ONE "removed" predicate, matching the overlay.** `packages/domain/src/member/moderation/removed.ts` exports `notRemovedSql` and `isMemberRemoved`
   exactly as "The rule" says; re-exported from `member/moderation/index.ts`. Pinned on a live DB by a NEW
   `packages/domain/tests/integration/member/moderation-removed.spec.ts`, every moderated fixture written as legal suspend-then-terminate
   `events_log` rows (3.14 R2-P2 — a lone `terminated` is inert; no domain harness drives the real writer — Task 1.2); legs (a)–(f) and (h)
   each assert BOTH `isMemberRemoved` AND `getCurrentMemberModerationOverlay(...).status` (parity):
   (a) never moderated ⇒ not removed (`'none'`); (b) suspended ⇒ NOT removed (`'suspended'` — the ruling's second half); (c) suspended → terminated
   ⇒ removed; (d) … → restored ⇒ not removed; (e) restored → suspended → terminated again ⇒ removed; (f) terminated, then a
   `member.moderation.appeal-filed` (and a `ground-appended`) event on the same stream ⇒ STILL removed (the type filter); (g) a member of Pariwar A
   whose stream carries a suspend + terminate pair tagged `pariwar_id = B` (contiguous `event_version` — `events_log` has no FK to `members` and its
   `(stream_id, event_version)` key is global), run **as superuser** (production's jobs pool is BYPASSRLS; under `twt_app` RLS hides B's events and
   the leg could not fail — #83 (b)): asserts `isMemberRemoved(A, m) === false` AND `isMemberRemoved(B, m) === true` — ⛔ parity here: the overlay
   binds only `stream_id` (`overlay.ts` ~:161-165) and reads `terminated` as superuser; the predicate's Pariwar binding is stricter by design ("The
   rule"); (h) a terminated OTHER member ⇒ this member unaffected — the leg that kills the member-binding mutant (Task 6.2). A set-form leg:
   ``SELECT member_id FROM members WHERE pariwar_id = $A AND member_id = ANY($fixtureIds) AND ${notRemovedSql(sql`"members"."pariwar_id"`,
   sql`"members"."member_id"`)}`` over (a)–(e) returns exactly the not-removed ones (`PARIWAR_A` is shared across specs — restrict to this run's ids).
2. **News dispatch skips a removed member — both arms.** `resolveAudienceMemberIds` adds
   ``notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)`` as ITS OWN element of the `members-all` arm's and the `state` arm's
   `.where(and(…))` — a SIBLING of 3.14a's death conjunct, which is ⛔ edited. Legs (each with a control member in the same Pariwar asserted present,
   each fixture's pre-check — `isMemberRemoved` — asserted BEFORE the resolver runs): (a) terminated ⇒ absent; (b) SUSPENDED ⇒ present; (c)
   terminated then restored ⇒ present (pre-check true, then false); (d) terminated in Pariwar B ⇒ no effect — **as superuser, BEFORE
   `enterAppScope`** (pre-check `isMemberRemoved(B, m)` true, `(A, m)` false); (e) the `state` arm excludes a terminated member whose posting district
   IS in the target state; (f) `state`-arm Pariwar binding as superuser (the 3.14a "f-d" leg's shape). Files: `news-blog/news-blog.spec.ts`
   (`members-all`) and `member-geo/news-blog-state-audience.spec.ts` (`state`).
3. **Survey dispatch skips the same members — both paths.** The SAME conjunct, its own element, on the fast path and the geo path of
   `resolveSurveyAudienceMemberIds` (so a removed member is never fetched, never lifted). `SURVEY_DISPATCH_MEMBER_STATES` and
   `isMemberInSurveyAudience` are unchanged. The "ONE AUTHORITY" header's push-exclusion list gains *"a removed member (moderation status
   `terminated` — Story 3.14b, `-584` Q3 A)"* beside the death report, and says the READ is unchanged: *"`listOpenSurveysForMember` still shows the
   survey to a removed member who holds a session (sign-in is refused only once `termination_access_block` is on) — recorded, `3.14b-D2` (DL8)"*.
   ⛔ write that a removed member cannot sign in. Legs (a), (b), (c), (d) of AC2 for the fast path and one `state` leg + its superuser binding leg
   for the geo path, seeded BEFORE `enterAppScope` (3.14a AC2's ⚠).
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
   reminder; (b) a SUSPENDED member at P + 30 ⇒ the reminder is pushed, `removed` empty; (c) removed at P + 2 d ⇒ `removed` does NOT hold them —
   and the leg proves the member REACHED step (3): `member.grace_entered` is on their stream and `neverPaid` / `noAnchor` / `paidInGrace` do not
   hold them (3.14a AC3 b's shape — a never-paid fixture lands in `neverPaid` and the leg would pass doing nothing); (d) removed AND a standing
   death report at P + 30 ⇒ in `deathReported`, NOT in `removed`, no reminder; (e) restored at P + 30 ⇒ reminder pushed; (f) the Pariwar binding
   (checklist family 3 — the tick runs on the BYPASSRLS jobs login, like readers 1, 2 and 6): a member of Pariwar A at P + 30 whose stream carries a
   suspend + terminate pair tagged `pariwar_id = B` (AC1 (g)'s fixture), the tick run **as superuser** with `pariwarIds: [A]` ⇒ the reminder IS
   pushed and `removed` does not hold them (pre-check `isMemberRemoved(B, m)` true, `(A, m)` false). (c) kills the "guard hoisted out of the offset
   match" mutant; (d) the "removed guard before the death guard" mutant; (f) the Pariwar-binding mutant (Task 6.2).
5. **The jobs glue reports it, without an alarm.** `apps/jobs/src/member-renewal-lifecycle.ts` adds `removed: result.removed.length` to the
   `getLogger().info({ component: 'jobs', …, deathReported, … }, 'member-renewal-lifecycle')` payload (~:236-255 — Story 14.7a moved jobs onto
   `@twt/logger`; beside `deathReported`) AND the worker's return object (~:291-304); the header's "⛔ an alarm for …" sentence names it.
   `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts`: `emptyResult()` gains `removed: []` (else `tsc` fails — `tests/**` is in the
   tsconfig), the R15 all-distinct leg a non-zero `removed` and its `toEqual` the key, and the 3.14a captured-logger leg (~:157-169 — `captureLogs()` from `apps/jobs/tests/_captured-logs.ts` (imported as `./_captured-logs.js`), the line found by
   `msg === 'member-renewal-lifecycle'`, read through `payload[…]`) asserts `removed` too. ⛔ `vi.spyOn(console, 'info')` — nothing logs there now.
6. **"People who know me" — both sides (DL3 (A), DL7 (A), DL10 (A)).** In `member/known-people.ts`, two NEW exported compositions (⛔ edit the two
   shared predicates — nominee links import them, DL3):
   - `knownPeopleUserSql(m)` = `knownPeopleCallerSql(m)` AND ``notRemovedSql(sql`${m}.pariwar_id`, sql`${m}.member_id`)`` + `isKnownPeopleUser(db,
     pariwarId, memberId)`. It gates the acts that REACH ANOTHER PERSON: ask (~:429), `chargeKnownPersonAsk` (~:230), answer (~:709), the contact
     match for the known-people purpose (`chargeContactMatch` ~:209 — the purpose split below); the prompts' `caller` column
     (`known-people-prompts.ts` ~:94); and the API envelope's ask / answer writes (`known-people/handlers.ts` ~:129, per route below). A removed
     member gets the feature's ONE refusal (the existing 403 `known_people.not_available`, ⛔ a new code, ⛔ a new message).
   - ⚠ **DL10 (A) — their own lists and the two EXITS stay open:** `removeKnownPerson` (~:739), `withdrawKnownPerson` (~:755) and the two list routes
     (`handlers.ts` ~:242 — the list, ~:304 — the requests) keep `isKnownPeopleCaller`: the app reaches Remove / Withdraw ONLY through those lists
     (`apps/mobile/app/(life-events)/known-people.tsx` ~:204, ~:311), and the screen shows `not_available` whenever either list is refused (~:109-111,
     ~:156). The `idempotent()` envelope (~:121-139) runs ONE caller check for all four writes (`'ask'` ~:182, `'remove'` ~:283, `'answer'` ~:331,
     `'withdraw'` ~:346) — give it the gate per route (e.g. a gate parameter): `isKnownPeopleUser` for ask / answer, `isKnownPeopleCaller` for
     remove / withdraw; the order stays caller check → claim → stored result (#76 (a)). For a removed CALLER, `listRequestsNamingMe` hides the asks
     still `asked` (they can no longer answer them) and keeps the ones they accepted (withdrawable). ⛔ a mobile change in this story; record in the
     Debug Log what the screen shows a removed member who taps Ask / Answer (the 403's existing handling).
   - **The purpose split (DL3 (A)):** `matchContactNumbers` (~:331-354) serves BOTH purposes — the nominee find screen calls the same endpoint with
     `purpose: 'nominee_link'` (`ContactMatchPurpose`, ~:69; `apps/mobile/lib/nominee-links-api.ts` ~:18-25; 6.36e NE3 — the same endpoint and
     counters). `chargeContactMatch` and `matchedContactPositions` take the NEW compositions ONLY for `purpose: 'known_people'`; a `nominee_link`
     match keeps `isKnownPeopleCaller` / `knownPersonEligibleSql`, so a removed declarer can still FIND and MARK and a removed target is still found
     for marking (DL3 (A)'s recorded cost). ⚠ Today `purpose` is *"the audit purpose only (⛔ the counters)"* (~:337) — it now also picks the
     predicate: reword that doc; the COUNTERS stay shared.
   - `knownPersonAskableSql(m, callerMemberId)` = `knownPersonEligibleSql(...) AND notRemovedSql(...)`; `matchedContactPositions` (~:299, known-people
     purpose) and the ask check (~:453-455) move to it — a removed person is never matched and never asked (ONE answer — absent, as for any
     ineligible number);
   - asks ALREADY SENT by a namer who is now removed: hidden from `listRequestsNamingMe` (~:663-666) and refused by the answer UPDATE (~:714-720) —
     a sibling ``AND ${notRemovedSql(sql`member_known_people.pariwar_id`, sql`member_known_people.namer_member_id`)}`` beside the existing
     `namedByClaimSql` line in each (the death shape; both queries are un-aliased `member_known_people`); and the living member's DPDP export follows
     the list: `data-export/assemble.ts` `hiddenWhileOpen` (~:504-506 — `-334` call 1, `-335` call 1: an open ask hidden from the list exports
     `ended`, no name) gains the namer's removal while the ask was open (the `otherClaimFiledWhileOpen` shape, decided by the removal event's date
     against `asked_at` + 30 days). Read `-334` / `-335` call 1 first; if that shape does not fit, record the departure BY NAME in `-613` and ask
     BigDev. ⭐ 2026-12-20 (code review R1-D1, BigDev: *"1"*): the departure is RECORDED — built as "removed AS OF `LEAST(asked_at + 30 days, now)`", ⛔ the removal event's date, and read the same for the EXPORTER themself (R1-P1); see `-613`'s dated line of that day. This paragraph's "removal event's date" is the superseded reading. A new field on the domain export ROW only — ⛔ a new export key ([[project_data_export_sections_strict_parsed]]);
   - (DL7 (A)) `namedUnavailableSql(k, m)` (~:136-143, a disjunction) gains ``OR NOT ${notRemovedSql(sql`${k}.pariwar_id`, sql`${k}.named_member_id`)}``
     (the `k`-side columns, like the death disjunct): an accepted link to a person since removed reads `unavailable` and drives the home prompt's
     `replaceNeeded`, exactly as withdrawn / reported dead do (⛔ a new label — `unavailable` is the ONE word for all three). It reaches ALL FOUR
     callers — `askKnownPerson`'s existing-link label (~:445), `knownPersonLiveLabel` (~:486, the ask route's replay), `listMyKnownPeople` (~:545) and
     `known-people-prompts.ts` ~:140 — leg each.
   Nominee links keep `isKnownPeopleCaller` (`member-links.ts` ~:63) and `knownPersonEligibleSql` (~:98) UNCHANGED. Legs on a live DB — homes:
   `packages/domain/tests/integration/member/known-people.spec.ts`, `known-people-prompts.spec.ts` (same folder),
   `apps/api/tests/integration/known-people/known-people.spec.ts` and `packages/domain/tests/integration/data-export/data-export.spec.ts` — each with
   a suspended control (seeded as an `events_log` suspension EVENT — AC8's ⚠) and a pre-check:
   - **domain:** `isKnownPeopleUser` false; ask / ask-charge / answer and a `known_people`-purpose match each return `not_available`;
     `readKnownPeoplePrompts` returns `canNamePeople`, `transferReview` and `replaceNeeded` false and `campaign` `null` (it is `{ campaignId } | null`, ~:177-180) — the workplace flags (`noWorkplace`,
     `hasWorkplace`, `suggestedWorkplace`) depend on posting (`postingOk`, ~:158-161), ⛔ the caller, and are unchanged; remove and withdraw SUCCEED
     (DL10 (A) pinned);
   - **API** (paths under `KNOWN_PEOPLE_BASE`, `known-people/routes.ts`): one idempotent ask and one answer each return the ONE 403; a removed member
     REPLAYING an earlier idempotency key gets the refusal (#76 (a)); the list `GET` and `GET …/requests` answer 200 (DL10 (A)) — the requests list
     without the still-`asked` rows naming the removed caller; the remove / withdraw routes succeed; the prompts route answers 200 with the three
     caller booleans false and `campaign` `null`;
   - a `nominee_link`-purpose match by a removed declarer succeeds and a removed target IS matched for that purpose (DL3 (A) pinned — the purpose
     split cannot drift); a removed person absent from a `known_people` match and refused as an ask target; a pending ask from a namer since removed
     hidden, unanswerable, and exported `ended` with no name; an accepted link to a person since removed reads `unavailable` on all four callers; a
     SUSPENDED member and target unchanged on every one; a nominee-link mark of a removed member STILL resolves.
7. **Nominee-link answering (DL9 (A)).** `nomineeLinkAnswererSql` (`nominee/member-links.ts` ~:372-374) gains
   ``notRemovedSql(sql`${m}.pariwar_id`, sql`${m}.member_id`)`` IN PLACE. It has THREE users, and all three follow: `isNomineeLinkAnswerer`
   (~:377-382 → the domain answer gate ~:499 and the API envelope `nominee-links/handlers.ts` ~:92, ~:152, ~:180) and the DPDP export's `listed`
   column (`getNomineeLinksForExport` ~:609-632, the answerer SQL at ~:631 ← `data-export/assemble.ts` ~:456). So a removed member's export reads their live `namedBy` marks as
   `ended`, no name (`shapeNomineeLinkExport` ~:588-604) — the export following the app, as `-399` call 2 rules: *"the declarer's name is exported ⛔
   only on a row the app lists to the marked member"* (the function's own doc, ~:613-615: *"`listed` is the app's rule for the request list"*). Its
   doc names Story 3.14b and `-584` Q3 A, and notes that a removed member can still be MARKED (DL3 (A)) — the request then waits. Legs — homes
   `packages/domain/tests/integration/nominee/member-links.spec.ts`, `apps/api/tests/integration/nominee/nominee-member-link.spec.ts`,
   `packages/domain/tests/integration/data-export/data-export.spec.ts`: `isNomineeLinkAnswerer` false and the domain answer refused; `GET /requests`
   and `POST /requests/:linkId/answer` return the 403 (the list has NO domain gate — API legs only); a removed member's export reads the live mark
   `ended` with no declarer name; suspended unchanged; restored ⇒ answerable and `listed` again.
8. **Peer-mesh death asks — the send gate (AI-7-2 superseded here, by name).** `peerMeshEligibleMemberSql` gains
   ``AND ${notRemovedSql(sql`${m}.pariwar_id`, sql`${m}.member_id`)}``, so selection, send, replacement and the WhatsApp reminder's recheck all skip
   a removed member. The doc at ~:507 keeps *"a member under a moderation SUSPENSION stays eligible (6.27a F3)"* and adds *"⛔ a REMOVED member
   (`terminated`) — Story 3.14b, `2026-12-12-584` item 3, which supersedes AI-7-2 for this reader BY NAME"*. `readPeerMeshRequestEligibility` maps a
   removed neighbour to **`peer_not_eligible`** (DL4 (A) — the existing replaceable fallback, so the next person of the group is asked; ⛔ migration).
   In `packages/domain/tests/integration/claim/peer-mesh-request.spec.ts`: the `exclude` helper's `peer_not_eligible` arm (~:397-400, today a no-op
   *"⛔ plantable"*) plants a removed neighbour (suspend + terminate EVENTS); the `.filter((r) => r !== 'peer_not_eligible')` on the replacement
   `it.each` (~:405) is dropped, so the `no_target:<reason>` + ONE-replacement leg covers all six reasons; the label-coverage test (~:469-505) gains
   a removed member read as `{ eligible: false, reason: 'peer_not_eligible' }`, and its TITLE (*"(⛔ `peer_not_eligible`)"*), the arm's comment, the
   ~:497 comment (*"⛔ member row ⇒ the fallback label (the only way to reach it today)"*) and the file header (~:10, *"the five labels cover today's
   predicate"*) are reworded to the fallback's second meaning. The send leg uses a FRESH ping
   — a RECLAIMED ping records `exhausted:recheck_peer_ineligible` and is not replaced (`peer-mesh-request.ts` ~:439-442). `payload.ts:61-65` is
   amended: *"⚠ DO NOT add a moderation predicate to `assignable-roster.ts`, the niyamavali … ⭐ `peer-mesh-read.ts` EXCEPTED for termination only —
   `2026-12-12-584` item 3 (Trustee-ratified) superseded this invariant for the death-ask reader by name (Story 3.14b); a SUSPENDED member stays
   eligible there."*
   **The reply path (DL6 (A)):** an ask sent BEFORE the removal is hidden and its reply refused — `listOpenPeerRequestsForMember`
   (`claim/peer-mesh-reply.ts` ~:239-262) gains ``AND ${notRemovedSql(sql`p.pariwar_id`, sql`p.member_id`)}``; `lockForWrite` (~:402-419, behind
   `savePeerAnswer` ~:426 and `submitPeerReply` ~:570) throws the EXISTING `PeerRequestNoLongerOpenError` when `isMemberRemoved(db, pariwarId,
   memberId)` (after the window check; ⛔ a new error, ⛔ `PeerRequestNotFoundError` — the ask was theirs). ⚠ That alone does NOT hide the ask: the
   detail route (`claims.peer-request.handlers.ts` ~:194-197, also reached by the SMS link) and the save pre-lock step (`prepareSave`,
   `peer-request-core.ts` ~:241) check `view.inWindow`, not `open` — so `readPeerRequest` (~:215) reads `inWindow: false` (and so `open: false`) for a
   removed neighbour, and both answer the existing 409 `peer_request.no_longer_open` (*"This request is no longer open"* — never why;
   `mapPeerRequestError`, `peer-request-core.ts` ~:66) BEFORE any KMS encrypt; `lockForWrite` repeats the check under the locks. The replay path
   (`liveAnswersOn`) reads no window and is unchanged. The helpline route passes the neighbour's id (PM25 (b)), so it gets the same refusal. Every
   answer SAVED before the removal stays, submitted or not (`readPeerAnswersForClaim` ~:621 reads every reply) — a signal staff already hold
   (⛔ deleted).
   Legs (live DB, the jobs posture — superuser — for selection / send): a removed member is absent from the workplace AND the named snapshot; a
   send to a member removed after selection records `no_target:peer_not_eligible` and is replaced; a removed member's pending WhatsApp reminder is
   not sent — `peer-mesh-wa-reminder.spec.ts`, outcome `skipped_recipient_ineligible` (`peer-mesh-wa-reminder.ts` ~:387); a pending ask hidden from
   a now-removed member's list, its detail GET (member route and by-link) answering 409 `peer_request.no_longer_open`, and its save / submit
   refused with `PeerRequestNoLongerOpenError` (member route AND helpline route — `peer-mesh-reply.spec.ts` and the API spec;
   `apps/api/src/modules/claims/claims.peer-request.handlers.ts` ~:194 detail, ~:236 save, ~:295 submit, ~:311 / ~:385 member / helpline lists); suspended / restored unchanged on
   every one (suspension seeded as an EVENT — ⚠ `peer-mesh-workplace-snapshot.spec.ts` ~:581-590's SW23 fixture seeds only an action row, inert for
   this predicate: add the `member.moderation.suspended` event to it too, or it cannot catch the "reads suspended" mutant); the Pariwar binding as
   superuser.
9. **ONE predicate, fenced; comments that are now false corrected.**
   - (DL2 (A)) A NEW source fence in the API unit suite (where fences live — [[project_source_fence_lives_in_api_unit_suite]]),
     `apps/api/tests/unit/moderation-removed-fence.test.ts` (copy the N1 shape — `erasure-and-death-report-fence.test.ts`: repo walk,
     self-exclusion, a non-vacuity assertion, planted positive controls): in `packages/*/src` and `apps/*/src`, a non-comment use of
     `MODERATION_ACTION_EVENT_TYPES.terminate` (also the bracket form `MODERATION_ACTION_EVENT_TYPES['terminate']` and a destructured `{ terminate }`
     from it — one planted positive control per spelling) or the literal `'member.moderation.terminated'` appears only in an ALLOW-LIST written down
     with its expected COUNT and a class per file. At `d57ef856` exactly six files hit (grepped 2026-12-14, recounted by the validate pass; the SAME six files and counts on `origin/main` `23466be5`, 2026-12-20 — no hit in `apps/*/src`, no bracket or destructured spelling; `write.ts` ~:310's dynamic `MODERATION_ACTION_EVENT_TYPES[input.action]` matches none of the three spellings):
     DEFINITIONS / REGISTRY — `member/moderation/status.ts` ×3 (~:81, ~:92, ~:99), `packages/events/src/registry.ts` ×2 (~:166, ~:167),
     `member/moderation/events.ts` ×1 (~:167), `member/events.ts` ×1 (~:399); PRE-EXISTING PREDICATE COPIES left as they are (DL2 (A)) —
     `member/identity-validation.ts` ×1 (~:738, the staff check queue) and `member-attribution/identity-step.ts` ×1 (~:96, the worker list's 3-valued
     status — *"PRE-EXISTING — `-581` (ruled reach: the field worker's list)"*); plus the NEW `member/moderation/removed.ts`. Any other hit fails until
     classified with its reason (⛔ silently allow-listed). OUT of the fence, named in its header by file so the limit is visible: a check on the
     overlay's `.status === 'terminated'` (auth, intake door — a single-member read, not a SQL copy) and the latest-ACTION-ROW readers (a second source —
     `member/directory-read.ts` `NOT_UNDER_SANCTION`, `member/moderation/read.ts` ~:263-273, `apps/api/src/modules/auth/member/member-auth.repo.ts`
     ~:105-133). A TR1-style leaf pin: `importsOf('packages/domain/src/member/moderation/removed.ts')` equals
     `['../../db.js', '../../ids/index.js', './status.js', 'drizzle-orm']` (the N1 fence pins `death-report.ts` the same way, ~:482-483). Run it at the
     pin and record the hits in the Debug Log ([[feedback_story_validate_footguns]] #82 (d) — key a fence on the VALUE).
   - ⚠ **DELIBERATE, with a re-examination trigger** (checklist family 9): every path this story leaves open ON PURPOSE carries a one-line
     *"DELIBERATE (Story 3.14b, -613 DLn)"* note in its doc saying what is left open, why, and when to look again — so a later reader cannot take it
     for an oversight: `isKnownPeopleCaller` / `knownPersonEligibleSql` and the `nominee_link` purpose (DL3 — trigger: a Panel ruling on nominee
     MARKING by or of a removed member); the two list routes and `removeKnownPerson` / `withdrawKnownPerson` (DL10 — trigger: the
     `termination_access_block` flip, after which a removed member cannot reach them); the survey READ (`listOpenSurveysForMember`, AC3) and any
     in-app read touched by these edits (DL8 / `-618` Q3 A — trigger: `3.14b-D2` or the switch flip).
   - `news-blog/audience.ts` header (*"deliberately moderation-blind … a suspended member still receives Pariwar news, which is the intended
     reach"*): the suspension sentence STAYS, with a dated note beside it — *"a suspended member is unchanged — `-584` Q3 A; whether that reach is
     "intended" is ⛔ ruled (`-584` "What it does NOT cover")"*; "moderation-blind" gains *"⛔ for a REMOVED member (Story 3.14b)"*; the
     `NEWS_DISPATCH_MEMBER_STATES` doc and the ~:99-102 / survey ~:279-282 *"Row `3-14b` adds a sibling conjunct"* lines become present-tense records.
   - `renewal-scheduler.ts` header step (f) and the `RenewalTickResult` docs; `known-people.ts` header (~:6-8) and the two predicates' docs (the new
     compositions named; nominee links and the `nominee_link` purpose keep the originals — DL3; the lists and exits keep the original — DL10; the
     `purpose` doc ~:337); `member-links.ts` answerer doc (Story 3.14b; the export follows — DL9) and `getNomineeLinksForExport`'s doc;
     `assemble.ts` `hiddenWhileOpen` comment; `peer-mesh-read.ts` ~:507; `peer-mesh-reply.ts` visibility doc (DL6); `payload.ts:61-65`.
10. **Records (governance before code; nothing written ahead of its evidence; closure at landing only).**
    - **Task 0 (before code):** decision entry `-613` (author-commit; id re-derived live) committed ALONE — DL1–DL10, the build of `-584` item 3;
      DL5 recorded as built to the AS-PUT option text ("renewal reminders" — a MATCH): *"builds `-584` item 3's build note ('the 3.8 renewal steps',
      session text, ⛔ as put) to the as-put option text — `-584` not edited"* (⛔ "NARROWS"; the `3-14b` row block already says "reminders"); OUR
      readings ("The rule"); the Niyamavali result (§8.4 consistent in rule; §8.4a access not yet ended); the AI-7-2 amendment (the supersession is
      `-584`'s — this entry only records the comment edit); the non-blocking Panel confirms the recommended answers carry (DL5's restored-member cost,
      DL7, DL8) — worded *"routed, unanswered"* until ruled (RULED since: `-618`); "Not decided here" (contribution pushes to a member terminated mid-cycle — `3.14b-D1`;
      the in-app surfaces — `3.14b-D2`; DL3 (A)'s two consequences — a removed member can still MARK nominees, and a nominee request from a
      since-removed declarer stays listed and answerable; the moderation writer's race ("The rule"); the action-row second source; and `-613` 8(f): the member's OWN termination notice
      (`moderation-notify.ts`) must still be sent). `epics.md`
      gains a Story 3.14b block after 3.14a. `deferred-work.md`: a dated line on `3.14-N5` *"owner: Story 3.14b (`-613`), in progress — stays
      OPEN; Closed by only at landing"* (⛔ "built"); NEW `3.14b-D1` and `3.14b-D2` (below); a dated line on `3.19-CR2-W4`. Roster: a correcting dated
      line on Row 66 — the 3.14a landing line says *"Row 66 stays OPEN on legs (a), (b), (c), (e), (f)"* but (a), (b) are MET (lines of 2026-12-12)
      and (f) ✅ at Story 3.14's landing ⇒ *"OPEN on (c), (e) only; (a), (b) MET (lines of 2026-12-12); (f) ✅ at Story 3.14's landing — 3.19's
      landing line says 'The legs above are UNCHANGED' without saying whether its Home / status changes touched (f)'s screens ('a later change to
      these screens re-opens it'): re-read and record; (d) MET as
      narrowed by `-589`; (g) MET by `-590`"* — ⛔ an edit of the 3.14a line ([[feedback_supersede_never_reinterpret]]). The confirms WERE routed, so
      Row 66 leg (h) and Row 67 leg (g) were written (2026-12-19) — both ✅ MET by `-618` (no change to build). All of this is DONE.
    - **Landing only:** "**Closed by** Story 3.14b" on `3.14-N5` (naming what stays OPEN: `3.14b-D1`, `3.14b-D2`; the suspended half: *"unchanged,
      as ruled by `-584` Q3 A — no build"*); the "Story 3.14 LANDED … NOT closed" list and the 3.14a "Unchanged, NOT closed" list; roster Row 66 —
      leg (c) read as **✅ MET** (`-613` the build decision, CONFIRMED by `-618` — its item 4: *"(c) (read as MET when row `3-14b` LANDS — the build
      line contingency no longer applies)"*; ⛔ "MET as narrowed"). After that line Row 66 is OPEN on (e), (i) and (j) — say so in the line.
      (`3.14b-D1` and `3.14b-D2` became Row 66 legs (i) and (j) on 2026-12-20 — BigDev: *"yes"*; this story does NOT meet either: (i) needs
      the item disposed, (j) the switch on, a landed row hiding the surfaces, or a recorded decision.) Then a Row 67 dated line (its "owned by other
      rows" names *"the per-member guards of rows `3-14a` / `3-14b`"*); the `3.19-CR2-W4` line; the `epics.md` LANDED line.

## Decisions (ANSWERED at Task 0 — all option A, `-613`; DL5 / DL7 / DL8 RULED by the Panel, `-618`; ⛔ re-ask)

**ANSWERED 2026-12-19 — DL1–DL10 ALL OPTION A** (BigDev, verbatim: *"all A, record them"*), recorded in decision `2026-12-19-613` (`f94eae6d`, committed alone). ⚠ Every "`-591`" in this file means that entry — `-591` was taken by Story 14.5's ratified entry while this story waited. DL5, DL7 and DL8 carry a NON-BLOCKING Panel confirm: the routing note is WRITTEN, committed (`0eb34918`) and SENT by BigDev 2026-12-19 (*"note sent"*; channel, time and sent text not recorded; the SENT line `4a228e5f`), ⛔ answered (Task 0.2c).
**2026-12-20 — RULED (on 2026-12-19):** `2026-12-19-618` (Trustee-ratified, DR + KB) — Q1 A, Q2 A, Q3 A, each a MATCH of DL5 / DL7 / DL8 as built. (Pre-rebase SHAs in this paragraph: `f94eae6d` = `5a63d4ec`,
`0eb34918` = `a59b5a98`, `4a228e5f` = `8a3a097c` — the full map is in the Completion Notes.)

Template §0 gate applied to each: the Panel ruled WHO is reached (`-584` Q3 A); DL1–DL4 and DL9 are HOW it is built — the author's (DL9 (A)
applies an existing author rule, `-399` call 2). Three recommended answers touch what the Panel owns and carry a NON-BLOCKING confirm (build
meanwhile — nothing is reachable before Row 66; the `-508` shape): DL5's restored-member cost (a cost ⛔ shown), DL7 (what another member is shown
about a removed person — the class `-581` took) and DL8 (reading "sent" as pushes narrows option A's "none of them"). DL6 (B), DL9 (B) and DL10 (B)
would each add one if chosen. DL6 (A) is the MATCH of Q3 A against the rejected option B. One routing note, from the TEMPLATE, carries every
confirm BigDev keeps (Task 0.2c).

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | Where "removed" is read from, and its home | **(A)** a NEW leaf `member/moderation/removed.ts` — `notRemovedSql` over the latest `MODERATION_EVENT_TYPES` event on `events_log` (the overlay's own source), + `isMemberRemoved` ("The rule"). (B) the latest `member_moderation_actions` row (the directory's `NOT_UNDER_SANCTION` source). (C) a materialised column / view. | (A) reads the source the overlay folds and the writer appends in the same transaction (`write.ts` ~:306-321 then ~:323-345); it is the shape an existing copy already uses (`identity-validation.ts` ~:733-738), so no new semantics. (B) is a second source — fixtures seed only one or the other (`peer-mesh-workplace-snapshot.spec.ts` ~:576-605 seeds only an action row), so a test could pass for the wrong reason; the directory's choice stays its own. (C) needs a projector and a migration for one predicate. Cost of (A): a per-member backward scan of the member's stream on `events_log_pariwar_stream_idx` (pariwar_id, stream_id, event_version) — `event_type` is in no index, so for the COMMON case (a member never moderated) the scan reads the WHOLE stream and finds nothing: cost per member = stream length, not ~1. Task 6.3 measures it; an index only with evidence. Also (A)'s residual: the moderation writer's unlocked race ("The rule") — shared by the existing copy, recorded, ⛔ fixed. |
| DL2 | The two pre-existing hand copies of "terminated" (`identity-validation.ts` — the staff identity-check queue; `member-attribution/identity-step.ts` — a 3-valued status for the field worker's list, whose removed-person line the Panel ruled in `-581`: *"a member under the Trust's termination overlay — the same record the Trust's own identity list already reads"*) | **(A)** leave them as they are; a NEW source fence allow-lists them by name with their count, so a seventh copy fails CI (AC9). (B) migrate `identity-validation.ts` to `notRemovedSql` too (`identity-step.ts` needs all three statuses, so it cannot) + the fence. (C) neither — no fence. | The row's *"ONE "removed" predicate"* is about the six readers; migrating a staff queue widens this story's blast radius for no member-visible change. (A) stops the drift that made the death predicate need its N1 fence. (B) is a small extra refactor with its own regression legs. (C) leaves the next copy unseen. |
| DL3 | "People who know me" shares `isKnownPeopleCaller` (`member-links.ts` ~:63, the declarer's resolve charge) and `knownPersonEligibleSql` (~:98, who a declarer may MARK as a nominee) with nominee links | **(A)** new known-people-only compositions (`knownPeopleUserSql` / `isKnownPeopleUser`, `knownPersonAskableSql`); nominee links keep the originals — a declarer can still mark a removed member, whose request then waits unanswered (AC7). (B) edit the two shared predicates in place — nominee marking also excludes a removed member. | The ruling names nominee-link ANSWERING only. (B) changes who a member may link as their NOMINEE — a nominee path, which re-opens AI-10-1 (Task 0.2b) and may be the Panel's (§0: a ruled audience narrowed). (A) keeps the ruling's exact reach; its costs, recorded in `-613` "Not decided here": a mark to a removed person is never confirmed (the declarer sees an unanswered link — the removed person is refused at answering, AC7); a removed member who signs in can still MARK nominees (the declarer gate `chargeNomineeLinkResolve` stays `isKnownPeopleCaller`, `member-links.ts` ~:63), which sends requests; and a request from a since-removed declarer stays listed and answerable (only `namedByClaimSql` hides a declarer, ~:466, ~:504) — the ruling names answering only. ⚠ (A) also needs the shared contact-match endpoint SPLIT by `purpose` (AC6): the nominee find screen uses the known-people endpoint and counters (`purpose: 'nominee_link'`, 6.36e NE3), so moving its gate without the split would refuse a removed declarer's nominee FIND and hide a removed target from every declarer's nominee search — (B) by the back door (#79). |
| DL4 | What a peer-mesh ping records when the neighbour is removed | **(A)** the existing replaceable fallback `peer_not_eligible` (no migration; the label-coverage spec gains the case). (B) a NEW label `peer_removed` — `PEER_MESH_REQUEST_REPLACEABLE_REASONS`, `PEER_MESH_REQUEST_DETAIL_PATTERN` and a migration (the next free number — `0241` at `origin/main` `23466be5`, where `0238`–`0240` are taken; re-derive live) re-adding 0166's CHECKs and replacement guard (the 0180 shape). | The District Admin sees the code verbatim (`claim_peer_mesh_pings.ts` ~:63). (B) tells an admin working an UNRELATED death claim that a neighbour was removed by the Trust — a disclosure no ruling asked for ([[feedback_withholding_must_be_uniform]]: one word for every "cannot be asked" that is not about this death). (A) costs nothing but a spec edit; the fallback already means "not eligible for a reason not listed". (B) is the 0180 precedent and is more precise for an admin. |
| DL5 | What the renewal tick withholds from a removed member, and how it is counted | **(A)** the reminders only (AC4) — grace and lapse run on; a NEW `removed` list; death checked first, so a member both reported and removed is counted once, in `deathReported`; the read unlocked, only on a matching offset; + a NON-BLOCKING Panel confirm of the restored-member cost (below). (B) the reminders AND the transitions (the member is held where they are while removed). | (A) is what the Panel was SHOWN (*"is not sent news, surveys or renewal reminders"*) — a MATCH of A as put. Only the session's build note inside `-584` item 3 says *"the 3.8 renewal steps"* (the question, option A, the RULED block, Row 66 leg (c) and the `3-14b` row block all say "renewal reminders"); `-613` records the build as to the as-put text and ⛔ edits `-584` — ⛔ "narrows" (`-589` narrowed `-582`, an author-commit; this is a ratified entry, #81 (a)). ⚠ If BigDev reads the build note as ratified text, building reminders only would narrow it — the Panel's (template §0) — then the confirm also covers that, and Row 66 (c) stays OPEN until it is answered. — NOT taken: `-618` item 1 (the Panel did ⛔ read the build line as ruled text). ⚠ **(A)'s cost, ⛔ shown to the Panel** (`-584`'s cost names only the death ask): a member graced and lapsed while removed, then RESTORED (§8.4 ~:190), is lapsed and not covered until they pay (`-588` Q3 A) — and the reminder withheld was their warning (`-589`'s Policy meaning: *"A renewal reminder is the warning that protects a living member's eligibility"*; `-589` declined to take that kind of cost as the author's). A removed member CAN sign in and pay today, so the warning is not moot. Hence the confirm (the `-589` item 5 shape) and a Row 67 leg *"before the first fee-required flip or before the reminder sink delivers"*. (B) avoids the cost but keeps a removed member `active` — it changes lifecycle facts the restore path and exports read, and nothing asks for it. An unlocked read can miss one reminder against a termination committed mid-tick — one last reminder at worst; recorded, ⛔ fixed (the moderation writer takes no lock — out of scope). |
| DL6 | An ask sent BEFORE the removal: the peer mesh's reply path (`listOpenPeerRequestsForMember`, `savePeerAnswer` / `submitPeerReply` — the member route and the helpline route staff use) | **(A)** hide the open ask from a now-removed member's list, answer its detail with the existing 409 `peer_request.no_longer_open`, and refuse their reply with the existing `PeerRequestNoLongerOpenError` (AC8 — `readPeerRequest`'s `inWindow`); every answer SAVED before the removal stays. (B) unchanged — a reply to an earlier ask is still accepted. | Q3's REJECTED option B was *"As A, but a removed member can still be asked by a family whether they knew a member who died"*, its cost *"A person the Trust removed still hears of a member's death and can still answer."* A removed member can sign in today, so under (B) they still see the open ask (*"hears"*) and can still answer — B's distinguishing behaviour; (A) is the MATCH of A against B. (B) would narrow ratified option A — the Panel's (§0, #81 (a)) — and would need a confirm, worded *"routed, unanswered"* until ruled. (A)'s cost: a reply the family may want is lost — the cost A carries as ruled. The answer is a signal staff weigh, not a gate (`-263` FQ10). The known-people asks already sent are AC6's (the death shape). |
| DL7 | An ACCEPTED "people who know me" link to a person since removed | **(A)** reads `unavailable` and prompts a replacement (AC6, `namedUnavailableSql`) — as withdrawn / reported dead do — + a NON-BLOCKING Panel confirm. (B) unchanged meanwhile; a NEW deferred item. | Under the ruling the removed person can no longer be asked on the member's behalf (the peer mesh skips them), so the link is dead weight. `unavailable` is the ONE word for all three causes, so no reason is named. ⚠ But (A) DISCLOSES something new: `-330` let `unavailable` stand because it *"adds only what `member_status` already shows"* (SW14 A); for a removed person nothing in the lifecycle changes, so the namer learns that a named person became unavailable — the class the Panel took as its own in `-581` (a removed person's status shown to a recruiter). A replacement the namer then makes can also surface as a staff signal on a later claim (`getPeerMeshNamedChangeBeforeFiling`, `-331` SC1 A — a signal, ⛔ a gate). Hence (A) only with the confirm; if BigDev prefers to wait for the Panel, (B) meanwhile. |
| DL8 | The in-app surfaces a removed member who signs in still reads (sign-in is refused only once `termination_access_block` is on — off today): the news feed, the open-survey list (`listOpenSurveysForMember`), the Home fee / renewal cards | **(A)** unchanged in this story — "is not sent" read as the PUSHES; a NEW deferred item `3.14b-D2` (trigger: before Row 66 is met, or moot once `termination_access_block` is flipped) + a NON-BLOCKING Panel confirm of the reading. (B) hide them too, in this story. (C) unchanged, no confirm — rely on the flip (authorised by `-127` cl.6, ⛔ executed). | Option A's bold line says *"A removed member gets **none of them**"*; its sentence says *"is not sent"*. Reading it as pushes only narrows the bold line — the Panel's (§0) — hence the confirm. (A) keeps this story to the six named readers (the 3.14a precedent: `3.14a-D1`, "Senders this story does NOT change"). (B) adds three read surfaces and their legs (news feed read, `surveys/read.ts` read, the Home card reads) — a wider blast radius, and moot the day the block is flipped. (C) rests a ruled outcome on an act nobody has scheduled. The open peer-mesh asks are DL6's. |
| DL9 | The DPDP data export reads `nomineeLinkAnswererSql` (`getNomineeLinksForExport` ~:631 — the `listed` column) | **(A)** edit `nomineeLinkAnswererSql` IN PLACE — all three users follow, so a removed member's export reads their live `namedBy` marks as `ended`, no declarer name (AC7). (B) a NEW gate composition for `isNomineeLinkAnswerer` only; the export keeps the original. | `-399` call 2 (author-commit, 6.36e) already rules the export: *"the declarer's name is exported ⛔ only on a row the app lists to the marked member"*, and `getNomineeLinksForExport`'s doc says `listed` *"is the app's rule for the request list"*. Once the app refuses a removed member's list, (A) is that rule applied — no new disclosure decision. (B) would export names the app no longer shows — a departure from `-399` call 2 that must be recorded BY NAME, and `-334`'s own §0 note records that keeping such a disclosure *"would have … gone to the Panel"* — so (B) needs a confirm. The known-people half of the export (`hiddenWhileOpen`, `-334` / `-335` call 1) follows its list the same way (AC6). |
| DL10 | "Cannot use "people who know me"" and the two EXITS — withdrawing an acceptance (`withdrawKnownPerson`) and removing a person one named (`removeKnownPerson`) | **(A)** leave both exits open, AND the two list reads they are reached through (`handlers.ts` ~:242, ~:304 keep `isKnownPeopleCaller`) — AC6's per-route gate; the requests list hides the still-`asked` rows naming a removed caller. (B) refuse them with the rest (one gate, lists included) — and then route it: refusing a consent exit is §0's *"a LEGAL or consent BASIS for handling someone's data"*. | Withdrawing an acceptance withdraws consent to be named and asked; a removed member who signs in (today) would be refused that exit under (B). The app reaches Remove / Withdraw ONLY through the two lists (`known-people.tsx` ~:204, ~:311) and shows `not_available` when either list is refused — so leaving the exits open while refusing the lists would be (B) in practice. (A)'s cost: a removed member still SEES their own links and the asks they accepted (reading reaches no one), and the API `idempotent()` envelope takes its gate per route (one check for four writes today). |

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each — ⛔ none left pointing at "3-14b lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-14) | Disposition (Task 0.5 lines WRITTEN 2026-12-19; the landing lines are Task 7) |
|---|---|---|
| `3.14-N5` (the item, and the `-584` dated bullet under it — *"`3.14-N5` — RULED Q3 A … Stays OPEN until it lands"*) | Readers of `active` with no moderation check: the six; RULED Q3 A; owner row `3-14b`; OPEN | Task 0.5: dated line *"owner: Story 3.14b (`-613`), in progress — stays OPEN"*. Landing: **Closed by** Story 3.14b (`-613` the build decision; the renewal half built as the as-put "renewal reminders"), naming what stays OPEN (`3.14b-D1`, `3.14b-D2`); the suspended half *"unchanged, as ruled by `-584` Q3 A — no build"* |
| The `3.14-N4` CLOSED line (*"Stays OPEN … a moderation filter for a suspended or removed member — `3.14-N5`, row `3-14b`"*), the "Story 3.14 LANDED … NOT closed" list and the 3.14a "Unchanged, NOT closed" list | name `3.14-N5` / row `3-14b` | Dated line AT landing on each (five `3.14-N5` sites in all — grep `3.14-N5` in `deferred-work.md` at landing) |
| `3.19-CR2-W4` (the tick's counters pushed inside the candidate transaction, before it commits) | 3.14a added `deathReported` to its pattern (`-589` item 8) | Task 0.5: dated line *"`removed` joins its over-count pattern (Story 3.14b, `-613`) — not fixed; in progress"*; landing: the same, as landed |
| The in-app surfaces for a removed member who signs in (NEW `3.14b-D2`) | news feed, open surveys, Home fee / renewal cards still read by a removed member while `termination_access_block` is off | NEW item (DL8 (A)), owner BigDev; trigger *"before Row 66 is met, or moot once `termination_access_block` is flipped"*; the Panel's Q3 answered (`-618` Q3 A) — the item stays OPEN |
| Contribution pushes to a member TERMINATED MID-CYCLE (NEW `3.14b-D1`) | `is_assignable` is false for `terminated` at the NEXT freeze, but a pool frozen before the termination keeps them; the cycle-open and day 5 / 10 / 13 / 14 reminders go to every assigned member (3.14a "Senders this story does NOT change"). `-584` Q3's option text listed the six reaches, ⛔ contribution | NEW item, owner BigDev; likely a Panel question (who is asked to contribute — AI-7-2 stands for the roster); trigger *"before the lock-in expiry cron is deployed (Row 66)"* — a termination of an `active` member in a frozen pool is reachable from then; ⛔ code here |
| roster Row 66 leg (c) (`docs/launch-gate-inventory/inventory-roster.md`) | *"the Panel's answer to Q3 … and any row it needs landed"*; ruled; OPEN until row `3-14b` lands | Task 0.5: the correcting dated line (AC10 — (a), (b), (f), (d), (g)); leg (h) written and ✅ MET (`-618`). Landing: (c) **✅ MET** (`-613`; `-618` item 4) — ⛔ "as narrowed"; Row 66 then OPEN on (e), (i) (`3.14b-D1`) and (j) (`3.14b-D2`) — legs added 2026-12-20 |
| roster Row 67 | "owned by other rows" names the per-member guards of rows `3-14a` / `3-14b` | Leg (g) (DL5's restored-member cost) written and ✅ MET (`-618` Q1 A). Landing: a dated line (the removed-member reminder guard landed) |
| `sprint-status.yaml` row `3-14b` block | the six readers; coordination with 3-14a | Task 0.5: a dated line naming `-613`, the renewal half built as the as-put "renewal reminders", and DL8–DL10 |
| `packages/validity-service/src/payload.ts:61-65` (AI-7-2) | forbids a moderation predicate in `peer-mesh-read.ts` | AC8: amended by name (code comment, in the code commit) |
| The latest-ACTION-ROW second source (`member_moderation_actions`) | read by the directory's `NOT_UNDER_SANCTION`, `member/moderation/read.ts` ~:263-273 and the sign-in lookup `member-auth.repo.ts` ~:105-133 | ⛔ item — recorded in the decision entry's "Not decided here" (DL1) and named in the fence's header (AC9) |

### Surfaces this story does NOT change (a removed member can sign in today — recorded, each named in `-613`; the memorial in `-617` note 13, 3.19a's card in its own story)
- **In-app reads:** the news feed, the open-survey list (`surveys/read.ts` `listOpenSurveysForMember` ~:178), the Home fee / renewal cards (and
  row `3-19a`'s paid-member fee card once it lands — its story reads `-618` Q3 A the same way) — DL8, `-618` Q3 A, `3.14b-D2`. Payment stays open
  to them (a removed member can pay).
- **The family memorial on the members' app drive screen** (Story 11b.5c — `apps/api/src/modules/memorial/members-app.ts`): a removed member who
  signs in reads it like any member, following the drive detail's posture (Story 11b.17). Recorded on `main` in `2026-12-19-617` note 13 (*"Decision
  `2026-12-19-618` Q3 A … names news, surveys and fee cards, ⛔ this screen"*; not yet on this branch — it arrives with the next rebase). An in-app read, ⛔ a push.
- **The member's OWN termination notice** (`apps/jobs/src/scheduler/moderation-notify.ts`) — must still be sent.
- **Contribution pushes** to a member terminated mid-cycle in an already-frozen pool — `3.14b-D1`.
- **Nominee FIND and MARKING by a removed declarer** (the `nominee_link`-purpose match) and requests from a since-removed declarer — DL3 (A)'s
  recorded costs.
- **Known-people: the member's own lists and the two exits** (remove, withdraw) — open by design, DL10 (A).

### Coordination with 3.14a (landed — same files)
3.14a's death conjunct is an element of each `and(…)`; add the removed conjunct as a SIBLING element, ⛔ edit it. `deathReported` keeps meaning ONLY a
standing death report. In the renewal step (3) loop, 3.14a's guard stays FIRST and unchanged.

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry is committed FIRST, alone, on this branch, before any code. Per
> [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [x] **Task 0 — Preflight and records (BEFORE any code)** (AC: 10)
  - [x] 0.1 Work ONLY in this worktree, by absolute path ([[feedback_worktree_session_never_cd_to_main_checkout]]); `git branch --show-current` before EVERY
        commit ([[feedback_concurrent_review_agents_mutate_tree]]). `git fetch origin`; rebase onto `origin/main` if it moved. Re-derive LIVE on every ref
        and worktree (`git worktree list` immediately before each commit): the next decision id (`-591` at `d57ef856`; peer `story/14-5-…` at `-581`), the
        ledger letter (`2026-12-14a` is this story's creation line ⇒ next `2026-12-14b`, unless it moved), the next migration (high-water `0237` — none
        expected under DL4 (A)). (Values as at creation; on 2026-12-20 the decision high-water is `-618` on this branch / `-617` on main
        and `-619` on the 3-19a branch, and the migration high-water `0240` — re-derive, never copy.)
  - [x] 0.2 Put DL1–DL10 to BigDev (recommended first, `AskUserQuestion` rounds of ≤ 4). Record the answers in the decision entry.
        **DONE 2026-12-19:** put as ONE summary table (DL1–DL7 as asked, DL8–DL10 added), not `AskUserQuestion` rounds; BigDev, verbatim: *"all A, record them"* — all ten option A. Recorded in `-613` (`f94eae6d`).
  - [x] 0.2b (n/a — every answer is the recommended A; nothing to amend) If any answer differs from the recommended option, amend "The rule", every AC, every Task, the triggers table, "Surfaces this story does
        NOT change" and the Policy-meaning note that carry the old answer BEFORE any code, and grep the file for the old wording
        ([[feedback_re_rank_options_after_validate_findings]]). DL3 (B): re-run the AI-10-1 note for nominee marking and apply the template §0 gate (a
        ruled audience narrowed is the Panel's). DL4 (B): add the migration task (0180 shape) and its policy spec. DL5 (B): re-word AC4 and drop the
        restored-member confirm. DL6 (B), DL8 (B / C), DL9 (B), DL10 (B): each changes AC8 / AC3 / AC7 / AC6 — and DL6 (B), DL10 (B) add a confirm.
        Re-read the Policy-meaning note against the DL5 / DL7 / DL8 answers.
  - [x] 0.2c (→ SENT 2026-12-19, see Completion Notes; WRITTEN 2026-12-19 and committed ALONE `0eb34918` — `trustee-panel-routing-note-2026-12-19-3-14b-removed-member-three-confirms.md`: Q1 DL5 + the "renewal steps" contingency, Q2 DL7, Q3 DL8; ⛔ SENT — BigDev sends, and "sent" is recorded only when BigDev says so; ⛔ answered; no new member words — the only Hindi is the existing *"अब उपलब्ध नहीं"*, shown to BigDev in the session, ⛔ a Hindi read recorded) For every NON-BLOCKING confirm BigDev keeps (DL5's restored-member cost, DL7, DL8; DL6 (B) / DL10 (B) if chosen; the DL5 build-note
        contingency): ONE routing note from `trustee-panel-routing-note-TEMPLATE.md` (§0 first — plain question, the one fact, options with an honest
        cost each, evidence last), committed after `-613`; show BigDev the Hindi member lines first ([[user_bigdev_reads_hindi_member_copy]]). The note
        is "SENT" only when BigDev says so ([[feedback_shown_to_panel_means_sent]]). Build meanwhile — nothing is reachable before Row 66.
  - [x] 0.3 (DONE 2026-12-19, recorded in `-613` item 5: §8.4 consistent in rule; §8.4a ~:216 access not yet ended; nothing on messages to a removed person) Re-read the Niyamavali (§8.4, §8.4a, §8.7, §8.8, R10(B), and a search for news / survey / notice / reminder / निष्कासन / termination) and record
        the result in the decision entry (at validate: §8.4 consistent in rule; §8.4a (~:216) — access not yet ended in the system; nothing on
        messages to a removed person).
  - [x] 0.4 (DONE 2026-12-19 — `f94eae6d`, committed ALONE; ⚠ the id is `-613`, not `-591`: `-591` is Story 14.5's ratified entry) Decision entry `2026-12-19-613` (author-commit) — DL1–DL10; DL5 as built to the as-put option text (*"builds `-584` item 3's build note
        ('the 3.8 renewal steps', session text, ⛔ as put) to the as-put option text — `-584` not edited"* — ⛔ "narrows"); OUR readings ("The rule");
        the Policy-meaning sentence quoted from `-584` with its true status (the session's AI-10-1 sentence); the Niyamavali result; the confirms
        routed (*"routed, unanswered"*); "Not decided here" (AC10's list) — written FIRST, committed ALONE (`governance(3.14b): …`). Anchor the insert
        on `^### Decision ` with `re.M` (the preamble quotes the heading); try the write first, ask once if refused
        ([[project_decision_log_writes_user_inserted]]).
  - [x] 0.5 (DONE 2026-12-19 except the two "if routed" items, ⛔ written because the note was ⛔ SENT then — written 2026-12-19 after the send, see Completion Notes: Row 66 leg (h) and the Row 67 leg for DL5 — each is added only once BigDev says the note went out. Written: `3.14-N5` and `3.19-CR2-W4` dated lines, NEW `3.14b-D1` / `3.14b-D2` in a governance section of `deferred-work.md`, the Row 66 correcting line with the (f) re-read — Story 3.19 changed the status presenter / view-model and ran its own pass, which names none of (f)'s screens; whether it re-opened (f) is ⛔ decided, BigDev's — and the `3-14b` row-block dated line.) Dispose every row of "Everything this landing triggers" that says "Task 0.5": the `3.14-N5` in-progress line, NEW `3.14b-D1` and `3.14b-D2`
        (owner + trigger), the `3.19-CR2-W4` line, the Row 66 correcting dated line (+ leg (h) if routed), the Row 67 leg if routed, the `3-14b`
        row-block dated line. ⛔ "built" or "Closed by" before landing ([[feedback_record_unattested_no_backfill]]).
  - [x] 0.6 (DONE 2026-12-19 — `epics.md` 2185, between 3.14a and 3.15; ⛔ built, ⛔ landed) Add the **Story 3.14b** block to `epics.md` after the Story 3.14a block, before `### Story 3.15` (this story's ACs, summarised; the
        renewal half built as the as-put "renewal reminders" — `-613`).
  - [x] 0.7 (DONE 2026-12-20 — ledger `2026-12-20b`; row `ready-for-dev → in-progress`; committed alone) Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; read first, guard on size, verify `yaml.safe_load`
        and the row count); row `ready-for-dev → in-progress`. `records(3.14b): …` committed alone.

- [x] **Task 1 — The ONE predicate** (AC: 1, 9)
  - [x] 1.1 `packages/domain/src/member/moderation/removed.ts` (NEW): `notRemovedSql`, `isMemberRemoved` — the constants from `./status.js`, inner alias
        `rm_e`, a header naming `-584` Q3 A, the event-type filter rule, the fold-equivalence argument and the leaf import rule. Re-export from
        `member/moderation/index.ts`.
  - [x] 1.2 `packages/domain/tests/integration/member/moderation-removed.spec.ts` (NEW): AC1 (a)–(h) + the set-form leg; (g) as superuser, parity
        only on (a)–(f), (h). Seed moderation as legal raw `events_log` inserts (suspend THEN terminate; `event_version` contiguous per stream) — NO
        domain spec drives the real writer (`moderateMember` needs a provisioned dwell policy or an immediate-termination reason, `write.ts`
        ~:267-297; only the API spec `member-moderation.spec.ts` drives it over HTTP). ⚠ `seedMember` writes no events (`_helpers.ts` ~:393-405), so
        the `lock-in-expiry.spec.ts` form `(SELECT max(event_version)+1 …)` inserts NULL — use `COALESCE(max(event_version), 0) + 1` (the
        `apps/api/tests/integration/_death-report-fixture.ts` `moderate()` shape ~:304-312). For (f) append a raw `member.moderation.appeal-filed` row
        (its registry entry: `member/events.ts` ~:414).

- [x] **Task 2 — News and survey dispatch** (AC: 2, 3, 9)
  - [x] 2.1 `news-blog/audience.ts`: import `notRemovedSql` from `../member/moderation/removed.js`; the sibling conjunct in both arms (inline the call —
        ⛔ a local wrapper: 3.14a R1-P1); header + doc lines (AC9).
  - [x] 2.2 `surveys/read.ts`: the same on both paths; the "ONE AUTHORITY" list (AC3).
  - [x] 2.3 Legs (AC2, AC3) beside 3.14a's in `news-blog.spec.ts`, `news-blog-state-audience.spec.ts`, `surveys.spec.ts` — seed BEFORE `enterAppScope`;
        the (d) / binding legs as superuser.

- [x] **Task 3 — Renewal reminders** (AC: 4, 5, 9)
  - [x] 3.1 `renewal-scheduler.ts`: the guard in step (3) after 3.14a's; `removed: string[]` on `RenewalTickResult` + initialiser; docs. ⛔ Change the scan,
        the pre-classification, the read order, the intake key, `RENEWAL_REMINDER_OFFSETS`, the `FeeRequiredReader` contract or 3.14a's guard.
  - [x] 3.2 `member-renewal-lifecycle.ts`: `removed` in the `getLogger().info` payload and the return object; header. Wrapper test: fixture, R15 leg,
        `toEqual`, the `captureLogs()` leg.
  - [x] 3.3 `packages/domain/tests/integration/member/renewal-removed.spec.ts` (NEW) — AC4 (a)–(f) ((f) as superuser) on the 3.14a harness (`renewal-death-report.spec.ts`;
        mind `3.14a-CR2-W1`: read the clock once, subtract 365 days from the same `now`, if you copy its helper).

- [x] **Task 4 — People who know me and nominee links** (AC: 6, 7, 9)
  - [x] 4.1 `known-people.ts`: `knownPeopleUserSql` / `isKnownPeopleUser`, `knownPersonAskableSql`; move the KNOWN-PEOPLE call sites AC6 lists (domain:
        ask, the ask charge, answer, the `known_people`-purpose match charge and positions — the purpose split; prompts' `caller`; API envelope — per
        route for the idempotent writes; the two list routes and the exits KEEP `isKnownPeopleCaller`, DL10); `listRequestsNamingMe`'s removed-caller
        rule; `assemble.ts` `hiddenWhileOpen` (the export follows the list) — grep
        `grep -rnE 'KnownPeopleCaller|knownPeopleCallerSql|knownPersonEligibleSql|NomineeLinkAnswerer|nomineeLinkAnswererSql' packages/domain/src apps/api/src`
        (⚠ `-E` — a bare `\|` searches for a literal `|`) and list every hit in the Debug Log with "moved", "kept — nominee links / `nominee_link`
        purpose (DL3)" or "kept — lists and exits (DL10)"; the two namer-side conjuncts (~:666, ~:719); `namedUnavailableSql` (DL7) and its four
        callers; docs (incl. the `purpose` doc, ~:337).
  - [x] 4.2 `nominee/member-links.ts`: the conjunct IN `nomineeLinkAnswererSql` + docs (AC7, DL9 (A) — the export follows). ⛔
        `chargeNomineeLinkResolve` / `resolveNomineeLinkTargets`.
  - [x] 4.3 Legs (AC6, AC7) in the homes AC6 / AC7 name — domain legs for the gated acts; API legs for the ask / answer refusals, the idempotent
        replay, the lists' 200 (and the hidden `asked` rows), the prompts 200 and the remove / withdraw exits; the purpose-split legs; the two export
        legs; suspended controls as EVENTS.

- [x] **Task 5 — Peer mesh** (AC: 8, 9)
  - [x] 5.1 `peer-mesh-read.ts`: the conjunct + doc; `peer-mesh-request.ts`: the fallback's second meaning in the `readPeerMeshRequestEligibility` doc
        (no code change under DL4 (A) — the fallback already returns `peer_not_eligible`); `payload.ts:61-65` amended (AC8).
  - [x] 5.1b `peer-mesh-reply.ts` (DL6 (A)): the `listOpenPeerRequestsForMember` conjunct; `readPeerRequest`'s `inWindow: false` for a removed
        neighbour (the detail route and `prepareSave` key on it); `lockForWrite`'s `PeerRequestNoLongerOpenError` under the locks; the visibility doc.
  - [x] 5.2 Legs (AC8): both snapshots; the send-time `no_target:peer_not_eligible` + replacement on a FRESH ping (the `exclude` arm planted, the `.filter`
        dropped); the label-coverage test's new case and renamed title; the WA reminder recheck (`skipped_recipient_ineligible`); the reply path (list
        hidden; save / submit refused on the member AND helpline routes); suspended / restored controls as EVENTS (+ the SW23 fixture's event); the
        binding as superuser.

- [x] **Task 6 — The fence, proofs and gates** (AC: 1–9)
  - [x] 6.1 `apps/api/tests/unit/moderation-removed-fence.test.ts` (DL2 (A)) — run at the pin; hits and counts in the Debug Log.
  - [x] 6.2 Every new leg run against a mutant of the code it protects; say "proven RED" only for legs actually mutated
        ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). Mutants: the conjunct removed from ONE site at a time (news ×2, survey ×2, renewal,
        each known-people user-gate site, known-people askable ×2, namer-side ×2, `namedUnavailableSql`, nominee answer gate, peer mesh, the reply
        path's list and its lock); the predicate's Pariwar binding broken (`` sql`rm_e.pariwar_id` `` — a tautology, `pariwar_id` is NOT NULL) — RED
        only on the superuser legs (AC1 (g), AC2 (d) / (f), AC3's binding legs, AC4 (f), AC8's binding leg); the MEMBER binding broken (`rm_e.stream_id = rm_e.stream_id`) — RED on AC1 (h); `ORDER BY … ASC` — RED on AC1
        (c); the type filter widened to `LIKE 'member.moderation.%'` AND dropped entirely — each RED on AC1 (f); the `COALESCE` dropped (NULL excludes
        every unmoderated member) — RED on the AC1 set-form leg and on every AC2–AC8 control member (a NULL conjunct drops the row; `isMemberRemoved`
        must read the raw value so a NULL fails loudly, ⛔ coerce it to `false`); the predicate reading `suspended` too (RED on every suspended control
        — seeded as EVENTS); the renewal guard moved BEFORE the death guard (RED on AC4 (d)); the renewal guard hoisted out of the offset match (RED
        on AC4 (c)); the lists / exits gated too (RED on the DL10 legs); the purpose split dropped (RED on the DL3 nominee-match legs); the export's
        `listed` kept on the old SQL (RED on the DL9 leg); `readPeerRequest`'s `inWindow` left unchanged (RED on the detail-GET leg). ⛔ "pass the Column
        object" as a mutant — equivalent in a `.where()` (#83 (c)). `vitest -t` is a regex — a name with `(a)` matches nothing
        ([[project_vitest_t_filter_regex_false_green]]).
  - [x] 6.3 (AC1, DL1) `EXPLAIN (ANALYZE, BUFFERS)` of the news `members-all` query with BOTH conjuncts at ≥ 10k `active` members in one Pariwar, each with
        a realistic stream (≥ 15 events; ≥ 100 moderated, some restored), as the superuser inside `SET LOCAL app.pariwar_id` (the worker's posture), on
        `postgres:16.16`; and the known-people match under `twt_app` (the API's posture). ⚠ The COMMON case is a member never moderated: `event_type`
        is in no index, so the backward scan reads the WHOLE stream — record per-member buffers for UNMODERATED members at stream lengths 15 and 60.
        Record both in the Debug Log. The candidate index, only with evidence (a migration then needs its own Task and BigDev's yes): `CREATE INDEX …
        ON events_log (pariwar_id, stream_id, event_version) WHERE event_type IN ('member.moderation.suspended', 'member.moderation.terminated',
        'member.moderation.restored')` (`event_type` is `text` — no cast, so the PG 16.16 leakproof trap does not apply).
  - [x] 6.4 The N1 fence (`erasure-and-death-report-fence.test.ts`) passes UNEDITED; the domain UNIT suite passes (the barrel import cycle); `typecheck` in
        domain, jobs, api; lint per package cwd ([[project_eslint_config_per_package_cwd]]).
        ⭐ RESULT (recorded by code review R1-P3, 2026-12-20; re-run after the round-2 patches the same day — the 2026-12-20 build run recorded none; the N1 fence
        and `ci:local` 42/44 under 6.1 / 6.5 are the earlier evidence): `erasure-and-death-report-fence.test.ts` 26/26 UNEDITED + `moderation-removed-fence.test.ts`
        12/12 (run once, after round 1; no API file changed since); domain UNIT suite (`vitest run --exclude 'tests/integration/**'`, `DATABASE_URL` unset) 257 files,
        4828 passed, 2 skipped, BOTH times; `typecheck` rc 0 in `packages/domain`, `apps/jobs`, `apps/api` after round 1 and in `packages/domain` again after round 2
        (the only package the patches touch); `eslint` rc 0 on every file the patches touched, all in `packages/domain` (the api and jobs files were linted after round 1
        only, ⛔ changed since). Live DB (`twt-3-14b-pg` :5491): the 13 integration files around the patches 211 passed.
  - [x] 6.5 (RUN 2026-12-20 at `9f445cb9`'s tree on a FRESH `twt-3-14b-pg`: 42/44 — two reds, both outside this story's files, both green alone; see Completion Notes) `ci:local` on a fresh dedicated container (`postgres:16.16-alpine`; known machine-load reds: [[index_ci_and_db_tests]]); the friction-budget gate
        may need a "Story 3.14b disposition" block ([[project_friction_budget_baseline_ratchet]]). GitHub `ci.yml` on the PR tip is the judge;
        `code-escrow-mirror` is red on every push ([[project_code_escrow_mirror_red_on_every_push]]).

- [ ] **Task 7 — Landing and records** (after code review, 3.14 / 3.14a practice)
  - [x] 7.1 (LANDED 2026-12-23: the branch was already on origin; PR #409; `scripts/land.sh 409`, dry run first; `047ca6639..caea74c85`) First push with an explicit refspec (`git push -u origin story/<key>:refs/heads/story/<key>` — no upstream; [[project_story_branch_upstream_is_main]]);
        PR; land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]).
  - [x] 7.2 (written 2026-12-23, ledger `2026-12-23a`, after the main run 51308855224 finished 44/44) Records AT landing only (AC10 "Landing only").

### Review Findings

Code review round 1 — 2026-12-20 (`bmad-code-review 3.14b`, code paths only: `git diff 23466be5..HEAD -- apps packages scripts`, 36 files, +1854 / −58),
reviewed tip `e414b8992`. All three layers completed (Blind Hunter 17 raw, Edge Case Hunter 6 raw, Acceptance Auditor 6 raw + the AI-6-5 family
verdicts). After de-duplication and reading the code at each location: **1 decision-needed, 3 patch, 2 defer, 16 dismissed.** No AC is violated in
the BUILT behaviour; the six readers all call the one predicate, a suspended member is unchanged on every one, and every `-613` DL / `-618` answer is
built as ruled. Family verdicts (Auditor): 1, 2, 3, 6, 12 covered by test / construction; 4, 5, 7, 8, 13 untouched; 11 matches the Policy-meaning
sentence; **9 — one gap (R1-P1, the removed reader's export); 10 — two closure-wording gaps (R1-P3).** Panel-routing gate (template §0) applied: nothing
here is the Panel's — R1-D1 is the story's own AC6 "ask BigDev" clause, and R1-P1 applies an author-ruled rule (`-334` / `-335` call 1 — author-commits, NOT Trustee-ratified — and `-399` call 2 for the nominee export) to a second side.
Dismissals worth knowing (each traced, not assumed): the `nominee_link`-purpose match, the lists a removed member still reads, the exits and the
nominee marking are `-613` DL3 / DL10 as ruled; an already-texted ping to a since-removed neighbour is DL6 A as ruled (no replacement is specified; it
waits like a neighbour who never replies); an open `asked` row to a since-removed named person stays `asked` until its lapse exactly as for a
withdrawn or reported-dead named person (DL7 is about ACCEPTED links); the submitted-retry now reads `no_longer_open` first — still an error either way
and identical to the window check above it; the per-row `events_log` subquery's cost is the EXPLAIN-at-10k in Debug Log 6.3.

- [x] [Review][Patch][Medium] R1-D1 (RESOLVED 2026-12-20, BigDev: "1" = option (a), accept the as-of reading; now a patch: the dated line in `-613` committed ALONE first, then the restore-before-day-30 leg) — The export's `hiddenWhileOpen` was built as "removed AS OF the window's end (or now while open)", a departure from AC6's
  "the removal event's date", and `-613` does not name it. AC6 says: *if that shape does not fit, record the departure BY NAME in `-613` and ask BigDev.* The
  code (`known-people.ts` `getKnownPeopleForExport`: `notRemovedSql(..., { asOf: LEAST(k.asked_at + window, kp_now.at) })`; `removed.ts` gains the `asOf`
  option) reads a restore before day 30 as "the ask is back in the app, so the export names it" — the departure is sound but exists only in the Debug Log
  (Task 4) and Completion Notes "For BigDev (a)"; `.decision-log.md` `-613` has no `asOf` / `hiddenWhileOpen` text (the Auditor grepped), and no leg pins the
  restore case that justifies it (`data-export.spec.ts` has removed-while-open, removed-after-the-lapse, suspended). BigDev's, ⛔ the Panel's (an engineering
  reading of a window under `-334` / `-335` call 1 — nothing a person is newly owed). **(a) Accept it (recommended):** one dated line in `-613` naming the
  as-of reading and why (governance entry committed ALONE, before any further code), plus one restore-before-day-30 leg in `data-export.spec.ts` that
  fails if the as-of is replaced by the removal event's date; cost: the export of a restored member's ask differs from the AC's literal text, recorded.
  **(b) Rebuild to the AC's literal "the removal event's date":** cost: an ask a restore brought back in the app is exported as `ended` — the export hides
  what the app shows; plus a rewrite of `getKnownPeopleForExport`, the `asOf` option and three legs. R1-P1 follows whichever is chosen (same instant).
- [x] [Review][Patch][Medium] R1-P1 — A REMOVED reader's own DPDP export still names the namers of the open asks the app now hides from them (family 9 gap;
  Completion Notes "For BigDev (b)"). `listRequestsNamingMe` hides every still-open request naming a removed reader (`known-people.ts`, the
  `named_member_id` conjunct), but `getKnownPeopleForExport` computes `otherRemovedWhileOpen` for the OTHER member only, so `hiddenWhileOpen`
  (`assemble.ts` ~:504-506) is false for the reader's own removal and the row exports as `asked` WITH the namer's name — the export reveals what the list
  withheld, against `-334` / `-335` call 1 ("the export follows the list"), and the nominee export (DL9 A) DOES follow its list, so one member's two exports
  follow different rules. Fix: add the reader-side flag (the same `notRemovedSql` read as of the same instant on `named_member_id`, folded into
  `hiddenWhileOpen` for `namedBy` rows) + a `data-export.spec.ts` leg (removed reader, open ask → `ended`, no namer name; suspended reader control) with a
  mutant. [`packages/domain/src/member/known-people.ts` ~:909-935, `packages/domain/src/data-export/assemble.ts` ~:504-506, `packages/domain/tests/integration/data-export/data-export.spec.ts`]
- [x] [Review][Patch][Low] R1-P2 — Four comments are now false or garbled (AC9: "comments that are now false corrected"). (1) `nominee/member-links.ts` ~:371,
  `nomineeLinkAnswererSql` — "so a member who could be MARKED can always answer" is contradicted two lines below by the DELIBERATE text (a removed member can
  be marked and cannot answer); (2) `claim/peer-mesh-request.ts` ~:169-170 — "a future conjunct of the gate crashes the send — a test pins that the five labels
  cover today's predicate" now sits above the paragraph saying a removed neighbour matches none of the five and is the fallback's SECOND meaning; reword to say
  what the test pins now; (3) `claim/peer-mesh-reply.ts` ~:206-209 — the `inWindow` JSDoc reads "AND the neighbour is ⛔ removed" (inverted: it is true only when
  NOT removed), and `readPeerRequest` / `lockForWrite` say "repeats the check under the locks" while the moderation writer takes none of those locks (the
  unlocked-writer residual is recorded in `removed.ts`'s header — point to it); (4) `claim/peer-mesh-read.ts` ~:507-512 — the "⚠ Recorded, ⛔ changed:" sentence now
  carries the 3.14b exception mid-sentence and no longer parses; split it. Comment-only, no behaviour change.
- [x] [Review][Patch][Low] R1-P3 — Two closure-wording gaps in the story record (family 10). (1) Completion Notes say "each leg has a suspended control seeded as an
  EVENT"; there is none on the news `state` arm (AC2 e, f) or the survey geo path (the AC did not ask for one) — read "each reader's main leg", or add the two
  controls; (2) Task 6.4 (domain unit suite, `typecheck` in domain / jobs / api, lint per package cwd) is ticked `[x]` with no recorded result — record the
  commands and their results (or cite the `ci:local` 42/44 jobs that ran them, by job name).
- [x] [Review][Defer] R1-W1 — The comment stripper in the new fence (`moderation-removed-fence.test.ts:33`) opens a "comment" at any `/*`, including inside a string
  literal such as `'packages/*/src'`, and swallows code up to the next `*/`, so a planted terminate copy after such a string would not be counted; it also scans only
  `.ts/.tsx/.js/.mjs` under `*/src` (a SQL migration or view spelling the literal is outside it). [`apps/api/tests/unit/moderation-removed-fence.test.ts:33`] — deferred,
  pre-existing: the same one-line `stripComments` is copied in four sibling fences (`family-account-reach-fence`, `known-people-number-fence`,
  `erasure-and-death-report-fence`, plus `missed-cycle-non-aggravation`'s variant); the real tree has no hit it hides today (grepped: the only spellings are the
  allow-listed files); the fence header already says "a TEXTUAL tripwire". A shared string-aware helper is the fix, once, for all of them
  ([[feedback_no_premature_package]]: a second consumer exists, so this is now extractable).
- [x] [Review][Defer] R1-W2 — A news / survey push already queued before a member is removed is still delivered: the removed predicate chooses the AUDIENCE at
  resolve time; nothing rechecks at send (`channels/dispatch.ts` is "the single suppression boundary" and suppresses no delivery already addressed). Same posture
  as 3.14a's death conjunct (landed) and `-618` Q3 A ("only the pushes stop"); a removal in the minutes between publish and the per-member send still gets the
  push. [`packages/domain/src/news-blog/audience.ts:139,216`, `packages/domain/src/surveys/read.ts:318,359`] — deferred, pre-existing design: a send-time recheck is a
  dispatch-boundary change shared with the death guard, not this story's six readers.

**Patches applied 2026-12-20 (BigDev: "1" — apply every patch; all UNCOMMITTED at the time of writing):**
- R1-D1 — `.decision-log.md` `-613`: a dated line (as-of reading named as the AC6 departure; the reader side; what it does not cover). Governance FIRST — commit it ALONE before the code. The restore leg: `known-people.spec.ts` "the as-of reading" (domain) + the `data-export.spec.ts` Namer E case.
- R1-P1 — `known-people.ts` (`selfRemovedWhileOpen` on `KnownPeopleExportRow`, SQL `self_not_removed_while_open` read as of the same `openEnd`, true only on a row naming the exporter), `assemble.ts` (`hiddenWhileOpen`); legs: `known-people.spec.ts` "the export row, other side", `data-export.spec.ts` (reader removed / restored / suspended / removed-after-lapse + namer restored). Mutants, each actually RUN and RED: M1 drop `|| l.selfRemovedWhileOpen` — the export leg; M2 as-of ignores a restore (the event-date reading) — both as-of legs AND the export leg; M3 `selfRemovedWhileOpen` true on a `named` row — the row-level leg; M4 `openEnd = now` only — the existing `otherRemovedWhileOpen` leg, the row leg and both export legs. The three source files restored from copies after each (diff verified).
- R1-P2 — four comments (`member-links.ts`, `peer-mesh-request.ts`, `peer-mesh-reply.ts` ×2, `peer-mesh-read.ts` — the 3.14b exception is now its own bullet). Comment-only.
- R1-P3 — the Completion Notes sentence corrected in place; Task 6.4's result recorded (above).
- Not run: `ci:local` after the patches (the two reds recorded under 6.5 stand; GitHub `ci.yml` on the PR tip is the judge); the API integration suites (no API file changed in the patches).

**Code review round 2 — 2026-12-20** (`bmad-code-review 3.14b` re-run over the round-1 patch diff: `git diff HEAD -- apps packages scripts` at `e414b8992`, 8 files, +144/−14, plus the `-613` dated line; all three layers completed). 0 decision-needed, 6 patch, 0 defer, 12 dismissed. BigDev: *"apply all the findings"*, all applied the same day, UNCOMMITTED. Verified before applying: the `removed.ts` header records the WRITER's race, not a reader's check-then-write window — the comment pointed at the wrong residual.
- [x] [Review][Patch][Medium] R2-P1 — The as-of legs were VACUOUS for an open request (Blind; Edge #5): with `asOf = now` an as-of read equals a plain read, so deleting the `asOf` option left the "as-of reading" legs green. Added the closed-window legs — removed IN the window and restored only AFTER it closed ⇒ `ended`, for the other member AND the exporter (`known-people.spec.ts` "…on a CLOSED window"; `data-export.spec.ts` cases G, H) — plus F (removed in the window, never restored, now lapsed) and I (a removed reader's ACCEPTED link keeps its name and state). Mutants RUN and RED: the export's `asOf` dropped (M5 other side, M5b reader side — the closed-window legs, ⛔ the open ones); `hiddenWhileOpen` without the answered/state guard (M6 — case I and two older legs); without `lapsed` (M7 — case F and two older legs); `selfRemovedWhileOpen` on a `named` row (M3). [`packages/domain/tests/integration/member/known-people.spec.ts`, `packages/domain/tests/integration/data-export/data-export.spec.ts`]
- [x] [Review][Patch][Low] R2-P2 — The export leg seeded inside the case loop under `enterAppScope` (Auditor F8; `_helpers.ts` says seed BEFORE entering scope) and asserted `state != 'ended'`. Rewritten: seed every case, enter scope once, then export per case; each case pins its exact state (`asked` / `lapsed` / `accepted` / `ended` + `respondedAt: null`). Seen GREEN before any mutant (11/11, 42/42).
- [x] [Review][Patch][Low] R2-P3 — `peer-mesh-reply.ts`: the "unlocked-writer residual is recorded in `removed.ts`'s header" pointer was wrong (Blind, Auditor F5) — the header records the writer's terminate-after-restore race. Reworded to say what is true (a termination committing after the check and before the save is not excluded) and to cite `-613` item 8 (d) and the header for the writer's own race. [`packages/domain/src/claim/peer-mesh-reply.ts`]
- [x] [Review][Patch][Low] R2-P4 — `peer-mesh-read.ts`: "the last conjunct below" was brittle (Blind) — now "a conjunct below"; `removed.ts`: the `opts.asOf` JSDoc named only the namer (Auditor F6) — now the other member or the exporter.
- [x] [Review][Patch][Low] R2-P5 — The `-613` dated line (uncommitted, edited in place): says "author-commits, NOT Trustee-ratified" and cites `-399` call 2 for the nominee export (Auditor F1, F4); states the SHAPE in full — `asked` / `lapsed` and never answered, `ended` stays `ended`, accepted / declined and the exporter's own `named` rows unchanged (F2); the legs counted by what they pin (F3).
- [x] [Review][Patch][Low] R2-P6 — Story record: the Review Findings preamble said "ratified rule" for two author-commits (F1); AC6 carries a pointer that its "removal event's date" is the superseded reading (F7); Task 6.4's RESULT line corrected — eslint scope was all `packages/domain` for the patches, and what ran when is stated (F9). F10 (the commit order — the `-613` line ALONE before the code) is kept as the plan below.

Dismissed in round 2, each traced: a removal at exactly `asked_at + 30 days` counts as "while open" (`<=`) — a same-microsecond tie, unreachable in practice; `occurred_at` vs `event_version` disagreeing inside the as-of read — needs two concurrent uncommitted writers on ONE member's stream, the writer's recorded unlocked race (`-613` item 8 (d)); a NULL flag fails open — `COALESCE(…) <> constant` cannot be NULL and the member id is a typed non-null parameter, so a throw would be dead code with no leg that could reach it; the flag computed on every row — a small correlated read capped by a member's links, and gating it in SQL would leave the `!asNamer` guard and mutant M3 equivalent; the `::uuid` cast asymmetry (a nit; `other` and `k.pariwar_id` are uuid columns); the export withholding the namer's name from a removed reader as "a legal / DPDP-access choice" — it is the author's own `-334` / `-335` call 1 applied to the second side, ⛔ a new disclosure, and the nominee export (`-399` call 2, DL9 A) already reads the same (recorded in the `-613` line); test-title length, mixed clocks (the sibling legs do the same), the `inWindow` JSDoc and the nominee-export claim (both verified in round 1); a removed reader whose namer is also removed or claim-filed, and a `named`-list JSON leg (low; the row leg pins `named`).

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | Today | This story | Preserve |
|---|---|---|---|
| `packages/domain/src/member/moderation/removed.ts` (NEW) + `moderation/index.ts` (UPDATE) | — | the ONE predicate | leaf imports |
| `packages/domain/src/news-blog/audience.ts` (UPDATE) | state + death conjunct | + the removed sibling, both arms; docs | 3.14a's conjunct and comments, literal qualifiers, fail-closed, no `.limit()`, the suspension sentence |
| `packages/domain/src/surveys/read.ts` (UPDATE) | the same | + the sibling, both paths; "ONE AUTHORITY" list | `isMemberInSurveyAudience`, the in-memory lift, the re-declared state list |
| `packages/domain/src/member/renewal-scheduler.ts` (UPDATE) | death guard in step (3) | + removed guard after it; `removed` | everything 3.14a's file table listed |
| `apps/jobs/src/member-renewal-lifecycle.ts` + wrapper test (UPDATE) | `deathReported` reported | + `removed` | alarm kinds, no-op sink |
| `packages/domain/src/member/known-people.ts`, `known-people-prompts.ts`, `apps/api/src/modules/known-people/handlers.ts` (UPDATE) | one user gate (one envelope check for four writes), one target predicate, one contact-match endpoint for two purposes | the compositions; a per-route gate in `idempotent()` (DL10); the purpose split (DL3); namer-side and removed-caller conjuncts; `unavailable` | `idempotent()` order (caller check → claim → stored result — #76 (a)), the ONE 403, the shared rate-limit COUNTERS, the erasure path, the lists and exits open, the `nominee_link` purpose |
| `packages/domain/src/data-export/assemble.ts` (UPDATE) | `hiddenWhileOpen` knows only a namer's claim | + the namer's removal while open (AC6) | the strict export sections — a domain row field only |
| `packages/domain/src/nominee/member-links.ts` (UPDATE) | answerer SQL with three users | + the conjunct in place — all three follow (DL9 (A)) | marking / resolve (DL3) |
| `packages/domain/src/claim/peer-mesh-read.ts`, `peer-mesh-request.ts` (doc), `packages/validity-service/src/payload.ts` (comment) (UPDATE) | AI-7-2 forbids moderation here | the conjunct; AI-7-2 amended by name | the five labels, the nominee match, `standingReportNamesSql` |
| `packages/domain/src/claim/peer-mesh-reply.ts` (UPDATE) | visibility = texted + owner | the list conjunct; `inWindow: false` and `PeerRequestNoLongerOpenError` for a removed member (DL6 (A)) | PM11's one indistinguishable not-found, the lock order (claim → ping → reply), answers submitted before removal |
| Specs (UPDATE) + `moderation-removed.spec.ts`, `renewal-removed.spec.ts`, `moderation-removed-fence.test.ts` (NEW) | — | the legs | existing legs |

### ⛔ Do not touch (each is fenced or ruled; a reviewer treats a change here as a finding)
- `assignable-roster.ts`, `deriveIsValid` / `deriveIsAssignable` / `VALID_STATES`, the niyamavali `member_state_in` operator, the five `TERMINAL_STATES`
  Sets — AI-7-2 STANDS for them (`-584` item 3).
- Any SUSPENSION check anywhere (`-584` Q3 A: a suspended member is unchanged).
- `member/directory-read.ts` `NOT_UNDER_SANCTION` and its action-row source; `member/overlay.ts` (account-frozen).
- `claim/death-report.ts`, 3.14a's conjuncts and guard, `deathReported`'s meaning; the N1 fence's allow-list.
- `apps/jobs/src/scheduler/moderation-notify.ts` — the member's OWN termination notice must still be sent; the new predicate never reaches it.
- `packages/channels/src/dispatch.ts` and the `suppression:` deps (C2-D4 / Row 40 — 3.14a DL4's reasoning holds); the contribution loop (`3.14b-D1`).
- The 6.38 / withdrawal / erasure paths; the lock-in expiry tick (DL4 A of 3.14 — a removed member's lock-in still ends).
- The export's section shapes / keys (`data-export` contracts — only `hiddenWhileOpen` and the `listed` SQL change); the known-people lists' and
  exits' gate (DL10 (A)); the in-app read surfaces (DL8 (A) — `3.14b-D2`); the mobile app; the sign-in path and `termination_access_block` (a
  Panel flag).
- `members.state`, the reducer, the event registry, payload schemas.

### Facts already established (do not re-investigate)
- Moderation: `events_log` fold, no column (`member_moderation_actions.ts:3-12`); legal arms `status.ts` ~:50-66; the writer appends the event via
  `projectMemberState` then inserts the action row, one transaction, NO advisory lock (`write.ts` ~:306-345; 3.13 R3-W3); `members.state` unchanged
  (`from_state = to_state`, `write.ts` ~:300-313).
- Existing single-member reader: `getCurrentMemberModerationOverlay(db, memberId)` (`overlay.ts` ~:150 — binds `stream_id` only, no Pariwar) — used by
  `claim/intake-door.ts` (its `removed` refusal) and `member/identity-validation.ts` (~:241, ~:579, ~:832; ~:120 is the pure
  `identityValidationIneligibility` check on `facts.moderationStatus`).
- Only ONE production writer appends the three moderation events: `member/moderation/write.ts` ~:310 (no seed, migration, erasure or script
  writes them; `events_log` rejects UPDATE / DELETE).
- Sign-in: `termination_access_block` is `state: 'off'`, fails open; a removed member signs in normally today ("Why this exists").
- The jobs pool is the BYPASSRLS service login in production (`apps/jobs/src/boot.ts:12`); `withPariwarScope` sets only `app.pariwar_id`. Readers 1, 2, 6
  run there — the predicate's `e.pariwar_id = <caller's pariwar column>` is the ONLY tenant guard there. `events_log` is already read by both pools.
- Peer-mesh label lockstep: `PEER_MESH_REQUEST_REPLACEABLE_REASONS` (`schema/claim_peer_mesh_pings.ts` ~:68-76) and `PEER_MESH_REQUEST_DETAIL_PATTERN`
  (~:97-98) already include `peer_not_eligible`; `readPeerMeshRequestEligibility` returns it when no listed reason matched (~:211).
- `getPeerMeshCandidateSnapshot` (`peer-mesh-read.ts` ~:93-125) has no production caller — ⛔ edit it.
- Reply path: `recordPeerMeshResponse` (`peer-mesh-persist.ts` ~:270) ← `savePeerAnswer` (`peer-mesh-reply.ts` ~:426, ~:542) ←
  `apps/api/src/modules/claims/claims.peer-request.handlers.ts` (member + helpline routes, ~:236, ~:311, ~:385); every write goes through
  `lockForWrite` (~:402-419), which already throws `PeerRequestNoLongerOpenError` outside the answer window — DL6 (A) reuses it.
- Delivery: news / surveys fan out through `fanOutAlert` with env-gated real providers (`boot.ts` ~:803-812, ~:1008, ~:1017); renewal reminders go to a
  no-op sink; peer asks are SMS.
- `project-context.md` does not exist; persistent facts are `_bmad/custom/bmad-create-story.toml`; the review checklist is
  `_bmad/custom/load-bearing-invariant-checklist.md` (families 3 tenant boundary, 9 deliberate-vs-oversight, 10 closure honesty, 11 AI-10-1 apply).

### Existing patterns to reuse (do not reinvent)
- `member/identity-validation.ts` ~:733-738 — the latest-moderation-event SQL (the predicate's shape).
- 3.14a's legs: `news-blog.spec.ts` ~:363-377 (BYPASSRLS leg (d); the block starts ~:296), `news-blog-state-audience.spec.ts` ~:248-253, `surveys.spec.ts` ~:681-701,
  `renewal-death-report.spec.ts` (whole file), `member-renewal-lifecycle-wrapper.test.ts` ~:116-152 (R15) and ~:157-169 (the `captureLogs()` leg).
- Termination fixtures: `lock-in-expiry.spec.ts` ~:332-345 (raw, suspend then terminate), `claim/intake-door.spec.ts` ~:62-77 (`MODERATION` map +
  `seedMemberAt`, restore leg ~:131-132), `apps/api/tests/integration/_death-report-fixture.ts` ~:320 (`terminate(t, pariwarId, memberId)` — API side).
  There is no shared domain helper — a local helper per spec is fine; ⛔ export one from `src`.
- Shared helpers: `packages/domain/tests/integration/_helpers.ts` `seedMember` ~:393, `seedClaim` ~:432, `enterAppScope` ~:654.
- Fences: `apps/api/tests/unit/erasure-and-death-report-fence.test.ts` (the N1 shape), `known-people-number-fence.test.ts`.

### Traps recorded by earlier stories
- A lone `member.moderation.terminated` is an ILLEGAL transition — the overlay folds it as identity, so a "removed" fixture built that way is inert
  for the overlay but NOT for a latest-event SQL: always suspend first, and assert the pre-check with BOTH readers (AC1).
- A tenant leg under `enterAppScope` passes with the binding removed — run it as superuser (#83 (b)); EXPLAIN on the worker's posture.
- A refusal placed on a shared gate reaches every path that shares it (#79) — that is DL3, DL9 (the export) and DL10 (the API envelope's one
  check for four writes); list every call site you move.
- A suspended "control" seeded as a `member_moderation_actions` row only is INERT for this predicate (it reads events) — seed the EVENT.
- An idempotent route's step order: caller check → claim → stored result (#76 (a)); a removed member replaying an earlier key must get the refusal —
  add that leg to the known-people API route leg.
- Live specs run in parallel forks: scope ticks (`pariwarIds`), assert on THIS run's ids; never assert on the Day-0 marker (`3.19-CR3-W3`).
- Markdown `**…**` inside a JSDoc can close it ([[project_markdown_emphasis_closes_jsdoc]]); Prettier not enforced — hand-format.
- Since Story 14.7a (on `main`): `console` is BANNED in server source — `no-console`, `no-restricted-globals` and `no-restricted-properties` in
  `packages/eslint-config-twt/index.js` (~:173-183) cover `packages/domain/src` and `apps/jobs/src`; log through `getLogger()` (`@twt/logger`). The
  log fences (`apps/api/tests/unit/log-contract-fences.test.ts`, fence 4) forbid a top-level `message:` key in a log payload; `removed` is not a
  censored key (`packages/logger/src/censor-keys.ts`). Jobs tests read logs with `captureLogs()` (`apps/jobs/tests/_captured-logs.ts`, imported as `./_captured-logs.js`).
- ⚠ Rebase (Task 0.1 / Task 7.1): on 2026-12-20 this branch is 11 commits behind `origin/main` `23466be5` (all Story 11b.5c — no code overlap). Expect
  conflicts in the three newest-first ledgers only (`.decision-log.md` — the conflict shows main's `-617` (HEAD during the rebase) against this branch's `-618`; the result is `-618` above `-617`; `deferred-work.md`;
  `sprint-status.yaml`) — resolve branch-then-main with the `---` separator ([[project_rebase_ledger_conflict_separator]]), check every decision
  entry byte-identical, keep a backup branch. ⚠ Ledger letters now COLLIDE: `2026-12-20a` is both this branch's and main's (11b.5c), `2026-12-20d`
  both this branch's and row `3-19a`'s branch's. ⛔ relabel a committed line; a new line takes a letter free on EVERY ref (re-derive live), and the
  landing line names the collision.

### Project Structure Notes
- One new domain module (`member/moderation/removed.ts`), two new spec files (`moderation-removed.spec.ts`, `renewal-removed.spec.ts`), one new
  fence (`moderation-removed-fence.test.ts`); no route, contract, copy key, flag or migration (DL4 (A)). If 6.3's EXPLAIN demands an index, that is
  a migration — the next free number (`0241` at `origin/main` `23466be5`; re-derive live on every ref) — ask first.

### Previous-story intelligence (3.14a, landed 2026-12-13, PR #394)
- 3.14a left the exact hooks for this story (the sibling-conjunct notes, the `deathReported` doc, the survey header's extendable list). Its round 1
  flagged local wrappers around the shared fragment (R1-P1) — inline the call. Its round 2 asked for a control member on every (d) leg (R2-P2).
- Its Debug Log shows the working proof shape: red-first per leg, a numbered mutant table, EXPLAIN as superuser, `ci:local` on a fresh container.
- Commit titles: `records(3.14b): …`, `governance(3.14b): …`, `feat(3.14b): …` / `fix(3.14b): …` — governance and records each committed alone.

### References
- `.decision-log.md` `2026-12-12-584` (item 3 — Q3 A, the "removed" definition, the AI-7-2 supersession, the build line; Policy meaning), `-582`
  (DL4 A), `-587` item 9 (order — met), `-589` (item 4 narrowed `-582`, an author-commit — ⛔ this story's shape; item 5 and its Policy meaning
  for DL5's cost), `-590`; `-263` FQ9 / FQ10 (peer mesh a signal); `-127` cl.6 / `-128` (`termination_access_block` authorised, ⛔ flipped); `-581`
  (the worker's removed-person line — DL2, DL7); `-330` SW14 A / `-331` SC1 A (`unavailable`; a staff signal — DL7); `-399` call 2 (the export —
  DL9); `-588` Q3 A (a payment after a lapse — DL5).
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md` (Q3, ~:142-166; E2 ~:252-255).
- `_bmad-output/implementation-artifacts/3-14a-reported-dead-member-skipped-by-news-surveys-renewal.md` ("Coordination with row 3-14b", AC1–AC4, Debug Log).
- `_bmad-output/implementation-artifacts/deferred-work.md` `3.14-N5`; `docs/launch-gate-inventory/inventory-roster.md` Rows 66, 67.
- Niyamavali §8.4, §8.4a, §8.7, §8.8, R10(B).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 3.14b` (2026-12-20), in the story worktree.

### Debug Log References

**2026-12-20 — Tasks 1–6 (`bmad-dev-story 3.14b`, BigDev: *"rebase first"*).** Dedicated container `twt-3-14b-pg` (`postgres:16.16-alpine`, :5491,
240 migrations). Every new leg was run against a mutant of the code it protects; "RED" below means the leg named was ACTUALLY run against that
mutant and failed ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). The mutant runner refuses a run that prints no test summary (a
first batch passed a space-joined file list as ONE argument under zsh, matched no file and exited 0 — caught, re-run; none of those runs is counted).

*Task 1 — the predicate (`1c709ae2`).* `removed.ts` as "The rule"; the AC1 spec seeds legal suspend → terminate events (`COALESCE(max, 0) + 1`).
Mutants, each RED on: Pariwar binding → tautology — (g); member binding → tautology — (h) + set form; `ORDER BY … ASC` — (c), (e), (f), (g), (h),
set form; type filter → `LIKE 'member.moderation.%'` — (f); type filter dropped — (f); `COALESCE` dropped — (a), (g), (h), the fresh-id leg, set
form (`isMemberRemoved` throws on a NULL, ⛔ coerced); the predicate also reading `suspended` — (b) + set form.

*Task 2 — news and surveys (`172c8989`).* The sibling conjunct, inlined, in both news arms and both survey paths. Mutants (conjunct removed at ONE
site): news `members-all` — AC2 a; news `state` — AC2 e; survey fast path — AC3 a; survey geo path — AC3 state. Pariwar-binding tautology — AC2 d,
AC2 f, AC3 d, AC3 state-d (all superuser legs; the in-scope legs stay green, as #83 (b) predicts). Suspended mutant — AC2 b, AC3 b. COALESCE dropped —
34 legs incl. every 3.14a and 1.19 control member.

*Task 3 — renewal (`36dd2f60`).* Mutants: guard removed — AC4 a; guard moved BEFORE the death guard — AC4 d; guard hoisted out of the offset
match (`return 'done'` before the loop) — AC4 c, AC4 d; Pariwar binding — AC4 f; `removed` dropped from the info line — the captured-logger leg;
dropped from the worker's return — the R15 leg. ⚠ `3.14a-CR2-W1`: the new spec reads the clock ONCE per leg (P and the tick's instant), closing the
IST-midnight half; it keeps `yearBefore`'s calendar-year shift — P itself is computed by calendar years (`membership-year.ts` `setUTCFullYear`), so
the story's "subtract 365 days" would MOVE the reminder day whenever a 29 February falls inside the year. `3.14a-CR2-W1` itself is not touched
(BigDev's; the 3.14a spec is unchanged).

*Task 4 — known people and nominee links (`a8d598db`).* The gate grep (`-E`, `packages/domain/src` + `apps/api/src`), every hit classified:
- MOVED to the user gate (`isKnownPeopleUser` / `knownPeopleUserSql`): `askKnownPerson` gate; `chargeKnownPersonAsk`; `answerKnownPersonRequest`;
  `chargeContactMatch` for `purpose ≠ 'nominee_link'`; the prompts' `caller` column; the API envelope for `'ask'` and `'answer'`.
- MOVED to `knownPersonAskableSql`: `askKnownPerson`'s eligibility check; `matchedContactPositions` for `purpose ≠ 'nominee_link'`.
- KEPT — lists and exits (DL10): `removeKnownPerson`, `withdrawKnownPerson`, the API list route and requests route, the envelope for `'remove'` /
  `'withdraw'`.
- KEPT — nominee links / `nominee_link` purpose (DL3): `chargeContactMatch` and `matchedContactPositions` for `purpose: 'nominee_link'`;
  `nominee/member-links.ts` `chargeNomineeLinkResolve` (`isKnownPeopleCaller`) and `resolveNomineeLinkTargets` (`knownPersonEligibleSql`).
- EDITED IN PLACE (DL9): `nomineeLinkAnswererSql` — its three users follow (`isNomineeLinkAnswerer` → the API envelope ~:92 / ~:152 and the domain
  answer; `getNomineeLinksForExport`'s `listed`).
- The two namer-side conjuncts (`listRequestsNamingMe`, the answer UPDATE) and the reader-side one in `listRequestsNamingMe`; `namedUnavailableSql`
  gains the removed disjunct (all four callers).
⚠ The export (`hiddenWhileOpen`): the story's shape is *"decided by the removal event's date against `asked_at` + 30 days"*. Built as the SAME rule
read AS OF `LEAST(asked_at + 30 days, now)` — `notRemovedSql` gained an `asOf` option (no second copy of the rule): a restore BEFORE the window
closed brings the request back in the app, so a bare "a termination was dated inside the window" would export `ended` for a request the app shows
again. The two readings differ only after a restore; this one is the app's list, which is what `-334` / `-335` call 1 apply. Recorded here as the
build of that shape, ⛔ a departure; flagged for BigDev in the completion summary.
What the app shows a removed member (no mobile change): the two lists load (200 — DL10); the requests list holds only the accepts they can withdraw;
the home cards do not show (the four people flags false); "find people" — the contact match — and Ask / Answer answer the ONE 403, which the app
maps to its existing `error.not_available` line (`apps/mobile/lib/known-people.ts` ~:120; the find screen treats it as a send-stopper, ~:59).
Mutants, each RED on (domain unless named): ask gate → caller — "the gates"; ask-charge gate → caller — "the gates"; answer gate → caller — "the
gates"; contact-match charge always caller — "the gates"; always user — the DL3 purpose-split leg; positions always eligible / always askable — the
DL3 leg; the ask target check → eligible — the DL3 leg; namer-side conjunct in the list — "both sides"; reader-side conjunct — "both sides"; namer
conjunct in the answer UPDATE — "both sides"; the `unavailable` disjunct — DL7 + the prompts `replaceNeeded` leg; `removeKnownPerson` gated as a user
— DL10; the export's `asOf` dropped — the export-row leg + the assemble leg; `hiddenWhileOpen` without the removal — the assemble leg; the prompts
read the caller predicate — the prompts leg; the nominee answerer conjunct — the AC7 domain leg AND the API nominee leg; the export `listed` on the
old SQL — the AC7 domain leg. API: envelope `'ask'` → caller — the API leg (its replay); `'answer'` → caller — first SURVIVED (the domain gate
refuses anyway), then RED once the leg gained a replay of an answer completed BEFORE the removal; `'remove'` / `'withdraw'` → user — the API leg;
the list route on the user gate — the API leg.

*Task 5 — the peer mesh (`b788443b`).* Mutants, each RED on: the conjunct removed from `peerMeshEligibleMemberSql` — the `peer_not_eligible`
replacement leg, the R4 label leg, the WA reminder leg, SW23, the named-group leg; the reply list conjunct — the domain reply leg, the API member
list and the helpline list; `lockForWrite`'s check — the domain reply leg; `readPeerRequest`'s `inWindow` unchanged — the domain reply leg, the API
member detail and the by-link detail; Pariwar binding — the superuser workplace-group leg; the suspended mutant — SW23 (now seeded with the
suspension EVENT), the R4 leg, the WA leg, the reply leg, the named-group leg.

*Task 6.1 — the fence.* Hits at the pin (non-comment, every `packages/*/src` and `apps/*/src`; none in `apps/*/src`, no bracket or destructured
spelling): `member/moderation/status.ts` ×3, `packages/events/src/registry.ts` ×2, `member/moderation/events.ts` ×1, `member/events.ts` ×1,
`member/identity-validation.ts` ×1, `member-attribution/identity-step.ts` ×1, `member/moderation/removed.ts` ×1 — the six files and counts the
story recorded, plus the new one. 12 legs incl. six planted spellings and the leaf pin. The N1 fence passes UNEDITED.

*Task 6.3 — EXPLAIN (ANALYZE, BUFFERS)* of the SQL the readers actually emit (the client wrapped to prefix `EXPLAIN`), 10,000 `active` members in one
Pariwar, 150 moderated (50 restored), `postgres:16.16`, one rolled-back transaction; news as the superuser with `SET LOCAL app.pariwar_id`, the
known-people match (1,000 numbers) as `twt_app`:
| Query | Stream length | Execution | SubPlan loops | Buffers in the SubPlan (≈ per member) |
|---|---|---|---|---|
| news `members-all` | 15 | 35.6 ms | 10,000 | 53,511 hit (≈ 5.4) |
| news `members-all` | 60 | 376.9 ms | 10,000 | 632,030 hit + 7,890 read (≈ 64) |
| known-people match | 15 | 6.8 ms | 1,000 | 5,348 hit (≈ 5.3) |
| known-people match | 60 | 56.8 ms | 1,000 | 62,254 hit + 1,626 read (≈ 64) |
Every SubPlan is an `Index Scan Backward using events_log_pariwar_stream_idx`; for an UNMODERATED member it returns no row after reading the
whole stream — cost linear in stream length, as DL1 predicted. ⛔ index added: the news / survey cost is once per dispatch in a background job, and
the match is capped (1,000 numbers, 3 a day). The partial index in Task 6.3 stays the remedy if streams grow; it needs its own Task and BigDev's yes.

### Completion Notes List

- 2026-12-14 — Ultimate context engine analysis completed - comprehensive developer guide created (`bmad-create-story 3.14b`, v1.0). Ready AT TASK 0:
  DL1–DL7 are BigDev's to answer; no code until the decision entry is committed.
- 2026-12-14 — Validated (`bmad-create-story validate 3.14b`, v1.1): three read-only verifiers (code as built / governance / premises and test
  design); every finding BigDev accepted ("all") applied. Ready AT TASK 0: DL1–DL10 are BigDev's to answer; no code until `-591` is committed.
- 2026-12-19 — Task 0.1–0.4 DONE (`bmad-help` session, BigDev): branch rebased onto `origin/main` `377c57bf` (173 commits behind; one ledger conflict in `sprint-status.yaml`, resolved branch-then-main; backup branch `backup/3-14b-pre-rebase-2026-12-19`); DL1–DL10 all A; decision `-613` committed alone (`f94eae6d`). OPEN: Task 0.2c (the routing note — ⛔ written), 0.5, 0.6, 0.7. Row stays `ready-for-dev`. Re-trace the `~` line cites before Task 1 — Story 14.7a moved a few lines in `renewal-scheduler.ts` and `news-blog/audience.ts` (a logger call, no rule change).
- 2026-12-19 — Task 0.2c DONE as far as writing goes (BigDev: "commit the note alone and tick 0.2c"): the Panel routing note for DL5 / DL7 / DL8 written and committed alone (`0eb34918`), E4 run on the final text (none empty). ⛔ SENT, ⛔ answered — the confirms stay "to be routed" until BigDev says the note went out. Found while writing: the sign-in switch `termination_access_block` is the Panel's own single act (`-097` cl. 6, authorised `-127` cl. 6; release gate Story 10.21 done) — so Q3's cleanest answer may be to turn it on; and §8.4a's text is bold in the rulebook ("**built but not enabled**").
- 2026-12-19 — Task 0.5 and 0.6 DONE (BigDev: "do 0.5 and 0.6 now"): `deferred-work.md` (N5, W4 dated lines; NEW `3.14b-D1`, `3.14b-D2`), roster Row 66 (the correcting line; the (f) re-read recorded, ⛔ decided), `epics.md` (the Story 3.14b block), ledger `2026-12-19c`. NOT written: Row 66 leg (h) and the Row 67 leg (only if routed — the note is ⛔ sent). OPEN: Task 0.7 (row → in-progress). Two things for BigDev: (1) did Story 3.19's change to `presenter.ts` / `view-model.ts` re-open Row 66 (f)? (2) send the note, then say so — (h) and Row 67's leg are written then.
- 2026-12-19 — The Panel routing note is SENT (BigDev: *"note sent"*; channel, send time and whether the text sent equals `0eb34918` NOT recorded). The SENT line is in the note's header (`4a228e5f`, committed alone, body unedited); E4 re-run (21 commands, none empty). Written now, as promised in v1.4: roster Row 66 leg (h) (Q1's "renewal steps" contingency, Q2, Q3) and Row 67 leg (g) (Q1's restored-member cost), each OPEN until the Panel rules; a pointer line on Row 59 (the first fee-required flip also waits on Row 67 (g)); dated "put to the Panel" lines on `3.14b-D1` / `3.14b-D2`; the `epics.md` block. ⛔ Answered — the confirms are "routed, unanswered" from today. OPEN: Task 0.7 (row → in-progress), the (f) question for BigDev (did Story 3.19 re-open Row 66 (f)?).
- 2026-12-19 — **The Panel RULED the note: Q1 A, Q2 A, Q3 A** (BigDev, relayed verbatim: *"by DR and KB"* / *"Q1 A, Q2 A, Q3 A"*) — Decision `2026-12-19-618` (Trustee-ratified, DR + KB), committed alone `5d9a4e08`. Every answer is what this story builds (`-613` DL5, DL7, DL8): ⛔ AC, Task or DL text changes. Records: the note's AWAITING block → a RULED block (body unedited); roster Row 66 (h) ✅ MET, Row 67 (g) ✅ MET, the Row 59 pointer discharged; dated lines on `3.14b-D1` (stays OPEN — a future Panel question) and `3.14b-D2` (stays OPEN — the gap is recorded, its question answered); ledger `2026-12-19v`. Before recording, the branch was REBASED onto `origin/main` `e47e1242` (43 commits behind; conflicts only in the two newest-first ledgers — `sprint-status.yaml` branch-then-main, `.decision-log.md` main's `-614`..`-616` above `-613` with a `---` separator; every decision entry checked byte-identical; the changed-line set of every file equal before and after; backup `backup/3-14b-pre-rebase-2026-12-19b`). The ledger letters `2026-12-19a`–`d` were free on every ref (main's day starts at `e`) — ⛔ relabelled. ⛔ Recorded: whether BigDev's three information points (public news is public; survey answers count; Q1's cost grows once the sign-in switch is on) reached the Panel before it ruled. OPEN: Task 0.7 (row → in-progress); the Row 66 (f) question for BigDev.
  **SHA map (the rebase of 2026-12-19; records above cite the LEFT column):** `e865d974`→`9681a6ca` · `7412e86d`→`8d7d52c1` · `f94eae6d`→`5a63d4ec` (`-613`) · `61e52f37`→`99c82d41` · `0eb34918`→`a59b5a98` (the note) · `409508a3`→`7a83aaae` · `f5d0ee64`→`6180e8e2` · `4a228e5f`→`8a3a097c` (the SENT line) · `5e88c04b`→`93e3d301`.
- 2026-12-20 — BigDev: *"yes, I did"* — the three information points WERE told to the Panel before it ruled. Recorded as a dated line in `-618` (`f8667a63`, committed alone) and on the note's RULED block; nothing ruled is widened, no AC / Task / DL change.
- 2026-12-20 — Task 0.7 DONE (BigDev: "complete task 0.7"): ledger `2026-12-20b` (safe prepend, YAML parsed), row `3-14b` `ready-for-dev → in-progress`, Status in-progress; committed alone. **Task 0 is COMPLETE.** Next: Task 1. OPEN for BigDev (⛔ blocking code, needed before landing): did Story 3.19 re-open Row 66 (f)?
- 2026-12-20 — **Row 66 (f): NOT re-opened by Story 3.19** (BigDev: *"yes record it"*, on the session's trace of `580ef3c4..eedfef1b` — no `apps/mobile` file changed; the Home fee card, the never-paid leaving screens, the identity-pending headline and the lock-in label read inputs 3.19 did not change; 3.19's presenter change renders on the status screen, which its own emulator pass covered). Owner of (f): BigDev (Row 66's owner line). Roster dated line; ledger `2026-12-20d`. Row 66 stays OPEN on (c) and (e). Nothing left open for BigDev before Task 1.
- 2026-12-20 — Re-validated (`bmad-create-story validate 3.14b`, v1.9) against `origin/main` `23466be5` (227 commits after the trace point
  `d57ef856`): three read-only verifiers (code cites / new senders since the trace / governance), findings spot-checked by hand, all applied on
  BigDev's "apply all findings". No new sender or asker reaches a removed member (per-file caller counts identical; the six readers' logic
  unchanged; sign-in and `termination_access_block` unchanged). The ~:line re-trace asked for on 2026-12-19 is DONE (moved cites corrected).
  Changed: AC5 (Story 14.7a's `getLogger()` / `captureLogs()`), the migration number (`0241` next), `campaign` is `null`, AC4 gains a
  cross-Pariwar leg (f), the `-618` ruling carried into the text that still read "confirm" / "if routed", AC10's Row 66 (c) contingency removed
  (`-618` item 4), the 11b.5c memorial and 3.19a's fee card named as unchanged in-app reads, DELIBERATE notes (family 9), the console ban and
  the rebase / ledger-letter collision recorded. One question for BigDev at LANDING (not now): should `3.14b-D1` / `3.14b-D2` get Row 66 legs?
- 2026-12-20 — BigDev answered it now: *"yes"* — roster Row 66 legs (i) (`3.14b-D1`) and (j) (`3.14b-D2`) ADDED, each OPEN; dated lines on both
  items; AC10 and the triggers table now say Row 66 stays OPEN on (e), (i), (j) after landing. Ledger `2026-12-20f`. Story v1.10.
- 2026-12-20 — **Tasks 1–6 BUILT** (`bmad-dev-story 3.14b`; commits `1c709ae2` predicate, `172c8989` news / surveys, `36dd2f60` renewal,
  `a8d598db` known people / nominee links, `b788443b` peer mesh, `9f445cb9` fence — each a code commit; mutant tables in the Debug Log).
  ONE predicate (`member/moderation/removed.ts`) read by all six readers; a SUSPENDED member unchanged on every one (each reader's main leg has a suspended
  control seeded as an EVENT — ⚠ CORRECTED by code review R1-P3, 2026-12-20: the news `state` arm (AC2 e, f) and the survey geo path carry none; the AC did not ask for one); a restore ends it. No migration, route, contract, copy key, flag or mobile change.
  **`ci:local` (fresh container, at the tree of `9f445cb9`): 42 of 44 green; 2 RED — ⛔ "green":** (1) `test (unit)` —
  `@twt/channels` P0 determinism gate timed out at 91 s under full-suite load (`packages/channels` is untouched here; the dedicated
  `channels-determinism` job in the same run passed; alone: 3/3); (2) `integration-tests` — `breach-register.spec.ts` "trust-wide … as a
  DELTA": `after.total − before.total` was 2, the leg asserts ≥ 3 while other suites run concurrently — some concurrent suite ended one member's
  count inside the window (this story's code deletes, erases or re-states no member); alone: 36/36. Cause of both NOT proven; a re-run of the
  whole job was not made. GitHub `ci.yml` on the PR tip is the judge.
  **For BigDev (none blocks review):** (a) the export's `hiddenWhileOpen` is built as "the namer was removed AS OF the window's end (or now while
  open)" — the AC's "the removal event's date" reading would export `ended` for a request a restore brought back in the app (Debug Log, Task 4);
  (b) OBSERVED, ⛔ built: a REMOVED member's own DPDP export still names the namers of the open asks their requests list now hides (the AC covers
  the namer's removal only, ⛔ the reader's) — the same `-334` / `-335` call 1 question, other side; (c) EXPLAIN: no index needed now (Debug Log
  6.3); (d) `origin/main` moved to `7014cd77` (11b.5c landed) after this branch's rebase — rebase again before the PR (Task 7.1).
  Task 7 (push, PR, landing records) waits for code review. Ledger `2026-12-20g`; row `in-progress → review`. Story v1.11.
- 2026-12-20 — `bmad-dev-story 3.14b` (BigDev: *"rebase first"*): `git fetch origin`; branch REBASED onto `origin/main` `23466be5` (11 commits
  behind, all Story 11b.5c; 17 branch commits, records only). Conflicts only in the newest-first ledgers: `sprint-status.yaml` (one hunk,
  branch-then-main) and `.decision-log.md` (`-618` placed above main's `-617` with the `---` separator); `deferred-work.md` merged cleanly.
  Verified: the sorted `-U0` changed-line set of all seven files equal before and after; `-613` and `-618` byte-identical to the backup,
  `-617` / `-616` byte-identical to main; `sprint-status.yaml` parses (348 rows, `3-14b` in-progress). Backup
  `backup/3-14b-pre-rebase-2026-12-20`. `-617` note 13 (the 11b.5c memorial, "Surfaces this story does NOT change") is now on this branch.
  **SHA map (the rebase of 2026-12-20; records above cite the LEFT column, the 2026-12-19 map's right column included):**
  `9681a6ca`→`fabd39c6` · `8d7d52c1`→`708b6a4c` · `5a63d4ec`→`a7ce9129` (`-613`) · `99c82d41`→`72588b59` · `a59b5a98`→`ab0b06e6` (the note) ·
  `7a83aaae`→`38f85e1e` · `6180e8e2`→`286384aa` · `8a3a097c`→`d8b2a71d` (the SENT line) · `93e3d301`→`adc9508c` · `5d9a4e08`→`4bf4be4e` (`-618`) ·
  `bcb79462`→`24423ea8` · `f8667a63`→`1e4148f9` (`-618`'s dated line) · `648738ad`→`84f8e3b8` · `06f2d1ba`→`04dda894` · `7ed52d9e`→`58a9fa50` ·
  `3b7bb789`→`9b66359f` · `0a2e3854`→`9d79e844`.

- 2026-12-20 — **REBASED onto `origin/main` `047ca6639`** (BigDev: *"rebase onto origin/main and open pr"*; `git fetch origin` first; 6 behind — Story 11b.5c-CF1 / CF2's flake fix, PR #408, test files and records only; backup `backup/3-14b-pre-rebase-2026-12-20c`). Conflicts only in the newest-first ledgers: `sprint-status.yaml` (the branch's prepends over main's, THEIRS-then-OURS, auto-resolved only where every line was `#…` or a dated list line) and `deferred-work.md` (the new 3.14b section above main's, one `---` between). Verified: the sorted `-U0` changed-line set of ALL 44 files equal before and after; `-613` and `-618` byte-identical to the backup, `-617` / `-616` byte-identical to main; `sprint-status.yaml` parses (348 rows, `3-14b` `review`). ⚠ Two ledger letters COLLIDED with main's landed 11b.5c lines — `2026-12-20a` and `2026-12-20e` — so this branch yielded: RELABELLED in place to `2026-12-20i` and `2026-12-20j` (each line says so; bodies unchanged; ⛔ no story or roster text cites either letter, and commit messages that say "ledger 2026-12-20a / e" mean these two lines). `2026-12-20d` is also held by an unmerged sibling branch — recorded, ⛔ relabelled (whichever lands second yields).
  **SHA map (this rebase; records above cite the LEFT column):** fabd39c6→82a3071d · 708b6a4c→0e384acc · a7ce9129→5e90814f · 72588b59→3363b4aa · ab0b06e6→2862ffac · 38f85e1e→f7fecf23 · 286384aa→7461f994 · d8b2a71d→79773a49 · adc9508c→23ae3baa · 4bf4be4e→c531b7fb · 24423ea8→57d4448b · 1e4148f9→aba88f96 · 84f8e3b8→687acdb1 · 04dda894→410134e2 · 58a9fa50→bb6a7631 · 9b66359f→c721e926 · 9d79e844→4eaaec36 · b1e95563→590f5f23 · 1c709ae2→2c222778 · 172c8989→f94c784d · 36dd2f60→697f2064 · a8d598db→41b50ea2 · b788443b→fff0295c · 9f445cb9→092ed5f8 · e414b899→92d76181 · 06ea8d58→f2b7f4c1 · 390a0b1f→9d083653 · 6a24e60f→f980ab25

### File List

- `_bmad-output/implementation-artifacts/3-14b-removed-member-receives-no-messages-or-asks.md` (NEW — this story)
- `.decision-log.md` — `2026-12-19-613` (author-commit, DL1–DL10), `2026-12-19-618` (Trustee-ratified, Q1 A / Q2 A / Q3 A) and its 2026-12-20 dated line
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-19-3-14b-removed-member-three-confirms.md` (NEW — written, SENT line, RULED block)
- `_bmad-output/implementation-artifacts/deferred-work.md` — `3.14-N5` / `3.19-CR2-W4` dated lines; NEW `3.14b-D1`, `3.14b-D2` (+ their dated lines)
- `docs/launch-gate-inventory/inventory-roster.md` — Row 66 (the correcting line, legs (h), (f)), Row 67 (leg (g)), Row 59 (pointer)
- `_bmad-output/planning-artifacts/epics.md` — the Story 3.14b block (+ its `-618` dated line)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — ledger `2026-12-14a`, `-14b`, `-19a`–`-19d`, `-19v`, `-20a`, `-20b`, `-20d`, `-20e`, `-20f`; row `3-14b`
  backlog → ready-for-dev → in-progress; dated lines in the `3-14b` block

Code (Tasks 1–6, `bmad-dev-story 3.14b`, 2026-12-20):
- `packages/domain/src/member/moderation/removed.ts` (NEW — `notRemovedSql` (+ `asOf` option), `isMemberRemoved`)
- `packages/domain/src/member/moderation/index.ts` — re-export; the AI-7-2 note amended by name
- `packages/domain/src/news-blog/audience.ts` — the sibling conjunct, both arms; header / docs
- `packages/domain/src/surveys/read.ts` — the sibling conjunct, both paths; the "ONE AUTHORITY" list; the read's DELIBERATE note
- `packages/domain/src/member/renewal-scheduler.ts` — the guard in step (3); `RenewalTickResult.removed`; docs
- `apps/jobs/src/member-renewal-lifecycle.ts` — `removed` on the info line and the worker's return; header
- `packages/domain/src/member/known-people.ts` — `knownPeopleUserSql` / `isKnownPeopleUser` / `knownPersonAskableSql`; the purpose split; the
  namer- and reader-side conjuncts; `unavailable`; the export row's `otherRemovedWhileOpen`; docs
- `packages/domain/src/member/known-people-prompts.ts` — the prompts read the user predicate
- `packages/domain/src/data-export/assemble.ts` — `hiddenWhileOpen` follows the list
- `packages/domain/src/nominee/member-links.ts` — `nomineeLinkAnswererSql` in place (DL9); docs
- `apps/api/src/modules/known-people/handlers.ts`, `routes.ts` — the per-route gate in `idempotent()`; docs
- `packages/domain/src/claim/peer-mesh-read.ts` — the conjunct in `peerMeshEligibleMemberSql`; doc
- `packages/domain/src/claim/peer-mesh-request.ts` — the fallback's second meaning (doc only)
- `packages/domain/src/claim/peer-mesh-reply.ts` — the list conjunct; `readPeerRequest`'s `inWindow`; `lockForWrite`'s refusal; docs
- `packages/validity-service/src/payload.ts` — AI-7-2 amended by name (comment)

Tests:
- `packages/domain/tests/integration/member/moderation-removed.spec.ts` (NEW), `renewal-removed.spec.ts` (NEW)
- `packages/domain/tests/integration/news-blog/news-blog.spec.ts`, `member-geo/news-blog-state-audience.spec.ts`, `surveys/surveys.spec.ts`
- `packages/domain/tests/integration/member/known-people.spec.ts`, `known-people-prompts.spec.ts`, `nominee/member-links.spec.ts`,
  `data-export/data-export.spec.ts`
- `packages/domain/tests/integration/claim/peer-mesh-request.spec.ts`, `peer-mesh-workplace-snapshot.spec.ts`, `peer-mesh-wa-reminder.spec.ts`,
  `peer-mesh-reply.spec.ts`
- `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts`
- `apps/api/tests/unit/moderation-removed-fence.test.ts` (NEW)
- `apps/api/tests/integration/known-people/known-people.spec.ts`, `nominee/nominee-member-link.spec.ts`, `claims/peer-request-member.spec.ts`,
  `claims/peer-request-by-link.spec.ts`, `claims/peer-request-helpline.spec.ts`

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-14 | v1.0 | Created (`bmad-create-story 3.14b`) on `story/3-14b-…` (own worktree, off `origin/main` `d57ef856`). Scope from `-584` item 3 (Q3 A), the 3.14 note's Q3, `-587` item 9, the row block, `3.14-N5`, Row 66 (c). Traced the six readers, the moderation fold, the sign-in refusal and AI-7-2. DL1–DL7 PROPOSED. A record error found: the 3.14a landing line on Row 66 lists (a) and (b) as open — a correcting dated line at Task 0.5. |
| 2026-12-14 | v1.1 | Validated (`bmad-create-story validate 3.14b`; three read-only verifiers — code / governance / premises and tests; findings spot-checked by hand; all applied on BigDev's "all"). ⚠ v1.0's *"A removed member cannot sign in"* was FALSE: `termination_access_block` is `state: 'off'` and fails open (`-127` cl.6 authorised it, ⛔ flipped; Niyamavali §8.4a) — the premise re-written and every DL / AC / note resting on it corrected (AC3's comment, DL3, DL5, DL6, R10(B)). Critical: DL6 re-ranked — (A) is now hide + refuse (the MATCH of Q3 A against the rejected option B; AC8 gains the reply path); AC9's "now ratified" struck (`-584` "What it does NOT cover"); DL5 is a MATCH of the as-put text, ⛔ a narrowing — Row 66 (c) reads plain ✅ MET at landing, ⛔ "as narrowed by `-591`", and "the row block" dropped (it already says "reminders"); the ratified list split from `-584`'s own session bullets, and the Policy-meaning sentence's status corrected; AC1 leg (g) asserts the binding, ⛔ overlay parity (the overlay has no Pariwar filter); the DPDP export is a third user of `nomineeLinkAnswererSql` — NEW DL9 (the export — as re-ranked by the review below). Should-add: the moderation writer's unlocked race recorded as a residual; DL5's restored-member cost + a non-blocking confirm; NEW DL8 (in-app surfaces — pushes only, `3.14b-D2`, a confirm) and DL10 (remove / withdraw stay open — a consent exit; the API envelope gated per route); DL7's disclosure (`-581` class) + a confirm; DL3 (A)'s two consequences; Task 0.2c (one routing note for the confirms); triggers: `3.19-CR2-W4`, a fifth `3.14-N5` site, `3.14b-D2`, Row 66 leg (h) / a Row 67 leg if routed; the peer-mesh label spec (the no-op arm planted, the filter dropped, a FRESH ping); the fence's counts, bracket / destructured spellings, the action-row second source (incl. the sign-in lookup) and a leaf pin; list reads have no domain gate, prompts answer 200; the grep commands fixed (`-E`); suspended controls seeded as EVENTS (the SW23 fixture is inert); mutants added (member binding, ASC, filter dropped, COALESCE dropped, guard hoisted, exits, export); AC4 (c) proves step (3) reached; 6.3 measures the unmoderated full-stream case. Small: the Row 66 correction covers (f) too and names (d), (g); `epics.md`, `-587` order met, Niyamavali §8.4 (⛔ §8.7), the option quote in two segments; cites (news leg (d) ~:363-377, the overlay's callers, AI-7-2's test texts); seed with `COALESCE(max,0)+1`; the set-form leg restricted to this run's ids; two new spec files, ⛔ three. Then a fresh-context review of the PATCH diff (5 HIGH, 3 MEDIUM, 10 LOW — all the pass's own, all applied): DL6 (A) hides the ask through `readPeerRequest`'s `inWindow` (the detail route and `prepareSave` key on it, ⛔ `open`); the prompts' four caller flags go false, the workplace flags do not; DL10 (A) keeps the two list reads open too (the app reaches the exits only through them) and hides the still-`asked` rows; the shared contact-match endpoint split by `purpose` (the nominee find uses it — DL3 (A) by the back door otherwise); DL9 RE-RANKED — (A) is now the in-place edit (the export follows the app, `-399` call 2) and AC6 adds the known-people export's `hiddenWhileOpen` (`-334` / `-335` call 1); the flip is the ruled walk not yet run (`-128` cl.1, `-130`), ⛔ "its own Panel act"; the COALESCE mutant's legs; three confirms, ⛔ four; Row 66 (f) wording; verbatim quotes (option B, `-399`); saved answers stay; handler cites; the ~:497 comment; nested backticks; the predicate's alias `rm_e` in its own SQL. No code; Status stays ready-for-dev. |
| 2026-12-19 | v1.2 | Task 0.1–0.4 recorded: DL1–DL10 answered, all option A (BigDev: *"all A, record them"*); decision `2026-12-19-613` (`f94eae6d`) — the id the story called `-591` (taken by Story 14.5) — and every live "`-591`" cite re-pointed to it; Task 0.1–0.4 ticked; Task 0.2c / 0.5 / 0.6 / 0.7 open. No AC, Task body or DL text changed (every answer is the recommended one). Branch rebased onto `origin/main` `377c57bf`; `baseline_commit` stays `d57ef856` (the trace point of the code facts). |
| 2026-12-19 | v1.3 | Task 0.2c ticked: the Panel routing note written and committed alone (`0eb34918`); ⛔ sent, ⛔ answered. The "ANSWERED" marker under the DL table now says so. No AC, Task body or DL text changed. |
| 2026-12-19 | v1.4 | Task 0.5 and 0.6 ticked (records only): deferred-work, roster Row 66 correcting line, `epics.md` block, ledger `2026-12-19c`. Row 66 leg (h) and the Row 67 leg ⛔ written (only if routed; the note is ⛔ sent). No AC, Task body or DL text changed. |
| 2026-12-19 | v1.5 | The Panel routing note SENT (BigDev: *"note sent"*); Row 66 leg (h), Row 67 leg (g), the Row 59 pointer and the "put to the Panel" lines written; Task 0.2c / 0.5 annotations point to this. No AC, Task body or DL text changed. |
| 2026-12-19 | v1.6 | The Panel RULED Q1 A, Q2 A, Q3 A — `-618` (Trustee-ratified, DR + KB; `5d9a4e08`, alone); Row 66 (h) and Row 67 (g) MET; `3.14b-D1` / `3.14b-D2` stay OPEN; branch rebased onto `origin/main` `e47e1242` with a SHA map in the Completion Notes. No AC, Task body or DL text changed. |
| 2026-12-20 | v1.7 | Task 0.7 ticked — Task 0 COMPLETE: ledger `2026-12-20b`, row `ready-for-dev → in-progress`, Status in-progress. Next: Task 1 (the ONE predicate). Still open for BigDev, ⛔ blocking code: the Row 66 (f) question (needed before landing). No AC, Task body or DL text changed. |
| 2026-12-20 | v1.8 | Row 66 (f) answered by BigDev: NOT re-opened by Story 3.19 (roster dated line, ledger `2026-12-20d`); owner of (f) BigDev; row `3-19a` named as the next likely re-run trigger. No AC, Task body or DL text changed. |
| 2026-12-20 | v1.9 | Re-validated (`bmad-create-story validate 3.14b`) against `origin/main` `23466be5`: three read-only verifiers (code cites; new senders since `d57ef856`; governance); spot-checked by hand; all applied on BigDev's "apply all findings". No missed reader. Changed: AC5 / Task 3.2 / patterns to the `getLogger()` payload and the `captureLogs()` leg (Story 14.7a); DL4 (B), Project Structure, Task 0.1 — the next migration is `0241` (`0238`–`0240` taken); AC6 `campaign` `null`; AC4 leg (f) + Task 3.3 + the binding mutant (family 3); the `-618` ruling carried through "The rule", the Policy meaning, the DL heading, AC10 and the triggers table (Row 66 (c) read MET per `-618` item 4; (h) / Row 67 (g) already MET; Row 66 then OPEN on (e) only; the `3.14b-D1` / `-D2` leg question for BigDev at landing); AC10's "Not decided here" gains `-613` 8(f); the 11b.5c memorial (`-617` note 13, on main) and 3.19a's fee card in "Surfaces this story does NOT change"; AC9 DELIBERATE notes (family 9); cites moved (server.ts, registry.ts, `getNomineeLinksForExport`, the denylist line); traps — the console ban, the log fence, the rebase and the ledger-letter collisions; File List completed. Outside the story: dated lines on `epics.md` (the `-618` ruling), `deferred-work.md` (`3.14b-D2` names the memorial and 3.19a's card; the section header's "⛔ SENT" is stale) and roster Row 66 (the pre-rebase SHA map). Ledger `2026-12-20e`. Then a fresh-context review of the patch diff (0 HIGH, 4 MEDIUM, 7 LOW), all applied: the `-617` quote made verbatim, the epics line dated the day it was written, the surfaces heading's sources, the binding mutant's legs, the `_captured-logs.ts` path, duplicate cites aligned, the DL5 contingency marked not taken, the rebase order, the DL paragraph kept and a dated RULED line appended. No DL answer changed; Status stays in-progress. |
| 2026-12-20 | v1.10 | BigDev: *"yes"* — `3.14b-D1` / `3.14b-D2` become roster Row 66 legs (i) / (j), each OPEN (this story meets neither); AC10's landing line and the triggers table updated (Row 66 OPEN on (e), (i), (j) after landing); dated lines on both items; ledger `2026-12-20f`. No AC scope, Task or DL change. |
| 2026-12-20 | v1.11 | `bmad-dev-story 3.14b` (BigDev: *"rebase first"*): branch rebased onto `origin/main` `23466be5` (SHA map in the Completion Notes; records only). Tasks 1–6 built and ticked — the ONE predicate and its six readers, the fence, the mutant proofs, EXPLAIN at 10k; `ci:local` 42/44 with two reds outside the story's files, each green alone (recorded, ⛔ called green). Status → review. Task 7 open (after code review). No AC, DL or Task text changed. |
| 2026-12-20 | v1.12 | `bmad-code-review 3.14b` (code paths only, `23466be5..e414b8992`): 1 decision (R1-D1 → BigDev "1", accept the as-of export reading), 3 patches, 2 deferrals (`3.14b-CR1-W1` / `-W2`), 16 dismissed; all four patches applied (R1-D1 `-613` dated line + restore leg; R1-P1 the removed reader's export, 4 mutants RED; R1-P2 four comments; R1-P3 the closure wording + Task 6.4's result). No AC, DL or Task text changed. Uncommitted. |
| 2026-12-20 | v1.13 | `bmad-code-review 3.14b` ROUND 2 over the round-1 patch diff (3 layers): 0 decisions, 6 patches (R2-P1..P6), 0 defers, 12 dismissed; BigDev: "apply all the findings" — all applied: the as-of legs made non-vacuous (closed-window legs, lapsed and accepted cases, 5 more mutants RED), the export leg restructured, four comments, the `-613` dated line and the story record corrected. No AC, DL or Task text changed (AC6 gains a pointer). Uncommitted. |
| 2026-12-20 | v1.14 | Rebased onto `origin/main` `047ca6639` (SHA map in the Completion Notes; records only); two ledger letters relabelled (`2026-12-20a` → `i`, `e` → `j`). Code review rounds 1 and 2 are committed (`bmad-code-review 3.14b`). Row `review`; PR opened (see Task 7.1). No AC, DL or Task text changed. |
| 2026-12-23 | v1.15 | LANDED on `main` by fast-forward (PR #409, `047ca6639..caea74c85`, 29 commits, SHAs unchanged, `scripts/land.sh 409`; `ci.yml` on the PR tip run 50591281566 44/44 on `caea74c8`; main run 51308855224 44/44). Task 7 ticked; Status done. Landing-time records written (ledger `2026-12-23a`): `3.14-N5` Closed by, `3.19-CR2-W4`, roster Row 66 (c) MET + Row 67 line, epics LANDED line. merged != live. No AC, DL or Task text changed. |
