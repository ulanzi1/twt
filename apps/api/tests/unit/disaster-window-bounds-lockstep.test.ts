// Story 14.1 (TR10) — the disaster window's range bounds are written TWICE: the domain's (the authority — the handler's pre-check
// and the DB CHECKs) and the contracts' form hints (contracts never import the domain — the mobile bundle rule). The API sees
// both, so this is where they are held equal. A drift would let the admin form offer a value the server refuses (or hide one
// it accepts).

import {
  DISASTER_WINDOW_FORM_CAP_MAX,
  DISASTER_WINDOW_FORM_CAP_MIN,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_FORM_LABEL_MAX,
  DISASTER_WINDOW_FORM_LABEL_MIN,
  DISASTER_WINDOW_FORM_REASON_MAX,
  DISASTER_WINDOW_FORM_REASON_MIN,
} from '@twt/contracts';
import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

describe('Story 14.1 — the disaster-window bounds lockstep (contracts form hints === domain)', () => {
  it('⭐ every bound is equal, and the cap is 1..500 (N2 — never 0; 500 = MAX_CYCLE_SPAWN_POOLS)', () => {
    expect([DISASTER_WINDOW_FORM_CAP_MIN, DISASTER_WINDOW_FORM_CAP_MAX]).toEqual([schema.DISASTER_WINDOW_CAP_MIN, schema.DISASTER_WINDOW_CAP_MAX]);
    expect([DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN, DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX]).toEqual([
      schema.DISASTER_WINDOW_DURATION_MONTHS_MIN,
      schema.DISASTER_WINDOW_DURATION_MONTHS_MAX,
    ]);
    expect([DISASTER_WINDOW_FORM_LABEL_MIN, DISASTER_WINDOW_FORM_LABEL_MAX]).toEqual([schema.DISASTER_WINDOW_LABEL_MIN, schema.DISASTER_WINDOW_LABEL_MAX]);
    expect([DISASTER_WINDOW_FORM_REASON_MIN, DISASTER_WINDOW_FORM_REASON_MAX]).toEqual([schema.DISASTER_WINDOW_REASON_MIN, schema.DISASTER_WINDOW_REASON_MAX]);
    expect([schema.DISASTER_WINDOW_CAP_MIN, schema.DISASTER_WINDOW_CAP_MAX]).toEqual([1, 500]);
  });
});
