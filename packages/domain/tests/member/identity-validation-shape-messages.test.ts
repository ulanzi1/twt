// Story 3.16 (code review R19) — the identity-validation shape functions return PLAIN WORDS. DB-FREE.
//
// The documentation shorthand `⛔` ("no" / "never") had been copied into five RETURNED strings ("names ⛔ ID kind"), which reach a
// 400 body as nonsense or as its opposite. A shape message is read by a person, so the glyph belongs in comments only.
//
// The grid runs every outcome × evidence kind × document kind × reason × note presence through `identityValidationShapeProblem`,
// and every route through `routeShapeProblem`, collecting every message either function can return. It is not vacuous: the
// controls below require the five messages this review fixed to be among those collected, so a grid that no longer reaches them
// fails rather than passing on an empty set.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  identityValidationShapeProblem,
  routeShapeProblem,
  type IdentityValidationRoute,
  type IdentityValidationShape,
} from '../../src/member/identity-validation.js';
import {
  IDENTITY_VALIDATION_DOCUMENT_KINDS,
  IDENTITY_VALIDATION_EVIDENCE_KINDS,
  IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS,
  IDENTITY_VALIDATION_OUTCOMES,
} from '../../src/schema/member_identity_validations.js';

const ROUTES: readonly IdentityValidationRoute[] = ['in_person', 'uploaded_documents', 'destroy'];

function collectMessages(): Set<string> {
  const messages = new Set<string>();
  const evidenceKinds = [null, ...IDENTITY_VALIDATION_EVIDENCE_KINDS] as const;
  const documentKinds = [null, ...IDENTITY_VALIDATION_DOCUMENT_KINDS] as const;
  const reasons = [null, ...IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS] as const;
  const notes = [null, 'ciphertext'] as const;
  for (const outcome of IDENTITY_VALIDATION_OUTCOMES) {
    for (const evidenceKind of evidenceKinds) {
      for (const documentKind of documentKinds) {
        for (const notConfirmedReason of reasons) {
          for (const noteCiphertext of notes) {
            const shape: IdentityValidationShape = { outcome, evidenceKind, documentKind, notConfirmedReason, noteCiphertext };
            const base = identityValidationShapeProblem(shape);
            if (base !== null) messages.add(base);
            for (const route of ROUTES) {
              const routed = routeShapeProblem(route, shape);
              if (routed !== null) messages.add(routed);
            }
          }
        }
      }
    }
  }
  return messages;
}

describe('identity-validation shape messages are plain words (R19)', () => {
  const messages = collectMessages();

  it('the grid reaches the messages this review fixed (so an empty or shrunken grid cannot pass)', () => {
    for (const expected of [
      'a confirmation from uploaded photos names no ID kind — the route fixes them',
      'a mismatch was judged from a document — name it (or, from uploaded photos, name no ID kind)',
      'this reason is recorded only from uploaded photos, with no ID kind',
      '"no ID was shown" names how the member was met, and no ID',
      '"could not reach the member" names no meeting and no ID',
    ]) {
      expect(messages, expected).toContain(expected);
    }
    expect(messages.size).toBeGreaterThan(10);
  });

  it('no returned message carries the documentation glyph or is empty', () => {
    for (const message of messages) {
      expect(message.trim(), 'an empty message').not.toBe('');
      expect(message, `"${message}" carries the documentation glyph`).not.toContain('⛔');
    }
  });
});

describe('the module SOURCE carries no documentation glyph in code (R19, R45, S8)', () => {
  // The grid above visits two of the module's three message functions; `routeStateProblem`'s words ("this member did not send photos", …)
  // and any string the grid cannot reach are read HERE, from the source. Numeric code point, ⛔ an escape (they land raw).
  const GLYPH = String.fromCharCode(0x26d4);
  /**
   * Comments out, strings in (code review round 2, S8 — the F1 class the apps/api fence stripper already fixed): a string holding `/*`
   * opens no comment, ⛔ it swallowed the code after it.
   */
  function codeOnly(src: string): string {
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
        while (j < src.length && src[j] !== c) {
          if (src[j] === '\\') j += 1;
          else if (c !== '`' && src[j] === '\n') break;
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
  /** The glyph written RAW or as an escape (`⛔`, `\u{26d4}`, `\x..` can not spell it) in code. */
  const hasGlyph = (code: string): boolean => code.includes(GLYPH) || /\\u\{?26[dD]4\}?/.test(code);
  const source = readFileSync(fileURLToPath(new URL('../../src/member/identity-validation.ts', import.meta.url)), 'utf8');

  it('⭐ no string literal of identity-validation.ts holds the glyph — it belongs in comments only', () => {
    expect(source.length).toBeGreaterThan(1000);
    expect(source).toContain(GLYPH); // the comments use it, so the scan below is not looking at a file without any
    expect(hasGlyph(codeOnly(source))).toBe(false);
  });

  it('the control: the scan sees a glyph planted in a string — raw or as an escape — and ignores one in a comment', () => {
    expect(hasGlyph(codeOnly(`const m = 'names ${GLYPH} ID kind'`))).toBe(true);
    expect(hasGlyph(codeOnly("const m = 'names \\u26d4 ID kind'"))).toBe(true);
    expect(hasGlyph(codeOnly(`// ${GLYPH} a comment\n/* ${GLYPH} another */\nconst m = 'plain'`))).toBe(false);
  });

  it('the control: a string holding a block-comment opener does NOT swallow the code after it (⛔ the old regex stripper)', () => {
    expect(hasGlyph(codeOnly(`const g = 'src/*/x'; const m = 'names ${GLYPH} ID kind'; /* later */`))).toBe(true);
  });
});
