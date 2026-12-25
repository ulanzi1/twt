// Story 6.22c, Task 4 — the filing code after a finding against a nominee, over HTTP (AC8; `2026-12-25-649` Q3 (c) A: *"the other nominee gets
// them"*). ⚠ `handover-otp-suspicion.spec.ts` and `claims-intake.spec.ts` pass UNEDITED: a claim with ⛔ nominee finding behaves as before.

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase } from '../_setup.js';
import { MOBILES, createNomineeFindingHarness, type Harness, type Json, type World } from './_nominee-finding-world.js';

describe.skipIf(!hasDatabase)('Story 6.22c — the filing code after a nominee finding (live DB)', { timeout: 60000 }, () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
  });
  afterAll(async () => {
    await h.close();
  });

  const member = (w: World, url: string, payload: Json) =>
    h.app.inject({
      method: 'POST',
      url: `/api/v1/member/claims/${url}`,
      payload,
      headers: {
        origin: 'http://localhost:3001',
        authorization: `Bearer ${signAccessToken(h.app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000)}`,
      },
    });
  const send = (w: World) => member(w, 'handover-otp', {});
  const verify = (w: World, code: string) => member(w, 'handover-otp/verify', { code });
  const lastRecipient = (w: World) =>
    (h.td.auditSink.ofType('member_claim.handover_otp_send').filter((e) => (e.context as Json).deceased_member_id === w.memberId).at(-1)?.context as Json).recipient;
  const elevations = async (w: World) =>
    (await h.td.pool.query(`SELECT 1 FROM member_step_up_elevations WHERE member_id = $1 AND action_context = 'claim_handover'`, [w.memberId])).rowCount;
  const people = async (w: World) => ({ op: await h.staff(w, ['helpline_operator']), da: await h.staff(w, ['district_admin']), trustee: await h.staff(w, ['trustee_panel']) });

  it('⭐ rank 1 found ⇒ a code sent before it no longer opens anything; the next one goes to the nominee who is left', async () => {
    const w = await h.world();
    expect((await send(w)).statusCode).toBe(200);
    expect(h.td.stepUpDelivery.last?.resolvedMobile).toBe(MOBILES[0]);
    expect(lastRecipient(w)).toBe('latest');
    const before = h.td.stepUpDelivery.last!.code;

    await h.foundAndUpheld(w, await people(w), 1);
    const late = await verify(w, before);
    expect(late.json(), late.body).toEqual({ verified: false });
    expect(await elevations(w)).toBe(0);

    expect((await send(w)).statusCode).toBe(200);
    expect(h.td.stepUpDelivery.last?.resolvedMobile).toBe(MOBILES[1]);
    expect(lastRecipient(w)).toBe('survivor');
    const opened = await verify(w, h.td.stepUpDelivery.last!.code);
    expect(opened.statusCode, opened.body).toBe(200);
    expect(await elevations(w)).toBe(1);
  });

  it('⭐ G7 — a step-up the person found had already opened is closed by the finding', async () => {
    const w = await h.world();
    await send(w);
    expect((await verify(w, h.td.stepUpDelivery.last!.code)).statusCode).toBe(200);
    expect(await elevations(w)).toBe(1);
    await h.foundAndUpheld(w, await people(w), 1);
    expect(await elevations(w)).toBe(0);
  });

  it('rank 2 found ⇒ the code still goes to rank 1, and their step-up stays; nobody left ⇒ ⛔ code is sent, with the ordinary answer', async () => {
    const w = await h.world();
    await send(w);
    await verify(w, h.td.stepUpDelivery.last!.code);
    await h.foundAndUpheld(w, await people(w), 2);
    expect(await elevations(w)).toBe(1);
    await send(w);
    expect(h.td.stepUpDelivery.last?.resolvedMobile).toBe(MOBILES[0]);

    const lone = await h.world(1);
    await h.foundAndUpheld(lone, await people(lone), 1);
    const sent = h.td.stepUpDelivery.deliveries.length;
    const res = await send(lone);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ sent: true, nomineeMobileMasked: '' });
    expect(h.td.stepUpDelivery.deliveries.length).toBe(sent);
  });
});
