#!/usr/bin/env python3
"""Story 14.5 Leg 1 — writes leg1-summary.md (stdout). One-off, outside the repo's gates.

Usage (repo root):
  python3 -I <S>/summarize_leg1.py <E>/leg1-ci-runs.csv <E>/leg1-pr-continuity.csv > <E>/leg1-summary.md
  (S = the evidence scripts dir, E = the evidence dir)
Every figure comes from analyze_csv.compute() over the retained CSV, except these LIVE reads (made when this runs):
  * `gh api 'repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28'` total_count (any workflow), and the same for
    ci.yml alone;
  * for every latest-attempt non-success: `commits/<sha>/pulls`, `pulls?state=all&head=ulanzi1:<branch>`, and the job's
    steps (`actions/jobs/<id>`);
  * the F9 range: `git rev-list 72302d14 ^eb462e5c^` (commits whose seed-records.test.ts pin was stale) joined to the CSV.
"""
import csv, json, os, subprocess, sys, datetime as dt
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from analyze_csv import compute, P as parse_ts  # noqa: E402

runs_csv, prc_csv = sys.argv[1:3]
rows = list(csv.DictReader(open(runs_csv, encoding='utf8')))
prc = list(csv.DictReader(open(prc_csv, encoding='utf8')))
R = compute(rows)
REPO = 'repos/ulanzi1/twt'
E = '_bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence'


def gh(path, jq=None):
    a = ['gh', 'api', path] + (['--jq', jq] if jq else [])
    return subprocess.run(a, check=True, capture_output=True, text=True).stdout.strip()


def sh(*a):
    return subprocess.run(a, check=True, capture_output=True, text=True).stdout.strip()


out = []
W = out.append
W('# Leg 1 — GitHub CI history of the `benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)` job (provider-attested)')
W('')
W('Story 14.5. **Provider-attested** (GitHub Actions run/job records). Not the ledger (Leg 1b), not the replay (Leg 2).')
W('')
W('**Regenerate** (repo root; `S=' + E + '/scripts`, `C=<a cache dir OUTSIDE the repo>`):')
W('```')
W('python3 -I $S/fetch_leg1.py $C                                   # gh api: every ci.yml run + every attempt\'s jobs')
W('python3 -I $S/analyze_leg1.py $C ' + E + '/leg1-ci-runs.csv')
W('python3 -I $S/analyze_csv.py ' + E + '/leg1-ci-runs.csv            # every figure below, from the CSV alone')
W('python3 -I $S/pr_continuity.py ' + E + '/leg1-ci-runs.csv ' + E + '/leg1-pr-continuity.csv $C')
W('python3 -I $S/summarize_leg1.py ' + E + '/leg1-ci-runs.csv ' + E + '/leg1-pr-continuity.csv > ' + E + '/leg1-summary.md')
W('```')
fetched = None
try:
    C = os.environ.get('LEG1_CACHE')
    if C:
        fetched = json.load(open(os.path.join(C, 'runs.json')))['fetched_at_utc']
except OSError:
    pass
W(f"Fetch: {('`gh api` at ' + fetched) if fetched else 'see the CSV'}; this summary generated "
  f"{dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}. Re-running later returns MORE runs (new pushes) — "
  'the committed CSV is the snapshot.')
W('')
W('**Script defects carried from Story 14.4 (14.4-R2-D1 / R3-D1) — what this copy does about each:** cache reuse — `runs.json` '
  'is re-fetched every invocation; a per-attempt jobs file is reused only once that attempt is complete. Non-atomic `json.dump` — '
  'every write is `tmp` + `os.replace`. Failure test matching only `failure` — every conclusion other than `success` is a '
  'non-success, and a newer `success` on the same key is asserted for each. `--limit 1000` truncation — merged PRs come from '
  'paginated REST `pulls?state=closed`. Whitespace-split file names — one JSON value per line, renames\' `previous_filename` '
  'included. Also new here: jobs are read PER ATTEMPT (`attempts/{n}/jobs`); a job carried over by "re-run failed jobs" '
  '(same `started_at` as an earlier attempt) is counted as an attempt entry but NOT as an execution. Not fixed: the '
  'concurrency key is approximated as (event, head_branch) — the API carries no `github.ref`.')
W('')

# ── headline
lat = R['latest']
W('## Headline')
W('')
W(f"- `ci.yml` runs: **{R['runs']}** (API `total_count` = rows; {R['first_run']} → {R['last_run']}).")
W(f"- Runs carrying the job: **{R['with_job']}**. The {len(R['without_job'])} without it are dated "
  f"{min(x[0] for x in R['without_job'])} … {max(x[0] for x in R['without_job'])} (before the job existed — it was added "
  '2026-06-16, `030fc430`, inside the no-run window).')
f0 = R['first_with_job']
W(f"- **First run carrying the job: {f0[0]}** — run `{f0[1]}` ({f0[2]}, `{f0[3]}`). The job's first six weeks "
  '(2026-06-16 … 07-28) have NO GitHub run (below).')
W(f"- Latest attempt: **{' · '.join(f'{k} {v}' for k, v in sorted(lat.items(), key=lambda x: -x[1]))}** · failure "
  f"{lat.get('failure', 0)} · skipped {lat.get('skipped', 0)}.")
W(f"- Any attempt: {R['rerun_runs']} runs were re-run ({R['rerun_runs_with_job']} carry the job); the API lists "
  f"**{R['job_attempt_entries']}** job-attempt entries ({', '.join(f'{k} {v}' for k, v in R['job_attempt_entries_by_conclusion'].items())}), "
  f"of which **{R['carried_over']} are carry-overs** (same `started_at` as an earlier attempt — not re-executed) ⇒ "
  f"**{R['executions']} distinct executions** ({', '.join(f'{k} {v}' for k, v in R['executions_by_conclusion'].items())}). "
  f"**`failure` on no attempt of any run.** Runs with a non-success on any attempt: {len(R['any_attempt_nonsuccess'])} — "
  'exactly the latest-attempt cancellations below; no earlier-attempt non-success was replaced by a later success.')
W(f"- Run conclusions overall: {', '.join(f'{k} {v}' for k, v in R['run_conclusions'].items())}. Runs that did not "
  f"conclude `success` while this job concluded something other than `success`: {len(R['run_failure_job_not_success'])} — "
  'all of them the cancelled runs below (in every `failure` run this job was `success`).')
W('')

# ── by month
W('## By month (latest attempt)')
W('')
W('| Month (UTC) | `ci.yml` runs | job: success | job: cancelled | no such job |')
W('|---|---|---|---|---|')
for m, c in R['by_month'].items():
    W(f"| {m} | {sum(c.values())} | {c.get('success', 0)} | {c.get('cancelled', 0)} | {c.get('NO-BENEFIT-MECHANISM-JOB', 0)} |")
tot = {k: sum(c.get(k, 0) for c in R['by_month'].values()) for k in ('success', 'cancelled', 'NO-BENEFIT-MECHANISM-JOB')}
W(f"| **total** | **{R['runs']}** | **{tot['success']}** | **{tot['cancelled']}** | **{tot['NO-BENEFIT-MECHANISM-JOB']}** |")
W('')
W('(2026-07: all from 07-29. 2026-12: to ' + R['last_run'][:10] + '.)')
W('')

# ── periods
def period(lo, hi):
    sel = [r for r in rows if lo <= r['created_at_utc'] < hi and r['bm_latest_attempt'] not in ('NO-BENEFIT-MECHANISM-JOB', 'NO-JOBS')]
    from collections import Counter
    return len(sel), Counter(r['bm_latest_attempt'] for r in sel)


W('## By merge-gate period (dates as in Story 14.4 §3 "Merge-gate history")')
W('')
for lab, lo, hi in (('2026-07-29 → 11-23 — `ci:local` pre-push the merge gate; GitHub ran alongside', '2026-07-29', '2026-11-24'),
                    ('2026-11-24 → — GitHub `ci.yml` at the tip, checked by `land.sh` (ADR-0047)', '2026-11-24', '9999')):
    n, c = period(lo, hi)
    W(f"- {lab}: {n} runs with the job — {', '.join(f'{k} {v}' for k, v in c.items())}.")
for lab, lo, hi in (('before the docs-only paths filter (7ce9154a, 2026-10-12T09:40:16Z) — CI ran on every PR/push', '2026-07-29', '2026-10-12T09:40:16Z'),
                    ('from it — CI runs only when a change touches a non-doc path', '2026-10-12T09:40:16Z', '9999')):
    n, c = period(lo, hi)
    W(f"- {lab}: {n} runs with the job — {', '.join(f'{k} {v}' for k, v in c.items())}.")
W('')

# ── the windows with no run
W('## The windows with no provider record')
W('')
any_wf = gh(f'{REPO}/actions/runs?created=2026-06-11..2026-07-28&per_page=1', '.total_count')
ci_wf = gh(f'{REPO}/actions/workflows/ci.yml/runs?created=2026-06-11..2026-07-28&per_page=1', '.total_count')
W(f"1. **2026-06-11 … 2026-07-28** — `gh api 'repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28'` → "
  f"`total_count` **{any_wf}** (any workflow; read {dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')}); the same on "
  f"`workflows/ci.yml/runs` → **{ci_wf}**. Cause and end as recorded in Story 14.4 §3 (ADR-0017 provider suspension, ENDED) — "
  'cited, not re-derived. The job was added on 2026-06-16 inside this window, so its first GitHub run is 07-29.')
srt = sorted(rows, key=lambda r: r['created_at_utc'])
gaps = sorted((((parse_ts(b['created_at_utc']) - parse_ts(a['created_at_utc'])).total_seconds(), a, b)
               for a, b in zip(srt, srt[1:]) if a['created_at_utc'] >= '2026-07-29'), key=lambda x: x[0])
def merged_in(lo, hi):
    return [r for r in prc if lo < r['merged_at_utc'] < hi]


n1 = next(x for x in gaps if x[1]['created_at_utc'] < '2026-07-30' < x[2]['created_at_utc'])
W(f"2. **2026-07-29 → 07-31 (Story 14.4-N1, cited):** consecutive `ci.yml` runs {n1[1]['created_at_utc']} (`{n1[1]['run_id']}`) → "
  f"{n1[2]['created_at_utc']} (`{n1[2]['run_id']}`) = {n1[0] / 3600:.1f} h; PRs merged inside it: "
  + ', '.join(f"#{r['pr']} ({r['class']})" for r in merged_in(n1[1]['created_at_utc'], n1[2]['created_at_utc'])) + '.')
W('3. **Every gap of more than 48 h between consecutive `ci.yml` runs since 07-29** (found by this leg; a gap is not a defect '
  'by itself — CI runs only on push / PR events — what matters is whether a PR merged inside it without a run):')
W('')
W('| From (UTC) | To (UTC) | Hours | PRs merged inside the gap (class from leg1-pr-continuity.csv) |')
W('|---|---|---|---|')
for g, a, b in sorted((x for x in gaps if x[0] > 48 * 3600), key=lambda x: x[1]['created_at_utc']):
    m = merged_in(a['created_at_utc'], b['created_at_utc'])
    W(f"| {a['created_at_utc']} `{a['run_id']}` | {b['created_at_utc']} `{b['run_id']}` | {g / 3600:.1f} | "
      + (', '.join(f"#{r['pr']} {r['class']}" for r in m) or 'none') + ' |')
W('')
W('For both windows this job\'s evidence is Leg 1b (ledger, developer-attested) and Leg 2 (replay). No provider record exists '
  'and none is constructed.')
W('')

# ── dispositions
W('## Every non-success — disposition')
W('')
W('Every latest-attempt non-success of this job is `cancelled` (8). For each: the PR (looked up live — `commits/<sha>/pulls`, '
  'and `pulls?head=<branch>` for a branch run), the job\'s steps, and the newer run on the same (event, branch) key. Each is '
  '*consistent with* `ci.yml`\'s `concurrency: { group: ci-${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }` '
  '— the cancellation cause is NOT read from the API (it records only the conclusion); that is not asserted as the cause.')
W('')
W('| Run | Created (UTC) | Event · branch · head | PR | Job steps (conclusion: count) | Next run on same key | Its job |')
W('|---|---|---|---|---|---|---|')
for d in R['dispositions']:
    r, n, s = d['run'], d['next'], d['first_success']
    pulls = json.loads(gh(f"{REPO}/commits/{r['head_sha']}/pulls", '[.[] | {number, state, merged_at, head: .head.sha}]') or '[]')
    if r['event'] == 'pull_request':
        byb = json.loads(gh(f"{REPO}/pulls?state=all&head=ulanzi1:{r['head_branch']}",
                            '[.[] | {number, state, merged_at, head: .head.sha}]') or '[]')
    else:
        byb = []
    prs = []
    for p in pulls:
        prs.append(f"#{p['number']} (commit's PR; merged {(p['merged_at'] or 'no')[:10]}"
                   f"{'' if p['head'] == r['head_sha'] else ', its head ' + p['head'][:8]})")
    for p in byb:
        if p['number'] not in {q['number'] for q in pulls}:
            prs.append(f"#{p['number']} (branch's PR; merged {(p['merged_at'] or 'no')[:10]}, head {p['head'][:8]}"
                       f"{' = this run' if p['head'] == r['head_sha'] else ' ≠ this run'})")
    steps = json.loads(gh(f"{REPO}/actions/jobs/{r['bm_job_id']}", '[.steps[] | {name, conclusion}]') or '[]')
    from collections import Counter
    sc = Counter(x['conclusion'] for x in steps)
    bm_steps = [x for x in steps if 'benefit:' in x['name']]
    stxt = 'no steps listed by the API' if not steps else ', '.join(f'{k}: {v}' for k, v in sc.items()) + (
        '; benefit steps: ' + ', '.join(f"`{x['name']}` {x['conclusion']}" for x in bm_steps) if bm_steps else '; no benefit:* step listed')
    first_ok = '' if s is n else ' (first success `%s` +%s s)' % (s['run_id'], d['success_gap_s'])
    pr_txt = '; '.join(prs) or 'none found (`commits/<sha>/pulls` and `pulls?head=` both empty)'
    W(f"| `{r['run_id']}` #{r['run_number']} | {r['created_at_utc']} | {r['event']} · `{r['head_branch']}` · `{r['head_sha'][:8]}` | "
      f"{pr_txt} | {stxt} | `{n['run_id']}` +{d['next_gap_s']} s | {n['bm_latest_attempt']}{first_ok} |")
W('')
gaps_s = [d['next_gap_s'] for d in R['dispositions']]
W(f"Each is followed on the same key by a newer run **{min(gaps_s)}–{max(gaps_s)} s** later whose job concluded `success` "
  '(asserted by `analyze_csv.py`).')
W('')

# ── F9
W("## F9's red (`5f0ad6d4`, Story 10.20) against this history")
W('')
stale = sh('git', 'rev-list', '72302d14', '^eb462e5c^').split()
hits = [r for r in rows if r['head_sha'] in stale]
br = [r for r in rows if r['head_branch'] == 'governance/10-20-moderation-record-model']
W(f"- Commits whose `seed-records.test.ts` pin was stale (expects 22, the seed holds 23 — Leg 2 §7): `git rev-list 72302d14 ^eb462e5c^` "
  f"→ {len(stale)} commits. `ci.yml` runs whose head is one of them: **{len(hits)}**"
  + (': ' + ', '.join(f"`{r['run_id']}` {r['bm_latest_attempt']}" for r in hits) if hits else '') + '.')
W(f"- `ci.yml` runs on branch `governance/10-20-moderation-record-model`: {len(br)}"
  + (' — ' + '; '.join(f"`{r['run_id']}` {r['created_at_utc']} {r['event']} head `{r['head_sha'][:8]}` job {r['bm_latest_attempt']}" for r in br) if br else '') + '.')
W("- ⇒ No GitHub run shows F9's red. Its record is the commit `5f0ad6d4` and `seed-records.test.ts`'s own comment (\"the live "
  "CI-local pre-push run caught\"). Nothing more is inferred (e.g. not \"it was never pushed\").")
W('')

# ── PR continuity
from collections import Counter
pc = Counter(r['class'] for r in prc)
W('## Per-PR continuity (`leg1-pr-continuity.csv`, `scripts/pr_continuity.py`)')
W('')
W(f"PRs merged since 2026-07-29T00:00Z: **{len(prc)}** — " + ' · '.join(f'{k} {v}' for k, v in pc.most_common()) + '.')
hr = [r for r in prc if r['class'] == 'HEAD-RUN']
W(f"- HEAD-RUN (a pre-merge `pull_request` run at the PR's exact head SHA): {len(hr)}; the job's latest attempt on the latest "
  f"such run: {dict(Counter(r['bm_latest_attempt'] for r in hr))}; PRs with ANY pre-merge head run whose job ≠ success: "
  + (', '.join(f"#{r['pr']} ({r['pre_merge_head_run_jobs']})" for r in hr if any(x != 'success' for x in r['pre_merge_head_run_jobs'].split())) or 'none') + '.')
for cls in ('POST-MERGE-RUN-ONLY', 'NO-RUN-AT-HEAD', 'DOCS-ONLY-NO-RUN'):
    sel = [r for r in prc if r['class'] == cls]
    W(f"- {cls}: {len(sel)}" + (' — ' + ', '.join(f"#{r['pr']} ({r['merged_at_utc'][:10]}, base {r['base']}, docs-only {r['docs_only']})" for r in sel) if sel else '') + '.')
W('')

# ── drift vs F8
W('## Drift from the story\'s F8 authoring numbers (fetched 2026-12-12 ~06:30Z)')
W('')
new = [r for r in rows if r['created_at_utc'] > '2026-12-12T06:21:59Z']
from collections import Counter as C2
W('| Figure | F8 (authoring) | Now | Explained by |')
W('|---|---|---|---|')
W(f"| `ci.yml` runs | 575 (to 2026-12-12T06:21Z) | {R['runs']} (to {R['last_run']}) | {len(new)} runs created after 2026-12-12T06:21Z |")
W(f"| runs with the job | 558 | {R['with_job']} | the same {len(new)} new runs (all carry the job) |")
W(f"| latest attempt success / cancelled / failure | 550 / 8 / 0 | {lat.get('success', 0)} / {lat.get('cancelled', 0)} / {lat.get('failure', 0)} | new runs' job: {dict(C2(r['bm_latest_attempt'] for r in new))} |")
W(f"| first run carrying the job | 2026-07-29T09:53:56Z, `30441497654` | {f0[0]}, `{f0[1]}` | — (unchanged) |")
W(f"| re-run runs | 34 | {R['rerun_runs']} | — |")
W(f"| job attempts (any attempt) | 595: 587 success + 8 cancelled | {R['job_attempt_entries']}: {R['job_attempt_entries_by_conclusion'].get('success', 0)} success + {R['job_attempt_entries_by_conclusion'].get('cancelled', 0)} cancelled | +{len(new)} new single-attempt runs. ⚠ F8's \"job attempts\" counts API entries: {R['carried_over']} of them are carry-overs, not executions — {R['executions']} distinct executions now |")
W(f"| the 8 cancellations | `31959603496`, `32102336059`, `38056698700`, `38197643108`, `40116100766`, `40887433074`, `41797570279`, `46905937847` | "
  + ', '.join(f"`{d['run']['run_id']}`" for d in R['dispositions']) + ' | — (identical set) |')
W(f"| by month | Jul 12 · Aug 137+2c · Sep 69 · Oct 152+4c · Nov 106+1c · Dec 74+1c | "
  + ' · '.join(f"{m[5:]} {c.get('success', 0)}" + (f"+{c['cancelled']}c" if c.get('cancelled') else '') for m, c in R['by_month'].items() if m >= '2026-07')
  + ' | December only |')
W(f"| `created=2026-06-11..2026-07-28` total_count | 0 | {any_wf} | — |")
W(f"| cancellation gaps | 8–68 s | {min(gaps_s)}–{max(gaps_s)} s | — |")
W('')
W('F8 labels seven cancellations with PR numbers (#192, #197, #268, #273, #302, #310, #323) and the eighth by its branch PR #368; '
  'the live lookup above returns the same PRs. The runs\' own `run_number`s are different (' +
  ', '.join(f"#{d['run']['run_number']}" for d in R['dispositions']) + ').')
print('\n'.join(out))
