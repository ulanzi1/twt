---
baseline_commit: d13a64aab
---

<!--
PINNED 2026-12-29 at `d13a64aab` = `origin/main` after `git fetch origin` (first pinned 2026-12-26 at `7afcfc473`). Branch
`story/13-6a-field-worker-marks-a-person-unreachable`, own worktree `.claude/worktrees/13-6a-field-worker-marks-a-person-unreachable`.
⚠ First push needs an explicit refspec (the branch has no upstream). Every code claim below holds at the pin. Task 0.1 re-checks each F BY FUNCTION
after `git diff --name-only d13a64aab..origin/main -- packages apps scripts`.

ADDRESSING: ⛔ line numbers into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or the roster (they are prepended). Decisions by id + item;
the ledger by row key; the roster by row + leg; code by function.

NUMBER FLOORS (read live over every branch AND worktree, 2026-12-29 — perishable, re-read at Task 0.1):
  decision: 717 main · 720 6.39d · 722 this story                  ⇒ next ≥ -723
  migration: 0266 main (0264 is 7.21's) · 0267 6.39d               ⇒ next ≥ 0268; the journal `when` must be later than every one already on main
  PERMISSION_CATALOG_VERSION: 82 main · 83 6.39d                   ⇒ one bump over whatever main holds
  roster row: 83 is this story's                                   ⇒ next ≥ 84
-->

# Story 13.6a: A Field Worker Marks a Person as No Longer Reachable, and an Officer Looks

Status: done

## Story

As a field worker,
I want to tell the Trust that a person I brought in can no longer be reached,
so that an officer looks into it.

## In plain words

A field worker's app lists the people who used their code. Next to a person who has joined, the worker can press *"Cannot reach this person"*.
That puts one line on a list in the admin console. An officer looks, and records one of three closed answers. **Nothing else happens**: not to the
person's membership, not to the worker, not to anyone's credit. While the question is open, the officer may also see the person's number and call them.

**⛔ Not this story:** FR-53's *"disable attribution from this worker"*. It acts on credit, and the Panel has ruled that it is never built
(`-722` Q5 A).

## ⚠ The gap found while writing this story

**An officer cannot reach the person today.** The Pariwar Admin may see the names of the people a worker brought in, but ⛔ a phone number
(`-522` F3 A: *"No phone number, ID number, document, nominee or health answer"*). Staff are shown a full number for three stated purposes only:
the identity check, while it is awaited (`-502` Q3 B: *"for this purpose"*; `-503` item 1); a neighbour who agreed to be called (`-328`); and a person
who pressed *"This wasn't me"* on a registration a worker started, whose name and number the worker's District Admins (the Pariwar Admins where there
are none) may open until that registration's day 30 (`-709` Q7, `-710`). Member search shows a masked number. None of these covers this story.

So the stub's *"an officer looks into it"* has no means behind it. Showing the number for a new purpose is a disclosure, so it is the Panel's (PQ2).
The Panel allowed it on 29 December (`-722` Q2 A): AC11.

## Who decides what (template §0)

| # | Question | Answer (PQ: Trustee-ratified, `2026-12-29-722`; QE: BigDev, `2026-12-29-721`) |
|---|---|---|
| PQ1 | Which officers see the list and record the answer | **B:** the Pariwar Admin, the Super Admin, AND the District Admins of the WORKER's current district. The three keys are confirmed. Widens `-522` F3 A for this list only |
| PQ2 | May that officer see the person's full number | **A:** yes, one press at a time, each recorded, only while the question is open (AC11) |
| PQ3 | What the worker is told after the officer looked | **A:** *"The Trust has looked into this."*, ⛔ what was found |
| PQ4 | Is the person told; is it in their data download | **A:** no message; the download shows the date and whether the Trust reached them, ⛔ the worker's name. Built here: AC12 |
| PQ5 | Does an unreachable person ever stop counting for the worker (FR-53's second half) | **A:** never. That half of FR-53 will not be built |
| QE1–QE8 | How it is built | all A |

**Go-live waits on roster Row 83** (AC10).

### The Panel questions

They are in `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-29-13-6a-a-person-who-cannot-be-reached.md` (SENT and RULED 2026-12-29, `-722`), with the options and their costs. The note is the text; ⛔ a second copy here. We suggested A to
all five; the Panel chose B for Q1. PQ1–PQ5 are its Q1–Q5. PQ5 is a CONFIRM: `-578` Q1 A already says a worker's pay *"never depends on what the member does after joining"*, so B would supersede part of it.

The Hindi of the note's one worker line (`people.reach_looked`) is approved: BigDev, 2026-12-29, *"Hindi is fine"*. The other Hindi lines below were approved the same day, with BigDev's changes to four of them.
The ACs and Tasks below are amended to the ruling.

## Build decisions — ANSWERED by BigDev 2026-12-29, all A (`2026-12-29-721`)

| # | Question | A (chosen) | Not chosen |
|---|---|---|---|
| QE1 | Which people can be marked | Joined, name still showing, not removed. After four months the name leaves the worker's list, so they cannot know who the line is | B: also people who have not pressed Submit. Cost: the officer sees names `-522` F3 A's list never carries (it lists joined people only) |
| QE2 | A slip | Asks first ("Yes, tell the Trust"), and the worker can take it back while no officer has answered ("I have reached them now") | B: asks first only. Cost: an officer spends time on a person the worker has already reached |
| QE3 | Where it is kept | Its own table, `field_worker_reach_checks` | B: `field_worker_signals`. ⛔ breaks 13.6 I5 (a pattern names no member) and its numbers-only CHECKs. C: a helpdesk ticket. ⛔ it carries free text, a reply thread and a deadline, and the helpdesk's own policy picks who reads it |
| QE4 | What the officer records | One of three closed answers; ⛔ free text | B: a required note as in 13.6. Cost: staff free text about a MEMBER — encryption, erasure and the data-download question all come with it |
| QE5 | Permissions | Three keys, one catalog bump: `field_worker.self_ask_reach_check` (self), `field_worker.read_reach_checks`, `field_worker.close_reach_check` (pariwar) | B: reuse `self_read_members` and `read_brought_in`. ⛔ both were confirmed by the Panel as READS of a stated thing |
| QE6 | How many | 25 open per worker, counting only people whose name still shows (AC2); the same person can be marked again after an officer has answered | B: no cap. Cost: one worker can fill the officers' list in an afternoon |
| QE7 | How the officer finds it | Own page "People who cannot be reached" + a link with the open count | B: a column on "Members brought in". Cost: the officer must open every worker to find one |
| QE8 | If PQ2 is A | Build the number press in THIS story (Task 6), if the answer comes before Task 7 | B: a new row. Cost: the officer's page lands without a way to reach anyone |

## Policy meaning (AI-10-1)

**This story introduces ⛔ predicate that gates a member's access to a benefit, and changes none.** In the member's terms: *"If the field worker whose code
you used says they cannot reach you, an officer of the Trust may look into it, and may call you. Your membership, your cover and what you contribute do not change."* In the
worker's terms: *"Telling the Trust you cannot reach someone changes nothing about your code or what you are credited."* Its new predicates (`mayAsk`, the
officer's list filter) decide who sees a button or a line.
Checked against the Niyamavali 2026-12-26 (EN + HI, sha256 `f9174635…` / `dfe81796…`; the same files on 2026-12-29): **SILENT** on field workers and on a member
who cannot be reached; ⛔ conflict. The privacy policy (EN) does not name field workers: already counsel's (roster Row 64 (b)).

## Acceptance Criteria

1. **AC1 — the worker asks.** Given a signed-in, `active` worker whose Pariwar has the people list on, and a line that may be marked (QE1), when they press
   *"Cannot reach this person"* and confirm, then `POST /api/v1/field-worker/me/members/:attributionId/reach-check` (body `{}` strict, `Idempotency-Key`) answers
   201 `{ attributionId, reach }`, ONE `open` row exists, and ONE chained line `field_worker.reach_check_asked` names worker and check ids only.
2. **AC2 — refusals, in this order, each writing ⛔ row and ⛔ chained line of this act** (⛔ even a `_rolled_back` one: Task 2.1). 400 `request.validation` (schema) → 401 / 403
   `field_worker.not_active` (guard) → 404 `field_worker.people_unavailable` (switch off or unreadable) → 400 `field_worker.idempotency_key_required` → then under the worker's
   row lock: 403 `field_worker.not_active` again → 404 `field_worker.person_not_found` (unknown, another worker's, another Pariwar's, erased before Submit, a person who
   DISOWNED the worker, or a worker with no code: ONE body, no oracle) → 409 `field_worker.reach_check_not_allowed` (not joined, name no longer shown, erased or removed)
   → 409 `field_worker.reach_check_already_open` → 422 `field_worker.reach_check_limit`. ⭐ The limit counts ONLY the worker's open checks on lines whose name still
   shows: a check nobody can close or take back (the person erased, or dead with the name gone) must not fill the 25 for good.
3. **AC3 — the worker takes it back (QE2).** `POST …/:attributionId/reach-check/withdraw` moves THEIR open check to `withdrawn`, 200, one line
   `field_worker.reach_check_withdrawn`. None open ⇒ 409 `field_worker.reach_check_already_closed`. A line whose name no longer shows ⇒ 409 `reach_check_not_allowed` (I3: the worker cannot tell who it is). The same switch, guards and lock apply.
4. **AC4 — the worker's line.** `FieldWorkerSelfPersonLine` gains ONE required key, `reach: { state: 'none' | 'asked' | 'looked_into', askedOn: day | null, mayAsk: boolean }`,
   strict. `looked_into` never says what was found **(PQ3)**. ⭐ **I3: a line without a name always has `{ state: 'none', askedOn: null, mayAsk: false }`** — otherwise the
   date the worker pressed the button would tell them who the nameless line is, and undo the Panel's four-month rule (`-555` Q1).
5. **AC5 — the phone.** The button sits BELOW the person's row, not in it (F6). It asks first, in place. A write is never queued; offline shows no button. An unknown
   outcome (timeout) keeps the key and offers "Try again" with the same key; ⛔ "failed". After a 2xx the cached line is UPDATED from the answer (⛔ refetch: every loaded
   page is an audit line and up to 25 decrypts). A 409 (other than `field_worker.idempotency_in_progress`) or a 404 refetches AND says `people.reach_changed`, held at PAGE level, outside the
   row: the refetch removes the button, so words inside the row would vanish with it. A 5xx, a 429 and `idempotency_in_progress` are BUSY as in `visitFailure`: key kept, `visit.busy`'s words with "Try again". `people_unavailable` keeps the page's own line. Every state is announced. The offline copy carries `reach`, and drops it whenever it drops the name.
6. **AC6 — the officer's list.** `GET …/p/:pariwarId/field-workers/reach-checks?status=open|checked&district=&cursor=&limit=` (≤ 25; `field_worker.read_reach_checks` through the
   patterns queue's gate: a named district ⇒ that district, none ⇒ the whole Pariwar, so a District Admin who names none is 403) filters by the WORKER's current district and shows per line: the person's name and current district, the day they joined, the worker's name and state, the day asked; and for `checked`, the answer, who
   and when. ⛔ phone, member id, code, health, nominee, document. Newest first only. One line `field_worker.reach_checks_read` naming the page's check ids, BEFORE any
   decrypt; a decrypt failure fails the whole page (503 / 500, the 13.4 rule). `withdrawn` checks are never listed. If the worker moves, their lines move to the new district's officers.
7. **AC7 — who is left off the officer's list.** A person who is erased, removed by the Trust, or whose death is reported and stands is ⛔ in the list, ⛔ in the count and ⛔ closable —
   ONE predicate for all three. ⭐ Since the code review (`2026-12-29-725`, while the Panel is asked) a person who has WITHDRAWN is left off too. An officer must not ring a bereaved family to ask why a phone is not answered. The worker's screen does ⛔ change on a reported death
   (`-580` T3: it must not reveal one).
8. **AC8 — the officer answers.** `POST …/field-workers/:fieldWorkerId/reach-checks/:checkId/close` (gated on the worker's current district, `perWorker`) `{ outcome }` with `reached` (*"We reached the person"*), `not_reached` (*"We could not reach the person"*) or
   `closed_other` (*"Closed for another reason"*); none pre-selected; once only. A second answer, or one racing the worker's take-back ⇒ 409
   `field_worker.reach_check_already_closed`; unknown, unlisted or another worker's ⇒ 404 `field_worker.reach_check_not_found`; the worker
   moved since the gate ⇒ 409 `field_worker.authorization_stale`. One line `field_worker.reach_check_closed`. The officer's
   current display name is stored (missing ⇒ 409 `admin.display_name_missing`). The page says: *"If you learn the person has died, do not record it here. Ask the helpline
   to start a claim."* (⛔ "Start a claim": only the helpline role holds `claim.file`.)
9. **AC9 — it never acts (I1, I2), made mechanical.** (a) After ask, take-back and each of the three answers, `members`, `member_attribution`, `field_workers` and every
   `events_log` stream are byte-identical (live test). (b) A source fence pins the EXACT files under `apps/*/src` and `packages/*/src` that name the store, and fails any under
   `payment/`, `attribution-code/`, `pool/`, `validity-cache/`, `member/`, commission or signup code — so Story 13.5 cannot read it.
10. **AC10 — governance.** The author-commit is committed ALONE before code; the Panel note ALONE; roster Row 83 `field-worker-reach-checks-live`: **(a)** PQ1–PQ5 answered (done) and every
    build they need has a row (done: this one); **(b)** the keys confirmed (done); **(c)** Row 64's legs for `13-3b` met (the same switch shows the list). ⛔ sweep, but the data download runs on the jobs login: a dated line at Row 26 when Task 6a is built.
11. **AC11 (PQ2 A) — the number, one press at a time.** `POST …/field-workers/:fieldWorkerId/reach-checks/:checkId/mobile`, gated as AC8, with its own key `member.reveal_mobile_for_reach_check` returns the
    full number only while the check is `open` AND listed (AC7, re-judged under `lockAndReadDeathReport`). The audit line is PERSISTED before the number is returned
    (cannot be written ⇒ 503, ⛔ number), names actor, member and time, ⛔ the number. Copy the identity check's reveal (F8), ⛔ its key.
12. **AC12 (PQ4 A) — the person's data download.** `profile.json` gains ONE required key, `reachChecks`: a list, oldest first, of every check about the member, each strict
    `{ askedOn: day, answer: 'reached' | 'not_reached' | 'closed_other' | 'not_yet' | 'taken_back', answeredOn: day | null }` (IST days; `answeredOn` only with one of the three officer answers). An open check is
    `not_yet`; one the worker took back is `taken_back`, because the Trust still holds it. ⛔ The worker's name, id or code; ⛔ the officer's name or id; ⛔ that the number was shown. Empty when there is none.

## Invariants

| | Rule | Held by |
|---|---|---|
| I1 | A check, or its answer, changes nothing else | AC9 (a) |
| I2 | Nothing that decides credit, pay, cover or eligibility reads one | AC9 (b) |
| I3 | A nameless line carries no trace of a check — server, phone cache and offline copy | AC4, AC5; one leg per place |
| I4 | A worker acts only on their own people; the worker id comes from the guard, ⛔ the request | AC2 |
| I5 | ⛔ A name, number or code in any log, error, locator or hash | the locators and shapes in Task 3 |
| I6 | `open → withdrawn` or `open → checked`, once; then frozen; ⛔ delete | the migration's guard trigger |

## Tasks / Subtasks

- [x] **Task 0 — governance first (AC10)**
  - [x] 0.1 (2026-12-29: `origin/main` = the pin, so F1–F15 hold; re-read before Task 1 if it has moved) `git fetch origin`; re-read the FLOORS over every branch and worktree; re-check F1–F15; grep the decision log for anything newer that names this row, FR-53 or `-522` F3.
        Story 13.9 has LANDED (F13). 6.39d (unlanded) holds a migration and a catalog version: check whether it has landed.
  - [x] 0.2 (all A) Ask BigDev QE1–QE8. If any answer is not A, re-read the whole story for sentences describing A.
  - [x] 0.3 (`2026-12-29-721`) Author-commit, ALONE. It names the FR-53 variance (the "disable attribution" arm ⛔ built).
  - [x] 0.4 (SENT and RULED 2026-12-29, `-722`) The Panel note from `trustee-panel-routing-note-TEMPLATE.md` (PQ1–PQ5), ALONE. BigDev sends it. ⛔ record it as sent before they say so.
  - [x] 0.5 (Row 83; `13.6a-D1`–`D5`) Records: the roster row; a dated line on Row 64 and Row 48 (i); epics 13.6a and PRD FR-53 annotations (⛔ rewrite); a `deferred-work.md` item per thing left (below).
  - [x] 0.6 PQ4 A is built HERE (BigDev, *"A"*, 2026-12-29; `-721` dated line): AC12, Task 6a.
- [x] **Task 1 — the store (AC1, AC3, AC8; I6)**
  - [x] 1.1 Migration (hand-written, ⛔ `db:generate`): `UNIQUE (pariwar_id, attribution_id)` on `member_attribution`, then `field_worker_reach_checks` — `check_id` uuid PK, `pariwar_id`,
        `field_worker_id`, `attribution_id`, `status` text (`open|withdrawn|checked`), `asked_at` default `clock_timestamp()`, `withdrawn_at`, `checked_at`, `checked_by`, `checked_by_display`, `outcome` text.
        Two COMPOSITE FKs led by `pariwar_id` (a single-column FK check bypasses RLS), `ON DELETE NO ACTION`. CHECKs: the tuples; the column shape per status. Partial UNIQUE
        `(pariwar_id, attribution_id) WHERE status = 'open'`. Index `(pariwar_id, status, asked_at DESC, check_id DESC)` and `(pariwar_id, attribution_id, asked_at DESC)`.
        Guard trigger from **0247's** body (⛔ 0246's), clock rule included; no-delete and no-truncate triggers. GRANT SELECT, INSERT, UPDATE to `twt_app` and SELECT to `twt_service` (Task 6a); ENABLE + FORCE RLS; three policies.
        ⭐ Every stamp (`asked_at`, `withdrawn_at`, `checked_at`) is `clock_timestamp()`, and the clock rule compares with `clock_timestamp()`, ⛔ 0247's `now()` (F15).
  - [x] 1.2 `schema/field_worker_reach_checks.ts`, `policies/field-worker-reach-checks-rls.ts`, both barrels; the policy-regression spec beside the 13.6 one.
- [x] **Task 2 — the domain (AC2, AC4, AC6–AC8; I3)**
  - [x] 2.1 `field-worker/reach-check.ts`: `askReachCheck`, `withdrawReachCheck`, `listReachChecks`, `countOpenReachChecks`, `getReachCheckStatus`, `closeReachCheck`. Ask and withdraw take
        `lockFieldWorkerRow` FIRST (`FOR UPDATE`, so the cap holds under two phones), then judge `mayUseWorkerApp`. ⭐ Split each of the
        two into a CHECK (every AC2 refusal, ⛔ write) and an APPLY, as `checkVisitAct` / `planVisit` are: only the APPLY runs inside `withCompensatingAudit`, else every refusal
        writes an intent line and a `_rolled_back` one. Close follows `signal-handlers.ts` `review` (pre-read, then the audited write; a lost race may leave the `_rolled_back` line). Close touches the check row only (⛔ the worker's lock ⇒ no deadlock).
  - [x] 2.2 AC7's ONE predicate, by CALLING `notRemovedSql` and `noStandingDeathReportSql` (both Drizzle `sql` fragments) plus "not `anonymized`". ⭐ TWO statements (F14): (A) the page, in
        Drizzle through `bindScopedDb(client)`; (B) the joining days of THOSE ≤ 25 lines, raw, through `stepsFromSql`. The count and the closable check use (A)'s predicate alone.
        ⛔ a second copy of either rule: `moderation-removed-fence.test.ts` and `erasure-and-death-report-fence.test.ts` look for one.
  - [x] 2.3 `member-attribution/read.ts`: statement (2) gains the person's LATEST check by `asked_at` (a NEW builder) and one boolean, "the name may be shown". ⭐ `removed` is known only after the
        identity step (3), in code, so `reach` is composed in the LINE MAPPING, ⛔ in SQL: `mayBeMarked` = joined ∧ name may be shown ∧ ¬erased ∧ ¬removed; `mayAsk` = `mayBeMarked` ∧ no open
        check. Force I3 there, ⛔ in the API. State: open ⇒ `asked`; checked ⇒ `looked_into` (may be asked again, QE6); withdrawn or none ⇒ `none`.
        Move (2), (3) and the mapping into ONE private function that takes the keyed rows; `pageAttributedForCode` and a new export `readAttributedLineForReach` (one line, by attribution id AND
        the worker's code) both call it. The one-line read starts from `LINES_FROM_SQL`, so `notDisownedSql` and the erasure rule apply by construction (F13).
        A second export counts AC2's limit: the code's lines with an open check whose name may be shown.
  - [x] 2.4 FOUR keys appended at the END of the catalog, one bump, `roles.ts`: the worker's on `field_worker`; the list, the answer and `member.reveal_mobile_for_reach_check` on `pariwar_admin` AND `district_admin`.
- [x] **Task 3 — contracts and API (AC1–AC4, AC6–AC8)**
  - [x] 3.1 `field-workers/self.ts` (`reach`, the two answers) and a new `field-workers/reach-checks.ts`; `emit-openapi.ts`; regenerate (compare the YAML with anchors resolved).
  - [x] 3.2 `field-worker-self/reach-checks.ts`: two routes in `visits.ts`'s shape — `tenantWrite`, per-WORKER limit with `hook: 'preHandler'`, a NEW `preHandler` array per route, `peopleListOnOrClosed`
        before `tenantWrite`. In the write transaction read the code through `readAttributionCodeForRequest` with the GUARD's worker id (⛔ the registry, a reach fence); no code ⇒ 404 `person_not_found`. Idempotency namespace: act, Pariwar, actor, worker, attribution id. Locator `field_worker/<worker>/reach_check/<check>`; hash of ids and the act only.
  - [x] 3.3 `field-worker/reach-check-handlers.ts`: list, count (⛔ audited; same gate and filter as the list), close.
        List and count: `listGateDimension` / `listGateValue`, as `signals`. Close and the number: `perWorker(key)`, and the worker's district re-checked under `lockFieldWorkerForCodeRead`. The member's name decrypts the KYC way,
        the worker's through `decryptFieldWorkerField` — copy `brought-in-handlers.ts` `members`, which already does both.
  - [x] 3.4 `errors.ts` rows; `people.ts` maps `reach` by hand.
- [x] **Task 4 — the worker's phone (AC5; I3)**: `packages/api-client`, `field-worker-api.ts`, `people.tsx`, `field-worker-people-snapshot.ts` (`lineOf`, and the reader nulls `reach` with the name), both locales.
- [x] **Task 5 — the officer's page (AC6–AC8)**: `ReachChecksPage.tsx`, its route, `client.ts` / `hooks.ts` (`gcTime: 0`, ⛔ focus refetch), the `DistrictPicker` as on `SignalsPage.tsx`, `FieldWorkerNav` (the link is shown to ALL officers; ask for its count ONLY after the patterns count
      has succeeded, which means a Pariwar-level reader; a District Admin sees the plain link, because a refused count would write an `authz.denied` line on every page they open), `i18n-en.ts`.
- [x] **Task 6 — the number (AC11; ruled, `-722` Q2 A).** The death lock FIRST (F8), then the worker's row `FOR SHARE` and its district, then the check: open and listed. The key joins Task 2.4's bump, held by the same officers.
- [x] **Task 6a — the data download (AC12).** `readMemberReachChecks` in `data-export/assemble.ts`, its own function like `readMemberDesignations`, by the member's `attribution_id`; the key in `ProfileSection` (`contracts/src/data-export/data-export.ts`) in the
      SAME change (strict: one without the other fails every export); `EXPORT_SCHEMA_VERSION` stays 1, as for `designations` and `inviteLink`. The migration (Task 1.1) also GRANTs SELECT to `twt_service`, which runs
      the export. Add `data-export/assemble.ts` to AC9 (b)'s pinned files. Tests: the shape of `member-designations.spec.ts`, its jobs-login leg included (exactly this read as `twt_service`); all five answers; a planted
      worker's and officer's name found nowhere in the file. Fixtures in `apps/jobs/tests/data-export.test.ts` and the contracts tests need the new key.
- [x] **Task 7 — tests and passes**
  - [x] 7.1 Live: every AC2 refusal writes nothing; two concurrent asks for one person ⇒ one row; the 26th ask; close racing take-back; another worker's and another Pariwar's line (as `twt_app`, ⛔ superuser: RLS
        proves nothing there); name window at 4 months ± 1 day; AC7 with each of the three facts, each PAIRED with a listed control; AC9 (a).
  - [x] 7.1a Live: a person who disowned the worker and later joined alone ⇒ 404, with a control who did not; every AC2 refusal after the guard writes no line of this act, `_rolled_back` included (the guard's own 401 / 403 lines are its own); 25 open checks of which one is on an
        erased person ⇒ the next ask is accepted, and with all 25 names showing ⇒ 422; a take-back whose transaction began BEFORE the ask's and waited on the lock ⇒ 200, ⛔ 500.
  - [x] 7.1b Live, PQ1 B: a District Admin sees, answers and opens the number in their own district; 403 with no district named, with another's, and on another district's worker; a worker who moved between the
        gate and the write ⇒ 409, ⛔ row, ⛔ number. The number is refused once the check is closed, and once a death is reported.
  - [x] 7.2 I3, three legs: an open check on a line whose window has closed (server); the offline copy read the next IST day; an erased person.
  - [x] 7.3 The AC9 (b) fence, with a planted reader it must catch. Say "proven RED" only for legs actually mutated.
  - [x] 7.4 Phone: the button is reachable by a screen reader while the row stays ONE unit; timeout ⇒ same key; a second press while the first is in flight sends nothing;
        after a 409 the words are still on screen once the list has reloaded and the button is gone.
  - [x] 7.5 Run the emulator pass (Hindi, font 2.0) and the admin browser pass yourself. TalkBack is non-blocking (`-568`).
  - [x] 7.6 Package typecheck after writing tests; then turbo lint + test before the PR, `env -u DATABASE_URL`, one heavy run at a time after checking load; the root gates incl. `microcopy:test`.
- [x] **Task 8 — landing only.** Row → done, roster legs dated, epics LANDED line, `docs/field-worker-anti-fraud.md`'s FR-53 line. ⛔ before the evidence exists.

### Review Findings

Code review 2026-12-29, two chunks, three reviewers each (server; phone and admin screens), then one adversarial pass over the fixes. Branch against `d13a64aab`.
BigDev: *"Hide now, ask Panel"*, *"New line"*, *"Apply all"* (`2026-12-29-725`). Fixed in `bce77d9dd`.

- [x] [Review][Decision] A member who has since withdrawn from the Trust stayed on the officers' list and their number could be shown. **Left off the list, the count, the answer and the number while the Panel is asked** (`-725`; note `trustee-panel-routing-note-2026-12-29-13-6a-a-person-who-has-left.md`, ⛔ sent). The worker's screen is unchanged; their open check still counts toward the 25 while the name shows.
- [x] [Review][Decision] A name that cannot be read said *"A worker's stored details cannot be read. Do not approve…"* on this page. Now *"A stored name cannot be read. Tell the maintainer."* (English approved, `-725`).
- [x] [Review][Patch] The officer's answer was not re-judged under the person's death lock. Now `lockOpenReachCheck`, shared with the number. ⚠ It closes the race for a death report, an erasure and a withdrawal; a REMOVAL by the Trust takes no lock anywhere (`13.6a-D8`).
- [x] [Review][Patch] "Show more" during the re-read after an answer cancelled that read. Held on this page during any read; the Patterns pages keep 13.6's rule (`13.6a-D7`).
- [x] [Review][Patch] A saved line kept its form and number button until the re-read.
- [x] [Review][Patch] A second identical "Saved" or out-of-date line was not read aloud.
- [x] [Review][Patch] Phone: a press answered "list unavailable" said nothing when the re-read then succeeded.
- [x] [Review][Patch] Phone: "Show more" during a reload said "More people are shown." with nothing more; a press could also be sent while the list was being read.
- [x] [Review][Patch] The fence did not catch a reader of a line's `reach`.
- [x] [Review][Patch] The download test did not prove the officer is absent from the whole file.
- [x] [Review][Patch] No test held the number to being recorded while the death lock is held.
- [x] [Review][Patch] Four screen rules had no test (key dropped after a success; no trace on a nameless line in the cache; no press while a page is read; one number request at a time).

Weighed and left as they are: a refused number press writes no line (AC11 and `-722` Q2 A ask for one per showing). Dismissed as noise or by design: 25.

**Checked on the test server** (own copy and database): build, typecheck and lint of the four packages; domain 1,298, API 2,204 (1 skipped), admin 3,728, phone 4,270, wording 453. **14 breakages, each turned its test red**, the tree unchanged after. ⛔ Broken on purpose: the download test (a coverage leg). ⛔ Re-run: the browser pass and the emulator pass.

## Dev Notes

### Facts traced at the pin

- **F1 — the worker's list.** `pageAttributedForCode` (`member-attribution/read.ts`) runs a keyset statement (1), then a steps statement (2). An `EXPLAIN` test pins (1): put nothing new there.
- **F2 — the strict line has TWELVE fields today** (some comments still say eleven). Adding a key turns these red on purpose: `contracts/tests/field-worker-self.test.ts`, `field-worker-people.spec.ts`,
  `api-client/tests/field-worker-people-client.test.ts`, the phone's people render and snapshot tests. An older installed app fails to parse the new key: fine, nothing is live (Row 64's installed-client lines).
- **F3 — `tests/member-attribution/withheld-columns.test.ts` pins that directory's exact FILE LIST, allows ONE `k.name_ciphertext`, and bans `district`, `mobile_*` and the death predicates in it.** So the officer's list and AC7's predicate live in
  `field-worker/reach-check.ts`, ⛔ in `member-attribution/`.
- **F4 — `sql-builders.test.ts` pins the text of the existing builders.** Add a builder; ⛔ edit one.
- **F5 — 13.6's fence.** A module in `field-worker/` that writes a `field_worker*` table becomes a "writer" automatically, so 13.6's pattern files may not name its exports. Expected. ⛔ Name anything here
  `signal`, and ⛔ import `signals.ts`: its allow-list is exact. Reuse the SHAPE of `signals.ts`, `signal-handlers.ts` and the fence.
- **F6 — the person's row is one `accessible` unit** (`PersonRow`, BigDev F-TB1). A button INSIDE it cannot be reached with TalkBack. Make it a sibling, labelled with the name ("Cannot reach {name}").
- **F7 — `people.tsx` effects.** Page 1's object identity drives the snapshot write, so updating the cached line also re-saves the copy with its original stamp. That is what you want.
- **F8 — the reveal precedent (Task 6).** `identity-checks/handlers.ts`: `auditDisclosure(… 'admin_identity_check.member_mobile_shown' …)` before the number is returned; `lockAndReadDeathReport` first.
  Story 13.9 added a second reveal (`notice-handlers.ts` `person`, `RegistrationNotice.tsx`): copy its page (one button that shows and hides, the answer announced), ⛔ its handler, which takes no death lock.
- **F9 — the visit form is the write precedent on the phone.** `visit.tsx` + `visitFailure`: one key per payload, a `flight` ref, `mutateAsync` (⛔ `mutate` callbacks), a timeout is UNKNOWN. This act is two taps: reuse
  the classification, ⛔ the whole locked form.
- **F10 — cursor.** `encodeFieldWorkerCursor` (as 13.6 re-keyed it) fits; carry the exact `asked_at::text`, ⛔ a JS `Date` (it drops microseconds).
- **F11 — erasure and download.** `anonymizeMember` keeps `member_attribution`, so a check survives an erasure as ids and dates with no name: nothing to scrub. Add one line to the header lists of `anonymize.ts` and
  `data-export/assemble.ts` saying so and naming `-722` Q4 A (AC12).
- **F12 — test teardown.** Specs run teardown with `session_replication_role = 'replica'`, so cascades do not fire: any spec that creates a check must delete it by Pariwar, before `member_attribution`.

- **F13 — a person who disowned the worker (Story 13.9, `-709` Q12 A).** *"This wasn't me"* after Continue writes `member_attribution_disowned`; the worker's list and counts and the officers' "Members brought in"
  leave the line out (`notDisownedSql`). It can happen only BEFORE Submit (`lockPersonsDraft`), and a check needs a joined person, so a disowned line never HAS a check: the officers' list needs no
  filter. But the person may join alone later, so the ask route must refuse them. `notDisownedSql` is ⛔ part of `lineFilterSql`: a read built on that alone misses it.
- **F14 — two kinds of SQL.** `notRemovedSql` / `noStandingDeathReportSql` number their own parameters (Drizzle); `stepsFromSql`, `hasJoinedSql` and the rest are text with fixed `$n`. In one statement the numbers collide.
- **F15 — the clock.** `now()` is when a transaction BEGAN. A take-back that began first and waited on the worker's lock would be stamped before the ask it takes back, and the guard trigger would refuse it (500).

### Words (Hindi APPROVED by BigDev, 2026-12-29: use it exactly; a new or changed line goes back to BigDev)

| Key | English | Hindi |
|---|---|---|
| `people.reach_ask` | Cannot reach this person | इस व्यक्ति से संपर्क नहीं हो रहा है |
| `people.reach_confirm` | Tell the Trust you cannot reach {name}? An officer will look into it. Nothing changes for {name}. | क्या ट्रस्ट को बताएँ कि {name} से संपर्क नहीं हो रहा? एक अधिकारी इसे देखेंगे। {name} के लिए कुछ नहीं बदलेगा। |
| `people.reach_yes` / `_no` | Yes, tell the Trust / No, go back | हाँ, ट्रस्ट को बताएँ / नहीं, वापस जाएँ |
| `people.reach_asked` | You told the Trust on {date} that you cannot reach them | आपने {date} को ट्रस्ट को बताया कि इनसे संपर्क नहीं हो रहा है |
| `people.reach_take_back` | I have reached them now | अब इनसे संपर्क हो गया है |
| `people.reach_looked` | The Trust has looked into this. | ट्रस्ट ने इसे देख लिया है। |
| `people.reach_unknown` | We could not tell if this was saved. Check your network and press Try again. | (reuse `visit.unknown`'s Hindi) |
| `people.reach_changed` | This was not done, because something has changed. Please look at the list again. | यह नहीं हुआ, क्योंकि इस बीच कुछ बदल गया है। कृपया सूची फिर से देखें। |
| `people.reach_limit` | You have told the Trust about 25 people who are still being looked into. Please wait. | आपने ट्रस्ट को 25 लोगों के बारे में बताया है, जिनके बारे में अभी पता किया जा रहा है। कृपया प्रतीक्षा करें। |

`field-worker-app-money-scan.test.ts` fails on "payment", "credit", "earned", "qualified" in any key or English value. `scripts/microcopy` fails on "report" and "receipt" in admin copy, test ids AND comments:
say "check" or "ask", never "report".
`people.reach_unknown`'s Hindi is `visit.unknown`'s, word for word: पता नहीं चल सका कि यह सेव हुआ या नहीं। नेटवर्क देखें और पुनः प्रयास करें दबाएँ।

### Files

**New:** the migration; `packages/domain/src/{schema/field_worker_reach_checks,policies/field-worker-reach-checks-rls,field-worker/reach-check}.ts`; `packages/contracts/src/field-workers/reach-checks.ts`;
`apps/api/src/modules/field-worker-self/reach-checks.ts`; `apps/api/src/modules/field-worker/reach-check-handlers.ts`; `apps/admin/src/modules/field-workers/ReachChecksPage.tsx`; `apps/admin/src/routes/FieldWorkerReachChecksRoute.tsx`; tests.
**Changed (keep working):** `member-attribution/read.ts` (the twelve fields, the counts and the cursor unchanged); `field-worker-self/{index,people}.ts` (one audit line per read, decrypt after it); `field-worker/{routes,errors}.ts`;
`rbac/{permissions,roles}.ts`; `people.tsx` (paging, offline copy, IST-midnight name drop, 404 withdrawal); the snapshot; `FieldWorkerNav.tsx`; `client.ts`, `hooks.ts`, `router.tsx`, `i18n-en.ts`; both locale files; `emit-openapi.ts`.

### Library versions

⛔ New dependency. The story uses only APIs already used by its named precedents, so no web research was done; if you need a library API that no precedent shows, look it up first.

### From the stories before this one

- **13.6:** three review rounds. What they found that applies here: the clock rule on a review stamp (hence 0247's body); `added` counts under a shrinking list; a failed save whose form has gone; Cancel after a possibly
  saved answer must re-read the list. `SignalsPage.tsx` / `useShowMore.ts` hold the fixes. `useShowMore.ts` names the signals copy keys and is on 13.6's allow-list: pass this page's copy in, or keep a small local hook.
- **13.3b / 13.3f:** a line must never let the worker work out something the Panel withheld. I3 is this story's version.
- **13.4:** the officers' list shows joined people only.

### Left out, to record at Task 0.5

- What the Trust does when it, too, cannot reach a member. *"The Trust may contact them to check on your wellbeing if it cannot reach you directly"* (known people) exists as a stated purpose; no flow uses it for this. Trigger: the first `not_reached`.
- FR-53's credit arm: ruled out for good (`-722` Q5 A). · A push or email to officers for a new check: the count on the link is the only prompt.
- A person whose name has left the list cannot be marked. Trigger: workers asking to.

### References

`epics.md` Story 13.6a · PRD FR-53 and its 2026-12-24 annotation · Decisions `-554` items 7, 9 · `-555` Q1, Q3 · `-556` · `-564` Q1 B · `-577` Q2 A, Q3 A · `-578` Q1 A · `-579` · `-580` · `-581` · `-522` F3 A · `-502` Q3 B · `-503` item 1 ·
`-628` items 5, 9 · `-630` · `-328` · `-709` Q7, Q12 · `-710` · `-059` B (3) · `-109` cl. 3 · roster Rows 48 (i), 64, 76 · `docs/field-worker-anti-fraud.md`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story`, 2026-12-29.

### Debug Log References

- **Floors re-read before the first line of code:** `origin/main` = `d13a64aab` = the pin. Migration 0268, journal `when` 1798287060000 (after 6.39d's 0267). Catalog 82 -> 83 over main. ⚠ 6.39d's unlanded branch also takes 83: the later lander renumbers.
- **A finding about the jobs login:** `twt_service` holds ⛔ SELECT on `member_attribution`, so the download reads by the attribution ids the export already holds (as Task 6a says), ⛔ a join. The jobs-login leg also runs as `twt_service` ALONE.
- **27 mutants, each seen RED** (one rule broken at a time, the file restored after): domain 11 (I3; AC7 three times; the limit; disowned; removed; a nameless take-back; `now()`; the intake lock; the answer's `status = 'open'`), phone 6, admin 4, API 6 (the racing erasure; the switch; a move, twice; no line for a showing; a credit file that reads a check).
  One survived at first: two presses in the same frame. The leg now taps before the screen can redraw, and a refused second tap does nothing (it would have said "The service is busy").
- **⛔ Mutated:** the worker's row lock (the partial UNIQUE answers the same code if it goes), the rate limits, the emulator's findings.
- **Browser pass** (Chromium and WebKit, the real API on a seeded Pariwar, a District Admin and a Pariwar Admin): the refusal without a district, the number shown and hidden, a lost reply then Save again (replayed), Cancel, another officer answering first, the count on the link. It found one bug: focus fell to the page body when a line left the list. Fixed, with a leg for it, and both browsers run again.
- **Emulator pass** (Pixel_9, Hindi, font 1.0 and 2.0, the real API): ask, take back, a frozen server (the ask HAD been saved; "Try again" made no second row), an officer answering meanwhile, the offline copy with no button, a removed person, one who has not joined, and a nameless line with an open check behind it (no trace). The phone's store holds no answer and no queued ask. ⛔ Run: TalkBack (non-blocking, `-568`); the offline copy across a midnight (unit legs only).
- **Full run, once, on the last code commit:** `turbo lint typecheck test` 81 of 81 tasks; live suites on two fresh databases: API 3,282, domain 6,207, jobs 2,818 (one file refuses any database not named `twt_dev`; run there, 3 of 3), the other packages green; every root gate green.

- **After the code review and the rebase (2026-12-30, on `d338c5529`), passes re-run.** Admin, Chromium and WebKit, the real API on a seeded Pariwar: the build's pass again (all legs), and for the review's changes a withdrawn person with an open ask is ⛔ listed, a saved line offers nothing when the list cannot be read again (focus on the heading), and the new words for an unreadable name. Emulator (Pixel_9, Hindi, font 1.0, the real API, 31 people): ask, take back, then "Show more" and an ask on page two, so no button stayed held. ⛔ Run: font 2.0 (no layout changed), TalkBack (`-568`), and on the phone the "off" answer with a good re-read (unit legs only).
- **Full `ci:local` after the rebase** (test server, fresh database, `d338c5529`): 44 of 45 jobs green; `friction-budget` red for want of a disposition, added (`friction-budget.md`) and the gate re-run green.

- **Landed (2026-12-30):** PR #442 LANDED on main by fast-forward, `731c4e896..a609caeb2`, 28 commits; PR run `52613377821` 53/53 on attempt 2 (attempt 1: one domain test, a random clash in a seed helper, `13.6a-D9`); main's run `52618093892` 53/53 on attempt 1. Earlier lines here that say "not pushed" or "row stays review" were true when written.

### Completion Notes List

- A field worker can tell the Trust they cannot reach one of their people, and take it back; an officer of the worker's district, or the Pariwar's, looks, may show the number, and records one of three answers. Nothing else changes (AC9 (a) live, (b) by fence).
- **Beyond the letter of the Tasks, each small:** (1) `people.ts` also empties `reach` when a name comes back `null` after the decrypt: an erasure that races the read is known only there, so I3 in the domain alone would leak the day. (2) `readMemberName` / `mapMemberNameError` are extracted from `brought-in-handlers.ts` for their second reader, unchanged.
  (3) `useShowMore` takes the line to say; its default is 13.6's. (4) Two error codes the ACs do not name: 409 `field_worker.reach_number_unavailable` (no stored number) and 503 `field_worker.audit_unavailable`. (5) The page's address is `/field-workers/not-reached`.
- **For the reviewer to weigh:** a REFUSED press for the number writes no audit line (AC11 asks for a line per showing; the identity check also records refusals). A withdrawn or suspended member who joined and whose name shows can be marked (QE1 A names only "not removed").
- The console's English lines (`fw.reach.*`, `fw.err.reach*`, `fw.err.auditUnavailable`) were shown to BigDev in full and approved, 2026-12-29: *"All fine"*. A new or changed line goes back to BigDev. ⛔ New Hindi: the screen readers' labels join an approved line and the name.
- ⛔ Pushed, ⛔ PR. Task 8 is for landing. Migration 0268 or catalog 83 moves if 6.39d lands second or first: re-read at the rebase.

### File List

**New:** `apps/admin/src/modules/field-workers/ReachCheckItem.tsx`, `apps/admin/src/modules/field-workers/ReachChecksPage.tsx`, `apps/admin/src/routes/FieldWorkerReachChecksRoute.tsx`, `apps/admin/tests/field-worker-reach-checks.test.tsx`, `apps/api/src/modules/field-worker-self/reach-checks.ts`, `apps/api/src/modules/field-worker/reach-check-handlers.ts`, `apps/api/tests/integration/field-worker/reach-checks.spec.ts`, `apps/api/tests/unit/field-worker-reach-checks-fence.test.ts`, `apps/mobile/components/field-worker/PersonReach.tsx`, `apps/mobile/lib/field-worker-reach.ts`, `packages/contracts/src/field-workers/reach-checks.ts`, `packages/contracts/tests/field-workers-reach-checks.test.ts`, `packages/domain/migrations/0268_field-worker-reach-checks.sql`, `packages/domain/src/field-worker/reach-check.ts`, `packages/domain/src/policies/field-worker-reach-checks-rls.ts`, `packages/domain/src/schema/field_worker_reach_checks.ts`, `packages/domain/tests/integration/data-export/member-reach-checks.spec.ts`, `packages/domain/tests/integration/field-worker/_reach-fixtures.ts`, `packages/domain/tests/integration/field-worker/reach-check-concurrency.spec.ts`, `packages/domain/tests/integration/field-worker/reach-check.spec.ts`, `packages/domain/tests/integration/rls/field-worker-reach-checks-policy-regression.spec.ts`

**Modified:** `apps/admin/src/api/client.ts`, `apps/admin/src/api/hooks.ts`, `apps/admin/src/modules/field-workers/FieldWorkerNav.tsx`, `apps/admin/src/modules/field-workers/derive.ts`, `apps/admin/src/modules/field-workers/i18n-en.ts`, `apps/admin/src/modules/field-workers/index.ts`, `apps/admin/src/modules/field-workers/useShowMore.ts`, `apps/admin/src/router.tsx`, `apps/admin/tests/field-worker-derive.test.ts`, `apps/api/src/modules/field-worker-self/index.ts`, `apps/api/src/modules/field-worker-self/people.ts`, `apps/api/src/modules/field-worker/brought-in-handlers.ts`, `apps/api/src/modules/field-worker/errors.ts`, `apps/api/src/modules/field-worker/routes.ts`, `apps/api/tests/integration/field-worker-people.spec.ts`, `apps/api/tests/integration/field-worker/_registration-harness.ts`, `apps/api/tests/unit/field-worker-checklist-lockstep.test.ts`, `apps/api/tests/unit/field-worker-errors.test.ts`, `apps/jobs/tests/data-export.test.ts`, `apps/mobile/app/(field-worker)/field-worker/people.tsx`, `apps/mobile/lib/field-worker-api.ts`, `apps/mobile/lib/field-worker-people-snapshot.ts`, `apps/mobile/tests/unit/field-worker-people-render.test.ts`, `apps/mobile/tests/unit/field-worker-people-route.test.ts`, `apps/mobile/tests/unit/field-worker-people-snapshot.test.ts`, `openapi/v1.yaml`, `packages/api-client/src/index.ts`, `packages/api-client/tests/field-worker-people-client.test.ts`, `packages/contracts/scripts/emit-openapi.ts`, `packages/contracts/src/data-export/data-export.ts`, `packages/contracts/src/field-workers/index.ts`, `packages/contracts/src/field-workers/self.ts`, `packages/contracts/tests/field-worker-self.test.ts`, `packages/domain/migrations/meta/_journal.json`, `packages/domain/src/data-export/assemble.ts`, `packages/domain/src/field-worker/errors.ts`, `packages/domain/src/field-worker/index.ts`, `packages/domain/src/member-attribution/index.ts`, `packages/domain/src/member-attribution/read.ts`, `packages/domain/src/member/anonymize.ts`, `packages/domain/src/policies/index.ts`, `packages/domain/src/rbac/permissions.ts`, `packages/domain/src/rbac/roles.ts`, `packages/domain/src/schema/index.ts`, `packages/domain/src/schema/member_attribution.ts`, `packages/domain/tests/integration/member-attribution/read.spec.ts`, `packages/domain/tests/member-attribution/sql-builders.test.ts`, `packages/domain/tests/member-attribution/withheld-columns.test.ts`, `packages/domain/tests/rbac/permissions.test.ts`, `packages/domain/tests/rbac/roles.test.ts`, `packages/i18n/locales/en/field_worker_app.json`, `packages/i18n/locales/hi/field_worker_app.json`

**Records:** this story, `sprint-status.yaml`, `docs/launch-gate-inventory/inventory-roster.md` (Rows 26, 83)

### Rebase over rows 7-21 and 6.39d (2026-12-30)

Onto `731c4e896`, 25 commits, the same subjects in order; only the store commit differs (the catalog note and version). Then `d338c5529` renumbers the migration. Migration `0268` → **`0271`** (journal `when` 1798287240000); permission catalog 83 → **85** (125 keys). Commit ids quoted in records written before the rebase:

| before | after | commit |
|---|---|---|
| `2bcb2b6ae` | `5e1073466` | records(13.6a) |
| `77a6edffd` | `a2789c199` | decision(-721) |
| `ef6803155` | `c0e613de7` | note(13.6a) |
| `016b7b59a` | `fc038f7ac` | records(13.6a) |
| `7ef0e23ec` | `72b1129d3` | records(13.6a) |
| `2ca4d4bdd` | `97f3c2bf8` | records(13.6a) |
| `7a65f0a1c` | `0b3f771a6` | records(13.6a) |
| `21e2fd838` | `2bee677c6` | decision(-722) |
| `53f08e354` | `09c97486d` | records(13.6a) |
| `3db582d60` | `6e7b189de` | decision(-721) |
| `31d68501a` | `48585fac6` | records(13.6a) |
| `dae70e370` | `75164f53d` | records(13.6a) |
| `9f73aa274` | `8f999a0e2` | feat(13.6a) |
| `2055e8982` | `b7335f7c4` | feat(13.6a) |
| `f0c1580cb` | `fb572f5a7` | feat(13.6a) |
| `ed6340eff` | `50c95b09e` | feat(13.6a) |
| `5c4408f47` | `7ae2bf4da` | fix(13.6a) |
| `7fa9458c3` | `e201e1a70` | fix(13.6a) |
| `f95282462` | `df59fc39b` | records(13.6a) |
| `c36be622e` | `6dda4a295` | records(13.6a) |
| `6357d52c5` | `aab56276d` | decision(-725) |
| `d95f7a370` | `bb6b2ae54` | note(13.6a) |
| `7ae099e72` | `39fc6f6c2` | note(13.6a) |
| `bce77d9dd` | `33e306796` | fix(13.6a) |
| `00b2c63d4` | `90f31da99` | records(13.6a) |

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-26 | Created by `bmad-create-story 13.6a` on its own worktree at `7afcfc473`. Found: an officer sees a member's full number only to arrange an identity check, so "an officer looks" has no means today (PQ2). Five Panel questions and eight build decisions, all OPEN. ⛔ Panel note written, ⛔ decision, ⛔ code. Not validated by a second pass. |
| v1.1 | 2026-12-29 | Rebased onto `d13a64aab` (Story 13.9 landed) and validated by `bmad-create-story validate 13.6a`, by reading only; 7 must-fix and 5 smaller, all applied (BigDev: *"all"*). Pin and floors re-taken; PQ1 / PQ2 facts corrected for `-709` / `-710`; a disowned person is refused; "Ask the helpline to start a claim"; the limit of 25 counts only lines whose name shows; check-then-apply; the officers' list in two statements and `mayAsk` in code; `clock_timestamp()`; words after a refusal; the nav count; the worker's code; what PQ1 B would need. PQ1–PQ5 and QE1–QE8 still OPEN. ⛔ Panel note, ⛔ decision, ⛔ code. |
| v1.2 | 2026-12-29 | Task 0: QE1–QE8 answered, all A, 25 kept (`2026-12-29-721`). The Panel note is written, ⛔ sent; the questions' text moved there; PQ5 is now a confirm of `-578` Q1 A. Roster Row 83, `13.6a-D1`–`D5`, epics and PRD lines. ⛔ Code. |
| v1.3 | 2026-12-29 | The Panel note is SENT (BigDev: *"note sent"*), ⛔ ruled. Task 0 is done; the build can start on the defaults. |
| v1.4 | 2026-12-29 | The Hindi of the worker's screens is approved by BigDev: "है" added to `reach_ask`, `reach_asked` and `reach_take_back`, new words for `reach_limit`, the rest as drafted. |
| v1.5 | 2026-12-29 | The Panel RULED (`2026-12-29-722`: Q1 B, Q2 A, Q3 A, Q4 A, Q5 A). District Admins of the worker's district also look: AC6, AC8, AC11 and Tasks 2.4, 3.3, 5, 6 amended, Task 3.5 folded in, 7.1b added. The number is built here. FR-53's credit arm is ruled out. OPEN: Task 0.6 (where PQ4 A is built). |
| v1.6 | 2026-12-29 | PQ4 A is built in this story (BigDev, *"A"*): AC12 and Task 6a added, the jobs login's read grant, AC10's "no jobs login" corrected. Task 0 has nothing open. |
| v2.0 | 2026-12-29 | BUILT by `bmad-dev-story`: Tasks 1 to 7 done, in-progress -> review. 27 mutants red; browser pass (two engines) and emulator pass (Hindi, 1.0 and 2.0) done, one focus bug found and fixed; the full run green. Task 8 waits for landing. ⛔ Pushed. |
| v2.1 | 2026-12-29 | The English of the officers' page approved by BigDev (*"All fine"*), no line changed. ⛔ Code. |
| v2.2 | 2026-12-30 | Code review done (`bmad-code-review`): 2 decisions (`2026-12-29-725`; a second Panel note written, ⛔ sent) and 10 fixes, `bce77d9dd`; an adversarial pass over the fixes found the fence and the shared hook wrong, both fixed before commit. Row stays review until it lands. |
| v2.3 | 2026-12-30 | Rebased over rows 7-21 and 6.39d (`731c4e896`): migration `0271`, catalog 85; admin and emulator passes re-run. |
| v3.0 | 2026-12-30 | DONE: PR #442 landed on main by fast-forward (`a609caeb2`). Task 8 records. ⛔ Sent yet: the Panel note on a person who has left (Row 83 (a)). |
