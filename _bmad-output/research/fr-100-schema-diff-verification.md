# FR-100 Schema-Diff Verification — Final Closure of the Continuous CI Gate (Story 14.4)

**Story:** `14-4-fr-100-schema-diff-verification-continuous-ci-gate-final-closure` · **Written:** 2026-12-12 (`bmad-dev-story 14.4`)
**Tree verified:** `784c6683` (story branch, on `origin/main` `2feff700`). The live database and the route table were built
at `33236f01`; `git diff 33236f01 784c6683 -- packages/domain/migrations apps/api/src` is empty, so they describe `784c6683`
too. The next commit, `93f7cb23`, changes only comments (the gate's README and `fr-100-non-add.yaml`'s header; `patterns:` /
`allow:` byte-identical) — the gate was re-run there, green (`evidence/gate-at-tip.txt`). The records commit that carries this
file changes `_bmad-output/` and, comment-only, `fr-100-non-add.yaml`, `scripts/schema-diff/README.md` and `scripts/schema-diff/ci-wiring.test.ts`
(review-round fixes; `lib.ts`, `lib.test.ts` and `check.ts` are byte-identical to `73f902c8`, `patterns:` / `allow:` unchanged) — no scan root.
**Evidence:** `fr-100-schema-diff-verification-evidence/` — every table below is derived there, with the script that made it.

> **How to read this document.** Three sources say whether the gate held, and they are **not** the same kind of proof:
> - **GitHub CI history** — runs recorded by the provider (**provider-attested**).
> - **Ratified local-gate attestation** — ADR-0017's `ci:local` + pre-push gate, recorded by the developer in the
>   sprint-status ledger (**developer-attested**; ADR-0017 itself calls this *"a weaker trust signal"*).
> - **Replay** — today's scanners run in 2026-12 over old trees (**attested by nobody at the time**).
>
> "Ran on every PR" is a claim about the first two. "No commit ever carried a forbidden artifact" is a claim about the
> third. Neither stands in for the other, and nothing here back-fills a run that did not happen.

---

## 0. The answer, in plain words

1. **Today, v1 has no payout-destination surface by name.** The gate is green, and four independent checks agree: a freshly
   migrated database, the running server's route table, the OpenAPI document, and a repo-wide text search (§1).
   ⚠ "By name" matters: v1 *does* record where a death claim is paid — the claim nominee's bank account
   (`claim_nominee_bank_accounts`). That is **not** the slot Hook 2 reserves, and §1 (f) says why.
2. **The gate did not run on GitHub for its first six weeks.** GitHub has **no CI run of any workflow** from 2026-06-11
   to 2026-07-28 (the provider suspension ADR-0017 records, since ended), and none on 2026-07-30 — when three PRs merged
   with no run (§3). For both windows the ratified substitute record is ADR-0017's ledger. It covers most stories and is
   **missing for 12 story merges**, which are listed and not filled in. (The window is cut at the end of 2026-07-28 UTC, the day GitHub's own
   record ends — see §3; the first version cut it at IST midnight and missed PR #147.)
3. **From 2026-07-29 the `schema-diff` job ran on 556 `ci.yml` runs and never failed.** The only non-successes are 7 runs
   each followed 8–68 seconds later by a newer run on the same ref (consistent with `cancel-in-progress`; the cancellation cause is not read from the API). Of the 242 PRs merged since then, 235 have a run at their exact head
   (`schema-diff` `success` on every one), 4 are docs-only (CI skipped by design), and 3 have none — #151, #153, #154 (§3).
4. **Replay finds no artifact in the seven trees it scanned, and the pickaxe finds no other commit that touched the pattern.** Seven
   trees were scanned directly with today's scanners (not the trees between `3ff6d812` and `2feff700` — about 139 migrations — which the
   pickaxe's completeness covers); a pickaxe over the three scanned folders finds exactly one commit that ever added or removed a
   `payout.?destination` line. It added six lines to the
   custom-field fence in migration `0095` — four SQL comments and the two lines of the fence's `CHECK` (the string literal
   `'payout\_destination%'`) — and today's scanner masks both.
5. **The gate stays.** A structure pin (D3) checks the job, the two root scripts and the `ci-local.sh` line — **when `schema:test`
   runs**, which CI does only inside the `schema-diff` job. Deleting or skipping that job, or making `schema:test` a successful no-op,
   also disables the pin; running the pin independently of the job is **unbuilt**. An allow entry now needs a rationale and an ADR
   reference (D2). Neither makes the gate *required* at landing — `land.sh` accepts a skipped or absent job, and `main` has no
   required status checks (§5).

---

## 1. Final-state proof (AC-1)

Each leg names what it can **not** see. A green leg proves only what it covers.

### (a) The gate and its tests — green at `784c6683`

`evidence/gate-at-tip.txt`: `pnpm schema:test` → **35 passed** (31 `lib.test.ts` + 4 `ci-wiring.test.ts`);
`pnpm schema:check` → registry v1, **0 allowlisted**, scanned `0020_snapshot.json` + **236** migration `.sql`, **443** files
under `apps/api/src`, **240** under `packages/contracts/src` → *"no FR-100 payout-destination artifacts found"*.

*Cannot see:* ⚠ **The drizzle snapshot the gate treats as authoritative stops at migration 0020** (26 tables); 119
migration files numbered 0021 and above create tables, and none has a snapshot. For every table made after 0020 the gate's
only coverage is its line-by-line SQL text scan (deferral CR-1.16c-D3, §6). No migration today splits `CREATE TABLE` from
its table name across lines — checked over all 236 files, 198 `CREATE TABLE` occurrences with SQL comments stripped, including a split after
`IF NOT EXISTS` or a schema qualifier and `CREATE⏎TABLE` (`scripts/create_table_check.py`; the first check, `grep '^\s*CREATE\s+TABLE\s*$'`, saw
only the bare-line form) — so that blind spot is reachable but not used. Names only, not concepts. Endpoints only as
string literals in `apps/api/src`; Zod only as declaration-form exports in `packages/contracts/src`.

### (b) Live schema — a fresh database, every migration applied

`evidence/live-schema.txt`. Container `twt-14-4-pg` (`postgres:16.16-alpine`, :5487), `pnpm db:migrate` from empty →
**236** migrations recorded. Across every schema except `pg_catalog` / `information_schema` (**199** tables, **2,291**
columns):

| Query | Rows |
|---|---|
| tables named `payout_destination%` (any schema, `ilike`) | **0** |
| columns named `payout_destination%` (any schema, `ilike`) | **0** |
| tables whose name contains `payout`, `destination`, `recipient` or `disburse` | **0** |
| columns whose name contains `payout`, `destination`, `recipient`, `disburse` or `beneficiar` | 17 — sixteen are `recipient_*` columns on **message** tables (SMS / WhatsApp / staff e-mail recipients of notices and reminders); the seventeenth, `memorial_submissions.handover_recipient`, is a `CHECK IN ('latest','at_death')` **selector** on a memorial table (migration `0182`) — not a message table. None is on a payment path. (This row first said "every one a message table"; corrected in review round 3.) |

*Cannot see:* Zod, routes, UI. **JSONB keys** — a tenant custom field is a key inside `members.custom_fields`, invisible
to `information_schema` (that is path 2, §2). Concepts under other names (F11, below).

### (c) Repo-wide search, every match classified

`git grep -l -i -e '_daan_outcome' -e 'payout.\?destination'` over `*.ts *.tsx *.sql *.json *.yaml *.yml`, excluding
`node_modules`, `_bmad-output`, `docs`, `.claude` → **22 files**. **No match is an artifact.**

| Class | Files |
|---|---|
| **The gate itself** | `scripts/schema-diff/{check,lib,lib.test}.ts`, `fr-100-non-add.yaml`, `.github/workflows/ci.yml` (comments) |
| **The custom-field fence and its tests (path 2, §2)** | `packages/domain/migrations/0095_per-pariwar-custom-fields.sql` (comments; the CHECK body is `'payout\_destination%'`), `packages/domain/src/custom-fields/{errors,types,frozen-governance}.ts`, `scripts/custom-field-governance/{check,lib,lib.test}.ts`, `packages/contracts/tests/custom-fields.test.ts`, `packages/domain/tests/custom-fields/frozen-governance.test.ts`, `packages/domain/tests/integration/custom-fields/frozen-governance.spec.ts`, `apps/admin/tests/custom-fields-page.test.tsx`, `apps/api/tests/integration/custom-fields/custom-fields.spec.ts` |
| **Comments** | `packages/domain/src/schema/claims.ts` ("no payout_destination_id"), `packages/domain/src/schema/index.ts`, `packages/domain/src/index.ts` |
| **Prose about the v1 death-claim account (F11)** | `apps/admin/tests/nominee-name-check-panel.test.tsx:427` (comment), `apps/api/tests/integration/claims/nominee-bank-helpline.spec.ts:624` (comment), `:673` (test name — "write payout destinations onto … claim") |

`_daan_outcome`: **no match anywhere**. `_daan` alone: 11 lines in 9 files
(`packages/domain/src/pool/{fixed-amount,member-drive-list,naming,public-read,sahyog-vivran-read,spawn}.ts`,
`schema/{index,pools}.ts`, `scripts/pool-support-category-invariant/lib.ts`) — every one a comment or one error-message
string about the reserved v2 category; no field. *(The story listed 2 of these files; the claim — comments only — holds.)*

*Cannot see:* other spellings of the concept (`destination_type`, `recipient_kind`); it is a one-off search, not a gate.

### (d) OpenAPI — `openapi/v1.yaml`

`grep -c -i -E 'payout.?destination' openapi/v1.yaml` → **0** (so zero `/payout-destinations*` paths and zero
`*PayoutDestination*` schemas). *Cannot see:* routes registered with `schema.hide` (leg (e) does).

### (e) The running server's route table

`evidence/route-table.txt`. The walk from `apps/api/tests/integration/partner-boundary.spec.ts` (`createTestApp()` +
`getCollectedRoutes`) → **742** routes (each GET also listed as HEAD), **0** matching `/payout.?destination/i`. **Reproduce** (repo
root, ⛔ no `DATABASE_URL`; the harness is retained, outside every gate):
`env -u DATABASE_URL FR100_ROUTE_OUTPUT=<scratch file> pnpm exec vitest run --config _bmad-output/research/fr-100-schema-diff-verification-evidence/scripts/route-table.config.ts`
(`scripts/route-table.{config,spec}.ts`; re-run 2026-12-12 in review — the 742 lines are byte-identical to `route-table.txt`). *Cannot see:* apps other than `apps/api` (the public
site, the edge); concepts under other names.

### (f) The v1 disbursement path — named, and why it is not the Hook 2 slot

`claim_nominee_bank_accounts` (migration `0056`; live columns in `evidence/live-schema.txt`):

`claim_case_id` · `pariwar_id` · `account_rank` · `account_holder_name_ciphertext` · `account_number_ciphertext` ·
`ifsc_ciphertext` · `bank_name` · `branch` · `ifsc_validated` · `recorded_by_actor` · `created_at` · `updated_at` ·
`vpa_ciphertext` · `name_difference_note_ciphertext` — primary key `(claim_case_id, account_rank)`,
`CHECK (account_rank = ANY (ARRAY[1, 2]))`, `claim_case_id → claims ON DELETE CASCADE`.

**No column names a kind of recipient** — no destination type, no recipient kind, no member-chosen payee. **What the schema shows:** one row
per `(claim, rank 1|2)`; bank-account columns (holder name, number, IFSC — Tier-1 ciphertext — plus bank, branch, `ifsc_validated`); an optional
`vpa_ciphertext` (a UPI address — so the table can hold a second kind of payment *instrument*, not a second kind of *recipient*); a
`name_difference_note_ciphertext` (the holder's name may differ from the nominee's, with a recorded reason); and **no foreign key to
`member_nominees`** — migration `0056` says the table is a *claim-scoped dual-account disbursement channel* (a per-payee-per-day UPI-limit
workaround plus failover), "NOT one-row-per-nominee". **What only the application layer asserts:** that the rows are the claim's nominee's
account(s) (Story 6.8's writer; Story 9.9 lets a contributor choose *which of the two accounts* to pay — not *who* is paid). No query or
constraint here proves that; the Hook 2 distinction rests on the *absence of a recipient-kind column* — and the closing warning below applies.

**Why it is not the Hook 2 slot, in one sentence:** Hook 2 reserves *"a future capability identifying where trust-paid
assistance may be disbursed (`member`, `nominee`, `hospital`, future types)"* — a choice of **kind** of recipient — and this
table has one fixed kind (the claim's nominee) with no type column, so it records a payment account, not a destination slot.

⚠ The gates check names only. Adding a column such as `destination_type` or `recipient_kind` to this table would be exactly
the prohibited "column added to a v1 table", and **nothing would catch it** — not the gate, not leg (b), not leg (c).

### Hook 2's seven surfaces, and which leg sees each

| Hook 2 forbids (architecture §1.13) | Gate scanner | (b) live DB | (c) grep | (d) OpenAPI | (e) routes |
|---|---|---|---|---|---|
| a `payout_destinations` table | `scanTables` (snapshot ≤0020 + SQL text) | ✓ | ✓ | — | — |
| a `payout_destination_id` column on any v1 entity | `scanColumns` (snapshot ≤0020 + SQL text) | ✓ | ✓ | — | — |
| an API endpoint | `scanEndpoints` (string literals, `apps/api/src`) | — | ✓ | ✓ | ✓ |
| a Zod schema | `scanZodSchemas` (declaration exports, `packages/contracts/src`) | — | ✓ | — | — |
| a **validator** | only if it is a Zod declaration export in `packages/contracts/src` | — | ✓ | — | — |
| an **OpenAPI route** | — (the gate does not read `openapi/v1.yaml`) | — | ✓ | ✓ | — |
| an **admin / member UI surface** | — | — | ✓ | — | — |

**Validators outside `packages/contracts/src`, the OpenAPI document and every UI surface are seen only by one-off checks
— (c), plus (d) for OpenAPI. No gate sees them.** Recorded, not fixed (§7, N5).

---

## 2. Both enforcement paths (AC-3)

"No payout destination in v1" has **two** paths, and this gate is only one of them:

1. **Database schema, routes and contracts** — this gate (`schema-diff`), as above.
2. **Tenant custom fields** — a Pariwar admin can define custom fields, stored as JSONB keys this gate never sees.
   `epics.md` Story 10.12 says a `payout_destinations` field *"is rejected by Story 1.16c CI gate"*. That is wrong (F8):
   the real fence is
   - migration `0095`'s CHECK constraint **`pariwar_custom_field_definitions_frozen_key_ck`** — live in the fresh database:
     `CHECK (((translate(lower(field_key), '-. '::text, '___'::text) !~~ 'payout\_destination%'::text) AND (translate(lower((definition ->> 'field_key'::text)), '-. '::text, '___'::text) !~~ 'payout\_destination%'::text)))`;
   - `packages/domain/src/custom-fields/frozen-governance.ts` (reads `fr-100-non-add.yaml` `patterns.forbidden_column` at
     run time);
   - CI job **`custom-field-governance`** (*"a tenant custom field cannot reach around a frozen control"*): no `if:`, no
     `continue-on-error`, steps `pnpm custom-field:test` → `pnpm custom-field:check`. First seen on GitHub 2026-08-07.
     Passing run: `main` push run **`48826316331`** at `eeecc568` (2026-12-11, 42/42 jobs), job `150128707077` `success`.
     `pnpm custom-field:check` at `784c6683`: green (`evidence/gate-at-tip.txt`).

---

## 3. Did the gate run continuously? (AC-2) — three legs, kept apart

### Leg 1 — GitHub CI history (provider-attested)

`evidence/leg1-ci-runs.csv` (every `ci.yml` run: 573) · `scripts/fetch_leg1.py`, `scripts/analyze_leg1.py` (`fetch_leg1.py` wrote the `gh api` caches — **not committed** — and `analyze_leg1.py` analysed them into `leg1_rows.json`; the step that wrote the CSV
from those rows is not retained, and its column names differ from `analyze_leg1.py`'s) · **`scripts/analyze_csv.py`** (recomputes every figure in this section from the retained CSV alone:
`python3 -I scripts/analyze_csv.py leg1-ci-runs.csv`). Read 2026-12-12 with `gh api …/actions/workflows/ci.yml/runs` +
`…/runs/{id}/jobs?filter=all` (every attempt). Logs are kept 90
days, but run and job *conclusions* are kept for every run that exists.

| Month | `ci.yml` runs | `schema-diff (FR-100 non-add guard)` on the run's latest attempt |
|---|---|---|
| 2026-06 | 17 | no such job — all 17 ran 06-08 … 06-10, before the gate was added (2026-06-16) |
| 2026-07 | 12 | success 12 (all from 07-29) |
| 2026-08 | 139 | success 137 · cancelled 2 |
| 2026-09 | 69 | success 69 |
| 2026-10 | 156 | success 153 · cancelled 3 |
| 2026-11 | 107 | success 106 · cancelled 1 |
| 2026-12 (to 12-11) | 73 | success 72 · cancelled 1 |
| **total** | **573** | **556 with the job: success 549 · cancelled 7 · failure 0** |

- **`failure` on no attempt of any run** — including the 34 runs that were retried.
- **The 7 cancellations** (2026-08-16, 08-18, 10-12, 10-24, 10-29, 11-04, 12-02): each run is followed on the same ref by a newer run **8–68 seconds** later (66, 10, 8, 51, 39, 27, 68 s) — consistent with
  `ci.yml`'s `concurrency: { cancel-in-progress: true }`, which is the explanation; the cancellation cause is not read from the API, only inferred from the
  timing (a merged PR's head run can also be `cancelled` with `schema-diff` `success` — #277);
  that next run's `schema-diff` was `success` every time. (`scripts/analyze_csv.py` prints each gap.)
- 46 runs concluded `failure` overall — `schema-diff` was `success` (or absent, pre-gate) in every one of them.
- First run carrying the job: **2026-07-29 09:53Z**, run `30441497654` (PR `story/10-2-…`).
- By merge-gate period: **2026-07-29 → 11-23**, while the pre-push `ci:local` was the merge gate and GitHub ran alongside —
  435 runs, success 429, cancelled 6. **2026-11-24 → 12-11**, GitHub CI the merge gate (`land.sh`, ADR-0047) — 121 runs,
  success 120, cancelled 1.

**The two windows with no provider record.** (Dated in **UTC**, the clock GitHub's API uses; commit dates elsewhere in this document are IST.)

1. **2026-06-11 … 2026-07-28** — `gh api 'repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28'` →
   `total_count` **0** (re-run 2026-12-12). **275** commits on `origin/main` carry an IST commit date in that window (**278** counting by UTC, which adds #147's three commits `f130468c`, `0f696111`, `60aaacfc`); the
   story's own query (`--since=2026-06-10 --until=2026-07-29`) returns 281 today (280 when the story was written; the one-commit
   difference was not traced). The gate merged on 2026-06-16 (`eb02a532`, PR #26 — 0 status checks). **Cause, as recorded:**
   ADR-0017 Context — *"the GitHub Actions account was placed under review and all workflow runs were suspended by the
   provider"*. **Ended:** runs resume 2026-07-29 and continue in every month since. ⚠ **The last merge of this window is #147** (`60aaacfc`, Story 10-1):
   committed 2026-07-29 00:43 IST = 2026-07-28 19:13Z, with no GitHub run at its head (the first retained run is 07-29 09:53Z, a different
   branch). It is in the Leg 1b table below — ATTESTED-GATES (26/28 jobs, `schema-diff` green in the reported run).
2. **2026-07-29 16:12Z … 2026-07-31 04:04Z — found by this story, not in its spec (§7, N1).** No `ci.yml` run of any kind.
   Three PRs with non-doc changes merged on 2026-07-30 and have **no run on their branch at all**: **#151** (Story 10.4),
   **#153** (10.5), **#154** (10.6). **Per-PR check** (`scripts/pr_continuity.py` → `leg1-pr-continuity.csv`, `gh pr list` + REST `pulls/<n>/files`
   against the run CSV, 2026-12-12): of the **242** PRs merged since 2026-07-29, **235** have a `ci.yml` **`pull_request` run at their exact head SHA, created before the merge** (none of the 242 has only a post-merge `push` run — a fast-forward landing keeps the SHA, so this is checked, not assumed), with
   `schema-diff` `success` on its latest attempt for all 235; **4** (#316, #338, #373, #375) changed only documentation — `ci.yml`'s
   `on.*.paths` skips CI for those by design; **3** have no run — #151, #153, #154. (The first version said "15 whose heads were later
   rewritten were checked by branch and head SHA instead" — nothing retained supported that, and the per-PR check does not need it.) This matches ADR-0047 Step 1 (*"An earlier reinstatement attempt (2026-07-30) was reverted because the
   repository's "enabled" flags were true while zero runs existed"*) and cl.6 (*"the 2026-06 and 2026-07-30 pattern"*).
   The next run, `52e6f7d6` on 2026-07-31, scanned a tree that contains all three — `schema-diff` `success`.

For both windows the evidence is **Leg 1b** (ratified, developer-attested) plus **Leg 2** (replay). There is **no provider
record** for them, and none is constructed here.

### Leg 1b — ratified local-gate attestation (developer-attested, ADR-0017)

`evidence/leg1b-ledger-attestation.md` (every merge, its verdict, the ledger entry id and its words) · `scripts/leg1b.py`,
`scripts/entries.py`, `scripts/final.py`.

ADR-0017 (trustee-ratified 2026-06-21 as interim policy; superseded 2026-11-24 by ADR-0047) made `pnpm ci:local` — which runs
`pnpm schema:test && pnpm schema:check` — plus `.githooks/pre-push` the sanctioned merge gate, and §4: *"Each story's
sprint-status.yaml ledger entry must include a note confirming `ci:local` green … This is the per-story audit trail substitute
for a GitHub Actions run URL."* Its own stated limits:
*"The gate-ran status is now developer-attested (sprint-status ledger) rather than provider-attested (GitHub Actions audit
log). This is a weaker trust signal"*; *"No immutable third-party log that "the gates ran."*"*; and a push with
`--no-verify` skips the hook (*"creates an un-attested merge"*).

**From the gate's merge (2026-06-16) to the end of 2026-07-28 UTC — 134 merges on `main`'s first-parent line, 106 of them story merges (104 distinct stories — Story 2.6 merged in three PRs)** (a retrospective commit is never counted as a story). Counts are **story merges**:

| Verdict | Story merges | Meaning |
|---|---|---|
| ATTESTED-ALL | 44 | an entry about the story reports a `ci:local` run, or a whole-gate re-run, with every job green (a flake on an earlier run, then a full green re-run, counts) |
| ATTESTED-GATES | 46 | anything less: the static / invariant gates (`schema-diff` among them) reported green, but a job was red or skipped, or was cleared only by a narrower invocation (one job re-run, "in isolation"), or the wording does not say — an unclassifiable entry is GATES, never ALL |
| BACK | 3 | 1.16c, 1.16d, 1.17 — merged before `ci:local` existed; ADR-0017 §3 back-attests them (see N2) |
| AMBIGUOUS | 1 | 6.10 — *"Merge gate pnpm ci:local --concurrency=4 :5433 + the new script gate green."* may name the gate rather than report a run; **not** counted |
| **UN-ATTESTED** | **12** | AI-2-2, AI-2-3, 3.6b, AI-4-3, 5.9, AI-5-1, 6.12, AI-6-1, AI-6-3, AI-6-4 (with AI-6-5, one PR), AI-7-1, 8.13 — no entry about the story reports a `ci:local` result |

(By distinct story: 42 · 46 · 12 · 3 · 1 = 104.) The first version of this table said 55 · 33 · 13 · 3 · 1 over 105: eleven rows moved
ALL → GATES when the classifier began reading whole entries (and every flipped row was re-read by hand — seven were restored to ALL),
the ledger parser had never read entry `2026-07-28c` (so 9.10 was wrongly UN-ATTESTED — it is ATTESTED-GATES), and the window cut at IST
midnight had left out #147 (Story 10-1). The per-row detail and the full list of what moved are in the evidence file.
**13 of the 44 ATTESTED-ALL are hand promotions** (the classifier alone gives 31 ALL / 59 GATES): 2.7, 3.1, 3.3a, 3.8, 4.5, 6.4, 6.6, 7.5, 8.2, 8.9, 8.10,
8.11, 9.6 — each read in full; the rule and the two closest calls (8.2, 8.10) are in the evidence file. A ledger "entry id" is not unique
(271 shared); the excerpt is the locator.

Of the un-attested merges, **four changed a file the gate scans**: 3.6b, 5.9, 6.12, 8.13 — and so did the AMBIGUOUS 6.10 (9 files) and one non-story
merge, `1fbc3d2a` AI-5-3 (a `chore/` branch classed n/a). For those six, the FR-100 evidence is **Leg 2 alone**. (3.6b's dev-story entry does say *"gates green
(member-state-invariant/benefit-mechanism/friction-budget/schema-diff/…)"* — but not that it ran through `ci:local`, so it
stays un-attested.) The three PRs of window 2 are all **ATTESTED-GATES** (addendum in the evidence file). Nothing here is
inferred: an un-attested merge is not called "probably green". **What the table does not show:** most attesting entries are dev-time
entries written before code review (the merged tip is not shown to have passed); the best entry per story wins regardless of date; n/a
merges (28) are attested by nothing — see the evidence file's header.

### Leg 2 — replay (today's scanner, attested by nobody at the time)

`evidence/leg2-replay.txt` (every command as run, from the repo root) · `scripts/replay.ts` (run from the repo root).

**Candidate commits.** `git log -m -i -G'payout.?destination' origin/main -- packages/domain/migrations apps/api/src
packages/contracts/src` → **one commit**: `3ff6d812` (2026-08-07, Story 10.12, PR #173; single parent). The same set comes
back with `-E` and without `-m`. Its six matching lines are in migration `0095`: **four SQL comments** explaining the custom-field
fence and **two lines of the fence's `CHECK`** (`… NOT LIKE 'payout\_destination%'` — a string literal, the fence itself).

**Why one commit is enough.** The gate is a whole-state scan, so a violation in any tree needs a commit that *added* a
matching line. The case-insensitive pattern covers every needle the scanners use (`payout_destinations`,
`payout_destination*`, `/payout-destinations*`, `*PayoutDestination*`), and `-m` includes merge diffs (`main` has 126
merges; `git log -G` skips them otherwise). So every tree on `main`'s history contains, at most, `0095`'s six lines (comments and a string literal).

**Run.** Today's pure scanners (`scripts/schema-diff/lib.ts`, which since Story 10.12 masks SQL comments and plain string
literals) and today's registry, over each tree read with `git show` (no checkout):

| Commit | What it is | Snapshot · `.sql` · api · contracts | Findings |
|---|---|---|---|
| `eb02a532` | the gate's own merge, 2026-06-16 | 0013 · 14 · 50 · 33 | 0 |
| `d3f0485e` | last merge dated 2026-07-28 (IST) | 0020 · 84 · 219 · 124 | 0 |
| `60aaacfc` | **last merge of window 1** — PR #147, 07-29 00:43 IST = 07-28 19:13Z | 0020 · 85 · 222 · 130 | 0 |
| `fe21dd6f` | parent of the one candidate | 0020 · 95 · 251 · 154 | 0 |
| `3ff6d812` | **the one candidate** | 0020 · 97 · 254 · 157 | 0 |
| `2feff700` | `origin/main`, 2026-12-11 | 0020 · 236 · 443 · 240 | 0 |
| `784c6683` | this story's code | 0020 · 236 · 443 · 240 | 0 |

**Controls** (the same harness with one pattern swapped for one that must hit — `REPLAY_CONTROL=1` and `=sql`, both in
`leg2-replay.txt` with the exact command): the **snapshot** path (`forbidden_column := member_id`) → `2feff700` **310** findings,
`eb02a532` 0 (no `member_id` column existed in the 0013 snapshot); the **raw `.sql`** path — the load-bearing one for the
migrations after the snapshot stopped at 0020 (F2; N6 — 119 of them create a table) — (`forbidden_table := claim_nominee_bank_accounts`, created by migration `0056`) →
`2feff700` **1** finding at `0056_claim-nominee-bank.sql:39`, `eb02a532` 0. The harness reads each commit's own tree and both scanner
paths fire. **Not tested:** the endpoint and Zod scanners (no control swaps their pattern), and the registry file itself is today's for
every tree — `fr-100-non-add.yaml` is outside the three scanned roots.

⚠ **This is not the scanner that ran then.** The scanner that ran at `3ff6d812` was changed *in that same commit* to mask
comments — the fence's own explanation had tripped the old one (Story 10.12, `lib.ts` `scannableDdl`). Replay says what
today's rules find in old trees; it says nothing about what CI reported at the time.

### Merge-gate history, and what "every PR" can mean

| Period | Merge gate | Enforced at |
|---|---|---|
| 2026-06-08 … 06-10 | GitHub CI ran (17 runs; the gate did not exist yet) | — |
| 2026-06-11 … 06-17 | none running — provider suspension | — |
| 2026-06-17 → 2026-11-24 | `pnpm ci:local` via `.githooks/pre-push` (script `480128e3` 2026-06-17; ADR-0017 drafted 06-20, ratified 06-21) | the developer's push; bypassable with `--no-verify`; attested in the ledger |
| 2026-07-29 → 2026-11-23 | (same) — GitHub runs again **alongside**, not required at merge | — |
| 2026-11-24 → | GitHub `ci.yml` at the exact tip, checked by `scripts/land.sh` (ADR-0047 cl.1); `ci:local` advisory | `land.sh` — discipline, not provider enforcement |

`main` has **no required status checks** (`branches/main/protection`: linear history, no force-push, admins enforced).
⚠ `land.sh` passes a run whose jobs are all *"success or skipped"*, and it counts only the jobs present — so a deleted or
skipped `schema-diff` job would pass it (F4).

**"Every PR that changes a non-doc file", not "every PR".** `ci.yml` runs only when a change touches a non-doc path (its
`paths` list excludes `*.md`, `**/*.md`, `_bmad-output/**`, `docs/**`; BigDev 2026-10-12). Every file the gate scans, and
`fr-100-non-add.yaml`, is non-doc, so a change that could add an artifact always triggers CI. That filter is **not pinned**
by any test (§7, N5).

---

## 4. The non-additive guard invariant (AC-4)

**Home:** this document (D5 = A); a one-line annotation on architecture §1.13 Hook 2 points here. Not an ADR.

**The commitment, verbatim from `epics.md` Story 14.4:**

> **FR-100 verification gates exist to ensure future benefit mechanisms can be introduced without retroactively mutating v1
> canonical event schemas, replay semantics, or lifecycle invariants**
>
> explicitly: v2 `_daan` activation OR Durghatana Sahayata activation must be a **greenfield addition** — new entities + new
> endpoints + new clauses — never: (a) adding `payout_destinations` columns to v1 member/claim/pool tables; (b) adding
> `_daan_outcome` fields to v1 contribution events; (c) silently extending v1 schemas with "compatible" new columns that
> change replay semantics
>
> the architectural commitment is documented: v1 schemas are **frozen with respect to future-benefit additions**; v1 replay
> semantics remain identical post-v2 (Story 9.4 monotonic-confirmation, Story 7.4 deterministic assignment, Story 4.6
> rule-order determinism all replay-stable across v2 evolution)

### What holds each v1 claim — found in the repo, or said to be missing

| Claim | Enforcer found | What it does and does not hold |
|---|---|---|
| **Story 9.4 — monotonic confirmation** | `packages/domain/tests/integration/reconciliation/matcher.spec.ts` (AC5a: re-run over a confirmed member is a no-op; AC5c: the append-only `events_log` rejects an un-confirm `UPDATE`; a patch test: a confirmation is *"never reverted"*), `apps/jobs/tests/reconciliation-match.test.ts` (AC5a). CI jobs `integration-tests`, `test`. | Holds today's v1 behaviour; any change that breaks it fails. **No test compares behaviour before and after a v2 change** — "across v2 evolution" holds only while these tests stay. |
| **Story 7.4 — deterministic assignment** | `packages/domain/tests/pool/assign.test.ts` — fast-check property tests plus **frozen vectors** pinned to `POOL_ASSIGNMENT_HASH_VERSION 'v1'` (*"a CONTRACT, not a snapshot to regenerate"*). CI job `test`. | A **cross-version pin**: changing any v1 assignment output fails unless the hash version is deliberately bumped. The strongest of the four. |
| **Story 4.6 — rule-order determinism** | `packages/validity-service/tests/determinism.test.ts` — the same composition 100× across real OS threads, exactly one distinct `validity_payload_hash`. CI job `determinism-replay`. | Determinism **within one build** only. It pins no output value: **no test enforces that 4.6's output stays the same across versions.** |
| **"v1 replay semantics remain identical post-v2"** | The `events_log` immutability trigger (Story 1.3) keeps recorded events from being changed — exercised by `matcher.spec.ts` AC5c. | **No test enforces this** as a whole. Nothing replays v1's event history and compares the result after a schema change. |

### The three prohibitions

| Prohibition | Marking | Why |
|---|---|---|
| (a) `payout_destinations` columns on v1 member / claim / pool tables | **guarded for the name only** | `scanColumns` (`payout_destination*`) and `scanTables` (`payout_destinations`) in CI; leg (b) by name. The same thing under another name (`destination_type` on `claim_nominee_bank_accounts`) is caught by nothing (§1 (f)). |
| (b) `_daan_outcome` fields on v1 contribution events | **convention only** | D4 = A: no scanner. v1 has no such field (§1 (c)). `scripts/pool-support-category-invariant` guards how `support_category` is read, not event payload fields. **Trigger:** the story that activates `_daan` adds its own check. |
| (c) "compatible" new columns that change replay semantics | **convention only** | No gate can tell a harmless column from one that changes replay. Partial nets: 7.4's frozen vectors (any assignment change) and 9.4's tests. Nothing covers the general case. |

---

## 5. The gate stays, and widening it is governed (AC-5)

**Wiring (F6) and a structure pin (D3 = A) — checked when it executes.** `ci.yml` job `schema-diff` — `needs: install`,
`timeout-minutes: 10`, steps `pnpm schema:test` then `pnpm schema:check`, no `if:` and no `continue-on-error` on the job or on any of its steps. Root `package.json`:
`schema:check` = `tsx scripts/schema-diff/check.ts`, `schema:test` = `vitest run scripts/schema-diff`. `scripts/ci-local.sh`:
`run "schema-diff" "pnpm schema:test && pnpm schema:check"`. **`scripts/schema-diff/ci-wiring.test.ts`** pins all three. It
parses `ci.yml` as YAML and reads only the job's own steps, because the job's header comment quotes `pnpm schema:check`.
**11 mutants, each killed by its leg** (step removed with the comment left in place; steps swapped; `if:` / `continue-on-error`
at job and step level; job renamed; each `package.json` script neutered; the `ci-local.sh` line commented out — its text still
in the file — or cut short) — `scripts/d3.json`, `scripts/run_mutants.py`.
*Not pinned:* that `land.sh` requires the job (it does not), and the trigger path filter (§7, N4, N5).
**What the pin does and does not do (review round 1 CR-14.4-2, round 2 R2-4).** It reads the *files'* structure, and it runs under
`pnpm schema:test` — which CI invokes only inside the `schema-diff` job itself, outside Turbo's package tests. So it catches a
step edited, reordered or given an `if:` **while the job still runs `schema:test`**; it ⛔ does not catch the job being deleted or
skipped, or `schema:test` being replaced by a successful no-op — those also disable the pin. The mutants above were each run by
invoking the test file directly; that proves the assertions bite, ⛔ that normal CI would execute them after such a change.
**Independent execution of the pin is unbuilt** (trigger: ADR-0047 alternative D — required status checks — or a Turbo/`pre-push` leg
that runs it outside the job).

**The allow-entry rule (D2 = A).** `parseFr100Config` now throws, naming the entry, when an `allow` entry's `rationale` or
`adr` is missing or blank (as `capability-bar.ts` does). **Enforced as to presence only** — the gate checks that an ADR is
*named*, not that it exists or is trustee-attested. 4 new legs; **6 mutants, each killed** (`scripts/d2.json`). `allow: []` on
the real registry, so nothing about today's gate changed.

**"Capability-bar update per Story 14.7" is not yet possible.** Story 14.7 is `backlog`, not built. Until it lands, widening
the allowlist means: a PR adding an `allow` entry with a rationale and an ADR reference (now required), and — by convention,
not by any check — that ADR being trustee-ratified.

**Corrected where un-ratified (F12).** `scripts/schema-diff/README.md` "Relationship to Story 14.4" and the
`fr-100-non-add.yaml` header comment no longer say the gate ran on every PR across Epics 1-13; both point here.
`fr-100-non-add.yaml`'s `patterns:` and `allow:` are byte-identical (its two other readers — `frozen-governance.ts` and
`custom-field-governance` — stay green). The `deferred-work.md` hand-off line is closed under AC-7.

**Left as written, with the finding beside it.**
- **ADR-0014 §6 (ratified)** — byte-unchanged. It says: *"1.16c **installs** the gate; it runs continuously on every PR across
  Epics 1-13."* **Finding:** GitHub has no run for 2026-06-11 … 07-28 or 07-30; for those windows the record is ADR-0017's
  ledger, missing for 12 story merges (§3). The rest of §6 — 14.4 records the closure, the gate persists, widening needs a
  trustee-attested ADR + capability bar per 14.7 — is what this document does.
- **`ci.yml`'s `schema-diff` job comment** — *"Runs continuously across Epics 1-13"* — not edited (AC-8 keeps this story out
  of `ci.yml`). Same finding.
- **`packages/domain/src/feature-flags/capability-bar.ts:136`** — *"rationale + adr are REQUIRED here, unlike
  fr-100-non-add.yaml where they are optional"* — stale since D2, not edited (AC-8). Recorded in `deferred-work.md`.

---

## 6. The eight Story 1.16c deferrals (AC-6)

Dispositions, each re-checked at the tip, are written in `deferred-work.md` (the 1.16c section). In short: D3 (single-line
`CREATE TABLE`) **still true, reachable at v1** — it is the *only* table coverage after migration 0020 (F2); the live-schema
leg (§1 (b)) is the compensating evidence today. D2 (re-exports) and D8 (`*.test.ts` under scan roots) and D7 (CI cache)
**still true, reachable at v1**. D1, D4, D5 **still true, v2-only**. D6 (`tsx` unpinned) **no longer applies** —
root `package.json` pins `"tsx": "4.19.0"`. No scanner was changed, and no false negative was found: every leg that can see
the database or the route table agrees with the gate.

---

## 7. Findings this verification raised (observed and recorded — none fixed here)

- **N1 — A second, one-day gap in GitHub CI (2026-07-30).** PRs #151, #153, #154 (Stories 10.4, 10.5, 10.6) merged with no
  CI run; the story's own spec (F3) said there was no second stoppage. Ledger attestation exists for all three; the next run
  covered their trees. Recorded in §3.
- **N2 — ADR-0017 points to a ledger entry that does not hold what it cites.** §3: *"The sprint-status.yaml
  `# last_updated: 2026-06-17a` ledger entry is the attestation record."* Context: *"The sprint-status.yaml ledger entry for
  2026-06-17b records this explicitly."* `2026-06-17a` is Story 1.17's second code review (no `ci:local` mention);
  `2026-06-17b` is a Story 1.7 bookkeeping fix. The 2026-06-17 reconciliation **is** recorded — in commit `480128e3`'s
  message (*"All 14 ci.yml jobs were reproduced locally against current main and came back green — including the five
  governance gates those stories built (friction-budget, pii-scrape, schema-diff, benefit-mechanism, microcopy)"*) and in the
  `2026-06-20` Epic 1 retrospective entry (*"1.11-1.17 merged WITHOUT cloud CI, reconciled green locally 2026-06-17 via
  ci:local"*). ADR-0017 is ratified and superseded; its body stays byte-unchanged. Whether to annotate it is BigDev's call.
- **N3 — 12 story merges have no `ci:local` attestation** although ADR-0017 §4 required one (4 of them changed a scan root).
  Recorded per merge; not back-filled.
- **N4 — `land.sh` accepts a skipped or absent `schema-diff` job, and `main` has no required status checks** (F4;
  ADR-0047 alternative D, deferred). The D3 pin checks the job's *file structure when `schema:test` runs* (only inside that job); it does not stop the job being
  deleted or skipped, and it does not make landing require it.
- **N5 — Three things only one-off checks see.** (i) `ci.yml`'s trigger path filter (a future `!packages/**` exclusion would
  stop CI for scan-root changes without any test failing); (ii) validators outside `packages/contracts/src`, the OpenAPI
  document and UI surfaces (Hook 2 lists them; the gate scans none); (iii) the concept under another name (§1 (f)).
  **Trigger:** the Durghatana Sahayata / `_daan` activation story, or any change to `ci.yml`'s `on:` block.
- **N6 — The drizzle snapshot stopped at migration 0020** (F2) — the gate's *"authoritative"* source is stale for 119
  table-creating migrations. Not a defect found in today's tree; a coverage fact for anyone relying on the snapshot.

---

## Appendix — evidence files

| File | What |
|---|---|
| `gate-at-tip.txt` | AC-1 (a): `schema:test`, `schema:check`, `custom-field:check` at `784c6683` |
| `live-schema.txt` | AC-1 (b), (f); AC-3 constraint — every query and its output |
| `route-table.txt` | AC-1 (e): the 742 routes (command in its header; harness `scripts/route-table.{config,spec}.ts`) |
| `leg1-ci-runs.csv` | Leg 1: every `ci.yml` run, its `schema-diff` conclusion on every attempt, job URL |
| `leg1-pr-continuity.csv` | Leg 1: every PR merged since 2026-07-29 (242) — head SHA, run at that head, or docs-only (`scripts/pr_continuity.py`) |
| `leg1b-ledger-attestation.md` | Leg 1b: every merge in the window, verdict, ledger entry id and words |
| `leg2-replay.txt` | Leg 2: the pickaxe, the candidate's lines, the replay, the control |
| `scripts/` | `fetch_leg1.py`, `analyze_leg1.py`, `analyze_csv.py`, `pr_continuity.py` (Leg 1) · `leg1b.py`, `entries.py`, `attestation.py` + `test_attestation.py` (the classifier and its tests), `final.py` (Leg 1b) · `replay.ts` (Leg 2) · `create_table_check.py` (§1 (a)) · `route-table.config.ts` + `route-table.spec.ts` (AC-1 (e)) · `run_mutants.py`, `d2.json`, `d3.json` (the D2 / D3 mutants). One-off — none is a gate. |
