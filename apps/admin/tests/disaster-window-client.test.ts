// Story 14.1 (code review round 2) — the admin client's two list reads ask for the SERVER'S CAPS, and the URL is pinned HERE.
//
// The first fix for "the client hard-coded limit=50, which silently shrank the cap" was two more unpinned literals: the page tests
// mock the client, so nothing read the URL. This stubs `fetch` and asserts what is actually SENT — and that the contract's own
// query schemas accept exactly that value (a lowered server cap would otherwise turn the page's request into a 400 and the page
// into "could not be loaded"; the domain's caps are held equal to these by the API's `disaster-window-bounds-lockstep.test.ts`).

import {
  DISASTER_DECISION_LIST_MAX,
  DISASTER_WINDOW_ACTIVE_MAX,
  DISASTER_WINDOW_HISTORY_MAX,
  DisasterDecisionListQuery,
  DisasterWindowActiveQuery,
  DisasterWindowListQuery,
} from '@twt/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  actOnDisasterDecision,
  actOnDisasterWindow,
  actOnDisasterWindowEndProposal,
  getActiveDisasterWindows,
  listDisasterDecisions,
  listDisasterWindows,
  recordDisasterDecision,
} from '../src/api/client.js';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const ID = '66666666-6666-4666-8666-666666666666';
/** A DIFFERENT id for the end proposal — one shared id would let a swapped windowId / proposalId argument pass. */
const PID = '88888888-8888-4888-8888-888888888888';
let urls: string[] = [];
let sent: { url: string; method: string; body: unknown }[] = [];
let respond: unknown = null;

beforeEach(() => {
  urls = [];
  sent = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      urls.push(url);
      sent.push({ url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(init.body) : undefined });
      const limit = Number(new URL(url, 'http://x').searchParams.get('limit'));
      const body =
        respond ?? (url.includes('/active') ? { items: [], limit, truncated: false } : url.includes('disaster-decisions') ? { items: [], available_decision_ids: [], limit } : { items: [], limit });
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

const DECISION = {
  decision_id: ID, pariwar_id: PARIWAR, status: 'pending', decision_ref: 'Minute 14', max_monthly_claim_cap: 2,
  valid_from: '2026-12-16T00:00:00.000Z', valid_until: '2027-06-16T00:00:00.000Z', summary: 'The Panel decided to pace.',
  recorded_by_actor_id: 'a', recorded_by_display: 'Tara', recorded_at: '2026-12-16T00:00:00.000Z',
  confirmed_by_actor_id: null, confirmed_by_display: null, confirmed_at: null, withdrawn_at: null, withdraw_reason: null,
  withdrawn_by_display: null, revoked_at: null, revoked_by_display: null, revoke_reason: null,
};
const WINDOW = {
  window_id: ID, pariwar_id: PARIWAR, status: 'active', disaster_label: 'Flood', effective_from: '2026-12-16T00:00:00.000Z',
  expected_duration_months: 3, expires_at: '2027-03-16T00:00:00.000Z', monthly_claim_cap: 2, reason: 'Many members died.',
  proposed_at: '2026-12-16T00:00:00.000Z', activated_at: '2026-12-16T00:00:00.000Z', withdrawn_at: null, withdraw_reason: null,
  ended_at: null, end_reason: null, end_note: null, superseded_by_window_id: null, signatures: [], decision_id: ID, end_proposal: null,
};

describe('Story 14.1a — the decision and end-proposal calls send exactly the server\'s routes', () => {
  it('⭐ the decisions read asks for the server cap (100) and the contract query accepts it', async () => {
    await listDisasterDecisions(PARIWAR);
    expect(urls).toEqual([`/api/v1/p/${PARIWAR}/admin/disaster-decisions?limit=${DISASTER_DECISION_LIST_MAX}`]);
    expect(DISASTER_DECISION_LIST_MAX).toBe(100);
    expect(DisasterDecisionListQuery.safeParse({ limit: 100 }).success).toBe(true);
    expect(DisasterDecisionListQuery.safeParse({ limit: 101 }).success).toBe(false);
  });

  it('record / confirm / withdraw / revoke a decision — POST to …/disaster-decisions[/:id/:act] with the body', async () => {
    respond = DECISION;
    const body = { decision_ref: 'Minute 14', max_monthly_claim_cap: 2, valid_from: DECISION.valid_from, valid_until: DECISION.valid_until, summary: 'The Panel decided to pace.' };
    await recordDisasterDecision(PARIWAR, body);
    await actOnDisasterDecision(PARIWAR, ID, 'confirm');
    await actOnDisasterDecision(PARIWAR, ID, 'withdraw');
    await actOnDisasterDecision(PARIWAR, ID, 'revoke', { reason: 'The Panel lifted it.' });
    const d = `/api/v1/p/${PARIWAR}/admin/disaster-decisions`;
    expect(sent).toEqual([
      { url: d, method: 'POST', body },
      { url: `${d}/${ID}/confirm`, method: 'POST', body: {} },
      { url: `${d}/${ID}/withdraw`, method: 'POST', body: {} },
      { url: `${d}/${ID}/revoke`, method: 'POST', body: { reason: 'The Panel lifted it.' } },
    ]);
  });

  it('the two-account end — propose (…/:windowId/end-proposals with the reason), confirm / withdraw (…/end-proposals/:id/:act); ⛔ the old /end', async () => {
    respond = WINDOW;
    await actOnDisasterWindow(PARIWAR, ID, 'end-proposals', { reason: 'The flood has gone down.' });
    await actOnDisasterWindowEndProposal(PARIWAR, PID, 'confirm');
    await actOnDisasterWindowEndProposal(PARIWAR, PID, 'withdraw');
    const w = `/api/v1/p/${PARIWAR}/admin/disaster-windows`;
    expect(sent).toEqual([
      { url: `${w}/${ID}/end-proposals`, method: 'POST', body: { reason: 'The flood has gone down.' } },
      { url: `${w}/end-proposals/${PID}/confirm`, method: 'POST', body: {} },
      { url: `${w}/end-proposals/${PID}/withdraw`, method: 'POST', body: {} },
    ]);
    expect(sent.some((r) => r.url.endsWith('/end'))).toBe(false);
  });
});
