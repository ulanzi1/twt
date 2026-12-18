// Story 14.7a (code review CR1-P9 / P10 / P11 / P14 / P18) — the API's logger, DB-free: `resolveApiLoggerOptions` (DL5 / TR1),
// `deriveRequestId` (AC4), the server's REAL Fastify logger options with the censor on a request (AC6's API leg), the
// boot logger (AC1), the LIFO-safe test process logger, and the dev-stub's production silence.
//
// The Fastify instance below is built with `fastifyLoggerOptions` — the SAME function `buildServer` spreads — so this suite
// and the server cannot drift apart.

import { readFileSync } from 'node:fs';
import { Writable } from 'node:stream';

import { captureLogger, getLogger, REDACTED, setProcessLogger } from '@twt/logger';
import Fastify, { type FastifyBaseLogger } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';
import {
  bootApiLogger,
  createApiLogger,
  fastifyLoggerOptions,
  installTestProcessLogger,
  resolveApiLoggerOptions,
} from '../../src/logger.js';
import { errorMappingHandler } from '../../src/middleware/error-mapping/index.js';
import { deriveRequestId } from '../../src/middleware/request-context/index.js';
import { createLogStepUpDelivery } from '../../src/modules/auth/shared/step-up-delivery.js';
import { buildServer } from '../../src/server.js';

function lineSink(): { stream: Writable; raw: () => string[]; lines: () => Record<string, unknown>[] } {
  const chunks: string[] = [];
  const stream = new Writable({
    write(chunk, _enc, done) {
      for (const l of String(chunk).split('\n')) if (l !== '') chunks.push(l);
      done();
    },
  });
  return { stream, raw: () => [...chunks], lines: () => chunks.map((c) => JSON.parse(c) as Record<string, unknown>) };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('resolveApiLoggerOptions (DL5 A / TR1)', () => {
  const stream = lineSink().stream;

  it('production (or any non-test env): LOG_LEVEL, unset ⇒ info, invalid ⇒ THROWS naming LOG_LEVEL', () => {
    expect(resolveApiLoggerOptions({ nodeEnv: 'production', env: { LOG_LEVEL: 'warn' } }).level).toBe('warn');
    expect(resolveApiLoggerOptions({ nodeEnv: 'production', env: {} }).level).toBe('info');
    expect(resolveApiLoggerOptions({ nodeEnv: 'development', env: { LOG_LEVEL: 'debug' } }).level).toBe('debug');
    expect(() => resolveApiLoggerOptions({ nodeEnv: 'production', env: { LOG_LEVEL: 'verbose' } })).toThrow(/LOG_LEVEL/);
  });

  it('test: no stream ⇒ silent; a stream ⇒ trace, or the test-only logLevel; LOG_LEVEL is ignored', () => {
    expect(resolveApiLoggerOptions({ nodeEnv: 'test', env: { LOG_LEVEL: 'verbose' } }).level).toBe('silent');
    expect(resolveApiLoggerOptions({ nodeEnv: 'test', env: {}, logStream: stream }).level).toBe('trace');
    expect(resolveApiLoggerOptions({ nodeEnv: 'test', env: {}, logStream: stream, logLevel: 'warn' }).level).toBe('warn');
  });

  it('logStream / logLevel outside test are REFUSED; a logLevel that is not a level is refused', () => {
    expect(() => resolveApiLoggerOptions({ nodeEnv: 'production', env: {}, logStream: stream })).toThrow(/logStream is test-only/);
    expect(() => resolveApiLoggerOptions({ nodeEnv: 'production', env: {}, logLevel: 'warn' })).toThrow(/logLevel is test-only/);
    expect(() => resolveApiLoggerOptions({ nodeEnv: 'test', env: {}, logLevel: 'loud' as never })).toThrow(/not a log level/);
  });

  it.each(['production', 'development'])('buildServer refuses the test-only logLevel when nodeEnv is %s', async (nodeEnv) => {
    const deps = { config: { nodeEnv } } as unknown as AppDeps;
    await expect(buildServer(deps, { logLevel: 'warn' })).rejects.toThrow(/logLevel is test-only/);
  });

  it('a test server with no stream is SILENT even for a route pinned logLevel "warn" — the line goes to a discarding sink, ⛔ stdout (CR1-P14)', () => {
    const resolved = resolveApiLoggerOptions({ nodeEnv: 'test', env: {} });
    expect(resolved.level).toBe('silent');
    const destination = resolved.destination as { write(chunk: string): unknown } | undefined;
    expect(destination).toBeDefined();
    const write = vi.spyOn(destination!, 'write');
    // Fastify gives a route pinned `logLevel: 'warn'` a child at that level — it overrides the parent's `silent`.
    createApiLogger(resolved).child({}, { level: 'warn' }).warn('pinned route');
    expect(write).toHaveBeenCalledTimes(1);
  });
});

describe('deriveRequestId (AC4 — sanitised as before)', () => {
  it('absent / empty / not a string ⇒ a fresh UUID', () => {
    for (const v of [undefined, '', 42, ['a'], null]) expect(deriveRequestId(v)).toMatch(UUID);
    expect(deriveRequestId(undefined)).not.toBe(deriveRequestId(undefined));
  });

  it('a printable ASCII id is kept; control characters and non-ASCII are stripped; ≤128; nothing left ⇒ a UUID', () => {
    expect(deriveRequestId('abc-123')).toBe('abc-123');
    expect(deriveRequestId('a\nb\u0007c')).toBe('abc');
    expect(deriveRequestId('café-1')).toBe('caf-1');
    expect(deriveRequestId('é')).toMatch(UUID);
    expect(deriveRequestId('x'.repeat(200))).toBe('x'.repeat(128));
    // Node joins a repeated header into ONE string; that string is used (CR1-P17 — the comment said "ignored").
    expect(deriveRequestId('a, b')).toBe('a, b');
  });
});

describe('the server\'s Fastify logger options on a real request (AC4 / AC6 API leg — CR1-P9)', () => {
  async function serve(configure?: (app: ReturnType<typeof Fastify>) => void) {
    const sink = lineSink();
    const logger = createApiLogger(resolveApiLoggerOptions({ nodeEnv: 'test', env: {}, logStream: sink.stream }));
    const app = Fastify({
      ...fastifyLoggerOptions(logger),
      loggerInstance: logger as unknown as FastifyBaseLogger,
      trustProxy: true,
    });
    app.post('/x', async (req) => {
      req.log.info(
        { claimId: 'KEPT-claim', mobile: 'SENTINEL-d1', nested: { a: { mobile: 'SENTINEL-d3' } } },
        'handler',
      );
      return { ok: true };
    });
    configure?.(app);
    await app.ready();
    return { app, sink, logger };
  }

  it('requestId = x-request-id exactly once on every line; the incoming line keeps req.url + remoteAddress; a mobile at depth 1 and 3 is REDACTED', async () => {
    const { app, sink } = await serve();
    try {
      await app.inject({
        method: 'POST',
        url: '/x?memberId=abc',
        payload: { mobile: 'SENTINEL-body' },
        headers: { 'x-request-id': 'abc-123' },
      });
      await new Promise(setImmediate);
      const raw = sink.raw();
      const lines = sink.lines();
      expect(raw.length).toBeGreaterThanOrEqual(3); // incoming request, handler, request completed
      for (const r of raw) expect(r.match(/"requestId"/g)).toHaveLength(1);
      for (const l of lines) expect(l['requestId']).toBe('abc-123');
      const incoming = lines.find((l) => l['msg'] === 'incoming request');
      expect(incoming?.['req']).toMatchObject({ url: '/x?memberId=abc', remoteAddress: expect.any(String) });
      const handler = lines.find((l) => l['msg'] === 'handler');
      expect(handler).toMatchObject({ claimId: 'KEPT-claim', mobile: REDACTED, nested: { a: { mobile: REDACTED } } }); // control: claimId written
      expect(raw.join('\n')).not.toContain('SENTINEL-');
    } finally {
      await app.close();
    }
  });

  it('without a header the id is a fresh UUID, the SAME on every line of the request', async () => {
    const { app, sink } = await serve();
    try {
      await app.inject({ method: 'POST', url: '/x', payload: {} });
      await new Promise(setImmediate);
      const ids = new Set(sink.lines().map((l) => l['requestId']));
      expect(ids.size).toBe(1);
      expect([...ids][0]).toMatch(UUID);
    } finally {
      await app.close();
    }
  });

  it('a PLAIN { req } object on the root logger (no req serializer) is censored — chunk-1 P1 on the server\'s own logger', async () => {
    const { app, sink, logger } = await serve();
    try {
      logger.warn({ req: { body: { mobile: 'SENTINEL-plain-req' }, claimId: 'KEPT-plain' } }, 'root plain req');
      const line = sink.lines().find((l) => l['msg'] === 'root plain req');
      expect(line?.['req']).toMatchObject({ body: { mobile: REDACTED }, claimId: 'KEPT-plain' });
      expect(sink.raw().join('\n')).not.toContain('SENTINEL-');
    } finally {
      await app.close();
    }
  });

  it('an error response quotes the id the logger bound, even when the request-context hook did not run (CR1-P13)', async () => {
    const { app, sink } = await serve((a) => {
      a.setErrorHandler(errorMappingHandler);
      a.get('/boom', async () => {
        throw new Error('boom');
      });
    });
    try {
      const res = await app.inject({ method: 'GET', url: '/boom', headers: { 'x-request-id': 'rid-9' } });
      expect((res.json() as { error: { request_id: string } }).error.request_id).toBe('rid-9');
      expect(sink.lines().some((l) => l['requestId'] === 'rid-9')).toBe(true);
    } finally {
      await app.close();
    }
  });

  it('the test-only logLevel: warn ⇒ info absent, warn present', () => {
    const sink = lineSink();
    const logger = createApiLogger(resolveApiLoggerOptions({ nodeEnv: 'test', env: {}, logStream: sink.stream, logLevel: 'warn' }));
    logger.info('dropped');
    logger.warn('kept');
    expect(sink.lines().map((l) => l['msg'])).toEqual(['kept']);
  });
});

describe('the process logger', () => {
  let before: ReturnType<typeof setProcessLogger>;
  afterEach(() => {
    setProcessLogger(before);
  });

  it('bootApiLogger: sets the process logger at the resolved level; test mode ignores LOG_LEVEL', () => {
    before = setProcessLogger(undefined);
    const logger = bootApiLogger({ NODE_ENV: 'production', LOG_LEVEL: 'warn' });
    expect(getLogger()).toBe(logger);
    expect(logger.level).toBe('warn');
    expect(bootApiLogger({ NODE_ENV: 'test', LOG_LEVEL: 'verbose' }).level).toBe('silent');
  });

  it('bootApiLogger: an invalid LOG_LEVEL refuses AND the refusal line is an `api` line, ⛔ `unbound` (CR1-P11)', () => {
    before = setProcessLogger(undefined);
    expect(() => bootApiLogger({ NODE_ENV: 'production', LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
    expect(getLogger().bindings()).toMatchObject({ service: 'api', logClass: 'api' });
    expect(getLogger().level).toBe('info');
  });

  it('two test servers closed in BUILD order: the process logger is the newest remaining, then what it was — ⛔ a closed app\'s (CR1-P10)', () => {
    before = setProcessLogger(undefined);
    const a = captureLogger({ service: 'a' });
    const b = captureLogger({ service: 'b' });
    const restoreA = installTestProcessLogger(a.logger);
    const restoreB = installTestProcessLogger(b.logger);
    expect(getLogger()).toBe(b.logger);
    restoreA(); // build order, not reverse
    expect(getLogger()).toBe(b.logger);
    restoreB();
    expect(getLogger()).not.toBe(a.logger);
    expect(getLogger()).not.toBe(b.logger);
    expect(getLogger().bindings()).toMatchObject({ service: 'unbound' }); // the fallback, as before any server was built
    restoreB(); // idempotent
    expect(getLogger()).not.toBe(b.logger);
  });
});

describe('the dev step-up stub never writes the code unless asked (CR1-P18 — production silence)', () => {
  const delivery = { intent: 'step_up', code: 'SENTINEL-otp-123456', actorId: 'actor-1', actionContext: 'ctx' } as never;

  it('revealForDev: false (production) writes ⛔ the code; the line itself is written (control)', async () => {
    const cap = captureLogger({ service: 'api' });
    const restore = cap.install();
    try {
      await createLogStepUpDelivery({ revealForDev: false }).deliver(delivery);
    } finally {
      restore();
    }
    expect(cap.lines()).toEqual([expect.objectContaining({ component: 'step-up-delivery:stub', actorId: 'actor-1' })]);
    expect(cap.text()).not.toContain('SENTINEL-otp');
  });

  it('revealForDev: true writes devCode (the control that makes the leg above able to fail)', async () => {
    const cap = captureLogger({ service: 'api' });
    const restore = cap.install();
    try {
      await createLogStepUpDelivery({ revealForDev: true }).deliver(delivery);
    } finally {
      restore();
    }
    expect(cap.lines()[0]).toMatchObject({ devCode: 'SENTINEL-otp-123456' });
  });
});

describe('buildServer swaps the process logger only through installTestProcessLogger (CR2-P48)', () => {
  const server = readFileSync(new URL('../../src/server.ts', import.meta.url), 'utf-8');

  it('the call site uses the LIFO-safe helper — ⛔ a bare setProcessLogger (the helper is proven above, the call site here)', () => {
    expect(server).toMatch(/restoreProcessLogger = installTestProcessLogger\(logger\);/);
    expect(server).not.toMatch(/\bsetProcessLogger\(/);
  });
});
