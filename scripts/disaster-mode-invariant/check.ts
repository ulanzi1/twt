// scripts/disaster-mode-invariant/check.ts — Story 14.1 (AC8). The gate's entrypoint (`pnpm disaster-mode:check`).
//
// Scans every git-TRACKED TypeScript / JavaScript file (⛔ node_modules, ⛔ build output — `git ls-files`) with `scanFile`, the
// `.sh` / `.sql` / `.yml` files under a PROHIBITED root by line, and every `.github/workflows/*` and `.github/actions/**`
// YAML with `scanWorkflowIf` (parsed, so a block-scalar `if:` is seen). It also asserts it SCANNED enough (a vacuity floor). Exits 1 on any finding, naming leg, file and line. See README.md for what
// each leg covers and what it cannot see.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Finding, PROHIBITED_ROOTS, SOURCE_EXT, TEXT_EXT, formatFinding, inRoots, scanFile, scanWorkflowIf } from './lib.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function tracked(patterns: string[]): string[] {
  return execFileSync('git', ['ls-files', '-z', '--', ...patterns], { cwd: repoRoot, encoding: 'utf8' })
    .split('\0')
    .filter((f) => f.length > 0 && fs.existsSync(path.join(repoRoot, f)));
}

function main(): void {
  console.log('disaster-mode-invariant gate — a disaster window only paces; it never reaches a safeguard (Story 14.1 AC8)\n');
  const findings: Finding[] = [];
  const notVendored = (f: string) => !f.includes('node_modules/') && !f.endsWith('.d.ts');
  const sources = tracked(['*.ts', '*.tsx', '*.mts', '*.cts', '*.js', '*.jsx', '*.mjs', '*.cjs']).filter(notVendored);
  // Non-source text is scanned only under a prohibited root (where a window must never be named) — `.sh` wiring included.
  const texts = tracked(['*.sh', '*.bash', '*.sql', '*.yml', '*.yaml'])
    .filter(notVendored)
    .filter((f) => TEXT_EXT.test(f) && inRoots(f, PROHIBITED_ROOTS));
  const files = [...sources.filter((f) => SOURCE_EXT.test(f)), ...texts];
  for (const f of files) findings.push(...scanFile(f, fs.readFileSync(path.join(repoRoot, f), 'utf8')));
  const workflows = tracked(['.github/workflows/*.yml', '.github/workflows/*.yaml', '.github/actions/**/*.yml', '.github/actions/**/*.yaml']);
  for (const f of workflows) findings.push(...scanWorkflowIf(f, fs.readFileSync(path.join(repoRoot, f), 'utf8')));

  // ⭐ Vacuity floor — a gate that scanned nothing prints four green ticks. The pin is "far fewer than the repo has, far more than
  // zero", and two files the gate MUST have read (the module's own entry, and the workflow that runs the gate).
  const scanned = new Set([...files, ...workflows]);
  const MUST_SCAN = ['packages/domain/src/disaster-window/persist.ts', '.github/workflows/ci.yml', 'scripts/ci-local.sh'];
  const MIN_FILES = 3000; // the repo has ~4,400; a floor at ~70% still catches a shallow / sparse scan
  const vacuity: string[] = [];
  if (files.length < MIN_FILES) vacuity.push(`scanned only ${files.length} source/text files (floor ${MIN_FILES}) — an empty or shallow \`git ls-files\`?`);
  for (const m of MUST_SCAN) if (!scanned.has(m)) vacuity.push(`did not scan ${m}`);
  if (vacuity.length > 0) {
    console.log(`\n✗ disaster-mode-invariant gate is VACUOUS:\n${vacuity.map((v) => `  ✗ ${v}`).join('\n')}`);
    process.exit(1);
  }

  console.log(`▸ Scanned ${files.length} source / text files and ${workflows.length} workflow / action files`);
  if (findings.length === 0) {
    console.log('  ✓ (i)   the module is used only inside its allowlist');
    console.log('  ✓ (ii)  ⛔ disaster-window name or module use under a prohibited root; ⛔ workflow `if:` mentions disaster');
    console.log('  ✓ (iii) ⛔ env / config / flag switch in the module');
    console.log('  ✓ (iv)  ⛔ money-module import on the window path (direct imports only)\n');
    console.log('✓ disaster-mode-invariant gate passed');
    return;
  }
  console.log(`\n▸ Findings (${findings.length})`);
  for (const f of findings) console.log(formatFinding(f));
  console.log('\n✗ disaster-mode-invariant gate FAILED — see scripts/disaster-mode-invariant/README.md');
  process.exit(1);
}

main();
