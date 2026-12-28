// Story 13.9 — source fences over the parsed code, DB-free. Each says what it would miss.
//   I18 / I10  one function deletes a draft (`registration-draft/remove.ts`), across the domain, the API and the jobs
//   I1         no health word in a draft's schema, contract, domain, worker API or worker screen
//   KD12       a draft's ciphertext is only opened by `openDraftValue`, sealed by `sealDraftValue`
//   TR8        the draft's worker lock is never `lockFieldWorkerRow`

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getTableColumns } from 'drizzle-orm';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { registrationDraftRefusals, registrationDrafts, registrationDraftSmsSends } from '../../src/schema/index.js';
import { codeOnly } from '../_code-only.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');

function sources(root: string): string[] {
  const dir = join(ROOT, root);
  if (!existsSync(dir)) return [];
  if (statSync(dir).isFile()) return [dir];
  return readdirSync(dir).flatMap((name) => (name === 'node_modules' ? [] : statSync(join(dir, name)).isDirectory() ? sources(join(root, name)) : /\.tsx?$/.test(name) ? [join(dir, name)] : []));
}
const rel = (f: string): string => relative(ROOT, f);
const EVERYWHERE = ['packages/domain/src', 'apps/api/src', 'apps/jobs/src'];

/** Raw SQL that deletes the table, or drizzle's `.delete(registrationDrafts)`. ⛔ Seen: a table name built from parts. */
function deletesDrafts(code: string): boolean {
  return /\bDELETE\s+FROM\s+(?:ONLY\s+)?"?registration_drafts\b/i.test(code) || /\.delete\(\s*(?:[\w$]+\.)*registrationDrafts\s*\)/.test(code);
}

describe('Story 13.9 — fences', () => {
  it('only `registration-draft/remove.ts` deletes a draft', () => {
    expect(EVERYWHERE.flatMap(sources).filter((f) => deletesDrafts(codeOnly(readFileSync(f, 'utf8')))).map(rel)).toEqual(['packages/domain/src/registration-draft/remove.ts']);
  });

  it('CONTROL — the scan sees both spellings, and not the refusals table', () => {
    expect(deletesDrafts('await q.query(`delete from registration_drafts WHERE x`)')).toBe(true);
    expect(deletesDrafts('db.delete(schema.registrationDrafts)')).toBe(true);
    expect(deletesDrafts('DELETE FROM registration_draft_refusals')).toBe(false);
    expect(deletesDrafts('db.delete(registrationDraftRefusals)')).toBe(false);
  });

  const HEALTH = /\b(?:health|medical|disease|illness|diagnos\w*|disclosure|bimari|swasthya)\b|बीमारी|स्वास्थ्य/i;
  // Identifiers run words together: `medicalForm`, `has_health`.
  const words = (code: string): string => code.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');

  it('no health question, field or answer anywhere a worker writes a draft (I1)', () => {
    const roots = [
      'packages/domain/src/registration-draft',
      'packages/domain/src/schema/registration_drafts.ts',
      'packages/contracts/src/registration-drafts',
      'apps/api/src/modules/field-worker-self/registrations.ts',
      'apps/mobile/app/(field-worker)/field-worker/registrations',
      'apps/mobile/components/field-worker',
      'apps/mobile/lib/worker-registration.ts',
    ];
    // A root that moved away would be skipped in silence.
    expect(roots.filter((r) => sources(r).length === 0)).toEqual([]);
    const files = roots.flatMap(sources);
    expect(files.filter((f) => HEALTH.test(words(codeOnly(readFileSync(f, 'utf8'))))).map(rel)).toEqual([]);
    expect(HEALTH.test(words('const medicalForm = 1'))).toBe(true);
    const columns = [registrationDrafts, registrationDraftRefusals, registrationDraftSmsSends].flatMap((t) => Object.keys(getTableColumns(t)));
    expect(columns.filter((c) => HEALTH.test(words(c)))).toEqual([]);
  });

  /** Calls whose name starts with encrypt / decrypt, on a draft-named value. ⛔ Seen: a value renamed on the way. */
  function foreignCrypto(file: string): string[] {
    const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const out: string[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n)) {
        const name = ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : ts.isIdentifier(n.expression) ? n.expression.text : '';
        if (/^(?:de|en)crypt/.test(name)) out.push(`${rel(file)}: ${name}`);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    return out;
  }

  it('a draft’s values are sealed and opened in `registration-draft/crypto.ts` alone (KD12)', () => {
    const own = sources('packages/domain/src/registration-draft').flatMap(foreignCrypto);
    expect(own.map((x) => x.split(': ')[0])).toEqual(own.map(() => 'packages/domain/src/registration-draft/crypto.ts'));
    expect(own.length).toBe(2);
    const naming = EVERYWHERE.flatMap(sources).filter((f) => /REGISTRATION_DRAFT_FIELD_CLASS/.test(codeOnly(readFileSync(f, 'utf8')))).map(rel);
    expect(naming.sort()).toEqual([
      'packages/domain/src/encryption/field-classes.ts',
      'packages/domain/src/registration-draft/crypto.ts',
      'packages/domain/src/schema/registration_drafts.ts',
    ]);
  });

  it('the worker row is locked FOR NO KEY UPDATE, never through the lifecycle’s `FOR UPDATE` (TR8)', () => {
    const code = codeOnly(readFileSync(join(ROOT, 'packages/domain/src/registration-draft/commands.ts'), 'utf8'));
    expect(code).not.toContain('lockFieldWorkerRow');
    expect(code.match(/FROM field_workers[^`]*FOR [A-Z ]+/g)).toEqual(['FROM field_workers WHERE pariwar_id = $1 AND field_worker_id = $2 FOR NO KEY UPDATE']);
  });
});
