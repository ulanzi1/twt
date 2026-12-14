#!/usr/bin/env python3
"""Story 14.5 Leg 2 driver — writes leg2-replay.txt to stdout. One-off, outside the repo's gates.

Usage (from the REPO ROOT):
  python3 -I _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/leg2.py \
      > _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg2-replay.txt

Runs (all read-only — no checkout, no index change):
  1. the story's pickaxe  git log -m -i -G"'reserve'|benefit_mechanism" origin/main -- packages/domain/migrations packages/domain/seed
     (+ the same without -m, and with -E, to show what -m adds);
  2. for each candidate, the +/- diff lines that match the pickaxe regex, per parent (a merge is diffed against EACH parent,
     as `-m` does);
  3. two SUPPLEMENTARY candidate sets this story adds (the pickaxe cannot see them — see the header text): every commit that
     touched a `rule_sources.seed_globs` file, and every commit whose migrations/seed diff matches `clause_versions`;
  4. scripts/replay.ts over the union + reference trees; then the two controls (REPLAY_CONTROL=append / mutate).
"""
import json, re, subprocess, sys, datetime as dt

S = '_bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts'
PATHS = ['packages/domain/migrations', 'packages/domain/seed']
RX = r"'reserve'|benefit_mechanism"


def sh(*a, **kw):
    return subprocess.run(a, check=True, capture_output=True, text=True, **kw).stdout


def shq(a):
    return ' '.join(x if re.fullmatch(r"[\w./:=@^%-]+", x) else "'" + x.replace("'", "'\\''") + "'" for x in a)


out = []
P = out.append
tip = sh('git', 'rev-parse', '--short=8', 'origin/main').strip()
head = sh('git', 'rev-parse', '--short=8', 'HEAD').strip()
P("LEG 2 — REPLAY: today's checker on old trees — attested by nobody at the time")
P('=' * 100)
P("Story 14.5 (FR-100 benefit_mechanism tag gate — final closure). This is NOT CI history and NOT what any check reported")
P("at the time: it runs TODAY's scripts/benefit-mechanism/lib.ts (extractFromSqlInserts + validateRuleRecords) with TODAY's")
P("benefit-mechanism.yaml (v1_only: true, v1_permitted: [pool], rule_sources.tables [clause_versions],")
P("seed_globs [packages/domain/seed/niyamavali-*.sql]) over each commit's tree, read with `git ls-tree -z` + `git show")
P("<sha>:<path>` — no checkout. It replays check (a) only (rule-record tag scan); checks (b) enum and (c) snapshot column are")
P("not replayed (they read today's contracts module / the 0020 snapshot, not the old tree's).")
P('')
P(f"Regenerate (repo root):  python3 -I {S}/leg2.py > {S.rsplit('/', 1)[0]}/leg2-replay.txt")
P(f"Generated {dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} at origin/main = {tip}, HEAD = {head} (after `git fetch origin`).")
P('')

# 1. pickaxe
P('## 1. The pickaxe (the story\'s D1 command)')
cmd = ['git', 'log', '-m', '-i', f'-G{RX}', 'origin/main', '--format=%H %ad %s', '--date=iso', '--', *PATHS]
P('$ ' + shq(cmd))
pick_lines = sh(*cmd).splitlines()
seen, pick = set(), []
for ln in pick_lines:
    P('  ' + ln[:160])
    h = ln.split(' ', 1)[0]
    if h not in seen:
        seen.add(h); pick.append(h)
nom = sh('git', 'log', '-i', f'-G{RX}', 'origin/main', '--format=%H', '--', *PATHS).split()
ext = set(sh('git', 'log', '-m', '-i', '-E', f'-G{RX}', 'origin/main', '--format=%H', '--', *PATHS).split())
P(f"→ {len(pick)} distinct candidate commits with -m ({len(pick_lines)} lines); {len(set(nom))} without -m; {len(ext)} with -m -E "
  f"(same set as -m: {ext == set(pick)}).")
P(f"  -m adds the merge commits: {', '.join(h[:8] for h in pick if h not in set(nom))}")
P('')

# 2. matching lines per candidate
P('## 2. What each candidate\'s matching lines are (diff vs EACH parent, the -m view; +added / -removed lines matching the')
P("   regex case-insensitively; a merge's diff vs its first parent is the whole merged branch, so its lines repeat its")
P('   branch commit\'s). Up to 6 lines per file shown, then a count.')
rx = re.compile(RX, re.I)
for h in pick:
    parents = sh('git', 'show', '-s', '--format=%P', h).split()
    subj = sh('git', 'show', '-s', '--format=%h %ad %s', '--date=short', h).strip()[:120]
    P(f'- {subj}')
    for i, p in enumerate(parents, 1):
        diff = sh('git', 'diff', '--unified=0', p, h, '--', *PATHS)
        cur, per = None, {}
        for dl in diff.splitlines():
            if dl.startswith('+++ '):
                cur = dl[6:] if dl.startswith('+++ b/') else dl[4:]
            elif dl.startswith('--- '):
                continue
            elif dl[:1] in '+-' and rx.search(dl):
                per.setdefault(cur, []).append(dl)
        if not per:
            P(f'    vs parent {i} {p[:8]}: no matching line')
            continue
        P(f'    vs parent {i} {p[:8]}: {sum(len(v) for v in per.values())} matching line(s) in {len(per)} file(s)')
        for f, ls in per.items():
            P(f'      {f}: {len(ls)} (+{sum(1 for x in ls if x[0] == "+")} / -{sum(1 for x in ls if x[0] == "-")})')
            for x in ls[:6]:
                P('        ' + x.strip()[:150])
P('')

# 3. supplementary sets
P('## 3. Supplementary candidate sets (added by this leg; NOT the story\'s pickaxe)')
P("Why: the pickaxe finds a commit only if it adds/removes a `'reserve'` literal or the token `benefit_mechanism`. Check (a)")
P("can also go red on a tuple ADDED to an existing INSERT whose line carries neither (e.g. a new 'pool' tuple, a NULL tag, a")
P('short tuple) — so every commit that touched a seed-glob file, and every commit whose migrations/seed diff matches')
P('`clause_versions` (an INSERT header names the table), is replayed too. Still not exhaustive (e.g. an INSERT INTO a')
P('quoted/aliased table name split across lines is matched by the extractor only as check.ts would); stated, not closed.')
c1 = ['git', 'log', '-m', '--format=%H', 'origin/main', '--', 'packages/domain/seed/niyamavali-*.sql']
c2 = ['git', 'log', '-m', '-G', 'clause_versions', '--format=%H', 'origin/main', '--', *PATHS]
seed_set = list(dict.fromkeys(sh(*c1).split()))
cv_set = list(dict.fromkeys(sh(*c2).split()))
P('$ ' + shq(c1) + f'   → {len(seed_set)} commits ({len([h for h in seed_set if h not in seen])} not in the pickaxe set)')
P('$ ' + shq(c2) + f'   → {len(cv_set)} commits ({len([h for h in cv_set if h not in seen])} not in the pickaxe set)')
P('')

REF = {'030fc430': "the gate's own merge (PR #27, Story 1.16d)", '480128e3': 'ci:local introduced (PR #29)',
       '60aaacfc': 'last merge of the no-run window (PR #147, 2026-07-28T19:13Z)', tip: 'origin/main (tip)',
       head: 'HEAD (this story branch)'}
ref_full = {sh('git', 'rev-parse', k).strip(): v for k, v in REF.items()}
union = list(dict.fromkeys(pick + seed_set + cv_set + list(ref_full)))
union.sort(key=lambda h: int(sh('git', 'show', '-s', '--format=%ct', h)))


def replay(shas, env=None):
    import os
    e = dict(os.environ)
    e.pop('REPLAY_CONTROL', None)
    if env:
        e.update(env)
    res = subprocess.run(['pnpm', 'exec', 'tsx', f'{S}/replay.ts', *shas], capture_output=True, text=True, env=e)
    if res.returncode != 0:
        raise SystemExit('replay.ts failed: ' + res.stderr[-2000:])
    return [json.loads(x) for x in res.stdout.splitlines() if x.startswith('{')]


P('## 4. Replay — every candidate (pickaxe ∪ supplementary) + reference trees, oldest first')
P(f'$ pnpm exec tsx {S}/replay.ts <{len(union)} shas, listed in the table>')
rows = replay(union)
P('Sets: P = pickaxe candidate · S = touched a seed-glob file · C = diff matches clause_versions · R = reference tree')
P('Date = committer date (IST, %cI). records = rule records extracted (from migrations + from seed); tags = values seen.')
P('')
P('| Commit | Date | Sets | migrations .sql | seed files | records (mig + seed) | tags | findings |')
P('|---|---|---|---|---|---|---|---|')
errors = 0
for h, r in zip(union, rows):
    sets = ''.join(k for k, s in (('P', pick), ('S', seed_set), ('C', cv_set)) if h in s) + ('R' if h in ref_full else '')
    if 'error' in r:
        errors += 1
        P(f'| `{h[:8]}` | — | {sets} | ERROR: {r["error"][:120]} | | | | |')
        continue
    note = f' — {ref_full[h]}' if h in ref_full else ''
    tags = ', '.join(f'{k} {v}' for k, v in r['tags'].items()) or '—'
    P(f"| `{r['sha']}`{note} | {r['date'][:16]} | {sets} | {r['migrations_sql']} | {len(r['rule_source_sql'])} | "
      f"{r['records']} ({r['records_from_migrations']} + {r['records_from_rule_sources']}) | {tags} | {len(r['findings'])} |")
tot_find = sum(len(r.get('findings', [])) for r in rows)
P('')
P(f'→ {len(rows)} trees replayed; {errors} error(s); total findings {tot_find}.')
for r in rows:
    for f in r.get('findings', []):
        P('  FINDING ' + r['sha'] + ': ' + f)
nonpool = sorted({k for r in rows for k in r.get('tags', {}) if k != 'pool'})
P(f"Tag values other than 'pool' seen on any replayed tree: {nonpool or 'none'}. Records from migrations on any tree: "
  f"{sum(r.get('records_from_migrations', 0) for r in rows)}. JSON rule-source files on any tree: "
  f"{sum(r.get('rule_source_json', 0) for r in rows)}.")
P('')

# 5. controls
P('## 5. Controls (the same harness; each must produce what it says)')
P('(i) A tree whose seed yields records > 0 — see the table: the first is d405fe49 (Story 2.3, 3 records); origin/main 23.')
P("    origin/main's 23 matches the gate's own count at authoring (F1: `pnpm benefit:check` → 23 rule records, all from the seed).")
for env, shas, what in ((
        {'REPLAY_CONTROL': 'append'}, ['030fc430', tip],
        "(ii) a synthetic clause_versions tuple tagged 'reserve' appended to the tree's files (v1_only true) — expect exactly 1 finding"),
        ({'REPLAY_CONTROL': 'mutate'}, ['d405fe49', tip],
         "(iii) the first 'pool' tuple of the REAL seed flipped to 'reserve' in memory — expect exactly 1 finding naming a real clause_id")):
    P(what)
    P(f"$ REPLAY_CONTROL={env['REPLAY_CONTROL']} pnpm exec tsx {S}/replay.ts {' '.join(shas)}")
    for r in replay(shas, env):
        P('  ' + json.dumps({k: r.get(k) for k in ('sha', 'control', 'v1_only', 'records', 'tags', 'findings')},
                            ensure_ascii=False))
P('')
P("## 6. Every pickaxe-matched line that carries a quoted 'reserve' literal (any candidate, any parent)")
lit = re.compile(r"'reserve'", re.I)
hits = set()
for h in pick:
    for p in sh('git', 'show', '-s', '--format=%P', h).split():
        for dl in sh('git', 'diff', '--unified=0', p, h, '--', *PATHS).splitlines():
            if dl[:1] in '+-' and not dl.startswith(('+++', '---')) and lit.search(dl):
                hits.add(dl.strip()[:150])
for x in sorted(hits):
    P('  ' + x)
P(f"→ {len(hits)} distinct line(s). Every other pickaxe match is a column list, a comment, a snapshot-JSON key or the")
P('  column DDL (section 2).')
P('')
P("## 7. F9's red (5f0ad6d4) is a seed-records.test.ts PIN red — this leg does not replay that test")
P('Facts only: the pin the old tree carried, and the count today\'s extractor gives on the same tree.')
for s in ('eb462e5c', '72302d14', '5f0ad6d4'):
    pin = re.search(r"expect\(records\)\.toHaveLength\((\d+)\)",
                    sh('git', 'show', f'{s}:scripts/benefit-mechanism/seed-records.test.ts'))
    n = next(r['records'] for r in replay([s]))
    P(f"  {s}: seed-records.test.ts expects toHaveLength({pin.group(1) if pin else '?'}); today's extractor on that tree: {n}"
      f"{'  ← stale pin' if pin and int(pin.group(1)) != n else ''}")
stale = sh('git', 'rev-list', '--reverse', '72302d14', '^eb462e5c^').split()
P(f"  commits carrying the stale pin (`git rev-list 72302d14 ^eb462e5c^`, {len(stale)}): " + ' '.join(x[:8] for x in stale))
P('  (Whether any GitHub run had one of these as its head is Leg 1\'s question — see leg1-summary.md.)')
P('')
P('## 8. What this leg can NOT see')
P('- What ran at the time: the checker of 2026-06..12 is not replayed; neither CI nor ci:local output is reconstructed.')
P('- Runtime writes (API publish, amend, split/merge, pool spawn), `.ts` writers (scripts/seed-placeholder-tc.ts),')
P('  clause_drafts and pools rows, and SQL forms the extractor does not parse (INSERT without a column list, INSERT … SELECT,')
P('  dynamic EXECUTE) — the story\'s F2 / F3. Zero findings here means: today\'s check (a) finds nothing in these trees.')
P('- Trees between candidates are not replayed; the supplementary sets (section 3) narrow, but do not close, that argument.')
print('\n'.join(out))
