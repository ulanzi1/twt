# `scripts/benefit-mechanism/` — the benefit-mechanism PR CI gate (FR-100 / FR-7 Hook 1 enum-tag guard)

The CI gate for **FR-100 Hook 1** (Story 1.16d). It enforces the **forward-compat
enum-tag discipline** for the Niyamavali rule registry: **every rule record carries
a `benefit_mechanism: 'pool' | 'reserve'` discriminator**, and **v1 rules only ever
use `pool`** — so Durghatana Sahayata's v2/v3 `reserve` activation is
forward-compatible from day one (new `reserve` rules ADD without re-tagging existing
v1 rules).

This is the **sibling of 1.16c's `schema-diff`** (Hook 2, non-add): epics L566 pairs
them as the FR-100 forward-compat-hooks CI. Hook 2 asserts **ZERO** forbidden
payout-destination artifacts exist; Hook 1 (here) asserts **EVERY** rule record is
tagged.

Authority: architecture §1.13 Hook 1 (L1133-1147, the authoritative enum spec) ·
PRD §4.15 FR-100 · FR-7 · epics Story 1.16d (L1346-1362). ADR:
`docs/adr/ADR-0015-benefit-mechanism-tag-ci-gate.md`.

## Files

- `check.ts` — entrypoint (impure: glob + fs read + dynamic enum import + `process.exit`). Run via `pnpm benefit:check`.
- `lib.ts` — pure, importable core (config parse + the three checks + the structured extractors). Unit-tested.
- `lib.test.ts` — fixture-driven unit tests. Run via `pnpm benefit:test`.
- `seed-records.test.ts` — the v1 Niyamavali seed through the importable validators; pins the record count + ids (23 at Story 14.5).
- `v1-permitted-lockstep.test.ts` — Story 14.5: the domain's runtime `V1_PERMITTED_BENEFIT_MECHANISMS` == this config's `v1_permitted` while `v1_only` (== `mechanisms` after the flip).
- `ci-wiring.test.ts` — Story 14.5: the `benefit-mechanism` ci.yml job, the two root scripts and the `ci:local` line (checked when `benefit:test` runs — see its header for the limit).
- `../../benefit-mechanism.yaml` — the versioned config (repo root).
- `../../packages/contracts/src/rules/benefit-mechanism.ts` — the forward-compat `BenefitMechanism` z.enum (Epic 2 imports it).

## The three checks — all ENFORCING since Story 2.3

| #   | Check                           | Enforcing?                                                   | Source(s)                                                                     |
| --- | ------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| a   | **Rule-record tag scan**        | **Yes** — since Story 2.3 (23 rule records at Story 14.5)    | `rule_sources` seed globs (`niyamavali-*.sql`) + migration `*.sql` INSERTs    |
| b   | **Enum-definition cross-check** | **Yes** — since 1.16d                                        | the shipped `BenefitMechanism` z.enum (dynamic import) vs config `mechanisms` |
| c   | **Rule-table schema-column**    | **Yes** — since Story 2.3 (`clause_versions`; snapshot 0020) | latest `packages/domain/migrations/meta/*_snapshot.json`                      |

⚠ What the gate does NOT see (Story 14.5 F3, recorded — ⛔ widened, D5): runtime writes (the API), `.ts`
writers (`scripts/seed-placeholder-tc.ts`), the `clause_drafts` and `pools` tables (only `clause_versions` is
a `rule_sources` table; the snapshot stops at 0020 and has no `pools`), and SQL forms the extractor does not
parse (`INSERT` with no column list, `INSERT … SELECT`, dynamic `EXECUTE`). Since Story 14.5 the DATABASE
covers every one of those writers: migration 0238's CHECKs refuse a non-`pool` value on all three tables.

**Check (a)** — for every rule record extracted from a declared `rule_source`,
assert it (i) carries `benefit_mechanism`, (ii) the value is one of `mechanisms`,
(iii) if `v1_only`, the value is one of `v1_permitted` (`pool`). A missing tag, an
out-of-enum value, or a `reserve` tag while `v1_only` is a finding that **names the
offending rule** (clause id / source file + line). At v1 there are **no** rule
records then (1.16d); since Story 2.3 the v1 seed supplies them. The validators (`validateRuleRecord` / `validateRuleRecords`, typed
over the exported `RuleRecord`) are **importable** so Epic 2's seed-loader / registry
tests reuse them (the seam — exactly as 1.16b's engine is imported by the future
live-render integration spec).

**Check (b)** — assert the shipped `BenefitMechanism` z.enum declares **exactly** the
config's `mechanisms` (no drift, no missing `reserve`, no extra value). It
**dynamic-imports** the real enum and reads `.options` off the `ZodEnum` instance
(format-insensitive — cannot drift from the runtime type), comparing sorted arrays so
ordering differences are not false positives. This is the gate's **non-vacuous v1
assertion** — green-by-construction **with teeth**, not a pure no-op.

**Check (c)** — when a `rule_sources.tables` table (`clause_versions`) appears in the
latest drizzle snapshot, assert it carries a `benefit_mechanism` column (the Story
2.3 NOT-NULL enum). Absent table → no-op.

Each check is fixture-tested with a **positive** (violation → finding naming the
pointer) and a **negative** (compliant → no finding). Any finding fails CI with a
clear pointer (kind + offending rule/artifact + file/line + which invariant) —
`process.exit(1)`.

## History — a no-op at 1.16d, enforcing since Story 2.3

When 1.16d installed the gate (2026-06-16) the rule registry did not exist, so checks (a)
and (c) were graceful no-ops. Story 2.3 (2026-06-21) landed `clause_versions` (check (c)
acquired teeth) and the v1 seed (check (a) acquired teeth) — data-driven, with NO code
change to this gate. The text that said "no-op until Epic 2" was corrected by Story 14.5.

## The `v1_only` flag model + how the v2 flip is admitted

`v1_only: true` in `benefit-mechanism.yaml` realizes the `BENEFIT_MECHANISM_V1_ONLY`
build flag (epics L1356) as a **versioned, reviewable** field — so the v2 flip is an
auditable config change (mirroring how `fr-100-non-add.yaml`'s `allow: []` is the v2
escape hatch). While `v1_only`, an insert may only carry a `v1_permitted` value
(`pool`); a `reserve` tag is a finding.

**Since Story 14.5 this config is not the only enforcer.** The runtime refuses `reserve` too: the
domain constant `V1_PERMITTED_BENEFIT_MECHANISMS` (a 422 `niyamavali.benefit_mechanism_not_permitted` on
the draft / publish API, and `planCycleSpawn`) and migration 0238's three CHECKs (`clause_versions`,
`clause_drafts`, `pools`). An amendment may also not change a clause's mechanism (422
`niyamavali.benefit_mechanism_immutable` + the replaced immutability trigger) — a v1-era guard the v2
design may keep or lift.

**The v2 flip** — `v1_only: false`, admitting `reserve`-tagged rules — is therefore NOT this field alone:
the same change must widen the domain constant (`v1-permitted-lockstep.test.ts` goes red until it does)
and drop migration 0238's CHECKs in a new migration. Its trigger is the Durghatana Sahayata activation;
its instrument a trustee-attested ADR (⛔ a capability-bar entry — `capability-bar.ts` refuses any entry
naming `benefit_mechanism`); its owner is **UNASSIGNED** (no activation story exists; Story 14.7 does not
carry it). Ratified ADR-0015 §6 named Story 14.5 as the flipper and its Migration path said the flip
alone admits `reserve`; the Trustee Panel superseded both (Decision `2026-12-14-591`, Q1 A, Q2 A — answering
`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-14-5-trust-paid-rules-switch.md`):
the flip is the accident-assistance launch's, by its own trustee-signed record, and the lock stands until then.
ADR-0015's own text is unedited.

## Precision-scoping IS the self-green invariant

The four keywords (`benefit_mechanism`, `pool`, `reserve`,
`BENEFIT_MECHANISM_V1_ONLY`) appear across the epics, architecture, PRD,
`deferred-work.md`, the `sprint-status.yaml` ledger comments, package READMEs, the
1.16a/b/c/d story files — and this gate's own test fixtures + `benefit-mechanism.yaml`
(which _lists_ the mechanisms). **None of those are rule records.**

So the gate reads **only**: the declared `rule_sources` (seed/fixture globs — the
Niyamavali seed since Story 2.3) + migration `*.sql` for the configured tables + the drizzle snapshot + the enum
file. It **never** globs the repo root / `_bmad-output/**` / `docs/**` / every
`**/*.md` / `sprint-status.yaml` / its own `scripts/benefit-mechanism/**` fixtures /
`benefit-mechanism.yaml`. Self-green is **designed in via scope**, not luck — the gate
is green by construction on the PR that introduces it.

## Mechanism — repo-root script, NOT a turbo task

The gate is **repo-global**: the rule artifacts span `packages/domain` (the
`clause_versions` migration + seed) and `apps/api/src/modules/rules/` (the registry
payload). No single workspace owns them, so it cannot be a per-package turbo task — it
lives at the repo root in `scripts/benefit-mechanism/` (alongside the sibling
`scripts/schema-diff/`), wired as a dedicated `benefit-mechanism` job in
`.github/workflows/ci.yml` plus the root `benefit:check` / `benefit:test` scripts. The
forward-compat **enum type** still lives in `packages/contracts/` (importable by Epic
2); only the **gate** is repo-root.

`scripts/benefit-mechanism/` is **not** a pnpm workspace, so its tests are NOT
discovered by `pnpm turbo run test`; the CI job runs `pnpm benefit:test` explicitly
before `pnpm benefit:check` (the `schema-diff` / `friction-budget` precedent). There
is **no `turbo.json` entry** — a repo-root tsx script is not a turbo task.

## Mechanism — invariant scan, NOT a git-diff

This gate is an **invariant scan of the current repo state**, not a git-diff against a
PR base ref. ⇒ **NO `fetch-depth: 0`**, no `GITHUB_BASE_REF`, no merge-base — the
`benefit-mechanism` CI job mirrors the sibling **`schema-diff`** / **`pii-scrape`**
gates, **NOT** the **`friction-budget`** gate (whose `fetch-depth: 0` exists only for
its declaration facet's genuine base-ref diff).

## Relationship to Story 14.5 — closed

1.16d installed the gate; **Story 14.5 closed it**: see
`_bmad-output/research/fr-100-benefit-mechanism-tag-verification.md` (+ `-evidence/`). That
document records the gate's CI history exactly as strong as it is — GitHub ran ⛔ workflow from
2026-06-11 to 07-28 and ⛔ `ci.yml` run from 2026-07-29 16:12Z to 07-31 04:04Z, so "it ran on every PR"
is ⛔ claimed for those windows; from 2026-10-12 `ci.yml` skips DOCS-ONLY changes — plus the
final-state proof (a migrated + seeded database holds only `pool`) and the runtime enforcement above.
The gate stays, `v1_only: true`; the flip is the accident-assistance launch's, ⛔ 14.5's (see the section above). The 14.5↔1.16d
pairing mirrors 14.4↔1.16c.

## Running locally

```sh
pnpm benefit:test   # unit tests (pure engine: 3 checks + extractors + config parse)
pnpm benefit:check  # the gate (enum matches; every rule record in migrations + the v1 seed is pool)
```
