// scripts/schema-diff/ci-wiring.test.ts
//
// Story 14.4 (D3) — the FR-100 schema-diff gate cannot silently vanish from the merge path. A pin over
// its THREE wirings: the `schema-diff` job in .github/workflows/ci.yml, the two root package.json
// scripts it calls, and the `schema-diff` line of scripts/ci-local.sh. Runs under `pnpm schema:test`,
// which the job itself runs — so deleting or neutering the job is caught by the job's own test run
// only while the job still exists; `scripts/land.sh` accepts an ABSENT job (Story 14.4 F4), which is
// exactly why this pin reads the workflow file rather than trusting the job to report on itself.
//
// ⚠ Each leg reads the STRUCTURE, never "the first occurrence of a string": ci.yml is parsed as YAML
// and only the job's own `steps[].run` values count (its header comment quotes `pnpm schema:check`);
// ci-local.sh is matched on its top-level `run "schema-diff" "…"` invocation line, never a comment.
//
// What this pin does NOT prove: that GitHub runs the workflow (that is history — Story 14.4's research
// document, Leg 1), that `land.sh` requires this job (it does not — F4), or that the scanners are
// right (lib.test.ts).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const SCHEMA_TEST = 'pnpm schema:test';
const SCHEMA_CHECK = 'pnpm schema:check';

interface Step {
  run?: string;
  if?: unknown;
  'continue-on-error'?: unknown;
}
interface Job {
  if?: unknown;
  'continue-on-error'?: unknown;
  steps?: Step[];
}

function schemaDiffJob(): Job {
  const wf = parseYaml(read('.github/workflows/ci.yml')) as { jobs?: Record<string, Job> };
  const job = wf.jobs?.['schema-diff'];
  if (job === undefined) throw new Error('ci.yml has no `schema-diff` job');
  return job;
}

describe('Story 14.4 D3 — the schema-diff gate is wired into the merge path', () => {
  it('ci.yml: the `schema-diff` job runs `pnpm schema:test` then `pnpm schema:check` as its own steps', () => {
    const runs = (schemaDiffJob().steps ?? []).map((s) => s.run?.trim()).filter(Boolean);
    expect(runs).toContain(SCHEMA_TEST);
    expect(runs).toContain(SCHEMA_CHECK);
    expect(runs.indexOf(SCHEMA_TEST)).toBeLessThan(runs.indexOf(SCHEMA_CHECK));
  });

  it('ci.yml: the job and its steps carry no `if:` and no `continue-on-error` (it can neither skip nor pass red)', () => {
    const job = schemaDiffJob();
    expect(job.if).toBeUndefined();
    expect(job['continue-on-error']).toBeUndefined();
    for (const step of job.steps ?? []) {
      expect(step.if, `step ${JSON.stringify(step.run ?? step)}`).toBeUndefined();
      expect(step['continue-on-error'], `step ${JSON.stringify(step.run ?? step)}`).toBeUndefined();
    }
  });

  it('package.json: `schema:check` runs the gate entrypoint and `schema:test` runs this folder', () => {
    const scripts = (JSON.parse(read('package.json')) as { scripts?: Record<string, string> }).scripts ?? {};
    expect(scripts['schema:check']).toBe('tsx scripts/schema-diff/check.ts');
    expect(scripts['schema:test']).toBe('vitest run scripts/schema-diff');
  });

  it('ci-local.sh: exactly one top-level `run "schema-diff"` line, running both scripts', () => {
    const lines = read('scripts/ci-local.sh')
      .split('\n')
      .filter((l) => /^run\s+"schema-diff"\s/.test(l));
    expect(lines).toHaveLength(1);
    const cmd = /^run\s+"schema-diff"\s+"([^"]*)"\s*$/.exec(lines[0])?.[1];
    expect(cmd).toBe(`${SCHEMA_TEST} && ${SCHEMA_CHECK}`);
  });
});
