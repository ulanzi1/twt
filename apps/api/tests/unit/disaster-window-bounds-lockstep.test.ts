// Story 14.1 (TR10) — the disaster window's range bounds are written TWICE: the domain's (the authority — the handler's pre-check
// and the DB CHECKs) and the contracts' form hints (contracts never import the domain — the mobile bundle rule). The API sees
// both, so this is where they are held equal. A drift would let the admin form offer a value the server refuses (or hide one
// it accepts).

import {
  DISASTER_DECISION_FORM_PERIOD_LEAD_DAYS,
  DISASTER_DECISION_FORM_PERIOD_MONTHS_MAX,
  DISASTER_DECISION_FORM_REF_MAX,
  DISASTER_DECISION_FORM_REF_MIN,
  DISASTER_DECISION_FORM_REVOKE_REASON_MAX,
  DISASTER_DECISION_FORM_REVOKE_REASON_MIN,
  DISASTER_DECISION_FORM_SUMMARY_MAX,
  DISASTER_DECISION_FORM_SUMMARY_MIN,
  DISASTER_DECISION_LIST_MAX,
  DisasterDecisionListQuery,
  DISASTER_WINDOW_ACTIVE_MAX,
  DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES,
  DISASTER_WINDOW_FORM_START_LEAD_DAYS,
  DISASTER_WINDOW_HISTORY_MAX,
  DisasterWindowActiveQuery,
  DisasterWindowListQuery,
  DISASTER_WINDOW_FORM_CAP_MAX,
  DISASTER_WINDOW_FORM_CAP_MIN,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_FORM_LABEL_MAX,
  DISASTER_WINDOW_FORM_LABEL_MIN,
  DISASTER_WINDOW_FORM_REASON_MAX,
  DISASTER_WINDOW_FORM_REASON_MIN,
} from '@twt/contracts';
import { disasterWindow, schema } from '@twt/domain';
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

  it('⭐ the START-time bounds the form checks before the OTP are the domain validator\'s (5 minutes back, 30 days ahead)', () => {
    expect(DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES * 60_000).toBe(disasterWindow.DISASTER_WINDOW_BACKDATE_TOLERANCE_MS);
    expect(DISASTER_WINDOW_FORM_START_LEAD_DAYS * 86_400_000).toBe(disasterWindow.DISASTER_WINDOW_MAX_LEAD_MS);
  });

  it('⭐ the two LIST page caps — the contract\'s query `.max()` === the domain\'s cap === what the admin client asks for (100 and 500)', () => {
    expect([DISASTER_WINDOW_HISTORY_MAX, DISASTER_WINDOW_ACTIVE_MAX]).toEqual([disasterWindow.DISASTER_WINDOW_HISTORY_LIMIT_CAP, disasterWindow.DISASTER_WINDOW_ACTIVE_LIMIT_CAP]);
    expect([DISASTER_WINDOW_HISTORY_MAX, DISASTER_WINDOW_ACTIVE_MAX]).toEqual([100, 500]);
    // The queries accept the cap and refuse one more (a lowered server cap would turn the admin's request into a 400).
    expect(DisasterWindowListQuery.safeParse({ limit: DISASTER_WINDOW_HISTORY_MAX }).success).toBe(true);
    expect(DisasterWindowListQuery.safeParse({ limit: DISASTER_WINDOW_HISTORY_MAX + 1 }).success).toBe(false);
    expect(DisasterWindowActiveQuery.safeParse({ limit: DISASTER_WINDOW_ACTIVE_MAX }).success).toBe(true);
    expect(DisasterWindowActiveQuery.safeParse({ limit: DISASTER_WINDOW_ACTIVE_MAX + 1 }).success).toBe(false);
  });

  it('⭐ Story 14.1a — the recorded decision\'s bounds: reference 1–64, summary and revoke reason 10–2000, the period 30 days THEN 12 months, the list cap 100', () => {
    expect([DISASTER_DECISION_FORM_REF_MIN, DISASTER_DECISION_FORM_REF_MAX]).toEqual([schema.DISASTER_DECISION_REF_MIN, schema.DISASTER_DECISION_REF_MAX]);
    expect([DISASTER_DECISION_FORM_SUMMARY_MIN, DISASTER_DECISION_FORM_SUMMARY_MAX]).toEqual([
      schema.DISASTER_DECISION_SUMMARY_MIN,
      schema.DISASTER_DECISION_SUMMARY_MAX,
    ]);
    expect([DISASTER_DECISION_FORM_REVOKE_REASON_MIN, DISASTER_DECISION_FORM_REVOKE_REASON_MAX]).toEqual([
      schema.DISASTER_DECISION_REVOKE_REASON_MIN,
      schema.DISASTER_DECISION_REVOKE_REASON_MAX,
    ]);
    // The period: the window's longest lead, then its longest term (the decision bound is built from the window's own).
    expect(DISASTER_DECISION_FORM_PERIOD_LEAD_DAYS * 86_400_000).toBe(disasterWindow.DISASTER_WINDOW_MAX_LEAD_MS);
    expect(DISASTER_DECISION_FORM_PERIOD_MONTHS_MAX).toBe(schema.DISASTER_DECISION_PERIOD_MONTHS_MAX);
    expect(schema.DISASTER_DECISION_PERIOD_MONTHS_MAX).toBe(schema.DISASTER_WINDOW_DURATION_MONTHS_MAX);
    expect(DISASTER_DECISION_LIST_MAX).toBe(disasterWindow.DISASTER_DECISION_LIST_LIMIT_CAP);
    expect(DisasterDecisionListQuery.safeParse({ limit: DISASTER_DECISION_LIST_MAX }).success).toBe(true);
    expect(DisasterDecisionListQuery.safeParse({ limit: DISASTER_DECISION_LIST_MAX + 1 }).success).toBe(false);
  });
});
