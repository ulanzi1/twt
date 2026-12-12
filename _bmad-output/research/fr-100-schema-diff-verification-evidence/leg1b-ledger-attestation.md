# Leg 1b — ratified local-gate attestation (ADR-0017 ledger), per merge

Story 14.4, 2026-12-12 (regenerated in review round 2, R2-1…R2-3, R2-8). **Developer-attested, not provider-attested**
(ADR-0017 Consequences). Produced by `scripts/leg1b.py` (merges) + `scripts/final.py` (verdicts, using
`scripts/attestation.py`) over `sprint-status.yaml` at `33236f01`, reading BOTH newest-first ledgers as whole entries
(`scripts/entries.py` — a `# last_updated: <id>` line, or the one bare `# <id> (` entry `2026-07-28c`, plus every following
`#` comment continuation line, and the folded `last_updated: >-` list). Every UN-ATTESTED and AMBIGUOUS row, and every row
the classifier could not decide, was read in full by hand (the `HAND` / `TIER` tables in `final.py`).
Regenerate (repo root; `S=_bmad-output/research/fr-100-schema-diff-verification-evidence/scripts`):
`git show 33236f01:_bmad-output/implementation-artifacts/sprint-status.yaml > ledger.yaml`, then
`python3 -I $S/leg1b.py . ledger.yaml rows.json` (the intermediate, not retained), then
`python3 -I $S/final.py . ledger.yaml rows.json out.json > rows.md` — `rows.md` is this table's 134 rows, byte-for-byte (re-checked 2026-12-12, round 3).
Classifier tests: `python3 -I -m unittest discover -s $S -p test_attestation.py` (11 tests).

**Scope:** every first-parent commit on `origin/main` from the gate's own merge (`eb02a532`, 2026-06-16) to the end of
**2026-07-28 UTC** — the gate's life inside the window GitHub has no run for (`created=2026-06-11..2026-07-28` → `total_count` 0;
the first retained run is 2026-07-29T09:53:56Z) — plus, at the end, the three PRs merged 2026-07-30 with no CI run (the second,
shorter gap). ⚠ **Boundary:** the window is cut in UTC, ⛔ IST. PR #147 (`60aaacfc`, Story 10-1) is dated 2026-07-29 in the
repository's IST commit dates (00:43 IST = 2026-07-28T19:13Z) and had no GitHub run at its head — the first version of this table cut at
IST midnight and omitted it. It is row `60aaacfc` below.

**Verdicts.** `ATTESTED-ALL` — an entry about the story reports a `ci:local` run, or a whole-gate re-run, with every job
green (a flake on an EARLIER run, then a full green re-run of the gate, counts). `ATTESTED-GATES` — anything less: the static /
invariant gates (`schema-diff` among them) are reported green, but the reported run had a job red or skipped, or was cleared only
by a NARROWER invocation (one job re-run, a standalone / "in isolation" run, a selected package), or the wording does not say; an
unclassifiable entry is GATES, never ALL. (The first version defined GATES as "a named red elsewhere called a flake"; the classifier
now also puts static-only, skipped and isolated results here.) `BACK` — merged before `ci:local` existed; ADR-0017 §3 back-attests
it (see the research document's finding on the entry §3 cites). `UN-ATTESTED` — no entry about the story reports a `ci:local`
result; a plan line ("Merge gate: pnpm ci:local") is not a result; never inferred. `AMBIGUOUS` — the words may name the gate rather
than report a run; not counted. `n/a` — not a story (ADR-0017 §4 binds stories). "Scan-root files changed" = the merge's first-parent
diff over `packages/domain/migrations`, `apps/api/src`, `packages/contracts/src`, `fr-100-non-add.yaml`.

**Totals (134 merges; 106 story merges = 104 distinct stories — Story 2.6 merged in three PRs):** by story merge —
ATTESTED-ALL 44 · ATTESTED-GATES 46 · UN-ATTESTED 12 · BACK 3 · AMBIGUOUS 1 (= 106); by distinct story — 42 · 46 · 12 · 3 · 1 (= 104).
(A retrospective commit is never a story: `cb16da6e` "Epic 6 retrospective — … (AI-6-1..6-5) confirmed" is `retro`, ⛔ story AI-6-1.)
UN-ATTESTED merges that changed a scan-root file: 3-6b, 5-9, 6-12, 8-13. Non-story merge that changed one:
`1fbc3d2a` (AI-5-3, a `chore/` branch classed n/a). For those five, the FR-100 evidence is Leg 2 (replay) alone.
The first version of this file said 55 / 33 / 13 / 3 / 1 over 105 and five UN-ATTESTED root-touching merges. Three things moved
the numbers: (1) the whole-entry classifier and a hand re-read of every row it flipped — eleven ATTESTED-ALL → ATTESTED-GATES
(2-1, 2-2, 3-2, 3-10, 4-1, 6-16, 7-3, 7-6, 7-8, 9-2, 9-3); seven rows the stricter rule also flipped were restored to ALL by hand
(2-7, 3-1, 3-3a, 3-8, 6-6, 8-9, 8-11 — a flake on an earlier run, then a whole-gate green run); (2) the parser fix — `2026-07-28c` was
never read, so 9-10 was wrongly UN-ATTESTED and is ATTESTED-GATES; (3) the UTC window — +1 merge, 10-1 (`60aaacfc`), ATTESTED-GATES
(26/28 jobs; the two red were named pre-existing flakes; `schema-diff` green in the reported run).

**Hand promotions (R3-3).** With the hand `TIER` table switched off the classifier gives 31 ATTESTED-ALL / 59 ATTESTED-GATES; the 44 above
includes **13 hand promotions**, each read in full: **2-7, 3-1, 3-3a, 3-8, 6-6, 8-9, 8-11** (an earlier flake or failure, then the whole gate
green) and **4-5, 6-4, 7-5, 8-2, 8-10, 9-6** (a plain whole-gate green with the wording the classifier cannot parse). Rule: ALL needs the entry to
state a whole-gate green result (an N/N or "all jobs"); a red cleared only by a narrower invocation with no whole-gate figure is GATES (4-1, 7-3).
8-2 and 8-10 are the closest calls — each says "28/28 green" and that the first run's flake was "green in isolation" / "innocent in isolation";
neither says in so many words that the whole gate was re-run — kept ALL because the entry itself reports the whole gate 28/28 green.
**Ledger entry ids are not unique:** for June and early-July entries the id is only the date — 271 ids are shared (`2026-06-24` by 14 entries,
`2026-07-04` by 16), so the "words" excerpt, not the id, is the locator. **Leg 2 alone** is the FR-100 evidence for every merge that touched a
scan root without an attested `ci:local` result: the four UN-ATTESTED (3-6b, 5-9, 6-12, 8-13), the AMBIGUOUS **6-10 (9 scan-root files)**, and
`1fbc3d2a`. (3-6b's own entry names `schema-diff` green among its gates, without saying it ran through `ci:local`.) The date column is the
**IST** commit date (`%cI`); the window and gap are UTC — five rows read one day later than UTC (`4b68c060`, `8ce008d7`, `cdd5c136`, `c79adeca`, `60aaacfc`).

**What this table does NOT show** (R2-10): (1) most attesting entries are **dev-time** entries (`… -> review via bmad-dev-story`), written
BEFORE code review — review patches may have landed after (e.g. 3-9); the table says "an entry reports a ci:local run", ⛔ "the
merged tip passed it". ADR-0017 §4 asks for attestation at merge; the ledger does not always have it. (2) `final.py` takes the
BEST entry for a story — an ALL candidate from any entry wins over a GATES one regardless of date. (3) Merges from `chore/`,
`docs/`, `fix/` branches and the retros are classed n/a (28 of 134); one of them, `1fbc3d2a` (AI-5-3, 6 scan-root files), changed
scanned paths — and AI-6-5 shares a PR with AI-6-4 and is not counted separately. For every n/a merge the FR-100 evidence is Leg 2 alone.
(4) A story is matched to its entries by the entry's leading parenthetical; an entry that names the story differently is missed
(this is why `entries.py` reads whole entries, and why its first version — which skipped `2026-07-28c` — mislabelled 9-10).

| Merge (first parent) | Date | Story / kind | Scan-root files changed | Verdict | Ledger entry | Its words (excerpt) |
|---|---|---|---|---|---|---|
| `eb02a532` | 2026-06-16 | 1-16c | 1 | **BACK** | — |  |
| `030fc430` | 2026-06-16 | 1-16d | 3 | **BACK** | — |  |
| `e34d9a8a` | 2026-06-17 | 1-17 | 0 | **BACK** | — |  |
| `480128e3` | 2026-06-17 | other: Local CI mirror — pnpm ci:local + pre-pu | 0 | **n/a** | — |  |
| `455087ea` | 2026-06-20 | chore: epic-1-retro-code-review-ai1-ai9 | 0 | **n/a** | — |  |
| `10b625b1` | 2026-06-20 | 2-1 | 0 | **ATTESTED-GATES** | `2026-06-20` | e. VALIDATION: pnpm ci:local PASSED — 15 static jobs green; integration-tests SKIPPED (no live DB needed for this story).) |
| `74c36510` | 2026-06-20 | 2-2 | 4 | **ATTESTED-GATES** | `2026-06-20` | . VALIDATION: `pnpm ci:local` PASSED — 15/15 static jobs green; integration-tests SKIPPED (no live DB needed). Story 2.2 file Status: review. NEXT: code-review by a DIFFERENT LLM recommended.) \| last_updated: 2026-06-20 (story 2. |
| `d405fe49` | 2026-06-21 | 2-3 | 5 | **ATTESTED-ALL** | `2026-06-21` | . VALIDATION: `pnpm ci:local` PASSED — 16/16 jobs green incl. integration-tests (DATABASE_URL on :5433). Story 2.3 file Status: review. NEXT: code-review by a DIFFERENT LLM recommended.) |
| `6c8db12d` | 2026-06-21 | 2-4 | 14 | **ATTESTED-ALL** | `2026-06-21` | in component. `pnpm ci:local` PASSED — 16 jobs green.) |
| `527cf9a2` | 2026-06-21 | other: ADR-0010 ratified: Cloudflare edge/WAF D | 0 | **n/a** | — |  |
| `142e6444` | 2026-06-21 | 2-5 | 0 | **ATTESTED-ALL** | `2026-06-21` | d. VALIDATION: pnpm ci:local PASSED — 16/16 jobs green incl. integration-tests (DATABASE_URL :5433). Story 2.5 file Status: review. NEXT: code-review by a DIFFERENT LLM recommended; convene Trustee Panel for the AC7 inventory rati |
| `bd6e792e` | 2026-06-22 | other: ADR ratification batch: 18 ADRs ratified | 0 | **n/a** | — |  |
| `6cf3b014` | 2026-06-23 | other: Draft trustee credential-loss & Super-Ad | 0 | **n/a** | — |  |
| `f247e6d6` | 2026-06-23 | other: SA-5: elevate Super-Admin separation of  | 0 | **n/a** | — |  |
| `f168b23c` | 2026-06-23 | other: Trustee consent session 2026-06-23: 9 ru | 0 | **n/a** | — |  |
| `5bfc19ba` | 2026-06-23 | other: Prep deploy+rollback execution-validatio | 0 | **n/a** | — |  |
| `58cae352` | 2026-06-24 | other: Draft R1–R5 Phase-0 framework ratificati | 0 | **n/a** | — |  |
| `278805ee` | 2026-06-24 | 2-6 | 10 | **ATTESTED-ALL** | `2026-06-24` | 40→141). (T10) pnpm ci:local PASSED 16/16 jobs green incl. integration-tests (DATABASE_URL :5433); GitHub Actions suspended — local mirror is the gate [[project_ci_actions_suspension_local_mirror]]. SCOPE FENCES held: no rule eval |
| `7c68963c` | 2026-06-24 | 2-6 | 0 | **ATTESTED-ALL** | `2026-06-24` | 40→141). (T10) pnpm ci:local PASSED 16/16 jobs green incl. integration-tests (DATABASE_URL :5433); GitHub Actions suspended — local mirror is the gate [[project_ci_actions_suspension_local_mirror]]. SCOPE FENCES held: no rule eval |
| `7603b12b` | 2026-06-24 | 2-7 | 6 | **ATTESTED-ALL** | `2026-06-24` | ). MERGE GATE: pnpm ci:local 16/16 GREEN on :5433 [[project_ci_actions_suspension_local_mirror]] — schema-diff accepted the additive table; friction-budget/microcopy/i18n-parity/pii-scrape/benefit-mechanism genuinely UNTOUCHED as  |
| `29d5a374` | 2026-06-24 | 2-6 | 0 | **ATTESTED-ALL** | `2026-06-24` | 40→141). (T10) pnpm ci:local PASSED 16/16 jobs green incl. integration-tests (DATABASE_URL :5433); GitHub Actions suspended — local mirror is the gate [[project_ci_actions_suspension_local_mirror]]. SCOPE FENCES held: no rule eval |
| `bab44654` | 2026-06-24 | other: chore: flip sprint-status 2.6 → done | 0 | **n/a** | — |  |
| `92e08061` | 2026-06-24 | other: chore: ratify ADR-0022/0023/0024 + apply | 0 | **n/a** | — |  |
| `aa34a082` | 2026-06-24 | retro: Epic 2 retrospective + retire AI-cadence | 0 | **n/a** | — |  |
| `56fff0ee` | 2026-06-24 | ai-2-2 | 0 | **UN-ATTESTED** | — |  |
| `f974689b` | 2026-06-24 | ai-2-3 | 0 | **UN-ATTESTED** | — |  |
| `8a741d16` | 2026-06-24 | 3-1 | 3 | **ATTESTED-ALL** | `2026-06-24` | ). MERGE GATE: pnpm ci:local 17/17 GREEN on :5433 [[project_ci_actions_suspension_local_mirror]] — schema-diff accepted the additive table; one transient test-unit parallel-DB flake on first run, reproducibly green on re-run [[pro |
| `01097f56` | 2026-06-25 | 3-2 | 32 | **ATTESTED-GATES** | `2026-06-25` |  to :5433, db:check green, ci:local re-verified; PR-Patch-7 +6 integration tests; PR-Patch-8 /step-up delivery failure now audited+alert-hooked. MIGRATION 0022 member_pariwar_selects (hand-authored carve-out, journal idx 22) appli |
| `b005ca1d` | 2026-06-26 | 3-3a | 22 | **ATTESTED-ALL** | `2026-06-25` | ). MERGE GATE: pnpm ci:local 18/18 GREEN incl. NEW kyc-provider-boundary + live-DB integration [[project_ci_actions_suspension_local_mirror]] (1st run failed 4 jobs cascading from ONE tsc spec-typing error — vitest esbuild transpi |
| `eb79e389` | 2026-06-26 | 3-3b | 17 | **ATTESTED-ALL** | `2026-06-26` | #47 merged to main (ci:local 18/18 green). P8 tx-isolation fix: removed db.transaction() from refreshDigiLockerCerts — drizzle nested BEGIN on already-open pg.PoolClient caused spurious COMMIT defeating withProvider rollback; reve |
| `a90b40ba` | 2026-06-26 | other: chore: flip 3-3b → done in sprint-status | 0 | **n/a** | — |  |
| `4b68c060` | 2026-06-27 | 3-4 | 12 | **ATTESTED-ALL** | `2026-06-27` | ouched). Merge gate ci:local 18/18 green on :5433.) |
| `bdef1a38` | 2026-06-27 | 3-5 | 13 | **ATTESTED-ALL** | `2026-06-27` | ouched). Merge gate ci:local 18/18 green on :5433.) |
| `ce68cd5c` | 2026-06-28 | 3-6a | 16 | **ATTESTED-GATES** | `2026-06-28` | Merge gate pnpm ci:local green — integration-tests (canonical) + 16 other jobs pass; lone test (unit) failure is the known parallel-:5433 f[lake] |
| `5575641a` | 2026-06-29 | 3-6b | 11 | **UN-ATTESTED** | `2026-06-28` | no ci:local result; the dev-story entry names gates green incl. schema-diff: "gates green (member-state-invariant/benefit-mechanism/friction-budget/schema-diff/pii-scrape/…)" |
| `140b8b53` | 2026-06-29 | other: test: fix two pre-existing live-DB integ | 0 | **n/a** | — |  |
| `78fe76d8` | 2026-06-29 | other: chore: upgrade BMad 6.7.1 → 6.9.0 (#53) | 0 | **n/a** | — |  |
| `e8edc7af` | 2026-06-29 | 3-7 | 6 | **ATTESTED-GATES** | `2026-06-29` | ) + login-wall (3); ci:local all 16 static jobs green (lint/typecheck/build/i18n-parity/schema-diff/friction-budget/member-state-invariant/domain-invariants/…). PRE-EXISTING live-DB failures (NOT 3-7, untouched code, root-caused): |
| `da83122b` | 2026-06-30 | 3-8 | 9 | **ATTESTED-ALL** | `2026-06-30` | f correctness. pnpm ci:local on :5433 = 18/18 GREEN (one earlier run flagged test(unit) = the documented jobs integrity-check chunk-boundary concurrent-load suite-timeout; confirmed innocent — jobs suite passes isolated ~1.1s, re- |
| `3e85cfab` | 2026-07-01 | 3-9 | 16 | **ATTESTED-ALL** | `2026-07-01` | #56 merged to main (ci:local 17/17 green). 10 code-review patches applied; 3 deferred items recorded in deferred-work.md.) |
| `66dd3253` | 2026-07-01 | other: chore: flip 3-9-life-events-panel → done | 0 | **n/a** | — |  |
| `46149009` | 2026-07-02 | 3-10 | 14 | **ATTESTED-GATES** | `2026-07-02` | ndow DEFERRED 409). ci:local: 16 static jobs green + integration set green on re-run (@twt/api 288/288); one transient @twt/jobs member-renewal-lifecycle flake on first concurrent run — passes 2/2 in isolation + on re-run (documen |
| `67d954db` | 2026-07-02 | other: chore: flip 3-10-voluntary-withdrawal →  | 0 | **n/a** | — |  |
| `ff3e06a2` | 2026-07-02 | 3-11 | 16 | **ATTESTED-ALL** | `2026-07-02` | l stays green. pnpm ci:local 18/18 GREEN. deferred-work.md DX-1..DX-7 (signed-URL DEFERRED not satisfied; empty placeholders; aspirational load; no settings screen; no rate-limit; enqueue retry). Branch story/3-11-data-export; com |
| `39438d83` | 2026-07-03 | 3-12 | 10 | **ATTESTED-ALL** | `2026-07-02` | sts untouched. pnpm ci:local 18/18 GREEN. Branch story/3-12-rtbf-soft-delete-anonymization; commit manual. Story file: 3-12-rtbf-soft-delete-anonymization.md.) |
| `a60edd4a` | 2026-07-03 | 4-1 | 0 | **ATTESTED-GATES** | `2026-07-03` | ate() DB-now). pnpm ci:local reconciled GREEN: 16 static ✓ + integration-tests ✓; test(unit) flaked once on DATABASE_URL-under-concurrent-load (documented family [[project_known_livedb_test_failures]]) — innocent: turbo test green |
| `5ad5e6a1` | 2026-07-03 | 4-2 | 0 | **ATTESTED-GATES** | `2026-07-03` | URL on :5433); pnpm ci:local 17/17 static gates GREEN (incl. benefit-mechanism/domain-invariants/member-state-invariant); only failure = PRE-EXISTING @twt/jobs member-renewal-lifecycle.test.ts live-DB timeout under 6-package concu |
| `6db32bc3` | 2026-07-03 | 4-3 | 0 | **ATTESTED-GATES** | `2026-07-03` | it:test 48/48; pnpm ci:local 17/17 gates GREEN incl. integration-tests, ONLY failure = DOCUMENTED-INNOCENT @twt/jobs member-renewal-lifecycle.test.ts live-DB timeout under 26-package concurrent load when DATABASE_URL leaks into th |
| `2a95c602` | 2026-07-03 | 4-4 | 0 | **ATTESTED-GATES** | `2026-07-03` | it:test 48/48; pnpm ci:local 17/18 jobs GREEN incl integration-tests/benefit-mechanism — the LONE test(unit) failure = DOCUMENTED-INNOCENT @twt/admin integrity-page.test.tsx async-UI race under 26-package concurrent load (branch t |
| `87a197fd` | 2026-07-04 | 4-5 | 0 | **ATTESTED-ALL** | `2026-07-04` | pecheck clean; pnpm ci:local 18/18 GREEN on a clean run (the intermittent test(unit)/@twt/jobs member-renewal-lifecycle concurrent-load timeout proved DOCUMENTED-INNOCENT — moved between jobs across runs, passes 2/2 in isolation,  |
| `1d62ed40` | 2026-07-04 | 4-6 | 0 | **ATTESTED-GATES** | `2026-07-04` | n in isolation; all ci:local static gates + determinism-replay green — the ONLY red was the documented-innocent @twt/jobs concurrent-load flake (passes in isolation, [[project_known_livedb_test_failures]]). Story file: 4-6-fr-12a- |
| `d08ca874` | 2026-07-04 | 4-7 | 8 | **ATTESTED-GATES** | `2026-07-04` | ci:local caught + fixed one real issue (searchMembers .limit clamp via clampLimit); all real gates green; the count-fragile RLS + admin-RTL + jobs failures proven-innocent shared-DB/concurrent-load flakes |
| `cfc1ac50` | 2026-07-05 | 4-8 | 5 | **ATTESTED-GATES** | `2026-07-04` | t — all green; pnpm ci:local 17/17 non-integration jobs green incl. friction-budget (no-op backend story) + schema-diff (FR-100 no-op); every integration suite green run SERIALLY (domain 532, api 304, validity-service 75, jobs 26, |
| `e953c363` | 2026-07-05 | docs: trustee-consent-session-2026-07-05 | 0 | **n/a** | — |  |
| `c19a95f3` | 2026-07-05 | ai-4-3 | 0 | **UN-ATTESTED** | — |  |
| `5557cda5` | 2026-07-05 | retro: Epic 4 retrospective 2026-07-05: retro d | 0 | **n/a** | — |  |
| `aaa2a501` | 2026-07-05 | 5-1 | 3 | **ATTESTED-GATES** | `2026-07-05` | onto frozen Alert). Merge gate: all 19 static/gate jobs + both determinism gates + integration GREEN; the lone `test (unit)` red = documented flaky live-DB pair (p95-bench/jobs chunk-boundary) surfaced by global DATABASE_URL expor |
| `efa418d5` | 2026-07-05 | 5-2 | 16 | **ATTESTED-GATES** | `2026-07-05` | OST is a follow-up. Merge gate: all 19 static/gate jobs green; the 2 test-job reds under full turbo-parallel ci:local are the DOCUMENTED concurrency flakes (worker-thread determinism >30s timeout + audit-chain seq off-by-one from  |
| `e4d49a87` | 2026-07-06 | 5-3 | 11 | **ATTESTED-GATES** | `2026-07-06` | Merge gate: all static/structural jobs green (lint, typecheck, build, contracts-determinism, channels-determinism, crypto, access-wrapper, schema-diff, RBAC catalog); every 5-3 test passes; remaining ci:local test-job failures are |
| `53e1988a` | 2026-07-06 | 5-4 | 25 | **ATTESTED-GATES** | `2026-07-06` | le typecheck); pnpm ci:local all 20 jobs green except the pre-existing member-renewal-lifecycle concurrency flake (unrelated worker, confirmed innocent in isolation — 1.1s vs its 5s ci:local timeout). 2 deferred to deferred-work.m |
| `6033f8eb` | 2026-07-06 | 5-5 | 22 | **ATTESTED-GATES** | `2026-07-06` | 2). Merge gate pnpm ci:local: all 18 static/structural/determinism gates GREEN (lint/typecheck/build/db-check/contracts-determinism/schema-diff/channels-determinism/determinism-replay/crypto/i18n-parity/friction-budget/pii-scrape/ |
| `64b1961a` | 2026-07-07 | 5-6 | 3 | **ATTESTED-GATES** | `2026-07-06` | ed. Merge gate pnpm ci:local (DB :5433): all 18 static/structural/determinism gates GREEN (lint/typecheck/build/db-check/schema-diff/contracts+channels-determinism/determinism-replay/crypto/i18n-parity/friction-budget/pii-scrape/a |
| `ad05d8c9` | 2026-07-07 | 5-7 | 1 | **ATTESTED-GATES** | `2026-07-07` | l). Merge gate pnpm ci:local (DB :5433): all 19 static/structural/determinism/integration gates GREEN (lint/typecheck/build/db-check/contracts+channels-determinism/crypto/tokens-theme/i18n-parity/pii-scrape/friction-budget/schema- |
| `20974665` | 2026-07-07 | 5-8 | 10 | **ATTESTED-GATES** | `2026-07-07` | d). Merge gate pnpm ci:local (DB :5433): 20/21 jobs GREEN (incl. schema-diff, contracts-determinism, friction-budget, domain-invariants, integration-tests for touched pkgs); the ONLY red is the DOCUMENTED @twt/jobs integrity-check |
| `e9384937` | 2026-07-08 | 5-9 | 8 | **UN-ATTESTED** | — |  |
| `74dd4eee` | 2026-07-08 | ai-5-1 | 0 | **UN-ATTESTED** | — |  |
| `c6a3ceac` | 2026-07-08 | chore: ai-5-2-live-dispatch-integration-test | 0 | **n/a** | — |  |
| `1fbc3d2a` | 2026-07-08 | chore: ai-5-3-compensating-audit-mechanization | 6 | **n/a** | — |  |
| `ba629c0d` | 2026-07-08 | 6-1 | 2 | **ATTESTED-GATES** | `2026-07-08` | n isolation; all 20 ci:local static gates green + build/typecheck/lint; full integration set deterministically green at --concurrency=1 (the @twt/jobs data-export/integrity-check timeout under --concurrency=4 is the documented env |
| `67aff3eb` | 2026-07-08 | 6-2 | 12 | **ATTESTED-ALL** | `2026-07-08` | BASE_URL=:5433 pnpm ci:local → 22/22 jobs GREEN (incl. claim-state-invariant, friction-budget, pii-scrape, schema-diff, access-wrapper-invariants, integration-tests). Story file: 6-2-member-app-claim-filing-flow-ravi-mode.md.) |
| `0c71f7bd` | 2026-07-09 | 6-3 | 7 | **ATTESTED-ALL** | `2026-07-09` | BASE_URL=:5433 pnpm ci:local → 22/22 jobs GREEN (incl. claim-state-invariant, pii-scrape, access-wrapper-invariants [claims module introduces NO hand-rolled runtime compares — goes through shared requirePermissionHook/requireStepU |
| `b49ff66e` | 2026-07-09 | 6-4 | 13 | **ATTESTED-ALL** | `2026-07-09` | all 10 tasks; `pnpm ci:local` PASSED 23/23 jobs green incl. the NEW claim-canonical-id-invariant gate. Delivered exactly the committed single convergence model: lone intake→auto-converge (intake_converged, emitted EXACTLY ONCE — t |
| `8ce008d7` | 2026-07-10 | 6-5 | 16 | **ATTESTED-ALL** | `2026-07-09` |  all 7 tasks; `pnpm ci:local` (DATABASE_URL :5433) PASSED 23/23 jobs green incl. live-DB integration-tests + every invariant gate (claim-state, claim-canonical-id, domain-invariants, pii-scrape, i18n-parity, schema-diff, kyc-provi |
| `126f280b` | 2026-07-10 | 6-6 | 2 | **ATTESTED-ALL** | `2026-07-10` | fix. Two full `pnpm ci:local` runs (23/23 jobs) green; one earlier run hit the KNOWN concurrency-oversubscription flake on an unrelated job (test unit / integration-tests, alternating — [[project_ci_local_concurrency_oversubscript |
| `5697e429` | 2026-07-10 | 6-7 | 9 | **ATTESTED-GATES** | `2026-07-10` |  all 7 tasks. `pnpm ci:local` (DATABASE_URL :5433): EVERY invariant gate green (pii-scrape, schema-diff, claim-state-invariant, claim-canonical-id, domain-invariants, member-state-invariant, i18n-parity, friction-budget, access-wr |
| `96c29f1f` | 2026-07-11 | 6-8 | 12 | **ATTESTED-GATES** | `2026-07-11` | ble. VERIFIED: pnpm ci:local — all 21 invariant gates green; 3 unrelated cross-package concurrency-oversubscription timeouts (niyamavali-workflow, device-token, jobs data-export vacuum — none touch nominee-bank code) confirmed inn |
| `1a918ff3` | 2026-07-11 | 6-9 | 10 | **ATTESTED-ALL** | `2026-07-11` | nt). VERIFIED: pnpm ci:local --concurrency=4 (:5433) — ALL 23 jobs green (exit 0); @twt/domain 465/465, @twt/api 463/463 incl. 11/11 new dpdpa-consent live-DB tests, @twt/events + @twt/contracts clean; full turbo build/typecheck/l |
| `1161b572` | 2026-07-11 | 6-10 | 9 | **AMBIGUOUS** | `2026-07-11` | "Merge gate pnpm ci:local --concurrency=4 :5433 + the new script gate green." — may name the gate rather than report a run; NOT counted as attested |
| `1d0ac1a2` | 2026-07-12 | 6-11 | 15 | **ATTESTED-ALL** | `2026-07-12` | ll assertion. `pnpm ci:local` (DATABASE_URL :5433) = 24/24 jobs GREEN including domain-invariants + claim-adjudication-human-actor-invariant.) |
| `dedd46d5` | 2026-07-12 | 6-12 | 14 | **UN-ATTESTED** | — |  |
| `14c4992e` | 2026-07-13 | 6-13 | 13 | **ATTESTED-ALL** | `2026-07-13` | freeze routes; pnpm ci:local merge gate GREEN. friction-budget disposition (admin-only, no new row). Story file: 6-13-state-trustee-cycle-freeze-approval-bulk-approval-surface.md.) |
| `7d1677f6` | 2026-07-14 | 6-14 | 16 | **ATTESTED-ALL** | `2026-07-14` | ] IMPLEMENTED; pnpm ci:local 24/24 green (lint/typecheck/build/test/contracts-determinism/crypto/pii/friction-budget/schema-diff/all-invariant-gates-incl-claim-adjudication-human-actor/determinism-replay/integration-tests). Landed |
| `1013eba6` | 2026-07-15 | 6-15 | 15 | **ATTESTED-ALL** | `2026-07-15` | 11. Verified: `pnpm ci:local` 24/24 green (lint/typecheck/build/test/db-check/contracts-determinism/crypto/tokens-theme/i18n-parity/pii-scrape/friction-budget/schema-diff/benefit-mechanism/microcopy/domain-invariants/member+claim+ |
| `e7b4957e` | 2026-07-16 | 6-16 | 10 | **ATTESTED-GATES** | `2026-07-16` | tract lockstep 17). ci:local: 21/21 structural+determinism gates GREEN (incl. contracts-determinism, i18n-parity, pii-scrape, schema-diff, domain-invariants, claim-adjudication-human-actor-invariant, access-wrapper-invariants); @t |
| `cb16da6e` | 2026-07-16 | retro: Epic 6 retrospective — 16/16 done; 5 act | 0 | **n/a** | — |  |
| `8d9c40f2` | 2026-07-17 | ai-6-1 | 0 | **UN-ATTESTED** | — |  |
| `4fa669a3` | 2026-07-17 | ai-6-4 | 0 | **UN-ATTESTED** | — |  |
| `e982f8e1` | 2026-07-17 | ai-6-3 | 0 | **UN-ATTESTED** | — |  |
| `b6da4060` | 2026-07-17 | ai-6-2 | 0 | **ATTESTED-GATES** | `2026-07-17` | reen on :5433. pnpm ci:local: all 22 structural gates GREEN + @twt/validity-service 93/93; the ONLY monorepo failure is the pre-existing @twt/domain device-token.spec.ts count-contamination flake (global un-scoped purgeExpiredDevi |
| `b06e1909` | 2026-07-17 | 7-1 | 5 | **ATTESTED-GATES** | `2026-07-17` | tier + 5 RLS); pnpm ci:local ALL 24 structural/determinism gates GREEN incl. the two new pool gates; the ONLY red is the pre-existing UNRELATED device-token.spec.ts count-contamination flake (expected 8 to be 2 — accumulated rows  |
| `4e7a01fd` | 2026-07-17 | 7-2 | 2 | **ATTESTED-ALL** | `2026-07-17` | / 23 subtasks done; ci:local 26/26 GREEN. DUAL-IDENTIFIER SERVICE (the unambiguous core, all sources agreeing): (a) pure `poolLetterCode` — bijective base-26 of pool_index (0→A, 25→Z, 26→AA, 701→ZZ, 702→AAA), member-surface-only,  |
| `cac48977` | 2026-07-17 | 7-3 | 7 | **ATTESTED-GATES** | `2026-07-17` | s/30 subtasks DONE; ci:local reconciled GREEN on a FRESH twt-test-pg container (24 static jobs + unit-no-DB + integration-with-DB all pass; the only red was the ci-local.sh artifact of a globally-exported DATABASE_URL double-runni |
| `d9a73879` | 2026-07-18 | ai-7-1 | 0 | **UN-ATTESTED** | — |  |
| `05a8d500` | 2026-07-18 | 7-4 | 0 | **ATTESTED-ALL** | `2026-07-18` | l-state green; pnpm ci:local GREEN 26 jobs; pool-spawn-saga integration spec 5/5 on twt-test-pg :5433 (projector validates enriched payload). baseline_commit d9a7387. NEXT: code-review 7.4 (prefer a different LLM), then wire the f |
| `d97a9a3c` | 2026-07-18 | 7-5 | 14 | **ATTESTED-ALL** | `2026-07-18` | d all 7 tasks; pnpm ci:local green (26 jobs) incl. integration on :5433. Task 1: two tables — pool_fixed_amount_schedule (effective-window, T&C-modeled: monotonic version, effective_from/until partial-unique open-head, change_type |
| `0b7f8199` | 2026-07-19 | 7-6 | 2 | **ATTESTED-GATES** | `2026-07-18` | .5 lesson); the one ci:local `test (unit)` red was the known concurrency-timeout flake — clean re-run 33/33 exit 0, not a regression. D6 held: NO migration. D3 held: NO contributions table / DB enum (Epic 9 owns the record). D2 cr |
| `b7bbc869` | 2026-07-19 | ai-7-2 | 0 | **ATTESTED-ALL** | `2026-07-19` | bound-payment:check green + FULL pnpm ci:local GREEN — 27 jobs. A stray debugging repro script left by the Acceptance Auditor subagent (apps/jobs/deadlock-repro.mjs) was removed before the lint gate. Story file Status: done. NEXT: |
| `97518bfb` | 2026-07-19 | 7-7 | 1 | **ATTESTED-ALL** | `2026-07-19` | s landed, full pnpm ci:local GREEN (27 jobs), on branch story/7-7-idempotent-payment-reference-amount-lock. Task 1: NEW packages/domain/src/pool/contribution-reference.ts — pure deriveContributionReference({memberId,alertId}) + th |
| `3768b210` | 2026-07-19 | 7-8 | 0 | **ATTESTED-GATES** | `2026-07-19` |  tasks landed, pnpm ci:local 26/26 static jobs GREEN + domain integration 1310 passed (7.8 is DB-free; the integration leg only re-confirms the closeOfCycle barrel added no regression), branch story/7-8-under-funded-cycle-close-of |
| `56e92a7f` | 2026-07-19 | 7-9 | 0 | **ATTESTED-GATES** | `2026-07-19` |  tasks landed; pnpm ci:local on :5433 = all 22 structural gates GREEN + every affected-package suite GREEN (measured-validation 28 core teeth, validity-service determinism/fr12a repointed-and-green, jobs 99/99 incl. the new harnes |
| `63fa6efa` | 2026-07-20 | 7-10 | 7 | **ATTESTED-ALL** | `2026-07-20` |  tasks landed; pnpm ci:local on :5433 = all 27 jobs GREEN (incl. i18n-parity, contracts-determinism, login-wall guard, mobile 29/29, api integration, the pool-* invariant gates). SHIPPED (IS): the 3-screen Hindi-first tutorial (S1 |
| `6d47430c` | 2026-07-20 | retro: Merge pull request #115 from ulanzi1/cho | 0 | **n/a** | — |  |
| `5bb4d83e` | 2026-07-20 | chore: adr-0031-ratification | 0 | **n/a** | — |  |
| `6ec115f0` | 2026-07-20 | 8-1 | 4 | **ATTESTED-GATES** | `2026-07-20` | terse: "Green: domain/events/queue/jobs/api typecheck+lint; 52 alert unit + 15 alert live-DB + 24 gate tests; ci:local." — no job count |
| `b5128a9a` | 2026-07-20 | 8-2 | 11 | **ATTESTED-ALL** | `2026-07-20` | — zero reinvention. ci:local 28/28 green (concurrency-oversubscription flake on first run, green in isolation + re-run — [[project_known_livedb_test_failures]]). OUTSTANDING (recorded openly, NOT faked): (1) AC3 Story-2.2 non-auth |
| `00a82ab8` | 2026-07-21 | 8-3 | 4 | **ATTESTED-ALL** | `2026-07-20` | Verification: `pnpm ci:local` (DB :5433) PASSED — 28 jobs green (incl. test-unit, integration-tests, pii-scrape no-op, friction-budget, i18n-parity, microcopy, alert-state-invariant); 8.2 member-pool.test.ts still 10/10 after the  |
| `1086ab9c` | 2026-07-21 | 8-4 | 12 | **ATTESTED-GATES** | `2026-07-21` | Verification: `pnpm ci:local` (DB :5433) — every static gate + the live-DB integration-tests job GREEN; all Story 8.4 tests pass (domain unit+integration, contracts 439, payment handler, mobile typecheck); the only ci:local failur |
| `6b2c0429` | 2026-07-21 | 8-5 | 5 | **ATTESTED-GATES** | `2026-07-21` | BASE_URL=:5433 pnpm ci:local → 27/28 jobs GREEN (lint, typecheck, build, contracts-determinism, schema-diff, friction-budget, microcopy, i18n-parity, pii-scrape, integration-tests + every domain/pool/alert/claim state-invariant ga |
| `cdd5c136` | 2026-07-22 | 8-13 | 6 | **UN-ATTESTED** | — | only a plan line ("merge gate pnpm ci:local :5433") |
| `7f4f3414` | 2026-07-23 | 8-6 | 6 | **ATTESTED-GATES** | `2026-07-22` | ci:local (2 runs, :5433): domain-invariants first flagged history.ts .limit(named-const) → fixed to .limit(500) literal, now ✓; only red is test(unit)'s concurrency-oversubscription flake |
| `b5f1d673` | 2026-07-23 | fix: mobile-emulator-run | 0 | **n/a** | — |  |
| `ba175f1f` | 2026-07-23 | 8-7 | 11 | **ATTESTED-ALL** | `2026-07-23` | the template. `pnpm ci:local` 28/28 green with DATABASE_URL on :5433.) |
| `1e8a89a4` | 2026-07-24 | 8-8 | 13 | **ATTESTED-ALL** | `2026-07-23` | be rewritten). pnpm ci:local with DATABASE_URL on :5433 = all 28 jobs green; packages/channels/src/ is byte-identical (verified by git diff --stat + channels-determinism untouched). WHAT LANDED: (1) Task-1 relocation into @twt/dom |
| `bb6712bd` | 2026-07-24 | 8-9 | 5 | **ATTESTED-ALL** | `2026-07-24` | is signed off. pnpm ci:local with DATABASE_URL on :5433 = 28/28 green; an earlier run's `test (unit)` red was the known concurrency-contention flake — the identical job re-run standalone and the whole gate re-run both passed clean |
| `554fcdf9` | 2026-07-24 | 8-10 | 0 | **ATTESTED-ALL** | `2026-07-24` | flagged explicitly. ci:local green 28/28 (a first-run @twt/channels failure was confirmed innocent in isolation — the known concurrency-oversubscription class). Non-author human tone-review still OWED.) |
| `3a3bbe06` | 2026-07-25 | 8-11 | 2 | **ATTESTED-ALL** | `2026-07-25` | te/contract change. ci:local 28/28 green (a first run's test/crypto/integration failures were a malformed-DATABASE_URL cascade; both non-DB jobs green in isolation, then whole gate green with sslmode=disable). ONE un-attested DoD  |
| `81225908` | 2026-07-25 | 8-12 | 0 | **ATTESTED-ALL** | `2026-07-25` | ). Merge gate: pnpm ci:local PASSED — 28 jobs green incl. integration-tests on :5433.) |
| `11409fdf` | 2026-07-25 | fix: 8-11-helpline-hi-tone-revision | 0 | **n/a** | — |  |
| `5237b89b` | 2026-07-25 | retro: epic-8 | 0 | **n/a** | — |  |
| `4cd150b0` | 2026-07-25 | ai-8-3 | 1 | **ATTESTED-GATES** | `2026-07-25` | pi unit green; pnpm ci:local (:5433) green EXCEPT a pre-existing @twt/domain concurrency-timeout flake — innocent by isolation (domain runs 1563/1563 alone, [[project_ci_local_concurrency_oversubscription]]). deferred-work.md: H-1 |
| `c79adeca` | 2026-07-26 | 9-1 | 8 | **ATTESTED-GATES** | `2026-07-25` | i-first grief copy. ci:local static gates green + DB-gated domain(1578)/api(640) suites green. Open risk A-grief-fursat-cadence (pending-interview) surfaced, not treated as confirmed.) |
| `43eda589` | 2026-07-26 | 9-2 | 4 | **ATTESTED-GATES** | `2026-07-26` | + domain 986 green; ci:local 26 static/invariant gates + unit + crypto green; integration 17/17 green (isolated re-run — one bundled-run flake of the known live-DB concurrency class, innocence confirmed). baseline c79adec.) |
| `d5c1f7a0` | 2026-07-26 | 9-3 | 12 | **ATTESTED-GATES** | `2026-07-26` | ne-review sign-off. ci:local: 26 gate jobs + integration green; unit suite 37/37 in isolation (the concurrent test-job flake is the known oversubscription class, confirmed innocent per-package). Regression fixed: nominee-console u |
| `6605fb84` | 2026-07-26 | 9-4 | 8 | **ATTESTED-GATES** | `2026-07-26` | pecheck/test green; ci:local 26/27 (lone test-unit non-pass = known CPU-oversubscription flake in unrelated api/jobs specs, each green in isolation). Awaiting code-review.) |
| `f5f7e930` | 2026-07-27 | 9-5 | 6 | **ATTESTED-GATES** | `2026-07-26` | nce green verbatim. ci:local: real jobs green (contracts-determinism fixed); test(unit)/integration-tests red-flakes confirmed innocent in isolation [[project_ci_local_concurrency_oversubscription]]. Awaiting review.) |
| `925874c4` | 2026-07-27 | 9-6 | 1 | **ATTESTED-ALL** | `2026-07-27` | k.md:12). All gates green: ci:local 28 jobs (incl. tokens-theme-check, i18n-parity, friction-budget no-raise, 8.10 no-ingest fence, pii-scrape). On-device emulator build+launch verified; live pill-visual eyeball left to reviewer ( |
| `6e534046` | 2026-07-27 | 9-7 | 16 | **ATTESTED-ALL** | `2026-07-27` | h) at kickoff. pnpm ci:local 28/28 green (DATABASE_URL :5433). -> review.) |
| `b0ed90c9` | 2026-07-27 | 9-8 | 8 | **ATTESTED-ALL** | `2026-07-27` | tion step-up loop). ci:local GREEN (all 27 jobs incl. 8.10 fence + pool-bound-payment + PII-scrape + friction-budget + i18n + all state invariants + integration-tests + lint/typecheck). Four reserved seams CONSUMED (9.1 takeover,  |
| `939d6742` | 2026-07-28 | 9-9 | 7 | **ATTESTED-GATES** | `2026-07-28` | -type fence) green. ci:local --concurrency=4 green on all 26 jobs touching this story; the lone integration-tests failure was 6 load-contention flakes in the UNRELATED @twt/validity-service p95/cache suite — confirmed innocent by  |
| `257aa3bb` | 2026-07-28 | 9-10 | 3 | **ATTESTED-GATES** | `2026-07-28c` | required. Full pnpm ci:local --concurrency=4: lint/typecheck/build/all 25 static gates/test(unit) green for every file this story touches. KNOWN PRE-EXISTING GAP (not a regression of this story, verified via git-stash isolation ag |
| `00921a11` | 2026-07-28 | 9-11 | 4 | **ATTESTED-GATES** | `2026-07-28g` | ry queue-flag gap). ci:local: all 26 static/invariant gates + lint/typecheck/build GREEN; only the 4 known pre-existing baseline flakes remain (confirmed innocent via git-stash reproduction on 257aa3b). Story file Status: review;  |
| `b3122319` | 2026-07-28 | 9-12 | 0 | **ATTESTED-GATES** | `2026-07-28k` | e-scan suites (31); ci:local --concurrency=4 all static+invariant/determinism jobs green; integration-tests re-confirmed the SAME pre-existing accumulated-rows count-assertion flake (cross-pariwar-leak/policy-regression/active-con |
| `d3f0485e` | 2026-07-28 | retro: Merge pull request #146 from ulanzi1/doc | 0 | **n/a** | — |  |
| `60aaacfc` | 2026-07-29 | 10-1 | 14 | **ATTESTED-GATES** | `2026-07-28n` | s = 10.2/10.3/10.4. ci:local: 26/28 jobs green (incl. helpdesk-state- invariant, db-check, schema-diff); the 2 test-job failures are PRE-EXISTING flakes proven independent of this change — RLS exact-count-on-events_log (accumulate |

## Addendum — the three PRs merged 2026-07-30 with no CI run (ADR-0017 still in force)

| PR | Story | Verdict | Ledger entry | Its words (excerpt) |
|---|---|---|---|---|
| #151 | 10-4 | **ATTESTED-GATES** | `2026-07-30a` | Task 9: ci:local — ALL 26 static gates green; 2 real failures fixed (inline-clampLimit gate + an sla test-fixture bug); the 3 remaining @twt/domain integration failures are PRE-EXISTING shared-DB accumulation flakes |
| #153 | 10-5 | **ATTESTED-GATES** | `2026-07-30d` (+ `2026-07-30e`) | 18 static gates green (no invariant gate flags news_posts — D1 holds). ci:local residual failures proven pre-existing infra … / review: domain-invariants + schema-diff + pii-scrape gates green |
| #154 | 10-6 | **ATTESTED-GATES** | `2026-07-30g` (+ `2026-07-30h`) | pnpm ci:local 28/28 static gates green (isolated live-DB spec run separately …) / review: pnpm ci:local 28/28 static gates + live-DB isolation run independently re-verified post-patch |
