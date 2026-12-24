// Story 6.22d (AC12) — ONE literal for the fraud-ban status flag: the validity service emits it, the presenter (which depends on
// `@twt/contracts` only and so copies it BY VALUE) reads it. The Story 3.14 lockstep shape.

import { FRAUD_BAN_STANDING_FLAG as UI_FLAG } from '@twt/ui';
import { FRAUD_BAN_STANDING_FLAG as SERVICE_FLAG } from '@twt/validity-service';
import { describe, expect, it } from 'vitest';

describe('Story 6.22d — one literal for the fraud-ban standing flag', () => {
  it('the validity service and the presenter agree', () => {
    expect(UI_FLAG).toBe(SERVICE_FLAG);
    expect(SERVICE_FLAG).toBe('fraud_ban_standing');
  });
});
