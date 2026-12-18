// Story 14.7a (code review CR1-P21) — the jobs boot logger: `service: 'jobs'`, `setProcessLogger` FIRST, and an invalid
// LOG_LEVEL refused BY a `jobs` line (not a bare Node stack). DB-free; boot.ts is read as text (the module-lead-handoff pattern).
import { readFileSync } from 'node:fs';

import { getLogger, setProcessLogger } from '@twt/logger';
import { afterEach, describe, expect, it } from 'vitest';

import { bootJobsLogger } from '../src/logger.js';

function sink(): { destination: { write(chunk: string): boolean }; lines: () => Record<string, unknown>[] } {
  const chunks: string[] = [];
  return {
    destination: {
      write(chunk: string): boolean {
        for (const l of chunk.split('\n')) if (l !== '') chunks.push(l);
        return true;
      },
    },
    lines: () => chunks.map((c) => JSON.parse(c) as Record<string, unknown>),
  };
}

let before: ReturnType<typeof setProcessLogger>;
afterEach(() => {
  setProcessLogger(before);
});

describe('bootJobsLogger', () => {
  it('sets the process logger: service / logClass jobs, the LOG_LEVEL, unset ⇒ info', () => {
    before = setProcessLogger(undefined);
    const s = sink();
    const logger = bootJobsLogger({ LOG_LEVEL: 'warn' }, s.destination);
    expect(getLogger()).toBe(logger);
    logger.info('dropped');
    logger.warn('kept');
    expect(s.lines()).toEqual([expect.objectContaining({ msg: 'kept', service: 'jobs', logClass: 'jobs' })]);
    expect(bootJobsLogger({}, s.destination).level).toBe('info');
  });

  it.each(['DEBUG', 'verbose', 'Info'])('an invalid LOG_LEVEL=%s refuses to start AND the refusal is a `jobs` fatal line naming LOG_LEVEL', (bad) => {
    before = setProcessLogger(undefined);
    const s = sink();
    expect(() => bootJobsLogger({ LOG_LEVEL: bad }, s.destination)).toThrow(/LOG_LEVEL/);
    const [line] = s.lines();
    expect(line).toMatchObject({ level: 60, severity: 'CRITICAL', service: 'jobs', logClass: 'jobs', msg: 'fatal boot error' });
    expect(JSON.stringify(line)).toContain('LOG_LEVEL');
    expect(getLogger().bindings()).toMatchObject({ service: 'jobs' }); // later lines are jobs lines too
  });
});

describe('boot.ts', () => {
  const boot = readFileSync(new URL('../src/boot.ts', import.meta.url), 'utf-8');

  it('calls bootJobsLogger as the first statement of the module body after its imports (⛔ a raw createLogger / parseLogLevel)', () => {
    const body = boot
      .replace(/^import[\s\S]*?from\s+'[^']+';\n/gm, '') // every import (single- or multi-line)
      .replace(/^\s*\/\/.*$/gm, '') // line comments
      .split('\n')
      .find((l) => l.trim() !== '');
    expect(body).toBe('const logger = bootJobsLogger(process.env);');
    expect(boot).not.toMatch(/createLogger\(|parseLogLevel\(/);
  });
});
