import { describe, expect, it } from 'vitest';

import { withoutChanceDigits } from '../integration/_without-chance-digits.js';

describe('withoutChanceDigits', () => {
  it.each([
    ['a log line`s time', '{"level":30,"time":1798471703380,"msg":"x"}', '170338'],
    ['a log line`s duration', '{"responseTime":10.979901999991853}', '979901'],
    ['an id', '{"member_id":"64cd0e25-4f94-4e2e-8500-39123466aa2c"}', '1234'],
    ['the short form of an id', '{"short_member_id":"64c12345"}', '1234'],
    ['a hash', `{"audit_hash":"${'a'.repeat(29)}123456${'b'.repeat(29)}"}`, '123456'],
    ['an ISO time', '{"recorded_at":"2026-12-28T15:28:23.123456+00:00"}', '123456'],
  ])('%s holds a short number by chance: it is taken out', (_label, text, number) => {
    expect(text).toContain(number); // the control
    expect(withoutChanceDigits(text)).not.toContain(number);
  });

  it.each([
    ['a field of its own', '{"code":"170338"}'],
    ['a number', '{"code":170338}'],
    ['a sentence', '{"msg":"code 170338 was sent"}'],
    ['a key', '{"key":"field_worker:170338:x"}'],
    ['an address', '{"url":"/codes/170338?x=1"}'],
    ['beside an id', '{"resource_locator":"field_worker/5321ca41-7401-42ba-b77d-62c937f0a425/170338"}'],
    ['inside a longer number that is not a clock time', '{"n":91170338}'],
  ])('⭐⭐ a real leak is still found: %s', (_label, text) => {
    expect(withoutChanceDigits(text)).toContain('170338');
  });
});
