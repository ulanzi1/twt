// Story 11b.5b, code review P10 (and the source half of P7) — the shape of `removeKinship` in the helpline's take-down handlers, as a
// DB-free source pin. Two clauses an integration run cannot see fail:
//   · AC2 "⛔ no KMS call under the lock" — the shown list is decrypted BEFORE the write transaction and before
//     `withCompensatingAudit` (every `decryptTier1` also writes an audit hook line under the deployment-wide audit lock — footguns
//     #56(b)); move the decrypt into the `mutate` closure and the route still answers 201 on a quiet database, so only the order of
//     the calls in the source says so. The domain writer takes a LENGTH (`entryCount`), never a ciphertext, so it cannot decrypt.
//   · the idempotency namespace carries the pool, the version the operator was looking at AND the index (a replay does ⛔ not compare
//     the body — P7).
// ⚠ Comment-stripped source (a comment quoting `decryptMemorialField(` must not retarget a pin — [[project_source_pin_first_occurrence_comment_trap]])
// and EXACTLY-ONCE counts, so the pin cannot pass on a first occurrence while a second one sits elsewhere. Unit suite — no database.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const HANDLERS = resolve(HERE, '../../src/modules/memorial-takedown/handlers.ts');

/** Block and line comments out (a `://` inside a string is kept). */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

/** The body of `async removeKinship(` — up to the object method's own closing `},` at four spaces of indent. */
function removeKinshipBody(source: string): string {
  const code = stripComments(source);
  expect(count(code, 'async removeKinship('), 'the method is declared exactly once').toBe(1);
  const start = code.indexOf('async removeKinship(');
  const end = code.indexOf('\n    },\n', start);
  expect(end, 'the method ends at a four-space `},`').toBeGreaterThan(start);
  return code.slice(start, end);
}

describe('Story 11b.5b — removeKinship: the decrypt is OUTSIDE the lock and the namespace names the version (review P10 / P7)', () => {
  const body = removeKinshipBody(readFileSync(HANDLERS, 'utf-8'));

  it('⭐ AC2 — the shown list is decrypted ONCE, before `withCompensatingAudit` and before the `mutate` closure', () => {
    expect(count(body, 'decryptMemorialField('), 'one decrypt in the route').toBe(1);
    expect(count(body, 'withCompensatingAudit('), 'one audited write').toBe(1);
    expect(count(body, 'mutate:'), 'one write closure').toBe(1);
    expect(count(body, 'recordMemorialKinshipRemoval('), 'one domain writer call').toBe(1);
    const decrypt = body.indexOf('decryptMemorialField(');
    const audited = body.indexOf('withCompensatingAudit(');
    const mutate = body.indexOf('mutate:');
    const writer = body.indexOf('recordMemorialKinshipRemoval(');
    expect(decrypt).toBeLessThan(audited);
    expect(audited).toBeLessThan(mutate);
    expect(mutate).toBeLessThan(writer);
  });

  it('AC2 — the domain writer is handed a LENGTH, never a ciphertext or a decrypt callback', () => {
    const call = body.slice(body.indexOf('recordMemorialKinshipRemoval('));
    expect(call).toMatch(/entryCount,/);
    expect(call).not.toMatch(/kinshipCiphertext|decrypt/i);
  });

  it('P7 — the idempotency namespace is the Pariwar, the pool, the shown version AND the index', () => {
    expect(count(body, 'withIdempotency('), 'one idempotency scope').toBe(1);
    expect(body).toContain('`memorial-takedown:kinship-removal:${who.pariwarIdStr}:${poolId}:${input.shownSubmissionId}:${input.index}`');
  });

  it('the extractor itself reads a method (a positive control — a planted decrypt after the audit call is seen as AFTER it)', () => {
    const planted = removeKinshipBody(
      [
        'const h = {',
        '    async removeKinship(request) {',
        '      return audit.withCompensatingAudit(pool, { mutate: async () => { await decryptMemorialField(x); } });',
        '    },',
        '};',
      ].join('\n'),
    );
    expect(planted.indexOf('decryptMemorialField(')).toBeGreaterThan(planted.indexOf('withCompensatingAudit('));
    // …and a decrypt named only in a comment is ⛔ counted.
    const commented = removeKinshipBody('const h = {\n    async removeKinship(r) {\n      // decryptMemorialField( here\n      return 1;\n    },\n};');
    expect(count(commented, 'decryptMemorialField(')).toBe(0);
  });
});
