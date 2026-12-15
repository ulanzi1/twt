// scripts/disaster-mode-invariant/check.ts — Story 14.1 (AC8). The gate's entrypoint (`pnpm disaster-mode:check`).
//
// Scans every git-TRACKED `.ts` / `.tsx` file (⛔ node_modules, ⛔ build output — `git ls-files`) with `scanFile`, and every
// `.github/workflows/*.yml` with `scanWorkflowIf`. Exits 1 on any finding, naming leg, file and line. See README.md for what
// each leg covers and what it cannot see.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Finding, formatFinding, scanFile, scanWorkflowIf } from './lib.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function tracked(patterns: string[]): string[] {
  return execFileSync('git', ['ls-files', '-z', '--', ...patterns], { cwd: repoRoot, encoding: 'utf8' })
    .split('\0')
    .filter((f) => f.length > 0 && fs.existsSync(path.join(repoRoot, f)));
}

function main(): void {
  console.log('disaster-mode-invariant gate — a disaster window only paces; it never reaches a safeguard (Story 14.1 AC8)\n');
  const findings: Finding[] = [];
  const files = tracked(['*.ts', '*.tsx']).filter((f) => !f.includes('node_modules/') && !f.endsWith('.d.ts'));
  for (const f of files) findings.push(...scanFile(f, fs.readFileSync(path.join(repoRoot, f), 'utf8')));
  const workflows = tracked(['.github/workflows/*.yml', '.github/workflows/*.yaml']);
  for (const f of workflows) findings.push(...scanWorkflowIf(f, fs.readFileSync(path.join(repoRoot, f), 'utf8')));

  console.log(`▸ Scanned ${files.length} TypeScript files and ${workflows.length} workflow files`);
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
