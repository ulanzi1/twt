#!/usr/bin/env python3
"""Apply one mutant at a time to a target file, run a vitest file, record which tests fail, restore.
Usage: run_mutants.py <repo> <mutants.json>   — mutants.json: [{"id","file","old","new","test"}]
The original bytes are restored after EVERY mutant (and on any error), then verified byte-identical."""
import json, re, subprocess, sys
repo, spec = sys.argv[1:3]
muts = json.load(open(spec))
for m in muts:
    path = f"{repo}/{m['file']}"
    orig = open(path, 'rb').read()
    src = orig.decode()
    assert src.count(m['old']) == 1, f"{m['id']}: old string occurs {src.count(m['old'])}x"
    try:
        open(path, 'w').write(src.replace(m['old'], m['new']))
        p = subprocess.run(['pnpm', 'exec', 'vitest', 'run', m['test']], cwd=repo, capture_output=True, text=True)
        out = re.sub(r'\x1b\[[0-9;]*m', '', p.stdout + p.stderr)
        failed = sorted(set(re.findall(r'FAIL\s+\S+ > (.+)', out)))
        tally = re.findall(r'Tests\s+(.+)', out)
        print(f"[{m['id']}] exit={p.returncode} {tally[-1] if tally else '?'}")
        for f in failed: print(f"     RED: {f.strip()[:150]}")
    finally:
        open(path, 'wb').write(orig)
    assert open(path, 'rb').read() == orig, f"{m['id']}: restore FAILED"
print("all mutants restored byte-identical")
