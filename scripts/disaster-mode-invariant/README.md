# disaster-mode-invariant

Story 14.1 (FR-98; Decision `2026-12-15-594` item 9; AC8). The CI gate behind the disaster window's one promise:

> **A disaster window is governance-throttling, never policy suspension.** It can only HOLD BACK an approved claim that the
> cycle-freeze commit would otherwise take. It never approves a claim, skips a check, waives consent, silences an audit line,
> touches money or reconciliation, or switches off a CI gate.

Two things guard that promise, and they are different in kind:

| | What it does | Where |
|---|---|---|
| **This gate** | **SCANS** source text (the TypeScript AST, comments excluded) for the shapes below | `scripts/disaster-mode-invariant/` |
| **The property spec** | **EXECUTES** the commit against a live database for caps 1..5 and no window, with a candidate failing each re-check, and asserts the window only subtracts | `packages/domain/tests/integration/disaster-window/subtractive-property.spec.ts` |

## Run

```
pnpm disaster-mode:test    # lib.test.ts (a positive control per leg) + ci-wiring.test.ts
pnpm disaster-mode:check   # the scan: every git-tracked .ts/.tsx/.mts/.cts/.js/.jsx/.mjs/.cjs, the .sh/.sql/.yml/.json under a
                           # prohibited root, and every .github/workflows/* + .github/actions/** YAML (parsed); fails if it
                           # scanned fewer than 3,000 files or skipped persist.ts / ci.yml / ci-local.sh (a vacuity floor)
```

Wired into `.github/workflows/ci.yml` (job `disaster-mode-invariant`) and `scripts/ci-local.sh`; the wiring is pinned by
`ci-wiring.test.ts`.

## "The module"

Any of: a module specifier (import / export-from / dynamic `import()` / `require()` / `import x = require()` / `import('…').T`)
matching `/disaster[-_]window/i` — with OR without a trailing slash, hyphen or underscore (`schema/pariwar_disaster_windows.js`);
or ANY identifier OR string literal matching the UNANCHORED `/disaster[_-]?(window|throttle|budget)|CycleFreezeDisasterHold/i` — `disasterWindow`,
`pariwarDisasterWindows*`, `getActiveDisasterWindow`, `getCycleFreezeDisasterThrottle`, `DisasterBudgetExhaustedError`,
`DISASTER_WINDOW_*`, `d['disasterWindow']` — which catches a named import, a destructured one, a member access through a namespace and
a string-literal access (an anchored matcher, round 1, missed the window's other names). ⛔ `disaster.declare` (the permission key) and
`disaster-mode` are not matches. ⭐ `CycleFreezeDisasterHold` (Story 14.2 code review) is matched BY NAME: the commit-row accessor `claim.getCycleFreezeDisasterHold`
names none of window / throttle / budget yet reads the window off a cycle's own commit row, so a second jobs file could use it with the gate green.
(Every non-domain package reaches the module through a barrel, so a specifier-only check would see nothing — review 2026-12-16
widened it after the first version missed exactly those shapes.)

## The legs

**(i) reach** — the module is used only inside `REACH_ALLOWLIST` (`lib.ts`): the module itself, the domain and contracts
barrels, the schema, the cycle-freeze commit / read / shared re-check, the contracts cycle-freeze DTO and OpenAPI emitter, the
API module, `server.ts` and the cycle-freeze handlers, the events registry, and the admin module, route, router, `RootLayout`,
client and hooks, the id brand (`ids/index.ts`), the jobs' framing reads (Story 14.2, below), and this gate + the access-wrapper roots list (which name the module as data).
Test files are allowed.

⭐ **The extension, added by Story 14.2:** ONE `apps/jobs` file, `apps/jobs/src/scheduler/disaster-framing.ts` — an exact FILE,
⛔ its directory (`lib.test.ts` pins that a sibling in `scheduler/` naming `disasterWindow` is still found). It reads the window to
decide WORDS ONLY — whether a contribution-loop push uses the gentler disaster-mode keys — and ⛔ who is sent a message, when, on which
channel or with which facts: for a cycle-open, the cycle's OWN `cycle_freeze_commits` row at the commit's one instant
(`claim.getCycleFreezeDisasterHold` — a window applied AND held a family back); for a deadline reminder, the window active at the
sweep's `now` (`disasterWindow.getActiveDisasterWindow`, the Pariwar bound explicitly). A failed read sends the everyday words. The
file is also held to legs (iii) no-switch and (iv) no-money. `lib.test.ts` still plants `apps/jobs/src/disaster-dispatch.ts` as
the positive control (un-allowlisted, expected FOUND).

**(ii) prohibited roots** — a module use, an `Identifier` or a string literal (incl. raw SQL in a template) matching the
UNANCHORED `/disaster[_.-]?(window|throttle|budget|declared|ended)/i` (the window's other names — `getCycleFreezeDisasterThrottle`,
`DisasterBudgetExhaustedError`, `disaster.declared` / `disaster.ended` — but ⛔ `disaster.declare`, the permission KEY) under: `packages/domain/src/{audit,consent,contribution,reconciliation,rbac,wa-opt-in,
telegram-opt-in,terms-and-conditions,validity-cache}`, `packages/validity-service/src`, `apps/api/src/modules/{wa-opt-in,
telegram-opt-in,terms,member-validity}`, `apps/api/src/middleware`, `scripts/` — plus `/disaster/i` in any `if:` line of
`.github/workflows/` or `.github/actions/` — ⭐ **PARSED as YAML**, so a folded (`>-`), literal (`|`), quoted or flow-style `if:` and a
`continue-on-error:` naming disaster are seen (an unparseable file is itself a finding). TypeScript AND JavaScript files are
read as an AST; `.sh` / `.sql` / `.yml` under a prohibited root are scanned line by line (⛔ `.json` — a baseline file that merely LISTS the module path is not a use) (comment lines skipped).
**Exactly two exemptions**, pinned in
`lib.test.ts`: this gate's own folder, and `scripts/access-wrapper-invariants/check.ts` (its roots list names the module PATH
as data — ⛔ a use).

**(iii) no switch** — inside `packages/domain/src/disaster-window/`, `apps/api/src/modules/disaster-window/`,
`apps/admin/src/modules/disaster-window/` AND the files that APPLY the throttle (`claim/commit-recheck.ts`,
`claim/cycle-freeze-read.ts`, `claim/state-trustee-decision-persist.ts`, `claims.cycle-freeze.handlers.ts`) and the jobs' framing
reads (`apps/jobs/src/scheduler/disaster-framing.ts` — Story 14.2: ⛔ switch decides the members' words): ⛔ `process.env` in
any spelling (`process['env']`, `globalThis.process.env`, `const { env } = process`, `import … from 'node:process'`,
`import.meta.env`), ⛔ `deps` / `server` / `fastify` / `app` `.config` (⛔ `ctx` / `req` / `request`, which Fastify uses for ROUTE options) (also `['config']`, `const { config } = deps`, `AppDeps['config']`),
⛔ the `featureFlags` namespace or a FEATURE-FLAG name from `@twt/domain` (`featureFlag*`, `flags`, `*FlagOn|Enabled|State`, `isXxxFlag` — ⛔ `verifierFlagged…`),
⛔ a feature-flags / `config` / `env` module.
Only the two-account route can activate a window, and a holder of `disaster.declare` end one (`scope-of-work.md` row 13:
*"engineer-side activation is forbidden"*).

**(iv) no money** — inside the module, `claim/commit-recheck.ts` AND the two files that RUN the throttle
(`claim/cycle-freeze-read.ts`, `claim/state-trustee-decision-persist.ts`), and the jobs' framing reads (Story 14.2): ⛔ import from `pool/fixed-amount*`, `contribution/**`,
`reconciliation/**`, `payment/**`, `bank-statement/**`, the pool-bound-payment modules, the money SCHEMA TABLES
(`schema/pools*`, `contributions*`, `member_contribution*`, `reconciliation*`, `payments*`, `bank_*`), or the `contribution` /
`reconciliation` / `payment` / `bankStatement` namespaces. The IST month is computed in SQL from the commit's instant (a test
pins the SQL month to `deriveFreezeMonth`); `pool/spawn` is ⛔ in the list — the commit itself spawns pools.

## What it does NOT see (stated, ⛔ hidden)

- **Leg (iv) is NOT transitive.** It reads the window path's own imports; a helper it imports could import a money module.
  The property spec's money-table fingerprint is what would catch a write.
  *2026-12-28 (Story 7.20):* there is one such helper on the commit's path, `packages/domain/src/claim/drive-amount-set.ts`. It reads the
  contribution amount in force at the commit's instant and refuses the whole commit when there is none (Decision `2026-12-26-670`): without
  one, the claims would be approved and no drive could open. It writes nothing, does not read the window, and is the same check with or
  without a disaster window.
- **A name built at run time or reached through an allowlisted function.** `d['disaster' + 'Window']` is not seen; neither is
  indirect use through a function that is itself on the allowlist. The gate is import / identifier REACH, ⛔ data flow.
- **A shell `if [ "$DISASTER" ]` inside a `run:` step**, a `${{ vars.* }}` in `env:` / `paths-ignore`, or a switch in a job's
  `needs` graph is not seen — only `if:` and `continue-on-error:` values are.
- **Test files are exempt from leg (i)** by path pattern (`*.test|spec.[cm]?[jt]sx?`, any `test/`, `tests/`, `__tests__/` dir) — a
  production file given such a name would escape it; review is the guard.
- **It is a text/AST scan.** A disaster-window value passed around under another name (a boolean `paced`, say) into a
  prohibited root is not seen. Review is the guard for that; the property spec executes the commit itself.
- **It cannot stop itself being removed.** `ci-wiring.test.ts` runs inside the same job, so deleting the job, or making
  `disaster-mode:test` a no-op, disables both (the 14.4 / 14.5 limit). It proves the wiring as it stands when it runs —
  ⛔ that the gate "cannot be disabled".

## At the pin

Before the gate was written, every leg's matcher was run over the tree at `8edd47c2` (the story's pin): **0 hits**
(4,300 TypeScript files + the workflows). Recorded in the story's Debug Log. The widened gate (review 2026-12-16) scans 4,376
source / text files + 5 workflow / action files at the review tip: **0 hits** (its own constants and the access-wrapper roots
list were added to the leg-(i) allowlist as the two places that name the module as data).
