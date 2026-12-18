// Astro middleware (Story 14.7a, DL12 A): installs the `public` process logger before any page or endpoint runs, so a
// `@twt/domain` line written while rendering is structured JSON labelled `service: 'public'` (⛔ the `unbound` fallback).
import { defineMiddleware } from 'astro:middleware';

import { ensurePublicLogger } from './lib/logger.server';

ensurePublicLogger();

export const onRequest = defineMiddleware((_context, next) => {
  ensurePublicLogger();
  return next();
});
