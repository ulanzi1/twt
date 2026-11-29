---
baseline_commit: 891f5529eba12380f7c199d993ef6d488e197b57
---

<!--
  v1.0 — created 2026-11-28 by `bmad-create-story 6.27e` (worktree `.claude/worktrees/6-27e-visitor-reads-own-instructions`,
  branch `story/6-27e-visitor-reads-own-instructions`, cut from origin/main `891f5529`). BigDev typed "6.37e"; 6.37e is `done`
  (landed 2026-10-22), and BigDev confirmed in session that 6.27e was meant.
  v1.2 — 2026-11-28, Task 0.1 ANSWERED by BigDev to the create-story session: VB1 (C) with the status conjunct, VB2–VB5 (A),
  and a NEW VB6 (A) (the scheduler may update the briefing). The ACs, Tasks and mutant table below are written to those
  answers (Task 0.3's amendment, done before code). The relay idea ("send other staff's notes to the scheduler") is NOT in
  this story — a candidate item in `deferred-work.md`.

  Glyph register (as in 6.27b): ⛔ only on a negation word · ⭐ key fact · ⚠ hazard. ⚠ Inside a QUOTATION from
  `.decision-log.md`, a Panel routing note / agenda, or code, a bare `⛔` stands for the word "not" (the log's own register) — e.g. "⛔ put, ⛔ ruled"
  reads "not put, not ruled". Quotations keep their bytes; do not re-gloss them.
  ⛔ No `file:NNN` pointer into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — cite decisions by id and
  rows by key. Source-code line numbers below are AT THE BASELINE `891f5529`; re-read before editing (Task 0.0).
  Letter prefix: VB1–VB6 = this story's build decisions (grepped unused across `implementation-artifacts/` on 2026-11-28).
  Cross-story letters are qualified by their owning story (6.27b D1 B, V1 A, X1 A, X3, X6, Y1–Y3, Y6, Y8, V6; `-310` CF2).
-->

# Story 6.27e: The Person Sent on a Ground Visit Reads the Instructions Written for Them `[SURFACE]`

Status: done

> **WHAT THIS STORY IS.** It builds Trustee-ratified `2026-11-27-521` option C. The row was placed by author-commit
> `2026-11-27-523` item 1. Story 6.27b (`done`) built option A, so today both of these stay withheld:
> - the scheduler's briefing on the visitor's own visit;
> - a Super Admin's direction addressed to a staff member whose own visit on that claim is pending.
>
> This story makes these changes:
> - Those two instructions become readable by the person they are written for. For the briefing, a new marker on the visit
>   row records that the note was written AS a briefing (VB1 C), so a note written later over it is never mistaken for one.
> - The scheduler can update the briefing while the visit is still scheduled (VB6 A).
> - The ratified warning goes on every box that writes one of the two instructions: the schedule box, the new update box
>   and the direction box.
> - The tests that pin A are changed to pin C.
>
> Every other staff note stays withheld from a hidden reader, and the neighbours' answers stay hidden until the visitor's own
> record is complete (`-310` CF2, unchanged).
>
> **Not urgent** (`-523` item 1: "⛔ Urgent"; item 4: "whenever there is a gap"). Until this is built the system fails CLOSED, which is stricter
> than the ruling. The system is not in production, and nothing on a go-live list waits for this story (`-521` Consequence 2).

> **What already ships (reuse it; rebuild none of it):**
> - the hidden-reader predicate (`peerSectionHiddenFromActorSql` / `readOwnVisitPendingClaimIds`,
>   `packages/domain/src/claim/approver-own-visit.ts`);
> - the shared note helpers (`apps/api/src/modules/claims/hidden-reader-notes.ts`);
> - the recorded authors (migration `0159`: `notes_author_actor_id`, `uploaded_by_actor_id`);
> - the explicit withheld representation (`@twt/contracts` `withheld-note.ts`, admin `<WithheldNote>`);
> - the actor-id comparator `claim.isSameActorId`.
>
> ⭐ **What is new, and nothing more:** ONE migration (a non-PII boolean `notes_is_briefing` on `claim_ground_inspections` —
> VB1 C), ONE endpoint (update the briefing — VB6 A), and ONE response field on the ground-inspection read
> (`briefingEditable` — VB6 A). **No new permission key and no new DB read** on either read surface: the visit row already
> carries `inspector_actor_id` and `status` (plus the new marker, and `scheduled_by_actor` for `briefingEditable`), and the direction row already carries `directed_to_actor`.

## Story

As a staff member sent on a ground visit to a claim,
I want to read the briefing from the person who scheduled the visit, and a Super Admin's direction addressed to me,
so that I can do what I am asked — while I still cannot see what the neighbours said.

## The ruling this story builds (quoted as ratified)

**`2026-11-27-521` (Trustee-ratified, DR + KB; relayed "8. Q C")** — the question as put: *"When a staff member has been
sent on a ground visit to a claim — and so must not yet see what the neighbours said — may they still read the instructions
written for them: the visit briefing from the person who scheduled the visit, and a Super Admin's direction addressed to them
about that claim?"* — **C** as put: *"As B, but the writing box carries a warning: "The person you are sending has not seen
the neighbours' answers. Do not repeat them here.""*, where **B** as put is *"The visitor reads the briefing and any direction
addressed to them."* What changes for a person, as put: *"The visitor can do what they are asked; staff are reminded of the
rule each time."* Cost as put, accepted: *"Relies on staff following the warning; the system still cannot check. Still a
widening, though a narrower one."* C being "As B", **B's cost as put comes with it, narrowed by the warning:** *"Whatever the
author wrote reaches the visitor early — possibly a neighbour's answer. This widens your ruling."* (`-521` item 1; the routing
note's RULED block: *"C being "as B", B's cost too, narrowed by the warning."*)

- ⭐ **What the Panel was told "the briefing" is** (routing note E3): *"The visit briefing is the free-text `notes` on the visit
  record, written at scheduling"*. Any rule that also releases a note written by findings / completion / refusal, or a note
  on another visit row, reaches past that — see VB1. ⚠ E3 is headed *"What the code actually does (as of this note)"*: it
  describes the code then, when scheduling was the only briefing write; it is not ratified text. The ratified words name
  the WRITER (*"the person who scheduled the visit"*) and the CONDITION (*"the writing box carries a warning"*) — see VB6.

- **The warning's words are ratified as put, word for word:** *"The person you are sending has not seen the neighbours' answers. Do not repeat them here."* ⚠ The apostrophe in *neighbours'* is **U+0027** (straight) in both the decision log and the routing note (checked byte-wise 2026-11-28). The admin module files use U+2019 elsewhere, for example *"The admin’s user id"*. **Do NOT "fix" the warning to U+2019.**
- **Supersedes `-310` CF2 in part, for those two instructions only.** *"The rest of CF2 is unchanged: the neighbours' answers themselves stay hidden from the visitor until their own record is complete, then only where the family and the neighbours differ, ⛔ never who said it."*
- **What it does NOT cover (quoted):** *"Every other staff note on the claim — approval, denial, escalation, R9 vote and return notes, the correction-closure notes, other visits' notes and captions, the death-certificate review note, nominee determination / correction notes — stays withheld (the author's D1 B / V1 A / X1 A). C names two instructions only."* Also *"Y2's (C) (a response refused to a directee who cannot read the direction) — ⛔ put, ⛔ ruled."*
- **Left to the build (quoted):** *"which screens show the briefing and the direction to the visitor; whether the warning shows every time or only when the person chosen has a visit pending ("each time" is the words as put); whether a REscheduler's note is "the briefing" (Story 6.27b Y8 records a reschedule's note author as "the scheduler"); whether the warning goes on the Super Admin's direction box in the same words … These are the build's. Changing the warning's words is the Panel's — they are ratified as put."* ⇒ VB2–VB6 below are **the author's (BigDev's)**; under the routing template's §0 gate none of them goes to the Panel. ⭐ **As answered (VB1 C with the status conjunct; VB6 A, the scheduler only), no Panel question exists.** VB6 A matches the words as put: the updated note is still *"the visit briefing from the person who scheduled the visit"*, and it is written in a box that carries the warning. ⚠ **VB1 is the author's only on its (C) option WITH the status conjunct** (the option picked). Option (A) also releases notes `-521` did not name — a findings note the scheduler writes LATER as an override holder on the visitor's still-scheduled row (no warning box), and notes on OTHER visit rows (superseded, a completed `certificate_check` row, inherited) — which is past "C names two instructions only", past "other visits' notes" in its "What it does NOT cover" list, and past the briefing as the Panel was told it ("written at scheduling"). (B) keeps only the findings half; (C) without the status conjunct keeps only the other-rows half. BigDev picked (C) with the conjunct, so neither half goes to the Panel.
- **A rescheduler's briefing is written without the warning.** There is no reschedule form in the admin app (Dev Notes), so a rescheduler writes through the API alone. `-521` leaves whether a rescheduler's note counts to the build, and every VB1 option counts it; record that the warning cannot reach that writer. (A reschedule is also the route when the scheduler has moved on: whoever reschedules becomes the visit's scheduler, and so can update its briefing — VB6.)
- **Notes written before this story ships were written without the warning.** Under VB1 C they stay withheld anyway: the new marker is `false` on every existing row (no backfill — [[feedback_record_unattested_no_backfill]]), so only a briefing written after the migration is released. The system is not in production (`-521` Consequence 2), so no real note is affected; the decision entry says so.
- **`2026-11-27-523` item 1** (author-commit) names the scope: the two read paths (`withheldUnlessAuthor` in `claims.ground-inspection.handlers.ts`; `directionWithheld` in `claims.correction-escalation.handlers.ts`), *"the ratified warning on both writing boxes"* (`GroundInspectionPage.tsx`, `EscalationPanel.tsx`), and the two tests that pin A (`ground-inspection.spec.ts`, `correction-closure.spec.ts`). VB6 adds a third briefing box (the update box on the visit card), which carries the same warning — C's own condition (*"the writing box carries a warning"*); `-523` item 1 named the two boxes that existed then.

## 📜 Policy meaning (AI-10-1)

**This story introduces or changes NO predicate that gates a member's access to a benefit.** In the member's terms:
*nothing changes for any member or family — what they are told, what they are owed and what they can do are exactly as before;
only a staff member whose own ground visit on the claim is pending may now read the briefing for that visit and a Super Admin's
direction addressed to them about that claim.*

- ⚠ The approval rests on the visitor's record, and this story bears on how independent that record is. The Panel accepted that cost in `-521` item 1. This story changes no approval rule.
- **Niyamavali:** not checked by this story. The Niyamavali is a rulebook, not ratified ([[feedback_niyamavali_rulebook_not_spec]]). `-521`'s own Policy meaning says the same: *"Checked against the Niyamavali (a rulebook, ⛔ ratified): ⛔ checked by this entry."*

## ⚖️ Build decisions VB1–VB6 (ANSWERED 2026-11-28 — BigDev, to the create-story session)

> ⭐ **ANSWERED:** **VB1 (C) with the status conjunct · VB2 (A) · VB3 (A) · VB4 (A) · VB5 (A) · VB6 (A).** BigDev's words are in
> Debug Log (a). The ACs, Tasks and mutant table below are written to these answers. The options are kept as they were put,
> with their costs, so the decision entry (Task 0.2) can quote them.

The §0 gate applies: VB2–VB6 are the build's (`-521` "How and where it is built"), so each is an author-commit. VB1 is the
build's only on its (C) option with the status conjunct (see "Left to the build" above) — the option picked. Each one lists
its options with an honest cost.

**VB1 — Which visit note is "the briefing" (answers `-521`'s rescheduler question). ⭐ ANSWERED: (C) with the status conjunct** (put with no recommendation; BigDev, after a plain-words explanation: *"yeah option C is fine for VB1"*).

⭐ The one fact that decides it: **the visit row carries ONE notes column and ONE author column, and no column says WHEN the
note was written.** Schedule and reschedule set the author to the scheduler (`ground-inspection-persist.ts` `:562` / `:704`);
findings, complete and refusal set it to the ACTING actor (`:773` / `:1043` / `:1477`), and no column on the visit row records
that an override was used (only the audit context does — `override_actor_id` — which the read cannot use). The person who scheduled the visit can hold the override key (a Super Admin holds every key; a District Admin who also
holds `pariwar_admin` can both schedule and override — the spec's supervisor at `ground-inspection.spec.ts:1064-1066` has that
grant shape), and `recordGroundInspectionFindings` runs on a still-`scheduled` row, so the visitor stays hidden while it is
written. ⇒ Under "author == scheduler", a findings note the scheduler writes LATER is indistinguishable from the briefing.
(Completion and refusal also write the note, but they move the row off `scheduled` — to `completed` / `photo_refused` /
`evidence_unavailable` — and completing a full visit ends the hide; they matter only when the reader still has another pending
row.) That note is not one of `-521`'s two instructions ("C names two instructions only"), is not "written at
scheduling" (routing note E3), and is written where there is no warning box (findings has no admin caller — 6.27b Y1; the
refusal box `RefuseAction` gets no warning). 6.27b review item X1 already named the motive: *"A District Admin who orders a
visit BECAUSE a neighbour contradicted the claim would naturally write why there …"*

- **(A)** A visit row's `notes` is readable by a hidden reader when BOTH of these hold, whatever the row's status, on own AND inherited console rows:
  - the reader is that row's recorded inspector: `isSameActorId(row.inspectorActorId, reader)`;
  - the note's recorded author is that row's scheduler: `notesAuthorActorId !== null && scheduledByActor !== null && isSameActorId(notesAuthorActorId, scheduledByActor)`.

  A reschedule writes a NEW row whose `scheduled_by_actor` is the rescheduler (`claims.ground-inspection.handlers.ts` `reschedule`, `scheduledByActor: ctx.actorId`), and marks the old row `superseded` with its inspector kept. So the rescheduler's note IS the briefing of the visit the person is now sent on. A legacy row with no author recorded, or with `scheduled_by_actor` NULL (the column is nullable), stays withheld (fail CLOSED).

  Cost: (1) ⚠ **§0 — outside `-521` C:** the scheduler's later override note (above) is released. (2) ⚠ **§0 — also outside `-521` C:** it releases notes on rows that are not the visit the reader is now sent on: a `superseded` row they were the inspector of; a completed `certificate_check` row on this claim (that does not end the hide — `approver-own-visit.ts:59-63`); and, on the console, an INHERITED row (another claim's completed visit — `claims.verifier-console.handlers.ts:1186-1194`) whose note is still the scheduler's. Each is arguably "written for them", but each is one of "other visits' notes", which `-521`'s "What it does NOT cover" list keeps withheld by name. (The inherited release is no new disclosure — that row is completed, so its inspector is not hidden on the source claim — but it is still past the words.) Picking (A) routes BOTH (1) and (2) to the Panel BEFORE code.
- **(B)** As (A), but only on a row whose status is `scheduled` (which also excludes every inherited row — those are completed). Cost: (1) ⚠ **§0 — the findings half of (A)'s edge remains:** a findings note the scheduler writes as an override holder is on a still-`scheduled` row, so the status filter does not close it (completion and refusal move the row off `scheduled`, so (B) does close those, and it closes (A)'s cost (2)). Picking (B) routes the findings edge to the Panel BEFORE code. (2) The visitor loses the briefing of an earlier row (a `superseded` row, or a completed `certificate_check` row). The visit they are now sent on is always `scheduled` (that is what makes them hidden — `approver-own-visit.ts:54-58`), so they lose nothing on it. One status conjunct; no new read.
- **(C)** A provenance flag on the visit row (for example `notes_is_briefing boolean NOT NULL DEFAULT false`): schedule and reschedule set it `true` when they write a note; findings, complete and refusal set it `false` whenever they write `notes`. The rule is then: reader is the row's inspector AND `notes_is_briefing`, with or without `status = 'scheduled'` (as (B)). ⚠ Without the status conjunct, (C) still carries (A)'s cost (2) — the other rows — and that half goes to the Panel. Cost: a migration (a non-PII boolean on a table carrying Tier-1 columns; add a new migration, never regenerate an applied one — [[project_live_db_test_gotchas]]); a change to all five notes writers; legacy rows stay `false` and so stay withheld (fail CLOSED). ⭐ (C) WITH the status conjunct is the only shape that releases exactly the briefing the Panel was told about — no Panel question.

Whichever is picked, a rescheduler's note counts as "the briefing" (`-521` leaves that to the build), and it is written through the API alone, with no warning box.

⭐ **The rule as built (VB1 C with the status conjunct):** a visit row's note is readable by a hidden reader when the reader
is that row's inspector (`isSameActorId(row.inspectorActorId, reader)`) AND `row.notesIsBriefing === true` AND
`row.status === 'scheduled'` — or, as today, when the reader wrote it. ⚠ One consequence to state, not to fix: findings,
completion and refusal still REPLACE the one note (today's behaviour), so a scheduler who writes findings as an override holder
also erases the briefing; the visitor then sees "Not shown". To change a briefing the scheduler uses VB6's box instead.

**VB2 — A visit addressed to the visitor that carries NO note (6.27b Y3). ⭐ ANSWERED: (A).**
- **(A, recommended)** Y3 is kept. A row the hidden reader cannot read a note on (no note, a third person's note, or a legacy note) reads the same: `[null, 'own_visit']` (or `check_failed`). Only a readable briefing or their own note shows text. Cost: on a visit with no briefing, the visitor sees "Not shown while a ground visit on this claim is assigned to you." and may think an instruction exists. They can ask the scheduler. It adds no presence signal about the NEIGHBOURS' answers ([[feedback_withholding_must_be_uniform]]). ⚠ One staff-side signal remains under every option: a briefing the visitor once read that later reads withheld tells them someone wrote over it with findings, completion or refusal (the scheduler included, under VB1 C). That is about staff, not the neighbours, and is accepted.
- (B) A note-less row addressed to the visitor reads `[null, null]` ("no note"). Cost: "no note" then differs from "a third person wrote over the note" at first sight too (not only after a read), so the visitor learns at once that someone other than the scheduler (an override holder) wrote on their visit. A wider staff-side signal, and it changes the 6.27b Y3 legs.

**VB3 — Which direction surfaces release the text to its directee (answers the epics entry's open item on the escalation detail — a case of `-521`'s "which screens"). ⭐ ANSWERED: (A).**
- **(A, recommended)** One rule: a direction's TEXT is readable by the person it is addressed to (`isSameActorId(d.directedToActor, reader)`) on every surface that shows it. That covers four surfaces:
  - the directee's inbox;
  - the creation echo;
  - the response echo;
  - the escalation DETAIL, where only the directions addressed to the viewer are released.

  Every other note on the detail stays withheld under 6.27b V6. That includes the request, the Pariwar Admin's decision, the review, the marks, other directions' text, and every direction's RESPONSE (V6 withholds even the reader's own words on the detail). The detail is Super-Admin-only (key `claim.review_escalated_closure`), so this case is a Super Admin who is both the directee (holding `district_admin` or `pariwar_admin` in the Pariwar, D18) and has their own visit pending.

  ⚠ **The detail releases to the DIRECTEE only — never to the creator.** On the inbox and both echoes a direction's text is readable to its creator too (today's rule); on the detail V6 withholds even the reader's own words, and that stays: a hidden Super Admin's OWN created direction stays withheld on the detail. So the detail must NOT reuse `directionWithheld`.

  Cost: a few lines on the detail. The detail's withholding is no longer "every note", but no other note changes. Per-item check: the hidden viewer's screen differs only by the text of a direction addressed to them, which C allows. So the release is not a presence channel. A keeps one asymmetry it does not create: a hidden creator reads their own direction in the creation echo and sees it withheld on the detail (V6, unchanged).
- (B) The detail keeps 6.27b V6 unchanged, and the directee reads the direction in their inbox. Cost: the same reader sees one note readable in the inbox and "Not shown" on the detail, which is two rules for one note. `-521` Consequence 1 (the author's trace, not ratified) lists the detail (`:196`) among the places where "the code still builds A".

**VB4 — When the warning shows and on which box (answers `-521`'s "each time" and "same words" questions). ⭐ ANSWERED: (A).**
- **(A, recommended)** The warning is shown ALWAYS: static text tied to each box by `aria-describedby`, not a live region, and in the ratified words byte for byte on EVERY box that writes one of the two instructions. The boxes are the briefing box (`ScheduleForm`'s notes input), the update-briefing box (VB6), and the Super Admin's direction text box (`DirectionForm`).

  On the briefing box, the person being sent is hidden once the visit is scheduled UNLESS they have already completed a full (non-`certificate_check`) visit on the claim (`approver-own-visit.ts:59-63`) — a repeat visitor has seen the answers. On the direction box, the directee may have no pending visit at all. In both cases *"has not seen"* is then not strictly true. The words stay as ratified, because changing them is the Panel's. Cost: that slight inaccuracy, on every box.
- (B) The direction box shows the warning only when the named directee has a visit pending on the claim. Cost: a new read (or new endpoint) from the form, and the warning's absence then tells the Super Admin something about the directee's visit.

**VB5 — Where the visitor reads the briefing (answers `-521`'s "which screens" question). ⭐ ANSWERED: (A).**
- **(A, recommended)** The ground-inspection page's assignment card (`AssignmentCard`) shows the visit note as the API returns it: the text when readable, `<WithheldNote>` when withheld, nothing when `notes` is null and not withheld. It is shown for every viewer of the card, because the server decides who reads what. The console (`SignalsPanel`) already renders `notes` and is unchanged.

  This matters because a Block Admin holds `claim.conduct_ground_inspection` but NOT `claim.verify` (the console key). `packages/domain/src/rbac/roles.ts` grants `CLAIM_VERIFY` inside the `district_admin` and `verifier` blocks, and not inside `block_admin`. So without this, a Block Admin inspector could never read their briefing. Today no admin page shows `notes` on the card (6.27b Y1).

  Cost: a new line on the card for every viewer. It is not a new disclosure, since the same response already carries the note to them.
- (B) No page change; the visitor reads the briefing on the console only. Cost: a Block Admin inspector (or any inspector without `claim.verify`) never sees it, so the ruling is unbuilt for them.

**VB6 — May the briefing be updated after the visit is scheduled, and by whom? (raised by BigDev at Task 0.1). ⭐ ANSWERED: (A)** (BigDev: *"go ahead with option 2"*, then *"VB6 A is fine."*).

⭐ The fact that raised it: today NO action updates a briefing. The only note writers are schedule, reschedule (API only), findings (API only), complete and refusal, and the last three REPLACE the one note. Under VB1 C a findings note is never a briefing, so a scheduler who used findings to add *"also check the ration card"* would erase the briefing and the visitor would see "Not shown".
- **(A, recommended)** An "Update briefing" box on the visit's card, shown only to the visit's scheduler, only while the visit is `scheduled`, and only while the current note IS the briefing or there is no note (so it never overwrites the inspector's own findings note). It carries the ratified warning (VB4). Saving replaces the briefing, records the scheduler as its author and keeps the marker `true`. Who may: the person in `scheduled_by_actor` (compared with `isSameActorId`) who also still holds `claim.conduct_ground_inspection` for the row's district / block (the existing gate — so a scheduler rotated out of that district cannot). When the scheduler has moved on, the fallback is a reschedule: whoever reschedules becomes the new row's scheduler. Cost: one new endpoint, one response field (`briefingEditable`), one box. ⛔ No Panel question (§0 — a MATCH): the ratified words name the writer (*"the visit briefing from the person who scheduled the visit"*) and the condition (*"the writing box carries a warning"*), and an update keeps both. E3's *"written at scheduling"* described the code as of the routing note, when scheduling was the only briefing write; it is not ratified text. What took VB1's findings edge outside C was a NON-briefing write in a place with no warning box; an update is a briefing write by the scheduler behind the warning. ⚠ Cost to state: a hidden scheduler (one who also has their own pending visit on the claim) can tell from `briefingEditable` — and from the PUT's 200 vs 409 — whether the inspector has written a findings note over the briefing. That is a staff-side signal about a colleague's note, not the neighbours' answers (VB2 A's staff-side signal, the same kind); the decision entry names it as accepted, and BigDev confirms it at Task 0.2.
- (B) The same box for anyone who can schedule visits on that claim. Cost: it covers a supervisor or a colleague directly, but it changes "the person who scheduled the visit" into "any of several staff" — more people who have seen the neighbours' answers can write to the visitor. A widening of the words ⇒ a Panel question BEFORE code.
- (C) No update action; the scheduler reschedules to change a briefing. Cost: API only (there is no reschedule screen), no warning, and a new visit row each time.

**Not in this story — the relay idea** (BigDev: *"What if we direct any note for visitor to scheduler, so that he can make amendment if he feels that note is important ?"*; then *"go ahead with your recommendtions for both"*). Another staff member sends their note to the scheduler, who decides whether to put it in the briefing through VB6's box. It keeps one writer to the visitor and needs no Panel question, but the system has no staff-to-staff note channel (the only one, the Super Admin direction, is scoped to escalated correction closures), so it is a story of its own. Recorded as a CANDIDATE in `deferred-work.md` ("Deferred from: create-story (Task 0.1 answers) of 6-27e…", item 6.27e-CS-W1) with its trigger; ⛔ not homed in a row.

## Acceptance Criteria

1. **AC1 — Governance first.** Before any code, BigDev's VB1–VB6 answers (VB1 C with the status conjunct; VB2–VB6 A — Debug Log (a)) go into ONE author-commit decision entry, committed ALONE on this branch.
   - Its id is the next free id across every ref and worktree — on 2026-11-28 `-524` to `-528` are already Story 3.17's (its branch and worktree), so `-529` or later. Grep right before inserting ([[feedback_governance_commits_precede_implementation]]).
   - Its §0 line says all six are the build's under `-521` "How and where it is built". VB1 C with the status conjunct releases exactly the briefing the Panel was told about; VB6 A keeps the writer "the person who scheduled the visit", behind the warning — a MATCH with the ratified words, E3's "written at scheduling" being a description of the code at the time, not ratified text (VB6). ⇒ No Panel question. It names VB6 A's staff-side signal (a hidden scheduler can tell whether the inspector has written over the briefing) as accepted, with BigDev's confirmation.
   - It supersedes no ratified text and overrides nothing itself. The override of the author's 6.27b Y2 A, and of X1 A's reach over these two instructions, is `-521`'s ("What this ratifies that was the author's"). D1 B, V1 A and the rest of X1 A stand.
   - It records: directions written before 6.27e ships were written without the warning and become readable to their directee; briefings written before the migration stay withheld (the marker is `false` on every existing row); no real note is affected either way (`-521` Consequence 2).
   - It records the relay idea as NOT built here (a `deferred-work.md` candidate, 6.27e-CS-W1).
   - Its AI-10-1 line: no predicate gating a member's benefit.

2. **AC2 — The briefing reaches its visitor (VB1 C with the status conjunct; VB2 A).** On BOTH API surfaces that decrypt a visit note — the ground-inspection detail (`GET …/ground-inspection?district=|block=`) and the verifier console's ground-inspection section, own AND inherited rows — the following holds for a hidden reader (own visit pending on the claim):
   - A row's note is returned readable (`notes` = text, `notesWithheld: null`) when ALL of these hold: the reader is that row's inspector (`isSameActorId`); `notes_is_briefing` is `true`; the row's `status` is `scheduled`.
   - This holds for both `own_visit` and `check_failed`. When the hide check FAILS, the visitor still reads their own briefing, because both branches of the hide allow it.
   - Their own findings note stays readable (6.27b Y8, unchanged — the author branch).
   - Each of the following stays withheld with the reason, exactly as today:
     - a note on a row they are NOT the inspector of, including the briefing of another inspector's visit on the same claim;
     - a note written over the briefing by findings, completion or refusal by anyone other than the reader — ⭐ **including the scheduler acting as an override holder** (the marker is then `false`);
     - a note on a row that is not `scheduled` — a `superseded` row, a completed `certificate_check` row, and every inherited console row — even when the reader was its inspector and the note was a briefing;
     - a note on a row written before the migration (marker `false`; no backfill).
   - A note-less row reads exactly as today (Y3 kept — VB2 A).
   - Photo captions are unchanged (6.27b X6).
   - The console's read count is unchanged (`VERIFIER_CONSOLE_MAX_READS` stays as it is; the rule reads only columns of the row).
   - A non-hidden reader sees exactly what they see today.

3. **AC3 — The direction reaches its directee (VB3 A).** For a hidden reader, the rule is per surface:
   - **Inbox (`GET …/admin/correction/directions/mine`), creation echo, response echo:** a direction's `text` is readable when the reader is its directee (`isSameActorId(d.directedToActor, reader)`) OR (as today) its creator.
   - **Escalation detail:** a direction's `text` is readable ONLY when the reader is its directee. A hidden viewer's own CREATED direction stays withheld there (V6 is otherwise unchanged).
   - The `response` follows today's rule: readable to its author in the response echo, and withheld on the detail (V6). The inbox lists only UNANSWERED directions (`listOpenDirectionsFor`, `isNull(respondedAt)`), so it never carries a response.
   - Every other note on the detail stays withheld from a hidden viewer, including other directions' text.
   - A failed hide read (`check_failed`) still releases a direction to its directee on EVERY surface (inbox, echoes, detail), because both branches of the hide allow it; on the detail every OTHER note stays `check_failed` and the warnings unavailable, as today.

4. **AC4 — Nothing else moves.** Every other staff note on every surface 6.27b lists stays withheld from a hidden reader, exactly as today:
   - approval, denial, escalation, R9 vote and return notes;
   - correction-closure notes;
   - other visits' notes and captions;
   - the death-certificate review note;
   - nominee determination / correction notes.

   Specs that pin those surfaces pass UNCHANGED (their assertions unchanged; the four admin fixtures gain `briefingEditable` only — AC11). The neighbours' section (`peerMesh`), the inspector's discrepancy read (6.27d) and the approval-warning filtering (6.27b AC7) are untouched. No direction refusal code is added or removed, and Y2's (C) — refusing a response — is NOT built. (VB6's endpoint adds its own two refusal codes — AC11.) The schedule, reschedule, findings, complete and refusal writers change ONLY to set the marker (AC10); nothing else they do moves.

5. **AC5 — The warning on every writing box (VB4 A).** The ratified sentence, byte for byte (U+0027 apostrophe), is shown:
   - (a) under the briefing input of `ScheduleForm` (`GroundInspectionPage.tsx`, label `gi.schedule.notes`);
   - (b) under the direction text box of `DirectionForm` (`EscalationPanel.tsx`, label `e.direct.text`);
   - (c) under the update-briefing box on the visit card (VB6 — AC11), from the SAME `gi.schedule.notesWarning` key as (a).

   Each one:
   - is ALWAYS shown;
   - is plain text with no `role` and no live region;
   - is tied to its input by `aria-describedby`. On the direction box it is combined with the existing missing-text alert id when that alert shows. ⚠ `RequiredText` is shared with the review and decision note boxes, which must NOT get the warning; with no warning and no alert their `aria-describedby` stays `undefined`, never `""`.
   - sits OUTSIDE the box's `<label>`. Both inputs are wrapped by a `<label>` (`GroundInspectionPage.tsx:377-380`; `EscalationPanel.tsx:58-61`), and a `<p>` inside it would join the box's accessible name.

   The copy lives in each module's local English `i18n-en.ts`. There is no `@twt/i18n` key, no Hindi, and the parity gate is untouched (the admin surfaces are English-only — `GroundInspectionPage.tsx`'s header; F22 in `WithheldNote.tsx`). `pnpm microcopy:check` stays green; the sentence contains none of the admin-scanned banned tokens ([[project_microcopy_gate_scans_admin_code]]).

6. **AC6 — The visitor can SEE the briefing on their own page (VB5 A).** Each `AssignmentCard` on the ground-inspection page shows the visit note under a label (`gi.card.notes`, "Notes", the box's word) in one of three ways:
   - the text, when `notes` is readable;
   - `<WithheldNote reason={notesWithheld} testId=… />`, when withheld (the shared words — never a blank or a dash). Give it a card-specific `testId` (e.g. `gi-card-notes-withheld`), as the page's discrepancy panel does (`testId="gi-discrepancy-withheld"`, `:936`); there is one card per visit, so a per-card id or a `within(card)` query keeps tests unambiguous;
   - no line, when `notes === null && notesWithheld === null`.

   The text renders as plain text (React escaping, never `dangerouslySetInnerHTML`). The console's rendering (`SignalsPanel`) is unchanged. The card's update-briefing box is AC11.

7. **AC7 — The tests that pin A now pin C, and each new leg has teeth.**
   - `apps/api/tests/integration/claims/ground-inspection.spec.ts` (the 6.27b Y8 / X6 leg, `:533`): `briefed` for the hidden inspector becomes `['Ask the neighbour on the left first.', null]`. The row is written through the schedule ROUTE (`scheduleOne`, `:546`), so after the migration its marker is `true`; ⚠ any fixture that seeds a note by raw SQL must set `notes_is_briefing` itself, or the leg is withheld for the wrong reason.
   - New legs cover:
     - (i) a SECOND hidden staff member (own visit pending on another row of the same claim) still sees the first row's briefing withheld;
     - (ii) a note on the inspector's row written through PATCH findings by an override holder who is NOT the scheduler — a THIRD user granted `district_admin` + `pariwar_admin` (the shape at `ground-inspection.spec.ts:1064-1066`) — stays withheld from the inspector, and the marker reads `false`;
     - (ii-b) ⭐ **the case that decided VB1:** the SCHEDULER, holding the override grant, writes a findings note on the inspector's still-scheduled row ⇒ withheld from the inspector (`[null, 'own_visit']`), marker `false`, author = the scheduler;
     - (iii) a legacy row: a note whose author is the scheduler but whose marker is `false` (raw `UPDATE … SET notes_is_briefing = false`), read by its inspector ⇒ `[null, 'own_visit']` — proves the marker, not the author, decides;
     - (iv) a reschedule by a DIFFERENT actor from the original scheduler: the rescheduler's note is readable by the new row's inspector (marker `true` on the new row), and the superseded row's briefing is NOT readable by a different new inspector;
     - (v) on `check_failed` (`fault.ownVisit`): the visitor still reads their own briefing; their own findings note and caption stay readable (author branch); the note-less row, and a note on ANOTHER inspector's row (add one), read `check_failed`;
     - (v-b) a `superseded` row's briefing read by its own inspector (the same inspector kept across a reschedule, while the new row is pending) ⇒ withheld (the status conjunct);
     - (ix) on a row whose note is a live briefing (marker `true`), a caption the scheduler uploaded (as an override holder) on the inspector's row stays withheld from the inspector (captions keep `withheldUnlessAuthor` — Trap 2).
   - **The console twin** is `apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts`, the `visitNoteOf` block (~`:1488-1551`; fault seam `withHideFault(['hideCheck'])`, not `fault.ownVisit`). Its `scheduleFor` sets `scheduledByActor: randomUUID()` and no note, and the note is UPDATE'd in with a NULL author. So the leg adds `UPDATE … SET notes_is_briefing = true` and reads as the inspector ⇒ `[VISIT_NOTE, null]`, plus the same read under `withHideFault(['hideCheck'])`. The existing `[null, 'own_visit']` assertion (marker `false` by default) stays true. `verifier-console-ground-inspection.spec.ts` has no notes legs; use its inheritance fixtures (~`:266-315`) for an inherited-row leg: a completed source row with `notes_is_briefing = true`, read by its inspector who ALSO holds a `scheduled` visit on the refile (so they are hidden there — without it the note reads plainly and the leg fails on correct code) ⇒ withheld (the status conjunct).
   - `apps/api/tests/integration/claims/correction-closure.spec.ts` (the 6.27b X3 / X6 leg, `:508`):
     - the inbox text after `assign(da.userId)` becomes `readable('second direction')`;
     - the response echo becomes `{ text: readable('second direction'), response: readable('my answer') }`;
     - **the Y6 fault block (~`:607-618`) flips too:** `inboxTextOf(third)` becomes `readable('third direction')`, and the fault echo becomes `{ text: readable('third direction'), response: readable('answered on a fault') }`, because a failed hide read still releases a direction to its directee (Trap 3). ⛔ Do not "fix" `directionWithheld` to keep `check_failed` withheld — that splits the inbox from the detail;
     - **the "fourth direction" creator-variant leg (~`:619-623`) goes vacuous** (its reader `da` is now also the directee). Keep it, note in its comment that it no longer discriminates, and add (viii): a HIDDEN Super Admin (`assign(sa.userId)` first) creates a direction addressed to `da` ⇒ the creation echo's `text` is readable (the creator branch; the directee is someone else). The echo is built from the row just inserted, so a variant `created_by_actor` cannot be seeded before it — none is needed;
     - (vi) a hidden Super Admin who ALSO holds `district_admin` (a `role_grants` row — D18) and is the directee sees ONLY that direction's text readable on the detail: every other note, that direction's response, AND a direction the same Super Admin CREATED stay withheld. Locate directions by `direction_id` (`detailOf`, `:549-557`, reads `directions[0]` only, `:554`);
     - (vi-b) the same viewer under `fault.ownVisit`: that direction's text readable, every other note `check_failed`;
     - (vii) a hidden NON-directee reading the same detail sees it withheld (the existing `hiddenSa` leg, kept).
   - **A unit home for the helper:** add `apps/api/tests/unit/hidden-reader-notes.test.ts` (none exists; unit tests already import `src/modules/claims/*`, e.g. `verifier-console-death-fact-stitch.test.ts`). Every branch of `visitNoteWithheld`, including a variant-case `inspectorActorId` (M4), with no DB seeding.
   - **The marker writers (AC10)** — a domain integration leg per writer in `packages/domain/tests/integration/claim/ground-inspection.spec.ts`: schedule / reschedule with a note ⇒ `true`, without ⇒ `false`; findings / complete / refusal that write `notes` ⇒ `false`; findings that omit `notes` ⇒ the marker unchanged; update-briefing ⇒ `true`.
   - **The update-briefing endpoint (AC11)** — in `ground-inspection.spec.ts`: the scheduler updates ⇒ 200, the visitor then reads the NEW text (run it twice: over an existing briefing, and on a row scheduled with NO note); a different user holding the conduct key ⇒ 403 `ground_inspection.briefing_not_scheduler`; on a non-`scheduled` row ⇒ 409 `ground_inspection.not_active`; when the current note is a findings note ⇒ 409 `ground_inspection.briefing_not_editable` and the findings note is unchanged; a scheduler whose conduct grant for that district / block was removed ⇒ 403 (the existing gate); a row with `scheduled_by_actor` NULL ⇒ 403 for everyone; `briefingEditable` is `true` only for the scheduler on a `scheduled` row whose note is the briefing or empty; a claim outside the write window ⇒ 409 `ground_inspection.not_allowed`; a successful update emits `admin_ground_inspection.briefing_updated` with `{ ground_inspection_id, district, block }` and no note text; and the accepted staff-side signal is PINNED: a hidden scheduler (their own `scheduled` row on the same claim) sees `briefingEditable: true` on a note-less row they scheduled and `false` once its inspector has written a findings note.
   - Admin tests:
     - `apps/admin/tests/ground-inspection-page.test.tsx`: the warning's exact text, that it sits outside the label (the input's accessible name is unchanged), and its `aria-describedby` link; the card's three note states; the update-briefing box shown only when `briefingEditable`, carrying the warning with its `aria-describedby`, and a 403 / 409 shown in words; the schedule box's `aria-describedby`.
     - `apps/admin/tests/correction-closure.test.tsx`: the direction-box warning (exact text, describedby combined with the missing alert); the review / decision boxes carry no warning and have no `aria-describedby` when nothing is missing.
   - Each new or changed leg is shown RED under its mutant in the Debug Log, one mutant per leg (see Testing).

8. **AC8 — The words about the system follow the system.** Every comment and doc-block that states A is updated to C, citing `-521` and this story's decision entry. Keep the history: say "6.27b Y2 A, superseded for these two instructions by `-521` C". The sites are:
   - `hidden-reader-notes.ts`'s header (its X1 A list names "a direction addressed to them");
   - the handler comment in `claims.ground-inspection.handlers.ts` (*"stays withheld from the inspector (Y2 A, ⛔ built until the Panel rules)"*);
   - the console's `assembleGroundInspection` doc-comment;
   - the escalation handler comments (the X6 and V6 blocks, and `directionWithheld`'s doc);
   - `packages/contracts/src/claims/verifier-console.ts` `notesWithheld`'s doc (*"so the scheduler's briefing stays withheld from the inspector"*);
   - `packages/contracts/src/claims/correction-closure.ts` direction `text`'s doc and the detail's doc;
   - the test comment in `approval-warnings-every-approver.spec.ts` (~`:1543-1544`, *"a scheduler's would stay so"*; Task 6.1's grep includes it);
   - the comment on the "fourth direction" leg in `correction-closure.spec.ts` (no longer discriminates — AC7).

   No `@twt/contracts` SHAPE change: the fields and unions stay, and `withheld` stays a legal value. (The ground-inspection read's shape lives in the admin client's `GroundInspectionAssignment`, `apps/admin/src/api/client.ts`, which gains `briefingEditable` — AC11.) The schema's and the persist module's doc-blocks gain the marker (AC10).

   **Records that still say "a build is owed" get a dated BUILT line at completion** (one records commit after the code, text kept, append-only; `-521` and `-522` are never edited): 6.27b's AC7 `-521` RULED line, its review item Y2 dated line and its "Outstanding" dated line; the routing note `trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md`'s RULED block (*"⛔ Built yet: the code still keeps option A"*); the sitting agenda's item 8 (`trustee-panel-sitting-2026-11-26-agenda.md`, *"a build is owed"*); the 27 November follow-up note's told line 1 (`trustee-panel-routing-note-2026-11-27-sitting-follow-ups.md`, *"Your item 8 answer (C) is not built yet."* — the note was SENT, so its line gets a dated status line only, never a body edit); the epics.md Story 6.27e entry; and the row comment. Each line reads *"BUILT by Story 6.27e (`<sha>`; decision `<id>`), <date>"*, written AFTER the code commit exists.

9. **AC9 — Gates.** All of these exit 0, with the counts recorded:
   - the touched API integration specs on a FRESH container (never :5432 — [[project_prepush_hook_inherits_5432]], [[project_known_livedb_test_failures]]);
   - the admin vitest suite;
   - contracts tests;
   - `tsc` for api / admin / contracts;
   - eslint on the changed files;
   - `pnpm microcopy:check`;
   - `pnpm ci:local` once at the end.

   The friction / i18n parity gates are untouched; say so with the command output, not from memory. Also: the domain integration suite (the marker writers), `tsc` for domain, and the migration applied on the fresh container.

10. **AC10 — The briefing marker (VB1 C).** ONE new migration adds `notes_is_briefing boolean NOT NULL DEFAULT false` to `claim_ground_inspections` (hand-authored, never regenerated; the next free number across every ref AND worktree — `0220` is taken on Story 3.17's branch on 2026-11-28; [[project_sibling_migration_when_order_shared_db]]). No backfill: every existing row stays `false`. No index (read with its row). The Drizzle schema gains `notesIsBriefing`. The writers in `ground-inspection-persist.ts` set it:
    - `scheduleGroundInspection` / `rescheduleGroundInspection`: `true` when they write a note, `false` when not;
    - `recordGroundInspectionFindings` / `completeGroundInspection`: `false` whenever they write `notes` (`input.notesCiphertext !== undefined`); unchanged when they omit it;
    - `recordGroundInspectionRefusal`: `false` (it always writes `notes`);
    - the new update-briefing writer (AC11): `true`.

    Every write sets the marker in the SAME `UPDATE` / `INSERT` as `notes_ciphertext`, so they cannot drift apart.

11. **AC11 — The scheduler can update the briefing (VB6 A).**
    - **Endpoint:** `PUT /api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/briefing`, body `{ notes: string (min 1) }`, `.strict()`; preHandler `[adminSession, scope, resolveAssignment, conductFromRow]` (the existing conduct gate on the row's district / block — no new permission key). No `Idempotency-Key` (the same text twice is the same state; findings has none either).
    - **Domain writer** `updateGroundInspectionBriefing` (in `ground-inspection-persist.ts`): `lockActiveAssignment` (a non-`scheduled` row ⇒ `GroundInspectionNotActiveError` ⇒ 409 `ground_inspection.not_active`); `assertClaimInVerification` (the write window, as findings — a claim outside it ⇒ 409 `ground_inspection.not_allowed`); then, under the row lock: `scheduled_by_actor` NULL or `!isSameActorId(scheduled_by_actor, actingActorId)` ⇒ a new `GroundInspectionBriefingNotSchedulerError` ⇒ 403 `ground_inspection.briefing_not_scheduler`; a non-null note with marker `false` ⇒ a new `GroundInspectionBriefingNotEditableError` ⇒ 409 `ground_inspection.briefing_not_editable` (it never overwrites a findings note); else set `notes_ciphertext`, `notes_author_actor_id = normalizeActorId(actingActorId)`, `notes_is_briefing = true`, `updated_at = now()`.
    - **Audit:** `admin_ground_inspection.briefing_updated` (add it to the event union in `apps/api/src/audit/audit-sink.ts`), context `{ ground_inspection_id, district, block }` — no note text.
    - **Read field:** each item of the ground-inspection read gains `briefingEditable: boolean` = `status === 'scheduled' && scheduledByActor !== null && isSameActorId(scheduledByActor, reader) && (notesCiphertext === null || notesIsBriefing)`. The admin client's `GroundInspectionAssignment` gains `briefingEditable: z.boolean()` (required); the admin fixtures that build an assignment get the field (`ground-inspection-page`, `-discrepancy`, `-questionnaire`, `peer-mesh-source-not-on-inspector-wire` tests).
    - **The box:** on `AssignmentCard`, only when `briefingEditable`: an "Update briefing" input pre-filled with the current note (readable to the scheduler as its author), the ratified warning under it (AC5 (c)), and a Save button. On 403 / 409 (`briefing_not_scheduler`, `not_active`, `briefing_not_editable`, `not_allowed`) the card shows a sentence in words (module-local copy; never the raw code), then re-reads the visit. ⚠ `briefingEditable` does not check the claim's write window, so the box can show on a claim that has left it; the PUT's `not_allowed` sentence covers that. A successful save invalidates the ground-inspection query.
    - ⚠ Not built: clearing a briefing (the body requires text), and updating from the console.

## Tasks / Subtasks

- [x] **Task 0 — Preflight and governance (AC1)**
  - [x] 0.0 Run `git fetch origin`, then `git diff --name-only 891f5529..origin/main -- packages apps scripts`. Re-read every file this story cites that the diff lists, and correct the line numbers below. Work only on `story/6-27e-visitor-reads-own-instructions` in this worktree, using absolute paths; never `cd` to the main checkout ([[feedback_worktree_session_never_cd_to_main_checkout]]). Run `git worktree list` and `ListAgents` before each commit ([[feedback_shared_tree_branch_switch]]).
  - [x] 0.1 BigDev answered VB1–VB6 on 2026-11-28 (to the create-story session): VB1 (C) with the status conjunct, VB2–VB6 (A). Verbatim in Debug Log (a).
  - [x] 0.2 Write ONE author-commit decision entry, committed ALONE: `governance(6.27e): <id> — …`.
    - Re-grep every ref AND every worktree's working tree for the next free id right before inserting (`git worktree list`). On 2026-11-28 Story 3.17 had already taken `-524` to `-528` (worktree `3-17-fee-optional-switch`, branch `story/3-17-…`), and it may take more.
    - VB1 (C) with the status conjunct and VB6 (A) were picked, so there is no Panel question (AC1). The entry quotes each VB's options as put, with their costs, and names the relay idea as a `deferred-work.md` candidate (6.27e-CS-W1).
    - If the classifier refuses the `.decision-log.md` write, ask BigDev once ([[project_decision_log_writes_user_inserted]]).
    - Write the SHA after the commit, never before ([[feedback_story_validate_footguns]] #44(c)).
  - [x] 0.3 Records commit: the sprint-status row comment for the decision and its ledger line — the next free `2026-11-28<letter>` across every ref AND every worktree's working tree (on 2026-11-28: `28a`, `28c`, `28e`–`28o` are 3.17's; `28b`, `28d`, `28p` this story's ⇒ `28q` or later; re-check live — [[project_sprint_status_ledger]]). (This file's ACs, Tasks and mutant table were already amended to the answers in v1.2 — confirm nothing else moved.)
- [x] **Task 1a — The briefing marker (AC10; VB1 C)**
  - [x] 1a.1 A new hand-authored migration (next free number across every ref and worktree — `0220` is Story 3.17's): `ALTER TABLE "claim_ground_inspections" ADD COLUMN "notes_is_briefing" boolean NOT NULL DEFAULT false;` with a header in `0159`'s style (why; no backfill — fail CLOSED; no index; RLS / grants from `0055` cover it), plus its entry in `packages/domain/migrations/meta/_journal.json` (as `0159`'s commit `bcf701c0` did). Optionally a catalog leg (NOT NULL, default `false`) beside `0159`'s in `claim-ground-inspection-death-facts-policy-regression.spec.ts`. Add `notesIsBriefing: boolean('notes_is_briefing').notNull().default(false)` to `packages/domain/src/schema/claim_ground_inspections.ts`, next to `notesAuthorActorId`, with a doc comment.
  - [x] 1a.2 Set the marker in every notes writer in `ground-inspection-persist.ts`, in the same statement as `notes_ciphertext` (AC10): schedule `:560-562` and reschedule `:702-704` (`input.notesCiphertext != null`); findings `:773` and complete `:1043` (`false` inside the existing `notesCiphertext !== undefined` spread); refusal `:1475-1477` (`false`).
  - [x] 1a.3 Domain integration legs per writer (AC7).
- [x] **Task 1 — The briefing rule, once (AC2; VB1 C, VB2)**
  - [x] 1.1 In `apps/api/src/modules/claims/hidden-reader-notes.ts`, add ONE exported helper, for example `visitNoteWithheld(reason, row, readerActorId)`, where `row` is `{ inspectorActorId, notesAuthorActorId, notesIsBriefing, status }`.
    - It returns `null` when `reason === null`.
    - It returns `null` when the reader is the recorded author (today's `withheldUnlessAuthor`).
    - It returns `null` when the reader is the row's inspector (`isSameActorId`) AND `row.notesIsBriefing === true` AND `row.status === 'scheduled'`.
    - Otherwise it returns `reason` — for BOTH `own_visit` and `check_failed`.
    - ⚠ `isSameActorId(a: string, b: string)` calls `.replace` — a NULL reaching it throws (a 500, not a release). `inspector_actor_id` is NOT NULL, but keep the author branch's null guard as `withheldUnlessAuthor` has it.
  - [x] 1.2 Use it at the ground-inspection detail (`claims.ground-inspection.handlers.ts`, the `notesWithheld` computation at the baseline's `:1589`, which feeds `notes` / `notesWithheld` at `:1637-1638`). Captions keep `withheldUnlessAuthor`.
  - [x] 1.3 Use it at the console (`claims.verifier-console.handlers.ts` `assembleGroundInspection` → `toItem` (`:1206-1261`; the notes at the baseline's `:1234-1238`), for own and inherited rows). Captions are unchanged, and no new read is added (own and inherited rows both come from `getClaimGroundInspection`'s `select()`, `:1175` / `:1191`).
  - [x] 1.4 Add `apps/api/tests/unit/hidden-reader-notes.test.ts` (no unit home exists today): every branch of the helper, including a variant-case `inspectorActorId` (M4), marker `false` (M1) and each non-`scheduled` status (M22).
- [x] **Task 2 — The direction rule (AC3; VB3)**
  - [x] 2.1 `directionWithheld` (`claims.correction-escalation.handlers.ts`, the baseline's `:446-457`): `text` is `null` when the reader is the creator OR the directee (`isSameActorId(d.directedToActor, reader)`). `response` is unchanged.
    - Reuse: two nested `withheldUnlessAuthor` calls (creator, then `directedToActor`) express it with no new helper.
  - [x] 2.2 Escalation detail (`getEscalation`, `:148-231`; the call at the baseline's `:196`): replace `{ text: withheld, response: withheld }` with a per-direction text rule: `text: withheld !== null && claim.isSameActorId(d.directedToActor, ctx.actorId) ? null : withheld`. ⛔ Do not reuse `directionWithheld` here — its creator branch would release a hidden creator's own text, breaking V6. `response` stays `withheld` (V6 as today). Every other note on the detail is unchanged (`orWithheld`).
  - [x] 2.3 The inbox (`:375-401`; `directionDto` at `:392`) and both echoes (`:300-307`, `:436-441`) inherit 2.1 without further change; confirm by reading.
- [x] **Task 3 — The warning on every box (AC5; VB4)**
  - [x] 3.1 Add `'gi.schedule.notesWarning'` to `apps/admin/src/modules/ground-inspection/i18n-en.ts` (flat-keyed; write the value double-quoted, as the file already does for straight apostrophes, e.g. `"Date of death (the family's word)"`), holding the ratified sentence byte for byte. Render it as a `<p id=…>` under the notes input in `ScheduleForm`, OUTSIDE its `<label>`, and set the input's `aria-describedby` to it.
  - [x] 3.2 Add `escalation.direct.textWarning` to `apps/admin/src/modules/correction-closure/i18n-en.ts` (nested: `correctionClosureEn.escalation.direct`), holding the same bytes (this file uses U+2019 elsewhere — do not copy that). Give `RequiredText` an OPTIONAL `warning?: string` prop: when present, it renders the `<p id>` (a second `useId()`) OUTSIDE the `<label>` and joins its id with the missing-alert id in `aria-describedby`; with neither, `aria-describedby` is `undefined`. Only `DirectionForm` passes it.
  - [x] 3.2b The update-briefing box (Task 4b) renders the SAME `gi.schedule.notesWarning` text, its own `<p id>` outside its `<label>`, tied by `aria-describedby`.
  - [x] 3.3 After writing, scan the added lines with `python3 -I` for the U+0027 byte and for any raw `\u` escape ([[project_unicode_escapes_written_raw]]).
- [x] **Task 4 — The card shows the visit note (AC6; VB5)**
  - [x] 4.1 In `AssignmentCard` (`GroundInspectionPage.tsx`), add a notes line using `t('gi.card.notes')`, with its three states, rendered via `<WithheldNote>`. Add the `gi.card.notes: 'Notes'` key. The client schema already requires `notes` / `notesWithheld`; `client.ts` changes only for `briefingEditable` (Task 4b).
- [x] **Task 4b — The scheduler updates the briefing (AC11; VB6 A)**
  - [x] 4b.1 Domain: `updateGroundInspectionBriefing(client, { pariwarId, groundInspectionId, actingActorId, notesCiphertext })` in `ground-inspection-persist.ts`, shaped like `recordGroundInspectionFindings` (`:756`): `lockActiveAssignment` → `assertClaimInVerification` → the scheduler check and the not-editable check under the lock → one `UPDATE` (AC11). Two new error classes exported beside `GroundInspectionNotActiveError`, each with a typed code.
  - [x] 4b.2 API: the `PUT …/briefing` route in `claims.ground-inspection.routes.ts` (body `BriefingBody`, `.strict()`, `notes: z.string().min(1)`), a `updateBriefing` handler in `claims.ground-inspection.handlers.ts` shaped like `recordFindings` (`:754`): encrypt with `encryptOptionalGroundInspectionField`, `openScopeTx`, the writer, `translateGroundInspectionError` gains the two codes (403 / 409), then `emitAuthAudit(…, 'admin_ground_inspection.briefing_updated', …)`. Add the event to `apps/api/src/audit/audit-sink.ts`'s union.
  - [x] 4b.3 The read: add `briefingEditable` to each item built in `read` (next to `notesWithheld`, `:1637-1638`), computed from the row already in hand (AC11) — no new read.
  - [x] 4b.4 Admin: `briefingEditable: z.boolean()` on `GroundInspectionAssignment` (`apps/admin/src/api/client.ts`), a client function for the PUT, the box on `AssignmentCard` (AC11), its copy in `ground-inspection/i18n-en.ts` (label, Save, and one sentence per refusal — run `pnpm microcopy:check`), and the field added to the four admin fixtures (AC11).
- [x] **Task 5 — Tests (AC7)**
  - [x] 5.1 Change the API legs that pin A (listed in AC7, including the Y6 fault block) and add every leg AC7 lists — (i)–(ix), (ii-b), (v-b), (vi-b), the console twin (both reads), the inherited-row leg and the update-briefing legs. The unit legs are Task 1.4; the marker-writer legs are Task 1a.3. In each test comment, keep the leg's history (6.27b Y2 A → `-521` C).
  - [x] 5.2 Add the admin legs (AC7).
  - [x] 5.3 (AC4) Before claiming any other spec "passes unchanged", run `git grep -n -E "directionWithheld|withheldUnlessAuthor|notesWithheld|'own_visit'|'check_failed'|visitNoteOf|inboxTextOf" -- apps/api/tests apps/admin/tests packages/*/tests` and read each hit that could reach a briefing or direction (#31(a), #69(c)). The admin inbox test that renders a WITHHELD direction text (`correction-closure.test.tsx`, "the inbox: a WITHHELD direction text says so …") stays: it renders a contract-legal state. Note in its comment that, after 6.27e, the server never sends it to the directee.
  - [x] 5.4 Run each mutant from the Testing table, record RED and restore, one row per leg.
- [x] **Task 6 — Words follow the system (AC8)**
  - [x] 6.1 Update every comment and doc-block that AC8 lists; then `git grep -n -E "Y2 A|until the Panel rules|briefing stays withheld|scheduler's would stay"` returns only history-labelled lines.
  - [x] 6.2 After the code commit exists, ONE records commit adds the dated BUILT lines AC8 lists (append-only; the SHA is written after the commit, never before).
- [x] **Task 7 — Gates, records and completion (AC9)**
  - [x] 7.1 Run the gates in AC9 and record them in Debug Log (d).
  - [x] 7.2 Update the File List, Completion Notes and Change Log. Set the sprint-status row `ready-for-dev → in-progress → review` with ONE combined ledger entry at completion ([[project_sprint_status_ledger]]), using the safe prepend ([[project_sprint_status_safe_prepend]]).
  - [x] 7.3 Commit on the story branch. Before the first push, check `@{u}` (it is `origin/main`), then push with an explicit refspec ([[project_story_branch_upstream_is_main]]). Land by fast-forward after review ([[feedback_land_prs_by_fast_forward]]).
    - 2026-11-29: committed on the story branch (`d48104b3` decision, `6ccbfac0` records, `006b10e3` code, then the completion records). ⛔ Pushed: the push and the landing come after review and are BigDev's to ask for; `@{u}` is still `origin/main`, so the first push must use the explicit refspec.

### Review Findings

2026-11-29 — `bmad-code-review`, full branch diff against `main` (`310e5881`), reviewed HEAD `b57703ac`:
three independent layers (Blind Hunter, Edge Case Hunter, Acceptance Auditor), then source/call-site verification and
focused runtime probes. **0 decision-needed, 6 patch, 2 defer, 5 dismissed. No HIGH finding survived triage.**
All six patch items are MEDIUM; no Trustee Panel question is needed. Findings are recorded before choosing an action;
no production code was changed in this review.

- [x] [Review][Patch] **R1 — Bind the briefing update to the claim in its URL.**
  [`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts:818`] — AC11 / invariant family 12.
  `resolveAssignment` loads by tenant + visit id; `loadAssignment` does not check the URL claim. The new handler omits the
  existing `requirePathClaim(request, assignment)` guard, so the scheduler of claim A's visit can PUT through an unrelated
  or nonexistent claim B's URL and update A with 200. Live repro: expected 404, received 200. The scheduler and conduct
  checks still hold; this is incorrect resource binding, not proof of an authorization escalation. Add the guard before
  encryption/mutation and a regression asserting 404 and the original note unchanged.
- [x] [Review][Patch] **R2 — Refresh an untouched briefing editor when the server note changes.**
  [`apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx:1197`] — AC11's current-note prefill.
  `useState(assignment.notes)` seeds only on mount. A refetch after a save in another tab updates the card but leaves the
  untouched editor showing the old instructions; pressing Save restores the obsolete text. Reproduced with the real
  component and QueryClient: card showed `Updated in another tab.`, editor retained `Old briefing.`. Synchronize pristine
  editors with fresh server text without discarding a dirty draft; handle a changed server note under a dirty draft
  explicitly rather than silently replacing either version. Add a refetch regression.
- [x] [Review][Patch] **R3 — Preserve multiline briefing text when editing.**
  [`apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx:1203`] — AC11.
  The API accepts multiline notes, but the new single-line input strips line breaks. In a component repro, appending `!`
  to `First line\nSecond line` sent `First lineSecond line!` to the API. Use a textarea retaining the warning's description
  link and add a save-payload regression for line breaks.
- [x] [Review][Patch] **R4 — Prove the new mutation's tenant and actor denials.**
  [`apps/api/tests/integration/claims/ground-inspection.spec.ts:736`] — invariant family 3, REAL GAP.
  PUT `/briefing` has same-tenant colleague and rotated-district coverage, but no cross-Pariwar visit-id substitution or
  tampered session naming a nonexistent non-human actor through this route. Shared guards appear sound; this is missing
  required runtime proof, not a demonstrated tenant bypass. Add route-level denial legs with an authorized positive
  control and assert that the target note/author/marker remain unchanged. The existing questionnaire spec's R6 session
  tampering pattern is reusable.
- [x] [Review][Patch] **R5 — Prove briefing/findings serialization with two live connections.**
  [`packages/domain/tests/integration/claim/ground-inspection-concurrency.spec.ts:50`] — invariant family 2, REAL GAP.
  No concurrency spec invokes `updateGroundInspectionBriefing`; the new sequential refusal tests and M32 prove the
  status check, not contention on `FOR UPDATE`. Removing only the lock while retaining the status check would leave
  those legs green. Add a deterministic two-connection briefing-versus-findings race proving that the scheduler cannot
  overwrite a findings note after waiting for its writer, and that note/author/marker remain consistent. The shared
  assignment lock currently provides structural protection; its new writer needs the checklist's live proof.
- [x] [Review][Patch] **R6 — Obtain the complete green gate required by AC9.**
  [`_bmad-output/implementation-artifacts/6-27e-visitor-reads-own-instructions.md:532`] — AC9 / Task 7.1.
  The recorded final `pnpm ci:local` passed 40/41 jobs. Isolated reruns support the documented contention-flake explanation,
  but do not satisfy AC9's requirement that the combined command exit 0. After the fixes, run it on a fresh isolated
  container and record its exit code and counts; keep this criterion outstanding until then. Do not alter unrelated
  production code merely to hide the disclosed timeout.
- [x] [Review][Defer] **D1 — Uppercase visit UUIDs hit the shared loader's programming-error 500.**
  [`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts:363`] — MEDIUM, deferred, pre-existing.
  Zod/PostgreSQL accept the uppercase UUID, but `loadAssignment` compares it literally with the lowercase stored id.
  Live PUT repro: expected 200, received 500 `internal.error`. The exact comparison already exists on `main`; normalize
  it in a shared ground-inspection route cleanup and add case-variant coverage across callers. This is not folded into R1.
- [x] [Review][Defer] **D2 — The established post-commit audit sink is not transaction-atomic.**
  [`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts:12`] — MEDIUM, deferred, pre-existing architecture.
  Family 8's literal same-transaction audit requirement is not met by the established post-commit sink: a crash after
  commit and before emission loses the audit. The new handler follows the unchanged explicit architecture and Task 4b.2;
  `AuthAuditSink.emit` accepts no transaction, and this writer deliberately emits no domain event. Resolve the checklist /
  architecture discrepancy in the shared audit design rather than adding an invented domain event to this story.

**Disposition, 2026-11-29:** BigDev selected **2 — Leave as action items**. R1–R6 remain unchecked; no patches applied.
D1–D2 remain recorded in `deferred-work.md`. Story and sprint row move `review → in-progress` (ledger `2026-11-29i`).
**Resolved, 2026-11-29:** R1–R6 were fixed at `d22cf7b9` and recorded at `0d4b9e9b` (Completion Notes; Debug Log (e)), and the boxes above are ticked. This Disposition is that review's own dated entry and stays as written.

Verification performed in this review:

- API helper unit spec: **16/16 passed**; touched admin component specs: **62/62 passed** (33 ground-inspection + 29
  correction-closure).
- Four touched API integration specs against the isolated story container `twt-6-27e-pg` on **:5447**: **105/105 passed**
  (32 ground-inspection, 13 correction-closure, 51 approval-warnings-every-approver, 9 verifier-console-ground-inspection).
  Log: `/private/tmp/twt-6-27e-review-live.log`. This review reused the story's existing isolated container; it did not
  recreate it or claim a fresh-container AC9 run. The first sandboxed attempt could not connect; the permitted rerun passed.
- Temporary regression probes: the mismatched-claim and uppercase-id API probes both went RED (200 vs expected 404;
  500 vs expected 200); the stale-editor and multiline-save admin probes both went RED. Source copies retained under
  `/private/tmp/twt-6-27e-review/`; API repro log `/private/tmp/twt-6-27e-review-repro.log`. Temporary tests removed from
  the worktree after verification. No full `ci:local` rerun was performed during this review.

⚠ Round 2 note: the `/private/tmp/twt-6-27e-review*` paths above are machine-local; no other reader or CI can open them. The reproducible evidence is the committed legs: *"6.27e review R1 / R4"* (`apps/api/tests/integration/claims/ground-inspection.spec.ts`), the two R5 legs (`packages/domain/tests/integration/claim/ground-inspection-concurrency.spec.ts`) and the R2 / R3 admin legs.

Invariant lens: families 1, 5, 6, 9, 10 and 13 are covered by the existing/new guard, catalog, withholding, inherited-row,
warning-name/description, note-state and status/alert tests or by documented construction. Family 2 has structural locking
but lacks its required live new-writer proof (R5); family 3 lacks its required new-route denial proof (R4); family 12 has
the demonstrated URL binding gap (R1). Family 8's inherited architecture conflict is D2. Untouched families skipped.

Five candidates dismissed after context checks: blank/invisible-only notes follow the expressly specified `min(1)`
contract; general draft-loss-on-navigation has no new promised protection here (the existing tracker is questionnaire
answers only); a past successful-save message is not a claim that later edits were saved; plain whitespace rendering
matches the specified plain-text surface (the actual edit data loss is R3); the unlocked claim-window read follows the
explicit shared no-event writer semantics, with no distinct new regression established. None is presented as a proven fix.

#### Round 2 — 2026-11-29, `bmad-code-review 6.27e on worktree`, reviewed HEAD `0d4b9e9b`

Whole branch diff against `main` (`310e5881`, 3163 diff lines; BigDev chose the whole diff, not the code-only slice). Three
independent read-only layers in parallel (Blind Hunter 18 findings, Edge Case Hunter 6, Acceptance Auditor 7 plus the
invariant verdicts), then every cited location was read in the worktree before rating. **0 decision-needed, 7 patch, 3 defer,
13 dismissed. No HIGH finding survived triage** (2 MEDIUM, 5 LOW). The Auditor found no acceptance-criterion violation; the
R1–R5 fixes hold in the code. ⭐ Round 1's R1–R6 are resolved by `d22cf7b9` (`0d4b9e9b` records it) — the Disposition line above is
that review's own dated entry and is left as written. No Panel question: every item below is the build's, or already
decided by BigDev in `2026-11-29-530`. No production or test code was changed by this review.

- [x] [Review][Patch] **R7 — MEDIUM — The marker fails OPEN for a future writer, and nothing mechanical guards it** [`packages/domain/src/claim/ground-inspection-persist.ts:566`, `:710`, `:782`, `:835`, `:1108`, `:1545`] — Trap 8 / invariant family 5 (REAL GAP; latent, no reachable path today). The five writers set `notes_is_briefing` in the same statement as `notes_ciphertext`, and M23–M25 prove those five. A sixth writer of `notes_ciphertext` that omits the marker leaves a stale `true`, and `visitNoteWithheld` then releases a non-briefing note to the visitor — the exact hazard VB1 (C) exists to prevent. Migration 0159's author column failed CLOSED; this one fails open. A database check cannot express it (the update writer legitimately keeps the marker `true` while changing the note). Fix: a source fence in the `apps/api` unit suite (the fence lives there) that every `notesCiphertext` assignment in a `.set(` or `.values(` under `packages/domain/src/claim/` carries `notesIsBriefing` in the same object, with a mutant (a writer's marker dropped) shown RED and an exactly-once pin so a comment quoting the pattern cannot retarget it. Source: Auditor (family 5) + Blind (no database invariant).
- [x] [Review][Patch] **R8 — MEDIUM — The visit card flattens a multi-line briefing into one run-on line** [`apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx:471`] — AC6, and R3's own intent. R3 made the update box a textarea so line breaks survive the save, but the card's `<p data-testid="gi-card-notes">` has no `whitespace-pre-line`; the inspector, the person this story exists for, reads a list of instructions as one sentence. Round 1 dismissed "plain whitespace rendering" before R3 made line breaks survive a save; R3 changed that premise. Fix: `whitespace-pre-line` (precedent: `marketplace/ModuleDetailPage.tsx`) plus a leg with a two-line note. Source: Blind + Auditor.
- [x] [Review][Patch] **R9 — LOW — The "case variant" legs never vary the case** [`apps/api/tests/unit/hidden-reader-notes.test.ts:11`, its M4 leg; `packages/domain/tests/integration/claim/ground-inspection.spec.ts:494`] — AC7 / M4. `INSPECTOR = '99999999-…'` and `ADMIN = '88888888-…'` are all digits, so `.toUpperCase()` returns the same string; M4 goes RED only through the padding spaces. A change that drops `.toLowerCase()` from `normalizeActorId` leaves both legs green, while their comments and Debug Log (c) say a case variant matches. Fix: ids with hex letters in the variant legs, then show the `.toLowerCase()`-dropped mutant RED; add one dated line under Debug Log (c) correcting "the variant-case leg". Source: Blind + Auditor.
- [x] [Review][Patch] **R10 — LOW — The "changed since you started editing" notice can be false after the scheduler's own save, and it is never announced** [`apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx:1204-1232`] — R2 / invariant family 13 (d). If the scheduler keeps typing while the save is pending, the re-read returns their own saved text, which differs from both the old base and the longer draft, so `changedElsewhere` turns on and the box says someone else changed it. The flag is also not cleared when the draft is edited back to equal the server text. Separately the notice is a plain `<p>` that appears while the user types in the textarea, so a screen-reader user is never told. Fix: make the textarea `readOnly` while `mutation.isPending` (or compare against the submitted text), clear the flag when the draft equals the server text, give the notice `role="status"`, and add one leg each. Source: Edge + Blind + Auditor.
- [x] [Review][Patch] **R11 — LOW — The R5 live-proof helpers can leak a held lock, and the "is blocked" wait is not tied to the test's own connection** [`packages/domain/tests/integration/claim/ground-inspection-concurrency.spec.ts:569`, `:588`] — invariant family 2. `holdOpen` runs `BEGIN` then `fn(client)`; if `fn` rejects, no handle is returned, so the connection is never released and the row lock stays held until the process ends, hanging later legs. `waitUntilAssignmentBlocked` counts ANY backend waiting on a lock whose query mentions `claim_ground_inspections`; another spec file on the same database could satisfy it, letting the holder commit before the update has queued (a no-`FOR UPDATE` mutant could then still pass leg (a)). Not shown to happen; it needs parallel files on one database. Fix: `ROLLBACK` + `release()` in a catch inside `holdOpen`; wait on the second connection's `pg_backend_pid()`. Source: Edge + Blind.
- [x] [Review][Patch] **R12 — LOW — The Block Admin, who justifies VB5, is never used in the new legs** [`apps/api/tests/integration/claims/ground-inspection.spec.ts:626-900`] — AC6 / AC11, invariant family 3. `readRows` always reads `?district=`, and every PUT and audit assertion is district-level (`block: null`). VB5's stated reason (a Block Admin holds the conduct key but not `claim.verify`) has no leg, and neither the `?block=` read, `briefingEditable` on a block-tagged row, nor the audit line's `block` value is covered. Fix: one leg on the existing published-tree fixture (`block path with a published tree`): a `block_admin` scheduler-inspector reads via `?block=`, sees `briefingEditable`, PUTs 200, and the audit context carries the block. Source: Blind.
- [x] [Review][Patch] **R13 — LOW — Story records: three small gaps** [`_bmad-output/implementation-artifacts/6-27e-visitor-reads-own-instructions.md`] — invariant family 10. (a) Review Findings has no dated pointer saying R1–R6 were resolved at `d22cf7b9` (the resolution lives in Completion Notes and Debug Log (e) only); (b) the File List omits `deferred-work.md`, which this branch changes; (c) round 1's evidence cites machine-local `/private/tmp/twt-6-27e-review*` logs that no other reader or CI can open. Fix: dated insertion lines only — a "resolved at `d22cf7b9`" line under the Disposition, the file added to the File List's records group, and a note beside the temp paths that the committed R1 / R4 / R5 legs are the reproducible evidence. Source: Blind + Auditor.
- [x] [Review][Defer] **D3 — The URL-claim binding R1 added exists on the new route only** [`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts:681`, `:761`, and the photo-upload and refusal handlers] — deferred, pre-existing. `requirePathClaim` is on `main` for five handlers; `reschedule`, `recordFindings`, `uploadPhoto` and `refuse` do not call it, so claim B's URL can still address claim A's visit through them (R1's class, rated MEDIUM for the new route in round 1). `reschedule` and `recordFindings` are touched by this diff only for the marker. Trigger: the same shared route cleanup as D1. Source: Auditor ("observed outside this diff").
- [x] [Review][Defer] **D4 — An update replaces the briefing in place; the replaced text and its change time are not kept** [`packages/domain/src/claim/ground-inspection-persist.ts:816`] — deferred, not an AC gap (AC11 specifies an ids-only audit line, no note text). A reschedule keeps the superseded row; an update overwrites the one note column, so what a visitor was shown earlier cannot be reconstructed, and the card shows no "changed at". `-521` already states the system cannot check what a briefing repeats, so this record is the only forensic trace. Trigger: the shared audit-design change in D2, or the first dispute over what a visitor was told. Source: Blind.
- [x] [Review][Defer] **D5 — A briefing that cannot be decrypted reads as no briefing, and the update box can overwrite it blind** [`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts:1691`, `apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx:1196`] — deferred, pre-existing per-field fail-soft decrypt (review #4). With a corrupt or rotated-key envelope the read returns `notes: null`, `briefingEditable` stays true, and the scheduler opens an empty box over a note they cannot see. Contrived (key rotation or corruption). Trigger: the next key-rotation work, or when a decrypt failure gets a "could not be read" state. Source: Blind.

**Dismissed after checking (13)** — none presented as a proven fix: (1) a Super Admin who is also the directee reads their own direction on the detail (VB3 releases it to the directee; nothing the viewer did not write); (2) a blank or invisible-only briefing accepted by the PUT (the spec's `min(1)`, equal to schedule and findings notes; the client blocks it; raw-API only, by the visit's own scheduler, recoverable by an update; round 1 dismissed the same); (3) a stale-tab last write wins (only the scheduler can update; R2's notice covers the visible path); (4) the draft is lost when the box unmounts because the inspector wrote findings (what it edits no longer exists and the server would refuse it); (5) VB6 widens the briefing window against routing note E3 (decided by BigDev on 2026-11-29 in `-530` §0 with the reasoning stated; VB1's narrowing rests on `-521`'s own words, not on E3 alone — ⚠ two layers raised it independently, so it is listed here for BigDev to overrule if wanted); (6) VB2–VB5 rest on one reply (disclosed in `-530` "How much to trust"; the substance is `-521`'s); (7) the R4 cross-Pariwar leg has no mutant of its own (disclosed in Debug Log (e); RLS also denies, so no per-route mutant exists); (8) the audit line carries no claim id or hash (AC11 fixes its context as ids only, `{ ground_inspection_id, district, block }`); (9) sprint-status ledger order and the structured `last_updated` block (the rebase put the branch on top, recorded in Debug Log (b); main's structured block omits the sibling entries the same way); (10) BUILT lines cite `006b10e3` and not `d22cf7b9` (hedged "in review — not on main yet", append-only; the landing records carry the final SHA); (11) the ⛔-for-"not" register is hard for a cold reader (documented project convention); (12) the uppercase visit-UUID 500 on the new PUT (already 6.27e-D1); (13) the post-commit audit sink against family 8 (already 6.27e-D2, re-affirmed by the Auditor as inherited; it stands as deferred and is not re-added).

Invariant lens, round 2 (Auditor): family 2 covered-by-test (the two R5 two-connection legs; helper caveats R11); 3 covered-by-test for the new route (R1 / R4, AC11), the block dimension untested (R12); 5 partly covered (the 0221 catalog leg), REAL GAP latent — R7; 6 covered by construction and by test; 8 the audit pair is same-request but post-commit, inherited — D2 stands; 9 covered by construction (the widening is documented in the helper header, the handler and `-530`); 10 covered (M21 recorded equivalent, R4 disclosed as a pin) with R13; 11 covered by construction (the story's one sentence matches `visitNoteWithheld` and the detail rule); 12 covered-by-test for the new route (URL claim bound), sibling routes D3; 13 partly covered — (a) and (b) not applicable on web, (c) holds, (d) holds for the error alert, success status and warning description, gap in R10. Families 1, 4, 7 untouched.

**Resolution, 2026-11-29** (`bmad-code-review` step 4 — BigDev: *"apply every patch"*, then *"run adversarial review on patches applied, if any findings apply all"*): R7–R13 are fixed (code `090542b1`) and checked off above; every new or changed leg was shown RED under a mutant (Debug Log (f)). The fixes were then reviewed by two fresh read-only layers (an adversarial reviewer and an edge-case hunter, 42 findings between them), and every finding that held up was applied in the same code commit:
- **R7 widened.** The fence strips comments in one pass (a `//` comment holding a block opener no longer hides the code after it); sees the table through an alias, a namespace or a local const; fails CLOSED on a write whose argument it cannot read (`.set(patch)`, a helper call, a bare spread); reads `.onConflictDoUpdate`; judges the note and the marker per object and per conditional branch; checks the marker's VALUE (the literal `true` is written in exactly one place); reads raw SQL that is qualified, quoted, `ONLY` or interpolated, with `--` comments and WHERE / RETURNING left out of the SET; throws on an unbalanced write; scans every app and package source file outside tests and `migrations/`, plus root `scripts/`; and pins six writers in the persist file alone.
- **R8 widened.** The verifier console's note paragraph keeps line breaks too (`SignalsPanel`), with a leg.
- **R9 widened.** The domain spec's actor constants carry hex letters, which makes the 6.27b Y8 case-variant legs real as well; the variant update's stored author is asserted; there is an author-side unit leg; the scheduler leg again acts as the row's scheduler.
- **R10 changed approach.** The box recognises the re-read of its OWN save through `mutation.variables`, instead of being held read-only until the re-read lands (a refetch can rejoin a hung fetch and would lock the box). "Use the current briefing" is disabled while a save is pending; the status region stays mounted and is filled when it applies; `aria-busy` while saving.
- **R11 widened.** The waiter must be blocked BY the holder (`pg_blocking_pids`); a writer that settles first fails fast with its own error; a failed wait still commits the holder; `holdOpen` destroys a connection whose rollback failed and ignores a second commit; the rollback is proven by a probe on the reused connection.
- **R12 widened.** The wrong-block denial is the conduct gate's (`authz.forbidden`), not the writer's scheduler check, and that admin cannot read the block either.

Not applied, with reasons: holding the mutation pending until the re-read (R10 — a hung fetch would lock the box); scanning `migrations/` (immutable history, read as migrations); a visual cue for the read-only box beyond `aria-busy`.

⭐ One new deferral from the fix review — **D6**, pre-existing, recorded in `deferred-work.md`: the older `waitUntilBlocked()` in the same concurrency spec (the claim-lock legs) waits for any backend that is waiting on a lock with `claims` in its query, not for its own writer's pid.

⚠ **No browser pass was run.** The story has no AC or Task for one; the visible changes are a Tailwind utility class already used elsewhere in this app (`whitespace-pre-line`), a read-only attribute and a live-region wrapper. jsdom computes no CSS, so the two class legs pin the class, not the rendering, and a screen reader has not been listened to.

Gates after the fixes: `ci:local` first run 40 of 41 green (integration-tests green; `test (unit)` red on ONE 5 000 ms timeout, `helpline-claim-page.test.tsx` *"a STALE bank-save 403 from claim A…"*, in a module this branch does not touch; it passes alone, 28/28). Second run on a freshly recreated container: **"ci:local PASSED — 41 job(s) green"**, exit 0.

## Dev Notes

### Current state of each file this story touches (read at the baseline `891f5529`)

- **`apps/api/src/modules/claims/hidden-reader-notes.ts`** (79 lines)
  - It holds `readClaimsHiddenFromReader` (runs under a SAVEPOINT; `null` means the read failed, which gives `check_failed`), `withheldReasonOn` / `withheldReasonOf`, `withheldUnlessAuthor` (author ⇒ readable; NULL author ⇒ withheld) and `withheldNote`.
  - Its header (lines 10–13) lists *"a direction addressed to them"* among X1 A's withheld notes; that is the sentence `-521` overrides.
  - Preserve: the fail-closed shape, and the rule that a withheld note is never decrypted.
- **`claims.ground-inspection.handlers.ts`**, `read` handler (the baseline's `:1537-1649`, doc at `:1516-1536`; the 6.27b comment block at `:1573-1579`)
  - One hide read runs only when a row is shown (`notesReason`).
  - Per row: `notesWithheld = withheldUnlessAuthor(notesReason, r.inspection.notesAuthorActorId, ctx.actorId)`.
  - Then `notes: notesWithheld !== null ? null : await decrypt(...)` — preserve the order: decide, then decrypt only if readable.
  - `r.inspection` is the full row (`getClaimGroundInspection` does `select()`), so `inspectorActorId`, `status`, `scheduledByActor` and (after the migration) `notesIsBriefing` are already in hand.
  - The rows are filtered by `rbac.hasPermission(CONDUCT_KEY)` per row; that is unchanged.
- **Notes writers** (`packages/domain/src/claim/ground-inspection-persist.ts`) — every one sets `notes_author_actor_id` (migration 0159):
  - schedule and reschedule: the scheduler (`input.scheduledByActor`; the handler passes `ctx.actorId`);
  - findings, complete and refusal: the acting actor (the override holder when used).

  ⚠ `notes_ciphertext` is ONE column. When anyone writes a findings, completion or refusal note, it REPLACES the briefing. That is today's behaviour and is NOT changed; say so if a reviewer asks. After this story the marker turns `false` with it, and VB6's update refuses to overwrite such a note (409).
- **`claims.verifier-console.handlers.ts`**
  - The reason comes from the peer section's own hide (`:422-424`, no new read).
  - `assembleGroundInspection` → `toItem` (`:1206-1238`) applies `withheldUnlessAuthor` to notes and captions, for own AND inherited rows (inherited = another claim's completed visit, Story 6.20 AC13).
- **`claims.correction-escalation.handlers.ts`**
  - `getEscalation` (`:148-231`): `readEscalatedClosureDetail` (`:151`), then ONE hide read (`:162-165`) before any decrypt, then `orWithheld` for every note, with `directions` at `:196` → `directionDto(..., { text: withheld, response: withheld })`.
  - `recordDirection` echo (`:300-307`), `getDirectionInbox` (`:375-401`; only UNANSWERED directions where `directed_to_actor` = the caller — `listOpenDirectionsFor`, `correction-closure-read.ts` ~`:339-340`) and `respondToDirection` echo (`:436-441`) all use `directionWithheld` (`:446-457`). `directionDto` has exactly four callers (`:196`, `:307`, `:392`, `:441`); no other surface reads `text_ciphertext`.
  - ⭐ After Task 2.1 the inbox's `text` is never withheld for its own reader, because every inbox row is addressed to them.
- **`GroundInspectionPage.tsx`**
  - `ScheduleForm` (`:274`; the notes input at `:377-379`, a single-line `<input>` labelled `gi.schedule.notes` = *"Notes (encrypted)"*).
  - `AssignmentCard` (`:416`) shows status, inspector, stage, site, district, block, photo count, photos and the record panels, but no notes (6.27b Y1).
  - There is NO reschedule form in the admin app (`git grep -i reschedule -- apps/admin/src` finds only an error string). A rescheduler writes through the API alone. After this story the briefing BOXES are `ScheduleForm`'s and the card's update box (VB6). Record that.
- **`EscalationPanel.tsx`**
  - `DirectionForm` (`:127`) renders `RequiredText` (`:48-69`; shared with the review and decision note boxes) for `d.text` = *"The direction (required)"*.
  - The copy object is `correctionClosureEn.escalation.direct` (`i18n-en.ts`, the `direct:` block).
- **`SignalsPanel.tsx`** (`:321-330`) renders `notes` / `<WithheldNote>` per console row. It needs no change.
- **The tests that pin A**
  - `ground-inspection.spec.ts`, the leg *"6.27b Y8 / X6 — the hidden inspector sees their OWN findings note and caption; the scheduler's briefing …"* (around the baseline's `:527-600`).
  - `correction-closure.spec.ts`, the leg *"6.27b X3 / X6 — the escalation detail withholds every note …"* (`:508`, running to ~`:623`, including the Y6 fault block and the "fourth direction" leg — both change, AC7). Its `hiddenSa` is NOT the directee, so its `Array(6).fill(withheld('own_visit'))` stays true.
  - The console's visit-note legs are in `approval-warnings-every-approver.spec.ts` (`visitNoteOf`, ~`:1488-1551`), not in `verifier-console-ground-inspection.spec.ts` (AC7).
  - D18: a directee must HOLD the named role in the Pariwar (`recordDirection`), so leg (vi) grants the hidden Super Admin `district_admin` too.

### Traps

1. **Uniformity across the two visit-note surfaces** (#64(d), [[feedback_withholding_must_be_uniform]]). The detail and the console must apply the SAME helper; one site left on `withheldUnlessAuthor` is a split rule. Mutant M6 proves the console moved.
2. **Do not widen past the two instructions.** Captions, other rows' notes, the death-certificate review note, nominee notes, the `name_difference_note`, and every V6 note stay as they are. `-521` names two instructions only.
3. **`check_failed` still releases the visitor's own briefing / direction.** That is correct (both hide branches allow it), not a fail-open. Every OTHER note stays `check_failed`.
4. **Actor ids** compare only through `isSameActorId` (V2's normaliser). `scheduled_by_actor` is raw and nullable (VB6's scheduler check and `briefingEditable` must guard NULL before the call); `directed_to_actor` is lower-cased at write.
5. **The warning's bytes** — U+0027, ratified as put. A typographic "fix" is a change to ratified words (the Panel's).
6. **`RequiredText` is shared.** The warning is opt-in, and the review and decision boxes must not show it (an admin test leg pins that).
7. **No direction refusal is added.** Y2's (C) was neither put nor ruled. (VB6's two codes are the update endpoint's own.)
8. **The marker and the note move together.** Every writer sets `notes_is_briefing` in the SAME statement as `notes_ciphertext`; a writer that omits `notes` leaves the marker alone. A marker set in a second statement can drift (a crash between them leaves a findings note marked as a briefing).
9. **VB6 never overwrites a non-briefing note.** The not-editable check runs under the row lock (`lockActiveAssignment`'s `FOR UPDATE`), so an inspector's findings note written a moment earlier is not lost to a scheduler's save.
10. **Glyph register in any new comment** — `⛔` only before a negation word (#24(f), #67(a)).

### Testing — mutants (one row per leg; record each RED in Debug Log (c))

| Mutant | Breaks | Leg that must go RED |
| --- | --- | --- |
| M1 helper drops the marker conjunct | any scheduled-row note on the visitor's own row readable | (ii) and (ii-b) |
| M2 helper drops the inspector conjunct | a briefing readable to any hidden reader | (i) second hidden staff member; (iv) second half |
| M3 helper reverted to `withheldUnlessAuthor` | the briefing withheld again | the changed `briefed` leg; (iv) first half |
| M4 `===` in place of `isSameActorId` on `inspectorActorId` | a variant-stored id breaks the match | the unit leg with a variant-case `inspectorActorId` (⚠ equivalent in every real flow — both sides are normalised at write; detectable only with seeded / legacy data) |
| M5 helper tests author == scheduler in place of the marker (VB1 A's rule; the mutant adds `scheduledByActor` to the helper's input) | the scheduler's later override note released — the case that decided VB1 | (ii-b) and (iii) |
| M6 the console left on `withheldUnlessAuthor` | the console's briefing withheld | the console twin leg |
| M7 `directionWithheld` drops the directee clause | the inbox text withheld again | the changed inbox leg |
| M8 the detail releases every direction's text to a hidden viewer | widening | (vii) hidden non-directee |
| M9 the detail also releases the directee's `response` | V6 broken | (vi) the response withheld |
| M10 a warning byte changed (U+0027 → U+2019) | ratified words | every admin warning leg (assert the literal) |
| M11 the warning passed to every `RequiredText` | the warning on the wrong boxes | the "review / decision boxes carry no warning" leg |
| M12 `directionWithheld` drops the creator clause | a hidden creator's echo withheld | (viii) |
| M13 the detail reuses `directionWithheld` | a hidden creator's own text released on the detail (V6) | (vi) the created direction withheld |
| M14 helper releases only on `own_visit` | the briefing withheld on a fault | (v) |
| M15 the detail keeps `text: withheld` for the directee | the directee's text withheld on the detail | (vi) and (vi-b) |
| M16 `directionWithheld` withholds on `check_failed` even for the directee | the fault-path split | the Y6 fault block |
| M17 captions routed through the new helper | a caption the scheduler uploaded (as override holder) on the inspector's row released | (ix) |
| M18 `aria-describedby` drops the warning id while the alert shows | the describedby combination | the direction-box describedby leg |
| M19 the card renders nothing for a withheld note / `<WithheldNote>` for a readable one | AC6's states | the card's three-state leg |
| M20 the warning `<p>` moved inside the `<label>` | the box's accessible name changes | the accessible-name assertion |
| M21 `toItem` applies the helper only when the row is not inherited | the inherited-row rule split from own rows | ⚠ EQUIVALENT under VB1 C — an inherited row is always `completed`, so the status conjunct withholds it either way; record it as equivalent, not as RED (M22 carries the inherited leg) |
| M22 the status conjunct dropped | a superseded / inherited row's briefing released | (v-b), the inherited-row leg and the unit leg |
| M23 findings (or complete) leaves the marker as it was when it writes `notes` | a findings note marked as a briefing | the findings / complete marker-writer legs; (ii-b) |
| M24 refusal leaves the marker as it was | a refusal note marked as a briefing | the refusal marker-writer leg |
| M25 findings clears the marker even when it omits `notes` | a briefing hidden by a findings write that never touched it | the "findings omits `notes`" marker-writer leg |
| M26 the update writer drops the scheduler check | anyone with the conduct key rewrites the briefing | the 403 `briefing_not_scheduler` leg |
| M27 the update writer drops the not-editable check | an inspector's findings note overwritten | the 409 `briefing_not_editable` leg (the findings note unchanged) |
| M28 the update writer leaves the marker as it was | an update over an empty row stays hidden | the "scheduler updates ⇒ the visitor reads the NEW text" leg on a note-less row |
| M29 `briefingEditable` drops the status / scheduler / marker conjunct (one run each) | the box shown to the wrong person or on the wrong row | the `briefingEditable` legs |
| M30 the box rendered whatever `briefingEditable` says | the box shown to a non-scheduler | the admin "box shown only when `briefingEditable`" leg |
| M31 schedule / reschedule set the marker `true` unconditionally | a note-less row marked as a briefing | the schedule / reschedule "without a note ⇒ `false`" marker legs |
| M32 the update writer reads the row without `lockActiveAssignment` | an update on a non-`scheduled` row | the 409 `not_active` leg |
| M33 the PUT route drops `conductFromRow` | a scheduler rotated out of the district / block still updates | the "conduct grant removed ⇒ 403" leg |
| M34 the update writer treats a NULL `scheduled_by_actor` as a match (or drops the guard — a 500) | anyone updates a legacy row | the "`scheduled_by_actor` NULL ⇒ 403" leg |
| M35 the update writer skips `assertClaimInVerification` | an update on a claim outside the window | the 409 `not_allowed` leg |
| M36 the handler emits no audit (or puts the note text in its context) | the record of the update | the audit leg |
| M37 the card renders the raw code for a 403 / 409 | words, not codes | the admin "403 / 409 shown in words" leg |
| M38 the `aria-describedby` on `ScheduleForm`'s input or the update box drops the warning id (one run each) | the warning not tied to its box | the schedule-box and update-box describedby legs |

- Run a single spec with `pnpm --filter <pkg> exec vitest run <path>` (not `test -- <name>`, which runs everything — #55(d)), and record "Test Files 1 passed (1)".
- Live-DB specs: own FRESH container, DB `twt_dev` ([[project_known_livedb_test_failures]]).
- Admin mock `t` / copy: assert the literal ratified string, not the key (#71(d)).

### Project structure notes

- The API changes stay in `apps/api/src/modules/claims/`; the admin changes stay module-local (`ground-inspection/`, `correction-closure/`).
- No `packages/contracts` SHAPE change (doc comments only). `packages/domain`: a new migration in `packages/domain/migrations/`, the `claim_ground_inspections.ts` schema column, all five writers plus the new update writer and two error classes in `ground-inspection-persist.ts`.
- New files: the migration; `apps/api/tests/unit/hidden-reader-notes.test.ts` (required, Task 1.4).

### Previous story intelligence (6.27b — `done`; 6.27d — `done`)

- 6.27b built every piece this story reuses. Its review rounds taught three things: per-item withholding leaks (D1 A → B), presence markers leak (Y3), and the console and the detail must move together (X6).
- Its Debug Log shape: "Task X red-check: <mutation> ⇒ <legs> red; restored ⇒ N/N green".
- Fault seams are a real `SELECT 1/0` on the request's handle: `fault.ownVisit = true` in `ground-inspection.spec.ts` and `correction-closure.spec.ts`; `withHideFault(['hideCheck'])` in `approval-warnings-every-approver.spec.ts` (the console).
- 6.27d (the discrepancy panel) reads the same predicate and is untouched.

### Git intelligence

- `git diff b61ee2aa..891f5529 -- apps packages` is empty: no code changed since `-521`'s trace, so `-521` Consequence 1's pointers still address the same code. Its ranges and this story's differ by a line or two in places (inbox `:375-392` vs `:375-401`; echoes `:301-307` / `:437-441` vs `:300-307` / `:436-441`); both bracket the same code.
- Two facts, kept separate: the pin `891f5529` is an ancestor of HEAD (durable); the code claims here were re-derived at `891f5529` on 2026-11-28 (perishable — Task 0.0 re-checks).
- The last commits on main are governance and BMad records: `-521`, `-522`, `-523`, and the 6.10.0 BMad update.

### Latest tech

No library change. The stack is React and TanStack Query in the admin, Fastify and Zod in the API, and Vitest — all as pinned in the repo.

### References

- `.decision-log.md` — `2026-11-27-521` (the ruling), `2026-11-27-523` item 1 (placement), `2026-10-10-310` CF2.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md` (the options as put; the RULED block).
- `_bmad-output/implementation-artifacts/6-27b-peer-mesh-warnings-wait-and-approvers-view.md` — AC7 (D1 B, V1 A, X1 A, Y1 / Y2 and the `-521` line), review items Y1, Y2, Y3, Y8, V6, X6, "Outstanding".
- `_bmad-output/planning-artifacts/epics.md` — Story 6.27e.
- sprint-status row `6-27e-visitor-reads-own-instructions`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 6.27e, rebase first` (2026-11-29).

### Debug Log References

- (a) Task 0.1, BigDev's answers verbatim (2026-11-28, to the create-story session):
  - VB1, after the plain-words explanation, whose option C read: *"C — record when the note was written. … Combined with "current visit only", this shows exactly what the Panel approved, so no Panel question is needed."* — hence "(C) with the status conjunct". BigDev: *"yeah option C is fine for VB1, but what if District Admin wants to add sth useful, not to record findings on that visit?"* — the question that produced VB6.
  - VB6: *"go ahead with option 2. What's your recommendation on should anyone other than the original scheduler be allowed to update the briefing? What would be real world scenario ?"*; then *"VB6 A is fine."*
  - The relay: *"What if we direct any note for visitor to scheduler, so that he can make amendment if he feels that note is important ?"*
  - VB2–VB5 and the relay's home: *"go ahead with your recommendtions for both"* (⇒ VB2–VB5 (A); the relay a `deferred-work.md` candidate, not a row).
- (b) Task 0.0 (2026-11-29) — the branch was first REBASED onto `origin/main` `310e5881` (BigDev: "rebase first"; 3 commits; backup `backup/6-27e-pre-rebase-2026-11-29`). One conflict, the top ledger (a pure prepend), resolved branch-on-top; then for every file the sorted `-U0` changed lines vs `origin/main` equal those of the backup vs `891f5529` (SAME ×3), and sprint-status parses (329 rows). `git diff --name-only 891f5529..origin/main -- packages apps scripts` lists 89 files (Story 3.17 and its siblings); of the files this story edits only `apps/api/src/audit/audit-sink.ts` (+3 lines, the `member_vyawastha_shulk.submitted` event) and `packages/domain/migrations/meta/_journal.json` (+`0218`–`0220`) moved. `hidden-reader-notes.ts`, `claims.ground-inspection.handlers.ts`, `claims.verifier-console.handlers.ts`, `claims.correction-escalation.handlers.ts`, `ground-inspection-persist.ts`, `GroundInspectionPage.tsx` and `EscalationPanel.tsx` are byte-unchanged, so the baseline line numbers above stand. Next free across every ref and worktree: migration `0221` (`0220` is 3.17's, on `main`), decision `-530` (`-529` is 3.17's, on `main`), ledger `2026-11-29g`.
  - Task 0.2: BigDev, 2026-11-29, two selected options: VB6's §0 reading — **"Yes, no Panel question (Recommended)"**; VB6's staff-side signal — **"Accept it (Recommended)"**. Decision `2026-11-29-530` committed ALONE at `d48104b3` (`.decision-log.md` only, 33 insertions, inserted above `-529`).
  - Task 0.3: records commit — row comment `2026-11-29g`, row `ready-for-dev → in-progress`, the ledger line `2026-11-29g`. Nothing else in this file moved (the v1.2 ACs already match `-530`).
- (c) Mutant runs M1–M38 (2026-11-29). Each mutant was applied by a script that also restored the file and asserted it byte-identical afterwards. Every row below went RED (rc=1) under its mutant, and the restored run was green. Own fresh Postgres container `twt-6-27e-pg` on :5447 (DB `twt_dev`, migrations through `0221`), ⛔ :5432 / :5433.
  - **Unit** (`apps/api/tests/unit/hidden-reader-notes.test.ts`, 16 legs): M1 (drop marker) 3 red · M2 (drop inspector) 3 red · M3 (revert to `withheldUnlessAuthor`) 4 red · M4 (`===` on the inspector) 1 red — the variant-case leg (equivalent in every real flow, as predicted) · M14 (`own_visit` only) 1 red · M22 (drop status) 4 red (superseded / completed / photo_refused / evidence_unavailable).
  - **Domain** (`packages/domain/tests/integration/claim/ground-inspection.spec.ts`, 28): M23 (findings / complete keep the marker) 2 red · M24 (refusal keeps it) 1 · M25 (findings clears it without `notes`) 1 · M31 (schedule / reschedule always `true`) 1 · M28 (the update leaves it) 1 · M26 (the update drops the scheduler check) 1 · M27 (drops the not-editable check) 1 · M34 (a NULL scheduler matches) 1 · M35 (skips the write window) 1.
  - **API ground-inspection** (`apps/api/tests/integration/claims/ground-inspection.spec.ts`, 32): M1 2 red ((ii), (ii-b) and the changed Y8 leg) · M2 2 ((i), (v)'s other-inspector row) · M3 4 (the changed `briefed` leg, (iv), the update legs) · M5 (author == scheduler, VB1 A's rule) 1 — (ii-b) / (iii) · M14 1 — (v) · M22 1 — (iv) / (v-b) · M17 (captions through the helper) 1 — (ix) · M29a / b / c (`briefingEditable` drops status / scheduler / marker) 1 / 1 / 2 · M32 (the update without `lockActiveAssignment`) 1 — `not_active` · M33 (the PUT drops `conductFromRow`) 1 — the rotated scheduler · M36a (no audit) 1 · M36b (note text in the audit context) 1.
  - **Console** (`approval-warnings-every-approver.spec.ts` + `verifier-console-ground-inspection.spec.ts`, 60): M6 (the console left on `withheldUnlessAuthor`) 2 red — the console twin and the inherited-row leg · M22 1 red — the inherited-row leg · **M21 (the helper only on own rows) GREEN, 60/60 — recorded as EQUIVALENT under VB1 C, as the story predicted** (an inherited row is always `completed`, so the status conjunct withholds it either way).
  - **Directions** (`correction-closure.spec.ts`, 13): M7 (drop the directee clause) 1 red · M12 (drop the creator clause) 1 — (viii) · M16 (`check_failed` withheld for the directee) 1 — the Y6 fault block · M8 (the detail releases every text) 2 — (vii) · M9 (the detail releases the directee's response) 1 — (vi) · M13 (the detail reuses `directionWithheld`) 2 — (vi) the created direction · M15 (the detail keeps the text withheld) 1 — (vi) / (vi-b).
  - **Admin** (`ground-inspection-page.test.tsx` 33, `correction-closure.test.tsx` 29): M10a / M10b (U+0027 → U+2019) 2 / 2 red · M11 (the warning on the review box) 1 · M18 (the warning id dropped while the alert shows) 1 · M20a / M20b (the warning `<p>` inside the label) 1 / 1 · M38a / M38b (the schedule / update box drops its `aria-describedby`) 1 / 1 · M19a / b / c (the card's three states) 1 / 1 / 1 · M30 (the box shown whatever `briefingEditable` says) 5 · M37 (the raw code shown) 4.
- (d) Gates (2026-11-29):
  - Focused runs, all green: domain `ground-inspection.spec.ts` 28/28 and the 0221 catalog spec 6/6; API unit `hidden-reader-notes.test.ts` 16/16; API `ground-inspection.spec.ts` 32/32, `correction-closure.spec.ts` 13/13, the two console specs 60/60; admin GI four-file set 116/116, `correction-closure.test.tsx` 29/29.
  - `pnpm turbo run lint typecheck --filter=@twt/api --filter=@twt/admin --filter=@twt/domain --filter=@twt/contracts` ⇒ "Tasks: 36 successful, 36 total". `pnpm microcopy:check` ⇒ "✓ microcopy gate passed".
  - Task 3.3 byte scan (`python3 -I` over the added lines): the character after "neighbours" is `0x27` in all four added warning lines (two copies, two test literals); raw backslash-u sequences in added lines: 0.
  - Task 6.1: `git grep -n -E "Y2 A|until the Panel rules|briefing stays withheld|scheduler's would stay"` returns only history-labelled lines ("6.27b Y2 A superseded …", "under 6.27b Y2 A …") or true statements of the new rule (an inherited row's briefing stays withheld).
  - Task 5.3: the grep's other hits (`appeal`, `nominee-declaration`, `ground-inspection-discrepancy`, `ground-inspection-questionnaire`, `one-payment-per-death-routes`; admin `death-certificate-review`, `nominee-*`, `verifier-console*`, `later-approval-warnings`, `withheld-note`, `correction-queue`) concern other notes (the discrepancy notes, the nominee notes, V6 notes), never a visit briefing or a direction text. They passed unchanged in the full runs below.
  - **`pnpm ci:local`** with `DATABASE_URL` on the story's container, recreated fresh first: **40 of 41 jobs green**, including `integration-tests` (domain 9100 passed + 1 skipped, api 3553 + 1 skipped, jobs 2417, public 826, channels 468, validity-service 284, niyamavali-engine 144, events 53, queue 4), schema-diff, db-check, pii-scrape, i18n-parity, friction-budget and microcopy. ✗ `test (unit)`: 3 admin tests timed out at ~6.5–6.9 s under the job's `--concurrency=4` load, all in modules this story does ⛔ touch (`field-worker-find-page`, `later-approval-warnings` R9CasePanel, `questionnaire-versions-page`) — the known oversubscription class ([[project_ci_local_concurrency_oversubscription]]). The same three files passed alone (180/180), and the whole admin suite passed alone, 116 files, 2575/2575. Recorded as a contention flake, ⛔ a story regression; the next `ci:local` should re-run it.
  - The i18n-parity and friction-budget gates are untouched (both green in the run above). The migration was applied on the fresh container by the integration job's `pnpm db:migrate`.
- (e) Review follow-ups R1–R6 (2026-11-29, `bmad-dev-story 6.27e on worktree`; review records committed first, `4cd2de63`). Each mutant was applied by a script that restored the file and checked it byte-identical (md5) afterwards; each went RED (rc=1) and the restored run was green. Container `twt-6-27e-pg` on :5447 (DB `twt_dev`), ⛔ :5432 / :5433.
  - **R1** — `updateBriefing` calls `requirePathClaim` before encrypting or writing. New leg *"6.27e review R1 / R4"* in `apps/api/tests/integration/claims/ground-inspection.spec.ts`: claim B's URL, and a claim id that exists nowhere, are each 404 `ground_inspection.not_found`, with the note, its author, the marker and the audit count unchanged. Mutant (the guard removed) ⇒ RED: *"expected 200 to be 404"*. The spec: 33/33.
  - **R4** — the same leg adds the denials and a positive control. The visit id under ANOTHER Pariwar's URL (the scheduler also granted there) ⇒ 404. The scheduler's own URL ⇒ 200 (the control). A tampered session (the persisted principal swapped for a nonexistent actor — the questionnaire spec's R6 pattern) ⇒ 404, ⛔ a write, ⛔ an audit line. Mutant (the briefing route drops `scope`) ⇒ RED (401 for 404). ⚠ The cross-Pariwar refusal rests on two shared layers (the resolver's tenant filter and the scope tx); no single per-route mutant removes it, so that leg pins a regression and is ⛔ shown RED by a mutant of its own.
  - **R5** — two legs in `packages/domain/tests/integration/claim/ground-inspection-concurrency.spec.ts`, deterministic: the first writer's tx is held OPEN until `pg_stat_activity` shows the second waiting on a lock. (a) Findings holds the row; the scheduler's update waits, then refuses with `GroundInspectionBriefingNotEditableError`; the row keeps the findings note, the INSPECTOR as author and the marker `false`. (b) The update holds the row; findings waits, then writes; the same final state. Mutant (the update writer reads its row WITHOUT `FOR UPDATE` and keeps the status check — the review's case) ⇒ (a) RED, *"promise resolved … instead of rejecting"*; (b) stays green, as expected (its UPDATE still waits on the row). The spec 11/11, and with the domain GI spec 39/39 three runs in a row.
  - **R3** — the update box is a `<textarea>` (rows 3). New admin leg: appending `!` to `First line\nSecond line` sends `First line\nSecond line!`. Mutant (back to `<input>`) ⇒ RED.
  - **R2** — `BriefingUpdate` keeps the server note its draft was last in step with (state adjusted during render, ⛔ an effect). A changed server note replaces an UNTOUCHED draft. Under an EDITED draft it keeps the draft and shows a notice (`gi.briefing.changedElsewhere`) with a "Use the current briefing" button (`gi.briefing.useCurrent`); the card above shows the new text. Two new admin legs, with the refetch driven by `focusManager`: an untouched draft takes `Updated in another tab.` and Save sends it; an edited draft is kept, the notice shows, and the button takes the new text. Mutants: the sync removed ⇒ both RED; the draft always replaced ⇒ the edited-draft leg RED. `ground-inspection-page.test.tsx` 36/36.
  - **R6 — `pnpm ci:local` exit 0**, after the fixes, on the story's container RECREATED fresh first (`docker rm -f -v twt-6-27e-pg`, `postgres:16` on :5447, `pnpm db:migrate`), `DATABASE_URL` on it: **"ci:local PASSED — 41 job(s) green"**, exit 0. `test (unit)` green this time (admin 2578/2578, mobile 2682, contracts 1884, api 1229 + 2326 skipped); `integration-tests`: domain 9102 passed + 1 skipped, api 3554 + 1 skipped, jobs 2417, channels 468, events 53. i18n-parity, friction-budget, microcopy, schema-diff, db-check and pii-scrape green. This replaces the 40/41 recorded in (d) for AC9.
- (f) Review round 2 R7–R13 and the review of their fixes (2026-11-29, `bmad-code-review 6.27e on worktree`; BigDev: apply every patch; records committed first, `9fd7bb34`, then code `090542b1`). Each mutant was applied by a script that asserted its anchor occurred exactly once, restored the file and asserted it byte-identical (md5) afterwards; each went RED (rc=1). Container `twt-6-27e-pg` on :5447 (DB `twt_dev`), ⛔ :5432 / :5433.
  - **R7** — new `apps/api/tests/unit/ground-inspection-note-marker-fence.test.ts` (12 legs). Mutants on `ground-inspection-persist.ts`: the briefing UPDATE writer drops the marker ⇒ RED; the REFUSAL writer drops the note but keeps the marker (the converse) ⇒ RED; the REFUSAL writer marks its note `true` (the stale-true hazard itself; the value rule counts a second `true`) ⇒ RED. Planted controls cover an alias, a namespace, a local const, non-literal arguments, a conflict clause, a conditional marker, a values array, the marker's value, qualified / quoted / ONLY / interpolated SQL, a `--` comment, WHERE / RETURNING, a block opener inside a `//` comment, and an unbalanced write.
  - **R8** — the card's class removed ⇒ the new card leg RED; the console's class removed ⇒ the new console leg RED. jsdom computes no CSS: the class is what is pinned. ⚠ No browser pass was run (see the Round 2 Resolution).
  - **R9** — `normalizeActorId` drops `.toLowerCase()` ⇒ the unit M4 leg RED; the domain spec RED in the AC11 leg AND in the 6.27b Y8 leg, which had been vacuous; `withheldUnlessAuthor` compares with `===` ⇒ the new author-side unit leg RED. ⚠ Correction to (c): M4's "variant-case leg" there varied only the padding; the case half became real in this round.
  - **R10** — the box not read-only while pending ⇒ RED; the flag not cleared on edit-back ⇒ RED; the notice's `role="status"` removed ⇒ RED; the own-save recognition removed ⇒ RED; "Use the current briefing" not disabled while pending ⇒ RED; the status region mounted only when it applies ⇒ RED (3 legs). `ground-inspection-page.test.tsx` 41/41; `verifier-console.test.tsx` 53/53.
  - **R11** — `holdOpen` neither rolls back nor releases ⇒ RED (and the teardown hangs, which is the hazard); it releases without rolling back ⇒ RED; the wait no longer races the writer settling ⇒ the no-blocking leg RED. ⚠ Not shown by a mutant: that the wait is tied to the writer's pid and to `pg_blocking_pids` — a robustness change against other files' waiters that a single-file run cannot produce. Domain concurrency spec 13/13, ground-inspection spec 28/28.
  - **R12** — the briefing audit line's `block` dropped ⇒ the new leg RED. API ground-inspection spec 34/34.
  - **Fix review** — two fresh read-only layers on the patch diff; the applied and the not-applied items are in the Round 2 Resolution.
  - **Gates:** `typecheck`, `lint` (admin, api, domain), `microcopy:check`, `friction:check` green. `pnpm ci:local`, first run on a fresh container: 40 of 41 (the one admin timeout above). Second run on a freshly recreated container (`docker rm -f -v twt-6-27e-pg`, `postgres:16` on :5447, `pnpm db:migrate`): **41/41, exit 0** — unit job: admin 2584, mobile 2682, contracts 1884, api 1242 + 2327 skipped; integration-tests: domain 9104 + 1 skipped, api 3568 + 1 skipped, jobs 2417, channels 468, events 53, public 826, validity-service 284, niyamavali-engine 144, queue 4.
  - Gates after the fixes: `pnpm turbo run lint typecheck --filter=@twt/api --filter=@twt/admin --filter=@twt/domain --filter=@twt/contracts` ⇒ "Tasks: 36 successful, 36 total"; `pnpm microcopy:check` ⇒ "✓ microcopy gate passed"; admin GI four-file set + `correction-closure.test.tsx` 156/156; API unit `hidden-reader-notes.test.ts` + the five touched integration specs + `ground-inspection-questionnaire.spec.ts` 145/145. Byte scan (`python3 -I`) over the 268 added lines: raw backslash-u 0, U+2019 0.

### Completion Notes List

- 2026-11-28 — Story created by `bmad-create-story` (ultimate context engine analysis completed; comprehensive developer guide created). The VB1–VB5 options are PROPOSED; the ACs follow the recommended ones.
- 2026-11-28 (v1.1, validate) — VB1 now carries NO recommendation (BigDev); the ACs are written to VB1 (A) as a placeholder and to the recommended VB2–VB5. Task 0.3 re-writes them to the answer before code.
- 2026-11-28 (v1.2) — Task 0.1 answered (VB1 C with the status conjunct; VB2–VB6 A); the ACs, Tasks and mutant table re-written to the answers. Task 0.2 (the decision entry) is the dev session's first act.
- 2026-11-29 (v1.3, `bmad-dev-story 6.27e, rebase first`) — the branch was rebased onto `origin/main` `310e5881`. Decision `2026-11-29-530` committed ALONE (`d48104b3`), after BigDev confirmed VB6's §0 reading and accepted its staff-side signal. Then the build (`006b10e3`):
  - **Marker (AC10):** migration `0221` adds `claim_ground_inspections.notes_is_briefing` (NOT NULL DEFAULT false, ⛔ backfill). All five notes writers set it in the same statement as the note.
  - **Briefing (AC2):** `visitNoteWithheld` is the ONE rule at the detail and the console (own and inherited rows). The row's inspector reads a note marked as the briefing while the row is `scheduled`, on `own_visit` and `check_failed`. Captions are unchanged.
  - **Directions (AC3):** a direction's text is readable by its directee in the inbox and both echoes; on the detail, by the directee only. Responses are unchanged.
  - **Briefing update (AC11):** `PUT …/briefing` is the scheduler's alone (403 / 409 codes, an ids-only audit line), plus the `briefingEditable` read field.
  - **Admin (AC5, AC6, AC11):** the ratified warning (U+0027) shows ALWAYS under three boxes, outside the label and tied by `aria-describedby`; the card shows the note in three states; the update box keeps its refusal words on the card even when a re-read hides the box.
  - **Tests (AC7):** the legs that pinned 6.27b Y2 A now pin C; every new leg AC7 lists is in. All 38 mutants were run; M21 is equivalent, as predicted.
  - **Records (AC8):** comments and contract doc-blocks follow C. One records commit adds dated BUILT lines (insertions only) to 6.27b's AC7 / Y2 / "Outstanding" lines, the 6.27b routing note's RULED block, the 26 November agenda's item 8, the 27 November follow-up note's told line 1 (a status line; the SENT text unedited), the epics entry, and the row comment. Each line names the code commit as on the story branch and ⛔ on `main` yet.
- ⚠ Not built, as the story says: clearing a briefing, updating it from the console, and the relay idea (deferred-work 6.27e-CS-W1). A rescheduler still writes the briefing without the warning (there is no reschedule screen).
- ⚠ Implementation choice to flag for review: the update box's mutation is held by the card (⛔ the box), so a 403 / 409 sentence stays on screen after the re-read hides the box. This is AC11's "shows a sentence … then re-reads" made to hold when `briefingEditable` turns false.
- 2026-11-29 (review follow-ups, `bmad-dev-story 6.27e on worktree`) — R1–R5 fixed and checked off, each with a regression leg and a RED mutant (Debug Log (e)). R1: the PUT binds the claim in its URL. R2: the update box follows a changed server briefing and never silently replaces an edited draft. R3: the update box keeps line breaks. R4: denial legs for another Pariwar and a tampered session. R5: a live two-connection race between the briefing update and findings. R6: a full `ci:local` on a fresh container exited 0, 41/41 jobs (Debug Log (e)). Code `d22cf7b9`. D1 / D2 stay deferred (`deferred-work.md`).

### File List

Code (`006b10e3`):
- `packages/domain/migrations/0221_ground-inspection-notes-is-briefing.sql` (new)
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/schema/claim_ground_inspections.ts`
- `packages/domain/src/claim/errors.ts`
- `packages/domain/src/claim/ground-inspection-persist.ts`
- `packages/domain/tests/integration/claim/ground-inspection.spec.ts`
- `packages/domain/tests/integration/rls/claim-ground-inspection-death-facts-policy-regression.spec.ts`
- `packages/contracts/src/claims/verifier-console.ts` (doc only)
- `packages/contracts/src/claims/correction-closure.ts` (doc only)
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/claims/hidden-reader-notes.ts`
- `apps/api/src/modules/claims/claims.ground-inspection.handlers.ts`
- `apps/api/src/modules/claims/claims.ground-inspection.routes.ts`
- `apps/api/src/modules/claims/claims.verifier-console.handlers.ts`
- `apps/api/src/modules/claims/claims.correction-escalation.handlers.ts`
- `apps/api/tests/unit/hidden-reader-notes.test.ts` (new)
- `apps/api/tests/integration/claims/ground-inspection.spec.ts`
- `apps/api/tests/integration/claims/correction-closure.spec.ts`
- `apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts`
- `apps/api/tests/integration/claims/verifier-console-ground-inspection.spec.ts`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx`
- `apps/admin/src/modules/ground-inspection/i18n-en.ts`
- `apps/admin/src/modules/correction-closure/EscalationPanel.tsx`
- `apps/admin/src/modules/correction-closure/i18n-en.ts`
- `apps/admin/tests/ground-inspection-page.test.tsx`
- `apps/admin/tests/correction-closure.test.tsx`
- `apps/admin/tests/ground-inspection-discrepancy.test.tsx` (fixture field)
- `apps/admin/tests/ground-inspection-questionnaire.test.tsx` (fixture field)
- `apps/admin/tests/peer-mesh-source-not-on-inspector-wire.test.ts` (fixture field)

Review follow-ups R1–R5 (`d22cf7b9`, 2026-11-29):
- `apps/api/src/modules/claims/claims.ground-inspection.handlers.ts` (R1)
- `apps/api/tests/integration/claims/ground-inspection.spec.ts` (R1 / R4)
- `packages/domain/tests/integration/claim/ground-inspection-concurrency.spec.ts` (R5)
- `apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx` (R2 / R3)
- `apps/admin/src/modules/ground-inspection/i18n-en.ts` (R2)
- `apps/admin/tests/ground-inspection-page.test.tsx` (R2 / R3)

Review round 2 R7–R13 (`090542b1`, 2026-11-29):
- `apps/api/tests/unit/ground-inspection-note-marker-fence.test.ts` (new; R7)
- `apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx` (R8 / R10)
- `apps/admin/src/modules/claim-verification/SignalsPanel.tsx` (R8)
- `apps/admin/tests/ground-inspection-page.test.tsx` (R8 / R10)
- `apps/admin/tests/verifier-console.test.tsx` (R8)
- `apps/api/tests/unit/hidden-reader-notes.test.ts` (R9)
- `packages/domain/tests/integration/claim/ground-inspection.spec.ts` (R9)
- `packages/domain/tests/integration/claim/ground-inspection-concurrency.spec.ts` (R11)
- `apps/api/tests/integration/claims/ground-inspection.spec.ts` (R12)

Governance and records:
- `.decision-log.md` (`2026-11-29-530`, `d48104b3`)
- `_bmad-output/implementation-artifacts/6-27e-visitor-reads-own-instructions.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/deferred-work.md` (6.27e-D1 – D6)
- `_bmad-output/implementation-artifacts/6-27b-peer-mesh-warnings-wait-and-approvers-view.md` (dated BUILT lines)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md` (dated BUILT line)
- `_bmad-output/planning-artifacts/trustee-panel-sitting-2026-11-26-agenda.md` (dated BUILT line)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-27-sitting-follow-ups.md` (dated status line)
- `_bmad-output/planning-artifacts/epics.md` (dated BUILT line)

## Change Log

| Date | Version | Change |
| --- | --- | --- |
| 2026-11-28 | 1.0 | Created (`bmad-create-story 6.27e`). Baseline `891f5529`. VB1–VB5 PROPOSED. Status ready-for-dev. |
| 2026-11-28 | 1.1 | Validated (`bmad-create-story validate 6.27e`; BigDev again typed "6.37e"): three fresh-context read-only verifiers (code claims; rulings / records; edge cases / test teeth) ⇒ 2 H / 10 M / ~20 L, all applied (BigDev: "Apply all"). HIGH: VB1 (A)'s "author == scheduler" also releases a findings / completion / refusal note the scheduler writes LATER as an override holder (no column records when a note was written), which is outside `-521` C and the briefing as told (E3 "written at scheduling") — found by two verifiers independently; BigDev: present all options, no recommendation ⇒ VB1 rewritten (A / B / C, each costed; A and B route that edge to the Panel before code; C a provenance flag, a migration); AC7 missed the Y6 fault-path flips. MEDIUM: B's cost carried by C quoted; AC1's override attribution (`-521`'s, incl. X1 A's reach); creator-branch leg vacuous ⇒ (viii) + M12; AC3 per-surface (detail = directee only) + M13; console twin re-pointed to `approval-warnings-every-approver.spec.ts`; mutant table extended (M12–M20; M4 labelled equivalent-in-real-flows; M5 re-shaped from a crash mutant); ledger letter / decision-id competition with 3.17; BUILT records at completion (AC8, Task 6.2); pre-warning notes stated; quotation glyph register. Then ONE fresh-context re-validate of this patch diff ⇒ 0 H / 5 M / 9 L, all applied: VB1's edge split into halves (findings note — on a still-scheduled row; other rows — superseded / `certificate_check` / inherited, which `-521` names as "other visits' notes") and each option's kept half routed; (C) needs the status conjunct to need no Panel question; (viii) re-shaped (a variant creator cannot be seeded before the echo); Task 5.1, project-structure notes, Debug Log (c) and a Completion Note brought into line; M21 / M22 added; "no column" (not "nothing") records an override — the audit context does. No code; no decision entry. Row stays `ready-for-dev`. |
| 2026-11-28 | 1.2 | Task 0.1 ANSWERED by BigDev to the create-story session (Debug Log (a)): VB1 (C) with the status conjunct (after a plain-words explanation); NEW VB6 raised by BigDev (*"what if District Admin wants to add sth useful"*) — no action updates a briefing today and findings would erase it — answered (A): the scheduler alone updates the briefing on a `scheduled` visit, behind the warning, never over a findings note; VB2–VB5 (A). The relay idea (other staff send notes to the scheduler) recorded as a `deferred-work.md` candidate (6.27e-CS-W1), not built. Re-written to the answers: the header (one migration, one endpoint, one read field), AC1 (no Panel question), AC2 (the marker rule), AC4, AC5 (c), AC7 (legs (ii-b), (iii), (v-b), the marker writers, the update endpoint), AC8, NEW AC10 (the marker) and AC11 (the update), Tasks 0.1 (done) / 0.2 / 0.3 / 1a / 1 / 3 / 4b / 5.1, Traps 8–9, mutants M1–M30. Then one fresh-context re-check of the v1.2 diff ⇒ 1 H / 5 M / 12 L, all applied: HIGH — VB6's "no Panel question" now states its §0 reason (a MATCH: the ratified words name the writer and the warning; E3's "written at scheduling" described the code then and is not ratified text) for BigDev to confirm at Task 0.2; MEDIUM — VB6 A's staff-side signal to a hidden scheduler named as a cost and pinned by a leg; M21 recorded as equivalent under VB1 C; the inherited-row leg's precondition (the reader hidden on the refile); mutants M31–M38 and the audit leg; Task 1.4's mutant cite. LOW — stale VB1-option wording, "every box", the header's columns, the migration journal entry, the `not_allowed` refusal, (ix)'s briefed row, AC4's fixture note, AC4's Task tag, the Trap numbering, the deferred-work section's origin, and where "with the status conjunct" came from. No code; no decision entry. Row stays `ready-for-dev`. |
| 2026-11-29 | 1.3 | `bmad-dev-story 6.27e, rebase first`: rebased onto `310e5881`; decision `2026-11-29-530` ALONE (`d48104b3`); built (`006b10e3`) — migration `0221` marker, `visitNoteWithheld` at both visit-note surfaces, the directee rule on every direction surface (the detail: directee only), `PUT …/briefing` + `briefingEditable`, the ratified warning under three boxes, the note on the card; legs that pinned A now pin C; mutants M1–M38 run (M21 equivalent); `ci:local` 40/41 green (the unit job's 3 admin timeouts in untouched modules pass alone, 2575/2575); dated BUILT records. Status ready-for-dev → in-progress → review. |
| 2026-11-29 | 1.4 | Addressed code review findings - 6 items resolved (Date: 2026-11-29). Review records committed first (`4cd2de63`); then the code `d22cf7b9`. R1: `PUT …/briefing` calls `requirePathClaim`. R2: the update box follows a changed server briefing, and keeps an edited draft with a notice. R3: the update box is a textarea. R4: denial legs for another Pariwar and a tampered session. R5: a live two-connection briefing-vs-findings race. Each fix has a regression leg with a RED mutant; the cross-Pariwar leg is a regression pin. R6: `ci:local` on a fresh container 41/41, exit 0. D1 / D2 stay deferred. Status in-progress → review. |
| 2026-11-29 | 1.5 | Code review round 2 (whole branch diff; three layers; BigDev: apply every patch): R7–R13 resolved (records `9fd7bb34`, code `090542b1`), D3–D6 deferred, 13 dismissed; the fixes reviewed by two fresh layers and every finding that held up applied; mutants and gates recorded (Debug Log (f)); no browser pass run. `ci:local` 41/41, exit 0, on a freshly recreated container (second run; the first was 40/41 on one timeout in an untouched admin module). Status review → done. |
