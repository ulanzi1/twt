// Unit test for the createDb factory's pool-config shape.
//
// No live DB connection — pg.Pool is mocked. Asserts that defaults match the
// architecture-committed values + that overrides flow through unchanged.
// Integration tests against a live DB land downstream (Story 1.3 + 1.6 + 3.1+).

import { describe, expect, it, vi } from 'vitest';
import { captureLogger } from '@twt/logger';

const poolCtorSpy = vi.fn();
const drizzleSpy = vi.fn();

vi.mock('pg', () => ({
  default: {
    Pool: vi.fn().mockImplementation((cfg: unknown) => {
      poolCtorSpy(cfg);
      return {
        __isMockPool: true,
        end: vi.fn().mockResolvedValue(undefined),
        on: vi.fn(),
      };
    }),
  },
}));

vi.mock('drizzle-orm/node-postgres', () => ({
  drizzle: (pool: unknown, opts: unknown) => {
    drizzleSpy(pool, opts);
    return { __isMockDrizzle: true };
  },
}));

const CONN = 'postgresql://app:secret@127.0.0.1:5432/db?sslmode=require';

describe('createDb', () => {
  it('builds a pool with defaults (max=10, idleTimeout=30s, ssl rejectUnauthorized=false)', async () => {
    const { createDb } = await import('../src/db');

    createDb(CONN);

    expect(poolCtorSpy).toHaveBeenCalledTimes(1);
    expect(poolCtorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        connectionString: CONN,
        max: 10,
        idleTimeoutMillis: 30_000,
        ssl: { rejectUnauthorized: false },
      }),
    );
  });

  it('respects overrides for max / idleTimeoutMillis / ssl', async () => {
    poolCtorSpy.mockClear();
    const { createDb } = await import('../src/db');

    createDb(CONN, { max: 4, idleTimeoutMillis: 5_000, ssl: false });

    expect(poolCtorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ max: 4, idleTimeoutMillis: 5_000, ssl: false }),
    );
  });

  it('passes `query_timeout` to the pool ONLY when asked (Story 3.14 R2-P6 — a client-side bound for a stalled socket); the default adds no key', async () => {
    poolCtorSpy.mockClear();
    const { createDb } = await import('../src/db');

    createDb(CONN);
    expect(poolCtorSpy.mock.calls[0]?.[0]).not.toHaveProperty('query_timeout');

    createDb(CONN, { queryTimeoutMillis: 40_000 });
    expect(poolCtorSpy.mock.calls[1]?.[0]).toMatchObject({ query_timeout: 40_000 });
  });

  it('reads DRIZZLE_LOG_QUERIES env var for the default logger — a TEXT-only query logger (Story 14.7a, G8)', async () => {
    const original = process.env['DRIZZLE_LOG_QUERIES'];
    process.env['DRIZZLE_LOG_QUERIES'] = '1';
    drizzleSpy.mockClear();

    const { createDb } = await import('../src/db');
    createDb(CONN);

    const logger = (drizzleSpy.mock.calls[0]?.[1] as { logger?: unknown } | undefined)?.logger;
    expect(logger).toMatchObject({ logQuery: expect.any(Function) });

    if (original === undefined) delete process.env['DRIZZLE_LOG_QUERIES'];
    else process.env['DRIZZLE_LOG_QUERIES'] = original;
  });

  it('DRIZZLE_LOG_QUERIES=1: the query TEXT is logged, ⛔ its params; refused in production; unset ⇒ off (Story 14.7a, G8)', async () => {
    const { drizzleQueryLogger } = await import('../src/db');
    expect(drizzleQueryLogger({})).toBe(false);
    expect(drizzleQueryLogger({ DRIZZLE_LOG_QUERIES: '0' })).toBe(false);
    expect(() => drizzleQueryLogger({ DRIZZLE_LOG_QUERIES: '1', NODE_ENV: 'production' })).toThrow(/refused in production/);
    const logger = drizzleQueryLogger({ DRIZZLE_LOG_QUERIES: '1', NODE_ENV: 'development' });
    expect(logger).not.toBe(false);
    const cap = captureLogger();
    const restore = cap.install();
    try {
      (logger as { logQuery(q: string, p: unknown[]): void }).logQuery('select 1 where x = $1', ['SENTINEL-param-9876543210']);
    } finally {
      restore();
    }
    expect(cap.lines()).toEqual([expect.objectContaining({ component: 'drizzle', query: 'select 1 where x = $1' })]);
    expect(cap.text()).not.toContain('SENTINEL-param');
  });
});
