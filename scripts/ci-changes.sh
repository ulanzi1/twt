#!/usr/bin/env bash
#
# ci-changes.sh — ci.yml's `changes` job: prints `text_only=true|false` for $GITHUB_OUTPUT (the reasoning goes to stderr).
#
# What the change is compared WITH matters more than the file rule (scripts/ci-text-only.sh):
#   · pull_request — the base branch: the checkout is GitHub's merge commit, so HEAD^1..HEAD is everything the PR changes, not
#     just its latest push. Needs `fetch-depth: 2`.
#   · push — the newest commit on this branch whose ci.yml push run SUCCEEDED, ⛔ not the previous commit. So a text push that
#     follows a failed, cancelled or still-running run of a code push still shows that code as changed, and runs everything:
#     a green run on `main` always means the code there passed.
# Fail-safe: anything it cannot determine (no such run, a failed query, fetch or diff) prints `false` — run everything.
#
# Env: GITHUB_EVENT_NAME, GITHUB_REPOSITORY, GITHUB_REF_NAME (set by Actions), GH_TOKEN (needs `actions: read`).

set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

full() { echo "[changes] $1 — running every job" >&2; echo 'text_only=false'; exit 0; }

case "${GITHUB_EVENT_NAME:-}" in
  pull_request)
    base=$(git rev-parse --verify --quiet 'HEAD^1') || full 'no base commit in the checkout'
    git rev-parse --verify --quiet 'HEAD^2' > /dev/null || full 'the checkout is not a merge commit'
    ;;
  push)
    base=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/ci.yml/runs?branch=$GITHUB_REF_NAME&event=push&status=success&per_page=1" \
      --jq '.workflow_runs[0].head_sha // empty') || full 'could not read the last successful run'
    [[ $base =~ ^[0-9a-f]{40}$ ]] || full "no successful run on ${GITHUB_REF_NAME:-this branch} to compare with"
    git cat-file -e "$base^{commit}" 2> /dev/null || git fetch --quiet --depth=1 origin "$base" >&2 || full "could not fetch $base"
    ;;
  *) full "event '${GITHUB_EVENT_NAME:-}'" ;;
esac

# --no-renames: a rename must list BOTH paths, or code moved to a `.md` name would look like text
files=$(git diff --name-only --no-renames "$base" HEAD) || full "could not diff against $base"
answer=$(printf '%s\n' "$files" | bash "$HERE/ci-text-only.sh") || full 'could not classify the files'
echo "[changes] $(printf '%s\n' "$files" | sed '/^$/d' | wc -l | tr -d ' ') file(s) changed since ${base:0:9}: text_only=$answer" >&2
echo "text_only=$answer"
