// Story 11b.24 (AC 5, 6) — the optional `Idempotency-Key` helper on its own: which keys are refused, what is replayed, when a key is
// freed. The live-database legs in `nominee-bank-masking/admin.spec.ts` and `pool-fixed-amount/fixed-amount.spec.ts` prove the routes.

import type { idempotency } from '@twt/domain';
import type { FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { assertUsableIdempotencyKey, withIdempotencyInTx } from '../../src/lib/optional-idempotency.js';
import { CommitOutcomeUnknownError, commitScopeTx } from '../../src/lib/settled-commit.js';
import { closeScopeTx } from '../../src/modules/multi-tenant/scope-tx.js';
import type { ScopeTx } from '../../src/types.js';

const OPTIONS = { namespace: 'ns:p1', invalidCode: 'x.key_invalid', inProgressCode: 'x.in_progress' };

/** A store, and a transaction whose key row is `row` (`null`: there is none). `opened`: the route opens its own transaction. */
function setup(
  header: string | string[] | undefined,
  { row = { status: 'pending', result: null }, opened = false }: { row?: { status: string; result: unknown } | null; opened?: boolean } = {},
) {
  const order: string[] = [];
  const store = {
    claim: vi.fn(async (): Promise<idempotency.ClaimOutcome> => {
      order.push('claim');
      return 'acquired';
    }),
    getResult: vi.fn(async (): Promise<unknown> => null),
    recordResult: vi.fn(async (): Promise<void> => undefined),
    release: vi.fn(async (): Promise<void> => {
      order.push('release');
    }),
  };
  const query = vi.fn<(sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number }>>(async (sql) => {
    const step = /FOR UPDATE/.test(sql) ? 'lock' : /^\s*UPDATE/.test(sql) ? 'record' : sql;
    order.push(step);
    return step === 'lock' ? { rows: row === null ? [] : [row], rowCount: row === null ? 0 : 1 } : { rows: [], rowCount: 1 };
  });
  const client = { query, release: vi.fn() };
  const scopeTx = { client, tx: {}, pariwarId: 'p1', scopeSet: true } as unknown as ScopeTx;
  const open = vi.fn(async () => {
    order.push('open');
    return scopeTx;
  });
  const error = vi.fn();
  const run = vi.fn(async (record: (answer: { version: number }) => Promise<void>, tx: ScopeTx) => {
    order.push('run');
    await record({ version: 1 });
    await closeScopeTx(tx, true);
    return { version: 1 };
  });
  const request = {
    headers: header === undefined ? {} : { 'idempotency-key': header },
    log: { error },
  } as unknown as FastifyRequest;
  const call = () => withIdempotencyInTx(request, store as unknown as idempotency.KeyedStore, OPTIONS, opened ? open : scopeTx, run);
  return { store, error, run, open, call, order, query, client };
}

describe('withIdempotencyInTx', () => {
  it('no header — runs; `record` does nothing and no key is touched', async () => {
    const t = setup(undefined);
    expect(await t.call()).toEqual({ version: 1 });
    expect(t.order).toEqual(['run', 'COMMIT']);
  });

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['256 characters', 'k'.repeat(256)],
    ['repeated, as Node joins it', 'a, b'],
    ['a list', ['a', 'b']],
  ])('%s key — 400 with its own code; nothing is claimed and nothing runs', async (_label, header) => {
    const t = setup(header);
    await expect(t.call()).rejects.toMatchObject({ statusCode: 400, code: 'x.key_invalid' });
    expect(t.order).toEqual([]);
  });

  it('255 characters is accepted, trimmed, and namespaced', async () => {
    const t = setup(` ${'k'.repeat(255)} `);
    await t.call();
    // ⚠ The claim holds for five minutes, ⛔ not for the day an answer is replayed: a key whose process died must not say
    // "still being saved" for 24 hours (code review 2026-12-27).
    expect(t.store.claim).toHaveBeenCalledWith(`ns:p1:${'k'.repeat(255)}`, 300);
  });

  it('⭐⭐ claims, LOCKS, runs, and records BEFORE the COMMIT, in the same transaction — ⛔ never through the store', async () => {
    const t = setup('k');
    const before = Date.now();
    expect(await t.call()).toEqual({ version: 1 });
    expect(t.order).toEqual(['claim', 'lock', 'run', 'record', 'COMMIT']);
    expect(t.store.recordResult).not.toHaveBeenCalled();
    // The recorded answer is kept for a day, whatever is left of the claim's five minutes.
    const [, params] = t.query.mock.calls.find(([sql]) => /^\s*UPDATE/.test(sql))!;
    expect((params![3] as Date).getTime()).toBeGreaterThanOrEqual(before + 86_400_000);
  });

  it('⭐ a route that opens its own transaction: the claim comes first, and it is closed on every path', async () => {
    const ok = setup('k', { opened: true });
    await ok.call();
    expect(ok.order).toEqual(['claim', 'open', 'lock', 'run', 'record', 'COMMIT']);
    expect(ok.client.release).toHaveBeenCalledTimes(1);

    const finished = setup('k', { opened: true, row: { status: 'completed', result: { version: 7 } } });
    expect(await finished.call()).toEqual({ version: 7 });
    expect(finished.order).toEqual(['claim', 'open', 'lock', 'ROLLBACK']);
    expect(finished.client.release).toHaveBeenCalledTimes(1);

    const replay = setup('k', { opened: true });
    replay.store.claim.mockResolvedValue('already_claimed');
    replay.store.getResult.mockResolvedValue({ version: 7 });
    expect(await replay.call()).toEqual({ version: 7 });
    expect(replay.open).not.toHaveBeenCalled();

    const cannotOpen = setup('k', { opened: true });
    cannotOpen.open.mockRejectedValue(new Error('no connection'));
    await expect(cannotOpen.call()).rejects.toThrow('no connection');
    expect(cannotOpen.order).toEqual(['claim', 'release']);
  });

  it.each([
    ['blank', '   '],
    ['repeated', 'a, b'],
    ['256 characters', 'k'.repeat(256)],
  ])('assertUsableIdempotencyKey: a %s key is the same 400, before anything else', (_label, header) => {
    const request = { headers: { 'idempotency-key': header }, log: {} } as unknown as FastifyRequest;
    expect(() => assertUsableIdempotencyKey(request, 'x.key_invalid')).toThrowError(
      expect.objectContaining({ statusCode: 400, code: 'x.key_invalid' }),
    );
  });

  it('assertUsableIdempotencyKey: no header and a usable key both pass', () => {
    const none = { headers: {}, log: {} } as unknown as FastifyRequest;
    const good = { headers: { 'idempotency-key': 'k' }, log: {} } as unknown as FastifyRequest;
    expect(() => assertUsableIdempotencyKey(none, 'x.key_invalid')).not.toThrow();
    expect(() => assertUsableIdempotencyKey(good, 'x.key_invalid')).not.toThrow();
  });

  it('a finished key returns the first answer and does not run again', async () => {
    const t = setup('k');
    t.store.claim.mockResolvedValue('already_claimed');
    t.store.getResult.mockResolvedValue({ version: 7 });
    expect(await t.call()).toEqual({ version: 7 });
    expect(t.run).not.toHaveBeenCalled();
  });

  it('a key whose first attempt has not finished — 409 with its own code; not run, not freed', async () => {
    const t = setup('k');
    t.store.claim.mockResolvedValue('already_claimed');
    await expect(t.call()).rejects.toMatchObject({ statusCode: 409, code: 'x.in_progress' });
    expect(t.run).not.toHaveBeenCalled();
    expect(t.store.release).not.toHaveBeenCalled();
  });

  it('⭐⭐ the claim was taken over but the first request had finished — its answer, ⛔ no second run', async () => {
    const t = setup('k', { row: { status: 'completed', result: { version: 7 } } });
    expect(await t.call()).toEqual({ version: 7 });
    expect(t.run).not.toHaveBeenCalled();
    expect(t.store.release).not.toHaveBeenCalled();
  });

  it('the key is gone by the time it is locked — 409, ⛔ never an unprotected run', async () => {
    const t = setup('k', { row: null });
    await expect(t.call()).rejects.toMatchObject({ statusCode: 409, code: 'x.in_progress' });
    expect(t.run).not.toHaveBeenCalled();
  });

  it('⭐⭐ a failed run rolls back BEFORE it frees the key (the other order would wait for its own lock), and passes its own error on', async () => {
    const t = setup('k');
    const boom = new Error('boom');
    t.run.mockRejectedValue(boom);
    await expect(t.call()).rejects.toBe(boom);
    expect(t.order).toEqual(['claim', 'lock', 'ROLLBACK', 'release']);

    const cannotFree = setup('k');
    cannotFree.run.mockRejectedValue(boom);
    cannotFree.store.release.mockRejectedValue(new Error('db gone'));
    await expect(cannotFree.call()).rejects.toBe(boom);
    expect(cannotFree.error).toHaveBeenCalledTimes(1);
  });

  it('⭐⭐ an UNKNOWN outcome does ⛔ not free the key: the change may stand', async () => {
    const t = setup('k');
    t.run.mockRejectedValue(new CommitOutcomeUnknownError('x.unknown'));
    await expect(t.call()).rejects.toMatchObject({ statusCode: 503, code: 'x.unknown' });
    expect(t.store.release).not.toHaveBeenCalled();
  });
});

// What Postgres may answer about a transaction (the real broken connections are in `../integration/settings/lost-commit-answer.spec.ts`).
describe('commitScopeTx', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  async function outcome(statuses: (string | null)[]) {
    const lost = new Error('Connection terminated unexpectedly');
    const client = {
      query: vi.fn(async (sql: string) => {
        if (sql === 'COMMIT') throw lost;
        return { rows: [{ xid: '731' }] };
      }),
      release: vi.fn(),
    };
    const ask = vi.fn(async () => ({ rows: [{ status: statuses.shift() }] }));
    const result = commitScopeTx({ query: ask } as never, { client, tx: {}, pariwarId: 'p1', scopeSet: true } as unknown as ScopeTx).catch((e: unknown) => e);
    await vi.runAllTimersAsync();
    return { result: await result, asked: ask.mock.calls.length, lost };
  }

  it('⭐⭐ "in progress" is ⛔ not an end: it is asked again until the transaction has settled', async () => {
    expect(await outcome(['in progress', 'in progress', 'committed'])).toMatchObject({ result: 'committed', asked: 3 });
    const undone = await outcome(['in progress', 'aborted']);
    expect(undone.result).toBe(undone.lost); // the original error
  });

  it('⭐ a database that never answers costs a few seconds, ⛔ not a connect timeout for every try', async () => {
    const client = {
      query: vi.fn(async (sql: string) => {
        if (sql === 'COMMIT') throw new Error('lost');
        return { rows: [{ xid: '731' }] };
      }),
      release: vi.fn(),
    };
    const started = Date.now(); // the fake clock
    const result = commitScopeTx({ query: () => new Promise(() => undefined) } as never, { client, tx: {}, pariwarId: 'p1', scopeSet: true } as unknown as ScopeTx);
    await vi.runAllTimersAsync();
    expect(await result).toBe('unknown');
    expect(Date.now() - started).toBeLessThanOrEqual(5_000);
  });

  it('⭐⭐ still "in progress" after five tries, or no longer known: unknown, ⛔ never "undone"', async () => {
    expect(await outcome(Array(9).fill('in progress'))).toMatchObject({ result: 'unknown', asked: 5 });
    expect(await outcome(Array(9).fill(null))).toMatchObject({ result: 'unknown', asked: 5 });
  });
});
