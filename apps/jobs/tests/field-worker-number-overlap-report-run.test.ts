// Story 13.3d (Task 6.1; AC9) — the number-overlap report CLI's arguments and EXIT BRANCHES (`runOverlapReportCli`), no database. Every
// outside effect is a seam:
//   exit 0 — overlaps found OR none (a report, not a gate); the lines are ids, states and counts only;
//   exit 1 — only when it could not run: unusable arguments; a login that cannot read across Pariwars; the KMS audit hook missing;
//            `--all` with no Pariwar; an explicit id matching no Pariwar with a field worker; a Pariwar whose scan failed; a drain timeout.
// Also: the pool is ALWAYS drained and closed.

import type pg from 'pg';
import { describe, expect, it, vi } from 'vitest';

import type { JobsEncryptionDeps } from '../src/deps.js';
import { parseBackfillArgs } from '../src/field-worker-login-index-backfill.js';
import { NUMBER_OVERLAP_USAGE, type PariwarOverlapResult } from '../src/field-worker-number-overlap-report.js';
import { runOverlapReportCli, type OverlapReportCliDeps } from '../src/field-worker-number-overlap-report-run.js';

const A = '3f2b8c1e-9a4d-4e6f-8b1a-0c9d7e5f4a3b';
const B = '0d6e1f2a-7b3c-4d5e-9f8a-1b2c3d4e5f6a';
const C = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const W = 'c3d4e5f6-0718-4293-a4b5-c6d7e8f90a1b';

const clean = (pariwarId: string): PariwarOverlapResult => ({ pariwarId, scanned: 2, overlaps: [], unreadable: [] });

function harness(over: Partial<OverlapReportCliDeps> = {}) {
  const out: string[] = [];
  const errors: string[] = [];
  const end = vi.fn().mockResolvedValue(undefined);
  const pool = { end } as unknown as pg.Pool;
  const deps = {
    openPool: vi.fn().mockResolvedValue(pool),
    canReadAcrossPariwars: vi.fn().mockResolvedValue(true),
    buildEncryption: vi.fn().mockResolvedValue({} as JobsEncryptionDeps),
    listFieldWorkerPariwars: vi.fn().mockResolvedValue([A, B]),
    scanPariwar: vi.fn(async (_p: pg.Pool, _e: JobsEncryptionDeps, id: string) => clean(id)),
    drainPool: vi.fn().mockResolvedValue(true),
    out: (line: string) => void out.push(line),
    log: { error: (...a: unknown[]) => void errors.push(a.map(String).join(' ')) },
    ...over,
  } satisfies OverlapReportCliDeps;
  return { deps, end, out, errors };
}

describe('the arguments (the backfill parser, the report’s own usage line)', () => {
  it('bare ids (lower-cased, de-duplicated) or --all; nothing, an unknown option, --all with ids or a non-uuid ⇒ refused with the REPORT’s usage', () => {
    expect(parseBackfillArgs([A.toUpperCase(), A], NUMBER_OVERLAP_USAGE)).toEqual({ ok: true, all: false, pariwarIds: [A] });
    expect(parseBackfillArgs(['--', '--all'], NUMBER_OVERLAP_USAGE)).toEqual({ ok: true, all: true });
    for (const argv of [[], ['--dry-run'], ['--all', A], ['not-a-uuid']]) {
      const r = parseBackfillArgs(argv, NUMBER_OVERLAP_USAGE);
      expect(r.ok, argv.join(' ')).toBe(false);
      expect(r.ok ? '' : r.message).toContain('field-worker:number-overlap-report');
      expect(r.ok ? '' : r.message).not.toContain('login-index-backfill');
    }
  });
});

describe('runOverlapReportCli — exit 0 whether or not overlaps are found', () => {
  it('no overlap: ONE summary line, exit 0, the pool drained and closed', async () => {
    const h = harness();
    expect(await runOverlapReportCli([A, B], h.deps)).toBe(0);
    expect(h.out).toEqual([JSON.stringify({ scanned: 4, overlaps: 0, unreadable: 0 })]);
    expect(h.deps.drainPool).toHaveBeenCalledTimes(1);
    expect(h.end).toHaveBeenCalledTimes(1);
    expect(h.errors).toEqual([]);
  });

  it('overlaps: ONE JSON line each (ids and state only), then the summary; still exit 0', async () => {
    const h = harness({
      scanPariwar: vi.fn(async (_p: pg.Pool, _e: JobsEncryptionDeps, id: string) =>
        id === A ? { pariwarId: A, scanned: 3, overlaps: [{ field_worker_id: W, pariwar_id: A, state: 'active' }], unreadable: ['u1'] } : clean(id),
      ),
    });
    expect(await runOverlapReportCli(['--all'], h.deps)).toBe(0);
    expect(h.out).toEqual([
      JSON.stringify({ field_worker_id: W, pariwar_id: A, state: 'active' }),
      JSON.stringify({ scanned: 5, overlaps: 1, unreadable: 1 }),
    ]);
    expect(Object.keys(JSON.parse(h.out[0]!) as object).sort()).toEqual(['field_worker_id', 'pariwar_id', 'state']);
  });
});

describe('runOverlapReportCli — exit 1 only when it could not run', () => {
  it('unusable arguments: nothing opened', async () => {
    const h = harness();
    expect(await runOverlapReportCli(['--dry-run'], h.deps)).toBe(1);
    expect(h.deps.openPool).not.toHaveBeenCalled();
  });

  it('a login that cannot read across Pariwars: REFUSED, nothing read, the pool still closed', async () => {
    const h = harness({ canReadAcrossPariwars: vi.fn().mockResolvedValue(false) });
    expect(await runOverlapReportCli(['--all'], h.deps)).toBe(1);
    expect(h.deps.listFieldWorkerPariwars).not.toHaveBeenCalled();
    expect(h.out).toEqual([]);
    expect(h.end).toHaveBeenCalledTimes(1);
  });

  it('the KMS audit hook missing (the encryption construction refuses): nothing scanned', async () => {
    const h = harness({ buildEncryption: vi.fn().mockRejectedValue(new Error('refusing to run: the KMS audit hook is not installed')) });
    expect(await runOverlapReportCli(['--all'], h.deps)).toBe(1);
    expect(h.deps.scanPariwar).not.toHaveBeenCalled();
    expect(h.errors.join('\n')).toMatch(/KMS audit hook/);
  });

  it('--all with no Pariwar, and explicit ids none of which has a field worker: nothing checked', async () => {
    const empty = harness({ listFieldWorkerPariwars: vi.fn().mockResolvedValue([]) });
    expect(await runOverlapReportCli(['--all'], empty.deps)).toBe(1);
    const none = harness();
    expect(await runOverlapReportCli([C], none.deps)).toBe(1);
    expect(none.deps.scanPariwar).not.toHaveBeenCalled();
  });

  it('an unmatched explicit id is named and the matched ones still run — exit 1', async () => {
    const h = harness();
    expect(await runOverlapReportCli([A, C], h.deps)).toBe(1);
    expect(vi.mocked(h.deps.scanPariwar).mock.calls.map((c) => c[2])).toEqual([A]);
    expect(h.errors.join('\n')).toContain(C);
  });

  it('a Pariwar whose scan failed: the others still run and the summary is printed — exit 1', async () => {
    const h = harness({ scanPariwar: vi.fn(async (_p: pg.Pool, _e: JobsEncryptionDeps, id: string) => (id === A ? Promise.reject(new Error('kms down')) : clean(id))) });
    expect(await runOverlapReportCli([A, B], h.deps)).toBe(1);
    expect(h.out).toEqual([JSON.stringify({ scanned: 2, overlaps: 0, unreadable: 0 })]);
  });

  it('the audit writes not drained: exit 1 even after a clean scan', async () => {
    const h = harness({ drainPool: vi.fn().mockResolvedValue(false) });
    expect(await runOverlapReportCli([A], h.deps)).toBe(1);
    expect(h.end).toHaveBeenCalledTimes(1);
  });
});
