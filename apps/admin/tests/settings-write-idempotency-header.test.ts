// Story 11b.24, code review 2026-12-27 — what the settings writes put on the wire, over a STUBBED `fetch`.
//
// The page tests replace these client functions, so nothing in them could see whether the `idempotency-key` header leaves the
// browser. The server's header is optional: without it the request simply runs, so no API test fails either, and a retry after a
// lost answer is then refused as a conflict when the change WAS saved. Delete a `headers:` line in `client.ts` and a leg here fails.

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  approveFixedAmountChange,
  enterFixedAmountChange,
  getPariwarsWithoutFixedAmount,
  setNomineeBankMaskingSchedule,
  withdrawFixedAmountChange,
} from '../src/api/client.js';

const P = '11111111-1111-4111-8111-111111111111';
const KEY = 'attempt-key-0001';

afterEach(() => vi.unstubAllGlobals());

function stub(body: unknown, status = 200): ReturnType<typeof vi.fn> {
  const f = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', f);
  return f;
}

function sent(f: ReturnType<typeof vi.fn>): { url: string; init: RequestInit; headers: Record<string, string> } {
  expect(f).toHaveBeenCalledTimes(1);
  const [url, init] = f.mock.calls[0] as [string, RequestInit];
  return { url, init, headers: init.headers as Record<string, string> };
}

const ENTRY = {
  version: 4,
  fixed_amount: 350,
  effective_from: '2027-04-01T00:00:00.000Z',
  effective_until: null,
  change_type: 'standard',
  created_by_actor: 'actor-1',
  created_at: '2026-12-27T00:00:00.000Z',
  emergency_record: null,
  decided_by: { entered_by: 'Trustee A', approved_by: 'Trustee B' },
};
const RECORD = {
  schedule_version: 4,
  fixed_amount: 350,
  panel: [
    { actor_id: 'a', actor_display: 'Trustee A' },
    { actor_id: 'b', actor_display: 'Trustee B' },
  ],
  attested_by_actor: 'a',
  attested_display: 'Trustee A',
  documented_reason: 'Reserve adequacy',
  attested_at: '2026-12-27T00:00:00.000Z',
};

describe('the settings writes send the attempt`s Idempotency-Key and the version in the body', () => {
  it('masking — PUT …/nominee-bank-masking/schedule', async () => {
    const answer = { setting: { mode: 'permanent' }, configured: true, effectiveFrom: '2026-12-27T00:00:00.000Z', changedByDisplay: 'K B', rationale: 'r', version: 4 };
    const f = stub(answer);
    const body = { setting: { mode: 'permanent' as const }, rationale: 'r', expectedVersion: 3 };
    expect(await setNomineeBankMaskingSchedule(P, body, KEY)).toEqual(answer);
    const s = sent(f);
    expect(s.url).toBe(`/api/v1/p/${P}/admin/nominee-bank-masking/schedule`);
    expect(s.init.method).toBe('PUT');
    expect(s.headers['idempotency-key']).toBe(KEY);
    expect(s.headers['content-type']).toBe('application/json');
    expect(JSON.parse(s.init.body as string)).toEqual(body);
  });

  // ── The contribution amount (Story 7.21): two trustees, so three ways to enter, two to approve, one to withdraw ──
  const ID = '22222222-2222-4222-8222-222222222222';
  const draft = { expected_version: null, fixed_amount: 310, reason: 'Reserve adequacy' };
  const dated = { ...draft, requested_from: null };
  const APPROVAL = { proposal_id: ID, entry: ENTRY };
  const PROPOSAL = { proposal_id: ID, fixed_amount: 310 };

  it.each([
    ['enter a first amount', 'first', PROPOSAL, draft, () => enterFixedAmountChange(P, 'first', draft, KEY)],
    ['enter a normal change', 'standard', PROPOSAL, dated, () => enterFixedAmountChange(P, 'standard', dated, KEY)],
    ['enter an emergency change', 'emergency', PROPOSAL, dated, () => enterFixedAmountChange(P, 'emergency', dated, KEY)],
    ['approve', `${ID}/approve`, APPROVAL, {}, () => approveFixedAmountChange(P, ID, false, KEY)],
    ['approve an emergency', `${ID}/approve-emergency`, { ...APPROVAL, entry: { ...ENTRY, change_type: 'emergency', emergency_record: RECORD } }, {}, () => approveFixedAmountChange(P, ID, true, KEY)],
    ['withdraw', `${ID}/withdraw`, PROPOSAL, {}, () => withdrawFixedAmountChange(P, ID, KEY)],
  ] as const)('contribution amount, %s — POST …/pool-fixed-amount/proposals/%s', async (_label, tail, answer, body, act) => {
    const f = stub(answer, 201);
    expect(await act()).toEqual(answer);
    const s = sent(f);
    expect(s.url).toBe(`/api/v1/p/${P}/admin/pool-fixed-amount/proposals/${tail}`);
    expect(s.init.method).toBe('POST');
    expect(s.headers['idempotency-key']).toBe(KEY);
    // ⚠ Always a JSON body, `{}` when there is nothing to say: the request calls itself JSON, and the server refuses an empty one.
    // A `null` is on the wire: a dropped field would be a 400.
    expect(JSON.parse(s.init.body as string)).toEqual(body);
  });

  it('the line on every page — GET, asking for the most one answer may name (Story 7.20)', async () => {
    const answer = { items: [{ pariwar_id: P, display_name: 'Asha', can_set: true }], limit: 500, truncated: false, waiting: [] };
    const f = stub(answer);
    expect(await getPariwarsWithoutFixedAmount()).toEqual(answer);
    expect((f.mock.calls[0] as [string])[0]).toBe('/api/v1/admin/pool-fixed-amount/missing?limit=500');
  });
});
