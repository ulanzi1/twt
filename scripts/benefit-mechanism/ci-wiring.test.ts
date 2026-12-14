// scripts/benefit-mechanism/ci-wiring.test.ts
//
// Story 14.5 (D4 = A) — check the FR-100 benefit-mechanism gate's file structure WHEN THIS TEST EXECUTES.
// The mirror of Story 14.4's scripts/schema-diff/ci-wiring.test.ts, over the same THREE wirings: the
// `benefit-mechanism` job in .github/workflows/ci.yml, the two root package.json scripts it calls, and the
// `benefit-mechanism` line of scripts/ci-local.sh.
//
// ⚠ THE SAME HONEST LIMIT AS 14.4's: this runs under `pnpm benefit:test`, which CI invokes only inside the
// same job. Deleting or skipping that job, or making `benefit:test` a successful no-op, disables this check
// too. Direct mutant invocations prove the assertions bite; they do not prove normal CI will execute them
// after such a change. Independent execution is unbuilt (14.4-N4); `scripts/land.sh` accepts a skipped or
// ABSENT job.
//
// ⚠ Each leg reads the STRUCTURE, never "the first occurrence of a string": ci.yml is parsed as YAML and
// only the job's own `steps[].run` values count (its header comment names the gate's commands);
// ci-local.sh is matched on its top-level `run "benefit-mechanism" "…"` invocation line, never a comment.
//
// What this pin does NOT prove: that GitHub runs the workflow (history — Story 14.5's research document,
// Leg 1), that `land.sh` requires this job (it does not), or that the scanners are right (lib.test.ts).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const BENEFIT_TEST = 'pnpm benefit:test';
const BENEFIT_CHECK = 'pnpm benefit:check';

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

function benefitMechanismJob(): Job {
  const wf = parseYaml(read('.github/workflows/ci.yml')) as { jobs?: Record<string, Job> };
  const job = wf.jobs?.['benefit-mechanism'];
  if (job === undefined) throw new Error('ci.yml has no `benefit-mechanism` job');
  return job;
}

describe('Story 14.5 D4 — the benefit-mechanism gate is wired into the merge path', () => {
  it('ci.yml: the `benefit-mechanism` job runs `pnpm benefit:test` then `pnpm benefit:check` as its own steps', () => {
    const runs = (benefitMechanismJob().steps ?? []).map((s) => s.run?.trim()).filter(Boolean);
    expect(runs).toContain(BENEFIT_TEST);
    expect(runs).toContain(BENEFIT_CHECK);
    expect(runs.indexOf(BENEFIT_TEST)).toBeLessThan(runs.indexOf(BENEFIT_CHECK));
  });

  it('ci.yml: the job and its steps carry no `if:` and no `continue-on-error` (so the job is not made skippable and a step cannot pass red)', () => {
    const job = benefitMechanismJob();
    expect(job.if).toBeUndefined();
    expect(job['continue-on-error']).toBeUndefined();
    for (const step of job.steps ?? []) {
      expect(step.if, `step ${JSON.stringify(step.run ?? step)}`).toBeUndefined();
      expect(step['continue-on-error'], `step ${JSON.stringify(step.run ?? step)}`).toBeUndefined();
    }
  });

  it('package.json: `benefit:check` runs the gate entrypoint and `benefit:test` runs this folder', () => {
    const scripts = (JSON.parse(read('package.json')) as { scripts?: Record<string, string> }).scripts ?? {};
    expect(scripts['benefit:check']).toBe('tsx scripts/benefit-mechanism/check.ts');
    expect(scripts['benefit:test']).toBe('vitest run scripts/benefit-mechanism');
  });

  it('ci-local.sh: exactly one top-level `run "benefit-mechanism"` line, running both scripts', () => {
    const lines = read('scripts/ci-local.sh')
      .split('\n')
      .filter((l) => /^run\s+"benefit-mechanism"\s/.test(l));
    expect(lines).toHaveLength(1);
    const cmd = /^run\s+"benefit-mechanism"\s+"([^"]*)"\s*$/.exec(lines[0])?.[1];
    expect(cmd).toBe(`${BENEFIT_TEST} && ${BENEFIT_CHECK}`);
  });
});
