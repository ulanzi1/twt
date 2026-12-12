#!/usr/bin/env python3
"""Leg 1 analysis over the cached runs/jobs (fetch_leg1.py). Per run: the `schema-diff` job's conclusion on
EVERY attempt (jobs?filter=all returns all attempts), and on the run's LATEST attempt (what a merge saw)."""
import json, os
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
runs = json.load(open(os.path.join(HERE, "runs.json")))
rows = []
for r in runs:
    jobs = json.load(open(os.path.join(HERE, "jobs", f"{r['id']}.json")))
    sd = [j for j in jobs if j["name"].startswith("schema-diff")]
    latest = max((j["run_attempt"] for j in jobs), default=r["run_attempt"])
    sd_latest = [j for j in sd if j["run_attempt"] == latest]
    rows.append({**r, "n_jobs": len(jobs), "sd_names": sorted({j["name"] for j in sd}),
                 "sd_all": [(j["run_attempt"], j["conclusion"]) for j in sd],
                 "sd_latest": sd_latest[0]["conclusion"] if sd_latest else ("NO-SCHEMA-DIFF-JOB" if jobs else "NO-JOBS"),
                 "sd_url": sd_latest[0]["html_url"] if sd_latest else None})
json.dump(rows, open(os.path.join(HERE, "leg1_rows.json"), "w"), indent=1)

print("runs", len(rows), "first", min(r["created_at"] for r in rows), "last", max(r["created_at"] for r in rows))
print("job names seen for schema-diff:", Counter(n for r in rows for n in r["sd_names"]))
by_month = defaultdict(Counter)
for r in rows:
    by_month[r["created_at"][:7]][r["sd_latest"]] += 1
print("\n| Month | runs | schema-diff (latest attempt) |")
for m in sorted(by_month):
    c = by_month[m]
    print(f"| {m} | {sum(c.values())} | " + ", ".join(f"{k} {v}" for k, v in sorted(c.items(), key=lambda x: -x[1])) + " |")
print("\nevents:", Counter(r["event"] for r in rows))
print("run conclusions:", Counter(r["conclusion"] for r in rows))
print("\nNON-SUCCESS schema-diff (latest attempt):")
for r in sorted(rows, key=lambda r: r["created_at"]):
    if r["sd_latest"] != "success":
        print(f"  {r['created_at'][:16]} run {r['id']} #{r['run_number']} att{r['run_attempt']} {r['event']:13} "
              f"{(r['head_branch'] or '')[:55]:55} sha {r['head_sha'][:8]} PR{r['pr_numbers']} run={r['conclusion']} "
              f"sd={r['sd_latest']} all={r['sd_all']}")
print("\nEarlier-attempt non-success that a later attempt replaced:")
for r in rows:
    bad = [a for a in r["sd_all"] if a[1] not in ("success",)]
    if bad and r["sd_latest"] == "success":
        print(f"  run {r['id']} {r['created_at'][:10]} {r['head_branch']} {r['sd_all']}")
