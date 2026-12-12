#!/usr/bin/env python3
"""Story 14.4 Leg 1 — per-PR continuity (R2-5 / CR-14.4-3). One-off, OUTSIDE the repo's gates.

For every PR merged since 2026-07-29 (the first retained `schema-diff` run): did a `ci.yml` run of the PR itself
(`event = pull_request`, created BEFORE the merge) exist at the PR's exact head SHA, and if not, was the PR docs-only
(CI is skipped by design, `ci.yml` `on.*.paths`)? A fast-forward landing keeps the head SHA, so a `push` run on `main` at that SHA
is a POST-merge run and is classed separately (POST-MERGE-RUN-ONLY), never as the PR's own run (R3-4).

Usage (repo root):  python3 -I <this file> <leg1-ci-runs.csv> <out.csv>
Reads  `gh pr list --state merged` live (needs `gh auth`), so a re-run later returns MORE PRs; the committed
`leg1-pr-continuity.csv` is the 2026-12-12 snapshot. Docs-only rule = ci.yml's own: every changed file is `*.md`,
under `_bmad-output/` or `docs/`, EXCEPT `.decision-log.md`, `friction-budget.md`, `docs/launch-gate-inventory/**`.
Files come from the REST `pulls/<n>/files` (paginated) — `gh pr list --json files` 502s on a list this size.
"""
import csv, json, subprocess, sys

runs_csv, out_csv = sys.argv[1:3]
SINCE = '2026-07-29'

def gh(*args):
    return subprocess.run(['gh', *args], check=True, capture_output=True, text=True).stdout


repo = gh('repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner').strip()
prs = sorted(json.loads(gh('pr', 'list', '--state', 'merged', '--limit', '1000', '--search', f'merged:>={SINCE}',
                           '--json', 'number,mergedAt,headRefOid,headRefName')), key=lambda p: p['number'])
for p in prs:
    p['paths'] = gh('api', f'repos/{repo}/pulls/{p["number"]}/files', '--paginate', '--jq', '.[].filename').split()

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
    paths = p['paths']
    doc_only = bool(paths) and all(is_doc(x) for x in paths)
    runs = by_head.get(p['headRefOid'], [])
    before = [r for r in runs if r['event'] == 'pull_request' and r['created_at_utc'] < p['mergedAt']]
    pool = before or runs
    best = next((r for r in pool if r['run_conclusion'] == 'success'), pool[0] if pool else None)
    cls = ('HEAD-RUN' if before else 'POST-MERGE-RUN-ONLY' if runs
           else ('DOCS-ONLY-NO-RUN' if doc_only else 'NO-RUN-AT-HEAD'))
    rows.append({'pr': p['number'], 'merged_at_utc': p['mergedAt'], 'head_sha': p['headRefOid'],
                 'branch': p['headRefName'], 'files': len(paths),
                 'class': cls, 'run_id': best['run_id'] if best else '',
                 'run_event': best['event'] if best else '', 'run_created_at_utc': best['created_at_utc'] if best else '',
                 'run_conclusion': best['run_conclusion'] if best else '',
                 'schema_diff_latest_attempt': best['schema_diff_latest_attempt'] if best else ''})

with open(out_csv, 'w', newline='', encoding='utf8') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]))
    w.writeheader(); w.writerows(rows)

from collections import Counter
print('PRs merged since', SINCE, ':', len(rows), dict(Counter(r['class'] for r in rows)), file=sys.stderr)
print('HEAD-RUN with schema_diff != success:', [(r['pr'], r['schema_diff_latest_attempt']) for r in rows
      if r['class'] == 'HEAD-RUN' and r['schema_diff_latest_attempt'] != 'success'], file=sys.stderr)
print('POST-MERGE-RUN-ONLY:', [r['pr'] for r in rows if r['class'] == 'POST-MERGE-RUN-ONLY'], file=sys.stderr)
print('NO-RUN-AT-HEAD:', [(r['pr'], r['merged_at_utc'][:10]) for r in rows if r['class'] == 'NO-RUN-AT-HEAD'], file=sys.stderr)
print('DOCS-ONLY-NO-RUN:', [r['pr'] for r in rows if r['class'] == 'DOCS-ONLY-NO-RUN'], file=sys.stderr)
