// @twt/eslint-config-twt — rule coverage.
//
// Lints code snippets through the ACTUAL shared flat config (index.js) via the
// ESLint Node API, asserting the D1-1.6 `pg`-import rule (Story 1.16a) fires
// and is carved out correctly, and that the pre-existing cross-workspace
// relative-import ban still fires (regression guard).

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import config, { jobsServerConfig, serverConfig } from './index.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

async function lint(code, relFilePath, cwd = repoRoot, overrideConfig = config) {
  const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig });
  const [result] = await eslint.lintText(code, { filePath: path.join(cwd, relFilePath) });
  return result.messages;
}

const ruleIds = (messages, ruleId) => messages.filter((m) => m.ruleId === ruleId);
const PG_RULE = '@typescript-eslint/no-restricted-imports';
const BASE_RULE = 'no-restricted-imports';

describe('D1-1.6 — pg-import containment rule', () => {
  it('fires on a value `import pg from "pg"` in the application layer', async () => {
    const messages = await lint(
      "import pg from 'pg';\nexport const p = new pg.Pool();\n",
      'apps/api/src/rogue-pool.ts',
    );
    expect(ruleIds(messages, PG_RULE)).toHaveLength(1);
  });

  it('allows `import type pg from "pg"` everywhere (typing an injected pool)', async () => {
    const messages = await lint(
      "import type pg from 'pg';\nexport function f(_p: pg.Pool): void {}\n",
      'apps/api/src/uses-pool-type.ts',
    );
    expect(ruleIds(messages, PG_RULE)).toHaveLength(0);
  });

  it('carves out the data layer (packages/domain) where the real pool is built', async () => {
    const messages = await lint(
      "import pg from 'pg';\nexport const pool = new pg.Pool();\n",
      'packages/domain/src/db.ts',
    );
    expect(ruleIds(messages, PG_RULE)).toHaveLength(0);
  });

  it('carves out test code that constructs real pools by necessity', async () => {
    const spec = await lint(
      "import pg from 'pg';\nconst pool = new pg.Pool();\n",
      'packages/events/tests/append-event.test.ts',
    );
    expect(ruleIds(spec, PG_RULE)).toHaveLength(0);

    const jobsTest = await lint(
      "import pg from 'pg';\nconst pool = new pg.Pool();\n",
      'apps/jobs/tests/audit/mirror.test.ts',
    );
    expect(ruleIds(jobsTest, PG_RULE)).toHaveLength(0);
  });

  it('carves out db.ts when linted from the package cwd (real `eslint .` scenario)', async () => {
    // Each workspace runs `eslint .` from its own dir, so `files` globs match
    // package-relative — this is the regression guard for the cwd gotcha.
    const domainCwd = path.join(repoRoot, 'packages/domain');
    const dbModule = await lint(
      "import pg from 'pg';\nexport const pool = new pg.Pool();\n",
      'src/db.ts',
      domainCwd,
    );
    expect(ruleIds(dbModule, PG_RULE)).toHaveLength(0);

    const testUtil = await lint(
      "import pg from 'pg';\nexport const pool = new pg.Pool();\n",
      'src/test-utils/integration-setup.ts',
      domainCwd,
    );
    expect(ruleIds(testUtil, PG_RULE)).toHaveLength(0);
  });

  it('still fires from a package cwd on a non-carved-out source file', async () => {
    const apiCwd = path.join(repoRoot, 'apps/api');
    const messages = await lint(
      "import pg from 'pg';\nexport const p = new pg.Pool();\n",
      'src/modules/rogue.ts',
      apiCwd,
    );
    expect(ruleIds(messages, PG_RULE)).toHaveLength(1);
  });

  it('does not ban the unrelated `pg-boss` module', async () => {
    const messages = await lint(
      "import { PgBoss } from 'pg-boss';\nexport const b = PgBoss;\n",
      'packages/queue/src/index.ts',
    );
    expect(ruleIds(messages, PG_RULE)).toHaveLength(0);
  });
});

describe('cross-workspace relative-import ban (regression guard)', () => {
  it('still fires on a relative cross-workspace import', async () => {
    const messages = await lint(
      "import { x } from '../../packages/events/src/index.js';\nexport const y = x;\n",
      'apps/api/src/cross.ts',
    );
    expect(ruleIds(messages, BASE_RULE)).toHaveLength(1);
  });
});

describe('Story 14.7a — the SERVER preset bans raw console in deployed paths (ADR-0050 contract 1.1)', () => {
  const CONSOLE = "export function f(): void {\n  console.log('x');\n}\n";
  const lintServer = (rel, cwd = repoRoot) => lint(CONSOLE, rel, cwd, serverConfig);

  it('fires on console in a deployed file — from the repo root AND from the package cwd (the real `eslint .`)', async () => {
    expect(ruleIds(await lintServer('apps/jobs/src/scheduler/x.ts'), 'no-console')).toHaveLength(1);
    expect(ruleIds(await lintServer('src/scheduler/x.ts', path.join(repoRoot, 'apps/jobs')), 'no-console')).toHaveLength(1);
    expect(ruleIds(await lintServer('src/notifications/delivery.ts', path.join(repoRoot, 'packages/domain')), 'no-console')).toHaveLength(1);
  });

  const lintJobs = (rel) => lint(CONSOLE, rel, path.join(repoRoot, 'apps/jobs'), jobsServerConfig);
  const consoleErrors = (messages) => messages.filter((m) => ['no-console', 'no-restricted-globals', 'no-restricted-properties'].includes(m.ruleId));

  it.each([
    'src/x.test.ts',
    'src/x.spec.ts',
    'tests/x.ts',
    'src/test-utils/x.ts',
    'scripts/migrate.ts',
    'drizzle.config.ts',
  ])('carves out the role file %s (package cwd, the server preset)', async (rel) => {
    expect(consoleErrors(await lintServer(rel, path.join(repoRoot, 'apps/jobs')))).toHaveLength(0);
  });

  it.each([
    'src/audit/cli.ts',
    'src/audit/integrity-cli.ts',
    'src/audit/mirror.ts',
    'src/contribution-projection-backfill.ts',
    'src/field-worker-login-index-backfill-cli.ts',
    'src/field-worker-number-overlap-report-cli.ts',
    'src/sms-otp-preflight-cli.ts',
  ])('carves out the CLI file %s ONLY in the jobs config (CR1-P23)', async (rel) => {
    expect(consoleErrors(await lintJobs(rel))).toHaveLength(0);
    // ⭐ control: the SAME path under the plain server preset (any other package) is a deployed path
    expect(consoleErrors(await lintServer(rel, path.join(repoRoot, 'apps/jobs'))).length).toBeGreaterThan(0);
    expect(consoleErrors(await lintServer(rel, path.join(repoRoot, 'packages/domain'))).length).toBeGreaterThan(0);
  });

  // The value-form legs name the SPECIFIC rule (CR2-P45): `no-console` reports member access only, so a leg that merely counts "any
  // console error" passes even with the new rules deleted.
  it.each([
    ['log: console as a value', "export const sink = { log: console };\n", 'no-restricted-globals'],
    ['const c = console', "const c = console;\nc.log('x');\n", 'no-restricted-globals'],
    ['destructuring', "const { warn } = console;\nwarn('x');\n", 'no-restricted-globals'],
    ['globalThis.console', "globalThis.console.log('x');\n", 'no-restricted-properties'],
    ['global.console', "global.console.log('x');\n", 'no-restricted-properties'],
    ["console['log']", "console['log']('x');\n", 'no-restricted-globals'],
  ])('bans console as a VALUE in a deployed path: %s (CR1-P22, CR2-P45)', async (_n, code, rule) => {
    const cwd = path.join(repoRoot, 'apps/jobs');
    expect(ruleIds(await lint(code, 'src/scheduler/x.ts', cwd, serverConfig), rule).length).toBeGreaterThan(0);
    // and the carve-outs still silence the value forms
    expect(consoleErrors(await lint(code, 'tests/x.ts', cwd, serverConfig))).toHaveLength(0);
  });

  it('does ⛔ carve out a jobs file merely NAMED like a CLI elsewhere (by path, ⛔ a *-cli glob)', async () => {
    expect(ruleIds(await lintJobs('src/scheduler/report-cli.ts'), 'no-console')).toHaveLength(1);
  });

  it('the BASE config (non-server packages: admin, mobile) keeps console allowed — and the pg ban is unchanged in the server preset', async () => {
    expect(ruleIds(await lint(CONSOLE, 'apps/admin/src/x.ts'), 'no-console')).toHaveLength(0);
    const pgMessages = await lint("import pg from 'pg';\nexport const p = new pg.Pool();\n", 'apps/api/src/rogue.ts', repoRoot, serverConfig);
    expect(ruleIds(pgMessages, PG_RULE)).toHaveLength(1);
  });
});
