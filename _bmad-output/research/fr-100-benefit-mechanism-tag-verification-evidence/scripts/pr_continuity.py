#!/usr/bin/env python3
"""Story 14.5 Leg 1 — per-PR continuity for the benefit-mechanism job. One-off, OUTSIDE the repo's gates.

Usage (any cwd):  python3 -I pr_continuity.py <leg1-ci-runs.csv> <out.csv> <cache-dir> [--snapshot-prs <previous-pr.csv>]
The optional snapshot reuses retained PR/file metadata without querying GitHub. Job timing still comes from the
per-attempt provider timestamps in the runs CSV; regenerate it with analyze_leg1.py first.
Adapted from Story 14.4's pr_continuity.py (copied; schema-diff identifiers renamed). For every PR merged since
2026-07-29 (the first retained run carrying the job): did a `ci.yml` run of the PR itself (`event = pull_request`, created
BEFORE the merge) exist at the PR's exact head SHA, and what was the job's latest-attempt conclusion there?
Separately: did any successful job attempt COMPLETE before merge? HEAD-RUN establishes creation time only.

Fixes of 14.4-R3-D1 defects this leg relies on:
  * no `gh pr list --limit 1000` truncation: merged PRs come from REST `pulls?state=closed` with `--paginate` (every
    page), filtered on `merged_at`;
  * file names are read one JSON value per line (`--jq '.[] | [.filename, .previous_filename] | @json'`), never split on
    whitespace; a rename's `previous_filename` counts as a changed path too (a rename OUT of a non-doc path is not
    docs-only);
  * the docs-only rule (ci.yml `on.*.paths`, commit 7ce9154a, 2026-10-12T09:40:16Z) is applied only to PRs merged after it
    landed — an earlier docs-only PR with no run is classed NO-RUN-AT-HEAD with `docs_only = yes`, not excused;
  * `pulls/<n>/files` is capped by GitHub at 3000 files — asserted below that no PR reaches it.
Per-PR file lists are cached (atomically) under <cache-dir>/pr-files/ — a merged PR's file list does not change.
Classes: HEAD-RUN (a pre-merge pull_request run at the head SHA) · POST-MERGE-RUN-ONLY (only a run created after the
merge, e.g. a fast-forward push run on main at the same SHA) · DOCS-ONLY-NO-RUN (no run; docs-only; filter in force) ·
NO-RUN-AT-HEAD (no run at the head SHA at all).
"""
import csv, json, os, subprocess, sys
from collections import Counter
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from continuity import job_timing, continuity_lines

runs_csv, out_csv, cache = sys.argv[1:4]
SINCE = '2026-07-29T00:00:00Z'
FILTER_LANDED = '2026-10-12T09:40:16Z'  # 7ce9154a, 15:10:16 +0530
REPO = 'ulanzi1/twt'
os.makedirs(os.path.join(cache, 'pr-files'), exist_ok=True)


def gh(*args):
    return subprocess.run(['gh', *args], check=True, capture_output=True, text=True).stdout


snapshot = sys.argv[5] if len(sys.argv) == 6 and sys.argv[4] == '--snapshot-prs' else None
if len(sys.argv) != 4 and snapshot is None:
    raise SystemExit(__doc__)
if snapshot:
    retained = list(csv.DictReader(open(snapshot, encoding='utf8')))
    prs = [{'number': int(p['pr']), 'merged_at': p['merged_at_utc'], 'head_sha': p['head_sha'],
            'head_ref': p['branch'], 'base_ref': p['base'], 'files': int(p['files']),
            'docs_only': p['docs_only'] == 'yes'} for p in retained]
else:
    prs = [json.loads(x) for x in gh('api', '--paginate', f'repos/{REPO}/pulls?state=closed&per_page=100', '--jq',
                                 '.[] | select(.merged_at != null) | {number, merged_at, head_sha: .head.sha, '
                                 'head_ref: .head.ref, base_ref: .base.ref} | @json').splitlines() if x.strip()]
prs = sorted((p for p in prs if p['merged_at'] >= SINCE), key=lambda p: p['number'])


def files_of(n):
    f = os.path.join(cache, 'pr-files', f'{n}.json')
    if os.path.exists(f):
        return json.load(open(f, encoding='utf8'))
    out = gh('api', '--paginate', f'repos/{REPO}/pulls/{n}/files?per_page=100', '--jq',
             '.[] | [.filename, (.previous_filename // "")] | @json')
    names = []
    for line in out.splitlines():
        if line.strip():
            a, b = json.loads(line)
            names.append(a)
            if b:
                names.append(b)
    tmp = f + '.tmp'
    json.dump(names, open(tmp, 'w', encoding='utf8'))
    os.replace(tmp, f)
    return names


by_head = {}
for r in csv.DictReader(open(runs_csv, encoding='utf8')):
    by_head.setdefault(r['head_sha'], []).append(r)

KEEP = ('.decision-log.md', 'friction-budget.md')


def is_doc(path):
    if path in KEEP or path.startswith('docs/launch-gate-inventory/'):
        return False
    return path.endswith('.md') or path.startswith('_bmad-output/') or path.startswith('docs/')


rows = []
for p in prs:
    if snapshot:
        file_count, doc_only = p['files'], p['docs_only']
    else:
        paths = files_of(p['number'])
        file_count, doc_only = len(paths), bool(paths) and all(is_doc(x) for x in paths)
    assert file_count < 3000, (p['number'], file_count)
    runs = sorted(by_head.get(p['head_sha'], []), key=lambda r: r['created_at_utc'])
    before = [r for r in runs if r['event'] == 'pull_request' and r['created_at_utc'] < p['merged_at']]
    rep = before[-1] if before else (runs[0] if runs else None)  # latest pre-merge PR run; else the first run at the SHA
    filt = p['merged_at'] >= FILTER_LANDED
    cls = ('HEAD-RUN' if before else 'POST-MERGE-RUN-ONLY' if runs
           else ('DOCS-ONLY-NO-RUN' if doc_only and filt else 'NO-RUN-AT-HEAD'))
    rows.append({'pr': p['number'], 'merged_at_utc': p['merged_at'], 'base': p['base_ref'], 'head_sha': p['head_sha'],
                 'branch': p['head_ref'], 'files': file_count, 'docs_only': 'yes' if doc_only else 'no',
                 'paths_filter_in_force': 'yes' if filt else 'no', 'class': cls,
                 'pre_merge_head_runs': len(before),
                 'pre_merge_head_run_jobs': ' '.join(r['bm_latest_attempt'] for r in before),
                 'run_id': rep['run_id'] if rep else '', 'run_event': rep['event'] if rep else '',
                 'run_created_at_utc': rep['created_at_utc'] if rep else '',
                 'run_conclusion': rep['run_conclusion'] if rep else '',
                 'bm_latest_attempt': rep['bm_latest_attempt'] if rep else '',
                 **job_timing(before, rep, p['merged_at'])})

tmp = out_csv + '.tmp'
with open(tmp, 'w', newline='', encoding='utf8') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
    w.writeheader(); w.writerows(rows)
os.replace(tmp, out_csv)

print('PRs merged since', SINCE, ':', len(rows), dict(Counter(r['class'] for r in rows)), file=sys.stderr)
print('by base:', dict(Counter(r['base'] for r in rows)), file=sys.stderr)
print('HEAD-RUN whose latest run has eventual job result != success (not a merge-time result):',
      [(r['pr'], r['bm_latest_attempt'], r['pre_merge_head_run_jobs']) for r in rows
       if r['class'] == 'HEAD-RUN' and r['bm_latest_attempt'] != 'success'], file=sys.stderr)
print('HEAD-RUN with ANY created-before-merge run whose eventual job result != success:',
      [(r['pr'], r['pre_merge_head_run_jobs']) for r in rows
       if r['class'] == 'HEAD-RUN' and any(x != 'success' for x in r['pre_merge_head_run_jobs'].split())], file=sys.stderr)
print('POST-MERGE-RUN-ONLY:', [r['pr'] for r in rows if r['class'] == 'POST-MERGE-RUN-ONLY'], file=sys.stderr)
print('NO-RUN-AT-HEAD:', [(r['pr'], r['merged_at_utc'][:10], r['docs_only']) for r in rows if r['class'] == 'NO-RUN-AT-HEAD'],
      file=sys.stderr)
print('DOCS-ONLY-NO-RUN:', [r['pr'] for r in rows if r['class'] == 'DOCS-ONLY-NO-RUN'], file=sys.stderr)
print('\n'.join(continuity_lines(rows)))
