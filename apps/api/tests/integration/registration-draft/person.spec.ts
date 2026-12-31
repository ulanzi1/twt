// Story 13.9 — the person's own routes, Submit, and the officer's press (AC6–AC9, AC11, AC13, AC14; I3, I4, I12, I16, I19, I20). Live DB,
// own-committing, real sign-ins and a real officer session.

import { randomUUID } from 'node:crypto';

import { ids, registrationDraft as drafts } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { enterLockIn } from '../../../src/modules/vyawastha-shulk/enter-lock-in.js';
import { hasDatabase } from '../_setup.js';
import { codeOf, draftHarness, type DraftHarness, MINE, mobileNumber, type Person, personName, START, type Worker } from './_harness.js';

describe.skipIf(!hasDatabase)('Story 13.9 — the person reviews a registration (live DB)', { timeout: 60_000 }, () => {
  let d: DraftHarness;
  let officer: Awaited<ReturnType<DraftHarness['h']['actor']>>;
  const DISTRICT = `District ${randomUUID()}`;
  beforeAll(async () => {
    d = await draftHarness();
    officer = await d.h.actor(d.pariwarId, 'district_admin', 'district', DISTRICT);
    await d.h.listDistrict(d.pariwarId, DISTRICT);
  }, 60_000);
  afterAll(async () => d.cleanup(), 60_000);

  const mine = (p: Person) => d.call('GET', MINE, p.token);
  const act = (p: Person, what: 'accept' | 'not-me' | 'dismiss') => d.call('POST', `${MINE}/${what}`, p.token, {}, null);
  const saveAs = (w: Worker, id: string, section: string, body: unknown) => d.call('PUT', `${START}/${id}/${section}`, w.token, body);
  const recorded = async (p: Person) =>
    (await d.pool.query<{ code: string; disowned: boolean }>(
      `SELECT a.attribution_source AS code, m.attribution_id IS NOT NULL AS disowned
         FROM member_attribution a LEFT JOIN member_attribution_disowned m USING (attribution_id) WHERE a.member_id = $1`,
      [p.memberId],
    )).rows;

  /** A draft with every section filled, and the person signed in. */
  async function filled(o: { district?: string } = {}) {
    const w = await d.worker({ district: o.district ?? DISTRICT });
    const mobile = mobileNumber();
    const name = personName();
    const draftId = (await d.start(w, { mobile, name })).body.draftId as string;
    await saveAs(w, draftId, 'details', { personName: name, dateOfBirth: '1980-02-29' });
    await saveAs(w, draftId, 'workplace', { choice: 'retired', district: DISTRICT, startedOn: '2020-01-31' });
    await saveAs(w, draftId, 'designation', { designation: 'Head Teacher' });
    await saveAs(w, draftId, 'nominees', { nominees: [{ name: 'Ravi Kumar', relationship: 'son', mobile: '9876543210' }] });
    return { w, mobile, name, draftId, p: await d.person(mobile) };
  }

  it('undecided: who, when, the name typed, which sections, who would be told; no contents. Then Continue gives the contents and records the worker', async () => {
    const { w, name, draftId, p } = await filled();
    const before = await mine(p);
    expect(before.headers['cache-control']).toBe('no-store');
    expect(before.body).toEqual({
      status: 'undecided',
      workerName: w.name,
      personName: name,
      startedAt: expect.any(String) as string,
      expiresAt: expect.any(String) as string,
      sections: { details: true, workplace: true, designation: true, nominees: true, pan_card: false, aadhaar_masked: false, selfie: false },
      otherCodeRecorded: false,
      told: 'district_admin',
    });
    for (const secret of ['1980-02-29', 'Head Teacher', 'Ravi Kumar', '9876543210']) expect(before.raw).not.toContain(secret);
    expect(await recorded(p)).toEqual([]); // reading credits nobody (TR1)

    expect((await act(p, 'accept')).body).toEqual({ result: 'accepted' });
    expect((await act(p, 'accept')).body).toEqual({ result: 'accepted' });
    expect(await recorded(p)).toEqual([{ code: w.code, disowned: false }]);
    expect((await mine(p)).body).toEqual({
      status: 'accepted',
      workerName: w.name,
      expiresAt: before.body.expiresAt,
      contents: {
        personName: name,
        dateOfBirth: '1980-02-29',
        workplace: { request: { choice: 'retired', district: DISTRICT, startedOn: '2020-01-31' }, summary: null },
        designation: 'Head Teacher',
        nominees: [{ name: 'Ravi Kumar', relationship: 'son', mobile: '9876543210' }],
        photos: [],
      },
      workerCodeRecorded: true,
      told: 'district_admin',
    });
    // One line a read, one a decision; no consent was recorded by any of it (I3).
    expect((await d.auditLines(`field_worker/${w.id}/registration_draft/${draftId}`)).filter((l) => l.action === 'registration_draft.read')).toHaveLength(2);
    expect(d.h.td.auditSink.ofType('registration_draft.accepted').filter((e) => e.resourceLocator?.includes(draftId))).toHaveLength(1);
    expect(d.h.td.auditSink.ofType('member_attribution.captured').filter((e) => e.actorId === p.memberId)).toHaveLength(1);
    expect((await d.pool.query('SELECT 1 FROM consent_records WHERE subject_id = $1', [p.memberId])).rowCount).toBe(0);
    // From now on it is the person's: the worker can neither change nor stop it.
    for (const r of [await saveAs(w, draftId, 'designation', { designation: 'Clerk' }), await d.call('POST', `${START}/${draftId}/stop`, w.token, {})]) {
      expect([r.status, codeOf(r)]).toEqual([409, 'registration_draft.already_accepted']);
    }
  });

  it('nobody else’s: a person with no draft, one whose draft expired, and a worker’s token', async () => {
    expect((await mine(await d.person(mobileNumber()))).body).toEqual({ status: 'none' });
    const { p, draftId, w } = await filled();
    await d.expire(draftId);
    expect((await mine(p)).body).toEqual({ status: 'none' });
    expect((await act(p, 'accept')).body).toEqual({ result: 'nothing_to_accept' });
    expect((await act(p, 'not-me')).body).toEqual({ result: 'nothing_to_delete' });
    expect((await d.call('GET', MINE, w.token)).status).toBe(401);
  });

  it('works while the switch is off: it stops new drafts only (TR9)', async () => {
    const { p } = await filled();
    d.config.registrationDraftsEnabled = false;
    try {
      expect((await mine(p)).body.status).toBe('undecided');
      expect((await act(p, 'not-me')).body).toEqual({ result: 'deleted' });
    } finally {
      d.config.registrationDraftsEnabled = true;
    }
  });

  it('Continue keeps another worker’s code already recorded, and succeeds with a code nobody holds: nothing is recorded, the draft is accepted', async () => {
    const a = await filled();
    const typed = await d.worker();
    expect((await d.call('POST', '/api/v1/member/signup/assisted-code', a.p.token, { code: typed.code })).status).toBe(201);
    expect((await mine(a.p)).body.otherCodeRecorded).toBe(true);
    expect((await act(a.p, 'accept')).body).toEqual({ result: 'accepted' });
    expect(await recorded(a.p)).toEqual([{ code: typed.code, disowned: false }]);
    expect((await mine(a.p)).body.workerCodeRecorded).toBe(false);

    const b = await filled();
    // The code was given out AFTER the moment it is looked up for: nobody held it then (TR19).
    const c = await d.pool.connect();
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    await c.query(`UPDATE field_worker_attribution_codes SET allocated_at = now() + interval '1 hour' WHERE field_worker_id = $1`, [b.w.id]);
    await c.query('COMMIT');
    c.release();
    expect((await act(b.p, 'accept')).body).toEqual({ result: 'accepted' });
    expect(await recorded(b.p)).toEqual([]);
    expect((await mine(b.p)).body.status).toBe('accepted');
  });

  it('a section the person has sent themselves is not offered again (AC9)', async () => {
    const { p } = await filled();
    await act(p, 'accept');
    const posted = await d.call('POST', '/api/v1/member/life-events/designation', p.token, { designation: 'Principal' });
    expect(posted.status, posted.raw).toBe(200);
    const contents = (await mine(p)).body.contents as Record<string, unknown>;
    expect(contents.designation).toBeNull();
    expect(contents.workplace).not.toBeNull();
  });

  it('a listed workplace comes with its summary; once delisted, with none', async () => {
    const { p, w, draftId } = await filled();
    const id = randomUUID();
    await d.pool.query(`INSERT INTO workplaces (workplace_id, pariwar_id, kind, name, district, status, source, created_by_actor_id) VALUES ($1, $2, 'school', 'Made Up School', $3, 'listed', 'staff', gen_random_uuid())`, [id, d.pariwarId, DISTRICT]);
    expect((await saveAs(w, draftId, 'workplace', { choice: 'workplace', workplaceId: id, startedOn: '2015-06-01' })).status).toBe(200);
    await act(p, 'accept');
    const workplace = async () => ((await mine(p)).body.contents as { workplace: { summary: unknown } }).workplace;
    expect((await workplace()).summary).toMatchObject({ workplaceId: id, name: 'Made Up School', district: DISTRICT });
    await d.pool.query(`UPDATE workplaces SET status = 'delisted' WHERE workplace_id = $1`, [id]);
    expect(await workplace()).toEqual({ request: { choice: 'workplace', workplaceId: id, startedOn: '2015-06-01' }, summary: null });
  });

  /** The person's own acts on a draft, as handed to the audit sink: each names the person, the draft and the worker, by id. */
  function expectActs(draftId: string, w: Worker, p: Person, types: string[]): void {
    // By the person, ⛔ by the draft: a line written for a press that found nothing would name no draft.
    const about = d.h.td.auditSink.events.filter((e) => e.actorId === p.memberId && e.type.startsWith('registration_draft.'));
    expect(about.map((e) => e.type)).toEqual(types);
    for (const e of about) {
      expect(e).toMatchObject({ actorId: p.memberId, pariwarId: d.pariwarId, resourceLocator: `registration_draft:${draftId}:field_worker:${w.id}` });
      // The stored row keeps a locator only of this shape; any other is silently replaced.
      expect(e.resourceLocator).toMatch(/^[a-z0-9][a-z0-9:_.-]{0,127}$/);
    }
  }

  it('"This wasn’t me" after Continue: the draft goes, the code is disowned, the worker sees neither the draft nor the person, the officer is told', async () => {
    const { w, name, mobile, draftId, p } = await filled();
    await act(p, 'accept');
    expect((await act(p, 'not-me')).body).toEqual({ result: 'deleted' });
    expect((await act(p, 'not-me')).body).toEqual({ result: 'nothing_to_delete' });
    // One line for each act that did something: the second press, which found nothing, writes none.
    expectActs(draftId, w, p, ['registration_draft.accepted', 'registration_draft.refused']);
    expect((await mine(p)).body).toEqual({ status: 'none' });
    expect(await recorded(p)).toEqual([{ code: w.code, disowned: true }]);
    expect((await d.call('GET', START, w.token)).body.items).toEqual([]);

    // Sealed values only, and nowhere else: no notice, answer kept for a repeat, audit line or log holds the name or the number.
    for (const secret of [name, mobile]) {
      const { rows } = await d.pool.query(
        `SELECT 1 FROM idempotency_keys WHERE result::text LIKE $1 UNION ALL SELECT 1 FROM audit_log_entries a WHERE a::text LIKE $1
         UNION ALL SELECT 1 FROM field_worker_notices n WHERE n::text LIKE $1 UNION ALL SELECT 1 FROM registration_draft_refusals r WHERE r::text LIKE $1`,
        [`%${secret}%`],
      );
      expect(rows).toEqual([]);
      expect(d.h.logs()).not.toContain(secret);
    }

    // The officer: the list says what happened and names nobody; one press gives the name and the number, with one audit line.
    const listed = await d.h.notices(officer.client, d.pariwarId);
    expect(listed.statusCode, listed.body).toBe(200);
    const notice = (JSON.parse(listed.body) as { items: { notice_id: string; kind: string; field_worker_id: string }[] }).items.find((n) => n.field_worker_id === w.id)!;
    expect(notice.kind).toBe('registration_not_recognised');
    expect(listed.body).not.toContain(name);
    const press = (id: string, who = officer.client) => who.inject({ method: 'POST', url: `/api/v1/p/${d.pariwarId}/field-workers/notices/${id}/person`, payload: {} });
    const shown = await press(notice.notice_id);
    expect(shown.statusCode, shown.body).toBe(200);
    expect(shown.headers['cache-control']).toBe('no-store');
    expect(JSON.parse(shown.body)).toEqual({ status: 'kept', typedName: name, mobile: `+91${mobile}` });
    expect(await d.auditLines(`registration_draft/${draftId}/notice/%`)).toEqual([
      expect.objectContaining({ action: 'registration_draft.refusal_person_read', actor_id: officer.userId, actor_role: 'district_admin' }),
    ]);

    // Another officer of the same district was told nothing of THIS one; the recipient without the role; past the date.
    const other = await d.h.actor(d.pariwarId, 'pariwar_admin', 'pariwar', d.pariwarId);
    const notTheirs = await press(notice.notice_id, other.client);
    expect([notTheirs.statusCode, JSON.parse(notTheirs.body).error.code]).toEqual([404, 'registration_draft.refusal_not_found']);
    await d.pool.query('UPDATE registration_draft_refusals SET delete_after = now() WHERE draft_id = $1', [draftId]);
    expect(JSON.parse((await press(notice.notice_id)).body)).toEqual({ status: 'no_longer_kept' });
    await d.h.addGrant(officer.userId, d.pariwarId, 'district_admin', 'district', 'Elsewhere');
    await d.pool.query(`DELETE FROM role_grants WHERE user_id = $1 AND scope_value = $2`, [officer.userId, DISTRICT]);
    try {
      const lost = await press(notice.notice_id);
      expect([lost.statusCode, JSON.parse(lost.body).error.code]).toEqual([403, 'registration_draft.refusal_not_allowed']);
    } finally {
      await d.h.addGrant(officer.userId, d.pariwarId, 'district_admin', 'district', DISTRICT);
    }
  });

  it('a stopped draft: its own answer, "Join by myself" tells nobody, and Continue says it was stopped', async () => {
    const w = await d.worker({ district: DISTRICT });
    const mobile = mobileNumber();
    const draftId = (await d.start(w, { mobile })).body.draftId as string;
    const p = await d.person(mobile);
    expect([(await act(p, 'dismiss')).status, codeOf(await act(p, 'dismiss'))]).toEqual([409, 'registration_draft.not_stopped']);
    await d.textWent(draftId);
    await d.call('POST', `${START}/${draftId}/stop`, w.token, {});
    expect((await mine(p)).body).toEqual({ status: 'stopped', workerName: w.name, startedAt: expect.any(String) as string, expiresAt: expect.any(String) as string, told: 'district_admin' });
    expect((await act(p, 'accept')).body).toEqual({ result: 'stopped' });
    expect((await act(p, 'dismiss')).body).toEqual({ result: 'deleted' });
    expectActs(draftId, w, p, ['registration_draft.dismissed']);
    expect((await mine(p)).body).toEqual({ status: 'none' });
    expect((await d.pool.query('SELECT 1 FROM field_worker_notices WHERE draft_id = $1', [draftId])).rowCount).toBe(0);
  });

  it('Continue and "This wasn’t me" at the same moment: whichever is second finds a settled draft; it is never left accepted after a refusal', async () => {
    for (let round = 0; round < 4; round += 1) {
      const { p, draftId } = await filled();
      const [a, b] = await Promise.all([act(p, 'accept'), act(p, 'not-me')]);
      expect(b.body).toEqual({ result: 'deleted' });
      expect(['accepted', 'nothing_to_accept']).toContain(a.body.result);
      expect((await d.pool.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1', [draftId])).rowCount).toBe(0);
    }
  });

  describe('Submit (AC11)', () => {
    /** The part of Submit that deletes: a member already in lock-in answers "entered" (the repeat path), so no gate has to be met here. */
    async function submit(p: Person, o: { removeDrafts?: typeof drafts.removeDraftsOfMember } = {}) {
      const scopeTx = await openScopeTx(d.h.deps, d.pariwarId);
      // The joining itself, on the SAME transaction the clean-up runs on: if a failed clean-up took it down too, `joined` below finds nothing.
      await scopeTx.client.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
         SELECT $1, 'member.joining_submitted', '{"from_state":"pending-fee","to_state":"lock-in","trigger":"joining_submitted","actor":"member"}', max(event_version) + 1, $2
           FROM events_log WHERE stream_id = $1 HAVING NOT bool_or(event_type = 'member.joining_submitted')`,
        [p.memberId, d.pariwarId],
      );
      const out = await enterLockIn(scopeTx, {
        memberId: ids.memberId(p.memberId),
        pariwarId: ids.pariwarId(d.pariwarId),
        memberIdStr: p.memberId,
        now: new Date(),
        joiningEvent: { kind: 'submitted' },
        ...o,
      });
      await closeScopeTx(scopeTx, true);
      return out;
    }
    const joined = async (p: Person) => (await d.pool.query(`SELECT 1 FROM events_log WHERE stream_id = $1 AND event_type = 'member.joining_submitted'`, [p.memberId])).rowCount;
    const left = async (draftId: string) => (await d.pool.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1', [draftId])).rowCount;

    /** Who waits for this member's joining lock. A `bigint` advisory key is `classid` (high half) and `objid` (low half). */
    const waitingOnJoining = async (memberId: string): Promise<number> =>
      (await d.pool.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND ((classid::bigint << 32) | objid::bigint) = hashtext($1)::bigint`,
        [`member_joining:${memberId}`],
      )).rows[0]!.n;

    it.each([
      ['not-me', 'nothing_to_delete'],
      ['accept', 'nothing_to_accept'],
    ] as const)('“%s” pressed while a joining act holds the member waits for it, and then finds them joined', async (what, result) => {
      const { p, draftId } = await filled();
      await d.pool.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.kyc_manual_fallback', '{"from_state":"pending-kyc","to_state":"pending-fee","trigger":"t","actor":"member","reason":"manual_fallback"}', 2, $2)`, [p.memberId, d.pariwarId]);
      // The real Submit path holds the lock to the end of its transaction. This member cannot pass the gate, so nothing is cleared.
      const scopeTx = await openScopeTx(d.h.deps, d.pariwarId);
      let pressed: ReturnType<typeof act> | undefined;
      try {
        await enterLockIn(scopeTx, {
          memberId: ids.memberId(p.memberId),
          pariwarId: ids.pariwarId(d.pariwarId),
          memberIdStr: p.memberId,
          now: new Date(),
          joiningEvent: { kind: 'submitted' },
        });
        await scopeTx.client.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
           SELECT $1, 'member.joining_submitted', '{"from_state":"pending-fee","to_state":"lock-in","trigger":"joining_submitted","actor":"member"}', max(event_version) + 1, $2
             FROM events_log WHERE stream_id = $1`,
          [p.memberId, d.pariwarId],
        );
        pressed = act(p, what);
        await vi.waitFor(async () => expect(await waitingOnJoining(p.memberId)).toBe(1), { timeout: 10_000, interval: 20 });
      } finally {
        await closeScopeTx(scopeTx, true);
        await pressed?.catch(() => undefined);
      }
      expect((await pressed)!.body).toEqual({ result });
      expect(await left(draftId)).toBe(1);
    });

    it('deletes the draft, undecided or accepted; the worker’s next save finds nothing', async () => {
      for (const accept of [false, true]) {
        const { w, p, draftId } = await filled();
        await d.pool.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.kyc_manual_fallback', '{"from_state":"pending-kyc","to_state":"pending-fee","trigger":"t","actor":"member","reason":"manual_fallback"}', 2, $2)`, [p.memberId, d.pariwarId]);
        if (accept) await act(p, 'accept');
        expect((await submit(p)).lockInEntered).toBe(true);
        expect(await left(draftId)).toBe(0);
        expect(codeOf(await saveAs(w, draftId, 'designation', { designation: 'Clerk' }))).toBe('registration_draft.not_found');
      }
    });

    it('never fails because of a draft: a clean-up that throws is undone alone, and the worker is still shut out; the next Submit clears it', async () => {
      const { w, p, draftId } = await filled();
      await d.pool.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.kyc_manual_fallback', '{"from_state":"pending-kyc","to_state":"pending-fee","trigger":"t","actor":"member","reason":"manual_fallback"}', 2, $2)`, [p.memberId, d.pariwarId]);
      const failing: typeof drafts.removeDraftsOfMember = async (tx, person) => {
        await drafts.removeDraftsOfMember(tx, person);
        await tx.execute('SELECT 1 / 0' as never);
        return [];
      };
      expect((await submit(p, { removeDrafts: failing })).lockInEntered).toBe(true);
      expect(await joined(p), 'the joining committed').toBe(1);
      expect(await left(draftId)).toBe(1);
      expect(codeOf(await saveAs(w, draftId, 'designation', { designation: 'Clerk' }))).toBe('registration_draft.already_accepted');
      expect((await mine(p)).body).toEqual({ status: 'none' });
      await submit(p);
      expect(await left(draftId)).toBe(0);
    });
  });
});
