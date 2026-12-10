// Story 13.3e (code review, chunk d; AC3, I5) — DB-free pins on the two things the live specs only reach by behaviour:
//   1. ONE predicate. `awaits_new_number` is read by the appeal reads AND re-checked by the restore command; AC3 asks "a source pin shows the
//      read and the command import the SAME export". A divergent inline copy (one that drops the ending-version term) would pass every
//      behavioural leg that happens to use a matching fixture; this pin fails on the copy itself.
//   2. The public surface of the new writers and readers: which of them the barrel exposes, and that the predicate module stays internal.
// The barrel-keys test in `tests/integration/field-worker/undo.spec.ts` lists `commands.ts`'s exports but sits inside `describe.skipIf(!hasDatabase)`;
// the surface leg here runs without a database.

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import * as fieldWorker from '../../src/field-worker/index.js';
import { awaitsNewNumberPredicate } from '../../src/field-worker/ending-appeal-awaits.js';

const SRC = resolve(__dirname, '../../src');
const FW = join(SRC, 'field-worker');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));
}
/** A source file with its comments removed — a comment that NAMES the predicate must not count as a use of it. */
function code(path: string): string {
  return readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

describe('AC3 / I5 — the awaiting predicate is ONE function, built from by every reader and by the command', () => {
  it('its text carries all three dimensions: the appeal is `allowed`, the worker is `terminated`, and the worker is still AT the appeal\'s ending', () => {
    expect(awaitsNewNumberPredicate('a', 'w')).toBe("(a.state = 'allowed' AND w.current_state = 'terminated' AND w.state_event_version = a.ending_event_version)");
  });

  it('the read module builds its flag AND its pre-read from the predicate (two uses), and imports it from the one module', () => {
    const read = code(join(FW, 'ending-appeal-read.ts'));
    expect(read).toMatch(/import \{ awaitsNewNumberPredicate \} from '\.\/ending-appeal-awaits\.js';/);
    expect(count(read, 'awaitsNewNumberPredicate(')).toBe(2);
  });

  it('the restore command re-checks through `appealAwaitingNewNumberLocked`, imported from the same module — never a predicate of its own', () => {
    const commands = code(join(FW, 'commands.ts'));
    expect(commands).toMatch(/import \{ appealAwaitingNewNumberLocked \} from '\.\/ending-appeal-awaits\.js';/);
    expect(count(commands, 'appealAwaitingNewNumberLocked(')).toBe(1);
    expect(commands).not.toMatch(/awaitsNewNumberPredicate/);
  });

  it('the locked re-check itself is built from the predicate', () => {
    const awaits = code(join(FW, 'ending-appeal-awaits.ts'));
    // One definition, one use (the locked re-check).
    expect(count(awaits, 'awaitsNewNumberPredicate(')).toBe(2);
    expect(awaits).toMatch(/\$\{awaitsNewNumberPredicate\('field_worker_ending_appeals', 'field_workers'\)\}/);
  });

  it('NO other file under src/ carries the predicate\'s text — a copy that drops a term cannot hide in a reader', () => {
    const offenders = walk(SRC)
      .filter((f) => !f.endsWith(join('field-worker', 'ending-appeal-awaits.ts')))
      .filter((f) => {
        const c = code(f);
        // The distinguishing shape: an appeal `allowed` AND a worker `terminated` in ONE expression — in a string, a template or a drizzle `sql`.
        return /state\s*=\s*'allowed'[^`;]{0,160}current_state\s*=\s*'terminated'/.test(c) || /current_state\s*=\s*'terminated'[^`;]{0,160}state\s*=\s*'allowed'/.test(c);
      })
      .map((f) => f.slice(SRC.length + 1));
    expect(offenders).toEqual([]);
  });
});

describe('Story 13.3e — the barrel\'s surface for the new writers and readers', () => {
  const exported = fieldWorker as unknown as Record<string, unknown>;

  it('exposes the new public functions (each a function, each by its own name)', () => {
    for (const k of ['restoreFieldWorkerOnNewNumber', 'allowFieldWorkerEndingAppealAwaitingNumber', 'replaceLoginIndex', 'insertLoginIndex', 'getAppealAwaitingNewNumber']) {
      expect(typeof exported[k], k).toBe('function');
    }
  });

  it('keeps the predicate module and the undo core INTERNAL: neither the predicate, the locked re-check, nor any stream-locked core is on the barrel', () => {
    expect(exported['awaitsNewNumberPredicate']).toBeUndefined();
    expect(exported['appealAwaitingNewNumberLocked']).toBeUndefined();
    expect(Object.keys(exported).filter((k) => /StreamLocked|undoEndingLocked|readFieldWorkerStream/i.test(k))).toEqual([]);
    // And the barrel file does not re-export the predicate module wholesale.
    expect(code(join(FW, 'index.ts'))).not.toMatch(/ending-appeal-awaits/);
  });
});
