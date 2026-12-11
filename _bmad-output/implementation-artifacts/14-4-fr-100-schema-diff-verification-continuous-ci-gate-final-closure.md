---
baseline_commit: 34f18d46
---

<!--
PINNED: `34f18d46` = `origin/main` (`git fetch origin` 2026-12-11, at authoring — Story 3.18 had just landed). Authored in its OWN worktree
`/Users/dev/Developer/projects/TWT/.claude/worktrees/14-4-fr-100-schema-diff-verification`, branch
`story/14-4-fr-100-schema-diff-verification-continuous-ci-gate-final-closure` (upstream UNSET — push with an explicit refspec). The main checkout
was ⛔ switched ([[feedback_commit_on_story_branch]], [[feedback_shared_tree_branch_switch]]); a peer session (`twt-a6`) and worktree
`13-3f-field-worker-joining-checklist` were live. Every claim below was traced at `34f18d46` on 2026-12-11 by read-only commands, and the live
GitHub facts (F3–F5) by `gh api` the same day. Re-locate by FUNCTION, ⛔ by line number.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): ⛔ NO Panel question.
Every open point below is the AUTHOR's (HOW to prove a claim, WHERE to record it) or is FOUND (what GitHub's history says). The one thing that
LOOKS like a Panel matter — "the gate did not run on CI for seven weeks" — is a FACT about the record, not a decision: it is written down as
found ([[feedback_record_unattested_no_backfill]]), never explained away and never back-filled.

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard.

NUMBERS (⛔ claimed by this file — "the next free AT THE COMMIT THAT TAKES IT"): ledger letter `2026-12-11s` (main holds `a`–`m`; the
`13-3f` worktree holds `n`–`r`, unlanded). This story mints ⛔ decision, ⛔ migration, ⛔ permission, ⛔ roster row. An ADR number is needed ONLY
if D5 = B (`<ADR>` — take the next free at that commit; the highest on main is `ADR-0047`).
-->

# Story 14.4: FR-100 Schema-Diff Verification — Continuous CI Gate Final Closure + Non-Additive Guard Invariant `[GOVERNANCE]`

Status: ready-for-dev

## Story

As Solo Builder closing Epic 14's FR-100 verification commitment,
I want the schema-diff CI gate (Story 1.16c) verified as holding across every v1 story — with the evidence recorded exactly as strong as it
is, and the non-additive guard invariant written down —
so that the FR-100 v1 non-add commitment is provably honored end-to-end, and v2 Durghatana Sahayata is a greenfield addition.

Epic source: `epics.md` Story 14.4 (`### Story 14.4:`). ⛔ Not rewritten here; the AC below RESTATES it with the facts found.

## 📜 Policy meaning (AI-10-1)

This story introduces or changes **no predicate that gates a member's access to a benefit** — it verifies a CI gate over source artifacts and
writes a record. (D2 changes what a CI *registry file* must contain; that governs repository contributors, ⛔ members.) The one member-terms
sentence the story protects: *"Nothing in the first version lets a member name a payout destination; the accident-assistance benefit, when it
comes, arrives as new things built beside the old ones, ⛔ by changing what members already have."* Checked against the Niyamavali: ⛔ no clause
touches it (FR-100 is PRD §4.15 / architecture §1.13, not a Niyamavali rule); result: nothing to reconcile.

## The sources this story builds on

| Source | What it gives |
|---|---|
| `_bmad-output/implementation-artifacts/1-16c-schema-diff-ci-gate.md` | The gate's contract (AC-1…AC-7), its 8 review deferrals, and the hand-off to this story (AC-6) |
| `scripts/schema-diff/{check.ts,lib.ts,lib.test.ts,README.md}` + `fr-100-non-add.yaml` | The gate as built; the registry (`allow: []`) |
| `docs/adr/ADR-0014-schema-diff-ci-gate.md` §6 | "1.16c installs; 14.4 closes" |
| `docs/adr/ADR-0047-github-actions-primary-gate-ci-local-advisory.md` + `scripts/land.sh` | How CI success is enforced at landing (since 2026-11-24) |
| `packages/domain/src/custom-fields/frozen-governance.ts` + migration `0095` + `scripts/custom-field-governance/` | The SECOND enforcement path for a `payout_destination*` name (tenant custom fields) |
| Sibling Story 14.5 (`benefit_mechanism` gate closure) and 14.7 (ADR / capability-bar ratification) | Joint invariant / the home of "extending the allowlist" |

## ⭐ THE INVARIANTS

1. **The record claims no more than the evidence shows.** "Ran on every PR" is a CI-history claim; "no commit ever carried a forbidden artifact" is
   a replay claim. They are DIFFERENT claims with different evidence; the research document states each separately and never lets one stand in for
   the other ([[feedback_closure_language_precision]], [[feedback_negative_claims_checkable_in_repo]]).
2. **⛔ Back-fill.** No CI run is reconstructed, no "ran" is inferred for a window that has no runs.
3. **A green gate proves only what it covers** ([[feedback_gate_scope_semantic_coverage]]). The final-state proof is therefore checked by a source
   INDEPENDENT of the gate's own regexes (Task 3).
4. **v1 schemas are frozen with respect to future-benefit additions** — the epic's commitment, carried here word for word (AC-4) and traced to what
   actually enforces each part; a part nothing enforces is SAID to be unenforced.
5. **⛔ New product surface.** No migration, no permission, no flag, no event type, no endpoint, no member copy.

## Found facts (traced 2026-12-11 at `34f18d46`)

**F1 — The gate is green now.** `pnpm schema:check` on `34f18d46`: registry v1, 0 allowlisted; scanned snapshot `0020_snapshot.json` + **236**
migration `.sql`, **443** files under `apps/api/src`, **240** under `packages/contracts/src`; "no FR-100 payout-destination artifacts found".

**F2 — ⚠ The drizzle snapshot the gate calls "authoritative" stopped at migration 0020.** `packages/domain/migrations/meta/` ends at
`0020_snapshot.json` (26 tables); migrations run to `0236`. **118** migration files numbered 0021 and above contain a `CREATE TABLE`, and none has a snapshot. So for
migrations 0021–0236 the gate's table/column coverage is ONLY its line-by-line SQL text scan — 1.16c's own review deferral ("`scanTables` misses
multiline `CREATE TABLE`") is therefore NOT a corner case but the sole coverage of every table created after 0020. The scan finds nothing today; the point is
that "the snapshot says so" is ⛔ evidence for those migrations. ⇒ Task 3's live-schema leg is load-bearing, not decoration.

**F3 — ⚠ GitHub has NO CI run of any workflow for 2026-06-11 … 2026-07-28.** `gh api repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28`
→ `total_count 0`, while **280** commits landed on `origin/main` in that window (`git log origin/main --since=2026-06-10 --until=2026-07-29`).
`ci.yml` has **569** recorded runs, the oldest 2026-06-08 (`story-1.1-bootstrap`), then a gap, then 2026-07-29 onward. PR #26 (this gate's own
introduction, merged 2026-06-16) has **0** status checks. The gate was added 2026-06-16 (`eb02a532`). ⇒ "ran continuously on every PR across
Epics 1–13" is **not provable from GitHub for the first ~6 weeks of the gate's life.** WHY the runs are absent (Actions disabled? runs deleted?
a different pipeline?) is ⛔ known — Task 1 records it as unknown unless a source answers it.
Log retention is 90 days (`actions/permissions/artifact-and-log-retention` → 90) but RUN and JOB metadata outlive it: the earliest present
run's jobs (2026-07-29) still list `schema-diff (FR-100 non-add guard)` — so per-run job conclusions ARE readable for every run that exists.

**F4 — `main` has ⛔ required status checks.** `branches/main/protection` carries no `required_status_checks` (linear history, no force-push,
enforce-admins). CI success at landing is enforced by `scripts/land.sh` (ADR-0047 cl.1, entered 2026-11-24): the PR's `ci.yml` run at the EXACT tip
SHA must be `success` with every job `success` or `skipped`. Before 2026-11-24 nothing forced a green CI at merge (the pre-push hook is the local
mirror, ADR-0017, 2026-06-20). ⚠ `land.sh` accepts a **skipped** job and a job that is **absent** — a deleted `schema-diff` job passes it.

**F5 — CI is skipped for docs-only changes by design** (`ci.yml` `on.*.paths`: `!*.md`, `!**/*.md`, `!_bmad-output/**`, `!docs/**`; BigDev
2026-10-12). Harmless to THIS gate: its scan roots (`packages/domain/migrations/*.sql` + `meta/*.json`, `apps/api/src/**/*.ts`,
`packages/contracts/src/**/*.ts`) and `fr-100-non-add.yaml` are all non-doc, so a change that could introduce an artifact always triggers CI.
Say "every PR that changes a non-doc file", ⛔ "every PR".

**F6 — The job is intact and unconditional.** `ci.yml` job `schema-diff`: `needs: install`, `timeout-minutes: 10`, steps `pnpm schema:test` then
`pnpm schema:check`; ⛔ `if:`, ⛔ `continue-on-error` anywhere in the file. Root `package.json` has `schema:check` / `schema:test`;
`scripts/ci-local.sh` runs `schema-diff`. ⛔ A test pins any of this (Decision D3).

**F7 — The registry accepts an allow entry with no rationale and no ADR.** `parseFr100Config` requires only `kind` and `artifact`; `rationale`
and `adr` are read as optional. The sibling `capability-bar.ts` REQUIRES both ("an entry without a rationale is an unattested expansion of the
bar"). So the epic's last AC ("extending the allowlist requires a trustee-attested ADR + capability-bar update per Story 14.7") is today
**unenforced mechanically**: `allow: [{ kind: table, artifact: payout_destinations }]` makes the gate green. (Decision D2.) Story 14.7 is
`backlog` — ⛔ built; do not cite it as if it were.

**F8 — A second path can carry the same name: tenant custom fields.** `epics.md:3605` once cited this gate as the thing that rejects a
`payout_destinations` custom field; that was wrong (a custom field is a JSONB key the gate never sees). Migration `0095` (a CHECK constraint
normalising the name) + `frozen-governance.ts` + CI job `custom-field-governance` are the real fence. The final-state proof must name BOTH
paths, or "no payout destination in v1" is half-true.

**F9 — Nothing outside the four scan roots carries an FR-100 artifact today.** Repo-wide (`*.ts *.tsx *.sql *.json *.yaml *.yml`, excluding
`node_modules`, `_bmad-output`, `docs`, `.claude`): the only matches are the gate, the registry, `ci.yml`, the custom-field fence and its
tests, and COMMENTS (`schema/claims.ts` "no payout_destination_id", `schema/index.ts`, `domain/src/index.ts`, `0095` comments). `openapi/v1.yaml`
and the app sources: ⛔ a match (the app-side hits are `apps/admin/tests/custom-fields-page.test.tsx` and
`apps/api/tests/integration/custom-fields/custom-fields.spec.ts` — tests of the F8 fence). `_daan` appears only in comments / the reserved-category note
(`schema/pools.ts`, `scripts/pool-support-category-invariant/lib.ts`) — ⛔ a `_daan_outcome` field anywhere.

**F10 — The 8 review deferrals of 1.16c are still the gate's known limits** (`scanEndpoints` scans every string literal; `scanZodSchemas` misses
`export default` / re-export forms; `scanTables` is single-line; template-literal paths not allow-listable by runtime value; column allow-key
format mismatch; `tsx` unpinned; cache; `*.test.ts` collected). F2 raises one of them (single-line `CREATE TABLE`) from "rare" to "the only
net for hand-written migrations".

## Build decisions — PROPOSED (BigDev answers at Task 0.2; ⭐ = recommended)

**D1 — How the "ran continuously" claim is evidenced, given F3.**
- ⭐ **A. Two legs, kept apart.** *Leg 1 — CI history:* for EVERY `ci.yml` run that exists (569 at authoring; re-count at the commit), the
  `schema-diff` job's conclusion, tabulated by period; every non-`success` listed with a disposition (the PR it belonged to and why it failed).
  *Leg 2 — historical replay* for the whole life of the gate AND before it: take every commit on `origin/main` that added or removed a line matching
  the four patterns in the scan roots (`git log -i -G'payout.?destination' …` for the three roots + `PayoutDestination` for contracts), run TODAY's
  pure scanners on the tree at each such commit, classify each hit. Because the gate is a whole-state invariant scan, a violation needs a commit
  that added it — the pickaxe set is complete. The window of F3 is declared "NOT attested by CI; attested by replay only".
- B. Record leg 1 only, state the gap, stop. Cheaper; leaves "no commit ever carried one" unproven for the 280-commit window.
- C. Reconstruct runs by re-running the gate at old commits and calling it CI history. ⛔ — that is a back-fill ([[feedback_record_unattested_no_backfill]]).

**D2 — Make `rationale` and `adr` REQUIRED on `allow` entries in `parseFr100Config` (F7).**
- ⭐ **A. Yes** — mirror `capability-bar.ts`: a missing/blank `rationale` or `adr` throws, naming the entry. `allow: []` today, so ⛔ behaviour
  change on the real registry. Honest limit, to be written into the README and the research doc: this makes the gate require a REFERENCE to an ADR,
  ⛔ proves the ADR is trustee-attested — that remains 14.7's / the Panel's. Two new unit legs (missing rationale throws; missing adr throws) and one
  that keeps the existing allow-list path green with both present.
- B. No code; record F7 as an observation and hand it to 14.7. Smaller; leaves the epic's last AC mechanically open until 14.7 lands.

**D3 — Pin that the gate cannot silently vanish (F4, F6).**
- ⭐ **A. Yes** — a small pin in `scripts/schema-diff/lib.test.ts` (or a sibling `ci-wiring.test.ts` in the same folder): `ci.yml` has a `schema-diff`
  job whose steps run `pnpm schema:test` and `pnpm schema:check`, carries ⛔ `if:` / `continue-on-error`; root `package.json` defines both scripts;
  `scripts/ci-local.sh` runs it. It must read the job's ACTUAL step block, not "the first occurrence of the string" — a comment quoting `pnpm
  schema:check` would retarget a naive pin ([[project_source_pin_first_occurrence_comment_trap]]); each pin leg is proven RED by a mutant before it is
  called proven ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). ⛔ A new CI job; the existing job runs the test.
- B. No pin; record in the research doc that "permanent" is a convention, not a check.

**D4 — Does the gate learn about `_daan_outcome` (epic AC "(b) adding `_daan_outcome` fields to v1 contribution events")?**
- ⭐ **A. No.** The AC states what v2 MUST NOT do; v1 carries ⛔ such field (F9); the reserved-category guard already lives at
  `scripts/pool-support-category-invariant`. Document the commitment (AC-4) and name the trigger: the story that activates `_daan` adds its own check.
- B. A fifth scanner / a registry pattern. ⛔ recommended — changes the registry shape (`fr-100-non-add.yaml` v1) of a ratified gate for a v2 concern,
  and has no v1 artifact to bite on (a gate with nothing to catch is green-and-useless, [[feedback_gate_scope_semantic_coverage]]).

**D5 — Where the architectural commitment (AC-4) lives.**
- ⭐ **A. The research document, plus a one-line ANNOTATION on architecture §1.13 Hook 2** pointing to it (the repo's convention: annotate, ⛔ rewrite).
  Architecture commits properties, ADRs record controls ([[feedback_architecture_vs_adr_boundary]]) — this IS a property.
- B. A new ADR (`<ADR>`): heavier, and amending ADR-0014 is ⛔ available if it is ratified — a ratified policy is superseded, never re-read
  ([[feedback_supersede_never_reinterpret]]). Pick B only if BigDev wants the commitment ratified as a control.

## Acceptance Criteria

**AC-1 — Final-state proof (epic AC 1, restated with the facts).**
**Given** Story 1.16c's gate and the FR-100 v1 non-add commitment
**When** the verification runs at the tip being landed
**Then** the research document `_bmad-output/research/fr-100-schema-diff-verification.md` records, with the command and its output for each:
(a) `pnpm schema:test` and `pnpm schema:check` green at a named SHA; (b) a **live-schema leg** — all migrations applied to a throwaway Postgres and
`information_schema` queried: zero tables named `payout_destination%`, zero columns named `payout_destination%` in any schema; (c) the repo-wide
static grep of F9 repeated, with every match classified (artifact / comment / the fence itself); (d) `openapi/v1.yaml` carries zero
`/payout-destinations*` path and zero `*PayoutDestination*` schema; (e) the runtime route table (`getCollectedRoutes`) has zero such route. Each
leg names what it can ⛔ see (e.g. (b) sees the database, not Zod).

**AC-2 — Continuity, said exactly (epic AC 1's "run continuously on every PR", under D1 = A).**
**Given** F3–F5
**When** the document states the gate's history
**Then** it carries Leg 1 (per-run `schema-diff` conclusions, grouped by period, every non-success explained) and Leg 2 (the replay table: commit,
what the match was, scanner verdict); it states in one paragraph that **2026-06-11 … 2026-07-28 has ⛔ CI record** (280 commits) and that for that
window the evidence is replay only; it states that `main` has ⛔ required status checks and that landing is guarded by `land.sh` since 2026-11-24;
it says "every PR that changes a non-doc file", ⛔ "every PR". The cause of the gap is stated as UNKNOWN unless a source answers it.

**AC-3 — Both paths (F8).**
**Given** a tenant can create custom fields
**When** the document states that v1 has no payout-destination surface
**Then** it names both enforcement paths — this gate, and migration `0095` + `frozen-governance` + the `custom-field-governance` job — and records
that the `custom-field-governance` job and its CHECK constraint are present at the tip (the job name, the constraint name, one passing run id).

**AC-4 — The non-additive guard invariant, documented and TRACED (epic AC 2).**
**Given** the epic's invariant
**When** it is written down (home per D5)
**Then** the text carries, verbatim from the epic: *FR-100 verification gates exist to ensure future benefit mechanisms can be introduced without
retroactively mutating v1 canonical event schemas, replay semantics, or lifecycle invariants* and the three prohibitions (a)–(c); and for each
v1 claim — Story 9.4 monotonic confirmation, Story 7.4 deterministic assignment, Story 4.6 rule-order determinism, "v1 replay semantics identical
post-v2" — a pointer to the test / gate that holds it **or the words "no test enforces this"**. ⛔ A claim is written as enforced without a named
enforcer found in the repo ([[feedback_trace_internal_state_never_cite_decision_text]]). Each prohibition ((a) `payout_destinations` columns on v1
tables, (b) `_daan_outcome` on v1 contribution events, (c) silent "compatible" columns that change replay) is marked: *mechanically guarded*,
*guarded for the name only*, or *convention only* — (b) and (c) are expected to be the latter; D4 = A says so.

**AC-5 — The gate stays, and extending it is governed (epic AC 3).**
**Given** the gate is a permanent governance gate
**When** the document closes
**Then** it records F6's wiring (job, scripts, `ci-local`) and, under D3 = A, the pin that makes it checkable; it records the allow-entry rule — an
entry needs `rationale` + `adr` (D2 = A: enforced as to presence; ⛔ as to ratification) — and says that "capability-bar update per Story 14.7" is
**not yet possible**: 14.7 is `backlog`. ⛔ A statement that 14.7 provides it.

**AC-6 — The 1.16c deferrals get a disposition, not a rebuild.**
**Given** F10
**When** the story closes
**Then** each of the 8 `1.16c` review deferrals is marked in `deferred-work.md` with one of: *still true, reachable at v1 (F2)* / *still true, v2-only* /
*no longer applies*, each with its trigger. The multiline-`CREATE TABLE` one is dispositioned against F2 and AC-1 (b) (the live-schema leg is the
compensating evidence). ⛔ A scanner is changed in this story to close one — if a false-negative is FOUND (a hit the live-schema leg sees and the
scanner missed), that is a finding to escalate with its own story, ⛔ a silent patch ([[feedback_gap_analysis_observational]]).

**AC-7 — Closure language and records.**
**Given** the closure verbs ([[feedback_closure_language_precision]])
**When** the records are written
**Then** `deferred-work.md`'s "Story 14.4 hand-off (recorded, NOT built here)" line (the 1.16c section) is **Closed by [edit]** only for what this
story produced; anything not produced is *Resolved via explicit deferral* with a trigger; `epics.md` gets a dated `⭐ LANDED` line AFTER landing,
⛔ before ([[feedback_record_unattested_no_backfill]]); the PR-template's 6-prompt budget is untouched.

**AC-8 — No product change.** No migration, no permission, no flag, no event type, no endpoint, no member copy, no `openapi/v1.yaml` change
(`pnpm contracts:check-openapi-determinism` stays green and `openapi/v1.yaml` byte-identical). D2 and D3 touch `scripts/schema-diff/` and its README only.

## Tasks / Subtasks

- [ ] **Task 0 — Preflight and decisions (BigDev)**
  - [ ] 0.1 `git fetch origin`; rebase this worktree if `origin/main` moved; re-derive the ledger letter (`s` → next free across every ref and every
    worktree's dirty `sprint-status.yaml`, [[project_rebase_ledger_conflict_separator]]); confirm the peer worktrees do not touch `scripts/schema-diff/`,
    `fr-100-non-add.yaml`, `ci.yml`'s `schema-diff` job.
  - [ ] 0.2 BigDev answers D1–D5 (⭐ recommended). Record the answers verbatim in this file (v1.1). ⛔ Build before they are recorded.
  - [ ] 0.3 Governance commits first: ⛔ none expected (no decision minted). If D5 = B, the ADR is a governance commit and lands first.
- [ ] **Task 1 — Leg 1: CI history (AC-2)** — script the per-run read (`gh api …/actions/workflows/ci.yml/runs` paginated, then `…/runs/{id}/jobs`
  for the `schema-diff` job; ~570 calls — mind the rate limit); keep the script OUT of the gates (a one-off under the scratchpad, its text pasted
  into the document's appendix); table by month; list non-success runs and look up each PR's reason; record the gap and any source for its cause.
- [ ] **Task 2 — Leg 2: replay (AC-2, D1 = A)** — pickaxe the candidate commits; for each, run the pure scanners (`scanTables/Columns/Endpoints/
  ZodSchemas`) on that commit's tree via `git show` (⛔ a checkout of the shared tree — use a throwaway worktree); classify; paste the table.
- [ ] **Task 3 — Final-state proof (AC-1, AC-3)** — (a) gate + tests; (b) throwaway Postgres, apply every migration, `information_schema` query (use a
  fresh DB, ⛔ `:5432` shell DATABASE_URL — [[project_prepush_hook_inherits_5432]]); (c) the F9 grep, every match classified; (d) the OpenAPI check;
  (e) the route table; plus the custom-field fence leg (AC-3).
- [ ] **Task 4 — The invariant, traced (AC-4)** — write the commitment; find an enforcer for each v1 claim (`grep` for the 9.4 / 7.4 / 4.6 determinism
  tests and the event-log immutability guard) or write "no test enforces this"; mark prohibitions (a)–(c).
- [ ] **Task 5 — D2 / D3 (only if answered A)** — `parseFr100Config` requires `rationale` + `adr` (+ 3 unit legs, each proven RED by a mutant);
  the wiring pin (+ a mutant per leg); README "Relationship to Story 14.4" updated to "closed — see the research document"; the ADR-0014 text is
  ⛔ edited (pointer lives in the README and the research doc).
- [ ] **Task 6 — Records (AC-6, AC-7)** — the 8 deferrals' dispositions; the "14.4 hand-off" closure; the annotation on architecture §1.13 Hook 2 (D5 = A);
  sprint row `backlog → ready-for-dev → … → done` at landing only; ledger line; the `epics.md` LANDED line AFTER landing.
- [ ] **Task 7 — Gates** — `pnpm schema:test`, `pnpm schema:check`, `pnpm turbo run lint typecheck test`, `pnpm contracts:check-openapi-determinism`,
  `pnpm ci:local`; if the PR carries ONLY docs/records, CI is skipped by design (F5) — `land.sh` handles a docs-only tip, say so in the PR.

## Dev Notes

### Traps

1. **"Green" is not "covered".** F2: the snapshot half of the gate has been blind since migration 0020. Never write "the snapshot confirms…" for a
   table created after it. The live-schema leg is the proof.
2. **Do not call the replay "CI history".** Two legs, two vocabularies.
3. **Rate limits and pagination.** `gh api` for 570 runs × jobs: page it, cache to a local file, do ⛔ re-fetch on a retry.
4. **A pin that matches a comment.** The gate's own source and `ci.yml` quote `pnpm schema:check` in comments; parse the job's steps.
5. **Throwaway database, throwaway worktree.** Never ALTER a shared table, never switch the shared tree ([[project_test_only_ddl_use_pg_temp_clone]]).
6. **The research directory is not scanned** (`_bmad-output/**` is excluded from the gate — it may carry the forbidden words by design).

### What this story does ⛔ do

⛔ Add a scanner, a registry pattern, a CI job, a migration, a permission, a flag, a member string. ⛔ Fix a scanner defect found on the way (escalate it).
⛔ Build 14.5 (`benefit_mechanism` closure) or 14.7 (ADR / capability-bar ratification). ⛔ Rewrite the epic.

### Sibling boundary (14.5)

14.4 and 14.5 are jointly load-bearing for the invariant (epic). Ownership split, so neither defers to the other: **14.4 owns the written commitment
(AC-4) and the schema-diff evidence; 14.5 owns the `benefit_mechanism` / `BENEFIT_MECHANISM_V1_ONLY` evidence and cites AC-4.** Review the pair
together ([[feedback_circular_deferral_between_sibling_stories]]).

### Project Structure Notes

Research output: `_bmad-output/research/` (flat; sibling files are `*-validation.md`). Gate: `scripts/schema-diff/` (repo-root tsx, ⛔ a turbo task).
Tests run via `pnpm schema:test` (⛔ discovered by `turbo run test`).

### References

`epics.md` Story 14.4 · `1-16c-schema-diff-ci-gate.md` AC-6 and "Review Findings" · `scripts/schema-diff/README.md` "Relationship to Story 14.4" ·
`docs/adr/ADR-0014`, `ADR-0017`, `ADR-0047` · `scripts/land.sh` · `.github/workflows/ci.yml` (`schema-diff`, `custom-field-governance`) ·
`packages/domain/src/custom-fields/frozen-governance.ts` · `packages/domain/migrations/0095_per-pariwar-custom-fields.sql` ·
`architecture.md` §1.13 Hook 2 · PRD §4.15 FR-100.

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5 (`claude-sonnet-5-5`) — story creation.

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-11 | Created by `bmad-create-story 14.4` on `story/14-4-fr-100-schema-diff-verification-continuous-ci-gate-final-closure` at `34f18d46`. Found: F2 (snapshot stops at 0020), F3 (no CI runs 2026-06-11…07-28, 280 commits), F4 (no required checks), F7 (allow entries need no ADR). D1–D5 proposed. |
