#!/usr/bin/env python3
"""Leg 1b final table. Usage: final.py <repo> <ledger> > leg1b.md

Verdicts (per merge on origin/main's first-parent line, 2026-06-16 .. 2026-07-28):
  GREEN    an entry about the story reports a ci:local run with every job green
  PARTIAL  an entry reports ci:local with the static / invariant gates green (schema-diff is one)
           and a NAMED red elsewhere that the entry calls a flake / pre-existing
  BACK     merged before ci:local existed; ADR-0017 §3 back-attests it (see the finding on the cited entry)
  UN-ATTESTED  no entry about the story reports a ci:local result (a plan line "Merge gate: pnpm ci:local"
           is NOT a result). Never inferred.
  n/a      not a story (docs / chore / retro / ratification merge) — ADR-0017 §4 binds stories.
Plus: did the merge change a file under the gate's scan roots? (first-parent diff)
"""
import json, re, subprocess, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from entries import parse, subject_re

repo, ledger = sys.argv[1:3]
E = parse(ledger)
rows = json.load(open(__file__.rsplit('/', 1)[0] + '/rows.json'))
ROOTS = ['packages/domain/migrations', 'apps/api/src', 'packages/contracts/src', 'fr-100-non-add.yaml']

RESULT = re.compile(
    r"ci:local[^;]{0,200}?(PASSED|passed|GREEN|green|\b\d+/\d+\b|exit 0)"
    r"|(GREEN|green|PASSED)[^.;]{0,60}?ci:local"
    r"|Merge gate: all \d+ static[^.;]{0,120}?(GREEN|green)"
    r"|Green: [^.]{0,200}; ci:local\.")
def tier(q):
    """ALL = the reported run had every job green; GATES = the static/invariant gates (schema-diff among them)
    green and a NAMED red elsewhere in that run. A flake on an EARLIER run then a full green run = ALL."""
    for a, b in re.findall(r"\b(\d+)/(\d+)\b", q[:200]):
        if a != b and int(b) > 10: return 'GATES'
    if re.search(r"(PASSED|ALL \d+ jobs|all \d+ jobs green|\b(\d+)/\2\b|GREEN \(all \d+|28 jobs green)", q[:160]) and not re.search(r"\b(except|EXCEPT|lone|ONLY (fai|red|monorepo)|sole red|only red|only failure|the ONLY)\b", q[:220]):
        return 'ALL'
    if re.search(r"(static|structural|invariant|gate)[^.;]{0,40}(GREEN|green)", q[:220]): return 'GATES'
    return 'ALL' if re.search(r"reconciled GREEN|merge gate GREEN|ci:local GREEN|ci:local green \d+/\d+", q[:160]) else 'GATES'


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
TIER = {'6-4': 'ATTESTED-ALL', '7-5': 'ATTESTED-ALL', '6-13': 'ATTESTED-ALL', '9-6': 'ATTESTED-ALL',
        '4-3': 'ATTESTED-GATES', '6-8': 'ATTESTED-GATES', '4-8': 'ATTESTED-GATES'}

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
                    q = re.sub(r'\s+', ' ', t[max(0, m.start() - 20): m.end() + 200])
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

json.dump(out, open(__file__.rsplit('/', 1)[0] + '/leg1b.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
st = [o for o in out if o['kind'] == 'story']
print('merges', len(out), 'story', len(st), Counter(o['verdict'] for o in st), file=sys.stderr)
print('un-attested touching roots:', [o['key'] for o in st if o['verdict'] == 'UN-ATTESTED' and o['roots']], file=sys.stderr)
print('non-story touching roots:', [(o['sha'], o['key'][:30]) for o in out if o['kind'] != 'story' and o['roots']], file=sys.stderr)
for o in out:
    q = (o['quote'] or '').replace('|', '\\|')
    print(f"| `{o['sha']}` | {o['date']} | {o['key'] if o['kind']=='story' else o['kind']+': '+o['key'][:40]} | {o['roots']} | **{o['verdict']}** | {('`'+o['entry']+'`') if o['entry'] else '—'} | {q[:230]} |")
