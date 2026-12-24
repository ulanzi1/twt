// Story 6.22d (Task 6, DL6 A) — the PIN written BEFORE `member-moderation/side-effects.ts` is extracted: what `performAction`
// ENQUEUES for each action (payload `toEqual`, exactly one call per action) with a capturing `moderationNotifyQueue`. No test
// touched the enqueue before (G5); the extraction must leave this green unchanged, as it must `member-moderation.spec.ts` and
// `moderation-auth-effects.spec.ts`.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { buildServer } from '../../../src/server.js';
import {
  CapturingModerationNotifyQueue,
  ESCALATION_INADEQUACY,
  ESCALATION_PROPORTIONALITY,
  IMMEDIATE_REASON,
  authenticate,
  elevate,
  grant,
  seedActiveMember,
  type AdminHarness,
} from '../_admin-moderation-harness.js';
import { buildTestDeps, hasDatabase, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

describe.skipIf(!hasDatabase)('member moderation — the notice enqueue, pinned (DL6)', { timeout: 30000 }, () => {
  let td: TestDeps;
  let h: AdminHarness;
  let queue: CapturingModerationNotifyQueue;
  const pariwars: string[] = [];

  beforeAll(async () => {
    const fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    queue = new CapturingModerationNotifyQueue();
    const deps: AppDeps = { ...td.deps, moderationNotifyQueue: queue };
    const app = await buildServer(deps);
    h = { deps, app, fakeWebauthn, adminStepUp: td.adminStepUpDelivery, createdUserIds: [] };
  });

  afterAll(async () => {
    await h.app.close();
    if (h.createdUserIds.length > 0) {
      await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [h.createdUserIds]);
      await td.pool.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [h.createdUserIds]);
    }
    await td.pool.end();
  });

  it('suspend, terminate, restore — ONE enqueue each, with exactly this payload', async () => {
    const p = randomUUID();
    pariwars.push(p);
    const memberId = await seedActiveMember(h.deps, p);
    const admin = await authenticate(h, { displayName: 'Trustee One' });
    await grant(h, admin.userId, p, 'pariwar_admin');
    const panel = await authenticate(h, { displayName: 'Panel Member' });
    await grant(h, panel.userId, p, 'trustee_panel');

    const steps: Array<{ action: 'suspend' | 'terminate' | 'restore'; client: typeof admin; code: string }> = [
      { action: 'suspend', client: admin, code: 'r14-forgery' },
      { action: 'terminate', client: admin, code: 'r14-forgery' },
      { action: 'restore', client: panel, code: 'moderation-error' },
    ];
    for (const s of steps) {
      const before = queue.calls.length;
      await elevate(h, s.client.client, `member_moderation_${s.action}`);
      const payload: Record<string, unknown> = { reason_code: s.code, rationale: 'Recorded after review of the file.' };
      if (s.action === 'terminate') {
        payload.escalation_inadequacy = ESCALATION_INADEQUACY;
        payload.escalation_proportionality = ESCALATION_PROPORTIONALITY;
        payload.immediate_termination_reason = IMMEDIATE_REASON;
      }
      const res = await s.client.client.inject({ method: 'POST', url: `/api/v1/p/${p}/members/${memberId}/moderation/${s.action}`, payload });
      expect(res.statusCode, s.action).toBe(200);
      const body = res.json() as { moderation_action_id: string };
      // The enqueue is fire-and-forget after the commit — let it settle.
      await new Promise((r) => setImmediate(r));
      const mine = queue.calls.slice(before);
      expect(mine, s.action).toHaveLength(1);
      expect(mine[0], s.action).toEqual({
        moderationActionId: body.moderation_action_id,
        memberId,
        pariwarId: p,
        action: s.action,
        reasonCode: s.code,
        requestId: mine[0]!.traceId,
        actorId: s.client.userId,
        traceId: mine[0]!.traceId,
      });
      expect(typeof mine[0]!.traceId).toBe('string');
      expect(mine[0]!.traceId.length).toBeGreaterThan(0);
    }
  });
});
