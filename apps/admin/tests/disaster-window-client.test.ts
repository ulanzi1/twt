// Story 14.1 (code review round 2) — the admin client's two list reads ask for the SERVER'S CAPS, and the URL is pinned HERE.
//
// The first fix for "the client hard-coded limit=50, which silently shrank the cap" was two more unpinned literals: the page tests
// mock the client, so nothing read the URL. This stubs `fetch` and asserts what is actually SENT — and that the contract's own
// query schemas accept exactly that value (a lowered server cap would otherwise turn the page's request into a 400 and the page
// into "could not be loaded"; the domain's caps are held equal to these by the API's `disaster-window-bounds-lockstep.test.ts`).

import { DISASTER_WINDOW_ACTIVE_MAX, DISASTER_WINDOW_HISTORY_MAX, DisasterWindowActiveQuery, DisasterWindowListQuery } from '@twt/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getActiveDisasterWindows, listDisasterWindows } from '../src/api/client.js';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
let urls: string[] = [];

beforeEach(() => {
  urls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      urls.push(url);
      const limit = Number(new URL(url, 'http://x').searchParams.get('limit'));
      const body = url.includes('/active') ? { items: [], limit, truncated: false } : { items: [], limit };
      return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('the disaster-window list reads ask for the server caps', () => {
  it('⭐ the banner read sends limit=500 and the history read limit=100 — pinned by the URL actually sent', async () => {
    await getActiveDisasterWindows();
    await listDisasterWindows(PARIWAR);
    expect(urls).toEqual(['/api/v1/admin/disaster-windows/active?limit=500', `/api/v1/p/${PARIWAR}/admin/disaster-windows?limit=100`]);
    expect([DISASTER_WINDOW_ACTIVE_MAX, DISASTER_WINDOW_HISTORY_MAX]).toEqual([500, 100]);
  });

  it('the contract queries ACCEPT those values and refuse one more (the request can never be a 400 against the shared schema)', () => {
    expect(DisasterWindowActiveQuery.safeParse({ limit: 500 }).success).toBe(true);
    expect(DisasterWindowActiveQuery.safeParse({ limit: 501 }).success).toBe(false);
    expect(DisasterWindowListQuery.safeParse({ limit: 100 }).success).toBe(true);
    expect(DisasterWindowListQuery.safeParse({ limit: 101 }).success).toBe(false);
  });
});
