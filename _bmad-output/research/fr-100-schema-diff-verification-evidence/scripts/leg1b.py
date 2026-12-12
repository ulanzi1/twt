#!/usr/bin/env python3
"""Story 14.4 Leg 1b — ratified local-gate attestation (ADR-0017 ledger).

One-off (kept OUT of the repo's gates). For every first-parent commit on
origin/main from the gate's own merge (eb02a532, 2026-06-16) up to the end of
2026-07-28 UTC, derive the story key and list every sprint-status ledger entry
(whole entries via entries.parse — NOT first lines only) that names that story AND mentions
`ci:local`, with a snippet around each `ci:local` mention for hand classification.

WINDOW (R2-3): the GitHub CI gap is dated in UTC — `gh api 'repos/ulanzi1/twt/actions/runs?created=2026-06-11..2026-07-28'`
returns total_count 0, and the first retained run is 2026-07-29T09:53:56Z. The cut is therefore 2026-07-29T00:00:00Z, not
IST midnight: PR #147 (60aaacfc, merged 2026-07-29T00:43+05:30 = 2026-07-28T19:13Z) is INSIDE the gap.
Usage: leg1b.py <repo> <ledger-file> <out.json>
"""
import json, re, subprocess, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from entries import parse

repo, ledger_path, out_path = sys.argv[1:4]

log = subprocess.run(
    ["git", "-C", repo, "log", "origin/main", "--first-parent", "--reverse",
     "--format=%h%x09%cI%x09%s", "eb02a532^..origin/main", "--until=2026-07-29T00:00:00Z"],
    check=True, capture_output=True, text=True).stdout.splitlines()

entries = parse(ledger_path)  # [(source, id, whole-entry text)]


def key_of(subject):
    if re.search(r"\bretrospective\b", subject, re.I) and "from ulanzi1/story/" not in subject:
        return ("retro", subject[:60])  # e.g. "Epic 6 retrospective — … (AI-6-1..6-5) confirmed" is NOT story AI-6-1
    m = re.search(r"from ulanzi1/(story|chore|docs|retro|fix)/([^\s]+)", subject)
    if m:
        kind, slug = m.groups()
        if kind == "story":
            k = re.match(r"(ai-\d+-\d+|\d+-\d+[a-z]?)", slug)
            return ("story", k.group(1) if k else slug)
        return (kind, slug)
    m = re.search(r"\bStory (\d+\.\d+[a-z]?)", subject)
    if m:
        return ("story", m.group(1).replace(".", "-"))
    m = re.search(r"\bAI-(\d+)-(\d+)", subject)
    if m:
        return ("story", f"ai-{m.group(1)}-{m.group(2)}")
    return ("other", subject[:60])


def story_res(key):
    if key.startswith("ai-"):
        a, b = key[3:].split("-")
        return [rf"\bAI-{a}-{b}\b", rf"\bai-{a}-{b}\b"]
    ep, rest = key.split("-", 1)
    return [rf"\b[Ss](?:tory|TORY) {ep}[.-]{rest}\b", rf"\b{ep}-{rest}-", rf"\bstory {ep}\.{rest}\b"]


rows = []
for line in log:
    sha, when, subject = line.split("\t", 2)
    kind, key = key_of(subject)
    hits = []
    if kind == "story":
        res = [re.compile(r) for r in story_res(key)]
        for _src, eid, e in entries:
            head = e[:400]
            if any(r.search(head) for r in res) and "ci:local" in e:
                snips = [e[max(0, m.start() - 140): m.end() + 140]
                         for m in re.finditer(r"ci:local", e)][:3]
                hits.append({"id": eid, "head": e[:200].strip(), "snips": snips})
    rows.append({"sha": sha, "when": when, "subject": subject[:160], "kind": kind, "key": key, "hits": hits})

json.dump(rows, open(out_path, "w"), indent=1, ensure_ascii=False)
print(len(rows), "commits;", sum(1 for r in rows if r["kind"] == "story"), "story;",
      sum(1 for r in rows if r["kind"] == "story" and r["hits"]), "story with >=1 ci:local entry")
