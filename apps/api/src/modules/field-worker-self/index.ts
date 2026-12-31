// The field worker's OWN app — Story 13.3a (Task 3.2; AC4, AC5; I3, I7, I9) and Story 13.3b (Task 2.2; AC2, AC7, AC8). TWO routes:
//   `GET /api/v1/field-worker/me` → `{ district, code, counts }` — the worker's district (plaintext on `field_workers`), their 6-digit
//     code, read ONLY through Story 13.2's door (`readAttributionCodeForRequest` — I9; the field is `code`), and (13.3b) the counts (three
//     since 13.3f — `-578` Q2 C removed "First contribution made"; mapped field by field)
//     over every person who entered that code — `null` while the Pariwar's `field_worker_people_list` switch is off or unreadable (fail
//     closed, QB2 (A)), and `null` when the counts statement itself fails in the database (`people-counts.ts`: a SAVEPOINT, logged — the
//     optional aggregate never hides the worker's code). Zero decrypts, zero HMACs (13.3a I7; 13.3b I6).
//   `GET /api/v1/field-worker/me/members?cursor=` → the people page (`people.ts` — the first worker route that decrypts; 13.3b).
//   Story 13.3c — `/me` widens by `nextVisits` (a deliberate schema edit, `-554` item 1): up to 3 of the worker's OWN `planned` visits dated
//     on or after the IST day, soonest first, read in the same scope transaction under `field_worker.self_read` (parent QE14);
//     `[]` is none planned and `null` (decision `2026-12-09-567`, code review D1) means the read FAILED in the database
//     (`next-visits.ts`: a SAVEPOINT and a 2 s budget — the optional list never hides the worker's code, like the counts above); ⛔ an
//     extra audit line (the home's ONE emit covers it — QC2 (g)). The visit plan's own five routes are `visits.ts`.
// Gates: `requireFieldWorkerSession` (the worker's scope transaction, the state re-checked — I2; the target from the token checked
// against the link and the `self` grant — I3), then the route's key on the `self` dimension with the guard's worker id
// (`field_worker.self_read` / `field_worker.self_read_members`). ⛔ No `/p/:pariwarId/` prefix and ⛔ any id from the path, query or
// body. A `null` from the door on `/me` is an INVARIANT BREACH (every registered worker has a code — the registration allocates it in its
// own transaction) ⇒ 500 with a logged error, ⛔ a fake. `/me` is an emit `field_worker.self_home_read` (counts included — ONE emit); the
// people read is ONE chained line. ⛔ Any query of `users` / `role_grants` / `field_worker_logins` here (TR38 — they live in
// modules/auth). Both answers carry `Cache-Control: no-store` (13.3b — a named edit of 13.3a's `/me`).

import { FieldWorkerSelfHome, FieldWorkerSelfPeoplePage, FieldWorkerSelfPeopleQuery } from '@twt/contracts';
import { fieldWorker, ids } from '@twt/domain';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { requireFieldWorkerSession } from '../auth/shared/field-worker-session-guard.js';
import { readAttributionCodeForRequest } from '../field-worker/attribution-code-access.js';
import { requirePermissionHook } from '../rbac/index.js';
import { createPeopleHandler } from './people.js';
import { nextVisitsOrNull } from './next-visits.js';
import { peopleCountsOrNull } from './people-counts.js';
import { peopleListOnOrClosed } from './people-switch.js';
import { registerFieldWorkerReachCheckRoutes } from './reach-checks.js';
import { registerFieldWorkerRegistrationPhotoRoutes } from './registration-photos.js';
import { registerFieldWorkerRegistrationRoutes, registrationsOpenIn } from './registrations.js';
import { registerFieldWorkerVisitRoutes } from './visits.js';

export const FIELD_WORKER_SELF_READ_KEY = 'field_worker.self_read';
/** Story 13.3b — the people who entered the worker's code (`-555` Q3 A; minted and on the role since 13.3a). */
export const FIELD_WORKER_SELF_READ_MEMBERS_KEY = 'field_worker.self_read_members';

export function registerFieldWorkerSelfModule(app: FastifyInstance, deps: AppDeps): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const session = requireFieldWorkerSession(deps);
  const selfTarget = { dimension: 'self' as const, resolveValue: (req: FastifyRequest) => req.fieldWorker!.fieldWorkerId };

  r.get(
    '/api/v1/field-worker/me',
    {
      schema: { response: { 200: FieldWorkerSelfHome }, tags: ['field-worker-self'] },
      preHandler: [session, requirePermissionHook(deps, FIELD_WORKER_SELF_READ_KEY, selfTarget)],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const scopeTx = request.scopeTx!;
      const fieldWorkerId = ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const view = await fieldWorker.getFieldWorker(scopeTx.tx, pariwarId, fieldWorkerId);
      const held = await readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId });
      if (view === null || held === null) {
        request.log.error({ fieldWorkerId, missing: view === null ? 'worker' : 'code' }, '[field-worker-self] invariant breach: a signed-in worker without a row or a code');
        throw new Error('field-worker-self: invariant breach');
      }
      // 13.3b — the switch on `serviceDb` (fail closed), then the counts in the scope transaction, BEFORE the emit. The counts are an
      // optional aggregate: a DATABASE failure there (under a SAVEPOINT) answers `counts: null`, never a 500 that hides the worker's code.
      const read = (await peopleListOnOrClosed(deps, pariwarId, request.log))
        ? await peopleCountsOrNull(scopeTx.client, { pariwarId, code: held.code }, request.log, deps.fieldWorkerPeopleCountsRead)
        : null;
      // 13.3f (DL7) — mapped FIELD BY FIELD: the strict contract's three counts, ⛔ whatever else the domain object might grow.
      const counts = read === null ? null : { usedCode: read.usedCode, identityChecked: read.identityChecked, feePaid: read.feePaid };
      // 13.3c — the next visits, the worker's own (scoped by the guard's worker id — I2), in the same scope transaction. Like the counts, an
      // OPTIONAL list on a home whose whole purpose is the worker's own code: a DATABASE failure (under a SAVEPOINT and a 2 s budget)
      // answers `nextVisits: null` — "could not be read just now", ⛔ "none planned" (`[]`) — never a 500 that hides the code (`-567`).
      const next = await nextVisitsOrNull(scopeTx.client, { pariwarId, fieldWorkerId }, request.log, deps.fieldWorkerNextVisitsRead);
      emitAuthAudit(deps, request, 'field_worker.self_home_read', { resourceLocator: `field_worker:${fieldWorkerId}` });
      const body: FieldWorkerSelfHome = {
        district: view.district,
        code: held.code,
        counts,
        nextVisits: next === null ? null : next.map((v) => ({ visitId: v.visitId, plannedOn: v.plannedOn, kind: v.kind, expectedPeople: v.expectedPeople })),
        canStartRegistrations: registrationsOpenIn(deps, pariwarId), // Story 13.9 (QE12 A, QE13 A)
      };
      return reply.header('Cache-Control', 'no-store').send(body);
    },
  );

  r.get(
    '/api/v1/field-worker/me/members',
    {
      schema: { querystring: FieldWorkerSelfPeopleQuery, response: { 200: FieldWorkerSelfPeoplePage }, tags: ['field-worker-self'] },
      preHandler: [session, requirePermissionHook(deps, FIELD_WORKER_SELF_READ_MEMBERS_KEY, selfTarget)],
    },
    createPeopleHandler(deps),
  );

  // Story 13.3c — the worker's own visit plan (five routes, `field_worker.self_plan`).
  registerFieldWorkerVisitRoutes(app, deps);
  // Story 13.6a — "Cannot reach this person", and taking it back (`field_worker.self_ask_reach_check`).
  registerFieldWorkerReachCheckRoutes(app, deps);
  // Story 13.9 — the registrations the worker starts for people (`field_worker.self_register`).
  registerFieldWorkerRegistrationRoutes(app, deps);
  // Story 13.9a — the photos the worker takes for one of them (the same key).
  registerFieldWorkerRegistrationPhotoRoutes(app, deps);
}
