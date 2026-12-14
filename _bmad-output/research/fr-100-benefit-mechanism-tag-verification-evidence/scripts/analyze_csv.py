#!/usr/bin/env python3
"""Story 14.5 Leg 1 — recompute every Leg-1 figure from the RETAINED CSV alone (no network, no cache).

Usage:  python3 -I analyze_csv.py <leg1-ci-runs.csv>
Adapted from Story 14.4's analyze_csv.py (copied; schema-diff identifiers renamed). Fixes of 14.4-R3-D1 that this leg
relies on:
  * "non-success" is EVERY conclusion other than `success` (failure, cancelled, timed_out, skipped, startup_failure,
    action_required, neutral, stale, …) — 14.4 tested only the literal `failure`;
  * for every cancelled run the NEXT newer run on the same concurrency key and the FIRST newer run whose job is `success`
    are both reported, and the script ASSERTS that a newer success exists (14.4 printed the next run without checking it);
  * an empty CSV is refused with a message (14.4 raised on `min()` of nothing).
Concurrency key: `ci.yml` has `concurrency: group: ci-${{ github.workflow }}-${{ github.ref }}`. The API gives no ref, so
the key used here is (event, head_branch) — a pull_request run's ref is refs/pull/<n>/merge, a push run's refs/heads/<b>;
one PR per branch is assumed (checked per cancelled run in leg1-summary.md by the PR lookup).
`compute()` is imported by summarize_leg1.py so the summary's numbers are this script's.
"""
import csv, sys, datetime as dt
from collections import Counter, defaultdict

NOJOB = 'NO-BENEFIT-MECHANISM-JOB'
NOTJOB = (NOJOB, 'NO-JOBS')
P = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00'))


def attempts(r):
    """[(attempt, conclusion, carried_over)] from the bm_all_attempts column."""
    out = []
    for part in filter(None, r['bm_all_attempts'].split(';')):
        a, c = part.split(':', 1)
        out.append((int(a), c.rstrip('*'), c.endswith('*')))
    return out


def compute(rows):
    if not rows:
        raise SystemExit('analyze_csv: the CSV has no rows')
    R = {}
    with_job = [r for r in rows if r['bm_latest_attempt'] not in NOTJOB]
    R['runs'] = len(rows)
    R['first_run'] = min(r['created_at_utc'] for r in rows)
    R['last_run'] = max(r['created_at_utc'] for r in rows)
    R['with_job'] = len(with_job)
    R['without_job'] = [(r['created_at_utc'], r['bm_latest_attempt']) for r in rows if r['bm_latest_attempt'] in NOTJOB]
    first = min(with_job, key=lambda r: r['created_at_utc'])
    R['first_with_job'] = (first['created_at_utc'], first['run_id'], first['event'], first['head_branch'])
    R['latest'] = Counter(r['bm_latest_attempt'] for r in with_job)
    all_att = [(r, a) for r in with_job for a in attempts(r)]
    R['job_attempt_entries'] = len(all_att)
    R['job_attempt_entries_by_conclusion'] = Counter(a[1] for _, a in all_att)
    R['carried_over'] = sum(1 for _, a in all_att if a[2])
    R['executions'] = sum(int(r['bm_executions']) for r in with_job)
    R['executions_by_conclusion'] = Counter(a[1] for _, a in all_att if not a[2])
    R['rerun_runs'] = sum(1 for r in rows if int(r['run_attempt']) > 1)
    R['rerun_runs_with_job'] = sum(1 for r in with_job if int(r['run_attempt']) > 1)
    R['any_attempt_nonsuccess'] = [(r['run_id'], r['bm_all_attempts']) for r in with_job
                                   if any(a[1] != 'success' for a in attempts(r))]
    R['earlier_attempt_nonsuccess_replaced'] = [(r['run_id'], r['bm_all_attempts']) for r in with_job
                                                if r['bm_latest_attempt'] == 'success'
                                                and any(a[1] != 'success' for a in attempts(r))]
    by = defaultdict(Counter)
    for r in rows:
        by[r['created_at_utc'][:7]][r['bm_latest_attempt']] += 1
    R['by_month'] = {m: by[m] for m in sorted(by)}
    R['run_conclusions'] = Counter(r['run_conclusion'] for r in rows)
    R['run_failure_job_not_success'] = [(r['run_id'], r['bm_latest_attempt']) for r in rows
                                        if r['run_conclusion'] != 'success'
                                        and r['bm_latest_attempt'] not in ('success',) + NOTJOB]
    # dispositions of every latest-attempt non-success
    dispo = []
    for r in sorted((x for x in with_job if x['bm_latest_attempt'] != 'success'), key=lambda x: x['created_at_utc']):
        later = sorted((x for x in rows if x['event'] == r['event'] and x['head_branch'] == r['head_branch']
                        and P(x['created_at_utc']) > P(r['created_at_utc'])), key=lambda x: x['created_at_utc'])
        nxt = later[0] if later else None
        ok = next((x for x in later if x['bm_latest_attempt'] == 'success'), None)
        dispo.append({'run': r, 'next': nxt, 'next_gap_s': int((P(nxt['created_at_utc']) - P(r['created_at_utc'])).total_seconds()) if nxt else None,
                      'first_success': ok,
                      'success_gap_s': int((P(ok['created_at_utc']) - P(r['created_at_utc'])).total_seconds()) if ok else None})
    R['dispositions'] = dispo
    return R


def main():
    rows = list(csv.DictReader(open(sys.argv[1], encoding='utf8')))
    R = compute(rows)
    print('runs', R['runs'], '| first', R['first_run'], '| last', R['last_run'])
    print('runs without the job:', len(R['without_job']), Counter(x[1] for x in R['without_job']),
          'dated', min(x[0] for x in R['without_job']) if R['without_job'] else '-', '…',
          max(x[0] for x in R['without_job']) if R['without_job'] else '-')
    print('runs with the job:', R['with_job'], '| first run carrying it:', R['first_with_job'])
    print('latest attempt:', dict(R['latest']))
    print('re-run runs (run_attempt > 1):', R['rerun_runs'], '| of them with the job:', R['rerun_runs_with_job'])
    print('job attempt entries (every attempt listed by the API):', R['job_attempt_entries'],
          dict(R['job_attempt_entries_by_conclusion']), '| of them carried over (same started_at):', R['carried_over'])
    print('distinct executions:', R['executions'], dict(R['executions_by_conclusion']))
    print('runs with a non-success on ANY attempt:', len(R['any_attempt_nonsuccess']), R['any_attempt_nonsuccess'])
    print('earlier-attempt non-success replaced by a later success:', R['earlier_attempt_nonsuccess_replaced'] or 'none')
    print('run conclusions overall:', dict(R['run_conclusions']),
          '| non-success runs whose job is neither success nor absent:', len(R['run_failure_job_not_success']))
    print('by month (latest attempt):')
    for m, c in R['by_month'].items():
        print(' ', m, sum(c.values()), dict(c))
    print('every latest-attempt non-success — next run on the same (event, branch), and the first newer success:')
    for d in R['dispositions']:
        r, n, s = d['run'], d['next'], d['first_success']
        print(f"  {r['created_at_utc']} run {r['run_id']} #{r['run_number']} {r['event']} {r['head_branch'][:40]} "
              f"{r['head_sha'][:8]} job={r['bm_latest_attempt']} | next {n['run_id'] if n else None} +{d['next_gap_s']}s "
              f"job={n['bm_latest_attempt'] if n else None} | first success {s['run_id'] if s else None} +{d['success_gap_s']}s")
        assert s is not None, f"no newer run with the job success after cancelled run {r['run_id']}"


if __name__ == '__main__':
    main()
