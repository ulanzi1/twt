#!/usr/bin/env python3
"""Story 14.4 Leg 1 — recompute every Leg-1 figure in the research document from the RETAINED CSV (R2-9).
One-off, outside the repo's gates.  Usage: python3 -I analyze_csv.py <leg1-ci-runs.csv>

`fetch_leg1.py` + `analyze_leg1.py` produced the CSV from `gh api` caches (`runs.json`, `jobs/*.json`) that are NOT
committed; this script needs only the CSV, so the document's numbers are checkable without a re-fetch.
"""
import csv, sys, datetime as dt
from collections import Counter, defaultdict

rows = list(csv.DictReader(open(sys.argv[1], encoding='utf8')))
P = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00'))
NOJOB = 'NO-SCHEMA-DIFF-JOB'  # pre-gate runs (2026-06-08 … 06-10): the job did not exist yet
with_job = [r for r in rows if r['schema_diff_latest_attempt'] != NOJOB]
print('runs', len(rows), '| with a schema-diff job', len(with_job),
      '| first run carrying the job', min(r['created_at_utc'] for r in with_job))
print('schema-diff on the latest attempt:', dict(Counter(r['schema_diff_latest_attempt'] for r in with_job)))
by = defaultdict(Counter)
for r in rows:
    by[r['created_at_utc'][:7]][r['schema_diff_latest_attempt']] += 1
for m in sorted(by):
    print(' ', m, sum(by[m].values()), dict(by[m]))
print('retried runs (run_attempt > 1):', sum(1 for r in rows if int(r['run_attempt']) > 1),
      '| runs where ANY attempt of schema-diff failed:',
      sum(1 for r in rows if 'failure' in r['schema_diff_all_attempts']))
print('runs concluding failure overall:', sum(1 for r in rows if r['run_conclusion'] == 'failure'),
      '| of those with schema-diff not success/absent:',
      sum(1 for r in rows if r['run_conclusion'] == 'failure' and r['schema_diff_latest_attempt'] not in ('success', NOJOB)),
      [(r['created_at_utc'], r['schema_diff_latest_attempt']) for r in rows
       if r['run_conclusion'] == 'failure' and r['schema_diff_latest_attempt'] not in ('success', NOJOB)])
print('cancelled schema-diff runs — seconds until the next run on the same ref, and that run\'s schema-diff:')
for r in (x for x in with_job if x['schema_diff_latest_attempt'] == 'cancelled'):
    later = sorted((x for x in rows if x['head_branch'] == r['head_branch']
                    and P(x['created_at_utc']) > P(r['created_at_utc'])), key=lambda x: x['created_at_utc'])
    n = later[0] if later else None
    print(' ', r['created_at_utc'], r['head_branch'][:34],
          int((P(n['created_at_utc']) - P(r['created_at_utc'])).total_seconds()) if n else None,
          n['schema_diff_latest_attempt'] if n else None)
