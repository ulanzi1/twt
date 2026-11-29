---
baseline_commit: f6011d6b
---

<!--
  v1.0 — created 2026-11-29 by `bmad-create-story 6.27f on worktree` (worktree
  `.claude/worktrees/6-27f-ground-inspection-url-claim-binding-and-uuid-case`, branch
  `story/6-27f-ground-inspection-url-claim-binding-and-uuid-case`, cut from origin/main `f6011d6b`). No 6.27f existed; BigDev chose
  "New 6.27f from D1/D3". Row placed by author-commit `2026-11-29-533` (committed ALONE `504b0755`; records `a97acbd4`).

  Glyph register (as in 6.27e): ⛔ only on a negation word · ⭐ key fact · ⚠ hazard. Inside a QUOTATION from `.decision-log.md` or
  `deferred-work.md`, a bare `⛔` stands for the word "not" (the log's own register). Quotations keep their bytes.
  ⛔ No `file:NNN` pointer into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — cite decisions by id and rows by key.
  Source-code line numbers below are AT THE BASELINE `f6011d6b`; re-read before editing (Task 0.0).
  Letter prefix: UB1–UB5 = this story's build decisions (grepped unused across `_bmad-output/` and `.decision-log.md` on 2026-11-29).
  Cross-story letters are qualified by their owner (6.27e-D1 … D6, 6.27e R1, 6.32 R4 / S2).
-->

# Story 6.27f: A Ground-Visit Request Is Answered Only for the Claim Its Address Names — and an Upper-Case Id Is Read as Its Lower-Case Self `[PRIMITIVE]`

Status: ready-for-dev

> **WHAT THIS STORY IS.** It builds two deferred code-review items from Story 6.27e, placed in this row by author-commit
> `2026-11-29-533`:
> - **6.27e-D3** — five of the eleven routes that name a ground visit do ⛔ check that the claim in the URL is the visit's own claim,
>   so claim B's address can act on claim A's visit. D3 named four (reschedule, findings, photo upload, refusal); the create-story
>   trace at `f6011d6b` found a fifth — the **certificate read** (`GET …/certificate`), which mints a signed URL for the claim's death
>   certificate.
> - **6.27e-D1** — an upper-case visit id is accepted by the route schema and by the id brand, then fails a raw string comparison in
>   `loadAssignment` and answers **500**. D1 verified it through the briefing PUT; it is the same on **all eleven** routes, because
>   all eleven call `loadAssignment`.
>
> ⭐ **Not urgent, not a go-live fence** (`-533` item 5). The admin client always names the visit's own claim (it lists a claim's
> visits and acts on them under that claim's URL), and it only ever sends the lower-case visit ids the server returned. The system is
> ⛔ in production. ⚠ But the operator TYPES the claim id into the console (`GroundInspectionPage.tsx:109`), so an upper-case
> CLAIM id is reachable from the real client today (it works, through the brands — but it lands raw in the schedule audit line, AC4 (c)).

> **What already ships (reuse it; rebuild none of it):**
> - the visit loader preHandler `resolveGroundInspectionAssignment` (`claims.ground-inspection.routes.ts:185–198`) — loads by
>   (Pariwar, visit id) and stashes the row on `request.groundInspection` (typed at `apps/api/src/types.ts:67`) for the conduct gate's
>   synchronous resolvers and for the handler;
> - the claim binding `requirePathClaim` (`claims.ground-inspection.handlers.ts:346–351`) — already lower-cases the URL claim and answers
>   the SAME 404 `ground_inspection.not_found` as a missing visit (6.32 R4; 6.32 second review S2; 6.27e R1);
> - the id brands (`ids.claimId`, `ids.groundInspectionId` — `uuidBrand`, `packages/domain/src/ids/index.ts`), which validate and
>   LOWER-CASE ([[project_branded_ids_lowercase]]);
> - the route table collector (`apps/api/src/route-registry.ts` — `getCollectedRoutes(app)`) and the guard-tag pattern
>   (`ADMIN_SESSION_GUARD`, `apps/api/src/modules/auth/shared/session-guard.ts:23` / `:40`, read by `login-wall.spec.ts:320–330`).
>
> ⭐ **What is new, and nothing more:** the binding moves INTO the loader preHandler (so it covers every route that loads a visit),
> the loader gets a tag a test can find, and every id the handlers write out is the row's canonical id. **⛔ migration, ⛔ new
> permission key, ⛔ new error code, ⛔ contract / OpenAPI change, ⛔ admin-app change, ⛔ domain-package change.**

## Story

As a District, Block or Super Admin working a claim's ground visits,
I want every request that names a visit to be answered only when the claim in its address is that visit's own, and an id written in
capitals to work like the same id in small letters,
so that no screen or script can act on one claim's visit through another claim's address, and a valid request never crashes.

## Where it comes from (quoted)

- **6.27e-D3** (`deferred-work.md`, round 2): *"The URL-claim binding exists on the new briefing PUT only. MEDIUM, pre-existing.
  `requirePathClaim` in `apps/api/src/modules/claims/claims.ground-inspection.handlers.ts` is on `main` for five handlers; `reschedule`,
  `recordFindings`, `uploadPhoto` and `refuse` do not call it, so claim B's URL can still address claim A's visit through them (the class
  R1 closed for the new route)."* — ⚠ Its count is off at `f6011d6b`: SIX handlers bind (the five plus 6.27e's `updateBriefing`), and
  FIVE do ⛔ (its four plus `certificate`).
- **6.27e-D1** (`deferred-work.md`): *"Uppercase ground-inspection UUIDs return a loader 500. MEDIUM, pre-existing. The shared
  `loadAssignment` … compares the URL UUID literally with PostgreSQL's lowercase id. Both the schema and lookup accept uppercase, then
  the comparison throws. Verified through the new briefing PUT (500 instead of 200); the same comparison is unchanged on `main`.
  Normalize the shared comparison and test case variants across its callers."*
- **`2026-11-29-533`** items 2–4 (the scope: all eleven routes; both path ids canonical; D2 / D4 / D5 / D6 ⛔ in scope).
- Load-bearing-invariant family **12 (a)** (`_bmad/custom/load-bearing-invariant-checklist.md`): *"every client-supplied resource id is
  validated to belong to the loaded scope/case, never trusted from the request"* — ruled a checklist, ⛔ a CI gate (BigDev 2026-08-18).
  The route-table test in AC3 is a test of THIS route family, ⛔ a repo-wide gate.

## 📜 Policy meaning (AI-10-1)

This story introduces or changes ⛔ predicate that gates a member's access to a benefit. The binding and the id form decide only which
STAFF request is answered: a request naming the wrong claim is refused exactly as a request naming a missing visit already is, and a
request that crashed is answered. Not checked against the Niyamavali — there is nothing in it for a URL to answer to.

**§0 (Panel):** ⛔ Panel question. Nothing any member, family or staff member is shown, told, owed or allowed changes (`-533` §0).

## ⚖️ Build decisions UB1–UB5 (the author's; recommended — BigDev may change any before Task 1, Task 0.2)

- **UB1 — Where the binding lives: in the loader preHandler, for every route at once (A, recommended).** `resolveGroundInspectionAssignment`
  checks the loaded row's claim against the URL's claim right after the load and answers the SAME 404 on a mismatch, before the row is
  stashed. The six handler calls of `requirePathClaim` (`:822`, `:1000`, `:1105`, `:1181`, `:1254`, `:1327`) and the function itself are
  removed. *(B — add the call to the five unbound handlers: smaller diff, but the twelfth route forgets it the same way the first five did.)*
  ⭐ Consequence (intended): a mismatched URL now answers 404 BEFORE the conduct gate (`conductFromRow`) and the inspector guard on all
  eleven routes. Today, on the six bound routes, it answers after the conduct gate (a caller without the grant got 403 and an
  `authz.denied` line for a visit that is ⛔ under that claim). The preHandler already answers 404 before the gate for a missing visit,
  so a mismatch now looks exactly like one — strictly less disclosure.
- **UB2 — Completeness is proved over the live route table (A, recommended).** The loader is tagged with a non-enumerable symbol
  `GROUND_INSPECTION_VISIT_LOADER`, exported from `claims.ground-inspection.routes.ts` (the `ADMIN_SESSION_GUARD` shape). A hermetic test reads
  `getCollectedRoutes(app)` and asserts (i) every route whose URL contains `:ground_inspection_id` carries the tagged handler, and (ii)
  the set of those routes (HEAD skipped) is EXACTLY the eleven of AC1's table — so a removed route, or a new one added without its row
  in the table, is RED. *(B — the integration table alone: a new route that forgets the loader is simply ⛔ in the table.)*
- **UB3 — One id form after the load: the row's (A, recommended).** After the preHandler, a handler takes the visit id from
  `assignment.groundInspectionId` and the claim id from `assignment.claimCaseId` — ⛔ again from `request.params` — for every audit
  context, response body, log line, storage key and brand call. `schedule` (which loads no visit) writes `ids.claimId(claimCaseId)` into
  its audit line. *(B — lower-case the raw param at each use: eleven places to forget one.)* ⛔ Zod `.transform` on the shared param
  schemas — no precedent in `apps/api` (grepped), and it touches the generated OpenAPI surface.
- **UB4 — `loadAssignment` keeps its programming-error throw, compared canonically (A, recommended).** It compares
  `stashed.groundInspectionId` with `ids.groundInspectionId(param)`, so the throw fires only when the preHandler really did ⛔ run (or
  stashed another visit). *(B — delete the check: a route registered without the loader would then read `undefined` fields silently.)*
- **UB5 — The same error code (A).** A mismatch is `404 ground_inspection.not_found` — the code the six bound routes and the missing-visit
  path already answer. ⛔ A new code ([[feedback_story_validate_footguns]] #63).

## Acceptance Criteria

**The eleven routes** (all under `/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id`, at `f6011d6b`):

| # | Method + suffix | Handler | Binds today? | What a mismatch could do today |
|---|---|---|---|---|
| 1 | `POST …/reschedule` | `reschedule` | ⛔ | supersede claim A's visit and create its replacement under claim B's URL |
| 2 | `PATCH …` (no suffix) | `recordFindings` | ⛔ | write claim A's visit findings |
| 3 | `PUT …/briefing` | `updateBriefing` | ✅ (6.27e R1) | — |
| 4 | `POST …/photos` | `uploadPhoto` | ⛔ | store a photo against claim A's visit |
| 5 | `POST …/complete` | `complete` | ✅ (6.32 S2) | — |
| 6 | `GET …/certificate` | `certificate` | ⛔ (D3 missed it) | mint a 300 s signed URL for claim A's death certificate |
| 7 | `GET …/discrepancy` | `discrepancy` | ✅ (6.32 S2) | — |
| 8 | `POST …/discrepancy-notes` | `recordDiscrepancyNote` | ✅ (6.32 S2 patch review) | — |
| 9 | `GET …/questionnaire` | `questionnaire` | ✅ (6.32 R4) | — |
| 10 | `PUT …/questionnaire/answers/:questionKey` | `saveQuestionnaireAnswer` | ✅ (6.32 R4) | — |
| 11 | `POST …/refusal` | `refuse` | ⛔ | record a refusal on claim A's visit |

1. **AC1 — Every route binds the claim in its URL.** For each of the eleven, a request by a caller who may act on the visit (the
   assigned inspector, or the scheduler for #1 / #3), naming claim B in the URL and claim A's visit id, answers
   `404 ground_inspection.not_found`, and leaves no trace:
   - (a) **#1** — ⛔ superseded row, ⛔ new row (the claim's visits read back unchanged); ⛔ `admin_ground_inspection.rescheduled` line.
   - (b) **#2** — the visit's note and structured findings unchanged; ⛔ `…findings_recorded` line.
   - (c) **#4** — `td.claimDocumentStorage.store.size` unchanged (⛔ bytes stored — the binding answers before the file is read); ⛔ photo
     row; ⛔ `…photo_uploaded` line.
   - (d) **#6** — ⛔ `…certificate_viewed` line (⛔ signed URL minted).
   - (e) **#11** — the visit still `scheduled`; ⛔ `…refused` line.
   - (f) **#3, #5, #7–#10** — their existing legs stay green unchanged: `ground-inspection.spec.ts` "6.27e review R1 / R4",
     `ground-inspection-questionnaire.spec.ts` "review R4" and "second review S2".
   - (g) the positive control: the same request under claim A's own URL succeeds (one per new leg).
   - (h) a claim id that exists nowhere answers the same 404 (one leg is enough — on #6, the read).
2. **AC2 — The mismatch answers before the conduct gate and the inspector guard.** A caller holding a grant in the Pariwar but ⛔ the
   conduct key at the visit's district (e.g. `district_admin` at `Vaishali` for a `Patna` visit) gets **404** for claim B's URL and ⛔
   `authz.denied` line (`td.auditSink.ofType('authz.denied')` count unchanged); the same caller under claim A's URL gets **403** with one
   `authz.denied` line (the control). Pinned on one previously-bound route (#5) and one newly-bound route (#4).
3. **AC3 — Completeness over the live route table (hermetic, ⛔ DB).** A test builds the app (`createTestApp()`, as `login-wall.spec.ts`
   does) and, over `getCollectedRoutes(app)` with HEAD skipped:
   - (a) every route whose `url` contains `:ground_inspection_id` carries a preHandler tagged `GROUND_INSPECTION_VISIT_LOADER`;
   - (b) the set of `${method} ${url}` for those routes EQUALS the eleven of the table above (set equality, ⛔ subset);
   - (c) the tagged loader runs AFTER `requireAdminSession` and the scope hook and BEFORE the conduct gate in each chain (its index in
     `preHandlers` is 2 of 4 — the order the gate needs: the scope transaction to load with, the row for the gate to read).
4. **AC4 — An upper-case id is read as its lower-case self.**
   - (a) For each of the eleven, the request with the visit id AND the claim id in upper case answers exactly what the same request in
     lower case answers on a twin visit (same status, same error code) — ⛔ a 500. (Writes cannot be repeated on one visit: build two
     identical visits, upper case on one, lower case on the other.)
   - (b) Where the request succeeds — #1, #2, #3, #4, #5, #6, #9, #10, #11 (the spec worlds already build each success) — every id it writes
     out is lower case: the response body's `groundInspectionId`, every audit line's `ground_inspection_id` / `claim_case_id` /
     `supersedes_ground_inspection_id`, and the photo row's `storage_object_key` (both its `claim/…` and `inspection/…` segments).
   - (c) `schedule` (`POST …/ground-inspection`, ⛔ in the table) with an upper-case claim id: 201, and its audit line's `claim_case_id` is
     lower case.
   - (d) Mixed case (one leg is enough): a visit id with only SOME letters upper case behaves as (a).
5. **AC5 — The loader check stays a programming-error guard.** `loadAssignment` compares canonically (UB4); with the preHandler in place
   (AC3) it never throws on a request. ⛔ Remove the throw.
6. **AC6 — Nothing else moves.**
   - (a) Every other refusal on the eleven routes answers its existing status and code, in its existing order after the binding
     (district / block immutability, the inspector guard, `not_active`, `not_allowed`, the briefing codes, the questionnaire codes).
   - (b) ⛔ migration, ⛔ permission key, ⛔ error code, ⛔ change under `packages/`, `apps/admin/`, `packages/contracts/`, and the committed
     `openapi/v1.yaml` unchanged (⛔ schema edit).
   - (c) The handler method names stay (`async questionnaire(`, `async saveQuestionnaireAnswer(` are sliced by
     `packages/domain/tests/claim/ground-inspection-questionnaire-fence.test.ts:59–69`), and the handlers / routes file pair stays as
     `apps/api/tests/unit/family-account-reach-fence.test.ts:30` / `:44` maps it.
   - (d) Every existing ground-inspection spec is green: `ground-inspection.spec.ts`, `ground-inspection-questionnaire.spec.ts`,
     `ground-inspection-discrepancy.spec.ts`, `ground-inspection-required-routes.spec.ts`, `verifier-console-ground-inspection.spec.ts`,
     and the unit fences `ground-inspection-note-marker-fence.test.ts`, `family-account-reach-fence.test.ts`.
7. **AC7 — Gates.** `pnpm turbo run lint typecheck --filter=@twt/api`; the api unit suite (the source fences live there —
   [[project_source_fence_lives_in_api_unit_suite]]); each touched spec run alone with `pnpm --filter @twt/api exec vitest run <path>`
   ("Test Files 1 passed (1)"); and `pnpm ci:local` once at the end, on the story's OWN freshly created container
   ([[project_known_livedb_test_failures]]). Every mutant of the table in Dev Notes RED, recorded in the Debug Log.

## Tasks / Subtasks

- [ ] **Task 0 — Preflight (AC: all)**
  - [ ] 0.0 Re-read every pin below at the branch tip (`claims.ground-inspection.routes.ts`, `claims.ground-inspection.handlers.ts`,
        the three specs); if a line moved, use the new one and say so in the Debug Log.
  - [ ] 0.1 `git fetch origin`; if `origin/main` moved past `f6011d6b`, rebase (governance commits `504b0755` / `a97acbd4` first) and
        re-run 0.0. `git log origin/main..` on every `story/*` branch for these two files — another branch editing them is a merge
        conflict to plan, ⛔ to discover ([[feedback_check_story_branches_before_analysis]]).
  - [ ] 0.2 If BigDev changed any of UB1–UB5 at create-story, amend the ACs and this Task list FIRST
        ([[feedback_spec_edits_must_propagate_to_tasks]]); otherwise proceed.
  - [ ] 0.3 Before the first push: `git rev-parse --abbrev-ref @{u}` — this branch tracks `origin/main`; push only with an explicit
        refspec ([[project_story_branch_upstream_is_main]]).
- [ ] **Task 1 — The loader binds and is tagged (AC: 1, 2, 3; UB1, UB2, UB5)** — `claims.ground-inspection.routes.ts`
  - [ ] 1.1 Export `GROUND_INSPECTION_VISIT_LOADER = Symbol('twt.groundInspectionVisitLoader')` and tag the handler returned by
        `resolveGroundInspectionAssignment()` with it (`Object.defineProperty(…, { value: true, enumerable: false })`).
  - [ ] 1.2 In the preHandler, after `getGroundInspectionById` returns a row: if `found.inspection.claimCaseId !==
        ids.claimId(params.claimCaseId)` throw `NotFoundError('Ground inspection not found', 'ground_inspection.not_found')` — ⛔ stash
        the row first. Every route that uses the loader declares `claimCaseId` in its params schema (`InspectionParam`, `AnswerParam`).
  - [ ] 1.3 Update the file's header comment (the loader now binds the claim) and the loader's JSDoc; cite 6.27e-D3 / `-533`.
- [ ] **Task 2 — The handlers use the row's ids (AC: 4, 5, 6; UB1, UB3, UB4)** — `claims.ground-inspection.handlers.ts`
  - [ ] 2.1 Remove `requirePathClaim` (`:339–351`) and its six calls (`:822`, `:1000`, `:1105`, `:1181`, `:1254`, `:1327`); move the
        reasoning in their comments (6.32 R4, S2, 6.27e R1) to one line at the loader — "the loader binds; see the routes file".
  - [ ] 2.2 `loadAssignment` (`:355–366`): compare `stashed.groundInspectionId` with `ids.groundInspectionId(groundInspectionIdStr)`.
        Keep the throw (UB4).
  - [ ] 2.3 In every handler that loads a visit, take `const gid = assignment.groundInspectionId` (or `target.…` in `reschedule`) right
        after `loadAssignment`, and use it — ⛔ the destructured `ground_inspection_id` — at every site below (at `f6011d6b`):
        `reschedule` `:719`, `:745`; `recordFindings` `:778`, `:795`, `:803`; `updateBriefing` `:830`, `:844`, `:847`; `uploadPhoto`
        `:935` (the storage key), `:944`, `:977`; `complete` `:1036`, `:1057`, `:1083`; `discrepancy` `:1108`, `:1154`;
        `recordDiscrepancyNote` `:1193`, `:1212`; `questionnaire` `:1260`, `:1291`, `:1301`, `:1304`; `saveQuestionnaireAnswer`
        `:1330`, `:1442`; `certificate` `:1505`; `refuse` `:1536`, `:1554`, `:1564`. Then grep the file: after this task,
        `ground_inspection_id` is destructured from `request.params` ONLY to be passed to `loadAssignment` (a `rg` count in the Debug Log).
        ⚠ The list is from a grep at the baseline; it is ⛔ closed — re-grep ([[feedback_story_validate_footguns]] #60).
  - [ ] 2.4 `schedule` `:665`: the audit's `claim_case_id` is `ids.claimId(claimCaseId)` (AC4 (c)).
- [ ] **Task 3 — Tests (AC: 1–6)**
  - [ ] 3.1 AC3 — a new hermetic spec `apps/api/tests/integration/claims/ground-inspection-route-table.spec.ts` (`createTestApp()` /
        `teardown`, as `login-wall.spec.ts:332–360`), with the eleven `${method} ${url}` strings written out in full in the test.
  - [ ] 3.2 AC1 (a)–(e), (g), (h) and AC2 — new legs in `ground-inspection.spec.ts` beside "6.27e review R1 / R4", reusing `seedClaim`,
        `schedule`, `seedAssignment`, `seedCertificate`, `multipart`, `inspectorWorld`, `td.claimDocumentStorage.store`, `td.auditSink`.
  - [ ] 3.3 AC4 — upper-case legs: the eleven routes' (a) pairs and the (b) canonical-id assertions; put each in the spec that already
        builds that route's success world (#7 / #8 in `ground-inspection-discrepancy.spec.ts`, #9 / #10 in
        `ground-inspection-questionnaire.spec.ts`, the rest in `ground-inspection.spec.ts`). (c) and (d) in `ground-inspection.spec.ts`.
  - [ ] 3.4 Run each touched spec alone, then the api unit suite.
- [ ] **Task 4 — Mutants, gates, records (AC: 7)**
  - [ ] 4.1 Every mutant in the table below, applied by hand, the named leg RED, reverted (`git diff --stat` empty after each); record
        the RED line in the Debug Log.
  - [ ] 4.2 AC7's gates; `pnpm ci:local` on a fresh container.
  - [ ] 4.3 `deferred-work.md` 6.27e-D1 and D3: a dated "BUILT by 6.27f" line under each (keep the item text); the story's Dev Agent
        Record, File List, Change Log; the row `in-progress` → `review` with ONE ledger entry ([[project_sprint_status_ledger]]).

## Dev Notes

### Current state of each file this story touches (read at the baseline `f6011d6b`)

- **`apps/api/src/modules/claims/claims.ground-inspection.routes.ts`** (376 lines) — thirteen routes: `schedule` (body locator),
  `read` (query locator), and the eleven of the table (row locator, each `[adminSession, scope, resolveAssignment, conductFromRow]`).
  `resolveGroundInspectionAssignment()` (`:185–198`) loads by `(ids.pariwarId(scopeTx.pariwarId), ids.groundInspectionId(param))` —
  the brand lower-cases, so the LOAD already accepts an upper-case id — and 404s a miss. It does ⛔ look at `claimCaseId`. The param
  schemas use `z.string().uuid()`, which accepts upper case (zod 3.25.76 — checked: `safeParse('A0EEBC99-…').success === true`).
  **Changes:** the binding, the tag (Task 1). **Preserve:** the chain order, the D6 / 6.17 header block, the synchronous resolvers.
- **`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts`** (1792 lines) — `requirePathClaim` (`:346`) lower-cases the
  URL claim and compares it with `assignment.claimCaseId`; `loadAssignment` (`:355`) compares `stashed.groundInspectionId` (lower case,
  from PostgreSQL) with the RAW param and throws a plain `Error` → the 500 of D1. The raw `ground_inspection_id` then flows into audit
  contexts, response bodies and the photo storage key (Task 2.3's list). **Changes:** Task 2. **Preserve:** every handler's order of
  checks after the load (inspector guard, `not_active`, the write window, encryption before the transaction, the post-commit audit —
  `:12–17`), the method names (AC6 (c)), and the `displayFamilyAnswers` audit's `resourceLocator` (`:509`, already lower-cased).
- **`apps/api/tests/integration/claims/ground-inspection.spec.ts`** (1539 lines) — helpers at `:136–295`; the 6.27e R1 / R4 leg
  (`:847–901`) is the pattern for AC1; the non-image MIME leg (`:934–946`) is the pattern for "⛔ bytes stored"; the certificate legs
  (`:1391–1445`) build the #6 world.
- **`ground-inspection-questionnaire.spec.ts`** — `secondClaim(a)` (`:162`) and the R4 / S2 legs (`:378–415`) — the pattern for a
  second claim in the same Pariwar with the same inspector.

### Traps

1. **HEAD routes.** Fastify derives a HEAD route from each GET with the same preHandlers; the collector records it. Skip HEAD in AC3
   (as `login-wall.spec.ts` does), or the "exactly eleven" set check fails on #6 / #7 / #9.
2. **Bind before stashing.** If the row is stashed and THEN the 404 is thrown, nothing reads it today — but a later `onError` /
   `onResponse` hook that reads `request.groundInspection` would see claim A's visit on claim B's request. Throw first.
3. **The binding needs `ids.claimId` on the URL claim, ⛔ a raw `!==`.** A raw compare is D1's bug again, one line over: an upper-case
   claim id would 404 a valid request (mutant M10).
4. **Reschedule's ids.** `reschedule` answers with the NEW row's id (`result.groundInspection.groundInspectionId`, already canonical) and
   audits the OLD one as `supersedes_ground_inspection_id` — that one must be `target.groundInspectionId`.
5. **The storage key.** `uploadPhoto`'s key (`:935`) is persisted on the photo row and read back by key (⛔ prefix reader exists —
   grepped `apps/`, `packages/` for `/inspection/` and key-prefix use). Canonical ids keep it in the documented
   `pariwar/<p>/claim/<c>/inspection/<g>/photo/<id>` shape for every future reader.
6. **A twin visit per case leg** (AC4 (a)). Repeating a write on one visit changes the answer (a second refusal is `not_active`), so the
   pair must be two identical visits, ⛔ one visit twice.
7. **The order change is the point, ⛔ a regression** (UB1). If an existing leg pins a 403 for a mismatched URL by a caller without the
   conduct key, it was pinning the old order — check with BigDev before changing it (none found by grep at the baseline).
8. **Live-DB hygiene.** Fresh random `pariwarId` per test; own-committing writes; `events_log` is append-only
   ([[project_live_db_test_gotchas]]). Compare times in SQL, ⛔ JS (`[[project_db_clock_ordering_tests_tie]]`) — this story needs none.
9. **Glyph register in any new comment** — `⛔` only before a negation word.

### Testing — mutants (one row per leg; record each RED in Debug Log)

| M | Mutation (apply, run, revert) | Must go RED |
|---|---|---|
| M1 | Remove the binding from the loader (Task 1.2) | AC1 (a)–(e) and the existing R1 / R4 / S2 legs (the handler calls are gone) |
| M2 | Keep the loader unbound and restore `requirePathClaim` in the six handlers only (today's state) | AC1 (a)–(e) |
| M3 | Drop `resolveAssignment` from ONE route's chain (#11) | AC3 (a) |
| M4 | Register one extra `:ground_inspection_id` route in the test app, or delete one from the expected set | AC3 (b) |
| M5 | Move the loader AFTER `conductFromRow` in one chain (#4) | AC3 (c) and AC2 (#4) |
| M6 | Revert `loadAssignment` to the raw compare | AC4 (a) — 500 |
| M7 | Build the photo storage key from the raw param | AC4 (b) storage key |
| M8 | Echo the raw param in `recordFindings`' response | AC4 (b) response body |
| M9 | Audit the raw `claimCaseId` in `schedule` | AC4 (c) |
| M10 | Compare the URL claim raw (`!== params.claimCaseId`) in the loader | AC4 (a) — 404 on a valid upper-case claim |
| M11 | Stash the row, then throw the 404 (Trap 2) | ⛔ observable today — record it as "no leg can see it" and keep the order by review |

### Project structure notes

- All code changes are in `apps/api/src/modules/claims/` (two files); tests in `apps/api/tests/integration/claims/` (three edited, one new).
- ⛔ `packages/domain`, `packages/contracts`, `apps/admin`, migrations.

### Previous story intelligence (6.27e — `done`; 6.32 — `done`)

- 6.27e R1 added the binding to its new route only — the review rated the class MEDIUM and deferred the rest (D3). 6.32 R4 and S2 added
  it route by route as each route gained something sensitive. Every addition was right and every one was local; this story ends the
  route-by-route pattern (UB1, UB2).
- 6.27e R9 (round 2): *"the case-variant legs vary the case"* — a case leg whose input is already lower case proves nothing. AC4's legs
  must upper-case BOTH ids and assert the request ran (a 2xx or a named refusal), ⛔ only "not 500".
- 6.27e R11: the lock-test helpers can leak — ⛔ relevant (no lock legs here); D6 stays deferred.

### Git intelligence

- The last five commits on `main` are 6.27e's review rounds (`d22cf7b9` R1 added `requirePathClaim` to `updateBriefing`; `090542b1`
  R7–R13). Nothing else has touched the two files since.
- Commit shape: `fix(6.27f): …` for code; `story(6.27f): …` for the story file and row; governance is already on the branch
  (`504b0755`, `a97acbd4`). Land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### Latest tech

- No new library. Fastify 5.8, `fastify-type-provider-zod` 4.0, zod 3.25.76 (repo pins). The zod `.uuid()` check accepts upper case
  (verified in the worktree); Fastify preHandler arrays run in order and an `async` preHandler that throws ends the chain with the error's
  status — the existing loader relies on both.

### References

- `2026-11-29-533` (this row); `2026-11-29-530` (6.27e's build); `deferred-work.md` 6.27e-D1, 6.27e-D3.
- `_bmad-output/implementation-artifacts/6-27e-visitor-reads-own-instructions.md` — Review Findings R1, round 2 (D3), R9.
- `_bmad/custom/load-bearing-invariant-checklist.md` families 3, 9, 12.
- `apps/api/src/route-registry.ts`; `apps/api/tests/integration/login-wall.spec.ts`; `apps/api/src/modules/auth/shared/session-guard.ts`.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Date | Version | Description |
|---|---|---|
| 2026-11-29 | 1.0 | Created by `bmad-create-story 6.27f on worktree` from origin/main `f6011d6b`, after author-commit `2026-11-29-533` (`504b0755`) and its records (`a97acbd4`). Scope: 6.27e-D3 widened to the certificate read; 6.27e-D1 on all eleven routes; UB1–UB5 recommended. Status ready-for-dev. |
