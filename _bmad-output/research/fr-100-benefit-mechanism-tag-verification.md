# FR-100 `benefit_mechanism` Tag Verification — Final Closure of the Continuous CI Gate (Story 14.5)

> **Story:** `_bmad-output/implementation-artifacts/14-5-fr-100-benefit-mechanism-tag-verification-continuous-ci-gate-final-closure.md`
> **Built:** 2026-12-14 on `story/14-5-…`, from `origin/main` `d57ef856`; code `734ba593` (D2 + D3), `395c5bfe` (D4), `cdedf1ce` (text).
> **Sibling:** Story 14.4 — `_bmad-output/research/fr-100-schema-diff-verification.md` (Hook 2). Its §3 method and §4 commitment are
> CITED here, ⛔ restated as this story's (story "Sibling boundary").
> **Evidence:** `fr-100-benefit-mechanism-tag-verification-evidence/` — every file names the command that regenerates it (appendix).
>
> **Three vocabularies, never merged** (14.4's rule): GitHub CI history is *provider-attested*; the ADR-0017 ledger is
> *developer-attested*; a replay is *today's checker on old trees, attested by nobody at the time*. A window with no record is
> said to have none — nothing is back-filled.

## 0. The answer, in plain words

1. **Today, v1 holds only `pool` rules — and since this story the database refuses any other kind from every writer that is not a schema owner (§1(d)).** The gate is green (23 rule
   records, all `pool`), a freshly migrated and seeded database agrees (23 rows, all `pool`), and `reserve` is still in every type
   definition, as the epic requires (§1). Before this story the CI gate checked source files only, and the admin form let a
   trustee draft and publish a trust-paid rule; the database and the API now refuse one, with a clear message (§2).
2. **The gate did not run on GitHub for its first six weeks.** It landed on 2026-06-16; GitHub has **no run of any workflow** from
   2026-06-11 to 2026-07-28 (the provider suspension ADR-0017 records, since ended), none of `ci.yml` from 2026-07-29 16:12Z to
   07-31 04:04Z (three PRs merged then with no run), and — found here — none from 2026-11-12 14:51Z to 11-20 10:18Z (no PR merged
   in it). For the first window the substitute record is ADR-0017's ledger: it attests this gate for 51 story merges (44 by the
   rule "every gate", 6 named local-gate results, 1 standalone result) and **not** for 52 others, which are listed and not filled in; 2 more are back-attested
   as Story 14.4 marks them (§3).
3. **From 2026-07-29 the job ran on 569 `ci.yml` runs and never failed.** The only non-successes are 8 cancellations, each followed
   8–68 seconds later by a newer run on the same branch whose job succeeded. Of the 246 PRs merged since then, 239 had a run created
   before merge at their exact head (all eventually `success`): 228 completed the job successfully before merge, 11 only afterwards.
   Four were docs-only (CI skipped by design), and 3 had none — #151, #153, #154.
4. **Replay finds no `reserve` rule in any of the 38 trees it scanned.** Today's check over every commit that touched the rule
   seed or a `benefit_mechanism` line: 0 findings; the only `'reserve'` literal ever added there is the enum's own definition
   (migration 0014). The gate's one recorded red (2026-08-12, `5f0ad6d4`) was a stale count in its own test, caught by the local
   pre-push run — never a tag violation, and on no GitHub run.
5. **The gate stays; the switch for trust-paid rules is not this story's.** `v1_only` stays `true`. The design record ratified in
   June names Story 14.5 to flip it, but nothing launches accident assistance, so the question of who flips it — and the new lock
   it would now also have to lift — has been routed to the Trustee Panel and is unanswered (§5). **Answered 2026-12-14 (Decision `2026-12-14-591`, Q1 A, Q2 A): the flip is the accident-assistance launch's, by its own trustee-signed record, owner unassigned; the lock stands.**

---

## 1. Final-state proof (AC-1)

### (a) The gate and its tests — green at `cdedf1ce`

`pnpm benefit:test` — **55/55** (`lib.test.ts` 44, `seed-records.test.ts` 4, and two new files: `ci-wiring.test.ts` 4 (D4) and
`v1-permitted-lockstep.test.ts` 3 (D2 (iv))). `pnpm benefit:check` — config v1, `mechanisms [pool, reserve]`, `v1_only=true`,
`v1_permitted [pool]`; check (b) the enum matches; check (c) `[clause_versions]` vs `0020_snapshot.json` → 0 findings; check (a)
**238 migration `.sql` + 1 declared rule-source file → 23 rule records**, 0 findings. Source split: **0** from migrations (no
migration INSERTs a clause) and **23** from `packages/domain/seed/niyamavali-v1-clauses.sql`, every one `'pool'`.
The success line used to print *"every rule record (0 at v1)"* after counting 23 — it now prints the count (F11, Task 7).
Evidence: `gate-at-tip.txt`.

⚠ What this leg can ⛔ see: anything that is not a SQL source file — runtime writes, `.ts` writers, `clause_drafts`, `pools`, and SQL
forms its extractor does not parse (F3). Legs (b) and §2 cover those.

### (b) Live schema — a fresh database, every migration applied, the seed loaded

A throwaway Postgres 16.16 container on `:5491` (⛔ the shell's `:5432`), a NEW database: `db:migrate` applied **238** migrations
(238 files on disk, highest `0238_benefit-mechanism-v1-only.sql`); then `psql -v ON_ERROR_STOP=1 -f packages/domain/seed/niyamavali-v1-clauses.sql`
(no script or harness loads that seed — the tests copy or read it). Asked of the database itself — a source INDEPENDENT of the gate:

| Question | Answer |
|---|---|
| `clause_versions` by mechanism | **`pool` 23** — no other value |
| `clause_drafts`, `pools` | 0 rows each (nothing seeds them) |
| `pg_enum` for `benefit_mechanism` | `pool`, `reserve` — **the type keeps `reserve`** (epic AC 1) |
| Columns typed `benefit_mechanism` | `clause_drafts`, `clause_versions`, `pools` — all NOT NULL |
| Constraints (`pg_get_constraintdef`) | `clause_versions_benefit_mechanism_v1_ck`, `clause_drafts_benefit_mechanism_v1_ck`, `pools_benefit_mechanism_v1_ck` — each `CHECK ((benefit_mechanism = 'pool'::benefit_mechanism))` |
| `clause_versions_reject_immutable_update()` (`pg_get_functiondef`) | names `payload`, `clause_id`, `version` **and `benefit_mechanism`**; one trigger uses it (`clause_versions_no_immutable_update`, enabled) |
| Probe: INSERT a `reserve` clause | `ERROR 23514 … violates check constraint "clause_versions_benefit_mechanism_v1_ck"` |
| Probe: the same INSERT as `pool` (control) | `INSERT 0 1` |
| Probe: UPDATE a seeded clause to `reserve` | `ERROR 23000: clause_versions.payload / clause_id / version / benefit_mechanism are immutable …` (the trigger answers before the CHECK) |
| Probe: INSERT a `reserve` draft | `ERROR 23514 … "clause_drafts_benefit_mechanism_v1_ck"` |

The database was dropped afterwards. Evidence: `live-schema.txt` (`scripts/final_state.sh`).
⚠ What it can ⛔ see: a database built some other way (only this repo's migrations and seed were applied), and whether a production
database will be built the same way (there is none — merge ≠ go-live).

### (c) Every definition of the value set — `reserve` is in each, and what pins each

Re-grepped at the tip (`type-definitions.txt`). **13 definitions** (F4 said "at least twelve"); a `description:` line in
`public-vs-private-matrix.yaml` and comment lines matched too and define nothing.

| # | Definition | Carries `reserve` | Pinned by |
|---|---|---|---|
| 1 | pg enum — `0014_wakeful_franklin_storm.sql` `CREATE TYPE … AS ENUM('pool','reserve')` | ✓ | NEW: `benefit-mechanism-v1-only.spec.ts` reads `pg_enum` (live DB, CI `integration-tests`); leg (b) above |
| 2 | drizzle `pgEnum` — `schema/clause_versions.ts` `benefitMechanismEnum` (reused by `clause_drafts.ts`, `pools.ts`) | ✓ | `packages/contracts/tests/rules.test.ts` "benefit_mechanism lockstep" |
| 3 | Zod — `contracts/src/rules/benefit-mechanism.ts` `BenefitMechanism` | ✓ | gate check (b) (== yaml `mechanisms`); `rules.test.ts` |
| 4 | `benefit-mechanism.yaml` `mechanisms` | ✓ | gate check (b) |
| 5 | `openapi/v1.yaml` — one literal (`enum: &a5`, L939) + four aliases (`*a5`) = five sites | ✓ | `contracts:check-openapi-determinism` (yaml == emitter) |
| 6 | Zod — `contracts/src/members/validity.ts` (`ProvenanceEntryDto.benefitMechanism`) | ✓ | **nothing** |
| 7 | Zod — `domain/src/pool/events.ts` `poolBenefitMechanismSchema` | ✓ | **nothing** (its comment says "by construction") |
| 8 | Zod — `domain/src/snapshot-adapters/pool-v1.ts` | ✓ | **nothing** |
| 9 | TS — `domain/src/pool/project.ts` `PoolBenefitMechanism` | ✓ | **nothing** (typecheck only within its own uses) |
| 10 | TS — `domain/src/pool/snapshot.ts` `PoolSnapshotBenefitMechanism` | ✓ | **nothing** |
| 11 | TS — `niyamavali-engine/src/types.ts` `BenefitMechanism` | ✓ | **nothing** |
| 12 | TS — `validity-service/src/types.ts` (L274) | ✓ | **nothing** |
| 13 | TS — `apps/admin/…/niyamavali-admin/derive.ts` `DraftFormFields.benefitMechanism` | ✓ | **nothing** |

New since 14.5, and deliberately NARROWER: the domain's `V1_PERMITTED_BENEFIT_MECHANISMS = ['pool']` — what may be WRITTEN, ⛔ the
type. Pinned by `v1-permitted-lockstep.test.ts` (== yaml `v1_permitted` while `v1_only`).

### (d) Every writer — and what refuses a `reserve` value after this story

| Writer | Before 14.5 | After 14.5 — what refuses `reserve` | Proven by |
|---|---|---|---|
| Admin draft form (`DraftForm.tsx`) | offered **"Reserve (trust-paid)"** | offers only `pool` (the API and DB stand behind it) | `apps/admin/tests/niyamavali-draft-form-mechanism.test.tsx` |
| `POST …/clauses/drafts` — create | stored the body's value | **422 `niyamavali.benefit_mechanism_not_permitted`** (`createDraft`), ⛔ row; CHECK behind | `niyamavali-workflow.spec.ts`; domain spec |
| `POST …/clauses/drafts` — amend | `body ?? prior` | **422 `niyamavali.benefit_mechanism_immutable`** (`createDraft` reads the prior head) | same |
| `PUT …/drafts/:id` — create draft | stored | 422 `not_permitted` (`updateDraft`), the row unchanged | same |
| `PUT …/drafts/:id` — amend draft | stored | 422 `immutable` (`updateDraft`), the row unchanged | same |
| `POST …/drafts/:id/publish` | passed `draft.benefitMechanism` on | precondition **before the audit write** (`assertDraftBenefitMechanismPublishable`); then the writer guards; CHECK | domain spec (in-memory draft); route order pin + `benefit-mechanism-publish.test.ts` (real handler/precondition, substituted draft; 422 and no audit call, pool controls) |
| `createClause` / `splitClause` / `mergeClauses` (`insertClauseV1`) | stored | `BenefitMechanismNotPermittedError` before any SQL; CHECK | domain spec |
| `amendClause` | `input ?? prior` — a supplied override silently accepted | `BenefitMechanismImmutableError` for a supplied different value; an omitted one inherits | domain spec |
| Any SQL `UPDATE clause_versions SET benefit_mechanism` | allowed (`twt_app` holds UPDATE) | the replaced trigger, **23000** | `migration-0015-triggers.spec.ts`; leg (b) probe |
| `planCycleSpawn` | `input ?? 'pool'` | `BenefitMechanismNotPermittedError` before any read; CHECK on `pools` | `tests/pool/spawn.test.ts` |
| Pool event schema (`pool/events.ts`) + projector (`pool/project.ts`) | accepted both; projector inserted | the event schema still accepts `reserve`; the projector's INSERT meets `pools_benefit_mechanism_v1_ck` (23514). The only producer (`planCycleSpawn`) is guarded upstream | domain spec (a direct `INSERT` into `pools` meets the CHECK; ⛔ not driven through the projector) |
| `.ts` seed — `scripts/seed-placeholder-tc.ts` | `'pool'` via `createClause` | `createClause`'s guard; CHECK | (as `createClause`) |
| Migration SQL | gate check (a) over INSERT tuples | gate (a) + the CHECKs at apply time (`db:migrate` in CI `integration-tests`) | — |
| Seed `.sql` | gate check (a) | gate (a) + the CHECK at load | leg (b) |
| Test fixtures (raw SQL, `seedClauseVersion`, `seedPool`) | nothing | the CHECKs (a `reserve` fixture now fails, 23514) | domain spec |

**A writer nothing refuses:** none found for the three tables. ⚠ A role that can `ALTER TABLE … DROP CONSTRAINT` can remove the CHECKs —
that is a migration, and the v2 flip is meant to be exactly that (§5).

---

## 2. Runtime enforcement — why it was built, and how (AC-3)

**The gap (F2).** Epic AC 1's *"only `'pool'` permitted on inserts"* held as Story 1.16d's AC scopes it — an assertion of the CI gate
over rule fixtures, migrations and seed data. But ratified ADR-0015 (Decision `2026-06-21-059`), Context — *"v1 ships only
`pool`-tagged rules"* — bound no runtime writer: a holder of `niyamavali.amend` could pick *"Reserve (trust-paid)"*, a different
holder of `niyamavali.review` could sign it off, and publish wrote `reserve` into `clause_versions`; every consumer (engine, validity
service, public render) passes the value through, so the rule would have been evaluated like a pool rule. Not live (no production).

**What was built (D2 = A, D3 = A — BigDev 2026-12-12):**

1. **Migration 0238** — three named CHECKs (`<table>_benefit_mechanism_v1_ck`, `= 'pool'`) on `clause_versions`, `clause_drafts`,
   `pools`; and `clause_versions_reject_immutable_update()` REPLACED to name `benefit_mechanism` too (D3). Declared in SQL only (the
   ALTER precedent, 0224 / 0228). Its header says the v2 flip must drop the CHECKs.
2. **The domain** — `V1_PERMITTED_BENEFIT_MECHANISMS = ['pool']` in `schema/clause_versions.ts` (⛔ in `@twt/contracts`: the domain
   may not import it). Guards split BY PATH so neither is dead: create paths throw `BenefitMechanismNotPermittedError`, amend paths
   throw `BenefitMechanismImmutableError` (`niyamavali/benefit-mechanism.ts`).
3. **The API** — both errors registered at **422** (an unregistered domain error is a 500); the publish route calls the precondition
   beside the naked-PII check, BEFORE `audit.writeAuditEntry` — that audit line commits on its own connection, so a refusal left to
   the writers would have left a committed `niyamavali.amended` line with `responseStatus: 200` for a publish that never happened.
4. **The admin** — the option is gone; the two codes have guidance text (`publishErrorGuidance`).
5. **Unchanged on purpose:** the enum, the pg type, the drizzle `pgEnum`, the Zod schema and `openapi/v1.yaml` (byte-identical;
   `contracts:check-openapi-determinism` green). ⛔ permission, flag, event type, endpoint or member copy.

**Initial implementation guard legs were shown to go RED when their guards are removed** — 26 mutants, 26 killed (`code-mutants.txt`,
`scripts/run_code_mutants.py`). CR1-P2 additionally killed two route mutants (removed precondition; precondition after audit):
each made both refusal tests fail while both pool controls passed, with source restored afterwards (`code-mutants.txt`). With the CHECK still present, a removed domain guard turns the 422 into a raw 23514 (a 500 at the
API) — that is the red each domain leg shows. The two database legs were shown red before the migration existed (the CHECK legs on a
database at `0237`; the trigger leg on a database holding `0238` without the function) — recorded in the story's Debug Log, ⛔
re-runnable from the mutant script.

⚠ **Honest limits.** (i) The publish precondition cannot be driven end to end while the CHECK stands (no stored draft can carry
`reserve`): it is proven with an in-memory draft against the live database, a source-order pin, and — since CR1-P2 — HTTP injection
through the real route and precondition with a substituted loaded draft. Both create/amend refusals return 422 without calling
the audit or version writers; pool controls call the audit writer once and pass its id to the version writer. Persistence and
upstream gates are stubbed, so this is the required route unit leg, ⛔ a stored-draft end-to-end leg (14.5-N6). (ii) D3 is a **v1-era** guard: while the CHECKs stand every prior is `pool`, so it changes
nothing anyone can observe in v1; the v2 / Durghatana Sahayata design may keep or lift it — ⛔ a ratified permanence.

---

## 3. Did the gate run continuously? (AC-2) — three legs, kept apart

**Method:** Story 14.4's (its §3), with its scripts COPIED into `…-evidence/scripts/` and adapted to the job
`benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)`; 14.4's files are unedited. The defects 14.4-R2-D1 / R3-D1 list in those
scripts were fixed in the copies (each named in `leg1-summary.md`'s header); one limit stays — the concurrency key is approximated
as (event, branch), because the API carries no `github.ref`.

### Leg 1 — GitHub CI history (provider-attested)

Fetched 2026-12-14T12:55:58Z (`leg1-ci-runs.csv`, one row per run; `leg1-summary.md`).

- **586** `ci.yml` runs (2026-06-08 → 2026-12-13); **569** carry the job — the 17 without it ran 06-08…06-10, before it existed.
- **First run carrying the job: 2026-07-29T09:53:56Z**, run `30441497654`. The job landed 2026-06-16 (`030fc430`, PR #27), inside
  the window with no run of any workflow: `gh api …/actions/runs?created=2026-06-11..2026-07-28` → `total_count 0`, for any workflow
  and for `ci.yml` (ADR-0017's provider suspension, ENDED). That window and the 2026-07-29 16:12Z → 07-31 04:04Z gap (14.4-N1) are
  14.4's findings, cited, ⛔ re-derived.
- **Latest attempt: 561 success · 8 cancelled · 0 failure · 0 skipped. `failure` on no attempt of any run.** 34 runs were re-run;
  the API lists 606 job-attempt entries, 36 of them carry-overs of an untouched job (same `started_at`) ⇒ **570 distinct executions**
  (562 success, 8 cancelled). ⚠ F8's "595 job attempts" counted carry-overs as executions; run `30603686213` did re-execute
  this job once (attempts 1 and 2 both `success`), alongside the 36 carry-over entries.
- **Drift from the authoring fetch (F8):** +11 runs, all created after 2026-12-12T06:21Z, the job `success` on each; everything else
  identical (the same 8 cancellations, the same first run).

**Every non-success, dispositioned** — each consistent with `concurrency … cancel-in-progress: true` (`ci.yml` top); the cause is ⛔
read from the API:

| Run | Event | PR | Newer run, same event + branch, job `success` |
|---|---|---|---|
| `31959603496` | push to main | #192 | 66 s later |
| `32102336059` | push to main | #197 | 10 s |
| `38056698700` | push to main | #268 | 66 s — ⚠ every step of this job `success`, incl. both `benefit:*`, yet the job is marked `cancelled` |
| `38197643108` | push to main | #273 | 8 s |
| `40116100766` | pull_request | #302 | 51 s |
| `40887433074` | pull_request | #310 | 39 s |
| `41797570279` | pull_request | #323 | 27 s |
| `46905937847` | pull_request | none at its head (branch PR #368 merged at a different head) | 68 s |

**By month (latest attempt):** see `leg1-summary.md` (Jul 12 · Aug 137 + 2 cancelled · Sep 69 · Oct 152 + 4c · Nov 106 + 1c ·
Dec 85 + 1c).

**Per PR since the job first ran** (`leg1-pr-continuity.csv`): 246 PRs merged; **239** had a workflow created before merge at their exact
head, all eventually `success`. **228** had a successful job attempt completed before merge; **11** did not — #163, #196, #200,
#210, #211, #254, #268, #269, #292, #293, #323 (completion times in `leg1-summary.md`). A later success is not evidence of a green
job at merge. Every retained attempt's conclusion/completion is kept in `leg1-ci-runs.csv`; the PR CSV names the successful
attempt available before merge, where one exists. This timing correction reuses the original 2026-12-14T12:55:58Z provider
cache and retained PR metadata (`pr_continuity.py --snapshot-prs`), ⛔ a fresh fetch. **4** were docs-only
(#316, #338, #373, #375 — CI skipped by design since 2026-10-12); **3** had no run
(#151, #153, #154 — 2026-07-30, inside 14.4-N1's gap).

**Gaps.** Eight gaps of more than 48 h with no `ci.yml` run; ⚠ one is new here — **2026-11-12T14:51Z → 11-20T10:18Z (187.5 h)**.
No PR merged inside any of them (14.5-N8).

**F9 (the recorded red).** `seed-records.test.ts`'s count pin went stale when Story 10.20 seeded `niy.moderation.dwell` — red on 8
commits (`git rev-list 72302d14 ^eb462e5c^`), none of which was the head of any GitHub run; the branch's only run was at the fix
`5f0ad6d4`, job `success`. So it appears on ⛔ GitHub run; its record is the test's own comment and that commit. It was a PIN red
(the expected list), ⛔ a tag violation.

### Leg 1b — ratified local-gate attestation (developer-attested, ADR-0017)

14.4's table (`leg1b-ledger-attestation.md`, 134 merges) was regenerated with 14.4's own scripts, unchanged — byte-identical — and cut
to this gate's window: from `030fc430` (#27) to 2026-07-28 UTC (dropping #26, which predates the gate) — **133 merges, 105 story
merges**. 14.4's verdicts are carried, ⛔ re-decided; each ATTESTED-GATES / AMBIGUOUS entry was re-read for this job's name:

| 14.4 verdict | Story merges | Attests THIS job? |
|---|---|---|
| ATTESTED-ALL | 44 | **yes, by rule** — `ci-local.sh` held `run "benefit-mechanism"` at all 44 merges |
| ATTESTED-GATES | 46 | **8 name it, 38 do not** — of the 8, six name it inside the reported `ci:local` result (4-2, 4-4, 5-5, 5-6, 5-7, 6-7), 4-3 reports standalone `benefit:check` / `benefit:test` results, and 7-1 only calls another gate its "twin" (quoted, kept as the mechanical mark, ⛔ a result) |
| AMBIGUOUS | 1 (6-10) | does not name it |
| UN-ATTESTED | 12 | no (3-6b's dev-story entry names the gate green without a `ci:local` result) |
| BACK | 2 (#27, #28) | as 14.4 marks them; 14.4-N2 (ADR-0017 §3 cites the wrong ledger entries) carried, ⛔ re-decided |

The mechanical count "8 name it" is not an attestation count: 44 whole-gate results + 6 named ci:local results + 4-3's standalone
result = **51 supported attestations**, **52 not attesting**, with 2 BACK rows separate. 7-1 is only a mention.

Merges where the ledger does ⛔ attest this job **and** a gate input changed — 3-6b, 6-12, 8-13 (UN-ATTESTED), 17 GATES rows that do
not name it, and 7-1 — are listed in the file; for those, Leg 2 is the only evidence. 4-3 has standalone results in addition to
replay, even though its ci:local result does not name this job. The three 2026-07-30 PRs (#151, #153,
#154), kept separately: all ATTESTED-GATES, none naming this job. Every cited entry is unchanged in today's `sprint-status.yaml`.

### Leg 2 — replay (today's checker, attested by nobody at the time)

`leg2-replay.txt` (`scripts/leg2.py` + `scripts/replay.ts`): the pickaxe
`git log -m -i -G"'reserve'|benefit_mechanism" origin/main -- packages/domain/migrations packages/domain/seed` gives **19** candidates
(15 without `-m`). Because a pickaxe cannot see a new `'pool'` tuple, the set was widened by every commit that touched the seed (16)
or whose migrations / seed diff mentions `clause_versions` (28) — four seed changes (`8be76699`, `252bb2e9`, `c46d872f`,
`fe21dd6f`) are in that set only. **38 trees, today's `extractFromSqlInserts` + `validateRuleRecords` over each tree's migrations and
`niyamavali-*.sql` read by `git show` (⛔ checkout): 0 errors, 0 findings.** Every record `pool`, none from a migration; seed records
grow 3 → 23 (the tip's 23 = F1). The only `'reserve'` literal any candidate added under those paths is migration 0014's
`CREATE TYPE … ENUM('pool','reserve')`. **Controls:** records > 0 at `d405fe49` (3) and the tip (23); a synthetic `reserve` tuple
appended at `030fc430` and the tip → exactly one finding each; the real seed's first tuple flipped to `reserve` at `d405fe49` and the
tip → one finding naming `niy.contribution-discipline.r7-a`. ⚠ This is TODAY's checker; trees between candidates are not replayed.

### What "every PR" and "Epic 2 + downstream" can mean

Merge-gate history is 14.4's (§3, "Merge-gate history") and applies to this job unchanged: `ci:local` pre-push from 2026-06-17;
GitHub `ci.yml` alongside from 07-29; `land.sh` from 11-24; `main` has no required status checks and `land.sh` accepts a skipped or
absent job. **"Every PR" until 2026-10-12; "every PR that changes a non-doc file" from then** (`ci.yml` L3; the `paths` filter is
unpinned, 14.4-N5) — every file this gate reads is non-doc. **"Epic 2 + downstream" is a period** — from 2026-06-21 (Story 2.3, the
first rule records) onward — ⛔ a list of epics someone checked. Over that period the record is: Leg 1 from 07-29 (minus the gaps
above), Leg 1b before it (51 attesting, 52 not, 2 back-attested), Leg 2 throughout. Leg 1 distinguishes runs created before merge
from jobs completed successfully before merge; it does ⛔ attest a green pre-merge job for the 11 later completions.

---

## 4. Epic AC 2 — v1 rules untouched and replay-identical, traced (AC-4)

The jointly-owned non-additive commitment is Story 14.4's — `fr-100-schema-diff-verification.md` §4 — and is CITED, ⛔ restated.
For each part of epic AC 2:

| Part | Enforcer found in the repo | What it holds |
|---|---|---|
| "a **greenfield addition** to the Niyamavali" | Since 14.5: the immutability trigger (23000) + `BenefitMechanismImmutableError` (422) — a rule of another kind must be a NEW `clause_id` | Mechanically guarded, **as a v1-era guard the v2 design may lift**. Today the CHECKs forbid `reserve` entirely, so "greenfield" is moot until the flip. |
| "the **same registry shape**, the same **`clause_id` allocation pattern**" | `(pariwar_id, clause_id, version)` unique index + `ClauseIdConflictError` + the clause-id format check (`clause-registry.spec.ts`) | Holds v1's pattern. **No test enforces** that a v2 rule uses it — only that the shape stays as it is. |
| "v1 `pool`-tagged rules **remain untouched**" | `clause_versions_reject_immutable_update()` — `payload`, `clause_id`, `version`, and since 14.5 **`benefit_mechanism`** (`migration-0015-triggers.spec.ts`, 23000 + the message asserted whole) | Mechanically guarded for those four columns. `superseded_by_version`, `deprecated_at`, `audit_id` stay UPDATE-able by design (the control legs). The mechanism half is v1-era (D3). |
| "**replay-identical**" | — | **No test enforces this** — carried from 14.4 §4 by reference: nothing replays v1 history across a schema change; 4.6's determinism holds within one build only. |

---

## 5. The gate stays; the flip is a trigger, ⛔ performed (AC-5)

`benefit-mechanism.yaml` still holds `mechanisms: [pool, reserve]`, `v1_only: true`, `v1_permitted: [pool]` — byte-identical
outside comments (`git diff` of `cdedf1ce` shows comment lines only). The job's wiring is pinned (D4 = A,
`scripts/benefit-mechanism/ci-wiring.test.ts`: the job runs `pnpm benefit:test` then `pnpm benefit:check` as its own steps, ⛔
`if:` / `continue-on-error` on the job or a step, the two root scripts, the one `ci-local.sh` line; six mutants killed). ⚠ The same
limit as 14.4's pin: it is checked **when `benefit:test` runs**, which CI does only inside the same job — deleting or skipping the
job, or making `benefit:test` a successful no-op, disables it too. Independent execution is unbuilt; `land.sh` accepts a skipped or
absent job and `main` has no required status checks (14.4-N4).

**The flip.** Ratified ADR-0015 §6 says Story 14.5 *"…then flips `v1_only: false` at v2 / Durghatana Sahayata activation"* and its
Migration path says `reserve` *"is admitted via `v1_only: false` … never a gate code change"*. This story did ⛔ flip it: nothing
activates the benefit — no Durghatana Sahayata story exists (rows 14-1…14-7 only), and Story 14.7, which ADR-0015 names for the
trustee attestation, carries five other bars (`capability-bar.ts` `FROZEN_BEHAVIOUR_MARKERS` refuses any bar entry naming
`benefit_mechanism`). Changing a ratified clause is the Panel's, so it is **routed, unanswered**:
`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-14-5-trust-paid-rules-switch.md` (committed alone, `56386a49`;
⛔ sent at this build). ADR-0015's text is unchanged. Until the Panel answers, this document says "routed", ⛔ "superseded". **The Panel answered 2026-12-14 (Q1 A, Q2 A): the assignment of the flip to Story 14.5 is now Superseded by Decision `2026-12-14-591`; ADR-0015's own text is unchanged; the flip itself is ⛔ done and its owner is ⛔ named.**

| | |
|---|---|
| **Trigger** | the Durghatana Sahayata activation |
| **Instrument** | a trustee-attested ADR — ⛔ a capability-bar entry |
| **Owner** | **UNASSIGNED** (⛔ story exists) |
| **What the flip must ALSO change (since 14.5)** | widen `V1_PERMITTED_BENEFIT_MECHANISMS` (the lockstep pin is red until it does); DROP migration 0238's three CHECKs in a new migration; decide whether to keep D3's freeze (trigger + 422) and the publish precondition; revisit D5 (the source scan becomes the only check again) |

---

## 6. Dispositions (AC-6)

Marked in place in `deferred-work.md` ("Story 14.5 disposition (2026-12-14)"), ⛔ rebuilt:

| Item | Disposition |
|---|---|
| 1.16d CR: CI job no timeout | *no longer applies* (`timeout-minutes: 10`) |
| 1.16d CR: `setup-node` cache path | *no longer applies* (`cache-dependency-path` present) |
| 1.16d CR: `resolveGlobs` symlink loop | *no longer applies* — corrected diagnosis (CR1-P5): `Dirent.isDirectory()` does not follow symlinks; the walk skips them |
| 1.16d CR: `collectMigrationSql` scans all | *still true, latent* (trigger fired at 2.3, filter not built; harmless at 238 files) |
| 1.16d CR: `v1_permitted` dead after the flip | *still true, latent (v2-only)*; the lockstep pin now makes the flip red until the runtime is widened |
| 1.16d CR: `extractFromJsonSeed` sibling objects | *still true, latent* (no `.json` rule source) |
| 1.16d CR: enum import path not anchored | *still true, latent* |
| 1.16d CR: `loadLatestSnapshot` silent null | *still true, latent* |
| 1.16d CR: SQL `NULL` message | *still true, latent* (NOT NULL column) |
| 1.16d CR: module-level parse in `lib.test.ts` | *still true, latent* |
| 1.16d: TS / object-literal seed extraction | *superseded by D2* (the one `.ts` writer goes through a guarded `createClause` + the CHECK) |
| 1.16d: `pools.benefit_mechanism` cross-check | ⚠ its trigger **fired at 0071** and nothing was built; *superseded by D2 for v1* (`pools_benefit_mechanism_v1_ck`); `pools` holds no rule reference, so "matches its rule's mechanism" has no join key |
| 1.16d: Story 14.5 hand-off | **Closed by [edit]** for the verification (this document); the flip **routed to the Panel, unanswered** — *answered 2026-12-14: Superseded by Decision `2026-12-14-591`; the flip is not done* |
| `CR-4.3-D5` (seed pin count + ids only) | *still true, latent* — the pin is now 23 (the entry's "14" is stale) |
| `CR-D0-AI39` (2.3 teeth confirmation) | *no longer applies* — 2.3 carried it as AC8, Task 8 checked |
| F3 (i)–(iv), the scan's blind spots | *superseded by D2* — 14.5-N2 |
| ATDD scaffold `asr-11-…spec.ts`, three benefit-mechanism legs | 14.5-N4 |

---

## 7. Findings this verification raised (observed and recorded)

Listed in full in `deferred-work.md` under "Deferred from: dev-story of 14-5-…":

- **14.5-N1** — the `v1_only` flip has no owner; ratified ADR-0015 §6 names 14.5. Routed to the Panel, unanswered. *Answered 2026-12-14 — assignment Superseded by Decision `2026-12-14-591`; the item stays open as the record of the unowned flip.*
- **14.5-N2** — the source scan's four blind spots (F3) are covered by the database since 14.5; they return at the flip.
- **14.5-N3** — architecture Hook 1: *"The discriminator is part of every eligibility-check audit-log line"*. The `validity.evaluate`
  audit line stores `validity_payload_hash` — a digest of a payload whose provenance entries carry `benefitMechanism`
  (`validity-service/src/payload.ts`); the engine's `rule.evaluate` line stores a SHA-256 of an inputs summary. The mechanism is
  committed to by hash, ⛔ legible on the line, and **no test enforces** that the line "includes" it. Escalated, ⛔ patched.
- **14.5-N4** — the ATDD scaffold's legs: "every rule carries a mechanism" — covered (NOT NULL enum + gate (a) + leg (b)); "v1 ships
  ZERO `reserve` rules" — covered since 14.5 (the CHECKs + leg (b)); "every rule-evaluation audit line includes `benefit_mechanism`"
  — **no test enforces this** (N3). Its two schema-diff legs are Story 14.4's and were not dispositioned there — recorded, ⛔
  deferred back.
- **14.5-N5** — eight copies of the value set are pinned by nothing (§1 (c) rows 6–13).
- **14.5-N6** — a stored-draft end-to-end refusal remains unconstructible while the CHECK stands. **Required route-unit proof
  discharged by CR1-P2:** `benefit-mechanism-publish.test.ts` runs the real handler/precondition with a substituted draft and
  proves 422 + no audit call for both operations, with passing pool controls.
- **14.5-N7** — observation: `tier-3-admin-audit.md` maps "Feature flags management UI" to "Epic 14 (Story 14.5)" — old numbering.
- Freeze row 12 (`epics.md`) named "schema-diff CI gate" as its enforcer; it is the `benefit-mechanism` gate — annotated (D6).

- **14.5-N8** — a third window with no `ci.yml` run: 2026-11-12T14:51Z → 11-20T10:18Z (187.5 h); no PR merged in it, nor in any
  of the other seven gaps over 48 h.
- **14.5-N9** — a gate finding points at the `INSERT` header line, ⛔ the offending tuple (`lib.ts` `extractFromSqlInserts`) — a
  precision nit, observed by the replay controls.

---

## Appendix — evidence files

| File | What | Regenerate |
|---|---|---|
| `gate-at-tip.txt` | §1 (a) | `pnpm benefit:test && pnpm benefit:check` |
| `live-schema.txt` | §1 (b) | `bash …-evidence/scripts/final_state.sh` (a throwaway container on :5491) |
| `type-definitions.txt` | §1 (c) | the two greps in its header |
| `code-mutants.txt` | §2, §5 — 26 mutants | `DATABASE_URL=…:5491… python3 …-evidence/scripts/run_code_mutants.py` |
| `leg1-ci-runs.csv`, `leg1-pr-continuity.csv`, `leg1-summary.md` | §3 Leg 1 | the five commands at the top of `leg1-summary.md` (cache OUTSIDE the repo) |
| `leg1b-ledger-attestation.md` | §3 Leg 1b | the command at its top (`scripts/leg1b.py`, over 14.4's regenerated table) |
| `leg2-replay.txt` | §3 Leg 2 | the command at its top (`scripts/leg2.py` → `scripts/replay.ts`) |
