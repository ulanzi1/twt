// Story 3.14 (`2026-12-12-584` Q2 (b) A) — the validity service emits `identity_confirmation_pending` for a `pending-valid` member;
// `@twt/ui`'s presenter turns it into "Waiting for identity confirmation". Two packages, two copies of ONE literal (`@twt/ui`
// depends on `@twt/contracts` only) — this file depends on both and pins them equal, as `CONCEALMENT_REVIEW_FLAG` is pinned.

import { IDENTITY_CONFIRMATION_PENDING_FLAG as UI_FLAG } from '@twt/ui';
import { IDENTITY_CONFIRMATION_PENDING_FLAG as SERVICE_FLAG } from '@twt/validity-service';
import { describe, expect, it } from 'vitest';

describe('Story 3.14 — one literal for the identity-confirmation flag', () => {
  it('the validity service and the presenter agree', () => {
    expect(UI_FLAG).toBe(SERVICE_FLAG);
    expect(SERVICE_FLAG).toBe('identity_confirmation_pending');
  });
});
