// Story 6.22d (Task 6; AC3–AC7, AC9, AC10, AC12's 422) — the fraud register's member ban through HTTP, live: a person with a
// membership in Pariwar A (the origin — found guilty there) and one in Pariwar B (same mobile blind index — DL2 A).
//
// Named legs (TR9 — filter by FILE): `PQ2 — the imposing act ends the member's own membership at once`.

import { randomUUID } from 'node:crypto';

import { ModerationAppealAdjudicatorExcludedError, audit, claim, ids, member as memberDomain } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { decryptModerationRationaleSafe } from '../../../src/modules/member-moderation/moderation-crypto.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { OTHER_PARIWAR_BAN_TEXTS } from '../../../src/modules/fraud-register/handlers.js';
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
  type HarnessClient,
} from '../_admin-moderation-harness.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Json = Record<string, unknown>;

describe.skipIf(!hasDatabase)('Story 6.22d — the fraud register\'s member ban (HTTP, live)', { timeout: 60000 }, () => {
  let td: TestDeps;
  let h: AdminHarness;
  let queue: CapturingModerationNotifyQueue;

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

  async function inScope<T>(pariwarId: string, fn: (s: Awaited<ReturnType<typeof openScopeTx>>) => Promise<T>): Promise<T> {
    const s = await openScopeTx(h.deps, pariwarId);
    try {
      const out = await fn(s);
      await closeScopeTx(s, true);
      return out;
    } catch (err) {
      await closeScopeTx(s, false);
      throw err;
    }
  }

  /** A person in A and B; a guilty finding in A (flagged by an operator, found by a District Admin — real writers). */
  async function scenario(opts: { operator?: string; finder?: string } = {}) {
    const a = randomUUID();
    const b = randomUUID();
    const blind = `blind-${randomUUID()}`;
    const memberA = await seedActiveMember(h.deps, a, { mobileBlindIndex: blind });
    const memberB = await seedActiveMember(h.deps, b, { mobileBlindIndex: blind });
    const operator = opts.operator ?? randomUUID();
    const finder = opts.finder ?? randomUUID();
    const cid = randomUUID();
    const findingId = randomUUID();
    await inScope(a, async (s) => {
      await claim.projectClaimState(s.client, {
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(a), deceasedMemberId: ids.memberId(memberA), intakeChannels: ['helpline'],
        claimantActorId: null, eventType: 'claim.intake_initiated',
        payload: { from_state: null, to_state: 'intake_pending', trigger: 'seed', actor: 'system', deceased_member_id: memberA, intake_channel: 'helpline', claimant_actor_id: null },
        actorId: null,
      });
      await claim.flagClaimForFraudInvestigation(s.client, {
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(a), stepId: ids.claimFraudInvestigationStepId(randomUUID()),
        noteCiphertext: 'enc:v1:flag', actorId: operator, actorDisplay: 'Helpline Operator', actor: 'operator',
      });
      await claim.recordFraudFinding(s.client, {
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(a), outcome: 'guilty', aliveConfirmation: 'in_person',
        stepId: ids.claimFraudInvestigationStepId(randomUUID()), findingId: ids.claimNomineeFindingId(findingId),
        noteCiphertext: 'enc:v1:finding', actorId: finder, actorDisplay: 'District Admin', actor: 'operator',
      });
    });
    const pa = await authenticate(h, { displayName: 'Pariwar Admin A' });
    await grant(h, pa.userId, a, 'pariwar_admin');
    const t1 = await authenticate(h, { displayName: 'Trustee One' });
    await grant(h, t1.userId, a, 'trustee_panel');
    const t2 = await authenticate(h, { displayName: 'Trustee Two' });
    await grant(h, t2.userId, a, 'trustee_panel');
    const sa = await authenticate(h, { displayName: 'Super Admin' });
    await grant(h, sa.userId, a, 'super_admin');
    const paB = await authenticate(h, { displayName: 'Pariwar Admin B' });
    await grant(h, paB.userId, b, 'pariwar_admin');
    return { a, b, blind, memberA, memberB, findingId, cid, pa, t1, t2, sa, paB };
  }

  const base = (p: string) => `/api/v1/p/${p}/admin/fraud-register`;
  const refer = (c: HarnessClient, p: string, findingId: string, body: Json = {}) =>
    c.inject({ method: 'POST', url: `${base(p)}/findings/${findingId}/refer`, payload: { ban_id: randomUUID(), step_id: randomUUID(), reasons: 'Referred after reading the finding.', ...body } });
  const imposeBody = (over: Json = {}): Json => ({
    step_id: randomUUID(),
    reasons: 'The investigation found the member took part in a false death claim.',
    escalation_inadequacy: ESCALATION_INADEQUACY,
    escalation_proportionality: ESCALATION_PROPORTIONALITY,
    immediate_termination_reason: IMMEDIATE_REASON,
    confirm_immediate_termination: true,
    ...over,
  });
  async function impose(c: HarnessClient, p: string, banId: string, body: Json = imposeBody()) {
    await elevate(h, c, 'fraud_ban_impose');
    return c.inject({ method: 'POST', url: `${base(p)}/bans/${banId}/impose`, payload: body });
  }
  async function decline(c: HarnessClient, p: string, banId: string) {
    await elevate(h, c, 'fraud_ban_impose');
    return c.inject({ method: 'POST', url: `${base(p)}/bans/${banId}/decline`, payload: { step_id: randomUUID(), reasons: 'The finding does not support a ban.' } });
  }
  async function lift(c: HarnessClient, p: string, banId: string) {
    await elevate(h, c, 'fraud_ban_lift');
    return c.inject({ method: 'POST', url: `${base(p)}/bans/${banId}/lift`, payload: { step_id: randomUUID(), reasons: 'Lifted after the appeal was allowed.' } });
  }

  async function actionsOf(memberId: string): Promise<Array<{ action: string; acted_at: Date; actor_id: string; reason_code: string; decision_note_ciphertext: string; pariwar_id: string }>> {
    return (
      await td.pool.query(
        `SELECT action, acted_at, actor_id, reason_code::text AS reason_code, decision_note_ciphertext, pariwar_id FROM member_moderation_actions WHERE member_id = $1 ORDER BY acted_at, created_at`,
        [memberId],
      )
    ).rows;
  }
  const eventsOf = async (memberId: string): Promise<string[]> =>
    (await td.pool.query<{ t: string }>('SELECT event_type AS t FROM events_log WHERE stream_id = $1 ORDER BY event_version', [memberId])).rows.map((r) => r.t);

  // ── Denials (6.22 RB1) ───────────────────────────────────────────────────────────────────────────

  it('denials: no session 401; a Pariwar Admin of ANOTHER Pariwar 403; impose without the step-up 403; the derived super_admin 409', async () => {
    const s = await scenario();
    const anon = makeClient(h.app);
    expect((await refer(anon, s.a, s.findingId)).statusCode).toBe(401);
    // Cross-Pariwar: the scope hook answers 404 (⛔ an existence oracle — the 6.22 RB1 precedent).
    expect((await refer(s.paB.client, s.a, s.findingId)).statusCode).toBe(404);
    // super_admin derives the refer key but is ⛔ a pariwar_admin AT the origin (DL4 A).
    const bySuper = await refer(s.sa.client, s.a, s.findingId);
    expect(bySuper.statusCode).toBe(409);
    expect(bySuper.json()).toMatchObject({ error: { code: 'fraud_ban.actor_excluded', details: { role_in_case: 'not_pariwar_admin' } } });
    const ok = await refer(s.pa.client, s.a, s.findingId);
    expect(ok.statusCode).toBe(201);
    const banId = (ok.json() as { ban_id: string }).ban_id;
    // No step-up ⇒ refused before the handler.
    const noStepUp = await s.t1.client.inject({ method: 'POST', url: `${base(s.a)}/bans/${banId}/impose`, payload: imposeBody() });
    expect(noStepUp.statusCode).toBe(403);
    // The derived super_admin, elevated, holds the impose key but is ⛔ a trustee AT the origin.
    const superImpose = await impose(s.sa.client, s.a, banId);
    expect(superImpose.statusCode).toBe(409);
    expect(superImpose.json()).toMatchObject({ error: { code: 'fraud_ban.actor_excluded', details: { role_in_case: 'not_trustee' } } });
    // Nothing was ended.
    expect(await actionsOf(s.memberA)).toEqual([]);
  });

  it('refer: 201, a same-id retry 200 (replay), a second referral 409 already_referred, blank reasons 422 (audited)', async () => {
    const s = await scenario();
    const body = { ban_id: randomUUID(), step_id: randomUUID(), reasons: 'Referred.' };
    expect((await refer(s.pa.client, s.a, s.findingId, body)).statusCode).toBe(201);
    const replay = await refer(s.pa.client, s.a, s.findingId, body);
    expect(replay.statusCode).toBe(200);
    expect(replay.json()).toMatchObject({ ban_id: body.ban_id, replayed: true });
    expect((await refer(s.pa.client, s.a, s.findingId)).json()).toMatchObject({ error: { code: 'fraud_ban.already_referred' } });
    const blank = await refer(s.pa.client, s.a, randomUUID(), { reasons: '​  ' });
    expect(blank.statusCode).toBe(422);
    expect(blank.json()).toMatchObject({ error: { code: 'fraud_ban.missing_reasons' } });
    const audit = td.auditSink.events.filter((e) => e.type === 'admin_fraud_ban.refer_rejected');
    expect(audit.some((e) => (e.context as { reason?: string } | undefined)?.reason === 'missing_reasons')).toBe(true);
  });

  // ── 6.22d-CR1-P6 — the referral and its audit line are one outcome (AC3) ───────────────────────────

  /** `servicePool` whose AUDIT-CHAIN lock fails (every other query passes through) — the chain write's own first statement. */
  function failingAuditChainPool(real: pg.Pool): pg.Pool {
    return new Proxy(real, {
      get(target, prop) {
        if (prop === 'connect') {
          return async () => {
            const c = await target.connect();
            return new Proxy(c, {
              get(t, q) {
                if (q === 'query') {
                  return (text: unknown, params?: unknown[]) =>
                    text === 'SELECT pg_advisory_xact_lock($1)' && params?.[0] === audit.AUDIT_CHAIN_LOCK_KEY
                      ? Promise.reject(new Error('the audit chain is unavailable (test)'))
                      : (t.query as (a: unknown, b?: unknown[]) => Promise<unknown>)(text, params);
                }
                const v = Reflect.get(t, q) as unknown;
                return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
              },
            });
          };
        }
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v;
      },
    });
  }

  it('6.22d-CR1-P6 — a failed audit write refers NOTHING; the retry refers once with ONE chain line; a replay adds none', async () => {
    const s = await scenario();
    const body = { ban_id: randomUUID(), step_id: randomUUID(), reasons: 'Referred after reading the finding.' };
    const lines = async (action: string): Promise<number> =>
      (
        await td.pool.query<{ n: number }>('SELECT count(*)::int AS n FROM audit_log_entries WHERE action = $1 AND resource_locator = $2', [
          action,
          `fraud_ban:${body.ban_id}`,
        ])
      ).rows[0]!.n;
    const bans = async () => (await td.pool.query('SELECT ban_id FROM fraud_register_bans WHERE finding_id = $1', [s.findingId])).rows;

    const deps = h.deps as { servicePool: pg.Pool };
    const real = deps.servicePool;
    deps.servicePool = failingAuditChainPool(real);
    let failed;
    try {
      failed = await refer(s.pa.client, s.a, s.findingId, body);
    } finally {
      deps.servicePool = real;
    }
    expect(failed.statusCode).toBe(500);
    expect(await bans()).toEqual([]); // ⛔ a referral without its line
    expect(await lines('admin_fraud_ban.referred')).toBe(0);

    expect((await refer(s.pa.client, s.a, s.findingId, body)).statusCode).toBe(201);
    expect(await bans()).toEqual([{ ban_id: body.ban_id }]);
    expect(await lines('admin_fraud_ban.referred')).toBe(1);
    expect(await lines('admin_fraud_ban.referred_rolled_back')).toBe(0);
    // On the chain only — ⛔ a second, post-commit line through the sink.
    expect(td.auditSink.events.filter((e) => e.type === 'admin_fraud_ban.referred')).toEqual([]);

    const replay = await refer(s.pa.client, s.a, s.findingId, body);
    expect(replay.statusCode).toBe(200);
    expect(await lines('admin_fraud_ban.referred')).toBe(1);
    expect(await lines('admin_fraud_ban.referred_rolled_back')).toBe(0);
  });

  it('6.22d-CR1-P6 — a REFUSED referral settles its chain line (intent + rolled_back), and nothing is referred', async () => {
    const s = await scenario();
    const body = { ban_id: randomUUID(), step_id: randomUUID(), reasons: 'Referred.' };
    const res = await refer(s.sa.client, s.a, s.findingId, body); // the derived super_admin ⇒ 409 actor_excluded
    expect(res.statusCode).toBe(409);
    const n = async (action: string) =>
      (await td.pool.query<{ n: number }>('SELECT count(*)::int AS n FROM audit_log_entries WHERE action = $1 AND resource_locator = $2', [action, `fraud_ban:${body.ban_id}`]))
        .rows[0]!.n;
    expect(await n('admin_fraud_ban.referred')).toBe(1);
    expect(await n('admin_fraud_ban.referred_rolled_back')).toBe(1);
    expect((await td.pool.query('SELECT 1 FROM fraud_register_bans WHERE ban_id = $1', [body.ban_id])).rows).toEqual([]);
  });

  // ── Impose (AC4) ────────────────────────────────────────────────────────────────────────────────

  it('PQ2 — the imposing act ends the member\'s own membership at once', async () => {
    const s = await scenario();
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    // Live sessions on both memberships.
    for (const [m, p] of [[s.memberA, s.a], [s.memberB, s.b]] as const) {
      await td.pool.query(
        `INSERT INTO member_refresh_tokens (member_id, pariwar_id, device_id, token_hash, expires_at) VALUES ($1, $2, 'dev-1', $3, now() + interval '30 days')`,
        [m, p, `hash-${randomUUID()}`],
      );
    }
    const before = queue.calls.length;
    const res = await impose(s.t1.client, s.a, banId);
    expect(res.statusCode).toBe(201);
    const out = res.json() as { memberships: Array<{ member_id: string; ended: boolean }> };
    expect(out.memberships.map((m) => [m.member_id, m.ended]).sort()).toEqual([[s.memberA, true], [s.memberB, true]].sort());

    for (const m of [s.memberA, s.memberB]) {
      const acts = await actionsOf(m);
      expect(acts.map((x) => x.action), m).toEqual(['suspend', 'terminate']);
      // TR2 — asserted DIRECTLY on each membership (⛔ inferred from a reader's tie-break).
      expect(acts[1]!.acted_at.getTime(), m).toBeGreaterThan(acts[0]!.acted_at.getTime());
      // The imposer is the actor on BOTH acts; the reserved ground (`-623` Q4 A).
      expect(acts.every((x) => x.actor_id === s.t1.userId && x.reason_code === 'financial-fraud'), m).toBe(true);
      expect((await eventsOf(m)).slice(-3), m).toEqual(['member.moderation.suspended', 'member.moderation.terminated', 'member.fraud_ban.imposed']);
      const live = await td.pool.query<{ n: number }>('SELECT count(*)::int AS n FROM member_refresh_tokens WHERE member_id = $1 AND revoked_at IS NULL', [m]);
      expect(live.rows[0]?.n, m).toBe(0);
    }
    // PQ6 A — B's moderation history carries the FIXED line, ⛔ the origin's reasons; A's carries the form's.
    const [, termB] = await actionsOf(s.memberB);
    expect(await decryptModerationRationaleSafe(termB!.decision_note_ciphertext, s.b, h.deps.encryption)).toEqual({ kind: 'ok', rationale: OTHER_PARIWAR_BAN_TEXTS.rationale });
    const [, termA] = await actionsOf(s.memberA);
    expect(await decryptModerationRationaleSafe(termA!.decision_note_ciphertext, s.a, h.deps.encryption)).toEqual({ kind: 'ok', rationale: 'The investigation found the member took part in a false death claim.' });

    // ONE notice per membership — the termination's (⛔ the suspension's).
    await new Promise((r) => setImmediate(r));
    const mine = queue.calls.slice(before);
    expect(mine.map((c) => [c.memberId, c.action, c.reasonCode]).sort()).toEqual(
      [[s.memberA, 'terminate', 'financial-fraud'], [s.memberB, 'terminate', 'financial-fraud']].sort(),
    );

    // AC10 (PQ6 A) — the OTHER Pariwar's Pariwar Admins are told: rows only for B (its one Pariwar Admin), ⛔ for the origin.
    const emails = async () =>
      (
        await td.pool.query<{ pariwar_id: string; recipient_user_id: string | null; outcome: string }>(
          'SELECT pariwar_id, recipient_user_id, outcome FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1 ORDER BY pariwar_id',
          [banId],
        )
      ).rows;
    expect(await emails()).toEqual([{ pariwar_id: s.b, recipient_user_id: s.paB.userId, outcome: 'due' }]);

    // A second impose is refused (already decided) and writes nothing — ⛔ a termination, ⛔ an email row.
    const again = await impose(s.t2.client, s.a, banId);
    expect(again.json()).toMatchObject({ error: { code: 'fraud_ban.already_decided' } });
    expect((await actionsOf(s.memberB)).length).toBe(2);
    expect(await emails()).toHaveLength(1);
  });

  it('DL4 — the referrer may not impose even holding trustee_panel (409 referrer); nothing is ended', async () => {
    const s = await scenario();
    await grant(h, s.pa.userId, s.a, 'trustee_panel');
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    const res = await impose(s.pa.client, s.a, banId);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: { code: 'fraud_ban.actor_excluded', details: { role_in_case: 'referrer' } } });
    expect(await actionsOf(s.memberA)).toEqual([]);
    expect(await actionsOf(s.memberB)).toEqual([]);
  });

  // ── Decline (AC5) ───────────────────────────────────────────────────────────────────────────────

  it('decline: a trustee declines (201) — ⛔ termination, ⛔ keys; the referrer holds no decline route (403)', async () => {
    const s = await scenario();
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    // The Pariwar Admin does not hold `member.impose_fraud_ban` ⇒ the decline route refuses before the handler.
    const byReferrer = await s.pa.client.inject({ method: 'POST', url: `${base(s.a)}/bans/${banId}/decline`, payload: { step_id: randomUUID(), reasons: 'x' } });
    expect(byReferrer.statusCode).toBe(403);
    const res = await decline(s.t1.client, s.a, banId);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ step: 'imposition_declined', status: 'declined' });
    expect(await actionsOf(s.memberA)).toEqual([]);
    expect((await td.pool.query('SELECT 1 FROM fraud_register_ban_keys WHERE ban_id = $1', [banId])).rows).toEqual([]);
  });

  // ── Lift (AC6) + the restore guard and the appeal (AC7) ────────────────────────────────────────

  it('AC7 — while the ban stands a trustee\'s restore is 409; the imposer is excluded from the appeal on BOTH acts; lift (⛔ by the imposer) then restore', async () => {
    const s = await scenario();
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    expect((await impose(s.t1.client, s.a, banId)).statusCode).toBe(201);

    // A restore while banned — the domain guard, mapped to 409 (the handler unchanged).
    await elevate(h, s.t2.client, 'member_moderation_restore');
    const restore = () =>
      s.t2.client.inject({ method: 'POST', url: `/api/v1/p/${s.a}/members/${s.memberA}/moderation/restore`, payload: { reason_code: 'moderation-error', rationale: 'Restored after the lift.' } });
    const refused = await restore();
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ error: { code: 'member_moderation.restore_refused_ban_stands', details: { ban_id: banId } } });

    // An appeal on EACH of the ban's acts is recordable, and the imposer is excluded from deciding it (the act's actor).
    const [suspendAct, terminateAct] = await actionsOf(s.memberA);
    void suspendAct;
    const actIds = (await td.pool.query<{ id: string }>('SELECT moderation_action_id AS id FROM member_moderation_actions WHERE member_id = $1 ORDER BY acted_at', [s.memberA])).rows.map((r) => r.id);
    void terminateAct;
    for (const actId of actIds) {
      const appealId = await inScope(s.a, async (sc) =>
        (
          await memberDomain.moderation.fileMemberModerationAppeal(sc.client, {
            memberId: ids.memberId(s.memberA), pariwarId: ids.pariwarId(s.a), moderationActionId: actId as never,
            groundsCiphertext: 'enc:v1:grounds', filedVia: 'portal', actorId: s.memberA, now: new Date(),
          })
        ).appealId,
      );
      const err = await inScope(s.a, (sc) =>
        memberDomain.moderation
          .decideMemberModerationAppeal(sc.client, {
            pariwarId: ids.pariwarId(s.a), appealId, outcome: 'allowed', reasonedOutcomeCiphertext: 'enc:v1:outcome',
            decidedByActorId: s.t1.userId, decidedByDisplay: 'Trustee One', now: new Date(),
          })
          .then(() => null, (e: unknown) => e),
      ).catch((e: unknown) => e);
      expect(err, actId).toBeInstanceOf(ModerationAppealAdjudicatorExcludedError);
    }

    // PQ7 A — the imposer may not lift; the Super Admin may.
    const byImposer = await lift(s.t1.client, s.a, banId);
    expect(byImposer.statusCode).toBe(403); // ⛔ the lift key at all (trustee_panel does not hold it)
    const lifted = await lift(s.sa.client, s.a, banId);
    expect(lifted.statusCode).toBe(201);
    for (const m of [s.memberA, s.memberB]) expect((await eventsOf(m)).at(-1), m).toBe('member.fraud_ban.lifted');
    // ⛔ restore by the lift itself.
    expect((await actionsOf(s.memberA)).at(-1)?.action).toBe('terminate');
    await elevate(h, s.t2.client, 'member_moderation_restore');
    expect((await restore()).statusCode).toBe(200);
  });

  // ── The register read (DL14, PQ6 A) ─────────────────────────────────────────────────────────────

  it('the register: the origin reads the reasons (audited, no-store) and may act; B sees the chain, ⛔ the reasons', async () => {
    const s = await scenario();
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    const t1View = await s.t1.client.inject({ method: 'GET', url: base(s.a) });
    expect(t1View.statusCode).toBe(200);
    expect(t1View.headers['cache-control']).toBe('no-store');
    const ban = (t1View.json() as { bans: Array<Json> }).bans.find((x) => x.ban_id === banId)!;
    expect(ban).toMatchObject({ is_origin: true, status: 'referred', allowed_action: 'impose_or_decline', subject_member_id: s.memberA });
    expect((ban.steps as Array<Json>)[0]).toMatchObject({ step: 'referred', reasons: { state: 'readable', value: 'Referred after reading the finding.' } });
    expect(td.auditSink.events.some((e) => e.type === 'admin_fraud_ban.register_read')).toBe(true);

    expect((await impose(s.t1.client, s.a, banId)).statusCode).toBe(201);
    const bView = await s.paB.client.inject({ method: 'GET', url: base(s.b) });
    expect(bView.statusCode).toBe(200);
    const inB = (bView.json() as { bans: Array<Json> }).bans.find((x) => x.ban_id === banId)!;
    expect(inB).toMatchObject({ is_origin: false, status: 'imposed', subject_member_id: null, finding_id: null, allowed_action: null });
    expect((inB.steps as Array<Json>).every((st) => st.reasons === undefined)).toBe(true);
    expect(inB.memberships).toEqual([{ member_id: s.memberB, pariwar_id: s.b }]);
  });

  it('AC4 — the impose form\'s facts: the origin\'s dwell days and a membership already suspended past ITS waiting period (only for a viewer who may impose)', async () => {
    const s = await scenario();
    for (const p of [s.a, s.b]) {
      // The RATIFIED 7 (⛔ a fabricated shorter duration) — the tests move the suspension back instead.
      await td.pool.query(
        `INSERT INTO clause_versions (clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
           VALUES ('niy.moderation.dwell', $1, 1, '2025-01-01T00:00:00+00:00'::timestamptz, $2::jsonb, 'pool')`,
        [p, JSON.stringify({ rule_code: 'MODERATION-DWELL', dwell_days: 7, provisional: true })],
      );
    }
    // B's membership was suspended (ordinarily) ten days ago.
    await td.pool.query(
      `INSERT INTO member_moderation_actions (pariwar_id, member_id, action, reason_code, decision_note_ciphertext, actor_id, actor_display, acted_at)
         VALUES ($1, $2, 'suspend', 'r7-contribution-discipline', 'enc:v1:test', $3, 'A Trustee', now() - interval '10 days')`,
      [s.b, s.memberB, randomUUID()],
    );
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    const forTrustee = (await s.t1.client.inject({ method: 'GET', url: base(s.a) })).json() as { bans: Array<Json> };
    expect(forTrustee.bans.find((x) => x.ban_id === banId)?.impose_context).toEqual({
      // B's membership is past ITS waiting period ⇒ named separately, and B skips no waiting period.
      waiting_periods: [{ pariwar_id: s.a, is_origin: true, dwell_days: 7 }],
      memberships_past_dwell: [{ member_id: s.memberB, pariwar_id: s.b }],
    });
    // The Pariwar Admin may not impose ⇒ ⛔ the facts.
    const forReferrer = (await s.pa.client.inject({ method: 'GET', url: base(s.a) })).json() as { bans: Array<Json> };
    expect(forReferrer.bans.find((x) => x.ban_id === banId)?.impose_context).toBeUndefined();
  });

  it('6.22d-CR1-P5 — each affected Pariwar\'s OWN dwell: A at 7 days, B at 14 (⛔ A\'s number for B); an unprovisioned Pariwar has none', async () => {
    const s = await scenario();
    const dwell = (p: string, days: number) =>
      td.pool.query(
        `INSERT INTO clause_versions (clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
           VALUES ('niy.moderation.dwell', $1, 1, '2025-01-01T00:00:00+00:00'::timestamptz, $2::jsonb, 'pool')`,
        [p, JSON.stringify({ rule_code: 'MODERATION-DWELL', dwell_days: days, provisional: true })],
      );
    await dwell(s.a, 7);
    await dwell(s.b, 14);
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    const view = (await s.t1.client.inject({ method: 'GET', url: base(s.a) })).json() as { bans: Array<Json> };
    expect(view.bans.find((x) => x.ban_id === banId)?.impose_context).toEqual({
      waiting_periods: [
        { pariwar_id: s.a, is_origin: true, dwell_days: 7 },
        { pariwar_id: s.b, is_origin: false, dwell_days: 14 },
      ],
      memberships_past_dwell: [],
    });

    // An unprovisioned B (another person, fresh Pariwars): its entry carries NO number.
    const u = await scenario();
    await dwell(u.a, 7);
    const banU = ((await refer(u.pa.client, u.a, u.findingId)).json() as { ban_id: string }).ban_id;
    const viewU = (await u.t1.client.inject({ method: 'GET', url: base(u.a) })).json() as { bans: Array<Json> };
    expect((viewU.bans.find((x) => x.ban_id === banU)?.impose_context as Json | undefined)?.waiting_periods).toEqual([
      { pariwar_id: u.a, is_origin: true, dwell_days: 7 },
      { pariwar_id: u.b, is_origin: false, dwell_days: null },
    ]);
  });

  // ── AC12 — the ordinary route refuses the reserved ground ──────────────────────────────────────

  it('AC12 — financial-fraud on the ordinary moderation route is 422 reason_reserved_for_fraud_ban, nothing written', async () => {
    const p = randomUUID();
    const memberId = await seedActiveMember(h.deps, p);
    const admin = await authenticate(h, { displayName: 'Trustee One' });
    await grant(h, admin.userId, p, 'pariwar_admin');
    await elevate(h, admin.client, 'member_moderation_suspend');
    const res = await admin.client.inject({
      method: 'POST',
      url: `/api/v1/p/${p}/members/${memberId}/moderation/suspend`,
      payload: { reason_code: 'financial-fraud', rationale: 'Recorded after review of the file.' },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({ error: { code: 'member_moderation.reason_reserved_for_fraud_ban' } });
    expect(await actionsOf(memberId)).toEqual([]);
  });
  // ── Code review round 2 (6.22d-CR2) ─────────────────────────────────────────────────────────────────

  const chainLines = async (action: string, banId: string): Promise<number> =>
    (await td.pool.query<{ n: number }>('SELECT count(*)::int AS n FROM audit_log_entries WHERE action = $1 AND resource_locator = $2', [action, `fraud_ban:${banId}`])).rows[0]!.n;

  /** A referred ban and (optionally) its imposition, as the scenario's people. */
  async function referredBan(s: Awaited<ReturnType<typeof scenario>>, impose_ = false): Promise<string> {
    const banId = ((await refer(s.pa.client, s.a, s.findingId)).json() as { ban_id: string }).ban_id;
    if (impose_) expect((await impose(s.t1.client, s.a, banId)).statusCode).toBe(201);
    return banId;
  }
  const declineWith = async (c: HarnessClient, p: string, banId: string, body: Json) => {
    await elevate(h, c, 'fraud_ban_impose');
    return c.inject({ method: 'POST', url: `${base(p)}/bans/${banId}/decline`, payload: body });
  };
  const liftWith = async (c: HarnessClient, p: string, banId: string, body: Json) => {
    await elevate(h, c, 'fraud_ban_lift');
    return c.inject({ method: 'POST', url: `${base(p)}/bans/${banId}/lift`, payload: body });
  };

  it('CR2-P5 — a failed audit write DECLINES nothing; the retry declines once with ONE chain line; a replay adds none; a refusal settles its line', async () => {
    const s = await scenario();
    const banId = await referredBan(s);
    const body = { step_id: randomUUID(), reasons: 'The finding does not support a ban.' };
    const stepsOf = async () => (await td.pool.query<{ step: string }>('SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at', [banId])).rows.map((r) => r.step);

    const deps = h.deps as { servicePool: pg.Pool };
    const real = deps.servicePool;
    deps.servicePool = failingAuditChainPool(real);
    let failed;
    try {
      failed = await declineWith(s.t1.client, s.a, banId, body);
    } finally {
      deps.servicePool = real;
    }
    expect(failed.statusCode).toBe(500);
    expect(await stepsOf()).toEqual(['referred']); // ⛔ a decline without its line
    expect(await chainLines('admin_fraud_ban.imposition_declined', banId)).toBe(0);

    expect((await declineWith(s.t1.client, s.a, banId, body)).statusCode).toBe(201);
    expect(await stepsOf()).toEqual(['referred', 'imposition_declined']);
    expect(await chainLines('admin_fraud_ban.imposition_declined', banId)).toBe(1);
    expect(await chainLines('admin_fraud_ban.imposition_declined_rolled_back', banId)).toBe(0);
    expect(td.auditSink.events.filter((e) => e.type === 'admin_fraud_ban.imposition_declined')).toEqual([]); // the chain only — ⛔ a second, post-commit line
    expect((await declineWith(s.t1.client, s.a, banId, body)).statusCode).toBe(200); // the replay
    expect(await chainLines('admin_fraud_ban.imposition_declined', banId)).toBe(1);

    // A REFUSED decline (the ban is already decided) settles its own line as rolled back.
    const refusedStep = randomUUID();
    const refused = await declineWith(s.t2.client, s.a, banId, { step_id: refusedStep, reasons: 'Again.' });
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ error: { code: 'fraud_ban.already_decided' } });
    expect(await chainLines('admin_fraud_ban.imposition_declined', banId)).toBe(2);
    expect(await chainLines('admin_fraud_ban.imposition_declined_rolled_back', banId)).toBe(1);
    expect(await stepsOf()).toEqual(['referred', 'imposition_declined']);
  });

  it('CR2-P5 — a failed audit write LIFTS nothing (no step, no marker on any stream); the retry lifts once with ONE chain line; a replay adds none', async () => {
    const s = await scenario();
    const banId = await referredBan(s, true);
    const body = { step_id: randomUUID(), reasons: 'Lifted after the appeal was allowed.' };
    const liftedEvents = async (m: string) => (await eventsOf(m)).filter((t) => t === 'member.fraud_ban.lifted').length;

    const deps = h.deps as { servicePool: pg.Pool };
    const real = deps.servicePool;
    deps.servicePool = failingAuditChainPool(real);
    let failed;
    try {
      failed = await liftWith(s.sa.client, s.a, banId, body);
    } finally {
      deps.servicePool = real;
    }
    expect(failed.statusCode).toBe(500);
    expect((await td.pool.query("SELECT 1 FROM fraud_register_ban_steps WHERE ban_id = $1 AND step = 'lifted'", [banId])).rows).toEqual([]);
    expect(await liftedEvents(s.memberA)).toBe(0);
    expect(await liftedEvents(s.memberB)).toBe(0);
    expect(await chainLines('admin_fraud_ban.lifted', banId)).toBe(0);

    expect((await liftWith(s.sa.client, s.a, banId, body)).statusCode).toBe(201);
    expect(await chainLines('admin_fraud_ban.lifted', banId)).toBe(1);
    expect(await liftedEvents(s.memberA)).toBe(1);
    expect(await liftedEvents(s.memberB)).toBe(1);
    expect((await liftWith(s.sa.client, s.a, banId, body)).statusCode).toBe(200);
    expect(await chainLines('admin_fraud_ban.lifted', banId)).toBe(1);
    expect(await chainLines('admin_fraud_ban.lifted_rolled_back', banId)).toBe(0);
  });

  it('CR2-P5 — a REFUSED lift (the ban was never imposed) settles its chain line: intent + rolled_back, nothing written', async () => {
    const s = await scenario();
    const banId = await referredBan(s);
    const res = await liftWith(s.sa.client, s.a, banId, { step_id: randomUUID(), reasons: 'Too early.' });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: { code: 'fraud_ban.not_imposed' } });
    expect(await chainLines('admin_fraud_ban.lifted', banId)).toBe(1);
    expect(await chainLines('admin_fraud_ban.lifted_rolled_back', banId)).toBe(1);
    expect((await td.pool.query("SELECT 1 FROM fraud_register_ban_steps WHERE ban_id = $1 AND step = 'lifted'", [banId])).rows).toEqual([]);
  });

  it('CR2-P16 / T1 — denials on every route: anonymous 401; no step-up on decline / lift 403; the wrong role on the GET 403; a TAMPERED non-human session is EXACTLY 404', async () => {
    const s = await scenario();
    const banId = await referredBan(s, true);
    const anon = makeClient(h.app);
    const stepBody = () => ({ step_id: randomUUID(), reasons: 'x' });
    for (const [method, url, payload] of [
      ['POST', `${base(s.a)}/bans/${banId}/impose`, imposeBody()],
      ['POST', `${base(s.a)}/bans/${banId}/decline`, stepBody()],
      ['POST', `${base(s.a)}/bans/${banId}/lift`, stepBody()],
      ['GET', base(s.a), undefined],
    ] as const) {
      expect((await anon.inject({ method, url, ...(payload ? { payload } : {}) })).statusCode, `${method} ${url}`).toBe(401);
    }
    // Without the step-up the keyed holder is refused before the handler (decline shares impose's context; lift has its own).
    const noDecline = await s.t2.client.inject({ method: 'POST', url: `${base(s.a)}/bans/${banId}/decline`, payload: { step_id: randomUUID(), reasons: 'x' } });
    expect(noDecline.statusCode).toBe(403);
    const noLift = await s.sa.client.inject({ method: 'POST', url: `${base(s.a)}/bans/${banId}/lift`, payload: { step_id: randomUUID(), reasons: 'x' } });
    expect(noLift.statusCode).toBe(403);
    // A role without `member.view_fraud_bans` cannot read the register.
    const nobody = await authenticate(h, { displayName: 'Nobody' });
    await grant(h, nobody.userId, s.a, 'helpline_operator');
    expect((await nobody.client.inject({ method: 'GET', url: base(s.a) })).statusCode).toBe(403);
    // POSITIVE CONTROL, then a tampered session: the super_admin (derived keys for every route) naming a non-human actor.
    const fresh = await authenticate(h, { displayName: 'Super Two' });
    await grant(h, fresh.userId, s.a, 'super_admin');
    await elevate(h, fresh.client, 'fraud_ban_impose');
    await elevate(h, fresh.client, 'fraud_ban_lift');
    expect((await fresh.client.inject({ method: 'GET', url: base(s.a) })).statusCode).toBe(200);
    await td.pool.query(`UPDATE admin_sessions SET sess = jsonb_set(sess, '{userId}', to_jsonb($1::text)) WHERE sess ->> 'userId' = $2`, [randomUUID(), fresh.userId]);
    for (const [method, url, payload] of [
      ['GET', base(s.a), undefined],
      ['POST', `${base(s.a)}/findings/${s.findingId}/refer`, { ban_id: randomUUID(), step_id: randomUUID(), reasons: 'x' }],
      ['POST', `${base(s.a)}/bans/${banId}/impose`, imposeBody()],
      ['POST', `${base(s.a)}/bans/${banId}/decline`, { step_id: randomUUID(), reasons: 'x' }],
      ['POST', `${base(s.a)}/bans/${banId}/lift`, { step_id: randomUUID(), reasons: 'x' }],
    ] as const) {
      const res = await fresh.client.inject({ method, url, ...(payload ? { payload } : {}) });
      expect(res.statusCode, `${method} ${url}`).toBe(404);
    }
    expect((await td.pool.query("SELECT 1 FROM fraud_register_ban_steps WHERE ban_id = $1 AND step IN ('imposition_declined', 'lifted')", [banId])).rows).toEqual([]);
  });

  it('CR2-P16 / T1 — a CROSS-PARIWAR impose / decline / lift: another Pariwar\'s trustee and Super Admin hold the keys, read the ban through its key, and still get ban_not_found', async () => {
    const s = await scenario();
    const banId = await referredBan(s, true); // imposed in A; a key names B (the member there)
    const tB = await authenticate(h, { displayName: 'Trustee B' });
    await grant(h, tB.userId, s.b, 'trustee_panel');
    const saB = await authenticate(h, { displayName: 'Super B' });
    await grant(h, saB.userId, s.b, 'super_admin');
    // B's register SHOWS the ban (the key names B) — so only the origin predicate stops the writers.
    const view = (await tB.client.inject({ method: 'GET', url: base(s.b) })).json() as { bans: Array<Json> };
    expect(view.bans.some((x) => x.ban_id === banId && x.is_origin === false)).toBe(true);
    for (const res of [
      await impose(tB.client, s.b, banId),
      await declineWith(tB.client, s.b, banId, { step_id: randomUUID(), reasons: 'x' }),
      await liftWith(saB.client, s.b, banId, { step_id: randomUUID(), reasons: 'x' }),
    ]) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ error: { code: 'fraud_ban.ban_not_found' } });
    }
    expect((await td.pool.query("SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at", [banId])).rows.map((r) => r.step)).toEqual(['referred', 'imposed']);
  });

  it('CR2-P16 / T5 — an account with NO display name is refused on every ban write with admin.display_name_missing (409), nothing written', async () => {
    const s = await scenario();
    const banId = await referredBan(s);
    const nameless = await authenticate(h, { displayName: null });
    await grant(h, nameless.userId, s.a, 'pariwar_admin');
    await grant(h, nameless.userId, s.a, 'trustee_panel');
    await grant(h, nameless.userId, s.a, 'super_admin');
    const results = [
      await refer(nameless.client, s.a, randomUUID(), {}),
      await impose(nameless.client, s.a, banId),
      await declineWith(nameless.client, s.a, banId, { step_id: randomUUID(), reasons: 'x' }),
      await liftWith(nameless.client, s.a, banId, { step_id: randomUUID(), reasons: 'x' }),
    ];
    for (const res of results) {
      expect(res.statusCode).toBe(409);
      expect(res.json()).toMatchObject({ error: { code: 'admin.display_name_missing' } });
    }
    expect((await td.pool.query('SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1', [banId])).rows.map((r) => r.step)).toEqual(['referred']);
  });

  it('CR2-P19 — another Pariwar\'s admin sees ⛔ WHO acted (no `actor_display` on any step); the origin still does', async () => {
    const s = await scenario();
    const banId = await referredBan(s, true);
    const inB = ((await s.paB.client.inject({ method: 'GET', url: base(s.b) })).json() as { bans: Array<{ ban_id: string; steps: Array<Json> }> }).bans.find((x) => x.ban_id === banId)!;
    expect(inB.steps).toHaveLength(2);
    for (const st of inB.steps) expect('actor_display' in st, JSON.stringify(st)).toBe(false);
    const inA = ((await s.t1.client.inject({ method: 'GET', url: base(s.a) })).json() as { bans: Array<{ ban_id: string; steps: Array<Json> }> }).bans.find((x) => x.ban_id === banId)!;
    expect(inA.steps.map((st) => st.actor_display)).toEqual(['Pariwar Admin A', 'Trustee One']);
  });

  it('CR2-P8 — a step the server would refuse is not OFFERED: the referrer holding trustee_panel sees no Impose / Decline; the imposer holding the lift key sees no Lift; PQ7 — only the imposer may not lift', async () => {
    const s = await scenario();
    await grant(h, s.pa.userId, s.a, 'trustee_panel'); // the referrer also a trustee
    await grant(h, s.t1.userId, s.a, 'super_admin'); // the imposer also the Super Admin
    const banId = await referredBan(s);
    const actionFor = async (c: HarnessClient): Promise<unknown> =>
      ((await c.inject({ method: 'GET', url: base(s.a) })).json() as { bans: Array<Json> }).bans.find((x) => x.ban_id === banId)!.allowed_action;
    expect(await actionFor(s.pa.client)).toBeNull(); // the referrer
    expect(await actionFor(s.t1.client)).toBe('impose_or_decline');
    expect(await actionFor(s.t2.client)).toBe('impose_or_decline');
    expect((await impose(s.t1.client, s.a, banId)).statusCode).toBe(201);
    expect(await actionFor(s.t1.client)).toBeNull(); // the imposer, though a Super Admin
    expect(await actionFor(s.sa.client)).toBe('lift'); // another Super Admin
    // PQ7 A — the server agrees: the imposer's lift is a 409 actor_excluded 'imposer'; another Super Admin's succeeds.
    const byImposer = await liftWith(s.t1.client, s.a, banId, { step_id: randomUUID(), reasons: 'Self-lift.' });
    expect(byImposer.statusCode).toBe(409);
    expect(byImposer.json()).toMatchObject({ error: { code: 'fraud_ban.actor_excluded', details: { role_in_case: 'imposer' } } });
    expect((await liftWith(s.sa.client, s.a, banId, { step_id: randomUUID(), reasons: 'Lifted.' })).statusCode).toBe(201);
  });
  it('⭐ CR3-P2 — the offer follows the OFFICE and the exclusions: a derived Super Admin is offered neither Impose nor Refer; the flagger may not refer, the finder may not decide', async () => {
    // The investigation's two people are REAL staff users here (a bare uuid could not hold the offices a mutant needs to be caught).
    const flaggerU = await authenticate(h, { displayName: 'Flagger Admin' });
    const finderU = await authenticate(h, { displayName: 'Finder Trustee' });
    const s = await scenario({ operator: flaggerU.userId, finder: finderU.userId });
    await grant(h, flaggerU.userId, s.a, 'pariwar_admin'); // the flagger also a Pariwar Admin
    await grant(h, finderU.userId, s.a, 'trustee_panel'); // the finder also a trustee
    await grant(h, finderU.userId, s.a, 'pariwar_admin'); // …and a Pariwar Admin (to read the awaiting row as one)
    const awaitingFor = async (c: HarnessClient): Promise<boolean | undefined> =>
      ((await c.inject({ method: 'GET', url: base(s.a) })).json() as { awaiting_referral: Array<{ finding_id: string; can_refer: boolean }> }).awaiting_referral.find((f) => f.finding_id === s.findingId)?.can_refer;
    // A Pariwar Admin who took no part may refer; the flagger and the finder may not; the derived super_admin is no Pariwar Admin here.
    expect(await awaitingFor(s.pa.client)).toBe(true);
    expect(await awaitingFor(flaggerU.client)).toBe(false);
    expect(await awaitingFor(finderU.client)).toBe(false);
    expect(await awaitingFor(s.sa.client)).toBe(false);

    const banId = await referredBan(s);
    const actionFor = async (c: HarnessClient): Promise<unknown> =>
      ((await c.inject({ method: 'GET', url: base(s.a) })).json() as { bans: Array<Json> }).bans.find((x) => x.ban_id === banId)!.allowed_action;
    expect(await actionFor(s.t1.client)).toBe('impose_or_decline');
    expect(await actionFor(finderU.client)).toBeNull(); // the finder, though a trustee
    expect(await actionFor(s.sa.client)).toBeNull(); // the derived super_admin: the KEY, ⛔ the office
    // …and the server agrees, so the offer is not a lie in the other direction.
    const bySuper = await impose(s.sa.client, s.a, banId);
    expect(bySuper.statusCode).toBe(409);
    expect(bySuper.json()).toMatchObject({ error: { details: { role_in_case: 'not_trustee' } } });
    const byFinder = await impose(finderU.client, s.a, banId);
    expect(byFinder.statusCode).toBe(409);
    expect(byFinder.json()).toMatchObject({ error: { details: { role_in_case: 'finder' } } });
  });

  it('CR3-P6 — a decline / lift for a ban that does not exist HERE (an unknown id, another Pariwar\'s) writes ⛔ an audit line, and still answers ban_not_found', async () => {
    const s = await scenario();
    const banId = await referredBan(s, true);
    const unknown = randomUUID();
    const tB = await authenticate(h, { displayName: 'Trustee B' });
    await grant(h, tB.userId, s.b, 'trustee_panel');
    const saB = await authenticate(h, { displayName: 'Super B' });
    await grant(h, saB.userId, s.b, 'super_admin');
    for (const res of [
      await declineWith(s.t1.client, s.a, unknown, { step_id: randomUUID(), reasons: 'x' }),
      await liftWith(s.sa.client, s.a, unknown, { step_id: randomUUID(), reasons: 'x' }),
      await declineWith(tB.client, s.b, banId, { step_id: randomUUID(), reasons: 'x' }), // A's ban, from B (a key names B)
      await liftWith(saB.client, s.b, banId, { step_id: randomUUID(), reasons: 'x' }),
    ]) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ error: { code: 'fraud_ban.ban_not_found' } });
    }
    for (const id of [unknown, banId]) {
      for (const a of ['imposition_declined', 'imposition_declined_rolled_back', 'lifted', 'lifted_rolled_back']) {
        expect(await chainLines(`admin_fraud_ban.${a}`, id), `${a} for ${id}`).toBe(0);
      }
    }
  });
});
