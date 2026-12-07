// Story 13.3a code review (2026-12-07) — the backfill CLI's ARGUMENTS, parsed before anything touches a database. Pure, no DB.
//   · an upper-case Pariwar id is LOWER-CASED (the audit writer hashes an id as typed; Postgres stores uuid lower-case — an upper-case
//     argv id would write a chained row the integrity job can never verify);
//   · an unknown `-…` option (`--dry-run`) is REFUSED, not read as a Pariwar id; `--all` takes no ids; no args is the usage line;
//   · a malformed id is refused by name; duplicates collapse; a bare `--` (a runner passing it through) is ignored.

import { describe, expect, it } from 'vitest';

import { BACKFILL_USAGE, parseBackfillArgs } from '../src/field-worker-login-index-backfill.js';

const A = '3f2b8c1e-9a4d-4e6f-8b1a-0c9d7e5f4a3b';
const B = '0d6e1f2a-7b3c-4d5e-9f8a-1b2c3d4e5f6a';

describe('Story 13.3a — parseBackfillArgs', () => {
  it('lower-cases an upper-case Pariwar id (the audit-chain case)', () => {
    expect(parseBackfillArgs([A.toUpperCase()])).toEqual({ ok: true, all: false, pariwarIds: [A] });
  });

  it('accepts several ids, drops duplicates (the same id in two cases is one id)', () => {
    expect(parseBackfillArgs([A, B, A.toUpperCase()])).toEqual({ ok: true, all: false, pariwarIds: [A, B] });
  });

  it('--all alone is the whole-estate run; a bare `--` before it is ignored', () => {
    expect(parseBackfillArgs(['--all'])).toEqual({ ok: true, all: true });
    expect(parseBackfillArgs(['--', '--all'])).toEqual({ ok: true, all: true });
  });

  it('--all with a Pariwar id is refused (the ids would have been ignored)', () => {
    const r = parseBackfillArgs(['--all', A]);
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.message).toContain('--all cannot be combined');
  });

  it('an unknown option is refused by name — `--dry-run` is not a Pariwar id', () => {
    const r = parseBackfillArgs(['--dry-run']);
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.message).toContain('unknown option "--dry-run"');
    // …also when it rides alongside a valid id or `--all`.
    expect(parseBackfillArgs([A, '--dry-run']).ok).toBe(false);
    expect(parseBackfillArgs(['--all', '--dry-run']).ok).toBe(false);
  });

  it('a malformed id is refused, naming it', () => {
    const r = parseBackfillArgs([A, 'not-a-uuid']);
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.message).toContain('"not-a-uuid"');
  });

  it('no arguments (or only empty ones / a bare `--`) is the usage line', () => {
    for (const argv of [[], [''], ['--']]) {
      const r = parseBackfillArgs(argv);
      expect(r.ok).toBe(false);
      expect(r.ok === false && r.message).toBe(BACKFILL_USAGE);
    }
  });
});
