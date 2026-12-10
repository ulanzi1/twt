---
baseline_commit: 5af5d54d
---

<!--
PINNED: `5af5d54d` = `origin/main` (2026-12-09, after `git fetch origin`) = Story 13.3d LANDED (PR #385, code `812c0987`) plus its Task 9
landing records (roster Row 64 (e) MET, (g) OPEN for this row; Row 26; deferred-work 13.3d-KD1..KD4, KD6, CR-D1..D3; ledger `2026-12-09y`).
v1.0 was written at `812c0987`; the worktree was fast-forwarded to `5af5d54d` at validation (records only between the two — no code moved).
The story lives on branch `story/13-3e-field-worker-number-change-after-allowed-appeal` in its OWN worktree
(`.claude/worktrees/13-3e-field-worker-number-change-after-allowed-appeal`), cut with `--no-track` from `origin/main`. Never `cd` to the main
checkout ([[feedback_worktree_session_never_cd_to_main_checkout]]); a peer session (twt-e4) works on this machine.

SOURCE. This row is built from the Trustee-ratified ruling `2026-12-09-571` Q2 (DR + KB) and BigDev's three recorded readings of it, the
`epics.md` Story 13.3e stub, and what Stories 13.1f (undo / appeal) and 13.3d (one number, one role) ACTUALLY built. Where this file differs
from the stub it says so by name (C1–C6).

PROVENANCE. v1.0: three read-only research passes at `812c0987` (governance + records; server + DB; admin + mobile), load-bearing claims re-read
by hand. v1.1 (`bmad-create-story validate 13.3e`): three FRESH read-only verifiers (server + DB + governance; admin + mobile + copy + contracts +
gates; adversarial + the footgun file) — 8 HIGH, ~20 MEDIUM / LOW; every HIGH re-read BY HAND (the `assertNotGlobalPanel` global-grant refusal; the
refresh `reuse` path and the member `DELETE` precedent; `-465` Q1 B's "what changes"; the attribution door's "⛔ `acceptsNewAttributions` here";
`FieldWorkerEndingAppealSupersededPayloadSchema`; the refresh `not_active` revoke; `field_worker_refresh_tokens.field_worker_id`). BigDev's answers
(one dialog, 2026-12-09, verbatim): key holders *"PA only (Recommended)"*; PQ1's reading *"Your answer, B (Recommended)"*; credit *"Add PQ4
(Recommended)"*; the other fixes *"All (Recommended)"* (and a fresh review of the patch). Treat every `apps/` / `packages/` line number as a
perishable hint: re-locate by FUNCTION at Task 0.1.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS.

ADDRESSING RULE: never cite a line number into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first.
Cite the decision id + item, the item heading, or the row key.

LETTERS: F = facts re-verified for this row · C = corrections to the stub · QE = this row's build decisions · I = invariants · AC =
acceptance criteria · TR = traps · KD = carried to other owners · PQ = a Panel question · T = a told line. Sibling labels keep their story
("13.3d QD5", "13.1f AC6", "13.3d-KD2").

NUMBERS — read 2026-12-09 across every local and `origin` ref (after `git fetch origin`). Each is a FLOOR; a number belongs to the first COMMIT on any branch.
- Decisions: the newest on every ref is `2026-12-09-571` ⇒ this row's author-commit (Task 0.3) is **>= `2026-12-09-572`** — re-grep every ref and worktree first. **v1.3:** `-572` (`9a08af84`) and `-573`
  (`c5339d34`) are this row's ⇒ any later decision is **>= `2026-12-09-574`**.
- Migrations: newest is `0234_field-worker-visit-plans` (journal idx 234; no branch holds 0235+) ⇒ this row takes **`0235`** (I10).
- Permission catalog: `PERMISSION_CATALOG_VERSION = 68`, 102 keys ⇒ this row bumps to **69 / 103** (ONE new key, `-571` item 2).
- Roster: highest row is 64 ⇒ this row mints NO row and NO leg; its landing MEETS Row 64 leg (g).
- Capability bar: `governance_boundary.yaml` `count: 8` ⇒ unchanged (no flag; a permission key is NOT a capability-bar entry).
- Ledger: `2026-12-09y` is 13.3d's landing (on `origin/main`) ⇒ this row's creation / validation line is **`2026-12-09z`** — the LAST single letter
  of the day: any later 2026-12-09 line takes `2026-12-09aa` (the `2026-11-21ac` precedent) … or the next day's `a` ([[project_sprint_status_ledger]]). Re-read the top line on
  EVERY ref immediately before each commit.
-->

# Story 13.3e: A Pariwar Admin Brings Back a Field Worker Whose Appeal Was Allowed, on a New Number

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

The Panel ruled (`2026-12-09-571` Q2, DR + KB): *"The appeal is recorded as allowed, worker need a new number to be brought back. Pariwar Admin
will be able to edit the number in case of appeal and number is being allocated to member."* Today (13.3d's interim, AC6) an appeal hearer who
presses **Allow** on a worker whose mobile number now belongs to a member gets 409 `field_worker.number_belongs_to_member` and the appeal stays
OPEN. This row builds the ruling in TWO acts. **(1) The hearer's Allow is RECORDED**: the appeal moves `open → allowed`, the worker STAYS
`terminated`, and nothing about the worker changes. **(2) A Pariwar Admin — or a super admin (`-573` Q3 B) — gives the worker a NEW number on the SAME
record**: a new route takes the new number, runs every check a registration runs on a number (the ratified member line; a live worker of this
Pariwar; under the number-role lock), and in ONE transaction writes the new number, restores the worker exactly as an allowed appeal always did
(same record, same code, same history — the undo core), moves their sign-in to the new number and deletes every saved sign-in of theirs. It needs
ONE migration (the identity guard and the sign-in index today forbid a number from ever changing), ONE new permission key (Pariwar Admin, and a
super admin by derivation — `-573` Q3 B), and a Panel note with the four questions the ruling left open — SENT and RULED (`-573`).

## ⭐⭐ Open governance (read first)

⭐⭐ **SENT and RULED 2026-12-09 — `2026-12-09-573`** (Trustee-ratified, DR + KB): *"by DR and KB / Q1 A, Q2 A, Q3 B, Q A"* ("Q A" = Q4 A, BigDev).

| Item | What | State | What THIS row does |
|---|---|---|---|
| `-571` Q2 | allowed appeal on a member's number; the PA's number edit | **RULED** (B, widened) | builds it (AC1–AC10) |
| BigDev's readings of Q2 (`-571`) | "Same record, back on save"; "PA only" = the key's confirm under `-059` B(3); "New row, gates go-live" | **BigDev's, ⛔ the Panel's words** | built as read — EXCEPT "PA only", superseded by the Panel's own Q3 B (`-573`) |
| **PQ1** | an UNDO (mistake) when the number now belongs to a member | ✅ **RULED `-573` Q1 A** (⛔ our suggestion, which was B): the undo stays refused; the worker appeals | nothing to build — 13.3d AC5 stands; I12 |
| **PQ2** | is the worker sent anything on the new number? | ✅ **RULED Q2 A**: nothing sent; the officer tells the worker | as built |
| **PQ3** | may a super admin also give a new number? | ✅ **RULED Q3 B** (⛔ our suggestion, which was A): a super admin too | **v1.3:** the key is held by `super_admin` by derivation; ⛔ global-grant refusal (C6, AC4, AC9) |
| **PQ4** | credit while an allowed appeal waits for a number | ✅ **RULED Q4 A**: credited from the day the appeal is allowed | nothing built here — the credit row builds it (KD2) |
| T1 | the worker's number for the worker app becomes the new one at the save; the old number no longer opens it; every saved sign-in is deleted | told — no objection | — |

**Go-live:** roster Row 64 leg (g) is MET when this row lands on `main` (dated line at Task 8). PQ1–PQ4 do NOT block go-live: each build default
restores, sends, widens and credits nothing the ruling did not give.

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| New key | `field_worker.give_new_number` — granted to `pariwar_admin`; held by `super_admin` by derivation, like every key (`-573` Q3 B — ⛔ a global-grant refusal); catalog 68 → **69** (102 → 103 keys); `-059` B(3) satisfied for both holders by `-573` Q3 B |
| New route | `POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/new-number` — body `{ mobile, expected_ending_version }`, `Idempotency-Key` required, namespace `field_worker.give_new_number:${p}:${a}:${fieldWorkerId}`; 200 `FieldWorkerLifecycleResult` (no name, no number, no code) |
| Handler | `apps/api/src/modules/field-worker/new-number-handlers.ts` (new) — `FIELD_WORKER_GIVE_NEW_NUMBER_KEY` |
| Domain commands | `allowFieldWorkerEndingAppealAwaitingNumber(client, input)` (act 1) and `restoreFieldWorkerOnNewNumber(client, input)` (act 2), both in `packages/domain/src/field-worker/commands.ts`, beside `allowFieldWorkerEndingAppeal` |
| Boolean member check | `storedNumberHeldByMember(deps, scopeTx, pariwarId, { fieldWorkerId, district })` in `apps/api/src/modules/field-worker/member-number-check.ts`; 13.3d's `assertStoredNumberNotAMembers` (the undo's) calls it |
| Restore event | `field_worker.ending_undone` with a THIRD cause **`appeal_allowed_new_number`** (QE2 A) — `authorization.permission_key = 'field_worker.give_new_number'`, `appeal_id` = the allowed appeal, `trigger` `field_worker.undo_ending:appeal_allowed_new_number` (the existing `field_worker.undo_ending:${cause}` shape); ⛔ any number or hash in the payload |
| Appeal event | `field_worker_ending_appeal.allowed` (`FieldWorkerEndingAppealAllowedPayloadSchema` ONLY) with `undone_event_id: uuid \| null` and OPTIONAL `restore: 'restored' \| 'awaits_new_number'` (QE1 A); absent = `restored` (every stored event). `FieldWorkerEndingAppealSupersededPayloadSchema` is NOT touched |
| Read flag | `awaits_new_number: boolean` on the shared appeal DTO `FieldWorkerEndingAppeal` — derived in SQL, never stored: `appeal.state = 'allowed'` AND `field_workers.current_state = 'terminated'` AND `field_workers.state_event_version = appeal.ending_event_version` (ONE exported predicate; I5) |
| Login index | `replaceLoginIndex(client, i)` in `packages/domain/src/field-worker/login-index.ts` (beside `insertLoginIndex`) |
| Sessions | `deleteAllWorkerRefreshTokens(client, fieldWorkerId)` in `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts` — `DELETE FROM field_worker_refresh_tokens WHERE field_worker_id = $1` (the member precedent `revokeAllMemberSessions`, which DELETEs) |
| Migration | `0235_field-worker-new-number-after-appeal.sql`: REPLACE `field_workers_reject_unguarded_state_write()` (0207's body + rule (b′)); `GRANT UPDATE (blind_index)` + an UPDATE policy on `field_worker_login_index` |
| Writer variable | `app.field_worker_number_writer` — set ONLY by the projector's undo arm for cause `appeal_allowed_new_number`, nested inside the undo writer |
| New error | 409 `field_worker.new_number_not_awaited` (a terminated worker with no allowed appeal on their CURRENT ending waiting for a number) |
| Audit | `field_worker.give_new_number` (the act's intent line); a member refusal writes ONE `field_worker.member_number_refused` line (13.3d QD4's shape; locator `field_worker/<id>`) |
| Admin | `NewNumberForm.tsx` (new), mounted by `WorkerAppeals.tsx` (Find a worker) on an `allowed` row with `awaits_new_number`; `newNumberGuidance(err)` in `derive.ts`; copy in `i18n-en.ts` (English only, `-571` Q4 A) |
| Mobile | ⛔ no change (F14) |

## Story

As **the Trust**,
I want **an appeal that is right to be recorded as allowed even when the worker's mobile number now belongs to a member, and the Pariwar Admin able
to bring that worker back by giving them a new number on the same record**,
so that **a wrongly ended field worker is not lost — exactly as the Panel ruled — and one number still means one role**.

## 📜 Policy meaning (AI-10-1)

**This story CHANGES a predicate: who may come back to work after an allowed appeal.** In the worker's words (the sentence of `-571`, Trustee-ratified):
**"If your appeal against the end of your work is allowed but your mobile number now belongs to a member, the Trust records that your appeal was
allowed, and your Pariwar Admin can bring you back as a field worker by entering a different mobile number for you."** Until the Pariwar Admin
saves the new number the worker stays ended: they cannot sign in to the worker app. Teachers may still join with their code meanwhile (the
attribution door answers every code alike — `member-attribution/handlers.ts`, "⛔ `acceptsNewAttributions` here"); **whether and from when the
worker is credited for them is NOT decided here** — `-465` Q1 B says *"Held, and credited if the ending is undone — by mistake or on appeal"* (*"The
worker loses nothing for an officer's mistake"*), and an appeal allowed but not undone is a new outcome that ruling did not see ⇒ **PQ4** (the
Panel's; non-blocking — nothing credits anyone until the credit row builds the hold). **RULED (`-573` Q4 A): credited from the day the appeal is
allowed, whether or not the worker comes back** — in the worker's words: *"If your appeal against the end of your work is allowed, the teachers who
joined with your code while you were ended are credited to you from the day the appeal is allowed, even if you are not brought back."* Built by the
credit row, not here (KD2).

**Checked against the Niyamavali:** 2026-12-09, `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path
`/Users/dev/Developer/projects/TWT/docs/legal/` — absent from worktrees by design), `grep -ciE`: mobile / phone / मोबाइल / फ़ोन / फोन — **0 and 0**;
field worker / फील्ड / कार्यकर्ता / recruit — **0 and 0**; appeal / अपील — 29 and 28, every hit a MEMBER's appeal or grievance (R10, §8.8), none a
worker's. **Result: SILENT** on field workers, their appeals and mobile numbers. The Niyamavali is a rulebook, not a spec, and never a blocker
([[feedback_niyamavali_rulebook_not_spec]]).

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-09-573`** (Trustee-ratified, DR + KB — this row's note) — **Q1 A** the undo on a member's number stays refused, the worker appeals (⛔ our
  suggestion B); **Q2 A** nothing is sent on the new number, the officer tells the worker; **Q3 B** *"A super admin too, as for the four undo and appeal
  permissions"* (⛔ our suggestion A) — widens `-571` item 2's "Pariwar Admin", supersedes `-572` item 10 by name; **Q4 A** *"Credited from the day the
  appeal is allowed"* — extends `-465` Q1 B (the credit row builds it).
- **`2026-12-09-572`** (author-commit, BigDev) — QE1–QE9 (all A), C1–C6, the supersessions by name; item 10 superseded by `-573` Q3 B.
- **`2026-12-09-571`** (Trustee-ratified, DR + KB) — **item 2 (Q2)**, as ruled: *"an appeal on a worker whose number now belongs to a member is
  RECORDED AS ALLOWED; the worker needs a NEW number to be brought back; **the Pariwar Admin may edit the worker's number** — only when the appeal is
  allowed and the number belongs to a member."* **BigDev's reading (⛔ the Panel's words):** *"the worker comes back on the SAME record (same code, same
  history) — the appeal is recorded allowed and the worker stays ended; the Pariwar Admin then enters a new number on that record, and saving it brings
  the worker back (the state the undo core restores). The new number passes every check a registration's does — it is refused if it belongs to a member
  (the ratified officer line of `-559` (ii)) or to a live worker of the same Pariwar — and the number-role lock (`-570` item 1) applies to it as a fifth
  write path."* **The permission:** *"ONE new key, held by `pariwar_admin` ONLY, confirmed under `-059` B(3) by this ruling — the catalog bumps when the
  row builds it. The Pariwar Admin edits whoever heard the appeal (as ruled, literally)."* **Supersedes** `-559` (iv)'s *"they come back only by a new
  registration on a different number"* for an ALLOWED APPEAL only; (iv)'s first half (an ending on a member's number cannot be UNDONE) **stands**.
  **Not covered:** the UNDO case — BigDev's answer *"well if Pariwar Admin has made the mistake then it can be Undone by Super Admin."*, then *"Panel
  question, my answer (Recommended)"* (→ PQ1, recommending B); whether the worker is told of the new number or sent their code on it (→ PQ2); *"what
  happens to the old number's sign-in entry (the author's, row `13-3e`)"* (→ QE3).
- **`2026-12-07-559`** (Trustee-ratified) — (ii) the officer line, **ratified character for character**: EN *"This mobile number belongs to a member.
  Please register the field worker with a different mobile number."* (HI *"यह मोबाइल नंबर एक सदस्य का है। कृपया फील्ड वर्कर को किसी दूसरे मोबाइल नंबर से रजिस्टर
  करें।"* — kept, NOT shown: `-571` Q4 A). It is shown on the new-number form AS RULED (`-571` item 2 names it), though it says "register". (iv) first
  half stands (an undo on a member's number is refused).
- **`2026-12-09-570` item 1** — the number-role lock comes BEFORE the read of the other side and BEFORE every row lock and every write of its path;
  what runs before it may only read; ONE lock per path.
- **`2026-11-17-465`** (Trustee-ratified, 13.1f's note) — Q1 B (quoted above); Q2 A *"No time limit; one appeal per ending (a withdrawn appeal does
  not count)"*; Q3 A the officer who recorded the appeal tells the worker its outcome, reminded on screen *"Tell the worker."* (option C, a text, NOT
  taken); Q5 A the four keys, *"a super admin holds all four by derivation and never acts as the Panel"*; Q6 B a Panel-refused ending cannot be undone
  as a mistake; **Q7 A** *"The decision is refused until the new registration is ended"* — options B (*"recorded as allowed at once, restore later"*)
  and C NOT taken **for that case** (the number live again in the Pariwar). ⚠ This row builds a B-shape for the MEMBER case only; Q7 A is untouched (I6).
- **`2026-11-07-454` Q1 A** — *"The Pariwar Admin may undo any ending made by mistake, restoring the worker as they were, with the same code … the
  Pariwar Admin hears it — or, if a Pariwar Admin ended them, the Trustee Panel."*
- **`-464`** (author-commit, 13.1f) — AD2 one `field_worker.ending_undone` event, `cause` = `mistake` | `appeal_allowed`; **AD9** *"Allowed undoes the
  ending in the SAME transaction"* — author text, standing by the Panel's silence (`-465` "Not asked here … they stand as -464 records them"), NOT
  ratified. ⇒ superseded BY NAME at Task 0.3 for an allowed appeal on a member's number (C2).
- **`-557`** (author-commit) — item 1 *"Every registered worker, in every state, has exactly one row"* in `field_worker_login_index` (kept); item 2
  *"Reactivation, undo of an ending and an allowed appeal need ⛔ change"* to the login (and 0232's header *"⛔ UPDATE, ⛔ DELETE: the number and the
  Pariwar of a worker never change"*) ⇒ superseded BY NAME at Task 0.3 for this act (QE3: the row is REPLACED).
- **`2026-12-09-568`** (author-commit) — a story's own TalkBack device pass is NON-BLOCKING. (No mobile change here — nothing to pass.)

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | allowed recorded; worker stays ended; PA edits the number; back on save; the checks; the lock | the PANEL — **ratified `-571` Q2** + BigDev's readings | built as ruled and read |
| 2 | An UNDO (mistake) on a member's number | ⭐ the PANEL's — **PQ1** | changes WHO undoes (`-454` Q1 A); `-559` (iv) first half is ratified |
| 3 | Is the worker sent their code (a text) on the new number, or told by the officer only? | ⭐ the PANEL's — **PQ2** | what a worker is told ([[feedback_told_line_must_not_carry_panel_choice]]) |
| 4 | A super admin giving a new number | ⭐ the PANEL's — **PQ3** (build default: refused — a MATCH) | who acts; the ruled words are "Pariwar Admin" |
| 5 | Credit for teachers who joined with the code while an allowed appeal waits for a number, or forever | ⭐ the PANEL's — **PQ4** | who is paid; `-465` Q1 B did not see this outcome |
| 6 | The old number's sign-in entry: replaced; saved sign-ins deleted | author — **QE3 / QE4** | `-571` "Not covered" names it the author's; told (T1) |
| 7 | Event shapes, the migration, the derived read flag, the typo guard, copy that says nothing of who is told | author — **QE1, QE2, QE5–QE8** | engineering |
| 7a | The note's recommended reading on PQ4 (who is paid) | BigDev — **QE9** (the answer stays the Panel's) | a recommendation in a Panel note on who is paid is BigDev's to confirm before it is written |
| 8 | One appeal per ending now counts an `allowed` appeal that did not restore | author — I7 | `-465` Q2 A already says one appeal per ending; an allowed appeal IS that appeal |
| 9 | `awaits_new_number` shown to every appeal reader | author — QE7 | Q2 B as put already said the record shows why the worker was not restored; the readers are `-465` Q5 A's |

## 🔎 Facts re-verified for this row (F) — re-check each by FUNCTION at Task 0.1

- **F1 — the identity guard forbids a number change.** `field_workers_reject_unguarded_state_write()` (last replaced in
  `0207_field-worker-ending-undo-appeal-link.sql`): (a) only the projector writes (`app.field_worker_state_writer = 'on'`); **(t′)** a terminated row
  leaves `terminated` ONLY with `app.field_worker_undo_writer = 'on'`, a non-terminated new state, `ended_on` NULL, district and KYC status unchanged;
  **(b)** `to_jsonb(NEW) - <the eight projected columns> - 'approved_by_display'` must equal OLD's — so `mobile_ciphertext` and `mobile_blind_index`
  can NEVER change, guarded or not. Every refusal message starts `field_workers direct write rejected` (the shared prefix
  `isFieldWorkerStateDirectWriteError` matches — G25).
- **F2 — 13.1 foresaw this.** 13.1's QE15: *"Name and mobile are immutable after genesis … Alternative: an eighth event `field_worker.profile_corrected`
  … revisit with 13.3."* This row is the revisit, for the mobile only and only on the restoring write.
- **F3 — the sign-in index cannot change.** `0232_field-worker-login.sql`: `field_worker_login_index (field_worker_id PRIMARY KEY, pariwar_id,
  blind_index, created_at)`; `GRANT SELECT, INSERT` to `twt_app` and `twt_service`; SELECT and INSERT policies only; header *"⛔ UPDATE, ⛔ DELETE: the
  number and the Pariwar of a worker never change (the 0200 guard)"*. The RLS regression spec
  (`packages/domain/tests/integration/rls/field-worker-login-index-policy-regression.spec.ts`) pins UPDATE / DELETE refused and the grant list.
  Drizzle declarations: `packages/domain/src/policies/field-worker-login-rls.ts`.
- **F4 — a stale index row would be a takeover path.** `resolveActiveWorkerRegistrations` (`field-worker-auth.repo.ts`) matches
  `i.blind_index = $1 AND w.current_state = 'active'`, and verify reaches it only when the number has NO membership. Left stale, the OLD number would
  open the restored worker's app for anyone holding it without a membership row, and `numberHeldByCurrentWorker(oldHash)` would turn true again. ⇒
  replaced in the SAME transaction as the restore (I3).
- **F5 — the undo core.** `undoEndingLocked` (module-private, `commands.ts`) restores the fold of the stream PREFIX before the latest ending (+ the
  suspension reason). `resolveTarget` requires the latest `field_worker.terminated` at `row.stateEventVersion`; the projector requires
  `undone_ending_version === lockedRow.stateEventVersion`; `runLockedTransition` throws `FieldWorkerIllegalTransitionError` when the row is not
  `terminated`. ⇒ the number change and the restore are ONE event / ONE projector UPDATE (I2). The projector's UPDATE is a Drizzle `.set({…})`, so it
  can carry two more columns; but `undoEndingLocked`'s input, `runLockedTransition`'s `opts` and `ProjectFieldWorkerTransitionInput` carry no mobile
  fields today — the pair is threaded through all three (Task 2.4), on the `approvedByDisplay` guard pattern (`project.ts`: required for one event,
  refused for every other).
- **F6 — `ending_undone`'s payload** (`events.ts`): `trigger` `field_worker.undo_ending:${cause}`, `authorization.permission_key ∈
  FIELD_WORKER_UNDO_PERMISSION_KEYS` (`undo_ending`, `hear_ending_appeal`, `hear_ending_appeal_as_panel`), `cause ∈ FIELD_WORKER_UNDO_CAUSES =
  ['mistake','appeal_allowed']`, `appeal_id`, `undone_ending_version`, `reason_code`; a refinement ties `appeal_allowed` to a hear key and a non-null
  `appeal_id`. The fold reads its own narrow shape, so replay survives a new cause. Mirrors: contracts `enums.ts` + its sync test; `WorkerHistory.tsx`
  (a ternary on `appeal_allowed`); `packages/events/src/registry.ts` (the description names two causes and two emitters). `.strict()`; ⛔ a number or
  hash in any payload (13.3d I8).
- **F7 — the appeal side.** `field_worker_ending_appeals.state` ∈ `open, allowed, refused, withdrawn, superseded` (TEXT + CHECK; final states frozen by
  a projector-only guard — 13.1f AC16). **No outcome / restored column.** `undone_event_id` is named by TWO schemas in `ending-appeal-events.ts`:
  `FieldWorkerEndingAppealAllowedPayloadSchema` (widened HERE) and `FieldWorkerEndingAppealSupersededPayloadSchema` (a slip undo's supersede — ALWAYS
  follows an undo; stays REQUIRED). The appeal projector never reads `undone_event_id`; its only other reader is the supersede path; no job, contracts or
  OpenAPI reader ⇒ **no appeal-table migration**. `allowFieldWorkerEndingAppeal`: `lockAppealForDecision` (worker `FOR UPDATE` → appeal; holds the
  hearer, global-Panel, district, open, ender and date guards) → worker `terminated` at `appeal.endingEventVersion` → `undoEndingLocked('appeal_allowed')`
  → `projectEndingAppealTransition('…allowed', { undone_event_id })`. Stale prose to fix: the schema's JSDoc, the decide handler's header, `registry.ts`'s
  `.allowed` description (*"ending_undone … was written FIRST in the same transaction and undone_event_id names it"*).
- **F8 — the decide handler as built (13.3d)** (`ending-appeal-handlers.ts` `decide`): `preReadDecision` → the date shape (422) → **`assertNumberFree`**
  for `allowed` (409 `number_registered_again` — `-465` Q7 A) → `withCompensatingAudit` (action = the event type; ONE line) → `mutate`:
  **`assertStoredNumberNotAMembers`** (sealed read → decrypt → normalise → member HMAC → `lockNumberRole` → `memberNumberHeld`; throws ⇒ the
  `_rolled_back` twin, appeal OPEN — the INTERIM) → `allowFieldWorkerEndingAppeal` → `readAppeal` → COMMIT. Response `{ appeal, worker:
  FieldWorkerLifecycleResult | null }`.
- **F9 — "one appeal per ending" does not count `allowed`.** The lodge handler (`ending-appeal-handlers.ts`: refuses on any `open`, or `refused` on THIS
  ending ≥ `FIELD_WORKER_APPEALS_PER_ENDING`), the lodge command (`countRefusedAppealsOfEnding`, `ending-appeal-lock.ts`), `pageAppealEligibleFieldWorkers`
  (`read.ts`, SQL counting `open` / `refused`) and the admin's `WorkerAppeals.tsx` `canRecord` (`open` / `refused`). The only DB constraint is the
  one-open partial unique index. Harmless until now; after this row an allowed-awaiting worker is still `terminated` on the SAME ending (I7).
- **F10 — the member check is monotone (today).** `memberNumberHeld` = `SELECT 1 FROM member_identities WHERE mobile_blind_index = $1` (any state;
  erasure KEEPS the index — `anonymize.ts`); NO production DELETE of `member_identities` (grep 2026-12-09) ⇒ QE5. ⚠ 13.3d-KD3 (a future member "change
  mobile", AR-24) would break the premise — it reopens QE5.
- **F11 — registration's checks, in order** (`handlers.ts` `register`): `prepare` (no tx): `normalizeMobile` → 422 `field_worker.mobile_invalid`. `run`:
  district → **`memberHoldsNumber(deps, ctx.scopeTx.client, e164)`** (member HMAC → `lockNumberRole` → `memberNumberHeld`; held ⇒ ONE
  `field_worker.member_number_refused` line via `withCompensatingAudit` whose `mutate` RETURNS the error, then throw — no `_rolled_back` twin) → seal →
  login HMAC → the live-duplicate pre-check (409 `mobile_already_registered`) → the ended-records showing (409 `previous_endings_shown`, audited — exists
  to offer a LINK) → the link `FOR SHARE` → `withCompensatingAudit` → `mutate` → COMMIT. Three HMACs pinned (`registration.spec.ts`).
- **F12 — the live unique index** `field_workers_pariwar_mobile_live_uq (pariwar_id, mobile_blind_index) WHERE current_state <> 'terminated'`. A 23505 on
  it in the projector's undo arm maps to `FieldWorkerNumberRegisteredAgainError` today; on THIS path the conflicting number is the NEW one ⇒
  `FieldWorkerMobileAlreadyRegisteredError` → 409 `mobile_already_registered` (TR6).
- **F13 — the hash spaces** (`field-worker-crypto.ts`): `encryptFieldWorkerField(value, pariwarId, enc)` (1 encrypt), `fieldWorkerMobileIndex(e164,
  pariwarId, enc)` (per-Pariwar, stored on the row), `fieldWorkerLoginIndexFor(e164, enc)` (stored in the index), `memberNumberIndexFor` (never stored) ⇒
  **3 HMACs + 1 encrypt, 0 decrypts** for this act (QE5).
- **F14 — the phone needs no change.** The worker app never stores the number (SecureStore: tokens, `fieldWorkerId`, `pariwarId`; MMKV snapshots: district,
  code, counts, visits; `otp.tsx` takes the number as a route param). A refresh with an unknown token answers 401 `auth.invalid_refresh` ⇒
  `raiseWorkerSessionLost` → `forgetWorker` → login — a clean exit on the phone.
- **F15 — sessions after an ending.** An ending revokes nothing by itself; a REFRESH by a device while the worker is not active revokes THAT device's chain
  (`rotateFieldWorkerRefresh` → `revokeWorkerDeviceChain` on `not_active`). A device that did not try to refresh keeps a live chain, which works again once
  the worker is `active`. A token whose row is REVOKED or ROTATED is treated as REUSE (`reason: 'reuse'` → the audit line
  `field_worker_session.reuse_revoked` — a theft signal); a DELETED token is `unknown` → `refresh.failure`. `field_worker_refresh_tokens` has a
  `field_worker_id` column and grants `twt_app` SELECT / INSERT / UPDATE / DELETE, GLOBAL (`USING (true)`) ⇒ deletable from the scope transaction. The
  access token is a stateless JWT (`memberAccessTtlMs`, 15 min by default); `requireFieldWorkerSession` re-reads the worker's state on every request but
  never the refresh chain.
- **F16 — the code SMS** (13.1b): enqueued only by `activateFieldWorker`, `UNIQUE (pariwar_id, field_worker_id)` — once per worker, ever; the sweep
  decrypts the CURRENT stored number at send time and skips a worker who is not `active`. A restore sends nothing (13.1f C7). A worker restored to
  `pending_kyc` who was never activated WILL get their one text, on the new number, at approval — unchanged behaviour.
- **F17 — the attribution code** is keyed by worker id (composite FK, 0200) ⇒ "same code" holds with no work.
- **F18 — `super_admin` derives every key** (`roles.ts`: `permissions: PERMISSION_CATALOG.keys`, `scopeCeiling: 'global'` — the only global role).
  The appeal module already refuses a `global` grant for the Panel's key: `assertNotGlobalPanel` (`ending-appeal-handlers.ts`), and the eligible list
  filters `scopeDimension !== 'global'` ⇒ "PA only" was buildable by one handler check — NOT built: the Panel chose a super admin too (`-573` Q3 B).
- **F19 — the console cannot see Pariwar-level grants.** `GET /auth/session` returns `nationalGrants` only; every field-worker act is shown by STATE and
  the server's 403 shows that act's "no access" line (13.1a C5). `fieldWorkerGuidance(err, surface)` (`Surface` is a closed 7-member union with a
  `NO_ACCESS_KEY: Record<Surface, string>`, pinned by `field-worker-derive.test.ts` "size 7"); `actGuidance` (a `WorkerAct` union feeding
  `WorkerActions.tsx`'s `REASONS: Record<WorkerAct,…>`). English only.
- **F20 — the admin's decide success** (`AppealActions.tsx`): `onDone(\`${t(\`fw.appeals.done.${act}\`, { name })} ${t('fw.actions.tell')}\`)` — it
  APPENDS "Tell the worker." and ignores the response; `fw.appeals.done.allowed` = *"The appeal is allowed; {name} is restored."*; `fw.appeals.allowIntro`
  promises a restore. `useFieldWorkerAppealAct.onSuccess` already invalidates `fieldWorkerEndingAppealsRoot` on EVERY success (outside its `worker !==
  null` block). Both outcome lines in `AppealActions` / `AppealsPage` are held outside the list rows since the 2026-11-17 browser pass ("the line was
  never seen").
- **F21 — the worker detail read is audited** (`gcTime: 0`, `refetchOnMount: false`) and shows the full `mobile`; `invalidateQueries` on its key DOES
  refetch (WorkerDetail keeps an active observer). `WorkerAppeals` shows its own outcome only while `outcome.endingVersion ===
  worker.state_event_version`; its `worker: WorkerSummary` prop has no `name`.
- **F22 — the appeal reads** live in `packages/domain/src/field-worker/ending-appeal-read.ts` (`getFieldWorkerEndingAppeal`,
  `pageFieldWorkerEndingAppeals`, `listFieldWorkerEndingAppealsOf`, `getFieldWorkerEndingAppealGateRow`); `appealOf()` / `readAppeal()` in the handler
  serve the lodge 201, the withdraw 200 and the decide 200. `FieldWorkerEndingAppeal` (strict) is the base of `FieldWorkerEndingAppealListItem` and the
  item of `FieldWorkerEndingAppealsOf`. Both `field_workers` and `field_worker_ending_appeals` have a `state_event_version` column (TR17).
- **F23 — the Row 26 gap.** The member read runs on the raw `servicePool` across Pariwars; production `twt_service` lacks the `member_identities` grant
  (13.3d-CR-D1) ⇒ this route, like registration, fails CLOSED with 500 in production until Row 26 closes. Dev / CI run as superuser and HIDE it.
- **F24 — the idempotency store keeps no body fingerprint** (`write-support.ts` header) ⇒ the namespace must carry the worker id; its `claim` writes on
  `deps.pool` (its own connection, outside the scope transaction) BEFORE the lock — the same in 13.3d's registration.

## ⚠ Corrections to the stub (C) — by name, for this row

- **C1 — "(ii) … only when the appeal is allowed and the number belongs to a member"**: the route checks the APPEAL (allowed, on the worker's CURRENT
  ending, awaiting — I5), never the old number again (F10, QE5). An appeal reaches "allowed, awaiting" only through a held member read.
- **C2 — "(i) … RECORDED AS ALLOWED"** breaks `-464` AD9's *"Allowed undoes the ending in the SAME transaction"* (author text) for this case, and the
  REQUIRED `undone_event_id` (F7) ⇒ AD9 superseded BY NAME for this case at Task 0.3; the payload widens (QE1).
- **C3 — "(iii) the new number passes every registration check"**: every check that judges the NUMBER — normalisation (422), the member line (409,
  audited), a live worker of this Pariwar (409, pre-read + 23505), under the lock. ⛔ The district check (the worker's district is kept — rule (t′)) and ⛔
  the ended-records showing / link (they exist to LINK a new record; this is the same record) — a departure from BigDev's reading "every check a
  registration's does", put to BigDev as QE6.
- **C4 — "(iv) the worker's sign-in follows the new number"** needs a migration (F3), and `-557` item 2 superseded by name (QE3); the saved sign-ins are
  deleted (QE4).
- **C5 — "(v) appeals left open by 13-3d's interim can be allowed once this lands"** — needs nothing extra: an open appeal is decided through the normal
  `decide` after the landing (AC1). Row 64 leg (g) kept the interim out of production.
- **C6 — "one new permission … Pariwar Admin"**: a super admin derives every key (F18) and, by the Panel's answer (`-573` Q3 B), KEEPS this one: the key
  is granted to `pariwar_admin` and held by `super_admin` by derivation; ⛔ a global-grant refusal (v1.1–v1.2 planned one on BigDev's "PA only" — the
  Panel superseded it).

## ❓ Build decisions — ANSWERED 2026-12-09 at Task 0.2 (BigDev, one dialog, every answer the recommended (A)); to be recorded in ONE author-commit (Task 0.3), alone, before any code

> **Answers, verbatim:** QE1–QE3 *"All three (A) (Recommended)"*; QE4–QE5 *"Both (A) (Recommended)"*; QE6–QE8 *"All three (A) (Recommended)"*; QE9 *"A:
> from allowed date (Recommended)"*. No answer is non-(A) ⇒ no site needs amending.

| QE | Recommended (A) | Cost | Not chosen |
|---|---|---|---|
| **QE1** — record "allowed, not restored" | (A) ONE `field_worker_ending_appeal.allowed` event: in `FieldWorkerEndingAppealAllowedPayloadSchema` only, `undone_event_id` becomes `uuid().nullable()` (key stays REQUIRED — every stored event parses), plus OPTIONAL `restore: 'restored' \| 'awaits_new_number'`; refinement: `awaits_new_number` ⇔ `undone_event_id === null`; absent ⇒ `restored` | one payload widened; the JSDoc, the registry text and the handler header re-worded | (B) a sixth appeal event type — `TRANSITIONS`, the registry, two length pins (5 → 6), the invariant gate |
| **QE2** — the restore event | (A) `field_worker.ending_undone` with a THIRD cause `appeal_allowed_new_number`, key `field_worker.give_new_number`, `appeal_id` required; the undo core reused, with an optional sealed-number pair threaded command → `runLockedTransition` → projector (required for this cause, refused for every other) | the causes tuple 2 → 3 in domain + contracts; the refinement; three signatures; one admin label | (B) a ninth worker event — the fold arm, `FIELD_WORKER_UNDO_TRANSITIONS`, rule (t′), the reducer agreement test, 8 → 9 pins, a second undo path |
| **QE3** — the old number's sign-in entry | (A) REPLACE the one row's `blind_index` in the same transaction (`-557` item 1 kept; item 2 superseded by name; `GRANT UPDATE (blind_index)` + an UPDATE policy in 0235) | a migration; the RLS spec changes on purpose | (B) keep the old row and add one — breaks the PK and leaves the takeover path (F4) |
| **QE4** — saved sign-ins at the change | (A) DELETE every `field_worker_refresh_tokens` row of the worker in the same transaction (the member precedent `revokeAllMemberSessions`); an old phone's next renewal gets 401 → back to sign-in, logged as `refresh.failure` (⛔ a false `reuse_revoked` theft line); an access token already issued still works until it expires (≤ 15 min — the documented member window) | the worker signs in again, proving the new number | (A′) `SET revoked_at` — every old phone's next renewal is logged as token THEFT; (B) nothing (the undo's posture) — an old handset stays signed in after the number moved |
| **QE5** — the old number | (A) NOT re-read: the allowed-awaiting appeal is the proof (F10); 0 decrypts; ONE lock (the new number's); reopened if 13.3d-KD3 (member "change mobile") is built | trusts a monotone fact | (B) decrypt + re-check — a second advisory lock in one path (two crossing changes deadlock, 40P01) or an unlocked read |
| **QE6** — which registration checks | (A) the NUMBER checks (C3) + ONE `field_worker.member_number_refused` audit line on a member refusal (13.3d QD4); ⚠ this departs from BigDev's reading "every check a registration's does" by skipping the ended-records showing (`-454` Q3 A) — it offers a link this act cannot make | one write per refusal | (B) also the ended-records showing — a 409 that lists earlier records the officer cannot link |
| **QE7** — where the act shows; who sees "awaiting" | (A) on Find a worker's appeals list, on an `allowed` appeal with `awaits_new_number`, for every viewer; the server's 403 shows *"Only a Pariwar Admin can give a worker a new mobile number."* (the undo's posture, F19); the hearer's Appeals page shows "Waiting for a new mobile number" read-only; ⛔ step-up. `awaits_new_number` is read by the appeal readers of `-465` Q5 A (no new audit line — `ofWorker` is unaudited today), on the basis of Q2 B as put (*"The record says … why the worker was not restored"*) | a District Admin sees a button that answers "no access" | (B) a server capability flag on the list |
| **QE9** — PQ4's "our reading" (a who-is-paid READING to put in the note; the answer is the Panel's) | (A) recommend PQ4 (A): credited from the allowed date (*"the worker loses nothing for an officer's mistake"*) | — | (B) recommend PQ4 (B): only once a new number is saved |
| **QE8** — a mistyped new number | (A) the form asks for the number TWICE and the client checks they match before sending (*"The two numbers do not match."*) — there is no correction route after a save (the identity is immutable again; a wrong number would open the worker app for its holder) | one more field | (B) one field — a typo restores the worker on a stranger's number, fixable only by ending and registering again (losing the same record) |

⚠ **If any answer is not (A): STOP and amend every site** — Names, I-list, ACs, Tasks, Errors, F / KD — before the author-commit (footgun #67(e)).
**If BigDev asks for a flag or switch: STOP** — a flag is a capability-bar entry needing a Trustee attestation (footgun #80).

## Invariants (I) — this row's

- **I1 — the allowed decision on a member's number changes ONLY the appeal.** `decide` `allowed` where `storedNumberHeldByMember` (13.3d's check, same
  place inside `mutate`, same lock) is TRUE ⇒ `allowFieldWorkerEndingAppealAwaitingNumber`: ONE appeal event `allowed` with `undone_event_id: null`,
  `restore: 'awaits_new_number'`; the worker row, its events, its index row and its saved sign-ins untouched; ONE audit line (the decision's). FALSE ⇒
  exactly today's restore (AD9). `refused` / `withdraw` untouched (no decrypt).
- **I2 — the restore is ONE event and ONE projector UPDATE.** `ending_undone` (`appeal_allowed_new_number`) is projected by ONE `UPDATE field_workers`
  writing the restored state AND `mobile_ciphertext` AND `mobile_blind_index`; in the same transaction: `replaceLoginIndex`,
  `deleteAllWorkerRefreshTokens`, COMMIT. Any failure rolls ALL of it back (positive control in the same spec — TR11).
- **I3 — one worker, one index row, the CURRENT number.** After a save `field_worker_login_index.blind_index` = the login hash of the new number; the old
  hash matches no row of this worker.
- **I4 — the guard admits the number ONLY on that write.** Rule (b′) in 0235: `mobile_ciphertext` and `mobile_blind_index` may differ only when
  `app.field_worker_number_writer = 'on'` AND rule (t′)'s conditions hold (OLD `terminated` → NEW not terminated, undo writer on) AND BOTH columns differ
  from OLD. The name and every other identity column stay immutable. The new refusal message starts `field_workers direct write rejected` and names 13.3e.
- **I5 — the act needs an allowed appeal that is waiting.** ONE exported SQL predicate (`appeal.state = 'allowed'` AND `field_workers.current_state =
  'terminated'` AND `field_workers.state_event_version = appeal.ending_event_version`) serves the read flag, the route's pre-read and the command's re-check
  under the row lock.
- **I6 — `-465` Q7 A is untouched.** `assertNumberFree` (the OLD number live again in this Pariwar) still runs first in `decide` and still refuses `allowed`
  with 409 `number_registered_again` — even if a member also holds the number.
- **I7 — one appeal per ending counts `allowed`.** The lodge handler, the lodge command (`countRefusedAppealsOfEnding` → count `refused` + `allowed`),
  `pageAppealEligibleFieldWorkers` and `canRecord` treat an `allowed` appeal on the current ending as decided (409 `appeal_already_decided`; its English
  message, *"…has already been heard and refused"*, re-worded to *"…has already been heard"* — TR8).
- **I8 — lock discipline (`-570` item 1), the FIFTH path.** On the scope transaction's connection, `lockNumberRole(newMemberIdx)` comes BEFORE
  `memberNumberHeld` and BEFORE every row lock and every write of the path; what runs before it only reads (AC4 step 2). ONE lock per path (the new
  number's). The idempotency `claim` (F24) writes on its own connection and takes no row lock of this path — the reading 13.3d's registration already
  lives with, stated here. Pinned in `number-role-order.test.ts` as a fifth block.
- **I9 — no number, no hash, in any event payload, audit context or error body** (13.3d I8). The new number reaches the DB only as ciphertext and two keyed
  hashes. (Logs: the existing posture; this row adds no log line carrying the number and does not claim a log-capture test.)
- **I10 — what moves, and only that.** Migration 0235; catalog 68 → 69; ONE new route; ONE new error code; the causes tuple 2 → 3; the appeal payload
  widened; the appeal DTO + `awaits_new_number`. ⛔ new table, ⛔ flag, ⛔ new event TYPE, ⛔ scheduled job, ⛔ mobile change, ⛔ roster leg. Capability bar 8.
- **I11 — fail closed.** A KMS failure (HMAC / encrypt — the unmapped 500), a failing service-pool member read, a guard refusal: nothing is written, the
  worker stays ended, the appeal stays `allowed` / awaiting. Never "restored on doubt".
- **I12 — what the undo does is unchanged.** An undo (mistake) on a member's number is still refused (13.3d AC5 — PQ1 open); its English line is re-written
  to name the appeal path (AC10).

## Acceptance Criteria

**AC1 — Allow is recorded on a member's number.** *Given* an OPEN appeal on a `terminated` worker whose stored number belongs to a member (any membership,
any state, any Pariwar — `-571` Q1 A) and is NOT live again in this Pariwar, *when* a hearer decides `allowed`, *then* 200 `{ appeal: { state: 'allowed',
awaits_new_number: true, … }, worker: null }`; ONE `field_worker_ending_appeal.allowed` event with `undone_event_id: null` and `restore:
'awaits_new_number'`; the worker row, its events, its login-index row and its refresh tokens are byte-identical before / after; ONE audit line; ⛔
`_rolled_back` twin. `allowFieldWorkerEndingAppealAwaitingNumber` calls **`lockAppealForDecision`** (worker `FOR UPDATE` → appeal — every hearer guard),
asserts `terminated` at `appeal.endingEventVersion`, and writes ONLY the appeal event. For a number NO member holds: today's restore, unchanged (the
existing `undo-appeal.spec.ts` legs pass unedited). `refused` / `withdraw`: untouched. 13.3d's AC6 leg in `number-role.spec.ts` is REWRITTEN to this outcome; in
`number-role-race.spec.ts`'s "allowed appeal × signup" pair only the "signup first" leg is rewritten ("appeal first" — no member yet — is still a normal
restore and passes unedited).

**AC2 — the appeal payload (QE1 A).** `FieldWorkerEndingAppealAllowedPayloadSchema` only: `undone_event_id` `uuid | null` (required key), `restore`
optional, refinement both ways; stored-shape fixtures (no `restore`, a uuid) parse and project; `FieldWorkerEndingAppealSupersededPayloadSchema` still
REFUSES `undone_event_id: null` (a leg). Replay of a stream holding an awaiting `allowed` reproduces `state = 'allowed'`.

**AC3 — the derived flag.** Every appeal read in `ending-appeal-read.ts` (all four functions) carries `awaits_new_number`, computed by I5's predicate (a join
to `field_workers` on `field_workers.state_event_version` — TR17); so every lodge / withdraw / decide response and both lists carry it. `false` for every
state but `allowed`, and once the worker is restored or ended again (a leg for each). Contract field added (strict DTO), OpenAPI re-emitted. A source pin
shows the read and the command import the SAME export; a mutant of that export turns BOTH the read leg and the command leg RED (I5's "one predicate").

**AC4 — the new-number route.** `POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/new-number`, `preHandler: perWorker(FIELD_WORKER_GIVE_NEW_NUMBER_KEY)`,
`Idempotency-Key` required, through `tenantWrite` with namespace `field_worker.give_new_number:${p}:${a}:${fieldWorkerId}`. Order:
1. `prepare` (no tx): `normalizeMobile(body.mobile)` ⇒ 422 `field_worker.mobile_invalid`.
2. `run` pre-reads (reads only, no row lock, no audit, no KMS; ⛔ a global-grant refusal — `-573` Q3 B): worker exists (403 / 404 as `fieldWorkerActWrite` documents); `terminated` (409 `illegal_transition`);
   district not stale (as the undo's pre-read); `stateEventVersion === expected_ending_version` (409 `ending_changed`); the awaiting appeal
   (I5; 409 `field_worker.new_number_not_awaited`). *(Order reconciled with the code at the 2026-12-10 code review: `undo-handlers.ts` runs terminated BEFORE the district check; the two
   answers differ only for an ended worker whose district moved, which cannot happen.)*
3. `memberHoldsNumber(deps, ctx.scopeTx.client, newE164)` — member HMAC → **`lockNumberRole`** → `memberNumberHeld`; held ⇒ ONE
   `field_worker.member_number_refused` line (QE6 A; registration's shape — `mutate` returns the error, then throw) ⇒ 409
   `field_worker.number_belongs_to_member`.
4. `encryptFieldWorkerField` + `fieldWorkerMobileIndex` + `fieldWorkerLoginIndexFor`.
5. `findLiveFieldWorkerByMobileIndex` — a live worker of this Pariwar OTHER THAN this one ⇒ 409 `field_worker.mobile_already_registered`.
6. `withCompensatingAudit(servicePool, { action: 'field_worker.give_new_number', resourceLocator: 'field_worker/<id>/field_worker_ending_appeal/<appealId>',
   requestPayloadHash: payloadHash({ field_worker_id, appeal_id, expected_ending_version }) /* ⛔ the number */ })` → `mutate`:
   `restoreFieldWorkerOnNewNumber` (worker row lock, then IN THIS ORDER: not `terminated` ⇒ `FieldWorkerIllegalTransitionError` (409
   `illegal_transition` — what a race loser gets); version ≠ expected ⇒ `FieldWorkerEndingChangedError`; I5's predicate false ⇒
   `FieldWorkerNewNumberNotAwaitedError`; then `undoEndingLocked` with cause `appeal_allowed_new_number` and the sealed pair) → `replaceLoginIndex` →
   `deleteAllWorkerRefreshTokens` → COMMIT.

200 `FieldWorkerLifecycleResult`. A 23505 on `field_workers_pariwar_mobile_live_uq` in this path ⇒ 409 `mobile_already_registered` (TR6). KMS per success:
**3 HMACs, 1 encrypt, 0 decrypts** — pinned; a refused pre-read costs NO KMS call (pinned).

**AC5 — the restore.** After a save the worker is in exactly the state `allowFieldWorkerEndingAppeal` would have restored (the prefix fold; a suspended
worker's reason kept); same `field_worker_id`, same code; events plus ONE `ending_undone` (`cause: 'appeal_allowed_new_number'`, `appeal_id`,
`authorization.permission_key = 'field_worker.give_new_number'`, actor `operator`); the appeal stays `allowed` and `awaits_new_number` turns false; the row's
mobile decrypts to the new number; the index row holds the new login hash (I3); the worker has ZERO refresh-token rows (one who never signed in: zero
before, no error). Live-DB legs for restored `active`, `suspended` and `pending_kyc`. **A second save after the first committed (a new key) ⇒ 409
`field_worker.illegal_transition`** (the pre-read); the same key ⇒ the idempotent replay. A mutant that skips `replaceLoginIndex` turns AC5's index leg RED
(record it).

**AC6 — sign-in follows the number.** Live-DB, through the real verify route: after a save to an `active` worker, the NEW number's verified code answers the
worker session; a refresh with a token minted before the save answers 401 `auth.invalid_refresh` and writes NO `field_worker_session.reuse_revoked` line.
For a worker restored `suspended` / `pending_kyc`: the new number at verify gets 403 `auth.number_belongs_to_field_worker` (13.3d). (The OLD number takes
the member path — verify reads memberships first, so that leg cannot fail on a stale index; I3 is proved by AC5's index read and its mutant.)

**AC7 — the guard (migration 0235).** `schema-trigger.spec.ts`: the number change ACCEPTED on the restoring write with both writer variables; REFUSED with
only the undo writer; REFUSED with only the number writer; REFUSED on a live row (`active` → `active`); REFUSED for `name_ciphertext`; REFUSED when only one
of the two columns changes; every 0207 rule still refuses what it refused (copy 0207's legs' expectations, not its text); the new message matches
`isFieldWorkerStateDirectWriteError`. The login index: `twt_app` may UPDATE `blind_index` in its own Pariwar only (RLS), may NOT update `pariwar_id` /
`field_worker_id` (column grant), may NOT DELETE; the policy regression spec is changed on purpose and names this row.

**AC8 — one appeal per ending counts `allowed` (I7).** Live-DB: after an awaiting `allowed`, lodging a new appeal on the same ending ⇒ 409
`appeal_already_decided`; the worker is absent from the eligible list; the admin's "Record an appeal" is hidden. A worker restored then ended AGAIN may
appeal the NEW ending (positive control).

**AC9 — the permission: the Pariwar Admin and a super admin (`-573` Q3 B).** `field_worker.give_new_number` appended to `SEED_PERMISSION_KEYS` (the
field-worker block) with a dated note: the REUSE CHECK (no existing key fits — `undo_ending` is a different act), the basis (`-571` item 2 as widened by
`-573` Q3 B) — **`-059` B(3) satisfied for `pariwar_admin` and `super_admin`** by `-573`. Catalog 69 / 103 keys (pins move ON PURPOSE). Granted to
`pariwar_admin` in `roles.ts`; `super_admin` by the catalog derivation (unchanged mechanism); `roles.test.ts` holder row `['pariwar_admin','super_admin']`.
Live route legs: a super admin (global grant) SUCCEEDS; `district_admin`, `trustee_panel`, `block_admin` ⇒ 403, nothing written, no KMS call.

**AC10 — the admin console (English only; curly apostrophes ’ in every value — TR13).**
- **Decide** (`AppealActions.tsx`): after `allowed`, branch on `r.appeal.awaits_new_number === true`: the done line is `fw.appeals.done.allowedAwaitsNumber`
  — *"The appeal is allowed. {name}’s mobile number now belongs to a member, so they stay ended until a Pariwar Admin gives them a new mobile number on Find
  a worker."* — with `fw.actions.tell` APPENDED as today (⛔ "Tell the worker." inside the key). `fw.appeals.allowIntro` becomes *"Allowing the appeal
  restores the worker as they were before the ending, with the same code. If their mobile number now belongs to a member, the appeal is recorded as allowed
  and they stay ended until a Pariwar Admin gives them a new mobile number."* `useFieldWorkerAppealAct`: no change (it already re-reads the appeals root on
  every success) — pin that the awaiting branch writes nothing to the identity cache.
- **Hearer's page** (`AppealsPage.tsx`): an `allowed` row with `awaits_new_number` also shows *"Waiting for a new mobile number"* (read-only; a Panel hearer
  cannot open Find a worker).
- **Find a worker** (`WorkerAppeals.tsx`; `WorkerDetail` passes `name={w.name}`): an `allowed` row with `awaits_new_number` shows *"Waiting for a new mobile
  number"* and the button *"Give a new mobile number"* (`fw-appeal-new-number`) opening `NewNumberForm`: intro *"The appeal was allowed, but {name}’s mobile
  number now belongs to a member. Enter a new mobile number for them. Saving it brings them back as they were before the ending, with the same code."*;
  fields *"New mobile number"* (`fw-new-number-mobile`) and *"Type the new mobile number again"* (`fw-new-number-mobile-again`) — QE8; confirm *"Save and
  bring back"*. Built like `RegisterFieldWorkerPage`'s mobile field: plain `<input inputMode="tel" autoComplete="off">`; client checks only "empty"
  (`fw.register.mobileRequired`, reused) and "the two match" (*"The two numbers do not match."*, compared after stripping spaces); ONE idempotency key per
  attempt (`attemptKey`), an in-flight ref; calls `api.giveFieldWorkerNewNumber` DIRECTLY, ⛔ `useMutation` (TR10); a refusal about an older typed value
  is dropped (the `mobileRef` guard).
- **Errors** — a dedicated `newNumberGuidance(err)` in `derive.ts` (⛔ widen `Surface` or `WorkerAct`): 403 ⇒ `fw.actions.noAccess.new_number` *"Only a
  Pariwar Admin can give a worker a new mobile number."*; 422 `mobile_invalid` ⇒ `fw.err.mobileInvalid` (field); 409 `number_belongs_to_member` ⇒
  **`fw.err.mobileBelongsToMember`, the ratified line, unchanged** (field); 409 `mobile_already_registered` ⇒ `fw.err.mobileTaken` (field); 409
  `ending_changed` / `illegal_transition` / `authorization_stale` / `new_number_not_awaited` ⇒ STALE: *"This worker’s appeal or state has changed. The
  appeals have been refreshed."* — raised through an `onStale` prop into `WorkerAppeals`' existing `fw-worker-appeals-stale` region (the `LodgeAppealForm`
  precedent), ⛔ held inside the form (the refetch unmounts it); the FORM itself invalidates `fieldWorkerIdentityKey` and `fieldWorkerEndingAppealsRoot`
  (`useQueryClient`), because no hook does on this path — a test shows the line after the refetch removes the form; everything else ⇒
  `fieldWorkerGuidance(err, 'find')`. Pinned in `field-worker-derive.test.ts`.
- **Success** — built from the 200's `current_state`: `active` ⇒ *"{name} is back, as they were before the ending, with the same code. Their old mobile
  number no longer opens the worker app; only the new one can."*; `suspended` / `pending_kyc` ⇒ *"{name} is back, as they were before the ending, with the
  same code. Their old mobile number no longer opens the worker app; the new one will once they are active."* — each + `fw.actions.tell` appended
  (`fw-new-number-done`, focus moves to it; a test per state). The line is held in `WorkerAppeals`' OWN `role="status"` region, ⛔ keyed by the ending
  version (the restore bumps it and the refetch unmounts the form — the 2026-11-17 "never seen" bug). On success the form invalidates
  `fieldWorkerIdentityKey`, `fieldWorkerEndingAppealsRoot`, `fieldWorkerListsKey(p)` and `fieldWorkerLogKey(p, id)` (`apps/admin/src/api/hooks.ts` — what
  the undo / decide hooks refresh; no hook runs on this path). Tests: the appeals refetch returns `awaits_new_number: false` and the identity refetch the
  new version — the line is STILL shown; the lists and the log are re-read.
- **History** (`WorkerHistory.tsx`): the cause ternary becomes a `Record<FieldWorkerUndoCause, string | null>` (`mistake` → none; `appeal_allowed` → "after
  an appeal"; `appeal_allowed_new_number` → *"after an allowed appeal, on a new mobile number"*), with a test over `FIELD_WORKER_UNDO_CAUSES`.
- **13.3d's interim REMOVED**: the `appealGuidance` case and the key `fw.err.appealNumberBelongsToMember`; rewrite `field-worker-appeals.test.tsx`'s two-hearer
  leg AND `field-worker-derive.test.ts`'s three-hearer `appealGuidance(…number_belongs_to_member…)` pins.
- **The undo line** `fw.err.numberBelongsToMemberUndo` REPLACED whole: *"This ending cannot be undone: the worker’s mobile number now belongs to a member. If
  the worker appeals and the appeal is allowed, a Pariwar Admin can bring them back by giving them a new mobile number; otherwise they can come back only by
  being registered again with a different mobile number."* (still passes the `not.toMatch(/link|same record|restore/i)` pin in `apps/admin/tests/field-worker-derive.test.ts`; `field-worker-undo.test.tsx`
  asserts the line on the undo surface).
- `canRecord` counts `allowed` (I7). Microcopy gate green (TR9).

**AC11 — concurrency (I8).** Live-DB, two connections, BOTH interleavings of (new-number × signup/create on the SAME new number): exactly one wins — either
the worker is restored on it and the signup is refused 403 `auth.number_belongs_to_field_worker` (restored to a current state), or the member is created and
the save is refused 409 `number_belongs_to_member`; never both. The spec holds the lock through `lockNumberRole` itself. **A lock-removed mutant is run** for
this pair and goes RED; record which legs were mutated and which were not ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). Also: two saves on the
same worker racing past the pre-reads (different numbers, different keys) — the loser waits on the row lock and gets 409 `illegal_transition` (pinned), with
the `_rolled_back` twin; the same number twice — the loser waits on the number lock, passes the self-excluding live check, then gets 409 `illegal_transition`
under the row lock (pinned); (new-number × registration of the same number in the same Pariwar) — one wins, the other 409 `mobile_already_registered`.

**AC12 — contracts and OpenAPI.** `GiveFieldWorkerNewNumberRequest { mobile: string ≤ 64, expected_ending_version: int ≥ 1 }` (strict) exported through
`packages/contracts/src/field-workers/index.ts`; `FieldWorkerEndingAppeal.awaits_new_number`; the response docstring of `DecideFieldWorkerEndingAppealResponse`
re-worded (*"`null` when refused, or when allowed on a member's number (`appeal.awaits_new_number`)"*). `emit-openapi.ts`: the new route via
`fieldWorkerActWrite('field_worker.give_new_number', ' · field_worker.ending_changed · field_worker.new_number_not_awaited ·
field_worker.number_belongs_to_member · field_worker.mobile_already_registered')` (it already documents `illegal_transition`, `authorization_stale`,
`idempotency_in_progress`, 403 / 404) + 422 `mobile_invalid` (⛔ an extra `403:` key — the helper's stands; no global-grant refusal, `-573` Q3 B); the decide route's 409 list DROPS
`number_belongs_to_member` and its "undoes the ending in the same transaction" description is re-worded; the lodge description's "a refused one bars
another" re-worded to "a heard one bars another". Admin client `giveFieldWorkerNewNumber` in `apps/admin/src/api/client.ts` + a leg in
`field-worker-lifecycle-client.test.ts` (path, body, `Idempotency-Key`). `pnpm contracts:emit-openapi` + `contracts:check-openapi-determinism` green; the diff
read with anchors RESOLVED ([[project_openapi_yaml_anchor_renumbering]]).

**AC13 — nothing else moves** (Task 6). Every 13.1f undo / appeal spec and every 13.3d spec passes unedited except the legs named in the File List; the verify
HMAC counts (1 / 2), registration's 3, the undo's 1 + 1 decrypt unchanged; capability bar 8; the identity-query-path fence, `access-wrapper-invariants`,
`field-worker-state-invariant` (unchanged — the mobile columns are NOT added to `GUARDED_COLUMNS`: the DB trigger owns I2, as its own test says) and
`field-worker-ending-appeal-invariant` green.

## Tasks / Subtasks

- [x] **Task 0 — preflight and governance** (all ACs; BEFORE any code — [[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 `git fetch origin`; `git log 5af5d54d..origin/main -- packages apps` and read any sibling diff touching `field-worker*`, `auth/*`, `rbac/*`
    ([[feedback_check_story_branches_before_analysis]]); re-read every F by FUNCTION; re-grep the decision floor (>= `-572`), migration 0235 free on every ref,
    the catalog (68 / 102), `governance_boundary.yaml` (`count: 8`), the ledger's newest letter on every ref; re-quote `-571` item 2 + Not covered, `-559`
    (ii) / (iv), `-570` item 1, `-465` Q1 B / Q2 A / Q3 A / Q5 A / Q6 B / Q7 A, `-454` Q1 A, `-464` AD2 / AD9, `-557` items 1–2 by id. ⚠ STOP if any sibling
    has changed `decide`, the undo core, 0207's guard or the login index.
  - [x] 0.2 Ask BigDev QE1–QE9 in ONE dialog (recommended first). ⚠ A flag ⇒ STOP (footgun #80). ⚠ Any non-(A) answer ⇒ STOP and amend every site first.
  - [x] 0.3 Write ONE author-commit (`2026-12-09-572` or the next free) recording QE1–QE9 verbatim, BigDev's validation answers (key holders "PA only"; PQ1
    reading "Your answer, B"; credit "Add PQ4"), C1–C6 by name, and the supersessions BY NAME (author text only): `-464` AD9's *"Allowed undoes the ending in
    the SAME transaction"* for an allowed appeal on a member's number; `-557` item 2's *"an allowed appeal need ⛔ change"* to the login and 0232's header
    sentence *"⛔ UPDATE, ⛔ DELETE: the number and the Pariwar of a worker never change"* (the row is REPLACED, QE3); 0207's header instruction that row
    13-1e copy 0207's body (now 0235's). ⛔ ratified text superseded. Commit it ALONE before any code. Its §0 line: the author's.
  - [x] 0.4 Write the Panel note `_bmad-output/planning-artifacts/trustee-panel-routing-note-<date>-13-3e-new-number-open-points.md` FROM THE TEMPLATE
    (`trustee-panel-routing-note-TEMPLATE.md` — section order, §0, "how much to trust", E1–E4; ⛔ a second note shape) carrying PQ1–PQ4 and T1 as planned
    in Dev Notes. Run every told line through §0 again. Run E4 on the sending tip ("a command that returns EMPTY is a finding"). ⛔ Send it — BigDev sends;
    record "SENT" only once BigDev says so ([[feedback_shown_to_panel_means_sent]]). No new Hindi is planned; if any is added, BigDev reads it first.
  - [x] 0.5 `deferred-work.md`: dated lines — `13.3d-PQ5` "owner moved to the 13.3e note (PQ1); not closed"; `13.3d-KD2` "an allowed appeal waiting for a
    number must be treated like an OPEN one by 13-1e (KD1)"; `13.1f C2` and the `epics.md` 13.1e POINTER: "copy 0235's guard body, not 0207's". Ledger line
    + the row's dated line.

- [x] **Task 1 — migration 0235** (AC7; I4; QE3)
  - [x] 1.1 `packages/domain/migrations/0235_field-worker-new-number-after-appeal.sql` hand-written (never `db:generate`, never edit 0207 / 0232 —
    [[project_live_db_test_gotchas]]): `CREATE OR REPLACE FUNCTION field_workers_reject_unguarded_state_write()` = **0207's body verbatim** with rule (b′)
    (I4) in place of (b): the two mobile columns are excluded from (b)'s comparison ONLY when the number writer is on AND (t′)'s conditions hold AND both
    columns differ from OLD; otherwise (b) as before; a NEW refusal (prefix `field_workers direct write rejected`, naming 13.3e) when the number columns
    change outside that write. Header: names the 0232 header sentence it supersedes (Task 0.3) and *"Story 13.1e's scrub migration must copy THIS body"*.
  - [x] 1.2 Same file: `GRANT UPDATE (blind_index) ON field_worker_login_index TO twt_app;` + `CREATE POLICY field_worker_login_index_tenant_isolation_update
    … FOR UPDATE TO twt_app USING (<the Pariwar scope>) WITH CHECK (<the same>)`. ⛔ DELETE; ⛔ `twt_service` UPDATE. Mirror in
    `packages/domain/src/policies/field-worker-login-rls.ts`. Journal entry idx 235 (`when` = previous + 60000). `pnpm db:check`.
  - [x] 1.3 Tests: `schema-trigger.spec.ts` legs (AC7); `field-worker-login-index-policy-regression.spec.ts` changed on purpose. FRESH container.

- [x] **Task 2 — domain** (AC1, AC2, AC3, AC5, AC8; I1, I2, I5, I7)
  - [x] 2.1 `ending-appeal-events.ts`: QE1 A on `FieldWorkerEndingAppealAllowedPayloadSchema` ONLY (the Superseded schema keeps `undone_event_id` required —
    a leg refuses `null` there); stored-shape fixtures parse; re-word the schema's JSDoc. `packages/events/src/registry.ts`: `.allowed`'s description
    (`undone_event_id` null with `restore: 'awaits_new_number'`).
  - [x] 2.2 `events.ts`: `FIELD_WORKER_UNDO_CAUSES` + `appeal_allowed_new_number`; `FIELD_WORKER_UNDO_PERMISSION_KEYS` + `field_worker.give_new_number`;
    the `trigger` literal enum (`z.enum(['field_worker.undo_ending:mistake', 'field_worker.undo_ending:appeal_allowed'])`) widened by
    `field_worker.undo_ending:appeal_allowed_new_number`; the refinement restructured into THREE arms (its `else` today treats every non-`mistake` cause as a
    hear-key cause): `mistake` ⇒ `undo_ending`, null `appeal_id`; `appeal_allowed` ⇒ a hear key + `appeal_id`; `appeal_allowed_new_number` ⇒
    `give_new_number` + `appeal_id`. Contracts `enums.ts` + its sync test. `registry.ts`: `ending_undone`'s
    description gains the third cause and the emitter `POST …/:fieldWorkerId/new-number`. Run the events package tests.
  - [x] 2.3 `commands.ts`: `allowFieldWorkerEndingAppealAwaitingNumber` (calls `lockAppealForDecision`; asserts `terminated` at `appeal.endingEventVersion`;
    writes only the appeal event — I1) and `restoreFieldWorkerOnNewNumber` (I2, I5: worker row lock → IN ORDER: not `terminated` ⇒ illegal transition;
    version ≠ expected ⇒ ending changed; I5's predicate false ⇒ not awaited — the order AC4 step 6 / AC11 pin → `undoEndingLocked` with the new cause and
    the sealed pair). `FieldWorkerNewNumberNotAwaitedError` + its
    `mapFieldWorkerError` row (`apps/api/src/modules/field-worker/errors.ts`).
  - [x] 2.4 Thread an OPTIONAL `newMobile: { ciphertext, blindIndex }` through `undoEndingLocked` → `runLockedTransition` opts →
    `ProjectFieldWorkerTransitionInput`; the projector REQUIRES it for `appeal_allowed_new_number` and REFUSES it for every other event / cause (the
    `approvedByDisplay` guard pattern — a unit leg each way); sets `app.field_worker_number_writer = 'on'` nested inside the undo writer (try / finally
    resets both — the existing shape); writes the two columns in the SAME `.set({…})`; maps the 23505 on the live index to
    `FieldWorkerMobileAlreadyRegisteredError` for this cause (TR6). ⛔ `GUARDED_COLUMNS` change (AC13).
  - [x] 2.5 `login-index.ts`: `replaceLoginIndex(client, { pariwarId, fieldWorkerId, blindIndex })` — UPDATE the worker's one row; when NONE exists (a
    pre-13.3a worker before the backfill — 13.3d-CR-D2) INSERT it (KD5); never two rows.
  - [x] 2.6 `ending-appeal-read.ts`: `awaits_new_number` in all four reads via ONE exported predicate (I5; the command uses it too; TR17). `read.ts`
    `pageAppealEligibleFieldWorkers` and `ending-appeal-lock.ts` `countRefusedAppealsOfEnding` (rename to count `refused` + `allowed`) — I7. Domain live-DB
    specs: `ending-appeal.spec.ts`, `undo.spec.ts` legs.

- [x] **Task 3 — API** (AC1, AC4, AC6, AC8, AC9, AC11)
  - [x] 3.1 `member-number-check.ts`: `storedNumberHeldByMember` (the boolean core); `assertStoredNumberNotAMembers` calls it — ONE implementation, the
    DELIBERATE block kept.
  - [x] 3.2 `ending-appeal-handlers.ts` `decide`: `allowed` ⇒ `storedNumberHeldByMember` ? `allowFieldWorkerEndingAppealAwaitingNumber` (worker `null`) :
    `allowFieldWorkerEndingAppeal`; `assertNumberFree` stays FIRST (I6). Lodge: I7. Replace 13.3d's "INTERIM" comment and re-word the file header.
  - [x] 3.3 `new-number-handlers.ts` (new) — AC4's order exactly; routed in `routes.ts` with `perWorker`.
  - [x] 3.4 `field-worker-auth.repo.ts`: `deleteAllWorkerRefreshTokens(client, fieldWorkerId)` — `DELETE FROM field_worker_refresh_tokens WHERE
    field_worker_id = $1` on the SCOPE client (same transaction); exported for the field-worker module (TR4). No index covers `field_worker_id` (0232
    indexes `token_hash` and `(user_id, device_id)`) — a table scan, acceptable for a rare officer act at this scale; recorded, no index added.
  - [x] 3.5 `rbac/permissions.ts` + `roles.ts` + their tests (AC9).
  - [x] 3.6 Tests: `number-role.spec.ts` (AC1 flipped legs; the route's member / live-dup / self-exclusion / fail-closed legs; KMS 3 + 1 + 0; no KMS before the
    pre-reads); `number-role-race.spec.ts` (AC11; the mutant); `number-role-order.test.ts` — a fifth block (I8), the "allowed appeal" block REWRITTEN on purpose (it expects `await assertStoredNumberNotAMembers(` in
    `decide`, which becomes `storedNumberHeldByMember`), and `field-worker/new-number-handlers.ts` added to its "no path takes `lockWorkerLogin(`" list; `new-number.spec.ts` (new: AC5, AC6 through the
    real verify / refresh routes, AC8, AC9's super admin (allowed) and the refused roles, idempotency); `field-worker-errors.test.ts` (the two codes); the identity-query-path fence green.

- [x] **Task 4 — contracts + OpenAPI** (AC3, AC12)
  - [x] 4.1 `dto.ts` (request; `awaits_new_number`; the response docstring), `enums.ts`, `index.ts`. Fixtures outside tsc that FAIL at runtime on the new
    required field ([[project_contracts_tests_outside_tsc]]): `packages/contracts/tests/field-workers.test.ts` (the appeal literal) and
    `apps/admin/tests/field-worker-lifecycle-client.test.ts` (`APPEAL`); also update the untyped `appeal()` / `listItem()` helpers in
    `field-worker-appeals.test.tsx`, `field-worker-undo.test.tsx`, `field-worker-review-regressions.test.tsx`.
  - [x] 4.2 `emit-openapi.ts` (AC12); emit; determinism; diff with anchors resolved.

- [x] **Task 5 — admin** (AC10)
  - [x] 5.1 `client.ts` `giveFieldWorkerNewNumber`; `derive.ts` `newNumberGuidance` (+ the interim case REMOVED); `i18n-en.ts` keys; `WorkerDetail.tsx`
    (`name`); `WorkerAppeals.tsx` (the row, the status region, `canRecord`); `NewNumberForm.tsx` (new); `AppealActions.tsx`; `AppealsPage.tsx`;
    `WorkerHistory.tsx`.
  - [x] 5.2 Tests (vitest + RTL, the existing field-worker test patterns): the form's every error on the field; the stale group re-reads both queries; the
    mismatch and empty checks send nothing; the dropped stale refusal; one key per attempt and the same key on retry; no `useMutation`; the success line
    survives both refetches; the decide branch for both hearers (with `fw.actions.tell` once); the Appeals page line; the history causes; the ratified line's
    existing pin reused.
  - [x] 5.3 `pnpm microcopy:check`; `pnpm --filter @twt/admin typecheck lint test`.

- [x] **Task 6 — verification** (AC13)
  - [x] 6.1 tsc in every touched package; ESLint per package cwd ([[project_eslint_config_per_package_cwd]]); the gates: microcopy, `db:check`, OpenAPI
    determinism, `access-wrapper-invariants`, `field-worker-state-invariant`, `field-worker-ending-appeal-invariant`; the apps/api unit suite (the fences live
    there — [[project_source_fence_lives_in_api_unit_suite]]). Friction-budget: NOT triggered (no `apps/mobile/` / `apps/public/` file — its declaration facet).
  - [x] 6.2 Live DB on a FRESH container (domain, api integration, RLS) — a domain red hides 8 packages: re-run the whole job
    ([[project_known_livedb_test_failures]]). `ci:local` once (ADR-0047 cl.2).
  - [x] 6.3 No admin browser launcher exists in the repo — jsdom evidence is said to be jsdom. Mobile: no change, no device pass. TalkBack: not applicable (`-568`).

- [x] **Task 7 — records at review** — story Change Log, File List, Completion Notes (what was mutated and what was not), ledger line; row → `review`.

- [x] **Task 8 — records at landing** (after the fast-forward, [[feedback_land_prs_by_fast_forward]])
  - [x] 8.1 Roster Row 64: a dated line — leg **(g) MET** (`13-3e` landed, PR / range / run ids); PQ1–PQ4's state in words (non-blocking). Row 26: the new
    route's cross-Pariwar `member_identities` read joins 13.3d-CR-D1's gap. Row 48 (i) (or wherever keys are tracked): the new key, B(3) for `pariwar_admin` and `super_admin` (`-573` Q3 B).
  - [x] 8.2 `epics.md` 13.3e "built"; `deferred-work.md`: KD items; Change Log; row → `done`; ledger.
    ⭐ DONE 2026-12-10, after the landing (PR #386, `5af5d54d..22fd678a`, 8 commits, `scripts/land.sh 386`; `ci.yml` on the PR tip, run 48484682075: 42/42; `main`'s own run for the push, 48488843235: success, 42/42 on attempt 1): roster Row 64 — (g) ✅ MET and the no-off-switch observation; Row 26 — the new caller of the cross-Pariwar member read; Row 48 (i) — the key for `pariwar_admin` and `super_admin`; `epics.md` — built; `deferred-work.md` — the landing section; this file — Status done, the Change Log; sprint-status — row `done`, ledger `2026-12-10c`.

## Dev Notes

### The note's contents — questions (PQ) and told lines (T) (Task 0.4 writes it from the TEMPLATE)

> ✅ **SENT and RULED 2026-12-09 (`-573`): Q1 A, Q2 A, Q3 B, Q4 A.** The text below is the plan as it was written — kept unedited.

- **PQ1 — an undo on a member's number (deferred-work 13.3d-PQ5; non-blocking).** Plain: *"A Pariwar Admin ends a worker by mistake; before it is put
  right, someone joins the Trust as a member on that worker's mobile number. The mistake cannot be undone today. Should someone be able to undo it by giving
  the worker a new number, as you allowed for an appeal?"* **The one fact that decides it:** an appeal now gives this exact remedy (`-571`), and a worker may
  appeal a mistaken ending (no time limit — `-465` Q2 A) — **except a worker whose one appeal on that ending was already REFUSED** (one per ending; and a
  Panel-refused ending can never be undone as a mistake — `-465` Q6 B): for them no route brings them back on their own record, only a new registration (a
  new code). Options: **(A)** keep the undo refused — the worker appeals (cost: a mistake the officer admits takes a hearing; for a PA's own ending the Panel
  hears it; the refused-appeal workers above have no way back on their record; and, as under C, the Pariwar Admin who heard and allowed a District Admin's
  ending also chooses the new number); **(B) BigDev's answer** — a Super Admin may undo the Pariwar Admin's mistaken ending by entering a new number on the
  same record (cost: changes who undoes, `-454` Q1 A; a Super Admin is outside the Pariwar's line; a new act and key, a new row); **(C)** the Pariwar Admin
  may undo with a new number, as for an appeal (cost: the officer who made the mistake also chooses the new number — as already happens under A after an
  appeal they hear). **Our reading: B** (BigDev's recorded answer, `-571`): a second officer above the Pariwar puts right the Pariwar Admin's own mistake —
  the reasons stated separably. Until ruled: the undo stays refused (`-571`).
- **PQ2 — what the worker gets on the new number (non-blocking).** Built default: nothing is sent; the officer is reminded "Tell the worker." (the undo's
  posture, 13.1f C7; `-465` Q3 A — option C, a text, was not taken there); an `active` worker signs in with the new number and sees their code in the app; a
  worker restored before their approval gets the one approval text, on the new number (F16). Options: (A) as built; (B) a text with their code to the new number
  at the save (cost: a second text in a worker's life — the "once ever" outbox changes, a migration, a new row; the text goes to a number not yet proven — the
  OTP at sign-in is the first proof). Our reading: A.
- **PQ3 — a super admin (non-blocking).** The fact: every key is held by a super admin by derivation, and the Panel accepted that for the four 13.1f keys
  (`-465` Q5 A); here the build REFUSES a super admin's grant at the route, to match "Pariwar Admin will be able to edit". Options: (A) as built — Pariwar
  Admin only; (B) a super admin too, as for the four 13.1f keys (cost: widens the ruled words; the refusal is removed — no other change). ⚠ Cross-check with
  PQ1 (B): a Super Admin undoing with a new number is a different act; answering PQ3 (A) does not stop PQ1 (B).
- **PQ4 — credit while an allowed appeal waits for a number (non-blocking; nothing is built).** Plain: *"An appeal is allowed, but the worker's number now
  belongs to a member, so they stay ended until the Pariwar Admin gives them a new number — which may be never (no second number). You ruled that teachers who
  join with a wrongly ended worker's code are held, and credited if the ending is undone — 'the worker loses nothing for an officer's mistake'. Are they
  credited from the day the appeal is allowed, or only once the new number is saved (and so never, if it is not)?"* Options with costs: (A) from the allowed
  date (the appeal found the ending wrong; credits may be paid to a worker who never comes back to work); (B) only once saved (matches the word "undone"; a worker
  without a second number never gets them — narrows "the worker loses nothing"). **Our reading: A** — the appeal found the ending wrong, and "the worker loses
  nothing for an officer's mistake" does not depend on whether they own a second phone number (a reading on who is paid: BigDev confirms it at Task 0.2,
  QE9, BEFORE the note is written). Owner of the build: the credit row (13.5 / 13.8).
- **T1 (told).** From the save, the worker's mobile number for the worker app is the new one; the old number no longer opens it (it takes its member to the
  member app as before); every saved sign-in of theirs is deleted, so a phone they were signed in on returns to the sign-in screen at its next renewal (when
  the app is next used; an access token already issued lasts at most 15 minutes). Run through §0 again at 0.4: it carries no who-is-told / who-acts / who-is-paid choice.
- Evidence (E3) quotes the code at the sending tip, labelled; E4 commands: the decide branch, rule (b′), the index policy, the global-grant refusal, the role
  holders — each must return results.

### Current state (what this story changes, what it must preserve)

- `decide`: today refuses `allowed` on a member's number (13.3d interim). **Changes** to I1's branch. **Preserve:** the order, ONE audit line, `refused` /
  `withdraw` with no decrypt, the hearer rules (`appeal_decider_is_ender`, the global-Panel refusal).
- `undo`: **unchanged** behaviour (I12); its admin line re-written.
- The undo core / projector undo arm: **extended** by one cause and an optional pair; every existing `ending_undone` projects exactly as today.
- Registration: **unchanged** (3 HMACs). The new route copies its NUMBER checks only.
- `field_worker_login_index`: one row per worker kept; UPDATE-able in `blind_index` only.
- Verify / signup/create / refresh / the session guard: **unchanged code**.
- The admin: the register page, the undo act, the appeals pages — preserved except the lines AC10 names.

### Errors (routes this row adds or edits)

| Route | Status / code | When |
|---|---|---|
| `POST …/field-workers/:id/new-number` | 400 `request.validation` | malformed body |
| | 422 `field_worker.mobile_invalid` | not a 10-digit Indian mobile |
| | 403 (no access) | the key is not held at the worker's district, or an unknown worker / another Pariwar's (as `fieldWorkerActWrite` documents) |
| | 404 `field_worker.not_found` | a lost race only (as `fieldWorkerActWrite` documents) |
| | 409 `field_worker.illegal_transition` | not `terminated` — incl. a second save after the first committed, and the loser of a race |
| | 409 `field_worker.ending_changed` / `authorization_stale` | stale version / district |
| | 409 `field_worker.new_number_not_awaited` (NEW) | a terminated worker with no allowed appeal on the current ending waiting for a number (a stale screen) |
| | 409 `field_worker.number_belongs_to_member` | the NEW number is a member's (audited, QE6) |
| | 409 `field_worker.mobile_already_registered` | another live worker of this Pariwar holds the NEW number (pre-read or 23505) |
| | 409 `idempotency_key_*` / 500 / 503 | the existing classes (I11) |
| `POST …/ending-appeals/:appealId/decide` | ⛔ 409 `number_belongs_to_member` any more | `allowed` on a member's number ⇒ 200, `worker: null` |
| `POST …/field-workers/:id/ending-appeals` (lodge) | 409 `field_worker.appeal_already_decided` | now also after an `allowed` on the same ending |

### Traps (TR)

- **TR1 — the officer's refusals are 409, never 403** (the console turns every 403 into "no access") — except the 403 that IS "no access" (the key not held).
- **TR2 — copy 0207's guard body, not 0200's or 0201's**; never edit an applied migration ([[project_append_only_guard_names_erasure_columns]]).
- **TR3 — two advisory locks in one path deadlock** (40P01) — ONE lock, the new number's.
- **TR4 — the identity-query-path fence** (`apps/api/tests/unit/field-worker-identity-query-path.test.ts`): the login tables may be named only under
  `apps/api/src/modules/auth/` and the listed `packages/domain/src` files (`field-worker/login-index.ts` is listed). ⛔ name them in `modules/field-worker/`.
- **TR5 — the domain cannot call `withCompensatingAudit`**; the audit wrapper is the API handler's.
- **TR6 — map the 23505 by constraint name AND cause**: on this path the conflicting number is the NEW one ⇒ `mobile_already_registered`.
- **TR7 — the service pool hides missing grants** (superuser in dev / CI): say "fails closed in production", ⛔ "works".
- **TR8 — `appeal_already_decided`'s English says "heard and refused"** — re-word it; grep the admin line too.
- **TR9 — the microcopy gate scans ALL `apps/admin/src/**`** — copy, test ids AND comments ([[project_microcopy_gate_scans_admin_code]]).
- **TR10 — a TanStack mutation keeps its variables** — the form calls the client directly.
- **TR11 — an absence after a rollback proves nothing** — every "nothing written" leg has a positive control in the same spec
  ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).
- **TR12 — markdown emphasis closes JSDoc**: `**cl.3**` contains `**/` ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR13 — curly apostrophes**: every `i18n-en.ts` value uses ’; write and scan non-ASCII with `python3 -I` ([[project_unicode_escapes_written_raw]]).
- **TR14 — vitest `-t` is a regex** — escape parens; require "1 failed" when proving a mutant ([[project_vitest_t_filter_regex_false_green]]).
- **TR15 — one clock** for DATE fixtures — read `today` from the DB ([[project_ist_vs_utc_test_date_window]]).
- **TR16 — `FieldWorkerLifecycleResult` carries no name / number / code** — the success line takes the name from `WorkerDetail`'s prop.
- **TR17 — two `state_event_version` columns**: I5 compares `field_workers.state_event_version` with `appeal.ending_event_version` — never the appeal's own
  `state_event_version`; write the join explicitly, ⛔ a correlated subquery with a same-named outer column ([[project_epic6_drizzle_correlated_subquery_bug]]).
- **TR18 — a revoked token reads as THEFT**: deleting is the posture (QE4); ⛔ `SET revoked_at` on this path.

### Carried to other owners (KD)

- **KD1 — row 13-1e (the eight-year scrub)**: copy **0235's** guard body; AND treat a worker with an `allowed` appeal waiting for a number like one with an
  OPEN appeal (no scrub) — this route never reads the old number (QE5), so a scrubbed record would otherwise be restorable. → deferred-work, owner 13-1e;
  dated lines on 13.3d-KD2, 13.1f C2 and the `epics.md` 13.1e POINTER (Task 0.5).
- **KD2 — credit (`-573` Q4 A, RULED)**: teachers who joined with the code are credited from the day the appeal is ALLOWED, whether or not the worker comes
  back; the credit row (13.5 / 13.8) builds it (an awaiting appeal: `state = 'allowed'`, `undone_event_id: null`) and recognises `appeal_allowed_new_number` as
  an undo on appeal. → deferred-work `13.3e-KD2`.
- **KD3 — PQ1–PQ4 RULED** (`-573`): Q1 A (nothing to build — the undo stays refused), Q2 A (as built), Q3 B (this story, v1.3), Q4 A (KD2). No new row.
- **KD4 — Row 26 / 13.3d-CR-D1**: the new route's cross-Pariwar member read in production.
- **KD5 — a pre-13.3a worker with no index row** (13.3d-CR-D2): `replaceLoginIndex` INSERTs when none exists; a race with the backfill's INSERT gives an
  unmapped PK 23505 → 500, fail closed (recorded).
- **KD6 — the returning-worker link and `previous_endings_shown`** key on the stored per-Pariwar index: after a save the NEW number surfaces this record if it
  is ended again. Recorded, not changed.
- **KD7 — a wrong new number has no correction route** (QE8 reduces it; the identity is immutable again after the save) — only an ending and a new
  registration. Recorded.
- **KD8 — QE5's premise** is reopened by 13.3d-KD3 (a member "change mobile", AR-24).

### Previous-story and git intelligence

- 13.3d (PR #385; `c1affbe5`, `5dd23cc1`, `812c0987`; records `5af5d54d`): the member check, the lock, the per-path order pin, the race spec that holds the lock
  through `lockNumberRole` and waits on `pg_locks`, the DELIBERATE blocks in `member-number-check.ts`, the admin `BY_CODE` / `actGuidance` / `appealGuidance`
  pattern. Its reviews found tests that could not fail, an over-claimed "proven RED", records ahead of evidence — list what was NOT mutated.
- 13.1f (undo / appeal): the undo core, AD9, `lockAppealForDecision`, the supersede-on-undo, the one-open-appeal unique index, "Tell the worker.", the
  2026-11-17 browser pass that found outcome lines never seen (held outside the rows since).
- 13.3a: the login index written at registration for every state; the backfill (inserts only).
- 13.1 QE15: the deferred "profile_corrected" idea — not built (the name stays immutable; the number only on the restoring write).

### Latest technical information

No new library or version. PostgreSQL 16 (CI 16.16, local may be 16.14 — [[project_pg1616_leakproof_cast_index_qual]]): column-level `GRANT UPDATE (col)` and
per-command RLS policies as in 0207; `pg_advisory_xact_lock(hashtext(…))` as in 13.3d. Zod `.nullable()` keeps the key required; `.optional()` admits absence —
the stored-event compatibility rests on that difference.

### Testing standards

Vitest everywhere; live-DB specs against a FRESH PostgreSQL 16.16 container with its own `DATABASE_URL` (never `:5432`, never the shared `twt-test-pg`;
[[project_prepush_hook_inherits_5432]]); heavy domain legs need their own time budget (the 5 s default — [[project_ci_flakes_seen_2026_12_02]]); clock ties:
compare in SQL ([[project_db_clock_ordering_tests_tie]]); row-lock races: walk the blocking chain ([[project_row_lock_waiters_need_recursive_blocking_walk]]);
test-only DDL on a `pg_temp` clone ([[project_test_only_ddl_use_pg_temp_clone]]). Admin: jsdom + RTL; jsdom keeps focus on a disabled button
([[project_jsdom_disabled_button_keeps_focus]]). Every "proven RED" names the mutant run.

### Project Structure Notes

- New files: `packages/domain/migrations/0235_field-worker-new-number-after-appeal.sql`; `apps/api/src/modules/field-worker/new-number-handlers.ts`;
  `apps/admin/src/modules/field-workers/NewNumberForm.tsx`; `apps/api/tests/integration/field-worker/new-number.spec.ts`.
- No `project-context.md` exists in the repo (searched 2026-12-09); the rules above come from 13.3d's Dev Notes and the memory index.
- Module boundary: `modules/field-worker/` may import `auth/shared/number-role-lock.js` (13.3d) and the delete helper from
  `auth/field-worker/field-worker-auth.repo.js` — no fence forbids the import; the fence forbids NAMING the tables.

### References

- `.decision-log.md`: `2026-12-09-571` (items 2–5, Supersedes, Not covered, Policy meaning, BigDev's readings), `-570` item 1, `-569` items 4–6, `-559` (ii) /
  (iv), `-465` Q1 B / Q2 A / Q3 A / Q5 A / Q6 B / Q7 A and "Not asked here", `-464` AD2 / AD4 / AD8 / AD9 / AD10, `-454` Q1 A, `-557` items 1–2, `-561` item
  1, `-059` B(3), `-568`.
- `_bmad-output/planning-artifacts/epics.md` "Story 13.3e" and the 13.1e POINTER; `trustee-panel-routing-note-2026-12-09-13-3d-worker-member-number-reach.md`
  (Q2 as put, the ruling block); `trustee-panel-routing-note-TEMPLATE.md`.
- `_bmad-output/implementation-artifacts/13-3d-field-worker-and-member-different-numbers.md` (Names, F5–F23, QD3–QD5, I9, AC5–AC6, TR1–TR16);
  `13-1f-…` (AD9, AC6, AC16); `13-1-…` (QE15); `13-1b-…` (the outbox).
- `docs/launch-gate-inventory/inventory-roster.md` Row 64 (legs (e) MET, (f) MET, (g)), Row 26, Row 48 (i), Row 52.
- `_bmad-output/implementation-artifacts/deferred-work.md`: `13.3d-PQ5`, `13.3d-KD2`, `13.3d-KD3`, `13.3d-CR-D1`, `-D2`, 13.1f C2 / C7.

## Dev Agent Record

### Agent Model Used

Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 13.3e`, 2026-12-10.

### Debug Log References

- Live DB: a FRESH `postgres:16.16-alpine` on :5434 (own container, `twt_dev`), migrated by `pnpm db:migrate`; recreated fresh before `ci:local`.
- Fixes made while building (each red was a fixture, not the code): an activation fixture needed `approved_by_display` (`field_workers_approved_by_state`);
  a stale-version leg used `v - 1` (= 1, refused by the pure guard) → `v + 1`; an `allowed` re-decide leg matched an error text → its class.
- `apps/api` `tsc` at the default heap OOMs (known) — run through the package's 4 GB `typecheck` script.

### Completion Notes List

- v1.0 (create-story, 2026-12-09): Ultimate context engine analysis completed — comprehensive developer guide created.
- v1.1 (validate, 2026-12-09): three fresh verifiers; every HIGH re-read by hand; BigDev's four answers applied.
- v1.2 (2026-12-09): a fresh review of the v1.1 patch, every finding applied. QE1–QE9 OPEN (Task 0.2); the Panel note PLANNED (PQ1–PQ4, T1), not written,
  not sent.
- Task 0.2 (2026-12-09): QE1–QE9 answered, every one (A) — see the QE section.
- Task 0.3 (2026-12-09): `2026-12-09-572` committed ALONE as `9a08af84`.
- Task 0.4 (2026-12-09): the note WRITTEN — `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-09-13-3e-new-number-open-points.md`
  (Q1–Q4 = PQ1–PQ4, T1); E4 run at writing, all results; BigDev read it (*"note read"*, no change). SENT 2026-12-09 (channel and time not recorded; the
  text = `3f54264b`) and RULED: `2026-12-09-573` committed ALONE as `c5339d34` — Q1 A, Q2 A, Q3 B, Q4 A.
- Task 0.5 (2026-12-09): `deferred-work.md` — `13.3d-PQ5` Closed by `-573` Q1 A; dated lines on `13.3d-KD2` and `13.1f C2`; NEW `13.3e-KD1` (row 13-1e) and
  `13.3e-KD2` (the credit rows); the `epics.md` 13.1e POINTER and a 13.3e create-story annotation; ledger `2026-12-09aa`.
- v1.3 (2026-12-09): Q3 B applied — the global-grant refusal and its 403 REMOVED (C6, Names, AC4, AC9, AC12, I10, TR1, the Errors table, Tasks 2.3 / 3.6 / 8.1).
- **Task 0.1 (2026-12-10):** `git fetch origin` — `origin/main` = `5af5d54d` (the baseline; no sibling code moved); 0235 free on every ref; decisions newest
  `-573` (next ≥ `-574`); catalog 68 / 102; capability bar `count: 8`. No sibling changed `decide`, the undo core, 0207's guard or the login index.
- **Built (Tasks 1–5), as the story names them:** migration 0235 (0207's guard body + rule (b′); `GRANT UPDATE (blind_index)` + the UPDATE policy; journal
  idx 235); QE1 A (`undone_event_id` nullable + optional `restore` + the both-ways refinement — Allowed schema ONLY); QE2 A (third cause, `give_new_number`
  in the undo keys, the trigger enum, the THREE-arm refinement; contracts tuple); `allowFieldWorkerEndingAppealAwaitingNumber` and
  `restoreFieldWorkerOnNewNumber` (refusal order: not terminated → version → not awaited); `newMobile` threaded command → `runLockedTransition` →
  projector (required for the cause, refused elsewhere; the number writer nested in the undo writer; the 23505 → `mobile_already_registered` for this
  cause); `replaceLoginIndex` (UPDATE, INSERT if none); I5's ONE predicate in a new module `ending-appeal-awaits.ts` used by all four reads, the pre-read
  (`getAppealAwaitingNewNumber`) and the command's locked re-check; I7 in the lodge command (`countDecidedAppealsOfEnding`), the lodge handler, the
  eligible SQL and `canRecord`; `storedNumberHeldByMember` (the undo's assert calls it); `decide`'s branch; the new route + handler (AC4's order);
  `deleteAllWorkerRefreshTokens` (keyed by worker AND Pariwar); the key (catalog 69 / 103, `pariwar_admin` + derived super_admin); the new error code;
  contracts + OpenAPI; the admin form, guidance, copy, panel, Appeals-page line, decide branch, history `Record`; 13.3d's interim REMOVED.
- **Departures, recorded:** (1) the new-number form's two fields are NOT held while it saves — the register page's posture, so the story's `mobileRef`
  guard is reachable (with the fields held the guard could never fire); (2) `deleteAllWorkerRefreshTokens` also filters by `pariwar_id`, and the 0232
  policy note's path list now names this FOURTH path (re-examine triggers (a)/(b)); (3) the new-number refused line's locator is `field_worker/<id>`
  (registration's is `field_worker_registration` — there is a worker here); (4) the API pre-read reuses `getFieldWorker` (no new read).
- **Changed ON PURPOSE (AC13's named exceptions):** `schema-trigger.spec.ts` — three 0207 legs that changed a mobile column now expect rule (b′)'s text
  (still refused) + a name-column twin keeps (b)'s; `field-worker-login-index-policy-regression.spec.ts` — UPDATE policy + `blind_index` column grant;
  `undo.spec.ts` — the exported-functions pin gains the two 13.3e commands; `number-role.spec.ts` AC6 leg and `number-role-race.spec.ts` "signup first"
  leg rewritten to the recorded-allowed outcome; `number-role-order.test.ts` — the "allowed appeal" block rewritten, a fifth block, the officer-check
  slice end, `new-number-handlers.ts` added to the `lockWorkerLogin(` list; admin `field-worker-derive.test.ts` / `field-worker-appeals.test.tsx` 13.3d
  pins rewritten; appeal fixtures gain `awaits_new_number` (contracts, admin client, appeals, undo, review-regressions); `field-worker-errors.test.ts`.
- **Verified (2026-12-10):** domain unit 351 + new legs, RBAC 336; domain live field-worker + RLS 1811 → new spec 19; API unit 1361 (fences incl.);
  API live field-worker + worker sign-in 25 files / 341; contracts 1944; events 43; admin 2705 (118 files); typecheck + lint per package (domain, api,
  contracts, events, admin) clean; gates: microcopy, `drizzle-kit check`, OpenAPI emit + determinism (diff read with aliases RESOLVED: exactly the new
  route, `awaits_new_number`, the third cause, decide/lodge wording, decide's 409 list), access-wrapper, field-worker-state, field-worker-ending-appeal,
  friction (not triggered). **`ci:local` on a FRESH :5434 container: PASSED, 42/42 jobs, integration-tests included — ONE run, green on its first attempt.**
  The exact-tip `ci.yml` run is owed at landing.
- **Mutants run (each RED on the named legs, each file restored byte for byte):** M1 the I5 predicate without its ending-version term → BOTH the read leg
  and the command leg (AC3); M7a/M7b I7 counting `refused` only in the lock / the eligible SQL → the AC8 leg; M2 no `replaceLoginIndex` → 4 legs (AC5
  index, AC6 ×2, the race "new number first … never both"); M6 no session delete → AC6 "minted before"; M6b `SET revoked_at` instead of DELETE → the same
  leg (fails at the row count, before the `reuse_revoked` assertion); **M3 the new-number path's member read WITHOUT the number-role lock → the five
  number-lock race legs RED — by the harness's "queued on the lock" wait timing out, NOT by an observed double role** (the row-lock leg, which does not use
  that lock, stays green as it should); M8 `decide` restoring regardless → AC6→AC1 leg; M9 the projector never setting the number writer → 13 domain legs
  (0235 (b′) refuses); M10 the 23505 mapped to "registered again" → TR6 leg; admin A1 no `mobileRef` guard, A2 no stale re-read, A3 success re-reads
  neither lists nor log, A4 the success line keyed by the ending version, A5 decide ignoring `awaits_new_number` → each its leg.
- **NOT mutated / NOT covered (say so):** 0235's SQL directly (only via M9 and the AC7 legs); the RLS UPDATE policy (no weakened-policy clone); the
  KMS-count, fail-closed, idempotency-replay, super-admin and refused-role legs; AC2 schema legs; the number-role-order source pins; the history `Record`.
  ⚠ I2's "any failure rolls ALL of it back" is shown for a projector failure (TR6, domain, with its control) — a failure INJECTED after the restore inside
  `mutate` (the index replace or the session delete) is not tested. ⚠ F23 / Row 26: the member read crosses Pariwars on the service pool — dev / CI run as
  superuser, so "works" here means fails CLOSED in production until Row 26 closes. No browser pass (jsdom evidence is jsdom); mobile untouched; TalkBack
  not applicable (`-568`).
- **Owed at landing (Task 8):** roster Row 64 (g) MET line, Row 26 note, the key's Row 48 line, `epics.md`, deferred-work KD items, row → done.

### File List

New:
- `packages/domain/migrations/0235_field-worker-new-number-after-appeal.sql`
- `packages/domain/src/field-worker/ending-appeal-awaits.ts`
- `packages/domain/tests/integration/field-worker/new-number.spec.ts`
- `apps/api/src/modules/field-worker/new-number-handlers.ts`
- `apps/api/tests/integration/field-worker/new-number.spec.ts`
- `apps/admin/src/modules/field-workers/NewNumberForm.tsx`
- `apps/admin/tests/field-worker-new-number.test.tsx`

Modified — source:
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/field-worker/{commands,ending-appeal-commands,ending-appeal-events,ending-appeal-lock,ending-appeal-read,errors,events,login-index,project,read}.ts`
- `packages/domain/src/policies/field-worker-login-rls.ts`
- `packages/domain/src/rbac/{permissions,roles}.ts`
- `packages/events/src/registry.ts`
- `packages/contracts/src/field-workers/{dto,enums,index}.ts`, `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml`
- `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts`
- `apps/api/src/modules/field-worker/{ending-appeal-handlers,errors,member-number-check,routes}.ts`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/modules/field-workers/{AppealActions,AppealsPage,WorkerAppeals,WorkerDetail,WorkerHistory}.tsx`, `derive.ts`, `i18n-en.ts`

Modified — tests (the on-purpose edits are named in Completion Notes):
- `packages/domain/tests/field-worker/{ending-appeal-events,events}.test.ts`, `packages/domain/tests/rbac/{permissions,roles}.test.ts`
- `packages/domain/tests/integration/field-worker/{schema-trigger,undo}.spec.ts`, `packages/domain/tests/integration/rls/field-worker-login-index-policy-regression.spec.ts`
- `packages/contracts/tests/field-workers.test.ts`
- `apps/api/tests/unit/{field-worker-errors,number-role-order}.test.ts`
- `apps/api/tests/integration/field-worker/{_registration-harness.ts,number-role.spec.ts,number-role-race.spec.ts}`
- `apps/admin/tests/{field-worker-appeals,field-worker-undo,field-worker-review-regressions}.test.tsx`, `apps/admin/tests/{field-worker-derive,field-worker-lifecycle-client}.test.ts`

Records:
- `_bmad-output/implementation-artifacts/13-3e-field-worker-number-change-after-allowed-appeal.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Review Findings

**2026-12-10 — bmad-code-review (Blind Hunter + Edge Case Hunter + Acceptance Auditor), CHUNKED by layer at BigDev's request (a domain / DB / migration / events; b API / contracts / OpenAPI; c admin UI; d tests), HEAD `e83c94cf`, baseline `5af5d54d` (= `origin/main` after a fetch; merge-base equal).** Each chunk ran the three layers in parallel, strictly read-only; no layer failed. Every finding below was re-read at its call site before rating (severity is the triager's, not the subagents'). The findings below were written BEFORE any patch; the patches were applied afterwards (see the Summary and each item).

**Panel-routing gate (template §0) applied; nothing routed.** No finding is about what the Trust discloses about a person, what it owes a member / family / nominee, a legal or consent basis, or two ratified clauses that conflict. The Auditor found NO AC violation and NO ratified-decision contradiction in chunks a–c; `-573` Q3 B (a super admin too; the global-grant refusal and its 403 REMOVED) is honoured in the code and the OpenAPI. The 403 line "Only a Pariwar Admin can give a worker a new mobile number." under-states `-573` Q3 B, but AC10 fixes that exact string — recorded as a defer (the story owner's call), not routed.

**Load-bearing-invariant checklist (AI-6-5), verdicts for the families the diff touches.** 1 state-machine totality: covered by test + construction. 2 concurrency / idempotency: covered by test (both interleavings forced; the M3 lock-removed mutant goes RED only through the harness's "queued on the lock" timeout — disclosed in the Completion Notes). **3 tenant / actor boundary: REAL GAP — P1, P2 below.** 4 event payload completeness: covered by test. **5 DB-level backstops: partly — P5.** 6 projection: covered by construction (the 200 and the DTOs carry no name / number / code; pinned). 8 audit-after-mutation: covered, with **P3** (I2 atomicity after the restore) and **P6** (I9 hash) open. 9 deliberate-vs-oversight: covered by construction (the stale re-examine wording is P15). 10 closure honesty: honest (the notes list what was NOT mutated). 11 policy meaning: covered. **12 cross-member ownership: (b) no scoping control — P4.** 13: not applicable to the RN rules; the admin analogue — P11.

**Dismissed (≈66 across the four chunks, recorded so they are not re-found).** Chunk a (20): the login-index `UPDATE` grant and the writer-GUC "attack surface" are ratified design (`-572` QE3, the existing writer pattern); non-empty-string checks and "no proof of possession of the number" are `-573` Q2 A (the officer tells the worker); `assertAppealActorKind` with the new key resolves to `operator` for every non-Panel key; `field_worker_refresh_tokens` DOES grant DELETE to `twt_app` (0232:71); the INNER JOIN cannot drop an appeal (`field_worker_ending_appeals_worker_fk` is NO ACTION); `undone_event_id` has no SQL column; `rowCount` is a number for an UPDATE; a second appeal blocked on an allowed-awaiting appeal is I7 and `-571`. Chunk b (14): the member-number "oracle" is registration's own (and the write routes carry no per-route rate limit anywhere); the decide handler's stored-number read before the command is 13.3d's own order; no import cycle (only `routes.ts` imports `new-number-handlers`); the 404 text matches `errors.ts:96`; the login hash has no UNIQUE (0232); no separation-of-duties rule exists in `-571` / `-573`; the audit actor kind is `operator` by design. Chunk c (12): `authorization_stale` going to the panel is AC10's own mapping; "is back" cannot be reached for `terminated`; `awaits_new_number` is required and zod-parsed; `attemptKey`'s signature is local and the key random (no number in a header); all five borrowed copy keys exist; a >64-character paste and "type it twice" pasting the same wrong number are the accepted QE8 level. Chunk d (≈20): duplicates across the three layers; rule (b′)'s `undo writer` / `NEW.current_state` arms are shadowed by (t′) (both layers say so — equivalent, no behaviour); the HTTP `authorization_stale` pre-read is redundant with the command's own check; a stale-version-with-no-appeal combination has no user-visible difference (both map to `stale`).

#### Patches — chunk (d), the tests (read against the code they cover)

- [x] [Review][Patch] **MEDIUM** (family 3 — REAL GAP) — `POST …/new-number` has NO per-route denial set over HTTP. The only denial test is `apps/api/tests/integration/field-worker/new-number.spec.ts:379-398` (district / trustee / block admin ⇒ 403, super admin ⇒ 200). Absent: no session ⇒ 401; another Pariwar's admin ⇒ 404; another Pariwar's REAL worker id under this path (the unknown-worker 403, that worker untouched, the same answer as a random id); a worker-app / non-admin token; and "no event, no audit line" on each denial. The 13.1f precedent is the "R3-19 denial" leg (`undo-appeal.spec.ts:93`, `lifecycle.spec.ts:408`): a swapped key or a dropped `perWorker` hook on this route would pass every other route's tests. Raised independently by all three layers. ⭐ **APPLIED 2026-12-10:** `new-number.spec.ts` "R3-19 denial" — no session 401, another Pariwar's admin 404, a role without the key 403, a District Admin of another district 403, a worker-app Bearer token 401, another Pariwar's REAL worker id = the unknown-worker 403 (same code, that worker untouched), each with no event / no audit line / no keyed hash or seal (spies scoped per request); CONTROL: the right officer 200. MUTANT RED: the route with its worker LOADER dropped (hard-coded district) — every happy path stayed green, only this leg failed.
- [x] [Review][Patch] **MEDIUM** (family 3; AC17's "guard (0) on every act") — the two new commands have NO DB-free guard-(0) matrix and NO statement-order pin. `packages/domain/tests/field-worker/commands-guards.test.ts` is untouched: its `acts` array lists undo, lodge, refuse, withdraw and allow only, so a `system` / `member` actor, a null or empty `actorId`, a literal authorization, a wrong dimension or another Pariwar's result reaching `restoreFieldWorkerOnNewNumber` / `allowFieldWorkerEndingAppealAwaitingNumber` is never exercised, and deleting `assertFieldWorkerActor` (`commands.ts:1025`) or the `expectedEndingVersion < 2` guard (`:1030`) turns nothing red. Nothing pins that the restore takes the worker row lock and reads the awaiting appeal BEFORE `runLockedTransition`'s SAVEPOINT (a header comment says so; the stub classifier at `:105` has no `NUMBER ON` / `NUMBER OFF` class, so the nested writer order GUARD ON → UNDO ON → NUMBER ON → UPDATE → NUMBER OFF → UNDO OFF → GUARD OFF is unpinned). The awaiting command's "ending not current ⇒ `FieldWorkerProjectorInputError`" corrupt guard has no leg either (the existing `commands-guards.test.ts:1072` leg covers `allowFieldWorkerEndingAppeal` only). ⭐ **APPLIED 2026-12-10:** `commands-guards.test.ts` — a NUMBER ON / NUMBER OFF and an AWAITING APPEAL class in the stub; the restore's statement order (LOCK → AWAITING APPEAL before the SAVEPOINT; GUARD ON → UNDO ON → NUMBER ON → UPDATE → NUMBER OFF → UNDO OFF → GUARD OFF); its check order (not terminated BEATS stale version BEATS not awaited, each stopping before the savepoint); a 19-case guard-(0) matrix (nothing sent); the awaiting allow touches the appeal ALONE, its corrupt-ending guard, and its guard (0). MUTANTS RED: no expected-version guard, version check before the state check, no awaiting check, no corrupt-ending guard, the null guard reverted, the projector never setting the number writer. ⚠ NOT proven: deleting `assertFieldWorkerActor` in the restore turns nothing red — `verifiedSnapshot` (actor-id mismatch) and `assertAppealActorKind` (kind) already refuse every actor tamper, so that guard is defence in depth the matrix cannot isolate.
- [x] [Review][Patch] **MEDIUM** (I2 — "any failure rolls ALL of it back, positive control in the same spec"; disclosed in the notes) — no test makes `replaceLoginIndex` or `deleteAllWorkerRefreshTokens` fail AFTER the restore and shows the worker still `terminated`, no `ending_undone`, the old index row and tokens intact, and the `give_new_number_rolled_back` twin written. The only injected failure is the projector's 23505 (TR6). Precedent: `apps/api/tests/integration/field-worker/login-index-atomicity.spec.ts` (13.3a "both or neither"). ⭐ **APPLIED 2026-12-10:** `new-number.spec.ts` "atomicity and scoping" — a `vi.mock` pass-through (the 13.3a shape) injects a failure into `replaceLoginIndex`, and separately into `deleteAllWorkerRefreshTokens`, AFTER the restore: 500, the worker still terminated, no `ending_undone`, the OLD number on the row and the OLD sign-in row, the saved sign-ins still there, the appeal still waiting, the `give_new_number_rolled_back` twin; CONTROL: the next attempt lands. MUTANTS RED: COMMIT before the index replace; no index replace.
- [x] [Review][Patch] **MEDIUM** (family 12(b)) — the refresh-token DELETE's scoping has no control. `field_worker_refresh_tokens` is `USING (true)`, so the `WHERE field_worker_id = $1 AND pariwar_id = $2` (`field-worker-auth.repo.ts:297`) is the ONLY fence; the tests assert only that THIS worker's rows are gone (`new-number.spec.ts:409-438`). Seed a second worker's and another Pariwar's token and assert they survive: a WHERE-less or wrongly keyed DELETE would log out every field worker and stay green. ⭐ **APPLIED 2026-12-10:** the same spec — a second worker of the same Pariwar and a worker of another Pariwar each hold a real saved sign-in; after the save only THIS worker's are gone. MUTANT RED: the DELETE without its worker filter. ⚠ The `pariwar_id` half of the WHERE is not isolable (worker ids are UUIDs; a cross-Pariwar id collision cannot be constructed) — not mutated.
- [x] [Review][Patch] **MEDIUM** (family 5; the spec's own INSERT precedent) — the new `field_worker_login_index` UPDATE policy has no fail-closed or weakened-policy legs (`field-worker-login-index-policy-regression.spec.ts:99-130` covers own-Pariwar / foreign-Pariwar / the column refusals / DELETE only). The INSERT policy has NULL-scope and empty-scope legs plus "the NULL leg BITES" (`weakenedPolicyAdmits`). The policy is fail-closed today by construction (`pariwar_id = nullif(current_setting(…),'')::uuid`); a weakened one would let `twt_app` repoint any worker's sign-in hash. Disclosed in the notes as not mutated. ⭐ **APPLIED 2026-12-10:** `field-worker-login-index-policy-regression.spec.ts` — the REAL UPDATE policy's expressions are read from `pg_policies` and re-created on a `pg_temp` clone WITH a row and a permissive SELECT policy: NULL scope, empty scope and another Pariwar's scope touch 0 rows, its own touches 1; and the same harness on a clone WEAKENED with `… OR current_setting(…) IS NULL` touches the row under NULL (the leg bites). The real policy itself was not altered to prove it.
- [x] [Review][Patch] **MEDIUM** (I9) — nothing asserts the audit `request_payload_hash` of the new route omits the number. `new-number.spec.ts:67` selects it and the tests map only `[action, resource_locator]`; `payloadHash({… mobile: pre.e164})` at `new-number-handlers.ts:91` / `:116` would keep every test green, and a hash of a 10-digit number is brute-forceable. The audit row's `actor_role` (super_admin vs pariwar_admin) and `actor_id` are not asserted either (the super-admin leg asserts the event payload's `authorization.role`). The test title at `:285` ("no number, no hash") over-claims. ⭐ **APPLIED 2026-12-10:** the I9 leg — the audit line's `request_payload_hash` EQUALS `payloadHash` of the three ids (and moves when the number, either of its forms or either keyed hash is added), `actor_id` / `actor_role` are the officer's (a super admin's is `super_admin`); the member-refusal line's hash equals `payloadHash({ pariwar_id, field_worker_id, refused: 'member_number' })`. MUTANTS RED: the number in the new-number hash; the number in the refusal hash; the audit role hard-coded.
- [x] [Review][Patch] **MEDIUM** (AC3) — AC3's "a source pin shows the read and the command import the SAME export" is absent; only behavioural legs exist (`packages/domain/tests/integration/field-worker/new-number.spec.ts` READ leg ~`:223` and COMMAND leg). A divergent inline copy of the predicate in `pageFieldWorkerEndingAppeals` or `listFieldWorkerEndingAppealsOf` (say, one that drops the ending-version term) turns no test red. Pin that `ending-appeal-read.ts` and `ending-appeal-awaits.ts` import `awaitsNewNumberPredicate` and no other `state_event_version = ending_event_version` literal exists. ⭐ **APPLIED 2026-12-10:** NEW `packages/domain/tests/field-worker/new-number-surface.test.ts` (DB-free) — the predicate's text pinned (three dimensions); `ending-appeal-read.ts` uses it twice and imports it from the one module; `commands.ts` re-checks only through `appealAwaitingNewNumberLocked`; the locked re-check is built from it; NO other file under `src/` carries an `allowed` + `terminated` expression; the barrel exposes `restoreFieldWorkerOnNewNumber`, `allowFieldWorkerEndingAppealAwaitingNumber`, `replaceLoginIndex`, `insertLoginIndex`, `getAppealAwaitingNewNumber` and NOT the predicate, the locked re-check or any undo core. MUTANTS RED: an inline copy dropping the version term; the predicate losing the term; the barrel re-exporting the module; the command naming the predicate.
- [x] [Review][Patch] **LOW** (test strength — one bundle, each item re-read) — (1) vacuous "untouched" comparisons: `number-role.spec.ts:693` / `:701` compares `field_worker_refresh_tokens` before / after on a worker who never signed in (`[] == []`; the INDEX half is fine there — the API registers a real row); `packages/domain/tests/integration/field-worker/new-number.spec.ts:172-176` compares an index that is `[]` in the domain harness. Seed a token (sign the worker in) and an index row first. (2) `ending-appeal-events.test.ts:180-183` ("the KEY stays required — `.nullable()`, never `.optional()`") passes identically under `.optional()` (the refinement refuses an `undefined` id when `restore` is set); the discriminating case is a stored-shape allowed payload (uuid id, NO `restore`) with the key deleted. (3) the projector "sealed pair" legs have no positive control (`undoIn` + the pair accepted) and assert only `toBeInstanceOf(FieldWorkerProjectorInputError)`. (4) "stale version ⇒ `EndingChanged` (before the appeal check)" runs with the appeal waiting, so reversing the two checks stays green (the API spec pins the order). (5) the I11 legs assert only `statusCode 500`. (6) AC8's API leg has no "listed before the appeal" control for the eligible list; the admin "Record an appeal hidden" leg has no positive control (and AC8's admin "restored then ended again ⇒ visible" leg is absent). (7) "sign-in follows the number" never asserts the OLD number no longer opens the worker app. (8) the `lodge` handler's own `allowed` arm (`ending-appeal-handlers.ts:132`) is not distinguishable from the domain's 409 (assert no intent line / no `_rolled_back` twin). (9) the number writer's `finally` reset (`project.ts:510`) is unobserved — no test shows a direct mobile UPDATE in the same transaction is refused again after a restore. (10) the barrel-keys test (`undo.spec.ts:326-352`, inside `describe.skipIf(!hasDatabase)`) lists the two commands but not `replaceLoginIndex` or `getAppealAwaitingNewNumber`. (11) I6 — nothing pins `assertNumberFree` still refuses `allowed` (409 `number_registered_again`) when a member ALSO holds the number. (12) `GiveFieldWorkerNewNumberRequest` is pinned only on the failing side (65 characters); add exactly 64 and empty. (13) the TR10 source pin (`/useMutation\s*\(/`) is bypassable by a generic call or an alias; `toMatch(/api\.giveFieldWorkerNewNumber\(/)` is satisfied by a comment. (14) `number-role-order.test.ts` slices by `indexOf` with no assert that the anchors were found. ⭐ **APPLIED 2026-12-10:** `NewNumberForm.tsx` — both inputs `readOnly={busy}` (the in-flight guard and the stale-answer guard stay); a test holds the form mid-save, shows both fields read-only and a double press sending nothing, and that a refusal returns the fields. MUTANTS RED: no `readOnly` (on the FIRST input only — the second input's `readOnly` is not separately mutated); no in-flight guard.
- [x] [Review][Patch] **LOW** (comments / titles that claim more than the body does) — the title "…a restored worker ended AGAIN does not make the old allowed appeal await (TR17)" (domain `new-number.spec.ts`) ends before any restore; the comment "a mutant of `awaitsNewNumberPredicate` must turn BOTH of the next two legs RED" shows no mutation run ([[feedback_say_proven_red_only_for_legs_actually_mutated]]); `expect(lodge(v1)).resolves.toBeDefined()` asserts only "does not throw"; the four refusals share one transaction with no savepoint and check only `current_state`. ⭐ **APPLIED 2026-12-10:** (1) number-role.spec decide-awaiting: the worker now SIGNS IN while active (a real saved sign-in, asserted non-empty, plus the one index row) — the domain AC1 test seeds its index row with `insertLoginIndex` and asserts it first; (2) `ending-appeal-events.test.ts`: the discriminating stored-shape-without-the-key leg (the Blind Hunter's claim was PARTLY wrong — an older leg already failed under `.optional()`; both now do); (3)(4) the projector legs: the payloads were MALFORMED (the suspend trigger string was wrong, so the old refusal was a schema failure, not the pair) — fixed, each refusal asserts ITS message, and there are positive controls (the same suspend without the pair; the same undo with it); the stale-version-with-NO-appeal ORDER leg; (5) the I11 legs assert the injected failure was reached; (6) AC8: the eligible list has its listed-before control, the admin has "Record an appeal" visible after restored-and-ended-again; (7) the OLD number no longer opens the worker app; (8) the lodge handler's `allowed` arm — no intent line, no twin; (9) the number writer is OFF again after a restore (an ended worker's number cannot change with the other two writers on; CONTROL with it on); (10) the barrel surface; (11) I6 — a live registration refuses `allowed` even when a member also holds the number; (12) the contract bound at 64 / 65 / empty; (13) TR10 pin with comments stripped and any mention of the hook; (14) the slice anchors asserted found. MUTANTS RED for (1) the sessions (the decide deleting them) and the index (the decide rewriting it), (2) `.optional()`, (3) the pair accepted on any event / a restore without it, (4) the appeal check before the version check, (8) the lodge pre-check without its `allowed` arm, (9) the number writer never reset, (10) the barrel re-exporting the predicate module, (11) no `assertNumberFree`, (12) `max(10)`, (14) a renamed end anchor. NOT mutated (written and passing, but never shown to fail): (5) the I11 reached-assertions, (6) the eligible-list control and the admin "Record an appeal" control, (7) the old-number leg, (13) the TR10 pin, and the "decrypts nothing" positive control.

#### Patches — chunk (c), the admin UI

- [x] [Review][Patch] **MEDIUM** — both inputs stay editable while the save is in flight (`NewNumberForm.tsx:80, 103, 126-131`). Type A twice, press Save, change both fields to B while the request is out, press Save again: the second press returns silently at the `inFlight` guard, A saves, the form unmounts, and the worker is restored on the typed-then-abandoned number with no correction route (QE8's own reason for typing it twice; `done.*` names no number). Fix: `readOnly={busy}` on both inputs (the `mobileRef` stale-answer guard can stay). Needs its own test, and a mutant. ⭐ **APPLIED 2026-12-10:** the title that ended before its claim; the "mutant" comment (now true — the predicate without its version term turns both legs RED, and the static half is the surface test); `resolves.toBeDefined()` replaced by the appeal's state and ending version; the four refusals compare row, stream and number before and after; the eagerly started promises are started inside `caught`.
- [x] [Review][Patch] **LOW** — the success line outlives the ending (`WorkerAppeals.tsx:24, 58-62`): after a save, End the worker again in the same panel and "{name} is back, as they were before the ending…" stays while they are terminated. The sibling `outcome` line is guarded by `endingVersion`. Fix: keep `r.state_event_version` with the line and show it only while `worker.state_event_version` equals it (the 200 carries the field) — it still survives the save's own refetch. ⭐ **APPLIED 2026-12-10:** `WorkerAppeals.tsx` keeps the version the save restored the worker AT and says the line only while the panel shows no LATER ending (`<=`: the not-yet-refetched older version still shows it). MUTANT RED: the line not tied to the ending.
- [x] [Review][Patch] **LOW (optional — AC10 asks only for invalidation)** — success invalidates but does not write the 200 into the identity cache as the sibling hooks do (`hooks.ts:3371-3375`, `:3584-3590`). A slow or failed refetch leaves the panel showing `terminated`, the old number and the "Give a new mobile number" button; a second save sends the old version and gets 409. ⭐ **APPLIED 2026-12-10:** `NewNumberForm.tsx` writes the 200 into the identity cache (state, district, version) before the refetch, as the sibling acts do; a disabled `QueryObserver` holds the entry in the test (the client's `gcTime` is 0). MUTANT RED: no cache write.
- [x] [Review][Patch] **LOW** — accessibility gaps, none an AC10 requirement: a repeated identical client error does not re-announce (the `role="alert"` node exists and its text is unchanged); focus never moves to the invalid input although `aria-invalid` is set; opening the form focuses the heading, not the first input; `doneRef` takes focus with no `focusIfUnclaimed` guard. ⭐ **APPLIED 2026-12-10:** the error line is a live region mounted EMPTY with a KEYED line (an identical repeat is a new node); focus goes to the field the error is about (empty → first, mismatch → second, a server number refusal → first; a 403 moves nothing); opening the form focuses the first field; the late success line takes focus only through `focusIfUnclaimed`. MUTANTS RED: no key; no focus to the field; no focus on open; the wrapper not a live region; the late focus stealing.
- [x] [Review][Patch] **LOW** — the admin tests the AC10 / AC8 text names are missing: the "awaiting branch writes nothing to the identity cache" pin (`field-worker-appeals.test.tsx:426-467`; by construction `useFieldWorkerAppealAct` writes only when `worker !== null`); a render-level test of the history suffix for `appeal_allowed_new_number` through `WorkerHistory` (only the `UNDO_CAUSE_SUFFIX_KEY` map is tested; reverting the render line to the old `appeal_allowed` ternary passes everything); a leg for the `inFlight` double-submit guard; TR13's curly apostrophes pinned by no test (the i18n assertions are mostly `t(key)` against `t(key)`). ⭐ **APPLIED 2026-12-10:** the decide-awaiting leg pins that the identity cache is untouched and the lists and the log are NOT re-read (CONTROL: the restoring decision moves the identity and re-reads both); a render-level history test through `WorkerHistory` for all three causes; the `inFlight` leg; TR13 — every new copy value has curly apostrophes and no straight quote (a floor on the key count so a renamed prefix cannot pass an empty list). MUTANTS RED: the awaiting decision also re-reading the lists; also writing the identity; the history render line hard-wired to the old ternary. NOT mutated: the TR13 pin.

#### Patches — chunks (a) and (b), domain / API / contracts

- [x] [Review][Patch] **LOW** — `packages/domain/src/field-worker/commands.ts:1033-1034`: `m === undefined` does not catch `null`, so a null `newMobile` throws a raw `TypeError` instead of `FieldWorkerProjectorInputError`. Use `m == null`. (The API always passes an object; the effect is a 500 either way.) ⭐ **APPLIED 2026-12-10:** `commands.ts` — `m == null` (and its cast says `null | undefined`). MUTANT RED: reverted to `=== undefined` (a null sealed number is then a raw `TypeError`).
- [x] [Review][Patch] **LOW** — stale comments, no behaviour change: `ending-appeal-awaits.ts:15` ("imports NOTHING from commands.ts or read.ts (both import this module)" — only `ending-appeal-read.ts` and `commands.ts` do); `field-worker-login-rls.ts:11-14` ("four paths" vs the re-examine trigger's "those three"); `field-worker/index.ts:17` ("the two exported undo writers" — `export *` now also carries `allowFieldWorkerEndingAppealAwaitingNumber` and `restoreFieldWorkerOnNewNumber`); `commands.ts:1003` ("the allowed appeal it closed out" — the appeal event is never rewritten). OPTIONAL: 0235's guard message names only "a Pariwar Admin" (a super admin too under `-573` Q3 B) — cosmetic, and editing the migration body forces a container rebuild; the shared prefix other code matches on is unchanged. ⭐ **APPLIED 2026-12-10 (comments only):** `ending-appeal-awaits.ts`, `field-worker-login-rls.ts` ("those four"), `field-worker/index.ts` (the four public undo-family writers), `commands.ts` (the result names the appeal's id, the appeal's own event is never rewritten). ⛔ **NOT APPLIED (optional, declined):** 0235's guard message still says only "a Pariwar Admin" — cosmetic, and editing the migration body forces a container rebuild; the prefix other code matches is unchanged.
- [x] [Review][Patch] **LOW** — stale PUBLIC prose: the eligible-appeals endpoint still says "no open or refused appeal" although I7 now also excludes `allowed` (`ending-appeal-handlers.ts:324`, `packages/contracts/scripts/emit-openapi.ts:6052`, `openapi/v1.yaml:24265`) — "no open, refused or allowed appeal". `contracts:check-openapi-determinism` will not catch it. ⭐ **APPLIED 2026-12-10:** the eligible-appeals prose in `ending-appeal-handlers.ts`, `emit-openapi.ts` and the regenerated `openapi/v1.yaml` (the YAML diff is exactly the two descriptions); `contracts:check-openapi-determinism` ✓.
- [x] [Review][Patch] **LOW** — the new route's OpenAPI text says "passes every check a registration makes of a number" (`emit-openapi.ts:5964`, `openapi/v1.yaml:23820`); C3 / QE6 deliberately skip the ended-records showing and the district check. Reword to "the number checks of a registration"; optionally add that a replay returns the first 200 whatever the body (F24). Regenerate the YAML and run the determinism check. ⭐ **APPLIED 2026-12-10:** "the number checks of a registration", plus the sentence that a retry with a different number needs a fresh `Idempotency-Key` (the store keeps no body fingerprint); the YAML regenerated, the determinism check ✓.
- [x] [Review][Patch] **LOW (record only — the story file)** — AC4 step 2 lists the pre-reads as exists / district / terminated / version / awaiting; the code (and its own header) runs exists / terminated / district / version / awaiting, mirroring `undo-handlers.ts`. The difference is unreachable (an ended worker cannot be moved). Reconcile the AC text. ⭐ **APPLIED 2026-12-10:** AC4 step 2 in this story now lists the pre-reads in the code's order, with a note.

#### Deferred (13) — each also in `deferred-work.md` under `13.3e-CR-D1 … D13`

- [x] [Review][Defer] **13.3e-CR-D1** — the same-number restore: typing the worker's own old number as the "new" one is refused by rule (b′) (both columns must change) and surfaces as a generic `FieldWorkerStateDirectWriteError`. UNREACHABLE today (F10: erasure keeps the member index, nothing deletes `member_identities`, so `memberHoldsNumber(new == old)` refuses it first). Reachable when 13.3d-KD3 (a member "change mobile") lands, which also reopens QE5. — deferred: add a dated line to `13.3d-KD3`; guard in the command then. [chunk a, Edge]
- [x] [Review][Defer] **13.3e-CR-D2** — a successor record linked to the ended one (`previous_field_worker_id`) is not checked at restore: two live records for one person. The slip undo (13.1f) has no such check either, so this predates 13.3e. — deferred, observation for the owner. [chunk a, Edge]
- [x] [Review][Defer] **13.3e-CR-D3** — an in-flight refresh at the moment of the act finds its token row deleted and takes the `reuse` branch: a spurious `field_worker_session.reuse_revoked` and a chain revoke (harmless — every token is gone anyway). A fix is in the auth service (`markWorkerRefreshTokenRotated` 0 rows + absent row ⇒ `unknown`). — deferred, owner: the auth module. [chunk b, Edge]
- [x] [Review][Defer] **13.3e-CR-D4** — the same Idempotency-Key with a different `mobile` after a success replays the first 200. F24, store-wide; the code comment names it. — deferred (the OpenAPI wording is in the patches). [chunks b, Edge + Blind]
- [x] [Review][Defer] **13.3e-CR-D5** — the new number may be held by an ENDED worker of the Pariwar: no warning, no disclosure audit line, a shared blind index; a later undo of that ended record gets `number_registered_again`. QE6 A (BigDev's answer) deliberately skips the ended-records showing; registration can already land on an ended worker's number. — deferred, recorded so it is not re-found. [chunk b, Edge]
- [x] [Review][Defer] **13.3e-CR-D6** — leaving the panel mid-request drops the outcome line (`onDone` / `onStale` call `setState` on an unmounted component; the server has committed). Every form in this module shares the pattern. [chunk c, Edge]
- [x] [Review][Defer] **13.3e-CR-D7** — a lost response followed by a corrected number gets 409 `illegal_transition`, and the shared "state has changed" line does not say the worker is already restored (on the first number). [chunk c, Edge]
- [x] [Review][Defer] **13.3e-CR-D8** — the 403 line "Only a Pariwar Admin can give a worker a new mobile number." under-states `-573` Q3 B (a super admin too); AC10 fixes that exact string and the undo's `noAccess.undo` has the same posture. — deferred: the story owner's call (a copy change touches the spec and its test pins; the console is English-only). [chunk c, Auditor + Edge + Blind]
- [x] [Review][Defer] **13.3e-CR-D9** — `number-role-race.spec.ts` "two DIFFERENT numbers racing": the recursive `pg_blocking_pids` walk cannot tell "waiting on the row lock" from "waiting on the other's number lock", the loop breaks at `n >= 2` then asserts `toBe(2)`, and `BEGIN` / `FOR UPDATE` sit outside the `try` (a throw leaks the connection). [chunk d, Blind]
- [x] [Review][Defer] **13.3e-CR-D10** — the projector legs hard-code `catalog_version: 69`; the next catalog bump breaks them or silently invalidates the payloads. [chunk d, Blind]
- [x] [Review][Defer] **13.3e-CR-D11** — `randomMobile()` uses an unseeded `Math.random()`; a collision with another spec's live number is astronomically unlikely but unreproducible. [chunk d, Blind]
- [x] [Review][Defer] **13.3e-CR-D12** — the KMS spies pin counts (3 HMAC / 1 encrypt / 0 decrypt) as AC4 asks; a harmless refactor (caching, batching) fails them. Intended. [chunk d, Blind]
- [x] [Review][Defer] **13.3e-CR-D13** — the admin query-key assertions use the implementation's own key factories (`fieldWorkerIdentityKey`, …), so a mis-scoped key follows the code. [chunk d, Blind]

**Summary:** 0 decision-needed, 19 patch (8 MEDIUM, 11 LOW), 13 defer, ≈66 dismissed. BigDev chose "apply every patch" (2026-12-10): all 19 APPLIED (one optional sub-item declined: 0235's guard message); the code and tests are commit `7238afba` on this branch, these records the commit after it.

**Verification after the patches (2026-12-10, the story's own :5434 container, tree = `e83c94cf` + the patches, committed as `7238afba`):** typecheck clean in contracts, domain, admin, api; lint clean in the same four; `contracts:check-openapi-determinism` ✓ (the YAML diff is the two descriptions); the repo gates pass (microcopy, field-worker-state, field-worker-ending-appeal, domain-invariants, access-wrapper, governance-boundary, schema, friction); suites: contracts 1,944, admin 2,713, domain 609 files / 9,639 tests (1 skipped), api 295 files / 4,033 tests (1 skipped) — all passed, ONE run each. ⚠ NOT run: `ci:local` (ADR-0047 cl.2) after these edits — the 42/42 in the Completion Notes is the pre-review tree. The mutants above were run one at a time, each restoring its file; no backup file remains.

Row stayed `review` until it landed: `done` means LANDED on `main`, and a record is never written ahead of its evidence. ⭐ 2026-12-10: LANDED (PR #386), `main`'s own run green — row `done` (v1.5).

### Change Log

- **v1.0 — 2026-12-09** — created by `bmad-create-story 13.3e` at `812c0987` in its own worktree; row `backlog → ready-for-dev`.
- **v1.1 — 2026-12-09** — `bmad-create-story validate 13.3e`; worktree fast-forwarded to `5af5d54d` (13.3d's landing records). HIGH fixed: the key is
  PA ONLY (a `global` grant refused — C6's "cannot" was false; BigDev "PA only"); PQ1 recommends BigDev's B and its deciding fact names the refused-appeal
  cohort; PQ4 (credit) added and the Policy meaning no longer answers it; the second-save / race codes (`illegal_transition`); the success line survives the
  refetch; saved sign-ins are DELETED (a revoked token logs theft); the Superseded schema untouched; the ledger letter `z`. MEDIUM / LOW: `newNumberGuidance`
  (no `Surface` / `WorkerAct` widening); "Tell the worker." appended once; truthful success / T1 copy; the undo line re-written whole; the typo guard (QE8);
  `lockAppealForDecision` named; the appeal reads in `ending-appeal-read.ts`; the registry / JSDoc / header prose; supersessions of `-464` AD9 and `-557` item
  2 by name; the idempotency namespace; the district and global-grant pre-reads; self-exclusion; the scrub guard (KD1); the Appeals page line; OpenAPI codes
  and the barrel; `GUARDED_COLUMNS` NOT changed; friction not triggered; `db:check`; `access-wrapper-invariants`; TR17 / TR18. No code.
- **v1.2 — 2026-12-09** — a fresh read-only review of the v1.1 patch (no HIGH; 6 MEDIUM, 8 LOW — each applied): the command's refusal ORDER under the row
  lock (so a race loser gets `illegal_transition`, as AC11 pins); the success path also re-reads the lists and the log; the STALE line raised into
  `WorkerAppeals`' existing stale region; the success line per restored state; PQ4 carries a reading (A) for BigDev to confirm (QE9) and option C dropped
  (it duplicated B or contradicted `-465` Q1 B); the order pin's "allowed appeal" block and `lockWorkerLogin` list; the `trigger` enum and the three-arm
  refinement; ONE 403 OpenAPI description; the undo-line pin's file; AC3's pin instead of an unbuildable "diverge" leg; only the "signup first" race leg
  rewritten; T1's renewal wording; the unindexed DELETE recorded. No code.
- **v1.3 — 2026-12-09** — the Panel note SENT and RULED (`2026-12-09-573`, DR + KB: Q1 A, Q2 A, Q3 B, Q4 A). Q3 B (⛔ our suggestion A): a super admin
  may also give a new number — the global-grant refusal, its 403 and its error class REMOVED (C6, Names, AC4, AC9, AC12, I10, TR1, Errors, Tasks 2.3 / 3.6 /
  8.1); Q1 A: nothing to build (the undo stays refused); Q2 A: as built; Q4 A: KD2 → the credit rows. Tasks 0.4 and 0.5 done. The ledger's next letter
  corrected (`aa`, not `za`). No code.
- **v1.4 — 2026-12-10** — BUILT by `bmad-dev-story 13.3e` (Opus 5.5): Tasks 0.1–7 done (Task 8 owed at landing); migration 0235, key
  `field_worker.give_new_number` (catalog 69), route `POST …/new-number`, error `new_number_not_awaited`, the recorded-allowed decide, the admin form;
  15 mutants RED; `ci:local` 42/42 on a fresh container. Status `ready-for-dev → review`. Not committed.
- **v1.5 — 2026-12-10** — CODE REVIEW and LANDING. A chunked three-layer `bmad-code-review` (domain / API / admin / tests): 0 decision-needed, 19 patch, 13 defer, about 66 dismissed; BigDev chose "apply every patch" — all 19 applied (commit `7238afba`; one optional sub-item declined: 0235's guard message); the findings and the records `22fd678a`. LANDED on `main` by fast-forward (PR #386, `5af5d54d..22fd678a`, 8 commits, `scripts/land.sh 386`; `ci.yml` on the PR tip, run 48484682075: 42/42; `main`'s own run for the push, 48488843235: success, 42/42 on attempt 1). Task 8 done; Status `review → done`.
