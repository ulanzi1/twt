#!/usr/bin/env bash
#
# ci-text-only.sh — is a list of changed files TEXT ONLY? Reads one path per line on stdin, prints `true` or `false`.
#
# `true` means only the three gates that READ a text file need to run: pii-scrape (`.decision-log.md`; it also runs the one unit test that reads
# that log, the Panel's words for a family), friction-budget
# (`friction-budget.md`) and dlt-typed-variables (`docs/launch-gate-inventory/*.md`). ci.yml's `changes` job and
# scripts/land.sh both call this file, so there is one rule, not two.
#
# Text = any `*.md`, or anything under `_bmad-output/` or `docs/` — the same DOCS rule as `.githooks/pre-push` and ci.yml's
# `paths` — EXCEPT `docs/launch-gate-inventory/`, where only the roster counts as text: unit tests in apps/jobs read the DLT
# registration sheet there (`apps/jobs/tests/_dlt-template-sheet.ts`), so a sheet edit must run everything. A new file in that
# folder runs everything until it is added here. ⚠ A test that starts reading another text file must be excluded here too.
#
# Fail-safe: an EMPTY list prints `false` (nothing known ⇒ run everything).

set -euo pipefail
TEXT_RE='(\.md$|^_bmad-output/|^docs/)'
INVENTORY_RE='^docs/launch-gate-inventory/'
ROSTER='docs/launch-gate-inventory/inventory-roster.md'

seen=0
while IFS= read -r f || [ -n "$f" ]; do
  [ -n "$f" ] || continue
  seen=1
  if ! [[ $f =~ $TEXT_RE ]] || { [[ $f =~ $INVENTORY_RE ]] && [ "$f" != "$ROSTER" ]; }; then echo false; exit 0; fi
done
if [ "$seen" = 1 ]; then echo true; else echo false; fi
