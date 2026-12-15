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
  scanWorkflowIf,
} from './lib.js';

const legs = (fs: { leg: string }[]) => fs.map((f) => f.leg);

describe('leg (i) — reach: the module used outside its allowlist', () => {
  it('⭐ the expected extension — an apps/jobs file importing the `disasterWindow` namespace — is FOUND (14.2 adds it, with review)', () => {
    const f = scanFile('apps/jobs/src/disaster-dispatch.ts', `import { disasterWindow } from '@twt/domain';\nvoid disasterWindow;\n`);
    expect(legs(f)).toEqual(['reach']);
  });
  it('a relative path through `disaster-window/`, a re-export and a dynamic import are each found', () => {
    expect(findModuleUses('x.ts', `import { getActiveDisasterWindow } from '../disaster-window/active.js';`)).toHaveLength(1);
    expect(findModuleUses('x.ts', `export * from './disaster-window/index.js';`)).toHaveLength(1);
    expect(findModuleUses('x.ts', `const m = await import('../disaster-window/persist.js');`)).toHaveLength(1);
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

describe('leg (ii) — prohibited roots', () => {
  it('a module use, an Identifier and a raw-SQL string naming the window are each found under a prohibited root', () => {
    expect(legs(scanFile('packages/domain/src/consent/x.ts', `import { disasterWindow } from '@twt/domain';`))).toContain('prohibited');
    expect(scanProhibited('packages/domain/src/audit/x.ts', `const pariwarDisasterWindows = 1;`)).toHaveLength(1);
    expect(scanProhibited('packages/domain/src/rbac/x.ts', 'const q = sql`SELECT 1 FROM pariwar_disaster_windows WHERE x`;')).toHaveLength(1);
    expect(scanProhibited('apps/api/src/middleware/x.ts', `const s = 'disaster-window';`)).toHaveLength(1);
  });
  it('a script under scripts/ naming the window is found', () => {
    expect(legs(scanFile('scripts/some-gate/check.ts', `export const skipWhen = 'disaster_window_active';`))).toEqual(['prohibited']);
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
    expect(scanWorkflowIf('ci.yml', `jobs:\n  x:\n    if: \${{ !vars.DISASTER_MODE }}\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `    steps:\n      - if: env.disaster == 'on'\n`)).toHaveLength(1);
    expect(scanWorkflowIf('ci.yml', `      - run: pnpm disaster-mode:check\n`)).toEqual([]);
  });
});

describe('leg (iii) — no switch inside the module', () => {
  const at = 'packages/domain/src/disaster-window/x.ts';
  it('process.env, deps.config, AppDeps[\'config\'], the flags namespace and a config module are each found', () => {
    expect(scanNoSwitch(at, `const x = process.env.DISASTER;`)).toHaveLength(1);
    expect(scanNoSwitch(at, `const x = process.env['DISASTER'];`).length).toBeGreaterThanOrEqual(1);
    expect(scanNoSwitch(at, `function f(deps: { config: unknown }) { return deps.config; }`)).toHaveLength(1);
    expect(scanNoSwitch(at, `type C = AppDeps['config'];`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { featureFlags } from '@twt/domain';`)).toHaveLength(1);
    expect(scanNoSwitch(at, `import { loadConfig } from '../../config.js';`)).toHaveLength(1);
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
  it('the shared re-check file is on the window path; the IST month needs ⛔ pool/spawn (computed in SQL)', () => {
    expect(legs(scanFile('packages/domain/src/claim/commit-recheck.ts', `import { x } from '../contribution/ledger.js';`))).toEqual(['no-money']);
    expect(scanNoMoney(at, `import { sql } from 'drizzle-orm';`)).toEqual([]);
  });
});
