---
baseline_commit: 2abf09699
---

<!--
PINNED 2026-12-24 at `2962f5d28` = `origin/main` after `git fetch origin` (3.19b's landing records). The story lives on branch
`story/13-6-field-worker-anti-fraud-throttling` in its OWN worktree (`.claude/worktrees/13-6-field-worker-anti-fraud`), cut from
`origin/main`. Two facts, kept apart: (1) the pin is an ancestor of HEAD (durable); (2) every `apps/` / `packages/` / `scripts/` claim
below was derived at the pin on 2026-12-24 (perishable — re-check each F BY FUNCTION at Task 0.1 after
`git diff --name-only 2962f5d28..origin/main -- packages apps scripts`).

ADDRESSING RULE: never cite a line number into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or the roster — they are
prepended / edited and every numeric pointer rots ([[feedback_story_validate_footguns]] #19). Decisions by id + item; deferred work by
item id ("3.15 D3", "13.1f C3"); the ledger by row key; roster by row + leg. Code is cited by FUNCTION; a `:line` is a hint only.

NUMBER FLOORS (2026-12-24; re-grep at Task 0.1 over EVERY local branch AND worktree — `git show <branch>:.decision-log.md`, #88(a)):
next decision ≥ `-629` — this story's own decision is `-628` (`-621` on main; `-622`–`-624` on `story/6-22d-…` (pushed as `origin/story/6-22d-…`, unmerged); `-625`–`-627` on the
UNPUSHED `story/11b-6-in-memoriam-roll-…` (its own worktree, ⛔ migration, ⛔ key)); `PERMISSION_CATALOG_VERSION` 72 (107 keys) on
main, 76 (111) on 6.22d ⇒ this story's TWO keys in ONE bump make 73 / 109 if it lands first, 77 / 113 if 6.22d lands first (one
bump = +1 version however many keys — 13.4 went 69 → 70 for two; 6.22d's 72 → 76 is its own exception, recorded in its `-622`); highest migration on
main `0240`, 6.22d holds `0241`–`0243` ⇒ this story takes the next free pair at dev time (≥ `0244`); roster: Row 74 on main, Row 75
on 6.22d ⇒ this story's row is ≥ 76; capability bar: this story plans NO flag (QE10). Ledger letters for the day: union of every ref.

✅ REBASED 2026-12-24 onto `origin/main` `8c84557cb` (6.22d landed) — `baseline_commit` moved `2962f5d28` → `8c84557cb` (the merge base; a code review diffs from it). Done as a REBUILD, ⛔ `git rebase` (the 11b.6 lesson: a replayed dated line can land in another story's entry): each commit replayed with its message and author; the decision log = main's + this branch's entries byte-identical; edge blocks placed by hand; verified per commit (numstat, +/− lines, entries, the story blob). Pre-rebase tip kept on `backup/13-6-pre-rebase-2026-12-24` (`6ac4bc33d`). Records citing pre-rebase SHAs: see the SHA map in the Dev Agent Record. F re-checked on 6.22d's overlap (`permissions.ts` 76 / 111 keys; `boot.ts` +1 job, the throw-on-bad-cron rule unchanged — QE14 still a departure; `server.ts` +1 route, `trustProxy` unchanged; `encryption/field-classes.ts` +`FRAUD_REGISTER_BAN_FIELD_CLASS` — the note still reuses `FIELD_WORKER_FIELD_CLASS`; `events/registry.ts`, `queue/src/index.ts` +6.22d entries): ⛔ F changes.

⚠ FLOORS RE-READ 2026-12-24 (after the Panel ruled): `origin/main` MOVED `2962f5d28` → `8c84557cb` — Story 6.22d LANDED (migrations `0241`–`0243`, `PERMISSION_CATALOG_VERSION` 76 / 111 keys, roster Row 75, decisions `-622`–`-624` and `-629`). ⇒ this story: catalog 76 → **77**, keys 111 → **113**; migrations ≥ `0244`; Row 76 stands; decisions on this branch `-628`, `-630`, `-631`. REBASE onto `origin/main` before Task 1 (re-run Task 0.1's F re-check on the files 6.22d touched — `git diff --name-only 2962f5d28..origin/main -- packages apps`).

✅ REBASED AGAIN 2026-12-24 onto `origin/main` `2abf09699` (Story 11b.6 landed, PR #413) — `baseline_commit` `8c84557cb` → `2abf09699`. A verified REBUILD, ⛔ `git rebase`: the 28 commits replayed with their messages and authors; the four shared record files (`.decision-log.md`, `deferred-work.md`, `sprint-status.yaml`, the roster) merged by BASE LINE POSITION (both sides only inserted; ⛔ context matching — the 11b.6 wrong-entry trap), the branch's block on top where both inserted at the same point. Verified: 28/28 commits' +/- lines, authors and messages equal; 97 non-shared files identical to the old tip; each shared file's old→new delta == main's change and main→new == the branch's; the 3 branch decision entries and all 628 of main's byte-identical; the only context changes are the three top-of-list boundaries. Old tip kept on `backup/13-6-pre-rebase-2026-12-24b` (`2754e8001`); SHA map 2 in the Dev Agent Record.

GLYPHS: ⛔ = not / never; ⭐ = load-bearing; ⚠ = trap or cost.
-->

# Story 13.6: Field Worker Anti-Fraud — the System Notices Patterns, an Officer Decides (Assistive-Not-Auto-Punitive Invariant)

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

An hourly sweep looks, per Pariwar, at how each active (or suspended `under_review` — QE12) field worker's code is being used and opens a **pattern to check** when one of
two things happens: **many people used the code in a short time**, or **few of the people who used the code (long enough ago) have had
their identity checked**. A pattern is shown to the officers who already manage that worker (the District Admin of the worker's current
district and the Pariwar Admin — `-454` Q7 A's holders) in a new queue and on the worker's page, with the numbers that tripped it and
nothing else — ⛔ a member's name, ⛔ a score, ⛔ a suggested action. The officer records what they found (**there is a reason** —
e.g. a school campus or a crowded area; **partly explained**; **the concern is confirmed**) with a note (stored encrypted — the first
free text in the field-worker module, a named departure from 13.1 QE12 / I8). ⭐ Recording a finding
**does nothing** to the worker, to the worker's code or to anyone's credit: any consequence is one of the acts that already exist
(suspend `under_review`, end), taken separately by a named officer. The story adds two reasons an officer may give for ENDING a worker —
`conduct` and `fraud_confirmed` — which are built but ⛔ used on a real worker until the Panel answers PQ1–PQ3 and PQ6; and ⛔
pattern is REVIEWED on a real worker until PQ5 (who may read a recorded finding; is the worker told) is answered. ⭐ The invariant is
made **mechanical**: fences prove that no credit, eligibility or attribution reader ever reads a pattern, that the sweep can call no
lifecycle command, and that the wire carries no recommendation. ⛔ The epic's same-IP heuristic and soft throttle are ⛔ built
(QE1, QE3 — named variances); one member probing codes (3.15 D3) is RULED OUT with reasons (QE4). ⚠ A District Admin reads the queue
one NAMED district at a time (the existing list gate — TR6).

## ⭐⭐ Open governance (read first)

> ✅ **RULED 2026-12-24 — read this before the table (which is kept as written at create-story).** The Panel answered the note: [`-630`](../../.decision-log.md#decision-2026-12-24-630) *"Q1 A, Q2 B, Q3 A, Q4 A, Q5(a) A, Q5(b) A, Q5(c) D, Q6 A"* (DR + KB) and, spoken, [`-631`](../../.decision-log.md#decision-2026-12-24-631) *"(B) in every Pariwar"*. Every answer is the story's option A EXCEPT:
> - **Q2 B (+ `-631`)** — a worker ended for `conduct` or `fraud_confirmed` in ANY Pariwar can be registered or approved in ANY Pariwar only by a decision of the Panel ⇒ **NEW BUILD: AC11** (the refusal). The way to carry out a Panel "yes" is ⛔ built (QE15 A — `13.6-D2`).
> - **Q5 (c) D** — the officer who suspends a worker tells them, reminded on screen, for EVERY suspension reason ⇒ **NEW BUILD: AC12**.
> - PQ4 confirmed the two keys (Row 76 (b) MET); Q1 confirmed `-454` Q1 A for these reasons; Q6 approved both labels. Roster Row 76 (a) is MET for the answers; the gate still holds the two reasons and the patterns until this story LANDS and Row 76 (c) is met.

| Item | Whose (template §0) | State at create-story | Blocks |
|---|---|---|---|
| QE1–QE14 build decisions | BigDev's (author) | PROPOSED, recommended answer FIRST — asked at Task 0.2 | ALL code (Task 0.3's author-commit first, [[feedback_governance_commits_precede_implementation]]) |
| **PQ1** — an ending for conduct or fraud: CONFIRM that `-454` Q1 A (undo by the Pariwar Admin, appeal) applies as written, or narrow it by name | ⚠ RULED AS WRITTEN — `-454` Q1 A says *"may undo **any** ending made by mistake"* and Consequence 1 *"Story 13.6's C4 (reversibility, appeal, a returning number) is RECORDED by this entry — 13.6 no longer asks it"*. A confirm is sought because four AUTHOR records (⛔ rulings) read the appeal as put for the neutral reasons: the epics 13.6 "C4 — ✅ RECORDED" block (*"whether it reaches a conduct ending is NOT ruled"*), deferred-work 13.1f C3, `-464` §0 edge (12), and the 13.1c note's *"Not asked here — not this note's: the conduct and fraud reasons for ending, and the review that uses them"* | ruled as written; confirm sought — Task 0.4 writes the note; BigDev sends | go-live of the two reasons (new roster row, leg (a)) — holding leg (a) on the confirm is BigDev's prudential choice (recorded in the author-commit), ⛔ a ruling's requirement; ⛔ the merge ([[project_not_in_production_merge_is_not_golive]]) |
| **PQ2** — may a worker ended for conduct or fraud come back (`-454` Q2 B's linked new registration)? | Panel's — same "does NOT cover" | ⛔ ruled | same leg (a) |
| **PQ3** — the returning-number line (13.1f, `-454` Q3 A, built by `-464` AD11) shows a second officer the earlier ending's reason: does it show "conduct" / "fraud confirmed"? | Panel's — a disclosure about a person (13.1f C3: *"the Panel's when 13.6 adds the reasons"*) | ⛔ ruled | same leg (a) |
| **PQ4** — the `-059` B (3) confirm of the two new keys | Panel's — roster Row 48 (i) | ⛔ ruled — non-blocking confirm (the 13.1c Q-5 A precedent) | roster leg (b), Row 48 (i) dated line |
| **PQ5** — a REVIEWED pattern carries an officer's judgement (*"The concern is confirmed"*) and their note: who may read it later (incl. a District Admin of a district the worker moves to), for how long; is the worker told a confirmed finding was recorded; and is a worker told when they are suspended `under_review`? | Panel's — a judgement about a person shown to other officers, the same structure as PQ3 (`-454` Q3 A disclosed an ending's reason, ⛔ a finding); `-577` Q3 A covers COUNTS only; what a person is told (`-465` Q3 A covers an ending, an undo and an appeal's outcome ONLY — ⛔ a suspension) | ⛔ ruled | go-live of the review (roster leg (a)) — the queue of OPEN patterns (numbers only) is ⛔ held |
| **PQ6** — the two new ending labels themselves (*"Conduct"*, *"Fraud confirmed"*) and what an officer must have before recording *"Fraud confirmed"* | Panel's — the last new ending reason (`died`) was put to the Panel and ruled as its own reason (`-454` Q5 A); 13.1 C4 and the epics 13.6 C4 block add these *"under its own governance check"*; the `-210` delegation covers values with *"no governance authority"* only, and a "Fraud confirmed" label is a finding about a person a second officer sees (PQ3) | ⛔ ruled | same leg (a) |
| What a confirmed fraud does to money a worker has already earned / will earn for members who met both conditions | Panel's — `-454` / `-442` (6) "not covered" (`-442` (6) said *"13.5 / 13.6"*; `-454` gives it to 13.5); `-515` Q4 (b) leaves pay outside the system to the Panel | ⛔ asked here — **carried to Story 13.5** (KD1): this story builds ⛔ credit or pay effect at all | ⛔ |
| Whether a device id or an IP may be used to notice many joinings from one phone / network | Panel + counsel — a NEW purpose: the device id was collected to bind a phone at sign-in; client IPs are kept ONLY in platform logs, for operations, for 30 days (`-610` A: *"RECORD NUMBERS, WEB ADDRESSES, IP ADDRESSES"*; `-610` DL4 `req.remoteAddress`) and ⛔ in the database; `-610` leaves *"Whether IP addresses … are members' personal data"* to counsel | ⛔ asked — ⛔ built (QE1 A); new deferred item **13.6-D1** | ⛔ |
| FR-53's *"disable attribution from this worker"* arm of the "no longer reachable" flag | Panel's — `-554` item 9: *"its effect on credit, if any, is the Panel's"* | ⛔ asked here — ⛔ built here or by row `13-6a`; whether it is ever built is the Panel's, carried with row `13-6a` (QE9) | ⛔ |

## ⭐ Names at a glance

- **Pattern** (internal `signal`; table `field_worker_signals`) — one open row per (worker, kind). ⛔ "alert", ⛔ "flag", ⛔ "fraud",
  ⛔ "suspicious", ⛔ "risk", ⛔ "score" in any PATTERN identifier, signal wire key or pattern copy (the `signal` contracts, the
  `fw.signals.*` i18n keys, the pattern components) (I3) — ⛔ the ending reason `fraud_confirmed`, its label or
  `docs/field-worker-anti-fraud.md`, which are outside the ban by name. Screen word: **"Patterns to check"**.
- **Kinds** (TEXT + CHECK, ⛔ a pg enum — the ADD VALUE trap; the 0205 / 0207 / 0234 precedent):
  - `many_signups` — screen: *"Many people used this worker's code in a short time"*;
  - `few_identity_checked` — screen: *"Few of the people who used this worker's code have had their identity checked"*.
- **Outcomes** (TEXT + CHECK): `has_reason` → *"There is a reason"*; `partly_explained` → *"Partly explained"*; `concern_confirmed` →
  *"The concern is confirmed"*. **Context** (only with `has_reason`, optional, one value): `school_or_campus`, `crowded_area`,
  `shared_phone`, `other` → *"A school or campus"*, *"A crowded area"*, *"People sharing a phone"*, *"Something else"*.
- **Help line** (fixed copy, the queue and the worker panel): *"A pattern is not a finding. Nothing happens to the worker or to
  anyone's credit unless an officer acts."*
- **New ending reasons** (`field_worker_reason_code` pg enum, ADD VALUE, appended LAST after `died`): `conduct` → *"Conduct"*;
  `fraud_confirmed` → *"Fraud confirmed"*. Terminate subset only. ⛔ `conduct_concern` (QE7).
- **New keys** (QE6): `field_worker.read_signals`, `field_worker.review_signal` — District Admin (worker's CURRENT district) and
  Pariwar Admin; `super_admin` by the catalog.
- **New refusal (AC11):** 409 `field_worker.return_needs_panel_decision` — copy *"This person cannot be taken on as a field worker without a decision of the Trustee Panel."* — ⛔ the reason, the date or the Pariwar of the earlier ending (`-631`); audit action `field_worker.return_refused` (the disclosure record — the `previous_endings_shown` shape); reason subset constant `FIELD_WORKER_PANEL_RETURN_REASONS = ['conduct', 'fraud_confirmed']` (contracts + domain, sync-guarded like the other tuples).
- **New audit actions:** `field_worker.signals_read`, `field_worker.signal_reviewed`, `field_worker.signal_opened` (the sweep's system
  line, `actorId: null`, `actorRole: 'system'`) (+ `_rolled_back` twins where `withCompensatingAudit` writes them).
- **New routes** (under `/api/v1/p/:pariwarId/field-workers`): `GET /signals` (the queue), `GET /signals/count` (the nav count) —
  both through the EXISTING list gate (`?district=` named ⇒ district-gated; omitted ⇒ Pariwar-gated, so a District Admin who names no
  district gets 403 — TR6); `GET /:fieldWorkerId/signals`, `POST /:fieldWorkerId/signals/:signalId/review` (⭐ under the worker so
  `perWorker(key)` gates it on the worker's CURRENT district; the handler re-qualifies the worker by the gate's district inside its
  transaction (`gateDistrict` → `FieldWorkerAuthorizationStaleError`, `-447` item 1 — TR13) and checks the signal belongs to that
  worker and Pariwar — else 404).
- **New job:** queue `field_worker.signal_sweep`, file `apps/jobs/src/scheduler/field-worker-signal-sweep.ts`, cron `'41 * * * *'`
  Asia/Kolkata.

### ⭐ The wire — EXACT keys (snake_case, `.strict()` at every level, like `packages/contracts/src/field-workers/dto.ts`)

| Contract | Keys |
|---|---|
| `FieldWorkerSignal` | `signal_id`, `field_worker_id`, `field_worker_name` (`field_workers.name_ciphertext` — ⛔ a column of the new table — decrypted with `decryptFieldWorkerField` via `mapWithConcurrency`, as `ending-appeal-handlers.ts` does), `field_worker_state` (the worker's CURRENT state — QE12), `district`, `kind`, `window_from`, `window_to` (ISO instants), `observed` (int — captures in the window, or the people counted), `checked` (int \| null — `few_identity_checked` only: how many of them had their identity checked), `threshold` (`{ count: int, percent: int \| null }` — the values in force when it opened), `opened_at`, `status` (`open` \| `reviewed`), `review` (`{ outcome, context: … \| null, note: string \| null, reviewed_at, reviewed_by_display }` \| null — `note` decrypted from `note_ciphertext`, audited with the read; `null` once scrubbed (KD2), so the output schema must parse a scrubbed row) |
| `FieldWorkerSignalsQuery` | `district?` (`WireDistrict` — the list gate's key, TR6), `status?` (`open` default \| `reviewed` \| `all`), `cursor?`, `limit?` (1–25, default 25) |
| `FieldWorkerSignalsPage` | `items: FieldWorkerSignal[]`, `next_cursor: string \| null`, `opens_member_lines: boolean` (the reader holds `field_worker.read_brought_in` — the 13.4 pattern: `holdsPermission(FIELD_WORKER_READ_BROUGHT_IN_KEY)` in `apps/api/src/modules/field-worker/brought-in-handlers.ts` + `packages/contracts/src/field-workers/brought-in.ts`; the admin has ⛔ permission source of its own, so the server says it — I5) — ordered `opened_at DESC, signal_id DESC` (⛔ any other order — I3); filtered to workers whose CURRENT district is the named district when `district` is given |
| `FieldWorkerSignalsCountQuery` / `FieldWorkerSignalsCount` | query `district?` (as the queue); answer `open_count: int` — scoped exactly as the queue (TR12); ⛔ audited (a count names no one; stated in the author-commit) |
| `FieldWorkerSignalReviewBody` | SHAPE-ONLY (the 13.1 QE9 rule in `dto.ts`'s header: types + generous max lengths, `.strict()`; a shape failure is 400 `request.validation`): `outcome` (enum), `context?` (enum), `note` (string, max 2000), `expected_status: 'open'`. CONTENT rules run in the HANDLER after the guards and answer 422: `field_worker.signal_note_invalid` (empty after trim, or > 500 code points) and `field_worker.signal_context_invalid` (`context` given without `has_reason`) |
| ⛔ FORBIDDEN on every signal contract (a contract test, I3) | `recommended_action`, `action`, `severity`, `score`, `risk`, `rank`, `priority`, `confidence`, `suggested_*`, any member id / name / phone |

## Story

As a **District Admin or Pariwar Admin who manages field workers**,
I want **the system to show me when a worker's code is being used in an unusual way — with the numbers and nothing else — and to let me
record what I found**,
so that **real misuse is looked at by a person, while a worker in a school campus, a crowded area or a shared-phone household is never
silently slowed, stopped or denied credit by a rule — every consequence stays a named officer's act (FR-86; the epic's
assistive-not-auto-punitive invariant)**.

## 📜 Policy meaning (AI-10-1)

> ⭐⭐ **CHANGED BY THE PANEL (2026-12-24, `-630` Q2 B + `-631`) — this story now BUILDS ONE predicate that gates a field worker's access to work.** In the worker's terms: *"If you were ended for conduct or for confirmed fraud in any Pariwar, no Pariwar of the Trust can take you on again as a field worker unless the Trustee Panel decides it. If your ending was a mistake or your appeal is allowed, you are restored — that is not coming back."* It is the Panel's own sentence (⛔ the author's), checked against the Niyamavali: SILENT on field workers (2026-12-24) — ⛔ conflict. Predicate (AC11): the person's number matches a worker in ANY Pariwar whose `current_state = 'terminated'` AND `state_reason_code IN ('conduct', 'fraud_confirmed')`. ⚠ It must ⛔ catch an ending later undone (the worker is no longer `terminated`) — that is the Panel's "restored". The paragraph below ("introduces ⛔ predicate") was true at create-story and is kept as written.

**This story introduces ⛔ predicate that gates a member's or a field worker's access to a benefit, and changes none.** In the
worker's terms: *"If the system notices an unusual pattern with your code, an officer looks at it. The pattern alone never stops your
code, never stops anyone from joining with it and never changes what you are credited — only an officer's act can do that. If you
are ended, you are told and may appeal."* ⚠ A worker is told of an ending, an undo and an appeal's outcome (`-465` Q3 A); ⛔ ruling
and ⛔ screen tells a worker they were SUSPENDED (`under_review` included) — that gap is put to the Panel in PQ5, ⛔ closed here. In
the member's terms: *"The code you enter is accepted exactly as before; nothing you do is slowed or refused because of a pattern."*
The two new ENDING reasons gate nothing new: an ending stops new credit for every reason unless it is undone (`-454` Consequence 3;
`-465` Q1 B: *"Held, and credited if the ending is undone"*, extended by `-573` Q4 A) and the labels change ⛔ that — what an ending
for conduct is owed (undo, appeal, return, what a second officer is told) and the labels themselves are PQ1–PQ3 and PQ6, and the
reasons are ⛔ used on a real worker before they are answered. ⚠ The AC's *"confirm fraud
(terminate field worker)"* is ⛔ a predicate either: the finding records; the ending is the existing terminate act. **Checked against
the Niyamavali:** ⛔ at authoring — the legal corpus is ⛔ in this repo by design ([[project_legal_corpus_private_repo_split]]);
Story 13.4 recorded it **SILENT** on field workers / recruiters / commission (2026-12-10). **Task 0.1 result (2026-12-24, the
git-ignored copy in the MAIN checkout's `docs/legal/`, EN + HI):** **SILENT** on field workers, recruiters, agents and commission
(⛔ hit for field worker / recruit / commission / agent / फील्ड / कमीशन / एजेंट / प्रेरक). The only "fraud" text is **§8.5** (grounds
2 *Identity fraud* and 3 *Financial fraud*), which governs the termination of a **MEMBER** — ⛔ a field worker, who is not a member by
that role — so ⛔ conflict and ⛔ STOP. §8.5's test (*"a fundamental failure of the trust"*, the grounds enumerated, *"its own
reasoning and its own record"* — §8.6) is a design REFERENCE the PQ6 note may cite for what an officer must have before "Fraud
confirmed" — ⛔ as binding on workers.

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- ⭐ **`2026-11-07-454` (Trustee-ratified, DR + KB — *"Q1 A, Q2 B, Q3 A, Q4 A, Q5 A, Q6 C, Q7 A"*).** Q1 A *"The Pariwar Admin may undo
  any ending made by mistake … A worker who says an ending was unfair may appeal: the Pariwar Admin hears it — or, if a Pariwar Admin
  ended them, the Trustee Panel."* Q2 B: coming back = a new registration and code, linked. Q3 A: a returning number shown to the
  registering officer, information only, inside one Pariwar. Q4 A: a silent worker is ended only after an officer tries to reach them
  (**option C — automatic suspension — NOT taken**). Q6 C *"under review — held, and credited if cleared; at the worker's own request —
  not credited."* Q7 A *"Suspend, reactivate, end and read the history: the District Admin of the worker's current district, and the
  Pariwar Admin."* **Does NOT cover:** *"The conduct and fraud reasons, their review, and whether a worker ended for conduct may return
  — Story 13.6's"*; *"What an ending, a suspension or a death does to money ALREADY earned … The first commission writer (Story 13.5)
  asks it."* Consequence 3: every non-`active` state other than `under_review` is not credited.
- **`2026-11-07-453` AD1 (author-commit):** *"NOT built: … the labelling reasons `conduct_concern`, `conduct`, `fraud_confirmed` and
  their writer (13.6)"*; *"13.6 RECORDS the Panel's answer to C4 instead of asking it"* (C4 = reversibility, appeal, a returning
  number — `-453` (a)–(d) carry ⛔ neutral-only scope — RECORDED by `-454`).
- **`2026-11-03-442` QE12 (author-commit):** six NEUTRAL values; *"`conduct_concern`, `conduct` and `fraud_confirmed` are Story
  13.6's to add"* — permissive, ⛔ a mandate to add all three (QE7). (6): money already earned is the Panel's (*"13.5 / 13.6"*; `-454`
  gives it to 13.5).
- **`2026-11-16-464` AD11 (author-commit, 13.1f):** the returning-number line answers 409 `field_worker.number_previously_ended` with
  each `{ field_worker_id, ended_on, reason_code }` — DATE AND REASON ONLY — so a new reason reaches a second officer automatically
  (PQ3). (`-464` AD16 is the "not built, each with a home" list, whose C3 → 13.6.)
- **`2026-11-17-465` (Trustee-ratified):** Q1 B credit HELD across an ending, credited if undone (cost: *"for as long as the ending
  could be undone (with no time limit, for ever)"*); Q2 A no time limit, one appeal per ending; Q3 A the officer tells the worker —
  (a) an appeal's outcome or an undo, (b) at an ending (*"Tell the worker. If they disagree, they can appeal."*) — ⛔ a suspension;
  Q4 A the four hearer edges as built; Q6 B after the Panel refuses an appeal, *"only a new decision of yours restores the worker"*
  (narrows `-454` Q1 A for that case). **`-559` (iv) / `-573` Q1 A:** a mistaken ending on a number that belongs to a member is undone
  by no one — the worker appeals.
- ⭐ **`2026-11-22-493` A (Trustee-ratified, 3.15 PQ1):** for a worker who is suspended, ended or never approved *"the person is ⛔
  told — the code is accepted like any other, and the Panel's credit rulings decide whether the worker is credited"*. `-495`: CREDIT,
  WHAT THE PERSON IS TOLD AND WHAT IS BUILT ARE UNCHANGED. ⇒ a throttle on a held code would NARROW `-493` A (QE3).
- **`2026-11-22-494` DL13 (3.15):** *"FR-86 throttling"* out of 3.15's scope → here.
- **`2026-11-27-515` Q4 (b):** pay for a member who did not qualify is *"out of subject for this system … decided later by us"* — the
  Panel's case-by-case discretion outside the system (the shape KD1 hands 13.5).
- **`2026-12-10-577` Q3 A / `-576` QE1 B:** District Admins see their own district's COUNTS and worker names (⛔ member lines) — a
  pattern's numbers are within that disclosure. **`-576` QE8:** 13.2's *"trustee review"* of allocation flags VARIED BY NAME to Pariwar
  Admin + Super Admin — the precedent for QE5's reviewer variance from FR-86's *"flag for trustee review"*.
- **`2026-12-10-578` Q1 A:** "meets both" = identity confirmed ∧ fee within 30 days of Submit. ⚠ While the fee is optional (3.17) the
  fee half is ⛔ a usable signal (TR4) — hence `few_identity_checked`, ⛔ a fee ratio.
- **`2026-12-06-554` item 9:** FR-53's *"no longer reachable"* flag *"→ Story 13.6 (its effect on credit, if any, is the Panel's)"* (QE9).
- **`2026-08-20-143` cl.9 (standing fence):** `trustProxy` is ⛔ re-tuned; `request.ip` is the caller-supplied leftmost
  `X-Forwarded-For` (QE1's reason).
- **`2026-12-18-610`** A (Trustee-ratified): platform request logs keep *"RECORD NUMBERS, WEB ADDRESSES, IP ADDRESSES"* for 30 days,
  for operations (DL4 names `req.remoteAddress`); "not covered": whether IP addresses are members' personal data — counsel's.
- **epics.md Story 10.11's AC (applying PRD FR-57 — the detection-only precedent):** *"a violator flag is DETECTION ONLY — NEVER A RECOMMENDATION … MUST NOT:
  propose or name a sanction; carry a `recommended_action` … rank, score or sort … by inferred severity … pre-select an action … verbs of
  advice … a CI assertion pins this"* — applied to workers here by author-commit (I3), ⛔ by a ratified extension.

### Whose decision is each edge (template §0, run for this row)

| Edge | Whose | Why |
|---|---|---|
| Which heuristics, thresholds, sweep, tables, queue | Author (QE1, QE2, QE5) | "the code should do X" — a pattern changes nothing a person sees or is owed (I1, I2) |
| Who reviews (District Admin + Pariwar Admin) | Author (QE5) — the Pariwar Admin IS the Trustee-Lite holder for routine acts (`roles.ts`), so FR-86's *"trustee review"* is varied only by ADDING the District Admin; `-576` QE8 precedent; the holders are put to the Panel through PQ4 (the `review_signal` confirm) | an OPEN pattern is ⛔ a disclosure beyond `-577` Q3 A (counts + worker names) — ⚠ a REVIEWED one is (PQ5) |
| Who may read a reviewed finding + note, how long; is the worker told of a confirmed finding or of a suspension `under_review` | Panel (PQ5) | a judgement about a person shown to other officers / withheld from its subject; what a person is told |
| Minting `conduct` / `fraud_confirmed` (the labels, and what an officer must have before recording "Fraud confirmed") | Panel (PQ6) | `died` was the Panel's (`-454` Q5 A); 13.1 C4 *"under its own governance check"*; ⛔ within `-210` (a finding about a person) |
| The "disable attribution" arm of FR-53's flag | Panel (`-554` item 9) — carried with row `13-6a` (QE9) | its effect on credit |
| ⛔ throttle on a held code | Author (QE3 A) — applies `-493` A AS WRITTEN; option B would narrow it ⇒ the Panel's | #89: ⛔ "shows less"; the test is whether the option applies the ratified text as written |
| Probing ruled out | Author (QE4) | mechanism; changes nothing a person sees |
| Undo / appeal for conduct endings | RULED as written (`-454` Q1 A "any ending"); a confirm sought (PQ1) — B / C would NARROW it by name | `-454` Consequence 1: *"13.6 no longer asks it"* |
| Return / disclosure for conduct endings | Panel (PQ2, PQ3) | `-454` "does NOT cover" names *"may return"*; 13.1f C3 *"the Panel's when 13.6 adds the reasons"* |
| Confirm of the new keys | Panel (PQ4) | `-059` B (3), Row 48 (i) |
| Money already earned / withheld after a fraud finding | Panel — carried to 13.5 (KD1) | what the Trust owes a worker |
| The worker is ⛔ told of an OPEN pattern | Author (QE8) — TOLD, with the reason it changes nothing the worker is owed or told: an open pattern is ⛔ a decision about them, is shown to ⛔ one outside the officers who already manage them, and changes ⛔ credit, code or state; it is the system's arithmetic over counts officers already see (`-577` Q3 A) | ⚠ A CONFIRMED finding and a suspension `under_review` are PQ5 — split; ⚠ UX Stance #4 has a flagged person *"called by HQ staff"* before any outcome — the note states that QE8 departs from it for an OPEN pattern and why |

## 🔎 Facts verified for this row (F) — at `2962f5d28`, 2026-12-24, by function

- **F1 — I7 already refuses a machine author.** `fieldWorkerActorSchema = z.enum(['operator','trustee'])` (`field-worker/events.ts`);
  `assertFieldWorkerActor` first in every command (`commands.ts`) and in the projector (`project.ts`, genesis + transition, plus
  payload actor = input actor). The comment at `events.ts` (the I7 rationale) names 13.6: *"A later automated actor is a new decision,
  ⛔ a quiet enum value."* ⇒ ⭐ this story ⛔ touches it; a pattern is ⛔ a `field_worker.*` event (I1).
- **F2 — the reasons.** TS master `FIELD_WORKER_REASON_CODES` (`schema/field_workers.ts`; `died` LAST — appended by 0203); subsets
  `FIELD_WORKER_SUSPEND_REASONS` / `_TERMINATE_` / `_POST_` + Zod schemas + `triggerWithReason` (`field-worker/events.ts`); contracts
  re-declare the four tuples (`packages/contracts/src/field-workers/enums.ts`) bound by a sync guard
  (`packages/contracts/tests/field-workers.test.ts`); `field-workers-policy-regression.spec.ts` pins the TS tuple against `enumsortorder`;
  DB CHECK `field_workers_state_reason_subset` last defined in **0204** (header: *"Story 13.6 REPLACES this CHECK again"*; compares
  `state_reason_code::text`); admin labels `apps/admin/src/modules/field-workers/i18n-en.ts` via `reasonLabel` (`derive.ts`);
  `WorkerActions.tsx` End dialog (reason select, labels never codes, ⛔ free text) — ⚠ its `REASONS` map reads the contracts
  `FIELD_WORKER_TERMINATE_REASONS` DIRECTLY, so a new value is OFFERED in the dialog the moment it is in the tuple (C2 of the
  validate pass → AC9's Row 50 line). `died` is special-cased only for the End date (`WorkerActions` ×2) and the date-of-death label
  (`WorkerHistory`) — ⛔ in any rule. `reasonLabel(code: string)` (`derive.ts`) is ``t(`fw.reason.${code}`)`` — ⛔ a total `Record`, so
  NOTHING fails to compile; the guard is `apps/admin/tests/field-worker-derive.test.ts` (a `toEqual` map). Other sites a new reason
  must reach: the Drizzle CHECK text `field_workers_state_reason_subset` in `schema/field_workers.ts`; `migrations/meta/_journal.json`;
  the hand-written terminate description in `packages/contracts/scripts/emit-openapi.ts` (it LISTS the reasons); the
  `field_worker.terminated` description in `packages/events/src/registry.ts` (*"neutral termination reason"*); the *"⚠ Re-examine when
  (1) Story 13.6 adds conduct reasons"* comment on `findEndedFieldWorkersByMobileIndex` (`field-worker/read.ts`) — re-examine and
  re-word it; existing tests that pin the tuples (`packages/contracts/tests/field-workers.test.ts`, `apps/admin/tests/field-worker-actions.test.tsx`).
  ⚠ Two existing legs ASSERT the new values are refused and will go RED: `apps/api/tests/integration/field-worker/lifecycle.spec.ts`
  leg `'terminate with a labelling reason'` (sends `reason_code: 'conduct'`, expects 400) — re-point it to `'conduct_concern'` (still
  unminted, QE7); `packages/contracts/tests/field-workers.test.ts`'s leg asserting `['conduct','conduct_concern','fraud_confirmed',…]`
  are rejected by `TerminateFieldWorkerRequest` — keep `conduct_concern` there, move the two new values to the accepted side.
  Comments that LIST the terminate reasons: the `field_worker.terminate` key comment in `packages/domain/src/rbac/permissions.ts` and
  the JSDoc above `terminateFieldWorker` in `field-worker/commands.ts` — update both.
  13.1f's undo and appeal apply ⛔ reason filter (verified) — so PQ1 A / PQ2 A "as built" are true. The worker's app shows ⛔ reason
  (`people.tsx` comments; grep `reason` in `(field-worker)`).
- **F3 — the returning-number line.** `handlers.ts` (the REGISTER handler, ⛔ lifecycle): `findEndedFieldWorkersByMobileIndex` →
  409 `numberPreviouslyEndedError([{field_worker_id, ended_on, reason_code}])` inside `withCompensatingAudit`
  (`field_worker.previous_endings_shown`); rendered by `RegisterFieldWorkerPage.tsx`. ⇒ a new reason is shown there automatically (PQ3).
- **F4 — attribution capture.** `member_attribution` (`attribution_id`, `member_id`, `pariwar_id`, `attribution_source` = the code
  text, `captured_at` = tx start; UNIQUE(member_id); index `(pariwar_id, attribution_source, captured_at DESC, attribution_id DESC)`,
  0233). Stamped at the assisted step (3.15), ⛔ at Submit — ⚠ rows written BEFORE 3.15 carry the PAYMENT step's time (the
  `member_attribution.ts` schema comment). Holder = the code row with `allocated_at <= captured_at` (`attribution-code/resolve.ts`;
  `judgedCtes`). A worker holds at most ONE code ever (UNIQUE `field_worker_id`, append-only, never reassigned) — the candidate SQL
  still joins by holder-at-capture (`fwac.allocated_at <= ma.captured_at`), as `judgedCtes` does. The only writer is
  `payment/attribution-write.ts`.
- **F5 — the probe surface (3.15 D3).** `member-attribution/handlers.ts` `attempt()`: (1) signing-up only, (2) an existing capture
  answers 200 (same code) / 409 `attribution.already_recorded` (other) BEFORE any resolve, (3) insert, (4) resolve; ⛔ holder ⇒ 422
  `attribution.code_not_found`, rolled back, ⛔ audit. `record()` answers **`{ recorded: true }`** — ⭐ ⛔ worker name, ⛔ worker id,
  ⛔ state. Limit `memberWrite` = `WRITE_RATE_MAX` (30) / minute / member, in-memory per instance (`plugins/rate-limit`).
- **F6 — ⭐ THE REACH FENCE.** `apps/api/tests/unit/attribution-code-reach-fence.test.ts` (AST scan, dot-dirs included; SQL string text
  counts) fails any file outside `packages/domain/src/attribution-code/` and its `ALLOWED` list that names
  `field_worker_attribution_codes`, `attributionCode`, `resolveAttribution`, … The door `apps/api/src/modules/field-worker/attribution-code-access.ts`
  has a PINNED export set (fence section (iii)); the barrel by `packages/domain/tests/attribution-code/exports.test.ts`.
  `apps/jobs/src/scheduler/field-worker-code-sms.ts` is the jobs precedent on `ALLOWED`. ⚠ The fence's own header says to re-examine
  *"when a second job needs a code (13.2 C4's door for jobs, not a 2nd entry)"* — but 13.2 C4 ITSELF (`deferred-work.md`) prescribes
  the opposite: *"A backfill job needs a `twt_service` grant (none today) and a reviewed entry in the reach fence's allow-list naming
  its Pariwar source"* (the epics 13.5 "INHERITED FROM 13.2" C4 says the same); "door for jobs" appears nowhere else. The fence code has
  ONE `DOOR` constant, exempts door imports only from `apps/api/src/` (`DOOR_CALLER_TREE`), and treats ANY import path containing
  `attribution-code` as reach ⇒ QE11. Detection SQL lives in `packages/domain/src/attribution-code/signals.ts` either way (exempt as
  the module's own dir); the API reads patterns from the `field_worker_signals` table, which is ⛔ fenced (it holds no code).
- **F7 — the 13.3b / 13.4 SQL builders** (`packages/domain/src/member-attribution/read.ts` — importable from
  `attribution-code/signals.ts`; `brought-in.ts` already does it): the FUNCTIONS `lineFilterSql(alias, joiningTypesPlaceholder)` (the frozen
  `LINE_FILTER_SQL` = `lineFilterSql('ma', '$3')`) and `hasJoinedSql(ma, joiningTypes)`; `IDENTITY_CHECKED_SQL` is HARD-BOUND to alias
  `k`, which only `stepsFromSql({ lines, l, pariwar, joiningTypes })` joins, with `JOINING_EVENT_TYPES` (from `claim/membership-check-read.ts`, as `brought-in.ts` imports it) bound as a placeholder
  (LOCKSTEP-pinned to `isKycIdentityVerified`, `tests/integration/member-attribution/read.spec.ts`); `TODAY_IST_SQL`.
  `attribution-code/brought-in.ts`'s `judgedCtes`, `standingSql`, `countsSql` are module-PRIVATE functions (⛔ exported). Counts are
  cumulative "as of now" — a windowed variant is new (TR3).
- **F8 — no IP is in the DATABASE; `request.ip` is caller-supplied.** `server.ts` `trustProxy: true`; `security-headers/index.ts`
  documents leftmost-XFF *"⛔ NOT evidence"* and that rotating it *"defeats both per-IP correlation and the per-IP rate-limit
  ceiling"*. `audit_log_entries` has ⛔ ip column. Client IPs ARE kept in the platform's request logs for 30 days, for operations
  (`-610` A, DL4 `req.remoteAddress`) — using them for detection would be a NEW purpose. The only per-device correlator is
  `member_trusted_devices.device_id` (client-supplied, bound at OTP verify, ≤ 2 per member, global). ⇒ QE1.
- **F9 — moderation is member-only.** `member_moderation_actions.member_id` FK + member RLS; `member.moderate`; the "queue" is a list of
  members already moderated. 10.20 D7: *"A generic version needs a polymorphic subject … extract when a second surface is actually being
  built"*. ⛔ generic review-signal primitive exists (the word "signal" is used elsewhere — `packages/domain/src/trustee-lite/signals.ts`
  with `deriveSignalSeverity`, claim and breach signals — but ⛔ table, file or identifier collides with `field_worker_signals` /
  `field-worker/signals.ts` / `field_worker.signal_*`). ⇒ QE5.
- **F10 — sweeps.** Precedent `apps/jobs/src/scheduler/field-worker-move-request-escalation.ts` (13.1d): cron Asia/Kolkata, env override
  at boot, OWN pool `createDb(…, { max: 2 })` ([[project_jobs_pool_two_connection_starvation]]) `.end()`ed at BOTH shutdown sites in
  `boot.ts`, refuses under an RLS-bound login (`canReadAcrossPariwars`) with one `rls_bound_role` alarm, ONE cross-Pariwar bounded read
  (`fieldWorker.findStaleMoveRequests(deps.pool, { limit })` — it enumerates ⛔ Pariwar), then per row `audit.withCompensatingAudit(
  deps.pool, …)` as the OUTER call with `withPariwarScope` inside its `mutate` (system audit `actorId: null`, `actorRole: 'system'`),
  `localConcurrency 1`; queue names in `packages/queue/src/index.ts`; wired in `apps/jobs/src/boot.ts`. ⚠ `boot.ts` THROWS a
  `RangeError` before `boss.start()` on ANY bad cron env value — the whole jobs process refuses (⛔ precedent for skipping one cron;
  ⛔ code calls `boss.unschedule` today). There is ⛔ `pariwars` table (schema comment G14); the precedent for enumerating Pariwars is
  `apps/jobs/src/contribution-projection-backfill.ts` (`SELECT DISTINCT pariwar_id FROM events_log …`). It *"NEVER accepts, refuses,
  closes or moves anything"* — the shape this sweep copies. ⭐⭐ Its header (CR39): the jobs login is **BYPASSRLS** and
  `withPariwarScope` sets only `app.pariwar_id` — *"separation rests on the explicit `pariwar_id` predicate of each command query (the
  domain's owner-run cross-Pariwar legs prove them), ⛔ on RLS"*; and *"0205 grants only `twt_app`, and BYPASSRLS does not waive a
  GRANT check"* — the jobs login's grants are roster Row 26 / Row 51 work (TR7).
- **F11 — catalog / bundles / flags.** `permissions.ts` `PERMISSION_CATALOG_VERSION = 72`, `SEED_PERMISSION_KEYS` 107 (pins in
  `packages/domain/tests/rbac/permissions.test.ts`); each bump carries a dated block comment with a REUSE CHECK; bundles in `roles.ts`
  (`roles.test.ts`). The `perWorker(key)` preHandler factory (`routes.ts`) resolves the worker's CURRENT district for district-scoped
  keys. Flags registry pins every default `off`; a flag is a capability-bar entry (#80) — none planned.
- **F12 — the worker row is frozen.** `field_workers_reject_unguarded_state_write()` (last REPLACED in **0235**) locks every column but a
  named list via a `to_jsonb(NEW) - …` diff ⇒ ⛔ column may be added to `field_workers` for this story; patterns get their own table.
- **F13 — admin.** Routes `apps/admin/src/router.tsx` (`/p/$pariwarId/field-workers/…`: find, register, approvals, requests, appeals,
  brought-in); `FieldWorkerNav.tsx`; `FindWorkerPage.tsx` → `WorkerDetail` (mounts `WorkerAppeals`) with `WorkerActions` / `WorkerHistory`.
- **F14 — 6.22d (unmerged, local only, Status: review)** builds a member-only, trust-wide fraud ban (`fraud_register_bans`,
  `subject_kind CHECK IN ('member')`, cross-tenant `mobile_flag` keys read on `servicePool`). ⛔ field workers. It is the ONLY
  cross-Pariwar ban instrument — this story builds ⛔ cross-Pariwar anything (I4) and ⛔ reuses its tables.
- **F15 — ⭐ the list gate is per NAMED district.** `apps/api/src/modules/field-worker/gate.ts`: `listGateDimension` returns
  `'pariwar'` unless the QUERY names a district; `listGateValue` returns that district verbatim, else the Pariwar; `read-handlers.ts`
  `list` filters by `q.district` only. A District Admin who names no district is refused 403 — nothing enumerates "the caller's
  districts". The admin precedents open on a `DistrictPicker` (`AppealsPage.tsx`, `MembersBroughtInPage.tsx`; `allowAll` for a
  Pariwar-level reader). `FieldWorkerNav.tsx` has ⛔ permission source today (F13).
- **F16 — `assertTxBoundScope` is MODULE-PRIVATE.** `packages/domain/src/attribution-code/tx-guard.ts` header: *"MODULE-PRIVATE:
  exported for the module's own files, ⛔ re-exported from `index.ts`"* (export pin `tests/attribution-code/exports.test.ts`). A file
  outside `attribution-code/` that imports it trips the reach fence. Outside the module the precedent is `assertPariwarScopeSet(client)`
  from `packages/domain/src/db.ts` plus an equality check against the bound Pariwar (`assertScope` in `field-worker/visit-plan-read.ts`).
- **F17 — every staff note is ENCRYPTED.** `note_ciphertext` as `piiColumn(1, '<class>')` in `claim_concealment_assessments`,
  `claim_death_certificate_reviews`, `claim_correction_chase`, `claim_ground_inspection_discrepancies`; the member identity-check note is
  decrypted on read and *"audited with the view"*, its length counted in CODE POINTS (`IDENTITY_CHECK_NOTE_MAX_CODE_POINTS`,
  `packages/contracts/src/members/identity-check.ts`). The field-worker module carries ⛔ free text anywhere (13.1 QE12: *"⛔ free text
  anywhere (it would carry names into an immutable stream)"*; 13.1 I8; move-request refusal *"free text is a 400"*; the End dialog).
  The encrypt helper exists: `encryptFieldWorkerField(value, pariwarId, enc)` (`apps/api/src/modules/field-worker/field-worker-crypto.ts`,
  class `FIELD_WORKER_FIELD_CLASS`), the decrypt `decryptFieldWorkerField` (`packages/domain/src/field-worker/crypto.ts`).
- **F18 — the stale-gate re-check.** `read-handlers.ts` re-qualifies a per-worker read by the gate's district inside its transaction
  (`gateDistrict(authorization)`, `getFieldWorkerSealedIdentity(…, { district })`, else `FieldWorkerAuthorizationStaleError`) — `-447`
  item 1: a move can commit between the gate and the read.

## ❓ Build decisions QE1–QE14 (BigDev's — asked at Task 0.2; recommended answer FIRST)

- **QE1 — which patterns.** **(A, recommended)** two, from data officers already see: `many_signups` and `few_identity_checked` (AC1).
  ⛔ same-IP (the epic): `request.ip` is caller-supplied (F8, `-143` cl.9) so it proves nothing, and IPs are kept only in platform
  logs, for operations, for 30 days (`-610` A) — a per-signup IP in the database, or the logs used for detection, is a new purpose with
  no PII tier and no retention row (`-610` leaves IP status to counsel). ⛔ same-device (PRD FR-86's *"unique devices"*): the
  sign-in device id was collected to bind a phone, so a fraud use is a NEW purpose — a Panel + counsel question nobody needs answered
  yet. Both → new deferred item **13.6-D1** (trigger: a real ring the two patterns missed). Cost: a ring that spreads joinings slowly
  across many phones on one network is ⛔ noticed. **(B)** also a same-device pattern on `member_trusted_devices.device_id` — needs a
  PQ (new purpose) and counsel before it is built; adds a cross-member read of device ids.
- **QE2 — thresholds and who sets them.** **(A, recommended)** env config with defaults, parsed ONCE in `apps/jobs/src/boot.ts` (there is
  ⛔ separate jobs config module), passed to the sweep through its deps and SNAPSHOT on each opened row:
  `FW_SIGNAL_MANY_SIGNUPS_COUNT=20` in `FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS=24`; `FW_SIGNAL_FEW_CHECKED_MIN=20` people captured
  between `FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS=90` and `FW_SIGNAL_FEW_CHECKED_AGE_DAYS=30` days ago, opened when fewer than
  `FW_SIGNAL_FEW_CHECKED_PERCENT=25` % have their identity checked. Values are BigDev's at Task 0.2 (these are placeholders) and TOLD to
  the Panel. A variance from FR-86's *"X, Y thresholds set by trustee"*, named. Cost: a change needs a deploy. **(B)** a Pariwar Admin
  (the Trustee-Lite holder — the house reading of FR-86's "trustee") setting per Pariwar — a table, a key, a form and its own audit;
  worth it only once a Pariwar asks.
- **QE3 — soft throttling.** **(A, recommended)** ⛔ throttle on a held code: `-493` A (*"the code is accepted like any other"*) applies
  as written; the epic's *"soft throttling (rate-limit increases on the flagged code)"* is ⛔ built — a variance from epic text, named.
  Reason: the people a code throttle hits first are the members of a school campus or crowded area — exactly the case the invariant
  protects — and the worker's credit is already safe from fake joinings by the conditions (`-578`). Cost: a flagged code keeps working at
  full speed until an officer acts (suspend `under_review` holds its credit, `-454` Q6 C). **(B)** slow a flagged code (e.g. 429 after
  K captures an hour) — narrows `-493` A ⇒ a Panel question FIRST; a member typing a correct code is refused.
- **QE4 — one member probing codes (3.15 D3).** **(A, recommended)** RULE OUT, with reasons recorded on 3.15 D3: a hit answers
  `{ recorded: true }` — no name, no worker, no state (F5); it tells only that a 6-digit code is held in that Pariwar; it credits a
  stranger worker and gains the prober nothing (a ring's worker already knows their own code); the account is closed to further probing
  after its first hit (409 before any resolve); each extra account needs its own mobile through OTP. Cost: which codes are held stays
  discoverable at 30 a minute per signing-up account. **(B)** cap misses — a DB bucket per member, after 10 misses a day a 429 with new
  member copy (EN + HI, BigDev reads the Hindi first) — a migration, copy and a refusal a genuine mistyper can hit.
- **QE5 — where patterns live and who reviews them.** **(A, recommended)** a worker-scoped table `field_worker_signals` (AC1, AC3),
  ⛔ the member moderation tables (F9) and ⛔ the worker's event stream (F1, I1); reviewers = `-454` Q7 A's holders (District Admin of the
  current district, Pariwar Admin). Variances named: the epic's *"via Story 10.10 moderation pipeline"*; FR-86's *"trustee review"* —
  the Pariwar Admin IS the Trustee-Lite holder, so the variance is ADDING the District Admin (`-576` QE8 precedent; the holders go to the
  Panel through PQ4). Cost: a second review surface beside member moderation. **(B)** generalise `member_moderation_actions` to a
  polymorphic subject — rewrites member RLS and every moderation reader for one new subject.
- **QE6 — keys.** **(A, recommended)** two, one per act (13.1 QE10): `field_worker.read_signals`, `field_worker.review_signal`, both
  `district_admin` (current district, via `perWorker`/the district-scoped grant) + `pariwar_admin`; `super_admin` by the catalog; ONE
  catalog bump (version +1, keys +2). The `-059` B (3) confirm is PQ4 (non-blocking). **(B)** one key for both — fewer keys, breaks one-key-per-act.
- **QE7 — which labelling reasons.** **(A, recommended)** two ENDING reasons, `conduct` and `fraud_confirmed`, appended after `died`.
  ⛔ `conduct_concern`: a suspension while a pattern is looked at uses the existing `under_review`, whose credit is RULED (`-454` Q6 C:
  held, credited if cleared); a new suspend label would open an unruled credit question for nothing. **(B)** all three (13.1 C4's list)
  — adds a PQ on credit during a `conduct_concern` suspension.
- **QE8 — is the worker told of an OPEN pattern?** **(A, recommended)** no — an open pattern is not a decision about them, is shown to no
  one outside the officers who already manage them, and changes no credit, code or state; it is arithmetic over counts officers already
  see (`-577` Q3 A). ⚠ This is NOT "the worker is told of every act": `-465` Q3 A tells a worker of an ending, an undo and an appeal's
  outcome only — ⛔ a suspension. Whether the worker is told of a CONFIRMED finding, or of a suspension `under_review`, is PQ5 (the
  Panel's). The note states QE8 as TOLD, with this reason, and that it departs from UX Stance #4 (*"called by HQ staff"*) for an OPEN
  pattern. **(B)** tell the worker in their app — a worker-surface build and new copy; invites gaming the thresholds.
- **QE9 — FR-53's "no longer reachable" flag (`-554` item 9, carried here by name).** **(A, recommended)** mint a backlog row
  `13-6a-field-worker-marks-a-person-unreachable` for the worker-app flag and the officer's look ONLY; its *"disable attribution from
  this worker"* arm is ⛔ built HERE or by row `13-6a` (I1 — it would act on credit); whether it is ever built is the Panel's (`-554`
  item 9: *"its effect on credit, if any, is the Panel's"*) — a question carried with row `13-6a`, named as an FR-53 variance, and
  TOLD in the note. **(B)** a deferred item with a trigger, no row (cost: nobody schedules it).
- **QE10 — how officers learn a pattern opened.** **(A, recommended)** the queue page plus a nav entry *"Patterns to check"*, with the
  open count *"(n)"* for a Pariwar-level reader (the count read with ⛔ district answers 200); a District Admin gets the plain link (that
  read answers 403 — F15 — and the nav has ⛔ grant source to enumerate their districts) and sees counts on the page per picked district;
  ⛔ email, ⛔ push, ⛔ flag. Cost: a District Admin has no nav count. **(B)** also an in-app notice (widens the
  `field_worker_notices` kind CHECK) or an email (a 13.1g kind, ADR-0045 template).
- **QE11 — how the sweep reaches the code↔worker join (F6).** **(A, recommended)** a second reviewed `ALLOWED` entry for
  `apps/jobs/src/scheduler/field-worker-signal-sweep.ts` — exactly what 13.2 C4 prescribes (*"a reviewed entry in the reach fence's
  allow-list naming its Pariwar source"*), its comment naming this story and its Pariwar source (`findSignalPariwars`, Task 2.2), as
  the code-SMS entry does; the fence header's *"13.2 C4's door for jobs, not a 2nd entry"* is a 13.1b comment that mis-cites C4 —
  re-word that header line in the same commit to cite C4's own text. Cost: the allow-list grows by one per job. **(B)** a jobs-side door
  module, its export set pinned like the API door's, the code-SMS sweep moved onto it and its `ALLOWED` entry removed — a NEW design
  with ⛔ precedent: the fence has ONE `DOOR` constant and exempts door imports only from `apps/api/src/` (`DOOR_CALLER_TREE`), so it
  needs a second door rule, its own pinned-export section like (iii), and a door file whose PATH avoids the string `attribution-code`.
  Cost: fence-code changes and a touch to 13.1b's sweep.
- **QE12 — which workers are swept, and what happens to an open pattern when the worker's state changes.** **(A, recommended)**
  `active` AND `suspended` with reason `under_review` — the code is still accepted and its credit HELD while they are looked at (`-493` A,
  `-454` Q6 C), which is exactly when a burst matters; ⛔ `pending_kyc`, ⛔ other suspensions, ⛔ `terminated`. An open pattern STAYS
  open when the worker's state later changes (the row shows `field_worker_state`); only an officer's review closes it — ⛔ system
  closure. Cost: the queue keeps open patterns of ended workers until someone reviews them. **(B)** active only — misses
  the investigation window. **(C)** the sweep closes open patterns of ended workers with a system status — a system write on a review
  record (⛔ punitive, but a new non-human status the invariant would have to name).
- **QE13 — the reviewer's note (F17).** **(A, recommended)** a REQUIRED note, stored as `note_ciphertext` (Tier-1 `piiColumn(1,
  'field_worker')`, encrypted in the handler with `encryptFieldWorkerField` BEFORE the domain write, decrypted on read and audited with
  the read), 1–500 CODE POINTS after trim — the first free text in the field-worker module, a NAMED departure from 13.1 QE12 / I8 (*"⛔
  free text anywhere"*) recorded in the author-commit: the row is ⛔ an event stream, the note is encrypted, and 13.1e's scrub reaches it
  (KD2). Cost: staff free text about a person, kept until 13.1e scrubs it. **(B)** ⛔ note — outcome + `context` only, keeping 13.1 QE12
  as written. Cost: an officer's reasons are not recorded; a later reader sees only a label.
- **QE14 — a bad threshold or cron value (AC1).** **(A, recommended)** THIS cron only is skipped: validate the five thresholds and
  `FIELD_WORKER_SIGNAL_SWEEP_CRON` before registering; on any bad value log ONE `logger.error` alarm, skip `createQueue` / `work` /
  `schedule` for this queue AND call `boss.unschedule(QUEUE)` (pg-boss schedules persist in the database — a schedule left by an
  earlier deploy would keep enqueueing jobs no worker takes); every other job starts. A named departure from `boot.ts`'s throw-on-bad-
  cron precedent (F10). Cost: a mistyped value disables pattern-noticing silently but for the alarm. **(B)** follow the precedent — any
  bad value throws and the whole jobs process refuses to start. Cost: one typo stops every job (SMS, escalations, backfills).

- **QE15 — how a Panel decision to take back a worker ended for conduct or fraud is entered (after `-630` Q2 B).** **ANSWERED A** (BigDev, 2026-12-24: *"A: not built until needed (Recommended)"*; recorded as a dated line on `-628`): ⛔ built now — the refusal has ⛔ override; if the Panel ever decides to take such a person back, the way to carry it out is built then (`deferred-work.md` `13.6-D2`). Rejected B: a `trustee_panel`-only "allow return" act now (a key needing its own `-059` confirm, a route and a screen for a case that may never happen).

## ❓ Panel questions PQ1–PQ6 (Task 0.4 — ONE note from the template; written and committed ALONE; BigDev sends)

- **PQ1 — a CONFIRM, ⛔ a fresh question** — *"You ruled that the Pariwar Admin may undo any ending made by mistake, and that a worker
  may appeal (`-454` Q1 A). We read that as covering an ending for conduct or confirmed fraud too. Do you confirm, or do you want to
  narrow it for these two reasons?"* **A (as ruled, as built):** confirm — every ending alike, with the narrowings made since:
  `-465` Q6 B (after the Panel refuses an appeal, only a new decision of the Panel restores the worker) and `-559` (iv) / `-573` Q1 A
  (an ending on a number that belongs to a member is undone by no one — the worker appeals). **B:** the Trustee Panel hears every appeal
  of a conduct or fraud ending (a build: the hearer rule in 13.1f's `appeal_heard_by`) — NARROWS `-454` Q1 A and changes `-465` Q4 A's
  four hearer edges, by name. **C:** ⛔ undo, ⛔ appeal for these reasons (a build: the routes refuse them) — NARROWS `-454` Q1 A
  (*"any ending"*), `-465` Q2 A (one appeal per ending) and `-465` Q3 A (b) (the End reminder *"Tell the worker. If they disagree, they
  can appeal."*, kept by `-466` even for deaths), by name. Our reading A — one rule for every ending; the officer who ended is never the
  hearer either way. ⚠ Costs the note MUST carry: under A, `-465` Q1 B (ratified) keeps the credits of people who join with an ended
  worker's code HELD *"for as long as the ending could be undone (with no time limit, for ever)"* — so a worker ended for fraud keeps
  gathering held credit for ever. ⚠ Why a confirm is sought although `-454` Consequence 1 says *"Story 13.6's C4 (reversibility,
  appeal, a returning number) is RECORDED by this entry — 13.6 no longer asks it"* and `-453` says *"13.6 RECORDS the Panel's answer to
  C4 instead of asking it"*: four AUTHOR records read the appeal as put for the neutral reasons (the epics 13.6 C4 block, deferred-work
  13.1f C3, `-464` §0 edge (12), the 13.1c note's *"Not asked here … the conduct and fraud reasons for ending, and the review that uses
  them"*). The note's E1 quotes `-454` Q1 A, Consequence 1 and `-453` verbatim, and E2 the four author records, so the Panel sees the
  tension; ⛔ quote the 13.1c note's *"the reasons on record today are neutral"* here — it is that note's QUESTION 3 reading, ⛔ Q1's.
- **PQ2** — *"Can a worker ended for conduct or fraud come back?"* **A (as built):** as anyone (`-454` Q2 B) — the registering officer
  sees the earlier ending (PQ3) and the Pariwar Admin approves as usual. **B:** only by a decision of the Panel (a build: the link and
  the approval refuse while the earlier reason is conduct / fraud). Our reading A.
- **PQ3** — *"When someone registers again with the number of a worker ended for conduct or fraud, may the officer see that reason?"*
  **A (as built):** yes — `-454` Q3 A (ratified) shows *"a worker ended on a date, for a reason"* (built by `-464` AD11), inside one
  Pariwar, each showing recorded. **B:** the date only, for EVERY ending (per-reason hiding would itself reveal the reason —
  [[feedback_withholding_must_be_uniform]]); a build that NARROWS `-454` Q3 A by name. Our reading A; cost: the label follows the person
  to every later registration attempt in the Pariwar, with no time limit.
- **PQ4** — confirm `field_worker.read_signals` and `field_worker.review_signal` held by the District Admin (current district) and
  the Pariwar Admin (`-059` B (3); roster Row 48 (i)) — stating what the read key SHOWS (counts, the worker's name and, once reviewed,
  the finding and note — PQ5). Non-blocking. The confirm also covers QE5's reviewer choice (the District Admin added beside the
  Pariwar Admin — FR-86's *"trustee review"* varied).
- **PQ5** — *"When an officer records that a concern about a worker is confirmed, with a note: who may read it later, for how long,
  and is the worker told? And is a worker told when they are suspended under review?"* **A (as built):** whoever holds the read key for
  the worker's CURRENT district (so a District Admin the worker later moves to) and the Pariwar Admin; the outcome (e.g. *"The concern
  is confirmed"*) stays with the worker's record for good — the record is never deleted; only the NOTE is to be scrubbed, 8 years after
  an ENDING, by row `13-1e` (⛔ built yet — KD2; a worker never ended is never scrubbed); the worker is ⛔ told of the finding, and ⛔
  told of a suspension — `-465` Q3 A tells a worker only of an ending, an undo and an appeal's outcome, and no screen reminds an officer
  after Suspend. **B:** the finding and note readable only by the Pariwar Admin once the worker moves district. **C:** the worker is
  told a confirmed finding was recorded (a worker-app or officer-told build). **D:** the officer who suspends a worker tells them,
  reminded on screen (*"Tell the worker."* after Suspend — the `-465` Q3 A shape; a small admin build, every suspension reason). Our
  reading A for who reads it; D for the suspension (the officer already has the reminder habit). Cost of A: a judgement about a person
  travels with them inside the Pariwar for good, and they may never learn of it; a worker suspended `under_review` because of a
  confirmed finding may never be told — unless D.
- **PQ6** — *"We are adding two reasons for ending a worker: 'Conduct' and 'Fraud confirmed'. Do you approve these labels, and what must
  an officer have before recording 'Fraud confirmed'?"* **A (as built):** both labels; the officer's own judgement after looking (as
  for every ending reason today), the decision visible in the log with their name. **B:** 'Conduct' only — fraud is recorded as conduct
  (fewer findings of fraud on the record; a second officer sees less, PQ3). **C:** both, but 'Fraud confirmed' only by the Pariwar
  Admin (a build: the terminate route refuses it for a District Admin — narrows `-454` Q7 A for this reason, by name). Our reading A;
  cost: an officer's word puts "Fraud confirmed" on a person's record, seen by any later registering officer in the Pariwar (PQ3).
  Precedent: the Panel ruled the last new reason, `died` (`-454` Q5 A).
- **TOLD, ⛔ asked** (the note's "what we are doing" block): QE1 (⛔ IP, ⛔ device — and why; IPs exist only in 30-day platform logs,
  `-610` A), QE2 (thresholds by config — FR-86 varied), QE3 (⛔ throttle — `-493` A as written), QE4 (probing ruled out), QE8 (worker
  ⛔ told of an OPEN pattern — with its reason and the UX Stance #4 departure), QE9 (the "disable attribution" arm ⛔ built; its credit
  effect stays the Panel's, carried with row `13-6a`), QE13 (an encrypted reviewer note), I1–I4 (a pattern never acts).

## Invariants (I) — each has a test that fails when it is broken (AC6)

- **I1 — a pattern never acts.** The sweep, both signal modules and the signal handlers name ⛔ lifecycle command — by import OR by
  property access on the `fieldWorker` namespace (jobs import `{ fieldWorker } from '@twt/domain'`, which exposes every command) — the
  real exports: `registerFieldWorker`, `recordFieldWorkerKycCompleted`, `activateFieldWorker`, `suspendFieldWorker`,
  `reactivateFieldWorker`, `terminateFieldWorker`, `postFieldWorker`, `undoFieldWorkerEnding`, `allowFieldWorkerEndingAppeal`,
  `allowFieldWorkerEndingAppealAwaitingNumber`, `restoreFieldWorkerOnNewNumber` (`field-worker/commands.ts` — the fence reads the
  list from that file's exports, so a new command is covered); and write ⛔ `events_log` row and ⛔ `field_workers` row. I7 (F1) is
  unchanged and its tests stay green.
- **I2 — nothing that decides credit, eligibility or attribution reads a pattern.** `field_worker_signals` / `fieldWorkerSignals` /
  the pattern modules are referenced ONLY from an exact allow-list: `schema/field_worker_signals.ts`, `schema/index.ts`, the migration
  files + `meta/_journal.json`, `policies/field-worker-signals-rls.ts`, `policies/index.ts`, the barrels (`packages/domain/src/index.ts`,
  `field-worker/index.ts`, `attribution-code/index.ts`), `field-worker/signals.ts`, `attribution-code/signals.ts`, the sweep, the
  signal handlers / routes / `errors.ts`, the contracts, the admin module. The scan covers `apps/*/src` and `packages/*/src` ONLY (the
  `moderation-removed-fence.test.ts` shape) — test teardowns that delete the table are ⛔ in scope. ⛔ from `member-attribution/`,
  `payment/`, `attribution-code/{resolve,brought-in,…}`, `field-worker/state.ts`, member signup, or any 13.5 / 13.8 file to come.
- **I3 — detection only.** The row and the wire carry the numbers and the thresholds — ⛔ recommended action, severity, score, rank or
  confidence (forbidden-key test); the queue orders by `opened_at` only; the review form pre-selects ⛔ outcome; the copy has ⛔ verb of
  advice (⛔ "should", "recommend", "consider ending", "suspend", "end" in pattern copy).
- **I4 — one Pariwar.** API reads are Pariwar-scoped under RLS (the app role). ⚠ The SWEEP runs on the BYPASSRLS jobs login (F10), so
  its separation rests on the explicit `pariwar_id` predicate in every candidate / open statement plus the composite FK
  `(pariwar_id, field_worker_id)` — ⛔ on RLS; `findSignalCandidates` (in `attribution-code/`) calls `assertTxBoundScope`;
  `openSignals` (in `field-worker/`) calls `assertPariwarScopeSet(client)` plus an equality check against its `pariwarId` argument
  (F16 — ⛔ `assertTxBoundScope`, which is module-private and would trip the reach fence); both bind the Pariwar from the tick's
  enumeration; ⛔ read or write crosses Pariwars; ⛔ table from 6.22d is read. ⚠ **ONE exception, ruled (`-631`):** AC11's refusal READS across Pariwars — a yes / no on the global worker login index (the `numberHeldByCurrentWorker` posture, 13.3d), ⛔ disclosing the other Pariwar, date or reason; patterns, findings and the sweep stay inside one Pariwar.
- **I5 — no member is named.** A pattern holds integers and instants — ⛔ member id, name, mobile or code text. The officer who wants
  the people goes to the existing "Members brought in" drill-down under ITS key and audit (Pariwar Admin only — `-577` Q3 A), linked from
  the panel ONLY when the reader holds `field_worker.read_brought_in` (the 13.4 `opens_member_lines` pattern).
- **I6 — a review records, once.** `open → reviewed` exactly once (guard trigger + `expected_status`); ⛔ delete, ⛔ edit after review,
  ⛔ re-open — save ONE future write the CHECK must already allow for: 13.1e's eight-year scrub, which sets `note_ciphertext = NULL`
  and `note_scrubbed_at = now()` on a reviewed row (KD2). This story's CHECK: `open` ⇒ every review column NULL (incl.
  `note_scrubbed_at`); `reviewed` ⇒ `outcome`, `reviewed_at`, `reviewed_by`, `reviewed_by_display` NOT NULL and EXACTLY ONE of
  `note_ciphertext` / `note_scrubbed_at` NOT NULL. This story's guard REFUSES the scrub (⛔ writer exists yet); 13.1e REPLACES the guard
  function to admit it under its own writer variable ([[project_append_only_guard_names_erasure_columns]]).
- **I7 — no re-flag loop, no audit noise.** After a pattern of a kind is reviewed, the sweep counts for that worker and kind only
  captures AFTER `reviewed_at`; the candidate SQL EXCLUDES (worker, kind) pairs that already have an OPEN row (so a still-open candidate
  writes ⛔ audit line and ⛔ `_rolled_back` twin each hour); the partial unique index is only the race backstop.

## Acceptance Criteria

1. **AC1 — the sweep opens patterns (QE1, QE2, QE5, QE12).** Given the hourly job `field_worker.signal_sweep`, when it runs, then for
   each Pariwar and each worker holding a code who is `active` or `suspended` with reason `under_review` (QE12 A) it opens at most one `many_signups` pattern when the captures of that code in the last
   `WINDOW_HOURS` (and after the worker's last reviewed `many_signups`, I7) reach `COUNT`, and at most one `few_identity_checked` pattern
   when, of the people who used the code between `LOOKBACK_DAYS` and `AGE_DAYS` ago (and after the last reviewed one), at least `MIN` are
   counted and fewer than `PERCENT` % have their identity checked (`IDENTITY_CHECKED_SQL`; erased-before-Submit lines excluded as 13.3b
   I1). ⚠ The denominator is EVERYONE who typed the code in that age band, incl. people who gave up before the check — so a worker whose
   prospects often give up looks like a ring; that is why it is only a pattern (state the cost in the doc, AC8). The row snapshots the
   window, `observed`, `checked` and the thresholds; one system audit line `field_worker.signal_opened` per opened row; a second run with
   nothing new opens nothing AND writes ZERO audit lines (I7 — asserted). The job copies F10's shape (own pool max 2 `.end()`ed at both
   shutdown sites, RLS-bound refusal + alarm, bounded batch, `localConcurrency 1`, env-overridable cron, `withCompensatingAudit` OUTER
   with `withPariwarScope` inside its `mutate`). Pariwars come from `findSignalPariwars` (a domain read, `SELECT DISTINCT pariwar_id
   FROM field_workers WHERE state IN ('active','suspended')` — the `contribution-projection-backfill.ts` shape; ⛔ `pariwars` table
   exists), and each Pariwar's candidates are read in their own scoped transaction. The job reaches the code↔worker join only through
   `attribution-code/signals.ts` by the route QE11 chose (F6). A bad threshold or cron value behaves as QE14 chose (A: this cron is
   skipped AND unscheduled with one alarm; every other job keeps running).
2. **AC2 — detection only (I3).** The wire is exactly the "wire" table; a contract test fails on any forbidden key; the queue is ordered
   `opened_at DESC, signal_id DESC` with keyset paging (`clampLimit` from `packages/domain/src/pagination.ts`; the contracts' own
   `clampedLimit` for the query — [[project_domain_limit_clamp_and_savepoint_retry]]); the admin copy is the fixed copy in "Names" and
   passes the microcopy gate (⛔ "report", "receipt", "invoice", "recommended action", "candidate for suspension" anywhere in scanned
   admin source — copy, test ids AND comments; the `moderation-advice` rule scans `apps/admin/src/**` —
   [[project_microcopy_gate_scans_admin_code]]).
3. **AC3 — the queue, the worker panel and a review (QE5, QE10, QE13).** `GET /signals` (`district?`, status filter, open by default)
   goes through the existing list gate (F15): with `district` named, a holder of that district (District Admin) or of the Pariwar
   reads the workers whose CURRENT district it is; with ⛔ district, only a Pariwar-level holder reads the whole Pariwar and a District
   Admin is refused 403. `GET /:fieldWorkerId/signals` returns that worker's patterns under `perWorker(read_signals)`, re-qualified by
   the gate's district in-transaction (F18 — a stale gate answers as `read-handlers.ts` does). Each page read writes
   `field_worker.signals_read` (decrypting names and notes inside the audited read); `GET /signals/count` (`district?`, same gate)
   answers `open_count` (⛔ audited). `POST /:fieldWorkerId/signals/:signalId/review` (gated by `perWorker(review_signal)`, re-qualified
   in-transaction as above; 404 when the signal is not that worker's in that Pariwar) records `outcome`, `context`, the note (QE13 A:
   encrypted in the handler with `encryptFieldWorkerField` and stored as `note_ciphertext`), the reviewer's id and CURRENT display name
   ([[project_admin_display_name_attribution]]). Status codes: a body failing its SHAPE → 400 `request.validation`; a note empty after
   trim or over 500 code points → 422 `field_worker.signal_note_invalid`; `context` without `has_reason` → 422
   `field_worker.signal_context_invalid` (both in the handler, after the guards); a second review → 409
   `field_worker.signal_already_reviewed`; a reviewer who has lost the district → 403; audit `field_worker.signal_reviewed`. The admin
   app has a "Patterns to check" page that opens on a `DistrictPicker` (the `AppealsPage.tsx` shape — `allowAll` for a Pariwar-level
   reader), a nav entry "Patterns to check" (the count shown beside it ONLY for the Pariwar-wide count, i.e. when `GET /signals/count`
   with ⛔ district answers 200; on 403 the plain link shows WITHOUT a count — ⛔ hidden, a District Admin needs the link), a panel on the
   worker's page beside appeals (the drill-down link only when the page's `opens_member_lines` is true), and a review form with ⛔
   outcome pre-selected. After a review the existing Suspend / End actions are unchanged — ⛔ pre-selected reason, ⛔ prompt.
4. **AC4 — keys (QE6).** `field_worker.read_signals` and `field_worker.review_signal` minted in ONE catalog bump with the dated REUSE
   CHECK block, granted to `district_admin` (district-scoped) and `pariwar_admin`; pins updated (catalog version, key count, bundles);
   each route gated through `perWorker(key)` (worker routes, incl. the review) or the existing list gate
   `requirePermissionHook(deps, KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue })` (the queue and the count —
   F15, TR6). Catalog 72 → 73, keys 107 → 109 (or 76 → 77 / 111 → 113 after 6.22d).
5. **AC5 — two ending reasons (QE7).** A migration `ALTER TYPE "field_worker_reason_code" ADD VALUE IF NOT EXISTS 'conduct'` and
   `'fraud_confirmed'` (its OWN file — the 0203 precedent); a second migration REPLACES `field_workers_state_reason_subset` (copy 0204's
   body, add the two to the `terminated` arm, compare `::text`); the TS master tuple, the terminate subset, the Zod schema,
   `triggerWithReason`, the contracts tuples + sync guard, the `enumsortorder` regression spec, admin labels (`reasonLabel`, i18n) and
   OpenAPI all carry them, appended LAST. The End dialog lists them. Undo (13.1f), appeal (13.1f), the returning-number line (F3) and the
   log treat them exactly as the other endings (PQ1 A / PQ2 A / PQ3 A as built). ⛔ suspend or post reason is added.
6. **AC6 — the invariant is mechanical (I1–I7).** New tests, each proven RED by a named mutant before it is trusted
   ([[feedback_say_proven_red_only_for_legs_actually_mutated]]): (a) a source fence (AST) for I1 — the sweep file, both signal modules
   and the signal handlers name ⛔ export of `field-worker/commands.ts` as an import specifier, an identifier OR a property access
   (`fieldWorker.suspendFieldWorker(` must fail it), and contain ⛔ `INSERT INTO` / `UPDATE` / `DELETE FROM` on `events_log` /
   `field_workers` (WRITE forms only — the candidate SQL legitimately READS both) — and for I2 (the allow-list in I2, with counts,
   scanning `apps/*/src` + `packages/*/src` only, the `moderation-removed-fence.test.ts` shape, self-excluding, with a non-vacuity
   floor; run at the build tip with every hit classified); (b) the forbidden-key contract test (I3) —
   copy the 10.11 precedent `packages/contracts/tests/trustee-lite.test.ts` (`ViolatorFlag`): a frozen-key regex PINNED against the
   names it must reject (so it cannot silently match nothing) AND `.strict()` rejecting an added `recommended_action` / `severity`;
   (c) live-DB legs: API reads as the APP role (RLS) return nothing cross-Pariwar; the SWEEP / candidate / open legs run on the OWNER
   posture the jobs login has (BYPASSRLS — F10, #83(b)) and are proven RED by mutating the `pariwar_id` BINDING itself (#83(c)) — a
   sweep leg run as the app role would pass with the predicate deleted; a cross-Pariwar open is refused by the composite FK (I4); the
   guard trigger refuses delete, a second review, an edit after review and (until 13.1e) a note scrub (I6); the CHECK admits a
   reviewed row with `note_ciphertext` NULL and `note_scrubbed_at` set (a `pg_temp` clone or owner-posture leg — the future scrub's
   shape) and the output schema parses it with `note: null`; a review then a new burst before `reviewed_at` opens nothing, after it
   opens one (I7); a worker suspended `at_worker_request`, one terminated and one `pending_kyc` — each SEEDED ABOVE BOTH thresholds,
   so only the state filter excludes them — open nothing, paired with a mutant that drops the state predicate (QE12); (d) the sweep
   run end to end leaves `field_workers` and the worker's event stream byte-identical (I1).
7. **AC7 — what is ⛔ built, recorded (QE1, QE3, QE4, QE9).** ⛔ IP or device read, ⛔ code-keyed throttle, ⛔ change to the
   assisted-code route (`member-attribution/` diff empty — a check in Task 7). 3.15 D3 gets a dated "RULED OUT by Story 13.6 (QE4 A)"
   line with the reasons; new deferred item 13.6-D1 (IP / device patterns, with its trigger). ONE variance list, shared by this AC
   and the author-commit, recorded in two annotations (⛔ AC or FR text edited — "annotated, not rewritten", the FR-85 shape):
   - **epics.md Story 13.6** — the EPIC's phrases: same-IP; soft throttling; *"high signup-to-qualification ratio mismatches"*
     NARROWED to identity checks only (TR4 — the fee half is unusable while the fee is optional); *"via Story 10.10 moderation
     pipeline"*; *"admin review queue"* built as the officers' queue (QE5); *"reviewer can confirm fraud (terminate field worker)"*
     SPLIT — the finding records, the ending is the existing terminate act; *"record the signal for trustee analytics"* (⛔ analytics
     surface; the rows are kept); *"conduct_concern"* (QE7). Plus a dated DISCHARGE line on the epics 3.15 P2 note.
   - **PRD FR-86** (a dated annotation) — *"Y unique devices"* → 13.6-D1; *"X, Y thresholds set by trustee"* → config (QE2);
     *"trustee review"* → the Pariwar Admin (the Trustee-Lite holder) plus the District Admin, confirmed through PQ4. **PRD FR-53** —
     the *"disable attribution from this worker"* arm ⛔ built, its credit effect the Panel's (`-554` item 9; QE9). **architecture.md**
     threat table — the mitigation *"attribution throttling (FR-86); device/IP/UPI deduplication (Category 5)"* is not built by this
     story (QE1, QE3) — a dated annotation.
8. **AC8 — the philosophy is documented.** `docs/field-worker-anti-fraud.md` (*"This file describes. It does not govern."* — the
   `docs/moderation-record-model.md` convention): what the system notices and why, what it never does (I1–I5), who decides, the two
   patterns and their thresholds' env names, what is not built and why (QE1, QE3, QE4), and the Panel questions with their state.
9. **AC9 — governance records (Task 0).** The author-commit for QE1–QE14 committed ALONE before any code; the Panel note committed
   ALONE; a new roster row `field-worker-signals-and-conduct-endings-live` (≥ 76): (a) PQ1 confirmed, PQ2, PQ3, PQ5 and PQ6 answered and any build they need
   has a row — until then `conduct` / `fraud_confirmed` are ⛔ used on a real worker and ⛔ pattern is reviewed on a real worker;
   (b) PQ4 confirmed (+ a Row 48 (i) dated line); (c) the sweep deployed under the jobs login with its grants and the thresholds set —
   and a dated line on **Row 26** adding this sweep's grants to its list (the 13.1g precedent in Row 51's 2026-11-12 line: *"this
   sweep's steps are added to Row 26's list, dated line there"*); ⭐ a dated line on **Row 50** amending its gate BY NAME —
   *"terminate with `conduct` / `fraud_confirmed` waits on Row ≥76 (a)"* — because the End dialog offers the two values on merge (F2)
   and Row 50 is the row that gates the terminate act (#90(a): the hold goes on the row that makes the act exist); the Task 0.3
   author-commit itself says it *"AMENDS Row 50 … BY NAME"* (the `-455` / `-464` precedent — a records commit alone is not enough).
   Dated lines in `deferred-work.md`: **13.1 C4** — `conduct` and `fraud_confirmed` added (PQ6), `conduct_concern` DROPPED (QE7 A);
   **13.1c C2** — its C4 is RECORDED by `-454` (as C2 itself says); this story seeks only a CONFIRM for conduct endings (PQ1) and asks
   return (PQ2) — ⛔ "homed to PQ1–PQ3" bare; **13.1f C3** — homed to PQ3 (⛔ "closed"); KD1 → 13.5; KD2 → 13.1e, ALSO as a dated
   POINTER on epics.md Story 13.1e (the 13.3 KD10 precedent: what the removal must reach and that it must REPLACE this table's guard);
   row `13-6a-…` minted if QE9 A, carrying the `-554` item 9 Panel question.
10. **AC10 — landing only (Task 8).** At landing, ⛔ before: the row → done; 3.15 D3's line moves from "ruled out (on the branch)" to
   "Closed by Story 13.6"; the roster row's build legs dated; epics LANDED line. ⛔ a record written ahead of its evidence
   ([[feedback_record_unattested_no_backfill]]).
11. **AC11 — a worker ended for conduct or fraud is ⛔ taken on again without the Panel (`-630` Q2 B, `-631`; QE15 A).** Given a person whose mobile number belongs to a worker in ANY Pariwar who is `terminated` with reason `conduct` or `fraud_confirmed`, when an officer REGISTERS that number in any Pariwar (`POST …/field-workers`) or a Pariwar Admin APPROVES a pending worker holding it (`POST …/:fieldWorkerId/approve`), then the route answers 409 `field_worker.return_needs_panel_decision` and writes ⛔ worker, event or link. Rules: (a) the match is a yes / no across tenants on `field_worker_login_index.blind_index` (the hash the register handler already computes — `fieldWorkerLoginIndexFor`) joined to `field_workers` on `current_state = 'terminated' AND state_reason_code::text IN (…FIELD_WORKER_PANEL_RETURN_REASONS)`, on the service pool, the `numberHeldByCurrentWorker` shape, the approval excluding the worker being approved; a live-DB test pins the SQL list equal to the TS constant; (b) in the SAME Pariwar the existing returning-number line (Q3 A) is shown FIRST, unchanged (reason and date); the refusal answers the re-submit with `previous_endings_seen: true` — ⛔ the link (`link_to`) can bypass it; (c) in ANOTHER Pariwar the refusal is the ONLY answer — ⛔ the reason, date or Pariwar (`-631`); (d) the refusal is audited `field_worker.return_refused` through `withCompensatingAudit` on the service pool, AWAITED before the answer (the `previous_endings_shown` shape — if it fails, a 500 and nothing is disclosed); (e) an ending UNDONE (the worker is no longer `terminated`) or a worker restored on appeal is ⛔ caught; a NEUTRAL or `died` ending is ⛔ caught; (f) a return on a DIFFERENT number is ⛔ caught (row `13-1h`, recorded in `-631`); (g) ⛔ override exists (QE15 A). Admin: `RegisterFieldWorkerPage` and the approval screen show the refusal copy (Names) — ⛔ "Try again", ⛔ a link to the other Pariwar.
12. **AC12 — the officer who suspends a worker is reminded to tell them (`-630` Q5 (c) D).** After a successful Suspend (EVERY reason — `under_review`, `at_worker_request`), `WorkerActions.tsx` announces the done line followed by the existing *"Tell the worker."* (`fw.actions.tell`) — the shape End / Undo already use (`setAnnounce`). Reactivate and Move are ⛔ changed (the Panel named suspension only). ⛔ new copy; ⛔ a record that the worker was told (the cost accepted).

## Tasks / Subtasks

- [x] **Task 0 — governance first (AC9)**
  - [x] 0.1 `git fetch origin`; re-pin if `origin/main` moved (`git merge-base --is-ancestor 2962f5d28 HEAD`); re-derive the NUMBER
        FLOORS over every branch and worktree; re-check F1–F18 BY FUNCTION; re-quote every decision above by id + item; grep
        `.decision-log.md` and every `trustee-panel-routing-note-*` newer than `-626` for 13.6 / conduct / fraud / field-worker credit
        (#15, #23); the Niyamavali check (Policy meaning) — record the result there.
        **DONE 2026-12-24:** `git fetch origin` — `origin/main` = `2962f5d28` = the pin (unmoved; ⛔ re-pin); floors unchanged —
        decision `-621` main, `-624` 6.22d (local + origin), `-625` 11b.6 (local worktree) — and `-626`, which 11b.6 committed LATER the same day (its follow-up note ruled), re-checked before Task 0.3 ⇒ next `-627` — ⚠ 11b.6 then committed its OWN `-627` eighty seconds before this story's (both unpushed), so this story's decision was renumbered `-628` (BigDev, Task 0.3 below); migration `0240` main,
        `0243` 6.22d ⇒ ≥ `0244`; catalog 72 (every worktree but 6.22d's 76); roster Row 74 main, Row 75 6.22d ⇒ ≥ 76. F1–F18 verified
        at this pin earlier the same day by the v1.2 validate (main unmoved ⇒ still true). Decisions re-quoted by id + item in the same
        pass. Newer than `-621`: `-622`–`-626` (`-626` = 11b.6's follow-up note: designation asked at registration — it names field-worker registration DRAFTS, handed to row `13-9`, ⛔ 13.6) and the routing notes of 2026-12-20 (3.19a), 2026-12-23 (6.22d member ban), 2026-12-24
        (11b.6 ×2) — ⛔ mention of field workers, 13.6, conduct / fraud reasons, FR-86 or throttling (one `-62x` line names the
        field-worker SMS outbox `0206` as an outbox precedent only). Niyamavali: SILENT on field workers (Policy meaning).
  - [x] 0.2 Ask BigDev QE1–QE14 (AskUserQuestion, the recommended option first, each option's cost in the question itself); record
        the selected labels verbatim in a "Task 0.2 — answers" block. If any answer departs from A, re-run the whole story for "as
        built" sentences that describe the other option (#86(a)) BEFORE Task 0.3.
        **Task 0.2 — answers (BigDev, 2026-12-24, AskUserQuestion, four dialogs; labels verbatim):** QE1 *"A: two, no IP/device
        (Recommended)"*; QE2 *"A: env config (Recommended)"* (the defaults stated in the question accepted unchanged: 20 in 24 h;
        ≥ 20 people captured 30–90 days ago, < 25 % identity-checked); QE3 *"A: no throttle (Recommended)"*; QE4 *"A: rule it out
        (Recommended)"*; QE5 *"A: own table, officers (Recommended)"*; QE6 *"A: two keys (Recommended)"*; QE7 *"A: conduct +
        fraud_confirmed (Recommended)"*; QE8 *"A: not told (Recommended)"*; QE9 *"A: mint row 13-6a (Recommended)"*; QE10 *"A: queue +
        nav (Recommended)"*; QE11 *"A: one allow-list entry (Recommended)"*; QE12 *"A: active + under_review (Recommended)"*; QE13
        *"A: required, encrypted (Recommended)"*; QE14 *"A: skip this cron only (Recommended)"*. Every answer is A ⇒ ⛔ "as built"
        sentence describes another option; ⛔ #86(a) re-run needed.
  - [x] 0.3 Write the author-commit decision (next free id ≥ `-627` at the time; recorded as **`-628`** after 11b.6's own `-627` — see the DONE line below) recording QE1–QE14, the ONE variance list of AC7 (epic, PRD
        FR-86 / FR-53, architecture threat table), the departure from 13.1 QE12 / I8 (QE13 A), the departure from `boot.ts`'s throw
        (QE14 A), that `GET /signals/count` is ⛔ audited and why, that holding leg (a) on the PQ1 CONFIRM is BigDev's prudential
        choice, and that it *"AMENDS Row 50 … BY NAME"* (AC9); commit it ALONE.
        **DONE 2026-12-24:** decision **`2026-12-24-628`** (author-commit) committed ALONE — first as `-627` (`bc29ca92f`); 11b.6 had
        committed its own `-627` (`be4bc0ae2`) eighty seconds earlier, both unpushed; BigDev: *"Renumber 13.6 to -628 now (Recommended)"* —
        renumbered in one fix-forward records commit before the note was sent (the entry's Status line says so). It AMENDS Row 50 by name
        (item 17), names the QE13 / QE14 departures and the ONE variance list (item 15).
  - [x] 0.4 Write `trustee-panel-routing-note-2026-12-XX-story-13-6-conduct-endings.md` from the TEMPLATE (§0 run per question; THE ONE
        FACT first; honest cost per option; evidence last; the TOLD block); commit it ALONE; BigDev sends ([[feedback_shown_to_panel_means_sent]]).
        **DONE 2026-12-24:** `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-24-13-6-field-worker-patterns-and-conduct-endings.md`
        committed ALONE (`f93377b93`) — six questions (Q1 a CONFIRM; Q4 non-blocking); E4 run at writing (one grep fixed for the
        original's bold). **SENT 2026-12-24** (BigDev: *"note sent"*; the tip sent `8af6869ff`, E4 re-run there; channel and time ⛔ recorded) — ⛔ ruled yet ([[feedback_shown_to_panel_means_sent]]).
  - [x] 0.5 Records, each in its own commit: the roster row (AC9 legs (a)–(c)) + Row 48 (i) dated line + Row 26 dated line (the
        sweep's grants); `deferred-work.md` (13.1 C4, 13.1c C2, 13.1f C3 dated lines worded as AC9; 3.15 D3 "ruled out — on the
        branch"; 13.6-D1; KD1; KD2); the Row 50 dated line amending its gate by name (AC9 — #90(a)); row `13-6a-…` (if QE9 A) with its
        epics stub; the epics Story 13.6 VARIANCE annotation + the 3.15 P2 discharge line; the epics Story 13.1e POINTER (KD2); the PRD
        FR-86 / FR-53 and architecture threat-table annotations (AC7); this story's version line.
        **DONE 2026-12-24, each its own commit:** roster Row 76 + Row 48 (i) + Row 26 lines (`93eaf39c0`); Row 50 AMENDED by name
        (`c163751e7`); `deferred-work.md` 13.6-D1 / KD1 / KD2 + dated lines on 3.15 D3, 13.1 C4, 13.1c C2, 13.1f C3 (`8cd93cbd6`); row
        `13-6a-field-worker-marks-a-person-unreachable` + its epics stub (`0b1ef4d3c`); epics 13.6 VARIANCE + 3.15 P2 discharge + 13.1e
        POINTER (`3901e0d16`); PRD FR-86 / FR-53 + architecture annotations (`03944bafa`); then the `-627` → `-628` renumber and this
        version line (story v1.4).
- [x] **Task 1 — the two reasons (AC5)**
  - [x] 1.1 Migration A: the two `ADD VALUE IF NOT EXISTS` (own file). Migration B: replace `field_workers_state_reason_subset` from
        0204's body. ⚠ The migrator runs every pending file in ONE transaction: B compares `::text`, ⛔ an enum literal (TR1).
  - [x] 1.2 TS master tuple (append), terminate subset, Zod, `triggerWithReason`; the Drizzle CHECK text in `schema/field_workers.ts`;
        `meta/_journal.json`; contracts tuples + sync guard; regression spec; the `field_worker.terminated` description in
        `packages/events/src/registry.ts` (no longer "neutral" only); the hand-written terminate description in `emit-openapi.ts` that
        LISTS the reasons, then OpenAPI emit (anchors — [[project_openapi_yaml_anchor_renumbering]]); re-word the *"Re-examine when (1)
        Story 13.6 adds conduct reasons"* comment on `findEndedFieldWorkersByMobileIndex` (F2); the `field_worker.terminate` key
        comment in `rbac/permissions.ts` and the JSDoc above `terminateFieldWorker` in `field-worker/commands.ts` (both list reasons).
  - [x] 1.3 Admin: labels `fw.reason.conduct` / `fw.reason.fraud_confirmed` in `i18n-en.ts` — ⚠ `reasonLabel` is a template `t()`, so
        NOTHING fails to compile (TR2): update `apps/admin/tests/field-worker-derive.test.ts`'s `toEqual` map and
        `apps/admin/tests/field-worker-actions.test.tsx`; End dialog lists them (via the contracts tuple, F2); `RegisterFieldWorkerPage`
        renders them on the returning-number line.
  - [x] 1.4 Tests: terminate with each new reason from `active` / `suspended` / `pending_kyc`; undo and appeal of such an ending; the
        returning-number line shows it; suspend / post refuse them with 400 `request.validation` (a Zod enum failure — `dto.ts`'s
        *"a reason outside the act's own list … is 400"*) and write ⛔ event and ⛔ audit line. Re-point the two existing legs that
        assert the new values are refused (F2: `lifecycle.spec.ts` `'terminate with a labelling reason'` → `'conduct_concern'`; the
        contracts test's rejected list keeps `conduct_concern` only).
  - [x] 1.5 **AC11 — the return refusal.** `FIELD_WORKER_PANEL_RETURN_REASONS` in the domain (`field-worker/events.ts`, beside the subsets) and the contracts (`enums.ts`) + sync guard; the cross-tenant yes / no (`numberBarredByPanelReturnReason(servicePool, loginBlindIndex, { excludeFieldWorkerId? })` in the field-worker API module, the `numberHeldByCurrentWorker` SQL shape, a header naming `-631` and its SQL twin); the register handler: after the `previous_endings_shown` block, before the link / genesis; the approval handler (`approval-handlers.ts`): before the first command, reading the pending worker's own `field_worker_login_index.blind_index` row (the approval handler computes ⛔ hash today); the error in the module's `errors.ts` beside `numberPreviouslyEndedError` (the only home of field-worker errors — ⛔ a central mapping entry); the audit action `field_worker.return_refused` named in the handlers (audit actions have ⛔ central registry); OpenAPI (both routes' 409). Admin: refusal copy on `RegisterFieldWorkerPage.tsx` and the approval screen.
  - [x] 1.6 **AC12 — the Suspend reminder.** `WorkerActions.tsx` `setAnnounce`: `act === 'suspend'` → `${done} ${t('fw.actions.tell')}`; its test in `apps/admin/tests/field-worker-actions.test.tsx` (both suspend reasons; reactivate / move unchanged).
  - [x] 1.7 **Tests for 1.5** (live-DB, two Pariwars, each leg proven RED by a named mutant): same-Pariwar register — the shown line first, then the refusal on re-submit, ⛔ bypass by `link_to`; other-Pariwar register — the refusal ONLY, the body carrying ⛔ reason / date / Pariwar; approval refused; an UNDONE conduct ending ⛔ refused; a `left_voluntarily` / `died` ending ⛔ refused (control); the audit line written and awaited; the SQL list pinned to the constant; ⛔ worker, event or link row after a refusal.
- [x] **Task 2 — the pattern store and detection (AC1, AC3, I2–I7)**
  - [x] 2.1 Migration C: `field_worker_signals` (`signal_id` uuid pk, `pariwar_id`, `field_worker_id` (composite FK to `field_workers
        (pariwar_id, field_worker_id)` ON DELETE NO ACTION), `kind` TEXT CHECK, `window_from`, `window_to`, `observed` int ≥ 0,
        `checked` int NULL (CHECK: non-null iff `few_identity_checked`), `threshold_count` int, `threshold_percent` int NULL,
        `opened_at` default `now()`, `status` TEXT CHECK, `reviewed_at`, `reviewed_by` uuid, `reviewed_by_display`, `outcome` TEXT CHECK,
        `context` TEXT CHECK (NULL unless `has_reason`), `note_ciphertext` (`piiColumn(1, 'field_worker')` in the Drizzle schema —
        QE13 A, F17), `note_scrubbed_at` timestamptz NULL; the status CHECK of I6 (open ⇒ every review column NULL; reviewed ⇒ the
        review columns NOT NULL and exactly one of `note_ciphertext` / `note_scrubbed_at`)); partial UNIQUE `(pariwar_id,
        field_worker_id, kind) WHERE status = 'open'`; index `(pariwar_id, status, opened_at DESC, signal_id DESC)`; RLS + `twt_app`
        grants copied from the newest field-worker table (0234, visit plans — its no-delete / no-truncate trigger pair is the I6 shape;
        read 0205 / 0207 too); a guard trigger: ⛔ DELETE / TRUNCATE; UPDATE only `open → reviewed` setting exactly the review columns
        (I6 — ⛔ scrub writer yet). Also `policies/field-worker-signals-rls.ts` + `policies/index.ts` and an RLS policy-regression spec
        (template: `packages/domain/tests/integration/rls/field-worker-visit-plans-policy-regression.spec.ts`). ⚠ Teardowns: add
        `DELETE FROM field_worker_signals` immediately BEFORE every `DELETE FROM field_worker_visit_plans` in the test tree (0234 set the
        pattern; ~18 files across api / domain / jobs — find them with `git grep -l "DELETE FROM field_worker_visit_plans" -- '*tests*'`,
        and also check `git grep -l "DELETE FROM field_workers" -- '*tests*'` for any file that deletes workers without visit plans) —
        orphans would feed later sweeps and queue reads. Sweep / candidate legs run on the test's OWN Pariwar(s) (call the per-Pariwar
        function, ⛔ a whole-database tick on a shared database).
  - [x] 2.2 `packages/domain/src/attribution-code/signals.ts`: `findSignalPariwars(pool)` (AC1 — `SELECT DISTINCT pariwar_id FROM
        field_workers WHERE state IN ('active','suspended')`, bounded; named in QE11's fence entry as the Pariwar source) and
        `findSignalCandidates(client, { pariwarId, thresholds })` → rows `{ fieldWorkerId, kind, windowFrom, windowTo, observed, checked }`
        — workers `active` or suspended `under_review` holding a code (QE12), captures joined by holder-at-capture
        (`fwac.allocated_at <= ma.captured_at`, F4); windows computed from the DATABASE clock inside the SQL (⛔ a `now` argument —
        TR11); `assertTxBoundScope` first and `pariwar_id` bound in EVERY statement (I4); build on the FUNCTIONS (F7, TR3):
        `lineFilterSql(alias, joiningTypesPlaceholder)`, and for "identity checked" `stepsFromSql({ lines, l, pariwar, joiningTypes })` with
        `IDENTITY_CHECKED_SQL` on its alias `k` and `JOINING_EVENT_TYPES` bound — or export `judgedCtes` from `brought-in.ts`
        module-internally (⛔ through the barrel); the "after last review" floor per (worker, kind) AND the exclusion of pairs with an
        OPEN row (I7); bounded (`clampLimit`). Export through the barrel (update `exports.test.ts`) and reach it from jobs by QE11's
        route; ⛔ API door change (the API reads the table).
  - [x] 2.3 `packages/domain/src/field-worker/signals.ts`: `openSignals` (`assertPariwarScopeSet(client)` + equality against its
        `pariwarId` — ⛔ `assertTxBoundScope`, F16; INSERT … ON CONFLICT on the partial index DO NOTHING), `listSignals` (keyset; joined
        to `field_workers` on the CURRENT row, filtered to `district` when given), `countOpenSignals` (same filter), `reviewSignal`
        (`expected_status`; takes the ALREADY-encrypted `noteCiphertext`; maps the guard / 0-row update to 409).
  - [x] 2.4 Domain unit + live specs for 2.1–2.3, incl. EXPLAIN of the candidate query at a seeded 10k captures / 200 workers. ⚠ A
        Pariwar-wide windowed scan has ⛔ code equality, so `member_attribution_pariwar_source_idx` seeks on `pariwar_id` only — drive it
        per code (a LATERAL over the Pariwar's held codes, `attribution_source = code` and `captured_at >= window_from`) so the index
        seeks on all three columns; assert the Index Cond with ≥ 2 codes seeded
        ([[project_explain_index_cond_single_element_trap]]).
- [x] **Task 3 — the sweep (AC1, I1, I4)**
  - [x] 3.1 Queue name in `packages/queue`; `apps/jobs/src/scheduler/field-worker-signal-sweep.ts` copying F10 (own pool `max: 2`
        `.end()`ed at BOTH shutdown sites in `boot.ts`, RLS-bound refusal, `findSignalPariwars` then per Pariwar a scoped candidate
        read, per opened row `withCompensatingAudit` OUTER with `withPariwarScope` inside its `mutate`, system audit, `localConcurrency
        1`); boot wiring + env cron override; the five thresholds parsed ONCE in `boot.ts` with the QE2 defaults (integers > 0,
        percent 1–99) and passed through deps; a bad threshold or cron value per QE14 (A: ⛔ `createQueue` / `work` / `schedule`, call
        `boss.unschedule(QUEUE)`, ONE `logger.error` alarm, every other job starts; ⛔ a silent default).
  - [x] 3.2 Reach fence by QE11: (A) ONE reviewed `ALLOWED` entry for the sweep, its comment naming this story, 13.2 C4's own text and
        the Pariwar source (`findSignalPariwars`), and the fence header's *"door for jobs, not a 2nd entry"* line re-worded to cite C4's
        text; or (B) the jobs door — a second door rule in the fence code, its own pinned-export section, a door path without the string
        `attribution-code`, the code-SMS sweep moved onto it and its `ALLOWED` entry removed.
  - [x] 3.3 Tests: a tick opens the right rows; a second tick opens none and writes ZERO audit lines; a worker suspended `under_review`
        gets patterns; one suspended `at_worker_request`, one terminated and one `pending_kyc` — each seeded ABOVE both thresholds — get
        none (AC6 (c), with the state-predicate mutant); an open pattern survives the worker's suspension or ending; an RLS-bound login
        refuses with one alarm; a bad threshold value skips and unschedules only this cron (QE14); `field_workers` and the worker's
        stream unchanged (AC6 (d)).
- [x] **Task 4 — API (AC2–AC4)**
  - [x] 4.1 Keys (ONE bump, REUSE CHECK block, bundles, pins).
  - [x] 4.2 Contracts (`dto.ts`): the "wire" table, `.strict()` at every level; the forbidden-key test (AC6 (b)); OpenAPI.
  - [x] 4.3 `signal-handlers.ts` + routes: static `/signals` and `/signals/count` registered BEFORE `/:fieldWorkerId` (the `routes.ts`
        comment), both through the existing list gate (F15); the review under `/:fieldWorkerId/signals/:signalId/review` with
        `perWorker(review_signal)` + the ownership check (404); every per-worker handler re-qualifies by `gateDistrict(authorization)`
        in-transaction and answers a stale gate as `read-handlers.ts` does (F18); the review handler runs the content rules (note trim
        + 1–500 code points; context only with `has_reason` → the two 422 codes) and encrypts the note with `encryptFieldWorkerField`
        BEFORE the domain write; a FRESH preHandler array per route ([[index_fastify_traps]]); audit via `withCompensatingAudit`
        (ADR-0030); errors in `errors.ts`.
  - [x] 4.4 Integration specs: holders vs non-holders; a District Admin with ⛔ `district` → 403, naming another district → 403,
        naming their own → their workers only; a worker moved between gate and read → the stale answer; Pariwar isolation; review 400
        (shape) / 422 (both content codes) / 409 / 403 paths; the stored note is ciphertext (⛔ the plaintext in the row) and reads back
        decrypted; audit lines written.
- [x] **Task 5 — admin UI (AC3, AC2)**
  - [x] 5.1 Route `/p/$pariwarId/field-workers/patterns`, opening on a `DistrictPicker` (the `AppealsPage.tsx` shape, `allowAll` for
        a Pariwar-level reader); nav entry "Patterns to check" — with the open count from `GET /signals/count` (⛔ district) when it
        answers 200, the plain link WITHOUT a count when it answers 403 (QE10 — ⛔ hidden); the queue (status filter; keyset "Show
        more"; the worker's current state on each row); `WorkerSignals` panel in `WorkerDetail` beside `WorkerAppeals`; review form (outcome radio with ⛔ default,
        context only for `has_reason`, note); the help line on both; the drill-down link only when `opens_member_lines` (I5).
  - [x] 5.2 Copy exactly as "Names" (en; admin is English-only — check `i18n-en.ts` is the only locale); microcopy gate + test.
  - [x] 5.3 Component tests incl. ⛔ pre-selected outcome; the Suspend / End actions unchanged after a review.
- [x] **Task 6 — fences and the doc (AC6, AC8)**
  - [x] 6.1 `apps/api/tests/unit/field-worker-signals-fence.test.ts` (I1 + I2, AC6 (a)) — prove RED with THREE mutants: a sweep import
        of a command; `fieldWorker.suspendFieldWorker(` called by property access in the sweep; a `member-attribution/` src file naming
        `field_worker_signals`. ⚠ The I1 half matches WRITE forms only (`INSERT INTO` / `UPDATE` / `DELETE FROM` on `events_log` /
        `field_workers`) plus any `commands.ts` export name: the candidate SQL legitimately READS `field_workers`, and `lineFilterSql`
        reads `events_log`.
  - [x] 6.2 `docs/field-worker-anti-fraud.md`.
- [x] **Task 7 — verification**
  - [x] 7.1 Typecheck, lint, every affected suite, the microcopy gate (`pnpm microcopy:test` — root gate, outside turbo), `ci:local` on
        a fresh container ([[index_ci_and_db_tests]]); `git diff origin/main -- apps/api/src/modules/member-attribution` EMPTY (AC7).
  - [x] 7.2 Real-browser pass of the admin pages through the seeded launcher ([[project_admin_browser_pass_launcher]]): queue, panel,
        review, a 409, a District Admin's view, the End dialog's two reasons, the AC11 refusal (same Pariwar and another), the AC12 reminder.
  - [x] 7.3 Dev Record, File List, Change Log; row → review.
- [x] **Task 8 — landing records (AC10)** — only once landed. ⇒ ✅ DONE 2026-12-25 after the fast-forward (PR #414, `2abf09699..2cbb938de`; merged 2026-12-24
      20:39 UTC = 2026-12-25 02:09 IST; `ci.yml` on the PR tip: run `51659163231`, 44/44; `main` run `51663183273`: 44/44; both on exactly `2cbb938de`; `code-escrow-mirror` red on that push, as on every
      push to `main`). Row → done; `deferred-work.md` 3.15 D3 "Closed by Story 13.6", the build halves of 13.1c C2 and 13.1 C4 closed; roster
      Row 76 dated ((c) ⏳ OPEN); epics LANDED line. ⛔ Nothing is live.

### Review Findings

Code review 2026-12-24 (round 1, `bmad-code-review 13.6`; chunked A / B / C, three layers each, run in parallel; diff `main...HEAD` = `2abf09699..9ad2ddd37`). 1 decision-needed, 15 patch, 8 defer, 15 dismissed. Every finding below was read against the code at HEAD before it was rated; severities are the triager's, not the layers'.

- [x] [Review][Decision] **(RESOLVED — BigDev chose A; applied)** The End dialog never tells the officer that Conduct / Fraud confirmed bars the person in EVERY Pariwar until the Panel decides** (medium) — `apps/admin/src/modules/field-workers/WorkerActions.tsx`, `i18n-en.ts` `fw.actions.end.final`. The two reasons were added to the dialog's select (AC5), but the only confirm sentence is still *"…a Pariwar Admin can undo it; a worker who disagrees can appeal."* (grep: no per-reason hint; no `conduct` / `fraud_confirmed` handling in WorkerActions). AC11 then refuses the person in any Pariwar and the refusal text withholds the reason (`-631`), so the officer first learns of the consequence when a later registration is refused. The spec (AC5, AC11, AC12) does not ask for a hint, so this is not an AC violation. Options — **(A)** on choosing either reason show one fixed sentence built from the Panel's own words (*"…no Pariwar of the Trust can take this person on again as a field worker unless the Trustee Panel decides it"*; ⛔ new wording of the rule); **(B)** leave the dialog as is (the doc `docs/field-worker-anti-fraud.md` and the Row 50 hold carry it; cost: an officer ends someone for fraud without being told what it does). Recommended A. Not a Panel question: no change to what a person is owed or told, only whether the officer sees the sentence the Panel already ruled; BigDev's call (copy + a microcopy-gate pass).
- [x] [Review][Patch] **A 403 on the review form and on the worker panel shows the queue's "Choose a district you manage to see its patterns."** (medium) [`SignalReviewForm.tsx:78`, `WorkerSignals.tsx:27`, `derive.ts` `signals` surface] — neither place has a district picker; AC3 names a second 403 (a reviewer who lost the district). Give each its own surface key + sentence (the `fw.actions.noAccess.*` / `fw.appeals.noAccess.*` precedent) and a test that pins the text. (blind+edge+auditor)
- [x] [Review][Patch] **The review form drops the outcome when it unmounts mid-save, and sends / keys on the wrong string** (medium) [`SignalReviewForm.tsx` `submit`, Cancel button; `SignalsPage.tsx` `changeView`] — (a) Cancel stays enabled while `saving`; a district / filter change or closing the worker detail also unmounts the form; the `!mounted.current` early returns then skip `onSaved` / `onStale`, so the review is recorded but the list is not refreshed and a second review answers 409; disable Cancel while saving and run the refresh whether or not the form is still mounted. (b) The form validates `note.trim()` but sends `note` — send the trimmed string. (c) After a retryable failure an EDITED note mints a new idempotency key, so the replay answers 409 `signal_already_reviewed` ("Another officer…") for the officer's own review — keep the fields fixed until the attempt resolves or the officer cancels. (blind+edge+auditor)
- [x] [Review][Patch] **A semantically invalid cron crashes the jobs process and breaks QE14 A's "skip this cron only"** (medium) [`apps/jobs/src/scheduler/field-worker-signal-sweep.ts` `parseFieldWorkerSignalConfig` regex; `registerFieldWorkerSignalSweepCron` `boss.schedule`] — `61 * * * *` / `* * * * 8` pass `^(\S+\s+){4}\S+$`, `createQueue` + `work` have already run, then pg-boss's schedule parse throws out of `main()`. Parse with the same parser the scheduler uses (or catch `boss.schedule`, unschedule, alarm, `registered:false`) and add the unit legs (`99 99 * * *`, `61 * * * *`). (blind+edge)
- [x] [Review][Patch] **`GET /:fieldWorkerId/signals` has no stale-gate test, and its TR13 re-check is not under a lock** (medium) [`apps/api/src/modules/field-worker/signal-handlers.ts` `forWorker`; `signals.spec.ts` TR13 leg] — the only `authorization_stale` leg posts a review (M13); the read's re-check can be deleted with every test green (Task 4.4 names it). The read uses a plain `getFieldWorker`, the review `lockFieldWorkerForCodeRead` (FOR SHARE): a move committing between the check and the page still returns names and notes to the old district. Add the leg + a named mutant, and take the same lock or state why a read does not need it. (auditor+blind)
- [x] [Review][Patch] **Test legs the checklist and Task 4 name are missing** (medium) — `signals.spec.ts` / `return-refusal.spec.ts`: the review's missing-display-name block (`admin.display_name_missing`); AC11 (d) refusal-audit failure → 500 and nothing disclosed; cross-Pariwar and non-admin denial for the count, the per-worker panel and the review (only the queue is covered); the "ending UNDONE is not caught" leg re-ends the worker as `left_voluntarily` before asserting (L946) — assert the undone state itself; the nav's 403 leg (`field-worker-signals.test.tsx`) asserts the plain link after `setTimeout(0)`, and the pending state renders the same link, so it cannot fail (family: vacuous negative leg). (auditor+blind)
- [x] [Review][Patch] **No live two-connection race for `reviewSignal`, `openSignal` or the sweep's lost-open path** (medium — checklist family 2, REAL GAP) [`packages/domain/tests/integration/field-worker/signals.spec.ts`, `apps/api/tests/integration/field-worker/signals.spec.ts`, `apps/jobs/tests/field-worker-signal-sweep*.test.ts`] — I6 / I7 name the partial-unique index and the single `UPDATE … AND status='open'` as the backstops; every spec is sequential or mocks `openSignal`; the unit test replaces `withCompensatingAudit` with a pass-through, so `err instanceof FieldWorkerSignalAlreadyOpenError` is never proven to survive the real wrapper (a lost race could be counted `failed` and alarmed). Add: two concurrent reviews (exactly one 200, one 409), two concurrent opens, and a live lost-race through the real audit wrapper (skipped, `_rolled_back` twin). (auditor×2 + blind)
- [x] [Review][Patch] **`many_signups` has no upper time bound; a review committing mid-tick can make `window_from >= window_to`** (low) [`packages/domain/src/attribution-code/signals.ts` `MANY_SIGNUPS_CANDIDATES_SQL`; `field_worker_signals_window_check`] — add `captured_at <= now()` (and `AND g.window_from < now()`); the failure is a 23514 that repeats for that (worker, kind) until the clock passes the floor. (edge+blind)
- [x] [Review][Patch] **`THRESHOLD_CEILING = 3650` is not in the spec, applies to hours as well as days, and its comment is wrong** (low) [`field-worker-signal-sweep.ts`] — "a year of hours" is 8760; a legitimate `FW_SIGNAL_MANY_SIGNUPS_COUNT` / `_FEW_CHECKED_MIN` above 3650 disables the whole sweep. Per-key ceilings (hours 8760; counts as the spec's "integers > 0" with a typo guard), fix the comment, update the unit legs. (auditor)
- [x] [Review][Patch] **A review note of only zero-width / format characters passes the content rule** (low) [`signal-handlers.ts` `normalizeSignalNote`] — `trim()` does not strip U+200B etc.; the note is sealed as "effectively empty". Reject a note with no visible character after removing `\p{Cf}` / whitespace; mirror in the form. (edge)
- [x] [Review][Patch] **"Show more" is not announced and focus is lost on close** (low — family 13 (d)) [`SignalsPage.tsx`, `WorkerSignals.tsx`, `i18n-en.ts` `fw.signals.moreLoaded` (defined, never used)] — announce the loaded page; return focus to the "Record what you found" button on Cancel and to a heading / the status line after save or stale in `WorkerSignals`; disable the panel's "Show more" while `isFetchingNextPage` (the page does). (blind+edge+auditor)
- [x] [Review][Patch] **Records: Row 76 / Row 50 disagree on what gates terminate-with-conduct; Row 76's header is stale; one OpenAPI sentence names the wrong endpoint** (low-medium — closure honesty, family 10) [`docs/launch-gate-inventory/inventory-roster.md` Row 76 / Row 50 / Row 48 (i); `emit-openapi.ts` terminate description] — Row 50's amendment says (a) only, Row 76's gate_name says (a), (b), (c); the dated line "(a) MET … gate still holds" adds a condition ("Story 13.6 LANDED") that is no leg of either row; the header still reads "Row 74 highest on main, Row 75 held by 6.22d", "(a)–(c) OPEN at creation", "72 → 73 … 76 → 77 if 6.22d lands first"; leg (a)'s ⛔ sentence is garbled; "for how long" (Q5, retention) looked unruled while (a) is "MET for the answers" — ⚠ CORRECTED in the fix: `-630` Q5(a) A DID rule it ("for good": the officer's note is removed 8 years after the worker is ended; the removal is NOT built — row `13-1e`, KD2), so the dated line records the answer and the unbuilt removal, nothing more. Criteria are append-only: add ONE dated clarifying line per row, ⛔ edit a criterion. The terminate summary says the mobile "can be re-registered only by a decision of the Panel — 409 `field_worker.return_needs_panel_decision`"; that 409 belongs to register and approve — reword. (auditor+blind+edge)
- [x] [Review][Patch] **The source fences and the contract guards are narrower than their claim** (low-medium — "gate scope = semantics") [`apps/api/tests/unit/field-worker-signals-fence.test.ts`; `packages/contracts/tests/field-workers-signals.test.ts`; `apps/admin/tests/field-worker-signals.test.tsx` I3 copy guard] — I1 `WRITE_FORM` needs the table name right after `UPDATE` / `INSERT INTO` / `DELETE FROM` (misses `UPDATE ONLY`, `public.` qualified, template-interpolated names, drizzle `.update(fieldWorkers)` / `.insert(eventsLog)`); I2 `importsPatternModule` sees only static top-level imports (not `import()` / `require`) and `PATTERN_NAME` misses `FIELD_WORKER_READ_SIGNALS_KEY` / `…REVIEW_SIGNAL_KEY`; the forbidden-key regex has no `likelihood|probability|flag|suspic|verdict|level|tier|next_step|should_`, skips the Query / Params schemas, and the unanchored `phone|mobile` rejects any future key containing "mobile"; the sync guard binds four tuples but not the page caps and note limits that exist in both packages (the 13.1d precedent binds its cap); the I3 copy guard scans only `fw.signals.*` / `fw.nav.signals*` (not `fw.err.signal*`, `fw.reason.conduct`, `fw.reason.fraud_confirmed`) and its word list has no `unusual|abnormal|suspect|anomal|likely` — `fw.signals.intro` says "used in an unusual way". Widen each, plant each missed form in its teeth test, and either reword the intro or record why "unusual" is allowed. AC6 (b) also has no named mutant (M15 is absent from the table): run one and record it. (blind+auditor)
- [x] [Review][Patch] **The API role can set any `reviewed_at`, and `reviewed_at` is the I7 floor** (low-medium — DB backstop, family 5) [`packages/domain/migrations/0246_field-worker-signals.sql` guard trigger; `reviewSignal`] — nothing ties `reviewed_at` to the clock or to `opened_at`; a review with a future `reviewed_at` mutes that (worker, kind) until then and the row is then frozen. Add `reviewed_at >= opened_at AND reviewed_at <= now()` to the guard (0246 is already applied on the 13.6 test database — leave it BYTE-FOR-BYTE and `CREATE OR REPLACE` the guard function in a NEW migration 0247, live-DB gotcha #9; the policy-regression spec pins the new body). (blind)
- [x] [Review][Patch] **The count route has no rate limit and no note saying so** (low) [`apps/api/src/modules/field-worker/routes.ts` `signals/count`] — the queue route sets `limits.read`, the count (polled by the nav on every field-worker page) does not. Set it, or record why not. (blind)

- [x] [Review][Defer] **`findSignalPariwars` stops at 1000 Pariwars, always the same tail, no re-examination trigger; the `>=` alarm also fires at exactly 1000** [`packages/domain/src/field-worker/signals.ts:92`, `field-worker-signal-sweep.ts`] — deferred: needs more than 1000 tenants; the cap is documented as a bound and alarmed (four layers raised it). Trigger recorded.
- [x] [Review][Defer] **A candidate that fails to open for a non-race reason is re-read first every tick and can fill `SIGNAL_CANDIDATES_MAX`; no per-candidate SAVEPOINT isolation shown** [`attribution-code/signals.ts`, `field-worker-signal-sweep.ts`] — deferred: needs a real persistent fault; the next tick retries, and the alarm names it.
- [x] [Review][Defer] **Undo-ending and the new-number route restore a worker without AC11's cross-Pariwar check** [`undo-handlers.ts`, `new-number-handlers.ts`] — deferred: AC11 is scoped to register and approve; (e) and (f) say an UNDONE ending and a DIFFERENT number are not caught. Reachable only when the same person was ended elsewhere for conduct / fraud and a different Pariwar then undoes an older neutral ending — whether that is "taken on again" is a rule question for the Trust, not a code fix; recorded with its trigger.
- [x] [Review][Defer] **The identity-checked pattern re-runs a large per-line scan hourly with an unused `events_log` lateral** [`attribution-code/signals.ts`, `read.ts` `stepsFromSql`] — deferred: performance only, hourly, per Pariwar.
- [x] [Review][Defer] **The signal cursor reuses the worker-list codec and is not bound to status / district / worker** [`field-worker/signals.ts`] — deferred: a foreign cursor yields a wrong or empty page, never data from another Pariwar.
- [x] [Review][Defer] **`refresh()` after a review re-reads and re-audits every loaded page** [`SignalsPage.tsx`, `WorkerSignals.tsx`] — deferred: extra audited reads, no wrong data; the fix (refetch one page) needs a design choice.
- [x] [Review][Defer] **Integration tests draw mobiles from a 5-digit random range; the cross-tenant AC11 bar turns a collision or a leftover conduct-ended row into a spurious 409** [`return-refusal.spec.ts`, `conduct-endings.spec.ts`] — deferred: test hygiene.
- [x] [Review][Defer] **Until Row 26 grants the jobs login, the sweep raises one warn per Pariwar per tick (up to 1000 lines an hour) with `code:42501`** [`field-worker-signal-sweep.ts`] — deferred: the missing grant is the recorded go-live leg (Row 26 / Row 76 (c)); a short-circuit after the first 42501 is the only code change.

**Round 1 resolution (2026-12-24, same session).** BigDev: D1 = A, apply every patch — all 15 patches and D1 applied by five agents on disjoint files and committed — migration `531237b69`, code and tests `32f755203` (the findings and these notes: the records commit after them); every new leg proven RED on a mutant its author names, except where stated below. New migration **0247** (the guard function replaced; 0246 byte-for-byte unchanged) applied to the 13.6 test database (247 rows). Mutants for the contracts guard (AC6 (b), the missing "M15"): M15a–M15h (drop `.strict()` on the threshold; add `severity`, `likelihood` (Count query), `suspicion_level` (Params); drop the new words; unanchor `phone|mobile`; page cap 25→50; note shape cap 2000→3000) — all RED. My re-run after the fixes: admin 161, API unit 19, jobs unit 45, contracts 10, domain live (signals, concurrency, detection, RLS policy-regression) 44 on :5444 — all passed. The agents' own full runs: admin 3027, API unit 1644 (+1 skipped), API integration 2915, domain 10328 (one `ground-inspection.spec.ts` event-order tie failed once, passed alone 28/28 — a known tie class, not this change), contracts 2057, jobs 2636; typecheck and eslint clean in every touched package; `microcopy:test` / `microcopy:check` green.
Left OPEN, not claimed fixed: (1) the cron's FIELD values (`61 * * * *`) are caught at `boss.schedule`, not up front — `cron-parser` is not a dependency of `apps/jobs`; adding it (for an up-front check and a leg against the real parser) is BigDev's call; (2) the new `flag*` / `level` / `tier` words in the contracts key guard and the I3 copy guard are a denylist — a synonym still passes; (3) leg "cross-Pariwar / non-admin denial on count, panel, review" is characterization only (the gates sit in `routes.ts`; no mutant); (4) the partial-unique index itself has no mutant (test DDL on the shared table is barred) — the `ON CONFLICT` mutants prove the 23505 backstop; (5) `MERGE INTO` / `TRUNCATE` are not in the I1 write-form regex; (6) ~~`-630` KD2 asks for a dated pointer under Story 13.1e in `epics.md` and none exists~~ — ⚠ WRONG, CORRECTED in round 2: the pointer EXISTS (`epics.md` under Story 13.1e, "POINTER (2026-12-24, Story 13.6 KD2 … `-628` item 13)", added in `d44e6917c` on this branch); the records agent's grep missed it and the claim was passed on unchecked — the obligation is MET; (7) the Row 76 / Row 50 reading — the roster line states Row 50's legs plus Row 76 (a) and does NOT narrow Row 76's `gate_name` (which also lists (b) and (c)); a single narrower statement is a decision for BigDev, not a review fix. New copy BigDev has not yet read: `fw.actions.end.barred`, `fw.signals.review.noAccess`, `fw.signals.panel.noAccess`, `fw.signals.review.locked`, and the reworded `fw.signals.intro` (old "…used in an unusual way…" → "…crosses a set threshold…"). Row stays `review`; Task 8 (landing records) is untouched.

#### Review Findings — round 2 (the round-1 fix set `9ad2ddd37..32f755203`, 2026-12-24; Blind Hunter, Edge Case Hunter, Acceptance Auditor in parallel)
0 decision-needed, 8 patch, 5 defer, 11 dismissed. The Auditor found NO AC or invariant violation and confirmed 0246 byte-for-byte unchanged, I6 / I7 / I1 / I3 intact, and the new copy carrying no verdict. The findings below are the fixes' own defects and weak legs.

- [x] [Review][Patch] **`registerFieldWorkerSignalSweepCron` treats EVERY `boss.schedule` error as a bad cron** (medium — three layers) [`apps/jobs/src/scheduler/field-worker-signal-sweep.ts` `catch (err)` around `boss.schedule`; the unit leg that pins a `23503` as the same skip] — a transient fault (connection reset, deadlock, a missing queue row) used to restart the process; now it disables the sweep for the process lifetime, REMOVES a valid schedule left by an earlier deploy, and the alarm blames the operator's cron. And if `boss.work` throws after a good `schedule`, a schedule is left enqueueing jobs no worker takes (the hazard the header warns of). Fix: only an error WITHOUT a database / network code (a pg SQLSTATE `^[0-9A-Z]{5}$`, `ECONN*`, `ETIMEDOUT`, …) is the bad-cron skip — a coded error is rethrown (⛔ unschedule, ⛔ the cron alarm); wrap `boss.work` so a failure unschedules before it rethrows; change the `23503` leg to "rethrown, nothing unscheduled", add legs for a plain parser-shaped error (skipped) and for `work` throwing. (blind+edge+auditor) — 🔎 MUTANTS (round 3): the fault test was widened and every new leg proven RED (15 mutants, see the round 3 resolution); the original round-2 legs (rethrow ⇒ no unschedule, `boss.work` throwing ⇒ unschedule) were NOT mutated by round 2 and only the anchoring / rethrow parts re-ran under round 3's mutants.
- [x] [Review][Patch] **The I3 / I5 forbidden-key guard was NARROWED for phone / mobile keys** (medium — three layers) [`packages/contracts/src/field-workers/signals.ts` `FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN`; `field-workers-signals.test.ts` control list] — the old substring rule rejected `mobile_last4`, `mobile_masked`, `mobile_hash`, `mobile_e164`, `phone_hash`, `phones`, `worker_phone_last4`; the new one (`phone|mobile` only at the END or before `number|no|num|digits|ciphertext|blind_index`) passes them, so the guard that keeps a member's phone off the pattern wire is silent for the derived forms. The round-1 finding ("unanchored `phone|mobile` rejects a future key containing mobile") steered the wrong way: for I5 a false reject is cheap, a false pass is not. Fix: reject ANY `phone` / `mobile` segment (`(^|_)(phones?|mobiles?)($|_)`), plural included; the control list drops `mobile_app_version`; the pinned-reject list gains the derived forms above; prove RED by mutation. (blind+edge+auditor) — 🔎 MUTANTS (round 3): the `\d*` and the plurals proven RED; the round-2 phone / mobile segment rule itself was not mutated.
- [x] [Review][Patch] **The API race leg's "both parked" wait counts every waiting `UPDATE field_worker_signals` in the database** (low-medium — three layers) [`apps/api/tests/integration/field-worker/signals.spec.ts` `parkedReviewUpdates` / `waitForParkedReviews`; check `signals-concurrency.spec.ts` for the same shape] — another spec's parked UPDATE on the shared DB satisfies `n >= 2` early, the holder commits before both reviews are parked, and the leg still passes without showing the interleaving it claims. Fix: count only backends whose `pg_blocking_pids(pid)` contains the holder's pid (or that carry this test's signal id / `application_name`); mutate (an extra foreign waiter) to prove it can no longer be satisfied early. (blind+edge+auditor) — ✅ APPLIED in `861b0bf62`: `parkedBehind(holderPid)` follows the blocking chain from the holder's backend and counts only `UPDATE field_worker_signals`; a scoping leg parks two UNRELATED UPDATEs and shows the old count sees them and the new one does not. Run on a FRESH database `twt_136_r2` (migrated 247): the spec 17/17; mutant `waitForParkedReviews` back on the unscoped count ⇒ the scoping leg AND the I6 race leg RED (2 failed), file restored. `signals-concurrency.spec.ts` (domain) has no database-wide wait (a barrier; `pg_stat_activity` appears only in its header comment) — nothing to change; domain `field-worker/signals` 8 + `signals-concurrency` 5 + `attribution-code/signals` 17 pass.
- [x] [Review][Patch] **"Show more" — a focused button that becomes `disabled` drops focus, the announcement can fire for the wrong list or for nothing, and a repeat failure on the panel's retry is silent** (low-medium, accessibility — two layers) [`SignalsPage.tsx`, `WorkerSignals.tsx`, `tests/field-worker-signals.test.tsx` "focus is never lost" legs] — browsers blur a button that turns `disabled` (and one that unmounts on the last page drops focus to `<body>`); jsdom keeps focus on a disabled button, so the legs only check `.disabled` and cannot see it (the known jsdom quirk — such a leg is vacuous). Use `aria-disabled` + an in-flight guard (as Save does) instead of `disabled`; on the last page move focus to the first newly loaded item or the heading; announce "More patterns shown." only if the view / query key is unchanged since the click AND the page added at least one item; the panel's retry gets a pending state (aria-disabled + a short polite "Trying again." / the alert re-announced) so a second failure is heard; assert `document.activeElement` explicitly. (blind+edge) — 🔎 MUTANTS (round 3): the view-key guard, the `isFetching` wait and the view-key clear proven RED; the `aria-disabled` hold, the last-page focus and the retry status were NOT mutated.
- [x] [Review][Patch] **The review form: a failure after the form unmounts mid-save is swallowed; Cancel after a retryable failure then reopen gives a false "another officer" 409; Enter on a radio disables the focused radio; a 409 `authorization_stale` shows the approvals copy** (low-medium — blind, edge, auditor) [`SignalReviewForm.tsx` (the `!mounted.current` branches, Cancel, `disabled={locked}`), `derive.ts` (the `signalReview` surface)] — (a) a non-stale failure after unmount (5xx / 429 / 403 / network) says and does nothing: add an `onFailed(guidance)` prop that sets the page's line, runs the sign-in redirect for `g.signIn`, and refreshes the list (as `onStale` does); (b) Cancel while the answer is locked after a retryable failure must refresh the list (the first attempt may have committed — a timeout), so a recorded review shows before the officer reopens (no fresh Idempotency-Key meets a 409 they cannot explain); (c) lock the controls with `readOnly` / `aria-disabled` semantics, not `disabled`, so focus stays where it is (implicit submit on a radio no longer drops it to `<body>`); (d) `field_worker.authorization_stale` on the review surface refreshes the list and shows a sentence for THIS screen (the worker's district changed — reload the patterns), not `fw.approvals.moved`. Tests with real `t()`; prove each RED. (blind+edge+auditor) — 🔎 MUTANTS (round 3): Cancel-refresh focus and the select's key guard proven RED; `onFailed`, the `readOnly` hold and the stale sentence were NOT mutated.
- [x] [Review][Patch] **The blank-note rule is under-broad and written twice** (low-medium — two layers) [`SignalReviewForm.tsx`, `signal-handlers.ts` `normalizeSignalNote`] — `[\p{Cf}\s]` leaves control characters (`\p{Cc}`), variation selectors (U+FE00–FE0F), U+034F, Hangul filler U+3164 / U+115F / U+1160, braille blank U+2800, Khmer U+17B4 / U+17B5: a note of only those is sealed and shown as a finding; and the same regex is hand-copied client and server (only the server copy has a unit test). Fix: ONE `hasVisibleCharacter(text)` exported from `@twt/contracts` (the package both already import), covering all of the above (Devanagari combining marks are Mn / Mc and are NOT stripped — ZWJ / ZWNJ inside a word are unaffected because the word has letters), used by both; unit legs built with `String.fromCharCode`; the form's leg asserts it calls the shared function's verdict. (blind+edge) — 🔎 MUTANTS (round 3): the three new classes proven RED in the contracts and API legs; the round-2 alternatives (fillers, variation selectors, braille blank) were NOT mutated.
- [x] [Review][Patch] **The I1 write-fence regex has false positives and its writer set is too narrow** (low-medium — blind + edge) [`apps/api/tests/unit/field-worker-signals-fence.test.ts` `WRITE_VERB_THEN_NAME_ELSEWHERE`, `writerModules()`, `actedTables()`] — a literal ending in `update` (`FOR UPDATE`, `'could not update'`) is flagged (a read-only `SELECT … FOR UPDATE` lock in a pattern file would fail the build); `DO UPDATE ` + `${set}` is read as a write; `writerModules()` takes only `*-commands` / `-project` / `-supersede` files, so a pattern file calling `insertLoginIndex` / `replaceLoginIndex` (`login-index.ts`), `writeFieldWorkerNotices` (`notices.ts`) or `enqueueFieldWorkerCodeSms` (`code-sms.ts`) passes with no hit (the SQL lives in the other file); `actedTables()` reads only single-quoted `pgTable('name'`. Fix: anchor the verb to a SQL statement start (start of literal, `;`, newline) and exclude `FOR UPDATE` and `DO UPDATE`; derive the writer set from every domain module whose source writes an ACTED table (not by file name); read double-quoted / template table names too; add `MERGE INTO` and `TRUNCATE`; teeth for each new form and each new false-positive guard; report any legitimate file newly flagged (⛔ silently allow it). (blind+edge) — 🔎 MUTANTS (round 3): ten mutants on the widened anchor, COPY, comma-list TRUNCATE and the schema qualifier proven RED; the derived writer set and the double-quoted / template table names were NOT mutated.
- [x] [Review][Patch] **Records: the resolution paragraph's open item (6) was wrong** (low — closure honesty) — corrected above in this commit's text; add the round-2 resolution paragraph when the patches land. (auditor)

- [x] [Review][Defer] **Millisecond truncation could still make `window_from >= window_to`** [`attribution-code/signals.ts`, `findSignalCandidates`'s `Date` round-trip] — deferred: needs a review floor within the same millisecond as `now()`; the next tick retries; the test sleeps 15 ms to stay clear of it.
- [x] [Review][Defer] **After a retryable failure the form locks the note, so fixing a typo means Cancel (which discards it)** [`SignalReviewForm.tsx`] — deferred: a deliberate trade for the idempotency key (round-1 patch 3 (c)); a "keep my text on Cancel" is a design call.
- [x] [Review][Defer] **`signals/count` shares the `read` limiter budget (officers behind one NAT can 429; the nav falls back to the plain link)** [`routes.ts`] — deferred: low; a dedicated named limit if it is ever seen.
- [x] [Review][Defer] **`fw.actions.end.barred`'s test asserts the real `t()` text but not a wording drift from the Panel's sentence** [`field-worker-actions.test.tsx`] — deferred: pin the literal when BigDev has read the copy.
- [x] [Review][Defer] **Guard (d) of 0247 refuses a legitimate review if the DB clock steps back below `opened_at` (raw P0001 → 500, retryable)** [`0247`] — deferred: needs an NTP step or a failover to a node behind the pattern's `opened_at`; the next attempt after the clock passes succeeds.

Dismissed (11): `g.window_from < now()` is an equivalent mutant (stated in the round-1 resolution; kept as the belt); `FOR SHARE` on the per-worker GET (the `read-handlers.ts` code-read precedent; no lock cycle — the Edge Case Hunter traced it; a move waits, which is the point); the dead-Cancel-guard note (the visible Cancel IS held; the unmount path is covered by `onFailed` above); `mobile_app_version`-style over-match (superseded by the key patch); the cron legs' hand-coded fake of pg-boss and the cross-tenant characterization legs (both already OPEN in the round-1 resolution); and five others that restate an already-recorded open item.

**Round 2 resolution (2026-12-24, resumed after a crash).** BigDev selected apply-every-patch; the session that applied them died before it recorded anything. This session found patches 1, 2, 4, 5, 6 and 7 and the code of patch 3 already WRITTEN in the tree (nothing was re-applied or rewritten) and committed them as `861b0bf62` after re-checking: admin `field-worker-signals` + `field-worker-derive` 132 passed; contracts 12; jobs sweep 58; API unit (`field-worker-signal-note`, `field-worker-signals-fence`) 25; `tsc` clean in contracts, admin, jobs and api (`pnpm typecheck`, the 4 GB script); eslint clean on every changed file. Patch 8 is this paragraph.
**Follow-up, same day (BigDev: "fresh database"):** patch 3's legs were run on a new database `twt_136_r2` created beside `twt_dev` in `twt-test-pg` (:5433) and migrated to 247 (the shared `twt_dev`, at 244, was not touched) — see patch 3 above; patch 3 is CLOSED and (a) and (c) below are DISCHARGED. **Not verified, said plainly:** (a) ~~patch 3's integration legs were NOT run~~ — run, see above. (b) The "proven RED on a mutant" claims for the new legs belonged to the crashed session and were NOT re-run here — treat none of them as proven. (c) ~~`signals-concurrency.spec.ts` was not checked~~ — checked, nothing to change. (d) No `ci:local`; the PR's CI is the gate (ADR-0047). Row stays `review`.

#### Review Findings — round 3 (the round-2 fix set `32f755203..59d1dbf82` = code commit `861b0bf62`, 2026-12-24; Blind Hunter, Edge Case Hunter, Acceptance Auditor in parallel, read-only)
0 decision-needed, 9 patch, 6 defer, 11 dismissed. The Auditor found NO AC or invariant violation, checked each of the eight round-2 patches against the diff (all present) and found the three new strings (`fw.signals.review.moved`, `fw.signals.panel.moved`, `fw.signals.retrying`) free of verdict, advice, risk or sanction wording. Triage ran the real regexes: the fence misses `WITH … UPDATE`, `) INSERT INTO` and `EXPLAIN ANALYZE UPDATE` (all no match); `hasVisibleCharacter` calls U+180B / 180C / 180D / 180F, U+FFF0, U+E0000 / E0002 and U+E000 visible (the repo's own `NAME_INVISIBLE` in `field-worker/handlers.ts` already carries `\p{Default_Ignorable_Code_Point}\p{Co}\p{Cn}`); `isInfrastructureFault` calls `EAI_AGAIN` and `ERR_SOCKET_CLOSED` not-a-fault. Every finding is the fixes' own defect or a weak leg.

- [x] [Review][Patch] **The I1 write-fence anchor has false NEGATIVES: a write verb after a CTE's closing `)`, `WITH …`, `EXPLAIN [ANALYZE]`, `PREPARE … AS` or a leading comment is not seen; an interpolated `COPY ${t} FROM`, a comma-list `TRUNCATE a, ${t}` and a non-`public` schema qualifier escape the name-elsewhere form** (medium — blind + edge + auditor) [`apps/api/tests/unit/field-worker-signals-fence.test.ts` `WRITE_VERB_THEN_NAME_ELSEWHERE` (`(?:^|[;\n(])\s*VERB`)] — round 2's anchor fixed the `FOR UPDATE` / `DO UPDATE` false positives and opened the opposite hole: `` `WITH c AS (SELECT 1) UPDATE ${t} SET …` `` returns no match, so a pattern file writing an interpolated table passes I1 (the pre-patch unanchored regex caught it); the new teeth plant the verb only after `;`, a newline or `(`. Fix: keep the exclusions (`FOR `, `DO `, `NO KEY ` before `UPDATE`) and widen the boundary — a verb preceded by `)` or whitespace-after-`)`, `WITH … AS (…)`, `EXPLAIN [ANALYZE|VERBOSE]`, `PREPARE x AS`, `/* … */`; add `COPY` to the name-elsewhere form; let a comma-list TRUNCATE head end in `, `; accept any `schema.` qualifier (`"?[a-z_]+"?\s*\.`). Teeth for each new form AND a control that `SELECT … FOR UPDATE` / `ON CONFLICT … DO UPDATE SET ${set}` still pass; prove RED by mutation. (⛔ the `['UPDATE', t].join(' ')` concatenation form — dismissed below.)
- [x] [Review][Patch] **`hasVisibleCharacter` still calls default-ignorable, unassigned and private-use characters visible** (low-medium — blind + edge) [`packages/contracts/src/field-workers/signals.ts` `INVISIBLE_CHARACTERS`] — a note of only U+180B–U+180D / U+180F (Mongolian free variation selectors, Mn), U+FFF0–U+FFF8 (unassigned, default-ignorable), U+E0000 / U+E0002 (unassigned tag range) or U+E000 (private use) is sealed and shown as a finding — the failure round 2 set out to close. Fix: add `\p{Default_Ignorable_Code_Point}`, `\p{Co}` and `\p{Cn}` to the invisible set (the sibling rule `NAME_INVISIBLE` in `apps/api/src/modules/field-worker/handlers.ts` and `fee-bank-date.ts`'s visible-glyph rule already do); a lone combining mark (Mn, e.g. U+0301 or U+093F) stays VISIBLE — Devanagari matras are not stripped (kept deliberately, dismissed below). Unit legs built with `String.fromCharCode` / `fromCodePoint` (the contracts and API legs); mutate (drop the new class) to prove RED.
- [x] [Review][Patch] **`isInfrastructureFault` calls many real database / network faults a BAD CRON** (medium — blind + edge) [`apps/jobs/src/scheduler/field-worker-signal-sweep.ts` `isInfrastructureFault`, the `catch` in `registerFieldWorkerSignalSweepCron`] — the code test is `/^[0-9A-Z]{5}$/` or `/^E[A-Z0-9]+$/`, so `EAI_AGAIN` (a DNS blip at boot), `ERR_SOCKET_CLOSED`, `ERR_TLS_*`, `CERT_HAS_EXPIRED`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE` (underscore codes) are not faults; the message list misses `Client has encountered a connection error and is not queryable`, `Client was closed and is not queryable`, `Cannot use a pool after calling end on the pool`; `cause.code` and an `AggregateError`'s `.errors[]` are not read. Result for each: `unschedule` removes a valid schedule from an earlier deploy, ONE "must be a valid cron" alarm blames the operator, `{registered:false}`, pattern-noticing stays off until the next deploy — the exact failure round 2 meant to remove. Fix: `/^E[A-Z0-9_]+$/` plus `ERR_`, `CERT_`, `UNABLE_TO_` / `DEPTH_ZERO_` prefixes; read `err.cause` (one level) and each `err.errors[]`; the three pg messages; legs for an underscore code, a `cause` wrapper, an `AggregateError`, the three pg messages, AND the three prefixes round 2 left unpinned (`name: 'TimeoutError'`, `timeout expired`, `handler execution exceeded `); a parser-shaped error stays the skip. (The structural inversion — only a positively parser-shaped error is the skip — is deferred, CR3-W5.)
- [x] [Review][Patch] **Cancel after a retryable failure that DID commit: the refresh removes the pattern, the focused "Record what you found" button unmounts, focus falls to `<body>`** (low-medium, accessibility — edge) [`SignalItem.tsx` (`refocusOpen`), `SignalsPage.tsx` / `WorkerSignals.tsx` `onCancel(true)`] — sequence: Save → 503 (committed), the form is held, the officer presses Cancel; `setReviewing(null)` focuses the open button, `refresh()` re-reads under the `open` filter, the pattern is gone. `onSaved` / `onStale` move focus to the heading when the form was open; this path does not. Fix: after the `mayHaveCommitted` refresh settles, if the pattern is no longer in the list focus the heading (the same rule as `onSaved`); a leg with real timers / a deferred refetch asserting `document.activeElement` is the heading (⛔ `.disabled`); prove RED by mutation.
- [x] [Review][Patch] **`useShowMore`: a numeric `focusOwed` that never finds its item stays armed and later steals focus; the "another list is not announced" leg may pass without the guard** (low — blind + edge) [`apps/admin/src/modules/field-workers/useShowMore.ts` focus effect; `tests/field-worker-signals.test.tsx` "a page that lands after the officer asked about ANOTHER list"] — if `listRef.current.children[focusOwed]` never becomes an element (a refresh shrank the list, a filter hid the new page), `focusOwed` is never cleared; a later `itemCount` change while focus is on `<body>` (after a Cancel or a save) focuses an unrelated `<li>`. Fix: clear `focusOwed` when `viewKey` changes, on unmount, and when the index is `>= itemCount` after the list has settled. The "another list" leg asserts only `textContent === ''`: add a positive control that the old fetch's `.then` ran (or that the same page DOES announce for the same key) and mutate (delete the `viewKeyRef.current !== askedFor` guard) to prove RED.
- [x] [Review][Patch] **The held context `<select>`: Space / Enter still opens the native picker, and its Arrow-key guard has NO leg** (low — blind + edge) [`SignalReviewForm.tsx` `fw-signal-context`; `tests/field-worker-signals.test.tsx` "a held group does not walk focus"] — `aria-disabled` does not stop a `<select>` from opening; a pick is discarded by `onChange` but the open list is an interactive control on a held form; deleting the select's `onKeyDown` stays green (the leg exercises only a radio). Fix: while `locked`, `preventDefault` the keys that open or change it (`Arrow*`, ` `, `Enter`, `Home`, `End`, `PageUp/Down`) — focus stays on the control; a leg that fires each key on the held select and asserts the value is unchanged and the key's default was prevented; prove RED by deleting the guard.
- [x] [Review][Patch] **`parkUnrelated` leaks a held row lock and three pool clients if its wait times out** (low-medium, test hygiene — blind) [`apps/api/tests/integration/field-worker/signals.spec.ts` `parkUnrelated`; the I6 leg calls it before its `try`] — the holder `BEGIN … FOR UPDATE` and two waiters are opened, then `waitForParkedReviews(holderPid, 2)` is awaited outside any `try` / `finally`; an 8 s timeout fails the leg loudly but leaves the lock and the connections in the shared database for the rest of the run. Fix: release the holder (ROLLBACK), await the pending waiters and release all three clients in a `finally` inside `parkUnrelated` (and put the I6 leg's call inside its own `try`); a leg that forces the wait to throw (a 600 ms timeout, nobody parked) and asserts no `pg_stat_activity` backend is left `idle in transaction` on that row.
- [x] [Review][Patch] **The I3 / I5 key guard still passes digit-suffixed phone keys and plural judgement words** (low-medium — edge) [`packages/contracts/src/field-workers/signals.ts` `FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN`; `field-workers-signals.test.ts`] — `phone1`, `mobile2` (digit tail on the segment) and `scores`, `levels`, `actions`, `tiers`, `verdicts`, `likelihoods` (plural) return no match, so a future wire key `risk_levels` / `mobile2` ships past a guard whose comment says a false pass is not cheap. Fix: `(phones?|mobiles?)\d*` and `s?` on the judgement words; pinned rejects for each, controls that must still pass (`mobility_zone`, `smartphone`, `frontier`, `opens_member_lines`); mutate (drop the `\d*` / `s?`) to prove RED. (⛔ camelCase / upper-case forms — wire keys are snake_case under `.strict()`; dismissed below. The denylist's synonym limit stays the round-1 OPEN item (2).)
- [x] [Review][Patch] **Records: the File List and Change Log omit `useShowMore.ts`; the I2 fence's "exact list of 31 files" is now 32; the `[x]` marks on round-2 patches 1, 2, 4–7 do not carry the "no RED proof re-run" caveat** (low — auditor, closure honesty, checklist family 10) — add `apps/admin/src/modules/field-workers/useShowMore.ts` and its I2 `ALLOWED` entry to the File List and the v1.10 row; correct the Completion Notes' 31 → 32; annotate each of those six round-2 bullets with its mutant status after this round's patches run their own mutants (name any not re-run), ⛔ a bare `[x]`.

- [x] [Review][Defer] **The derived I1 writer set can miss a writer: a module with no SQL of its own that calls `project.ts` / `commands.ts` helpers under another name, a writer in a subdirectory or another domain directory, a `pgTable(` name preceded by a comment** [`field-worker-signals-fence.test.ts` `writerModules` / `derivedWriterModules`] — deferred: the test's own comment concedes it and keeps a name floor; a transitive import walk is a bigger fence.
- [x] [Review][Defer] **`boss.work` failing on ONE instance unschedules the queue's schedule for all of them (pg-boss schedules are global per queue)** [`field-worker-signal-sweep.ts`] — deferred: round 2 asked for exactly this (never a schedule with no worker); it bites only a rolling deploy with a healthy peer, and the next registration re-creates it.
- [x] [Review][Defer] **A failed save that arrives after the form unmounted is said in the shared "stale" region with the form's generic sentence, names no pattern, and leaves an earlier "Recorded" line beside it** [`SignalsPage.tsx` / `WorkerSignals.tsx` `onFailed`] — deferred: copy and layout, no wrong state; a named line ("the review of <worker>…") is a wording call.
- [x] [Review][Defer] **`useShowMore` counts `added` from the observer's total minus the count at the click, so a refresh that shrinks the list mid-load can drop the "More patterns shown." line or aim the last-page focus at the heading** [`useShowMore.ts` `showMore`] — deferred: needs a save landing while a page loads; the list is right either way.
- [x] [Review][Defer] **Invert the cron skip: treat as a bad cron only an error that POSITIVELY looks parser-shaped (`Constraint error` / `Invalid`), rethrow everything else — or validate with `cron-parser` before `schedule`** [`field-worker-signal-sweep.ts`] — deferred: the allow-list of faults (patch above) closes the reachable cases; the inversion changes QE14 A's failure mode (a pg-boss message change becomes a loud restart, not a silent skip) and `cron-parser` as a dependency is the round-1 OPEN item (1) — BigDev's call.
- [x] [Review][Defer] **After Cancel on a held (possibly committed) save, nothing tells the officer the first attempt was recorded** [`SignalsPage.tsx` / `WorkerSignals.tsx` `onCancel`] — deferred: the list shows the pattern under "reviewed"; a line is wording, and Cancel's refresh already makes the state true.

Dismissed (11): a 401 arriving after the WHOLE page unmounted is not redirected (the setState is a no-op on an unmounted component; the officer navigated away and the next request redirects); `fw.signals.review.moved` says "Reload" though the list already refreshed (the Panel-neutral sentence is a statement plus a neutral instruction; the page's own refresh is silent); a 429 counts as "may have committed" on Cancel (the refresh is harmless and cheaper than the lie); `parkedBehind(holderPid)` `toBe(2)` exactness and no `datname` filter, and the writer-set non-vacuity leg naming files (brittle but they bite); camelCase / upper-case wire keys (snake_case under `.strict()`); the `['UPDATE', t].join(' ')` concatenation form for the fence (a rewrite no pattern file has a reason for; the writer-set and the acted-name forms bite the real shapes); a lone combining mark (U+0301, U+093F) counted visible (deliberate: it renders, and a Devanagari matra must not be stripped); and five others that restate an already-recorded open item.

**Round 3 resolution (2026-12-24 / 25, same session).** BigDev: apply every patch (reply "1"). All nine applied by five agents on disjoint files (the fence; the contracts rules; the cron; the admin UI; the race spec), code and tests in `bc39f859e`, this paragraph and the ticks in the records commit after it. Every new or strengthened leg was seen RED on a mutant its author names — fence 10 (M1–M10: the `)` boundary, EXPLAIN, PREPARE, `*/`, COPY, comma-list TRUNCATE, schema qualifier in both regexes, bare whitespace, FOR / DO), `hasVisibleCharacter` 3 (default-ignorable, `Co`, `Cn` — the first `Cn` mutant stayed GREEN because the characters were all default-ignorable or private-use; unassigned U+0378 / U+FFFF / U+10FFFF were added and it then went RED), key guard 5 (`\d*`, plurals), cron 15 (underscore code, `CERT_` / `UNABLE_TO` / `DEPTH_ZERO`, `cause`, `errors[]`, the three pg messages, `TimeoutError`, `timeout expired`, `handler execution exceeded `, the start anchor, one-level-only, nested entries), admin 14 (the heading focus, the listed check, the active-element guard, both `onCancel` wirings, the view-key clear, the settled-short clear, the `isFetching` wait, the ANOTHER-list guard, the select guard and its key set), the race spec 1 (no cleanup in the catch ⇒ `idle in transaction`). Each file restored byte-identical to its `.good` copy after every mutant (`diff`).
**What did NOT bite, said plainly:** (a) the index-bound and mounted-guard pieces of the `useShowMore` fix were REMOVED, not kept, because no leg could fail without them (nothing is owed after unmount — the hook's state goes with the page; an index past the list is covered by the settled-and-no-element clear); (b) the finding that the ANOTHER-list leg "may pass without the guard" did NOT hold — it already went RED with the guard deleted; a positive control was added anyway and no mutant only it catches was found; (c) the race spec's "pool clients released" assertion has no mutant of its own (the first assertion fails before it); (d) "a parser-shaped `cause` / `AggregateError` is still the skip" is pinned in the unit leg only, not as a register-level skip leg; (e) a template head ending in `COPY ` is now flagged for the read direction too (`COPY ${t} TO STDOUT`) — no current source does that; (f) `\p{Cn}` depends on the runtime's Unicode tables, so a character assigned in a newer Unicode than the runtime's ICU would read as blank — `NAME_INVISIBLE` (`field-worker/handlers.ts`) carries the same cost; (g) the round-2 legs this round did not touch were not re-mutated (named on each round-2 bullet above).
**Verified this session after the patches:** admin 3062 (132 files); contracts all passed; jobs sweep 74; API unit fence + note 34; `pnpm microcopy:test` 453; `tsc` clean in contracts, admin, jobs and api (`pnpm typecheck`); eslint clean on every changed file; on a fresh database `twt_136_r2` (migrated to 247): API `signals` + `return-refusal` + `conduct-endings` 36, domain `signals` + `signals-concurrency` + `attribution-code/signals` 30. ⛔ `ci:local`. ✅ A REAL-BROWSER PASS ran (2026-12-25, Chrome reaching this Mac's localhost; a throwaway launcher spec on `twt_136_r2` — 28 workers, 56 patterns = three pages of 25 — the API on :3000, the admin on Vite :3001, a cookie helper for the Pariwar Admin; the launcher, the helper and every process were removed afterwards, the tree is clean). Seen with REAL key presses: (1) "Show more" — Tab-focus the button, Enter: 50 items, focus STAYED on the button (`aria-disabled` false, never `disabled`), "More patterns shown." in the status region; Enter again (the last page): 56 items, the button gone, focus on item index 50 — the first NEW pattern, a LI, not `<body>`, and the line said again. (2) A held review form: the next review POST was made to answer 503 in the page (`window.fetch` wrapped); Save ⇒ "Something went wrong (internal_error) … Your answer is kept as it was sent", the select `aria-disabled="true"` and `disabled` false, the radios not `disabled`; with focus on the select, real Space, Enter, ArrowDown, ArrowDown: all four `defaultPrevented`, the value unchanged (empty), the select still focused. (3) Cancel after a failure that DID commit: the review was committed behind the form through the API (200, `reviewed`), then Enter on Cancel: the list re-read (25 items, that pattern gone) and focus on the page's `H1` "Patterns to check" — not `<body>`. ⛔ NOT observed: the native `<select>` picker itself (a screenshot does not capture it — only that the keys were prevented and the value did not change); the panel's "Trying again." status and the worker panel (`WorkerSignals`) — the queue only; a screen reader. The failure was injected in the page, not by stopping the API. ⚠ Two things about the run itself: the shell's `DATABASE_URL` points at the native dev database (`:5432/twt_dev`) and two full `apps/jobs` runs were started without unsetting it before being stopped — live-DB specs that commit their own rows may have run there (not inspected); and `twt-test-pg` was recreated by another session mid-run, which dropped `twt_136_r2` — it was recreated and re-migrated, and every DB result above is from the second one.

## Dev Notes

### Current state (what exists, what this story changes, what must be preserved)

- **Field-worker module** (`apps/api/src/modules/field-worker/`, 29 routes, `perWorker(key)` preHandlers): ADD three routes and two
  keys; ⛔ change an existing route's gate, body or response — except the reason enums widening (AC5).
- **Lifecycle primitive** (`packages/domain/src/field-worker/`): ADD two reason values; ⛔ change I7, the fold, the projector's actor
  rule, any event shape beyond the enum.
- **Attribution** (`member-attribution/`, `attribution-code/`): ADD `attribution-code/signals.ts` (read-only); ⛔ change capture,
  resolve, the 201 / 422 / 409 answers or the rate limit.
- **Jobs**: ADD one cron; ⛔ change existing crons or the shared pool.
- **Must be preserved**: the reach fence's entries exactly as QE11 decides (A: exactly ONE new reviewed `ALLOWED` entry for the sweep;
  B: the jobs door, the code-SMS entry removed) — ⛔ any other entry; `acceptsNewAttributions` (still no production caller —
  ⛔ give it one here); the 13.4 drill-down's readers and audit; 13.1f undo / appeal behaviour for every existing reason.

### Traps (TR)

- **TR1 — ADD VALUE in one transaction.** The new values cannot be USED in the transaction that adds them; every pending migration runs
  in one transaction. Migration B's CHECK must compare `state_reason_code::text IN (…)` (0204's form); ⛔ a seed or test fixture inside
  a migration that inserts `'conduct'`. Values append ⇒ the TS tuple gets them LAST, after `died`.
- **TR2 — ⚠ NOTHING fails to compile when the reasons grow.** `reasonLabel(code: string)` is a template `t()` — a missing label is a
  runtime miss, ⛔ a type error. The guards are TESTS: `apps/admin/tests/field-worker-derive.test.ts` (`toEqual` map), the contracts sync
  guard, the `enumsortorder` spec. Still grep every `switch` / `Record` over `FieldWorkerTerminateReason` and the full reason type
  (admin, contracts, domain, events) and give each a real label; ⛔ a `default:` / `Partial`.
- **TR3 — the 13.3b builders are positional and alias-bound** (F7: `LINE_FILTER_SQL` is `lineFilterSql('ma', '$3')`;
  `IDENTITY_CHECKED_SQL` is bound to alias `k`, joined only by `stepsFromSql`). Call the FUNCTIONS with your own alias and placeholder
  numbers, or export `brought-in.ts`'s private `judgedCtes` module-internally (⛔ through the barrel) — read `brought-in.ts`, which
  already solved this for an aggregate; ⛔ copy-paste the SQL text (a second definition of "identity checked" breaks the LOCKSTEP pin).
- **TR4 — ⛔ a fee-based ratio.** While the joining fee is optional (3.17; 3.19a), "fee not paid within 30 days" is high for honest
  workers everywhere — a fee ratio would flag every worker in a fee-optional Pariwar. Identity checking is required regardless.
- **TR5 — `captured_at` is the ASSISTED step, ⛔ Submit** (F4) — for rows written since 3.15; older rows carry the payment step's
  time. `many_signups` counts captures (people who typed the code), which is the burst the epic means; `few_identity_checked` ages lines
  by `captured_at` too.
- **TR6 — the queue is a LIST, ⛔ per worker.** `perWorker(key)` resolves ONE worker's district. The queue uses the existing list gate
  — `requirePermissionHook(deps, KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue })` (`routes.ts`, `gate.ts`) —
  which gates on the QUERY's `district` (F15): named ⇒ district-gated, the handler filters `fw.district = $district` on the worker's
  CURRENT row; omitted ⇒ Pariwar-gated, so a District Admin gets 403. ⛔ "the caller's districts" — nothing enumerates them; ⛔ a
  Pariwar-wide read for a District Admin ([[project_rbac_geo_scope_containment]]).
- **TR7 — the jobs login is BYPASSRLS (F10, #83(b)).** RLS does ⛔ separate the sweep's Pariwars — its explicit `pariwar_id`
  predicates and the composite FK do (I4). So the sweep / domain candidate legs run on the OWNER posture and are proven RED by mutating
  the `pariwar_id` binding (#83(c)); a leg run as `twt_app` would pass with the predicate deleted. API-read legs run as the app role.
  Grants: the migration grants `twt_app` only (the 0205 / 0234 precedent); the jobs login's grants are roster leg (c) (Row 26 / Row 51
  pattern — BYPASSRLS does not waive a GRANT check).
- **TR8 — the microcopy gate scans comments and test ids too** ([[project_microcopy_gate_scans_admin_code]]): ⛔ "report",
  "recommended action", "candidate for suspension" in any admin file of this story — including a comment citing 13.4's ruling text or
  this story's I3 (the `moderation-advice` rule scans `apps/admin/src/**`).
- **TR9 — Markdown in JSDoc.** `**I1**` inside `/** */` can contain `**/` and close the comment ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR10 — vitest `-t` is a regex** ([[project_vitest_t_filter_regex_false_green]]): a test name with `(a)` matches nothing and passes
  green — run fence legs by file.
- **TR11 — IST.** Windows are instants (`now() - interval`), ⛔ IST dates; `AGE_DAYS` / `LOOKBACK_DAYS` as `interval 'N days'` on the DB
  clock ([[project_ist_vs_utc_test_date_window]]); tests read `now()` from the DB.
- **TR12 — the open count in the nav** is a read of patterns: gate it on `read_signals` through the same list gate as the queue (a
  count for a NAMED district, or Pariwar-wide for a Pariwar-level holder) — ⛔ a Pariwar-wide count leaking other districts' activity
  to a District Admin; the nav shows the plain link on 403 (QE10).
- **TR13 — a move can commit between the gate and the read** (F18, `-447` item 1). Every per-worker signal handler re-qualifies the
  worker by `gateDistrict(authorization)` inside its transaction, as `read-handlers.ts` does.
- **TR14 — the note is PII-capable free text** (QE13, F17). Encrypt in the API handler (`encryptFieldWorkerField`) BEFORE the domain
  write — the domain never sees plaintext; decrypt only inside the audited read; count length in CODE POINTS (`[...s].length`), ⛔
  `.length`; ⛔ the note in any log line, error message or audit locator (13.1 I8).

### Carried to other owners (KD)

- **KD1 → Story 13.5:** after a pattern is reviewed `concern_confirmed` and/or a worker is ended `fraud_confirmed`, what is paid for
  members who met both conditions, and for money already earned, is the Panel's (`-454` / `-442` (6) "not covered"; `-515` Q4 (b)).
  ⭐ 13.5 must ⛔ read `field_worker_signals` (I2) — a withholding is a human, audited decision that 13.5's create-story designs and
  routes. Trigger: 13.5 create-story.
- **KD2 → Story 13.1e:** `field_worker_signals.note_ciphertext` is staff free text about a worker and may name them; the eight-year
  removal must reach it by setting `note_ciphertext = NULL, note_scrubbed_at = now()` on the worker's reviewed rows (the CHECK already
  admits that shape — I6). ⛔ delete (the no-delete trigger) and ⛔ an UPDATE this story's guard allows: 13.1e must REPLACE this
  table's guard function to admit the scrub under its own writer variable, as it does for `field_workers`
  ([[project_append_only_guard_names_erasure_columns]]). The outcome, the numbers and the reviewer stay. Recorded in `deferred-work.md`
  AND as a dated POINTER on epics.md Story 13.1e (the 13.3 KD10 precedent). Trigger: 13.1e create-story.
- **13.6-D2 (new, deferred-work; QE15 A):** the way to carry out a Panel decision to take back a worker ended for conduct or fraud (AC11 has ⛔ override). Trigger: the Panel decides to take such a person back.
- **13.6-D1 (new, deferred-work):** IP and device patterns (QE1) — Panel (new purpose) + counsel (`-610`). Trigger: a ring the two
  patterns missed, reported by an officer.

### Testing standards

Unit (vitest) per package; live-DB specs against a throwaway Postgres 16.16 container ([[index_ci_and_db_tests]]; ⛔ the shell's
`:5432` — [[project_prepush_hook_inherits_5432]]); every new fence and guard leg proven RED by a named mutant, the mutant table in the
Debug Log; ⛔ an assertion after a savepoint rollback ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]); test-only DDL as a
`pg_temp` clone ([[project_test_only_ddl_use_pg_temp_clone]]); admin component tests with Testing Library; `ci:local` 44/44 before review.

### Previous-story and git intelligence

- **13.4** (done, PR #388): the reach fence forced all code↔member SQL into `attribution-code/`; the microcopy gate rejected "report"
  in copy, test ids and comments; `.strict()` snake_case wire; `withCompensatingAudit` for reads; mutants named per leg; a browser pass
  found real defects. **13.1d**'s escalation sweep is the assistive-only job precedent. **13.1c / 13.1f** own the reason enums and the
  CHECK (0203 / 0204, 0207, 0235). **3.15** built the assisted-code route this story leaves untouched.
- Recent `main` commits are 3.19a / 3.19b landing records (member fee cards) — no overlap with this story's files. 6.22d (pushed,
  unmerged, review) takes migrations 0241–0243, catalog 73–76 and decisions `-622`–`-624`; 11b.6 (local) takes decisions `-625`, `-626`:
  whoever lands second renumbers at rebase.

### Latest technical information

- `@fastify/rate-limit` ^11 (`max` may be an async function of `(request, key)`) — ⛔ used here (QE3 A); recorded only so a later
  QE3 B does not invent a second limiter. pg-boss crons as in `apps/jobs` today; Postgres 16 `ALTER TYPE … ADD VALUE` cannot run its
  value in the same transaction (TR1). ⛔ new dependency.

### Project Structure Notes

- New: `packages/domain/migrations/02NN_field-worker-reason-conduct.sql`, `02NN_field-worker-signals.sql` (+ the CHECK replace — its own
  file or with the table; ⛔ with the ADD VALUE); `packages/domain/src/schema/field_worker_signals.ts`;
  `packages/domain/src/attribution-code/signals.ts`; `packages/domain/src/field-worker/signals.ts`;
  `apps/api/src/modules/field-worker/signal-handlers.ts`; `apps/jobs/src/scheduler/field-worker-signal-sweep.ts`;
  `apps/admin/src/modules/field-workers/{SignalsPage,WorkerSignals,SignalReviewForm}.tsx`; `apps/api/tests/unit/field-worker-signals-fence.test.ts`;
  `docs/field-worker-anti-fraud.md`.
- Variances: ONE list, in AC7 — recorded in the author-commit and the epics / PRD / architecture annotations.

### References

- `_bmad-output/planning-artifacts/epics.md` — Story 13.6 (incl. its C4 blocks, the 13.1f C3 pointer, the `-554` item 9 carry, the
  3.15 P2 note); Stories 13.1c, 13.1f, 13.4, 13.5, 10.10, 10.11.
- PRD `prds/prd-TWT-2026-05-22/prd.md` — FR-86, FR-53, FR-84, FR-85 (+ annotations), FR-56 / FR-57, FR-89, the risk table.
- `architecture.md` — §2.1 threat actors (*"Field-worker fraud rings"*), §2.6 RBAC, §2.7 PII tiers (⛔ IP tier), §2.11 rate limiting,
  cross-cutting #1 / #2 / #14 (*"no punitive auto-action"*).
- UX spec Stance #4 / #5 (*"Staff-discretionary … not auto-suspend"*).
- `deferred-work.md` — 3.15 D3, 13.1 C4, 13.1c C2 / C3, 13.1f C3. Roster `docs/launch-gate-inventory/inventory-roster.md` Rows 48, 50, 52.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-07-story-13-1c-field-worker-lifecycle.md` (Q4 C's cost cites
  this story; §0 *"Not asked here … the conduct and fraud reasons"*).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 13.6`, 2026-12-24, in the story's worktree.

### Rebase SHA map (2026-12-24, `2962f5d28` base → `8c84557cb`) — records written before the rebase cite the LEFT column

| pre-rebase | rebased | subject |
|---|---|---|
| `a8c61cb0a` | `a6364849c` | records(13.6): story CREATED, validated twice, Task 0.1 + 0.2 done - r |
| `bc29ca92f` | `6fc6c2d94` | decision(13.6): 2026-12-24-627 - author-commit, Story 13.6 build decis |
| `f93377b93` | `fd0cce572` | note(13.6): Trustee Panel routing note - field-worker patterns and two |
| `93eaf39c0` | `413616b09` | records(13.6): roster Row 76 field-worker-signals-and-conduct-endings- |
| `c163751e7` | `d0041c04a` | records(13.6): Row 50 gate AMENDED BY NAME (-627 item 17) - terminate  |
| `8cd93cbd6` | `e5f0616be` | records(13.6): deferred-work - new 13.6-D1 / KD1 / KD2; dated lines on |
| `0b1ef4d3c` | `efabb767e` | records(13.6): row 13-6a-field-worker-marks-a-person-unreachable (back |
| `3901e0d16` | `6c0b156ed` | records(13.6): epics.md - Story 13.6 VARIANCE annotation (-627 item 15 |
| `03944bafa` | `d8f050917` | records(13.6): PRD FR-86 + FR-53 and architecture threat-table annotat |
| `8af6869ff` | `cb3c44d8c` | records(13.6): decision RENUMBERED -627 -> -628 (11b.6 committed its o |
| `ea103cd76` | `3165ececa` | records(13.6): the Panel note SENT (BigDev: "note sent") - from tip 8a |
| `db1be454a` | `37e2d4178` | decision(13.6): 2026-12-24-630 - TRUSTEE-RATIFIED (DR + KB), Story 13. |
| `9858c2dc8` | `35037e2c8` | decision(13.6): -630 dated line - Story 13.6 builds both owed builds ( |
| `99554d846` | `48142dd12` | note(13.6): RULED block transcribed (-630, DR + KB: Q1 A, Q2 B, Q3 A,  |
| `b79e52d96` | `724a6eca5` | records(13.6): -630 recorded - Row 76 (b) MET, (a) open on one follow- |
| `d94a9114b` | `8fb9cb77f` | decision(13.6): 2026-12-24-631 - TRUSTEE-RATIFIED (relayed, spoken): - |
| `fa7ae7b20` | `80d261a3a` | decision(13.6): -628 dated line - QE15 A (BigDev): the way to carry ou |
| `6ac4bc33d` | `d32afdd77` | records(13.6): the ruling into the story - v1.6 (AC11 return refusal i |

(`6ac4bc33d` → `d32afdd77` also re-lettered its ledger entry `aa` → `ab` — 11b.6 wrote its own `aa` the same hour. `be4bc0ae2` is 11b.6's commit, unchanged.)

### Rebase SHA map 2 (2026-12-24, `8c84557cb` base → `2abf09699`) — records written before this rebase (story v1.8, ledger `2026-12-24ah`, the Debug Log's commit list below) cite the LEFT column

| pre-rebase | rebased | subject |
|---|---|---|
| `a6364849c` | `7c1c648e9` | records(13.6): story CREATED, validated twice, Task 0.1 + 0.2 done - r |
| `6fc6c2d94` | `50478a36e` | decision(13.6): 2026-12-24-627 - author-commit, Story 13.6 build decis |
| `fd0cce572` | `8499cbd36` | note(13.6): Trustee Panel routing note - field-worker patterns and two |
| `413616b09` | `84df6eb8a` | records(13.6): roster Row 76 field-worker-signals-and-conduct-endings- |
| `d0041c04a` | `d63295cdd` | records(13.6): Row 50 gate AMENDED BY NAME (-627 item 17) - terminate  |
| `e5f0616be` | `b43fb1cd1` | records(13.6): deferred-work - new 13.6-D1 / KD1 / KD2; dated lines on |
| `efabb767e` | `0c7b9867d` | records(13.6): row 13-6a-field-worker-marks-a-person-unreachable (back |
| `6c0b156ed` | `d44e6917c` | records(13.6): epics.md - Story 13.6 VARIANCE annotation (-627 item 15 |
| `d8f050917` | `85d5858d2` | records(13.6): PRD FR-86 + FR-53 and architecture threat-table annotat |
| `cb3c44d8c` | `0708d099d` | records(13.6): decision RENUMBERED -627 -> -628 (11b.6 committed its o |
| `3165ececa` | `a35b549a8` | records(13.6): the Panel note SENT (BigDev: "note sent") - from tip 8a |
| `37e2d4178` | `775784931` | decision(13.6): 2026-12-24-630 - TRUSTEE-RATIFIED (DR + KB), Story 13. |
| `35037e2c8` | `5257e0a6f` | decision(13.6): -630 dated line - Story 13.6 builds both owed builds ( |
| `48142dd12` | `3070fd7c6` | note(13.6): RULED block transcribed (-630, DR + KB: Q1 A, Q2 B, Q3 A,  |
| `724a6eca5` | `90bb84afc` | records(13.6): -630 recorded - Row 76 (b) MET, (a) open on one follow- |
| `8fb9cb77f` | `a2081d0aa` | decision(13.6): 2026-12-24-631 - TRUSTEE-RATIFIED (relayed, spoken): - |
| `80d261a3a` | `cb385ff90` | decision(13.6): -628 dated line - QE15 A (BigDev): the way to carry ou |
| `d32afdd77` | `9f932917b` | records(13.6): the ruling into the story - v1.6 (AC11 return refusal i |
| `75ca0057e` | `d741b997f` | records(13.6): REBASED onto origin/main 8c84557cb (6.22d landed) by a  |
| `1c3110d93` | `771788733` | feat(13.6): the ending reasons conduct and fraud_confirmed (Task 1.1-1 |
| `2579862fc` | `cd801e59b` | feat(13.6): a worker ended for conduct or fraud is taken on again only |
| `52bc1974f` | `c11084071` | feat(13.6): the pattern store and its detection (Task 2; AC1, AC3; I2- |
| `80a6f8199` | `83792d5c2` | feat(13.6): the hourly pattern sweep (Task 3; AC1; I1, I4, I7; QE11 A, |
| `2bd86350c` | `67cfd16d4` | feat(13.6): the patterns API - keys, contracts, four routes (Task 4; A |
| `0b9a680f8` | `1fef636c7` | feat(13.6): 'Patterns to check' in the admin console (Task 5; AC2, AC3 |
| `4bc137c40` | `85cfdc2b5` | test(13.6): the signals source fence (I1 + I2) and docs/field-worker-a |
| `19b305ac5` | `d22cc52fe` | fix(13.6): the sweep unit test's cast typechecks (readonly problems) - |
| `2754e8001` | `8d39ff50b` | records(13.6): dev-story DONE - row in-progress -> review; story v1.8; |

### Debug Log References

**Commits (on the branch, after the rebase tip `75ca0057e`):** `1c3110d93` Task 1.1–1.4 · `2579862fc` Task 1.5–1.7 · `52bc1974f` Task 2 · `80a6f8199` Task 3 · `2bd86350c` Task 4 · `0b9a680f8` Task 5 · `4bc137c40` Task 6 · `19b305ac5` the ci:local typecheck fix.

**Mutant table — every new fence / guard / predicate leg proven RED before it was trusted** ([[feedback_say_proven_red_only_for_legs_actually_mutated]]; each mutant applied to the source, the named spec run, the source restored and compared byte-for-byte):

| # | Mutant | Spec | Legs RED |
|---|---|---|---|
| M1 | the register handler's Panel-return refusal skipped | `apps/api/.../return-refusal.spec.ts` | 4 (same Pariwar ×2, another Pariwar ×2) |
| M2 | the approval handler's refusal skipped | same | 1 (approval) |
| M3 | every ending reason bound instead of `FIELD_WORKER_PANEL_RETURN_REASONS` | same | 3 (undone / appealed, neutral CONTROL, the walk) |
| M4 | the Suspend reminder removed (`WorkerActions`) | `apps/admin/tests/field-worker-actions.test.tsx` | 5 (AC12 ×2 + 3 suspend legs that now pin it) |
| M5 | 0246 guard (a) — a reviewed row frozen — dropped (DB function replaced, then restored) | `rls/field-worker-signals-policy-regression.spec.ts` | 1 |
| M6 | 0246 guard — born open — dropped | same | 1 |
| M7 | the workers CTE's `pariwar_id` binding dropped | `domain .../attribution-code/signals.spec.ts` (OWNER posture) | 1 (I4) |
| M8 | the captures' `pariwar_id` binding dropped | same | 2 (I4, EXPLAIN) |
| M9 | the QE12 state predicate dropped | same | 3 (at_worker_request, terminated, pending_kyc — each seeded above both thresholds) |
| M10 | the open-pattern exclusion dropped (many) | same | 1 (I7 open) |
| M11 | the review floor dropped (many) | same | 1 (I7 review) |
| M12 | the open-pattern exclusion dropped (both kinds) | `apps/jobs/tests/field-worker-signal-sweep-live.test.ts` | 1 (the quiet second tick) |
| M13 | the review's in-transaction district re-check dropped | `apps/api/.../signals.spec.ts` | 1 (the TR13 race) |
| M14 | the note counted in UTF-16 units | same | 1 (500 emoji CONTROL) |
| M16 | the queue ignores the district filter | same | 1 (the list gate) |
| M17 | the sweep imports `suspendFieldWorker` | `apps/api/tests/unit/field-worker-signals-fence.test.ts` | 1 (I1) |
| M18 | the sweep calls `fieldWorker.suspendFieldWorker(` | same | 1 (I1) |
| M19 | `member-attribution/read.ts` names `field_worker_signals` | same | 1 (I2) |

Also proven load-bearing: the reach fence's new `ALLOWED` entry (removed ⇒ the reach-fence leg RED). ⚠ NOT separately killable: `current_state = 'terminated'` in the Panel-return SQL — an undone or appeal-restored ending also clears `state_reason_code`, and the subset CHECK forbids `conduct` / `fraud_confirmed` on a live row, so no reachable state has the reason without the state.

**ci:local run 1** (fresh `postgres:16.16-alpine` :5445, tree `4bc137c40`): 39 jobs green, 5 RED on ONE cause — `apps/jobs/tests/field-worker-signal-sweep.test.ts:116` cast `readonly string[]` → `string[]` (TS2352); the jobs package typechecks its tests, which the package-scoped runs did not. It broke typecheck, build, crypto-check, the unit job (turbo stopped `@twt/domain:test` after `@twt/jobs#build`; domain passed 10,274 in the integration job) and the integration job (built first, so no integration test ran). Fixed in `19b305ac5`.

**ci:local run 2** (a NEW fresh `postgres:16.16-alpine` :5445, 246 migrations, tree `19b305ac5`): **PASSED — 44 / 44 jobs green** (incl. integration-tests: domain 660 files, api 329 files + 1 skipped, jobs 117 files; a11y-axe). The container was removed after.

**Real-browser pass (Task 7.2, 2026-12-24)** — the Mac's Chrome (Claude in Chrome, connected by BigDev on request after the only listed browser, a Windows one, could not reach localhost); a seeded API (an UNCOMMITTED launcher spec, deleted after) on the 13.6 test database, admin Vite on :3001, a cookie helper for passkey-free sessions. Observed, with real clicks: the queue as a Pariwar Admin (help line, the numbers and thresholds in fixed sentences, current name / district / state); the review form (no outcome pre-selected, focus to its title, "Choose what you found." on an empty Save, the reason select only with "There is a reason"); a saved finding ("Saved. There is a reason." in the page's status region, the pattern leaving the open list, focus to the heading; the note stored as `enc:v1:` ciphertext and in no audit line; "Looked at" showing it decrypted); a STALE 409 (another officer recorded first via the API — the page's alert said so, the form went, the list refreshed); a District Admin (the nav link WITHOUT a count, "Choose a district you manage…" on All districts and on Gaya, only Patna's worker on Patna); the nav count "(1)" for the Pariwar Admin; the worker panel on Find (open + looked-at patterns, the members link, Move / Suspend / End unchanged after a finding); the End dialog listing "Conduct" and "Fraud confirmed", none chosen; Suspend → "Suresh Prasad is suspended. Tell the worker."; AC11 on the register form (same Pariwar: the earlier record "(Conduct)" first, then the Panel's sentence on the re-submit even with the link chosen, ⛔ "Try again"; another Pariwar's number: the sentence only, nothing about the reason, date or Pariwar) and on Approvals (the sentence; the worker stays awaiting approval). DB after: 3 `field_worker.return_refused` lines (⛔ in the other Pariwar), no worker registered, the reviewed workers still `active`. ⛔ Shown: a production build, the sweep on a real schedule (the patterns were seeded), the API's log stream (kept in the launcher's memory, not swept).

### Completion Notes List

- **AC5 — the two ending reasons.** Migrations `0244` (ADD VALUE ×2, own file) / `0245` (the subset CHECK re-added from 0204, `::text`); the tuples, labels, OpenAPI and event registry carry them; `conduct_concern` stays unminted. Undo, appeal and the returning-number line treat them as any ending (`conduct-endings.spec.ts`).
- **AC11 — the Panel's return rule (`-630` Q2 B, `-631`).** ⚠ DEVIATION, recorded: `numberBarredByPanelReturnReason` / `workerNumberBarredByPanelReturnReason` live in `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts` beside `numberHeldByCurrentWorker`, ⛔ in the field-worker module the task named — TR38's identity-query-path fence allows the login index to be named in code only under `modules/auth/`. The reasons are BOUND from the TS constant (⛔ a literal SQL list), so the "SQL pinned to the constant" leg walks every ending reason instead. A worker with no login-index row (before the Row 64 (c) backfill) is invisible to it, as to `numberHeldByCurrentWorker`.
- **AC12 — "Tell the worker." after every Suspend.**
- **AC1 / I4 / I7 — detection and the sweep.** ⚠ DEVIATION, recorded: `findSignalPariwars` lives in `packages/domain/src/field-worker/signals.ts`, ⛔ `attribution-code/signals.ts` — it reads `field_workers` alone on a POOL, and every export of the attribution-code module must refuse a pool (the transaction-bound handle rule, `handle.spec.ts`, AT8 v2 i). The reach-fence entry still names it as the sweep's Pariwar source. The candidate SQL reaches `member_attribution` per CODE (EXPLAIN at 200 workers / 10,000 captures: Index Cond on `pariwar_id`, `attribution_source`, `captured_at`).
- **AC3 — the review** requires an `Idempotency-Key` (the module's write convention, `tenantWrite`), answers the pure refusals (404 / 409 already reviewed) BEFORE the audit wrapper with no line, and seals the note in `prepare` before any transaction.
- **AC2 / AC6 (b)** — `FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN` pinned against the names it must reject; `.strict()` at every level.
- **AC6 (a)** — the signals source fence (I1: the `commands.ts` export list READ from that file; I2: an exact list of 32 files — 31 at dev-story, `useShowMore.ts` added in review round 2). `stripComments` moved, unchanged, to `apps/api/tests/unit/_strip-comments.ts` (importing a test module re-registered its tests).
- **AC7** — `git diff origin/main -- apps/api/src/modules/member-attribution packages/domain/src/member-attribution` is EMPTY (checked 2026-12-24 after `git fetch origin`).
- **AC8** — `docs/field-worker-anti-fraud.md`.
- **Unit mocks** for AC11's reads were added to the register / approve handler unit tests in Task 4's commit: the Task 1.5 change had not been run against the API unit suite before its commit.
- ⚠ **`origin/main` MOVED** during the dev run: Story 11b.6 landed (34 commits, `8c84557cb..208f7bb49`, then its landing records `2abf09699`). ⛔ overlap with this branch's code files, ⛔ new migration (main still at 0243), catalog still 76, decisions `-625`–`-627` (this branch: `-628`, `-630`, `-631` — no collision). ✅ REBASED onto `2abf09699` (v1.9 — see the header and SHA map 2). After it: `turbo typecheck lint` 42/42; API unit + the three 13.6 integration specs 1662 passed (1 skipped); admin 3005; contracts 2055; domain rbac / attribution-code / field-worker + the 13.6 live specs 849; jobs 13.6 sweep 26; microcopy gate green. ⛔ `ci:local` re-run on the rebased tree (run 2 was on the pre-rebase tree, `19b305ac5`) — the PR's CI is the gate.
- **Not done here (by design):** Task 8 (landing records — only once landed); roster Row 76 (c) (the sweep's production grants and thresholds); the code review.

### File List

- `apps/admin/src/api/client.ts` (modified)
- `apps/admin/src/api/hooks.ts` (modified)
- `apps/admin/src/modules/field-workers/FieldWorkerNav.tsx` (modified)
- `apps/admin/src/modules/field-workers/SignalItem.tsx` (new)
- `apps/admin/src/modules/field-workers/SignalReviewForm.tsx` (new)
- `apps/admin/src/modules/field-workers/SignalsPage.tsx` (new)
- `apps/admin/src/modules/field-workers/WorkerActions.tsx` (modified)
- `apps/admin/src/modules/field-workers/WorkerDetail.tsx` (modified)
- `apps/admin/src/modules/field-workers/WorkerSignals.tsx` (new)
- `apps/admin/src/modules/field-workers/useShowMore.ts` (new — review round 2: the "Show more" rule shared by the queue and the worker panel)
- `apps/admin/src/modules/field-workers/derive.ts` (modified)
- `apps/admin/src/modules/field-workers/i18n-en.ts` (modified)
- `apps/admin/src/modules/field-workers/index.ts` (modified)
- `apps/admin/src/router.tsx` (modified)
- `apps/admin/src/routes/FieldWorkerSignalsRoute.tsx` (new)
- `apps/admin/tests/field-worker-actions.test.tsx` (modified)
- `apps/admin/tests/field-worker-approvals-page.test.tsx` (modified)
- `apps/admin/tests/field-worker-derive.test.ts` (modified)
- `apps/admin/tests/field-worker-register-page.test.tsx` (modified)
- `apps/admin/tests/field-worker-signals.test.tsx` (new)
- `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts` (modified)
- `apps/api/src/modules/field-worker/approval-handlers.ts` (modified)
- `apps/api/src/modules/field-worker/errors.ts` (modified)
- `apps/api/src/modules/field-worker/handlers.ts` (modified)
- `apps/api/src/modules/field-worker/routes.ts` (modified)
- `apps/api/src/modules/field-worker/signal-handlers.ts` (new)
- `apps/api/tests/integration/field-worker-people.spec.ts` (modified)
- `apps/api/tests/integration/field-worker-sign-in.spec.ts` (modified)
- `apps/api/tests/integration/field-worker-visits.spec.ts` (modified)
- `apps/api/tests/integration/field-worker/_registration-harness.ts` (modified)
- `apps/api/tests/integration/field-worker/conduct-endings.spec.ts` (new)
- `apps/api/tests/integration/field-worker/lifecycle.spec.ts` (modified)
- `apps/api/tests/integration/field-worker/return-refusal.spec.ts` (new)
- `apps/api/tests/integration/field-worker/signals.spec.ts` (new)
- `apps/api/tests/integration/member-attribution/assisted-code.spec.ts` (modified)
- `apps/api/tests/unit/_strip-comments.ts` (new)
- `apps/api/tests/unit/attribution-code-reach-fence.test.ts` (modified)
- `apps/api/tests/unit/field-worker-approval-handler.test.ts` (modified)
- `apps/api/tests/unit/field-worker-handler-identity.test.ts` (modified)
- `apps/api/tests/unit/field-worker-identity-query-path.test.ts` (modified)
- `apps/api/tests/unit/field-worker-signals-fence.test.ts` (new)
- `apps/jobs/src/boot.ts` (modified)
- `apps/jobs/src/scheduler/field-worker-signal-sweep.ts` (new)
- `apps/jobs/tests/field-worker-code-sms-live.test.ts` (modified)
- `apps/jobs/tests/field-worker-login-index-backfill-live.test.ts` (modified)
- `apps/jobs/tests/field-worker-move-request-escalation-live.test.ts` (modified)
- `apps/jobs/tests/field-worker-notice-emails-live.test.ts` (modified)
- `apps/jobs/tests/field-worker-signal-sweep-live.test.ts` (new)
- `apps/jobs/tests/field-worker-signal-sweep.test.ts` (new)
- `apps/jobs/tests/sms-delivery-correlator-live.test.ts` (modified)
- `docs/field-worker-anti-fraud.md` (new)
- `openapi/v1.yaml` (modified)
- `packages/contracts/scripts/emit-openapi.ts` (modified)
- `packages/contracts/src/field-workers/enums.ts` (modified)
- `packages/contracts/src/field-workers/index.ts` (modified)
- `packages/contracts/src/field-workers/signals.ts` (new)
- `packages/contracts/tests/field-workers-signals.test.ts` (new)
- `packages/contracts/tests/field-workers.test.ts` (modified)
- `packages/domain/migrations/0244_field-worker-reason-conduct.sql` (new)
- `packages/domain/migrations/0245_field-worker-reason-subset-conduct.sql` (new)
- `packages/domain/migrations/0246_field-worker-signals.sql` (new)
- `packages/domain/migrations/meta/_journal.json` (modified)
- `packages/domain/src/attribution-code/index.ts` (modified)
- `packages/domain/src/attribution-code/signals.ts` (new)
- `packages/domain/src/field-worker/commands.ts` (modified)
- `packages/domain/src/field-worker/events.ts` (modified)
- `packages/domain/src/field-worker/index.ts` (modified)
- `packages/domain/src/field-worker/read.ts` (modified)
- `packages/domain/src/field-worker/signals.ts` (new)
- `packages/domain/src/policies/field-worker-signals-rls.ts` (new)
- `packages/domain/src/policies/index.ts` (modified)
- `packages/domain/src/rbac/permissions.ts` (modified)
- `packages/domain/src/rbac/roles.ts` (modified)
- `packages/domain/src/schema/field_worker_signals.ts` (new)
- `packages/domain/src/schema/field_workers.ts` (modified)
- `packages/domain/src/schema/index.ts` (modified)
- `packages/domain/tests/attribution-code/exports.test.ts` (modified)
- `packages/domain/tests/field-worker/commands-guards.test.ts` (modified)
- `packages/domain/tests/field-worker/events.test.ts` (modified)
- `packages/domain/tests/integration/attribution-code/_signal-fixtures.ts` (new)
- `packages/domain/tests/integration/attribution-code/allocate-concurrency.spec.ts` (modified)
- `packages/domain/tests/integration/attribution-code/handle.spec.ts` (modified)
- `packages/domain/tests/integration/attribution-code/signals.spec.ts` (new)
- `packages/domain/tests/integration/field-worker/code-sms.spec.ts` (modified)
- `packages/domain/tests/integration/field-worker/read.spec.ts` (modified)
- `packages/domain/tests/integration/field-worker/schema-trigger.spec.ts` (modified)
- `packages/domain/tests/integration/field-worker/signals.spec.ts` (new)
- `packages/domain/tests/integration/field-worker/stream-concurrency.spec.ts` (modified)
- `packages/domain/tests/integration/rls/field-worker-signals-policy-regression.spec.ts` (new)
- `packages/domain/tests/rbac/permissions.test.ts` (modified)
- `packages/domain/tests/rbac/roles.test.ts` (modified)
- `packages/events/src/registry.ts` (modified)
- `packages/queue/src/index.ts` (modified)

### Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-24 | Created by `bmad-create-story 13.6` in its own worktree at `2962f5d28` (three read-only research passes: governance trail, code substrate, planning docs). QE1–QE12 and PQ1–PQ4 PROPOSED; row backlog → ready-for-dev; ⛔ decision entry, ⛔ note, ⛔ code. Not validated. |
| v1.1 | 2026-12-24 | Validated once by a fresh-context read-only checker (checklist + footguns #1–#25, #80–#92): 2 critical, 11 should-fix, 7 nits — ALL applied. C1 the sweep's tenant legs run on the OWNER posture (the jobs login is BYPASSRLS — I4, TR7, AC6 (c)); C2 a Row 50 dated line amends the terminate gate by name (the End dialog offers the two reasons on merge — F2, AC9). New QE11 (jobs door vs a second fence entry), QE12 (suspended `under_review` workers swept; open patterns survive state changes), PQ5 (who reads a recorded finding; is the worker told — QE8 split); the review route moved under the worker; `GET /signals/count` + `opens_member_lines`; catalog +1 per bump (72 → 73); PQ1 costs (held credit with no end; B / C narrow `-454` Q1 A); PQ3 cites `-454` Q3 A; the reason change sites named, TR2 corrected (a template `t()`, ⛔ a compile break); teardowns; zero audit on a quiet tick; the denominator's cost; a bad threshold skips one cron. |
| v1.2 | 2026-12-24 | Validated a second time (`bmad-create-story validate 13.6`; three fresh-context read-only checkers — code facts at the pin, the governance trail, footguns #26–#79 — plus the parent's own check; every critical re-verified in code or the log by the parent): 6 critical, 17 should-fix, 3 nit groups — ALL applied (BigDev: *"all"*). Critical: PQ1 is a CONFIRM of ratified `-454` Q1 A (*"any ending"*; Consequence 1 *"13.6 no longer asks it"*) — the *"reasons on record today are neutral"* quote was the 13.1c note's Q3, ⛔ Q1; *"the worker is told of every act"* was false (`-465` Q3 A covers an ending, an undo and an appeal's outcome — ⛔ a suspension) → PQ5 gains the suspension question (option D); the queue / count use the existing list gate per NAMED district (F15 — a District Admin naming none is 403); the note is `note_ciphertext` (Tier-1, code points — F17; new QE13, a named departure from 13.1 QE12 / I8); `openSignals` uses `assertPariwarScopeSet` (F16 — `assertTxBoundScope` is module-private, the reach fence); decision floor `-626` (11b.6 holds `-625`). Also: new PQ6 (the two labels — the `died` / `-454` Q5 A precedent); new QE14 (a bad config value skips AND unschedules one cron); QE11 re-ranked (13.2 C4 prescribes the `ALLOWED` entry); the Pariwar source `findSignalPariwars`; F7 / TR3 builders as functions; holder-at-capture join; 400 vs 422; two existing legs that refuse `conduct`; KD2 vs the guard / CHECK (`note_scrubbed_at`; 13.1e replaces the guard; epics 13.1e pointer); the stale-gate re-check (F18, TR13); I1 keyed on export names incl. property access, I2's allow-list completed; teardowns beside `field_worker_visit_plans`; QE9's arm left to the Panel; ONE variance list (epic, PRD FR-86 / FR-53, architecture); IPs in 30-day platform logs (`-610` A); `-465` Q1 B in the Policy meaning; `-464` AD11; Row 26 line; Row 50 amended in the author-commit; nits. |
| v1.3 | 2026-12-24 | Task 0.1 DONE (origin/main unmoved at `2962f5d28`; floors re-derived over every ref and worktree — decision `-627` (re-checked before Task 0.3: 11b.6 took `-626` the same day), migration ≥ `0244`, catalog 72 / 76, roster ≥ 76; ⛔ newer ruling or note touches 13.6; Niyamavali SILENT on field workers — §8.5 governs members, ⛔ a conflict). Task 0.2 DONE: BigDev answered QE1–QE14, every one A (recommended), recorded verbatim under Task 0.2 — ⛔ #86(a) re-run needed. ⛔ decision entry yet (Task 0.3 next), ⛔ note, ⛔ code. |
| v1.4 | 2026-12-24 | Task 0 DONE. 0.3: decision `2026-12-24-628` (author-commit, QE1–QE14 all A) committed alone — first numbered `-627`, renumbered after 11b.6's own `-627` (committed 80 s earlier, both unpushed; BigDev: renumber now) in one fix-forward commit across the decision, note, roster, deferred-work, epics, PRD, architecture and this story. 0.4: the Panel note (six questions) committed alone, WRITTEN, ⛔ sent. 0.5: roster Row 76 (+ Row 48 (i), Row 26 lines), Row 50 amended by name, deferred-work (13.6-D1, KD1, KD2; 3.15 D3 ruled out on the branch; 13.1 C4, 13.1c C2, 13.1f C3), row `13-6a` + stub, epics variance / P2 discharge / 13.1e pointer, PRD + architecture annotations — each its own commit. Row stays ready-for-dev; Task 1 (code) may start. ⛔ code, ⛔ pushed. |
| v1.5 | 2026-12-24 | The Panel note SENT (BigDev: *"note sent"*), from tip `8af6869ff` after the renumber; E4 re-run there first. Recorded on the note (a status line added after the send), roster Row 76 (a)/(b) and Row 48 (i). ⛔ ruled yet. Row stays ready-for-dev. |
| v1.6 | 2026-12-24 | The Panel RULED (`-630`, DR + KB: Q1 A, Q2 B, Q3 A, Q4 A, Q5(a) A, Q5(b) A, Q5(c) D, Q6 A) and, spoken, `-631` (Q2 B in EVERY Pariwar). Two NEW builds, both in this story (BigDev): **AC11** — registration / approval refused, in any Pariwar, for a person ended for conduct or fraud (409 `field_worker.return_needs_panel_decision`; the other Pariwar learns nothing more; Tasks 1.5, 1.7); **AC12** — "Tell the worker." after Suspend, every reason (Task 1.6). QE15 A (BigDev): ⛔ way to carry out a Panel "yes" until needed (`13.6-D2`). Policy meaning CHANGED: the story now builds one predicate (the Panel's). I4 gains one ruled exception (AC11's cross-Pariwar yes / no). Floors re-read: `origin/main` moved (6.22d landed) ⇒ catalog 76 → 77, rebase before Task 1. Row stays ready-for-dev. |
| v1.7 | 2026-12-24 | REBASED onto `origin/main` `8c84557cb` (Story 6.22d landed) by a verified rebuild — 18 commits, each byte-checked against its original; `baseline_commit` → `8c84557cb`; SHA map added (Dev Agent Record); the ruling entry's ledger letter `aa` → `ab` (11b.6 collision). F re-checked on 6.22d's overlap: ⛔ change. Catalog for this story: 76 → 77, keys 111 → 113. Row stays ready-for-dev; Task 1 may start. |
| v1.8 | 2026-12-24 | `bmad-dev-story 13.6`: Tasks 1–7 DONE, row in-progress → **review**. AC5 (migrations 0244 / 0245, `conduct` / `fraud_confirmed`), AC11 (the Panel's return refusal in any Pariwar — the reads in `field-worker-auth.repo.ts` per TR38, a recorded deviation), AC12 (Suspend reminder); 0246 `field_worker_signals` + guard; detection (`attribution-code/signals.ts`) and the store (`field-worker/signals.ts` — `findSignalPariwars` there per AT8 v2 i, a recorded deviation); the hourly sweep (QE14 skip-and-unschedule); catalog 76 → 77 / 113 keys; contracts + four routes; the admin "Patterns to check" page, panel, review form and nav count; the signals source fence (I1 + I2) and `docs/field-worker-anti-fraud.md`. 18 named mutants RED. ci:local run 1 RED (one TS2352 in a jobs test, fixed `19b305ac5`), run 2 **44 / 44 green**; real-browser pass in the Mac's Chrome, every leg as specified. ⚠ `origin/main` moved (11b.6 landed, no code overlap) — rebase before the PR. Not pushed. |
| v1.9 | 2026-12-24 | REBASED onto `origin/main` `2abf09699` (Story 11b.6 landed) by a verified rebuild — 28 commits, shared records merged by base line position; `baseline_commit` → `2abf09699`; SHA map 2. Post-rebase: typecheck + lint 42/42 and the affected suites green (⛔ a full ci:local re-run). Row stays review. Not pushed. |
| v1.10 | 2026-12-24 | Code review round 2 (the round-1 fix set): 0 decisions, 8 patches, 5 deferred (13.6-CR2-W1..W5), 11 dismissed. Patches applied in `861b0bf62` (resumed after a crash); patch 3 closed after its DB legs ran on a fresh database (mutant RED); the other mutant proofs NOT re-run — see the round 2 resolution. Row stays review. Not pushed. |
| v1.11 | 2026-12-25 | Code review round 3 (the round-2 fix set `32f755203..59d1dbf82`): 0 decisions, 9 patches (all applied, code `bc39f859e`), 6 deferred (13.6-CR3-W1..W6), 11 dismissed. Every new leg RED on a mutant except as the round 3 resolution lists; DB legs on a fresh database. ⛔ ci:local. A real-browser pass of the queue (Show more, the held select's keys, Cancel after a committed failure) passed — see the round 3 resolution. Row stays review. Not pushed. |
| v2.0 | 2026-12-25 | LANDED on `main` by fast-forward (PR #414, `2abf09699..2cbb938de`, 39 commits, SHAs unchanged; `ci.yml` on the PR tip: run `51659163231`, 44/44; `main` run `51663183273`: 44/44; both on exactly `2cbb938de`); Status `done`, row review → done; Task 8 ticked — the landing records (AC10), written in the commit that follows the landing. ⚠ Lines above that say "not pushed" / "⛔ landed" are as of their own commit and PREDATE the landing. ⛔ Nothing is live: roster Row 76 (c) is OPEN. |
