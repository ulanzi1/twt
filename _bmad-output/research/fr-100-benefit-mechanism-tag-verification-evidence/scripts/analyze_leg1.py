#!/usr/bin/env python3
"""Story 14.5 Leg 1 — the step that WRITES leg1-ci-runs.csv from fetch_leg1.py's cache (14.4 did not retain its CSV step).

Usage:  python3 -I analyze_leg1.py <cache-dir> <out.csv>
Adapted from Story 14.4's analyze_leg1.py (copied; every schema-diff identifier renamed). Per `ci.yml` run, the
`benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)` job's conclusion on the run's LATEST retained attempt (not necessarily available at merge)
and on EVERY attempt (from `attempts/{n}/jobs`, one file per attempt).

Columns
  created_at_utc, run_id, run_number, run_attempt, event, head_branch, head_sha, pr_numbers (the run's own
  `pull_requests` field — often empty after a merge; the summary looks PRs up separately), run_conclusion,
  bm_latest_attempt   the job's conclusion on attempt == run_attempt; or
                      NO-BENEFIT-MECHANISM-JOB   the run has jobs but this job on no attempt (pre-gate runs),
                      ABSENT-IN-LATEST-ATTEMPT   the job exists on an earlier attempt but not on the latest one
                                                 (14.4-R2-D1: the old script could mislabel this case; here it is explicit),
                      NO-JOBS                    no attempt listed any job;
  bm_all_attempts     `<attempt>:<conclusion>[*]` joined by `;` — `*` marks an attempt whose job carries the SAME
                      started_at as an earlier attempt's (a job GitHub carried over on a "re-run failed jobs", not a new
                      execution — verified on run 30885768048);
  bm_executions       number of distinct started_at values across attempts (= executions actually run);
  bm_job_id, bm_job_url  of the latest-attempt job.
  bm_attempt_results   JSON array preserving each attempt's job id, conclusion, start and completion timestamps;
                       pr_continuity.py compares these completion times with the merge, never the eventual result alone.
Also prints any OTHER job name containing "benefit" (a rename would show here) — expected: none.
"""
import csv, json, os, sys
from collections import Counter

JOB = 'benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)'
NOJOB, ABSENT, NOJOBS = 'NO-BENEFIT-MECHANISM-JOB', 'ABSENT-IN-LATEST-ATTEMPT', 'NO-JOBS'

cache, out_csv = sys.argv[1:3]
meta = json.load(open(os.path.join(cache, 'runs.json'), encoding='utf8'))
runs = meta['runs']
assert len(runs) == meta['total_count'], (len(runs), meta['total_count'])
other_names = Counter()
rows = []
for r in runs:
    attempts = {}
    for a in range(1, (r['run_attempt'] or 1) + 1):
        f = os.path.join(cache, 'jobs', f"{r['id']}-a{a}.json")
        if not os.path.exists(f):
            raise SystemExit(f'missing or incomplete attempt cache: {f} (re-run fetch_leg1.py)')
        attempts[a] = json.load(open(f, encoding='utf8'))
    for jobs in attempts.values():
        for j in jobs:
            if 'benefit' in j['name'].lower() and j['name'] != JOB:
                other_names[j['name']] += 1
    bm = {a: [j for j in jobs if j['name'] == JOB] for a, jobs in attempts.items()}
    for a, js in bm.items():
        assert len(js) <= 1, (r['id'], a, len(js))
    seen_starts, parts = [], []
    for a in sorted(bm):
        if not bm[a]:
            continue
        j = bm[a][0]
        carried = j['started_at'] in seen_starts
        parts.append(f"{a}:{j['conclusion']}{'*' if carried else ''}")
        if not carried:
            seen_starts.append(j['started_at'])
    latest = r['run_attempt'] or 1
    if bm.get(latest):
        lat, job = bm[latest][0]['conclusion'], bm[latest][0]
    elif parts:
        lat, job = ABSENT, None
    elif any(attempts.values()):
        lat, job = NOJOB, None
    else:
        lat, job = NOJOBS, None
    rows.append({
        'created_at_utc': r['created_at'], 'run_id': r['id'], 'run_number': r['run_number'],
        'run_attempt': latest, 'event': r['event'], 'head_branch': r['head_branch'] or '', 'head_sha': r['head_sha'],
        'pr_numbers': ' '.join(str(n) for n in r['pr_numbers']), 'run_conclusion': r['conclusion'] or r['status'],
        'bm_latest_attempt': lat, 'bm_all_attempts': ';'.join(parts), 'bm_executions': len(seen_starts),
        'bm_job_id': job['id'] if job else '', 'bm_job_url': job['html_url'] if job else '',
        'bm_attempt_results': json.dumps([
            {'attempt': a, 'job_id': j['id'], 'conclusion': j['conclusion'],
             'started_at': j['started_at'], 'completed_at': j['completed_at']}
            for a in sorted(bm) for j in bm[a]
        ], separators=(',', ':')),
    })

rows.sort(key=lambda x: (x['created_at_utc'], x['run_id']))
tmp = out_csv + '.tmp'
with open(tmp, 'w', newline='', encoding='utf8') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
    w.writeheader()
    w.writerows(rows)
os.replace(tmp, out_csv)
print(f"wrote {len(rows)} rows from the cache fetched {meta['fetched_at_utc']} (total_count {meta['total_count']})",
      file=sys.stderr)
print('other job names containing "benefit":', dict(other_names) or 'none', file=sys.stderr)
