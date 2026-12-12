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
`13-3f` worktree holds `n`–`r`, unlanded); v1.1 took `2026-12-11t`; `u` was taken elsewhere, so v1.2 took `2026-12-11v`. This story mints ⛔ decision, ⛔ migration, ⛔ permission, ⛔ roster row. An ADR number is needed ONLY
if D5 = B (`<ADR>` — take the next free at that commit; the highest on main is `ADR-0047`).
-->

# Story 14.4: FR-100 Schema-Diff Verification — Continuous CI Gate Final Closure + Non-Additive Guard Invariant `[GOVERNANCE]`

Status: review

## Story

As Solo Builder closing Epic 14's FR-100 verification commitment,
I want the schema-diff CI gate (Story 1.16c) verified as holding across every v1 story — with the evidence recorded exactly as strong as it
is, and the non-additive guard invariant written down —
so that the FR-100 v1 non-add commitment is provably honored end-to-end, and v2 Durghatana Sahayata is a greenfield addition.

Epic source: `epics.md` Story 14.4 (`### Story 14.4:`). ⛔ Not rewritten here; the AC below RESTATES it with the facts found.

## 📜 Policy meaning (AI-10-1)

This story introduces or changes **no predicate that gates a member's access to a benefit** — it verifies a CI gate over source artifacts and
writes a record. (D2 changes what a CI *registry file* must contain; that governs repository contributors, ⛔ members.) The one member-terms
sentence the story protects: *"In the first version the trust pays a death claim only into the bank account given for that claim's nominee;
choosing a different kind of recipient — yourself, a hospital — comes only with the accident-assistance benefit, built as new things beside the
old ones, ⛔ by changing what members already have."* ⚠ ⛔ "nothing in v1 names a payout destination": v1 DOES record where a death claim is paid
(`claim_nominee_bank_accounts`, F11) — what Hook 2 forbids is a slot that CHOOSES the kind of recipient. Checked against the Niyamavali: ⛔ no clause
touches it (FR-100 is PRD §4.15 / architecture §1.13, not a Niyamavali rule); result: nothing to reconcile.

## The sources this story builds on

| Source | What it gives |
|---|---|
| `_bmad-output/implementation-artifacts/1-16c-schema-diff-ci-gate.md` | The gate's contract (AC-1…AC-7), its 8 review deferrals, and the hand-off to this story (AC-6) |
| `scripts/schema-diff/{check.ts,lib.ts,lib.test.ts,README.md}` + `fr-100-non-add.yaml` | The gate as built; the registry (`allow: []`) |
| `docs/adr/ADR-0014-schema-diff-ci-gate.md` §6 | "1.16c installs; 14.4 closes" |
| `docs/adr/ADR-0017-local-ci-mirror-merge-gate.md` (superseded, body byte-unchanged) + the sprint-status ledger | WHY GitHub has no runs for 2026-06-11…07-28 (provider suspension) and the trustee-ratified SUBSTITUTE record for that window: `ci:local` + pre-push, attested per story in the ledger (F3) |
| `docs/adr/ADR-0047-github-actions-primary-gate-ci-local-advisory.md` + `scripts/land.sh` | How CI success is enforced at landing (since 2026-11-24); Step 1 records the reverted 2026-07-30 reinstatement |
| `architecture.md` §1.13 Hook 2 | The SEVEN forbidden v1 surfaces (F13) and what "payout destination" means (F11) |
| `packages/domain/migrations/0056_claim-nominee-bank.sql` (`claim_nominee_bank_accounts`) | The v1 death-claim payment account — ⛔ a Hook-2 artifact, and the doc must say why (F11, AC-1 (f)) |
| `packages/domain/src/custom-fields/frozen-governance.ts` + migration `0095` + `scripts/custom-field-governance/` | The SECOND enforcement path for a `payout_destination*` name (tenant custom fields) |
| Sibling Story 14.5 (`benefit_mechanism` gate closure) and 14.7 (ADR / capability-bar ratification) | Joint invariant / the home of "extending the allowlist" |

## ⭐ THE INVARIANTS

1. **The record claims no more than the evidence shows.** Three sources, three vocabularies, ⛔ merged: *GitHub CI history* (provider-attested
   runs), *ratified local-gate attestation* (ADR-0017's `ci:local` + ledger — developer-attested), and *replay* (today's scanner on old trees —
   attested by nobody at the time). "Ran on every PR" is a claim about the first two; "no commit ever carried a forbidden artifact" is a replay
   claim. The research document states each separately and never lets one stand in for another ([[feedback_closure_language_precision]],
   [[feedback_negative_claims_checkable_in_repo]]).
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
`0020_snapshot.json` (26 tables); migrations run to `0236`. **119** migration files numbered 0021 and above contain a `CREATE TABLE`, and none has a snapshot. So for
migrations 0021–0236 the gate's table/column coverage is ONLY its line-by-line SQL text scan — 1.16c's own review deferral ("`scanTables` misses
multiline `CREATE TABLE`") is therefore NOT a corner case but the sole coverage of every table created after 0020. The scan finds nothing today; the point is
that "the snapshot says so" is ⛔ evidence for those migrations. ⇒ Task 3's live-schema leg is load-bearing, not decoration. (Today ⛔ migration
splits `CREATE TABLE` from its table name across lines — `grep -E '^\s*CREATE\s+TABLE\s*$'` → 0 — so the multiline miss is REACHABLE, ⛔ instantiated.)

**F3 — ⚠ GitHub has NO CI run of any workflow for 2026-06-11 … 2026-07-28.** `gh api repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28`
→ `total_count 0`, while **280** commits landed on `origin/main` in that window (`git log origin/main --since=2026-06-10 --until=2026-07-29`).
`ci.yml` has **569** recorded runs, the oldest 2026-06-08 (`story-1.1-bootstrap`), then a gap, then 2026-07-29 onward. PR #26 (this gate's own
introduction, merged 2026-06-16) has **0** status checks. The gate was added 2026-06-16 (`eb02a532`). ⇒ "ran continuously on every PR across
Epics 1–13" is **not provable from GitHub for the first ~6 weeks of the gate's life.**
**WHY is recorded, and a substitute record exists.** ADR-0017 Context: *"the GitHub Actions account was placed under review and all workflow runs
were suspended by the provider"*. **The suspension is HISTORY, ⛔ current:** GitHub Actions has run continuously since 2026-07-29 — 552 `ci.yml`
runs 2026-07-29 → 2026-12-11, in every month (Jul 12 · Aug 139 · Sep 69 · Oct 156 · Nov 107 · Dec 1–11 69; the 2026-12-11 `main` run `success`),
and has been the PRIMARY merge gate since 2026-11-24 (ADR-0047). (ADR-0047 Step 1's "reinstatement attempt (2026-07-30) was reverted" is the
earlier attempt to make the successor ADR — read off settings flags before runs had appeared — ⛔ a second stoppage; the runs above show none.)
Write the window as closed and past in every sentence. ADR-0017
(trustee-ratified 2026-06-21 as interim policy, superseded 2026-11-24) made `pnpm ci:local` (which runs `schema-diff`: `pnpm schema:test && pnpm
schema:check`) + `.githooks/pre-push` the **sanctioned merge gate**, with *"the sprint-status.yaml ledger … the per-story audit trail substitute for
a GitHub Actions run URL"* (§4); §3 back-attests Stories 1.11–1.17 green via `ci:local` on 2026-06-17 (ledger entry `2026-06-17a`). 121 of the 395
ledger entries dated 2026-06-11…07-31 mention `ci:local`. Its own stated limits (Consequences, quote them): *"developer-attested … rather than
provider-attested … a weaker trust signal"*, *"No immutable third-party log"*, and `--no-verify` bypasses it. ⇒ The window is "no PROVIDER record;
a ratified DEVELOPER-attested record per story" — ⛔ "no record".
Log retention is 90 days (`actions/permissions/artifact-and-log-retention` → 90) but RUN and JOB metadata outlive it: the earliest present
run's jobs (2026-07-29) still list `schema-diff (FR-100 non-add guard)` — so per-run job conclusions ARE readable for every run that exists.

**F4 — `main` has ⛔ required status checks.** `branches/main/protection` carries no `required_status_checks` (linear history, no force-push,
enforce-admins). CI success at landing is enforced by `scripts/land.sh` (ADR-0047 cl.1, entered 2026-11-24): the PR's `ci.yml` run at the EXACT tip
SHA must be `success` with every job `success` or `skipped`. Before that, from 2026-06-20 to 2026-11-24, the merge gate was the pre-push hook
running `ci:local` (ADR-0017 — enforced at PUSH, bypassable by `--no-verify`, attested in the ledger); ⛔ GitHub CI result was required at merge in
that period, even after runs reappeared on 2026-07-29. ⚠ `land.sh` accepts a **skipped** job and a job that is **absent** — a deleted `schema-diff`
job passes it.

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

**F8 — A second path can carry the same name: tenant custom fields.** `epics.md` (Story 10.12's AC, "adding a `payout_destinations` field is
rejected by Story 1.16c CI gate" — line 5861 at `34f18d46`; `ci.yml`'s comment still says `:3605`, stale) cites this gate as the thing that rejects a
`payout_destinations` custom field; that is wrong (a custom field is a JSONB key the gate never sees). Migration `0095` (a CHECK constraint
normalising the name) + `frozen-governance.ts` + CI job `custom-field-governance` are the real fence. The final-state proof must name BOTH
paths, or "no payout destination in v1" is half-true.

**F9 — Nothing outside the four scan roots carries an FR-100 artifact today.** Repo-wide (`*.ts *.tsx *.sql *.json *.yaml *.yml`, excluding
`node_modules`, `_bmad-output`, `docs`, `.claude`; `git grep -i -e '_daan_outcome' -e 'payout.\?destination'` with `:(exclude)` pathspecs):
22 files — the gate, the registry, `ci.yml`, the custom-field fence and its tests (`custom-fields/{errors,types,frozen-governance}.ts`,
`scripts/custom-field-governance/*`, `packages/contracts/tests/custom-fields.test.ts`, the domain fence tests), and COMMENTS (`schema/claims.ts`
"no payout_destination_id", `schema/index.ts`, `domain/src/index.ts`, `0095` comments, `custom-fields/types.ts:77`). `openapi/v1.yaml` and the app
SOURCES: ⛔ a match. App-side TEST hits are FOUR, of two kinds: the F8 fence (`apps/admin/tests/custom-fields-page.test.tsx`,
`apps/api/tests/integration/custom-fields/custom-fields.spec.ts`) and ⚠ the v1 death-claim bank account described in prose as "payout destinations"
(`apps/admin/tests/nominee-name-check-panel.test.tsx:427` comment; `apps/api/tests/integration/claims/nominee-bank-helpline.spec.ts:624` comment and
`:673` test name — see F11). `_daan` appears only in comments / the reserved-category note (`schema/pools.ts`,
`scripts/pool-support-category-invariant/lib.ts`) — ⛔ a `_daan_outcome` field anywhere.

**F10 — The 8 review deferrals of 1.16c are still the gate's known limits** (`scanEndpoints` scans every string literal; `scanZodSchemas` misses
`export default` / re-export forms; `scanTables` is single-line; template-literal paths not allow-listable by runtime value; column allow-key
format mismatch; `tsx` unpinned; cache; `*.test.ts` collected). F2 raises one of them (single-line `CREATE TABLE`) from "rare" to "the only
net for hand-written migrations". Re-check each at the tip before dispositioning (e.g. root `package.json` now pins `"tsx": "4.19.0"` — D6 may
"no longer apply"); and the scanner itself changed after 1.16c (Story 10.12 added `scannableDdl`: comments and plain string literals are masked).

**F11 — ⚠ v1 DOES record where a death claim is paid; that is ⛔ a Hook-2 artifact, and the record must say why.** `claim_nominee_bank_accounts`
(migration `0056`: `claim_case_id`, `account_rank`, encrypted holder / number / IFSC, `bank_name`, …) holds the nominee's bank account(s) for a death
claim, and a helpline route corrects them (the spec's own words: "write payout destinations onto … claim"). Architecture §1.13 Hook 2 reserves
something narrower: *"a future capability identifying where trust-paid assistance may be disbursed (`member`, `nominee`, `hospital`, future
types)"* — a destination-TYPE slot. The v1 table has one fixed recipient (the claim's nominee), ⛔ type discriminator, ⛔ member-chosen recipient.
A live-schema query for `payout_destination%` returning zero proves the NAME is absent, ⛔ the concept — so "v1 has zero payout-destination
surface" is true only with this distinction written next to it ([[feedback_gate_scope_semantic_coverage]]). A later column such as
`destination_type` / `recipient_kind` on that table would be exactly prohibition (a)/(c) under another name — which no gate catches.

**F12 — Three un-ratified files already assert the claim F3 refutes; one ratified file does too.** `scripts/schema-diff/README.md:98` (*"it runs
continuously on every PR across Epics 1-13"*), the header comment of `fr-100-non-add.yaml` (*"it ran on every PR across Epics 1-13"*), and the
`deferred-work.md` "Story 14.4 hand-off" line (*"it runs continuously on every PR across Epics 1-13"*). ADR-0014 §6 (status **ratified**) says the
same. ⚠ `fr-100-non-add.yaml` is READ by two other consumers — `packages/domain/src/custom-fields/frozen-governance.ts` at runtime (fails open to its
static list) and `scripts/custom-field-governance` leg (a) (`patterns.forbidden_column`) — so an edit there touches comments ONLY; `patterns:` and
`allow:` stay byte-identical.

**F13 — Hook 2 forbids SEVEN v1 surfaces; the gate scans four.** Hook 2: table; `payout_destination_id` column on any v1 entity; API endpoint; Zod
schema; **validator**; **OpenAPI route**; **admin/member UI surface**. The gate scans table / column / endpoint (route literals in `apps/api/src`) /
Zod (export names in `packages/contracts/src`). Validators outside `packages/contracts/src`, OpenAPI and UI are seen only by AC-1 (c)'s grep and
(d)'s OpenAPI check — the document must say so, per kind.

## ✅ Decisions — ANSWERED (BigDev, 2026-12-11, Task 0.2)

| | Answer (verbatim option chosen) | Build consequence |
|---|---|---|
| D1 | **"Three legs (Recommended)"** | Tasks 1, 1b and 2 all run; AC-2's three sections |
| D2 | **"Yes, require both (Recommended)"** | Task 5: `parseFr100Config` requires `rationale` + `adr` (+ 3 mutant-proven legs) |
| D3 | **"Yes, add the pin (Recommended)"** | Task 5: the CI-wiring pin (+ a mutant per leg) |
| D4 | **"No, document only (Recommended)"** | ⛔ scanner; prohibition (b) marked *convention only* with its trigger |
| D5 | **"Research doc + arch note (Recommended)"** | ⛔ ADR (no `<ADR>` number claimed); Task 6 adds the one-line annotation on architecture §1.13 Hook 2 |

Context BigDev confirmed while answering: the GitHub Actions suspension is HISTORY — Actions has run continuously since 2026-07-29 and is the
primary gate since 2026-11-24 (F3). ⛔ Panel question; ⛔ decision-log entry minted (all five are build decisions, §0 GATE).

## Build decisions — as PROPOSED (kept for the record; ⭐ = recommended)

**D1 — How the "ran continuously" claim is evidenced, given F3.**
- ⭐ **A. Three legs, kept apart.**
  *Leg 1 — GitHub CI history (provider-attested):* for EVERY `ci.yml` run that exists (569 at authoring; re-count at the commit), the
  `schema-diff` job's conclusion, tabulated by period; every non-`success` listed with a disposition (the PR it belonged to and why it failed).
  *Leg 1b — ratified local-gate attestation (developer-attested, ADR-0017):* for each story merged 2026-06-16…2026-07-28 (the gate's life inside the
  F3 window), the ledger entry that attests `ci:local` green, quoted by its `# last_updated:` id; ADR-0017 §3's back-attestation of 1.11–1.17
  (`2026-06-17a`) quoted as such; a story with ⛔ such entry is listed as **un-attested** ⛔ filled in. ADR-0017's own limits quoted beside the table.
  *Leg 2 — historical replay (attested by nobody at the time):* for the whole life of the gate AND before it, take every commit on `origin/main`
  that added or removed a line matching the patterns in the scan roots (`git log -m -i -G'payout.?destination' -- <roots>` — the case-insensitive
  regex covers `payout_destination*`, `/payout-destinations*` and `PayoutDestination`), run TODAY's pure scanners on the tree at each such commit,
  classify each hit. Because the gate is a whole-state invariant scan, a violation needs a commit that added it, so the pickaxe set is complete —
  ⚠ ONLY with `-m`: `main` carries 126 merge commits and `git log -G` skips merge diffs by default, so a line introduced in a conflict resolution
  would be invisible. Say in the doc that the replay runs today's scanner (post-10.12 masking, F10), ⛔ the one that ran then.
  The F3 window is declared "⛔ provider record; ratified developer attestation per story (Leg 1b); replay (Leg 2)".
- B. Legs 1 and 1b only, state the gap, stop. Cheaper; leaves "no commit ever carried one" unproven beyond what the ledger attests.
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
static grep of F9 repeated, with every match classified (artifact / comment / the fence itself / the v1 death-claim account of F11); (d)
`openapi/v1.yaml` carries zero `/payout-destinations*` path and zero `*PayoutDestination*` schema; (e) the runtime route table
(`getCollectedRoutes`) has zero such route; (f) **the v1 disbursement path, named and distinguished** (F11): `claim_nominee_bank_accounts` exists, its
recipient is fixed to the claim's nominee, it carries ⛔ destination-type / recipient-kind column (the live `information_schema` column list pasted
as evidence), and the document says in one sentence why it is ⛔ the slot Hook 2 reserves. Each leg names what it can ⛔ see (e.g. (b) sees the
database, not Zod); and a table maps each of Hook 2's SEVEN surfaces (F13) to the leg(s) that see it — a surface seen only by the grep is said to be.

**AC-2 — Continuity, said exactly (epic AC 1's "run continuously on every PR", under D1 = A).**
**Given** F3–F5
**When** the document states the gate's history
**Then** it carries three separately headed sections, ⛔ merged into one table:
- **Leg 1 — GitHub CI history:** per-run `schema-diff` conclusions, grouped by period, every non-success explained.
- **Leg 1b — ratified local-gate attestation:** per story in the F3 window, the ledger entry id attesting `ci:local` green, or **un-attested**.
- **Leg 2 — replay:** commit, what the match was, scanner verdict.

and states in one paragraph that **2026-06-11 … 2026-07-28 has ⛔ provider record** (280 commits), quoting ADR-0017's cause (provider suspension, ENDED —
Actions has run continuously since 2026-07-29 and is the primary gate since 2026-11-24), and that for that window the evidence is Leg 1b (developer-attested, ADR-0017's limits quoted)
plus Leg 2; it states the merge-gate history — pre-push `ci:local` (ADR-0017) 2026-06-20 → 2026-11-24, `land.sh` (ADR-0047) since — and that `main`
has ⛔ required status checks; it says "every PR that changes a non-doc file", ⛔ "every PR".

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
**not yet possible**: 14.7 is `backlog`. ⛔ A statement that 14.7 provides it. The F12 assertions are corrected where they are un-ratified —
`scripts/schema-diff/README.md` and the `fr-100-non-add.yaml` header COMMENT say what the evidence shows and point to the research document (yaml:
`patterns:` / `allow:` byte-identical); the `deferred-work.md` hand-off line is dispositioned under AC-7 — and ADR-0014 §6 (ratified) stays
byte-unchanged, quoted in the research document with the finding beside it ([[feedback_supersede_never_reinterpret]]).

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
(`pnpm contracts:check-openapi-determinism` stays green and `openapi/v1.yaml` byte-identical). D2 and D3 touch `scripts/schema-diff/` and its README
only; the F12 correction touches `fr-100-non-add.yaml` comments only.

## Tasks / Subtasks

- [x] **Task 0 — Preflight and decisions (BigDev)**
  - [x] 0.1 `git fetch origin`; rebase this worktree if `origin/main` moved; re-derive the ledger letter (`s` → next free across every ref and every
    worktree's dirty `sprint-status.yaml`, [[project_rebase_ledger_conflict_separator]]); confirm the peer worktrees do not touch `scripts/schema-diff/`,
    `fr-100-non-add.yaml`, `ci.yml`'s `schema-diff` job. — DONE 2026-12-12 (v1.3): rebased onto `2feff700` (13.3f LANDED); ledger letters
    `s`/`t`/`v` RELABELLED `aa`/`ab`/`ac`; no live peer worktree; no unmerged branch touches the `schema-diff` job (see Debug Log).
  - [x] 0.2 BigDev answers D1–D5 (⭐ recommended). Record the answers verbatim in this file. ⛔ Build before they are recorded. — DONE 2026-12-11
    (v1.2): all five ⭐ (see "Decisions — ANSWERED").
  - [x] 0.3 Governance commits first: none (no decision minted; D5 = A, so no ADR).
- [x] **Task 1 — Leg 1: CI history (AC-2)** — script the per-run read (`gh api …/actions/workflows/ci.yml/runs` paginated, then `…/runs/{id}/jobs`
  for the `schema-diff` job; ~570 calls — mind the rate limit); keep the script OUT of the gates (a one-off under the scratchpad, its text pasted
  into the document's appendix); table by month; list non-success runs and look up each PR's reason; record the gap and its cause as ADR-0017 /
  ADR-0047 state it (quoted, F3). — DONE: 573 runs / 556 with the job: success 549, cancelled 7 (each superseded by a newer push
  within ≤1 min), failure 0 on any attempt. ⚠ FOUND a second no-run day, 2026-07-30 (PRs #151/#153/#154) — research doc §3, N1.
- [x] **Task 1b — Leg 1b: ledger attestation (AC-2)** — list the stories merged 2026-06-16…2026-07-28 (`git log origin/main` in that window, by story
  key); for each, find its ledger entry attesting `ci:local` (grep `sprint-status.yaml` for the story key + `ci:local`; quote the `# last_updated:`
  id); quote ADR-0017 §3 for 1.11–1.17; mark the rest **un-attested**, ⛔ inferred. Read the ledger by grep, ⛔ whole (≈2.7 MB). — DONE:
  105 story merges: 55 ALL · 33 GATES · 13 UN-ATTESTED · 3 BACK · 1 AMBIGUOUS. ⚠ ADR-0017's cited entries (`17a`/`17b`) do not hold the
  reconciliation; commit `480128e3` + the `2026-06-20` retro entry do (N2).
- [x] **Task 2 — Leg 2: replay (AC-2, D1 = A)** — pickaxe the candidate commits with `git log -m -i -G'payout.?destination' origin/main -- <roots>`
  (⚠ `-m` — see D1); for each, run the pure scanners (`scanTables/Columns/Endpoints/ZodSchemas`) on that commit's tree via `git show`
  (⛔ a checkout of the shared tree — use a throwaway worktree); classify; paste the table; say it is today's scanner. — DONE via
  `git show` (no checkout): one candidate (`3ff6d812`, 0095's comments); 6 trees, 0 findings; control (`member_id`) 310 hits.
- [x] **Task 3 — Final-state proof (AC-1, AC-3)** — (a) gate + tests; (b) throwaway Postgres: `createdb` a fresh database on the `twt-test-pg`
  container (`:5433`, see `scripts/ci-local.sh` header; create it as the container's superuser if `twt_dev_app` lacks CREATEDB), then
  `DATABASE_URL=<that db> pnpm db:migrate`, then the `information_schema` queries (⛔ the `:5432` shell DATABASE_URL —
  [[project_prepush_hook_inherits_5432]]; drop the database after); (c) the F9 grep, every match classified; (d) the OpenAPI check; (e) the route
  table — reuse the walk in `apps/api/tests/integration/partner-boundary.spec.ts` (`collectRoutes` + `getCollectedRoutes` from
  `apps/api/src/route-registry.ts`), ⛔ a new boot harness; (f) the F11 leg (`claim_nominee_bank_accounts` columns from the same live DB); the
  Hook-2 seven-surface table (F13); plus the custom-field fence leg (AC-3). — DONE (own fresh container `twt-14-4-pg` :5487 rather than
  a db on the shared `twt-test-pg`): 236 migrations; 0 tables / 0 columns `payout_destination%`; 742 routes, 0 hits; OpenAPI 0; grep 22
  files, 0 artifacts; `claim_nominee_bank_accounts` 14 columns, no type column; `…_frozen_key_ck` live; run `48826316331`.
- [x] **Task 4 — The invariant, traced (AC-4)** — write the commitment; find an enforcer for each v1 claim (`grep` for the 9.4 / 7.4 / 4.6 determinism
  tests and the event-log immutability guard) or write "no test enforces this"; mark prohibitions (a)–(c). — DONE: 9.4 and 7.4 have
  named enforcers (7.4 a cross-version frozen-vector pin); 4.6 within-build only; "replay identical post-v2": no test enforces this.
- [x] **Task 5 — D2 / D3 (only if answered A)** — `parseFr100Config` requires `rationale` + `adr` (+ 3 unit legs, each proven RED by a mutant);
  the wiring pin (+ a mutant per leg); the `AllowEntry` JSDoc in `lib.ts` says "required as to presence, ⛔ as to ratification"; README
  "Relationship to Story 14.4" updated to "closed — see the research document". Independent of D2/D3: correct the F12 assertions in the README and
  the `fr-100-non-add.yaml` header comment (comments only — verify with `git diff` that ⛔ line under `patterns:` / `allow:` changed, and that
  `pnpm custom-field:check` stays green); the ADR-0014 text is ⛔ edited (pointer lives in the README and the research doc). — DONE
  `784c6683` + `93f7cb23`: D2 4 legs / 6 mutants killed; D3 4 legs / 11 mutants killed; README + yaml comments; patterns/allow byte-identical.
- [x] **Task 6 — Records (AC-6, AC-7)** — the 8 deferrals' dispositions; the "14.4 hand-off" closure; the annotation on architecture §1.13 Hook 2 (D5 = A);
  sprint row `backlog → ready-for-dev → … → done` at landing only; ledger line; the `epics.md` LANDED line AFTER landing. — DONE for
  this stage: 8 dispositions in place + the hand-off closure; new section (N1, N2, N4, N5, S1, S2); Hook 2 annotation; ledger
  `2026-12-12a`; row → review. ⛔ `done` / ⛔ `epics.md` LANDED line — those wait for landing (AC-7).
- [x] **Task 7 — Gates** — `pnpm schema:test`, `pnpm schema:check`, `pnpm turbo run lint typecheck test`, `pnpm contracts:check-openapi-determinism`,
  `pnpm ci:local`; if the PR carries ONLY docs/records, CI is skipped by design (F5) — `land.sh` handles a docs-only tip, say so in the PR.
  — RAN: `pnpm ci:local` at `784c6683` on a FRESH container (`twt-14-4-pg` :5487, 236 migrations from empty): **41 / 42 green**, incl.
  `schema-diff`, `custom-field-governance`, `contracts-determinism`, lint, typecheck, build, `integration-tests`. **RED: `test (unit)`** —
  two `@twt/mobile` specs (`field-worker-people-render.test.ts` [hi] seven-steps leg; `peer-questionnaire-render.test.ts` R4, 5 s timeout).
  This branch changes 0 files under `apps/mobile`; both specs pass in isolation (2 runs, 128/128) and the whole `@twt/mobile` suite passes
  standalone (3524/3524); `field-worker-people-render.test.ts` is also red on `main`'s own GitHub run `48831814725` at `2feff700`.
  Recorded as passing-in-isolation, ⛔ "proven innocent". `schema:test` 35/35 + `schema:check` + `custom-field:check` re-run green at
  `93f7cb23`. The PR is NOT docs-only (it changes `scripts/schema-diff/*`), so `ci.yml` WILL run on it.

## Dev Notes

### Traps

1. **"Green" is not "covered".** F2: the snapshot half of the gate has been blind since migration 0020. Never write "the snapshot confirms…" for a
   table created after it. The live-schema leg is the proof.
2. **Do not call the replay "CI history".** Two legs, two vocabularies.
3. **Rate limits and pagination.** `gh api` for 570 runs × jobs: page it, cache to a local file, do ⛔ re-fetch on a retry.
4. **A pin that matches a comment.** The gate's own source and `ci.yml` quote `pnpm schema:check` in comments; parse the job's steps.
5. **Throwaway database, throwaway worktree.** Never ALTER a shared table, never switch the shared tree ([[project_test_only_ddl_use_pg_temp_clone]]).
6. **The research directory is not scanned** (`_bmad-output/**` is excluded from the gate — it may carry the forbidden words by design).
7. **"No record" vs "no provider record".** The F3 window HAS a ratified record (ADR-0017 ledger attestation). Never write "no CI record" or
   "cause unknown" — both are refuted by ADR-0017, which this story cites.
8. **Name-zero is not concept-zero.** `payout_destination%` → 0 rows is true while `claim_nominee_bank_accounts` exists (F11). Every "zero
   payout-destination surface" sentence carries the F11 distinction beside it.
9. **`git log -G` without `-m` skips merge diffs** (126 merges on `main`). The replay's completeness argument holds only with `-m`.
10. **`fr-100-non-add.yaml` has three readers** (this gate, `custom-field-governance`, `frozen-governance.ts` at runtime). Comment edits only.

### What this story does ⛔ do

⛔ Add a scanner, a registry pattern, a CI job, a migration, a permission, a flag, a member string. ⛔ Fix a scanner defect found on the way (escalate it).
⛔ Build 14.5 (`benefit_mechanism` closure) or 14.7 (ADR / capability-bar ratification). ⛔ Rewrite the epic.

### Sibling boundary (14.5)

14.4 and 14.5 are jointly load-bearing for the invariant (epic). Ownership split, so neither defers to the other: **14.4 owns the written commitment
(AC-4) and the schema-diff evidence; 14.5 owns the `benefit_mechanism` / `BENEFIT_MECHANISM_V1_ONLY` evidence and cites AC-4.** Review the pair
together ([[feedback_circular_deferral_between_sibling_stories]]).

### Project Structure Notes

Research output: `_bmad-output/research/fr-100-schema-diff-verification.md` (the epic names the path; the folder mixes top-level `*.md` files
with `*-protocol/` and `*-evidence/` subfolders — an appendix too large to inline may go in `fr-100-schema-diff-verification-evidence/`). Gate: `scripts/schema-diff/` (repo-root tsx, ⛔ a turbo task).
Tests run via `pnpm schema:test` (⛔ discovered by `turbo run test`).

### References

`epics.md` Story 14.4 · `1-16c-schema-diff-ci-gate.md` AC-6 and "Review Findings" · `scripts/schema-diff/README.md` "Relationship to Story 14.4" ·
`docs/adr/ADR-0014` (§6), `ADR-0017` (Context, §3, §4, Consequences), `ADR-0047` (Step 1) · `scripts/land.sh` · `scripts/ci-local.sh` ·
`packages/domain/migrations/0056_claim-nominee-bank.sql` · `apps/api/src/route-registry.ts` + `apps/api/tests/integration/partner-boundary.spec.ts` · `.github/workflows/ci.yml` (`schema-diff`, `custom-field-governance`) ·
`packages/domain/src/custom-fields/frozen-governance.ts` · `packages/domain/migrations/0095_per-pariwar-custom-fields.sql` ·
`architecture.md` §1.13 Hook 2 · PRD §4.15 FR-100.

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5 (`claude-sonnet-5-5`) — story creation.
Claude Opus 5.5 (`claude-opus-5-5`) — `bmad-dev-story 14.4` (2026-12-12).

### Debug Log References

- Rebase (Task 0.1): backup `backup/14-4-pre-rebase-2026-12-12`; per-file `-U0` changed-line sets vs `origin/main` identical to the
  pre-rebase diff; sprint-status parses (340 rows). `baseline_commit: 34f18d46` kept (frontmatter rule: never overwrite).
- ⚠ My own errors, caught and fixed before any record used them: (1) zsh does not word-split `$R`, so a pickaxe over three roots passed ONE
  non-existent path and returned 0 — re-run with an array (the story's `-G` command is correct; basic and extended regex return the same set);
  (2) ledger entries span many `#   …` lines and there is a second (folded) ledger — the first Leg 1b pass read first lines only and
  mislabelled ~34 merges un-attested; (3) the bare row-key form `(10-6-…:` was missed (no verdict in the window changed); (4) a retrospective
  commit naming "AI-6-1..6-5" was counted as story AI-6-1 (UN-ATTESTED 14 → 13). Each is fixed in the evidence scripts.
- `main`'s newest run at `2feff700` (`48831814725`) is RED on one `test`-job spec outside this story
  (`apps/mobile/tests/unit/field-worker-people-render.test.ts`, 13.3f CR-P1 — asserts `writtenAt 2026-12-11T18:29Z` = 23:59 IST, looks like a
  date-boundary flake). ⛔ Touched here; it matters at landing (`land.sh` check 5 is advisory).
- `ci.yml`/`package.json`/`ci-local.sh` were mutated only by `run_mutants.py`, which restores and byte-verifies after every mutant.
- Temporary route-table spec `apps/api/tests/integration/zz-14-4-route-table.tmp.spec.ts` — created, run once, deleted (never committed).

### Completion Notes List

- **Research document** `_bmad-output/research/fr-100-schema-diff-verification.md` + `…-evidence/` (CSV of all 573 runs, the Leg 1b table,
  replay, live schema, route table, gate output, every one-off script). Three legs kept apart; §0 says the answer in plain words.
- **Findings raised (recorded, ⛔ fixed — research doc §7, deferred-work 14.4-N*/S*):** N1 second no-CI day 2026-07-30 (PRs #151/#153/#154 —
  corrects F3); N2 ADR-0017's cited ledger entries do not hold the 1.11–1.17 reconciliation; N3 13 un-attested story merges (5 touch scan
  roots); N4 `land.sh` accepts an absent job; N5 trigger filter + validators/OpenAPI/UI/concept-under-another-name unseen by any gate; N6
  snapshot stale since 0020; S1/S2 stale comments in `capability-bar.ts:136` and `ci.yml` (outside AC-8's file scope).
- **D2** (`784c6683`): `parseFr100Config` requires `rationale` + `adr` (missing or blank → throws naming the entry); presence only. 4 legs RED
  first (3 failed before the change; the keep-open leg passes by design); 6 mutants, each killed by its leg.
- **D3** (`784c6683`): `scripts/schema-diff/ci-wiring.test.ts` — YAML-parsed job steps, no `if:`/`continue-on-error`, `package.json` scripts,
  `ci-local.sh` line. 11 mutants (incl. a step removed while the header comment still quotes it, and the `ci-local.sh` line commented out
  with its text left), each killed.
- **F12** corrected in the README and the registry header comment (`784c6683`, `93f7cb23` adds the 07-30 day); `patterns:`/`allow:`
  byte-identical; ADR-0014 §6 untouched, quoted with its finding.
- **AC-8:** outside `_bmad-output/`, only `scripts/schema-diff/*` and `fr-100-non-add.yaml` comments changed; `openapi/v1.yaml` 0 diff lines.
- Story branch only; ⛔ pushed.

### File List

- `scripts/schema-diff/lib.ts` (modified — D2)
- `scripts/schema-diff/lib.test.ts` (modified — D2 legs)
- `scripts/schema-diff/ci-wiring.test.ts` (new — D3)
- `scripts/schema-diff/README.md` (modified — D3 note, D2 rule, F12 correction)
- `fr-100-non-add.yaml` (modified — header comment only)
- `_bmad-output/research/fr-100-schema-diff-verification.md` (new)
- `_bmad-output/research/fr-100-schema-diff-verification-evidence/` (new — `gate-at-tip.txt`, `live-schema.txt`, `route-table.txt`,
  `leg1-ci-runs.csv`, `leg1b-ledger-attestation.md`, `leg2-replay.txt`, `scripts/{fetch_leg1,analyze_leg1,leg1b,entries,final,run_mutants}.py`,
  `scripts/replay.ts`, `scripts/{d2,d3}.json`)
- `_bmad-output/implementation-artifacts/deferred-work.md` (modified — 14.4 section; 1.16c dispositions + hand-off closure in place)
- `_bmad-output/planning-artifacts/architecture.md` (modified — §1.13 Hook 2 annotation)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (modified — row, ledger `2026-12-11aa/ab/ac` relabel, `2026-12-12a`)
- `_bmad-output/implementation-artifacts/14-4-fr-100-schema-diff-verification-continuous-ci-gate-final-closure.md` (this file)

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-11 | Created by `bmad-create-story 14.4` on `story/14-4-fr-100-schema-diff-verification-continuous-ci-gate-final-closure` at `34f18d46`. Found: F2 (snapshot stops at 0020), F3 (no CI runs 2026-06-11…07-28, 280 commits), F4 (no required checks), F7 (allow entries need no ADR). D1–D5 proposed. |
| v1.1 | 2026-12-11 | Validated (`bmad-create-story validate 14-4`) at `96615420`; all fixes applied. F3: the gap's cause IS recorded (ADR-0017 provider suspension — ENDED: Actions has run continuously since 2026-07-29, 552 `ci.yml` runs to 2026-12-11, primary gate since 2026-11-24) and a ratified developer-attested record exists (ADR-0017 ledger) → D1-A becomes three legs (+ Leg 1b, Task 1b), AC-2 rewritten. F4: pre-push `ci:local` was the merge gate 06-20 → 11-24. Policy-meaning sentence corrected; F11 (`claim_nominee_bank_accounts` is the v1 death-claim account, ⛔ a Hook-2 slot) + AC-1 (f). F12 (README / yaml / hand-off / ratified ADR-0014 §6 assert "ran on every PR") + AC-5 / Task 5 correction. F13 (Hook 2's seven surfaces vs the gate's four). Replay needs `git log -m` (126 merges). F2 118 → 119; F8 line ref; F9 complete (22 files, 4 app-side test hits); research folder not flat; route-table and throwaway-DB precedents named; Traps 7–10. |
| v1.2 | 2026-12-11 | Task 0.2 DONE: BigDev answered D1–D5, all ⭐ (D1 three legs · D2 require rationale+adr · D3 wiring pin · D4 document only · D5 research doc + Hook-2 annotation). Task 0.3: no governance commit. Ledger `2026-12-11v` (RELABELLED `2026-12-11ac` at v1.3). |
| v1.4 | 2026-12-12 | `bmad-dev-story 14.4` — Tasks 1–7 DONE, Status review. Code `784c6683` (D2 + D3 + F12) and `93f7cb23` (comments: the 07-30 day). Research document + evidence folder; deferred-work (8 dispositions, hand-off closure, 14.4-N1/N2/N4/N5/S1/S2); architecture §1.13 Hook 2 annotation. FOUND: a second no-CI day 2026-07-30 (corrects F3); ADR-0017's cited ledger entries do not hold the 1.11–1.17 reconciliation. `ci:local` 41/42 (the red is `test (unit)`, two `@twt/mobile` specs, pass in isolation; no mobile file touched). Ledger `2026-12-12a`. |
| v1.3 | 2026-12-12 | `bmad-dev-story 14.4` started ("rebase first"): Task 0.1 DONE — `git fetch origin`; REBASED onto `origin/main` `2feff700` (13.3f LANDED; backup `backup/14-4-pre-rebase-2026-12-12`; one conflict, the newest-first ledger, branch lines first then main's; per-file `-U0` changed-line sets identical to the pre-rebase diff). 13.3f landed `2026-12-11s` and `v` first, so this story's ledger lines RELABELLED `s`→`aa`, `t`→`ab`, `v`→`ac` (each with a "RELABELLED from" note; free on every ref). Row `ready-for-dev → in-progress`; Status in-progress. |
