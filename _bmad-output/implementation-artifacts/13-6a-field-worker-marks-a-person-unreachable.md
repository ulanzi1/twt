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
  decision: 717 main · 719 6.39d                                   ⇒ next ≥ -720
  migration: 0266 main (0264 is 7.21's) · 0267 6.39d               ⇒ next ≥ 0268; the journal `when` must be later than every one already on main
  PERMISSION_CATALOG_VERSION: 82 main · 83 6.39d                   ⇒ one bump over whatever main holds
  roster row: 82 is the highest                                    ⇒ next ≥ 83
-->

# Story 13.6a: A Field Worker Marks a Person as No Longer Reachable, and an Officer Looks

Status: ready-for-dev

## Story

As a field worker,
I want to tell the Trust that a person I brought in can no longer be reached,
so that an officer looks into it.

## In plain words

A field worker's app lists the people who used their code. Next to a person who has joined, the worker can press *"Cannot reach this person"*.
That puts one line on a list in the admin console. An officer looks, and records one of three closed answers. **Nothing else happens**: not to the
person's membership, not to the worker, not to anyone's credit.

**⛔ Not this story:** FR-53's *"disable attribution from this worker"*. It acts on credit. Whether it is ever built is the Panel's (`-554` item 9),
and this story carries that question to them (PQ5).

## ⚠ The gap found while writing this story

**An officer cannot reach the person today.** The Pariwar Admin may see the names of the people a worker brought in, but ⛔ a phone number
(`-522` F3 A: *"No phone number, ID number, document, nominee or health answer"*). Staff are shown a full number for three stated purposes only:
the identity check, while it is awaited (`-502` Q3 B: *"for this purpose"*; `-503` item 1); a neighbour who agreed to be called (`-328`); and a person
who pressed *"This wasn't me"* on a registration a worker started, whose name and number the worker's District Admins (the Pariwar Admins where there
are none) may open until that registration's day 30 (`-709` Q7, `-710`). Member search shows a masked number. None of these covers this story.

So the stub's *"an officer looks into it"* has no means behind it. Showing the number for a new purpose is a disclosure, so it is the Panel's (PQ2).
Without it the feature still works, but the officer can only ask the worker, or someone who knows the person.

## Who decides what (template §0)

| # | Question | Whose | Build default until answered |
|---|---|---|---|
| PQ1 | Which officers see the list and record the answer — and the `-059` B (3) confirm of the new permissions | **Panel** | Pariwar Admin (+ Super Admin): the readers `-522` F3 A already allows to see these names. ⚠ AC6 and Task 3.3 are written for A; for B see Task 3.5 |
| PQ2 | May that officer see the person's full number, one recorded press at a time, only while the question is open | **Panel** | ⛔ number shown |
| PQ3 | What the worker is told after the officer looked | **Panel** | *"The Trust has looked into this."* — ⛔ what was found |
| PQ4 | Is the person told; is it in their data download | **Panel** | ⛔ told, ⛔ in the download |
| PQ5 | Does an unreachable person ever stop counting for the worker (FR-53's second half) | **Panel** | ⛔ never; ⛔ built |
| QE1–QE8 | How it is built | **BigDev** | the recommended option |

Every PQ default is the narrow side: it shows nobody anything new. The build can start on the defaults. **Go-live waits on the answers** (AC10).

### The Panel questions, ready for the note (Task 0.4 — copy the template's order)

1. **PQ1 — who looks?** *One fact:* on 27 November you allowed only the Pariwar Admins and the Super Admin to see the names of the people a worker
   brought in. On 29 December you also let the worker's District Admins see the name and number of a person who says *"This wasn't me"*.
   **A (suggested)** the Pariwar Admin and the Super Admin. Cost: a Pariwar Admin does every one of these, including far districts.
   **B** also the District Admins of the worker's current district. Cost: District Admins see the names of members who refused nothing, which you have
   not allowed them.
2. **PQ2 — how does the officer reach the person?** *One fact:* today staff see a person's full number only to arrange an identity check, to call a
   neighbour who agreed to it, or when a person says *"This wasn't me"*. An officer told "this person cannot be reached" has no way to call them.
   **A (suggested)** show the full number, one press at a time, each showing recorded, only while the worker's question is open — as you allowed for
   the identity check. Cost: a new purpose for seeing a member's number; the member is not asked first.
   **B** ⛔ number: the officer asks the worker or people who know the person. Cost: most of these will end as "could not reach".
   **C** the Trust sends the person a text asking them to call the helpline. Cost: a new approved SMS text, and a person who changed number gets nothing.
3. **PQ3 — what does the worker see afterwards?** *One fact:* whether the Trust reached someone is a fact about that person, told to a paid recruiter.
   **A (suggested)** *"The Trust has looked into this."* Cost: the worker does not learn whether to try again.
   **B** also whether the person was reached. Cost: the Trust tells a recruiter something about a member.
   **C** nothing; the line goes back to how it was. Cost: the worker thinks nobody looked, and asks again.
4. **PQ4 — is the person told?** *One fact:* the record says a named worker could not reach them on a date; it changes nothing they have.
   **A (suggested)** no message, but it is in their data download: the date, and whether the Trust reached them (⛔ the worker's name).
   Cost: a small later build; they learn of it only if they ask for their data. **B** neither. Cost: the Trust holds a note about a person that their
   download does not show. **C** a message in the app. Cost: it may worry someone over nothing.
5. **PQ5 — should an unreachable person ever stop counting for the worker?** *One fact:* a person counts once the Trust has confirmed their identity and
   they paid the joining fee within 30 days (`-578` Q1 A). Whether they answer the phone later changes neither.
   **A (suggested)** never. Cost: a worker goes on being credited for someone nobody can find; catching a made-up person rests on the identity check alone. **B** the Pariwar Admin may stop it.
   Cost: a worker who is honest about losing touch loses money, so workers will stop telling you.

⚠ Before sending: BigDev reads the Hindi lines below. After the answers: re-read every AC marked **(PQn)**, and every "as built" sentence here.

## Build decisions for BigDev (Task 0.2 — ⛔ code before the answers are committed)

| # | Question | A (recommended) | Other options |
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
you used says they cannot reach you, an officer of the Trust may look into it. Your membership, your cover and what you contribute do not change."* In the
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
6. **AC6 — the officer's list.** `GET …/p/:pariwarId/field-workers/reach-checks?status=open|checked&cursor=&limit=` (≤ 25; `field_worker.read_reach_checks` at the PARIWAR
   dimension) shows per line: the person's name and current district, the day they joined, the worker's name and state, the day asked; and for `checked`, the answer, who
   and when. ⛔ phone, member id, code, health, nominee, document. Newest first only. One line `field_worker.reach_checks_read` naming the page's check ids, BEFORE any
   decrypt; a decrypt failure fails the whole page (503 / 500, the 13.4 rule). `withdrawn` checks are never listed. A District Admin gets 403 **(PQ1)**.
7. **AC7 — who is left off the officer's list.** A person who is erased, removed by the Trust, or whose death is reported and stands is ⛔ in the list, ⛔ in the count and ⛔ closable —
   ONE predicate for all three. An officer must not ring a bereaved family to ask why a phone is not answered. The worker's screen does ⛔ change on a reported death
   (`-580` T3: it must not reveal one).
8. **AC8 — the officer answers.** `POST …/reach-checks/:checkId/close` `{ outcome }` with `reached` (*"We reached the person"*), `not_reached` (*"We could not reach the person"*) or
   `closed_other` (*"Closed for another reason"*); none pre-selected; once only. A second answer, or one racing the worker's take-back ⇒ 409
   `field_worker.reach_check_already_closed`; unknown or unlisted ⇒ 404 `field_worker.reach_check_not_found`. One line `field_worker.reach_check_closed`. The officer's
   current display name is stored (missing ⇒ 409 `admin.display_name_missing`). The page says: *"If you learn the person has died, do not record it here. Ask the helpline
   to start a claim."* (⛔ "Start a claim": only the helpline role holds `claim.file`.)
9. **AC9 — it never acts (I1, I2), made mechanical.** (a) After ask, take-back and each of the three answers, `members`, `member_attribution`, `field_workers` and every
   `events_log` stream are byte-identical (live test). (b) A source fence pins the EXACT files under `apps/*/src` and `packages/*/src` that name the store, and fails any under
   `payment/`, `attribution-code/`, `pool/`, `validity-cache/`, `member/`, commission or signup code — so Story 13.5 cannot read it.
10. **AC10 — governance.** The author-commit is committed ALONE before code; the Panel note ALONE; a roster row `field-worker-reach-checks-live`: **(a)** PQ1–PQ5 answered and every
    build they need has a row; **(b)** the keys confirmed; **(c)** Row 64's legs for `13-3b` met (the same switch shows the list). No jobs login, no Row 26 line: this story has ⛔ sweep.
11. **AC11 (PQ2 — only if the Panel answers A) — the number, one press at a time.** `POST …/reach-checks/:checkId/mobile` with its own key `member.reveal_mobile_for_reach_check` returns the
    full number only while the check is `open` AND listed (AC7, re-judged under `lockAndReadDeathReport`). The audit line is PERSISTED before the number is returned
    (cannot be written ⇒ 503, ⛔ number), names actor, member and time, ⛔ the number. Copy the identity check's reveal (F8), ⛔ its key.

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

- [ ] **Task 0 — governance first (AC10)**
  - [ ] 0.1 `git fetch origin`; re-read the FLOORS over every branch and worktree; re-check F1–F15; grep the decision log for anything newer that names this row, FR-53 or `-522` F3.
        Story 13.9 has LANDED (F13). 6.39d (unlanded) holds a migration and a catalog version: check whether it has landed.
  - [ ] 0.2 Ask BigDev QE1–QE8. If any answer is not A, re-read the whole story for sentences describing A.
  - [ ] 0.3 Author-commit, ALONE. It names the FR-53 variance (the "disable attribution" arm ⛔ built).
  - [ ] 0.4 The Panel note from `trustee-panel-routing-note-TEMPLATE.md` (PQ1–PQ5), ALONE. BigDev sends it. ⛔ record it as sent before they say so.
  - [ ] 0.5 Records: the roster row; a dated line on Row 64 and Row 48 (i); epics 13.6a and PRD FR-53 annotations (⛔ rewrite); a `deferred-work.md` item per thing left (below).
- [ ] **Task 1 — the store (AC1, AC3, AC8; I6)**
  - [ ] 1.1 Migration (hand-written, ⛔ `db:generate`): `UNIQUE (pariwar_id, attribution_id)` on `member_attribution`, then `field_worker_reach_checks` — `check_id` uuid PK, `pariwar_id`,
        `field_worker_id`, `attribution_id`, `status` text (`open|withdrawn|checked`), `asked_at` default `now()`, `withdrawn_at`, `checked_at`, `checked_by`, `checked_by_display`, `outcome` text.
        Two COMPOSITE FKs led by `pariwar_id` (a single-column FK check bypasses RLS), `ON DELETE NO ACTION`. CHECKs: the tuples; the column shape per status. Partial UNIQUE
        `(pariwar_id, attribution_id) WHERE status = 'open'`. Index `(pariwar_id, status, asked_at DESC, check_id DESC)` and `(pariwar_id, attribution_id, asked_at DESC)`.
        Guard trigger from **0247's** body (⛔ 0246's), clock rule included; no-delete and no-truncate triggers. GRANT SELECT, INSERT, UPDATE to `twt_app`; ENABLE + FORCE RLS; three policies.
        ⭐ Every stamp (`asked_at`, `withdrawn_at`, `checked_at`) is `clock_timestamp()`, and the clock rule compares with `clock_timestamp()`, ⛔ 0247's `now()` (F15).
  - [ ] 1.2 `schema/field_worker_reach_checks.ts`, `policies/field-worker-reach-checks-rls.ts`, both barrels; the policy-regression spec beside the 13.6 one.
- [ ] **Task 2 — the domain (AC2, AC4, AC6–AC8; I3)**
  - [ ] 2.1 `field-worker/reach-check.ts`: `askReachCheck`, `withdrawReachCheck`, `listReachChecks`, `countOpenReachChecks`, `getReachCheckStatus`, `closeReachCheck`. Ask and withdraw take
        `lockFieldWorkerRow` FIRST (`FOR UPDATE`, so the cap holds under two phones), then judge `mayUseWorkerApp`. ⭐ Split each of the
        two into a CHECK (every AC2 refusal, ⛔ write) and an APPLY, as `checkVisitAct` / `planVisit` are: only the APPLY runs inside `withCompensatingAudit`, else every refusal
        writes an intent line and a `_rolled_back` one. Close follows `signal-handlers.ts` `review` (pre-read, then the audited write; a lost race may leave the `_rolled_back` line). Close touches the check row only (⛔ the worker's lock ⇒ no deadlock).
  - [ ] 2.2 AC7's ONE predicate, by CALLING `notRemovedSql` and `noStandingDeathReportSql` (both Drizzle `sql` fragments) plus "not `anonymized`". ⭐ TWO statements (F14): (A) the page, in
        Drizzle through `bindScopedDb(client)`; (B) the joining days of THOSE ≤ 25 lines, raw, through `stepsFromSql`. The count and the closable check use (A)'s predicate alone.
        ⛔ a second copy of either rule: `moderation-removed-fence.test.ts` and `erasure-and-death-report-fence.test.ts` look for one.
  - [ ] 2.3 `member-attribution/read.ts`: statement (2) gains the person's LATEST check by `asked_at` (a NEW builder) and one boolean, "the name may be shown". ⭐ `removed` is known only after the
        identity step (3), in code, so `reach` is composed in the LINE MAPPING, ⛔ in SQL: `mayBeMarked` = joined ∧ name may be shown ∧ ¬erased ∧ ¬removed; `mayAsk` = `mayBeMarked` ∧ no open
        check. Force I3 there, ⛔ in the API. State: open ⇒ `asked`; checked ⇒ `looked_into` (may be asked again, QE6); withdrawn or none ⇒ `none`.
        Move (2), (3) and the mapping into ONE private function that takes the keyed rows; `pageAttributedForCode` and a new export `readAttributedLineForReach` (one line, by attribution id AND
        the worker's code) both call it. The one-line read starts from `LINES_FROM_SQL`, so `notDisownedSql` and the erasure rule apply by construction (F13).
        A second export counts AC2's limit: the code's lines with an open check whose name may be shown.
  - [ ] 2.4 Three keys appended at the END of the catalog, one bump, `roles.ts` (`field_worker`; `pariwar_admin`).
- [ ] **Task 3 — contracts and API (AC1–AC4, AC6–AC8)**
  - [ ] 3.1 `field-workers/self.ts` (`reach`, the two answers) and a new `field-workers/reach-checks.ts`; `emit-openapi.ts`; regenerate (compare the YAML with anchors resolved).
  - [ ] 3.2 `field-worker-self/reach-checks.ts`: two routes in `visits.ts`'s shape — `tenantWrite`, per-WORKER limit with `hook: 'preHandler'`, a NEW `preHandler` array per route, `peopleListOnOrClosed`
        before `tenantWrite`. In the write transaction read the code through `readAttributionCodeForRequest` with the GUARD's worker id (⛔ the registry, a reach fence); no code ⇒ 404 `person_not_found`. Idempotency namespace: act, Pariwar, actor, worker, attribution id. Locator `field_worker/<worker>/reach_check/<check>`; hash of ids and the act only.
  - [ ] 3.3 `field-worker/reach-check-handlers.ts`: list, count (⛔ audited), close. The member's name decrypts the KYC way,
        the worker's through `decryptFieldWorkerField` — copy `brought-in-handlers.ts` `members`, which already does both.
  - [ ] 3.4 `errors.ts` rows; `people.ts` maps `reach` by hand.
  - [ ] 3.5 ONLY if PQ1 is B: `?district=` on the list and count through the patterns queue's gate (`listGateDimension` / `listGateValue`; none named ⇒ Pariwar level, so a District Admin is 403), filtered by
        the WORKER's current district; close (and Task 6) gated on that district and re-checked under `lockFieldWorkerForCodeRead`; both keys also on `district_admin`; a district picker; the link shown to all.
- [ ] **Task 4 — the worker's phone (AC5; I3)**: `packages/api-client`, `field-worker-api.ts`, `people.tsx`, `field-worker-people-snapshot.ts` (`lineOf`, and the reader nulls `reach` with the name), both locales.
- [ ] **Task 5 — the officer's page (AC6–AC8)**: `ReachChecksPage.tsx`, its route, `client.ts` / `hooks.ts` (`gcTime: 0`, ⛔ focus refetch), `FieldWorkerNav` (ask for this count ONLY after the patterns count has succeeded — the same
      Pariwar-level readers under PQ1 A — and show the link then, plain if this count fails; a refused count writes an `authz.denied` line on every page a District Admin opens), `i18n-en.ts`.
- [ ] **Task 6 — the number (AC11). ⛔ Start only on a recorded Panel answer A.** Any other answer: strike this task with the decision id.
- [ ] **Task 7 — tests and passes**
  - [ ] 7.1 Live: every AC2 refusal writes nothing; two concurrent asks for one person ⇒ one row; the 26th ask; close racing take-back; another worker's and another Pariwar's line (as `twt_app`, ⛔ superuser: RLS
        proves nothing there); name window at 4 months ± 1 day; AC7 with each of the three facts, each PAIRED with a listed control; AC9 (a).
  - [ ] 7.1a Live: a person who disowned the worker and later joined alone ⇒ 404, with a control who did not; every AC2 refusal after the guard writes no line of this act, `_rolled_back` included (the guard's own 401 / 403 lines are its own); 25 open checks of which one is on an
        erased person ⇒ the next ask is accepted, and with all 25 names showing ⇒ 422; a take-back whose transaction began BEFORE the ask's and waited on the lock ⇒ 200, ⛔ 500.
  - [ ] 7.2 I3, three legs: an open check on a line whose window has closed (server); the offline copy read the next IST day; an erased person.
  - [ ] 7.3 The AC9 (b) fence, with a planted reader it must catch. Say "proven RED" only for legs actually mutated.
  - [ ] 7.4 Phone: the button is reachable by a screen reader while the row stays ONE unit; timeout ⇒ same key; a second press while the first is in flight sends nothing;
        after a 409 the words are still on screen once the list has reloaded and the button is gone.
  - [ ] 7.5 Run the emulator pass (Hindi, font 2.0) and the admin browser pass yourself. TalkBack is non-blocking (`-568`).
  - [ ] 7.6 Package typecheck after writing tests; then turbo lint + test before the PR, `env -u DATABASE_URL`, one heavy run at a time after checking load; the root gates incl. `microcopy:test`.
- [ ] **Task 8 — landing only.** Row → done, roster legs dated, epics LANDED line, `docs/field-worker-anti-fraud.md`'s FR-53 line. ⛔ before the evidence exists.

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
  `data-export/assemble.ts` saying so and naming PQ4. ⛔ Add a download section before the answer; its contract is strict, so the key and the contract go in one change.
- **F12 — test teardown.** Specs run teardown with `session_replication_role = 'replica'`, so cascades do not fire: any spec that creates a check must delete it by Pariwar, before `member_attribution`.

- **F13 — a person who disowned the worker (Story 13.9, `-709` Q12 A).** *"This wasn't me"* after Continue writes `member_attribution_disowned`; the worker's list and counts and the officers' "Members brought in"
  leave the line out (`notDisownedSql`). It can happen only BEFORE Submit (`lockPersonsDraft`), and a check needs a joined person, so a disowned line never HAS a check: the officers' list needs no
  filter. But the person may join alone later, so the ask route must refuse them. `notDisownedSql` is ⛔ part of `lineFilterSql`: a read built on that alone misses it.
- **F14 — two kinds of SQL.** `notRemovedSql` / `noStandingDeathReportSql` number their own parameters (Drizzle); `stepsFromSql`, `hasJoinedSql` and the rest are text with fixed `$n`. In one statement the numbers collide.
- **F15 — the clock.** `now()` is when a transaction BEGAN. A take-back that began first and waited on the worker's lock would be stamped before the ask it takes back, and the guard trigger would refuse it (500).

### Words (BigDev reads the Hindi before the note goes out)

| Key | English | Hindi (draft) |
|---|---|---|
| `people.reach_ask` | Cannot reach this person | इस व्यक्ति से संपर्क नहीं हो रहा |
| `people.reach_confirm` | Tell the Trust you cannot reach {name}? An officer will look into it. Nothing changes for {name}. | क्या ट्रस्ट को बताएँ कि {name} से संपर्क नहीं हो रहा? एक अधिकारी इसे देखेंगे। {name} के लिए कुछ नहीं बदलेगा। |
| `people.reach_yes` / `_no` | Yes, tell the Trust / No, go back | हाँ, ट्रस्ट को बताएँ / नहीं, वापस जाएँ |
| `people.reach_asked` | You told the Trust on {date} that you cannot reach them | आपने {date} को ट्रस्ट को बताया कि इनसे संपर्क नहीं हो रहा |
| `people.reach_take_back` | I have reached them now | अब इनसे संपर्क हो गया |
| `people.reach_looked` | The Trust has looked into this. | ट्रस्ट ने इसे देख लिया है। |
| `people.reach_unknown` | We could not tell if this was saved. Check your network and press Try again. | (reuse `visit.unknown`'s Hindi) |
| `people.reach_changed` | This was not done, because something has changed. Please look at the list again. | यह नहीं हुआ, क्योंकि इस बीच कुछ बदल गया है। कृपया सूची फिर से देखें। |
| `people.reach_limit` | You have told the Trust about 25 people who are still being looked into. Please wait. | आपने 25 लोगों के बारे में बताया है जिन्हें अभी देखा जा रहा है। कृपया प्रतीक्षा करें। |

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
- FR-53's credit arm (PQ5). · A push or email to officers for a new check: the count on the link is the only prompt.
- A person whose name has left the list cannot be marked. Trigger: workers asking to.

### References

`epics.md` Story 13.6a · PRD FR-53 and its 2026-12-24 annotation · Decisions `-554` items 7, 9 · `-555` Q1, Q3 · `-556` · `-564` Q1 B · `-577` Q2 A, Q3 A · `-578` Q1 A · `-579` · `-580` · `-581` · `-522` F3 A · `-502` Q3 B · `-503` item 1 ·
`-628` items 5, 9 · `-630` · `-328` · `-709` Q7, Q12 · `-710` · `-059` B (3) · `-109` cl. 3 · roster Rows 48 (i), 64, 76 · `docs/field-worker-anti-fraud.md`

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-26 | Created by `bmad-create-story 13.6a` on its own worktree at `7afcfc473`. Found: an officer sees a member's full number only to arrange an identity check, so "an officer looks" has no means today (PQ2). Five Panel questions and eight build decisions, all OPEN. ⛔ Panel note written, ⛔ decision, ⛔ code. Not validated by a second pass. |
| v1.1 | 2026-12-29 | Rebased onto `d13a64aab` (Story 13.9 landed) and validated by `bmad-create-story validate 13.6a`, by reading only; 7 must-fix and 5 smaller, all applied (BigDev: *"all"*). Pin and floors re-taken; PQ1 / PQ2 facts corrected for `-709` / `-710`; a disowned person is refused; "Ask the helpline to start a claim"; the limit of 25 counts only lines whose name shows; check-then-apply; the officers' list in two statements and `mayAsk` in code; `clock_timestamp()`; words after a refusal; the nav count; the worker's code; what PQ1 B would need. PQ1–PQ5 and QE1–QE8 still OPEN. ⛔ Panel note, ⛔ decision, ⛔ code. |
