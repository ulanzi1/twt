---
baseline_commit: 25a534b4
---

# Story 3.14a: A Member Reported Dead Is Skipped by News, Surveys and Renewal Reminders `[GUARD]`

Status: ready-for-dev

<!-- Created by `bmad-create-story 3.14a` on 2026-12-13, on `story/3-14a-reported-dead-member-skipped-by-news-surveys-renewal` (own worktree
     `.claude/worktrees/3-14a-reported-dead-member-skipped`, from `origin/main` `25a534b4`, fetched; created with `--no-track` — the branch has
     NO upstream, so a bare `git push` fails instead of reaching `main`).
     ⚠ `epics.md` has NO Story 3.14a section — only the Story 3.14 block (~2139, "row `3-14a` stops news, surveys …") names the row. The scope
     lives in decision `2026-12-12-582` item 4 (author-commit, DL4 A), `-584` item 4 (told line T2, no objection), `-587` item 9 (order: after
     3.19), the `sprint-status.yaml` comment block above row `3-14a-…` (cite by row block, never by line number), `deferred-work.md` `3.14-N4`
     and roster Row 66 leg (d). Task 0.6 adds the missing `epics.md` block (3.14's and 3.19's Task 0.6 precedent). -->

## Story

As the family of a member whose death has been reported to the Trust,
I want the Trust's news pushes, survey requests and renewal reminders to stop arriving on the dead member's phone,
so that we are not sent the Trust's routine messages about someone who has died — and so that the lock-in expiry step (Story 3.14), which makes
such a member `active` like anyone else, can go live (roster Row 66 leg (d)).

## Why this exists (the observed gap — read it before anything else)

Three features pick their audience by reading `members.state` and nothing else. None asks whether a death has been reported:

| Reader | Where (at `25a534b4`) | What it selects |
|---|---|---|
| News dispatch | `packages/domain/src/news-blog/audience.ts` `resolveAudienceMemberIds` — the `members-all` arm (~:97-102) and the `state` arm (~:155-172); state list `NEWS_DISPATCH_MEMBER_STATES = ['active','active-in-grace']` (:49). Called once per post by `apps/jobs/src/scheduler/news-publish.ts` (~:193), inside its `withPariwarScope`. | every `active` / `active-in-grace` member (or those whose newest posting district is in the target state) |
| Survey dispatch | `packages/domain/src/surveys/read.ts` `resolveSurveyAudienceMemberIds` — the `members-all` fast path (~:280-286) and the geo path (~:303-316); `SURVEY_DISPATCH_MEMBER_STATES` (:40, deliberately re-declared, not imported). Called by `apps/jobs/src/scheduler/survey-publish.ts` (~:173). | the same pair of states, then `isMemberInSurveyAudience` in memory |
| Renewal reminders (3.8, rewritten by 3.19) | `packages/domain/src/member/renewal-scheduler.ts` `runRenewalLifecycleTick` — per candidate, step (b) calls `lockAndReadDeathReport(client, pariwarId, memberId)` (~:391) and **throws the answer away** (header :15-17: *"the report it reads is ignored"*); step (3) pushes `remindersDue` (~:450-462), which `apps/jobs/src/member-renewal-lifecycle.ts` (~:220) sends to `QUEUE_NAMES.RENEWAL_REMINDER`. | every due `active` / `active-in-grace` member past their paid-through date `P`, where the Pariwar's fee is required |

Death never touches `members.state` (there is no `deceased` state — [[project_death_is_an_overlay_not_a_state]]). So a member reported dead stays
`active` and stays in all three audiences. Until Story 3.14 nobody was ever `active`, so the lists were empty in production; 3.14 (landed 2026-12-12,
PR #392) made `active` reachable — including for a member reported dead during lock-in (`-582` DL4 A: *"the lock-in ends on its day whatever overlay
stands"*). `-582` item 4 split off this row: *"adds a standing-death-report exclusion to news dispatch, survey dispatch and the 3.8 renewal steps
together, for ANY `active` member; roster Row 66 waits for it."* The Panel was told (`-584` item 4, T2, no objection — silence, ⛔ approval): *"a reported
member's lock-in still ends and row `3-14a` stops news, surveys and renewal reminders reaching a member reported dead"*.

The three other `active` readers that send asks already exclude a reported member (3.14 story, Policy-meaning table): the peer-mesh send gate
(`claim/peer-mesh-read.ts` `peerMeshEligibleMemberSql`, standing report), "people who know me" (`member/known-people.ts`, `namedByClaimSql` — any claim,
stricter) and nominee member-links (`nominee/member-links.ts`, `namedByClaimSql`). ⛔ None of them is touched here.

**Nothing is in production** ([[project_not_in_production_merge_is_not_golive]]): the lock-in expiry cron is not deployed (Row 66), the renewal job is not
deployed (Row 67), no Pariwar requires the fee (so no renewal reminder fires anywhere), and the renewal-reminder queue's sink is a no-op until Epic 5
(`member-renewal-lifecycle.ts` ~:269-273). This row is a go-live guard.

## The rule, in one place (every AC below refers back here — ⛔ a second definition anywhere)

**"A death report stands"** for a member = the claim module's ONE predicate (`packages/domain/src/claim/death-report.ts`): a row in `claims` naming the
member as `deceased_member_id` in the same Pariwar, **in ANY claim state**, that no `member_found_innocent` finding (`claim_nominee_findings`) has
released. Its two forms, both already exported — this story adds **no** SQL copy:

| Form | Use it for | Signature |
|---|---|---|
| Set form | a conjunct inside a query over `members` | `noStandingDeathReportSql(pariwarIdExpr: SQL, memberIdExpr: SQL)` → `NOT EXISTS (…)` — pass the caller's own column references, written with LITERAL qualifiers: `` sql`"members"."pariwar_id"` ``, `` sql`"members"."member_id"` `` (the `directory-read.ts` `NOT_DECEASED` precedent, ~:184-185) |
| Single member, under the claim-intake key | the renewal tick, inside its candidate transaction | `lockAndReadDeathReport(client, pariwarId, memberId)` (`claim/death-report-lock.ts`) — the tick already calls it FIRST; use its return value |

⛔ NOT the account-frozen overlay (`member/overlay.ts`, `NOT_ACCOUNT_FROZEN` — the directory's other half, a ratified sentence of its own); ⛔ NOT
`namedByClaimSql` (any claim, no release — the known-people / nominee-link rule); ⛔ NOT a new function wrapping the fragment. The reading that a
claim later withdrawn or refused still counts (only an innocent finding releases) is `-423` Q1 (a)'s ratified reading for erasure (`death-report.ts`
header, DL5) — this story reuses it as is; its consequence for a member wrongly reported is in the Policy meaning below.

Why this table and not "a new shared helper": the row's *"ONE shared predicate"* (`sprint-status.yaml` row block) is already satisfied — every gate in the
codebase that asks "has this member's death been reported?" calls `death-report.ts` (its header lists them), and the N1 source fence
(`apps/api/tests/unit/erasure-and-death-report-fence.test.ts`) counts the copies of its SQL. Calling it adds no copy, so the fence's allow-list is NOT
edited.

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **adds a predicate to who receives the Trust's messages** (news, surveys, renewal reminders). It does not change who is covered, who may
contribute, or anything a claim reads: a traced fact (2026-12-13, read-only trace at `25a534b4`, spot-checked) — after a claim is filed nothing re-reads
the deceased's lifecycle state, validity or membership year to decide intake, the membership check, warnings, approval, amount or payment
(`claim/intake-door.ts` runs only before the first claim exists and is open for `active-in-grace` and `lapsed-unpaid` anyway, ~:50-55;
`validity-service/src/payload.ts:57` *"Claim eligibility runs the HUMAN R5/R8 ladder and never reads `is_valid`"*).

**The one sentence, in the member's terms (PROPOSED — Task 0.2 confirms it; under DL1 (A)):**
> *"Once a claim saying you have died has been filed with the Trust, the Trust stops sending your phone its news, its surveys and its renewal
> reminders; your membership itself carries on exactly as before. They start again only if the Trust's staff find that the report was false."*

What that sentence costs, said plainly (each is in the DL table and Task 0.5):
- **A living member wrongly reported dead** (a mistaken or fraudulent claim) stops getting the three kinds of message until a District Admin records a
  `member_found_innocent` finding (Story 6.22) — and if the claim is merely withdrawn or refused, the report still stands (`-423`'s reading), so they
  never get them again. Under DL1 (A) such a member, in a Pariwar that requires the fee, can go into grace and lapse **without the reminder pushes**
  (the in-app renewal card still shows). That is reachable only when a Pariwar requires the fee (none does — Row 59) AND the reminder sink delivers
  (Epic 5 — today a no-op). DL3 decides who owns it.
- **The family** stops receiving pushes. They can still open the app and read news and open surveys — the read surfaces (`banners/audience.ts`,
  `listOpenSurveysForMember`) are NOT filtered by this story (it changes who is PUSHED to, ⛔ who may read).

**Checked against the Niyamavali? YES, at creation (2026-12-13, `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` — the private corpus,
[[project_legal_corpus_private_repo_split]]):** SILENT. No clause names the Trust's news, surveys or renewal reminders, or what a reported death does to
them; §2.3 (*"Membership renews **annually** on payment of the renewal *Vyawastha Shulk*"*, ~:54, and the 3-month grace) fixes the cycle only. The
Niyamavali is a rulebook, not ratified — it never blocks ([[feedback_niyamavali_rulebook_not_spec]]). Task 0.3 re-reads it and records the result in
the decision entry.

## Acceptance Criteria

1. **News dispatch skips a member with a standing death report — both arms.** Given a published post with `audience_scope = 'members-all'`, when
   `resolveAudienceMemberIds` runs, then it returns every `active` / `active-in-grace` member of the Pariwar EXCEPT those for whom a death report stands
   ("The rule"): the conjunct `noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)` is added to the `.where(and(…))` of the
   `members-all` arm AND of the `state` arm (beside its correlated district subquery — keep its literal qualifiers). `public`, `role` and `cohort` are
   unchanged (empty). `NEWS_DISPATCH_MEMBER_STATES` is unchanged. Pinned, each on a live DB with THIS test's members:
   (a) a member with a claim in `intake_pending` ⇒ absent; (b) the same with a claim in a terminal state — `denied` and `closed` (`CLAIM_LIFECYCLE_STATES`,
   `schema/claims.ts:76`) — ⇒ still absent (any state counts); (c) a claim released by a `member_found_innocent` finding ⇒ present again;
   (d) a claim naming the member in ANOTHER Pariwar ⇒ no effect (the member is present in their own Pariwar's audience); (e) a claim naming a different
   member ⇒ no effect; (f) the `state` arm excludes a reported member whose posting district IS in the target state. Each leg also asserts the control
   member (same Pariwar, no claim) is present, and asserts `isDeathReportStanding` reads `true` for the reported member BEFORE the resolver runs (an
   inert fixture cannot fail — 3.14 R2-P2).
2. **Survey dispatch skips the same members — both paths.** `resolveSurveyAudienceMemberIds` adds the SAME conjunct to the `members-all` fast path and
   to the geo path's `.where(…)` (so a reported member is never fetched, never lifted). `SURVEY_DISPATCH_MEMBER_STATES` and `isMemberInSurveyAudience`
   are unchanged. Legs (a), (c), (d) of AC1 for `members-all`, and one `state`-scoped leg. The function's header *"ONE AUTHORITY, NOT TWO"* is
   corrected, ⛔ deleted: the notified set is now a SUBSET of what the read shows (a member named by a standing death report is not notified but can
   still read the survey — Story 3.14a); every member notified is still one the read shows it to.
3. **The renewal tick sends no reminder for a member with a standing death report — and its lifecycle carries on (DL1 (A)).** In
   `runRenewalLifecycleTick`, step (b) KEEPS calling `lockAndReadDeathReport` FIRST and unconditionally (the key is still the 3.19 DL7 (B) serialisation
   with every receipt writer and staff's confirm) and now KEEPS its value: `const deathReported = await lockAndReadDeathReport(…)`. When it is `true`:
   the Day-0 marker, the fee-switch read and the ONE transition per tick run exactly as today, and step (3) pushes NO `RenewalReminder`; the member id
   is recorded ONCE per tick in a NEW `RenewalTickResult.deathReported: string[]` (only when a reminder WOULD have been pushed today — i.e. a reminder
   day matched; a reported member on a non-reminder day is not listed, so the list counts suppressed reminders, never "reported members scanned").
   Pinned on a live DB, fee REQUIRED, ticking at the real `now` with the member's whole history shifted ([[feedback_story_validate_footguns]] #82 (b) —
   `seedMembershipYearMember`, `src/test-utils/membership-year-seed.ts`): (a) a reported member on `P + 30` ⇒ no reminder for them, `deathReported`
   holds them, a control member on the same day ⇒ one reminder; (b) a reported member at `P + 1 d` ⇒ `member.grace_entered` IS appended (the lifecycle
   carries on) and no reminder; (c) a released report (`member_found_innocent`) ⇒ the reminder is pushed; (d) fee OPTIONAL ⇒ no reminder for anyone and
   `deathReported` empty (the switch arm returns before step (3) — the list must not claim a suppression that never was). The pre-classification and the
   scan are UNCHANGED (the scan reads no claim; the answer under the key is the authority — 3.14 DL8's shape).
   - If BigDev picks **DL1 (B)** instead: a standing report returns from the candidate transaction after the Day-0 marker and BEFORE the fee-switch read
     (no transition, no reminder), the outcome is counted `deathReported` on every tick it is due, and leg (b) asserts NO `grace_entered`. Amend this AC,
     Task 3 and the Policy-meaning sentence before any code (Task 0.2b).
4. **The jobs glue reports it, without an alarm.** `apps/jobs/src/member-renewal-lifecycle.ts` adds `deathReported: result.deathReported.length` to the
   per-tick info output beside `neverPaid` (~:239-249). ⛔ An alarm line: a reported member is a normal population, like `neverPaid` (the file header,
   ~:32-34, gains it in the "⛔ an alarm for …" sentence). The `apps/jobs` wrapper test that pins the info output's keys gains the key.
5. **ONE predicate, no new copy, no new cycle.** No file outside `claim/death-report.ts` gains the release SQL; the N1 fence stays green with its
   allow-list UNEDITED. `news-blog/audience.ts` and `surveys/read.ts` import `noStandingDeathReportSql` from `../claim/death-report.js` (a LEAF: it imports
   only `drizzle-orm`, `../db.js`, `../ids/index.js` — the fence's TR1), so no runtime init cycle is added
   ([[project_type_only_import_cycle_trap]] — run the domain UNIT suite, not only `tsc`). `death-report.ts`'s header list of callers ("⭐ Every gate that
   asks …") gains the two dispatch readers; `death-report-lock.ts`'s header (which says the renewal tick "does NOT refuse on a standing report") gains
   *"from Story 3.14a it withholds the reminders (DL1)"*.
6. **Comments that are now false are corrected.** `news-blog/audience.ts`'s header (*"`members-all` → every active/in-grace member"*) and the
   `NEWS_DISPATCH_MEMBER_STATES` doc; `renewal-scheduler.ts`'s header step (b) (*"the report it reads is ignored"*) and step (f); the
   `RenewalTickResult` doc. Each names Story 3.14a and the rule. ⛔ A moderation word is added anywhere — the removed-member filter is row `3-14b`'s
   (`-584` Q3 A); the news comment's *"a suspended member still receives Pariwar news, which is the intended reach"* stays as written.
7. **(DL2 (A)) The lock-in tick's already-aborted guard (`deferred-work.md` `3.19-CR2-W1`, whose re-trigger names this row).** In
   `packages/domain/src/member/lock-in-expiry.ts` (~:367) `if (!spent && lastStarted !== null && opts.signal?.aborted) spent = true;` loses
   `lastStarted !== null` (the first-candidate exemption belongs to the TIME budget only — the exact fix Story 3.19 round 1 R1 made in the renewal tick),
   and the ring keeps the position it was given when nothing started: today's `resumeAfter: result.unprocessed.length > 0 ? lastStarted : null` (~:431)
   returns `null` — a ring RESET — when an aborted tick started nobody; it becomes `(lastStarted ?? opts.startAfter ?? null)` (the renewal tick's R6
   form, `renewal-scheduler.ts` ~:479). Two legs mirrored from `packages/domain/tests/integration/member/renewal-tick-controls.spec.ts`: an already-aborted signal ⇒ no
   candidate started, no event appended, every due member `unprocessed`; and `resumeAfter` equals the `startAfter` it was given. ⛔ Any other change to the
   lock-in tick (DL4 A stands — a reported member's lock-in still ends; this story adds no death guard there).
   - If BigDev picks **DL2 (B)**: AC7 and Task 4 are dropped; Task 0.5 writes a dated line on `3.19-CR2-W1` correcting its re-trigger (rows `3-14a` /
     `3-14b` add no guard to the LOCK-IN tick — DL4 A) to *"the next change to `lock-in-expiry.ts`"*.
8. **Records (governance before code, closure at landing only).** Decision entry `-589` (author-commit; id re-derived live) committed ALONE before code;
   `epics.md` gains a Story 3.14a block after 3.14; `deferred-work.md` — `3.14-N4`, `3.19-CR2-W2` and (DL2 (A)) `3.19-CR2-W1` get dated "built by row
   3-14a — Closed at landing" lines now and "**Closed by** Story 3.14a" lines AT landing ([[feedback_closure_language_precision]]); NEW items per DL3 and
   for the verifier-console display (Task 0.5); roster Row 66 — a dated line at landing reading leg (d) as MET (Row 57 (c)'s precedent, ⛔ "merged ≠
   live"); Row 67 / Row 59 — a dated line only if DL3 (B) adds a leg there.

## Decisions this story PROPOSES (answered at Task 0 — the dev agent asks BigDev; never assumes)

Template §0 gate applied to each: DL1, DL2 and DL4 are "what the code should do" inside `-582` item 4 — the author's. DL3 is the one place a LIVING
person's warning before losing support is touched, so it is put to BigDev as an ownership question with the Panel option first-class.

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | What the renewal tick skips for a member with a standing report | **(A)** the reminders only — the Day-0 marker, grace and lapse run as for anyone (AC3). (B) the reminders AND the transitions: the member is held where they are (Day-0 marker still written — a fact) while the report stands; on release the tick resumes one step per tick. (C) everything, the marker included. | (A) matches `-582` DL4 A's reading (*"expiry is a lifecycle fact"* — the lock-in ends whatever overlay stands) and the line the Panel was told (T2: *"stops … renewal reminders"*). Traced: no claim path reads the deceased's state after filing, so a post-death lapse changes nothing owed under the claim. Side effects of (A), both only where the fee is required: (i) the claim verifier console's validity panel (`apps/api/src/modules/claims/claims.verifier-console.handlers.ts` `assembleValidity`, computed at `now`; shown by `apps/admin/src/modules/claim-verification/SignalsPanel.tsx`) flips to "Not active" / "Not valid" for a member who was `active` at death — display only, could mislead a human → a NEW deferred item (Task 0.5), owner BigDev; (ii) a lapsed dead member drops off the donor roster in later cycles (`assignable-roster.ts` reads `is_assignable` at cycle freeze) — under (B)/(C) they stay on it for ever (the pre-existing "deceased on the roster" gap, which AI-7-2 keeps out of the roster). (B) also holds a living member WRONGLY reported dead in `active` without paying, for as long as the report stands — and a withdrawn claim stands for ever (`-423`'s reading): a benefit the Panel never gave. |
| DL2 | `3.19-CR2-W1` (the lock-in tick starts its first candidate on an already-aborted job) — its re-trigger names rows `3-14a` / `3-14b` "(both add a per-candidate guard to that tick)" | **(A)** fix it here (AC7): one condition, the ring line, two legs copied from `renewal-tick-controls.spec.ts`. (B) don't; correct the trigger (this row adds no guard to the LOCK-IN tick — DL4 A) to "the next change to `lock-in-expiry.ts`". | The trigger's premise is half wrong (3-14a guards the RENEWAL tick, not the lock-in tick), but it names this row, and the fix is already designed and proven in the sibling tick. (A) costs ~10 lines + two legs and removes a known defect before Row 66 deploys that cron. (B) is honest too, and keeps this story to its three readers. |
| DL3 | Who owns the living member wrongly reported dead (Policy meaning, first cost): under DL1 (A) they get no renewal reminder push while the report stands, yet can lapse where the fee is required | **(B) recorded, routed later:** a NEW `deferred-work.md` item (owner BigDev) with the trigger *"before the first Pariwar makes the fee required, or the Epic 5 story that gives the renewal-reminder queue a real sink — whichever comes first"*, plus ONE dated line on roster Row 59 (the fee-required flip) naming it; asked of the Panel then, in that flip's note, if still open. (A) a short non-blocking Panel question from THIS story (template; Hindi shown to BigDev first; the build does not wait). (C) the author accepts it now, as a cost recorded in the decision entry. | Who is told before losing support is the Panel's in principle (`-584` Q3 was the Panel's for the removed-member version) — so (C) is weakest ([[feedback_told_line_must_not_carry_panel_choice]]). But the harm is unreachable today on TWO counts (no Pariwar requires the fee; the reminder sink is a no-op), and the population is a member whose death claim stands although alive. (B) asks it when it can first bite, with the question attached to the gate that makes it reachable; (A) spends a Panel note now on a case nobody can reach. ⛔ "Shown to the Panel" until a note is SENT ([[feedback_shown_to_panel_means_sent]]). |
| DL4 | Where the news / survey filter lives | **(A)** a conjunct inside each resolver's SQL (AC1, AC2) — set-based, both arms. (B) a post-filter in the two workers (`news-publish.ts`, `survey-publish.ts`) — one `isDeathReportStanding` per member. | (B) is an N+1 over a fan-out that runs against a 4L-member Pariwar (both workers' comments forbid per-member reads), and leaves the domain resolvers — which every test and any future caller use — unfiltered. (A) is the directory's proven shape; `claims.deceased_member_id` is indexed (`claims_deceased_member_id_idx`). |

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each — ⛔ none left pointing at "3-14a lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-13) | Disposition (PROPOSED) |
|---|---|---|
| `3.14-N4` (~16497) | Readers of `active` with no death-report check: news, surveys, 3.8; owner row `3-14a` | Dated line now ("built by row 3-14a"); **Closed by** Story 3.14a AT landing |
| `3.19-CR2-W2` (~16553) | Renewal reminders not held back for a standing death report; "what a deceased member's family is sent is the Epic 5 dispatcher's to settle — and may be a Panel question"; re-trigger the Epic 5 sink story | **Closed by** Story 3.14a AT landing — `-582` item 4 decided it as the author's (the family half) and the Panel was told (T2); the living-member half moves to DL3's item |
| `3.19-CR2-W1` (~16552) | The lock-in tick's already-aborted guard; re-trigger names rows `3-14a` / `3-14b` | DL2 (A): **Closed by** Story 3.14a AT landing. DL2 (B): a dated line correcting the trigger |
| "Story 3.14 LANDED … NOT closed" list (~16537) | `3.14-N4` — row `3-14a` | Dated line AT landing |
| Living member wrongly reported dead (NEW, DL3) | No renewal reminder push while the report stands; can lapse where the fee is required | Per DL3 — (B): a NEW item + a Row 59 dated line |
| Verifier console validity panel after a post-death lapse (NEW, DL1 (A) cost (i)) | "Not active" / "Not valid" computed at `now` for a member who was `active` at death — display only | NEW item, owner BigDev; trigger *"the first Pariwar makes the fee required"* (no lapse can happen before) |
| Read surfaces (NEW — said, not built) | The family can still READ news and open surveys in the app (`banners/audience.ts`, `listOpenSurveysForMember`) | ⛔ an item unless BigDev wants one: `-582` item 4 names DISPATCH only; recorded in the decision entry's "Not decided here" |
| roster Row 66 leg (d) (`docs/launch-gate-inventory/inventory-roster.md`) | *"row `3-14a-…` landed"* | Dated line AT landing: (d) read as MET; Row 66 stays OPEN on (c) (row `3-14b`) and (e) |
| `sprint-status.yaml` rows `3-14b`, `3-17a` | Both add guards to the rewritten renewal tick | ⛔ edit; ⚠ 3-14b's removed-member reminder skip will sit beside this story's step (3) guard — its story must read AC3 |

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry is committed FIRST, alone, on this branch, before any code. Per
> [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [ ] **Task 0 — Preflight and records (BEFORE any code)** (AC: 8)
  - [ ] 0.1 Work ONLY in this worktree, by absolute path ([[feedback_worktree_session_never_cd_to_main_checkout]]); `git branch --show-current` before EVERY
        commit ([[feedback_concurrent_review_agents_mutate_tree]]). `git fetch origin`; rebase onto `origin/main` if it moved. Re-derive LIVE on every ref
        and worktree: the next decision id (`-589` on `25a534b4`; peers: `story/14-5-…` at `-581`, `story/3-14-…` at `-586`), the ledger letter
        (`2026-12-13l` is this story's creation line ⇒ next `2026-12-13m`, unless it moved). No migration (high-water `0237`, untouched).
  - [ ] 0.2 Put DL1–DL4 to BigDev (recommended first, one `AskUserQuestion` round; DL3 with its §0 reasoning), plus the Policy-meaning sentence. Record
        the answers in the decision entry.
  - [ ] 0.2b If any answer differs from the recommended option, amend "The rule", every AC, every Task and the Policy-meaning sentence that carry the
        old answer BEFORE any code, and grep the file for the old wording ([[feedback_re_rank_options_after_validate_findings]]).
  - [ ] 0.3 Re-read the Niyamavali (§2.3, and a search for news / notice / reminder / death) and record the result in the decision entry (at creation:
        SILENT).
  - [ ] 0.4 Decision entry (author-commit) carrying DL1–DL4, the Policy-meaning sentence and the Niyamavali result — written FIRST, committed ALONE
        (`governance(3.14a): …`). Anchor the insert on `^### Decision ` with `re.M` (the preamble quotes the heading); try the write first, ask once if
        refused ([[project_decision_log_writes_user_inserted]]). If DL3 (A): the routing note from the template, committed alone, Hindi to BigDev first.
  - [ ] 0.5 Dispose every row of "Everything this landing triggers" (dated lines; the NEW items with owners and triggers; ⛔ "Closed by" before landing).
  - [ ] 0.6 Add the **Story 3.14a** block to `epics.md` after Story 3.14 (this story's ACs, summarised).
  - [ ] 0.7 Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; read first, guard on size, verify `yaml.safe_load`
        and the row count); row `ready-for-dev → in-progress`.

- [ ] **Task 1 — News dispatch** (AC: 1, 5, 6)
  - [ ] 1.1 `packages/domain/src/news-blog/audience.ts`: import `noStandingDeathReportSql` from `../claim/death-report.js`; add the conjunct to the
        `members-all` and `state` arms' `.where(and(…))`. Keep every existing comment about literal qualifiers, fail-closed and "⛔ NO `.limit()`". Correct
        the header's `members-all` bullet and the `NEWS_DISPATCH_MEMBER_STATES` doc (AC6).
  - [ ] 1.2 Legs in `packages/domain/tests/integration/news-blog/news-blog.spec.ts` (`members-all`) and
        `packages/domain/tests/integration/member-geo/news-blog-state-audience.spec.ts` (`state`) — AC1 (a)–(f). Seed claims with `seedClaim`
        (`tests/integration/_helpers.ts:432`, `deceasedMemberId`; it sets `app.claim_state_writer` itself) BEFORE entering app scope, as those specs
        seed members; a released claim needs a `claim_nominee_findings` row with `kind = 'member_found_innocent'` (read the table's NOT NULL columns
        and the partial unique index, `schema/claim_nominee_findings.ts`, before writing the insert).

- [ ] **Task 2 — Survey dispatch** (AC: 2, 5)
  - [ ] 2.1 `packages/domain/src/surveys/read.ts`: the same conjunct on both paths of `resolveSurveyAudienceMemberIds`; correct the "ONE AUTHORITY"
        header (AC2) — ⛔ touch `isMemberInSurveyAudience` or `SURVEY_DISPATCH_MEMBER_STATES`.
  - [ ] 2.2 Legs in `packages/domain/tests/integration/surveys/surveys.spec.ts` beside the existing `resolveSurveyAudienceMemberIds` legs (~:620-670).

- [ ] **Task 3 — Renewal reminders** (AC: 3, 4, 6)
  - [ ] 3.1 `packages/domain/src/member/renewal-scheduler.ts`: keep the value of `lockAndReadDeathReport`; in step (3) push no reminder when it is
        `true` and record the member once in `deathReported` if any offset matched today (AC3). Add `deathReported: string[]` to `RenewalTickResult`
        (doc: "a reminder due today was withheld — a standing death report (Story 3.14a, DL1)") and to the `result` initialiser. Counted INSIDE the
        candidate transaction like the other counters (the pre-existing `3.19-CR2-W4` pattern — a rolled-back candidate may over-count; not fixed here).
        Correct the header's step (b) / (f) text (AC6). ⛔ Change the scan, the pre-classification, the order of reads, `RENEWAL_REMINDER_OFFSETS` or the
        `FeeRequiredReader` contract.
  - [ ] 3.2 `apps/jobs/src/member-renewal-lifecycle.ts`: `deathReported` in the info output; header sentence (AC4). Update the wrapper test that pins
        the output (`apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts` — the one jobs test naming `neverPaid`).
  - [ ] 3.3 Live-DB legs (AC3 (a)–(d)) in a NEW `packages/domain/tests/integration/member/renewal-death-report.spec.ts`, own-committing (the tick commits
        per candidate — the rollback helpers do not apply), every tick scoped with `pariwarIds: [p]`, fresh Pariwars, assertions on THIS run's member ids
        ([[project_ci_flakes_seen_2026_12_02]]; `3.19-CR3-W3`). Seed the claim the way `lock-in-expiry.spec.ts` DL4 leg does (~:322-331: a raw
        `INSERT INTO claims … 'intake_pending'` under `SET LOCAL app.claim_state_writer = 'on'`, committed), and assert `isDeathReportStanding` is `true`
        before the tick. Reminder days: build the member so that today (IST, read from the DB — [[project_ist_vs_utc_test_date_window]]) is exactly
        `P + 30` by shifting the WHOLE history (`seedMembershipYearMember` with `joinedAt` and `payments`), never by ticking at a future `now`.

- [ ] **Task 4 — (DL2 (A) only) The lock-in tick's abort guard** (AC: 7)
  - [ ] 4.1 `packages/domain/src/member/lock-in-expiry.ts`: drop `lastStarted !== null` from the abort line; `resumeAfter` keeps `opts.startAfter` when
        nothing started. Nothing else in the file changes.
  - [ ] 4.2 Two legs (already-aborted ⇒ nothing started, no event, all due `unprocessed`; `resumeAfter === startAfter`) in the lock-in spec family,
        copied in shape from `renewal-tick-controls.spec.ts`.

- [ ] **Task 5 — Proofs and gates** (AC: 1–7)
  - [ ] 5.1 Every new leg is run against a mutant of the code it protects (the conjunct removed from ONE arm at a time; the `deathReported` guard
        removed; the abort condition restored); say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
        `vitest -t` is a regex — a name with `(a)` matches nothing ([[project_vitest_t_filter_regex_false_green]]).
  - [ ] 5.2 `EXPLAIN (ANALYZE, BUFFERS)` of the news `members-all` query with the conjunct at ≥ 10k `active` members in one Pariwar and ≥ 100 claims;
        record it in the Debug Log; an index only with evidence (none expected — `claims_deceased_member_id_idx`).
  - [ ] 5.3 The N1 fence (`apps/api/tests/unit/erasure-and-death-report-fence.test.ts`) passes UNEDITED; the domain UNIT suite passes (import cycle);
        `typecheck`, lint (ESLint runs per package cwd — [[project_eslint_config_per_package_cwd]]).
  - [ ] 5.4 `ci:local` on a fresh dedicated container (`postgres:16.16-alpine` — 3.14 / 3.19 practice; known machine-load reds: [[index_ci_and_db_tests]]);
        the friction-budget gate may need a "Story 3.14a disposition" block ([[project_friction_budget_baseline_ratchet]]). GitHub `ci.yml` on the PR tip
        is the judge; `code-escrow-mirror` is red on every push for an unrelated reason ([[project_code_escrow_mirror_red_on_every_push]]).

- [ ] **Task 6 — Landing and records**
  - [ ] 6.1 First push with an explicit refspec (`git push -u origin story/<key>:refs/heads/story/<key>` — the branch has no upstream;
        [[project_story_branch_upstream_is_main]]); PR; land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]).
  - [ ] 6.2 Records AT landing only: ledger "LANDED", row `review → done`, the "Closed by" lines (Task 0.5's table), roster Row 66 dated line (leg (d)
        MET; ⛔ "merged ≠ live"), the `epics.md` LANDED line.

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | Today | This story | Preserve |
|---|---|---|---|
| `packages/domain/src/news-blog/audience.ts` (UPDATE) | `members-all` / `state` select on state only | + the conjunct in both arms; header + doc corrected | literal qualifiers in the district subquery, fail-closed empty audience, no `.limit()`, `role`/`cohort` arms, the moderation-blind comment |
| `packages/domain/src/surveys/read.ts` (UPDATE) | both paths select on state only | + the conjunct on both; "ONE AUTHORITY" header corrected | `isMemberInSurveyAudience` as the authority, the in-memory lift, no `.limit()`, the re-declared state list |
| `packages/domain/src/member/renewal-scheduler.ts` (UPDATE) | death answer discarded; reminders pushed for every due member on the day | answer kept; reminders withheld; `deathReported` | scan, pre-classification, read order, intake key FIRST, marker before switch, one step per tick, `FeeRequiredReader` + SAVEPOINT contract, budget, ring, R6 resume |
| `apps/jobs/src/member-renewal-lifecycle.ts` (UPDATE) | info output without it | + `deathReported` count | cron, reader memo, alarm kinds, `singletonKey` on `P`, no-op sink |
| `packages/domain/src/claim/death-report.ts`, `claim/death-report-lock.ts` (UPDATE — header comments only) | caller lists | + the new callers | the predicate, the leaf import rule |
| `packages/domain/src/member/lock-in-expiry.ts` (UPDATE — DL2 (A) only) | abort exempts the first candidate; null resume when none started | AC7 | everything else (DL4 A: no death guard) |

### ⛔ Do not touch (each is fenced; a reviewer will treat a change here as a finding)
- The release SQL anywhere but `claim/death-report.ts` (N1 fence); the fence's allow-list.
- `peer-mesh-read.ts`, `known-people.ts`, `nominee/member-links.ts` — already filtered; and ⛔ a moderation predicate anywhere (row `3-14b`; AI-7-2 still
  stands for the donor roster — `payload.ts`).
- `VALID_STATES` / `deriveIsValid` / `deriveIsAssignable` / `assignable-roster.ts` — the deceased-on-the-roster gap is NOT this row's.
- `member/overlay.ts` and its freeze constants (the STANDING FENCE in [[project_death_is_an_overlay_not_a_state]]: a new source or reason for the freeze
  must re-examine the directory). This story reads the claim predicate, never the overlay.
- The reducer, event registry, payload schemas, `members.state` (projector-only), `RENEWAL_REMINDER_OFFSETS`, `GRACE_END_OFFSET_DAYS`.
- The read surfaces: `banners/audience.ts`, `listOpenSurveysForMember`, the news feed reads.

### Facts already established (do not re-investigate)
- After filing, no claim path reads the deceased's lifecycle state / validity / membership year to decide anything (traced 2026-12-13): the intake door
  runs before the first claim (`icp.ts` `tryConverge` / `overrideIntakeAttempt`, only when no report stands) and is open for grace and lapsed; the
  membership check reads the joining and first lock-in events, KYC columns and the death date (`membership-check-read.ts`, `joining-wait.ts`,
  `fee-death-date.ts`); approval warnings read the CLAIM's state. Two side effects only: the verifier console's validity panel (display, computed at
  `now`) and the donor roster at later cycle freezes.
- The news and survey resolvers run inside the worker's `withPariwarScope` transaction (RLS on): `claims` and `claim_nominee_findings` are tenant tables
  and the predicate also binds `c.pariwar_id` to the member's Pariwar — a report in another Pariwar can never exclude.
- The renewal tick's reminders reach members only through `remindersDue` → `boss.send(QUEUE_NAMES.RENEWAL_REMINDER, …)` in the jobs glue; ONE place to
  withhold them. Reminders fire only where the fee is required and only on the exact IST day (`3.17 W9`, not retried).
- `seedMembershipYearMember` (`packages/domain/src/test-utils/membership-year-seed.ts`) seeds an `active` / `active-in-grace` member with a year, by
  shifting the whole history (Story 3.19).
- `project-context.md` does not exist; the persistent facts are `_bmad/custom/bmad-create-story.toml`; the review checklist is
  `_bmad/custom/load-bearing-invariant-checklist.md` (families 1–13 — 3 tenant boundary, 9 deliberate-vs-oversight, 10 closure honesty, 11 AI-10-1 apply here).

### Existing patterns to reuse (do not reinvent)
- `directory-read.ts` `NOT_DECEASED` (~:184-185) — the set-based call with literal `"members"` qualifiers.
- `identity-validation.ts` (~:739) and `kyc/identity-documents.ts` (~:725, :735) — `noStandingDeathReportSql` inside a list query.
- `lock-in-expiry.spec.ts` DL4 leg (~:315-372) — seeding a committed standing report for an own-committing tick, and asserting it reads set first.
- `renewal-membership-year.spec.ts` / `renewal-tick-controls.spec.ts` — the 3.19 tick fixtures, `pariwarIds` scoping, the aborted-signal legs.

### Traps recorded by earlier stories (read the story where one applies)
- Drizzle correlated subquery with a same-named outer column collapses to a tautology ([[project_epic6_drizzle_correlated_subquery_bug]]) — pass
  `` sql`"members"."member_id"` ``, ⛔ the `members.memberId` Column object.
- A fixture that does not actually set the overlay makes "is excluded" pass for the wrong reason — assert the report stands first (3.14 R2-P2).
- Live specs run in parallel forks: scope every tick (`pariwarIds`), assert on THIS run's ids (`3.19-CR3-W3`).
- Markdown `**…**` inside a JSDoc can close it ([[project_markdown_emphasis_closes_jsdoc]]); Prettier is not enforced — hand-format
  ([[project_prettier_not_enforced]]).
- A type-only import closing a runtime cycle is invisible to `tsc` ([[project_type_only_import_cycle_trap]]).

### Project Structure Notes
- No new module, package, migration, route, contract, copy key or flag. One new spec file; the rest are edits.

### Previous-story intelligence (3.19, landed 2026-12-13, PR #393; 3.14, landed 2026-12-12, PR #392)
- 3.19 rewrote the renewal tick to scan members, take the intake key first and read the year unbounded; its header step (b) is where this story starts.
  Its round-2 deferrals name this row twice (`3.19-CR2-W1`, `-W2`).
- 3.14's DL4 A is the reason this row exists; its Policy-meaning table lists the six `active` readers and which already filter a death.
- Test practice: a dedicated `postgres:16.16-alpine` container; jobs pools need `?sslmode=disable`; `ci:local` known reds are machine load.
- Commit titles: `records(3.14a): …`, `governance(3.14a): …`, `fix(3.14a): …` / `feat(3.14a): …` — governance and records each committed alone.

### References
- `.decision-log.md` `2026-12-12-582` (item 4 DL4 A, Costs (2), item 5 Row 66 (d)), `-584` (item 4 T2; Q3 A → row `3-14b`), `-587` (item 9 DL9 A — order),
  `-588`; `-423` Q1 (a) reading (via `death-report.ts`'s header).
- `_bmad-output/implementation-artifacts/3-14-lock-in-expiry-producer.md` (Policy-meaning table, DL4), `3-19-membership-year-anchored-on-joining-and-verification.md`
  (AC6–AC8, DL7).
- `_bmad-output/implementation-artifacts/deferred-work.md` `3.14-N4`, `3.14-N5`, `3.19-CR2-W1`, `3.19-CR2-W2`, `3.19-CR2-W4`, `3.19-CR3-W3`.
- `docs/launch-gate-inventory/inventory-roster.md` Rows 59, 66, 67.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md` (T2); `…/trustee-panel-routing-note-TEMPLATE.md` (§0).

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-13 — Ultimate context engine analysis completed - comprehensive developer guide created (`bmad-create-story 3.14a`, v1.0). Ready AT TASK 0:
  DL1–DL4 and the Policy-meaning sentence are BigDev's to answer; no code until the decision entry is committed.

### File List

- `_bmad-output/implementation-artifacts/3-14a-reported-dead-member-skipped-by-news-surveys-renewal.md` (NEW — this story)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — ledger `2026-12-13l`; row `3-14a` backlog → ready-for-dev; a dated line in its block

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-13 | v1.0 | Created (`bmad-create-story 3.14a`) on `story/3-14a-…` (own worktree, off `origin/main` `25a534b4`). Scope from `-582` item 4, `-584` T2, `-587` item 9, the row block, `3.14-N4`, Row 66 (d). Traced: no claim path reads the deceased's state after filing (DL1 (A)'s basis). DL1–DL4 PROPOSED. |
