// Story 11b.5b — a named relative's own name removed from the memorial's family list through the helpline, through the REAL HTTP
// stack (Task 5; AC2, AC3, AC4, AC5, AC6; `-428` PQ2 B / PC1 A, `-431` KL14, `-574` KR1–KR10, `-575` Q1 A / Q2 A / Q3 A).
// Every list goes in through the real Send and the real review; the operator is a real `helpline_operator` session and passes the
// real admin step-up `memorial_takedown_kinship_removal`; every reader is the real route (the public page, the drive view, the
// member view, the review detail). ⚠ ⛔ Never in `takedown.spec.ts` — it pins the EXACT set of `memorial.takedown.%` actions.
// Names are obviously synthetic (`-398` MA2). Live DB only — skips when DATABASE_URL is unset. A fresh Pariwar per world.

import { createHash, randomUUID } from 'node:crypto';

import { MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT, MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT } from '@twt/contracts';
import { canonicalJsonStringify, ids, member as memberDomain } from '@twt/domain';
import { isolateMemorialBidi } from '@twt/ui';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { encryptMemorialField } from '../../../src/modules/memorial/memorial-crypto.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { hasDatabase, type TestApp } from '../_setup.js';
import {
  createReviewHarness,
  handover,
  memberInject,
  rows,
  seedMemorialWorld,
  send,
  sendFields,
  type Json,
  type MemorialWorld,
  type Part,
  type ReviewHarness,
  type StaffClient,
} from '../memorial/_fixture.js';

const A = { relation: 'son', name: 'परीक्षा-पुत्र एक' } as const;
const W = { relation: 'wife', name: 'परीक्षा-पत्नी' } as const;
// A name holding a bidi control — matched by code points, ⛔ never normalised (Trap 6).
const B = { relation: 'son', name: 'परीक्षा-पुत्र ‮दो' } as const;
const LIST = [A, W, B];

const kinshipPart = (value: unknown): Part => ({ kind: 'field', name: 'kinship', value: JSON.stringify(value) });

describe.skipIf(!hasDatabase)('Story 11b.5b — the kinship removal through the real routes (live DB)', { timeout: 60000 }, () => {
  let h: ReviewHarness;
  let t: TestApp;
  beforeAll(async () => {
    h = await createReviewHarness();
    t = h.t;
  });
  afterAll(async () => {
    await h.close();
  });

  const base = (w: MemorialWorld) => `/api/v1/p/${w.pariwarId}/memorial-takedowns`;
  const code = (r: { json: () => unknown }) => (r.json() as { error?: { code?: string } }).error?.code;

  async function world(): Promise<MemorialWorld> {
    const w = await seedMemorialWorld(t);
    await handover(t, w);
    return w;
  }
  async function sendList(w: MemorialWorld, list: readonly object[]): Promise<string> {
    const r = await send(t, w, [...sendFields(), kinshipPart(list)]);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    return r.body.submissionId as string;
  }
  async function decide(w: MemorialWorld, id: string, payload: object = { action: 'approved' }): Promise<void> {
    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    const d = await panel.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/memorial-reviews/${id}/decision`, payload });
    expect(d.statusCode, d.body).toBe(200);
  }
  async function approvedWorld(list: readonly object[] = LIST, decision?: object): Promise<{ w: MemorialWorld; id: string }> {
    const w = await world();
    const id = await sendList(w, list);
    await decide(w, id, decision);
    return { w, id };
  }
  async function elevate(c: StaffClient, actionContext: string): Promise<void> {
    const req = await c.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext } });
    expect(req.statusCode, req.body).toBe(200);
    const ver = await c.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: t.adminStepUpDelivery.last?.code as string } });
    expect(ver.statusCode, ver.body).toBe(200);
  }
  async function operator(w: MemorialWorld, opts: { elevated?: boolean } = {}): Promise<StaffClient> {
    const op = await h.staff(w.pariwarId, 'helpline_operator', 'Helpline Operator');
    if (opts.elevated !== false) await elevate(op, MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT);
    return op;
  }
  const remove = (c: StaffClient, w: MemorialWorld, shownSubmissionId: string, index: number, over: object = {}, headers: Record<string, string> = {}) =>
    c.inject({
      method: 'POST',
      url: `${base(w)}/drives/${w.poolId}/kinship-removals`,
      payload: { shownSubmissionId, index, callerAskedForOwnName: true, ...over },
      headers,
    });
  const driveView = async (c: StaffClient, w: MemorialWorld) => {
    const r = await c.inject({ method: 'GET', url: `${base(w)}/drives/${w.poolId}` });
    expect(r.statusCode, r.body).toBe(200);
    return r.json() as Json & { shown: (Json & { kinship: unknown; kinshipEntries: unknown }) | null };
  };
  const page = async (w: MemorialWorld) => {
    const [p] = await rows<{ public_token: string }>(t, `SELECT public_token FROM pools WHERE pool_id = $1`, [w.poolId]);
    const r = await t.app.inject({ method: 'GET', url: `/api/v1/p/${w.pariwarId}/public-pages/sahyog-vivran/${p!.public_token}` });
    expect(r.statusCode, r.body).toBe(200);
    return { raw: r.body, memorial: (r.json() as { drive: { familyMemorial: (Json & { kinship: unknown }) | null } }).drive.familyMemorial };
  };
  const markers = (w: MemorialWorld) =>
    rows<{ submission_id: string; entry_index: number }>(t, `SELECT submission_id, entry_index FROM memorial_kinship_removals WHERE pool_id = $1 ORDER BY entry_index`, [w.poolId]);
  const memberView = async (w: MemorialWorld) =>
    (await memberInject(t, 'GET', '/api/v1/member/memorial', { token: w.token })).body.memorial as Json & {
      kinshipRemovedOnRequest: unknown;
      kinshipRemovedFromHead: unknown;
      kinshipRemovedUnavailable: unknown;
    };
  const reviewDetail = async (w: MemorialWorld, id: string) => {
    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    const r = await panel.inject({ method: 'GET', url: `/api/v1/p/${w.pariwarId}/memorial-reviews/${id}` });
    expect(r.statusCode, r.body).toBe(200);
    return r.json() as { chain: (Json & { kinship: Json[] | null })[]; withdrawApprovalTargetId: string | null };
  };
  async function withdrawApproval(w: MemorialWorld, id: string): Promise<void> {
    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    const r = await panel.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/memorial-reviews/${id}/withdraw-approval`, payload: { reasonCode: 'against_the_law' } });
    expect(r.statusCode, r.body).toBe(200);
  }
  async function takeDown(w: MemorialWorld, shownSubmissionId: string): Promise<void> {
    const op = await operator(w, { elevated: false });
    const rec = await op.inject({
      method: 'POST',
      url: `${base(w)}/drives/${w.poolId}/requests`,
      payload: { calledBack: true, firstContactAt: new Date(Date.now() - 3600_000).toISOString(), shownSubmissionId },
    });
    expect(rec.statusCode, rec.body).toBe(201);
    await elevate(op, MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT);
    const d = await op.inject({ method: 'POST', url: `${base(w)}/requests/${(rec.json() as { requestId: string }).requestId}/outcome`, payload: { outcome: 'taken_down' } });
    expect(d.statusCode, d.body).toBe(200);
  }

  it('⭐⭐ AC2 / AC3 / AC7 — the drive lists the visible entries with positions; ONE marker per act; the page, the wire and the helpline rows are byte-identical to a list that never named the person', async () => {
    const { w, id } = await approvedWorld();
    const op = await operator(w);
    const before = await driveView(op, w);
    expect(before.shown!.kinshipEntries).toEqual([
      { index: 0, ...A },
      { index: 1, ...W },
      { index: 2, ...B },
    ]);
    expect(JSON.stringify(before.shown!.kinshipEntries)).not.toContain('inPhoto');

    const sinkBefore = t.auditSink.events.length;
    const r = await remove(op, w, id, 2);
    expect(r.statusCode, r.body).toBe(201);
    expect(r.json()).toEqual({ removalId: expect.any(String), carried: 0 });
    expect(await markers(w)).toEqual([{ submission_id: id, entry_index: 2 }]);

    // The audit: ONE chain intent, hash of pool + version + position — ⛔ no name, ⛔ no relation; ⛔ no emit line (Trap 9).
    const intents = await rows<{ request_payload_hash: string; resource_locator: string }>(
      t,
      `SELECT request_payload_hash, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'memorial.takedown.kinship_remove'`,
      [w.pariwarId],
    );
    expect(intents).toHaveLength(1);
    expect(intents[0]!.resource_locator).toBe(`memorial-pool:${w.poolId}`);
    expect(intents[0]!.request_payload_hash).toBe(
      createHash('sha256').update(canonicalJsonStringify({ pool_id: w.poolId, shown_submission_id: id, index: 2 })).digest('hex'),
    );
    // Review P8 — the pin is the WHOLE slice: ⛔ no emit line of ANY type from the removal (a filter on `kinship` let an
    // `emitAuthAudit('memorial.takedown.…')` through). The read lines are earlier (`driveView` above the mark).
    // The ONE line allowed is `scope.change` — the scope middleware's, emitted for EVERY request into a Pariwar (⛔ the removal's);
    // ⛔ any other type, `memorial.takedown.*` included, is an emit the removal must not make (Trap 9).
    const emitted = t.auditSink.events.slice(sinkBefore).filter((e) => e.type !== 'scope.change');
    expect(emitted).toEqual([]);
    // Round 2 (R2-8; review P8 had dropped this): ⛔ no NAME in ANY line of the slice — `scope.change` INCLUDED, which the filter
    // above lets through. The one word every fixture name shares, and each whole name (the bidi control is matched as typed).
    const slice = JSON.stringify(t.auditSink.events.slice(sinkBefore));
    expect(slice).not.toContain('परीक्षा');
    for (const e of LIST) expect(slice, e.name).not.toContain(e.name);

    // AC3 — ⛔ no trace: the wire equals that of a submission which listed only `wife W, son A` (INTERLEAVED input — the grouping decides).
    const control = await approvedWorld([W, A]);
    const removed = await page(w);
    const never = await page(control.w);
    expect(removed.memorial!.kinship).toEqual(never.memorial!.kinship);
    expect(removed.memorial).toEqual(never.memorial);
    expect(Object.keys(removed.memorial!).sort()).toEqual(['kinship', 'photo', 'words']);
    expect(removed.raw).not.toContain('‮दो');
    for (const leak of ['removed', 'Removed', 'kinshipRemoved', 'entry_index', 'entryIndex']) expect(removed.raw).not.toContain(leak);

    // AC3 — the helpline rows are the page's rows (one helper); the entries lose position 2 only.
    const after = await driveView(op, w);
    expect(after.shown!.kinship).toEqual(removed.memorial!.kinship);
    expect(after.shown!.kinshipEntries).toEqual([
      { index: 0, ...A },
      { index: 1, ...W },
    ]);

    // AC2 — the removal's step-up does ⛔ not open the take-down's outcome (two contexts, two acts).
    const rec = await op.inject({
      method: 'POST',
      url: `${base(w)}/drives/${w.poolId}/requests`,
      payload: { calledBack: true, firstContactAt: new Date(Date.now() - 3600_000).toISOString(), shownSubmissionId: id },
    });
    expect(rec.statusCode, rec.body).toBe(201);
    const td = await op.inject({ method: 'POST', url: `${base(w)}/requests/${(rec.json() as { requestId: string }).requestId}/outcome`, payload: { outcome: 'taken_down' } });
    expect(td.statusCode).toBe(403);
    expect(code(td)).toBe('auth.step_up_required');
  });

  it('AC2 — refused, writing ⛔ no row: no step-up; a step-up for the TAKE-DOWN only; ⛔ no memorial.takedown; the attestation absent / false; an extra key', async () => {
    const { w, id } = await approvedWorld();
    const plain = await operator(w, { elevated: false });
    const none = await remove(plain, w, id, 0);
    expect(none.statusCode).toBe(403);
    expect(code(none)).toBe('auth.step_up_required');
    await elevate(plain, MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT);
    const wrongContext = await remove(plain, w, id, 0);
    expect(wrongContext.statusCode).toBe(403);
    expect(code(wrongContext)).toBe('auth.step_up_required');

    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    await elevate(panel, MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT);
    expect((await remove(panel, w, id, 0)).statusCode).toBe(403);

    const op = await operator(w);
    expect((await remove(op, w, id, 0, { callerAskedForOwnName: false })).statusCode).toBe(400);
    const absent = await op.inject({ method: 'POST', url: `${base(w)}/drives/${w.poolId}/kinship-removals`, payload: { shownSubmissionId: id, index: 0 } });
    expect(absent.statusCode).toBe(400);
    expect((await remove(op, w, id, 0, { callerName: 'someone' })).statusCode).toBe(400);
    expect((await remove(op, w, id, -1)).statusCode).toBe(400);
    expect(await markers(w)).toEqual([]);
  });

  it('AC2 — `409 kinship_entry_not_shown` for an index out of range, left out by the review, or already removed; `409 shown_changed` for another version — ⛔ no row', async () => {
    const { w, id } = await approvedWorld(LIST, { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] });
    const op = await operator(w);
    for (const index of [3, 19, 1]) {
      const r = await remove(op, w, id, index);
      expect(r.statusCode, `index ${index}`).toBe(409);
      expect(code(r)).toBe('memorial_takedown.kinship_entry_not_shown');
    }
    const changed = await remove(op, w, randomUUID(), 0);
    expect(changed.statusCode).toBe(409);
    expect(code(changed)).toBe('memorial_takedown.shown_changed');
    expect(await markers(w)).toEqual([]);
    expect((await remove(op, w, id, 0)).statusCode).toBe(201);
    const again = await remove(op, w, id, 0);
    expect(again.statusCode).toBe(409);
    expect(code(again)).toBe('memorial_takedown.kinship_entry_not_shown');
    expect(await markers(w)).toEqual([{ submission_id: id, entry_index: 0 }]);
    // AC3 — a removal AND a review omission on the same version: both are left out.
    expect((await page(w)).memorial!.kinship).toEqual([{ relation: 'son', names: [isolateMemorialBidi(B.name)] }]);
  });

  it('AC2 — `404 not_found` when nothing is shown (after a take-down) and when the deceased is erased', async () => {
    const one = await approvedWorld();
    await takeDown(one.w, one.id);
    const op = await operator(one.w);
    const gone = await remove(op, one.w, one.id, 0);
    expect(gone.statusCode).toBe(404);
    expect(code(gone)).toBe('memorial_takedown.not_found');

    const two = await approvedWorld();
    const scopeTx = await openScopeTx(t.deps, two.w.pariwarId);
    let ok = false;
    try {
      await memberDomain.anonymizeMember(scopeTx.tx, t.deps.encryption, { memberId: ids.memberId(two.w.memberId), pariwarId: ids.pariwarId(two.w.pariwarId) });
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId: ids.memberId(two.w.memberId),
        pariwarId: ids.pariwarId(two.w.pariwarId),
        eventType: 'member.rtbf_anonymized',
        actorId: two.w.memberId,
        payload: { from_state: 'pending-fee', to_state: 'anonymized', trigger: 'rtbf_request', actor: 'member' },
      });
      ok = true;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
    const op2 = await operator(two.w);
    const erased = await remove(op2, two.w, two.id, 0);
    expect(erased.statusCode).toBe(404);
    expect(code(erased)).toBe('memorial_takedown.not_found');
    expect(await markers(one.w)).toEqual([]);
    expect(await markers(two.w)).toEqual([]);
  });

  it.each([
    ['the erasure sentinel', async (w: MemorialWorld) => encryptMemorialField(memberDomain.ANONYMIZED_SENTINEL, w.pariwarId, t.deps.encryption)],
    ['unparsable JSON', async (w: MemorialWorld) => encryptMemorialField('[{"relation":', w.pariwarId, t.deps.encryption)],
    ['a schema failure', async (w: MemorialWorld) => encryptMemorialField('[{"relation":"uncle","name":"x"}]', w.pariwarId, t.deps.encryption)],
  ])('AC2 (review P13) — %s in the SHOWN list: `404 not_found` (KL10 — the whole memorial is off the page), ⛔ no marker, ⛔ no audit line', async (_why, cipher) => {
    const { w, id } = await approvedWorld();
    const op = await operator(w);
    await rows(t, `UPDATE memorial_submissions SET kinship_ciphertext = $2 WHERE submission_id = $1`, [id, await cipher(w)]);
    const r = await remove(op, w, id, 0);
    expect(r.statusCode, r.body).toBe(404);
    expect(code(r)).toBe('memorial_takedown.not_found');
    expect(await markers(w)).toEqual([]);
    // The refusal is thrown BEFORE `withCompensatingAudit` — ⛔ not even an intent line.
    const lines = await rows<{ n: string }>(t, `SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'memorial.takedown.kinship_remove%'`, [w.pariwarId]);
    expect(lines[0]!.n).toBe('0');
  });

  it('AC2 (review P13) — a decrypt FAULT is a fault (`500`), ⛔ never swallowed into "no list" and refused as `409 kinship_entry_not_shown`; ⛔ no marker, ⛔ no audit line', async () => {
    const { w, id } = await approvedWorld();
    const op = await operator(w);
    await rows(t, `UPDATE memorial_submissions SET kinship_ciphertext = 'enc:v1:not-an-envelope' WHERE submission_id = $1`, [id]);
    const r = await remove(op, w, id, 0);
    expect(r.statusCode, r.body).toBe(500);
    expect(code(r)).not.toBe('memorial_takedown.kinship_entry_not_shown');
    expect(await markers(w)).toEqual([]);
    const lines = await rows<{ n: string }>(t, `SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'memorial.takedown.kinship_remove%'`, [w.pariwarId]);
    expect(lines[0]!.n).toBe('0');
  });

  it('AC2 (review P13) — a REFUSAL inside the write leaves its intent line AND its `_rolled_back` line; a success leaves ONE intent and no rollback of its own (ADR-0030)', async () => {
    const { w, id } = await approvedWorld();
    const op = await operator(w);
    const counts = () =>
      rows<{ action: string; n: string }>(
        t,
        `SELECT action, count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'memorial.takedown.kinship_remove%' GROUP BY action ORDER BY action`,
        [w.pariwarId],
      );
    const refused = await remove(op, w, id, 19);
    expect(refused.statusCode, refused.body).toBe(409);
    expect(code(refused)).toBe('memorial_takedown.kinship_entry_not_shown');
    expect(await counts()).toEqual([
      { action: 'memorial.takedown.kinship_remove', n: '1' },
      { action: 'memorial.takedown.kinship_remove_rolled_back', n: '1' },
    ]);
    expect((await remove(op, w, id, 0)).statusCode).toBe(201);
    expect(await counts()).toEqual([
      { action: 'memorial.takedown.kinship_remove', n: '2' },
      { action: 'memorial.takedown.kinship_remove_rolled_back', n: '1' },
    ]);
  });

  it('AC2 — the index is IN the idempotency namespace: the same key AND index replays the first result; the same key with another index is a new act', async () => {
    const { w, id } = await approvedWorld();
    const op = await operator(w);
    const key = { 'idempotency-key': `k-${randomUUID()}` };
    const first = await remove(op, w, id, 0, {}, key);
    expect(first.statusCode, first.body).toBe(201);
    const replay = await remove(op, w, id, 0, {}, key);
    expect(replay.statusCode).toBe(201);
    expect(replay.json()).toEqual(first.json());
    const other = await remove(op, w, id, 2, {}, key);
    expect(other.statusCode, other.body).toBe(201);
    expect((other.json() as { removalId: string }).removalId).not.toBe((first.json() as { removalId: string }).removalId);
    expect(await markers(w)).toEqual([
      { submission_id: id, entry_index: 0 },
      { submission_id: id, entry_index: 2 },
    ]);
  });

  it('AC2 (review P7) — the VERSION the operator looked at is IN the namespace too: the same key AND index on ANOTHER shown version is a new act, ⛔ not a replay of the old 201', async () => {
    // ⚠ A clean `approved` head refuses a newer send (`11b.5b-KD4`): v1 is approved WITH an omission, as the other multi-version legs.
    const { w, id: v1 } = await approvedWorld(LIST, { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] });
    const op = await operator(w);
    const key = { 'idempotency-key': `k-${randomUUID()}` };
    const first = await remove(op, w, v1, 0, {}, key);
    expect(first.statusCode, first.body).toBe(201);
    // The family sends again and the Trust approves it: v2 is what the page shows now, and the operator reloaded the drive.
    const v2 = await sendList(w, LIST);
    await decide(w, v2);
    const second = await remove(op, w, v2, 0, {}, key);
    expect(second.statusCode, second.body).toBe(201);
    expect((second.json() as { removalId: string }).removalId).not.toBe((first.json() as { removalId: string }).removalId);
    expect((await markers(w)).map((m) => m.submission_id).sort()).toEqual([v1, v2].sort());
    // The same key, index AND version is still the idempotent replay (the control: the namespace did not simply stop replaying).
    const replay = await remove(op, w, v2, 0, {}, key);
    expect(replay.statusCode).toBe(201);
    expect(replay.json()).toEqual(second.json());
    expect(await markers(w)).toHaveLength(2);
  });

  it('AC2 (review P9) — the marker carries the OPERATOR\'s own id and display-name snapshot (⛔ not an email); a nameless operator is blocked fail-closed, ⛔ no row', async () => {
    const { w, id } = await approvedWorld();
    const op = await operator(w);
    const [grant] = await rows<{ user_id: string }>(t, `SELECT user_id FROM role_grants WHERE pariwar_id = $1 AND role = 'helpline_operator'`, [w.pariwarId]);
    expect(grant).toBeDefined();
    expect((await remove(op, w, id, 0)).statusCode).toBe(201);
    const stored = await rows<{ actor_id: string; actor_display: string }>(
      t,
      `SELECT actor_id, actor_display FROM memorial_kinship_removals WHERE pool_id = $1`,
      [w.poolId],
    );
    expect(stored).toEqual([{ actor_id: grant!.user_id, actor_display: 'Helpline Operator' }]);
    // The audit intent names the same actor.
    const intent = await rows<{ actor_id: string }>(
      t,
      `SELECT actor_id FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'memorial.takedown.kinship_remove'`,
      [w.pariwarId],
    );
    expect(intent).toEqual([{ actor_id: grant!.user_id }]);
    // A display name taken away: 409 `admin.display_name_missing` BEFORE anything is written (the shared helper's fail-closed rule).
    await rows(t, `UPDATE users SET display_name = NULL WHERE id = $1`, [grant!.user_id]);
    const blocked = await remove(op, w, id, 2);
    expect(blocked.statusCode, blocked.body).toBe(409);
    expect(code(blocked)).toBe('admin.display_name_missing');
    expect(await markers(w)).toEqual([{ submission_id: id, entry_index: 0 }]);
  });

  it('AC2 — one entry per act: a list naming the same person twice keeps the second entry on the page and in the drive view', async () => {
    const { w, id } = await approvedWorld([A, B, W, B]);
    const op = await operator(w);
    expect((await remove(op, w, id, 1)).statusCode).toBe(201);
    expect((await driveView(op, w)).shown!.kinshipEntries).toEqual([
      { index: 0, ...A },
      { index: 2, ...W },
      { index: 3, ...B },
    ]);
    expect((await page(w)).memorial!.kinship).toEqual(expect.arrayContaining([{ relation: 'son', names: [A.name, isolateMemorialBidi(B.name)] }]));
  });

  it('AC3 — removing EVERY visible entry leaves the memorial with an empty list (⛔ not the memorial itself)', async () => {
    const { w, id } = await approvedWorld([A, W]);
    const op = await operator(w);
    for (const i of [0, 1]) expect((await remove(op, w, id, i)).statusCode).toBe(201);
    const p = await page(w);
    expect(p.memorial).not.toBeNull();
    expect(p.memorial!.kinship).toEqual([]);
    expect((p.memorial!.words as unknown[]).length).toBeGreaterThan(0);
  });

  describe('AC5 — the family is told (KR7) and "Start from the list I sent" cannot revive the name (KR8)', () => {
    it('the shown version IS the head: K-1\'s entries, the head\'s positions; nothing else changes', async () => {
      const { w, id } = await approvedWorld();
      const op = await operator(w);
      expect((await remove(op, w, id, 2)).statusCode).toBe(201);
      const v = await memberView(w);
      expect(v.kinshipRemovedOnRequest).toEqual([{ relation: B.relation, name: B.name }]);
      expect(v.kinshipRemovedFromHead).toEqual([2]);
      expect(v.kinshipRemovedUnavailable).toBe(false);
      expect(v.kinship).toEqual(LIST); // the list as SENT is unchanged — a marker, ⛔ never a splice
      expect(v.reasonCode).toBeNull();
    });

    it('head ≠ shown (v1 approved with a removal, v2 with the Trust): the view still reports v1\'s removal; v2 carries ⛔ no marker of its own', async () => {
      const { w, id } = await approvedWorld(LIST, { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] });
      const op = await operator(w);
      expect((await remove(op, w, id, 2)).statusCode).toBe(201);
      await sendList(w, LIST);
      const v = await memberView(w);
      expect(v.memorialState).toBe('with_the_trust');
      expect(v.earlierApprovalStands).toBe(true);
      expect(v.kinshipRemovedOnRequest).toEqual([{ relation: B.relation, name: B.name }]);
      expect(v.kinshipRemovedFromHead).toEqual([]);

      // KR7 — the SHOWN list unreadable while the head is another version: only the removal lines blank.
      await rows(t, `UPDATE memorial_submissions SET kinship_ciphertext = 'enc:v1:not-an-envelope' WHERE submission_id = $1`, [id]);
      const u = await memberView(w);
      expect(u.kinshipRemovedOnRequest).toEqual([]);
      expect(u.kinshipRemovedUnavailable).toBe(true);
      expect(u.unavailable).toBeNull();
      expect(u.body).not.toBeNull();
      expect(u.canWithdraw).toBe(true);
    });

    it('KR7 (review P12) — the SHOWN list decrypted when it is ⛔ not the head is ONE more field, counted in `memorial.member.read`', async () => {
      const count = async (w: MemorialWorld): Promise<number> => {
        const before = t.auditSink.events.length;
        await memberView(w);
        const lines = t.auditSink.events.slice(before).filter((e) => e.type === 'memorial.member.read');
        expect(lines).toHaveLength(1);
        return (lines[0]!.context as { fields_decrypted: number }).fields_decrypted;
      };
      // Shown IS the head: the list is the one the view already decrypted — nothing extra.
      // ⚠ Both worlds approve WITH an omission: a clean `approved` head refuses the newer send the second world makes (`11b.5b-KD4`),
      // and the same decision keeps the two counts comparable.
      const withOmission = { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] };
      const one = await approvedWorld(LIST, withOmission);
      expect((await remove(await operator(one.w), one.w, one.id, 2)).statusCode).toBe(201);
      const asHead = await count(one.w);
      // Shown is v1, the head is a pending v2 with the same fields: v1's list is decrypted ONCE MORE.
      const two = await approvedWorld(LIST, withOmission);
      expect((await remove(await operator(two.w), two.w, two.id, 2)).statusCode).toBe(201);
      await sendList(two.w, LIST);
      expect(await count(two.w)).toBe(asHead + 1);
    });

    it.each([
      ['a helpline take-down', 'take_down'],
      ['a Trust withdraw-approval', 'withdraw_approval'],
    ] as const)('after %s nothing is shown — K-1\'s list is `[]` — while the head\'s removed position still reaches "Start from the list I sent"', async (_n, how) => {
      const { w, id } = await approvedWorld();
      const op = await operator(w);
      expect((await remove(op, w, id, 2)).statusCode).toBe(201);
      if (how === 'take_down') await takeDown(w, id);
      else await withdrawApproval(w, id);
      const v = await memberView(w);
      expect(v.kinshipRemovedOnRequest).toEqual([]);
      expect(v.kinshipRemovedFromHead).toEqual([2]);
      expect(v.canSend).toBe(true);
    });
  });

  describe('AC4 / AC6 — the reviewer is told (KR9; `-575` Q1 A, Q2 A)', () => {
    it('a later version naming the person again: K-3\'s row + `sameAsRemoved`; the carrying version\'s `kinshipRemovedHere`; ⛔ no banner on a version with ⛔ no earlier removal', async () => {
      const { w, id: v1 } = await approvedWorld(LIST, { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] });
      const op = await operator(w);
      expect((await remove(op, w, v1, 2)).statusCode).toBe(201);
      const v2 = await sendList(w, [W, B, A]);
      const d = await reviewDetail(w, v2);
      expect(d.chain[0]!.kinshipRemovedOnRequest).toEqual([]);
      expect(d.chain[0]!.kinshipRemovedHere).toEqual([2]);
      expect(d.chain[1]!.kinshipRemovedOnRequest).toEqual([{ relation: B.relation, name: B.name, removedAt: expect.any(String), fromSubmissionId: v1 }]);
      expect(d.chain[1]!.kinship!.map((e) => e.sameAsRemoved)).toEqual([false, true, false]);
      expect(d.chain[1]!.kinshipRemovedHere).toEqual([]);
    });

    it('the withdraw-approval target warns of names the returning version still shows (K-13); after the withdrawal the page shows v1 WITH the name (the ratified cost)', async () => {
      const { w, id: v1 } = await approvedWorld(LIST, { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] });
      const op = await operator(w);
      expect((await remove(op, w, v1, 2)).statusCode).toBe(201); // B is off v1 by v1's own marker
      const v2 = await sendList(w, LIST);
      await decide(w, v2);
      expect((await remove(op, w, v2, 0)).statusCode).toBe(201); // A off v2 — v1 still lists A
      expect((await remove(op, w, v2, 2)).statusCode).toBe(201); // B off v2 — v1 hides B already
      const d = await reviewDetail(w, v2);
      expect(d.withdrawApprovalTargetId).toBe(v2);
      expect(d.chain[1]!.kinshipReturnsOnFallback).toEqual([{ relation: A.relation, name: A.name }]);
      expect(d.chain[0]!.kinshipReturnsOnFallback).toEqual([]);
      await withdrawApproval(w, v2);
      const p = await page(w);
      expect(p.memorial!.kinship).toEqual([{ relation: 'son', names: [A.name] }]);
      expect(await markers(w)).toEqual([
        { submission_id: v2, entry_index: 0 },
        { submission_id: v1, entry_index: 2 },
        { submission_id: v2, entry_index: 2 },
      ]);
    });

    it('⛔ no warning when no older approval would return', async () => {
      const { w, id } = await approvedWorld();
      const op = await operator(w);
      expect((await remove(op, w, id, 0)).statusCode).toBe(201);
      const d = await reviewDetail(w, id);
      expect(d.chain[0]!.kinshipReturnsOnFallback).toEqual([]);
    });
  });

  // ⭐ Code review R3-9 (P25 / R2-6 / R3-6) — the HANDLER's wiring of the two incomplete flags, ON THE WIRE. The pure function's
  // unit legs cannot see `listUnreadable: kinshipUnreadable[i]` or the two picked fields: hard-code either and every unit leg stays
  // green while an unreadable list LOOKS like a clean read (the fail-open P25 exists to prevent). Here a list is really corrupted in
  // the DB and the Trust's review detail is read through the real route.
  describe('R3-9 — an unreadable list is flagged on the wire, per cause (`kinshipRemovalsIncomplete` / `kinshipReturnsIncomplete`)', () => {
    const OMIT = { action: 'approved_with_omissions', kinshipLeftOut: [{ index: 1, reason: 'identifies_a_child' }] };
    const corrupt = (id: string) => rows(t, `UPDATE memorial_submissions SET kinship_ciphertext = 'enc:v1:not-an-envelope' WHERE submission_id = $1`, [id]);
    const flags = (d: Awaited<ReturnType<typeof reviewDetail>>) => ({
      removals: d.chain.map((c) => c.kinshipRemovalsIncomplete),
      returns: d.chain.map((c) => c.kinshipReturnsIncomplete),
    });

    it('the OLDER version carrying a removal is unreadable ⇒ the NEWER version\'s card flag is true; ⛔ the returns flag on any version; the unreadable version\'s own card is ⛔ flagged', async () => {
      const { w, id: v1 } = await approvedWorld(LIST, OMIT);
      const op = await operator(w);
      expect((await remove(op, w, v1, 2)).statusCode).toBe(201);
      const v2 = await sendList(w, [W, B, A]); // pending: the withdraw target stays v1, so ⛔ nothing would come back
      await corrupt(v1);
      const d = await reviewDetail(w, v2);
      expect(d.chain[0]!.kinship).toBeNull();
      expect(flags(d)).toEqual({ removals: [false, true], returns: [false, false] });
    });

    it('the RETURNING version is unreadable while a newer version holds a removal ⇒ the TARGET\'s returns flag is true; ⛔ the card flag', async () => {
      const { w, id: v1 } = await approvedWorld(LIST, OMIT);
      const v2 = await sendList(w, LIST);
      await decide(w, v2);
      const op = await operator(w);
      expect((await remove(op, w, v2, 0)).statusCode).toBe(201);
      await corrupt(v1);
      const d = await reviewDetail(w, v2);
      expect(d.withdrawApprovalTargetId).toBe(v2);
      expect(d.chain[1]!.kinshipReturnsOnFallback).toEqual([]);
      expect(flags(d)).toEqual({ removals: [false, false], returns: [false, true] });
    });

    it('control — the returning version simply has NO list (a pre-11b.5a memorial) ⇒ ⛔ flagged: nothing is unreadable and nothing can come back', async () => {
      const w = await world();
      const sent = await send(t, w, sendFields());
      expect(sent.status, JSON.stringify(sent.body)).toBe(201);
      const v1 = sent.body.submissionId as string;
      await decide(w, v1, { action: 'approved_with_omissions', omissions: [{ field: 'body', start: 0, end: 3, reason: 'against_the_law' }] });
      const v2 = await sendList(w, LIST);
      await decide(w, v2);
      const op = await operator(w);
      expect((await remove(op, w, v2, 0)).statusCode).toBe(201);
      const d = await reviewDetail(w, v2);
      expect(d.chain[0]!.kinship).toBeNull();
      expect(d.chain[1]!.kinshipReturnsOnFallback).toEqual([]);
      expect(flags(d)).toEqual({ removals: [false, false], returns: [false, false] });
    });

    it('control — every list readable ⇒ both flags false on every version', async () => {
      const { w, id: v1 } = await approvedWorld(LIST, OMIT);
      const op = await operator(w);
      expect((await remove(op, w, v1, 2)).statusCode).toBe(201);
      const v2 = await sendList(w, [W, B, A]);
      const d = await reviewDetail(w, v2);
      expect(flags(d)).toEqual({ removals: [false, false], returns: [false, false] });
    });
  });
});
