// Story 3.17 (R32; code review 2026-11-28) — the joining-fee switch seam leaves a PER-READ TRACE, the way the termination-access
// and KYC seams do (AC5c: "flag-evaluation code paths cannot disable surrounding audit logging"). No database: the flag read is
// the seam's own injectable (`deps.joiningFeeFlagRead`), so these legs prove what the seam PASSES the evaluator and what the
// request-log observer writes. The three call sites' wiring (`request.log`) is the live-DB leg in `fee-optional.spec.ts`.
//
//   · `readJoiningFeeRequired` hands the evaluator an `onAccess` observer when one is given — and an empty options object
//     (no observer key at all) when not, so a caller with no request log reads exactly as before;
//   · the observer a request log builds writes ONE structured line: the flag key, the reason, `enabled`, the source —
//     and never a member id or a Pariwar id (it is built from the log alone);
//   · a lookup that fails still reports to the observer (`lookup_error`) and the seam rethrows (each caller decides what an
//     unreadable switch means for it).

import { describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';
import {
  JOINING_FEE_REQUIRED_FLAG,
  joiningFeeAccessLogger,
  readJoiningFeeRequired,
} from '../../src/modules/vyawastha-shulk/joining-fee-seam.js';

const PARIWAR = '5e5e5e5e-0000-4000-8000-0000000317a1';
const NOW = new Date('2026-11-28T06:00:00.000Z');

type Read = NonNullable<AppDeps['joiningFeeFlagRead']>;
const depsWith = (read: Read): AppDeps => ({ serviceDb: {}, joiningFeeFlagRead: read }) as unknown as AppDeps;

const decision = (enabled: boolean, reason: string) => ({ flagKey: JOINING_FEE_REQUIRED_FLAG, flagVersion: null, enabled, matchedClauseIndex: null, reason });

describe('Story 3.17 (R32) — the joining-fee seam passes the evaluator an onAccess observer', () => {
  it('hands the evaluator the caller’s observer as `onAccess`, and the observer fires with the resolved decision', async () => {
    const seen: Array<[{ reason: string; enabled: boolean }, string | null]> = [];
    const read = vi.fn(async (_db: unknown, _key: string, _pariwar: unknown, _ctx: unknown, _at: Date, _default: boolean, options?: { onAccess?: (d: never, s: never) => void }) => {
      options?.onAccess?.(decision(true, 'state_full') as never, 'pariwar' as never);
      return decision(true, 'state_full');
    }) as unknown as Read;

    const required = await readJoiningFeeRequired(depsWith(read), PARIWAR, NOW, (d, source) => seen.push([d, source]));

    expect(required).toBe(true);
    expect(seen).toHaveLength(1);
    expect(seen[0]![0]).toMatchObject({ reason: 'state_full', enabled: true });
    expect(seen[0]![1]).toBe('pariwar');
    // The seam's own arguments are unchanged: the key, the Pariwar-only context, the clock, the `false` default.
    const args = (read as unknown as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(args[1]).toBe(JOINING_FEE_REQUIRED_FLAG);
    expect(args[3]).toEqual({ pariwarId: PARIWAR });
    expect(args[4]).toBe(NOW);
    expect(args[5]).toBe(false);
    expect(typeof (args[6] as { onAccess?: unknown }).onAccess).toBe('function');
  });

  it('with NO observer the options carry no `onAccess` key — a caller with no request log reads exactly as before', async () => {
    const read = vi.fn(async () => decision(false, 'no_version_in_force')) as unknown as Read;
    expect(await readJoiningFeeRequired(depsWith(read), PARIWAR, NOW)).toBe(false);
    const options = (read as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![6] as Record<string, unknown>;
    expect(Object.keys(options)).toEqual([]);
  });

  it('a lookup that fails still reaches the observer (`lookup_error`) and the seam rethrows — never a silent default', async () => {
    const seen: string[] = [];
    const read = vi.fn(async (_db: unknown, _key: string, _p: unknown, _c: unknown, _at: Date, _d: boolean, options?: { onAccess?: (d: never, s: never) => void }) => {
      options?.onAccess?.(decision(false, 'lookup_error') as never, null as never);
      throw new Error('flag store unreachable (test)');
    }) as unknown as Read;
    await expect(readJoiningFeeRequired(depsWith(read), PARIWAR, NOW, (d) => seen.push(d.reason))).rejects.toThrow('flag store unreachable');
    expect(seen).toEqual(['lookup_error']);
  });
});

describe('Story 3.17 (R32) — the request-log observer', () => {
  it('writes ONE structured debug line: the flag key, the reason, `enabled`, the source — and no member id or Pariwar id', () => {
    const lines: Array<{ obj: Record<string, unknown>; msg: string }> = [];
    const observer = joiningFeeAccessLogger({ debug: (obj, msg) => lines.push({ obj: obj as Record<string, unknown>, msg }) });

    observer({ reason: 'state_off', enabled: false }, 'code_default');

    expect(lines).toEqual([
      { obj: { flag: JOINING_FEE_REQUIRED_FLAG, reason: 'state_off', enabled: false, source: 'code_default' }, msg: 'joining-fee: flag resolved' },
    ]);
    // The observer is built from the LOG alone — it is handed no member and no Pariwar, so it cannot write either.
    expect(JSON.stringify(lines)).not.toContain(PARIWAR);
  });

  it('writes a line for a null source too (no version in force) — with `enabled`, because that IS a decision', () => {
    const lines: Array<Record<string, unknown>> = [];
    const observer = joiningFeeAccessLogger({ debug: (obj) => lines.push(obj as Record<string, unknown>) });
    observer({ reason: 'no_version_in_force', enabled: false }, null);
    expect(lines).toEqual([{ flag: JOINING_FEE_REQUIRED_FLAG, reason: 'no_version_in_force', enabled: false, source: null }]);
  });

  it('a FAILED lookup logs NO `enabled` — it is the caller default, not a decision (the Confirm overrides it to REQUIRED)', () => {
    const lines: Array<Record<string, unknown>> = [];
    const messages: string[] = [];
    const observer = joiningFeeAccessLogger({
      debug: (obj, msg) => {
        lines.push(obj as Record<string, unknown>);
        messages.push(msg);
      },
    });
    observer({ reason: 'lookup_error', enabled: false }, null);
    expect(lines).toEqual([{ flag: JOINING_FEE_REQUIRED_FLAG, reason: 'lookup_error', source: null }]);
    expect(Object.keys(lines[0]!)).not.toContain('enabled');
    expect(messages).toEqual(['joining-fee: flag lookup FAILED']); // and the message does not claim anything resolved
  });
});
