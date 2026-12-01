// THE MEMBER'S PARTNER OFFERS module barrel — Story 12.3 (Task 5; `2026-12-01-538`). Architecture's `modules-shelf`; the member URL
// vocabulary is `offers`. Registers the shelf, the interest form and submit, the partner's page, the card counts, the member's
// interests and withdraw.

import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerModulesShelfRoutes } from './routes.js';

export function registerModulesShelfModule(app: FastifyInstance, deps: AppDeps): void {
  registerModulesShelfRoutes(app, deps);
}
