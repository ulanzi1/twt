# `scripts/schema-diff/` — the schema-diff PR CI gate (FR-100 non-add guard)

The CI gate for **FR-100** (Story 1.16c). It enforces the **forward-compat
non-add discipline** for the Durghatana Sahayata (Accident Assistance) payout
slot: **v1 ships ZERO payout-destination surface**, so the v2/v3 activation must
be a **greenfield addition** (a new table + new endpoints + a new module), never
a column/index add to a v1 table.

Authority: architecture §1.13 Hook 2 (L1149-1163) · PRD §4.15 FR-100 (L1253) ·
epics Story 1.16c (L1328-1344). ADR: `docs/adr/ADR-0014-schema-diff-ci-gate.md`.

## Files

- `check.ts` — entrypoint (impure: glob + fs read + `process.exit`). Run via `pnpm schema:check`.
- `lib.ts` — pure, importable core (registry parse + the four scanners). Unit-tested.
- `lib.test.ts` — fixture-driven unit tests. Run via `pnpm schema:test`.
- `../../fr-100-non-add.yaml` — the versioned pattern registry (repo root).

## What it scans — the four precision-scoped scanners

| #   | Scanner         | Forbidden pattern                          | Artifact root(s)                                                                                  |
| --- | --------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| a   | **Tables**      | exact `payout_destinations`                | latest `packages/domain/migrations/meta/*_snapshot.json` + all `packages/domain/migrations/*.sql` |
| b   | **Columns**     | prefix `payout_destination*` (any table)   | same as (a)                                                                                       |
| c   | **Endpoints**   | route-path literal `/payout-destinations*` | `apps/api/src/**/*.ts` string literals                                                            |
| d   | **Zod schemas** | exported identifier `*PayoutDestination*`  | `packages/contracts/src/**/*.ts` exports                                                          |

Each scanner is **pure + importable** (takes already-read file contents / parsed
JSON, returns `Finding[]`); the impure `check.ts` resolves the roots, reads the
files, runs the scanners, prints each finding (kind + artifact + file `:line` +
the violated pattern), and `exit(1)` on any finding. Each is fixture-tested with
a **positive** (forbidden artifact → finding) and a **negative** (compliant
`member_addresses` / `mailing_address_id` / `/api/v1/members` / `MemberAddressSchema`
→ no finding) case, plus the allow-list path and malformed-config → throw.

`ci-wiring.test.ts` (Story 14.4) pins the gate's three wirings — the `schema-diff`
job's own steps in `.github/workflows/ci.yml` (parsed as YAML, so a comment that
quotes `pnpm schema:check` does not count) with no `if:` / `continue-on-error`,
the two root `package.json` scripts, and the `run "schema-diff"` line of
`scripts/ci-local.sh` **when these tests execute**. CI runs them only inside the
same job: deleting/skipping it or replacing `schema:test` with a successful no-op
also disables the pin. Independent execution is unbuilt. It does **not** make `scripts/land.sh` require the job:
`land.sh` accepts a skipped or absent job (see the research document, F4).

## Mechanism — invariant scan, NOT a git-diff

Despite the name "schema-diff," this gate is an **invariant scan of the current
repo state**, not a git-diff against a PR base ref. The v1 baseline permits
**zero** payout-destination artifacts _ever_, so the correct, robust realization
is: scan the current state and assert zero FR-100 artifacts exist. A base-ref
git-diff would be strictly worse — it could miss an artifact introduced earlier
on the same branch, or wrongly pass one already merged to `main`. A whole-state
invariant scan has neither failure mode.

⇒ **NO `fetch-depth: 0`**, no `GITHUB_BASE_REF`, no merge-base — the
`schema-diff` CI job mirrors the sibling **`pii-scrape`** gate (which also scans
current state), **NOT** the sibling **`friction-budget`** gate (whose
`fetch-depth: 0` exists only for its declaration facet's genuine base-ref diff).

## Mechanism — repo-root script, NOT a turbo task, NOT a `db:check` fold-in

The gate is **repo-global**: its four assertions span `packages/domain`
(tables/columns), `apps/api` (endpoints), **and** `packages/contracts` (Zod). No
single workspace owns all four, so it cannot be a per-package turbo task — it
lives at the repo root in `scripts/schema-diff/` (alongside the sibling
`scripts/friction-budget/`), wired as a dedicated `schema-diff` job in
`.github/workflows/ci.yml` plus the root `schema:check` / `schema:test` scripts.

It is **not** folded into `db:check`: `db:check` is `drizzle-kit check`, a canned
migration-consistency command that **cannot** host custom forbidden-pattern
asserts. The disjoint ownership (deferred-work D9-1.2) is honored — `db:check`
keeps the lightweight drift primitive; `schema-diff` owns the substantive FR-100
asserts.

`scripts/schema-diff/` is **not** a pnpm workspace (`pnpm-workspace.yaml` covers
only `apps/*` and `packages/*`), so its tests are NOT discovered by `pnpm turbo
run test`; the CI job runs `pnpm schema:test` explicitly before `pnpm
schema:check` (the `friction-budget` precedent). There is **no `turbo.json`
entry** — a repo-root tsx script is not a turbo task.

## Precision-scoping IS the self-green invariant

The four FR-100 keywords (`payout_destinations`, `payout_destination`,
`/payout-destinations`, `PayoutDestination`) appear **dozens of times** in
**non-artifact** files: the epics, the architecture, the PRD, `deferred-work.md`,
the `sprint-status.yaml` ledger comments, package READMEs, the 1.16a/b/c story
files — and this gate's own test fixtures + the `fr-100-non-add.yaml` config
(which _lists_ the forbidden patterns). **None of those are artifacts.**

So the gate scans **only** the four real artifact roots above and explicitly
**excludes**: `_bmad-output/**`, `docs/**`, every `**/*.md`, `sprint-status.yaml`,
the gate's own `scripts/schema-diff/**`, and `fr-100-non-add.yaml`. Self-green is
**designed in via scope**, not luck — the gate is green by construction on the PR
that introduces it. (Verified at authoring time: all four real scan roots are
clean.)

## How a v2 greenfield payout surface is admitted

When v2 introduces the Durghatana Sahayata payout-destination surface, it is
admitted by adding an explicit **`allow` entry** to `fr-100-non-add.yaml` — a
`{ kind, artifact, rationale, adr }` record, each with a rationale + a
**trustee-attested ADR ref** per Story 14.7 (capability-bar update). It is **not**
admitted by changing the scan roots. The allowlist is empty at v1.

Since Story 14.4, `rationale` and `adr` are **required**: `parseFr100Config` throws,
naming the entry, when either is missing or blank (as `capability-bar.ts` does).
That is enforcement **as to presence only** — the gate checks that an ADR is
_named_, not that it exists or is trustee-attested. Ratification stays with
Story 14.7 / the Trustee Panel; 14.7 is not built yet, so "capability-bar update
per Story 14.7" is not yet a mechanical step.

## Relationship to Story 14.4

**Verified by Story 14.4 — see
`_bmad-output/research/fr-100-schema-diff-verification.md`.** 1.16c installed the
gate (2026-06-16); 14.4 recorded the final verification and confirms it persists
post-v1 as a permanent governance gate. What is **not** pinned: the structure pin
below runs only inside the `schema-diff` job, and landing does not require the job.

⚠ Corrected at 14.4: this section used to say the gate "runs continuously on every
PR across Epics 1-13". The evidence is narrower, and the research document keeps
its three sources apart:

- **GitHub CI history** has **no run of any workflow** for 2026-06-11 … 2026-07-28
  (UTC; the GitHub Actions suspension recorded in ADR-0017 — ended), and **no `ci.yml` run**
  for about 36 hours from 2026-07-29 16:12Z to 2026-07-31 04:04Z, when three PRs (#151,
  #153, #154) merged on 2026-07-30 with no run. Apart from those two windows, the
  `schema-diff` job ran on every `ci.yml` run from 2026-07-29 and **never failed**
  (the only non-successes are runs cancelled by a newer push to the same ref).
- **For the gap window**, the ratified substitute record is ADR-0017's
  developer-attested `ci:local` note in the sprint-status ledger — present for
  most stories, **absent for some** (listed as un-attested, never filled in).
- **Replay** of today's scanners over seven trees of `main`'s history finds no FR-100
  artifact, and a pickaxe over the three scanned folders finds one commit that ever touched the
  pattern (six lines in migration 0095's custom-field fence) — the trees between that commit and
  the tip were not scanned directly. Evidence produced in 2026-12, not CI history.

CI runs only for PRs that change a non-doc file (`ci.yml` `paths`) — every file
this gate scans is non-doc, so "every PR that could add an artifact" holds; "every
PR" does not.

## Running locally

```sh
pnpm schema:test   # unit tests (pure scanners)
pnpm schema:check  # the gate (green by construction over the four real scan roots)
```
