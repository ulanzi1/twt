#!/usr/bin/env python3
"""Leg 1b final table. Usage: final.py <repo> <ledger> <rows.json> <out.json> > rows.md

Verdicts (per merge on origin/main's first-parent line, 2026-06-16 .. end of 2026-07-28 UTC):
  ATTESTED-ALL    an entry about the story reports a ci:local run (or a whole-gate re-run) with every job green.
                  A flake on an EARLIER run followed by a full green re-run of the gate counts.
  ATTESTED-GATES  anything less: the static / invariant gates (schema-diff is one) are reported green, but the
                  reported run had a job red, skipped, or cleared only by a NARROWER invocation (one job re-run,
                  a standalone / "in isolation" run, a selected package) — or the wording does not say. An
                  unclassifiable entry is GATES, never ALL.
  BACK     merged before ci:local existed; ADR-0017 §3 back-attests it (see the finding on the cited entry)
  UN-ATTESTED  no entry about the story reports a ci:local result (a plan line "Merge gate: pnpm ci:local"
           is NOT a result). Never inferred.
  n/a      not a story (docs / chore / retro / ratification merge) — ADR-0017 §4 binds stories.
Plus: did the merge change a file under the gate's scan roots? (first-parent diff)
"""
import json, re, subprocess, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from entries import parse, subject_re
from attestation import tier

repo, ledger, rows_path, out_path = sys.argv[1:5]
E = parse(ledger)
rows = json.load(open(rows_path))
ROOTS = ['packages/domain/migrations', 'apps/api/src', 'packages/contracts/src', 'fr-100-non-add.yaml']

RESULT = re.compile(
    r"ci:local[^;]{0,200}?(PASSED|passed|GREEN|green|\b\d+/\d+\b|exit 0)"
    r"|(GREEN|green|PASSED)[^.;]{0,60}?ci:local"
    r"|Merge gate: all \d+ static[^.;]{0,120}?(GREEN|green)"
    r"|Green: [^.]{0,200}; ci:local\.")


# Hand verdicts where the regex cannot decide (each read in full, 2026-12-12).
HAND = {
    '1-16c': ('BACK', None, None), '1-16d': ('BACK', None, None), '1-17': ('BACK', None, None),
    '3-6b': ('UN-ATTESTED', '2026-06-28', 'no ci:local result; the dev-story entry names gates green incl. schema-diff: "gates green (member-state-invariant/benefit-mechanism/friction-budget/schema-diff/pii-scrape/…)"'),
    '8-13': ('UN-ATTESTED', None, 'only a plan line ("merge gate pnpm ci:local :5433")'),
    '8-1': ('ATTESTED-GATES', '2026-07-20', 'terse: "Green: domain/events/queue/jobs/api typecheck+lint; 52 alert unit + 15 alert live-DB + 24 gate tests; ci:local." — no job count'),
    '4-7': ('ATTESTED-GATES', '2026-07-04', 'ci:local caught + fixed one real issue (searchMembers .limit clamp via clampLimit); all real gates green; the count-fragile RLS + admin-RTL + jobs failures proven-innocent shared-DB/concurrent-load flakes'),
    '5-3': ('ATTESTED-GATES', '2026-07-06', 'Merge gate: all static/structural jobs green (lint, typecheck, build, contracts-determinism, channels-determinism, crypto, access-wrapper, schema-diff, RBAC catalog); every 5-3 test passes; remaining ci:local test-job failures are documented live-DB concurrency flakes'),
    '8-6': ('ATTESTED-GATES', '2026-07-22', 'ci:local (2 runs, :5433): domain-invariants first flagged history.ts .limit(named-const) → fixed to .limit(500) literal, now ✓; only red is test(unit)\'s concurrency-oversubscription flake'),
    '3-6a': ('ATTESTED-GATES', '2026-06-28', 'Merge gate pnpm ci:local green — integration-tests (canonical) + 16 other jobs pass; lone test (unit) failure is the known parallel-:5433 f[lake]'),
    '6-10': ('AMBIGUOUS', '2026-07-11', '"Merge gate pnpm ci:local --concurrency=4 :5433 + the new script gate green." — may name the gate rather than report a run; NOT counted as attested'),
}
# Tier corrections after reading each quote in full (the run's own words decide ALL vs GATES).
# The classifier (attestation.py) is deliberately conservative — any failure word in the result window downgrades —
# so most ATTESTED-ALL verdicts are the classifier's own (31 of the 44 with TIER switched off) and the ALL entries below are the
# 13 HAND PROMOTIONS the classifier would call GATES (R3-3): 2-7, 3-1, 3-3a, 3-8, 4-5, 6-4, 6-6, 7-5, 8-2, 8-9, 8-10, 8-11, 9-6 —
# each read in full 2026-12-12. The rule applied: ALL needs the entry to state a WHOLE-GATE green result (an N/N or "all jobs");
# an earlier flake / red cleared 'in isolation' does not stop it (8-2, 8-10: "28/28 green (first run flaked, green in isolation +
# re-run)"), but a red cleared ONLY by a narrower invocation with no whole-gate figure does (4-1, 7-3 — demoted below).
TIER = {
    # ALL — a flake on an earlier run, then a full green run of the gate (the entry says so):
    '2-7': 'ATTESTED-ALL',   # "16/16 GREEN … one transient test-unit flake on first run, reproducibly green on re-run"
    '3-1': 'ATTESTED-ALL',   # "17/17 GREEN … one transient test-unit flake on first run, reproducibly green on re-run"
    '3-3a': 'ATTESTED-ALL',  # "18/18 GREEN … 1st run failed 4 jobs cascading from ONE tsc error; fixed + re-ran green"
    '3-8': 'ATTESTED-ALL',   # "18/18 GREEN (one earlier run flagged test(unit) … re-run clean)"
    '6-6': 'ATTESTED-ALL',   # "Two full ci:local runs (23/23 jobs) green; one earlier run hit the known flake"
    '8-9': 'ATTESTED-ALL',   # "28/28 green; … the whole gate re-run [passed] clean"
    '8-11': 'ATTESTED-ALL',  # "28/28 green (a first run's … failures were a malformed-DATABASE_URL cascade … whole gate green)"
    '6-4': 'ATTESTED-ALL', '7-5': 'ATTESTED-ALL', '6-13': 'ATTESTED-ALL', '9-6': 'ATTESTED-ALL',
    '4-5': 'ATTESTED-ALL',  # "18/18 GREEN on a clean run"; other runs flaked.
    '7-2': 'ATTESTED-ALL',  # "ci:local then passed 26/26" after fixes.
    # Both explicitly attest the full gate green; isolation describes an earlier failure.
    '8-2': 'ATTESTED-ALL', '8-10': 'ATTESTED-ALL',
    # GATES — hand-read; a red job was cleared only by a narrower invocation, or the run was partial:
    '4-1': 'ATTESTED-GATES',   # R2-1: test(unit) flaked; cleared by `turbo test` WITHOUT DATABASE_URL + a job re-run — no whole-gate re-run
    '7-3': 'ATTESTED-GATES',   # R2-1: "the only red … proven innocent … isolation 17/17" — cleared in isolation
    '3-2': 'ATTESTED-GATES',   # "16 jobs green + test(unit) green DB-less; member-auth integration 18/18" — no whole-gate N/N
    '4-3': 'ATTESTED-GATES', '6-8': 'ATTESTED-GATES', '4-8': 'ATTESTED-GATES',
    # Whole-entry audit, CR-14.4-1: static-only / skipped / isolated results are not ALL.
    '2-1': 'ATTESTED-GATES', '2-2': 'ATTESTED-GATES', '3-10': 'ATTESTED-GATES',
    '6-16': 'ATTESTED-GATES', '7-6': 'ATTESTED-GATES', '7-8': 'ATTESTED-GATES',
    '9-2': 'ATTESTED-GATES', '9-3': 'ATTESTED-GATES', '9-10': 'ATTESTED-GATES'}

out = []
for r in rows:
    files = subprocess.run(['git', '-C', repo, 'diff', '--name-only', r['sha'] + '^1', r['sha'], '--'] + ROOTS,
                           capture_output=True, text=True, check=True).stdout.split()
    v = {'sha': r['sha'], 'date': r['when'][:10], 'kind': r['kind'], 'key': r['key'], 'subject': r['subject'],
         'roots': len(files), 'verdict': 'n/a', 'entry': None, 'quote': None}
    if r['kind'] == 'story':
        if r['key'] in HAND:
            v['verdict'], v['entry'], v['quote'] = HAND[r['key']]
        else:
            sre = subject_re(r['key'])
            best = None
            for src, eid, t in E:
                if not sre.search(t): continue
                for m in RESULT.finditer(t):
                    q = re.sub(r'\s+', ' ', t[max(0, m.start() - 20):])
                    tr = tier(q)
                    cand = (0 if tr == 'ALL' else 1, 'ATTESTED-' + tr, eid, q)
                    if best is None or cand[0] < best[0]: best = cand
            if best:
                v['verdict'], v['entry'], v['quote'] = best[1], best[2], best[3]
            else:
                v['verdict'] = 'UN-ATTESTED'
            if r['key'] in TIER and v['verdict'].startswith('ATTESTED'):
                v['verdict'] = TIER[r['key']]
    out.append(v)

json.dump(out, open(out_path, 'w'), indent=1, ensure_ascii=False)
from collections import Counter
st = [o for o in out if o['kind'] == 'story']
print('merges', len(out), 'story', len(st), Counter(o['verdict'] for o in st), file=sys.stderr)
print('un-attested touching roots:', [o['key'] for o in st if o['verdict'] == 'UN-ATTESTED' and o['roots']], file=sys.stderr)
print('non-story touching roots:', [(o['sha'], o['key'][:30]) for o in out if o['kind'] != 'story' and o['roots']], file=sys.stderr)
for o in out:
    q = (o['quote'] or '').replace('|', '\\|')
    print(f"| `{o['sha']}` | {o['date']} | {o['key'] if o['kind']=='story' else o['kind']+': '+o['key'][:40]} | {o['roots']} | **{o['verdict']}** | {('`'+o['entry']+'`') if o['entry'] else '—'} | {q[:230]} |")
