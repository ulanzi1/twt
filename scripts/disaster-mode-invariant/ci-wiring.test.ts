// scripts/disaster-mode-invariant/ci-wiring.test.ts — Story 14.1 (AC8). The mirror of 14.5's
// scripts/benefit-mechanism/ci-wiring.test.ts, over the same THREE wirings: the `disaster-mode-invariant` job in
// .github/workflows/ci.yml, the two root package.json scripts it calls, and the `disaster-mode-invariant` line of
// scripts/ci-local.sh.
//
// ⚠ THE SAME HONEST LIMIT AS 14.4 / 14.5's: this runs under `pnpm disaster-mode:test`, which CI invokes only inside the same
// job. Deleting or skipping that job, or making `disaster-mode:test` a successful no-op, disables this check too. It proves the
// wiring AS IT STANDS when it executes — ⛔ that the gate "cannot be disabled".
//
// ⚠ Each leg reads the STRUCTURE, never "the first occurrence of a string" (TR13): ci.yml is parsed as YAML and only the
// job's own `steps[].run` values count; ci-local.sh is matched on its top-level `run "disaster-mode-invariant" "…"` line.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const TEST = 'pnpm disaster-mode:test';
const CHECK = 'pnpm disaster-mode:check';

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

function job(): Job {
  const wf = parseYaml(read('.github/workflows/ci.yml')) as { jobs?: Record<string, Job> };
  const j = wf.jobs?.['disaster-mode-invariant'];
  if (j === undefined) throw new Error('ci.yml has no `disaster-mode-invariant` job');
  return j;
}

describe('Story 14.1 AC8 — the disaster-mode invariant gate is wired into the merge path', () => {
  it('ci.yml: the job runs `pnpm disaster-mode:test` then `pnpm disaster-mode:check` as its own steps', () => {
    const runs = (job().steps ?? []).map((s) => s.run?.trim()).filter(Boolean);
    expect(runs).toContain(TEST);
    expect(runs).toContain(CHECK);
    expect(runs.indexOf(TEST)).toBeLessThan(runs.indexOf(CHECK));
  });

  it('ci.yml: the job and its steps carry ⛔ `if:` and ⛔ `continue-on-error`', () => {
    const j = job();
    expect(j.if).toBeUndefined();
    expect(j['continue-on-error']).toBeUndefined();
    for (const step of j.steps ?? []) {
      expect(step.if, `step ${JSON.stringify(step.run ?? step)}`).toBeUndefined();
      expect(step['continue-on-error'], `step ${JSON.stringify(step.run ?? step)}`).toBeUndefined();
    }
  });

  it('package.json: `disaster-mode:check` runs the entrypoint and `disaster-mode:test` runs this folder', () => {
    const scripts = (JSON.parse(read('package.json')) as { scripts?: Record<string, string> }).scripts ?? {};
    expect(scripts['disaster-mode:check']).toBe('tsx scripts/disaster-mode-invariant/check.ts');
    expect(scripts['disaster-mode:test']).toBe('vitest run scripts/disaster-mode-invariant');
  });

  it('ci-local.sh: exactly one top-level `run "disaster-mode-invariant"` line, running both scripts', () => {
    const lines = read('scripts/ci-local.sh')
      .split('\n')
      .filter((l) => /^run\s+"disaster-mode-invariant"\s/.test(l));
    expect(lines).toHaveLength(1);
    const cmd = /^run\s+"disaster-mode-invariant"\s+"([^"]*)"\s*$/.exec(lines[0]!)?.[1];
    expect(cmd).toBe(`${TEST} && ${CHECK}`);
  });
});
