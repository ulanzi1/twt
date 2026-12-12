#!/usr/bin/env python3
"""Story 14.4 Leg 1b — ratified local-gate attestation (ADR-0017 ledger).

One-off (kept OUT of the repo's gates). For every first-parent commit on
origin/main from the gate's own merge (eb02a532, 2026-06-16) up to 2026-07-28
inclusive, derive the story key and list every sprint-status ledger entry
(`# last_updated:` comment line) that names that story AND mentions `ci:local`,
with a snippet around each `ci:local` mention for hand classification.
Usage: leg1b.py <repo> <ledger-file> <out.json>
"""
import json, re, subprocess, sys

repo, ledger_path, out_path = sys.argv[1:4]

log = subprocess.run(
    ["git", "-C", repo, "log", "origin/main", "--first-parent", "--reverse",
     "--format=%h%x09%cI%x09%s", "eb02a532^..origin/main", "--until=2026-07-29T00:00:00+05:30"],
    check=True, capture_output=True, text=True).stdout.splitlines()

entries = [l for l in open(ledger_path, encoding="utf8") if l.startswith("# last_updated: ")]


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
        for e in entries:
            head = e[:400]
            if any(r.search(head) for r in res) and "ci:local" in e:
                eid = re.match(r"# last_updated: (\S+)", e).group(1)
                snips = [e[max(0, m.start() - 140): m.end() + 140].replace("\n", " ")
                         for m in re.finditer(r"ci:local", e)][:3]
                hits.append({"id": eid, "head": e[16:200].strip(), "snips": snips})
    rows.append({"sha": sha, "when": when, "subject": subject[:160], "kind": kind, "key": key, "hits": hits})

json.dump(rows, open(out_path, "w"), indent=1, ensure_ascii=False)
print(len(rows), "commits;", sum(1 for r in rows if r["kind"] == "story"), "story;",
      sum(1 for r in rows if r["kind"] == "story" and r["hits"]), "story with >=1 ci:local entry")
