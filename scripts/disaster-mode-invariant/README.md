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
pnpm disaster-mode:check   # the scan over every git-tracked .ts / .tsx and .github/workflows/*.yml
```

Wired into `.github/workflows/ci.yml` (job `disaster-mode-invariant`) and `scripts/ci-local.sh`; the wiring is pinned by
`ci-wiring.test.ts`.

## "The module"

Any of: a module specifier containing `disaster-window/`; the `disasterWindow` namespace imported from `@twt/domain`; a named
import from `@twt/contracts` matching `/DisasterWindow/`. (Every non-domain package reaches the module through a barrel, so a
path-only check would see nothing.)

## The legs

**(i) reach** — the module is used only inside `REACH_ALLOWLIST` (`lib.ts`): the module itself, the domain and contracts
barrels, the schema, the cycle-freeze commit / read / shared re-check, the contracts cycle-freeze DTO and OpenAPI emitter, the
API module, `server.ts` and the cycle-freeze handlers, the events registry, and the admin module, route, router, `RootLayout`,
client and hooks. Test files are allowed.

⭐ **The expected extension:** Story 14.2's `apps/jobs` dispatcher (member-comms framing during a window) will read the window.
It is NOT in the allowlist today; 14.2 adds it, with its own review. `lib.test.ts` plants such a file as a positive control.

**(ii) prohibited roots** — a module use, an `Identifier` or a string literal (incl. raw SQL in a template) matching the
UNANCHORED `/disaster[_-]?window/i` under: `packages/domain/src/{audit,consent,contribution,reconciliation,rbac,wa-opt-in,
telegram-opt-in,terms-and-conditions,validity-cache}`, `packages/validity-service/src`, `apps/api/src/modules/{wa-opt-in,
telegram-opt-in,terms,member-validity}`, `apps/api/src/middleware`, `scripts/` — plus `/disaster/i` in any `if:` line of
`.github/workflows/` (a text scan: a window must never switch off a CI job or step). **Exactly two exemptions**, pinned in
`lib.test.ts`: this gate's own folder, and `scripts/access-wrapper-invariants/check.ts` (its roots list names the module PATH
as data — ⛔ a use).

**(iii) no switch** — inside `packages/domain/src/disaster-window/` and `apps/api/src/modules/disaster-window/`: ⛔
`process.env`, ⛔ `deps.config` / `AppDeps['config']`, ⛔ the `featureFlags` namespace or a feature-flags / `config` module.
Only the two-account route can activate a window, and a holder of `disaster.declare` end one (`scope-of-work.md` row 13:
*"engineer-side activation is forbidden"*).

**(iv) no money** — inside the module and `packages/domain/src/claim/commit-recheck.ts`: ⛔ import from `pool/fixed-amount*`,
`contribution/**`, `reconciliation/**`, the pool-bound-payment modules, or the `contribution` / `reconciliation` namespaces.
The IST month is computed in SQL from the commit's instant, so the window path needs no `pool/spawn.js` either (a test pins the
SQL month to `deriveFreezeMonth`).

## What it does NOT see (stated, ⛔ hidden)

- **Leg (iv) is NOT transitive.** It reads the window path's own imports; a helper it imports could import a money module.
  The property spec's money-table fingerprint is what would catch a write.
- **It is a text/AST scan.** A disaster-window value passed around under another name (a boolean `paced`, say) into a
  prohibited root is not seen. Review is the guard for that; the property spec executes the commit itself.
- **It cannot stop itself being removed.** `ci-wiring.test.ts` runs inside the same job, so deleting the job, or making
  `disaster-mode:test` a no-op, disables both (the 14.4 / 14.5 limit). It proves the wiring as it stands when it runs —
  ⛔ that the gate "cannot be disabled".

## At the pin

Before the gate was written, every leg's matcher was run over the tree at `8edd47c2` (the story's pin): **0 hits**
(4,300 TypeScript files + the workflows). Recorded in the story's Debug Log.
