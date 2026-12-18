// Story 14.7a (code review CR1-P21, DL12 A) — the `public` process logger and the middleware that installs it before any
// page runs. DB-free; `middleware.ts` imports `astro:middleware`, so it is read as text.
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

const env = { ...process.env };
let restoreProcessLogger: (() => void) | undefined;

afterEach(() => {
  restoreProcessLogger?.();
  restoreProcessLogger = undefined;
  for (const k of ['NODE_ENV', 'LOG_LEVEL']) {
    if (env[k] === undefined) delete process.env[k];
    else process.env[k] = env[k];
  }
  vi.resetModules();
});

/** A fresh module graph (`installed` is module state) — and ITS `@twt/logger`, so `getLogger` reads the logger the module set. */
async function fresh() {
  vi.resetModules();
  const log = await import('@twt/logger');
  const before = log.setProcessLogger(undefined);
  restoreProcessLogger = () => {
    log.setProcessLogger(before);
  };
  const { ensurePublicLogger } = await import('../src/lib/logger.server');
  return { ensurePublicLogger, getLogger: log.getLogger };
}

describe('ensurePublicLogger', () => {
  it('installs the `public` process logger once: service / logClass public; idempotent', async () => {
    process.env['NODE_ENV'] = 'production';
    process.env['LOG_LEVEL'] = 'warn';
    const { ensurePublicLogger, getLogger } = await fresh();
    ensurePublicLogger();
    const first = getLogger();
    expect(first.bindings()).toMatchObject({ service: 'public', logClass: 'public' });
    expect(first.level).toBe('warn');
    ensurePublicLogger();
    expect(getLogger()).toBe(first);
  });

  it('LOG_LEVEL unset ⇒ info; under NODE_ENV=test ⇒ silent (today\'s silence)', async () => {
    process.env['NODE_ENV'] = 'production';
    delete process.env['LOG_LEVEL'];
    let m = await fresh();
    m.ensurePublicLogger();
    expect(m.getLogger().level).toBe('info');
    process.env['NODE_ENV'] = 'test';
    m = await fresh();
    m.ensurePublicLogger();
    expect(m.getLogger().level).toBe('silent');
  });

  it('an invalid LOG_LEVEL throws naming it — on EVERY call until fixed (a recorded cost: 14.7a-D4 (b))', async () => {
    process.env['NODE_ENV'] = 'production';
    process.env['LOG_LEVEL'] = 'verbose';
    const { ensurePublicLogger, getLogger } = await fresh();
    expect(() => ensurePublicLogger()).toThrow(/LOG_LEVEL/);
    expect(() => ensurePublicLogger()).toThrow(/LOG_LEVEL/);
    process.env['LOG_LEVEL'] = 'info';
    expect(() => ensurePublicLogger()).not.toThrow();
    expect(getLogger().bindings()).toMatchObject({ service: 'public' });
  });
});

describe('middleware.ts', () => {
  const mw = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf-8');

  it('installs the logger at module load AND at the top of every request, before `next()`', () => {
    expect(mw).toMatch(/^ensurePublicLogger\(\);$/m);
    expect(mw).toMatch(/onRequest = defineMiddleware\(\(_context, next\) => \{\s*ensurePublicLogger\(\);\s*return next\(\);/);
  });
});
