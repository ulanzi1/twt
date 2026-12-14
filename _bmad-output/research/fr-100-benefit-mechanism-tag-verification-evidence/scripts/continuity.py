"""Pure timing analysis shared by the one-off continuity CSV and summary generators."""
import json
from collections import Counter


def job_timing(before, representative, merged_at):
    # Read every attempt of every exact-head PR run created before merge. An eventual latest-attempt
    # success is not evidence of success at merge; an earlier successful attempt may be evidence.
    successes = [(r, a) for r in before for a in json.loads(r['bm_attempt_results'])
                 if a['conclusion'] == 'success' and a['completed_at'] and a['completed_at'] < merged_at]
    success = max(successes, key=lambda pair: pair[1]['completed_at']) if successes else None
    attempts = json.loads(representative['bm_attempt_results']) if representative else []
    latest = attempts[-1] if attempts and attempts[-1]['attempt'] == int(representative['run_attempt']) else None
    return {
        'bm_latest_attempt_completed_at_utc': latest['completed_at'] if latest else '',
        'successful_job_before_merge': 'yes' if success else 'no',
        'successful_run_id_before_merge': success[0]['run_id'] if success else '',
        'successful_job_id_before_merge': success[1]['job_id'] if success else '',
        'successful_attempt_before_merge': success[1]['attempt'] if success else '',
        'successful_job_completed_at_utc': success[1]['completed_at'] if success else '',
    }


def continuity_lines(rows):
    counts = Counter(r['class'] for r in rows)
    head = [r for r in rows if r['class'] == 'HEAD-RUN']
    passed = [r for r in head if r['successful_job_before_merge'] == 'yes']
    late = [r for r in head if r['successful_job_before_merge'] != 'yes']
    lines = ['## Per-PR continuity (`leg1-pr-continuity.csv`, `scripts/pr_continuity.py`)', '',
             f"PRs merged since 2026-07-29T00:00Z: **{len(rows)}** — " + ' · '.join(f'{k} {v}' for k, v in counts.most_common()) + '.',
             f'- HEAD-RUN means a `pull_request` workflow was **created** before merge at the exact PR head: {len(head)}. '
             f"Eventual latest-attempt conclusions: {dict(Counter(r['bm_latest_attempt'] for r in head))}.",
             f'- **{len(passed)}** had a successful job attempt **completed before merge**. '
             f'**{len(late)}** had no retained successful attempt completed before merge; eventual success does not attest a green job at merge.', '']
    if late:
        lines.extend(['| PR | Merge (UTC) | Selected run | Its latest job completed (UTC) |', '|---|---|---|---|'])
        lines.extend(f"| #{r['pr']} | {r['merged_at_utc']} | `{r['run_id']}` | {r['bm_latest_attempt_completed_at_utc'] or 'not completed / absent'} |" for r in late)
        lines.append('')
    for cls in ('POST-MERGE-RUN-ONLY', 'NO-RUN-AT-HEAD', 'DOCS-ONLY-NO-RUN'):
        sel = [r for r in rows if r['class'] == cls]
        lines.append(f'- {cls}: {len(sel)}' + (' — ' + ', '.join(
            f"#{r['pr']} ({r['merged_at_utc'][:10]}, base {r['base']}, docs-only {r['docs_only']})" for r in sel) if sel else '') + '.')
    return lines
