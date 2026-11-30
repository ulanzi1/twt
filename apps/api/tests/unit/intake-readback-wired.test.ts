// Story 3.16 (code review round 2, S1) — every COMMIT read-back goes through `readAfterAmbiguousCommit`.
//
// The fault harness runs the real COMMIT / ROLLBACK before it throws, so no handler-level leg can show an in-doubt transaction that
// STILL holds the member's intake lock — only the consent has an end-to-end leg for that (it needs a second backend). The upload's
// `landed()` and the destroy's read-back would be reverted to a bare fresh-transaction read with every other test green: a COMMIT
// whose acknowledgement is lost would read as "not landed" while its backend is about to commit, and the compensating `delete` would
// remove the object of a row that lands. This pins the WIRING in source; the helper's own wait is proven in `kyc-documents.spec.ts`.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const code = (rel: string): string =>
  readFileSync(path.join(apiRoot, rel), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
const calls = (src: string): number => (src.match(/\breadAfterAmbiguousCommit\s*\(/g) ?? []).length;

/** The text of `function <name>(…) { … }` by brace depth. */
function bodyOf(src: string, name: string): string | null {
  const at = src.search(new RegExp(`function\\s+${name}\\s*\\(`));
  if (at < 0) return null;
  const open = src.indexOf('{', src.indexOf(')', at));
  let depth = 0;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}' && (depth -= 1) === 0) return src.slice(open, i + 1);
  }
  return null;
}

describe('the COMMIT read-backs wait for the intake lock (S1)', () => {
  const kyc = code('src/modules/kyc-documents/handlers.ts');
  const checks = code('src/modules/identity-checks/handlers.ts');

  it('⭐ the upload\'s `landed()` reads through the helper — ⛔ a bare fresh transaction', () => {
    const body = bodyOf(kyc, 'landed');
    expect(body, 'landed() not found').not.toBeNull();
    expect(body!).toContain('readAfterAmbiguousCommit(');
    expect(body!).not.toContain('openScopeTx(');
  });

  it('⭐ the consent\'s read-back and the destroy\'s read-back go through the helper', () => {
    expect(calls(kyc), 'kyc-documents: landed() and the consent').toBe(2);
    expect(calls(checks), 'identity-checks: the destroy').toBe(1);
    expect(checks).toMatch(/commitError[\s\S]{0,1500}readAfterAmbiguousCommit\(/);
  });

  it('control — the matcher fails on the old bare-read shape', () => {
    const bare = 'async function landed(a: string) { const tx = await openScopeTx(deps, a); return tx; }';
    expect(bodyOf(bare, 'landed')!).not.toContain('readAfterAmbiguousCommit(');
    expect(calls(bare)).toBe(0);
  });
});
