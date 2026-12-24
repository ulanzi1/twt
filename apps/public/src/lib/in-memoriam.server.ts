// The PUBLIC In Memoriam roll fetcher — Story 11b.6 (Task 6; AC4). Server-side only: `apps/public` SSR calls the API's
// `GET /api/v1/p/:pariwarId/public-pages/in-memoriam`; ⛔ no browser calls it. The `/sahyog` fetcher's shape: ONE
// attempt, a 4 s timeout, the visitor's forwarded address only.
//
// ⭐ THE ANSWER IS CHECKED WITH THE CONTRACT ITSELF (`PublicInMemoriamResponse.safeParse`) — ⛔ never a hand-typed guard.
// A hand-typed literal guard is invisible to the typecheck and drifts from the contract (Story 11b.14 Trap 6: a missed
// widening served the OUTAGE page to everyone). One schema, one definition.

import { PublicInMemoriamResponse } from '@twt/contracts';

import { API_ORIGIN } from './directory.server.js';
import { ACTIVE_PARIWAR_ID } from './pariwar.server.js';

export { buildForwardedFor } from './directory.server.js';

const REQUEST_TIMEOUT_MS = 4000;

/**
 * ⭐ EACH UPSTREAM ANSWER LANDS IN THE STATE THAT IS TRUE OF IT (code review round 1, CR1-P1):
 * - `'rejected'` — a 400 ONLY: the API read the visitor's query and refused it ⇒ the refusal state (400, `no-store`).
 * - `'throttled'` — a 429: a VALID request was rate-limited (`limits.search`) ⇒ the page answers 429 with the upstream
 *   `Retry-After` (whole seconds, at least 1; anything else, `0` included ⇒ 60), `no-store`, and the outage words — ⛔ never "your request could not
 *   be read" (it was read; it was too many).
 * - `'bad_response'` / `'unreachable'` / `'timeout'` — the OUTAGE (503). ⚠ Any OTHER 4xx lands here: this page builds
 *   the request itself, so a 401 / 403 / 404 / 405 is the API failing it, ⛔ not the visitor's query.
 */
export type InMemoriamFetchResult =
  | { readonly ok: true; readonly data: PublicInMemoriamResponse }
  | { readonly ok: false; readonly reason: 'throttled'; readonly retryAfterSeconds: number }
  | { readonly ok: false; readonly reason: 'unreachable' | 'timeout' | 'bad_response' | 'rejected' };

/** The page's own retry hint when the upstream one is absent, `0`, or not whole seconds (an HTTP date included). */
export const DEFAULT_RETRY_AFTER_SECONDS = 60;

/**
 * `Retry-After` as whole seconds (1–5 digits, at least 1), else the default — ⛔ a caller-unbounded value is never echoed.
 * ⛔ `0` is ⛔ a hint to retry NOW, against a throttled upstream: it is treated as unusable, like junk (code review round 2,
 * CR2-P6).
 */
export function retryAfterSecondsOf(header: string | null): number {
  const v = header?.trim() ?? '';
  const seconds = /^\d{1,5}$/.test(v) ? Number(v) : 0;
  return seconds >= 1 ? seconds : DEFAULT_RETRY_AFTER_SECONDS;
}

export interface InMemoriamFetchOptions {
  page: number;
  limit: number;
  district?: string | undefined;
  forwardedFor: string | null;
}

export async function fetchInMemoriam(opts: InMemoriamFetchOptions): Promise<InMemoriamFetchResult> {
  const url = new URL(`/api/v1/p/${ACTIVE_PARIWAR_ID}/public-pages/in-memoriam`, API_ORIGIN);
  url.searchParams.set('page', String(opts.page));
  url.searchParams.set('limit', String(opts.limit));
  if (opts.district !== undefined) url.searchParams.set('district', opts.district);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        ...(opts.forwardedFor !== null ? { 'x-forwarded-for': opts.forwardedFor } : {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      if (res.status === 400) return { ok: false, reason: 'rejected' };
      if (res.status === 429) {
        return { ok: false, reason: 'throttled', retryAfterSeconds: retryAfterSecondsOf(res.headers.get('retry-after')) };
      }
      return { ok: false, reason: 'bad_response' };
    }
    const parsed = PublicInMemoriamResponse.safeParse((await res.json()) as unknown);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, reason: 'bad_response' };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return { ok: false, reason: aborted ? 'timeout' : 'unreachable' };
  } finally {
    clearTimeout(timer);
  }
}
