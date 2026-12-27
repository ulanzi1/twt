// Story 11b.24 (AC 5, 6) — the optional `Idempotency-Key` helper on its own: which keys are refused, what is replayed, when a key is
// freed. The live-database legs in `nominee-bank-masking/admin.spec.ts` and `pool-fixed-amount/fixed-amount.spec.ts` prove the routes.

import type { idempotency } from '@twt/domain';
import type { FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import { assertUsableIdempotencyKey, withOptionalIdempotency } from '../../src/lib/optional-idempotency.js';

const OPTIONS = { namespace: 'ns:p1', invalidCode: 'x.key_invalid', inProgressCode: 'x.in_progress' };

function setup(header: string | string[] | undefined) {
  const order: string[] = [];
  const store = {
    claim: vi.fn(async (): Promise<idempotency.ClaimOutcome> => {
      order.push('claim');
      return 'acquired';
    }),
    getResult: vi.fn(async (): Promise<unknown> => null),
    recordResult: vi.fn(async (): Promise<void> => {
      order.push('record');
    }),
    release: vi.fn(async (): Promise<void> => {
      order.push('release');
    }),
  };
  const error = vi.fn();
  const run = vi.fn(async () => {
    order.push('run');
    return { version: 1 };
  });
  const request = {
    headers: header === undefined ? {} : { 'idempotency-key': header },
    log: { error },
  } as unknown as FastifyRequest;
  const call = () => withOptionalIdempotency(request, store as unknown as idempotency.KeyedStore, OPTIONS, run);
  return { store, error, run, call, order };
}

describe('withOptionalIdempotency', () => {
  it('no header — runs, and never touches the store', async () => {
    const t = setup(undefined);
    expect(await t.call()).toEqual({ version: 1 });
    expect(t.order).toEqual(['run']);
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

  it('claims, runs, and only THEN records', async () => {
    const t = setup('k');
    expect(await t.call()).toEqual({ version: 1 });
    expect(t.order).toEqual(['claim', 'run', 'record']);
    // The recorded answer is kept for a day, whatever is left of the claim's five minutes.
    expect(t.store.recordResult).toHaveBeenCalledWith('ns:p1:k', { version: 1 }, { extendTtlSeconds: 86_400 });
  });

  it.each([
    ['blank', '   '],
    ['repeated', 'a, b'],
    ['256 characters', 'k'.repeat(256)],
  ])('assertUsableIdempotencyKey: a %s key is the same 400, before anything else', (_label, header) => {
    const t = setup(header);
    const request = { headers: { 'idempotency-key': header }, log: { error: t.error } } as unknown as FastifyRequest;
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

  it('a failed run frees the key and passes its own error on, even when freeing fails', async () => {
    const t = setup('k');
    const boom = new Error('boom');
    t.run.mockRejectedValue(boom);
    await expect(t.call()).rejects.toBe(boom);
    expect(t.order).toEqual(['claim', 'release']);

    t.store.release.mockRejectedValue(new Error('db gone'));
    await expect(t.call()).rejects.toBe(boom);
    expect(t.error).toHaveBeenCalledTimes(1);
  });

  it('only the record fails — the change IS saved: logged, freed, and the real answer is returned', async () => {
    const t = setup('k');
    t.store.recordResult.mockRejectedValue(new Error('db gone'));
    expect(await t.call()).toEqual({ version: 1 });
    expect(t.order).toEqual(['claim', 'run', 'release']);
    expect(t.error).toHaveBeenCalledTimes(1);
  });
});
