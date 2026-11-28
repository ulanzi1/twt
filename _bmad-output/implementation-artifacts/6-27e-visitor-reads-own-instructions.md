---
baseline_commit: 891f5529eba12380f7c199d993ef6d488e197b57
---

<!--
  v1.0 — created 2026-11-28 by `bmad-create-story 6.27e` (worktree `.claude/worktrees/6-27e-visitor-reads-own-instructions`,
  branch `story/6-27e-visitor-reads-own-instructions`, cut from origin/main `891f5529`). BigDev typed "6.37e"; 6.37e is `done`
  (landed 2026-10-22), and BigDev confirmed in session that 6.27e was meant.

  Glyph register (as in 6.27b): ⛔ only on a negation word · ⭐ key fact · ⚠ hazard. ⚠ Inside a QUOTATION from
  `.decision-log.md`, a Panel routing note / agenda, or code, a bare `⛔` stands for the word "not" (the log's own register) — e.g. "⛔ put, ⛔ ruled"
  reads "not put, not ruled". Quotations keep their bytes; do not re-gloss them.
  ⛔ No `file:NNN` pointer into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — cite decisions by id and
  rows by key. Source-code line numbers below are AT THE BASELINE `891f5529`; re-read before editing (Task 0.0).
  Letter prefix: VB1–VB5 = this story's build decisions (grepped unused across `implementation-artifacts/` on 2026-11-28).
  Cross-story letters are qualified by their owning story (6.27b D1 B, V1 A, X1 A, X3, X6, Y1–Y3, Y6, Y8, V6; `-310` CF2).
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
> ⭐ **No new endpoint, no new permission key and no new DB read.** The visit row already carries `scheduled_by_actor`, and
> the direction row already carries `directed_to_actor`. ⚠ **No migration UNLESS BigDev picks VB1 (C)** (a provenance flag on
> the visit row); under VB1 (A) or (B) there is no schema change.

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
  record, written at scheduling"*. Any rule that also releases a note written LATER (findings / completion / refusal), or a
  note on another visit row, reaches past that — see VB1.

- **The warning's words are ratified as put, word for word:** *"The person you are sending has not seen the neighbours' answers. Do not repeat them here."* ⚠ The apostrophe in *neighbours'* is **U+0027** (straight) in both the decision log and the routing note (checked byte-wise 2026-11-28). The admin module files use U+2019 elsewhere, for example *"The admin’s user id"*. **Do NOT "fix" the warning to U+2019.**
- **Supersedes `-310` CF2 in part, for those two instructions only.** *"The rest of CF2 is unchanged: the neighbours' answers themselves stay hidden from the visitor until their own record is complete, then only where the family and the neighbours differ, ⛔ never who said it."*
- **What it does NOT cover (quoted):** *"Every other staff note on the claim — approval, denial, escalation, R9 vote and return notes, the correction-closure notes, other visits' notes and captions, the death-certificate review note, nominee determination / correction notes — stays withheld (the author's D1 B / V1 A / X1 A). C names two instructions only."* Also *"Y2's (C) (a response refused to a directee who cannot read the direction) — ⛔ put, ⛔ ruled."*
- **Left to the build (quoted):** *"which screens show the briefing and the direction to the visitor; whether the warning shows every time or only when the person chosen has a visit pending ("each time" is the words as put); whether a REscheduler's note is "the briefing" (Story 6.27b Y8 records a reschedule's note author as "the scheduler"); whether the warning goes on the Super Admin's direction box in the same words … These are the build's. Changing the warning's words is the Panel's — they are ratified as put."* ⇒ VB2–VB5 below are **the author's (BigDev's)**; under the routing template's §0 gate none of them goes to the Panel. ⚠ **VB1 is the author's only on its (C) option WITH the status conjunct.** Option (A) also releases notes `-521` did not name — a findings note the scheduler writes LATER as an override holder on the visitor's still-scheduled row (no warning box), and notes on OTHER visit rows (superseded, a completed `certificate_check` row, inherited) — which is past "C names two instructions only", past "other visits' notes" in its "What it does NOT cover" list, and past the briefing as the Panel was told it ("written at scheduling"). (B) keeps only the findings half; (C) without the status conjunct keeps only the other-rows half. If BigDev picks an option that keeps either half, that half goes to the Panel as its own question (written from the routing template) BEFORE code, and the build stays closed on it until the Panel rules (Task 0.2).
- **A rescheduler's briefing is written without the warning.** There is no reschedule form in the admin app (Dev Notes), so a rescheduler writes through the API alone. `-521` leaves whether a rescheduler's note counts to the build, and every VB1 option counts it; record that the warning cannot reach that writer.
- **Notes written before this story ships were written without the warning.** Under C they become readable. The system is not in production (`-521` Consequence 2), so no real note is affected; the decision entry says so.
- **`2026-11-27-523` item 1** (author-commit) names the scope: the two read paths (`withheldUnlessAuthor` in `claims.ground-inspection.handlers.ts`; `directionWithheld` in `claims.correction-escalation.handlers.ts`), *"the ratified warning on both writing boxes"* (`GroundInspectionPage.tsx`, `EscalationPanel.tsx`), and the two tests that pin A (`ground-inspection.spec.ts`, `correction-closure.spec.ts`).

## 📜 Policy meaning (AI-10-1)

**This story introduces or changes NO predicate that gates a member's access to a benefit.** In the member's terms:
*nothing changes for any member or family — what they are told, what they are owed and what they can do are exactly as before;
only a staff member whose own ground visit on the claim is pending may now read the briefing for that visit and a Super Admin's
direction addressed to them about that claim.*

- ⚠ The approval rests on the visitor's record, and this story bears on how independent that record is. The Panel accepted that cost in `-521` item 1. This story changes no approval rule.
- **Niyamavali:** not checked by this story. The Niyamavali is a rulebook, not ratified ([[feedback_niyamavali_rulebook_not_spec]]). `-521`'s own Policy meaning says the same: *"Checked against the Niyamavali (a rulebook, ⛔ ratified): ⛔ checked by this entry."*

## ⚖️ Build decisions VB1–VB5 (PROPOSED — BigDev answers at Task 0.1)

The §0 gate applies: VB2–VB5 are the build's (`-521` "How and where it is built"), so each is an author-commit. VB1 is the
build's only on its (C) option (see "Left to the build" above). Each one lists its options with an honest cost. VB2–VB5 put
the recommended option first; **VB1 carries NO recommendation — BigDev picks at Task 0.1.** ⚠ The ACs below are written to
VB1 (A) and to the RECOMMENDED VB2–VB5 options, as a placeholder. If BigDev picks any other option, Task 0.3 amends the ACs,
Tasks and mutant table to match the answer BEFORE code.

**VB1 — Which visit note is "the briefing" (answers `-521`'s rescheduler question). ⛔ No recommendation.**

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

**VB2 — A visit addressed to the visitor that carries NO note (6.27b Y3).**
- **(A, recommended)** Y3 is kept. A row the hidden reader cannot read a note on (no note, a third person's note, or a legacy note) reads the same: `[null, 'own_visit']` (or `check_failed`). Only a readable briefing or their own note shows text. Cost: on a visit with no briefing, the visitor sees "Not shown while a ground visit on this claim is assigned to you." and may think an instruction exists. They can ask the scheduler. It adds no presence signal about the NEIGHBOURS' answers ([[feedback_withholding_must_be_uniform]]). ⚠ One staff-side signal remains under every option: a briefing the visitor once read that later reads withheld tells them someone other than the scheduler overwrote it. That is about staff, not the neighbours, and is accepted.
- (B) A note-less row addressed to the visitor reads `[null, null]` ("no note"). Cost: "no note" then differs from "a third person wrote over the note" at first sight too (not only after a read), so the visitor learns at once that someone other than the scheduler (an override holder) wrote on their visit. A wider staff-side signal, and it changes the 6.27b Y3 legs.

**VB3 — Which direction surfaces release the text to its directee (answers the epics entry's open item on the escalation detail — a case of `-521`'s "which screens").**
- **(A, recommended)** One rule: a direction's TEXT is readable by the person it is addressed to (`isSameActorId(d.directedToActor, reader)`) on every surface that shows it. That covers four surfaces:
  - the directee's inbox;
  - the creation echo;
  - the response echo;
  - the escalation DETAIL, where only the directions addressed to the viewer are released.

  Every other note on the detail stays withheld under 6.27b V6. That includes the request, the Pariwar Admin's decision, the review, the marks, other directions' text, and every direction's RESPONSE (V6 withholds even the reader's own words on the detail). The detail is Super-Admin-only (key `claim.review_escalated_closure`), so this case is a Super Admin who is both the directee (holding `district_admin` or `pariwar_admin` in the Pariwar, D18) and has their own visit pending.

  ⚠ **The detail releases to the DIRECTEE only — never to the creator.** On the inbox and both echoes a direction's text is readable to its creator too (today's rule); on the detail V6 withholds even the reader's own words, and that stays: a hidden Super Admin's OWN created direction stays withheld on the detail. So the detail must NOT reuse `directionWithheld`.

  Cost: a few lines on the detail. The detail's withholding is no longer "every note", but no other note changes. Per-item check: the hidden viewer's screen differs only by the text of a direction addressed to them, which C allows. So the release is not a presence channel. A keeps one asymmetry it does not create: a hidden creator reads their own direction in the creation echo and sees it withheld on the detail (V6, unchanged).
- (B) The detail keeps 6.27b V6 unchanged, and the directee reads the direction in their inbox. Cost: the same reader sees one note readable in the inbox and "Not shown" on the detail, which is two rules for one note. `-521` Consequence 1 (the author's trace, not ratified) lists the detail (`:196`) among the places where "the code still builds A".

**VB4 — When the warning shows and on which box (answers `-521`'s "each time" and "same words" questions).**
- **(A, recommended)** The warning is shown ALWAYS: static text tied to each box by `aria-describedby`, not a live region, and in the ratified words byte for byte on BOTH boxes. The boxes are the briefing box (`ScheduleForm`'s notes input) and the Super Admin's direction text box (`DirectionForm`).

  On the briefing box, the person being sent is hidden once the visit is scheduled UNLESS they have already completed a full (non-`certificate_check`) visit on the claim (`approver-own-visit.ts:59-63`) — a repeat visitor has seen the answers. On the direction box, the directee may have no pending visit at all. In both cases *"has not seen"* is then not strictly true. The words stay as ratified, because changing them is the Panel's. Cost: that slight inaccuracy, on both boxes.
- (B) The direction box shows the warning only when the named directee has a visit pending on the claim. Cost: a new read (or new endpoint) from the form, and the warning's absence then tells the Super Admin something about the directee's visit.

**VB5 — Where the visitor reads the briefing (answers `-521`'s "which screens" question).**
- **(A, recommended)** The ground-inspection page's assignment card (`AssignmentCard`) shows the visit note as the API returns it: the text when readable, `<WithheldNote>` when withheld, nothing when `notes` is null and not withheld. It is shown for every viewer of the card, because the server decides who reads what. The console (`SignalsPanel`) already renders `notes` and is unchanged.

  This matters because a Block Admin holds `claim.conduct_ground_inspection` but NOT `claim.verify` (the console key). `packages/domain/src/rbac/roles.ts` grants `CLAIM_VERIFY` inside the `district_admin` and `verifier` blocks, and not inside `block_admin`. So without this, a Block Admin inspector could never read their briefing. Today no admin page shows `notes` on the card (6.27b Y1).

  Cost: a new line on the card for every viewer. It is not a new disclosure, since the same response already carries the note to them.
- (B) No page change; the visitor reads the briefing on the console only. Cost: a Block Admin inspector (or any inspector without `claim.verify`) never sees it, so the ruling is unbuilt for them.

## Acceptance Criteria

1. **AC1 — Governance first.** Before any code, BigDev's VB1–VB5 answers go into ONE author-commit decision entry, committed ALONE on this branch.
   - Its id is the next free id after `-523`. Grep every ref and worktree right before inserting ([[feedback_governance_commits_precede_implementation]]).
   - Its §0 line says these are the build's under `-521` "How and where it is built" — and, unless VB1 (C) with the status conjunct is picked, that the half of VB1's edge the picked option keeps (the findings note; the other rows) is NOT the build's and is routed (below).
   - It supersedes no ratified text and overrides nothing itself. The override of the author's 6.27b Y2 A, and of X1 A's reach over these two instructions, is `-521`'s ("What this ratifies that was the author's"). D1 B, V1 A and the rest of X1 A stand.
   - It records that notes and directions written before 6.27e ships were written without the warning and become readable; no real note is affected (`-521` Consequence 2).
   - Its AI-10-1 line: no predicate gating a member's benefit.
   - **Unless VB1 (C) with the status conjunct is picked:** the half of the edge the picked option keeps ((A): both; (B): the findings note; (C) without the conjunct: the other rows) is written up as its own Panel question from the routing template, and code does not start until the Panel rules on it. Under (C) with the conjunct, no Panel question exists.
   - If BigDev's answer differs from the option the ACs are written to (VB1 (A); the recommended VB2–VB5), the ACs, Tasks and mutant table below are amended to the answer BEFORE code (Task 0.3).

2. **AC2 — The briefing reaches its visitor (written to VB1 (A) as a placeholder; VB2 A).** On BOTH API surfaces that decrypt a visit note — the ground-inspection detail (`GET …/ground-inspection?district=|block=`) and the verifier console's ground-inspection section, own AND inherited rows — the following holds for a hidden reader (own visit pending on the claim):
   - The briefing of a row they are the inspector of is returned readable (`notes` = text, `notesWithheld: null`). VB1 (as picked; (A) here as the placeholder) defines "the briefing".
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

   Specs that pin those surfaces pass UNCHANGED. The neighbours' section (`peerMesh`), the inspector's discrepancy read (6.27d) and the approval-warning filtering (6.27b AC7) are untouched. No refusal code is added or removed, and Y2's (C) — refusing a response — is NOT built.

5. **AC5 — The warning on both writing boxes (VB4 A).** The ratified sentence, byte for byte (U+0027 apostrophe), is shown:
   - (a) under the briefing input of `ScheduleForm` (`GroundInspectionPage.tsx`, label `gi.schedule.notes`);
   - (b) under the direction text box of `DirectionForm` (`EscalationPanel.tsx`, label `e.direct.text`).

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

   The text renders as plain text (React escaping, never `dangerouslySetInnerHTML`). The console's rendering (`SignalsPanel`) is unchanged.

7. **AC7 — The tests that pin A now pin C, and each new leg has teeth.**
   - `apps/api/tests/integration/claims/ground-inspection.spec.ts` (the 6.27b Y8 / X6 leg): `briefed` for the hidden inspector becomes `['Ask the neighbour on the left first.', null]`.
   - New legs cover:
     - (i) a SECOND hidden staff member (own visit pending on another row of the same claim) still sees the first row's briefing withheld;
     - (ii) a note on the inspector's row written by an override holder who is NOT the scheduler — a THIRD user granted `district_admin` + `pariwar_admin` (the shape at `ground-inspection.spec.ts:1064-1066`), writing through PATCH findings — stays withheld from the inspector. ⚠ Reusing the scheduler with an override grant makes the note released under VB1 (A) and the leg fails under correct code;
     - (iii) on the `briefed` row, `UPDATE … SET scheduled_by_actor = NULL` (author left = the scheduler), read by its inspector ⇒ `[null, 'own_visit']`. ⚠ A NULL author short-circuits first, so the author must stay non-null or the leg is vacuous;
     - (iv) a reschedule by a DIFFERENT actor from the original scheduler: the rescheduler's note is readable by the new row's inspector (proves the NEW row's `scheduled_by_actor` is the one used), and the superseded row's briefing is NOT readable by a different new inspector;
     - (v) on `check_failed` (`fault.ownVisit`): the visitor still reads their own briefing; their own findings note and caption stay readable (author branch); the note-less row, and a note on ANOTHER inspector's row (add one), read `check_failed`;
     - (v-b) only if VB1 (B) or (C) is picked: a `superseded` row's briefing read by its own inspector ⇒ withheld;
     - (ix) a caption the scheduler uploaded (as an override holder) on the inspector's row stays withheld from the inspector (captions keep `withheldUnlessAuthor` — Trap 2).
   - **The console twin** is `apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts`, the `visitNoteOf` block (~`:1488-1551`; fault seam `withHideFault(['hideCheck'])`, not `fault.ownVisit`). Its `scheduleFor` sets `scheduledByActor: randomUUID()` and no note, and the note is UPDATE'd in with a NULL author. So the leg adds `UPDATE … SET notes_author_actor_id = lower(scheduled_by_actor)` and reads as the inspector ⇒ `[VISIT_NOTE, null]`, plus the same read under `withHideFault(['hideCheck'])`. The existing NULL-author `[null, 'own_visit']` assertion stays true. `verifier-console-ground-inspection.spec.ts` has no notes legs; use its inheritance fixtures (~`:266-315`) for an inherited-row leg under VB1 (A) (released) or (B)/(C) (withheld).
   - `apps/api/tests/integration/claims/correction-closure.spec.ts` (the 6.27b X3 / X6 leg, `:508`):
     - the inbox text after `assign(da.userId)` becomes `readable('second direction')`;
     - the response echo becomes `{ text: readable('second direction'), response: readable('my answer') }`;
     - **the Y6 fault block (~`:607-618`) flips too:** `inboxTextOf(third)` becomes `readable('third direction')`, and the fault echo becomes `{ text: readable('third direction'), response: readable('answered on a fault') }`, because a failed hide read still releases a direction to its directee (Trap 3). ⛔ Do not "fix" `directionWithheld` to keep `check_failed` withheld — that splits the inbox from the detail;
     - **the "fourth direction" creator-variant leg (~`:619-623`) goes vacuous** (its reader `da` is now also the directee). Keep it, note in its comment that it no longer discriminates, and add (viii): a HIDDEN Super Admin (`assign(sa.userId)` first) creates a direction addressed to `da` ⇒ the creation echo's `text` is readable (the creator branch; the directee is someone else). The echo is built from the row just inserted, so a variant `created_by_actor` cannot be seeded before it — none is needed;
     - (vi) a hidden Super Admin who ALSO holds `district_admin` (a `role_grants` row — D18) and is the directee sees ONLY that direction's text readable on the detail: every other note, that direction's response, AND a direction the same Super Admin CREATED stay withheld. Locate directions by `direction_id` (`detailOf`, `:549-557`, reads `directions[0]` only, `:554`);
     - (vi-b) the same viewer under `fault.ownVisit`: that direction's text readable, every other note `check_failed`;
     - (vii) a hidden NON-directee reading the same detail sees it withheld (the existing `hiddenSa` leg, kept).
   - **A unit home for the helper:** add `apps/api/tests/unit/hidden-reader-notes.test.ts` (none exists; unit tests already import `src/modules/claims/*`, e.g. `verifier-console-death-fact-stitch.test.ts`). It is the exact home for M4 (variant-case `scheduledByActor`) and M5 (NULL `scheduledByActor`), with no DB seeding.
   - Admin tests:
     - `apps/admin/tests/ground-inspection-page.test.tsx`: the warning's exact text, that it sits outside the label (the input's accessible name is unchanged), and its `aria-describedby` link; the card's three note states.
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

   No contract SHAPE changes: the fields and unions stay, and `withheld` stays a legal value.

   **Records that still say "a build is owed" get a dated BUILT line at completion** (one records commit after the code, text kept, append-only; `-521` and `-522` are never edited): 6.27b's AC7 `-521` RULED line, its review item Y2 dated line and its "Outstanding" dated line; the routing note `trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md`'s RULED block (*"⛔ Built yet: the code still keeps option A"*); the sitting agenda's item 8 (`trustee-panel-sitting-2026-11-26-agenda.md`, *"a build is owed"*); the 27 November follow-up note's told line 1 (`trustee-panel-routing-note-2026-11-27-sitting-follow-ups.md`, *"Your item 8 answer (C) is not built yet."* — the note was SENT, so its line gets a dated status line only, never a body edit); the epics.md Story 6.27e entry; and the row comment. Each line reads *"BUILT by Story 6.27e (`<sha>`; decision `<id>`), <date>"*, written AFTER the code commit exists.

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
  - [ ] 0.1 BigDev answers VB1–VB5 (VB1 has no recommendation). Record the answers verbatim in Debug Log (a).
  - [ ] 0.2 Write ONE author-commit decision entry, committed ALONE: `governance(6.27e): <id> — …`.
    - Re-grep every ref AND every worktree's working tree for the next free id right before inserting (`git worktree list`). On 2026-11-28 `-524` was free everywhere, but Story 3.17's Task 0.4 (worktree `3-17-fee-optional-switch`) will also take an id.
    - **Unless VB1 (C) with the status conjunct was picked:** in the same governance step, write the kept half of VB1's edge as a Panel question from `trustee-panel-routing-note-TEMPLATE.md` (§0 first; the one fact = VB1's; options with an honest cost each, including "build (C) instead"). The decision entry records it as ROUTED. ⛔ No code until the Panel rules; when it does, amend this story to the ruling first.
    - If the classifier refuses the `.decision-log.md` write, ask BigDev once ([[project_decision_log_writes_user_inserted]]).
    - Write the SHA after the commit, never before ([[feedback_story_validate_footguns]] #44(c)).
  - [ ] 0.3 Records commit: the sprint-status row comment for the decision and its ledger line — the next free `2026-11-28<letter>` across every ref AND every worktree's working tree (on 2026-11-28: `28a`, `28c` are 3.17's, `28b` is this story's creation, `28d` this validate's ⇒ `28e` or later; re-check live — [[project_sprint_status_ledger]]). If any answer differs from the option the ACs are written to (VB1 (A); the recommended VB2–VB5), amend the ACs, Tasks and mutant table of this file to it now, before code. Under VB1 (C), add a migration Task (one non-PII boolean, all five notes writers) and its legs.
- [ ] **Task 1 — The briefing rule, once (AC2; VB1, VB2)**
  - [ ] 1.1 In `apps/api/src/modules/claims/hidden-reader-notes.ts`, add ONE exported helper, for example `visitNoteWithheld(reason, row, readerActorId)`, where `row` is `{ inspectorActorId, scheduledByActor, notesAuthorActorId }`.
    - It returns `null` when `reason === null`.
    - It returns `null` when the reader is the recorded author (today's `withheldUnlessAuthor`).
    - It returns `null` when the reader is the row's inspector AND the author is the row's scheduler (both non-null, `isSameActorId`) — under VB1 (A). Under (B) add `row.status === 'scheduled'` (pass `status` in `row`); under (C) replace the author conjunct with the provenance flag.
    - Otherwise it returns `reason` — for BOTH `own_visit` and `check_failed`.
    - ⚠ `isSameActorId(a: string, b: string)` calls `.replace` — a NULL reaching it throws (a 500, not a release). Keep the null guards BEFORE the call.
    - ⚠ `scheduled_by_actor` is stored RAW (`ctx.actorId`, not normalised), while `notes_author_actor_id` and `inspector_actor_id` are normalised. Compare only through `claim.isSameActorId`, never `===`.
  - [ ] 1.2 Use it at the ground-inspection detail (`claims.ground-inspection.handlers.ts`, the `notesWithheld` computation at the baseline's `:1589`, which feeds `notes` / `notesWithheld` at `:1637-1638`). Captions keep `withheldUnlessAuthor`.
  - [ ] 1.3 Use it at the console (`claims.verifier-console.handlers.ts` `assembleGroundInspection` → `toItem` (`:1206-1261`; the notes at the baseline's `:1234-1238`), for own and inherited rows). Captions are unchanged, and no new read is added (own and inherited rows both come from `getClaimGroundInspection`'s `select()`, `:1175` / `:1191`).
  - [ ] 1.4 Add `apps/api/tests/unit/hidden-reader-notes.test.ts` (no unit home exists today): every branch of the helper, including a variant-case `scheduledByActor` (M4) and a NULL one (M5).
- [ ] **Task 2 — The direction rule (AC3; VB3)**
  - [ ] 2.1 `directionWithheld` (`claims.correction-escalation.handlers.ts`, the baseline's `:446-457`): `text` is `null` when the reader is the creator OR the directee (`isSameActorId(d.directedToActor, reader)`). `response` is unchanged.
    - Reuse: two nested `withheldUnlessAuthor` calls (creator, then `directedToActor`) express it with no new helper.
  - [ ] 2.2 Escalation detail (`getEscalation`, `:148-231`; the call at the baseline's `:196`): replace `{ text: withheld, response: withheld }` with a per-direction text rule: `text: withheld !== null && claim.isSameActorId(d.directedToActor, ctx.actorId) ? null : withheld`. ⛔ Do not reuse `directionWithheld` here — its creator branch would release a hidden creator's own text, breaking V6. `response` stays `withheld` (V6 as today). Every other note on the detail is unchanged (`orWithheld`).
  - [ ] 2.3 The inbox (`:375-401`; `directionDto` at `:392`) and both echoes (`:300-307`, `:436-441`) inherit 2.1 without further change; confirm by reading.
- [ ] **Task 3 — The warning on both boxes (AC5; VB4)**
  - [ ] 3.1 Add `'gi.schedule.notesWarning'` to `apps/admin/src/modules/ground-inspection/i18n-en.ts` (flat-keyed; write the value double-quoted, as the file already does for straight apostrophes, e.g. `"Date of death (the family's word)"`), holding the ratified sentence byte for byte. Render it as a `<p id=…>` under the notes input in `ScheduleForm`, OUTSIDE its `<label>`, and set the input's `aria-describedby` to it.
  - [ ] 3.2 Add `escalation.direct.textWarning` to `apps/admin/src/modules/correction-closure/i18n-en.ts` (nested: `correctionClosureEn.escalation.direct`), holding the same bytes (this file uses U+2019 elsewhere — do not copy that). Give `RequiredText` an OPTIONAL `warning?: string` prop: when present, it renders the `<p id>` (a second `useId()`) OUTSIDE the `<label>` and joins its id with the missing-alert id in `aria-describedby`; with neither, `aria-describedby` is `undefined`. Only `DirectionForm` passes it.
  - [ ] 3.3 After writing, scan the added lines with `python3 -I` for the U+0027 byte and for any raw `\u` escape ([[project_unicode_escapes_written_raw]]).
- [ ] **Task 4 — The card shows the visit note (AC6; VB5)**
  - [ ] 4.1 In `AssignmentCard` (`GroundInspectionPage.tsx`), add a notes line using `t('gi.card.notes')`, with its three states, rendered via `<WithheldNote>`. Add the `gi.card.notes: 'Notes'` key. The client schema already requires `notes` / `notesWithheld`, so no `client.ts` change is expected; confirm.
- [ ] **Task 5 — Tests (AC7)**
  - [ ] 5.1 Change the API legs that pin A (listed in AC7, including the Y6 fault block) and add every leg AC7 lists — (i)–(ix), (v-b) when VB1 (B)/(C), (vi-b), the console twin (both reads) and the inherited-row leg. The unit legs are Task 1.4. In each test comment, keep the leg's history (6.27b Y2 A → `-521` C).
  - [ ] 5.2 Add the admin legs (AC7).
  - [ ] 5.3 Before claiming any other spec "passes unchanged", run `git grep -n -E "directionWithheld|withheldUnlessAuthor|notesWithheld|'own_visit'|'check_failed'|visitNoteOf|inboxTextOf" -- apps/api/tests apps/admin/tests packages/*/tests` and read each hit that could reach a briefing or direction (#31(a), #69(c)). The admin inbox test that renders a WITHHELD direction text (`correction-closure.test.tsx`, "the inbox: a WITHHELD direction text says so …") stays: it renders a contract-legal state. Note in its comment that, after 6.27e, the server never sends it to the directee.
  - [ ] 5.4 Run each mutant from the Testing table, record RED and restore, one row per leg.
- [ ] **Task 6 — Words follow the system (AC8)**
  - [ ] 6.1 Update every comment and doc-block that AC8 lists; then `git grep -n -E "Y2 A|until the Panel rules|briefing stays withheld|scheduler's would stay"` returns only history-labelled lines.
  - [ ] 6.2 After the code commit exists, ONE records commit adds the dated BUILT lines AC8 lists (append-only; the SHA is written after the commit, never before).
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
- **`claims.ground-inspection.handlers.ts`**, `read` handler (the baseline's `:1537-1649`, doc at `:1516-1536`; the 6.27b comment block at `:1573-1579`)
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
  - `getEscalation` (`:148-231`): `readEscalatedClosureDetail` (`:151`), then ONE hide read (`:162-165`) before any decrypt, then `orWithheld` for every note, with `directions` at `:196` → `directionDto(..., { text: withheld, response: withheld })`.
  - `recordDirection` echo (`:300-307`), `getDirectionInbox` (`:375-401`; only UNANSWERED directions where `directed_to_actor` = the caller — `listOpenDirectionsFor`, `correction-closure-read.ts` ~`:339-340`) and `respondToDirection` echo (`:436-441`) all use `directionWithheld` (`:446-457`). `directionDto` has exactly four callers (`:196`, `:307`, `:392`, `:441`); no other surface reads `text_ciphertext`.
  - ⭐ After Task 2.1 the inbox's `text` is never withheld for its own reader, because every inbox row is addressed to them.
- **`GroundInspectionPage.tsx`**
  - `ScheduleForm` (`:274`; the notes input at `:377-379`, a single-line `<input>` labelled `gi.schedule.notes` = *"Notes (encrypted)"*).
  - `AssignmentCard` (`:416`) shows status, inspector, stage, site, district, block, photo count, photos and the record panels, but no notes (6.27b Y1).
  - There is NO reschedule form in the admin app (`git grep -i reschedule -- apps/admin/src` finds only an error string). A rescheduler writes through the API alone, so the only briefing BOX is `ScheduleForm`'s. Record that.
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
4. **Actor ids** compare only through `isSameActorId` (V2's normaliser). `scheduled_by_actor` is raw and nullable; `directed_to_actor` is lower-cased at write.
5. **The warning's bytes** — U+0027, ratified as put. A typographic "fix" is a change to ratified words (the Panel's).
6. **`RequiredText` is shared.** The warning is opt-in, and the review and decision boxes must not show it (an admin test leg pins that).
7. **No refusal is added.** Y2's (C) was neither put nor ruled.
8. **Glyph register in any new comment** — `⛔` only before a negation word (#24(f), #67(a)).

### Testing — mutants (one row per leg; record each RED in Debug Log (c))

| Mutant | Breaks | Leg that must go RED |
| --- | --- | --- |
| M1 helper drops the scheduler-author conjunct | any note on the visitor's own row readable | (ii) override holder's note |
| M2 helper drops the inspector conjunct | the scheduler's note readable to any hidden reader | (i) second hidden staff member; (iv) second half |
| M3 helper reverted to `withheldUnlessAuthor` | the briefing withheld again | the changed `briefed` leg; (iv) first half |
| M4 `===` in place of `isSameActorId` on `scheduledByActor` | a variant-stored scheduler id breaks the match | the unit leg with a variant-case `scheduledByActor` (⚠ equivalent in every real flow — `ctx.actorId` is the lower-case `users.id`; detectable only with seeded / legacy data) |
| M5 `scheduledByActor === null \|\| isSameActorId(author, scheduledByActor)` (a NULL treated as a match — ⛔ not "drop the guard", which only crashes) | the legacy edge | (iii) and its unit leg |
| M6 the console left on `withheldUnlessAuthor` | the console's briefing withheld | the console twin leg |
| M7 `directionWithheld` drops the directee clause | the inbox text withheld again | the changed inbox leg |
| M8 the detail releases every direction's text to a hidden viewer | widening | (vii) hidden non-directee |
| M9 the detail also releases the directee's `response` | V6 broken | (vi) the response withheld |
| M10 a warning byte changed (U+0027 → U+2019) | ratified words | both admin warning legs (assert the literal) |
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
| M21 `toItem` applies the helper only when the row is not inherited | the inherited-row rule split from own rows | the inherited-row console leg (as VB1 is picked: released under (A), withheld under (B)/(C)) |
| M22 (VB1 (B)/(C) only) the status conjunct dropped | a superseded row's briefing released | (v-b) |

- Run a single spec with `pnpm --filter <pkg> exec vitest run <path>` (not `test -- <name>`, which runs everything — #55(d)), and record "Test Files 1 passed (1)".
- Live-DB specs: own FRESH container, DB `twt_dev` ([[project_known_livedb_test_failures]]).
- Admin mock `t` / copy: assert the literal ratified string, not the key (#71(d)).

### Project structure notes

- The API changes stay in `apps/api/src/modules/claims/`; the admin changes stay module-local (`ground-inspection/`, `correction-closure/`).
- No `packages/contracts` SHAPE change (doc comments only). `packages/domain`: no change under VB1 (A)/(B); under VB1 (C), a new migration in `packages/domain/migrations/`, the `claim_ground_inspections.ts` schema column, and all five writers in `ground-inspection-persist.ts`.
- New files: `apps/api/tests/unit/hidden-reader-notes.test.ts` (required, Task 1.4); under VB1 (C), the migration.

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

### Debug Log References

- (a) Task 0.1 — BigDev's VB1–VB5 answers, verbatim.
- (b) Task 0.0 — the drift diff and the re-read line numbers.
- (c) Mutant runs M1–M22 (M4 unit-only; skip a row only if its VB option was not picked).
- (d) Gates.

### Completion Notes List

- 2026-11-28 — Story created by `bmad-create-story` (ultimate context engine analysis completed; comprehensive developer guide created). The VB1–VB5 options are PROPOSED; the ACs follow the recommended ones.
- 2026-11-28 (v1.1, validate) — VB1 now carries NO recommendation (BigDev); the ACs are written to VB1 (A) as a placeholder and to the recommended VB2–VB5. Task 0.3 re-writes them to the answer before code.

### File List

## Change Log

| Date | Version | Change |
| --- | --- | --- |
| 2026-11-28 | 1.0 | Created (`bmad-create-story 6.27e`). Baseline `891f5529`. VB1–VB5 PROPOSED. Status ready-for-dev. |
| 2026-11-28 | 1.1 | Validated (`bmad-create-story validate 6.27e`; BigDev again typed "6.37e"): three fresh-context read-only verifiers (code claims; rulings / records; edge cases / test teeth) ⇒ 2 H / 10 M / ~20 L, all applied (BigDev: "Apply all"). HIGH: VB1 (A)'s "author == scheduler" also releases a findings / completion / refusal note the scheduler writes LATER as an override holder (no column records when a note was written), which is outside `-521` C and the briefing as told (E3 "written at scheduling") — found by two verifiers independently; BigDev: present all options, no recommendation ⇒ VB1 rewritten (A / B / C, each costed; A and B route that edge to the Panel before code; C a provenance flag, a migration); AC7 missed the Y6 fault-path flips. MEDIUM: B's cost carried by C quoted; AC1's override attribution (`-521`'s, incl. X1 A's reach); creator-branch leg vacuous ⇒ (viii) + M12; AC3 per-surface (detail = directee only) + M13; console twin re-pointed to `approval-warnings-every-approver.spec.ts`; mutant table extended (M12–M20; M4 labelled equivalent-in-real-flows; M5 re-shaped from a crash mutant); ledger letter / decision-id competition with 3.17; BUILT records at completion (AC8, Task 6.2); pre-warning notes stated; quotation glyph register. Then ONE fresh-context re-validate of this patch diff ⇒ 0 H / 5 M / 9 L, all applied: VB1's edge split into halves (findings note — on a still-scheduled row; other rows — superseded / `certificate_check` / inherited, which `-521` names as "other visits' notes") and each option's kept half routed; (C) needs the status conjunct to need no Panel question; (viii) re-shaped (a variant creator cannot be seeded before the echo); Task 5.1, project-structure notes, Debug Log (c) and a Completion Note brought into line; M21 / M22 added; "no column" (not "nothing") records an override — the audit context does. No code; no decision entry. Row stays `ready-for-dev`. |
