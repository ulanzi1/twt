// Story 6.25 (Task 2.2; AC7; `2026-10-09-299` RE8; ADR-0040) — THE IDENTITY-DATA READ PATHS, fenced in code.
//
// ADR-0009 §5 (ratified) rests the confidentiality of identity data partly on *"the narrow apps/api auth repo as the sole query
// path"*; ADR-0040 (`drafted`) amends it to admit EXACTLY two more query sites for the staff email — Q1 (the recipient
// eligibility fragment: it may only TEST `EXISTS (SELECT 1 FROM admin_credentials …)`, projecting ⛔ column) and Q2
// (`readAdminEmailCiphertext`: ONLY `email_ciphertext`, ONE user). This fence makes that a check, ⛔ a convention:
//   (1) every source file under `apps/*/src`, `packages/*/src` and `scripts/` (⛔ `dist`, ⛔ `node_modules`, comments stripped)
//       that names `admin_credentials` / `adminCredentials` is on an EXACT allowlist;
//   (2) in the 6.25 identity-read module, every `SELECT … FROM admin_credentials` projects `1` (Q1) or exactly
//       `se_q2.email_ciphertext` (Q2, once), and every `se_ac.` column is `user_id`;
//   (3) every caller of `decryptAdminEmail` is on an EXACT allowlist (the barrel export makes it importable anywhere);
//   (4) ⭐ round 3 — the CAPABILITY, ⛔ only the name: every file naming the admin email's envelope context
//       (`ADMIN_EMAIL_ENCRYPTION_CONTEXT` / `ADMIN_EMAIL_FIELD_CLASS` in ANY form — round 5 — or a literal `fieldClass: 'admin_email'`)
//       is on an EXACT allowlist — a new `decryptTier1(…, ADMIN_EMAIL_ENCRYPTION_CONTEXT, …)` decrypts admin emails without the
//       helper's name.
// ⭐ POSITIVE CONTROL: one planted violation per rule, into a COPY of the scanned tree, IS caught by the same checker; a commented
// plant is ⛔ caught. A new reader or caller is a NEW ADR, ⛔ an allowlist edit.
// ⭐ WIDENED BY ADR-0043 (Story 11b.4a, `2026-10-27-412` MP10 (b) / MP11 — the memorial take-down approver email), entry by entry:
//   · Q3 (`packages/domain/src/memorial/takedown-approver-email-read.ts`) joins the reader allowlist AND gets projection rules of its
//     OWN (exactly ONE `SELECT 1 FROM admin_credentials`; the table is named ONCE and ⛔ joined; every column reached through ANY
//     alias of it — or the table's own name — is `user_id`) — rule (2) checks only Q1/Q2's module, so a new module would
//     otherwise escape the projection checks; ⚠ the first cut matched `SELECT … FROM admin_credentials` and the alias `mt_ac.`
//     only, so a `JOIN admin_credentials ac` projection was invisible (code review R27 (c));
//   · the take-down child joins the `decryptAdminEmail` allowlist;
//   · (5) NEW — every caller of Q2 (`readAdminEmailCiphertext`) is on an EXACT allowlist: ADR-0040 said *"called only by the
//     staff-email child"* and ADR-0043 admits ONE more; a third is a new ADR.
// ⭐ WIDENED BY ADR-0045 (Story 13.1g, `2026-11-12-463` AD1 / AD5 — the field worker move-notice email), entry by entry:
//   · Q4 (`packages/domain/src/field-worker/notice-email-eligibility-read.ts`) joins the reader allowlist with projection rules of its OWN
//     — Q3's, with Q4's alias `fn_ac` in place of `mt_ac` (exactly ONE `SELECT 1 FROM admin_credentials`; the table named ONCE and ⛔
//     joined; every column through any alias of it `user_id`) — and a `missing:` check;
//   · the move-notice child joins the `decryptAdminEmail` allowlist and the Q2 caller allowlist (Q2's THIRD caller). The envelope-context
//     allowlist is ⛔ widened: the child does not name the context (`-463` AD12's recorded variance). A further path is a new ADR.
// ⭐ WIDENED BY ADR-0052 (Story 6.22d, `2026-12-23-622` DL10 A; the Panel's `-623` Q6 A — the fraud register ban's Pariwar Admin email),
// entry by entry:
//   · Q5 (`packages/domain/src/fraud-register/pariwar-admin-email-read.ts`) joins the reader allowlist with projection rules of its OWN —
//     Q4's, with Q5's alias `fa_ac` (exactly ONE `SELECT 1 FROM admin_credentials`; the table named ONCE and ⛔ joined; every column
//     through any alias of it `user_id`) — and a `missing:` check;
//   · the ban email child joins the `decryptAdminEmail` allowlist and the Q2 caller allowlist (Q2's FOURTH caller). The envelope-context
//     allowlist is ⛔ widened: the child does not name the context. A further path is a new ADR.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');

const IDENTITY_TABLE = /\badmin_credentials\b|\badminCredentials\b/;
const DECRYPT = /\bdecryptAdminEmail\b/;
// Round 5 — ANY mention of either constant (optional chaining, a bracket key, a renamed destructure all name it), or the field class
// as a string literal next to `fieldClass`. ⚠ A context assembled from an UNNAMED literal elsewhere is out of a source fence's reach.
const ADMIN_EMAIL_CONTEXT = /\bADMIN_EMAIL_ENCRYPTION_CONTEXT\b|\bADMIN_EMAIL_FIELD_CLASS\b|['"]?fieldClass['"]?\s*:\s*['"`]admin_email['"`]/;
const Q_MODULE = 'packages/domain/src/claim/staff-email-identity-read.ts';
/** ADR-0043 — Q3, the memorial take-down approver's eligibility read. */
const Q3_MODULE = 'packages/domain/src/memorial/takedown-approver-email-read.ts';
/** ADR-0045 — Q4, the move-notice recipient's eligibility re-check. */
const Q4_MODULE = 'packages/domain/src/field-worker/notice-email-eligibility-read.ts';
/** ADR-0045 — the move-notice email child (Q2's third caller; decrypts AFTER its claiming commit). */
const Q4_CHILD = 'apps/jobs/src/scheduler/field-worker-notice-emails.ts';
/** ADR-0052 — Q5, the fraud register ban email's recipient read and re-check. */
const Q5_MODULE = 'packages/domain/src/fraud-register/pariwar-admin-email-read.ts';
/** ADR-0052 — the ban email child (Q2's fourth caller; decrypts AFTER its claiming commit). */
const Q5_CHILD = 'apps/jobs/src/scheduler/fraud-ban-pariwar-admin-emails.ts';
const READ_Q2 = /\breadAdminEmailCiphertext\b/;
/** The alias a statement gives the table (`admin_credentials ac`, `admin_credentials AS ac`) — ⛔ a keyword that merely follows it. */
const CREDENTIALS_ALIAS = /\badmin_credentials\s+(?:AS\s+)?(?!(?:WHERE|ON|USING|JOIN|INNER|LEFT|RIGHT|FULL|CROSS|GROUP|ORDER|LIMIT|AND|OR)\b)([A-Za-z_]\w*)/gi;

/** The ONLY files whose code names the admin credentials table (ADR-0009's repo + the schema family + ADR-0040's Q1 / Q2). */
const IDENTITY_ALLOWLIST = [
  'apps/api/src/modules/auth/admin/admin-auth.repo.ts',
  'packages/domain/src/schema/admin_credentials.ts',
  'packages/domain/src/schema/index.ts',
  'packages/domain/src/policies/identity-auth-rls.ts',
  Q_MODULE,
  // ADR-0043 — Q3 (the take-down approver's eligibility: `users.status` + `EXISTS admin_credentials` for ONE user_id).
  Q3_MODULE,
  // ADR-0045 — Q4 (the move-notice recipient: `users.status` + `EXISTS admin_credentials` + a matching grant, for ONE user_id).
  Q4_MODULE,
  // ADR-0052 — Q5 (the ban email's Pariwar Admin: `users.status` + `EXISTS admin_credentials` + a `pariwar_admin` grant, for ONE user_id).
  Q5_MODULE,
].sort();

/** The ONLY files whose code names `decryptAdminEmail` (its definition, the barrel, the API delegation, the 6.25 child). */
const DECRYPT_ALLOWLIST = [
  'packages/domain/src/encryption/admin-email.ts',
  'packages/domain/src/encryption/index.ts',
  'apps/api/src/modules/auth/shared/email-index.ts',
  'apps/jobs/src/scheduler/claim-suspicion-staff-emails.ts',
  // ADR-0043 — the memorial take-down approver-email child (decrypts AFTER its claiming commit, in memory only).
  'apps/jobs/src/scheduler/memorial-takedown-approver-emails.ts',
  // ADR-0045 — the move-notice email child.
  Q4_CHILD,
  // ADR-0052 — the ban email child.
  Q5_CHILD,
].sort();

/** (5) ADR-0043 — the ONLY files whose code names Q2 (`readAdminEmailCiphertext`): its definition and its TWO callers. */
const Q2_CALLER_ALLOWLIST = [
  Q_MODULE,
  'apps/jobs/src/scheduler/claim-suspicion-staff-emails.ts',
  // ADR-0043 — the SECOND caller ADR-0040's Q2 admits.
  'apps/jobs/src/scheduler/memorial-takedown-approver-emails.ts',
  // ADR-0045 — the THIRD.
  Q4_CHILD,
  // ADR-0052 — the FOURTH.
  Q5_CHILD,
].sort();

/** The ONLY files that name the admin email's context (its definition + barrel, the API's re-export, write path + request scope). */
const CONTEXT_ALLOWLIST = [
  'apps/api/src/context.ts',
  'apps/api/src/middleware/request-context/index.ts',
  'apps/api/src/modules/auth/shared/email-index.ts',
  'packages/domain/src/encryption/admin-email.ts',
  'packages/domain/src/encryption/index.ts',
].sort();

const SOURCE = /\.(?:ts|tsx|mts|cts|js|mjs)$/;

function walk(rel: string, out: Map<string, string>): void {
  const abs = path.join(repoRoot, rel);
  for (const name of readdirSync(abs)) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
    const childRel = `${rel}/${name}`;
    if (statSync(path.join(abs, name)).isDirectory()) walk(childRel, out);
    else if (SOURCE.test(name)) out.set(childRel, readFileSync(path.join(abs, name), 'utf-8'));
  }
}

/** The scanned tree: `apps/*\/src`, `packages/*\/src`, `scripts/`. */
function scanTree(): Map<string, string> {
  const files = new Map<string, string>();
  for (const group of ['apps', 'packages']) {
    for (const pkg of readdirSync(path.join(repoRoot, group))) {
      const src = path.join(repoRoot, group, pkg, 'src');
      try {
        if (statSync(src).isDirectory()) walk(`${group}/${pkg}/src`, files);
      } catch {
        // ⛔ src dir
      }
    }
  }
  walk('scripts', files);
  return files;
}

/**
 * The projection rules of a module that may only TEST `EXISTS (SELECT 1 FROM admin_credentials …)` (Q3, ADR-0043; Q4, ADR-0045):
 * exactly ONE `SELECT 1 FROM admin_credentials`; the table named ONCE and ⛔ joined; every column reached through ANY alias of it — or
 * the table's own name — is `user_id`. `alias` is the module's own (always checked, even if the FROM is rewritten); `rule` prefixes the
 * violation.
 */
function oneExistenceTest(files: ReadonlyMap<string, string>, module: string, alias: string, rule: string, out: string[]): void {
  const src = files.get(module);
  if (src === undefined) {
    out.push(`missing:${module}`);
    return;
  }
  const code = stripComments(src);
  const projections = [...code.matchAll(/\bSELECT\s+((?:(?!\bSELECT\b)[\s\S])*?)\s+FROM\s+admin_credentials\b/g)].map((m) => m[1]!.replace(/\s+/g, ' ').trim());
  for (const p of projections) if (p !== '1') out.push(`${rule}-projection:${p}`);
  if (projections.length !== 1) out.push(`${rule}-projection:count`);
  // R27 (c) — the table is named ONCE (the `SELECT 1 FROM` above): a JOIN, a comma-join or a drizzle table object is a second mention;
  // and a column through ANY alias of it, or through the table's own name, is `user_id` or a violation (`alias.*` included).
  if ((code.match(new RegExp(IDENTITY_TABLE.source, 'g')) ?? []).length !== 1) out.push(`${rule}-reference:count`);
  if (/\bJOIN\s+admin_credentials\b/i.test(code)) out.push(`${rule}-join`);
  const qualifiers = new Set(['admin_credentials', alias, ...[...code.matchAll(CREDENTIALS_ALIAS)].map((m) => m[1]!)]);
  for (const q of qualifiers) for (const m of code.matchAll(new RegExp(`\\b${q}\\.(\\w+|\\*)`, 'g'))) if (m[1] !== 'user_id') out.push(`${rule}-column:${m[1]!}`);
}

/** ⭐ ONE checker for the fence and its positive control. Returns every violation as `<rule>:<file>`. */
function violationsOf(files: ReadonlyMap<string, string>): string[] {
  const out: string[] = [];
  const identityReaders = [...files].filter(([, src]) => IDENTITY_TABLE.test(stripComments(src))).map(([f]) => f).sort();
  for (const f of identityReaders) if (!IDENTITY_ALLOWLIST.includes(f)) out.push(`reader:${f}`);
  const callers = [...files].filter(([, src]) => DECRYPT.test(stripComments(src))).map(([f]) => f).sort();
  for (const f of callers) if (!DECRYPT_ALLOWLIST.includes(f)) out.push(`decrypt-caller:${f}`);
  const contextUsers = [...files].filter(([, src]) => ADMIN_EMAIL_CONTEXT.test(stripComments(src))).map(([f]) => f).sort();
  for (const f of contextUsers) if (!CONTEXT_ALLOWLIST.includes(f)) out.push(`admin-email-context:${f}`);
  // (5) ADR-0043 — Q2's callers.
  const q2Callers = [...files].filter(([, src]) => READ_Q2.test(stripComments(src))).map(([f]) => f).sort();
  for (const f of q2Callers) if (!Q2_CALLER_ALLOWLIST.includes(f)) out.push(`q2-caller:${f}`);
  // ADR-0043 — Q3's OWN projection rules; ADR-0045 — Q4's, the same rules under its own alias and rule prefix.
  oneExistenceTest(files, Q3_MODULE, 'mt_ac', 'q3', out);
  oneExistenceTest(files, Q4_MODULE, 'fn_ac', 'q4', out);
  // ADR-0052 — Q5's, the same rules under its own alias and rule prefix.
  oneExistenceTest(files, Q5_MODULE, 'fa_ac', 'q5', out);
  const q = files.get(Q_MODULE);
  if (q === undefined) {
    out.push(`missing:${Q_MODULE}`);
  } else {
    const code = stripComments(q);
    const projections = [...code.matchAll(/\bSELECT\s+((?:(?!\bSELECT\b)[\s\S])*?)\s+FROM\s+admin_credentials\b/g)].map((m) => m[1]!.replace(/\s+/g, ' ').trim());
    for (const p of projections) if (p !== '1' && p !== 'se_q2.email_ciphertext') out.push(`projection:${p}`);
    if (projections.filter((p) => p === 'se_q2.email_ciphertext').length !== 1) out.push('projection:q2-count');
    if (projections.filter((p) => p === '1').length !== 1) out.push('projection:q1-count');
    for (const m of code.matchAll(/\bse_ac\.(\w+)/g)) if (m[1] !== 'user_id') out.push(`q1-column:${m[1]!}`);
  }
  return out;
}

describe('⛔ ADR-0040 — the identity-data read paths are EXACTLY the allowlisted ones', () => {
  const tree = scanTree();

  it('⭐ the real tree has ⛔ violation — and the allowlists are EXACT (every entry is actually a reader / caller)', () => {
    expect(violationsOf(tree)).toEqual([]);
    const readers = [...tree].filter(([, s]) => IDENTITY_TABLE.test(stripComments(s))).map(([f]) => f).sort();
    expect(readers).toEqual(IDENTITY_ALLOWLIST);
    const callers = [...tree].filter(([, s]) => DECRYPT.test(stripComments(s))).map(([f]) => f).sort();
    expect(callers).toEqual(DECRYPT_ALLOWLIST);
    const contextUsers = [...tree].filter(([, s]) => ADMIN_EMAIL_CONTEXT.test(stripComments(s))).map(([f]) => f).sort();
    expect(contextUsers).toEqual(CONTEXT_ALLOWLIST);
    // ADR-0043 — the Q2 caller list is EXACT too.
    const q2Callers = [...tree].filter(([, s]) => READ_Q2.test(stripComments(s))).map(([f]) => f).sort();
    expect(q2Callers).toEqual(Q2_CALLER_ALLOWLIST);
  });

  it('⭐ POSITIVE CONTROL — one plant per rule IS caught; a COMMENTED plant is ⛔', () => {
    const plant = (f: string, extra: string) => {
      const copy = new Map(tree);
      copy.set(f, `${copy.get(f) ?? ''}\n${extra}\n`);
      return violationsOf(copy);
    };
    // (1) a new reader of the credentials table.
    expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', "await pool.query('SELECT user_id FROM admin_credentials');")).toContain(
      'reader:apps/jobs/src/scheduler/staff-email-config.ts',
    );
    expect(plant('packages/domain/src/claim/admin-directory.ts', 'db.select().from(schema.adminCredentials);')).toContain(
      'reader:packages/domain/src/claim/admin-directory.ts',
    );
    // (2) Q2 projecting a second column; Q1 reaching for a credentials column.
    expect(plant(Q_MODULE, "sql`SELECT se_q2.email_ciphertext, se_q2.password_hash FROM admin_credentials se_q2`;")).toEqual(
      expect.arrayContaining(['projection:se_q2.email_ciphertext, se_q2.password_hash']),
    );
    expect(plant(Q_MODULE, 'sql`AND se_ac.failed_attempts = 0`;')).toContain('q1-column:failed_attempts');
    // (3) a new decrypt caller.
    expect(plant('apps/jobs/src/scheduler/staff-email-client.ts', 'await encryption.decryptAdminEmail(ct, deps);')).toContain(
      'decrypt-caller:apps/jobs/src/scheduler/staff-email-client.ts',
    );
    // (4) the capability without the helper's name — the constant, or a by-value context.
    expect(plant('apps/jobs/src/scheduler/staff-email-client.ts', 'await encryption.decryptTier1(ct, encryption.ADMIN_EMAIL_ENCRYPTION_CONTEXT, k, r);')).toContain(
      'admin-email-context:apps/jobs/src/scheduler/staff-email-client.ts',
    );
    expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', "const c = { pariwarId: NS, fieldClass: 'admin_email' };")).toContain(
      'admin-email-context:apps/jobs/src/scheduler/staff-email-config.ts',
    );
    expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', 'const c = { pariwarId: NS, fieldClass: encryption.ADMIN_EMAIL_FIELD_CLASS };')).toContain(
      'admin-email-context:apps/jobs/src/scheduler/staff-email-config.ts',
    );
    expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', 'const c = { pariwarId: NS, fieldClass: `admin_email` };')).toContain(
      'admin-email-context:apps/jobs/src/scheduler/staff-email-config.ts',
    );
    for (const p of ['const f = encryption?.ADMIN_EMAIL_FIELD_CLASS;', "const f = encryption['ADMIN_EMAIL_FIELD_CLASS'];", 'const { ADMIN_EMAIL_FIELD_CLASS: F } = encryption;', "const c = { 'fieldClass': 'admin_email' };"]) {
      expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', p), p).toContain('admin-email-context:apps/jobs/src/scheduler/staff-email-config.ts');
    }
    // ADR-0043 — (5) a third Q2 caller; Q3 projecting an identity column, reaching for a credentials column, or reading twice.
    expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', 'await claimDomain.readAdminEmailCiphertext(db, userId);')).toContain(
      'q2-caller:apps/jobs/src/scheduler/staff-email-config.ts',
    );
    expect(plant(Q3_MODULE, "sql`SELECT mt_ac.email_ciphertext FROM admin_credentials mt_ac`;")).toEqual(
      expect.arrayContaining(['q3-projection:mt_ac.email_ciphertext', 'q3-column:email_ciphertext', 'q3-projection:count']),
    );
    expect(plant(Q3_MODULE, 'sql`AND mt_ac.failed_attempts = 0`;')).toContain('q3-column:failed_attempts');
    expect(plant(Q3_MODULE, "sql`AND EXISTS (SELECT 1 FROM admin_credentials mt_ac WHERE mt_ac.user_id = $1)`;")).toContain('q3-projection:count');
    // R27 (c) — ⛔ invisible to the FROM-only / `mt_ac.`-only first cut: a JOIN projection under another alias, any alias in a FROM, the
    // table's own name as the qualifier, `alias.*`, and the drizzle table object.
    expect(plant(Q3_MODULE, 'sql`SELECT ac.email_ciphertext FROM users u JOIN admin_credentials ac ON ac.user_id = u.id`;')).toEqual(
      expect.arrayContaining(['q3-join', 'q3-reference:count', 'q3-column:email_ciphertext']),
    );
    expect(plant(Q3_MODULE, 'sql`SELECT ac.* FROM users u JOIN admin_credentials AS ac ON ac.user_id = u.id`;')).toEqual(
      expect.arrayContaining(['q3-join', 'q3-column:*']),
    );
    expect(plant(Q3_MODULE, 'sql`SELECT 1 FROM admin_credentials zz WHERE zz.password_hash IS NOT NULL`;')).toEqual(
      expect.arrayContaining(['q3-column:password_hash', 'q3-reference:count', 'q3-projection:count']),
    );
    expect(plant(Q3_MODULE, 'sql`SELECT admin_credentials.email_ciphertext FROM users, admin_credentials`;')).toEqual(
      expect.arrayContaining(['q3-column:email_ciphertext', 'q3-reference:count']),
    );
    expect(plant(Q3_MODULE, 'db.select().from(schema.adminCredentials);')).toContain('q3-reference:count');
    // ADR-0045 — a fourth Q2 caller; Q4 projecting an identity column, reaching for a credentials column, reading twice, joining; Q4 removed.
    expect(plant('apps/jobs/src/scheduler/field-worker-move-request-escalation.ts', 'await claimDomain.readAdminEmailCiphertext(db, userId);')).toContain(
      'q2-caller:apps/jobs/src/scheduler/field-worker-move-request-escalation.ts',
    );
    expect(plant('apps/jobs/src/scheduler/field-worker-move-request-escalation.ts', 'await encryption.decryptAdminEmail(ct, deps);')).toContain(
      'decrypt-caller:apps/jobs/src/scheduler/field-worker-move-request-escalation.ts',
    );
    expect(plant('packages/domain/src/field-worker/notice-email.ts', "sql`SELECT 1 FROM admin_credentials x WHERE x.user_id = $1`;")).toContain(
      'reader:packages/domain/src/field-worker/notice-email.ts',
    );
    expect(plant(Q4_MODULE, "sql`SELECT fn_ac.email_ciphertext FROM admin_credentials fn_ac`;")).toEqual(
      expect.arrayContaining(['q4-projection:fn_ac.email_ciphertext', 'q4-column:email_ciphertext', 'q4-projection:count']),
    );
    expect(plant(Q4_MODULE, 'sql`AND fn_ac.failed_attempts = 0`;')).toContain('q4-column:failed_attempts');
    expect(plant(Q4_MODULE, "sql`AND EXISTS (SELECT 1 FROM admin_credentials fn_ac WHERE fn_ac.user_id = $1)`;")).toContain('q4-projection:count');
    expect(plant(Q4_MODULE, 'sql`SELECT ac.* FROM users u JOIN admin_credentials AS ac ON ac.user_id = u.id`;')).toEqual(
      expect.arrayContaining(['q4-join', 'q4-column:*', 'q4-reference:count']),
    );
    expect(plant(Q4_MODULE, 'db.select().from(schema.adminCredentials);')).toContain('q4-reference:count');
    const gone = new Map(tree);
    gone.delete(Q4_MODULE);
    expect(violationsOf(gone)).toContain(`missing:${Q4_MODULE}`);
    // ADR-0052 — a fifth Q2 caller; Q5 projecting an identity column, reaching for a credentials column, reading twice, joining; Q5 removed.
    expect(plant('apps/jobs/src/scheduler/memorial-takedown-overdue.ts', 'await claimDomain.readAdminEmailCiphertext(db, userId);')).toContain(
      'q2-caller:apps/jobs/src/scheduler/memorial-takedown-overdue.ts',
    );
    expect(plant('apps/jobs/src/scheduler/memorial-takedown-overdue.ts', 'await encryption.decryptAdminEmail(ct, deps);')).toContain(
      'decrypt-caller:apps/jobs/src/scheduler/memorial-takedown-overdue.ts',
    );
    expect(plant('packages/domain/src/fraud-register/pariwar-admin-email.ts', "sql`SELECT 1 FROM admin_credentials x WHERE x.user_id = $1`;")).toContain(
      'reader:packages/domain/src/fraud-register/pariwar-admin-email.ts',
    );
    expect(plant(Q5_MODULE, "sql`SELECT fa_ac.email_ciphertext FROM admin_credentials fa_ac`;")).toEqual(
      expect.arrayContaining(['q5-projection:fa_ac.email_ciphertext', 'q5-column:email_ciphertext', 'q5-projection:count']),
    );
    expect(plant(Q5_MODULE, 'sql`AND fa_ac.failed_attempts = 0`;')).toContain('q5-column:failed_attempts');
    expect(plant(Q5_MODULE, "sql`AND EXISTS (SELECT 1 FROM admin_credentials fa_ac WHERE fa_ac.user_id = $1)`;")).toContain('q5-projection:count');
    expect(plant(Q5_MODULE, 'sql`SELECT ac.* FROM users u JOIN admin_credentials AS ac ON ac.user_id = u.id`;')).toEqual(
      expect.arrayContaining(['q5-join', 'q5-column:*', 'q5-reference:count']),
    );
    expect(plant(Q5_MODULE, 'db.select().from(schema.adminCredentials);')).toContain('q5-reference:count');
    const gone5 = new Map(tree);
    gone5.delete(Q5_MODULE);
    expect(violationsOf(gone5)).toContain(`missing:${Q5_MODULE}`);
    // A COMMENTED plant is ⛔ caught (the doc-blocks name what they forbid).
    expect(plant('apps/jobs/src/scheduler/staff-email-config.ts', '// SELECT user_id FROM admin_credentials; decryptAdminEmail(x)')).toEqual([]);
  });
});
