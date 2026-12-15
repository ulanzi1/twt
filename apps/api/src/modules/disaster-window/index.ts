// Story 14.1 — the disaster-window admin module (Decision `2026-12-15-594`). Registered in `server.ts`.
import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerDisasterWindowRoutes } from './routes.js';

export { DISASTER_DECLARE_KEY, translateDisasterWindowError } from './handlers.js';
export { DISASTER_WINDOW_STEP_UP_CONTEXT } from './routes.js';

export function registerDisasterWindowModule(app: FastifyInstance, deps: AppDeps): void {
  registerDisasterWindowRoutes(app, deps);
}
