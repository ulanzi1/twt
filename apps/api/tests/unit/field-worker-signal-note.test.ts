// Story 13.6, code review 2026-12-24 — the pattern review's note rule (QE13 A; TR14) and two source pins on the signals routes.
//
//   · `normalizeSignalNote`: trimmed, 1–500 CODE POINTS, and at least one VISIBLE character — `trim()` leaves zero-width / format
//     characters (U+200B, U+2060, U+FEFF …), so a note made only of those is "effectively empty" and is refused (it would otherwise be
//     sealed and shown as a finding). Every format character is built with `String.fromCharCode` — ⛔ a raw escape in this file.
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

  it('keeps a note that has a visible character beside format characters (the characters themselves are not stripped)', () => {
    const noisy = `${ZWSP}ok${ZWNJ}`; // (U+FEFF would be trimmed: `trim()` treats it as whitespace)
    expect(normalizeSignalNote(noisy)).toBe(noisy);
    expect(normalizeSignalNote(`${WORD_JOINER}a`)).toBe(`${WORD_JOINER}a`);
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
