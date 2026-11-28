---
baseline_commit: 891f5529eba12380f7c199d993ef6d488e197b57
---

<!--
  v1.0 — created 2026-11-28 by `bmad-create-story 6.27e` (worktree `.claude/worktrees/6-27e-visitor-reads-own-instructions`,
  branch `story/6-27e-visitor-reads-own-instructions`, cut from origin/main `891f5529`). BigDev typed "6.37e"; 6.37e is `done`
  (landed 2026-10-22), and BigDev confirmed in session that 6.27e was meant.

  Glyph register (as in 6.27b): ⛔ only on a negation word · ⭐ key fact · ⚠ hazard.
  ⛔ No `file:NNN` pointer into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — cite decisions by id and
  rows by key. Source-code line numbers below are AT THE BASELINE `891f5529`; re-read before editing (Task 0.0).
  Letter prefix: VB1–VB5 = this story's build decisions (grepped unused across `implementation-artifacts/` on 2026-11-28).
  Cross-story letters are qualified by their owning story (6.27b D1 B, V1 A, X1 A, Y1–Y3, Y8, V6; `-310` CF2).
-->

# Story 6.27e: The Person Sent on a Ground Visit Reads the Instructions Written for Them `[SURFACE]`

Status: ready-for-dev

> **WHAT THIS STORY IS.** It builds Trustee-ratified `2026-11-27-521` option C. The row was placed by author-commit
> `2026-11-27-523` item 1. Story 6.27b (`done`) built option A, so today both of these stay withheld:
> - the scheduler's briefing on the visitor's own visit;
> - a Super Admin's direction addressed to a staff member whose own visit on that claim is pending.
>
> This story makes three changes. Those two instructions become readable by the person they are written for. The ratified
> warning goes on both writing boxes. The tests that pin A are changed to pin C. Every other staff note stays withheld from
> a hidden reader, and the neighbours' answers stay hidden until the visitor's own record is complete (`-310` CF2, unchanged).
>
> **Not urgent** (`-523` item 4: "whenever there is a gap"). Until this is built the system fails CLOSED, which is stricter
> than the ruling. The system is not in production, and nothing on a go-live list waits for this story (`-521` Consequence 2).

> **What already ships (reuse it; rebuild none of it):**
> - the hidden-reader predicate (`peerSectionHiddenFromActorSql` / `readOwnVisitPendingClaimIds`,
>   `packages/domain/src/claim/approver-own-visit.ts`);
> - the shared note helpers (`apps/api/src/modules/claims/hidden-reader-notes.ts`);
> - the recorded authors (migration `0159`: `notes_author_actor_id`, `uploaded_by_actor_id`);
> - the explicit withheld representation (`@twt/contracts` `withheld-note.ts`, admin `<WithheldNote>`);
> - the actor-id comparator `claim.isSameActorId`.
>
> ⭐ **No migration, no schema change, no new endpoint, no new permission key and no new DB read.** The visit row already
> carries `scheduled_by_actor`, and the direction row already carries `directed_to_actor`.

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
widening, though a narrower one."*

- **The warning's words are ratified as put, word for word:** *"The person you are sending has not seen the neighbours' answers. Do not repeat them here."* ⚠ The apostrophe in *neighbours'* is **U+0027** (straight) in both the decision log and the routing note (checked byte-wise 2026-11-28). The admin module files use U+2019 elsewhere, for example *"The admin’s user id"*. **Do NOT "fix" the warning to U+2019.**
- **Supersedes `-310` CF2 in part, for those two instructions only.** *"The rest of CF2 is unchanged: the neighbours' answers themselves stay hidden from the visitor until their own record is complete, then only where the family and the neighbours differ, ⛔ never who said it."*
- **What it does NOT cover (quoted):** *"Every other staff note on the claim — approval, denial, escalation, R9 vote and return notes, the correction-closure notes, other visits' notes and captions, the death-certificate review note, nominee determination / correction notes — stays withheld (the author's D1 B / V1 A / X1 A). C names two instructions only."* Also *"Y2's (C) (a response refused to a directee who cannot read the direction) — ⛔ put, ⛔ ruled."*
- **Left to the build (quoted):** *"which screens show the briefing and the direction to the visitor; whether the warning shows every time or only when the person chosen has a visit pending ("each time" is the words as put); whether a REscheduler's note is "the briefing" …; whether the warning goes on the Super Admin's direction box in the same words … These are the build's. Changing the warning's words is the Panel's — they are ratified as put."* ⇒ VB1–VB5 below are **the author's (BigDev's)**. Under the routing template's §0 gate, none goes to the Panel.
- **`2026-11-27-523` item 1** (author-commit) names the scope: the two read paths (`withheldUnlessAuthor` in `claims.ground-inspection.handlers.ts`; `directionWithheld` in `claims.correction-escalation.handlers.ts`), *"the ratified warning on both writing boxes"* (`GroundInspectionPage.tsx`, `EscalationPanel.tsx`), and the two tests that pin A (`ground-inspection.spec.ts`, `correction-closure.spec.ts`).

## 📜 Policy meaning (AI-10-1)

**This story introduces or changes NO predicate that gates a member's access to a benefit.** In the member's terms:
*nothing changes for any member or family — what they are told, what they are owed and what they can do are exactly as before;
only a staff member sent on a visit (or directed by a Super Admin) may now read the instructions written for them.*

- ⚠ The approval rests on the visitor's record, and this story bears on how independent that record is. The Panel accepted that cost in `-521` item 1. This story changes no approval rule.
- **Niyamavali:** not checked by this story. The Niyamavali is a rulebook, not ratified ([[feedback_niyamavali_rulebook_not_spec]]). `-521`'s own Policy meaning says the same: *"Checked against the Niyamavali (a rulebook, ⛔ ratified): ⛔ checked by this entry."*

## ⚖️ Build decisions VB1–VB5 (PROPOSED — BigDev answers at Task 0.1)

The §0 gate applies: each of these is the build's (`-521` "How and where it is built"), so each is an author-commit. Each one
lists its options with an honest cost, and the recommended option comes first. ⚠ The ACs below are written to the RECOMMENDED
options. If BigDev picks another option, Task 0.3 amends the ACs and Tasks to match the answer first.

**VB1 — Which visit note is "the briefing" (answers `-521`'s rescheduler question).**
- **(A, recommended)** A visit row's `notes` is readable by a hidden reader only when BOTH of these hold:
  - the reader is that row's recorded inspector: `isSameActorId(row.inspectorActorId, reader)`;
  - the note's recorded author is that row's scheduler: `notesAuthorActorId !== null && scheduledByActor !== null && isSameActorId(notesAuthorActorId, scheduledByActor)`.

  This holds whatever the row's status is. A reschedule writes a NEW row whose `scheduled_by_actor` is the rescheduler (`claims.ground-inspection.handlers.ts` `reschedule`, `scheduledByActor: ctx.actorId`). So the rescheduler's note IS the briefing of the visit the person is now sent on, and an earlier row's briefing stays readable only by that earlier row's own inspector. A legacy row with no author recorded, or with `scheduled_by_actor` NULL (the column is nullable), stays withheld (fail CLOSED).

  Cost: if the scheduler later overwrites the note through an override (findings / complete / refusal), that note also counts as "the briefing", because its author is still the person who scheduled the visit. The system cannot tell the two apart without a new column.
- (B) As A, but only while the row is `scheduled`. Cost: the visitor loses their briefing on any row that is no longer scheduled, although it was written for them. This adds a status conjunct and buys no protection, because a completed visit's reader has, by then, completed their record.
- (C) A provenance column (for example `notes_written_at`: `schedule` | `findings` | …) so only the note written AT schedule or reschedule counts. Cost: a migration, a change to every notes writer, and legacy rows. It closes only the override edge in A.

**VB2 — A visit addressed to the visitor that carries NO note (6.27b Y3).**
- **(A, recommended)** Y3 is kept. A row the hidden reader cannot read a note on (no note, a third person's note, or a legacy note) reads the same: `[null, 'own_visit']` (or `check_failed`). Only a readable briefing or their own note shows text. Cost: on a visit with no briefing, the visitor sees "Not shown while a ground visit on this claim is assigned to you." and may think an instruction exists. They can ask the scheduler. This gives no presence signal ([[feedback_withholding_must_be_uniform]]).
- (B) A note-less row addressed to the visitor reads `[null, null]` ("no note"). Cost: "no note" then differs from "a third person wrote over the note", so the visitor learns that someone other than the scheduler (an override holder) wrote on their visit. That is a new presence channel, and it changes the 6.27b Y3 legs.

**VB3 — Which direction surfaces release the text to its directee (answers `-521`'s escalation-detail question).**
- **(A, recommended)** One rule: a direction's TEXT is readable by the person it is addressed to (`isSameActorId(d.directedToActor, reader)`) on every surface that shows it. That covers four surfaces:
  - the directee's inbox;
  - the creation echo;
  - the response echo;
  - the escalation DETAIL, where only the directions addressed to the viewer are released.

  Every other note on the detail stays withheld under 6.27b V6. That includes the request, the Pariwar Admin's decision, the review, the marks, other directions' text, and every direction's RESPONSE (V6 withholds even the reader's own words on the detail). The detail is Super-Admin-only (key `claim.review_escalated_closure`), so this case is a Super Admin who is both the directee (holding `district_admin` or `pariwar_admin` in the Pariwar, D18) and has their own visit pending.

  Cost: a few lines on the detail. The detail's withholding is no longer "every note", but no other note changes. Per-item check: the hidden viewer's screen differs only by the text of a direction addressed to them, which C allows. So the release is not a presence channel.
- (B) The detail keeps 6.27b V6 unchanged, and the directee reads the direction in their inbox. Cost: the same reader sees one note readable in the inbox and "Not shown" on the detail, which is two rules for one note. `-521` Consequence 1 lists the detail among the sites that "still build A".

**VB4 — When the warning shows and on which box (answers `-521`'s "each time" and "same words" questions).**
- **(A, recommended)** The warning is shown ALWAYS: static text tied to each box by `aria-describedby`, not a live region, and in the ratified words byte for byte on BOTH boxes. The boxes are the briefing box (`ScheduleForm`'s notes input) and the Super Admin's direction text box (`DirectionForm`).

  On the briefing box, the person being sent always has a pending visit once it is scheduled, so "only when pending" would be "always" anyway. On the direction box, the directee may have no pending visit, and then *"has not seen"* is not strictly true. The words stay as ratified, because changing them is the Panel's. Cost: that slight inaccuracy on the direction box.
- (B) The direction box shows the warning only when the named directee has a visit pending on the claim. Cost: a new read (or new endpoint) from the form, and the warning's absence then tells the Super Admin something about the directee's visit.

**VB5 — Where the visitor reads the briefing (answers `-521`'s "which screens" question).**
- **(A, recommended)** The ground-inspection page's assignment card (`AssignmentCard`) shows the visit note as the API returns it: the text when readable, `<WithheldNote>` when withheld, nothing when `notes` is null and not withheld. It is shown for every viewer of the card, because the server decides who reads what. The console (`SignalsPanel`) already renders `notes` and is unchanged.

  This matters because a Block Admin holds `claim.conduct_ground_inspection` but NOT `claim.verify` (the console key). `packages/domain/src/rbac/roles.ts` grants `CLAIM_VERIFY` inside the `district_admin` and `verifier` blocks, and not inside `block_admin`. So without this, a Block Admin inspector could never read their briefing. Today no admin page shows `notes` on the card (6.27b Y1).

  Cost: a new line on the card for every viewer. It is not a new disclosure, since the same response already carries the note to them.
- (B) No page change; the visitor reads the briefing on the console only. Cost: a Block Admin inspector (or any inspector without `claim.verify`) never sees it, so the ruling is unbuilt for them.

## Acceptance Criteria

1. **AC1 — Governance first.** Before any code, BigDev's VB1–VB5 answers go into ONE author-commit decision entry, committed ALONE on this branch.
   - Its id is the next free id after `-523`. Grep every ref and worktree right before inserting ([[feedback_governance_commits_precede_implementation]]).
   - Its §0 line says these are the build's under `-521` "How and where it is built".
   - It supersedes no ratified text. It overrides the author's 6.27b Y2 A for these two instructions only; `-521` already recorded that override.
   - Its AI-10-1 line: no predicate gating a member's benefit.
   - If BigDev's answer differs from a RECOMMENDED option, the ACs and Tasks below are amended to the answer BEFORE code (Task 0.3).

2. **AC2 — The briefing reaches its visitor (VB1 A, VB2 A).** On BOTH API surfaces that decrypt a visit note — the ground-inspection detail (`GET …/ground-inspection?district=|block=`) and the verifier console's ground-inspection section, own AND inherited rows — the following holds for a hidden reader (own visit pending on the claim):
   - The briefing of a row they are the inspector of is returned readable (`notes` = text, `notesWithheld: null`). VB1 A defines "the briefing".
   - This holds for both `own_visit` and `check_failed`. When the hide check FAILS, the visitor still reads their own briefing, because both branches of the hide allow it.
   - Their own findings note stays readable (6.27b Y8, unchanged).
   - Each of the following stays withheld with the reason, exactly as today:
     - a note on a row they are NOT the inspector of, including the briefing of another inspector's visit on the same claim;
     - a note on their own row written by a third person (an override holder who is not the scheduler);
     - a note on a row whose author is NULL (legacy);
     - a note on a row whose `scheduled_by_actor` is NULL.
   - A note-less row reads exactly as today (Y3 kept — VB2 A).
   - Photo captions are unchanged (6.27b X6).
   - The console's read count is unchanged (`VERIFIER_CONSOLE_MAX_READS` stays as it is; the rule reads only columns of the row).
   - A non-hidden reader sees exactly what they see today.

3. **AC3 — The direction reaches its directee (VB3 A).** For a hidden reader, a direction's `text` is readable when `isSameActorId(d.directedToActor, reader)`, or (as today) when they created it.
   - This applies on the inbox (`GET …/admin/correction/directions/mine`), the creation echo, the response echo, and the escalation detail (only the directions addressed to the viewer).
   - The `response` follows today's rule on every surface: readable to its author in the inbox and the echoes, and withheld on the detail (V6).
   - Every other note on the detail stays withheld from a hidden viewer, including other directions' text.
   - A failed hide read on the detail still makes every OTHER note `check_failed` and the warnings unavailable, as today. A direction addressed to the viewer is still readable then, because both branches allow it.

4. **AC4 — Nothing else moves.** Every other staff note on every surface 6.27b lists stays withheld from a hidden reader, exactly as today:
   - approval, denial, escalation, R9 vote and return notes;
   - correction-closure notes;
   - other visits' notes and captions;
   - the death-certificate review note;
   - nominee determination / correction notes.

   Specs that pin those surfaces pass UNCHANGED. The neighbours' section (`peerMesh`), the inspector's discrepancy read (6.27d) and the approval-warning filtering (6.27b AC7) are untouched. No refusal code is added or removed, and Y2's (C) — refusing a response — is NOT built.

5. **AC5 — The warning on both writing boxes (VB4 A).** The ratified sentence, byte for byte (U+0027 apostrophe), is shown:
   - (a) under the briefing input of `ScheduleForm` (`GroundInspectionPage.tsx`, label `gi.schedule.notes`);
   - (b) under the direction text box of `DirectionForm` (`EscalationPanel.tsx`, label `e.direct.text`).

   Each one:
   - is ALWAYS shown;
   - is plain text with no `role` and no live region;
   - is tied to its input by `aria-describedby`. On the direction box it is combined with the existing missing-text alert id when that alert shows. ⚠ `RequiredText` is shared with the review and decision note boxes, which must NOT get the warning.

   The copy lives in each module's local English `i18n-en.ts`. There is no `@twt/i18n` key, no Hindi, and the parity gate is untouched (the admin surfaces are English-only — `GroundInspectionPage.tsx`'s header; F22 in `WithheldNote.tsx`). `pnpm microcopy:check` stays green; the sentence contains none of the admin-scanned banned tokens ([[project_microcopy_gate_scans_admin_code]]).

6. **AC6 — The visitor can SEE the briefing on their own page (VB5 A).** Each `AssignmentCard` on the ground-inspection page shows the visit note under a label (`gi.card.notes`, "Notes", the box's word) in one of three ways:
   - the text, when `notes` is readable;
   - `<WithheldNote reason={notesWithheld} />`, when withheld (the shared words — never a blank or a dash);
   - no line, when `notes === null && notesWithheld === null`.

   The text renders as plain text (React escaping, never `dangerouslySetInnerHTML`). The console's rendering (`SignalsPanel`) is unchanged.

7. **AC7 — The tests that pin A now pin C, and each new leg has teeth.**
   - `apps/api/tests/integration/claims/ground-inspection.spec.ts` (the 6.27b Y8 / X6 leg): `briefed` for the hidden inspector becomes `['Ask the neighbour on the left first.', null]`.
   - New legs cover:
     - (i) a SECOND hidden staff member (own visit pending on another row of the same claim) still sees the first row's briefing withheld;
     - (ii) an override holder's note on the inspector's row stays withheld from the inspector;
     - (iii) a NULL `scheduled_by_actor` row's note stays withheld;
     - (iv) a reschedule's replacement row: the rescheduler's note is readable by the new row's inspector, and the superseded row's briefing is NOT readable by a different new inspector;
     - (v) on `check_failed`, the visitor still reads their own briefing, while their other notes read `check_failed`.
   - The console twin (`verifier-console-ground-inspection.spec.ts` or the closest existing console notes spec — grep first) gets the same briefing leg, including an inherited row if the fixture supports one.
   - `apps/api/tests/integration/claims/correction-closure.spec.ts` (the 6.27b X3 / X6 leg):
     - the inbox text after `assign(da.userId)` becomes `readable('second direction')`;
     - the response echo becomes `{ text: readable('second direction'), response: readable('my answer') }`;
     - new legs: (vi) a hidden Super Admin who ALSO holds `district_admin` and is the directee sees ONLY that direction's text readable on the detail (every other note and that direction's response withheld); (vii) a hidden NON-directee reading the same detail sees it withheld (the existing `hiddenSa` leg, kept).
   - Admin tests:
     - `apps/admin/tests/ground-inspection-page.test.tsx`: the warning's exact text and its `aria-describedby` link; the card's three note states.
     - `apps/admin/tests/correction-closure.test.tsx`: the direction-box warning (exact text, describedby combined with the missing alert); the review / decision boxes carry no warning.
   - Each new or changed leg is shown RED under its mutant in the Debug Log, one mutant per leg (see Testing).

8. **AC8 — The words about the system follow the system.** Every comment and doc-block that states A is updated to C, citing `-521` and this story's decision entry. Keep the history: say "6.27b Y2 A, superseded for these two instructions by `-521` C". The sites are:
   - `hidden-reader-notes.ts`'s header (its X1 A list names "a direction addressed to them");
   - the handler comment in `claims.ground-inspection.handlers.ts` (*"stays withheld from the inspector (Y2 A, ⛔ built until the Panel rules)"*);
   - the console's `assembleGroundInspection` doc-comment;
   - the escalation handler comments (the X6 and V6 blocks, and `directionWithheld`'s doc);
   - `packages/contracts/src/claims/verifier-console.ts` `notesWithheld`'s doc (*"so the scheduler's briefing stays withheld from the inspector"*);
   - `packages/contracts/src/claims/correction-closure.ts` direction `text`'s doc and the detail's doc.

   No contract SHAPE changes: the fields and unions stay, and `withheld` stays a legal value. 6.27b's story file gets NO edit; its `-521` dated lines already exist.

9. **AC9 — Gates.** All of these exit 0, with the counts recorded:
   - the touched API integration specs on a FRESH container (never :5432 — [[project_prepush_hook_inherits_5432]], [[project_known_livedb_test_failures]]);
   - the admin vitest suite;
   - contracts tests;
   - `tsc` for api / admin / contracts;
   - eslint on the changed files;
   - `pnpm microcopy:check`;
   - `pnpm ci:local` once at the end.

   The friction / i18n parity gates are untouched; say so with the command output, not from memory.

## Tasks / Subtasks

- [ ] **Task 0 — Preflight and governance (AC1)**
  - [ ] 0.0 Run `git fetch origin`, then `git diff --name-only 891f5529..origin/main -- packages apps scripts`. Re-read every file this story cites that the diff lists, and correct the line numbers below. Work only on `story/6-27e-visitor-reads-own-instructions` in this worktree, using absolute paths; never `cd` to the main checkout ([[feedback_worktree_session_never_cd_to_main_checkout]]). Run `git worktree list` and `ListAgents` before each commit ([[feedback_shared_tree_branch_switch]]).
  - [ ] 0.1 BigDev answers VB1–VB5. Record the answers verbatim in Debug Log (a).
  - [ ] 0.2 Write ONE author-commit decision entry, committed ALONE: `governance(6.27e): <id> — …`.
    - Re-grep every ref and worktree for the next free id right before inserting.
    - If the classifier refuses the `.decision-log.md` write, ask BigDev once ([[project_decision_log_writes_user_inserted]]).
    - Write the SHA after the commit, never before ([[feedback_story_validate_footguns]] #44(c)).
  - [ ] 0.3 Records commit: the sprint-status row comment for the decision and its ledger line (the next free `2026-11-28<letter>` across every ref). If any answer differs from the RECOMMENDED option, amend the ACs and Tasks of this file to it now, before code.
- [ ] **Task 1 — The briefing rule, once (AC2; VB1, VB2)**
  - [ ] 1.1 In `apps/api/src/modules/claims/hidden-reader-notes.ts`, add ONE exported helper, for example `visitNoteWithheld(reason, row, readerActorId)`, where `row` is `{ inspectorActorId, scheduledByActor, notesAuthorActorId }`.
    - It returns `null` when `reason === null`.
    - It returns `null` when the reader is the recorded author (today's `withheldUnlessAuthor`).
    - It returns `null` when the reader is the row's inspector AND the author is the row's scheduler (both non-null, `isSameActorId`).
    - Otherwise it returns `reason`.
    - ⚠ `scheduled_by_actor` is stored RAW (`ctx.actorId`, not normalised), while `notes_author_actor_id` and `inspector_actor_id` are normalised. Compare only through `claim.isSameActorId`, never `===`.
  - [ ] 1.2 Use it at the ground-inspection detail (`claims.ground-inspection.handlers.ts`, the `notesWithheld` computation at the baseline's `:1589`, which feeds `notes` / `notesWithheld` at `:1637-1638`). Captions keep `withheldUnlessAuthor`.
  - [ ] 1.3 Use it at the console (`claims.verifier-console.handlers.ts` `assembleGroundInspection` → `toItem`, the baseline's `:1234-1238`, for own and inherited rows). Captions are unchanged, and no new read is added.
  - [ ] 1.4 Unit-test the helper if `hidden-reader-notes` has a unit home. Grep `apps/api/tests/unit` first; if it has none, the integration legs carry it.
- [ ] **Task 2 — The direction rule (AC3; VB3)**
  - [ ] 2.1 `directionWithheld` (`claims.correction-escalation.handlers.ts`, the baseline's `:446-457`): `text` is `null` when the reader is the creator OR the directee (`isSameActorId(d.directedToActor, reader)`). `response` is unchanged.
  - [ ] 2.2 Escalation detail (`getEscalation`, the baseline's `:196`): replace `{ text: withheld, response: withheld }` with a per-direction text rule. `text` is withheld unless the viewer is that direction's directee; `response` stays `withheld`, which is V6 as today. Every other note on the detail is unchanged (`orWithheld`).
  - [ ] 2.3 The inbox (`:379-392`) and both echoes (`:300-307`, `:436-441`) inherit 2.1 without further change; confirm by reading.
- [ ] **Task 3 — The warning on both boxes (AC5; VB4)**
  - [ ] 3.1 Add `'gi.schedule.notesWarning'` to `apps/admin/src/modules/ground-inspection/i18n-en.ts`, holding the ratified sentence byte for byte. Render it as a `<p id=…>` under the notes input in `ScheduleForm`, and set the input's `aria-describedby` to it.
  - [ ] 3.2 Add `escalation.direct.textWarning` to `apps/admin/src/modules/correction-closure/i18n-en.ts`, holding the same bytes. Give `RequiredText` an OPTIONAL `warning?: string` prop: when present, it renders the `<p id>` and joins its id with the missing-alert id in `aria-describedby`. Only `DirectionForm` passes it.
  - [ ] 3.3 After writing, scan the added lines with `python3 -I` for the U+0027 byte and for any raw `\u` escape ([[project_unicode_escapes_written_raw]]).
- [ ] **Task 4 — The card shows the visit note (AC6; VB5)**
  - [ ] 4.1 In `AssignmentCard` (`GroundInspectionPage.tsx`), add a notes line using `t('gi.card.notes')`, with its three states, rendered via `<WithheldNote>`. Add the `gi.card.notes: 'Notes'` key. The client schema already requires `notes` / `notesWithheld`, so no `client.ts` change is expected; confirm.
- [ ] **Task 5 — Tests (AC7)**
  - [ ] 5.1 Change the API legs that pin A (listed in AC7) and add legs (i)–(vii). In each test comment, keep the leg's history (6.27b Y2 A → `-521` C).
  - [ ] 5.2 Add the admin legs (AC7).
  - [ ] 5.3 Before claiming any other spec "passes unchanged", run `git grep -n -E "directionWithheld|withheldUnlessAuthor|notesWithheld|'own_visit'" -- apps/api/tests apps/admin/tests packages/*/tests` and read each hit that could reach a briefing or direction (#31(a), #69(c)). The admin inbox test that renders a WITHHELD direction text (`correction-closure.test.tsx`, "the inbox: a WITHHELD direction text says so …") stays: it renders a contract-legal state. Note in its comment that, after 6.27e, the server never sends it to the directee.
  - [ ] 5.4 Run each mutant from the Testing table, record RED and restore, one row per leg.
- [ ] **Task 6 — Words follow the system (AC8)**
  - [ ] 6.1 Update every comment and doc-block that AC8 lists; then `git grep -n -E "Y2 A|until the Panel rules|briefing stays withheld"` returns only history-labelled lines.
- [ ] **Task 7 — Gates, records and completion (AC9)**
  - [ ] 7.1 Run the gates in AC9 and record them in Debug Log (d).
  - [ ] 7.2 Update the File List, Completion Notes and Change Log. Set the sprint-status row `ready-for-dev → in-progress → review` with ONE combined ledger entry at completion ([[project_sprint_status_ledger]]), using the safe prepend ([[project_sprint_status_safe_prepend]]).
  - [ ] 7.3 Commit on the story branch. Before the first push, check `@{u}` (it is `origin/main`), then push with an explicit refspec ([[project_story_branch_upstream_is_main]]). Land by fast-forward after review ([[feedback_land_prs_by_fast_forward]]).

## Dev Notes

### Current state of each file this story touches (read at the baseline `891f5529`)

- **`apps/api/src/modules/claims/hidden-reader-notes.ts`** (79 lines)
  - It holds `readClaimsHiddenFromReader` (runs under a SAVEPOINT; `null` means the read failed, which gives `check_failed`), `withheldReasonOn` / `withheldReasonOf`, `withheldUnlessAuthor` (author ⇒ readable; NULL author ⇒ withheld) and `withheldNote`.
  - Its header (lines 10–13) lists *"a direction addressed to them"* among X1 A's withheld notes; that is the sentence `-521` overrides.
  - Preserve: the fail-closed shape, and the rule that a withheld note is never decrypted.
- **`claims.ground-inspection.handlers.ts`**, read handler (the baseline's `:1573-1649`)
  - One hide read runs only when a row is shown (`notesReason`).
  - Per row: `notesWithheld = withheldUnlessAuthor(notesReason, r.inspection.notesAuthorActorId, ctx.actorId)`.
  - Then `notes: notesWithheld !== null ? null : await decrypt(...)` — preserve the order: decide, then decrypt only if readable.
  - `r.inspection` is the full row (`getClaimGroundInspection` does `select()`), so `scheduledByActor` and `inspectorActorId` are already in hand.
  - The rows are filtered by `rbac.hasPermission(CONDUCT_KEY)` per row; that is unchanged.
- **Notes writers** (`packages/domain/src/claim/ground-inspection-persist.ts`) — every one sets `notes_author_actor_id` (migration 0159):
  - schedule and reschedule: the scheduler (`input.scheduledByActor`; the handler passes `ctx.actorId`);
  - findings, complete and refusal: the acting actor (the override holder when used).

  ⚠ `notes_ciphertext` is ONE column. When the inspector writes their own findings or completion note, it REPLACES the briefing. That is today's behaviour and is NOT changed; say so if a reviewer asks.
- **`claims.verifier-console.handlers.ts`**
  - The reason comes from the peer section's own hide (`:422-424`, no new read).
  - `assembleGroundInspection` → `toItem` (`:1206-1238`) applies `withheldUnlessAuthor` to notes and captions, for own AND inherited rows (inherited = another claim's completed visit, Story 6.20 AC13).
- **`claims.correction-escalation.handlers.ts`**
  - `getEscalation` (`:155-205`): ONE hide read FIRST, then `orWithheld` for every note, with `directions` at `:196` → `directionDto(..., { text: withheld, response: withheld })`.
  - `recordDirection` echo (`:300-307`), `getDirectionInbox` (`:379-392`; only directions where `directed_to_actor` = the caller) and `respondToDirection` echo (`:436-441`) all use `directionWithheld` (`:446-457`).
  - ⭐ After Task 2.1 the inbox's `text` is never withheld for its own reader, because every inbox row is addressed to them.
- **`GroundInspectionPage.tsx`**
  - `ScheduleForm` (`:274`; the notes input at `:377-379`, a single-line `<input>` labelled `gi.schedule.notes` = *"Notes (encrypted)"*).
  - `AssignmentCard` (`:416`) shows status, inspector, stage, site, district, block, photo count, photos and the record panels, but no notes (6.27b Y1).
  - There is NO reschedule form in the admin app (`git grep -i reschedule -- apps/admin/src` finds only an error string). A rescheduler writes through the API alone, so the only briefing BOX is `ScheduleForm`'s. Record that.
- **`EscalationPanel.tsx`**
  - `DirectionForm` (`:127`) renders `RequiredText` (`:48-69`; shared with the review and decision note boxes) for `d.text` = *"The direction (required)"*.
  - The copy object is `correctionClosureEn.escalation.direct` (`i18n-en.ts`, the `direct:` block).
- **`SignalsPanel.tsx`** (`:321-329`) renders `notes` / `<WithheldNote>` per console row. It needs no change.
- **The tests that pin A**
  - `ground-inspection.spec.ts`, the leg *"6.27b Y8 / X6 — the hidden inspector sees their OWN findings note and caption; the scheduler's briefing …"* (around the baseline's `:527-600`).
  - `correction-closure.spec.ts`, the leg *"6.27b X3 / X6 — the escalation detail withholds every note …"* (around `:503-590`). Its `hiddenSa` is NOT the directee, so its `Array(6).fill(withheld('own_visit'))` stays true.
  - D18: a directee must HOLD the named role in the Pariwar (`recordDirection`), so leg (vi) grants the hidden Super Admin `district_admin` too.

### Traps

1. **Uniformity across the two visit-note surfaces** (#64(d), [[feedback_withholding_must_be_uniform]]). The detail and the console must apply the SAME helper; one site left on `withheldUnlessAuthor` is a split rule. Mutant M6 proves the console moved.
2. **Do not widen past the two instructions.** Captions, other rows' notes, the death-certificate review note, nominee notes, the `name_difference_note`, and every V6 note stay as they are. `-521` names two instructions only.
3. **`check_failed` still releases the visitor's own briefing / direction.** That is correct (both hide branches allow it), not a fail-open. Every OTHER note stays `check_failed`.
4. **Actor ids** compare only through `isSameActorId` (V2's normaliser). `scheduled_by_actor` is raw and nullable; `directed_to_actor` is lower-cased at write.
5. **The warning's bytes** — U+0027, ratified as put. A typographic "fix" is a change to ratified words (the Panel's).
6. **`RequiredText` is shared.** The warning is opt-in, and the review and decision boxes must not show it (an admin test leg pins that).
7. **No refusal is added.** Y2's (C) was neither put nor ruled.
8. **Glyph register in any new comment** — `⛔` only before a negation word (#24(f), #67(a)).

### Testing — mutants (one row per leg; record each RED in Debug Log (c))

| Mutant | Breaks | Leg that must go RED |
| --- | --- | --- |
| M1 helper drops the scheduler-author conjunct | any note on the visitor's own row readable | (ii) override holder's note |
| M2 helper drops the inspector conjunct | the scheduler's note readable to any hidden reader | (i) second hidden staff member |
| M3 helper reverted to `withheldUnlessAuthor` | the briefing withheld again | the changed `briefed` leg |
| M4 `===` in place of `isSameActorId` on `scheduledByActor` | a variant-stored scheduler id breaks the match | a leg seeding a variant-case `scheduled_by_actor` (add it) |
| M5 NULL `scheduled_by_actor` treated as a match | the legacy edge | (iii) |
| M6 the console left on `withheldUnlessAuthor` | the console's briefing withheld | the console twin leg |
| M7 `directionWithheld` drops the directee clause | the inbox text withheld again | the changed inbox leg |
| M8 the detail releases every direction's text to a hidden viewer | widening | (vii) hidden non-directee |
| M9 the detail also releases the directee's `response` | V6 broken | (vi) the response withheld |
| M10 a warning byte changed (U+0027 → U+2019) | ratified words | both admin warning legs |
| M11 the warning passed to every `RequiredText` | the warning on the wrong boxes | the "review / decision boxes carry no warning" leg |

- Run a single spec with `pnpm --filter <pkg> exec vitest run <path>` (not `test -- <name>`, which runs everything — #55(d)), and record "Test Files 1 passed (1)".
- Live-DB specs: own FRESH container, DB `twt_dev` ([[project_known_livedb_test_failures]]).
- Admin mock `t` / copy: assert the literal ratified string, not the key (#71(d)).

### Project structure notes

- The API changes stay in `apps/api/src/modules/claims/`; the admin changes stay module-local (`ground-inspection/`, `correction-closure/`).
- No `packages/domain` or `packages/contracts` SHAPE change — only doc comments in contracts.
- No new files expected except, possibly, a unit test.

### Previous story intelligence (6.27b — `done`; 6.27d — `done`)

- 6.27b built every piece this story reuses. Its review rounds taught three things: per-item withholding leaks (D1 A → B), presence markers leak (Y3), and the console and the detail must move together (X6).
- Its Debug Log shape: "Task X red-check: <mutation> ⇒ <legs> red; restored ⇒ N/N green".
- Fault seams are a real `SELECT 1/0` on the request's handle (`fault.ownVisit = true` in both specs).
- 6.27d (the discrepancy panel) reads the same predicate and is untouched.

### Git intelligence

- `git log 891f5529 -- apps/` shows no code change to these paths since `-521`'s trace at `b61ee2aa`, so `-521` Consequence 1's line numbers still hold at the baseline.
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

### Debug Log References

- (a) Task 0.1 — BigDev's VB1–VB5 answers, verbatim.
- (b) Task 0.0 — the drift diff and the re-read line numbers.
- (c) Mutant runs M1–M11.
- (d) Gates.

### Completion Notes List

- 2026-11-28 — Story created by `bmad-create-story` (ultimate context engine analysis completed; comprehensive developer guide created). The VB1–VB5 options are PROPOSED; the ACs follow the recommended ones.

### File List

## Change Log

| Date | Version | Change |
| --- | --- | --- |
| 2026-11-28 | 1.0 | Created (`bmad-create-story 6.27e`). Baseline `891f5529`. VB1–VB5 PROPOSED. Status ready-for-dev. |
