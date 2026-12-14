"""Regressions for CR1-P1. Run: python3 -I -B <this file>. No provider calls or cache mutation."""
import json
import os
import sys
import unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from continuity import job_timing

MERGED = '2026-08-18T06:41:32Z'


def run(*attempts):
    return {'run_id': '32108005473', 'run_attempt': str(len(attempts)),
            'bm_attempt_results': json.dumps([
                {'attempt': i, 'job_id': 100 + i, 'conclusion': conclusion, 'completed_at': completed}
                for i, (conclusion, completed) in enumerate(attempts, 1)])}


class ContinuityTiming(unittest.TestCase):
    def test_job_completed_after_merge_is_not_credited(self):
        r = run(('success', '2026-08-18T06:42:33Z'))
        self.assertEqual(job_timing([r], r, MERGED)['successful_job_before_merge'], 'no')

    def test_later_rerun_cannot_back_attest_merge(self):
        r = run(('failure', '2026-08-18T06:40:00Z'), ('success', '2026-08-18T06:42:33Z'))
        self.assertEqual(job_timing([r], r, MERGED)['successful_job_before_merge'], 'no')

    def test_earlier_successful_attempt_is_preserved(self):
        r = run(('success', '2026-08-18T06:40:00Z'), ('failure', '2026-08-18T06:42:33Z'))
        timing = job_timing([r], r, MERGED)
        self.assertEqual(timing['successful_job_before_merge'], 'yes')
        self.assertEqual(timing['successful_attempt_before_merge'], 1)
        self.assertEqual(timing['successful_job_id_before_merge'], 101)

    def test_earlier_run_success_is_not_hidden_by_latest_run(self):
        earlier = run(('success', '2026-08-18T06:40:00Z'))
        later = run(('success', '2026-08-18T06:42:33Z'))
        later['run_id'] = 'next-run'
        self.assertEqual(job_timing([earlier, later], later, MERGED)['successful_run_id_before_merge'], earlier['run_id'])

    def test_no_jobs_or_no_completion_is_not_success(self):
        self.assertEqual(job_timing([], None, MERGED)['successful_job_before_merge'], 'no')
        r = run(('success', None))
        self.assertEqual(job_timing([r], r, MERGED)['successful_job_before_merge'], 'no')

    def test_missing_timing_evidence_is_not_silently_accepted(self):
        with self.assertRaises(KeyError):
            job_timing([{'run_id': 'legacy'}], None, MERGED)


if __name__ == '__main__':
    unittest.main()
