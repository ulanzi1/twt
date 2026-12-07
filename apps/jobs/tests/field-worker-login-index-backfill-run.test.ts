// Story 13.3a code review round 2 — the backfill CLI's EXIT BRANCHES (`runBackfillCli`), no database. The first round added the refusals
// but `main()` ran at import, so none could be tested. Every outside effect is a seam, so each branch is driven here:
//   exit 0 — a clean run (explicit ids; `--all`);
//   exit 1 — unusable arguments; a login that cannot read across Pariwars (REFUSED, nothing read); `--all` with no Pariwar; an explicit id
//            that matches no Pariwar with a field worker (named; the matched ones still run; none matched = nothing checked); a Pariwar
//            that failed; an unreadable mobile; a check query that failed (unknown is never 0) or counted more than 0; a drain timeout.
// Also: the pool is ALWAYS drained and closed, and `process` is never touched.

import { describe, expect, it, vi } from 'vitest';
import type pg from 'pg';

import type { JobsEncryptionDeps } from '../src/deps.js';
import type { PariwarBackfillResult } from '../src/field-worker-login-index-backfill.js';
import { runBackfillCli, type BackfillCliDeps } from '../src/field-worker-login-index-backfill-run.js';

const A = '3f2b8c1e-9a4d-4e6f-8b1a-0c9d7e5f4a3b';
const B = '0d6e1f2a-7b3c-4d5e-9f8a-1b2c3d4e5f6a';
const C = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

const ok = (pariwarId: string): PariwarBackfillResult => ({ pariwarId, missing: 2, inserted: 2, unreadable: [] });

function harness(over: Partial<BackfillCliDeps> = {}) {
  const lines: { level: 'info' | 'warn' | 'error'; text: string }[] = [];
  const push = (level: 'info' | 'warn' | 'error') => (...a: unknown[]) => void lines.push({ level, text: a.map(String).join(' ') });
  const end = vi.fn().mockResolvedValue(undefined);
  const pool = { end } as unknown as pg.Pool;
  const deps = {
    openPool: vi.fn().mockResolvedValue(pool),
    canReadAcrossPariwars: vi.fn().mockResolvedValue(true),
    buildEncryption: vi.fn().mockResolvedValue({} as JobsEncryptionDeps),
    listFieldWorkerPariwars: vi.fn().mockResolvedValue([A, B]),
    backfillPariwar: vi.fn(async (_p: pg.Pool, _e: JobsEncryptionDeps, id: string) => ok(id)),
    countWorkersWithoutLoginIndex: vi.fn().mockResolvedValue(0),
    drainPool: vi.fn().mockResolvedValue(true),
    log: { info: push('info'), warn: push('warn'), error: push('error') },
    ...over,
  } satisfies BackfillCliDeps;
  return { deps, end, lines, errors: () => lines.filter((l) => l.level === 'error').map((l) => l.text).join('\n') };
}

describe('runBackfillCli — a clean run exits 0', () => {
  it('explicit ids that all match: every Pariwar runs, the check is scoped to them, the pool is drained and closed', async () => {
    const h = harness();
    expect(await runBackfillCli([A, B], h.deps)).toBe(0);
    expect(vi.mocked(h.deps.backfillPariwar).mock.calls.map((c) => c[2])).toEqual([A, B]);
    expect(h.deps.countWorkersWithoutLoginIndex).toHaveBeenCalledWith(expect.anything(), [A, B]);
    expect(h.deps.drainPool).toHaveBeenCalledTimes(1);
    expect(h.end).toHaveBeenCalledTimes(1);
    expect(h.errors()).toBe('');
  });

  it('--all: the targets are the estate`s Pariwars and the check is NOT scoped', async () => {
    const h = harness();
    expect(await runBackfillCli(['--all'], h.deps)).toBe(0);
    expect(vi.mocked(h.deps.backfillPariwar).mock.calls.map((c) => c[2])).toEqual([A, B]);
    expect(h.deps.countWorkersWithoutLoginIndex).toHaveBeenCalledWith(expect.anything(), undefined);
  });

  it('an upper-case id is lower-cased before it is matched (the audit-chain case)', async () => {
    const h = harness();
    expect(await runBackfillCli([A.toUpperCase()], h.deps)).toBe(0);
    expect(vi.mocked(h.deps.backfillPariwar).mock.calls.map((c) => c[2])).toEqual([A]);
  });
});

describe('runBackfillCli — every refusal exits 1 and still drains and closes the pool', () => {
  it('unusable arguments: exit 1, the usage is printed, NO pool is opened', async () => {
    const h = harness();
    expect(await runBackfillCli(['--dry-run'], h.deps)).toBe(1);
    expect(h.errors()).toContain('unknown option');
    expect(h.deps.openPool).not.toHaveBeenCalled();
  });

  it('REFUSED: a login that cannot read across Pariwars reads NOTHING — no list, no encryption, no backfill, no check', async () => {
    const h = harness({ canReadAcrossPariwars: vi.fn().mockResolvedValue(false) });
    expect(await runBackfillCli(['--all'], h.deps)).toBe(1);
    expect(h.errors()).toContain('REFUSED');
    expect(h.deps.listFieldWorkerPariwars).not.toHaveBeenCalled();
    expect(h.deps.buildEncryption).not.toHaveBeenCalled();
    expect(h.deps.backfillPariwar).not.toHaveBeenCalled();
    expect(h.deps.countWorkersWithoutLoginIndex).not.toHaveBeenCalled();
    expect(h.deps.drainPool).toHaveBeenCalledTimes(1);
    expect(h.end).toHaveBeenCalledTimes(1);
  });

  it('--all that finds no Pariwar with a field worker is not a clean run', async () => {
    const h = harness({ listFieldWorkerPariwars: vi.fn().mockResolvedValue([]) });
    expect(await runBackfillCli(['--all'], h.deps)).toBe(1);
    expect(h.errors()).toContain('--all found no Pariwar');
    expect(h.deps.backfillPariwar).not.toHaveBeenCalled();
    expect(h.deps.countWorkersWithoutLoginIndex).not.toHaveBeenCalled();
    expect(h.end).toHaveBeenCalledTimes(1);
  });

  it('an explicit id that matches no Pariwar with a field worker is NAMED, the matched ones still run, and the exit is 1', async () => {
    const h = harness(); // the estate knows A and B; C is a typo / another environment
    expect(await runBackfillCli([A, C], h.deps)).toBe(1);
    expect(h.errors()).toContain(C);
    expect(h.errors()).toContain('nothing was checked');
    expect(vi.mocked(h.deps.backfillPariwar).mock.calls.map((c) => c[2])).toEqual([A]);
    const summary = h.lines.find((l) => l.text.includes('summary'))!;
    expect(summary.text).toContain('"unmatched":1');
    expect(h.deps.countWorkersWithoutLoginIndex).toHaveBeenCalledWith(expect.anything(), [A]);
  });

  it('every explicit id unmatched: nothing runs, nothing is counted, exit 1 (the false-clean this closes)', async () => {
    const h = harness();
    expect(await runBackfillCli([C], h.deps)).toBe(1);
    expect(h.errors()).toContain('none of the given Pariwar ids');
    expect(h.deps.backfillPariwar).not.toHaveBeenCalled();
    expect(h.deps.countWorkersWithoutLoginIndex).not.toHaveBeenCalled();
    expect(h.end).toHaveBeenCalledTimes(1);
  });
});

describe('runBackfillCli — a run that checked something but did not finish clean exits 1', () => {
  it('a Pariwar that failed is reported by id and the others still run', async () => {
    const h = harness({
      backfillPariwar: vi.fn(async (_p: pg.Pool, _e: JobsEncryptionDeps, id: string) => {
        if (id === A) throw new Error('boom');
        return ok(id);
      }),
    });
    expect(await runBackfillCli([A, B], h.deps)).toBe(1);
    expect(h.errors()).toContain(A);
    expect(h.deps.backfillPariwar).toHaveBeenCalledTimes(2);
  });

  it('an unreadable mobile is a failed run', async () => {
    const h = harness({ backfillPariwar: vi.fn(async (_p, _e, id) => ({ ...ok(id), unreadable: ['w1'] })) });
    expect(await runBackfillCli([A], h.deps)).toBe(1);
  });

  it('the check query counting more than 0 is a failed run', async () => {
    const h = harness({ countWorkersWithoutLoginIndex: vi.fn().mockResolvedValue(3) });
    expect(await runBackfillCli([A], h.deps)).toBe(1);
  });

  it('the check query FAILING is unknown — never 0 — and the per-Pariwar summary is NOT lost', async () => {
    const h = harness({ countWorkersWithoutLoginIndex: vi.fn().mockRejectedValue(new Error('invalid input syntax for type uuid')) });
    expect(await runBackfillCli([A], h.deps)).toBe(1);
    expect(h.errors()).toContain('the check query failed');
    const summary = h.lines.find((l) => l.text.includes('summary'))!;
    expect(summary.text).toContain('"workersWithoutIndex":null');
  });

  it('a DRAIN TIMEOUT fails an otherwise clean run (pending KMS audit lines would be cut off), and the pool is still closed', async () => {
    const h = harness({ drainPool: vi.fn().mockResolvedValue(false) });
    expect(await runBackfillCli([A], h.deps)).toBe(1);
    expect(h.errors()).toContain('audit writes still in flight');
    expect(h.end).toHaveBeenCalledTimes(1);
  });

  it('a failing pool.end() is swallowed (the exit code stands)', async () => {
    const h = harness();
    h.end.mockRejectedValue(new Error('already ended'));
    expect(await runBackfillCli([A], h.deps)).toBe(0);
  });
});
