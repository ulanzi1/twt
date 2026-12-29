// Story 13.9 (F28, F29, TR10) — the two jobs' statements, run by a login shaped as production's (BYPASSRLS, `IN ROLE twt_service`, no superuser).
// Every other leg connects as a superuser, which holds every privilege: a grant 0265 forgot would be red only in production, on every tick.
// Per-test ROLLBACK, so the cross-Pariwar statements see other files' committed rows and touch none for good.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import * as drafts from '../../../src/registration-draft/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { expectSqlRejected } from '../field-worker/_fixtures.js';
import { enterAppScope, PARIWAR_A as A, PARIWAR_B as B, seedRoleGrant } from '../_helpers.js';
import { activeWorker, ageDraft, draftRow, signedInPerson, start, stop, textIs } from './_fixtures.js';

async function becomeJobsLogin(client: pg.PoolClient): Promise<void> {
  const login = `jobs_like_${randomUUID().slice(0, 8)}`;
  await client.query('RESET ROLE');
  await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_service`); // gone with the test's transaction
  await client.query(`SET LOCAL ROLE ${login}`);
}

/** Drafts of two Pariwars, each with its text due. */
async function twoPariwars(client: pg.PoolClient) {
  const made = [];
  for (const p of [A, B] as const) {
    const worker = await activeWorker(client, p);
    await enterAppScope(client, p);
    made.push({ pariwarId: p, worker, ...(await start(client, p, worker)) });
    await client.query('RESET ROLE');
  }
  return made;
}

describe.skipIf(!hasDatabase)('registration drafts — the jobs login (per-test ROLLBACK)', { timeout: 30_000 }, () => {
  setupLiveDb();
  const c = () => getTx().client;

  it('the text sweep: claims, re-reads the draft under its lock, reads the worker’s name, settles, releases, lapses', async () => {
    const [one] = await twoPariwars(c());
    // First in the queue, whatever other files hold.
    await c().query(`UPDATE registration_draft_sms_sends SET outcome = 'error', detail = 'exhausted:expired' WHERE outcome = 'due' AND draft_id <> $1`, [one!.draft.draftId]);
    await becomeJobsLogin(c());
    const claimed = (await drafts.claimNextRegistrationDraftSms(c(), { claimToken: 't1' }))!;
    expect(claimed).toMatchObject({ draftId: one!.draft.draftId, fieldWorkerId: one!.worker, pariwarId: A, attemptCount: 1 });
    // ⛔ `toBeNull`: the two-connection file commits due rows of its own while this runs. A claimed row is never claimed again.
    expect((await drafts.claimNextRegistrationDraftSms(c(), { claimToken: 't2' }))?.sendId).not.toBe(claimed.sendId);
    const row = { ...claimed, claimToken: 't1' };
    expect(await drafts.claimedDraftStillWaiting(c(), row)).toEqual({ kind: 'waiting', mobileCiphertext: expect.any(String) as string, workerNameCiphertext: 'enc:v1:seed-name' });
    expect(await drafts.claimedDraftStillWaiting(c(), { ...row, claimToken: 'someone else' })).toEqual({ kind: 'moved_on' });
    expect(await drafts.releaseRegistrationDraftSms(c(), { ...row, detail: 'api_unavailable:kms' })).toBe(true);
    await expect(drafts.releaseRegistrationDraftSms(c(), { ...row, detail: 'exhausted:outcome_unknown' })).rejects.toThrow(/does not prove/);
    expect(await drafts.lapseRegistrationDraftSms(c(), { maxAgeMs: -1000 })).toContainEqual({ sendId: claimed.sendId, pariwarId: A, detail: 'exhausted:expired' });
    // At most once: a finished row never moves again.
    expect(await drafts.settleRegistrationDraftSms(c(), { ...row, outcome: 'accepted', detail: null, providerMessageId: 'm' })).toBe(false);
  });

  it.each(['gone', 'expired', 'accepted', 'stopped'])('a draft that is %s when it is re-read: the row ends `skipped_draft_gone`, nothing is sent', async (how) => {
    const [one] = await twoPariwars(c());
    const { draftId } = one!.draft;
    await textIs(c(), draftId, 'attempting');
    await enterAppScope(c(), A);
    if (how === 'gone') await drafts.removeRegistrationDrafts(bindScopedDb(c()), A, [draftId]);
    if (how === 'expired') await ageDraft(c(), draftId, 721);
    if (how === 'accepted') await drafts.acceptRegistrationDraft(c(), { pariwarId: A, memberId: await signedInPerson(c(), A, one!.number) });
    if (how === 'stopped') await stop(c(), { pariwarId: A, fieldWorkerId: one!.worker, draftId });
    await becomeJobsLogin(c());
    const { rows } = await c().query<{ send_id: string }>('SELECT send_id FROM registration_draft_sms_sends WHERE draft_id = $1', [draftId]);
    expect(await drafts.claimedDraftStillWaiting(c(), { pariwarId: A, sendId: rows[0]!.send_id, draftId, fieldWorkerId: one!.worker, claimToken: 'test' })).toEqual({ kind: 'gone' });
    const after = await c().query('SELECT outcome FROM registration_draft_sms_sends WHERE draft_id = $1', [draftId]);
    expect(after.rows).toEqual([{ outcome: 'skipped_draft_gone' }]);
  });

  it('a worker suspended after starting still has the text sent (QE9)', async () => {
    const [one] = await twoPariwars(c());
    await textIs(c(), one!.draft.draftId, 'attempting');
    await c().query("SET LOCAL app.field_worker_state_writer = 'on'");
    await c().query(`UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review', state_event_version = 4 WHERE field_worker_id = $1`, [one!.worker]);
    await becomeJobsLogin(c());
    const { rows } = await c().query<{ send_id: string }>('SELECT send_id FROM registration_draft_sms_sends WHERE draft_id = $1', [one!.draft.draftId]);
    expect(
      await drafts.claimedDraftStillWaiting(c(), { pariwarId: A, sendId: rows[0]!.send_id, draftId: one!.draft.draftId, fieldWorkerId: one!.worker, claimToken: 'test' }),
    ).toMatchObject({ kind: 'waiting' });
  });

  it('the hourly job: drafts and refusals past their date go, in every Pariwar; the rest stay', async () => {
    const [a, b] = await twoPariwars(c());
    const worker = await activeWorker(c(), A);
    await enterAppScope(c(), A);
    const young = await start(c(), A, worker);
    const refused = await start(c(), A, a!.worker);
    await c().query('RESET ROLE');
    await seedRoleGrant(getTx().tx, A, { role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: A });
    await enterAppScope(c(), A);
    // An accepted draft expires too (TR11).
    await drafts.acceptRegistrationDraft(c(), { pariwarId: A, memberId: await signedInPerson(c(), A, a!.number) });
    await drafts.refuseRegistrationDraft(c(), { pariwarId: A, memberId: await signedInPerson(c(), A, refused.number) }, () => Promise.resolve(null));
    for (const d of [a!, b!]) await ageDraft(c(), d.draft.draftId, 721);
    await ageDraft(c(), young.draft.draftId, 719);
    await becomeJobsLogin(c());
    expect(await drafts.purgeExpiredRefusals(c())).toBe(0);
    const due = await drafts.expiredRegistrationDrafts(c(), 1000);
    expect(due.map((d) => d.draftId)).toEqual(expect.arrayContaining([a!.draft.draftId, b!.draft.draftId]));
    expect(due.map((d) => d.draftId)).not.toContain(young.draft.draftId);
    for (const d of [a!, b!]) expect(await drafts.removeRegistrationDrafts(bindScopedDb(c()), d.pariwarId, [d.draft.draftId])).toEqual([d.draft.draftId]);
    expect(await draftRow(c(), young.draft.draftId)).not.toBeNull();
    await c().query('RESET ROLE');
    await c().query('UPDATE registration_draft_refusals SET delete_after = now() WHERE draft_id = $1', [refused.draft.draftId]);
    await becomeJobsLogin(c());
    expect(await drafts.purgeExpiredRefusals(c())).toBeGreaterThanOrEqual(1);
  });

  it('holds nothing more: no insert, no other column, no number or state of a worker', async () => {
    const [one] = await twoPariwars(c());
    await becomeJobsLogin(c());
    const id = [one!.draft.draftId];
    for (const [sql, params] of [
      ["UPDATE registration_drafts SET person_name_ciphertext = 'x' WHERE draft_id = $1", id],
      ["UPDATE registration_drafts SET expires_at = now() WHERE draft_id = $1", id],
      ['UPDATE registration_draft_sms_sends SET draft_id = gen_random_uuid() WHERE draft_id = $1', id],
      ['DELETE FROM registration_draft_sms_sends WHERE draft_id = $1', id],
      ['UPDATE registration_draft_refusals SET delete_after = now() WHERE draft_id = $1', id],
      ['SELECT mobile_ciphertext FROM field_workers WHERE field_worker_id = $1', [one!.worker]],
      ['SELECT current_state FROM field_workers WHERE field_worker_id = $1', [one!.worker]],
      ['SELECT 1 FROM member_attribution_disowned WHERE pariwar_id = $1', [A]],
    ] as const) {
      await expectSqlRejected(c(), sql, [...params], '42501');
    }
  });
});
