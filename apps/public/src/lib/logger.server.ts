// The `public` process logger (Story 14.7a, DL12 A — `apps/public` is the THIRD server process: Astro SSR, image
// `CMD node apps/public/dist/server/entry.mjs`). Every `@twt/domain` call a page makes logs through `getLogger()`, so
// the process logger is set BEFORE the first page code runs: `src/middleware.ts` calls `ensurePublicLogger()` at
// module load and again at the top of every request (idempotent). `service` / `logClass` = `public` (DL8).
import { createLogger, parseLogLevel, setProcessLogger } from '@twt/logger';

let installed = false;

export function ensurePublicLogger(): void {
  if (installed) return;
  // An invalid LOG_LEVEL throws here, naming it (DL5 A), on EVERY request until it is fixed (`installed` is set only after a
  // logger exists) — the server never serves at a level nobody chose. Astro loads middleware on the first request, so the
  // refusal is per request (a 500), ⛔ at process start as in api / jobs.
  const level = process.env['NODE_ENV'] === 'test' ? 'silent' : parseLogLevel(process.env);
  setProcessLogger(createLogger({ service: 'public', level }));
  installed = true;
}
