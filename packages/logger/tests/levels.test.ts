// AC8 — `parseLogLevel` (ADR-0050 contract 1.4; DL5 A).
import { describe, expect, it } from 'vitest';

import { LOG_LEVELS, parseLogLevel } from '../src/index.js';

describe('parseLogLevel (AC8)', () => {
  it('unset or empty ⇒ info (the production default)', () => {
    expect(parseLogLevel({})).toBe('info');
    expect(parseLogLevel({ LOG_LEVEL: '' })).toBe('info');
    expect(parseLogLevel({ LOG_LEVEL: '  ' })).toBe('info');
  });

  it.each(LOG_LEVELS)('LOG_LEVEL=%s ⇒ itself', (level) => {
    expect(parseLogLevel({ LOG_LEVEL: level })).toBe(level);
  });

  it('an invalid value THROWS naming LOG_LEVEL', () => {
    expect(() => parseLogLevel({ LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
    expect(() => parseLogLevel({ LOG_LEVEL: 'verbose' })).toThrow(/"verbose"/);
    expect(() => parseLogLevel({ LOG_LEVEL: 'INFO' })).toThrow(/LOG_LEVEL/);
  });
});
