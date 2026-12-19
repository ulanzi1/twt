// Per-Pariwar SAHYOG TOTALS module barrel — Story 11b.7 (Task 5; AC7). Decision `2026-12-19-614`.
//
// ONE operator-only read: the Pariwar's drives, live drives and — when its contribution history is
// loaded — the distinct members with a confirmed contribution and the confirmed amount. It is C-3's
// producer, owned for the ADMIN consumer only. ⛔ No public or member route serves these figures;
// a public placement needs a trustee-attested entry first (the public-vs-private matrix rule).
//
// Wired into server.ts next to registerDriveTargetModule (the module it copies).

import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerSahyogTotalsRoutes } from './routes.js';

export function registerSahyogTotalsModule(app: FastifyInstance, deps: AppDeps): void {
  registerSahyogTotalsRoutes(app, deps);
}
