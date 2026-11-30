---
baseline_commit: f6011d6b
# 2026-11-30 (code review R5): the branch was rebased onto origin/main f3a5cf3e; f6011d6b is no longer the branch point.
# Diff the story with `git merge-base origin/main HEAD`. The old → new commit-id map is in "Review Findings" R5.
---

<!--
  v1.0 — created 2026-11-29 by `bmad-create-story 6.27f on worktree` (worktree
  `.claude/worktrees/6-27f-ground-inspection-url-claim-binding-and-uuid-case`, branch
  `story/6-27f-ground-inspection-url-claim-binding-and-uuid-case`, cut from origin/main `f6011d6b`). No 6.27f existed; BigDev chose
  "New 6.27f from D1/D3". Row placed by author-commit `2026-11-29-533` (committed ALONE `504b0755`; records `a97acbd4`).
  v1.1 — validated 2026-11-30 (`bmad-create-story validate 6.27f on worktree`; three fresh-context read-only verifiers: code pins,
  design / test feasibility, governance; every finding spot-checked in the repo, all applied — BigDev: "apply all findings").
  `f6011d6b` is an ancestor of HEAD and `git diff --name-only f6011d6b..HEAD -- apps packages` is empty at the validate (2026-11-30):
  every code pin below was re-read at that SHA.

  Glyph register: `⛔` reads as the word "not" / "no" and negates only the phrase right after it — the log's own register, used
  in this file's prose and quotations alike · ⭐ key fact · ⚠ hazard. The Acceptance Criteria and the Tasks use plain words.
  Quotations keep their bytes.
  ⛔ `file:NNN` pointer into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — cite decisions by id and rows by key.
  Source-code line numbers below are AT THE BASELINE `f6011d6b`; re-read before editing (Task 0.0).
  Letter prefix: UB1–UB5 = this story's build decisions (grepped unused across `_bmad-output/` and `.decision-log.md` on 2026-11-29).
  Cross-story letters are qualified by their owner (6.27e-D1 … D6, 6.27e R1, 6.32 R4 / S2).
-->

# Story 6.27f: A Ground-Visit Request Is Answered Only for the Claim Its Address Names — and an Upper-Case Id Is Read as Its Lower-Case Self `[PRIMITIVE]`

Status: done

> **WHAT THIS STORY IS.** It builds two deferred code-review items from Story 6.27e, placed in this row by author-commit
> `2026-11-29-533`:
> - **6.27e-D3** — five of the eleven routes that name a ground visit do not check that the claim in the URL is the visit's own
>   claim, so claim B's address can act on claim A's visit. D3 named four (reschedule, findings, photo upload, refusal); the
>   create-story trace at `f6011d6b` found a fifth — the **certificate read** (`GET …/certificate`), which mints a signed URL for the
>   claim's death certificate.
> - **6.27e-D1** — an upper-case visit id is accepted by the route schema and by the id brand, then fails a raw string comparison in
>   `loadAssignment` and answers **500**. D1 verified it through the briefing PUT; it is the same on **all eleven** routes, because
>   all eleven call `loadAssignment`.
>
> ⭐ **Not urgent, not a go-live fence.** `-533` item 5: *"the admin client always names the visit's own claim, and the system is ⛔
> in production."* The create-story trace adds: the admin client lists a claim's visits and acts on them under that claim's URL, and
> only ever sends the lower-case visit ids the server returned. ⚠ But the operator TYPES the claim id into the console
> (`GroundInspectionPage.tsx:109`), so an upper-case CLAIM id is reachable from the real client today (it works, through the brands —
> but it lands raw in the schedule audit line, AC4 (c)).

> **What already ships (reuse it; rebuild none of it):**
> - the visit loader preHandler `resolveGroundInspectionAssignment` (`claims.ground-inspection.routes.ts:185–198`) — loads by
>   (Pariwar, visit id) and stashes the row on `request.groundInspection` (typed at `apps/api/src/types.ts:67`) for the conduct gate's
>   synchronous resolvers and for the handler;
> - the claim binding `requirePathClaim` (JSDoc `claims.ground-inspection.handlers.ts:339–345`, function `:346–351`) — already
>   lower-cases the URL claim and answers the SAME 404 `ground_inspection.not_found` as a missing visit (6.32 R4; 6.32 second review
>   S2; 6.27e R1);
> - the id brands (`ids.claimId`, `ids.groundInspectionId` — `uuidBrand`, `packages/domain/src/ids/index.ts:71–76`), which validate
>   and LOWER-CASE ([[project_branded_ids_lowercase]]); the scope hook already brands `:pariwarId`
>   (`apps/api/src/middleware/scope-resolution/index.ts:50`), so the Pariwar id is canonical before any of this runs;
> - the route table collector (`apps/api/src/route-registry.ts:40–55` — `getCollectedRoutes(app)`, which keeps each route's own
>   `preHandler` array by reference) and the guard-tag pattern (`ADMIN_SESSION_GUARD`,
>   `apps/api/src/modules/auth/shared/session-guard.ts:23` / `:40`, read by `login-wall.spec.ts:321–330`).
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
  R1 closed for the new route)."* — D3 counted `main` before 6.27e landed (five); at `f6011d6b` SIX bind (the five plus 6.27e's
  `updateBriefing`). ⚠ Correction: D3's unbound list omits `certificate`, so FIVE do ⛔ bind (its four plus `certificate`).
- **6.27e-D1** (`deferred-work.md`): *"Uppercase ground-inspection UUIDs return a loader 500. MEDIUM, pre-existing. The shared
  `loadAssignment` … compares the URL UUID literally with PostgreSQL's lowercase id. Both the schema and lookup accept uppercase, then
  the comparison throws. Verified through the new briefing PUT (500 instead of 200); the same comparison is unchanged on `main`.
  Normalize the shared comparison and test case variants across its callers."*
- **`2026-11-29-533`** (author-commit) items 2–4: the scope — all eleven visit routes bound (item 2); *"The story reads both path ids in
  their canonical (lower-case) form on every ground-inspection route"* (item 3 — the eleven, plus `schedule` and `read`, AC4 (c) /
  (e)); D2 / D4 / D5 / D6 ⛔ in scope (item 4).
- Load-bearing-invariant checklist (`_bmad/custom/load-bearing-invariant-checklist.md`) — ruled a checklist, ⛔ a CI gate (BigDev
  2026-08-18):
  - family **12** is scoped *"for every admin or member write-action touching member data"*; its **(a)** — *"every client-supplied
    resource id is validated to belong to the loaded scope/case, never trusted from the request"* — covers the EIGHT writes (#1–#5,
    #8, #10, #11). The three reads (#6, #7, #9) are bound by `-533` item 2.
  - family **3** (tenant & actor boundary completeness): the cross-CLAIM denial is tested explicitly per route (AC1), and the
    existing cross-Pariwar legs (6.27e R4 on #3) stay green (AC1 (f)).
  - family **9** (deliberate-vs-oversight): the one behaviour this story moves on purpose — a mismatched URL now answers 404 before
    the conduct gate — is stated as a decision with its cost (UB1) and pinned (AC2).
  - The route-table test in AC3 is a test of THIS route family, ⛔ a repo-wide gate.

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
  eleven routes. Today, on the six bound routes, it answers after the conduct gate. The preHandler already answers 404 before the gate
  for a missing visit, so a mismatch now looks exactly like one — strictly less disclosure.
  ⚠ **Cost:** a caller WITHOUT the conduct grant who names a mismatched claim used to get 403 and an `authz.denied` audit line on the
  six bound routes; they now get a silent 404 and ⛔ audit line — exactly as a missing visit already does. `-533` says nothing about
  check order; this is the author's choice, recorded here.
  ⚠ **2026-11-30 — annotated by the code review (R6); the choice stands.** "Strictly less disclosure" holds for the ACTION (no write or
  read crosses claims), ⛔ for everything a caller can learn. A caller whose grants in the Pariwar do not cover the visit's district
  (the AC2 leg's `district_admin` of another district; a caller with no grant in the Pariwar never reaches the loader) who holds BOTH
  ids can now tell a matching pair (403) from a mismatched one (404); on the six formerly bound routes both answered 403. That caller
  could already tell that the visit exists (403 against 404 — the loader ran before the gate before this story). The one new fact is
  whether the visit belongs to the claim the caller names; it takes two unguessable uuids and an admin session in the Pariwar. The
  cost is now also in the loader's JSDoc.
- **UB2 — Completeness is proved over the live route table (A, recommended).** The loader is tagged with a non-enumerable symbol
  `GROUND_INSPECTION_VISIT_LOADER`, exported from `claims.ground-inspection.routes.ts` (the `ADMIN_SESSION_GUARD` shape). A hermetic test reads
  `getCollectedRoutes(app)` and selects the routes by URL PREFIX (`…/claims/:claimCaseId/ground-inspection/`, a segment after
  `ground-inspection`) — ⛔ by the param's spelling, so a future route spelled `:groundInspectionId` is still caught — and asserts
  (i) every such route carries the tagged handler, and (ii) the set (HEAD skipped) is EXACTLY the eleven of AC1's table — so a removed
  route, or a new one added without its row in the table, is RED. *(B — the integration table alone: a new route that forgets the
  loader is simply ⛔ in the table.)*
- **UB3 — One id form after the load: the row's (A, recommended).** After the preHandler, a handler takes the visit id from
  `assignment.groundInspectionId` and the claim id from `assignment.claimCaseId` (`ClaimGroundInspectionRow.claimCaseId`, a
  `ClaimId`) — ⛔ again from `request.params` — for every audit context, response body, log line, error-constructor argument, storage
  key and brand call. `schedule` (which loads no visit) writes `ids.claimId(claimCaseId)` into its audit line. *(B — lower-case the raw
  param at each use: eleven places to forget one.)* ⛔ Zod `.transform` on the shared param schemas — no precedent in `apps/api`
  (grepped), and it touches the generated OpenAPI surface.
- **UB4 — `loadAssignment` keeps its programming-error throw, compared canonically (A, recommended).** It compares
  `stashed.groundInspectionId` with `ids.groundInspectionId(param)`, so the throw fires only when the preHandler really did ⛔ run (or
  stashed another visit). *(B — delete the check: a route registered without the loader would then read `undefined` fields silently.)*
- **UB5 — The same error code (A).** A mismatch is `404 ground_inspection.not_found` — the code the six bound routes and the missing-visit
  path already answer. ⛔ A new code ([[feedback_story_validate_footguns]] #63).

## Acceptance Criteria

**The eleven routes** (all under `/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id`, at `f6011d6b`):

| # | Method + suffix | Handler | Binds today? | What a mismatch could do today |
|---|---|---|---|---|
| 1 | `POST …/reschedule` | `reschedule` | no | supersede claim A's visit and create its replacement under claim B's URL |
| 2 | `PATCH …` (no suffix) | `recordFindings` | no | write claim A's visit findings |
| 3 | `PUT …/briefing` | `updateBriefing` | yes (6.27e R1) | — |
| 4 | `POST …/photos` | `uploadPhoto` | no | store a photo against claim A's visit |
| 5 | `POST …/complete` | `complete` | yes (6.32 S2) | — |
| 6 | `GET …/certificate` | `certificate` | no (D3 missed it) | mint a 300 s signed URL for claim A's death certificate |
| 7 | `GET …/discrepancy` | `discrepancy` | yes (6.32 S2) | — |
| 8 | `POST …/discrepancy-notes` | `recordDiscrepancyNote` | yes (6.32 S2 patch review) | — |
| 9 | `GET …/questionnaire` | `questionnaire` | yes (6.32 R4) | — |
| 10 | `PUT …/questionnaire/answers/:questionKey` | `saveQuestionnaireAnswer` | yes (6.32 R4) | — |
| 11 | `POST …/refusal` | `refuse` | no | record a refusal on claim A's visit |

The two other routes in the file — `schedule` (`POST …/claims/:claimCaseId/ground-inspection`) and `read`
(`GET …/claims/:claimCaseId/ground-inspection?district=|block=`) — load no visit and are covered by AC4 (c) and (e) only.

1. **AC1 — Every route binds the claim in its URL.** For each of the eleven, a request by a caller who may act on the visit (the
   assigned inspector, or the scheduler for #1 / #3), naming claim B in the URL and claim A's visit id, answers
   `404 ground_inspection.not_found`, and leaves no trace:
   - (a) **#1** — no superseded row, no new row (the claim's visits read back unchanged); no `admin_ground_inspection.rescheduled` line.
   - (b) **#2** — the visit's note and structured findings unchanged; no `…findings_recorded` line.
   - (c) **#4** — `td.claimDocumentStorage.store.size` unchanged (no bytes stored — the file is read in the handler by
     `request.file()`, after the preHandlers); no photo row; no `…photo_uploaded` line.
   - (d) **#6** — no `…certificate_viewed` line, and no signed URL minted: `vi.spyOn(td.claimDocumentStorage, 'signedReadUrl')` is
     not called.
   - (e) **#11** — the visit still `scheduled`; no `…refused` line.
   - (f) **#3, #5, #7–#10** — their existing legs stay green unchanged: `ground-inspection.spec.ts` "6.27e review R1 / R4",
     `ground-inspection-questionnaire.spec.ts` "review R4" and "second review S2".
   - (g) the positive control: the same request under claim A's own URL succeeds (one per new leg).
   - (h) a claim id that exists nowhere answers the same 404 (one leg is enough — on #6, the read).
2. **AC2 — The mismatch answers before the conduct gate and the inspector guard.** A caller holding a grant in the Pariwar but not the
   conduct key at the visit's district (`district_admin` at `OTHER_DISTRICT` = `Vaishali` for a `Patna` visit — the `grant(...)`
   fixture, `ground-inspection.spec.ts:47` / `:151`) gets **404** for claim B's URL and no new `authz.denied` line
   (`td.auditSink.ofType('authz.denied')` count unchanged); the same caller under claim A's URL gets **403** with one `authz.denied`
   line (the control). Pinned on one previously-bound route (#5) and one newly-bound route (#4).
3. **AC3 — Completeness over the live route table (hermetic, no DB).** A test builds the app (`createTestApp()`, as `login-wall.spec.ts`
   does) and, over `getCollectedRoutes(app)` with HEAD skipped, selects every route whose `url` starts with
   `/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/` (UB2 — by prefix, not by the param's spelling):
   - (a) every selected route carries a preHandler tagged `GROUND_INSPECTION_VISIT_LOADER`;
   - (b) the set of `${method} ${url}` for the selected routes EQUALS the eleven of the table above (set equality, not a subset);
   - (c) the chain order, by position (only two of the four handlers carry a tag): `preHandlers.length === 4`; index 0 is tagged
     `ADMIN_SESSION_GUARD`; index 2 (0-based) is tagged `GROUND_INSPECTION_VISIT_LOADER`; index 1 is the same function reference on
     all eleven routes and on `schedule` (the scope hook); index 3 is the same function reference on all eleven (`conductFromRow`).
     This is the order the gate needs: the scope transaction to load with, then the row for the gate to read.
4. **AC4 — An upper-case id is read as its lower-case self.**
   - (a) For each of the eleven, the request with the visit id AND the claim id in upper case answers exactly what the same request in
     lower case answers on a twin (same status, same error code) — not a 500. The twin rule is Trap 6: writes, and #5 / #7 / #8, use a
     twin on a SECOND CLAIM (a second `world()` — never two visits for one inspector on one claim); the reads #6 / #7 / #9 may repeat
     on one visit.
   - (b) Where the request succeeds, every id it writes out is lower case:
     - the response body's `groundInspectionId`, where the body carries one: **#2, #3, #5, #9, #11** (#1's body carries the NEW row's
       id; #4 / #6 / #10 bodies carry no visit id);
     - every audit line's `ground_inspection_id` / `claim_case_id` / `supersedes_ground_inspection_id` on **#1, #2, #3, #4, #5, #6,
       #8 (`discrepancy_note_recorded`), #9, #10, #11**, and on **#7** the `family_answers_shown` line (in a discrepancy-spec world
       where a family-answer key is shown, so the line is emitted);
     - the photo row's `storage_object_key` on #4 — both its `claim/…` and `inspection/…` segments. (The `claim/` segment is already
       built from `assignment.claimCaseId`; the `inspection/` segment is the one that moves.)
   - (c) `schedule` (`POST …/ground-inspection`, not in the table) with an upper-case claim id: 201, and its audit line's
     `claim_case_id` is lower case.
   - (d) Mixed case (one leg is enough): a visit id with only SOME letters upper case behaves as (a).
   - (e) `read` (`GET …/ground-inspection?district=…`, not in the table) with an upper-case claim id: 200 with the same rows and the
     same withheld reasons as lower case. Already canonical at the baseline (`getClaimGroundInspection` gets `ids.claimId(...)`;
     `readOwnVisitPendingClaimIds` and `withheldReasonOn` lower-case — `packages/domain/src/claim/approver-own-visit.ts:85`,
     `apps/api/src/modules/claims/hidden-reader-notes.ts:66`; the `read` handler's `getClaimGroundInspection` call is `handlers.ts:1594–1598`):
     a pinning leg, no code change expected.
5. **AC5 — The loader check stays a programming-error guard.** `loadAssignment` compares canonically (UB4); with the preHandler in place
   (AC3) it never throws on a request. Keep the throw (UB4).
6. **AC6 — Nothing else moves.**
   - (a) Every other refusal on the eleven routes answers its existing status and code, in its existing order after the binding
     (district / block immutability, the inspector guard, `not_active`, `not_allowed`, the briefing codes, the questionnaire codes).
   - (b) No migration, no permission key, no error code, no change under `packages/`, `apps/admin/`, `packages/contracts/`, and the
     committed `openapi/v1.yaml` unchanged (no schema edit).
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

- [x] **Task 0 — Preflight (AC: all)**
  - [x] 0.0 The worktree has no `node_modules` at creation: run `pnpm install --frozen-lockfile` in the worktree root first (every
        gate in AC7 needs it). Then re-read every pin below at the branch tip (`claims.ground-inspection.routes.ts`,
        `claims.ground-inspection.handlers.ts`, the three specs); if a line moved, use the new one and say so in the Debug Log.
  - [x] 0.1 `git fetch origin`; if `origin/main` moved past `f6011d6b`, rebase (governance commits `504b0755` / `a97acbd4` first) and
        re-run 0.0. `git log origin/main..` on every `story/*` branch for these two files — another branch editing them is a merge
        conflict to plan, not to discover ([[feedback_check_story_branches_before_analysis]]).
  - [x] 0.2 Record BigDev's answer on UB1–UB5 word for word in the Debug Log. If BigDev changed any of them, write an author-commit
        recording the change, commit it alone before any code ([[feedback_governance_commits_precede_implementation]]), then amend the
        ACs and this Task list FIRST ([[feedback_spec_edits_must_propagate_to_tasks]]); otherwise proceed.
  - [x] 0.3 Before the first push: `git rev-parse --abbrev-ref @{u}` — this branch tracks `origin/main`; push only with an explicit
        refspec ([[project_story_branch_upstream_is_main]]).
- [x] **Task 1 — The loader binds and is tagged (AC: 1, 2, 3; UB1, UB2, UB5)** — `claims.ground-inspection.routes.ts`
  - [x] 1.1 Export `GROUND_INSPECTION_VISIT_LOADER = Symbol('twt.groundInspectionVisitLoader')` and tag the handler returned by
        `resolveGroundInspectionAssignment()` with it (`Object.defineProperty(…, { value: true, enumerable: false })`).
  - [x] 1.2 In the preHandler, after `getGroundInspectionById` returns a row: if `found.inspection.claimCaseId !==
        ids.claimId(params.claimCaseId)` throw `NotFoundError('Ground inspection not found', 'ground_inspection.not_found')`. Throw
        BEFORE stashing the row on `request.groundInspection` (Trap 2). Every route that uses the loader declares `claimCaseId` in
        its params schema (`InspectionParam`, `AnswerParam`).
  - [x] 1.3 Update the file's header comment: the loader now binds the claim, and the route count is THIRTEEN (the header at `:3`
        says "Twelve"). Update the loader's JSDoc; cite 6.27e-D3 / `-533`.
- [x] **Task 2 — The handlers use the row's ids (AC: 4, 5, 6; UB1, UB3, UB4)** — `claims.ground-inspection.handlers.ts`
  - [x] 2.1 Remove `requirePathClaim` (`:339–351`) and its six calls (`:822`, `:1000`, `:1105`, `:1181`, `:1254`, `:1327`); move the
        reasoning in their comments (6.32 R4, S2, 6.27e R1) to one line at the loader — "the loader binds; see the routes file".
  - [x] 2.2 `loadAssignment` (`:355–366`): compare `stashed.groundInspectionId` with `ids.groundInspectionId(groundInspectionIdStr)`.
        Keep the throw (UB4).
  - [x] 2.3 In every handler that loads a visit, set `const gid = assignment.groundInspectionId` (or `target.…` in `reschedule`) right
        after `loadAssignment`. Three handlers already declare `const gid = ids.groundInspectionId(ground_inspection_id)` (`:1108`,
        `:1260`, `:1330`) — REPLACE that line, do not add a second one. Use `gid` at every site below (at `f6011d6b`). A shorthand
        key `ground_inspection_id,` becomes `ground_inspection_id: gid`.
        - `reschedule` `:719`, `:745`
        - `recordFindings` `:778`, `:795`, `:803`
        - `updateBriefing` `:830`, `:844`, `:847`
        - `uploadPhoto` `:935` (the storage key), `:944`, `:977`
        - `complete` `:1036`, `:1057`, `:1083`
        - `discrepancy` `:1127` (log), `:1150` (into `displayFamilyDeathDate`), `:1154` (into `displayFamilyAnswers` → its audit `:511`)
        - `recordDiscrepancyNote` `:1193`, `:1212`
        - `questionnaire` `:1291`, `:1301`, `:1304`
        - `saveQuestionnaireAnswer` `:1334`, `:1335` (error-constructor arguments), `:1376` (log), `:1442`
        - `certificate` `:1505`
        - `refuse` `:1536`, `:1554`, `:1564`
        ⚠ The list is from a grep at the baseline; it is not closed — re-grep ([[feedback_story_validate_footguns]] #60). The check:
        `rg -n 'ground_inspection_id' apps/api/src/modules/claims/claims.ground-inspection.handlers.ts | rg -v 'ground_inspection_id: |/:ground_inspection_id|ground_inspection_id: string'`
        — within the eleven handlers, the only lines left are the eleven `loadAssignment(request, ctx, ground_inspection_id)` calls.
        Paste the output in the Debug Log and explain any line outside the eleven handlers.
  - [x] 2.4 `schedule` `:665`: the audit's `claim_case_id` is `ids.claimId(claimCaseId)` (AC4 (c)).
- [x] **Task 3 — Tests (AC: 1–6)**
  - [x] 3.1 AC3 — a new hermetic spec `apps/api/tests/integration/claims/ground-inspection-route-table.spec.ts` (`createTestApp()` /
        `teardown`, as `login-wall.spec.ts:332–360`; picked up by the `tests/integration/**/*.spec.ts` include), with the eleven
        `${method} ${url}` strings written out in full in the test.
  - [x] 3.2 AC1 (a)–(e), (g), (h) and AC2 — new legs in `ground-inspection.spec.ts` beside "6.27e review R1 / R4", reusing `seedClaim`,
        `schedule`, `seedAssignment`, `seedCertificate`, `multipart`, `inspectorWorld`, `grant`, `td.claimDocumentStorage.store`,
        `td.auditSink`.
  - [x] 3.3 AC4 — upper-case legs: the eleven routes' (a) pairs (twins per Trap 6) and the (b) canonical-id assertions; put each in the
        spec that already builds that route's success world (#7 / #8 in `ground-inspection-discrepancy.spec.ts`, #9 / #10 in
        `ground-inspection-questionnaire.spec.ts`, the rest in `ground-inspection.spec.ts`). (c), (d) and (e) in
        `ground-inspection.spec.ts`.
  - [x] 3.4 Run each touched spec alone, then the api unit suite.
- [x] **Task 4 — Mutants, gates, records (AC: 7)**
  - [x] 4.1 Every mutant in the table below, applied by hand, the named leg RED, reverted (`git diff --stat` empty after each); record
        the RED line in the Debug Log.
  - [x] 4.2 AC7's gates; `pnpm ci:local` on a fresh container.
  - [x] 4.3 `deferred-work.md` 6.27e-D1 and D3 (one site each): a dated "BUILT by 6.27f" line under each (keep the item text); the
        story's Dev Agent Record, File List, Change Log; the row `in-progress` → `review` with ONE ledger entry
        ([[project_sprint_status_ledger]]).

### Review Findings

2026-11-30 — `bmad-code-review 6.27f on worktree, also rebase`, reviewed HEAD `18e01f43` (the branch REBASED onto `origin/main`
`f3a5cf3e`; diff = `origin/main..HEAD`, 11 files, +1009 / −65). Three independent read-only layers (Blind Hunter on the code
diff only; Edge Case Hunter and Acceptance Auditor with the tree), then every finding read against the code at its location.
**0 decision-needed, 6 patch, 2 defer, 10 dismissed. No HIGH finding survived triage; R5 is the one MEDIUM (tolerable: evidence
owed on the rebased tip, no defect found) and it blocked `done` until its result line was written.** **No Panel question** (§0 gate: nothing any member, family or staff member is shown,
told, owed or allowed changes; the one disclosure point, R6, is a staff-API order choice the story already recorded as UB1).
Findings were recorded before any action was chosen. The patch round that followed ("Patch round", below) changed two doc comments
in two source files and one test helper — no behaviour.

- ⭐ **The rebase** (done in this session, before the review; the branch was 56 commits behind and never pushed; backup
  `backup/6-27f-pre-rebase-2026-11-30` = old tip `db16712d`). Two conflict sites, both prepend-only ledgers, resolved branch-block
  first: `.decision-log.md` (the `-533` entry inserted above `-534`, byte-identical to its commit) and `sprint-status.yaml` (the
  top `# last_updated` comments, and the folded `last_updated: >-` list). Checked after: for each of the 11 files the sorted set of
  changed lines vs the new base equals the set vs the old base; `sprint-status.yaml` parses (331 rows; only the 6.27f row differs
  from main); no conflict markers. The code commit's patch-id is IDENTICAL (`54e20ad0` → `1773a64b`). Main's 56 commits touch none
  of `apps/api/src/modules/claims`, `apps/api/tests/integration/claims`, `types.ts`, `route-registry.ts`, `session-guard.ts`,
  the scope-resolution hook; they add two identity-document id brands (`packages/domain/src/ids/index.ts`), a lockfile change, and
  the api `build` script's heap flag. The baseline in this file's front matter (`f6011d6b`) is NOT the branch point any more —
  use `git merge-base origin/main HEAD` (R5).

- [x] [Review][Patch] **R1 — A doc comment says the loader binds nothing.** [`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts:366`] —
  AC4 / Task 2.1 fallout. The JSDoc of `deliverInspectionDiscrepancy` ends "Uses `assignment.claimCaseId` — ⛔ the path's claim id
  (the preHandler loads by (pariwar, id) only)". The parenthesis is false since this story (the loader now binds the claim); the
  same story rewrote the sibling `loadAssignment` comment and missed this one. A repo grep for `loads by (pariwar, id) only` gives
  this single hit. Reword to say the loader binds the visit to the URL's claim, so `assignment.claimCaseId` IS the URL's claim.
  *(Blind + Auditor; LOW.)*
- [x] [Review][Patch] **R2 — The mixed-case leg can fail by chance, about 1 run in 1000.** [`apps/api/tests/integration/claims/ground-inspection.spec.ts:1699–1702`] —
  AC4 (d). `mixed` upper-cases the characters at EVEN string positions of a random uuid. Hyphens sit at 8, 13, 18, 23, so the
  hex characters at even positions number 16; when none of them is a letter (about (10/16)^16 ≈ 0.05%) `mixed(gid) === gid` and
  the guard `expect(mixed(gid)).not.toBe(gid)` fails; the same odds the other way make `mixed(gid) === up(gid)`. Both guards run
  AFTER the request passed, so the failure is a false red, never a caught bug. Fix: upper-case every other LETTER (count letters, not
  positions) so the form differs from both lower and upper case whenever the id has two or more letters (odds of failing ≈ 1e-5),
  or assert only what the leg needs. *(Blind; LOW.)*
- [x] [Review][Patch] **R3 — UB1's cost and its re-examination point are in the story, not in the code.** [`apps/api/src/modules/claims/claims.ground-inspection.routes.ts:12–19` and the loader JSDoc `:196–205`] —
  checklist family 9 (deliberate-vs-oversight). The header and the loader say WHY the 404 comes before the conduct gate; neither
  says what it costs: a caller without the conduct grant who names a mismatched claim now gets a silent 404 and no `authz.denied`
  line (UB1's own "Cost"; AC2 pins it), and neither says when to look again. Add one sentence to the loader JSDoc: the cost, and
  that a route whose mismatch should be AUDITED as a denied attempt needs the binding after the gate instead (and then AC3 (c)'s
  chain order changes). The decision is recorded and tested; this is documentation only. *(Auditor; LOW.)*
- [x] [Review][Patch] **R4 — A BUILT line says more than the tests do.** [`_bmad-output/implementation-artifacts/deferred-work.md:41`] — checklist family 10 (closure honesty).
  The 6.27e-D1 line says "upper-case and mixed-case legs on all eleven routes, `schedule` and `read`". The upper-case legs do cover
  all eleven, `schedule` and `read`; there is exactly ONE mixed-case leg (#2, the visit id only — AC4 (d): "one leg is enough").
  Reword to "upper-case legs on all eleven routes, `schedule` and `read`; one mixed-case leg (#2)". Annotate, do not delete the
  old wording. *(Auditor; LOW.)*
- [x] [Review][Patch] **R5 — The evidence the records cite belongs to the tree before the rebase.** [`6-27f-…md` Debug Log (f)/(i), Change Log v1.2; `deferred-work.md:15`, `:41`; `sprint-status.yaml` ledger `2026-11-30a` / `2026-11-30b`; `-533`'s Status; `epics.md`] —
  checklist family 10. (i) Five commit ids in the records no longer exist on this branch (table below; old ids resolve only through
  the backup branch). (ii) "ci:local 41/41 on a freshly recreated container", the per-spec counts, lint / typecheck 32/32 and the
  unit-suite counts were all measured at base `f6011d6b`; at base `f3a5cf3e` NO gate has run. The risk is low (nothing in the claims
  module moved; the code commit is patch-id identical) but it is exactly the evidence `done` rests on. Fix, in this order: (a) write
  the SHA-map table into this story as an annotation (keep the old lines); (b) `pnpm install --frozen-lockfile` (the worktree's
  `node_modules` is older than main's lockfile); (c) run lint + typecheck for `@twt/api`, the six touched specs alone, the api unit
  suite, and `pnpm ci:local` once on a freshly created container; (d) record the result as a dated line with the rebased tip's id.
  Also: `baseline_commit: f6011d6b` in the front matter is no longer the branch point — say so beside it, do not rewrite it.
  *(Auditor + the rebase; MEDIUM-tolerable: evidence owed, no defect found.)*

  | old | new | what | patch-id |
  |---|---|---|---|
  | `504b0755` | `10bd6df9` | governance: Decision `2026-11-29-533` | differs (ledger context) |
  | `a97acbd4` | `610c06e8` | records for `-533` | differs (ledger context) |
  | `f4d4f581` | `af9556f5` | story v1.0 | differs (ledger context) |
  | `91890fa7` | `ae1a3b50` | story v1.1 | identical |
  | `ddd6c4bd` | `d97b5eec` | dev started | differs (ledger context) |
  | `54e20ad0` | `1773a64b` | the code | identical |
  | `db16712d` | `18e01f43` | story v1.2 | differs (ledger context) |

  "differs" = the commit's own added / removed lines are the same set (checked per file); only the surrounding ledger lines changed.
  ⚠ **2026-12-01 — after landing (PR #363):** the backup branch `backup/6-27f-pre-rebase-2026-11-30` was deleted. The old ids in
  this table now resolve through the annotated tag `archive/6-27f-pre-rebase-2026-11-30` (`db16712d`, the pre-rebase tip). The tag
  is LOCAL to the clone that made it — it was not pushed — so the old → new map and the patch-id evidence above are the durable
  record; the tag is a convenience while that clone lives.
- [x] [Review][Patch] **R6 — UB1 says "strictly less disclosure"; that is not quite true.** [this file, UB1] —
  UB1 says a mismatch "now looks exactly like" a missing visit — "strictly less disclosure". True for the ACTION (no write or read
  crosses claims). For a caller who holds NO conduct grant and knows both ids: a matching pair answers 403 and a mismatched pair
  answers 404, where before (on the six bound routes) both answered 403. They can now tell whether visit V belongs to claim C.
  What was already tellable: V exists (403 vs 404) — the loader ran before the gate before this story. What it takes: two
  unguessable uuids and an admin session inside the Pariwar. Keep UB1 as built (BigDev accepted it: "apply all findings then start
  bmad-dev-story"); correct the sentence by annotation, and name the one new fact. Not a Panel question: it is the order of two
  checks in a staff API, nothing a member, family or nominee sees or is owed. `apps/api/src/types.ts` says the 6.18 hooks "never
  leak a claim's existence"; that is the posture of THOSE routes, and ground-inspection never had it (its loader 404s a missing
  visit before the gate). *(Blind + Auditor; LOW.)*
- [x] [Review][Defer] **D1 — No leg pins the id written to a LOG line or an error-constructor argument.** [`claims.ground-inspection.handlers.ts:378`, `:415`, `:452`, `:531`, `:552`, `:564`, `:1116`, `:1362` (the eight `request.log.warn` sites that carry the id at `18e01f43`) and the `GroundInspectionNotActiveError(gid, …)` call sites] —
  deferred (AC4 (b) names response bodies, audit lines and the storage key; UB3's "log line" clause is met by construction).
  No leg asserts log content, so — by reading, not by a mutant run — reverting a log site to the raw path id would keep every
  new leg green. ⚠ Also: this story's Task 2.3 grep hides every line containing
  `ground_inspection_id: `, so it would not show `ground_inspection_id: ground_inspection_id`. Re-checked here with a sharper grep —
  every bare-identifier use that is not a key (`rg -n '\bground_inspection_id\b'`, minus the `…: string` types and the
  `/:ground_inspection_id` URL fragments): exactly eleven `loadAssignment(request, ctx, ground_inspection_id)` calls and eleven
  `request.params` destructures; every logged / audited value is `gid`, `assignment.…`, `row.…` or `result.…`. So nothing is wrong
  today. A hermetic source fence in the api unit suite (the Task 2.3 check, made sharper and mechanical) would pin it for good —
  new scope; BigDev's call. Written to `deferred-work.md` as 6.27f-D1. *(Blind + Edge + Auditor; LOW.)*
- [x] [Review][Defer] **D2 — The factory's doc comment says the opposite of its code.** [`packages/domain/src/ids/index.ts:66–68`] —
  deferred, pre-existing. "The value is NOT mutated (no lowercasing)" sits above `return value.toLowerCase()`. This story relies on
  the lower-casing (UB3, UB4, Trap 3) and AC6 (b) forbids editing `packages/` here. The behaviour IS pinned hermetically by
  `branded-ids.test.ts` ("lowercases the value", `pariwarId`; the shared factory serves every brand). Written to `deferred-work.md`
  as 6.27f-D2. *(Edge; LOW.)*

**Dismissed (10):** (1) "`Stash before the check` reads as an instruction" — in this repo's register `⛔` negates the phrase right
after it, so it reads "do not stash before the check" and the code stashes after; (2) the silent 404 gives no forensic signal —
intended (AC1: no trace; a missing visit is silent too); (3) a mismatch is asserted over HTTP on 6 of 11 routes in this diff —
the other five keep their existing R1 / R4 / S2 legs (AC1 (f)); (4) the route-table test does not name WHICH gate sits at
index 3 and fails if a fifth hook is added — AC3 (c) as written; (5) selection by URL prefix would miss a future visit route under
another prefix — UB2's choice, and a grep finds none; (6) the route-table spec proves tag, set and order, not the loader's
behaviour — by design, the AC1 / AC2 legs prove behaviour; (7) "lower-casing of the two brands is pinned only by DB legs" — the
shared factory is pinned by `branded-ids.test.ts`; (8) AC2 pins the conduct-gate half only — its body asks for `OTHER_DISTRICT`;
the inspector guard runs in the handler, after every preHandler, by construction; (9) the eleven expected route strings are
built from a prefix constant, not spelled out whole — each route and method is written, a wrong prefix empties the selection and
fails the equality; (10) no cross-Pariwar leg for #1, #2, #4, #11 — no new mutation route here; the Pariwar-scoped load is
unchanged.

**Checklist verdicts (Auditor, confirmed against the code):** family 3 — claim boundary covered by test (AC1 on the five newly
bound routes; R1 / R4 / S2 on the six already bound), Pariwar scope covered by construction (the load is `(pariwar, id)` under RLS,
unchanged); family 9 — covered by test (AC2) and the UB1 record, in-code note partial (R3); family 12 (a) covered by test, (b) by
construction, (c) untouched; family 8 — covered by test (AC4 (b) audit assertions); family 10 — R4, R5. **Mutants M1–M13:** each
named leg goes RED by reasoning from the code (M11 not observable, as recorded) — the layers could not RUN them; the story's own
RED lines were recorded on the pre-rebase tree (R5).

#### Patch round — 2026-11-30, "apply every patch" (BigDev: "1")

- **Applied:** R1 (the `deliverInspectionDiscrepancy` doc comment), R3 (the loader JSDoc: the cost, who it applies to, the
  re-examination point), R2 (the mixed-case helper counts LETTERS, not string positions — over 200,000 random v4 ids the position
  rule failed its guard 259 times, the letter rule once), R4 (the `deferred-work.md` BUILT line annotated, not rewritten), R6 (UB1
  annotated, the choice kept), R5 (the SHA map above, the baseline note in the front matter, the result below). D1 and D2 are
  untouched (deferred). The source edits are two doc comments and one test helper; nothing a request does changed.
- **The PATCH diff reviewed by the three layers again** (Blind and Edge on the 52-line code diff, the Auditor on the code and the
  records hunks, each read-only, while `ci:local` ran): 8 distinct items, 7 applied, 1 dismissed. Applied — the loader comment named
  "a caller without the conduct grant" where the AC2 leg's caller is a `district_admin` of ANOTHER district (a caller with no
  grant in the Pariwar never reaches the loader: the scope hook answers first), and "the chain order would change" holds only for
  a new hook after the gate (three layers found this one independently); the R6 annotation said the caller learns "which claim"
  the visit belongs to, it is "whether it belongs to the claim they name"; the R1 comment said the loader "bound the claim", it
  checked the visit's claim equals the URL's; the D1 entry counted four log sites, there are eight, and "stays green" was
  derived by reading, not run; the lead-in claimed "no production code changed" and "no MEDIUM" — both reconciled; R6's location
  named the Completion Note, which does not contain the phrase. Dismissed — the helper can still fail for a v4 id with fewer than
  two hex letters, about 1 run in 130,000; the comment states the condition, and a conditional assertion would weaken the leg.
- **R5 result — evidence on the REBASED tip.** Base `origin/main` `f3a5cf3e`, branch tip `18e01f43` with R1–R4 and R6 applied.
  Container `twt-6-27f-pg`: `postgres:16.16-alpine` (the CI version; the pre-rebase run used `postgres:16`), on :5448, 223
  migrations, 0 `clause_versions` rows at the start of each gate run — it was recreated once for the specs and AGAIN right before
  `ci:local`, because the spec runs had committed one `clause_versions` row. `DATABASE_URL` was set to it on every command (the
  shell's own points at :5432).
  - `pnpm install --frozen-lockfile` first (the worktree's `node_modules` was older than main's lockfile).
  - `pnpm turbo run lint typecheck --filter=@twt/api`: 32/32 tasks, the api lint and typecheck tasks executed (cache miss); run
    again after the last wording edits: 32/32, exit 0.
  - Each touched spec run alone, "Test Files 1 passed (1)": `ground-inspection-route-table` 1/1, `ground-inspection` 45/45,
    `…-questionnaire` 25/25, `…-discrepancy` 21/21, `…-required-routes` 5/5, `verifier-console-ground-inspection` 9/9 — the counts
    recorded at the old base, no skips.
  - The api unit suite, after the last wording edits: 92 files, 1204 passed + 1 skipped (two files and 13 tests more than at the
    old base: main's), `family-account-reach-fence` and `ground-inspection-note-marker-fence` among them. The domain fence
    `ground-inspection-questionnaire-fence.test.ts`: 8/8.
  - `pnpm ci:local`: exit 0, **"ci:local PASSED — 41 job(s) green"**, 23:17–23:32. Integration (the live-DB job ran): api 3669 passed
    + 1 skipped, domain 9220 + 1 skipped, jobs 2427 (the last totals in the log).
  - ⚠ **What these do not cover.** `ci:local` ran with R1–R4 and R6 applied but BEFORE the last wording edits (the loader comment,
    the R1 comment, the two annotations, the D1 text — comments and records only); those are covered by the lint, typecheck and
    api unit runs above and by the 26 static gate jobs of `ci:local` (`friction-budget` … `partner-boundary-invariant`, each its
    `:test` and `:check`) re-run on the final text: 26/26 — not by a second full `ci:local` (the build, the unit and the live-DB
    jobs did not run again). The mutants M1–M13 were NOT re-run on the rebased tip: the code commit is
    patch-id identical to the one they were run on and every leg that names a mutant is green, but the recorded RED lines are the
    pre-rebase ones.

## Dev Notes

### Current state of each file this story touches (read at the baseline `f6011d6b`)

- **`apps/api/src/modules/claims/claims.ground-inspection.routes.ts`** (376 lines) — thirteen routes (its header at `:3` says
  "Twelve"): `schedule` `:236` (body locator, `[adminSession, scope, conductFromBody]`), the eleven of the table `:246`–`:357` (row
  locator, each `[adminSession, scope, resolveAssignment, conductFromRow]`, set at route level), `read` `:368` (query locator).
  No plugin-level preHandler hooks; the global rate limit runs on `onRequest`, so it does not appear in the chain.
  `resolveGroundInspectionAssignment()` (`:185–198`) loads by `(ids.pariwarId(scopeTx.pariwarId), ids.groundInspectionId(param))` —
  the brand lower-cases, so the LOAD already accepts an upper-case id — and 404s a miss. It does ⛔ look at `claimCaseId`. The param
  schemas use `z.string().uuid()`, which accepts upper and mixed case (zod 3.25.76). The gate's resolvers (`fromRow`, `blockAware`,
  `:215–232`) read only the stashed row, never `params.claimCaseId`.
  **Changes:** the binding, the tag, the header (Task 1). **Preserve:** the chain order, the D6 / 6.17 header block, the synchronous
  resolvers.
- **`apps/api/src/modules/claims/claims.ground-inspection.handlers.ts`** (1792 lines) — `requirePathClaim` (`:346`) lower-cases the
  URL claim and compares it with `assignment.claimCaseId`; `loadAssignment` (`:355`) compares `stashed.groundInspectionId` (lower case,
  from PostgreSQL) with the RAW param (`:361`) and throws a plain `Error` (`:363`) → the 500 of D1. The raw `ground_inspection_id` then
  flows into audit contexts, response bodies, log lines, error constructors and the photo storage key (Task 2.3's list). No visit
  handler uses the raw `claimCaseId` — every `claim_case_id`, query and domain call already uses `assignment.claimCaseId`; the only
  raw claim sink is `schedule` `:665`. **Changes:** Task 2. **Preserve:** every handler's order of checks after the load (inspector
  guard, `not_active`, the write window, encryption before the transaction, the post-commit audit — `:12–17`), the method names
  (AC6 (c)), and the `displayFamilyAnswers` audit's `resourceLocator` (`:509`, already lower-cased).
- **`apps/api/tests/integration/claims/ground-inspection.spec.ts`** (1539 lines) — helpers at `:132–296`; the 6.27e R1 / R4 leg
  (comment `:847`, `it(` `:851`, to `:901`) is the pattern for AC1; the non-image MIME leg (`:934–946`) is the pattern for "no bytes
  stored"; the certificate legs (`:1391–1445`) build the #6 world.
- **`ground-inspection-questionnaire.spec.ts`** — `secondClaim(a)` (JSDoc `:162`, function `:163`) and the R4 / S2 legs (`:378–418`)
  — the pattern for a second claim in the same Pariwar with the same inspector (the AC1 shape). ⚠ The S2 leg also puts two visits on
  ONE claim (`:397–401`) — that is NOT the shape for AC4's twins (Trap 6).

### Traps

1. **HEAD routes.** Fastify 5.8 derives a HEAD route from each GET with the same preHandlers (a shallow clone through `prepareRoute`,
   which runs the `onRoute` hooks); the collector records it. Skip HEAD in AC3 (as `login-wall.spec.ts` does), or the "exactly
   eleven" set check fails on #6 / #7 / #9.
2. **Bind before stashing.** If the row is stashed and THEN the 404 is thrown, nothing reads it today — but a later `onError` /
   `onResponse` hook that reads `request.groundInspection` would see claim A's visit on claim B's request. Throw first.
3. **The binding needs `ids.claimId` on the URL claim, not a raw `!==`.** A raw compare is D1's bug again, one line over: an upper-case
   claim id would 404 a valid request (mutant M10). The admin client sends the typed claim id raw, so M10 would break the real
   console.
4. **Reschedule's ids.** `reschedule` answers with the NEW row's id (`result.groundInspection.groundInspectionId`, already canonical) and
   audits the OLD one as `supersedes_ground_inspection_id` — that one must be `target.groundInspectionId`.
5. **The storage key.** `uploadPhoto`'s key (`:935`) is persisted on the photo row and read back by key (⛔ prefix reader exists —
   grepped `apps/`, `packages/` for `/inspection/` and key-prefix use). Canonical ids keep it in the documented
   `pariwar/<p>/claim/<c>/inspection/<g>/photo/<id>` shape for every future reader.
6. **Twins for AC4 (a) are on SEPARATE CLAIMS.** Whether a visit is hidden from its inspector is decided per (claim, actor), not per
   visit (`packages/domain/src/claim/approver-own-visit.ts:78–93`; the completion's discrepancy delivery `handlers.ts:401`; the re-read
   `:1125`; the note writer `packages/domain/src/claim/ground-inspection-persist.ts:1452`, which throws `OwnGroundVisitPendingError`
   → 409). Two visits for one inspector on one claim change each other's answers while one is still scheduled: #8 answers 409 on one
   twin and 201 on the other; #5 / #7 answer `withheld/own_visit` on one and `shown` on the other; `family_answers_shown` is emitted
   for only one. So for writes and for #5 / #7 / #8, build the twin as a second `world()` (a second claim). Repeating a write on one
   visit also changes the answer (a second refusal is `not_active`). The reads #6 / #7 / #9 may be repeated on one visit.
7. **The order change is the point, not a regression** (UB1). If an existing leg pins a 403 for a mismatched URL by a caller without
   the conduct key, it was pinning the old order — check with BigDev before changing it. None at the baseline: all 21 existing
   `toBe(403)` legs in the three ground-inspection specs use the visit's own claim URL.
8. **Live-DB hygiene.** Fresh random `pariwarId` per test; own-committing writes; `events_log` is append-only
   ([[project_live_db_test_gotchas]]). Compare times in SQL, not JS ([[project_db_clock_ordering_tests_tie]]) — this story needs none.
9. **Glyph register in any new comment** — `⛔` only before a negation word.

### Testing — mutants (one row per leg; record each RED in Debug Log)

| M | Mutation (apply, run, revert) | Must go RED |
|---|---|---|
| M1 | Remove the binding from the loader (Task 1.2) | AC1 (a)–(e) and the existing R1 / R4 / S2 legs (the handler calls are gone) |
| M2 | Keep the loader unbound and restore `requirePathClaim` in the six handlers only (today's state) | AC1 (a)–(e) |
| M3 | Drop `resolveAssignment` from ONE route's chain (#11) | AC3 (a) |
| M4 | Add one extra route under `…/ground-inspection/` in `claims.ground-inspection.routes.ts`, or delete one from the expected set in the test (a route cannot be added inside the test — `buildServer` awaits `app.ready()`, `server.ts:463`) | AC3 (b) |
| M5 | Move the loader AFTER `conductFromRow` in one chain (#4) — the gate then reads `undefined`, resolves `null` and refuses | AC3 (c) (index 3) and AC2 (#4 answers 403, not 404) |
| M6 | Revert `loadAssignment` to the raw compare | AC4 (a) — 500 |
| M7 | Build the photo storage key from the raw param | AC4 (b) storage key |
| M8 | Echo the raw param in `recordFindings`' response | AC4 (b) response body |
| M9 | Audit the raw `claimCaseId` in `schedule` | AC4 (c) |
| M10 | Compare the URL claim raw (`!== params.claimCaseId`) in the loader | AC4 (a) — 404 on a valid upper-case claim |
| M11 | Stash the row, then throw the 404 (Trap 2) | not observable today — record it as "no leg can see it" and keep the order by review |
| M12 | Audit the raw param in `recordDiscrepancyNote` (`:1212`) | AC4 (b) #8 audit |
| M13 | Pass the raw param to `displayFamilyAnswers` in `discrepancy` (`:1154`) | AC4 (b) #7 `family_answers_shown` |

### Project structure notes

- All code changes are in `apps/api/src/modules/claims/` (two files); tests in `apps/api/tests/integration/claims/` (three edited, one new).
- ⛔ `packages/domain`, `packages/contracts`, `apps/admin`, migrations.

### Previous story intelligence (6.27e — `done`; 6.32 — `done`)

- 6.27e R1 added the binding to its new route only — the review rated the class MEDIUM and deferred the rest (D3). 6.32 R4 and S2 added
  it route by route as each route gained something sensitive. Every addition was right and every one was local; this story ends the
  route-by-route pattern (UB1, UB2).
- 6.27e R9 (round 2; commit `090542b1`: *"the case-variant legs vary the case"*) — a case leg whose input is already lower case proves
  nothing. AC4's legs must upper-case BOTH ids and assert the request ran (a 2xx or a named refusal), not only "not 500".
- 6.27e R11: the lock-test helpers can leak — not relevant here (no lock legs); D6 stays deferred.

### Git intelligence

- The last five commits on `main` are 6.27e's review rounds (`d22cf7b9` R1 added `requirePathClaim` to `updateBriefing`; `090542b1`
  R7–R13). Nothing else has touched the two files since.
- Commit shape: `fix(6.27f): …` for code; `story(6.27f): …` for the story file and row; governance is already on the branch
  (`504b0755`, `a97acbd4`). Land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### Latest tech

- No new library. Fastify 5.8, `fastify-type-provider-zod` 4.0, zod 3.25.76 (repo pins). The zod `.uuid()` check accepts upper and
  mixed case (checked against the main checkout's `node_modules`, same lockfile — the worktree has none until Task 0.0). Fastify
  preHandler arrays run in order and an `async` preHandler that throws ends the chain with the error's status — the existing loader
  relies on both. `@fastify/multipart` here registers without `attachFieldsToBody`, so a file is read only when the handler calls
  `request.file()`.

### References

- `2026-11-29-533` (this row); `2026-11-29-530` (6.27e's build); `deferred-work.md` 6.27e-D1, 6.27e-D3.
- `_bmad-output/implementation-artifacts/6-27e-visitor-reads-own-instructions.md` — Review Findings R1, round 2 (D3), R9.
- `_bmad/custom/load-bearing-invariant-checklist.md` families 3, 9, 12 (what each contributes: "Where it comes from").
- `apps/api/src/route-registry.ts`; `apps/api/tests/integration/login-wall.spec.ts`; `apps/api/src/modules/auth/shared/session-guard.ts`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story` on the worktree `.claude/worktrees/6-27f-ground-inspection-url-claim-binding-and-uuid-case`, 2026-11-30.

### Debug Log References

- (a) **Task 0.0.** `pnpm install --frozen-lockfile` in the worktree root (done in 50 s). The pins were re-read at the tip `ddd6c4bd`. `git diff --name-only f6011d6b..HEAD -- apps packages` was empty, so every line number in this story held for the edit.
- (b) **Task 0.1.** `git fetch origin`: `origin/main` = `f6011d6b`, unmoved, so no rebase. `git log origin/main..<b>` on the two files and `apps/api/tests/integration/claims/` gives 0 commits for all eight local heads (incl. `story/3-16-…` and `spike/3-16-masking`). The `origin/story/*` refs that do touch them are stale branches (newest 2026-10-12) that landed long ago.
- (c) **Task 0.2. BigDev's words on UB1–UB5:** *"apply all findings then start bmad-dev-story"*. Nothing in UB1–UB5 was changed, so all five were built as recommended (A each). No author-commit is owed.
- (d) **Task 0.3.** `git rev-parse --abbrev-ref @{u}` → `origin/main`. Not pushed: no push was asked for. The first push must use an explicit refspec.
- (e) **RED first** (before any code). The baseline was green: `ground-inspection` 34/34, `…-questionnaire` 23/23, `…-discrepancy` 20/20. With the new legs added and the code unchanged:
  - every new leg failed except AC4 (e). That leg passed at the baseline, as the story predicted: the `read` route was already canonical, so the leg only pins it;
  - the route-table spec failed (no tag);
  - every existing leg stayed green.
- (f) **Task 2.3's check, at `54e20ad0`.** `rg -n 'ground_inspection_id' apps/api/src/modules/claims/claims.ground-inspection.handlers.ts | rg -v 'ground_inspection_id: |/:ground_inspection_id|ground_inspection_id: string'` returns exactly the eleven `loadAssignment(request, ctx, ground_inspection_id)` lines (`:676`, `:756`, `:810`, `:843`, `:989`, `:1094`, `:1168`, `:1241`, `:1313`, `:1452`, `:1511`) and nothing outside the eleven handlers. The handler edits were made by a script that asserted each replacement's exact count. It caught one overlap (the 12-space shorthand `ground_inspection_id,` at the questionnaire save also matched the 10-space pattern) before anything was written.
- (g) **Mutants (Task 4.1, AC7).**
  - **Harness.** A script applied each mutant (anchor asserted exactly once, or the first occurrence after the named handler), ran the named legs with `vitest run <spec> -t <pattern>`, restored both source files, and asserted them byte-identical (md5).
  - **Container.** `twt-6-27f-pg` on :5448 (`postgres:16`, DB `twt_dev`, migrated), not :5432 / :5433.
  - **Results.** Every row went RED (rc=1, "1 failed"):
    - M1 → `6.27f AC1`, `6.27e review R1`, questionnaire `review R4`, `second review S2`
    - M2 (loader unbound + the baseline handlers file, i.e. today's state) → `6.27f AC1`
    - M3 (the refusal's chain without the loader) → route-table AC3
    - M4 (an extra `GET …/:ground_inspection_id/m4-extra` route) → route-table AC3
    - M5 (the loader after `conductFromRow` on photos) → route-table AC3 **and** `6.27f AC2`
    - M6 → `6.27f AC4 #6`
    - M7 → `6.27f AC4 #4`
    - M8 → `6.27f AC4 #2`
    - M9 → `6.27f AC4 (c)`
    - M10 → `6.27f AC4 #6`
    - M12 → discrepancy `6.27f AC4 #7 / #8`
    - M13 → questionnaire `6.27f AC4 #7 (b)`
  - **M11** (stash, then throw) cannot be seen by any leg, as recorded in the table. The order is kept by review: the loader throws before it stashes.
  - ⚠ **A false green, caught and re-run.** On the first run, M9 and M13 reported rc=0 with "45 skipped" / "25 skipped". vitest's `-t` is a regex, so `(c)` and `(b)` matched no test name. Re-run with the parentheses escaped, both went RED. After the restore, the `AC4 (c)` leg passes.
- (h) **Where the build departs from the Tasks' letter** (each one widens a leg, none narrows it):
  1. The #7 `family_answers_shown` leg of AC4 (b) lives in `ground-inspection-questionnaire.spec.ts`, not in the discrepancy spec. Only the questionnaire spec builds a world where a family answer is shown (`familySaid` / `neighbourSaid`, its AC6 world). The #7 / #8 (a) pairs and #8's audit line are in the discrepancy spec, as ordered.
  2. AC1 (h) (a claim that exists nowhere) runs on all five newly-bound routes, not only #6.
  3. AC1 (g): the reschedule's positive control runs on a fresh visit, because the refusal control ends claim A's visit.
  4. Task 2.1: the reasoning from the removed comments (6.32 R4 / S2, 6.27e R1) moved into the loader's JSDoc and a new header block in the routes file, rather than a single line.
- (i) **Gates (AC7).**
  - `pnpm turbo run lint typecheck --filter=@twt/api`: 32/32 tasks.
  - The api unit suite (`vitest run tests/unit`): 90 files, 1191 passed and 1 skipped (`family-account-reach-fence`, `ground-inspection-note-marker-fence` included). The domain fence `ground-inspection-questionnaire-fence.test.ts`: 8/8.
  - Each spec run alone ("Test Files 1 passed (1)"): `ground-inspection-route-table` 1/1, `ground-inspection` 45/45, `…-questionnaire` 25/25, `…-discrepancy` 21/21, `…-required-routes` 5/5, `verifier-console-ground-inspection` 9/9.
  - **`pnpm ci:local`, exit 0: "ci:local PASSED — 41 job(s) green"**, at `54e20ad0`, on the story's container RECREATED fresh (`docker rm -f -v twt-6-27f-pg`, `postgres:16` on :5448, `pnpm --filter @twt/domain db:migrate`), with `DATABASE_URL` pointing at it. Integration: api 3583 passed + 1 skipped, domain 9104 + 1 skipped, jobs 2417. Unit: admin 2584, api 1243 (+ 2341 DB-skipped).
  - `openapi/v1.yaml` and everything under `packages/` and `apps/admin/` are unchanged since `f6011d6b` (`git diff f6011d6b -- openapi/v1.yaml packages apps/admin` is empty) (AC6 (b)).

### Completion Notes List

- **The binding lives in the loader (UB1).**
  - `resolveGroundInspectionAssignment` now refuses a visit whose own claim is not the URL's claim, compared through `ids.claimId`, with the SAME `404 ground_inspection.not_found` as a missing visit.
  - It does so before it stashes the row and before the conduct gate, on all eleven visit routes, including the certificate read that D3 did not name.
  - `requirePathClaim` and its six calls are gone.
  - The cost recorded in UB1 holds as built: a caller without the conduct grant who names a mismatched claim now gets a silent 404 and no `authz.denied` line (AC2 pins both halves).
- **Completeness is proved over the route table (UB2).**
  - The loader is tagged `GROUND_INSPECTION_VISIT_LOADER`.
  - The new hermetic spec selects every route under `…/ground-inspection/` by URL prefix and checks four things: set equality with the eleven, the tag, and the chain order by position (0 session guard, 1 the shared scope hook, 2 the loader, 3 the shared row gate).
- **One id form after the load (UB3, UB4).**
  - `loadAssignment` compares canonically and keeps its programming-error throw.
  - Every handler writes out `assignment.groundInspectionId` / `assignment.claimCaseId`: audit contexts, response bodies, log lines, error-constructor arguments and the photo storage key.
  - `schedule` audits `ids.claimId(claimCaseId)`.
- **No migration, no permission key, no error code (UB5), no contract / OpenAPI, admin or `packages/` change.**
- **Tests: 15 new legs, every one written RED-first.**
  - The route-table spec: 1.
  - `ground-inspection.spec.ts`: 11 (AC1, AC2, AC4 #1 #2+(d) #3 #4 #5 #6 #11, (c), (e)).
  - `ground-inspection-questionnaire.spec.ts`: 2 (#9 / #10, #7 (b)).
  - `ground-inspection-discrepancy.spec.ts`: 1 (#7 / #8).
  - Twins are always a second claim (Trap 6).
- **Deferred-work.** 6.27e-D1 and D3 each carry a dated "BUILT by 6.27f" line. They are not CLOSED until the row is `done`.

### File List

- `apps/api/src/modules/claims/claims.ground-inspection.routes.ts` (modified)
- `apps/api/src/modules/claims/claims.ground-inspection.handlers.ts` (modified)
- `apps/api/tests/integration/claims/ground-inspection-route-table.spec.ts` (new)
- `apps/api/tests/integration/claims/ground-inspection.spec.ts` (modified)
- `apps/api/tests/integration/claims/ground-inspection-questionnaire.spec.ts` (modified)
- `apps/api/tests/integration/claims/ground-inspection-discrepancy.spec.ts` (modified)
- `_bmad-output/implementation-artifacts/deferred-work.md` (modified)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (modified)
- `_bmad-output/implementation-artifacts/6-27f-ground-inspection-url-claim-binding-and-uuid-case.md` (this file)

## Change Log

| Date | Version | Description |
|---|---|---|
| 2026-11-29 | 1.0 | Created by `bmad-create-story 6.27f on worktree` from origin/main `f6011d6b`, after author-commit `2026-11-29-533` (`504b0755`) and its records (`a97acbd4`). Scope: 6.27e-D3 widened to the certificate read; 6.27e-D1 on all eleven routes; UB1–UB5 recommended. Status ready-for-dev. |
| 2026-11-30 | 1.1 | Validated (`bmad-create-story validate 6.27f on worktree`; three fresh-context verifiers; BigDev: "apply all findings"). Code pins re-read at `f6011d6b` (no `apps` / `packages` change since). Applied: AC4 (a) twins on a second claim (Trap 6 rewritten — the own-visit hide is per claim); AC4 (b) adds #7 / #8 and names the response field per route, with M12 / M13; AC4 (e) pins `read` (`-533` item 3, "every ground-inspection route"); Task 2.3 adds `:1127`, `:1150`, `:1334`, `:1335`, `:1376`, says REPLACE the three existing `const gid` lines, and gives the exact grep; AC3 selects by URL prefix and checks order by position; M4 / M5 corrected; AC1 (d) observable via a `signedReadUrl` spy; Task 0.0 `pnpm install`; Task 1.3 fixes the header's route count; UB1 states its cost (the lost `authz.denied` line); Task 0.2 records UB answers; D3's count restated as a time shift with one real omission; `-533` item 5 quoted and the trace's own addition labelled; families 3 / 9 / 12 said what each covers; the two inverted `⛔` sites fixed (AC5, Task 1.2), the ACs and Tasks put in plain words and the register declared; five pins corrected (`:132–296`, `:851`, `:163`, `:378–418`, the storage key's `claim/` segment). |
| 2026-11-30 | 1.2 | Dev complete (`bmad-dev-story`, code `54e20ad0`): the loader binds the claim on all eleven visit routes and every path id is read canonically; `requirePathClaim` removed; 15 new legs (RED first), 12 observable mutants RED (M11 not observable, as recorded); ci:local 41/41 on a freshly recreated container. Status in-progress → review. |
| 2026-11-30 | 1.3 | Code review (`bmad-code-review 6.27f on worktree, also rebase`) on the branch REBASED onto origin/main `f3a5cf3e` (56 commits; backup `backup/6-27f-pre-rebase-2026-11-30`): 0 decision-needed, 6 patch (all applied: R1–R3 doc comments and the mixed-case helper, R4 / R6 annotations, R5 the SHA map and the gates re-run on the rebased tip — `ci:local` 41/41 on a fresh postgres:16.16), 2 defer (6.27f-D1, D2), 10 dismissed; the patch diff reviewed by the three layers again. Status review → done. |
