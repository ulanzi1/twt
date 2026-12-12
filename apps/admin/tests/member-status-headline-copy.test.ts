// Story 3.14 code review R2c-P2 — the staff console resolves EVERY headline key of the shared presenter to words, ⛔ the key echoed
// back (`resolveEn` returns the raw key on a miss): the new `awaitingIdentityConfirmation` arm ("Waiting for identity confirmation",
// `-584` Q2 (b) A — one presenter, so it fixes the staff view too) had only a key-string assertion in `packages/ui`.

import { HEADLINE_KEYS } from '@twt/ui';
import { describe, expect, it } from 'vitest';

import { resolveEn } from '../src/modules/member-status/i18n-en.js';

describe('the staff console resolves every shared headline key', () => {
  it('each HEADLINE_KEYS value resolves to words, never the raw key', () => {
    for (const key of Object.values(HEADLINE_KEYS)) {
      const got = resolveEn(key);
      expect(got, key).not.toBe(key);
      expect(got.length).toBeGreaterThan(0);
    }
  });

  it('the new waiting headline reads as ruled', () => {
    expect(resolveEn(HEADLINE_KEYS['awaiting-identity-confirmation'])).toBe('Waiting for identity confirmation');
  });
});
