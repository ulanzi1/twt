// Story 3.16a (AC 4; DL3, I3; code review P7) — the member gate's half of "ONE rule": whether a joined member may send their photos
// again is `identityDocumentResendIneligibility` (domain, `member/identity-validation.ts`), CALLED from the member gate and ⛔ copied.
// The domain suite pins the three DOMAIN call sites (`identity-document-resend-ineligibility.test.ts`); THIS half lives in the
// apps/api unit suite — the domain suite ⛔ reads an `apps/` file, and the fence belongs where the file is
// ([[project_source_fence_lives_in_api_unit_suite]]). It pins the FUNCTION BODIES, ⛔ the whole file: a comment, or another handler,
// naming the rule is not the gate calling it. Comments are stripped before matching; each pin is green on the tree and red on a plant.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const handlersPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/modules/kyc-documents/handlers.ts');

/** Comments out, strings in: a block comment and a `//` that follows whitespace are dropped; a quoted string is copied whole. */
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
      i = end === -1 ? src.length : end;
    } else if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

/** The text from `startMarker` to the first `endMarker` after it (the next sibling declaration) — fails loud when either is missing. */
function between(code: string, startMarker: string, endMarker: string): string {
  const start = code.indexOf(startMarker);
  expect(start, `${startMarker} is in the file`).toBeGreaterThanOrEqual(0);
  const end = code.indexOf(endMarker, start + startMarker.length);
  expect(end, `${endMarker} follows ${startMarker}`).toBeGreaterThan(start);
  return code.slice(start, end);
}

const RULE = 'identityDocumentResendIneligibility(';
const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

describe('Story 3.16a — the member gate CALLS the one resend rule (AC 4, I3)', () => {
  const code = stripComments(readFileSync(handlersPath, 'utf8'));
  const gate = between(code, 'async function gate(', 'async function lockIntake(');
  const resend = between(code, 'async resend(request', '\n  };');

  it('⭐ `gate` calls `identityDocumentResendIneligibility` exactly once, and nothing in `gate` re-derives the rule from the facts', () => {
    expect(count(gate, RULE)).toBe(1);
    // ⛔ a copy: the gate decides from the rule's answer, never from the populations it is made of.
    for (const copy of ['awaiting_review', 'documents_unreadable', 'not_documents_route', 'documents_uploaded', 'digilockerProfile ||']) {
      expect(gate, copy).not.toContain(copy);
    }
  });

  it('⭐ the `resend` route reaches the rule THROUGH the gate, in order: the intake lock, the gate, the refusal of any mode but `resend`, then the new set', () => {
    expect(count(resend, RULE)).toBe(0); // ⛔ a second copy of the call: the gate is the one place
    const at = (needle: string): number => {
      const i = resend.indexOf(needle);
      expect(i, needle).toBeGreaterThanOrEqual(0);
      return i;
    };
    const order = [at('lockIntake('), at('gate('), at("mode !== 'resend'"), at('supersedeAndSubmitIdentityDocumentSet(')];
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('⭐ POSITIVE CONTROL — a comment naming the rule is ⛔ a call; a planted call in the right body IS one; the body slicer is ⛔ the whole file', () => {
    const planted = `async function gate(a) { // ${RULE}\n  return 1;\n}\nasync function lockIntake() { return memberDomain.${RULE}facts); }`;
    const stripped = stripComments(planted);
    expect(count(between(stripped, 'async function gate(', 'async function lockIntake('), RULE)).toBe(0); // comment only ⇒ not a call
    expect(count(stripped, RULE)).toBe(1); // the planted call in ANOTHER function: the whole-file scan the old pin used would have passed it
    const real = `async function gate(a) { return memberDomain.${RULE}facts); }\nasync function lockIntake() {}`;
    expect(count(between(stripComments(real), 'async function gate(', 'async function lockIntake('), RULE)).toBe(1);
  });
});
