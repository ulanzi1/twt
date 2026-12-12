#!/usr/bin/env python3
"""Story 14.4 Leg 1 — GitHub CI history of the `schema-diff` job.

One-off (kept OUT of the repo's gates). Reads every `ci.yml` run of
ulanzi1/twt via `gh api`, then each run's jobs, and caches both under
this script's directory. A retry never re-fetches a run already cached.
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = "repos/ulanzi1/twt"
RUNS = os.path.join(HERE, "runs.json")
JOBS = os.path.join(HERE, "jobs")
os.makedirs(JOBS, exist_ok=True)


def gh(path):
    import time
    for attempt in range(6):
        p = subprocess.run(["gh", "api", path], capture_output=True, text=True)
        if p.returncode == 0:
            return json.loads(p.stdout)
        print(f"retry {attempt + 1} {path}: {p.stderr.strip()[:200]}", file=sys.stderr)
        time.sleep(2 ** attempt)
    raise RuntimeError(f"gh api failed 6x: {path}")


def fetch_runs():
    if os.path.exists(RUNS):
        return json.load(open(RUNS))
    runs, page = [], 1
    while True:
        d = gh(f"{REPO}/actions/workflows/ci.yml/runs?per_page=100&page={page}")
        batch = d["workflow_runs"]
        runs += [{k: r.get(k) for k in ("id", "run_number", "run_attempt", "event", "head_branch", "head_sha",
                                          "status", "conclusion", "created_at", "html_url")}
                 | {"pr_numbers": [p["number"] for p in r.get("pull_requests") or []]} for r in batch]
        if len(batch) < 100:
            break
        page += 1
    assert len(runs) == d["total_count"], (len(runs), d["total_count"])
    json.dump(runs, open(RUNS, "w"), indent=1)
    return runs


def fetch_jobs(run):
    f = os.path.join(JOBS, f"{run['id']}.json")
    if os.path.exists(f):
        return
    jobs, page = [], 1
    while True:
        d = gh(f"{REPO}/actions/runs/{run['id']}/jobs?filter=all&per_page=100&page={page}")
        jobs += [{k: j.get(k) for k in ("id", "name", "status", "conclusion", "run_attempt", "started_at",
                                          "completed_at", "html_url")} for j in d["jobs"]]
        if len(d["jobs"]) < 100:
            break
        page += 1
    tmp = f + ".tmp"
    json.dump(jobs, open(tmp, "w"))
    os.replace(tmp, f)


if __name__ == "__main__":
    runs = fetch_runs()
    print("runs:", len(runs), file=sys.stderr)
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(fetch_jobs, runs))
    print("jobs cached:", len([x for x in os.listdir(JOBS) if x.endswith(".json")]), file=sys.stderr)
