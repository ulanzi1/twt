---
baseline_commit: ef148492
---

<!--
PINNED: `ef148492` = `origin/main` (`git fetch origin` 2026-12-12, at authoring — Story 14.4 had just landed, records commit
`ef148492`). Authored in its OWN worktree
`/Users/dev/Developer/projects/TWT/.claude/worktrees/14-5-fr-100-benefit-mechanism-tag-verification`, branch
`story/14-5-fr-100-benefit-mechanism-tag-verification-continuous-ci-gate-final-closure` (upstream UNSET — push with an explicit refspec,
[[project_story_branch_upstream_is_main]]). The main checkout was ⛔ switched ([[feedback_commit_on_story_branch]],
[[feedback_shared_tree_branch_switch]]); a peer session (`twt-71`, idle) was live. Every claim below was traced at `ef148492` on
2026-12-12 by read-only commands, the runtime write path (F2) by reading code end to end, and the CI facts (F8) by `gh api` the same day.
Re-locate by FUNCTION, ⛔ by line number.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): on its MERITS,
D2 is the author's. The one finding that LOOKS like a Panel matter — "a trustee can publish a `reserve` rule today" (F2) — is, with the citations
stripped, "the code does not enforce a commitment the Trust already ratified". THE ANCHOR is ratified ADR-0015 (Decision `2026-06-21-059`,
*"Trustee-ratified"*): Context *"v1 ships only `pool`-tagged rules"*; Consequences — `reserve` activation is *"a deliberate, trustee-attested
config flip rather than an accidental untagged-rule landing"*; plus PRD FR-100 *"No v1 rules tag as `reserve` yet"*. ⚠ NOT the anchor:
Decision `2026-08-21-144` cl.1 — it reads *"**A `benefit_mechanism` widening is NOT authorised by this entry**"* and means an ENUM widening (a new tag
value for a publication clause), ⛔ runtime use of `reserve`; it does ⛔ rule on this. No ruling gives `pariwar_admin` (holder of
`niyamavali.amend`) a power to author `reserve` rules — the admin option is Story 2.4's engineering default (its Open Question 4). Whether to
enforce a ratified commitment, and how, is the AUTHOR's (D2). It changes ⛔ what a member is told, owed, or disclosed. If BigDev instead wants
the Panel to decide whether v1 may carry a trust-paid rule at all, that is a NEW question (a freeze-row amendment) and is ⛔ this story.
⚠⭐ BUT two RATIFIED ADR-0015 clauses are touched, and the template's §0 lists *"a ratified clause that must be SUPERSEDED, narrowed or
extended"* as THE PANEL'S: (1) §6 assigns the `v1_only` flip to 14.5 (F7) — closing 14.5 without it supersedes that; (2) the Migration /
pivot path says `reserve` *"is admitted via `v1_only: false` … never a gate code change"* — under D2 = A the flip alone no longer admits
`reserve` (the CHECKs must be dropped by a migration). Whether these need the Panel or an author-commit is D7 — BigDev's call at Task 0.2,
⛔ settled here. ⚠ D3 is different: its whole effect lands AFTER the v2 flip (under D2 = A every v1 row is `pool` anyway), so a PERMANENT freeze would
pre-decide a v2 design question — D3 is therefore offered as v1-era and reversible, ⛔ permanent (see D3).

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard.

NUMBERS (⛔ claimed by this file — "the next free AT THE COMMIT THAT TAKES IT"): ledger letter — `2026-12-12d` is free on every ref at
authoring (main holds `a`–`c`); a migration number ONLY if D2 = A (`<MIG>` — the highest on main is `0236`); an error code ONLY if D2 = A
(`niyamavali.benefit_mechanism_not_permitted`, a domain-owned string — ⛔ an `openapi/v1.yaml` change, see F2) and a second ONLY if D3 = A
(`niyamavali.benefit_mechanism_immutable`; both unused at authoring). This story mints ONE decision entry per D7 (Task 0.3 — a Panel
ratification under D7 = A, or an author-commit under D7 = B; number = the next free in `.decision-log.md` at that commit), ⛔ permission,
⛔ roster row, ⛔ ADR (D6 = A).
-->

# Story 14.5: FR-100 `benefit_mechanism` Tag Verification — Continuous CI Gate Final Closure `[GOVERNANCE]`

Status: done

## Story

As Solo Builder closing Epic 14's FR-100 `benefit_mechanism` enum-tag verification commitment,
I want the `benefit_mechanism` tag CI gate (Story 1.16d) verified as holding with every v1 rule tagged `pool` — with the evidence recorded
exactly as strong as it is, and ADR-0015's ratified "v1 ships only `pool`-tagged rules" made true for every writer where it is found not to be —
so that the forward-compat `reserve` enum value is reserved-but-unused per the v1 commitment, and v2 `reserve` rules can only ever be
greenfield additions.

Epic source: `epics.md` Story 14.5 (`### Story 14.5:`, ~L9131). The statement above is this story's (it adds the runtime half); the epic's own
text is unchanged, and the AC below RESTATE its ACs with the facts found.

## 📜 Policy meaning (AI-10-1)

ADOPTED — BigDev answered D2 = A and D3 = A (2026-12-12); amended at Task 0.3 (2026-12-14). This story **adds a predicate** — on which rules may be
WRITTEN to the registry (`benefit_mechanism` must be `pool` while v1; under D3 = A an amendment may ⛔ change a clause's mechanism, for as
long as the v2 design keeps that rule). It does ⛔ add or change a predicate on a MEMBER's access to a benefit: every clause that exists today
is `pool` (F1 — a SOURCE fact; the live-DB leg, AC-1 (b), is still owed — AC-1 (b)) and is evaluated exactly as before. The one member-terms sentence it
protects: *"In this version, every rule that decides whether a family gets help is a rule about the members' shared contribution pool; a rule
for help paid from the Trust's own funds cannot be written in this version — if such help is introduced later, its rules are written as new
rules."* (⚠ Deliberately ⛔ "until it is launched" — the PRD promises no launch; ⛔ "a rule members rely on is never changed" — pool rules are
amended routinely through the ratified draft → publish workflow; ⛔ "existing rules keep their type" — D3 is v1-era and the v2 design may lift
it.) Checked against the
Niyamavali (the prose rulebook — ⛔ ratified spec, [[feedback_niyamavali_rulebook_not_spec]]; local copy only, `docs/legal/` is git-ignored
by design and the canonical copy lives in the private legal repo, ⛔ checked): it carries ⛔ trust-paid / Durghatana Sahayata benefit; its
only accident reference is a cause-of-death example under the pool death benefit — ⛔ a `reserve` rule. Result: consistent; nothing to
reconcile.

## The sources this story builds on

| Source | What it gives |
|---|---|
| `_bmad-output/implementation-artifacts/1-16d-benefit-mechanism-tag-ci-gate.md` | The gate's contract (AC-1…AC-7), its 10 review deferrals, and the hand-off to this story (AC-5, AC-6) |
| `scripts/benefit-mechanism/{check.ts,lib.ts,lib.test.ts,seed-records.test.ts,README.md}` + `benefit-mechanism.yaml` | The gate as built; the config (`v1_only: true`, `v1_permitted: [pool]`, `seed_globs: [packages/domain/seed/niyamavali-*.sql]`) |
| `docs/adr/ADR-0015-benefit-mechanism-tag-ci-gate.md` (**ratified** 2026-06-21, Decision `2026-06-21-059`) | ⭐ THE §0 anchor: Context "v1 ships only `pool`-tagged rules"; Consequences "a deliberate, trustee-attested config flip"; Migration path "admitted via `v1_only: false` … never a gate code change". §6 "1.16d installs; 14.5 closes" — and it assigns 14.5 the `v1_only` flip (F7) |
| `epics.md` Story 1.16d AC (L1394) | Scopes "only `'pool'` is permitted on inserts" to the gate: *"the gate inspects rule fixtures, migrations, and seed data in CI and asserts …"* (F2) |
| PRD FR-100 | "No v1 rules tag as `reserve` yet"; Durghatana Sahayata's Niyamavali rules out of scope for v1 |
| `_bmad-output/research/fr-100-schema-diff-verification.md` (Story 14.4, LANDED `ef148492`) + its `-evidence/` folder | ⭐ The sibling's three-leg method and its REUSABLE machinery: the CI-run fetch, the ledger-attestation table (Leg 1b), the replay harness. §4 holds the jointly-owned non-additive commitment — 14.5 CITES it, ⛔ restates it as its own |
| `docs/adr/ADR-0017` (superseded) + `ADR-0047` + `scripts/land.sh` | The CI windows with no provider record and the merge-gate history — identical for this gate (F8) |
| `architecture.md` §1.13 **Hook 1** | The authoritative enum spec: two values; v1 ships only `pool`; `reserve` exists so v2 adds without re-tagging |
| `.decision-log.md` Decision `2026-08-21-144` cl.1 (Trustee-ratified) | *"⛔ **A `benefit_mechanism` widening is NOT authorised by this entry**"* — an ENUM widening for a publication clause; ⛔ the §0 anchor (it does ⛔ rule on runtime `reserve`). Freeze row 12 (`epics.md` L565) commits the enum is REQUIRED on every v1 rule, ⛔ "pool only" |
| `packages/domain/src/feature-flags/capability-bar.ts` `FROZEN_BEHAVIOUR_MARKERS` | Rejects any capability-bar entry naming `benefit_mechanism` (freeze row 12) — so the flip can ⛔ be a "capability-bar update" (F7) |
| `packages/domain/migrations/{0014,0015,0071}_*.sql` | The pg enum and the three columns that carry it; the clause immutability trigger (F2, F6) |
| `apps/api/src/modules/rules/index.ts`, `packages/domain/src/niyamavali/{drafts,write}.ts`, `apps/admin/src/modules/niyamavali-admin/DraftForm.tsx` | The runtime path by which a `reserve` clause is published today (F2) |
| Sibling Story 14.4 (done) and 14.7 (`backlog`) | Joint invariant owner / ⚠ 14.7 is NAMED by ADR-0015 as the flip's trustee-attested ADR, but its five bars (WAF, KYC, flags, observability, virtualisation) ⛔ include it — an unbacked pointer (F7) |
| `_bmad-output/test-artifacts/atdd-scaffolds/asr-11-fr100-schema-diff-and-benefit-mechanism.spec.ts` | Names "Target stories: … Story 14.5"; `test.skip` legs ("v1 ships ZERO `reserve`-tagged rules"; "every rule-evaluation audit line includes benefit_mechanism") — dispositioned at AC-6 |

## ⭐ THE INVARIANTS

1. **The record claims no more than the evidence shows** — 14.4's rule, carried whole: GitHub CI history (provider-attested), ratified
   local-gate attestation (ADR-0017 ledger, developer-attested) and replay (today's checker on old trees, attested by nobody at the time) are
   three vocabularies, ⛔ merged ([[feedback_closure_language_precision]], [[feedback_negative_claims_checkable_in_repo]]).
2. **⛔ Back-fill.** No run reconstructed; no "ran" inferred for a window with no runs ([[feedback_record_unattested_no_backfill]]).
3. **A green gate proves only what it covers** ([[feedback_gate_scope_semantic_coverage]]). The gate reads SQL source files; the epic's
   "inserts" is scoped to that scan (Story 1.16d AC), while ADR-0015's "v1 ships only `pool`" binds every writer. F2/F3 show the gap between
   the two — the record says so, and the final-state proof uses a source INDEPENDENT of the gate (a live database).
4. **v1 `pool` rules stay untouched and replay-identical** — the epic's AC 2; traced to what enforces each part, or written "no test enforces
   this" ([[feedback_trace_internal_state_never_cite_decision_text]]).
5. **The flip is ⛔ this story's — and that is SUPERSEDED in a decision entry, ⛔ reinterpreted.** `v1_only: true` stays; ratified ADR-0015 §6
   names 14.5 as the flipper, so the D7 entry (Panel or author-commit — BigDev's call) reassigns it (owner: UNASSIGNED — ⛔ Durghatana
   Sahayata activation story exists) ([[feedback_supersede_never_reinterpret]], F7).

## Found facts (traced 2026-12-12 at `ef148492`)

**F1 — The gate is green now, and checks (a) and (c) have had teeth since Story 2.3.** `pnpm benefit:check`: config v1, `mechanisms [pool,
reserve]`, `v1_only=true`, `v1_permitted [pool]`; check (b) enum matches; check (c) `clause_versions` vs snapshot `0020_snapshot.json` → 0
findings; check (a) **236 migration `.sql` + 1 declared rule-source file → 23 rule records**, 0 findings. `pnpm benefit:test` **48/48**
(`lib.test.ts` 44, `seed-records.test.ts` 4). The 23 records are ALL from `packages/domain/seed/niyamavali-v1-clauses.sql` (9 `INSERT …
(cols) VALUES … ON CONFLICT DO NOTHING` statements, 23 tuples, every one `'pool'`); ⛔ migration inserts a clause. `seed-records.test.ts` pins
the count (23) and the sorted id list (`niy.concealment.r14` … `niy.special-death.r9-suicide-murder`). ⚠ This worktree has ⛔ `node_modules`
at authoring — re-run both commands here after `pnpm install` (Task 0.1); a static recount agrees (44 + 4 `it(` calls, ⛔ `.each`/`.skip`;
23 `'pool'` tuples, 0 `'reserve'`).

**F2 — ⚠⭐ Epic AC 1's "only `'pool'` permitted on inserts" HOLDS as the epics scope it — Story 1.16d's AC (L1394) makes it an assertion of
the CI gate over "rule fixtures, migrations, and seed data". But ADR-0015's ratified "v1 ships only `pool`-tagged rules" is enforced by
NOTHING at runtime: a `reserve` clause can be published today.** (So the record says: epic AC 1's INSERT CLAUSE met as Story 1.16d scopes it — ⛔ the
whole of AC 1, whose "ran continuously" and "tags zero v1 rules" halves are AC-2's and AC-1 (b)'s to evidence; a runtime gap against the
ratified ADR found.) Traced end to end (cite code, ⛔ comments):
- **DB:** `0014_wakeful_franklin_storm.sql` creates `TYPE benefit_mechanism AS ENUM('pool','reserve')`; three columns use it, each `NOT
  NULL`, ⛔ DEFAULT, ⛔ CHECK on the value — `clause_versions` (0014), `clause_drafts` (0015), `pools` (`0071_pools-lifecycle.sql`). No later
  migration alters any of them (only 0014 / 0015 / 0071 mention the column). The only `check()` on `clause_versions` is `version >= 1`.
- **Wire:** `BenefitMechanism = z.enum(['pool','reserve'])` is the type of the create-draft body (`clause.ts` `CreateDraft…` create arm),
  the amend arm (optional) and the update-draft body (optional); ⛔ refine narrows it. `openapi/v1.yaml` carries `enum [pool, reserve]` on
  two responses (`ClauseVersionResponse`, `ClauseDraftResponse`) and THREE request bodies (`CreateDraftBody` create + amend arms,
  `UpdateClauseDraftRequest`).
- **Admin UI:** `DraftForm.tsx` renders `<option value="pool">Pool (crowdfunded daan)</option>` and **`<option value="reserve">Reserve
  (trust-paid)</option>`** (default `pool`); `derive.ts` passes the value through for create and edit; the route
  (`/p/$pariwarId/niyamavali`) is mounted unconditionally. `apps/admin/tests/niyamavali-derive.test.ts` asserts `reserve` is PASSED
  THROUGH (accepted, ⛔ rejected).
- **API → domain:** `POST …/clauses/drafts` (`niyamavali.amend`) stores `body.benefitMechanism` (create) or `body.benefitMechanism ??
  prior.benefitMechanism` (amend); `PUT …/drafts/:draftId` can set it on any draft; **publish** runs amend-scope, naked-PII and non-author
  tone-review checks, then passes `draft.benefitMechanism` to `createClause` / `amendClause` — ⛔ check on the value. `drafts.ts`
  (`createDraft`, `updateDraft`) and `write.ts` (`insertClauseV1`, `amendClause` with `input ?? prior`) store it as given; `splitClause` and
  `mergeClauses` also write through `insertClauseV1`. ⚠ ORDER at publish: the route commits its `niyamavali.amended` audit line on a SEPARATE
  connection (`audit.writeAuditEntry(deps.servicePool, …)`) BEFORE it calls the writers — the file's header rule is "publish preconditions …
  all BEFORE the audit write" (the PII check obeys it). A writer-level guard alone would leave a committed 200 audit line behind (D2 (v)).
  The admin form shows the mechanism select on the CREATE arm only; the amend body never carries one — but `PUT …/drafts/:draftId` sets it on
  any draft, amend drafts included. Other writers: `scripts/seed-placeholder-tc.ts` (`'pool'`) and the seed `.sql` — nothing else.
- **Nothing reads the flag at runtime.** `BENEFIT_MECHANISM_V1_ONLY` exists only in a yaml comment and the gate; `benefit-mechanism.yaml`
  is read only by `scripts/benefit-mechanism/check.ts` and `seed-records.test.ts`; ⛔ env var.
- **Consumers pass it through:** `niyamavali-engine` (`types.ts`, `evaluate.ts`, `interpret.ts` — provenance only), `validity-service`
  (`types.ts`, `r7-candidate-scan.ts`, `payload.ts`), the public render — ⛔ filter, skip or rejection by mechanism. ⇒ **a published
  `reserve` clause would be evaluated against members exactly like a `pool` clause.**
- **Pools:** `spawn.ts` `V1_SPAWN_BENEFIT_MECHANISM = 'pool'`; `planCycleSpawn` resolves `input.benefitMechanism ?? 'pool'`; the production
  caller (`apps/jobs/src/cycle-spawn.ts`) omits it; the child reads the spec through an unvalidated cast; the event schema (`pool/events.ts`)
  accepts both values; the projector (`pool/project.ts`) inserts it. ⛔ `=== 'pool'` assertion on any write path.
- **⇒ Path (REACHABLE, [[feedback_trace_reachability_before_escalating]]):** a holder of `niyamavali.amend` picks "Reserve (trust-paid)" (or
  calls the API) → `clause_drafts.benefit_mechanism = 'reserve'` → submit → tone-review by a DIFFERENT holder of `niyamavali.review` →
  publish → `INSERT clause_versions … 'reserve'`; every later amend inherits it (`?? prior`). Not live: merge ≠ go-live
  ([[project_not_in_production_merge_is_not_golive]]) — but nothing between here and go-live closes it.

**F3 — What the gate can ⛔ see.** It reads migration `.sql` + `.sql`/`.json` files matching `rule_sources` globs + the snapshot + the enum
file. Unseen: (i) every RUNTIME write (F2); (ii) `.ts` writers — `scripts/seed-placeholder-tc.ts` calls `niyamavali.createClause(…,
benefitMechanism: 'pool')` (`check.ts` skips non-`.sql`/`.json`; `fixture_globs: []`); (iii) `clause_drafts` and `pools` (only
`rule_sources.tables: [clause_versions]` is scanned); (iv) SQL forms its extractor does not parse — an `INSERT` with no column list,
`INSERT … SELECT` (the VALUES lookup is not anchored to the statement, so it is skipped or mis-paired), dynamic `EXECUTE` in `DO $$`. ⛔ Today's
migration or seed uses form (iv); every test fixture that writes a clause or pool writes `'pool'` (≈30 raw-SQL inserts + helpers defaulting
to `'pool'`; two `INSERT … SELECT` copies of an existing pool's value). Tests that write `'reserve'`: only the pure gate validator legs (a
finding while `v1_only`) and `niyamavali-derive.test.ts` (passed through) — ⛔ test writes `reserve` to the database and expects a rejection.

**F4 — "The `reserve` enum value exists in the type definition" — there are at least TWELVE definitions, three pinned.** The five
primary: Zod `BenefitMechanism` (`packages/contracts/src/rules/benefit-mechanism.ts`); pg enum (0014); drizzle `pgEnum`
(`schema/clause_versions.ts`, reused by `clause_drafts.ts` / `pools.ts`); `openapi/v1.yaml` (five `enum` sites, emitter-generated);
`niyamavali-engine/src/types.ts`. Plus independent copies: a second contracts Zod enum (`contracts/src/members/validity.ts`
`ProvenanceEntryDto.benefitMechanism`); `domain/src/pool/events.ts` (`poolBenefitMechanismSchema`); `domain/src/snapshot-adapters/pool-v1.ts`;
TS unions in `pool/project.ts`, `pool/snapshot.ts`, `validity-service/src/types.ts`, `apps/admin/…/niyamavali-admin/derive.ts`. Pins: gate
check (b) (Zod == yaml `mechanisms`); `packages/contracts/tests/rules.test.ts` "benefit_mechanism lockstep" (drizzle `pgEnum` == Zod ==
`[pool, reserve]`); `contracts:check-openapi-determinism` (yaml == emitter). Every other copy, and the LIVE pg enum, is pinned by nothing —
the live-schema leg (AC-1 (b)) reads `pg_enum` directly. Re-grep `'pool'.*'reserve'|pool \| reserve` at the tip; write "at least" if unsure.

**F5 — Every v1 clause in the tree is `pool`; the live database has never been asked.** F1 is a source fact. ⛔ Leg has ever queried a
migrated + seeded database for `SELECT benefit_mechanism, count(*) FROM clause_versions` (or `clause_drafts`, `pools`). That is the
independent final-state proof (AC-1 (b)).

**F6 — ⚠ "v1 `pool`-tagged rules remain untouched" (epic AC 2): the immutability trigger does ⛔ cover the mechanism.** `0015_strong_cerise.sql`
`clause_versions_reject_immutable_update()` rejects an UPDATE of `payload` / `clause_id` / `version` only; `benefit_mechanism` is UPDATE-able
at the DB level and `twt_app` holds UPDATE on `clause_versions` (0014 grants). ⛔ Application path updates it today (searched: none). And an
AMEND may change it: `amendClause` takes `input.benefitMechanism ?? prior` — a new version of a `pool` clause can be written as `reserve`,
which is precisely "re-tagging an existing rule", the thing Hook 1's `reserve` value exists to make unnecessary. Both stay open
after the v2 flip too (D2's CHECKs are dropped then; these paths are not CHECK-dependent) — ⇒ D3.

**F7 — ⚠ The `v1_only` flip is ⛔ 14.5's to make — and three files, one of them RATIFIED, say it is.** The epic says *"the flag flips at v2 /
Durghatana Sahayata activation"* — an event that has not happened (Durghatana Sahayata is v2; ⛔ story in this sprint builds it). Yet
ADR-0015 §6 (**ratified**) says 14.5 *"…then **flips `v1_only: false`** at v2"*; `scripts/benefit-mechanism/README.md` "Relationship to Story
14.5" and the `deferred-work.md` "Story 14.5 hand-off" line repeat it; the 1.16d review deferral "`v1_permitted` becomes dead code when
`v1_only` flips to `false` at Story 14.5" is keyed to it. ⚠ And the owner the text points AT is empty: ⛔ Durghatana Sahayata activation
story exists (`epics.md`, `sprint-status.yaml` — rows 14-1…14-7 only); ADR-0015's "trustee-attested ADR per Story 14.7 (capability-bar
update)" is unbacked — 14.7's five bars ⛔ include it, and `capability-bar.ts` `FROZEN_BEHAVIOUR_MARKERS` REJECTS any bar entry naming
`benefit_mechanism`. ⇒ This story leaves `v1_only: true`, and because quoting a ratified ADR with a finding beside it while closing the story
it names would be a reinterpretation, a decision entry must SUPERSEDE §6's assignment (D7 — the template puts superseding ratified text
with the Panel; BigDev decides): the flip's trigger is the (unwritten) Durghatana Sahayata activation, its owner UNASSIGNED, its instrument
a trustee-attested ADR (⛔ a capability-bar entry). ADR-0015's text stays byte-unchanged and is quoted with that entry's number beside it ([[feedback_supersede_never_reinterpret]]).

**F8 — CI continuity: the same windows as 14.4, starting the same day.** The gate landed 2026-06-16 (`030fc430`, PR #27, 15:19 IST — the
same day as schema-diff's PR #26, `eb02a532`, 13:29 IST); `pnpm ci:local` has run `benefit-mechanism` (`pnpm benefit:test && pnpm benefit:check`, `scripts/ci-local.sh`) since
its own introduction (`480128e3`, PR #29, 2026-06-17). GitHub has ⛔ run of any workflow 2026-06-11…07-28 (ADR-0017's provider suspension,
ENDED) and ⛔ `ci.yml` run 2026-07-29 16:12Z → 07-31 04:04Z (14.4-N1). **Leg 1 headline: see "F8 — Leg 1 numbers" below** (one-off `gh api`
fetch at authoring; the dev RE-FETCHES at the tip and retains the script — the authoring fetch lives only in the session scratchpad).
`main` has ⛔ required status checks; `land.sh` accepts a skipped or ABSENT job (14.4-N4 — applies to this job unchanged); `ci.yml`'s
`on.*.paths` filter is unpinned (14.4-N5) and DOCS-ONLY changes skip CI only since 2026-10-12 (`ci.yml` L3, "BigDev 2026-10-12"). ⛔ Test pins the
`benefit-mechanism` job's wiring (14.4's `ci-wiring.test.ts` pins `schema-diff` only) ⇒ D4.

**F8 — Leg 1 numbers (authoring fetch, 2026-12-12 ~06:30Z; re-fetch at the tip).** `ci.yml`: **575** runs (API `total_count` 575;
2026-06-08 → 2026-12-12T06:21Z); job `benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)` present on **558** (the 17 without it are
2026-06-08…06-10, before the job existed). **First run carrying the job: 2026-07-29T09:53:56Z** (run `30441497654`) — the job was added
2026-06-16 inside the no-run window, so ⛔ GitHub run exists for its first six weeks. Latest attempt: **550 success · 0 failure · 0 skipped ·
8 cancelled**; any attempt (595 job attempts over 34 re-run runs): 587 success, the same 8 cancelled, **0 failure ever**. The 8 cancellations
(runs `31959603496` #192, `32102336059` #197, `38056698700` #268, `38197643108` #273, `40116100766` #302, `40887433074` #310,
`41797570279` #323, `46905937847` — head `493fd6b9`, `commits/{sha}/pulls` empty, branch's PR #368 merged at a different head) are each
followed by a newer run on the same ref 8–68 s later with the job `success` — *consistent with* `concurrency … cancel-in-progress: true`
(`ci.yml` top); the cause is ⛔ read from the API. ⚠ Run `38056698700`: every step `success` incl. both `benefit:*` steps, job marked
`cancelled`. By month (latest attempt): Jul 12/12 · Aug 137+2c · Sep 69 · Oct 152+4c · Nov 106+1c · Dec 74+1c. `gh api
…/actions/runs?created=2026-06-11..2026-07-28` → `total_count 0` (any workflow). ⇒ F9's red appears on ⛔ GitHub run; its only record is
`seed-records.test.ts`'s own comment ("the live CI-local pre-push run caught") and commit `5f0ad6d4` — ⛔ infer more (e.g. "it was never
pushed").

**F9 — The gate's history has one recorded red, caught locally.** `5f0ad6d4` (2026-08-12, Story 10.20): *"fix stale benefit-mechanism gate
expectation — Task 4's seed addition never updated it"* — `seed-records.test.ts`'s count/id pin went red when `niy.moderation.dwell` was
seeded; the pre-push `ci:local` caught it (that test's own comment says so). It is a PIN red (the expected list), ⛔ a tag violation — the
record must say which. ⛔ GitHub run shows it (F8 Leg 1 numbers).

**F10 — Check (c) reads a snapshot that stopped at migration 0020 (14.4-N6).** `0020_snapshot.json` carries `clause_versions` and
`clause_drafts`, each with `benefit_mechanism` (`type benefit_mechanism`, `notNull: true`) and the enum `public.benefit_mechanism = [pool,
reserve]`. `pools` (migration 0071) is in ⛔ snapshot and ⛔ in `rule_sources.tables` — its column is seen by ⛔ gate. The live-schema leg is
the only proof for `pools`.

**F11 — Stale text that asserts what is no longer (or never was) true** (mirror of 14.4's F12): `scripts/benefit-mechanism/README.md` — the
checks table (L31, L33) says (a) and (c) are "No-op" (both ENFORCING since 2.3), the whole "No-op until Epic 2" section (L61-70), L80-82,
the usage comment (L137, "0 rule records / no rule table → no-op"), "it runs continuously on every PR across Epic 2 + downstream consumers"
(L125-126; F8 refutes it for 06-16…07-28 and 07-30), "14.5 … then flips `v1_only: false`" (L129, F7); `check.ts` — header "NO-OP UNTIL
EPIC 2" (L14-22), comments at L101 ("Empty at v1"), L163, L173 ("no-op until Story 2.3" / "no-op at v1"), the failure text at L220
("… continuous-gate closure at Story 14.5") and the success line **"every rule record (0 at v1) carries…"** (L207, printed after "→ 23 rule
record(s)" and a `▸ Findings` header); `lib.ts` comments L31, L35, L189; `packages/contracts/src/rules/benefit-mechanism.ts:8` ("Story 14.5
(epics L4324) verifies" — 14.5 is now at `epics.md` ~L9131); `.github/workflows/ci.yml` job comment (L414-438: "NO-OP UNTIL EPIC 2",
"flips v1_only at v2"); `benefit-mechanism.yaml` header (L20 "NO-OP UNTIL EPIC 2", L30-32 "the continuous-gate final-closure recorded at
Story 14.5 (gate ran across Epic 2+ …)") while its own `rule_sources` comment says ENFORCING; `deferred-work.md` "Story 14.5 hand-off" line;
ADR-0015 §6 (ratified — quoted, ⛔ edited). Also: `epics.md` architectural-freeze **row 12** (L565) names the "schema-diff CI gate" as the
row-12 enforcer — it is the `benefit-mechanism` gate (record as an observation; annotate only under D6). Observation only:
`docs/spec-to-cadence-reconciliation/per-tier-surface-estimates/tier-3-admin-audit.md` (L29, L69) maps "Feature flags management UI" to
"Epic 14 (Story 14.5)" — old numbering.

**F12 — Open deferrals keyed to this gate.** 1.16d review deferrals (10, `deferred-work.md` "Deferred from: code review of
1-16d-…"): CI timeout (now `timeout-minutes: 10` — likely *no longer applies*), `setup-node` cache path (`cache-dependency-path:
pnpm-lock.yaml` is now present, `ci.yml` ~L448 — likely *no longer applies*), `resolveGlobs` symlink loop,
`collectMigrationSql` scans all (Carried forward at 2.3), `v1_permitted` dead after the flip (keyed to 14.5 — F7), `extractFromJsonSeed` sibling
objects (Carried forward at 2.3), enum import path not anchored, `loadLatestSnapshot` silent null, SQL `NULL` message (Carried forward at 2.3),
test module-level parse. Plus the 1.16d "Resolved via explicit deferral" `pools.benefit_mechanism` cross-check (trigger "the pool registry lands
at Epic 8" — the trigger FIRED at 0071 and nothing was built: F10), `CR-4.3-D5` (seed pin checks count + ids, ⛔ shape — its text still
says `toHaveLength(14)`; the pin is 23), and `CR-D0-AI39` (the 2.3 teeth-confirmation obligation — marked SATISFIED for Story 2.5 only; ⛔
note for 2.3 found). Plus the ATDD scaffold `asr-11-fr100-schema-diff-and-benefit-mechanism.spec.ts` (Sources) — its `test.skip` legs name
14.5. Each gets a disposition (AC-6); ⛔ rebuild.

## Decisions — ANSWERED (BigDev, 2026-12-12, via the session's question dialog — each answer the ⭐ option, verbatim labels)

| # | Answer (label as chosen) | Arm |
|---|---|---|
| D1 | "Three legs (Recommended)" | A — Leg 1 GitHub + Leg 1b ledger + Leg 2 replay, kept apart, reusing 14.4's scripts |
| D2 | "DB + domain (Recommended)" | A — CHECKs on the three tables + domain constant/guard + 422 + publish precondition + admin option removed |
| D3 | "Freeze, reversible (Recommended)" | A — trigger + `niyamavali.benefit_mechanism_immutable`; a v1-era guard the v2 design may keep or lift |
| D4 | "Add the pin (Recommended)" | A — `scripts/benefit-mechanism/ci-wiring.test.ts` |
| D5 | "No, document (Recommended)" | A — no scanner change; blind spots recorded with triggers |
| D6 | "Research doc (Recommended)" | A — research doc + evidence + two annotations; ⛔ ADR |
| D7 | "Panel note (Recommended)" | A — routing note from the template; code proceeds; records say "routed, unanswered" until the Panel answers |

⇒ Every "(only if A)" Task applies; every "under D… = B" clause in the ACs / Tasks is VOID — ⭐ STRUCK by this sentence at Task 0.3
(2026-12-14), ⛔ deleted line by line, so the ACs keep the text the validation read. `<MIG>` = **`0238`** (main took `0237`,
`member-kyc-identity-verified-at`, before dev start). `<entry>` stays OPEN: under D7 = A the entry is written when the Panel answers; the
routing note is committed alone (`56386a49`), ⛔ sent. Under D7 = A, Task 0.3's
governance commit is the Panel ROUTING NOTE (⛔ a decision entry — that follows the Panel's answer); per [[user_bigdev_reads_hindi_member_copy]],
show BigDev any Hindi draft before the note goes out.

## Build decisions — PROPOSED (⭐ = recommended; BigDev answers at Task 0.2 — ⛔ build before the answers are recorded here)

**D1 — How "ran continuously across Epic 2 + downstream" is evidenced (F8).**
- ⭐ **A. Three legs, kept apart, REUSING 14.4's machinery.** *Leg 1 (GitHub):* per-run conclusion of the `benefit-mechanism` job for every
  `ci.yml` run (adapt `…/fr-100-schema-diff-verification-evidence/scripts/fetch_leg1.py` + `analyze_leg1.py` (the job-name matcher) +
  `analyze_csv.py` + `pr_continuity.py` — COPY into this story's evidence folder, ⛔ edit 14.4's; see Task 1 for what a copy does ⛔ give);
  every non-success dispositioned. *Leg 1b (ledger):* 14.4's table
  (`leg1b-ledger-attestation.md`, 134 merges) covers 2026-06-16…07-28; for this gate the window starts with PR #27 and `ci:local` runs it from
  #29 — cite 14.4's verdicts per merge, and state that an ATTESTED-ALL entry attests this job too while an ATTESTED-GATES entry does
  ⛔ unless its words name `benefit-mechanism` (re-read those, ⛔ infer). *Leg 2 (replay):* pickaxe `git log -m -i -G"'reserve'|benefit_mechanism"
  origin/main -- packages/domain/migrations packages/domain/seed` (⚠ `-m`, 14.4 Trap 9) + run TODAY's `lib.ts` (`extractFromSqlInserts` +
  `validateRuleRecords`) on each candidate tree via `git show` (⛔ checkout); a control that HITS (a tree with seeded rules, records > 0).
- B. Legs 1 and 1b only. Cheaper; leaves "no commit ever tagged a rule `reserve`" unproven beyond the ledger.
- C. Re-run the gate at old commits and call it CI history — ⛔ (a back-fill).

**D2 — Make ADR-0015's "v1 ships only `pool`-tagged rules" true at runtime (F2).** (Epic AC 1's insert clause is already met as the epics
scope it; this decision is about the ratified ADR.)
- ⭐ **A. Enforce it at the database and the domain, keep the wire type wide.**
  (i) A migration (`<MIG>`) adds named CHECK constraints `… CHECK (benefit_mechanism = 'pool')` on `clause_versions`, `clause_drafts` and `pools`
  (names `<table>_benefit_mechanism_v1_ck`), with a header saying the v2 flip DROPS them in its own migration together with `v1_only: false`.
  (ii) A domain guard — ONE exported constant `V1_PERMITTED_BENEFIT_MECHANISMS = ['pool'] as const`, homed in the DOMAIN (beside
  `benefitMechanismEnum` in `packages/domain/src/schema/clause_versions.ts`; reachable as `schema.V1_PERMITTED_BENEFIT_MECHANISMS` through
  the existing `export * as schema` — a top-level export only if a consumer needs one). ⚠ ⛔ in `@twt/contracts`:
  `@twt/contracts` depends on `@twt/domain` (`packages/contracts/package.json`), so the domain may ⛔ import it — the same reason that file
  already DUPLICATES `['pool','reserve']` ([[project_contracts_domain_bundle_boundary]]). ⛔ contracts copy (no consumer needs one — the admin
  option is removed). Checked on the CREATE paths — `createDraft` (create arm), `updateDraft` (create drafts), `insertClauseV1` (covers `createClause`,
  `splitClause`, `mergeClauses`) — and, ONLY IF D3 = B, on the AMEND paths too (`createDraft` amend arm, `updateDraft` amend drafts,
  `amendClause`); under D3 = A the amend paths are D3's (every prior is `pool` by CHECK, so any other value is a mechanism change — a D2
  guard there would be unreachable and unprovable). Throwing a typed `BenefitMechanismNotPermittedError` → **422 `niyamavali.benefit_mechanism_not_permitted`**,
  registered in `apps/api/src/middleware/error-mapping/index.ts` beside `ClausePayloadPiiError` (an unregistered domain error is a 500 — that
  file's own Story 10.30 note); `planCycleSpawn` refuses a non-permitted input. (iii) Admin: `DraftForm.tsx` drops the "Reserve (trust-paid)"
  option (keep the field shown as fixed `pool`, or remove the select — the dev's call, stated); add the new code to `publishErrorGuidance`
  (`derive.ts`) or state that the generic message is accepted. (iv) A lockstep pin in `scripts/benefit-mechanism/` (beside
  `seed-records.test.ts`): while `v1_only: true`, the domain constant == yaml `v1_permitted`; when `v1_only: false`, the domain constant ==
  yaml `mechanisms` — so the flip goes red until the constant is widened too (load the domain file by relative path — precedents
  `scripts/governance-boundary/check.ts`, `scripts/microcopy/memorial.test.ts`; `clause_versions.ts` has only drizzle +
  `./audit_log_entries.js` runtime imports). (v) **Publish precondition BEFORE the audit
  write**: in the publish route, beside the naked-PII check and before `audit.writeAuditEntry`, refuse a draft whose mechanism is not
  permitted (create operation: this error; amend operation under D3 = A: D3's error, comparing with the prior version) — the writer guards
  stay as the backstop. The create-draft and update-draft handlers write ⛔ audit line (the file's only `writeAuditEntry` is in publish), so
  they need no precondition. **The `BenefitMechanism` enum, `openapi/v1.yaml` and the pg enum
  stay `[pool, reserve]`** — that IS "the `reserve` value exists in the type definition" (epic AC 1); `openapi/v1.yaml` byte-identical.
- B. Document only: record F2 as a finding (a runtime gap against ratified ADR-0015) with a trigger (go-live); epic AC 1's insert clause is
  recorded as met as scoped (⛔ the whole AC).
  Smallest; leaves a trustee able to publish an unratified rule kind.
- C. The CHECK constraints alone (A (i)). DB-true, but the API answers a `reserve` draft with a 500 at publish (or at draft insert) — ⛔ a
  designed rejection.

**D3 — Freeze a clause's mechanism (F6) — v1-era and REVERSIBLE by the v2 design, ⛔ "permanent".** ⚠ Under D2 = A every v1 row is `pool`
by CHECK, so D3 changes nothing a v1 member or trustee can observe; its whole effect lands after the flip. The ratified text says only
"*v1* `pool` rules … untouched / replay-identical" (ADR-0015 §6, epic AC 2) and "without re-tagging" (re-tagging made UNNECESSARY, ⛔
forbidden); PRD FR-100 leaves Durghatana's rules to v2/v3 design. So a "permanent, survives the flip" freeze would pre-decide a v2 question.
- ⭐ **A. Yes, recorded as reversible.** (i) `CREATE OR REPLACE FUNCTION clause_versions_reject_immutable_update()` (its ONLY definition is
  `0015_strong_cerise.sql` — verified ⛔ later replacement) adds `NEW.benefit_mechanism IS DISTINCT FROM OLD.benefit_mechanism` (REPLACE the
  function — [[project_append_only_guard_names_erasure_columns]]; keep the existing message's three names and add the fourth; the existing
  tests match `/immutable/` only); (ii) an amend that supplies a mechanism different from the prior version's is refused with a DISTINCT
  typed error, **422 `niyamavali.benefit_mechanism_immutable`** — on every AMEND path, where D2's guard is ⛔ placed (D2 (ii)): in
  `amendClause`; for the create-amend arm in the ROUTE (it resolves `prior`, `rules/index.ts` ~L280; or `createDraft` gains the prior's
  mechanism as an input — dev's call, stated); for `PUT` on an amend draft in `updateDraft` (the route does ⛔ load the draft — `updateDraft`
  does, with `operation` + `clauseId`; add a latest-version read there); and in the publish precondition (D2 (v)). ⛔ `?? prior` silently
  inheriting a supplied override; an OMITTED mechanism still inherits (the control). The migration header and the research document say:
  *"v1-era guard; the v2 / Durghatana Sahayata design may keep or lift it — not a ratified permanence"*. This makes
  epic AC 2's *"v1 `pool`-tagged rules remain untouched"* mechanical for the mechanism; a v2 `reserve` rule is a NEW `clause_id` while the
  guard stands.
- B. No; mark epic AC 2's "untouched" as *guarded for payload / clause_id / version only* in the research document, and record the mechanism
  re-tag path as a v2-design finding.
- (⛔ offered: "permanent, survives the flip" — if BigDev wants it, that is a question for the v2 design or the Panel, ⛔ an author option.)

**D4 — Pin the `benefit-mechanism` job's wiring (F8), mirroring 14.4's D3.**
- ⭐ **A. Yes** — `scripts/benefit-mechanism/ci-wiring.test.ts` (copy the shape of `scripts/schema-diff/ci-wiring.test.ts`: YAML-parse the job,
  its steps run `pnpm benefit:test` and `pnpm benefit:check`, ⛔ `if:` / `continue-on-error` on the job or its steps; root `package.json`
  defines both scripts; `scripts/ci-local.sh` runs them). Each leg proven RED by a mutant ([[feedback_say_proven_red_only_for_legs_actually_mutated]]);
  read the job's STEP block, ⛔ "first occurrence" ([[project_source_pin_first_occurrence_comment_trap]] — the job comment quotes both
  commands). Same honest limit as 14.4: it checks structure *when `benefit:test` runs*; independent execution stays unbuilt (14.4-N4).
- B. No pin; record "permanent" as a convention.

**D5 — Widen the gate's sources (F3)?**
- ⭐ **A. No — document.** Under D2 = A the DATABASE refuses `reserve` on all three tables for every writer (runtime, `.ts`, `INSERT … SELECT`,
  `DO $$`), which is the coverage F3 lacks; widening the source scan adds no protection the CHECK does not. Record F3 per item with its trigger.
  (If D2 = B, revisit: then add `clause_drafts` / `pools` to `rule_sources.tables` at least.)
- B. Add `clause_drafts`, `pools` to `rule_sources.tables` and a `.ts` extractor. ⛔ recommended — a scanner change for no protection gained.

**D6 — Where the record lives.**
- ⭐ **A. The research document `_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md` (+ `-evidence/`), plus a one-line
  ANNOTATION on architecture §1.13 Hook 1** pointing to it (annotate, ⛔ rewrite — the 14.4 convention), plus a one-line annotation on
  `epics.md` freeze row 12's enforcer name (F11); the supersession itself is D7's entry. ⛔ ADR.
- B. A new ADR superseding ADR-0015 §6 (it would still need D7's ratification route). Heavier; pick only if BigDev wants the flip's owner
  ratified as a control.

**D7 — Who supersedes the ratified ADR-0015 text (F7; and, under D2 = A, the Migration / pivot path).** The template's §0: *"IT IS THE
PANEL'S if … a ratified clause that must be SUPERSEDED, narrowed or extended"*.
- ⭐ **A. The Panel.** A routing note from the template (plain question; THE ONE FACT: "the story ADR-0015 names to flip `v1_only` cannot,
  because nothing activates the benefit — and under D2 = A the flip alone would no longer admit `reserve`"; options with costs; evidence
  last). The entry is written when the Panel answers; the story's records cite it. Costs a sitting; the code (Tasks 1–8) need ⛔ wait — only
  the records that cite the entry (AC-5, AC-7, Task 9) do.
- B. An author-commit entry (precedent: `-554`'s "RATIFIED TEXT SUPERSEDED" author-commit) — defensible only if BigDev holds that §6's
  story assignment and the Migration-path sentence are engineering substrate (ADR-0015 was ratified "light-touch … engineering substrate"),
  ⛔ a person-facing clause. Recorded with that reasoning in terms.
- (Under D2 = B the Migration-path sentence is untouched; only §6's assignment is in question.)

## Acceptance Criteria

**AC-1 — Final-state proof (epic AC 1: "every v1 rule … carries `pool`; `reserve` exists … but tags zero v1 rules").**
**Given** Story 1.16d's gate and the FR-100 v1 commitment
**When** the verification runs at the tip being landed
**Then** the research document records, with the command and its output for each: (a) `pnpm benefit:test` and `pnpm benefit:check` green at
a named SHA (the record count and its source split — migrations vs seed); (b) a **live-schema leg** — a throwaway database, every migration
applied AND the Niyamavali seed loaded (⚠ ⛔ script or harness loads `packages/domain/seed/niyamavali-v1-clauses.sql` — the tests that
use it COPY or read it (`apps/jobs/tests/restoration-discipline-production-path-live.test.ts`); apply it with `psql -f` after migrating and
record the command; `pnpm seed:tc` is a separate `.ts` writer, F3): `SELECT
benefit_mechanism, count(*)` from `clause_versions`, `clause_drafts`, `pools` (expect only `pool`, or zero rows), `pg_enum` for type
`benefit_mechanism` (expect exactly `pool`, `reserve` — the type keeps `reserve`), and — under D2 = A / D3 = A — the new constraints and the
replaced trigger function body as `pg_get_constraintdef` / `pg_get_functiondef` output; (c) EVERY type definition of F4 (re-grepped at the
tip — at least twelve), each shown to carry `reserve`, and which pin holds each (or "pinned by nothing"); (d) a table mapping each writer of
F2/F3 (admin form, draft create / update API, publish, amend, `splitClause` / `mergeClauses`, `planCycleSpawn`, the pool event schema
(`pool/events.ts`) and projector (`pool/project.ts`), `.ts` seed, migration, seed `.sql`, test fixtures) to what refuses a `reserve` value **after this story** — and a writer nothing refuses is said to be. Each leg
names what it can ⛔ see.

**AC-2 — Continuity, said exactly (epic AC 1's "has run continuously on every PR across Epic 2 + downstream consumers", under D1).**
**Given** F8
**When** the document states the gate's history
**Then** it carries the legs D1 chose under separate headings, ⛔ merged; states that 2026-06-11…07-28 has ⛔ provider record (ADR-0017's cause,
ENDED) and that `ci.yml` has ⛔ run 2026-07-29 16:12Z → 07-31 04:04Z (14.4-N1), citing 14.4's research document for both rather than
re-deriving them; dispositions every non-success run (F9's 10.20 red included if a run shows it; if none does, say it was caught by
`ci:local` only); says "every PR" until 2026-10-12 and "every PR that changes a non-doc file" from then (`ci.yml` L3; the paths filter is
unpinned, 14.4-N5), ⛔ "every PR" across the whole period; and says that "Epic 2 + downstream" is a period (2026-06-21, Story 2.3, onward),
⛔ a list of epics someone checked.

**AC-3 — Runtime enforcement (ratified ADR-0015 "v1 ships only `pool`-tagged rules") — under D2 = A; under D2 = B, the finding recorded instead.**
**Given** F2
**When** a writer supplies `benefit_mechanism = 'reserve'`
**Then** (D2 = A) the draft create / update API answers **422 `niyamavali.benefit_mechanism_not_permitted`** on CREATE drafts (on AMEND drafts:
under D3 = A, 422 `niyamavali.benefit_mechanism_immutable` — AC-4; under D3 = B, `not_permitted`) with ⛔ row written; the clause writers
(`createClause` — and `amendClause` under D3 = B —, called directly in a domain test — ⚠ a `reserve` DRAFT cannot be staged for a publish test once
`clause_drafts` carries the CHECK, so the publish leg is proven at the writer it calls AND by a route-level unit/integration leg of the
publish precondition, D2 (v), showing ⛔ audit row is written for a refused publish) throw the typed error before any INSERT and write ⛔
`clause_versions` row; `planCycleSpawn` refuses; the CHECK is proven by a direct SQL `INSERT … 'reserve'` on each of the three tables →
SQLSTATE `23514` naming the constraint (⚠ for `pools`, set `app.pool_state_writer = 'on'` in the test transaction as `seedPool` does —
otherwise `pools_state_write_guard` answers first with `P0001`), and by a direct `UPDATE … SET benefit_mechanism = 'reserve'` on `clause_drafts`
and `pools` → `23514`; on `clause_versions` the UPDATE gives `23514` under D3 = B, and under D3 = A the BEFORE UPDATE trigger answers FIRST
with `23000` + its message (the precedent recorded in `0228`'s header) — assert that, ⛔ `23514`; the admin form offers ⛔ "Reserve" option; and `pool` still succeeds on every one of
those paths (a control per leg — a rejection test without its passing twin proves nothing). The error carries ⛔ payload text.
`openapi/v1.yaml` byte-identical; the enum, pg type and drizzle `pgEnum` still `[pool, reserve]`. (D2 = B: the research document records
F2 as a runtime gap against ADR-0015 — epic AC 1 itself met as scoped — and `deferred-work.md` records F2 with its trigger.)

**AC-4 — v1 rules untouched and replay-identical (epic AC 2), traced.**
**Given** the epic's AC 2 and 14.4's research document §4 (the jointly-owned commitment — CITED, ⛔ restated as 14.5's)
**When** the document addresses AC 2
**Then** for each part — "greenfield addition", "same registry shape, same `clause_id` allocation pattern", "v1 `pool`-tagged rules remain
untouched", "replay-identical" — it names the enforcer found in the repo or writes **"no test enforces this"**. Under D3 = A: the trigger
refuses a mechanism UPDATE (SQLSTATE `23000` and message pasted) and an amend that changes mechanism answers 422
`niyamavali.benefit_mechanism_immutable` — so "untouched" is *mechanically guarded, as a v1-era guard the v2 design may lift,* for the
mechanism as well as payload / clause_id / version; "replay-identical" carries 14.4 §4's finding (no test replays v1 history across a schema
change) by reference.

**AC-5 — The gate stays; the flip is recorded as a trigger, ⛔ performed.**
**Given** F7
**When** the document closes
**Then** `benefit-mechanism.yaml` still has `v1_only: true`, `v1_permitted: [pool]`, `mechanisms: [pool, reserve]` (byte-identical outside
comments); the document states the flip's trigger (the Durghatana Sahayata activation), its instrument (a trustee-attested ADR — ⛔ a
capability-bar entry, which `capability-bar.ts` refuses for `benefit_mechanism`) and its owner — **UNASSIGNED** (⛔ story exists; 14.7, named
by ADR-0015, does ⛔ carry it) — citing the D7 decision entry; and under D2/D3 = A what the flip must ALSO change (drop the three
CHECKs; widen the domain constant; the lockstep pin goes red until it is; the D3 trigger and amend guard are the v2 design's to keep or lift); under
D4 = A the wiring pin is recorded with its limit (checks structure when `benefit:test` runs). The F11 stale text is corrected where
un-ratified (every site F11 lists: README, `check.ts` header + comments + failure text + success line — make it print the real record
count —, `lib.ts` comments, the contracts file's header line, `ci.yml` job comment, yaml header comment); ADR-0015 byte-unchanged, quoted
with the decision entry's number beside it.

**AC-6 — Dispositions, ⛔ rebuilds.**
**Given** F12
**When** the story closes
**Then** each listed deferral is marked in `deferred-work.md` *in place* with one of: *still true, reachable* / *still true, latent* / *no longer
applies* / *superseded by D2/D3* — each with its trigger; the `pools.benefit_mechanism` cross-check states that its trigger fired at 0071 and
what (D2 = A) now covers it; F3's items get the same treatment; the ATDD scaffold `asr-11-…spec.ts` gets one line per BENEFIT-MECHANISM `test.skip` leg
(three; its two schema-diff legs are 14.4's — recorded as a finding, ⛔ deferred back) naming what (if anything) now covers it — its "every rule-evaluation audit line includes benefit_mechanism" leg is Hook 1's audit-line
clause (architecture §1.13), traced or written "no test enforces this". ⛔ A scanner is changed to close one
([[feedback_gap_analysis_observational]]); a new defect found on the way is escalated, ⛔ silently patched.

**AC-7 — Closure language and records.**
**Given** the closure verbs ([[feedback_closure_language_precision]])
**When** the records are written
**Then** `deferred-work.md`'s "Story 14.5 hand-off (recorded, NOT built here)" line is **Closed by [edit]** only for what this story produced
and *Superseded by Decision `<entry>`* (the D7 entry) for the flip — ⚠ under D7 = A, if the Panel has ⛔ answered by landing, the records
say *"routed to the Panel `<note>`, unanswered"* and ⛔ "superseded" ([[feedback_record_unattested_no_backfill]]); the code may land, the
supersession waits (trigger: Durghatana Sahayata activation; owner unassigned); `epics.md` gets a dated `⭐ LANDED` line AFTER
landing, ⛔ before; the PR-template's 6-prompt budget is untouched; the sprint row moves `ready-for-dev → in-progress → review → done` (done at
landing only).

**AC-8 — Product change is exactly what D2/D3 chose.** Under D2 = A / D3 = A: ONE migration, TWO error codes (one per decision; D2 alone:
one), ONE domain constant (⛔ contracts copy), the guard calls, the publish precondition, the admin option removal, the D7 entry — and ⛔ permission, ⛔ flag (`v1_only` is a CI config field, ⛔ a feature-flag registry entry —
[[project_flags_default_off_invert_for_ship_on]] does not apply), ⛔ event type, ⛔ endpoint, ⛔ member copy, ⛔ `openapi/v1.yaml` change
(`pnpm contracts:check-openapi-determinism` green). Under D2 = B and D3 = B: ⛔ product change at all.

## Tasks / Subtasks

- [x] **Task 0 — Preflight and decisions (BigDev)**
  - [x] 0.1 `git fetch origin`; if `origin/main` moved, rebase this worktree; re-derive the ledger letter (`d` → next free across every ref and
    every worktree's dirty `sprint-status.yaml`, [[project_rebase_ledger_conflict_separator]]) and `<MIG>` (next free migration number on
    every ref); `ListAgents` + `git worktree list` — confirm no peer touches `scripts/benefit-mechanism/`, `benefit-mechanism.yaml`, the rules
    module, `niyamavali/{drafts,write}.ts`, `pool/spawn.ts`, `DraftForm.tsx` ([[feedback_check_story_branches_before_analysis]]). Run
    `pnpm install` in THIS worktree (it has ⛔ `node_modules` at authoring); then re-run F1's two commands and record the output.
  - [x] 0.2 BigDev answers D1–D7 (2026-12-12 — all A; see "Decisions — ANSWERED"). Record the answers verbatim in a "Decisions — ANSWERED" table above "Build decisions". ⛔ Build before.
  - [x] 0.3 Governance commits first ([[feedback_governance_commits_precede_implementation]]). Per D7: (A) write the Panel routing note from
    the template (⛔ a second note shape) and commit it ALONE; the entry follows the Panel's answer — or (B) ONE author-commit entry in
    `.decision-log.md` (next free number at that commit; [[project_decision_log_writes_user_inserted]] — try the write; if refused, ask BigDev
    once), committed ALONE before any code. Either way the entry (a) SUPERSEDES ADR-0015 §6's assignment of the `v1_only` flip to Story 14.5
    — trigger: Durghatana Sahayata activation; instrument: a trustee-attested ADR (⛔ a capability-bar entry); owner: UNASSIGNED — and, under
    D2 = A, the Migration-path sentence (the flip must also drop the CHECKs); ADR-0015 text unchanged ([[feedback_supersede_never_reinterpret]]);
    (b) records the D1–D6 answers as author decisions (and D7's route) with the §0 anchor (ADR-0015 / `-059`, PRD FR-100 — ⛔ `-144`). Then AMEND this story to the answers: strike the unchosen arms from the ACs / Tasks, rewrite the Policy-meaning note to the
    chosen D2/D3, and replace `<entry>` / `<MIG>`. If BigDev routes D2 (or D3's permanence) to the Panel instead, STOP and write the note
    from the template.
- [x] **Task 1 — Leg 1: CI history (AC-2)** — copy + adapt 14.4's `fetch_leg1.py` / `analyze_leg1.py` / `analyze_csv.py` /
  `pr_continuity.py` into `_bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/` (job name `benefit-mechanism
  (FR-100 / FR-7 Hook 1 enum-tag guard)`). ⚠ What a copy does ⛔ give: (i) `analyze_leg1.py` / `analyze_csv.py` / `pr_continuity.py`
  hard-code schema-diff names (`startswith("schema-diff")`, `NO-SCHEMA-DIFF-JOB`, `schema_diff_latest_attempt`) — rename all; (ii) 14.4 did
  ⛔ retain the step that wrote its CSV (its research doc §3 says so) — WRITE that step and retain it; (iii) `fetch_leg1.py` caches `runs.json`
  + `jobs/` next to itself — point the cache OUTSIDE the repo (scratchpad); (iv) 14.4-R2-D1 / R3-D1 list known defects in exactly these
  scripts (unconditional cache reuse, non-atomic `json.dump`, a failure test matching only the literal `failure` and ⛔ asserting the
  replacing run is `success`, silent truncation at `--limit 1000`, whitespace-split file names) — fix the ones this leg relies on, or
  disclose them in the evidence header. Retain the CSV + the scripts; table by month; disposition every non-success (look up its PR).
  Compare with F8's authoring numbers; explain any drift (new runs since).
- [x] **Task 1b — Leg 1b (AC-2, if D1 = A)** — from 14.4's `leg1b-ledger-attestation.md`, list the merges 2026-06-16 (#27) … 2026-07-28 UTC
  with their verdicts (⚠ its 134 rows also hold the three 2026-07-30 PRs — keep them, separately labelled); for every ATTESTED-GATES /
  AMBIGUOUS row re-read the entry's words for `benefit-mechanism` / `benefit:check` and mark *names this job* / *does not*; ⛔ infer. PR #27
  and #28 predate `ci:local` (#29): 14.4's table already marks `030fc430` and `e34d9a8a` **BACK** ("ADR-0017 §3 back-attests"), and 14.4-N2
  records that §3 cites the wrong ledger entries — carry both, ⛔ re-decide.
- [x] **Task 2 — Leg 2: replay (AC-2, if D1 = A)** — the D1 pickaxe (with `-m`); for each candidate run today's extract + validate over that
  tree's migrations + `niyamavali-*.sql` via `git show` (⛔ checkout); one control tree whose seed yields records > 0 and one synthetic `reserve`
  tuple proving the harness can produce a finding; paste the table; say it is today's checker.
- [x] **Task 3 — Final-state proof (AC-1)** — (a) gate + tests at a named SHA; (b) a FRESH throwaway Postgres (14.4 used its own container
  on :5487 — do the same; ⛔ the shell's `:5432` DATABASE_URL, [[project_prepush_hook_inherits_5432]]; drop it after): migrate + seed, then the
  queries of AC-1 (b); (c) every definition of F4, re-grepped at the tip; (d) the writer table. Retain outputs in the evidence folder.
- [x] **Task 4 — D2 (only if A)** — RED first, then green:
  - [x] 4.1 Migration `<MIG>_benefit-mechanism-v1-only.sql` (`<MIG>` = `0237` at authoring → **`0238`** at dev start; + `meta/_journal.json` entry, mirroring `0236`'s;
    ⛔ snapshot — the drizzle snapshot baseline is frozen at 0020, migrations are hand-authored): the three named CHECKs; header comment on
    the flip. Drizzle declaration — ⚠ ⛔ exact precedent: CHECKs added by ALTER (0224, 0228 on existing tables; 0219 even on a
    table it creates) were ⛔ declared in drizzle; `check()` is declared in 0217, 0234, 0236 — each on a table its migration creates. Choose and state: either
    declare each in `schema/{clause_versions,clause_drafts,pools}.ts` copying the existing `check()` form at `clause_versions.ts` (its
    `version >= 1` check), or follow the ALTER precedent and say so. Verify the migration applies on a DB that holds only `pool` rows (all
    fixtures do — F3). The migrator runs all pending files in ONE transaction — fine here (⛔ `ALTER TYPE … ADD VALUE`).
  - [x] 4.2 `V1_PERMITTED_BENEFIT_MECHANISMS` in `packages/domain/src/schema/clause_versions.ts` beside `benefitMechanismEnum`, exported from
    the package index; ⛔ in `@twt/contracts` (the domain may ⛔ import contracts — D2 (ii)); `contracts:check-openapi-determinism`
    byte-identical.
  - [x] 4.3 `BenefitMechanismNotPermittedError` in `packages/domain/src/niyamavali/errors.ts` (mirror `ClausePayloadPiiError`'s
    `toErrorResponse` shape `{ error: { code, message, details, request_id } }`; code `niyamavali.benefit_mechanism_not_permitted`; details
    carry the rejected value + the permitted list, ⛔ payload); ADD it to the explicit top-level export list in `packages/domain/src/index.ts`
    (error-mapping imports from there; routes reach it via the `niyamavali.` namespace); thrown at the sites D2 (ii) lists (amend
    paths only under D3 = B) AND by the publish route's precondition before `audit.writeAuditEntry` (D2 (v)). Registered at **422** in
    `error-mapping/index.ts` beside `ClausePayloadPiiError`, + a NEW unit status test (⚠ ⛔ unit test covers any niyamavali error's status —
    the PII 422 is proven only by an integration leg; precedents that call `errorMappingHandler` with a fake reply:
    `apps/api/tests/unit/tone-review.test.ts` (closest), `moderation-error-mapping.test.ts`, `feature-flag-error-mapping.test.ts`).
  - [x] 4.4 `planCycleSpawn` refuses a non-permitted `benefitMechanism` (a domain error; the jobs caller never passes one — test the domain
    function: `packages/domain/tests/pool/spawn.test.ts`).
  - [x] 4.5 `DraftForm.tsx`: ⛔ "Reserve (trust-paid)" option (the select renders on the CREATE arm only); update
    `apps/admin/tests/niyamavali-derive.test.ts` (its `buildDraftPatch` leg asserts `'reserve'` is passed through — `derive.ts` still passes
    whatever it gets, so decide and state whether that leg changes); `niyamavali-page.test.tsx` uses only `'pool'` — ⛔ change expected;
    `publishErrorGuidance` per D2 (iii); the microcopy gate scans admin code ([[project_microcopy_gate_scans_admin_code]]) — run it.
  - [x] 4.6 Lockstep pin `scripts/benefit-mechanism/v1-permitted-lockstep.test.ts`: the DOMAIN constant == yaml `v1_permitted` while
    `v1_only` (mutant: change either → red).
  - [x] 4.7 Tests (AC-3): API integration (extend `apps/api/tests/integration/niyamavali-workflow.spec.ts`) — create / update (create-draft arm; the amend-draft arm only under
    D3 = B — under D3 = A it is Task 5's) with `reserve` → 422 + ⛔ row (assert the row count, ⛔ only the status), each with a `pool` control; the publish precondition →
    422 + ⛔ new audit row (stage it by stubbing / a unit leg on the route — a `reserve` draft cannot exist under the CHECK); domain
    integration (extend `packages/domain/tests/integration/niyamavali/clause-registry.spec.ts` / `clause-drafts.spec.ts`, and a pools spec
    beside `pool-spawn-saga.spec.ts`) — direct SQL `INSERT … 'reserve'` → `23514` + constraint name on all three tables (pools: with
    `app.pool_state_writer = 'on'`, else `P0001` answers first); `UPDATE … = 'reserve'` → `23514` on all three (Task 4 runs first); Task 5
    then CHANGES the `clause_versions` UPDATE leg to `23000` + the trigger message (say so in its commit); each with a `pool` control. ⚠ A CHECK violation aborts the transaction: assert inside a
    SAVEPOINT and assert the REASON (SQLSTATE + constraint), ⛔ only "it threw" ([[feedback_assertion_after_savepoint_rollback_is_vacuous]],
    [[project_domain_limit_clamp_and_savepoint_retry]]). Domain unit/integration: `createClause` / `createDraft` / `updateDraft` (create
    drafts) — and `amendClause` only under D3 = B — with `reserve` → `BenefitMechanismNotPermittedError` and ⛔ row (the publish path's writers — see AC-3). Every new leg
    proven RED by removing its guard (with the DB CHECK still present, a removed DOMAIN guard turns the 422 into a 23514/500 — that is the
    red to show).
- [x] **Task 5 — D3 (only if A)** — the SAME migration (AC-8: one): `CREATE OR REPLACE FUNCTION clause_versions_reject_immutable_update()`
  adding `benefit_mechanism`; header: "v1-era guard; the v2 design may keep or lift it"; extend `migration-0015-triggers.spec.ts`'s
  immutability legs (UPDATE mechanism → refused, `23000` + message; UPDATE `superseded_by_version` still allowed — the control).
  `BenefitMechanismImmutableError` → **422 `niyamavali.benefit_mechanism_immutable`** (errors.ts + index export + error-mapping + unit status
  test, as 4.3); thrown when a supplied mechanism ≠ prior — at the D3 (ii) sites (`amendClause`; the route for the create-amend arm;
  `updateDraft` for amend drafts; the publish precondition); an amend with the mechanism OMITTED still inherits `prior` (control). ⚠
  RED-proof: D2's guard is ⛔ on these paths (D2 (ii)), so reverting a D3 guard lets `reserve` reach the DB CHECK → `23514` → a 500 (or, on
  `amendClause` in a domain test, the raw pg error) — ASSERT THE CODE, ⛔ only "it failed"; that change is the red to show.
- [x] **Task 6 — D4 (only if A)** — `scripts/benefit-mechanism/ci-wiring.test.ts`; one mutant per leg, each killed; record the limit.
- [x] **Task 7 — Text corrections (AC-5, always)** — every F11 site: README (checks table, the "No-op until Epic 2" section, L80-82, the
  usage comment, "Relationship to Story 14.5" → "closed — see the research document", the flip's real trigger + owner unassigned, D2's DB
  enforcement), `check.ts` header + comments (L101, L163, L173) + failure text (L220) + success line (print the actual count; ⛔ "(0 at v1)"),
  `lib.ts` comments, `packages/contracts/src/rules/benefit-mechanism.ts` header line (drop the stale `epics L4324`), `ci.yml` job COMMENT
  only, yaml header COMMENT only (verify `git diff` touches ⛔ line under `mechanisms:` / `v1_only:` / `v1_permitted:` / `rule_sources:` keys).
  ADR-0015 ⛔ edited. `seed-records.test.ts` unchanged unless the seed changed.
- [x] **Task 8 — The research document (AC-1, -2, -4, -5)** — `_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md`:
  §0 the answer in plain words (mirror 14.4 §0 — five numbered sentences a trustee could read); §1 final-state proof; §2 runtime enforcement
  (writer table, before/after); §3 continuity (the legs); §4 epic AC 2 traced (cite 14.4 §4); §5 the gate stays + the flip's trigger; §6
  dispositions; §7 findings raised; appendix of evidence files with the command that regenerates each.
- [x] **Task 9 — Records (AC-6, AC-7)** — `deferred-work.md` dispositions in place (incl. the ATDD scaffold's legs) + a "Deferred from:
  dev-story of 14-5-…" section for findings; the 14.5 hand-off line's closure (citing the D7 entry — only once it EXISTS); D6 annotations (architecture §1.13 Hook 1; `epics.md` freeze row 12); sprint row; ledger line at
  the letter re-derived at Task 0.1 ([[project_sprint_status_safe_prepend]]); ⛔ `epics.md` LANDED line before landing.
- [x] **Task 10 — Gates** — `pnpm benefit:test`, `pnpm benefit:check`, `pnpm schema:test && pnpm schema:check` (the new constraint names
  must not trip FR-100 Hook 2), `pnpm contracts:check-openapi-determinism`, `pnpm turbo run lint typecheck test`, `pnpm ci:local` on a FRESH
  container (record jobs green / red; a red outside this story's files is disclosed with its isolated re-run, ⛔ called "proven innocent").
  Review the fix diff before each commit ([[feedback_review_the_fix_diff_before_commit]]); check the branch before every commit
  ([[feedback_concurrent_review_agents_mutate_tree]]).

### Review Findings

Full review, 2026-12-14: Blind Hunter, Edge Case Hunter and Acceptance Auditor completed; all findings below were checked against surrounding code and retained evidence. Reviewed `d57ef856..5e9ee2ae` (54 files, +5,842 / −102); `d57ef856` is the branch's actual post-fast-forward baseline, rather than the original authoring baseline in the frontmatter. **0 decision-needed, 5 patch, 0 defer, 0 dismissed** after merging duplicate findings. BigDev selected **1 — Apply every patch**. All five fixes are applied and verified; no unresolved review findings remain. Status stays `review` under AC-7 (done only at landing). All five corrections are engineering/evidence matters under the routing template's §0.

- [x] [Review][Patch] **14.5-CR1-P1 (medium) — distinguish jobs completed before merge from runs merely created before merge.** [`_bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/pr_continuity.py:81`] AC-2 / invariant 1. `before` checks only workflow `created_at`, then records the eventual latest-attempt conclusion as the pre-merge job result. The research document §3 consequently pairs 239 pre-merge runs with successful jobs without disclosing that **11 selected jobs completed after merge**. Confirmed by joining the retained PR CSV to the original per-attempt job cache: PRs #163, #196, #200, #210, #211, #254, #268, #269, #292, #293 and #323. For #200, merge was `2026-08-18T06:41:32Z`, job start `06:42:08Z`, completion `06:42:33Z` (run `32108005473`, job `95621421884`); for #293, merge was `2026-10-21T00:31:30Z`, start `00:32:35Z`, completion `00:33:01Z` (run `39521832265`, job `118967434706`). Retain per-attempt completion times, report successful completion before merge separately from eventual success, and update the CSV, generator/summary and research claims. Do not retrospectively credit a later attempt as a check completed before merge. Sources: blind + edge.
- [x] [Review][Patch] **14.5-CR1-P2 (medium) — execute the publish refusal path and assert that its audit dependency is not called.** [`apps/api/tests/unit/benefit-mechanism-error-mapping.test.ts:88`] AC-3 / Task 4.7 explicitly require a stubbed/unit route leg yielding 422 with no new audit row. The current test checks source substring order; the other two tests call the error mapper directly, and the domain spec invokes the precondition in isolation. None executes the publish handler with a rejected mechanism and observes the audit writer. The CHECK prevents storing a `reserve` draft but does not prevent substituting the loaded draft in the planned route unit test. Add that behavioral test, including a passing `pool` control, and correct N6 / the completion claim accordingly. Current production guard placement is correct; this is a required proof gap, not a demonstrated audit leak. Source: auditor; checklist family 8 REAL GAP.
- [x] [Review][Patch] **14.5-CR1-P3 (medium) — do not count Story 7.1's analogy as an attestation that this gate ran.** [`_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md:22`] AC-2 / invariant 1. The headline and §3 closing paragraph claim **52** attesting merges, but §3's table and `leg1b-ledger-attestation.md:316` expressly identify 7-1 as merely calling another gate the "twin of benefit-mechanism", not reporting this gate's result. Preserve the required mechanical count "8 name it" separately from supported attestations: 44 whole-gate attestations + 6 named CI-local results + 4-3's standalone result = **51**, with 7-1 only a mention. Correct dependent research/story/ledger summaries and clarify the paragraph that currently calls replay the only evidence for 4-3 despite its standalone result. Source: auditor; checklist family 10 REAL GAP.
- [x] [Review][Patch] **14.5-CR1-P4 (medium) — correct the categorical claim that no rerun re-executed the job.** [`_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md:179`] AC-2 / invariant 1. Committed `leg1-ci-runs.csv` row for run `30603686213` records `bm_all_attempts=1:success;2:success`, `bm_executions=2` (neither marked carried over). The adjacent totals, 570 executions across 569 job-bearing runs, also contradict "this job was never re-executed by a re-run". State that there was one additional successful execution as well as 36 carried-over entries. The zero-failure conclusion is unaffected. Sources: blind + auditor; checklist family 10 REAL GAP.
- [x] [Review][Patch] **14.5-CR1-P5 (medium) — correct the newly reaffirmed symlink-loop disposition.** [`_bmad-output/implementation-artifacts/deferred-work.md:9373`] AC-6 requires checking inherited premises. The new "still true, latent" disposition preserves the false claim that `entry.isDirectory()` follows a symlink. `resolveGlobs` uses `readdirSync(..., { withFileTypes: true })` and recurses only on directory Dirents; symlink entries are skipped. A read-only check of `/etc`, `/tmp` and `/var` on this host confirms `isSymbolicLink() === true`, `isDirectory() === false` while `statSync` sees directory targets. Correct the in-place disposition and research §6 to say the original cycle diagnosis does not apply; retain the original historical wording with a dated correction. No scanner change is required. Source: auditor; checklist family 10 REAL GAP.

**Fixes applied (2026-12-14):** P1 — each provider job attempt now retains its conclusion/start/completion in the runs CSV; the PR CSV separately identifies successful attempts completed before merge. Regenerated from the original cached snapshot, preserving all 586 run rows, 246 PR rows and every original field: 228 successful before merge, 11 only afterwards. The shared summary renderer keeps the generated report consistent; six Python regressions cover late completion, late reruns, earlier successful runs/attempts and missing evidence. P2 — `benefit-mechanism-publish.test.ts` runs the real route and precondition with a substituted draft; both create/amend refusals return 422 with no audit/version call, and pool controls publish. Removing the precondition and moving it after the audit each kill both refusal tests (2 red, 2 controls green); source restored. P3 — 51 supported ledger attestations, 52 not attesting, 2 BACK; the mechanical "8 name it" count stays separate. P4 — the one genuine rerun execution is acknowledged. P5 — the false symlink diagnosis is corrected in place without changing the scanner. N6's required route-unit proof is discharged; only the stored-draft end-to-end limitation remains. Historical ledger entries retain their original wording, with a new correction entry.

**Post-fix verification:** Python timing regressions 6/6; API publish/error-mapping tests 7/7; targeted ESLint and API typecheck pass; benefit tests 55/55 and benefit gate pass (23 pool rules). Two additional route mutants killed, recorded in `code-mutants.txt`. `git diff --check` passes. Full `ci:local` was not repeated for these test/evidence changes; the original dev run remains at `f08a2c00`. The product route and domain source are unchanged after the mutants were restored. Checklist family 8's missing proof and family 10's evidence corrections are now covered; no REAL GAP remains from this review.

**Verification during review:** `pnpm benefit:test` 55/55; `pnpm benefit:check` passes (238 migrations + 1 seed file, 23 rules); API error-mapping unit tests 3/3; admin form/derive tests 12/12; focused domain tests 42/42 (14 mechanism tests, 10 migration-trigger tests and 18 pool-spawn tests), with the live legs using the story's isolated Postgres on `:5491` at migration 0238. The tsx gate required running outside the filesystem sandbox to create its IPC socket. Historical timing examples above were checked against the existing provider-response cache and retained CSVs; no fresh provider fetch was performed.

**Touched load-bearing families (review-time verdicts; resolutions above):** 1 (guards), 5 (DB backstops), 6 (historical immutability) — covered by the named domain/migration tests above; 2 (concurrency) — covered by construction, CHECKs apply on every connection and no new event/retry path is added; 3 (tenant boundaries) — covered by construction, prior-version reads use both Pariwar and clause IDs; 8 (audit proof) — REAL GAP P2; 9 (deliberate bypass) — covered by construction, direct constraint tests explicitly disclose superuser/RLS bypass; 10 (closure honesty) — REAL GAP P3–P5, with P1 also violating evidence precision; 11 (policy meaning) — covered by construction, the adopted policy sentence describes the authoring restriction without changing existing eligibility; 13 (accessibility) — covered by construction, the existing labelled native select remains and no new interactive state is introduced. Untouched families were not evaluated.

**Round 2 (2026-12-14, `bmad-code-review 14.5`, parallel read-only layers: Blind Hunter, Edge Case Hunter, Acceptance Auditor).** Reviewed `d57ef856..725cb0b3` — the code diff only (28 files, +1,283 / −77, 1,824 diff lines); the evidence CSVs were audited by the Acceptance Auditor by re-derivation, not by diff. No layer failed. **0 decision-needed, 5 patch, 1 defer, 8 dismissed.** Every round-1 fix (CR1-P1..P5) was re-checked and holds (228 / 11 split, 51 / 52 / 2, the one genuine rerun, the symlink correction, the route test's two mutants). Each finding was re-read at its call site before rating; no layer's severity was kept. §0 gate applied to every finding: all are the reviewer's own (admin copy, a test, comment text, a migration preflight, closure wording) — none changes what a person is told, owed or disclosed, so none is routed to the Panel.

- [x] [Review][Patch] **14.5-CR2-P1 (low) — the `benefit_mechanism_immutable` admin guidance sends the admin into the other refusal.** [`apps/admin/src/modules/niyamavali-admin/derive.ts:50`, `packages/domain/src/niyamavali/errors.ts:285`, `apps/admin/tests/niyamavali-draft-form-mechanism.test.tsx:64`] AC-3 "clear designed message" / D3 v1-era framing. The immutable copy ends "…or write a rule of the other kind as a new clause"; the sibling `benefit_mechanism_not_permitted` copy, two lines above, says that kind "cannot be written yet", and a new `reserve` clause draws exactly that 422. The only "other kind" reachable in v1 is `reserve`. Reachable only by an API client (the admin form no longer offers Reserve), so the cost is a misleading message, not a wrong write. Drop the "new clause" tail from both strings ("An amendment cannot change what kind of rule a clause is. Keep the clause's current kind.") and update the `/new clause/i` pin. Engineering copy for admins, not member-facing — not the Panel's. Sources: blind + auditor.
- [x] [Review][Patch] **14.5-CR2-P2 (low) — the lockstep test goes red on a CORRECT v2 flip, with no instruction to edit it.** [`scripts/benefit-mechanism/v1-permitted-lockstep.test.ts:43-46,55-58`] AC-5 / D2 (iv) ("the flip goes red until the constant is widened too"). Test 1 turns green once the constant is widened; test 2 hard-asserts `v1Only === true` and `['pool']`, and test 3 asserts today's live constant `not.toEqual` the flipped requirement — after the widening both are red. The flip instructions (yaml, migration header, 14.5-N1, research §5) all say the pin "goes red until widened", implying green afterwards. Test 3 also exercises only its own exported helper against a literal it just built (it would stay green if test 1's yaml-to-constant comparison were deleted), and that helper is `export`ed from a test file with no consumer. Make test 2 conditional on `config.v1Only` (or state it is an intentional second tripwire in the flip instructions), compare test 3 against the literal `['pool']` rather than the live constant, and drop the `export`. Sources: blind + auditor.
- [x] [Review][Patch] **14.5-CR2-P3 (low) — migration 0238 adds its CHECKs with no preflight for a pre-existing `reserve` row.** [`packages/domain/migrations/0238_benefit-mechanism-v1-only.sql`, the three `ADD CONSTRAINT … CHECK (benefit_mechanism = 'pool')`] AC-1 / D2 = A. The CHECKs are validated. Before this story the admin form and API accepted `reserve`, so an environment other than the one F1 read (a restored dump, a staging copy) can hold one in `clause_drafts` or `clause_versions`; the migration then aborts with a 23514 naming the constraint but not the row, and a `clause_versions` row cannot be repaired by UPDATE because the same migration's trigger (or 0015's, once widened) refuses it. Reachability: ⚠ **not shown to exist** — F1 verified the one live database and the seeds (23 / 23 `pool`) and the project is not in production, so this is a loud-failure-message gap, not a demonstrated outage. Add a `DO $$ … RAISE EXCEPTION '0238: reserve rows present in <table>: <count> — …' $$` preflight before the ALTERs (fail loud; ⛔ `NOT VALID`, which would leave the guarantee unproven). The migration is not yet on `main`, so its text may still change; the constraint definitions in `live-schema.txt` are unaffected. Source: edge.
- [x] [Review][Patch] **14.5-CR2-P4 (low) — stale "no-op until Story 2.3" text remains in the F11 class.** [`scripts/benefit-mechanism/lib.ts:315,351`, `scripts/benefit-mechanism/check.ts:190`] AC-5 (F11). The three sites the story listed were corrected; these three were not: `lib.ts:315` "No-op until Story 2.3", `lib.ts:351` "table not yet in the snapshot → no-op (Story 2.3 not landed)", and `check.ts:190`'s printed warning "declare .ts/.yaml seeds in rule_sources after Epic 2 establishes the seed shape" — the last is OUTPUT text, so it contradicts the corrected header at run time. Comment / message text only; yaml keys and ci.yml steps stay byte-identical. Sources: blind + auditor.
- [x] [Review][Patch] **14.5-CR2-P5 (low) — two closure claims read stronger than the proof retained.** [`_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md:15`, `_bmad-output/implementation-artifacts/deferred-work.md:9374`] checklist family 10. (i) Research §0 item 1 says "since this story, nothing can write any other kind"; §1(d) of the same document concedes that the pool event schema still accepts `reserve` and that a role able to run `ALTER TABLE` can drop the CHECKs, and the §1(d) projector row's "Proven by" cites a spec that proves the CHECK by direct SQL INSERT, not through the projector. Reword the headline to the proven scope (the three CHECKs refuse it for every writer that is not a schema owner). (ii) The `collectMigrationSql` disposition says "238 files scan in about a second" with no timing retained — either retain the measurement or say "not timed". Source: auditor.
- [x] [Review][Defer] **14.5-CR2-W1 (low) — a refused publish can still leave a committed `niyamavali.amended` audit line for two NON-mechanism failures.** [`apps/api/src/modules/rules/index.ts` — the audit write after `assertDraftBenefitMechanismPublishable`] — deferred, pre-existing. An amend draft whose clause head is deprecated, or a create draft whose `clause_id` was published after the draft was made, fails in `amendClause` / `insertClauseV1` (404 / 409) AFTER the audit line has committed on its own connection. This is the route's existing audit-first design, not something 14.5 added; the new precondition covers the mechanism refusals only, and its comment says so (and "a refused publish leaves no audit line" is true of those). Owner unassigned. Trigger: any story that touches the publish route's ordering, or a finding that a rejected publish is audited.

**Round-2 fixes applied (2026-12-14, BigDev chose "1 — Apply every patch"):** P1 — both strings now stop at "Keep the clause's current kind." (`derive.ts`, `errors.ts`); the admin test pins the new wording and asserts the old "new clause" tail is gone. P2 — the lockstep file no longer references the live constant outside test 1; test 2 is `it.skipIf(!v1Only)`; test 3 is pure and compares against the literal `['pool']`; the helper is no longer exported. **Proven by simulating the flip** (yaml `v1_only: false`, then also the constant widened, both restored byte-identical): half-flip → test 1 RED; full flip → 2 pass, 1 skipped, file GREEN. P3 — a `DO` preflight is the migration's first statement, naming each table's non-`pool` count; its comment states two limits plainly: it counts rows VISIBLE to the migrating role (`clause_versions` / `clause_drafts` are FORCE RLS), the ADD CONSTRAINT stays the backstop, and 0015's trigger does not yet guard `benefit_mechanism` at that point so a stray row can still be re-tagged by UPDATE. **The DO block was then EXECUTED** (same day, after the fix commit `342aef09`), in two ways. (i) The exact block extracted from the migration file was run in a throwaway database in the story's `:5491` container (dropped afterwards; the shared `twt_dev` untouched), against minimal `benefit_mechanism` tables built on the real enum: empty tables → silent; `pool` rows only → silent; 2 `reserve` drafts → `0238: non-pool benefit_mechanism rows exist (clause_drafts=2) — …`; `reserve` in all three → `(clause_versions=1 clause_drafts=2 pools=1)`. ⚠ That proves the block's syntax and counting, ⛔ NOT the real tables' RLS visibility or trigger state; the role was a superuser (`rolsuper = true`), so RLS visibility was ⛔ not exercised, and the migration header's "not run against a database holding a `reserve` row" stays true of the REAL schema. (ii) The real migrator (`pnpm db:migrate`) applied all 238 migrations, 0238 and its preflight included, to a fresh database — preflight passing on empty tables, all three `*_benefit_mechanism_v1_ck` constraints present afterwards. P4 — `lib.ts` ×2 and the `check.ts` printed warning corrected. P5 — research §0 item 1 narrowed to "refuses it from every writer that is not a schema owner", the §1(d) projector row says the spec drives a direct `INSERT`, and the `collectMigrationSql` disposition says "not timed".

**Round-2 verification:** `pnpm benefit:test` 55/55; `pnpm benefit:check` passes (23 pool rules); admin `niyamavali-draft-form-mechanism` 2/2; domain ESLint + `tsc --noEmit` clean; admin ESLint clean; `git diff --check` clean. **Then `pnpm ci:local` ran to completion at `265c76a8` (code `342aef09`): 42 / 42 jobs green, `integration-tests` included, on a FRESH container (`twt-14-5-ci`, `postgres:16.16-alpine`, `:5492`, database `twt_dev`, `TWT_ALLOW_DESTRUCTIVE_LIVE_TESTS` unset).** ⚠ **Two earlier attempts the same day were RED, and both are disclosed, not hidden:** both stopped at `@twt/jobs#test` (21 of 23 turbo tasks) on ONE refusal — `restoration-discipline-production-path-live.test.ts` ([10.23-gate]) refuses any database not named `twt_dev`, and I had named the disposable database `twt_ci14_5_cr2`. The second attempt also set `TWT_ALLOW_DESTRUCTIVE_LIVE_TESTS=1`, which ⛔ never reached the test (turbo strips environment variables it is not told to pass through) — so the override was ⛔ not what made the third run pass; renaming the database to the one name the guard accepts was, and ⛔ no repo file was changed for it. Neither red was a code failure, and the stop hid every later package's integration phase, so neither counts as a partial pass. The earlier dev run's `ci:local` at `f08a2c00` is superseded as the last full run. ⚠ The `twt-14-5-ci` container is a local test fixture, ⛔ not part of the record; it holds nothing the record depends on.

*Dismissed as noise (8):* the pool projector's INSERT is not guarded by `assertBenefitMechanismPermitted` — `planCycleSpawn` is the only producer, the INSERT shares the caller's transaction (`SET LOCAL`), so a 23514 rolls the event back, and research §1(d) discloses it; `createDraft` / `updateDraft` leave an amend draft for a missing clause unguarded — route-only reachable and the route pre-checks existence; redundant `latestVersionRow` reads on amend / publish — same-transaction, harmless with one permitted value, and nothing claims they lock; the source-text pin's `//` stripping — the behavioural test in `benefit-mechanism-publish.test.ts` is the real pin; hard-coded counts and exact script strings in headers / `ci-wiring.test.ts` — the repo's dated-claim convention, the exact strings are the intended pin; the admin select reduced to one `<option>` — D2 = A by decision; `V1_PERMITTED_BENEFIT_MECHANISMS` placement and hand-copied union — cosmetic, the CI gate pins the enum; the routing note's present-tense "today an admin can pick Reserve" — the note is NOT SENT, its own header owes an E4 re-run on the sending tip, and E3 is dated `ef148492`.

**Touched load-bearing families (round-2 verdicts):** 1, 5, 6 — covered by test (`benefit-mechanism-v1-only.spec.ts`, `niyamavali-workflow.spec.ts`, `migration-0015-triggers.spec.ts`, `spawn.test.ts`); 2, 3, 9, 11, 12, 13 — covered by construction; 8 — covered by test (`benefit-mechanism-publish.test.ts`, the CR1-P2 fix), refusal paths write no audit row by design; 10 — no REAL GAP, only the wording in P5; 4 and 7 — not touched. **No REAL GAP; no unresolved high or medium finding.**

## Dev Notes

### Traps

1. **"23 records, all `pool`" is a SOURCE fact.** It says nothing about what the API can write (F2). Never write "v1 has no `reserve` rule"
   without the live-DB leg and, under D2 = B, without "…and nothing stops one being published".
2. **Keep `reserve` in the type.** The epic REQUIRES it to exist in the type definition. D2 narrows what may be WRITTEN, ⛔ the enum, ⛔ the pg
   type, ⛔ the Zod schema, ⛔ OpenAPI. A `.refine()` on the request schemas would be the wrong layer (and may perturb OpenAPI).
3. **⛔ An unregistered domain error.** It surfaces as a 500 — `error-mapping/index.ts`'s own note (Story 10.30). Register it, and test the status.
4. **CHECK + transaction.** A `23514` aborts the transaction; later statements in the same tx fail with `25P02`. SAVEPOINT, and assert the
   SQLSTATE + constraint name ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).
5. **Replace, don't add, the trigger function** ([[project_append_only_guard_names_erasure_columns]]). A second trigger would leave two
   messages and two orders of evaluation.
6. **`?? prior` is the re-tag path.** `amendClause(input ?? prior)` silently inherits when omitted (keep) and silently ACCEPTS an override
   (D3 closes). Test both.
7. **A pin that matches a comment.** `ci.yml`'s job comment and the README quote `pnpm benefit:check`; parse the job's steps
   ([[project_source_pin_first_occurrence_comment_trap]]).
8. **The research directory is ⛔ scanned** by any gate — it may carry `reserve` freely; the gate's scope must stay as it is (README
   "Precision-scoping").
9. **Leg 1b is 14.4's table, with one more question per row.** An ATTESTED-GATES verdict meant "some gates" — it attests THIS job only if
   its words name it. Read, ⛔ infer.
10. **Throwaway DB, throwaway worktree.** ⛔ ALTER a shared table in a test ([[project_test_only_ddl_use_pg_temp_clone]]); ⛔ switch the shared
    tree. Worktrees run the MAIN checkout's pre-push hook ([[project_hookspath_absolute_main_checkout]]).
11. **Live-DB legs read `today` from the DB** if a date is involved ([[project_ist_vs_utc_test_date_window]]); a vitest `-t` filter is a
    regex — a parenthesis matches nothing and skips everything green ([[project_vitest_t_filter_regex_false_green]]).
12. **Contracts tests are outside tsc** — a new export used by a fixture only fails at runtime ([[project_contracts_tests_outside_tsc]]).
13. **The domain can ⛔ import `@twt/contracts`** (contracts depends on domain — a turbo cycle). The v1 constant lives in the domain; ⛔ a
    contracts constant "the domain checks" ([[project_contracts_domain_bundle_boundary]]).
14. **A BEFORE UPDATE trigger answers before a CHECK.** Under D3 = A, `UPDATE clause_versions SET benefit_mechanism = 'reserve'` raises the
    trigger's `23000`, ⛔ the CHECK's `23514` (`0228`'s header records the same precedent) — prove the CHECK with an INSERT. And
    `pools_state_write_guard` (BEFORE INSERT) raises `P0001` unless `app.pool_state_writer = 'on'`.
15. **The publish audit line commits on its OWN connection, before the writers run.** A guard only inside `createClause` / `amendClause`
    would leave a committed `niyamavali.amended` audit line with `responseStatus: 200` for a refused publish — the precondition goes beside
    the naked-PII check (D2 (v)).
16. **Two guards, one value.** While `v1_only` holds, D2 and D3 would both refuse `reserve` on an amend — so under D3 = A the amend paths
    carry ONLY D3's guard (a D2 guard there would be dead and unprovable), and the create paths only D2's. Assert the CODE in every leg.
17. **Freeze row 12 commits the enum is REQUIRED, ⛔ "pool only"; `-144` cl.1 rules on an enum widening "by this entry", ⛔ runtime use.**
    Cite ADR-0015 for "v1 ships only `pool`" — ⛔ either of those.

### What this story does ⛔ do

⛔ Flip `v1_only`. ⛔ Add a `reserve` rule, a Durghatana Sahayata entity, a permission, a flag, an endpoint, an event type, member copy.
⛔ Change the gate's scanners (D5 = A). ⛔ Edit ADR-0015 or ADR-0017. ⛔ Build 14.7 or 14.6. ⛔ Rewrite the epic.

### Sibling boundary (14.4)

Ownership is already split (14.4 Dev Notes "Sibling boundary"): **14.4 owns the written non-additive commitment (its research doc §4) and the
schema-diff evidence; 14.5 owns the `benefit_mechanism` / `BENEFIT_MECHANISM_V1_ONLY` evidence and CITES §4.** ⛔ Defer anything back to 14.4
(it is done) — a gap in §4 that this story finds is recorded here as a finding ([[feedback_circular_deferral_between_sibling_stories]]).

### Project Structure Notes

- Research output: `_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md` + `…-evidence/` (mirror 14.4's folder; one-off
  scripts live there, ⛔ in `scripts/`).
- Gate: `scripts/benefit-mechanism/` (repo-root tsx; tests run by `pnpm benefit:test`, ⛔ discovered by `turbo run test`).
- D2/D3 code: `packages/domain/src/schema/clause_versions.ts` (the constant; + `clause_drafts.ts` / `pools.ts` if CHECKs are declared),
  `packages/domain/src/index.ts` (exports), `packages/domain/src/niyamavali/{errors,drafts,write}.ts`, `packages/domain/src/pool/spawn.ts`,
  `packages/domain/migrations/<MIG>_*.sql` + `meta/_journal.json`, `apps/api/src/modules/rules/index.ts` (publish precondition; D3 amend
  comparison), `apps/api/src/middleware/error-mapping/index.ts`, `apps/admin/src/modules/niyamavali-admin/{DraftForm.tsx,derive.ts}`;
  `packages/contracts/src/rules/benefit-mechanism.ts` — header comment only (Task 7). ESLint carve-outs are cwd-relative
  ([[project_eslint_config_per_package_cwd]]).
- Hand-format; ⛔ `prettier --write` ([[project_prettier_not_enforced]]). A JSDoc with `**cl.N**` closes the comment
  ([[project_markdown_emphasis_closes_jsdoc]]).

### References

`epics.md` Story 14.5 (~L9131), Story 1.16d (L1384; its AC L1394), Story 2.3 (L1590), Story 14.7, freeze row 12 (L565), FR-100 (L203) ·
`packages/domain/src/feature-flags/capability-bar.ts` · `_bmad-output/test-artifacts/atdd-scaffolds/asr-11-…spec.ts` ·
`apps/api/tests/unit/moderation-error-mapping.test.ts` · migrations `0071` (`pools_state_write_guard`), `0228` (trigger-before-CHECK) ·
`1-16d-benefit-mechanism-tag-ci-gate.md`
(AC-5, AC-6, Review Findings) · `14-4-…-final-closure.md` (method, Traps, Sibling boundary) · `_bmad-output/research/fr-100-schema-diff-verification.md`
§3, §4, §7 + `-evidence/scripts/*` · `docs/adr/ADR-0015` §6, `ADR-0017`, `ADR-0047` · `.decision-log.md` `2026-08-21-144` cl.1, `2026-06-21-059`
· `architecture.md` §1.13 Hook 1 · `scripts/benefit-mechanism/*`, `benefit-mechanism.yaml` · `scripts/schema-diff/ci-wiring.test.ts` · migrations
`0014`, `0015`, `0071` · `apps/api/src/modules/rules/index.ts` · `apps/api/src/middleware/error-mapping/index.ts` ·
`packages/domain/src/niyamavali/{drafts,write,errors}.ts` · `packages/domain/src/pool/{spawn,events,project}.ts` ·
`apps/admin/src/modules/niyamavali-admin/{DraftForm.tsx,derive.ts}` · `packages/contracts/tests/rules.test.ts` · `docs/legal/niyamavali.md`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`) — story creation (`bmad-create-story 14.5`, 2026-12-12).

### Debug Log References

- **Task 0.1 (2026-12-14).** `git fetch origin`: `origin/main` had moved `ef148492` → `d57ef856` (79 commits: 3.14, 3.14a, 3.19 records +
  code). The branch carried ⛔ commit (story, routing note and ledger line were never committed) ⇒ the "rebase" was a FAST-FORWARD: the
  ledger diff was set aside, `git merge --ff-only origin/main`, then re-applied. Ledger letter: `2026-12-12d`…`k` are on `main`,
  `2026-12-14a`/`b` on `story/3-14b-…` ⇒ the create-story line RELABELLED `2026-12-12l`; this session's lines start at `2026-12-14c`.
  `<MIG>`: `0237` is the highest on every ref and worktree ⇒ `0238`. `ListAgents`: no other session running; `git diff origin/main...` of
  `story/3-14-…` and `story/3-14b-…` touches ⛔ file this story edits; their worktrees are clean. `pnpm install --frozen-lockfile` (8.8 s).
  F1 re-run at `56386a49`: `pnpm benefit:test` 48/48 (`lib.test.ts` 44, `seed-records.test.ts` 4); `pnpm benefit:check` — config v1,
  `[pool, reserve]`, `v1_only=true`, `v1_permitted [pool]`; (b) enum matches; (c) `[clause_versions]` vs `0020_snapshot.json` → 0;
  (a) **237** migration `.sql` + 1 rule-source file → **23** records; passed (the success line still prints "(0 at v1)" — F11, Task 7).
- **Task 0.3 (2026-12-14).** Story records committed `11156b39`; the routing note committed ALONE `56386a49` (⛔ sent; ⛔ Hindi — the
  note carries no member words). Story amended: Policy meaning ADOPTED, the B arms struck by one sentence under "Decisions — ANSWERED",
  `<MIG>` = `0238`.

- **Tasks 1 / 1b / 2 (2026-12-14)** — delegated to one background agent (writes confined to the evidence folder; ⛔ git writes). Leg 1:
  586 `ci.yml` runs (fetched 12:55:58Z), 569 with the job, first 2026-07-29T09:53:56Z (`30441497654`); latest attempt 561 success / 8
  cancelled / 0 failure; 570 distinct executions (F8's "595 attempts" counted 36 re-run carry-overs); drift vs F8 = +11 runs, all
  after 12-12T06:21Z, all success; per PR 239 / 4 docs-only / 3 none (#151, #153, #154); NEW gap 2026-11-12T14:51Z → 11-20T10:18Z.
  F9's stale pin was red on 8 commits, none a GitHub run head. Leg 1b: 14.4's scripts re-run byte-identical; 105 story merges in
  this gate's window — ALL 44 (attest by rule), GATES 8 name / 38 do not, AMBIGUOUS 1, UN-ATTESTED 12, BACK 2. Leg 2: 19 pickaxe
  candidates (`-m`), widened to 38 trees by seed / `clause_versions` touchers; 0 findings; controls fire. 14.4-R2-D1 / R3-D1
  defects fixed in the COPIES (14.4's files unedited). I spot-checked the headline counts against the CSV.
- **Task 3** — `live-schema.txt`: a NEW database on `:5491`, 238 migrations, seed by `psql -f`: `clause_versions` 23 × `pool`,
  drafts / pools 0; `pg_enum` `pool, reserve`; the three CHECK defs; the replaced function; probes 23514 / `INSERT 0 1` / 23000 /
  23514. `gate-at-tip.txt` at `cdedf1ce`: 55/55, 238 migrations + 1 → 23 records (0 from migrations). `type-definitions.txt`: 13
  definitions, 8 pinned by nothing.
- **Task 4 RED** — on a DB at `0237` with ⛔ guards: 7 of 10 new legs red (the 3 green: the constant, `pg_enum`, the precondition
  — new code; its red is a mutant). `spawn.test.ts` reserve leg red; API unit 3/3 red; admin 2/2 red. **GREEN** after `0238` +
  guards: niyamavali live-DB 61/61, `niyamavali-workflow.spec.ts` 16/16, spawn 18/18, admin 14/14.
- **Task 5 RED** — the trigger leg red on a DB holding the first draft of `0238` (no function; the UPDATE met the CHECK, 23514);
  green after recreating the DB (`DROP DATABASE … WITH (FORCE)`, re-migrate).
- **Mutants** — `scripts/run_code_mutants.py`: 26 mutants (D2 ×15 incl. 3 at the API integration level, D3 ×5, D4 ×6), **26
  killed**, every file restored (`git status` clean of them after the run).
- **Decisions taken in the build (dev's call, stated):** (i) the D3 amend-arm check sits IN `createDraft` (it reads the prior head),
  ⛔ only in the route — every caller covered; an amend of a clause with no version is left to the existing 404. (ii) The publish
  precondition is a DOMAIN function (`assertDraftBenefitMechanismPublishable`) so it can be exercised with an in-memory draft.
  (iii) CHECKs declared in SQL only (the ALTER precedent). (iv) The admin select keeps ONE option (`pool`) so react-hook-form still
  submits the field; `derive.ts` is a pure mapper and its `buildDraftPatch` leg that passes `reserve` through is UNCHANGED (the
  refusal is the server's). (v) A `lib.ts` comment-only diff; `check.ts` output text changed (count, failure text).

### Completion Notes List

- Ultimate context engine analysis completed — comprehensive developer guide created.
- **Built 2026-12-14 (`bmad-dev-story 14.5`), all ten Tasks done; Status → review.** Code: `734ba593` (D2 + D3: migration 0238 — three
  `<table>_benefit_mechanism_v1_ck` CHECKs + the immutability trigger REPLACED to name `benefit_mechanism`; the domain constant
  `V1_PERMITTED_BENEFIT_MECHANISMS`; create-path 422 `niyamavali.benefit_mechanism_not_permitted`, amend-path 422
  `niyamavali.benefit_mechanism_immutable`; the publish precondition before the audit write; `planCycleSpawn` guard; the admin
  "Reserve (trust-paid)" option removed; the lockstep pin), `395c5bfe` (D4 wiring pin), `cdedf1ce` (F11 text). Records `f08a2c00`
  (research document + evidence, dispositions, annotations).
- **AC-1** — §1 of the research document: gate 55/55 + 23 records (0 from migrations); a live, migrated, seeded DB holds 23 × `pool`,
  `pg_enum` keeps `reserve`, the CHECKs and the new function are live; 13 type definitions (8 pinned by nothing → 14.5-N5); the writer
  table — no writer to the three tables is left unrefused.
- **AC-2** — §3, three legs kept apart: GitHub 586 runs / job on 569 / first 2026-07-29 / 0 failure ever / 8 cancellations each
  superseded 8–68 s later; ledger **51** of 105 story merges attest the job, **52** do not, 2 BACK (CR1-P3 correction); replay 38 trees, 0 findings. A new
  no-run window (11-12 → 11-20) found (14.5-N8). F9's red appears on no GitHub run.
- **AC-3** — proven by DB legs (23514 + constraint name; 23000 for the `clause_versions` UPDATE), domain legs, API legs (422 + row
  count, each with a `pool` control) and the admin test; `openapi/v1.yaml` byte-identical. **26 mutants, 26 killed.**
  ⚠ Since CR1-P2 the publish precondition is also proven through the real HTTP handler with substituted loaded drafts: create/amend refusals 422 with no audit call, pool controls pass. A stored-draft end-to-end refusal remains unconstructible while the CHECK holds (14.5-N6).
- **AC-4** — §4: greenfield / untouched mechanically guarded (D3 v1-era); same shape held for v1 only; "replay-identical" — no test
  enforces this (cited from 14.4 §4).
- **AC-5** — `v1_only: true` stays (yaml keys byte-identical); the flip's trigger / instrument / owner (UNASSIGNED) recorded; the
  supersession of ADR-0015 §6 is **routed to the Panel, unanswered** (`56386a49`, ⛔ sent) — the records say so, ⛔ "superseded". **ANSWERED 2026-12-14: Trustee Panel (DR + KB), Q1 A, Q2 A — Decision `2026-12-14-591` supersedes ADR-0015 §6's assignment of the flip to this story and its Migration-path sentence in part; the lock built here stands; ⛔ no code change followed.**
- **AC-6 / AC-7** — every listed deferral dispositioned in place; 14.5-N1…N9 added; the hand-off line **Closed by [edit]** for the
  verification only. ⛔ `epics.md` LANDED line (waits for landing); row `done` waits for landing. **DONE at landing 2026-12-14 (v1.8):** the `epics.md` LANDED line written, the row `done`.
- **AC-8** — one migration, two error codes, one domain constant (⛔ contracts copy), ⛔ permission / flag / event / endpoint /
  member copy; `contracts:check-openapi-determinism` green.
- **Task 10 gates** — `benefit:test` 55/55 + `benefit:check` green; `schema:test` 35/35 + `schema:check` green; microcopy green;
  `pnpm turbo run lint typecheck test` 77/77 tasks; **`pnpm ci:local` on a FRESH container (`:5492`) at `f08a2c00`: 42/42 green**.
- **Open for BigDev:** send the routing note (no Hindi — no member words); when the Panel answers, write the decision entry and
  replace "routed, unanswered" in the records. **DONE 2026-12-14:** sent (on BigDev's word); answered Q1 A, Q2 A; entry `2026-12-14-591` committed alone (`3acc25d0`); the note's block transcribed (`36423ed2`); the carriers dispositioned in place (deferred-work `14.5-N1` and the hand-off line, the research document, the architecture annotation). ⚠ Code comments that still say "put to the Trustee Panel" / "unanswered" (`benefit-mechanism.yaml`, `scripts/benefit-mechanism/README.md`, the `ci.yml` comment, and migration `0238`'s header — an applied migration) are ⛔ updated here; a comment-only follow-up is owed.

### File List

**Records / governance**
- `_bmad-output/implementation-artifacts/14-5-fr-100-benefit-mechanism-tag-verification-continuous-ci-gate-final-closure.md` (this file)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (row `backlog → ready-for-dev → in-progress → review`; ledger lines 2026-12-12l, 2026-12-14c, 2026-12-14d)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-14-5-trust-paid-rules-switch.md` (new — D7 = A; committed alone `56386a49`; ⛔ sent)
- `_bmad-output/implementation-artifacts/deferred-work.md` (in-place 14.5 dispositions + new section 14.5-N1…N9)
- `_bmad-output/planning-artifacts/architecture.md` (§1.13 Hook 1 annotation), `_bmad-output/planning-artifacts/epics.md` (freeze row 12 annotation)
- `_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md` (new) + `…-evidence/` (new: `gate-at-tip.txt`, `live-schema.txt`, `type-definitions.txt`, `code-mutants.txt`, `leg1-ci-runs.csv`, `leg1-pr-continuity.csv`, `leg1-summary.md`, `leg1b-ledger-attestation.md`, `leg2-replay.txt`, `scripts/{fetch_leg1,analyze_leg1,analyze_csv,pr_continuity,summarize_leg1,leg1b,leg2}.py`, `scripts/replay.ts`, `scripts/final_state.sh`, `scripts/run_code_mutants.py`)

- CR1-P1 evidence helpers: `…-evidence/scripts/continuity.py` + `test_continuity.py` (new); `analyze_leg1.py`, `pr_continuity.py`, `summarize_leg1.py` and `leg1b.py` corrected; original CSV fields preserved, attempt timing columns added.

**Product (D2 = A, D3 = A)**
- `packages/domain/migrations/0238_benefit-mechanism-v1-only.sql` (new), `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/schema/clause_versions.ts` (`V1_PERMITTED_BENEFIT_MECHANISMS`)
- `packages/domain/src/niyamavali/benefit-mechanism.ts` (new), `…/niyamavali/{errors,drafts,write,index}.ts`, `packages/domain/src/index.ts`
- `packages/domain/src/pool/spawn.ts`
- `apps/api/src/middleware/error-mapping/index.ts`, `apps/api/src/modules/rules/index.ts`
- `apps/admin/src/modules/niyamavali-admin/{DraftForm.tsx,derive.ts}`

**Tests**
- `packages/domain/tests/integration/niyamavali/benefit-mechanism-v1-only.spec.ts` (new), `…/migration-0015-triggers.spec.ts`, `packages/domain/tests/pool/spawn.test.ts`
- `apps/api/tests/unit/benefit-mechanism-error-mapping.test.ts` (new), `apps/api/tests/unit/benefit-mechanism-publish.test.ts` (new, CR1-P2), `apps/api/tests/integration/niyamavali-workflow.spec.ts`
- `apps/admin/tests/niyamavali-draft-form-mechanism.test.tsx` (new)
- `scripts/benefit-mechanism/v1-permitted-lockstep.test.ts` (new, D2 (iv)), `scripts/benefit-mechanism/ci-wiring.test.ts` (new, D4)

**Text corrections (F11; comments / output text only)**
- `scripts/benefit-mechanism/{README.md,check.ts,lib.ts}`, `packages/contracts/src/rules/benefit-mechanism.ts`, `.github/workflows/ci.yml` (job comment), `benefit-mechanism.yaml` (header comment)

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-12 | Created by `bmad-create-story 14.5` on `story/14-5-…` at `ef148492`. Found: F2 (⚠ a `reserve` clause is publishable at runtime — the epic's "only `pool` on inserts" holds for source files only), F6 (the immutability trigger and the amend path let a clause's mechanism change), F7 (the `v1_only` flip is ⛔ 14.5's; ADR-0015 §6 says it is), F11 (stale README / `check.ts` / `ci.yml` / yaml text). D1–D6 proposed. |
| v1.1 | 2026-12-12 | Validated (`bmad-create-story validate 14.5`; 3 read-only verifiers + spot-checks; all findings applied, D1–D6 still unanswered). §0 re-anchored on ADR-0015 / `-059` + PRD FR-100 (`-144` cl.1 is "by this entry", an enum widening). F2 re-scoped: epic AC 1's insert clause is met as Story 1.16d scopes it; the runtime gap is against ADR-0015. F7: the flip's owner is UNASSIGNED (⛔ activation story; 14.7 does ⛔ carry it; `capability-bar.ts` refuses `benefit_mechanism`) ⇒ Task 0.3 now writes an author-commit decision entry superseding ADR-0015 §6's assignment. D2: the constant moves to the DOMAIN (the domain cannot import contracts); a publish precondition before the audit write. D3: v1-era and reversible (⛔ "permanent"), its own code `niyamavali.benefit_mechanism_immutable`, checked first. AC-3 / Task 4.7 SQLSTATEs corrected (`23000` trigger-first on `clause_versions` UPDATE; `P0001` pools write guard). F4 ≥ 12 definitions; F8 dates; F11 / Task 7 full stale-text list; F12 + ATDD scaffold; Task 1 script caveats (`analyze_leg1.py`, CSV step, cache location, 14.4-R2-D1/R3-D1); Task 1b BACK rows; `pnpm install`; Traps 13–17. Policy-meaning sentence marked PROPOSED and reworded. |
| v1.2 | 2026-12-12 | Re-check of the v1.1 rewrite (1 read-only verifier; 18 findings, 3 HIGH, all applied). The v1.1 author-commit supersession of ADR-0015 §6 was itself a call the routing template's §0 gives to the Panel ("a ratified clause that must be SUPERSEDED") — now D7 (⭐ A Panel note / B author-commit with reasoning), and D2 = A is shown to touch ADR-0015's Migration-path sentence (the flip alone would no longer admit `reserve`). D2 / D3 guard placement split by path (create paths D2, amend paths D3 under D3 = A) so neither guard is dead; D3's PUT check moves into `updateDraft`; lockstep pin also asserts `v1_only: false ⇒ constant == mechanisms`; Story statement, F2 / D2-B "met" wording, Policy sentence, AC-1 (d) writers, AC-6 ATDD legs, AC-7 unanswered-Panel wording, AC-8 / Task 5 one migration, Task 4.1 / 4.3 precedents, SQLSTATE sequencing corrected. |
| v1.3 | 2026-12-14 | `bmad-dev-story 14.5`: fast-forwarded to `d57ef856`; Task 0.1 + 0.3 done (records `11156b39`, routing note `56386a49`); Policy meaning ADOPTED; B arms struck; `<MIG>` = `0238`; Status in-progress. |
| v1.4 | 2026-12-14 | BUILT: Tasks 1–10 done. Code `734ba593` / `395c5bfe` / `cdedf1ce`, records `f08a2c00` + this commit. ci:local 42/42 on a fresh container. Status in-progress → review. The Panel supersession of ADR-0015 §6 stays routed, unanswered. |
| v1.5 | 2026-12-14 | Full code review (all three layers), 0 decision / 5 patch / 0 defer; BigDev chose apply all. All five fixed: merge-time job evidence, publish-handler no-audit proof, ledger attestation count, rerun claim, symlink disposition. Focused post-fix checks green; two additional route mutants killed. Status stays review under AC-7, done only at landing. |
| v1.6 | 2026-12-14 | Code review ROUND 2 (`bmad-code-review 14.5`, parallel read-only layers, `d57ef856..725cb0b3`): 0 decision / 5 patch / 1 defer (14.5-CR2-W1) / 8 dismissed; BigDev chose apply all. Fixed in `342aef09`: immutable-refusal copy, lockstep test stays green on a correct v2 flip (proven by a simulated flip), migration 0238 preflight naming non-`pool` rows, stale no-op text, two closure claims narrowed. Preflight EXECUTED (scratch database; real migrator on a fresh database); `ci:local` 42/42 on a fresh container at `265c76a8` after two RED attempts (both the 10.23 database-name guard), disclosed in Review Findings. Status stays review under AC-7. |
| v1.7 | 2026-12-14 | LANDED on `main` as `1ff8d88a` (PR #395, `scripts/land.sh`, 2026-12-14 16:54Z; `ci.yml` 42/42 on attempt 2 after a recorded mobile-test red on attempt 1). The Trustee Panel routing note recorded SENT on BigDev's word, then ANSWERED the same day: Q1 A, Q2 A (DR + KB), Decision `2026-12-14-591` — the flip is the accident-assistance launch's (owner unassigned), the lock stands, ADR-0015 §6's assignment to this story and its Migration-path sentence superseded in part (ADR text unedited). Carriers dispositioned in place. **Status and the sprint row are STILL `review`** — the landing-records commit (Status → done, row, `epics.md` LANDED line, Closed-by lines) is owed. |
| v1.8 | 2026-12-14 | **LANDING RECORDS** (PR #395, `d57ef856..1ff8d88a`, fast-forward, 15 commits, SHAs unchanged, `scripts/land.sh 395`; `ci.yml` on the PR tip: run 49327304596, **42/42 on attempt 2** (attempt 1 was 41/42 — one `apps/mobile` test red, a timing race by its shape, not this story's; only that job re-run, both attempts recorded); main CI run 49340808062 on the landed tip: 42/42 on attempt 1; `code-escrow-mirror` red, as on every push to `main`). Status review → done; row `14-5-…` review → done; `epics.md` dated LANDED line; `deferred-work.md` "Story 14.5 LANDED — what it closes, and what it does not" (the verification Closed by [edit]; the runtime gap closed by `0238`; the flip's assignment Superseded by `-591`, the flip NOT done, `14.5-N1` open; `14.5-CR2-W1` and N2–N9 unchanged). No roster row (14.5 owns none). Owed: a comment-only follow-up to code that still says "unanswered". |
