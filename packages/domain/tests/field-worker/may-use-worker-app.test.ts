// Story 13.3a (Task 1.3; I5) — `mayUseWorkerApp`, the predicate that gates a WORKER's own sign-in and screen. Its own function, its
// own comment, its own test — ⛔ an alias of the FR-85 crediting predicate `acceptsNewAttributions`, which stays unchanged. DB-free.

import { describe, expect, it } from 'vitest';

import { FIELD_WORKER_STATES, acceptsNewAttributions, mayUseWorkerApp } from '../../src/field-worker/state.js';
import * as fieldWorkerBarrel from '../../src/field-worker/index.js';

describe('mayUseWorkerApp (Story 13.3a)', () => {
  it('is true ONLY for active', () => {
    expect(Object.fromEntries(FIELD_WORKER_STATES.map((s) => [s, mayUseWorkerApp(s)]))).toEqual({
      pending_kyc: false,
      active: true,
      suspended: false,
      terminated: false,
    });
  });

  it('is a DISTINCT symbol from acceptsNewAttributions that agrees with it on every state today (I5)', () => {
    expect(mayUseWorkerApp).not.toBe(acceptsNewAttributions);
    for (const s of FIELD_WORKER_STATES) expect(mayUseWorkerApp(s)).toBe(acceptsNewAttributions(s));
  });

  it('is exported through the field-worker barrel', () => {
    expect(fieldWorkerBarrel.mayUseWorkerApp).toBe(mayUseWorkerApp);
  });
});

// Story 13.9 (AC2, AC15) — its own predicate, as `mayPlanVisits` is.
describe('mayStartRegistrations (Story 13.9)', () => {
  it('is true ONLY for active, and is no alias', () => {
    expect(FIELD_WORKER_STATES.filter(fieldWorkerBarrel.mayStartRegistrations)).toEqual(['active']);
    for (const other of [mayUseWorkerApp, acceptsNewAttributions, fieldWorkerBarrel.mayPlanVisits]) expect(fieldWorkerBarrel.mayStartRegistrations).not.toBe(other);
  });
});
