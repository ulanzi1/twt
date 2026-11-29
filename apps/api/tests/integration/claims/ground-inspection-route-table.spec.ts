// Story 6.27f AC3 (UB2) — completeness of the visit-loader binding over the LIVE route table (hermetic — no DB).
//
// Every ground-inspection route that names a visit (a path segment AFTER `/ground-inspection/`) must run the visit
// loader, because the loader is where the claim in the URL is bound to the visit's own claim (6.27e-D3, `-533` item 2).
// The routes are selected by URL PREFIX, not by the param's spelling, so a future route spelled `:groundInspectionId`
// is still selected. The expected set is written out in full: a removed route, or a new one added without its row
// here, is RED.

import { describe, expect, it } from 'vitest';

import { ADMIN_SESSION_GUARD } from '../../../src/modules/auth/shared/session-guard.js';
import { GROUND_INSPECTION_VISIT_LOADER } from '../../../src/modules/claims/claims.ground-inspection.routes.js';
import { getCollectedRoutes } from '../../../src/route-registry.js';
import { createTestApp, teardown } from '../_setup.js';

const ROOT = '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection';
const VISIT = `${ROOT}/:ground_inspection_id`;

/** The eleven routes of the story's AC1 table, in its order. */
const EXPECTED = [
  `POST ${VISIT}/reschedule`,
  `PATCH ${VISIT}`,
  `PUT ${VISIT}/briefing`,
  `POST ${VISIT}/photos`,
  `POST ${VISIT}/complete`,
  `GET ${VISIT}/certificate`,
  `GET ${VISIT}/discrepancy`,
  `POST ${VISIT}/discrepancy-notes`,
  `GET ${VISIT}/questionnaire`,
  `PUT ${VISIT}/questionnaire/answers/:questionKey`,
  `POST ${VISIT}/refusal`,
];

const tagged = (h: unknown, tag: symbol): boolean =>
  typeof h === 'function' && (h as unknown as Record<symbol, unknown>)[tag] === true;

describe('Story 6.27f AC3 — every visit-addressed ground-inspection route runs the claim-binding loader (hermetic)', () => {
  it('(a) every route under …/ground-inspection/ carries the tagged loader; (b) the set is exactly the eleven; (c) the chain order', async () => {
    const t = await createTestApp();
    try {
      const all = getCollectedRoutes(t.app);
      // HEAD is derived by Fastify from each GET with the same preHandlers — skip it (Trap 1).
      const visitRoutes = all.filter((r) => r.method !== 'HEAD' && r.url.startsWith(`${ROOT}/`));
      const schedule = all.find((r) => r.method === 'POST' && r.url === ROOT);
      expect(schedule, 'the schedule route is registered').toBeDefined();

      // (b) set equality, not a subset.
      expect(visitRoutes.map((r) => `${r.method} ${r.url}`).sort()).toEqual([...EXPECTED].sort());

      for (const r of visitRoutes) {
        const key = `${r.method} ${r.url}`;
        // (a) the tagged loader is in the chain.
        expect(r.preHandlers.some((h) => tagged(h, GROUND_INSPECTION_VISIT_LOADER)), key).toBe(true);
        // (c) by position (only two of the four carry a tag): session guard, scope hook, loader, conduct gate.
        expect(r.preHandlers, key).toHaveLength(4);
        expect(tagged(r.preHandlers[0], ADMIN_SESSION_GUARD), `${key} [0]`).toBe(true);
        expect(tagged(r.preHandlers[2], GROUND_INSPECTION_VISIT_LOADER), `${key} [2]`).toBe(true);
        // [1] is the ONE scope hook — the schedule route's too; [3] is the ONE row-located conduct gate.
        expect(r.preHandlers[1], `${key} [1]`).toBe(schedule!.preHandlers[1]);
        expect(r.preHandlers[3], `${key} [3]`).toBe(visitRoutes[0]!.preHandlers[3]);
      }
      // The conduct gate at [3] is ⛔ the schedule route's body-located gate.
      expect(visitRoutes[0]!.preHandlers[3]).not.toBe(schedule!.preHandlers[2]);
    } finally {
      await teardown(t);
    }
  });
});
