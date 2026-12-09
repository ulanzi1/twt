// Story 13.3d (Task 1.1; I3) — `CURRENT_WORKER_STATES` / `holdsWorkerNumber`: the states in which a worker's number is held against
// membership (`2026-12-07-559` (i)). An EXPLICIT set; the three other `active`-only predicates are unchanged. DB-free. The SQL twins are
// pinned against this set by the live-DB specs (`apps/api/tests/integration/field-worker-number-role.spec.ts`).

import { describe, expect, it } from 'vitest';

import {
  CURRENT_WORKER_STATES,
  FIELD_WORKER_STATES,
  acceptsNewAttributions,
  holdsWorkerNumber,
  mayPlanVisits,
  mayUseWorkerApp,
} from '../../src/field-worker/state.js';
import * as fieldWorkerBarrel from '../../src/field-worker/index.js';

describe('CURRENT_WORKER_STATES / holdsWorkerNumber (Story 13.3d)', () => {
  it('is exactly pending_kyc, active and suspended — the ruled set', () => {
    expect([...CURRENT_WORKER_STATES]).toEqual(['pending_kyc', 'active', 'suspended']);
    expect(Object.isFrozen(CURRENT_WORKER_STATES)).toBe(true);
  });

  it('holdsWorkerNumber is true for every state but terminated', () => {
    expect(Object.fromEntries(FIELD_WORKER_STATES.map((s) => [s, holdsWorkerNumber(s)]))).toEqual({
      pending_kyc: true,
      active: true,
      suspended: true,
      terminated: false,
    });
  });

  it('every state the schema knows is placed on purpose (a fifth state fails here until it is put in or left out)', () => {
    expect([...FIELD_WORKER_STATES].sort()).toEqual(['active', 'pending_kyc', 'suspended', 'terminated']);
  });

  it('leaves the three active-only predicates unchanged', () => {
    for (const p of [mayUseWorkerApp, acceptsNewAttributions, mayPlanVisits]) {
      expect(Object.fromEntries(FIELD_WORKER_STATES.map((s) => [s, p(s)]))).toEqual({
        pending_kyc: false,
        active: true,
        suspended: false,
        terminated: false,
      });
    }
  });

  it('is exported through the field-worker barrel', () => {
    expect(fieldWorkerBarrel.CURRENT_WORKER_STATES).toBe(CURRENT_WORKER_STATES);
    expect(fieldWorkerBarrel.holdsWorkerNumber).toBe(holdsWorkerNumber);
  });
});
