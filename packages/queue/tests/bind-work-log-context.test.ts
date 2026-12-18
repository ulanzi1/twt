// Story 14.7a AC5 — a job run carries its queue / job id on every line, by the logger (ADR-0050 contract 1.2; DL3 A).
// ⛔ NOT gated on DATABASE_URL (review 14.7a CR1-P6 — the old header said it was; no leg is): a STUBBED instance drives the
// patched `work`, and a REAL, UNSTARTED `new PgBoss(…)` (it never connects) proves the patch keeps pg-boss's `#private`
// fields reachable (a `Proxy` would not — G22). ⚠ Every leg uses the RETURNED instance — a mutant that returns a `Proxy`
// is then exercised the way `createQueueClient` uses it, and fails ON `#private` (not merely on "unpatched").
import { captureLogger, getLogger } from '@twt/logger';
import { PgBoss } from 'pg-boss';
import { afterEach, describe, expect, it } from 'vitest';

import { bindWorkLogContext, createQueueClient, jobLogContext } from '../src/index.js';

type Handler = (jobs: unknown) => unknown;

/** A stand-in with pg-boss's `work` shape: records the handler it was given, so the test can run it like the worker would. */
function stubBoss(): { boss: PgBoss; handlers: Handler[]; calls: unknown[][] } {
  const handlers: Handler[] = [];
  const calls: unknown[][] = [];
  const boss = {
    work(...args: unknown[]): Promise<string> {
      calls.push(args);
      handlers.push(args[args.length - 1] as Handler);
      return Promise.resolve('worker-id');
    },
  } as unknown as PgBoss;
  return { boss, handlers, calls };
}

let restore: (() => void) | undefined;
afterEach(() => {
  restore?.();
  restore = undefined;
});

describe('bindWorkLogContext — the three work overloads (stub)', () => {
  it.each([
    ['(name, handler)', (b: PgBoss, h: Handler) => b.work('q-a', h as never), undefined],
    ['(name, options, handler)', (b: PgBoss, h: Handler) => b.work('q-a', { batchSize: 2 }, h as never), { batchSize: 2 }],
    [
      '(name, options & { includeMetadata: true }, handler)',
      (b: PgBoss, h: Handler) => b.work('q-a', { includeMetadata: true }, h as never),
      { includeMetadata: true },
    ],
  ])('%s: a line inside the handler carries queue + jobId (+ traceId); a batch carries jobIds; after the handler, none', async (_n, register, options) => {
    const cap = captureLogger({ service: 'jobs' });
    restore = cap.install();
    const { boss: stub, handlers, calls } = stubBoss();
    const boss = bindWorkLogContext(stub);
    await register(boss, async () => {
      await Promise.resolve();
      getLogger().info('inside');
    });
    // The name and options pass through untouched; only the handler (the LAST argument) is replaced.
    expect(calls[0]).toEqual(options === undefined ? ['q-a', expect.any(Function)] : ['q-a', options, expect.any(Function)]);
    const run = handlers[0]!;
    await run([{ id: 'job-1', data: { traceId: 'trace-9', payload: {} } }]);
    await run([{ id: 'job-2', data: {} }, { id: 'job-3', data: {} }]);
    getLogger().info('after');
    const [one, batch, after] = cap.lines();
    expect(one).toMatchObject({ msg: 'inside', queue: 'q-a', jobId: 'job-1', traceId: 'trace-9', service: 'jobs' });
    expect(batch).toMatchObject({ msg: 'inside', queue: 'q-a', jobIds: ['job-2', 'job-3'] });
    expect(batch).not.toHaveProperty('jobId');
    expect(batch).not.toHaveProperty('traceId');
    expect(after).toMatchObject({ msg: 'after' });
    for (const k of ['queue', 'jobId', 'jobIds', 'traceId']) expect(after).not.toHaveProperty(k); // control — the run's context ENDED
  });

  it('the handler result and a thrown error pass through unchanged', async () => {
    const { boss: stub, handlers } = stubBoss();
    const boss = bindWorkLogContext(stub);
    await boss.work('q-b', (async () => 'done') as never);
    await boss.work('q-b', (async () => {
      throw new Error('boom');
    }) as never);
    await expect(Promise.resolve(handlers[0]!([{ id: 'j' }]))).resolves.toBe('done');
    await expect(Promise.resolve(handlers[1]!([{ id: 'j' }]))).rejects.toThrow('boom');
  });

  it('jobLogContext: a non-string traceId is ignored; a single job outside an array is read too', () => {
    expect(jobLogContext('q', [{ id: 'a', data: { traceId: 42 } }])).toEqual({ queue: 'q', jobId: 'a', traceId: undefined });
    expect(jobLogContext('q', { id: 'a' })).toMatchObject({ queue: 'q', jobId: 'a' });
  });
});

describe('bindWorkLogContext on a REAL, unstarted PgBoss (G22 — `#private` fields)', () => {
  it('work stays callable through #manager (a pg-boss refusal, ⛔ a TypeError on a private member); the other methods are the originals', async () => {
    const boss = new PgBoss({ connectionString: 'postgres://unused:unused@127.0.0.1:1/none' });
    boss.on('error', () => undefined);
    const bound = bindWorkLogContext(boss);
    expect(bound).toBe(boss); // in place — ⛔ a wrapper object
    expect(Object.prototype.hasOwnProperty.call(bound, 'work')).toBe(true);
    for (const m of ['start', 'stop', 'send', 'createQueue', 'fetch'] as const) {
      expect(bound[m]).toBe(PgBoss.prototype[m]);
    }
    const outcome = await bound.work('q-real', async () => undefined).then(
      () => 'resolved',
      (e: unknown) => e,
    );
    // The patched `work` reached pg-boss's own #manager and registered the worker (an unstarted instance accepts it) —
    // ⛔ "Cannot read private member" (the Proxy mutant below).
    expect(outcome).toBe('resolved');
  });

  it('the mutant this design rules out: a Proxy over the instance throws on #private (documents G22)', async () => {
    const boss = new PgBoss({ connectionString: 'postgres://unused:unused@127.0.0.1:1/none' });
    boss.on('error', () => undefined);
    const proxied = new Proxy(boss, {});
    const outcome = await Promise.resolve()
      .then(() => proxied.work('q-proxy', async () => undefined))
      .then(
        () => 'resolved',
        (e: unknown) => e,
      );
    expect(outcome).toBeInstanceOf(TypeError);
    expect(String((outcome as Error).message)).toMatch(/private/i);
  });
});

describe('the default pg-boss onError (CR1-P3)', () => {
  it('logs the error itself — a code-less pool error is ⛔ one NO_CODE line', () => {
    const cap = captureLogger({ service: 'jobs' });
    restore = cap.install();
    const boss = createQueueClient('postgres://unused:unused@127.0.0.1:1/none');
    boss.emit('error', new Error('pool exhausted'));
    const [line] = cap.lines();
    expect(line).toMatchObject({ msg: 'pg-boss error', component: 'queue', code: 'NO_CODE' });
    expect(line?.['err']).toMatchObject({ type: 'Error', message: 'pool exhausted' });
  });

  it('a pg DRIVER error writes its SQLSTATE fields only — ⛔ the message (it can carry query text)', () => {
    const cap = captureLogger({ service: 'jobs' });
    restore = cap.install();
    const boss = createQueueClient('postgres://unused:unused@127.0.0.1:1/none');
    boss.emit('error', Object.assign(new Error('insert … SENTINEL-query-text'), { code: '23505', severity: 'ERROR', routine: 'x' }));
    expect(cap.text()).not.toContain('SENTINEL-');
    expect(cap.lines()[0]).toMatchObject({ code: '23505', err: { code: '23505', routine: 'x' } });
  });
});
