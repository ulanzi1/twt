#!/usr/bin/env python3
"""Story 14.4 §1(a) — does any migration split `CREATE TABLE` from its table name across lines? (R3-6c)
One-off, outside the repo's gates.  Usage (repo root): python3 -I <this file>

Strips `--` SQL line comments, then for EVERY `CREATE [UNLOGGED|TEMP[ORARY]] TABLE` token checks that `[IF NOT EXISTS] [schema.]name`
follows with no newline in between. The earlier check was `grep -E '^\\s*CREATE\\s+TABLE\\s*$'` (→ 0), which misses a split after
`IF NOT EXISTS` or after a schema qualifier, and `CREATE⏎TABLE`. Prints the counts; exit 1 if any occurrence is split.
"""
import glob, re, sys

START = re.compile(r'\bCREATE\s+(?:UNLOGGED\s+|TEMP(?:ORARY)?\s+)?TABLE\b', re.I)
FULL = re.compile(r'\bCREATE[ \t]+(?:UNLOGGED[ \t]+|TEMP(?:ORARY)?[ \t]+)?TABLE[ \t]+(?:IF[ \t]+NOT[ \t]+EXISTS[ \t]+)?'
                  r'(?:"?[A-Za-z_]\w*"?\.)?"?[A-Za-z_]\w*"?', re.I)
files = sorted(glob.glob('packages/domain/migrations/*.sql'))
total, split = 0, []
for f in files:
    text = re.sub(r'--[^\n]*', '', open(f, encoding='utf8').read())
    for m in START.finditer(text):
        total += 1
        if not FULL.match(text, m.start()):
            split.append((f, text[m.start():m.start() + 60].replace('\n', '\\n')))
print(f'{len(files)} migration files; {total} CREATE TABLE occurrences (SQL comments stripped); {len(split)} split across lines')
for s in split: print(' ', s)
sys.exit(1 if split else 0)
