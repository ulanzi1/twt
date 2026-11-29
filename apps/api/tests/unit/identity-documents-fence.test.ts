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
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');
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

const WRITE = /\.(?:update|insert|delete)\(\s*memberIdentityDocuments\b|\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+member_identity_documents\b/;
const REACH = /\bidentityDocumentStorage\b|\bcreate(?:Gcs|LocalFs|InMemory)IdentityDocumentStorage\b/;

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
  'apps/jobs/src/boot.ts',
  'packages/platform-adapters/src/identity-document-storage/gcs.ts',
  'packages/platform-adapters/src/identity-document-storage/in-memory.ts',
  'packages/platform-adapters/src/identity-document-storage/local-fs.ts',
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
  });
});
