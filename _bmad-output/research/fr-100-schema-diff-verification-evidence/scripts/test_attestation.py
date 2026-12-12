"""Regression checks for the evidence classifier, outside all CI gates.

Run: python3 -I -m unittest discover -s <this directory> -p test_attestation.py

Every downgrade rule has a case that is ALL once that ONE rule is switched off (`skip=`) and GATES with it on —
so removing or breaking a rule fails a test (R2-8). A bare "== 'GATES'" would also pass through tier()'s default.
"""
import unittest

from attestation import RULE_NAMES, WINDOW, tier

# rule -> a case that carries an ALL-looking claim AND the defect the rule exists to catch
CASES = {
    'static-declaration': 'ci:local PASSED — 15/15 static jobs green',
    'named-exception': 'ci:local PASSED 23/23 jobs green; integration-tests SKIPPED',
    'count-mismatch': 'ci:local PASSED 5/6 jobs green',
    'partial-scope': 'ci:local PASSED 23/23 jobs green, 1 job did not run',
    'failure-word': 'ci:local PASSED 23/23 jobs green; test (unit) FAILED (flake)',
}


class AttestationTests(unittest.TestCase):
    def test_every_rule_has_a_case(self):
        self.assertEqual(set(CASES), set(RULE_NAMES))

    def test_each_rule_is_load_bearing(self):
        for rule, case in CASES.items():
            with self.subTest(rule=rule):
                self.assertEqual(tier(case), 'GATES')
                self.assertEqual(tier(case, skip=(rule,)), 'ALL', f'{rule} is not what makes this GATES')

    def test_late_failure_after_the_first_semicolon_is_not_hidden(self):
        for text in ('ci:local PASSED 23/23 jobs green; integration-tests red',
                     'ci:local PASSED; 2 jobs failed',
                     'ci:local was not PASSED',
                     'ci:local 28 jobs green but lint FAILED',
                     'ci:local PASSED 23/23 jobs green; FAILED_PRECONDITION in one spec'):
            with self.subTest(text=text):
                self.assertEqual(tier(text), 'GATES')

    def test_each_failure_alternative_is_read(self):
        # one input per alternative of FAIL, each ALL with the failure-word rule off (so it is that alternative that bites)
        for word in ('flaky', 'flake', 'timed out', 'timeout', 'non-passing', 'not all green', 'cancelled', 'canceled',
                     'aborted', 'failure', 'red'):
            text = f'ci:local PASSED 23/23 jobs green; one job {word}'
            with self.subTest(word=word):
                self.assertEqual(tier(text), 'GATES')
                self.assertEqual(tier(text, skip=('failure-word',)), 'ALL')

    def test_partial_scope_wording_is_partial(self):
        for text in ('ci:local PASSED for packages/domain only', 'ci:local PASSED (single job re-run)',
                     'ci:local --only lint PASSED', 'ci:local PASSED 22 of 23 jobs',
                     'ci:local PASSED 23/23 (integration-tests not run)',
                     'ci:local PASSED 23/23 jobs green without integration-tests'):
            with self.subTest(text=text):
                self.assertEqual(tier(text), 'GATES')
                self.assertEqual(tier(text, skip=('partial-scope', 'count-mismatch')), 'ALL')

    def test_small_totals_are_partial(self):
        self.assertEqual(tier('ci:local PASSED 9/10 jobs'), 'GATES')

    def test_failure_inside_the_window_is_read(self):
        pad = 'x' * (WINDOW - 60)
        self.assertEqual(tier(f'ci:local PASSED 23/23 jobs green; {pad} then test (unit) FAILED'), 'GATES')

    def test_failure_beyond_the_window_is_not_seen(self):
        # DOCUMENTED limit (see attestation.py): a red job reported after WINDOW characters is not read. This pins the
        # boundary so changing WINDOW is a visible decision; the fix for such an entry is a hand entry in final.py TIER.
        pad = 'x' * (WINDOW + 40)
        self.assertEqual(tier(f'ci:local PASSED 23/23 jobs green; {pad} then test (unit) FAILED'), 'ALL')

    def test_benign_failure_words_do_not_downgrade(self):
        self.assertEqual(tier('ci:local PASSED 23/23 jobs green; 0 failures, no red, integration not skipped'), 'ALL')

    def test_unclassifiable_wording_is_never_all(self):
        # the fall-through default, with no rule able to fire first
        self.assertEqual(tier('ci:local.'), 'GATES')
        self.assertEqual(tier('ci:local ran'), 'GATES')
        # no ci:local in the quote at all: read nothing, ALL is never granted
        self.assertEqual(tier('PASSED: lint. blah'), 'GATES')
        self.assertEqual(tier('Merge gate: all 25 static gates GREEN'), 'GATES')

    def test_full_run_with_named_gates_is_all(self):
        self.assertEqual(tier('ci:local PASSED 23/23 jobs green incl. live integration + every invariant gate'), 'ALL')
        self.assertEqual(tier('ci:local → 22/22 jobs GREEN (incl. session hooks; not skipped)'), 'ALL')


if __name__ == '__main__':
    unittest.main()
