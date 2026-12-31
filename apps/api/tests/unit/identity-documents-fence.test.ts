// Story 3.16 (AC 13 (b), (c); DL7 Mechanics, DL8) — who may destroy an identity photo, record its object deleted, and reach the
// photo store. Beside `erasure-and-death-report-fence.test.ts` (AC 13 (a) — `anonymizeMember(` still only in its two callers,
// unchanged there) — the fence lives in the apps/api unit suite because the domain suite never runs it
// ([[project_source_fence_lives_in_api_unit_suite]]).
//   (b) WRITES to `member_identity_documents` (an insert, or an update — the only way the destruction columns change) exist ONLY in
//       the domain module `kyc/identity-documents.ts`; its mark functions are called only from the upload handler (the replace,
//       inside `storeIdentityDocumentCopy`), the withdrawal handler, `member/anonymize.ts`, the destroy act and the sweep; and
//       `recordIdentityDocumentObjectDeleted` only from the upload handler, the destroy handler, the erasure helper (imported ONLY
//       by the two erasure callers) and the sweep.
//   (c) The storage port is REACHED only through its deps field (`identityDocumentStorage`) or an adapter factory — keyed on
//       references, ⛔ imports — in the kyc-documents module, the identity-checks module and the wiring files; the sweep gets the
//       port injected from `boot.ts` (it names neither). ⇒ the withdrawal module ⛔ reaches storage (DL7 (b)).
// Comments are stripped before matching (a comment naming a function is ⛔ a call). Each pin is green on the tree and red on a plant.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
/**
 * Comments out, strings in (code review R15, patch review F1). ⛔ A regex pass: a string holding `/*` — `'src/*\/x'`, a glob, a route —
 * opened a "comment" that ran to the next `*\/` anywhere later in the file, hiding every write after it from the fence. This walks
 * the source once: a quoted string (`'`, `"`, a template) is copied through whole; a block comment, and a `//` that follows
 * whitespace (⛔ the `//` of a URL or a regex), are dropped. A stray quote inside a regex literal can only make it KEEP a comment —
 * a loud false positive, never a hidden write.
 */
function stripComments(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
      out += ' ';
    } else if (c === '/' && src[i + 1] === '/' && (i === 0 || /\s/.test(src[i - 1]!))) {
      const end = src.indexOf('\n', i);
      i = end === -1 ? src.length : end; // the newline itself stays
    } else if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') j += 1;
        else if (c !== '`' && src[j] === '\n') break; // an unterminated ' or " ends at its line
        j += 1;
      }
      out += src.slice(i, j + 1);
      i = j + 1;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}
const TREES = ['apps/api/src', 'apps/jobs/src', 'packages/domain/src', 'packages/platform-adapters/src'] as const;
const DOMAIN = 'packages/domain/src/kyc/identity-documents.ts';

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (name.endsWith('.ts')) out.push(path.relative(repoRoot, full).split(path.sep).join('/'));
  }
  return out;
}
const read = (rel: string) => stripComments(readFileSync(path.join(repoRoot, rel), 'utf-8'));
const files = TREES.flatMap((t) => sourceFiles(path.join(repoRoot, t)));
const matching = (re: RegExp, src: (f: string) => string = read, list: readonly string[] = files) => list.filter((f) => re.test(src(f))).sort();
const callOf = (fn: string) => new RegExp(`\\b${fn}\\s*\\(`);
/** Imports `base.js` by ANY relative path. */
const importsModule = (src: string, base: string) => new RegExp(`['"]\\.{1,2}/(?:[^'"]*/)?${base.replace(/\./g, '\\.')}\\.js['"]`).test(src);

// Code review R15 — the table may be named QUALIFIED (`schema.memberIdentityDocuments`, `s.memberIdentityDocuments`) and the raw
// SQL in ANY case, schema-qualified or quoted: the first draft matched only the bare name and upper-case SQL, so
// `db.update(schema.memberIdentityDocuments)` and `update member_identity_documents` walked straight past it.
/**
 * Code review R46 — every WAY to write a table: the drizzle call (bare or qualified), raw SQL in any case with `ONLY`, `TRUNCATE`,
 * `MERGE INTO`, a quoted or schema-qualified name, an `sql` template that interpolates the table (`UPDATE ${table}`), and the table
 * under ANOTHER NAME (an import alias, `const t = schema.table`) — which hides it from every other pattern. The first drafts matched
 * the bare name and upper-case SQL; each added form is a plant in the fence's own legs below.
 */
const tableWrite = (object: string, snake: string): RegExp => {
  const verb = '(?:UPDATE|INSERT\\s+INTO|DELETE\\s+FROM|TRUNCATE(?:\\s+TABLE)?|MERGE\\s+INTO|COPY)';
  const schema = '(?:"?\\w+"?\\.)?'; // any schema, quoted or not — ⛔ only `public`
  return new RegExp(
    `\\.(?:update|insert|delete)\\(\\s*(?:[\\w$]+\\.)*${object}\\b` + // drizzle
      `|\\b${verb}\\s+(?:ONLY\\s+)?${schema}"?${snake}"?\\b` + // raw SQL
      `|\\b${verb}\\s+(?:ONLY\\s+)?\\$\\{\\s*(?:[\\w$]+\\.)*${object}\\b` + // sql`UPDATE ${table}`
      `|\\b${verb}\\s+(?:ONLY\\s+)?\\$\\{\\s*sql\\.identifier\\(\\s*['"\`]${snake}['"\`]` + // sql`UPDATE ${sql.identifier('table')}`
      `|\\balias\\(\\s*(?:[\\w$]+\\.)*${object}\\b` + // drizzle's alias()
      `|[{,]\\s*${object}\\s+as\\s+\\w+|\\{[^}]*\\b${object}\\s*:\\s*\\w+` + // an import alias, a destructuring rename — the table under another name
      `|(?<![=!<>])=(?![=>])\\s*(?:[\\w$]+\\.)*${object}\\s*[;,]`, // `const t = schema.table;` (⛔ `x === table)`, ⛔ `foo(table as T)`)
    'i',
  );
};
const WRITE = tableWrite('memberIdentityDocuments', 'member_identity_documents');
/** The SETS table — the open / submitted stamp is as load-bearing as the copies (one submitted set per member, I9). */
const SETS_WRITE = tableWrite('memberIdentityDocumentSets', 'member_identity_document_sets');
const REACH =
  /\bidentityDocumentStorage\b|\bcreate(?:Gcs|LocalFs|InMemory|Unconfigured)IdentityDocumentStorage\b|\bresolveIdentityDocumentStorage\b/;

/** Every mark function → the EXACT files that call it (the domain module's own internal calls included). */
const MARK_CALLERS: Record<string, readonly string[]> = {
  // the upload handler's replace (DL7 (a)) happens inside the store
  storeIdentityDocumentCopy: ['apps/api/src/modules/kyc-documents/handlers.ts'],
  // the destroy act (DL8)
  destroyIdentityDocuments: ['apps/api/src/modules/identity-checks/handlers.ts'],
  // the withdrawal (DL7 (b)) and the erasure (DL7 (c))
  markIdentityDocumentsForMemberExit: ['apps/api/src/modules/withdrawal/handlers.ts', 'packages/domain/src/member/anonymize.ts'],
  // the sweep's (a2) / (e)
  sweepMarkIdentityDocumentSet: ['apps/jobs/src/identity-document-sweep.ts'],
};
const OBJECT_DELETED_CALLERS = [
  'apps/api/src/modules/identity-checks/handlers.ts',
  'apps/api/src/modules/kyc-documents/erasure.ts',
  'apps/api/src/modules/kyc-documents/handlers.ts',
  'apps/jobs/src/identity-document-sweep.ts',
] as const;
const ERASURE_CALLERS = ['apps/api/src/modules/member-data-rights/handlers.ts', 'apps/api/src/modules/rtbf/handlers.ts'] as const;
const STORAGE_REACHERS = [
  'apps/api/src/context.ts',
  'apps/api/src/deps.ts',
  'apps/api/src/modules/identity-checks/handlers.ts',
  'apps/api/src/modules/kyc-documents/erasure.ts',
  'apps/api/src/modules/kyc-documents/handlers.ts',
  // Story 13.9a — the worker's upload into a draft, and the delete right after a draft ends. The hourly job gets the port injected, as the sweep does.
  'apps/api/src/modules/field-worker-self/registration-photos.ts',
  'apps/api/src/modules/registration-draft/photo-objects.ts',
  'apps/jobs/src/boot.ts',
  'packages/platform-adapters/src/identity-document-storage/gcs.ts',
  'packages/platform-adapters/src/identity-document-storage/in-memory.ts',
  'packages/platform-adapters/src/identity-document-storage/local-fs.ts',
  // Code review R7 — the ONE rule for which store a process uses (the API and the jobs process both call it).
  'packages/platform-adapters/src/identity-document-storage/resolve.ts',
  'packages/platform-adapters/src/index.ts',
] as const;

describe('Story 3.16 — AC 13 (b): who destroys an identity photo and records its object deleted', () => {
  it('the scan is not vacuous', () => {
    expect(files.length).toBeGreaterThan(500);
    expect(files).toContain(DOMAIN);
    expect(files).toContain('apps/jobs/src/identity-document-sweep.ts');
  });

  it('⭐ a write to `member_identity_documents` exists ONLY in the domain module', () => {
    expect(matching(WRITE)).toEqual([DOMAIN]);
  });

  it('⭐ (R15) a write to `member_identity_document_sets` exists ONLY in the domain module', () => {
    expect(matching(SETS_WRITE)).toEqual([DOMAIN]);
  });

  it('⭐ each mark function is called ONLY by its allow-listed callers (and the module itself)', () => {
    for (const [fn, callers] of Object.entries(MARK_CALLERS)) {
      expect(matching(callOf(fn)), fn).toEqual([...callers, DOMAIN].sort());
    }
  });

  it('⭐ `recordIdentityDocumentObjectDeleted` — the upload and destroy handlers, the erasure helper, the sweep (⛔ the withdrawal)', () => {
    expect(matching(callOf('recordIdentityDocumentObjectDeleted'))).toEqual([...OBJECT_DELETED_CALLERS, DOMAIN].sort()); // + its definition
  });

  it('⭐ the erasure helper is imported ONLY by the two erasure callers', () => {
    const importers = files.filter((f) => importsModule(read(f), 'kyc-documents/erasure') || (f.startsWith('apps/api/src/modules/kyc-documents/') && importsModule(read(f), 'erasure')));
    expect(importers.sort()).toEqual([...ERASURE_CALLERS]);
  });

  it('⭐ POSITIVE CONTROL — a planted write, a planted mark call and a planted object-deleted call are caught; a comment is ⛔', () => {
    const planted = 'apps/api/src/modules/withdrawal/planted.ts';
    const list = [...files, planted];
    const withPlant = (src: string) => (f: string) => (f === planted ? stripComments(src) : read(f));
    expect(matching(WRITE, withPlant(`await db.update(memberIdentityDocuments).set({ destroyedAt: sql\`now()\` });`), list)).toContain(planted);
    expect(matching(WRITE, withPlant("await c.query(`UPDATE member_identity_documents SET destroyed_at = now()`);"), list)).toContain(planted);
    // R15 — the evasions the first draft let through: a QUALIFIED table, lower-case / quoted / schema-qualified raw SQL, the sets table.
    expect(matching(WRITE, withPlant('await db.update(schema.memberIdentityDocuments).set({ destroyedAt: now });'), list)).toContain(planted);
    expect(matching(WRITE, withPlant("await c.query('update member_identity_documents set destroyed_at = now()');"), list)).toContain(planted);
    expect(matching(WRITE, withPlant("await c.query('DELETE FROM public.\"member_identity_documents\"');"), list)).toContain(planted);
    expect(matching(SETS_WRITE, withPlant('await db.insert(s.memberIdentityDocumentSets).values(row);'), list)).toContain(planted);
    expect(matching(SETS_WRITE, withPlant("await c.query('update member_identity_document_sets set submitted_at = now()');"), list)).toContain(planted);
    // … and a READ of either table is not a write.
    expect(matching(WRITE, withPlant('await db.select().from(memberIdentityDocuments);'), list)).not.toContain(planted);
    expect(matching(SETS_WRITE, withPlant("await c.query('SELECT * FROM member_identity_document_sets');"), list)).not.toContain(planted);
    // R46 — the forms the first drafts let through, each planted in BOTH tables' patterns; and the READS that must stay quiet.
    const forms = (table: string, snake: string): string[] => [
      `await db.execute(sql\`UPDATE \${${table}} SET destroyed_at = now()\`);`,
      `import { ${table} as docs } from '../schema/x.js'; await db.update(docs).set({});`,
      `const t = schema.${table}; await db.update(t).set({});`,
      `await c.query('UPDATE ONLY ${snake} SET x = 1');`,
      `await c.query('TRUNCATE ${snake}');`,
      `await c.query('TRUNCATE TABLE ONLY public.${snake}');`,
      `await c.query('MERGE INTO ${snake} d USING s ON true WHEN MATCHED THEN DELETE');`,
      `await c.query('UPDATE "public"."${snake}" SET x = 1');`,
    ];
    // Round 2, S6 — more forms, and the shapes that are NOT writes.
    const more = (table: string, snake: string): string[] => [
      `const { ${table}: d } = schema; await db.update(d).set({});`,
      `const d = alias(${table}, 'd'); await db.update(d).set({});`,
      "await db.execute(sql`UPDATE ${sql.identifier('" + snake + "')} SET x = 1`);",
      `await c.query('COPY ${snake} FROM STDIN');`,
      `await c.query('UPDATE app.${snake} SET x = 1');`,
    ];
    for (const src of more('memberIdentityDocuments', 'member_identity_documents')) {
      expect(matching(WRITE, withPlant(src), list), src).toContain(planted);
    }
    for (const src of ['if (x === memberIdentityDocuments) return;', 'foo(memberIdentityDocuments as unknown as T);', 'const rows = db.select().from(memberIdentityDocuments);']) {
      expect(matching(WRITE, withPlant(src), list), src).not.toContain(planted);
    }
    for (const src of forms('memberIdentityDocuments', 'member_identity_documents')) {
      expect(matching(WRITE, withPlant(src), list), src).toContain(planted);
    }
    for (const src of forms('memberIdentityDocumentSets', 'member_identity_document_sets')) {
      expect(matching(SETS_WRITE, withPlant(src), list), src).toContain(planted);
    }
    expect(matching(WRITE, withPlant('const rows = await db.select().from(memberIdentityDocuments).where(eq(memberIdentityDocuments.kind, k));'), list)).not.toContain(planted);
    expect(matching(WRITE, withPlant("await c.query('SELECT * FROM member_identity_documents WHERE kind = $1', [k]);"), list)).not.toContain(planted);
    // The stripper is STRING-AWARE (patch review F1): a `/*` inside a string opens no comment — ⛔ it swallowed the write after it
    // up to the next `*/` anywhere in the file (the old regex turned this very line into `const g = 'src`).
    expect(matching(WRITE, withPlant("const g = 'src/*/x'; await db.update(memberIdentityDocuments).set({}); /* later */"), list)).toContain(planted);
    expect(matching(WRITE, withPlant("const u = 'http://x'; await db.update(memberIdentityDocuments).set({});"), list)).toContain(planted);
    // … and a real comment around a write is still dropped, with a string before it on the line.
    expect(matching(WRITE, withPlant("const g = 'a'; /* await db.update(memberIdentityDocuments).set({}); */"), list)).not.toContain(planted);
    expect(matching(WRITE, withPlant("const g = 'a'; // await db.update(memberIdentityDocuments).set({});"), list)).not.toContain(planted);
    expect(stripComments("x = '/*'; y = 1; /* c */ z = '*/';")).toBe("x = '/*'; y = 1;   z = '*/';");
    expect(matching(callOf('destroyIdentityDocuments'), withPlant('await kyc.destroyIdentityDocuments(tx, input);'), list)).toContain(planted);
    expect(matching(callOf('recordIdentityDocumentObjectDeleted'), withPlant('await kyc.recordIdentityDocumentObjectDeleted (tx, p, d);'), list)).toContain(planted);
    expect(matching(callOf('destroyIdentityDocuments'), withPlant('// destroyIdentityDocuments( is ⛔ called here'), list)).not.toContain(planted);
  });
});

describe('Story 3.16 — AC 13 (c): the photo store is reached only through its deps field', () => {
  it('⭐ exactly the allow-listed files reference the deps field or an adapter factory', () => {
    expect(matching(REACH)).toEqual([...STORAGE_REACHERS].sort());
  });

  it('⭐ the withdrawal module ⛔ reaches the storage port (DL7 (b) — its objects are the sweep’s)', () => {
    expect(matching(REACH).filter((f) => f.includes('/withdrawal/'))).toEqual([]);
  });

  it('⭐ POSITIVE CONTROL — `deps.identityDocumentStorage.delete(…)` and a destructured field are caught', () => {
    const planted = 'apps/api/src/modules/withdrawal/planted.ts';
    const list = [...files, planted];
    const withPlant = (src: string) => (f: string) => (f === planted ? stripComments(src) : read(f));
    expect(matching(REACH, withPlant('await deps.identityDocumentStorage.delete(key);'), list)).toContain(planted);
    expect(matching(REACH, withPlant('const { identityDocumentStorage: s } = deps;'), list)).toContain(planted);
    expect(matching(REACH, withPlant('const s = createLocalFsIdentityDocumentStorage();'), list)).toContain(planted);
    // R7 — the shared resolver and the fail-closed store are reaches too.
    expect(matching(REACH, withPlant('const s = resolveIdentityDocumentStorage(process.env);'), list)).toContain(planted);
    expect(matching(REACH, withPlant('const s = createUnconfiguredIdentityDocumentStorage();'), list)).toContain(planted);
  });
});
