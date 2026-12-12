"""Conservative classification of complete historical ci:local result context (CR-14.4-1, R2-8, R3-1).

tier(q) -> 'ALL' | 'GATES'.
  ALL   = the reported run had every job green.
  GATES = anything less: static/invariant gates green but the record is partial (red / skipped / cancelled jobs,
          a selected-package or single-job run, a count that is not N/N), OR the wording is unclassifiable.
          The safe direction: an unclassifiable entry NEVER becomes ALL — a quote with no `ci:local` in it is GATES.
Ambiguous historical wording is resolved by the hand-reviewed TIER table in final.py, ⛔ by this function.

Each downgrade rule is NAMED so test_attestation.py can switch exactly one off (`skip=`) and prove that a case
goes from GATES to ALL — a GATES expectation alone is satisfied by the default fall-through and proves nothing.

WINDOW (R3-1) — a failure word is read only in the WINDOW characters after the first `ci:local`. This is a heuristic, kept
on purpose: the entries run to 20+ lines, and a wider window (600 … the whole entry) downgrades 6-15, 6-14, 6-5 on unrelated
text ("the previously-flaky spec, clean this run", "decrypt-FAILURE-DISTINCT sentinel"). The cost is that a red job
reported more than WINDOW characters after the first `ci:local` is NOT seen; every ALL not in final.py's TIER table
was read in full by hand for exactly that (R3-1; test_failure_beyond_the_window_is_not_seen pins the boundary).
"""
import re

# Word boundaries that treat `_` as a separator (Python's \\b does not: `FAILED_PRECONDITION` has no \\b after FAILED).
_L, _R = r'(?<![A-Za-z0-9])', r'(?![A-Za-z0-9])'
# Failure vocabulary — read over a window that runs PAST the first `;` / newline.
FAIL = re.compile(
    _L + r'(?:fail(?:ed|ing|ure|ures|s)?|red|non-pass(?:ing)?|flak(?:e|es|y)|timed? ?out'
    r'|cancel(?:l?ed)|abort(?:ed)?|not (?:PASSED|green|all))' + _R, re.I)
# Phrases that contain a failure word but report none ("0 failures", "no red", "not skipped").
BENIGN = re.compile(r'(?<![A-Za-z0-9.])(?:0|no|zero|without|never)\s+(?:\w+\s+)?(?:fail\w*|red|flak\w*)\b|\bnot (?:skipped|red)\b', re.I)
# A partial scope in the result clause: a package-only / single-job / "N of M" / not-run / without-X run.
PARTIAL = re.compile(
    _L + r'(?:only|single|not run|did not run|didn\'t run|without|\d+ of \d+|--only|--filter|selected)' + _R, re.I)
WINDOW = 300  # characters of entry text read after the first `ci:local`

RULE_NAMES = ('static-declaration', 'named-exception', 'count-mismatch', 'partial-scope', 'failure-word')


def tier(q, skip=()):
    q = q.replace('`', '')
    if 'ci:local' not in q:
        return 'GATES'
    start = q.index('ci:local')
    # The ci:local result clause (up to the first `;` / newline) — an unrelated later package's N/N must not count.
    result = re.split(r'[;\n]', q[start:], maxsplit=1)[0]
    declaration = re.split(r'\(incl|\bincl\.|\bincluding\b|\(lint', result, maxsplit=1, flags=re.I)[0]
    window = BENIGN.sub('', q[start:start + WINDOW])
    rules = {
        'static-declaration': lambda: bool(re.search(r'\b(static|structural|invariant)\b|in isolation', declaration, re.I)),
        'named-exception': lambda: bool(re.search(
            r'\b(except|lone|sole red|only red|only fail(?:ure|ing))\b|(?<!not )\bSKIPPED\b', q, re.I)),
        # Any N/M with N != M in the declaration is a partial run — small totals included (5/6 is not a full run).
        'count-mismatch': lambda: any(a != b for a, b in re.findall(r'\b(\d+)/(\d+)\b', declaration)),
        'partial-scope': lambda: bool(PARTIAL.search(result)),
        'failure-word': lambda: bool(FAIL.search(window)),
    }
    for name in RULE_NAMES:
        if name not in skip and rules[name]():
            return 'GATES'
    if re.search(r'PASSED|ALL \d+ jobs|all \d+ jobs green|reconciled GREEN|merge gate GREEN', declaration, re.I):
        return 'ALL'
    if re.search(r'ci:local[^;]{0,100}\b(\d+)/\1\b[^;]{0,20}\bgreen\b', declaration, re.I):
        return 'ALL'
    if re.search(r'ci:local\s+GREEN\b|ci:local\s+green \d+|28 jobs green', result):
        return 'ALL'
    return 'GATES'
