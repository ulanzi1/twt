// scripts/access-wrapper-invariants/check.ts
//
// access-wrapper-invariants CI gate — the I-3 "access wrapper is the new TOCTOU"
// family. ONE gate, THREE mechanized invariants, each over its own scan roots:
//
//   (1) VALIDITY caller/internal fail-closed (Epic-4 AI-4-3) — every validity
//       ACCESS ENTRYPOINT (exported `async` fn returning
//       `Promise<…MemberValidityPayload>`) in packages/validity-service/src must
//       declare a caller-XOR-internal marker and fail CLOSED when neither is
//       supplied (the Story 4.6 omitted-caller default-open defect).
//
//   (2) CONSTANT-TIME secret compare (Epic-5 AI-5-1, Epic-6 AI-6-1) — within any
//       VERIFICATION CONTEXT on the access surface (packages/channels + the apps/api
//       channel entrypoints + the Epic-6 CLAIM surface), a compare of two runtime
//       values must go through an approved constant-time comparator, never `===`/
//       `!==`/`.includes`/`.startsWith`/`.localeCompare` (the Story 5.4
//       `hub.verify_token` timing side-channel).
//
//   (3) COMPENSATING-AUDIT mechanization (Epic-5 AI-5-3 / ADR-0030, Epic-6 AI-6-1) —
//       on the SAME access surface, a direct `audit.writeAuditEntry` call is
//       non-conformant unless the file is a named AI-4-3(d) isolated-best-effort
//       exemption. `packages/domain/src/audit/compensating.ts`
//       (`withCompensatingAudit` / `writeRolledBackAudit`) is the sole sanctioned
//       caller for every other mutation+audit pairing on this surface.
//
// Invariants (2)+(3) scan the channel surface AND — as of AI-6-1 — Epic-6's claim
// surface (apps/api/src/modules/{claims,nominee} + packages/domain/src/claim), so
// the gate reads the code THIS epic was about, not just last epic's. Per the
// standing per-epic scope-extension convention, this scope grows with each epic's
// primitive access story and is complete only when an invariant has MEANINGFUL
// semantic coverage of the new surface (see CLAIM_ROOTS below).
//
// This closes the AI-4-3 → AI-5-1 → AI-5-3 → AI-6-1 chain: the gate now honestly
// reads the code each commitment was about. The remaining access-wrapper checklist
// items (independent caller-auth, HMAC-not-raw-PII audit hashing, permission-key
// scope match, claim route ownership/IDOR) stay CONVENTION + reviewer checklist —
// judgment calls a heuristic lint would false-positive on. See
// docs/access-wrapper-invariants.md.
//
// INVARIANT SCAN of the declared scope — NOT a git-diff (mirror domain-invariants /
// member-state-invariant; NO fetch-depth: 0). DB/network-free. Precision-scoped →
// self-green by construction: the validity invariant only fires on unguarded
// validity entrypoints; the secret-compare invariant only fires inside a
// verification context; the compensating-audit invariant only fires on a direct
// `audit.writeAuditEntry` call outside the canonical helper + named exemptions, and
// the shipped code already routes every compensatable write through it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  type AccessWrapperFinding,
  formatCompensatingAuditFinding,
  formatFinding,
  formatSecretCompareFinding,
  scanAccessWrapperInvariant,
  scanCompensatingAuditInvariant,
  scanSecretCompareInvariant,
} from './lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');

/** (1) validity caller/internal fail-closed — AI-4-3. */
const VALIDITY_ROOTS = ['packages/validity-service/src'];

/** (2) channel constant-time secret compare — AI-5-1. The Epic-5 access surface. */
const CHANNEL_ROOTS = [
  'packages/channels/src',
  'apps/api/src/modules/channel-webhooks',
  'apps/api/src/modules/wa-opt-in',
  'apps/api/src/modules/telegram-opt-in',
  'apps/api/src/modules/channel-config',
  'apps/api/src/modules/degraded-mode',
  'apps/api/src/modules/device-token',
  // Story 5.14 — the Trust's announcement channels (the config PUT under `withCompensatingAudit`).
  'apps/api/src/modules/announcement-channels',
];

/**
 * (3) claim access surface — AI-6-1. Epic 6's highest-stakes access surface
 * (₹50L adjudication, step-up-OTP revision, appeal reviewer-conflict, KMS, and
 * audit-after-mutation pairs). The secret-compare (f) and compensating-audit (g)
 * invariants scan this surface too, so the gate reads the code THIS epic was about
 * — not just last epic's. Per the standing per-epic scope-extension convention
 * (docs/access-wrapper-invariants.md), scope is extended when an epic's primitive
 * access surface lands, and is complete only when an invariant has MEANINGFUL
 * semantic coverage of it — not merely a green scan over new files.
 *
 * Meaningful coverage here: (g) bites a future bare `audit.writeAuditEntry`
 * bypassing the surface's `withCompensatingAudit` (consent) / `emitAuthAudit`
 * (post-commit sink) patterns; (f) bites a future LOCAL credential compare (today
 * claim step-up-OTP delegates to the already-scanned auth OTP service). The
 * validity (1) invariant is NOT run here — no `MemberValidityPayload` boundary
 * exists on the claim surface, so it would be vacuous for the wrong reason.
 */
const CLAIM_ROOTS = [
  'apps/api/src/modules/claims',
  'apps/api/src/modules/nominee',
  'packages/domain/src/claim',
];

/** The full Epic-5 + Epic-6 access surface scanned by the (f) and (g) invariants. */
const ACCESS_SURFACE_ROOTS = [...CHANNEL_ROOTS, ...CLAIM_ROOTS];

/**
 * Story 12.2 (`2026-11-01-433`; Task 7) — the Epic-12 module surface: the admin module routes (the first production caller
 * of the 12.1 primitive — every write pairs through `withCompensatingAudit`) and the domain primitive (which must NEVER
 * call it — I11 / QE22). Scanned by the COMPENSATING-AUDIT invariant ONLY: the surface holds ⛔ secret-VERIFICATION context,
 * so the constant-time-compare invariant would pass vacuously for the wrong reason. DIRECTORIES only (`collectTsFiles` →
 * `readdirSync`; a file root throws ENOTDIR). ⚠ The activation sweep (`apps/jobs/src/scheduler/module-activation.ts`) is ⛔
 * scanned — apps/jobs is outside this gate; its audit pairing is pinned by its own test.
 * ⭐ DATED 2026-11-21 (Story 12.5, `2026-11-21-483` QE3 (A); Task 7) — this note used to say the lead hand-off signing key is "read
 * by no code here"; that is no longer true. The SECRET VALUE is now read — by the lead-handoff sweep in `apps/jobs`, OUTSIDE these
 * roots — and used to SIGN (`marketplace/lead-envelope.ts`, `createHmac`, inside them). TWT signs and never VERIFIES a partner's
 * signature, so (f) still does not apply here, now for that reason. The new domain files (`lead-handoff.ts`, `lead-envelope.ts`,
 * `lead-member-fields.ts`) are inside `packages/domain/src/marketplace` and already covered by (g): ⛔ of them calls the audit
 * wrapper. The sweep's bare `module.lead_handoff_attempted` line and its decrypt wrapper live in `apps/jobs`, outside, BY DESIGN —
 * pinned by `apps/jobs/tests/module-lead-handoff.test.ts`.
 */
const MARKETPLACE_ROOTS = ['apps/api/src/modules/marketplace', 'packages/domain/src/marketplace'];

/**
 * Story 13.1 (Task 9; AC11) — the field-worker surface: the registration route (the first production caller of the field-worker
 * primitive — its write pairs through `withCompensatingAudit`) and the domain primitive (which must NEVER call it — QE14).
 * Scanned by the COMPENSATING-AUDIT invariant ONLY (its own const — ⛔ an edit of `MARKETPLACE_ROOTS`): the surface verifies ⛔
 * secret, so the constant-time-compare invariant would pass vacuously. DIRECTORIES only (a file root throws ENOTDIR).
 */
const FIELD_WORKER_ROOTS = ['apps/api/src/modules/field-worker', 'packages/domain/src/field-worker'];

/**
 * Story 14.3 (decision `2026-11-20-467` DL10; AC13) — the data-protection surface: the breach register's routes (open, append and
 * the AUDITED detail read each pair through `withCompensatingAudit` — the read's intent line IS its disclosure record) and the
 * domain accessors (which must NEVER call the wrapper). Scanned by the COMPENSATING-AUDIT invariant ONLY (its own const — ⛔ an
 * edit of another story's): the surface verifies ⛔ secret. DIRECTORIES only (a file root throws ENOTDIR).
 */
const DATA_PROTECTION_ROOTS = ['apps/api/src/modules/data-protection', 'packages/domain/src/breach'];

/**
 * Story 12.3 (Task 5; Decision `2026-12-01-538`) — the member's partner-offer surface: the interest submit (two nested
 * `withCompensatingAudit` — `module.lead_submitted` around `module.lead_handoff_recorded`) and the withdraw
 * (`module.lead_interest_withdrawn`). Scanned by the COMPENSATING-AUDIT invariant ONLY (its own const — ⛔ an edit of
 * `MARKETPLACE_ROOTS`, the `FIELD_WORKER_ROOTS` precedent). Its domain half is `packages/domain/src/marketplace` (already in
 * `MARKETPLACE_ROOTS`). ⚠ The scan proves the ABSENCE of a direct `writeAuditEntry` here — nothing more. DIRECTORIES only.
 */
const MODULES_SHELF_ROOTS = ['apps/api/src/modules/modules-shelf'];

/**
 * Story 14.1 (TR12; Decision `2026-12-15-594`) — the disaster-window surface: propose / confirm / withdraw / end, each a
 * `withCompensatingAudit` chain line (`pariwar.disaster_window.*`). Scanned by the COMPENSATING-AUDIT invariant ONLY (its own
 * const — the `FIELD_WORKER_ROOTS` precedent). ⚠ The scan proves the ABSENCE of a direct `writeAuditEntry` here — nothing more;
 * the module's own E2E spec proves the wrapper is used (the intent + `_rolled_back` pair). DIRECTORIES only.
 * ⚠ These paths are DATA here (a roots list) — the `disaster-mode-invariant` gate's leg (ii) exempts this file by name.
 */
const DISASTER_WINDOW_ROOTS = ['apps/api/src/modules/disaster-window', 'packages/domain/src/disaster-window'];

function collectTsFiles(absDir: string, acc: string[]): void {
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const abs = path.join(absDir, entry.name);
    if (entry.isDirectory()) collectTsFiles(abs, acc);
    else if (
      entry.isFile() &&
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.d.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.spec.ts')
    ) {
      acc.push(abs);
    }
  }
}

/** Collect every scannable .ts file under a root set; a missing root is a hard error. */
function filesForRoots(roots: string[]): string[] {
  const files: string[] = [];
  for (const root of roots) {
    const absRoot = path.join(repoRoot, root);
    if (!fs.existsSync(absRoot)) {
      console.error(`✗ access-wrapper-invariants gate: scan root '${root}' not found`);
      process.exit(1);
    }
    collectTsFiles(absRoot, files);
  }
  files.sort();
  return files;
}

/** Run one invariant scanner over its root set; return findings + formatted lines. */
function runInvariant(
  label: string,
  roots: string[],
  scan: (file: string, source: string) => AccessWrapperFinding[],
  format: (f: AccessWrapperFinding) => string,
): { findings: AccessWrapperFinding[]; lines: string[] } {
  const files = filesForRoots(roots);
  console.log(`▸ ${label} — ${files.length} file(s) under ${roots.join(', ')}`);
  const findings: AccessWrapperFinding[] = [];
  for (const abs of files) {
    const rel = path.relative(repoRoot, abs).split(path.sep).join('/');
    findings.push(...scan(rel, fs.readFileSync(abs, 'utf8')));
  }
  return { findings, lines: findings.map(format) };
}

function main(): void {
  console.log('access-wrapper-invariants gate — three mechanized slices of the I-3 access-wrapper family\n');

  const validity = runInvariant(
    'AI-4-3 validity caller/internal fail-closed',
    VALIDITY_ROOTS,
    scanAccessWrapperInvariant,
    formatFinding,
  );
  const secret = runInvariant(
    'AI-5-1/6-1 constant-time secret compare (channel + claim surface)',
    ACCESS_SURFACE_ROOTS,
    scanSecretCompareInvariant,
    formatSecretCompareFinding,
  );
  const compensatingAudit = runInvariant(
    'AI-5-3/6-1 compensating-audit mechanization (channel + claim + module + member-offers + field-worker + data-protection + disaster-window surface)',
    [
      ...ACCESS_SURFACE_ROOTS,
      ...MARKETPLACE_ROOTS,
      ...MODULES_SHELF_ROOTS,
      ...FIELD_WORKER_ROOTS,
      ...DATA_PROTECTION_ROOTS,
      ...DISASTER_WINDOW_ROOTS,
    ],
    scanCompensatingAuditInvariant,
    formatCompensatingAuditFinding,
  );

  const allLines = [...validity.lines, ...secret.lines, ...compensatingAudit.lines];
  console.log('\n▸ Findings');
  if (allLines.length === 0) {
    console.log('  ✓ validity entrypoints fail closed on an omitted caller');
    console.log('  ✓ every verification context (channel + claim) uses a constant-time secret compare');
    console.log('  ✓ every mutation+audit pairing (channel + claim + module + field-worker + data-protection + disaster-window) flows through withCompensatingAudit\n');
    console.log('✓ access-wrapper-invariants gate passed');
    return;
  }

  for (const line of allLines) console.error(`  ✗ ${line}`);
  console.error(
    `\n✗ access-wrapper-invariants gate FAILED with ${allLines.length} finding(s).\n` +
      '  (1) A validity entrypoint that returns the full payload without a caller/internal marker\n' +
      '      hands an unredacted, unaudited payload to a caller that forgot to authenticate (Story 4.6).\n' +
      '      Fix: `if (!opts.caller && !opts.internal) throw ...` as step 0.\n' +
      '  (2) A verification context comparing two runtime values with `===`/`!==`/`.includes`/etc. leaks a\n' +
      '      timing side-channel on a credential (Story 5.4). Fix: route it through `timingSafeEqual` /\n' +
      '      `timingSafeEqualString` / `timingSafeHashCompare`.\n' +
      '  (3) A direct `audit.writeAuditEntry` call outside `withCompensatingAudit` / `writeRolledBackAudit`\n' +
      '      can let the audit ledger claim a mutation that never durably landed (ADR-0030). Fix: route it\n' +
      '      through `audit.withCompensatingAudit`, or add a named file exemption if this is a genuine\n' +
      '      AI-4-3(d) isolated-best-effort write with no rollback-capable tx in scope.\n' +
      '  See docs/access-wrapper-invariants.md.',
  );
  process.exit(1);
}

try {
  main();
} catch (err: unknown) {
  console.error(
    `\n✗ access-wrapper-invariants gate ERRORED: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
}
