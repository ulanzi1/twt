// Story 6.22d (AC11) — the admin client's fraud-register calls: the URL, method and body actually SENT (the page tests mock the client,
// so nothing else reads them), and each response parsed by the contract's schema.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { actOnFraudBan, getFraudRegister, imposeFraudBan, referFraudBan } from '../src/api/client.js';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const BAN = '66666666-6666-4666-8666-666666666666';
/** A DIFFERENT id for the finding — one shared id would let a swapped argument pass. */
const FINDING = '88888888-8888-4888-8888-888888888888';
const STEP = '99999999-9999-4999-8999-999999999999';
let sent: { url: string; method: string; body: unknown }[] = [];
let respond: unknown = null;

beforeEach(() => {
  sent = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      sent.push({ url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(init.body) : undefined });
      return new Response(JSON.stringify(respond), { status: 200, headers: { 'content-type': 'application/json' } });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const stepOf = (step: string, status: string) => ({ ban_id: BAN, step_id: STEP, step, status, memberships: [], replayed: false });

describe('the fraud-register client', () => {
  it('GET the register', async () => {
    respond = { bans: [], awaiting_referral: [] };
    await expect(getFraudRegister(PARIWAR)).resolves.toEqual({ bans: [], awaiting_referral: [] });
    expect(sent).toEqual([{ url: `/api/v1/p/${PARIWAR}/admin/fraud-register`, method: 'GET', body: undefined }]);
  });

  it('POST refer / impose / decline / lift — each to its own path, with the body as given', async () => {
    respond = stepOf('referred', 'referred');
    await referFraudBan(PARIWAR, FINDING, { ban_id: BAN, step_id: STEP, reasons: 'r' });
    respond = stepOf('imposed', 'imposed');
    const impose = {
      step_id: STEP,
      reasons: 'r',
      escalation_inadequacy: 'a',
      escalation_proportionality: 'b',
      immediate_termination_reason: 'c',
      confirm_immediate_termination: true as const,
    };
    await imposeFraudBan(PARIWAR, BAN, impose);
    respond = stepOf('imposition_declined', 'declined');
    await actOnFraudBan(PARIWAR, BAN, 'decline', { step_id: STEP, reasons: 'r' });
    respond = stepOf('lifted', 'lifted');
    await actOnFraudBan(PARIWAR, BAN, 'lift', { step_id: STEP, reasons: 'r' });
    const base = `/api/v1/p/${PARIWAR}/admin/fraud-register`;
    expect(sent).toEqual([
      { url: `${base}/findings/${FINDING}/refer`, method: 'POST', body: { ban_id: BAN, step_id: STEP, reasons: 'r' } },
      { url: `${base}/bans/${BAN}/impose`, method: 'POST', body: impose },
      { url: `${base}/bans/${BAN}/decline`, method: 'POST', body: { step_id: STEP, reasons: 'r' } },
      { url: `${base}/bans/${BAN}/lift`, method: 'POST', body: { step_id: STEP, reasons: 'r' } },
    ]);
  });
});
