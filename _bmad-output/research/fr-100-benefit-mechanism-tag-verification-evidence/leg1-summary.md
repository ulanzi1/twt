# Leg 1 — GitHub CI history of the `benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)` job (provider-attested)

Story 14.5. **Provider-attested** (GitHub Actions run/job records). Not the ledger (Leg 1b), not the replay (Leg 2).

**Regenerate** (repo root; `S=_bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts`, `C=<a cache dir OUTSIDE the repo>`):
```
python3 -I $S/fetch_leg1.py $C                                   # gh api: every ci.yml run + every attempt's jobs
python3 -I $S/analyze_leg1.py $C _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-ci-runs.csv
python3 -I $S/analyze_csv.py _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-ci-runs.csv            # every figure below, from the CSV alone
python3 -I $S/pr_continuity.py _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-ci-runs.csv _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-pr-continuity.csv $C
python3 -I $S/summarize_leg1.py _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-ci-runs.csv _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-pr-continuity.csv > _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1-summary.md
```
Fetch: `gh api` at 2026-12-14T12:55:58Z; this summary generated 2026-12-14T13:12:34Z. Re-running later returns MORE runs (new pushes) — the committed CSV is the snapshot.

**Script defects carried from Story 14.4 (14.4-R2-D1 / R3-D1) — what this copy does about each:** cache reuse — `runs.json` is re-fetched every invocation; a per-attempt jobs file is reused only once that attempt is complete. Non-atomic `json.dump` — every write is `tmp` + `os.replace`. Failure test matching only `failure` — every conclusion other than `success` is a non-success, and a newer `success` on the same key is asserted for each. `--limit 1000` truncation — merged PRs come from paginated REST `pulls?state=closed`. Whitespace-split file names — one JSON value per line, renames' `previous_filename` included. Also new here: jobs are read PER ATTEMPT (`attempts/{n}/jobs`); a job carried over by "re-run failed jobs" (same `started_at` as an earlier attempt) is counted as an attempt entry but NOT as an execution. Not fixed: the concurrency key is approximated as (event, head_branch) — the API carries no `github.ref`.

**CR1-P1 correction (2026-12-14):** timing columns and the per-PR section were regenerated from the original
2026-12-14T12:55:58Z provider cache and retained PR metadata, without refreshing the provider snapshot. Each attempt
now retains start/completion timestamps. `HEAD-RUN` means created before merge; successful completion is counted separately.
Offline PR regeneration uses `pr_continuity.py <runs.csv> <out.csv> <cache-dir> --snapshot-prs <previous-pr.csv>`.
Six timing regressions: `python3 -I -B _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/test_continuity.py`.

## Headline

- `ci.yml` runs: **586** (API `total_count` = rows; 2026-06-08T03:55:53Z → 2026-12-13T18:01:44Z).
- Runs carrying the job: **569**. The 17 without it are dated 2026-06-08T03:55:53Z … 2026-06-10T10:53:57Z (before the job existed — it was added 2026-06-16, `030fc430`, inside the no-run window).
- **First run carrying the job: 2026-07-29T09:53:56Z** — run `30441497654` (pull_request, `story/10-2-member-facing-helpdesk-ticket-filing`). The job's first six weeks (2026-06-16 … 07-28) have NO GitHub run (below).
- Latest attempt: **success 561 · cancelled 8** · failure 0 · skipped 0.
- Any attempt: 34 runs were re-run (34 carry the job); the API lists **606** job-attempt entries (success 598, cancelled 8), of which **36 are carry-overs** (same `started_at` as an earlier attempt — not re-executed) ⇒ **570 distinct executions** (success 562, cancelled 8). **`failure` on no attempt of any run.** Runs with a non-success on any attempt: 8 — exactly the latest-attempt cancellations below; no earlier-attempt non-success was replaced by a later success.
- Run conclusions overall: success 509, failure 46, cancelled 31. Runs that did not conclude `success` while this job concluded something other than `success`: 8 — all of them the cancelled runs below (in every `failure` run this job was `success`).

## By month (latest attempt)

| Month (UTC) | `ci.yml` runs | job: success | job: cancelled | no such job |
|---|---|---|---|---|
| 2026-06 | 17 | 0 | 0 | 17 |
| 2026-07 | 12 | 12 | 0 | 0 |
| 2026-08 | 139 | 137 | 2 | 0 |
| 2026-09 | 69 | 69 | 0 | 0 |
| 2026-10 | 156 | 152 | 4 | 0 |
| 2026-11 | 107 | 106 | 1 | 0 |
| 2026-12 | 86 | 85 | 1 | 0 |
| **total** | **586** | **561** | **8** | **17** |

(2026-07: all from 07-29. 2026-12: to 2026-12-13.)

## By merge-gate period (dates as in Story 14.4 §3 "Merge-gate history")

- 2026-07-29 → 11-23 — `ci:local` pre-push the merge gate; GitHub ran alongside: 435 runs with the job — success 428, cancelled 7.
- 2026-11-24 → — GitHub `ci.yml` at the tip, checked by `land.sh` (ADR-0047): 134 runs with the job — success 133, cancelled 1.
- before the docs-only paths filter (7ce9154a, 2026-10-12T09:40:16Z) — CI ran on every PR/push: 281 runs with the job — success 277, cancelled 4.
- from it — CI runs only when a change touches a non-doc path: 288 runs with the job — success 284, cancelled 4.

## The windows with no provider record

1. **2026-06-11 … 2026-07-28** — `gh api 'repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28'` → `total_count` **0** (any workflow; read 2026-12-14); the same on `workflows/ci.yml/runs` → **0**. Cause and end as recorded in Story 14.4 §3 (ADR-0017 provider suspension, ENDED) — cited, not re-derived. The job was added on 2026-06-16 inside this window, so its first GitHub run is 07-29.
2. **2026-07-29 → 07-31 (Story 14.4-N1, cited):** consecutive `ci.yml` runs 2026-07-29T16:12:58Z (`30469670869`) → 2026-07-31T04:04:24Z (`30603183707`) = 35.9 h; PRs merged inside it: #151 (NO-RUN-AT-HEAD), #153 (NO-RUN-AT-HEAD), #154 (NO-RUN-AT-HEAD).
3. **Every gap of more than 48 h between consecutive `ci.yml` runs since 07-29** (found by this leg; a gap is not a defect by itself — CI runs only on push / PR events — what matters is whether a PR merged inside it without a run):

| From (UTC) | To (UTC) | Hours | PRs merged inside the gap (class from leg1-pr-continuity.csv) |
|---|---|---|---|
| 2026-08-24T09:20:29Z `32710992631` | 2026-08-27T04:43:42Z `33040280446` | 67.4 | none |
| 2026-08-29T11:05:26Z `33249301415` | 2026-09-01T11:03:44Z `33500546617` | 72.0 | none |
| 2026-09-10T04:18:23Z `34436668071` | 2026-09-12T04:55:44Z `34674275250` | 48.6 | none |
| 2026-09-12T09:51:27Z `34686930218` | 2026-09-14T18:18:47Z `34880028992` | 56.5 | none |
| 2026-09-15T02:18:39Z `34920680414` | 2026-09-18T16:21:44Z `35368013498` | 86.1 | none |
| 2026-09-19T15:47:33Z `35452910843` | 2026-09-22T07:50:29Z `35701636315` | 64.0 | none |
| 2026-11-08T08:52:46Z `42464781229` | 2026-11-10T13:46:07Z `42827540083` | 52.9 | none |
| 2026-11-12T14:51:11Z `43241500516` | 2026-11-20T10:18:38Z `44718125565` | 187.5 | none |

For both windows this job's evidence is Leg 1b (ledger, developer-attested) and Leg 2 (replay). No provider record exists and none is constructed.

## Every non-success — disposition

Every latest-attempt non-success of this job is `cancelled` (8). For each: the PR (looked up live — `commits/<sha>/pulls`, and `pulls?head=<branch>` for a branch run), the job's steps, and the newer run on the same (event, branch) key. Each is *consistent with* `ci.yml`'s `concurrency: { group: ci-${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }` — the cancellation cause is NOT read from the API (it records only the conclusion); that is not asserted as the cause.

| Run | Created (UTC) | Event · branch · head | PR | Job steps (conclusion: count) | Next run on same key | Its job |
|---|---|---|---|---|---|---|
| `31959603496` #112 | 2026-08-16T16:46:28Z | push · `main` · `d6de1452` | #192 (commit's PR; merged 2026-08-16, its head 8504f341) | no steps listed by the API | `31959656610` +66 s | success |
| `32102336059` #123 | 2026-08-18T05:17:54Z | push · `main` · `be61a7b2` | #197 (commit's PR; merged 2026-08-18, its head 667a7a83) | no steps listed by the API | `32102345239` +10 s | success |
| `38056698700` #277 | 2026-10-10T13:41:36Z | push · `main` · `9990cffa` | #268 (commit's PR; merged 2026-10-10, its head df48e750) | success: 11; benefit steps: `Run pnpm benefit:test` success, `Run pnpm benefit:check` success | `38056769693` +66 s | success |
| `38197643108` #290 | 2026-10-12T02:54:34Z | push · `main` · `81ad5c81` | #273 (commit's PR; merged 2026-10-12, its head a9699488) | no steps listed by the API | `38197651573` +8 s | success |
| `40116100766` #355 | 2026-10-24T17:26:09Z | pull_request · `story/6-36e-nominee-member-link-at-declaration` · `92fb4365` | #302 (commit's PR; merged 2026-10-24, its head ec6de2b8) | success: 7, cancelled: 1, skipped: 3; benefit steps: `Run pnpm benefit:test` skipped, `Run pnpm benefit:check` skipped | `40116161783` +51 s | success |
| `40887433074` #376 | 2026-10-29T14:01:42Z | pull_request · `story/5-14-trust-announcement-channels` · `54f379c9` | #310 (commit's PR; merged 2026-10-29, its head 6acccae5) | no steps listed by the API | `40887540289` +39 s | success |
| `41797570279` #402 | 2026-11-04T08:11:15Z | pull_request · `story/13-1-field-worker-identity-lifecycle-state-machine` · `347f998e` | #323 (commit's PR; merged 2026-11-04, its head e27351d6) | no steps listed by the API | `41797624831` +27 s | success |
| `46905937847` #510 | 2026-12-02T14:43:31Z | pull_request · `fix/announcement-channels-pool-identifier` · `493fd6b9` | #368 (branch's PR; merged 2026-12-02, head 998e0cb4 ≠ this run) | success: 7, cancelled: 1, skipped: 3; benefit steps: `Run pnpm benefit:test` skipped, `Run pnpm benefit:check` skipped | `46906160407` +68 s | success |

Each is followed on the same key by a newer run **8–68 s** later whose job concluded `success` (asserted by `analyze_csv.py`).

## F9's red (`5f0ad6d4`, Story 10.20) against this history

- Commits whose `seed-records.test.ts` pin was stale (expects 22, the seed holds 23 — Leg 2 §7): `git rev-list 72302d14 ^eb462e5c^` → 8 commits. `ci.yml` runs whose head is one of them: **0**.
- `ci.yml` runs on branch `governance/10-20-moderation-record-model`: 1 — `31608570578` 2026-08-12T14:45:42Z pull_request head `5f0ad6d4` job success.
- ⇒ No GitHub run shows F9's red. Its record is the commit `5f0ad6d4` and `seed-records.test.ts`'s own comment ("the live CI-local pre-push run caught"). Nothing more is inferred (e.g. not "it was never pushed").

## Per-PR continuity (`leg1-pr-continuity.csv`, `scripts/pr_continuity.py`)

PRs merged since 2026-07-29T00:00Z: **246** — HEAD-RUN 239 · DOCS-ONLY-NO-RUN 4 · NO-RUN-AT-HEAD 3.
- HEAD-RUN means a `pull_request` workflow was **created** before merge at the exact PR head: 239. Eventual latest-attempt conclusions: {'success': 239}.
- **228** had a successful job attempt **completed before merge**. **11** had no retained successful attempt completed before merge; eventual success does not attest a green job at merge.

| PR | Merge (UTC) | Selected run | Its latest job completed (UTC) |
|---|---|---|---|
| #163 | 2026-08-04T05:55:10Z | `30882145158` | 2026-08-04T05:55:13Z |
| #196 | 2026-08-17T20:10:02Z | `32064298680` | 2026-08-17T20:10:46Z |
| #200 | 2026-08-18T06:41:32Z | `32108005473` | 2026-08-18T06:42:33Z |
| #210 | 2026-08-23T06:52:17Z | `32624047675` | 2026-08-23T06:53:11Z |
| #211 | 2026-08-23T07:27:59Z | `32625627353` | 2026-08-23T07:28:57Z |
| #254 | 2026-10-04T14:56:44Z | `37211107196` | 2026-10-04T14:57:13Z |
| #268 | 2026-10-10T13:41:33Z | `38056644980` | 2026-10-10T13:41:52Z |
| #269 | 2026-10-10T13:42:40Z | `38056760767` | 2026-10-10T13:43:44Z |
| #292 | 2026-10-20T16:36:51Z | `39458951561` | 2026-10-20T16:37:52Z |
| #293 | 2026-10-21T00:31:30Z | `39521832265` | 2026-10-21T00:33:01Z |
| #323 | 2026-11-04T09:02:35Z | `41804121680` | 2026-11-04T09:03:12Z |

- POST-MERGE-RUN-ONLY: 0.
- NO-RUN-AT-HEAD: 3 — #151 (2026-07-30, base main, docs-only no), #153 (2026-07-30, base main, docs-only no), #154 (2026-07-30, base main, docs-only no).
- DOCS-ONLY-NO-RUN: 4 — #316 (2026-10-31, base main, docs-only yes), #338 (2026-11-23, base main, docs-only yes), #373 (2026-12-04, base main, docs-only yes), #375 (2026-12-04, base main, docs-only yes).

## Drift from the story's F8 authoring numbers (fetched 2026-12-12 ~06:30Z)

| Figure | F8 (authoring) | Now | Explained by |
|---|---|---|---|
| `ci.yml` runs | 575 (to 2026-12-12T06:21Z) | 586 (to 2026-12-13T18:01:44Z) | 11 runs created after 2026-12-12T06:21Z |
| runs with the job | 558 | 569 | the same 11 new runs (all carry the job) |
| latest attempt success / cancelled / failure | 550 / 8 / 0 | 561 / 8 / 0 | new runs' job: {'success': 11} |
| first run carrying the job | 2026-07-29T09:53:56Z, `30441497654` | 2026-07-29T09:53:56Z, `30441497654` | — (unchanged) |
| re-run runs | 34 | 34 | — |
| job attempts (any attempt) | 595: 587 success + 8 cancelled | 606: 598 success + 8 cancelled | +11 new single-attempt runs. ⚠ F8's "job attempts" counts API entries: 36 of them are carry-overs, not executions — 570 distinct executions now |
| the 8 cancellations | `31959603496`, `32102336059`, `38056698700`, `38197643108`, `40116100766`, `40887433074`, `41797570279`, `46905937847` | `31959603496`, `32102336059`, `38056698700`, `38197643108`, `40116100766`, `40887433074`, `41797570279`, `46905937847` | — (identical set) |
| by month | Jul 12 · Aug 137+2c · Sep 69 · Oct 152+4c · Nov 106+1c · Dec 74+1c | 07 12 · 08 137+2c · 09 69 · 10 152+4c · 11 106+1c · 12 85+1c | December only |
| `created=2026-06-11..2026-07-28` total_count | 0 | 0 | — |
| cancellation gaps | 8–68 s | 8–68 s | — |

F8 labels seven cancellations with PR numbers (#192, #197, #268, #273, #302, #310, #323) and the eighth by its branch PR #368; the live lookup above returns the same PRs. The runs' own `run_number`s are different (#112, #123, #277, #290, #355, #376, #402, #510).
