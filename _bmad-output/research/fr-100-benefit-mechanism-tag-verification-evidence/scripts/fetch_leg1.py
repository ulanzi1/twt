#!/usr/bin/env python3
"""Story 14.5 Leg 1 — GitHub CI history of the `benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)` job.

One-off (kept OUT of the repo's gates). Adapted from Story 14.4's
`fr-100-schema-diff-verification-evidence/scripts/fetch_leg1.py` (copied, not edited in place).

Usage:  python3 -I fetch_leg1.py <cache-dir>
        (the cache lives OUTSIDE the repo — Story 14.5 used the session scratchpad `.../scratchpad/14-5-leg1-cache/`)

Reads every `ci.yml` run of the repo via `gh api` (paginated), then, for EVERY attempt of every run, that attempt's
jobs via `actions/runs/{id}/attempts/{n}/jobs` (paginated). Writes `<cache>/runs.json` ({fetched_at_utc, total_count,
runs}) and `<cache>/jobs/<run-id>-a<attempt>.json`.

Fixes of the 14.4-R2-D1 / R3-D1 defects this leg relies on:
  * cache reuse is no longer unconditional — `runs.json` is RE-FETCHED on every invocation (a later run of the script sees
    new runs and new attempts; the old version returned a stale list forever). A per-attempt jobs file is reused only if it
    was written when every job of that attempt had `status == completed` (a completed attempt's jobs are immutable); an
    attempt still in progress is fetched and not cached.
  * every write is atomic (`<file>.tmp` + `os.replace`), `runs.json` included (14.4 wrote it with a bare `json.dump`).
  * the run list is de-duplicated by id and checked against `total_count` read BEFORE and AFTER the fetch; if a run was
    created mid-fetch (the page window shifts, so a run can be skipped or repeated) the whole list is fetched again.
  * jobs are read PER ATTEMPT (`attempts/{n}/jobs`), so a job's attempt is the API's, not inferred from `filter=all`.
Known limit (disclosed, not fixable from the API): on a "re-run failed jobs" attempt, GitHub lists the jobs that were NOT
re-run as new job ids carrying the EARLIER attempt's `started_at` / `completed_at` (verified on run 30885768048:
attempts 1/2/3 each list the benefit-mechanism job with started_at 2026-08-04T06:56:23Z). analyze_leg1.py therefore
counts an attempt as a separate EXECUTION only when its started_at differs from every earlier attempt's.
"""
import datetime as dt
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

REPO = "repos/ulanzi1/twt"
if len(sys.argv) != 2:
    raise SystemExit("usage: fetch_leg1.py <cache-dir>")
CACHE = os.path.abspath(sys.argv[1])
RUNS = os.path.join(CACHE, "runs.json")
JOBS = os.path.join(CACHE, "jobs")
os.makedirs(JOBS, exist_ok=True)


def gh(path):
    for attempt in range(6):
        p = subprocess.run(["gh", "api", path], capture_output=True, text=True)
        if p.returncode == 0:
            return json.loads(p.stdout)
        print(f"retry {attempt + 1} {path}: {p.stderr.strip()[:200]}", file=sys.stderr)
        time.sleep(2 ** attempt)
    raise RuntimeError(f"gh api failed 6x: {path}")


def dump_atomic(obj, path):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf8") as f:
        json.dump(obj, f, indent=1)
    os.replace(tmp, path)


RUN_KEYS = ("id", "run_number", "run_attempt", "event", "head_branch", "head_sha", "status", "conclusion",
            "created_at", "updated_at", "html_url")


def fetch_runs_once():
    first = gh(f"{REPO}/actions/workflows/ci.yml/runs?per_page=1")["total_count"]
    by_id, page = {}, 1
    while True:
        d = gh(f"{REPO}/actions/workflows/ci.yml/runs?per_page=100&page={page}")
        batch = d["workflow_runs"]
        for r in batch:
            by_id[r["id"]] = {k: r.get(k) for k in RUN_KEYS} | {
                "pr_numbers": [p["number"] for p in r.get("pull_requests") or []]}
        if len(batch) < 100:
            break
        page += 1
    last = gh(f"{REPO}/actions/workflows/ci.yml/runs?per_page=1")["total_count"]
    return first, last, sorted(by_id.values(), key=lambda r: r["created_at"])


def fetch_runs():
    fetched_at = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for _ in range(3):
        first, last, runs = fetch_runs_once()
        if first == last == len(runs):
            dump_atomic({"fetched_at_utc": fetched_at, "total_count": last, "runs": runs}, RUNS)
            return runs
        print(f"run list moved during fetch (before {first}, after {last}, got {len(runs)}) — refetching",
              file=sys.stderr)
    raise SystemExit("ci.yml run list kept moving; re-run later")


JOB_KEYS = ("id", "name", "status", "conclusion", "run_attempt", "started_at", "completed_at", "html_url")


def fetch_attempt(run, attempt):
    f = os.path.join(JOBS, f"{run['id']}-a{attempt}.json")
    if os.path.exists(f):
        return
    jobs, page = [], 1
    while True:
        d = gh(f"{REPO}/actions/runs/{run['id']}/attempts/{attempt}/jobs?per_page=100&page={page}")
        jobs += [{k: j.get(k) for k in JOB_KEYS} for j in d["jobs"]]
        if len(d["jobs"]) < 100:
            break
        page += 1
    assert len(jobs) == d["total_count"], (run["id"], attempt, len(jobs), d["total_count"])
    if jobs and all(j["status"] == "completed" for j in jobs):
        dump_atomic(jobs, f)
        if os.path.exists(f + ".incomplete"):
            os.remove(f + ".incomplete")
    else:  # in progress (or no jobs yet): never cache — write a marker the analyser refuses to read as final
        dump_atomic({"INCOMPLETE": True, "jobs": jobs}, f + ".incomplete")


if __name__ == "__main__":
    runs = fetch_runs()
    print("runs:", len(runs), file=sys.stderr)
    work = [(r, a) for r in runs for a in range(1, (r["run_attempt"] or 1) + 1)]
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(lambda ra: fetch_attempt(*ra), work))
    print("attempts:", len(work), "cached complete:",
          len([x for x in os.listdir(JOBS) if x.endswith(".json")]), file=sys.stderr)
