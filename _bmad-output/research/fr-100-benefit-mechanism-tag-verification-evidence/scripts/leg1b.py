#!/usr/bin/env python3
"""Story 14.5 Leg 1b — 14.4's ledger-attestation table, with ONE more question per row: does the cited ledger entry NAME
the benefit-mechanism job? One-off, outside the repo's gates. Writes the evidence markdown to stdout.

Usage (repo root):  python3 -I <this file> <scratch-dir> > <evidence>/leg1b-ledger-attestation.md

Steps (all read-only):
 1. Re-run Story 14.4's own pipeline UNCHANGED (its scripts are imported/run, never edited):
      git show 33236f01:_bmad-output/implementation-artifacts/sprint-status.yaml > <scratch>/ledger.yaml
      python3 -I $S4/leg1b.py . <scratch>/ledger.yaml <scratch>/rows.json
      python3 -I $S4/final.py . <scratch>/ledger.yaml <scratch>/rows.json <scratch>/out.json > <scratch>/rows.md
    and REQUIRE rows.md to equal 14.4's committed table byte-for-byte (else stop: the verdicts below would not be 14.4's).
 2. For every row from the benefit-mechanism gate's own merge (030fc430, PR #27) to the end of 2026-07-28 UTC — i.e. 14.4's
    134 rows minus `eb02a532` (PR #26, Story 1.16c, merged before this gate existed) — carry 14.4's verdict UNCHANGED.
 3. Locate the WHOLE ledger entry each ATTESTED-GATES / AMBIGUOUS verdict came from: for classifier rows, by re-running
    final.py's own selection (same regex, same `tier`, same order) and asserting the (entry id, quote) equals out.json's;
    for 14.4's HAND rows, every entry with the hand-cited id whose leading parenthetical names the story and which mentions
    `ci:local` (all are shown if more than one).
 4. Mark *names this job* iff that entry's words contain `benefit-mechanism`, `benefit:check` or `benefit:test`
    (case-insensitive); else *does not*. The words around each mention are quoted. Nothing is inferred from a count.
 5. ATTESTED-ALL rows: attest this job BY RULE (a whole-gate green `ci:local` run includes the `benefit-mechanism` job),
    checked per merge: `scripts/ci-local.sh` at that merge contains `run "benefit-mechanism"`.
 6. The three 2026-07-30 PRs (14.4's addendum) — same question on the entries 14.4 cites.
 7. Every cited entry's text is checked to occur unchanged in today's sprint-status.yaml (HEAD).
"""
import json, os, re, subprocess, sys
sys.dont_write_bytecode = True  # never leave __pycache__ in 14.4's folder

S4 = '_bmad-output/research/fr-100-schema-diff-verification-evidence/scripts'
T4 = '_bmad-output/research/fr-100-schema-diff-verification-evidence/leg1b-ledger-attestation.md'
sys.path.insert(0, S4)
from entries import parse, subject_re  # noqa: E402  (14.4's, unchanged)
from attestation import tier  # noqa: E402

X = os.path.abspath(sys.argv[1])
os.makedirs(X, exist_ok=True)


def sh(*a, **kw):
    return subprocess.run(a, check=True, capture_output=True, text=True, **kw).stdout


# 1. 14.4's pipeline, unchanged, and the byte-for-byte check
open(f'{X}/ledger.yaml', 'w', encoding='utf8').write(
    sh('git', 'show', '33236f01:_bmad-output/implementation-artifacts/sprint-status.yaml'))
sh('python3', '-I', '-B', f'{S4}/leg1b.py', '.', f'{X}/ledger.yaml', f'{X}/rows.json')
rows_md = sh('python3', '-I', '-B', f'{S4}/final.py', '.', f'{X}/ledger.yaml', f'{X}/rows.json', f'{X}/out.json')
t44 = open(T4, encoding='utf8').read().split('\n')
start = next(i for i, l in enumerate(t44) if l.startswith('| `eb02a532`'))
table44 = '\n'.join(t44[start:start + 134]) + '\n'
if rows_md != table44:
    raise SystemExit("14.4's pipeline no longer reproduces its committed table — stop")
out = json.load(open(f'{X}/out.json', encoding='utf8'))
assert len(out) == 134 and out[0]['sha'] == 'eb02a532' and out[1]['sha'] == '030fc430'
window = out[1:]

E = parse(f'{X}/ledger.yaml')
E_today = {t for _, _, t in parse('_bmad-output/implementation-artifacts/sprint-status.yaml')}

# final.py's RESULT regex and HAND table — copied verbatim from final.py (the selection is re-checked against out.json)
RESULT = re.compile(
    r"ci:local[^;]{0,200}?(PASSED|passed|GREEN|green|\b\d+/\d+\b|exit 0)"
    r"|(GREEN|green|PASSED)[^.;]{0,60}?ci:local"
    r"|Merge gate: all \d+ static[^.;]{0,120}?(GREEN|green)"
    r"|Green: [^.]{0,200}; ci:local\.")
src44 = open(f'{S4}/final.py', encoding='utf8').read()
HAND_KEYS = set(re.findall(r"^\s+'([\w-]+)': \('", src44, re.M)) | {'1-16c', '1-16d', '1-17'}

NAME = re.compile(r'benefit-mechanism|benefit:check|benefit:test', re.I)

# HAND READ (2026-12-14) of every row the mechanical test marks "names this job": WHERE in the entry the name sits. It does
# not change the mark (the spec's test is "mentions"); it stops a reader taking a mention for a reported result. The
# script asserts this table covers exactly the rows marked "names this job".
WHERE = {
    '4-2': 'inside the ci:local result: "pnpm ci:local 17/17 static gates GREEN (incl. benefit-mechanism/domain-invariants/'
           'member-state-invariant)" (also a separate "benefit:check GREEN with teeth (12 records, every pool)")',
    '4-3': 'NOT inside the ci:local result: separate "benefit:check GREEN with teeth (14 records, every pool)" and '
           '"benefit:test 48/48", then "pnpm ci:local 17/17 gates GREEN" with no job list',
    '4-4': 'inside the ci:local result: "pnpm ci:local 17/18 jobs GREEN incl integration-tests/benefit-mechanism" '
           '(also separate "benefit:check GREEN with teeth (20 records, all pool)", "benefit:test 48/48")',
    '5-5': 'inside the ci:local result: "Merge gate pnpm ci:local: all 18 static/structural/determinism gates GREEN (… '
           'microcopy/benefit-mechanism/tokens-theme)"',
    '5-6': 'inside the ci:local result: "Merge gate pnpm ci:local (DB :5433): all 18 static/structural/determinism gates '
           'GREEN (… microcopy/benefit-mechanism/tokens-theme)"',
    '5-7': 'inside the ci:local result: "Merge gate pnpm ci:local (DB :5433): all 19 static/structural/determinism/'
           'integration gates GREEN (… schema-diff/benefit-mechanism/microcopy …)"',
    '6-7': 'inside the ci:local result: "`pnpm ci:local` (DATABASE_URL :5433): EVERY invariant gate green (… crypto/tokens/'
           'microcopy/benefit-mechanism/contracts-determinism …)"',
    '7-1': 'NOT a result for this job: "pool-support-category-invariant (no-death-branch, twin of benefit-mechanism, …)" '
           'names ANOTHER gate by analogy; the ci:local result ("ALL 24 structural/determinism gates GREEN incl. the two new '
           'pool gates") does not list benefit-mechanism',
}


def selected_entry(key):
    """final.py's selection, returning the whole entry (index, id, text, quote)."""
    sre, best = subject_re(key), None
    for idx, (src, eid, t) in enumerate(E):
        if not sre.search(t):
            continue
        for m in RESULT.finditer(t):
            q = re.sub(r'\s+', ' ', t[max(0, m.start() - 20):])
            tr = tier(q)
            cand = (0 if tr == 'ALL' else 1, idx, eid, t, q)
            if best is None or cand[0] < best[0]:
                best = cand
    return best


def hand_entries(key, eid):
    sre = subject_re(key)
    return [(idx, e, t) for idx, (src, e, t) in enumerate(E) if e == eid and sre.search(t) and 'ci:local' in t]


def mentions(t):
    return [re.sub(r'\s+', ' ', t[max(0, m.start() - 90): m.end() + 90]).strip() for m in NAME.finditer(t)]


BM_ROOTS = ['packages/domain/migrations', 'packages/domain/seed', 'benefit-mechanism.yaml', 'scripts/benefit-mechanism',
            'packages/contracts/src/rules/benefit-mechanism.ts']
res = []
for o in window:
    files = sh('git', 'diff', '--name-only', o['sha'] + '^1', o['sha'], '--', *BM_ROOTS).split('\n')
    files = [f for f in files if f]
    try:
        cil = 'run "benefit-mechanism"' in sh('git', 'show', f"{o['sha']}:scripts/ci-local.sh")
    except subprocess.CalledProcessError:
        cil = None  # ci-local.sh does not exist at this merge
    r = {**o, 'bm_inputs': len(files), 'cilocal_has_bm': cil, 'entries': [], 'names': None}
    if o['verdict'] in ('ATTESTED-GATES', 'AMBIGUOUS'):
        if o['key'] in HAND_KEYS:
            ents = hand_entries(o['key'], o['entry'])
            assert ents, (o['key'], o['entry'])
            r['how'] = f"14.4 HAND row — every entry `{o['entry']}` about {o['key']} that mentions ci:local ({len(ents)})"
            r['entries'] = [(idx, e, t) for idx, e, t in ents]
        else:
            b = selected_entry(o['key'])
            assert b and b[2] == o['entry'] and b[4] == o['quote'], ('selection mismatch', o['key'])
            r['how'] = "final.py's own selection (re-run; entry id + quote equal 14.4's out.json)"
            r['entries'] = [(b[1], b[2], b[3])]
        per = [bool(mentions(t)) for _, _, t in r['entries']]
        r['names'] = 'names this job' if all(per) else ('does not' if not any(per) else 'MIXED (see entries)')
        r['in_today'] = all(t in E_today for _, _, t in r['entries'])
    elif o['verdict'] == 'UN-ATTESTED' and o['entry']:
        # every entry with the hand-cited id about the story (with or without `ci:local` — 14.4's 3-6b quote is from the
        # dev-story entry, which has no `ci:local`; the create-story entry with that id has one, as a plan line)
        ents = [(idx, e, t) for idx, (s, e, t) in enumerate(E) if e == o['entry'] and subject_re(o['key']).search(t)]
        r['entries'] = ents
        r['in_today'] = all(t in E_today for _, _, t in ents)
    res.append(r)

# 6. addendum — the three 2026-07-30 PRs (14.4 cites these entry ids)
ADD = [(151, '10-4', ['2026-07-30a']), (153, '10-5', ['2026-07-30d', '2026-07-30e']),
       (154, '10-6', ['2026-07-30g', '2026-07-30h'])]
add = []
for pr, key, ids in ADD:
    sre = subject_re(key)
    ents = [(idx, e, t) for idx, (s, e, t) in enumerate(E) if e in ids and sre.search(t)]
    assert {e for _, e, _ in ents} == set(ids), (pr, ids, [e for _, e, _ in ents])
    per = {e: bool(mentions(t)) for _, e, t in ents}
    add.append({'pr': pr, 'key': key, 'ids': ids, 'entries': ents, 'per': per,
                'in_today': all(t in E_today for _, _, t in ents)})

# ── output ───────────────────────────────────────────────────────────────────
from collections import Counter, defaultdict
P = print
st = [r for r in res if r['kind'] == 'story']
named = {r['key'] for r in st if r['names'] == 'names this job'}
assert named == set(WHERE), ('WHERE table out of date', sorted(named ^ set(WHERE)))
in_result = sorted(k for k, v in WHERE.items() if v.startswith('inside'))
standalone = ['4-3']  # hand-read reported benefit:check / benefit:test results, outside the ci:local result
mention_only = sorted(named - set(in_result) - set(standalone))
assert mention_only == ['7-1'], ('re-read newly named entries before classifying attestations', mention_only)
P('# Leg 1b — ratified local-gate attestation (ADR-0017 ledger) for the `benefit-mechanism` job, per merge')
P('')
P('Story 14.5, generated from Story 14.4\'s Leg 1b (`fr-100-schema-diff-verification-evidence/leg1b-ledger-attestation.md`).')
P('**Developer-attested, not provider-attested** (ADR-0017 Consequences). Verdicts are **14.4\'s, carried unchanged** — this')
P('file adds ONE question per row and decides nothing else.')
P('')
P('Regenerate (repo root): `python3 -I _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/leg1b.py '
  '<scratch-dir> > _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1b-ledger-attestation.md`')
P(f'(origin/main at generation: `{sh("git", "rev-parse", "--short=8", "origin/main").strip()}`; the ledger read is '
  '`sprint-status.yaml` at `33236f01`, the same as 14.4.)')
P('')
P('**Method.** (1) 14.4\'s pipeline (`leg1b.py` → `final.py`, its scripts imported/run unchanged) is re-run and its output is')
P('required to equal 14.4\'s committed 134-row table **byte-for-byte** — it does. (2) The window here starts at this gate\'s own')
P('merge, `030fc430` (PR #27, Story 1.16d, 2026-06-16 15:19 IST), so 14.4\'s first row `eb02a532` (PR #26, Story 1.16c, 13:29 IST')
P('the same day — merged before this gate existed) is dropped: **133 merges**, to the end of **2026-07-28 UTC**. (3) For every')
P('ATTESTED-GATES / AMBIGUOUS row the WHOLE ledger entry the verdict came from is re-read (classifier rows: final.py\'s own')
P('selection re-run and asserted equal to its output; 14.4 HAND rows: every entry with the hand-cited id that is about the')
P('story and mentions `ci:local`). It is marked **names this job** iff its words contain `benefit-mechanism`, `benefit:check`')
P('or `benefit:test` (case-insensitive), else **does not** — the words are quoted; nothing is inferred. ⚠ "Names this job" says')
P('the entry NAMES it; read the quote for whether it names it as green in the reported run.')
P('')
P('**Rule for ATTESTED-ALL.** An ATTESTED-ALL entry reports a whole-gate green `ci:local` run; `scripts/ci-local.sh` runs')
P('`run "benefit-mechanism" "pnpm benefit:test && pnpm benefit:check"` — so ATTESTED-ALL attests this job too, as a rule, '
  'not because the entry names it.')
cil_all = [r for r in res if r['verdict'] == 'ATTESTED-ALL']
P(f'Checked per merge: `ci-local.sh` at the merge contains that line for {sum(1 for r in cil_all if r["cilocal_has_bm"])}/'
  f'{len(cil_all)} ATTESTED-ALL merges (and for {sum(1 for r in res if r["cilocal_has_bm"])}/{len(res)} merges in the window; '
  f'absent at: {", ".join(r["sha"] for r in res if not r["cilocal_has_bm"]) or "none"} — the file does not exist before #29).')
P('')
P('**BACK rows (PR #27 `030fc430` Story 1.16d, PR #28 `e34d9a8a` Story 1.17)** predate `ci:local` (PR #29, `480128e3`). 14.4')
P('marks them BACK ("ADR-0017 §3 back-attests"), and 14.4-N2 records that ADR-0017 §3 cites ledger entries (`2026-06-17a`,')
P('`2026-06-17b`) that do not hold what it cites. Both are carried as they stand — not re-decided here.')
P('')
# counts
cnt = Counter(r['verdict'] for r in st)
P(f"**Totals (133 merges; {len(st)} story merges):** " + ' · '.join(f'{k} {v}' for k, v in sorted(cnt.items(), key=lambda x: -x[1]))
  + f" (= {len(st)}); n/a {sum(1 for r in res if r['kind'] != 'story')}.")
nm = defaultdict(Counter)
for r in st:
    if r['names']:
        nm[r['verdict']][r['names']] += 1
for v in ('ATTESTED-GATES', 'AMBIGUOUS'):
    P(f"- **{v}** — {cnt[v]} story merges: " + ' · '.join(f'*{k}* {n}' for k, n in nm[v].items()))
P(f"  - Of the {len(named)} that *name this job*, hand-read (column \"where\"): the name sits INSIDE the reported `ci:local` "
  f"result for {len(in_result)} ({', '.join(in_result)}); NOT inside it for {len(named) - len(in_result)} "
  f"({', '.join(sorted(set(WHERE) - set(in_result)))}) — see the words below. The mark stays the spec's mechanical one.")
P(f"- **ATTESTED-ALL** — {cnt['ATTESTED-ALL']}: attests this job by the rule above (not by naming it).")
attested = cnt['ATTESTED-ALL'] + len(in_result) + len(standalone)
P(f"- **Supported attestations: {attested}** — {cnt['ATTESTED-ALL']} whole-gate results + {len(in_result)} named ci:local "
  f"results + {len(standalone)} standalone result (4-3). **{len(st) - attested - cnt['BACK']} do not attest this job; "
  f"{cnt['BACK']} BACK rows remain separate.** 7-1 names another gate's twin, not a result for this job; its mechanical "
  '"names this job" mark is not an attestation.')
P(f"- **UN-ATTESTED** {cnt['UN-ATTESTED']} · **BACK** {cnt['BACK']} — no attestation of this job (BACK as 14.4 states it).")
un_bm = [r for r in st if r['verdict'] in ('UN-ATTESTED', 'AMBIGUOUS') and r['bm_inputs']]
na_bm = [r for r in res if r['kind'] != 'story' and r['bm_inputs']]
gates_no = [r for r in st if r['names'] == 'does not' and r['bm_inputs']]
P(f"- Merges that changed a **benefit-mechanism input** (first-parent diff over {', '.join('`'+x+'`' for x in BM_ROOTS)}) "
  f"with NO attestation of this job (UN-ATTESTED / AMBIGUOUS): {', '.join(r['key']+' ('+str(r['bm_inputs'])+')' for r in un_bm) or 'none'}; "
  f"non-story (n/a) merges that changed one: {', '.join(r['sha']+' '+r['key'][:30]+' ('+str(r['bm_inputs'])+')' for r in na_bm) or 'none'}; "
  f"ATTESTED-GATES rows that *do not* name this job and changed one: {', '.join(r['key']+' ('+str(r['bm_inputs'])+')' for r in gates_no) or 'none'}; "
  f"ATTESTED-GATES rows that name it but NOT in the ci:local result and changed one: "
  f"{', '.join(r['key']+' ('+str(r['bm_inputs'])+')' for r in st if r['key'] in set(WHERE) - set(in_result) and r['bm_inputs']) or 'none'}. "
  'For the first three groups and 7-1 the ledger does not attest this job, and its evidence is Leg 2 (replay) alone; '
  '4-3 separately reports `benefit:check` / `benefit:test` results and counts as a standalone attestation, not a named ci:local result.')
P(f"- Every cited entry's text occurs unchanged in today's `sprint-status.yaml`: "
  f"{all(r.get('in_today', True) for r in res) and all(a['in_today'] for a in add)}.")
P('')
P('The date column is the **IST** commit date (14.4\'s); the window is cut in UTC. "BM inputs" = files changed under the paths above')
P('(this gate\'s inputs — NOT 14.4\'s schema-diff scan roots).')
P('')
P('| Merge (first parent) | Date | Story / kind | BM inputs changed | Verdict (14.4) | Ledger entry | This job |')
P('|---|---|---|---|---|---|---|')
for r in res:
    who = r['key'] if r['kind'] == 'story' else f"{r['kind']}: {r['key'][:40]}"
    if r['verdict'] == 'ATTESTED-ALL':
        job = 'attests by rule (whole-gate green; ci-local.sh runs it)' + ('' if r['cilocal_has_bm'] else ' ⚠ ci-local.sh lacks it')
    elif r['names'] == 'names this job':
        job = f"**names this job** — {'in the ci:local result' if r['key'] in in_result else 'NOT in the ci:local result'}"
    elif r['names']:
        job = f"**{r['names']}**"
    elif r['verdict'] == 'UN-ATTESTED' and r['entries'] and any(mentions(t) for _, _, t in r['entries']):
        job = 'no attestation (14.4: UN-ATTESTED) — its entry names the job without a ci:local result; see below'
    else:
        job = '—'
    P(f"| `{r['sha']}` | {r['date']} | {who} | {r['bm_inputs']} | **{r['verdict']}** | "
      f"{('`'+r['entry']+'`') if r['entry'] else '—'} | {job} |")
P('')
P('## The words — every ATTESTED-GATES / AMBIGUOUS row (and UN-ATTESTED rows whose entry names the job)')
P('')
P('Each mention of `benefit-mechanism` / `benefit:check` / `benefit:test` in the cited entry, with ~90 characters either side.')
P('"(no mention)" = the whole entry was searched and none occurs. Entry index = position in `entries.parse(ledger)` (ids are not unique).')
P('')
for r in res:
    if not r['entries'] or (r['verdict'] == 'UN-ATTESTED' and not any(mentions(t) for _, _, t in r['entries'])):
        continue
    P(f"### `{r['sha']}` {r['key']} — {r['verdict']} — {r['names'] or 'no attestation'}")
    if r.get('how'):
        P(f"Entry located by: {r['how']}.")
    if r['key'] in WHERE:
        P(f"Where (hand-read): {WHERE[r['key']]}.")
    for idx, eid, t in r['entries']:
        ms = mentions(t)
        P(f"- entry #{idx} `{eid}` ({len(t)} chars) — {'**names this job**' if ms else '**does not** (no mention)'}")
        for m in ms:
            P(f"  - …{m}…")
    P('')
P('## Addendum — the three PRs merged 2026-07-30 with no CI run (ADR-0017 still in force) — separately labelled')
P('')
P('Outside the 2026-06-16 … 07-28 window; 14.4\'s verdicts (all ATTESTED-GATES) carried unchanged; the same question asked of the')
P('entries 14.4 cites for each.')
P('')
P('| PR | Story | Verdict (14.4) | Entries | This job |')
P('|---|---|---|---|---|')
for a in add:
    vals = list(a['per'].values())
    j = 'names this job' if all(vals) else ('does not' if not any(vals) else 'names this job in ' +
                                             ', '.join(f'`{e}`' for e, v in a['per'].items() if v) + ' only')
    P(f"| #{a['pr']} | {a['key']} | **ATTESTED-GATES** | {', '.join('`'+i+'`' for i in a['ids'])} | **{j}** |")
P('')
for a in add:
    for idx, eid, t in a['entries']:
        ms = mentions(t)
        P(f"- #{a['pr']} entry #{idx} `{eid}` — {'**names this job**' if ms else '**does not** (no mention)'}")
        for m in ms:
            P(f"  - …{m}…")
