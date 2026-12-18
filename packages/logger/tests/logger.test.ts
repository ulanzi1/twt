// AC1 / AC2 / AC4-mixin / AC5-context — the logger's shape, the process logger, and the bound context.
import { afterEach, describe, expect, it } from 'vitest';

import {
  captureLogger,
  createLogger,
  currentLogContext,
  getLogger,
  runWithLogContext,
  setProcessLogger,
} from '../src/index.js';

// A "domain function" that logs through the process logger AT CALL TIME. It is defined (imported) before any
// `setProcessLogger` call in this file.
function domainFunctionThatLogs(): void {
  getLogger().info({ memberId: 'm-1' }, 'domain line');
}

let restore: (() => void) | undefined;
afterEach(() => {
  restore?.();
  restore = undefined;
});

describe('createLogger — the line shape (AC2)', () => {
  it('writes JSON with level (number), severity, time, msg, service, logClass — and ⛔ pid / hostname', () => {
    const cap = captureLogger({ service: 'api' });
    cap.logger.info('hello');
    cap.logger.warn('careful');
    cap.logger.error('broken');
    cap.logger.fatal('dead');
    cap.logger.debug('detail');
    const [info, warn, error, fatal, debug] = cap.lines();
    expect(info).toMatchObject({ level: 30, severity: 'INFO', msg: 'hello', service: 'api', logClass: 'api' });
    expect(typeof info?.['time']).toBe('number');
    expect(info).not.toHaveProperty('pid');
    expect(info).not.toHaveProperty('hostname');
    expect(warn).toMatchObject({ level: 40, severity: 'WARNING' });
    expect(error).toMatchObject({ level: 50, severity: 'ERROR' });
    expect(fatal).toMatchObject({ level: 60, severity: 'CRITICAL' });
    expect(debug).toMatchObject({ level: 20, severity: 'DEBUG' });
  });

  it('respects the level', () => {
    const cap = captureLogger({ level: 'warn' });
    cap.logger.info('dropped');
    cap.logger.warn('kept');
    expect(cap.lines().map((l) => l.msg)).toEqual(['kept']);
  });
});

describe('the process logger (AC1 — getLogger at call time)', () => {
  it('a function imported BEFORE setProcessLogger writes with the process service AFTER it', () => {
    const cap = captureLogger({ service: 'jobs' });
    restore = cap.install();
    domainFunctionThatLogs();
    expect(cap.lines()).toHaveLength(1);
    expect(cap.lines()[0]).toMatchObject({ service: 'jobs', msg: 'domain line', memberId: 'm-1' });
  });

  it('before any setProcessLogger: the unbound fallback (silent under NODE_ENV=test)', () => {
    const previous = setProcessLogger(undefined);
    try {
      const fallback = getLogger();
      expect(fallback.level).toBe('silent');
      expect(fallback.bindings()).toMatchObject({ service: 'unbound' });
    } finally {
      setProcessLogger(previous);
    }
  });

  it('setProcessLogger returns the previous logger so a test restores it', () => {
    const a = captureLogger({ service: 'a' });
    const b = captureLogger({ service: 'b' });
    const before = setProcessLogger(a.logger);
    const prevOfB = setProcessLogger(b.logger);
    expect(prevOfB).toBe(a.logger);
    setProcessLogger(before);
  });
});

describe('the context mixin (DL2 / DL3 / TR5)', () => {
  it('adds the request context read at write time; a later mutation of the same object appears on later lines', () => {
    const store: { requestId?: string; pariwarId?: string } = {};
    const cap = captureLogger({ context: () => ({ requestId: store.requestId, pariwarId: store.pariwarId }) });
    cap.logger.info('outside');
    store.requestId = 'req-1';
    cap.logger.info('before guard');
    store.pariwarId = 'p-9';
    cap.logger.info('after guard');
    const [outside, before, after] = cap.lines();
    expect(outside).not.toHaveProperty('requestId');
    expect(before).toMatchObject({ requestId: 'req-1' });
    expect(before).not.toHaveProperty('pariwarId');
    expect(after).toMatchObject({ requestId: 'req-1', pariwarId: 'p-9' });
  });

  it('⛔ duplicate key when the bindings already carry it — exactly once in the RAW line (TR5)', () => {
    const cap = captureLogger({ context: () => ({ requestId: 'from-context' }) });
    const child = cap.logger.child({ requestId: 'from-binding' });
    child.info('one');
    const raw = cap.raw()[0] ?? '';
    expect(raw.match(/"requestId"/g)).toHaveLength(1);
    expect(JSON.parse(raw)).toMatchObject({ requestId: 'from-binding' });
  });

  it("a context for ANOTHER request (its requestId ≠ the bound one) is skipped whole — ⛔ a stale pariwarId on this request's line", () => {
    const cap = captureLogger({ context: () => ({ requestId: 'req-A', pariwarId: 'p-A' }) });
    cap.logger.child({ requestId: 'req-B' }).info('B incoming');
    cap.logger.child({ requestId: 'req-A' }).info('A line');
    const [b, a] = cap.lines();
    expect(b).toMatchObject({ requestId: 'req-B' });
    expect(b).not.toHaveProperty('pariwarId');
    expect(a).toMatchObject({ requestId: 'req-A', pariwarId: 'p-A' });
  });

  it('runWithLogContext binds queue / jobId inside the handler only (run, ⛔ enterWith — TR6)', async () => {
    const cap = captureLogger();
    await runWithLogContext({ queue: 'q-1', jobId: 'j-1' }, async () => {
      await Promise.resolve();
      cap.logger.info('inside');
    });
    cap.logger.info('after');
    const [inside, after] = cap.lines();
    expect(inside).toMatchObject({ queue: 'q-1', jobId: 'j-1' });
    expect(after).not.toHaveProperty('queue');
    expect(after).not.toHaveProperty('jobId');
  });

  it('a context key named like a line field is renamed data_<key> — ⛔ a second `severity` (CR1-P5)', () => {
    const cap = captureLogger();
    runWithLogContext({ severity: 'DEBUG', level: 'x', queue: 'q-r' }, () => {
      cap.logger.error('x');
    });
    const raw = cap.raw()[0] ?? '';
    expect(raw.match(/"severity"/g)).toHaveLength(1);
    expect(raw.match(/"level"/g)).toHaveLength(1);
    expect(JSON.parse(raw)).toMatchObject({ severity: 'ERROR', queue: 'q-r', data_severity: 'DEBUG', data_level: 'x' });
  });

  it('a nested run with an explicit undefined keeps the outer value (CR1-P8)', () => {
    const seen = runWithLogContext({ traceId: 'outer', jobId: 'o' }, () =>
      runWithLogContext({ traceId: undefined, jobId: 'i' }, () => currentLogContext()),
    );
    expect(seen).toMatchObject({ traceId: 'outer', jobId: 'i' });
  });

  it('a merge-object key wins over the context and is written once', () => {
    const cap = captureLogger();
    runWithLogContext({ queue: 'ctx' }, () => {
      cap.logger.info({ queue: 'explicit' }, 'x');
    });
    const raw = cap.raw()[0] ?? '';
    expect(raw.match(/"queue"/g)).toHaveLength(1);
    expect(JSON.parse(raw)).toMatchObject({ queue: 'explicit' });
  });
});

describe('createLogger without a destination', () => {
  it('builds a logger writing to stdout (no throw)', () => {
    const logger = createLogger({ service: 'api', level: 'silent' });
    expect(() => logger.info('x')).not.toThrow();
  });
});
