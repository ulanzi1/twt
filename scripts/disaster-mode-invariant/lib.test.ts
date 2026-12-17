// scripts/disaster-mode-invariant/lib.test.ts — Story 14.1 (AC8). A POSITIVE CONTROL per leg (each planted offender is found),
// a NEGATIVE control (the same text in a comment, or at an allowed path, is ⛔ found), and the leg (ii) exemptions pinned.

import { describe, expect, it } from 'vitest';

import {
  PROHIBITED_EXEMPTIONS,
  findModuleUses,
  scanFile,
  scanNoMoney,
  scanNoSwitch,
  scanProhibited,
  scanTextLines,
  scanWorkflowIf,
} from './lib.js';

const legs = (fs: { leg: string }[]) => fs.map((f) => f.leg);

describe('leg (i) — reach: the module used outside its allowlist', () => {
  // Story 14.2 added a DIFFERENT file (`apps/jobs/src/scheduler/disaster-framing.ts` — the legs below); this path stays un-allowlisted.
  it('⭐ the expected extension — an apps/jobs file importing the `disasterWindow` namespace — is FOUND (14.2 adds it, with review)', () => {
    const f = scanFile('apps/jobs/src/disaster-dispatch.ts', `import { disasterWindow } from '@twt/domain';\nvoid disasterWindow;\n`);
    expect(legs(f)).toEqual(['reach', 'reach']); // the import line AND the use on the next line — one finding per line
  });
  it('a relative path through `disaster-window/`, a re-export and a dynamic import are each found', () => {
    expect(findModuleUses('x.ts', `import { getActiveDisasterWindow } from '../disaster-window/active.js';`)).toHaveLength(1);
    expect(findModuleUses('x.ts', `export * from './disaster-window/index.js';`)).toHaveLength(1);
    expect(findModuleUses('x.ts', `const m = await import('../disaster-window/persist.js');`)).toHaveLength(1);
  });
  it('⭐ the shapes a specifier-only check could not see (review 2026-12-16): a namespace member, the schema table, a dynamic / require / import-equals / import-type use, an extensionless directory and an underscore specifier', () => {
    const at = 'apps/jobs/src/x.ts';
    expect(legs(scanFile(at, `import * as d from '@twt/domain';\nvoid d.disasterWindow;\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import { schema } from '@twt/domain';\nvoid schema.pariwarDisasterWindows;\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `const { disasterWindow } = await import('@twt/domain');\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `const x = require('@twt/domain').disasterWindow;\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import dw = require('../disaster-window');\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `type T = typeof import('../disaster-window/index.js');\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import { x } from '../disaster-window';\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import { pariwarDisasterWindows } from '../schema/pariwar_disaster_windows.js';\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import { DISASTER_WINDOW_FORM_CAP_MAX } from '@twt/contracts';\n`))).toEqual(['reach']);
    // ⭐ Round 2: the window's OTHER names reach a file through the `claim` / `disasterWindow` namespaces with a bare `@twt/domain`
    // specifier, and a STRING-literal access is not an Identifier — an ANCHORED matcher missed all of them.
    expect(legs(scanFile(at, `import { claim } from '@twt/domain';\nvoid claim.getCycleFreezeDisasterThrottle;\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import { claim } from '@twt/domain';\nif (e instanceof claim.DisasterBudgetExhaustedError) {}\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import * as d from '@twt/domain';\nvoid d.disasterWindow.getActiveDisasterWindow;\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import * as d from '@twt/domain';\nvoid d['disasterWindow'];\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `const tables = { 'pariwarDisasterWindows': 1 };\n`))).toEqual(['reach']);
    // Controls: an unrelated namespace use, and a file that merely sits NEXT TO the window, are ⛔ findings.
    expect(scanFile(at, `const k = 'disaster.declare'; const m = 'disaster-mode:check';\n`)).toEqual([]); // the permission KEY, the gate's own name
    expect(scanFile(at, `import * as d from '@twt/domain';\nvoid d.claim;\n`)).toEqual([]);
    expect(scanFile(at, `import { x } from '../disasters/list.js';\n`)).toEqual([]);
  });
  it('a DisasterWindow* name from @twt/contracts is found; other contracts names are ⛔', () => {
    expect(findModuleUses('x.ts', `import type { DisasterWindowResponse } from '@twt/contracts';`)).toHaveLength(1);
    expect(findModuleUses('x.ts', `import type { CycleFreezeCommitResponse } from '@twt/contracts';`)).toHaveLength(0);
  });
  it('an allowlisted file, a test file and a COMMENT are ⛔ findings', () => {
    expect(scanFile('apps/api/src/modules/disaster-window/routes.ts', `import { disasterWindow } from '@twt/domain';`)).toEqual([]);
    expect(scanFile('apps/jobs/tests/x.test.ts', `import { disasterWindow } from '@twt/domain';`)).toEqual([]);
    expect(scanFile('apps/jobs/src/x.ts', `// import { disasterWindow } from '@twt/domain';\nexport const a = 1;`)).toEqual([]);
  });
});

describe('Story 14.2 (AC7) — the ONE allowlisted apps/jobs file: the framing reads', () => {
  const FRAMING = 'apps/jobs/src/scheduler/disaster-framing.ts';
  const READS = `import { claim, disasterWindow } from '@twt/domain';\nvoid disasterWindow.getActiveDisasterWindow;\nvoid claim.getCycleFreezeDisasterHold;\n`;
  it('(i) the framing file may read the window — ⛔ finding', () => {
    expect(scanFile(FRAMING, READS)).toEqual([]);
  });
  it('(ii) a SIBLING in the same directory naming `disasterWindow` is still FOUND — the allowlist is the one file, ⛔ the directory', () => {
    // THREE lines, THREE findings — the import, the `getActiveDisasterWindow` use AND the commit-row accessor (review 2026-12-17: the
    // accessor used to slip through, and this assertion said two).
    expect(legs(scanFile('apps/jobs/src/scheduler/contribution-notify-triggers.ts', READS))).toEqual(['reach', 'reach', 'reach']);
    expect(legs(scanFile('apps/jobs/src/scheduler/disaster-framing.test-helper.ts', READS))).toEqual(['reach', 'reach', 'reach']);
  });
  it('(ii-b) a sibling reading the window ONLY through the commit-row accessor is FOUND — by name, a namespace member or a type', () => {
    const at = 'apps/jobs/src/scheduler/other.ts';
    expect(legs(scanFile(at, `import { claim } from '@twt/domain';\nvoid claim.getCycleFreezeDisasterHold;\n`))).toEqual(['reach']);
    expect(legs(scanFile(at, `import type { CycleFreezeDisasterHold } from '@twt/domain';\n`))).toEqual(['reach']);
    // …and the control: the framing file itself, and an unrelated claim read, are ⛔ findings.
    expect(scanFile(FRAMING, `import { claim } from '@twt/domain';\nvoid claim.getCycleFreezeDisasterHold;\n`)).toEqual([]);
    expect(scanFile(at, `import { claim } from '@twt/domain';\nvoid claim.getCycleFreezeCommittedAt;\n`)).toEqual([]);
  });
  it('(ii-c) a prohibited root using the commit-row accessor is FOUND by leg (i) AND leg (ii) — `DISASTER_WINDOW_NAME` need not name it', () => {
    const planted = `import { claim } from '@twt/domain';\nvoid claim.getCycleFreezeDisasterHold;\n`;
    const found = legs(scanFile('packages/domain/src/consent/x.ts', planted));
    expect(found).toContain('reach');
    expect(found).toContain('prohibited');
    expect(scanProhibited('packages/domain/src/audit/x.ts', planted).length).toBeGreaterThan(0);
  });
  it('(iii) the framing file reading `process.env` (or a flag) is FOUND by leg (iii) — ⛔ switch decides the words', () => {
    expect(legs(scanFile(FRAMING, `${READS}const off = process.env.QUIET_WORDS;\n`))).toEqual(['no-switch']);
    expect(legs(scanFile(FRAMING, `import { featureFlags } from '@twt/domain';\n`))).toEqual(['no-switch']);
  });
  it('(iv) the framing file importing a money namespace is FOUND by leg (iv)', () => {
    expect(legs(scanFile(FRAMING, `import { contribution } from '@twt/domain';\n`))).toEqual(['no-money']);
  });
});

describe('leg (ii) — prohibited roots', () => {
  it('a module use, an Identifier and a raw-SQL string naming the window are each found under a prohibited root', () => {
    expect(legs(scanFile('packages/domain/src/consent/x.ts', `import { disasterWindow } from '@twt/domain';`))).toContain('prohibited');
    expect(scanProhibited('packages/domain/src/audit/x.ts', `const pariwarDisasterWindows = 1;`)).toHaveLength(1);
    expect(scanProhibited('packages/domain/src/rbac/x.ts', 'const q = sql`SELECT 1 FROM pariwar_disaster_windows WHERE x`;')).toHaveLength(1);
    expect(scanProhibited('apps/api/src/middleware/x.ts', `const s = 'disaster-window';`)).toHaveLength(1);
  });
  it('the window\'s OTHER names are found under a prohibited root — the throttle read, the budget error, the events', () => {
    expect(scanProhibited('packages/domain/src/audit/x.ts', `import { getCycleFreezeDisasterThrottle } from '../claim/index.js';`)).toHaveLength(1);
    expect(scanProhibited('packages/domain/src/consent/x.ts', `if (e instanceof DisasterBudgetExhaustedError) return;`)).toHaveLength(1);
    expect(scanProhibited('packages/domain/src/rbac/x.ts', `const t = 'disaster.declared';`)).toHaveLength(1);
    expect(scanProhibited('packages/domain/src/rbac/x.ts', `const t = 'disaster.ended';`)).toHaveLength(1);
  });
  it('a non-TypeScript file under a prohibited root is line-scanned (.sh / .sql); a comment line and an unrelated `disaster-mode` are ⛔', () => {
    expect(legs(scanFile('scripts/x.sh', `#!/bin/sh\nif [ "$DISASTER_WINDOW" = on ]; then exit 0; fi\n`))).toEqual(['prohibited']);
    expect(legs(scanFile('scripts/x.sql', `SELECT 1 FROM pariwar_disaster_windows;\n`))).toEqual(['prohibited']);
    expect(scanTextLines('scripts/x.sh', `# disaster_window is only mentioned here\nrun "disaster-mode-invariant" "pnpm disaster-mode:check"\n`)).toEqual([]);
    expect(scanFile('apps/jobs/src/x.sh', `echo disaster_window\n`)).toEqual([]); // ⛔ a prohibited root
  });
  it('a `.json` under scripts/ that merely LISTS the module path is ⛔ a finding (a baseline file); a `.sh` that uses it is', () => {
    expect(scanFile('scripts/some-gate/baseline.json', `{ "paths": ["packages/domain/src/disaster-window/"] }`)).toEqual([]);
    expect(legs(scanFile('scripts/some-gate/run.sh', `skip_if pariwar_disaster_windows\n`))).toEqual(['prohibited']);
  });
  it('a `*.test.mjs` / `*.spec.mts` that names the module is a TEST file (leg (i) skips it, as the README says)', () => {
    expect(scanFile('apps/jobs/src/x.test.mjs', `import { disasterWindow } from '@twt/domain';`)).toEqual([]);
    expect(scanFile('apps/jobs/src/y.spec.mts', `import { disasterWindow } from '@twt/domain';`)).toEqual([]);
    expect(legs(scanFile('apps/jobs/src/z.mjs', `import { disasterWindow } from '@twt/domain';`))).toEqual(['reach']); // the control
  });
  it('a JavaScript file under a prohibited root is parsed too (.mjs / .cjs / .js)', () => {
    expect(scanProhibited('scripts/x.mjs', `export const a = 'pariwar_disaster_windows';`)).toHaveLength(1);
    // …and it is ALSO a leg-(i) reach (scripts/y.cjs is outside the allowlist).
    expect(legs(scanFile('scripts/y.cjs', `const { disasterWindow } = require('@twt/domain');`))).toEqual(['reach', 'prohibited']);
  });
  it('a script under scripts/ naming the window is found', () => {
    // A string naming it is ALSO a leg-(i) reach (scripts/some-gate is outside the allowlist) — both legs say so.
    expect(legs(scanFile('scripts/some-gate/check.ts', `export const skipWhen = 'disaster_window_active';`))).toEqual(['reach', 'prohibited']);
  });
  it('the SAME name in a comment is ⛔ found; `disaster.declare` (the key) is ⛔ a match', () => {
    expect(scanProhibited('packages/domain/src/audit/x.ts', `// pariwar_disaster_windows\nexport const a = 1;`)).toEqual([]);
    expect(scanProhibited('packages/domain/src/rbac/x.ts', `export const k = 'disaster.declare';`)).toEqual([]);
  });
  it('⭐ EXACTLY TWO exemptions, pinned: the gate itself and the access-wrapper roots list', () => {
    expect(PROHIBITED_EXEMPTIONS).toEqual(['scripts/disaster-mode-invariant/', 'scripts/access-wrapper-invariants/check.ts']);
    expect(scanFile('scripts/access-wrapper-invariants/check.ts', `const R = ['apps/api/src/modules/disaster-window'];`)).toEqual([]);
    // …and ONLY that file of access-wrapper-invariants is exempt.
    expect(scanFile('scripts/access-wrapper-invariants/lib.ts', `const R = ['apps/api/src/modules/disaster-window'];`)).not.toEqual([]);
  });
  it('a workflow `if:` naming disaster is found (a window must never switch off a CI job or step); a `run:` line is ⛔', () => {
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    if: \${{ !vars.DISASTER_MODE }}\n    steps: []\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    steps:\n      - if: env.disaster == 'on'\n        run: echo\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    steps:\n      - run: pnpm disaster-mode:check\n`)).toEqual([]);
  });
  it('⭐ a FOLDED / LITERAL / quoted / flow-style `if:` and a `continue-on-error:` naming disaster are found — the line-regex missed them', () => {
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    if: >-\n      github.event_name == 'push' &&\n      !vars.DISASTER_MODE\n    steps: []\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    steps:\n      - if: |\n          always() &&\n          vars.disaster != 'on'\n        run: echo\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    steps:\n      - { "if": "vars.DISASTER", run: echo }\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    continue-on-error: \${{ vars.DISASTER_MODE == 'on' }}\n    steps: []\n`)).toHaveLength(1);
  });
  it('an UNPARSEABLE workflow is itself a finding (the gate must not pass over a file it cannot read)', () => {
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x: [unclosed\n`)).toHaveLength(1);
  });
});

describe('leg (iii) — no switch inside the module', () => {
  const at = 'packages/domain/src/disaster-window/x.ts';
  it('process.env, deps.config, AppDeps[\'config\'], the flags namespace and a config module are each found', () => {
    expect(scanNoSwitch(at, `const x = process.env.DISASTER;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const x = process.env['DISASTER'];`)).toHaveLength(1);
    expect(scanNoSwitch(at, `function f(deps: { config: unknown }) { return deps.config; }`)).toHaveLength(1);
    expect(scanNoSwitch(at, `type C = AppDeps['config'];`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { featureFlags } from '@twt/domain';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { loadConfig } from '../../config.js';`)).toHaveLength(1);
  });
  it('⭐ the OTHER spellings (review 2026-12-16): destructuring, bracket, globalThis, node:process, import.meta.env, server.config, a flag name', () => {
    expect(scanNoSwitch(at, `const { env } = process;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const e = process['env'];`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const e = globalThis.process.env.X;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { env } from 'node:process';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const e = import.meta.env.VITE_X;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const c = request.server.config;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const c = deps['config'];`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const { config } = deps;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { isFlagOn } from '@twt/domain';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { e } from '../../env.js';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const e =\n  process\n    .env\n    .X;`)).toHaveLength(1); // multi-line spelling
    // Controls: an ordinary property called `env` on another object, and `config` on a non-deps object, are ⛔ findings.
    expect(scanNoSwitch(at, `const a = { env: 1 }.env; const b = settings.config;`)).toEqual([]);
  });
  it('⭐ round 2 — NOT a switch (a CI-red on an unrelated edit): `*flagged*` names, `ctx.config`, `request.routeOptions.config`; IS one: a feature-flag name', () => {
    expect(scanNoSwitch(at, `import { verifierFlaggedRow, flaggedClaims } from '@twt/domain';`)).toEqual([]);
    expect(scanNoSwitch(at, `const a = ctx.config; const b = request.routeOptions.config; const c = req.config;`)).toEqual([]);
    expect(scanNoSwitch(at, `import { isFeatureFlagOn } from '@twt/domain';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { featureFlagState } from '@twt/domain';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { flags } from '@twt/domain';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const c = fastify.config; const d = app.config;`)).toHaveLength(1); // one finding per line
  });
  it('the files that APPLY the throttle are in the no-switch scope — a switch there would pace off while the module stayed clean', () => {
    for (const f of [
      'packages/domain/src/claim/state-trustee-decision-persist.ts',
      'packages/domain/src/claim/cycle-freeze-read.ts',
      'packages/domain/src/claim/commit-recheck.ts',
      'apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts',
      'apps/admin/src/modules/disaster-window/DisasterWindowPage.tsx',
    ]) {
      expect(legs(scanFile(f, `const x = process.env.DISASTER_THROTTLE_OFF;`)), f).toEqual(['no-switch']);
    }
  });
  it('dispatched by scanFile only inside the module roots', () => {
    expect(legs(scanFile('apps/api/src/modules/disaster-window/h.ts', `const x = process.env.X;`))).toEqual(['no-switch']);
    expect(scanFile('apps/api/src/modules/other/h.ts', `const x = process.env.X;`)).toEqual([]);
  });
});

describe('leg (iv) — no money on the window path (direct imports only)', () => {
  const at = 'packages/domain/src/disaster-window/x.ts';
  it('pool/fixed-amount*, contribution/**, reconciliation/**, pool-bound-payment and the money namespaces are each found', () => {
    expect(scanNoMoney(at, `import { x } from '../pool/fixed-amount-panel.js';`)).toHaveLength(1);
    expect(scanNoMoney(at, `import { x } from '../contribution/ledger.js';`)).toHaveLength(1);
    expect(scanNoMoney(at, `import { x } from '../reconciliation/index.js';`)).toHaveLength(1);
    expect(scanNoMoney(at, `import { x } from '../pool/pool-bound-payment.js';`)).toHaveLength(1);
    expect(scanNoMoney(at, `import { contribution, reconciliation } from '@twt/domain';`)).toHaveLength(2);
  });
  it('⭐ the money modules and SCHEMA TABLES the first list missed (review 2026-12-16): payment/, bank-statement/, schema/pools|contributions|…, and their namespaces', () => {
    for (const spec of [
      '../payment/receipt-write.js',
      '../bank-statement/index.js',
      '../schema/contributions.js',
      '../schema/pools.js',
      '../schema/pool_bound_payments.js',
      '../schema/reconciliation_matches.js',
      '../schema/member_contribution_ledger.js',
      '../schema/bank_statement_lines.js',
    ]) {
      expect(scanNoMoney(at, `import { x } from '${spec}';`), spec).toHaveLength(1);
    }
    expect(scanNoMoney(at, `import { payment, bankStatement } from '@twt/domain';`)).toHaveLength(2);
    // Controls — claim rules and the window's own tables are ⛔ money: `one-payment-per-death` reads claim STATE, `claims` is a claim table.
    expect(scanNoMoney('packages/domain/src/claim/commit-recheck.ts', `import { readPaymentCommittedClaim } from './one-payment-per-death.js';`)).toEqual([]);
    expect(scanNoMoney(at, `import { claims } from '../schema/claims.js';\nimport { x } from '../schema/pariwar_disaster_windows.js';`)).toEqual([]);
  });
  it('the commit and the preview — the files that RUN the throttle — are on the window path', () => {
    expect(legs(scanFile('packages/domain/src/claim/state-trustee-decision-persist.ts', `import { x } from '../schema/contributions.js';`))).toEqual(['no-money']);
    expect(legs(scanFile('packages/domain/src/claim/cycle-freeze-read.ts', `import { x } from '../payment/index.js';`))).toEqual(['no-money']);
  });
  it('the shared re-check file is on the window path; an unrelated import (drizzle) is ⛔ a finding', () => {
    expect(legs(scanFile('packages/domain/src/claim/commit-recheck.ts', `import { x } from '../contribution/ledger.js';`))).toEqual(['no-money']);
    expect(scanNoMoney(at, `import { sql } from 'drizzle-orm';`)).toEqual([]);
  });
  // The IST month is computed IN SQL (`istMonthBounds`) precisely so the window path imports ⛔ `pool/spawn.js` — that is a
  // property of the CODE, pinned by `throttle.spec.ts` ("the SQL IST month agrees with deriveFreezeMonth"), ⛔ of this gate:
  // `pool/spawn` is not in MONEY_SPECIFIER (the commit itself spawns pools).
});
