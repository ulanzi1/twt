// Story 13.6, code review 2026-12-24 — the pattern review's note rule (QE13 A; TR14) and two source pins on the signals routes.
//
//   · `normalizeSignalNote`: trimmed, 1–500 CODE POINTS, and at least one VISIBLE character (`hasVisibleCharacter`, the ONE rule shared with
//     the review form, `@twt/contracts`) — `trim()` leaves zero-width / format characters (U+200B, U+2060, U+FEFF …), controls (U+0000,
//     U+007F), the fillers (U+3164, U+115F), the braille blank (U+2800), variation selectors (U+FE0F) and the grapheme joiner (U+034F), so a
//     note made only of those is "effectively empty" and is refused (it would otherwise be sealed and shown as a finding). A Devanagari
//     note (combining marks are Mn / Mc) and a letter beside U+200B are visible. Every such character is built with
//     `String.fromCharCode` — ⛔ a raw escape in this file.
//   · The two source pins (NOT runtime proofs — the live legs are in `tests/integration/field-worker/signals.spec.ts`): the `signals/count`
//     route carries the same `limits.read` as the queue, and the per-worker read takes the worker row `FOR SHARE` (TR13).

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { normalizeSignalNote } from '../../src/modules/field-worker/signal-handlers.js';

const ch = (code: number): string => String.fromCharCode(code);
const ZWSP = ch(0x200b);
const WORD_JOINER = ch(0x2060);
const BOM = ch(0xfeff);
const ZWNJ = ch(0x200c);
const LRM = ch(0x200e);
const HANGUL_FILLER = ch(0x3164);
const HANGUL_CHOSEONG_FILLER = ch(0x115f);
const BRAILLE_BLANK = ch(0x2800);
const VARIATION_SELECTOR_16 = ch(0xfe0f);
const GRAPHEME_JOINER = ch(0x034f);
const NUL = ch(0x0000);
const DEL = ch(0x007f);
const BEL = ch(0x0007);

describe('normalizeSignalNote', () => {
  it('returns the TRIMMED note for an ordinary note', () => {
    expect(normalizeSignalNote('  Checked with the family.  ')).toBe('Checked with the family.');
    expect(normalizeSignalNote('x')).toBe('x');
  });

  it('refuses an empty or whitespace-only note', () => {
    expect(normalizeSignalNote('')).toBeNull();
    expect(normalizeSignalNote('   \n\t ')).toBeNull();
  });

  it('refuses a note of ONLY zero-width / format characters (and whitespace) — U+200B, U+2060, U+FEFF, U+200C, U+200E', () => {
    for (const c of [ZWSP, WORD_JOINER, BOM, ZWNJ, LRM]) {
      expect(normalizeSignalNote(c), `U+${c.charCodeAt(0).toString(16)}`).toBeNull();
      expect(normalizeSignalNote(c.repeat(40)), `U+${c.charCodeAt(0).toString(16)} x40`).toBeNull();
    }
    expect(normalizeSignalNote(`${ZWSP} ${WORD_JOINER}\n${BOM}\t${ZWSP}`)).toBeNull();
    expect(normalizeSignalNote(` ${ZWSP}${BOM} `)).toBeNull();
  });

  it('refuses a note of ONLY the invisible characters `\\p{Cf}\\s` missed — U+3164, U+115F, U+2800, U+FE0F, U+034F, and the controls U+0000, U+0007, U+007F', () => {
    const invisible: Array<[string, string]> = [
      ['U+3164 HANGUL FILLER', HANGUL_FILLER],
      ['U+115F HANGUL CHOSEONG FILLER', HANGUL_CHOSEONG_FILLER],
      ['U+2800 BRAILLE PATTERN BLANK', BRAILLE_BLANK],
      ['U+FE0F VARIATION SELECTOR-16', VARIATION_SELECTOR_16],
      ['U+034F COMBINING GRAPHEME JOINER', GRAPHEME_JOINER],
      ['U+0000 NUL', NUL],
      ['U+0007 BEL', BEL],
      ['U+007F DEL', DEL],
    ];
    for (const [name, c] of invisible) {
      expect(normalizeSignalNote(c), name).toBeNull();
      expect(normalizeSignalNote(c.repeat(40)), `${name} x40`).toBeNull();
      expect(normalizeSignalNote(` ${c}${ZWSP}${c} `), `${name} mixed`).toBeNull();
    }
    // all of them together, and mixed with whitespace
    expect(normalizeSignalNote(invisible.map(([, c]) => c).join(' '))).toBeNull();
  });

  it('keeps a note that has a visible character beside format characters (the characters themselves are not stripped)', () => {
    const noisy = `${ZWSP}ok${ZWNJ}`; // (U+FEFF would be trimmed: `trim()` treats it as whitespace)
    expect(normalizeSignalNote(noisy)).toBe(noisy);
    expect(normalizeSignalNote(`${WORD_JOINER}a`)).toBe(`${WORD_JOINER}a`);
  });

  it('refuses a note of only default-ignorable, unassigned or private-use code points (13.6 round 3)', () => {
    const cp = (code: number): string => String.fromCodePoint(code);
    const hidden: Array<[string, string]> = [
      ['U+180B MONGOLIAN FREE VARIATION SELECTOR ONE', cp(0x180b)],
      ['U+180C MONGOLIAN FREE VARIATION SELECTOR TWO', cp(0x180c)],
      ['U+180D MONGOLIAN FREE VARIATION SELECTOR THREE', cp(0x180d)],
      ['U+180F MONGOLIAN FREE VARIATION SELECTOR FOUR', cp(0x180f)],
      ['U+FFF0 unassigned, default-ignorable', cp(0xfff0)],
      ['U+E0000 unassigned, default-ignorable', cp(0xe0000)],
      ['U+E0002 unassigned, default-ignorable', cp(0xe0002)],
      ['U+E000 private use', cp(0xe000)],
      ['U+0378 unassigned (not default-ignorable)', cp(0x0378)],
      ['U+FFFF noncharacter (unassigned)', cp(0xffff)],
    ];
    for (const [name, c] of hidden) {
      expect(normalizeSignalNote(c), name).toBeNull();
      expect(normalizeSignalNote(c.repeat(40)), `${name} x40`).toBeNull();
      expect(normalizeSignalNote(` ${c}${ZWSP}${c} `), `${name} mixed`).toBeNull();
    }
    // a visible letter beside them keeps the note, and a lone combining mark (Mn) / a Devanagari matra is visible
    for (const [name, c] of hidden) expect(normalizeSignalNote(`${c}x${c}`), `${name} beside a letter`).toBe(`${c}x${c}`);
    expect(normalizeSignalNote(cp(0x0301))).toBe(cp(0x0301));
    expect(normalizeSignalNote(cp(0x093f))).toBe(cp(0x093f));
    expect(normalizeSignalNote(`${cp(0x180b)}${cp(0x0915)}${cp(0x093f)}`)).toBe(`${cp(0x180b)}${cp(0x0915)}${cp(0x093f)}`);
  });

  it('keeps a Devanagari note (letters and combining marks are visible) and a letter beside U+200B / the invisible characters', () => {
    const hindi = 'परिवार से मिले, पहचान जाँच ली गई।';
    expect(normalizeSignalNote(hindi)).toBe(hindi);
    expect(normalizeSignalNote(`  ${hindi}  `)).toBe(hindi);
    // a lone combining mark (Mn / Mc) after a consonant is a visible character, not stripped
    const ki = `${ch(0x0915)}${ch(0x093f)}`; // क + ि
    expect(normalizeSignalNote(ki)).toBe(ki);
    // ZWJ / ZWNJ inside a word are unaffected — the word has letters
    const withJoiner = `${ch(0x0915)}${ch(0x094d)}${ch(0x200d)}${ch(0x0937)}`;
    expect(normalizeSignalNote(withJoiner)).toBe(withJoiner);
    expect(normalizeSignalNote(`a${ZWSP}`)).toBe(`a${ZWSP}`);
    expect(normalizeSignalNote(`${ZWSP}a`)).toBe(`${ZWSP}a`);
    for (const c of [HANGUL_FILLER, BRAILLE_BLANK, VARIATION_SELECTOR_16, GRAPHEME_JOINER, NUL, DEL]) {
      expect(normalizeSignalNote(`${c}x${c}`), `U+${c.charCodeAt(0).toString(16)} beside a letter`).toBe(`${c}x${c}`);
    }
  });

  it('counts CODE POINTS: 500 is accepted, 501 is refused (⛔ UTF-16 `.length`)', () => {
    expect(normalizeSignalNote('a'.repeat(500))).toBe('a'.repeat(500));
    expect(normalizeSignalNote('a'.repeat(501))).toBeNull();
    // an astral character is ONE code point, two UTF-16 units: 500 of them are accepted
    const astral = String.fromCodePoint(0x1f600);
    expect(astral.length).toBe(2);
    expect(normalizeSignalNote(astral.repeat(500))).toBe(astral.repeat(500));
    expect(normalizeSignalNote(astral.repeat(501))).toBeNull();
    // the boundary with format characters inside: 499 visible + 1 format = 500 code points is accepted; one more is refused
    expect(normalizeSignalNote(`${'a'.repeat(499)}${ZWSP}`)).not.toBeNull();
    expect(normalizeSignalNote(`${'a'.repeat(500)}${ZWSP}`)).toBeNull();
  });
});

describe('the signals routes — source pins (not runtime proofs)', () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../../src/modules/field-worker');
  /** Code only: block comments and whole-line `//` comments stripped. */
  const code = (f: string): string =>
    readFileSync(join(dir, f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((l) => !/^\s*\/\//.test(l))
      .join('\n');

  /** The registration block of one route: from its path literal to the next `r.get(` / `r.post(`. */
  function routeBlock(src: string, path: string): string {
    const at = src.indexOf(`'${path}'`);
    expect(at, path).toBeGreaterThan(-1);
    const rest = src.slice(at);
    const next = rest.slice(1).search(/\n {2}r\.(get|post|put|patch|delete)\(/);
    return next === -1 ? rest : rest.slice(0, next + 1);
  }

  it('the count and the queue and the per-worker read each carry `config: { rateLimit: limits.read }`; the count stays unaudited', () => {
    const routes = code('routes.ts');
    for (const p of ['/api/v1/p/:pariwarId/field-workers/signals', '/api/v1/p/:pariwarId/field-workers/signals/count', '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/signals']) {
      expect(routeBlock(routes, p), p).toContain('config: { rateLimit: limits.read }');
    }
    const handlers = code('signal-handlers.ts');
    const countFn = handlers.slice(handlers.indexOf('async function count('), handlers.indexOf('async function forWorker('));
    expect(countFn.length).toBeGreaterThan(100);
    expect(countFn).not.toMatch(/withCompensatingAudit|emitAuthAudit/);
  });

  it('the per-worker read re-qualifies the worker under FOR SHARE (`lockFieldWorkerForCodeRead`), as the review and the code read do — ⛔ a plain `getFieldWorker`', () => {
    const handlers = code('signal-handlers.ts');
    const fn = handlers.slice(handlers.indexOf('async function forWorker('), handlers.indexOf('async function review('));
    expect(fn.length).toBeGreaterThan(300);
    expect(fn).toContain('fieldWorker.lockFieldWorkerForCodeRead(scopeTx.tx,');
    expect(fn).not.toContain('getFieldWorker(');
    // the lock is taken BEFORE the page is read and the hook's transaction (which holds it) is released only AFTER
    expect(fn.indexOf('lockFieldWorkerForCodeRead')).toBeLessThan(fn.indexOf('listSignals('));
    expect(fn.indexOf('listSignals(')).toBeLessThan(fn.indexOf('releaseHookTx('));
  });
});
