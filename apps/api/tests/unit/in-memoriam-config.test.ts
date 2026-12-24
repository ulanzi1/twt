// `IN_MEMORIAM_ENABLED` — the In Memoriam roll's go-live hold (Story 11b.6, IM9; code review round 2, CR2-P1). DB-free.
//
// ⭐ The flag is the story's ONLY go-live guard: BUILT IS ⛔ NOT PUBLISHED. The integration suite sets it to '1' and one leg sets
// '0'; ⛔ neither proves the DEFAULT. A deploy that forgets the variable must publish nothing, so the unset / empty / non-'1'
// legs are asserted here, each beside the presence control (`'1'` ⇒ on) — a mutant `!== '0'` (default on) fails the unset, empty, "true", "TRUE" and "yes" legs.

import { describe, expect, it } from 'vitest';

import { loadConfig } from '../../src/config.js';

const base = {
  NODE_ENV: 'test',
  SESSION_SECRET: 's'.repeat(64),
  WEBAUTHN_EXPECTED_ORIGIN: 'http://localhost:3000',
  WEBAUTHN_RP_ID: 'localhost',
  ARGON2_PEPPER_SECRET_NAME: 'pepper',
} as NodeJS.ProcessEnv;

describe('IN_MEMORIAM_ENABLED — off unless exactly "1"', () => {
  it('PRESENCE: "1" ⇒ on', () => {
    expect(loadConfig({ ...base, IN_MEMORIAM_ENABLED: '1' }).inMemoriamEnabled).toBe(true);
  });

  it('⛔ UNSET ⇒ off (the deploy that forgot the variable publishes nothing)', () => {
    expect(loadConfig(base).inMemoriamEnabled).toBe(false);
  });

  it.each(['', '0', 'true', 'TRUE', 'yes', ' 1', '1 '])('%j ⇒ off', (v) => {
    expect(loadConfig({ ...base, IN_MEMORIAM_ENABLED: v }).inMemoriamEnabled).toBe(false);
  });
});
