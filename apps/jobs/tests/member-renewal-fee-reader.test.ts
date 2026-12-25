// Story 3.17 (R5 / R17; DL7) — `createJoiningFeeRequiredReader`, WITHOUT a database. A fake `pg` client records every statement the
// reader sends, so what the live-DB legs prove against Postgres (member-renewal-fee-optional.test.ts: the SAVEPOINT recovery, the
// memo, the throwing sink) is ALSO pinned here at the level of statement order and call counts — and this file runs on every
// machine, with `DATABASE_URL` unset.
//
//   · the read happens between `SAVEPOINT renewal_joining_fee_flag` and `RELEASE` (success) / `ROLLBACK TO` + `RELEASE` (failure);
//   · the answer — and a FAILURE — is memoised per Pariwar: one read, one alarm, however many candidates ask;
//   · R17: the ORIGINAL error is memoised BEFORE the alarm sink runs and before `ROLLBACK TO`, so a throwing sink, or a failing
//     `ROLLBACK TO` (the tx is dead then — the candidate sees THAT error), cannot make the Pariwar re-read per candidate.

import { randomUUID } from 'node:crypto';

import { ids, type featureFlags } from '@twt/domain';
import type pg from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { captureLogs } from './_captured-logs.js';
import { createJoiningFeeRequiredReader, JOINING_FEE_REQUIRED_FLAG } from '../src/member-renewal-lifecycle.js';

const SAVEPOINT = 'SAVEPOINT renewal_joining_fee_flag';
const ROLLBACK_TO = 'ROLLBACK TO SAVEPOINT renewal_joining_fee_flag';
const RELEASE = 'RELEASE SAVEPOINT renewal_joining_fee_flag';

/** A client that records each statement; `failOn` makes the statements it matches throw. */
function fakeClient(failOn?: RegExp): { client: pg.PoolClient; statements: string[] } {
  const statements: string[] = [];
  const client = {
    async query(text: string) {
      statements.push(text);
      if (failOn?.test(text)) throw new Error(`fake client: ${text} failed`);
      return { rows: [] };
    },
  };
  return { client: client as unknown as pg.PoolClient, statements };
}

type Resolve = typeof featureFlags.resolveFlagAudited;
const TX = {} as never; // opaque: the injected `resolve` never touches it
const AT = new Date('2026-11-28T00:00:00Z');

/** A counting `resolve`: answers `enabled`, or throws `failWith`. */
function resolver(outcome: { enabled: boolean } | { failWith: unknown }): { resolve: Resolve; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const resolve = (async (...args: unknown[]) => {
    calls.push(args);
    if ('failWith' in outcome) throw outcome.failWith;
    return { flagKey: JOINING_FEE_REQUIRED_FLAG, flagVersion: null, enabled: outcome.enabled, matchedClauseIndex: null, reason: 'no_version_in_force' };
  }) as unknown as Resolve;
  return { resolve, calls };
}

describe('createJoiningFeeRequiredReader — statement order, memo and sink isolation (no DB)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the switch between SAVEPOINT and RELEASE, with context { pariwarId } ONLY and the OPTIONAL fallback — and memoises the answer per Pariwar', async () => {
    const { client, statements } = fakeClient();
    const { resolve, calls } = resolver({ enabled: true });
    const reader = createJoiningFeeRequiredReader(AT, { resolve });
    const p = ids.pariwarId(randomUUID());

    expect(await reader(TX, client, p)).toBe(true);
    expect(statements).toEqual([SAVEPOINT, RELEASE]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual([TX, JOINING_FEE_REQUIRED_FLAG, p, { pariwarId: String(p) }, AT, false]);

    // A second candidate of the SAME Pariwar: no read, no savepoint. Another Pariwar: its own read.
    expect(await reader(TX, client, p)).toBe(true);
    expect(statements).toEqual([SAVEPOINT, RELEASE]);
    expect(calls).toHaveLength(1);
    await reader(TX, client, ids.pariwarId(randomUUID()));
    expect(calls).toHaveLength(2);
  });

  it('a switch that is OFF answers false (optional — the shipped default)', async () => {
    const { client } = fakeClient();
    const { resolve } = resolver({ enabled: false });
    expect(await createJoiningFeeRequiredReader(AT, { resolve })(TX, client, ids.pariwarId(randomUUID()))).toBe(false);
  });

  it('R5: a FAILED read is wrapped SAVEPOINT → ROLLBACK TO → RELEASE (the tx is usable again), alarms once, and is MEMOISED — the next candidate re-throws the same error with no second read', async () => {
    const { client, statements } = fakeClient();
    const boom = new Error('flag store unreachable (test)');
    const { resolve, calls } = resolver({ failWith: boom });
    const alarms: Array<[string, unknown]> = [];
    const reader = createJoiningFeeRequiredReader(AT, { resolve, onError: (p, err) => alarms.push([p, err]) });
    const p = ids.pariwarId(randomUUID());

    await expect(reader(TX, client, p)).rejects.toBe(boom);
    expect(statements).toEqual([SAVEPOINT, ROLLBACK_TO, RELEASE]);
    await expect(reader(TX, client, p)).rejects.toBe(boom);
    await expect(reader(TX, client, p)).rejects.toBe(boom);
    expect(statements).toEqual([SAVEPOINT, ROLLBACK_TO, RELEASE]); // nothing more was sent
    expect(calls).toHaveLength(1);
    expect(alarms).toEqual([[String(p), boom]]);
  });

  it('R17: an alarm sink that THROWS does not stop the memo, the savepoint recovery or the original error — and its failure is logged', async () => {
    const logged = captureLogs();
    const { client, statements } = fakeClient();
    const boom = new Error('flag store unreachable (test)');
    const { resolve, calls } = resolver({ failWith: boom });
    let sinkCalls = 0;
    const reader = createJoiningFeeRequiredReader(AT, {
      resolve,
      onError: () => {
        sinkCalls += 1;
        throw new Error('alarm sink down (test)');
      },
    });
    const p = ids.pariwarId(randomUUID());

    await expect(reader(TX, client, p), 'the candidate sees the FLAG error, not the sink’s').rejects.toBe(boom);
    expect(statements, 'the savepoint is still recovered after the sink threw').toEqual([SAVEPOINT, ROLLBACK_TO, RELEASE]);
    await expect(reader(TX, client, p)).rejects.toBe(boom);
    await expect(reader(TX, client, p)).rejects.toBe(boom);
    expect(calls, 'one read for the Pariwar').toHaveLength(1);
    expect(sinkCalls, 'one alarm for the Pariwar').toBe(1);
    expect(statements).toEqual([SAVEPOINT, ROLLBACK_TO, RELEASE]);
    logged.restore();
    const sinkLines = logged.raw().filter((l) => l.includes('alarm sink threw'));
    expect(sinkLines).toHaveLength(1);
    expect(sinkLines[0]).toContain('alarm sink down (test)');
    expect(sinkLines[0]).toContain(String(p));
  });

  it('R17: a FAILING `ROLLBACK TO` (the tx is dead) reaches THIS candidate, but the Pariwar is already memoised — the next candidate re-throws the ORIGINAL error, no second read, one alarm', async () => {
    const { client, statements } = fakeClient(/^ROLLBACK TO SAVEPOINT/);
    const boom = new Error('flag store unreachable (test)');
    const { resolve, calls } = resolver({ failWith: boom });
    let alarms = 0;
    const reader = createJoiningFeeRequiredReader(AT, { resolve, onError: () => (alarms += 1) });
    const p = ids.pariwarId(randomUUID());

    await expect(reader(TX, client, p)).rejects.toThrow(`fake client: ${ROLLBACK_TO} failed`);
    expect(statements).toEqual([SAVEPOINT, ROLLBACK_TO]); // RELEASE is not attempted on a dead tx
    // The next candidate runs on a NEW tx: it gets the memoised original error, with no new statement.
    await expect(reader(TX, client, p)).rejects.toBe(boom);
    expect(statements).toEqual([SAVEPOINT, ROLLBACK_TO]);
    expect(calls).toHaveLength(1);
    expect(alarms).toBe(1);
  });

  it('a FAILING `SAVEPOINT` alarms once and is memoised — the Pariwar is ⛔ skipped unseen (3.17a code review)', async () => {
    const { client, statements } = fakeClient(/^SAVEPOINT/);
    const { resolve, calls } = resolver({ enabled: true });
    let alarms = 0;
    const reader = createJoiningFeeRequiredReader(AT, { resolve, onError: () => (alarms += 1) });
    const p = ids.pariwarId(randomUUID());

    // The tx is dead: `ROLLBACK TO` runs and fails or not; either way the candidate sees an error and the alarm has fired.
    await expect(reader(TX, client, p)).rejects.toThrow();
    expect(alarms).toBe(1);
    await expect(reader(TX, client, p)).rejects.toThrow(`fake client: ${SAVEPOINT} failed`);
    expect(alarms).toBe(1);
    expect(calls).toHaveLength(0);
    expect(statements[0]).toBe(SAVEPOINT);
  });

  it('a non-Error rejection is wrapped, once, with its text', async () => {
    const { client } = fakeClient();
    const { resolve } = resolver({ failWith: 'plain string' });
    const reader = createJoiningFeeRequiredReader(AT, { resolve });
    const p = ids.pariwarId(randomUUID());
    await expect(reader(TX, client, p)).rejects.toThrow('plain string');
    await expect(reader(TX, client, p)).rejects.toThrow('plain string');
  });
});
