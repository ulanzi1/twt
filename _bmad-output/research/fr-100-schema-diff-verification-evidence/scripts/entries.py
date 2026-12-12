"""Parse BOTH newest-first ledgers of sprint-status.yaml into whole entries.

(1) the top comment ledger: an entry is a `# last_updated: <id> (...)` line plus every following
    `#   …` continuation line (entries can span 20+ lines);
(2) the folded YAML list under `last_updated: >-`: one `  <id> (...)` line per entry.
Returns [(source, id, text)] with continuation lines joined by single spaces.
"""
import re


# An entry starts at `# last_updated: <id> (...)` OR — the one deviation in the file, 2026-07-28c — a bare
# `# <date-id> (...)` with a single space and no `last_updated:` prefix (R2-2: the old parser skipped it, and so
# reported story 9-10 UN-ATTESTED). A continuation is ANY following `#` comment line with text, not only the
# `#   …` (2+ spaces) form — and a BARE `#` paragraph-break line (R3-2: 44 entries have one; stopping there dropped the
# rest of the entry, ~5,990 lines). ~200 entries carry single-space `# …` continuation lines.
ENTRY_START = re.compile(r"^# last_updated: |^# \d{4}-\d{2}-\d{2}[a-z]* \(")
CONTINUATION = re.compile(r"^#(?:\s+\S|\s*$)")


def parse(path):
    lines = open(path, encoding="utf8").read().split("\n")
    out, cur = [], None
    for ln in lines:
        m = ENTRY_START.match(ln)
        if m:
            if cur: out.append(cur)
            body = ln[2:]
            if body.startswith("last_updated: "): body = body[len("last_updated: "):]
            cur = ["comment", body.split(" ", 1)[0], body]
        elif cur and CONTINUATION.match(ln):
            cur[2] += " " + ln.lstrip("#").strip()  # a bare `#` adds only a space
        else:
            if cur: out.append(cur); cur = None
    if cur: out.append(cur)
    if "last_updated: >-" not in lines:
        raise SystemExit("entries.py: the folded ledger marker `last_updated: >-` is missing from " + path)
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
