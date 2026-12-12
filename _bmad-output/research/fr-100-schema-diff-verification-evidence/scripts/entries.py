"""Parse BOTH newest-first ledgers of sprint-status.yaml into whole entries.

(1) the top comment ledger: an entry is a `# last_updated: <id> (...)` line plus every following
    `#   …` continuation line (entries can span 20+ lines);
(2) the folded YAML list under `last_updated: >-`: one `  <id> (...)` line per entry.
Returns [(source, id, text)] with continuation lines joined by single spaces.
"""
import re


def parse(path):
    lines = open(path, encoding="utf8").read().split("\n")
    out, cur = [], None
    for ln in lines:
        if ln.startswith("# last_updated: "):
            if cur: out.append(cur)
            body = ln[len("# last_updated: "):]
            cur = ["comment", body.split(" ", 1)[0], body]
        elif cur and re.match(r"^#\s{2,}\S", ln):
            cur[2] += " " + ln.lstrip("#").strip()
        else:
            if cur: out.append(cur); cur = None
    if cur: out.append(cur)
    i = lines.index("last_updated: >-")
    for ln in lines[i + 1:]:
        if not ln.startswith("  "): break
        body = ln.strip()
        out.append(["folded", body.split(" ", 1)[0], body])
    return [tuple(x) for x in out]


def subject_re(key):
    """An entry is ABOUT story `key` iff its leading parenthetical names it."""
    if key.startswith("ai-"):
        a, b = key[3:].split("-")
        return re.compile(rf"^\S+ \(\s*(?:story |Story |STORY )?(?:AI|ai)-{a}-{b}\b")
    ep, rest = key.split("-", 1)
    # "(story 6-10 …", "(Story 2.3 …", "(STORY 13.3f …" — and the bare row-key form "(10-6-bulk-operations-…:"
    return re.compile(rf"^\S+ \(\s*(?:(?:story|Story|STORY) {ep}[.-]{rest}\b|{ep}-{rest}[-:])")
