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

export type InMemoriamFetchResult =
  | { readonly ok: true; readonly data: PublicInMemoriamResponse }
  | { readonly ok: false; readonly reason: 'unreachable' | 'timeout' | 'bad_response' | 'rejected' };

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
      return { ok: false, reason: res.status >= 400 && res.status < 500 ? 'rejected' : 'bad_response' };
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
