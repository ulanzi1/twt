// Story 6.22d (CR2-P4) — the admin console's English catalog is "kept in sync BY VALUE" with `@twt/ui`'s `DETAIL_KEYS`, and nothing
// enforced it: `moderationTerminatedBanned` was missing, so the staff panel printed the raw key for every banned member. Every
// detail key the presenter can pick must resolve to a sentence.

import { DETAIL_KEYS } from '@twt/ui';
import { describe, expect, it } from 'vitest';

import { resolveEn } from '../src/modules/member-status/i18n-en.js';

describe('the admin catalog resolves every presenter detail key', () => {
  it.each(Object.entries(DETAIL_KEYS))('%s', (_name, key) => {
    expect(resolveEn(key as string)).not.toBe(key);
  });

  it('CR2-P4 — the banned-termination key names the ban to staff', () => {
    expect(resolveEn(DETAIL_KEYS.moderationTerminatedBanned)).toMatch(/ban stands/);
    // CR3-P3 — `-623` Q4's accepted cost: the person CAN still join on a new number. ⛔ a sentence that says the bar is built.
    expect(resolveEn(DETAIL_KEYS.moderationTerminatedBanned)).not.toMatch(/rejoin|cannot join|barred/i);
  });
});
