// Story 13.9 — the field worker's routes (AC1–AC5, AC15; I1, I2, I5, I6, I12, I13, I15). Live DB, own-committing, real sign-ins.

import { randomUUID } from 'node:crypto';

import { registrationDraft as drafts } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { normalizeMobile } from '../../../src/modules/auth/shared/mobile-index.js';
import { lockNumberRole } from '../../../src/modules/auth/shared/number-role-lock.js';
import { memberNumberIndexFor } from '../../../src/modules/field-worker/field-worker-crypto.js';
import { hasDatabase } from '../_setup.js';
import { codeOf, draftHarness, type DraftHarness, mobileNumber, personName, type Res, START, type Worker } from './_harness.js';

const NOMINEES = { nominees: [{ name: 'Ravi Kumar', relationship: 'son', mobile: '9876543210' }] };

describe.skipIf(!hasDatabase)('Story 13.9 — a field worker starts registrations (live DB)', { timeout: 60_000 }, () => {
  let d: DraftHarness;
  beforeAll(async () => {
    d = await draftHarness();
  }, 60_000);
  afterAll(async () => d.cleanup(), 60_000);

  const put = (w: Worker, draftId: unknown, section: string, body: unknown) => d.call('PUT', `${START}/${String(draftId)}/${section}`, w.token, body);
  const list = (w: Worker, query = '') => d.call('GET', `${START}${query}`, w.token);

  it('starts one: 201 with no name in it; the text is due; nothing of a member exists; the list names the person', async () => {
    const w = await d.worker();
    const name = personName();
    const before = await d.pool.query('SELECT count(*)::int AS n FROM members WHERE pariwar_id = $1', [d.pariwarId]);
    const r = await d.start(w, { name });
    expect(r.status, r.raw).toBe(201);
    expect(Object.keys(r.body).sort()).toEqual(['draftId', 'existing', 'expiresAt', 'sections', 'startedAt']);
    expect(r.body.existing).toBe(false);
    expect(r.headers['cache-control']).toBe('no-store');
    const send = await d.pool.query('SELECT outcome FROM registration_draft_sms_sends WHERE draft_id = $1', [r.body.draftId]);
    expect(send.rows).toEqual([{ outcome: 'due' }]);
    expect((await d.pool.query('SELECT count(*)::int AS n FROM members WHERE pariwar_id = $1', [d.pariwarId])).rows).toEqual(before.rows);
    const page = await list(w);
    expect(page.body).toEqual({
      items: [{ draftId: r.body.draftId, state: 'undecided', personName: name, startedAt: r.body.startedAt, expiresAt: r.body.expiresAt, sections: r.body.sections, text: 'waiting' }],
      nextCursor: null,
      photosOpen: true,
    });
  });

  it('(1) the switch comes first: 404 on every route, before the sign-in and the body are looked at; /me hides the entry', async () => {
    const w = await d.worker();
    expect((await d.call('GET', '/api/v1/field-worker/me', w.token)).body.canStartRegistrations).toBe(true);
    d.config.registrationDraftsEnabled = false;
    try {
      const id = randomUUID();
      for (const r of [
        await d.start(w),
        await d.call('POST', START, 'no token', { nonsense: true }),
        await list(w),
        await put(w, id, 'details', {}),
        await d.call('POST', `${START}/${id}/stop`, w.token, {}),
        await d.call('GET', `${START}/workplaces/districts`, w.token),
      ]) {
        expect([r.status, codeOf(r)]).toEqual([404, 'registration_draft.not_available']);
      }
      expect((await d.call('GET', '/api/v1/field-worker/me', w.token)).body.canStartRegistrations).toBe(false);
    } finally {
      d.config.registrationDraftsEnabled = true;
    }
  });

  it('(2) a suspended worker is refused before the attempt limit counts; their draft stays', async () => {
    const w = await d.worker();
    const { body } = await d.start(w);
    const c = await d.pool.connect();
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    await c.query(`UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review' WHERE field_worker_id = $1`, [w.id]);
    await c.query('COMMIT');
    c.release();
    for (const r of [await d.start(w), await put(w, body.draftId, 'nominees', NOMINEES), await list(w)]) expect([r.status, codeOf(r)]).toEqual([403, 'field_worker.not_active']);
    expect((await d.pool.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1', [body.draftId])).rowCount).toBe(1);
  });

  it('(3) ten start attempts an hour, refused ones counted; the eleventh is 429 whatever the number', async () => {
    const w = await d.worker();
    for (let n = 0; n < 10; n += 1) expect(codeOf(await d.start(w, { mobile: w.mobile }))).toBe('registration_draft.number_unavailable');
    const r = await d.start(w);
    expect([r.status, codeOf(r)]).toEqual([429, 'rate_limit.exceeded']);
  });

  it('(4) and (5): another Pariwar than the one people join, then a text that cannot go out', async () => {
    const other = await d.worker({ pariwarId: d.h.freshPariwar() });
    expect((await d.call('GET', '/api/v1/field-worker/me', other.token)).body.canStartRegistrations).toBe(false);
    d.config.registrationDraftSmsReady = false;
    try {
      const a = await d.start(other);
      expect([a.status, codeOf(a)]).toEqual([409, 'registration_draft.pariwar_not_open']);
      const b = await d.start(await d.worker());
      expect([b.status, codeOf(b)]).toEqual([503, 'registration_draft.text_unavailable']);
    } finally {
      d.config.registrationDraftSmsReady = true;
    }
  });

  it('(8) one byte-identical refusal for a member, someone signing up, a worker, the worker themselves, another’s draft and an accepted one (I13)', async () => {
    const w = await d.worker();
    const other = await d.worker();
    const member = mobileNumber();
    await d.person(member);
    const theirs = mobileNumber();
    await d.start(other, { mobile: theirs });
    const accepted = mobileNumber();
    await d.start(w, { mobile: accepted });
    const me = await d.person(accepted);
    expect((await d.call('POST', '/api/v1/member/registration-draft/accept', me.token, {})).body).toEqual({ result: 'accepted' });

    const answers = [];
    for (const mobile of [member, other.mobile, w.mobile, theirs, accepted]) answers.push(await d.start(w, { mobile }));
    const strip = (raw: string) => raw.replace(/"request_id":"[^"]*"/, '"request_id":""');
    for (const r of answers) {
      expect([r.status, codeOf(r)]).toEqual([409, 'registration_draft.number_unavailable']);
      expect(strip(r.raw)).toBe(strip(answers[0]!.raw));
    }
    // Refused before anything is written, the audit log included.
    expect((await d.auditLines(`field_worker/${w.id}/registration_draft/%`)).map((l) => l.action)).toEqual(['registration_draft.started']);
  });

  it('a repeat answers the same draft (200), also after the person has signed in; another name changes nothing', async () => {
    const w = await d.worker();
    const mobile = mobileNumber();
    const name = personName();
    const first = await d.start(w, { mobile, name });
    await d.person(mobile);
    const again = await d.start(w, { mobile: `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}`, name: personName() });
    expect(again.status).toBe(200);
    expect(again.body).toEqual({ ...first.body, existing: true });
    expect((await list(w)).raw).toContain(name);
  });

  it('two workers start the same number at the same moment: one gets it, the other the ordinary refusal', async () => {
    const [a, b] = [await d.worker(), await d.worker()];
    const mobile = mobileNumber();
    const both = await Promise.all([d.start(a, { mobile }), d.start(b, { mobile })]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(codeOf(both.find((r) => r.status === 409)!)).toBe('registration_draft.number_unavailable');
  });

  /**
   * Another writer holds the number's lock, the start is SEEN waiting for it, `meanwhile` writes and commits, and the start goes on. A start that
   * did not take the lock, or read before it, would not see what was written.
   */
  async function behindTheNumberLock(mobile: string, start: () => Promise<Res>, meanwhile: (c: pg.PoolClient, index: string) => Promise<void>): Promise<Res> {
    const index = await memberNumberIndexFor(normalizeMobile(mobile) as string, d.h.deps.encryption);
    const holder = await d.pool.connect();
    let started: Promise<Res> | undefined;
    try {
      await holder.query('BEGIN');
      await lockNumberRole(holder, index);
      started = start();
      await vi.waitFor(
        async () =>
          expect(
            (await d.pool.query<{ n: number }>(
              `SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND ((classid::bigint << 32) | objid::bigint) = hashtext($1)::bigint`,
              [`number_role:${index}`],
            )).rows[0]!.n,
          ).toBe(1),
        { timeout: 10_000, interval: 20 },
      );
      await meanwhile(holder, index);
      await holder.query('COMMIT');
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
      await started?.catch(() => undefined);
    }
    return started!;
  }

  it('a start waits for the number lock and then sees the person who signed up meanwhile (I9)', async () => {
    const w = await d.worker();
    const mobile = mobileNumber();
    const r = await behindTheNumberLock(mobile, () => d.start(w, { mobile }), async (c, index) => {
      const memberId = randomUUID();
      await c.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'pending-kyc', 1)`, [memberId, d.pariwarId]);
      await c.query(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, 'enc:v1:x', $3)`, [memberId, d.pariwarId, index]);
    });
    expect([r.status, codeOf(r)]).toEqual([409, 'registration_draft.number_unavailable']);
    expect((await d.pool.query('SELECT 1 FROM registration_drafts WHERE field_worker_id = $1', [w.id])).rowCount).toBe(0);
  });

  it('a draft that appears between the look for one’s own and the lock is answered "changed meanwhile", and nothing is written', async () => {
    const w = await d.worker();
    const mobile = mobileNumber();
    const draftId = randomUUID();
    const r = await behindTheNumberLock(mobile, () => d.start(w, { mobile }), async (c, index) => {
      // The worker's own stopped draft whose text went: a re-open, under an id the start sealed nothing for.
      await c.query(
        `INSERT INTO registration_drafts (draft_id, pariwar_id, field_worker_id, mobile_ciphertext, mobile_blind_index, started_at, expires_at, stopped_at)
         SELECT $1, $2, $3, 'x', $4, t, t + interval '720 hours', t FROM (SELECT now() AS t) s`,
        [draftId, d.pariwarId, w.id, index],
      );
      await c.query(
        `INSERT INTO registration_draft_sms_sends (pariwar_id, draft_id, field_worker_id, started_audit_id, outcome, provider_message_id) VALUES ($1, $2, $3, $4, 'accepted', 'm')`,
        [d.pariwarId, draftId, w.id, randomUUID()],
      );
    });
    expect([r.status, codeOf(r)]).toEqual([409, 'registration_draft.changed_meanwhile']);
    expect((await d.pool.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1 AND stopped_at IS NOT NULL', [draftId])).rowCount).toBe(1);
  });

  it('(7) at the daily cap: 429, the same for a held number and a free one', async () => {
    const w = await d.worker();
    await d.pool.query(
      `INSERT INTO registration_draft_sms_sends (pariwar_id, draft_id, field_worker_id, started_audit_id, outcome, detail)
       SELECT $1, gen_random_uuid(), $2, gen_random_uuid(), 'error', 'exhausted:expired' FROM generate_series(1, $3)`,
      [d.pariwarId, w.id, drafts.REGISTRATION_DRAFTS_PER_DAY],
    );
    for (const r of [await d.start(w), await d.start(w, { mobile: w.mobile })]) expect([r.status, codeOf(r)]).toEqual([429, 'registration_draft.limit_reached']);
  });

  it('a number that passes the shape but is no Indian mobile is refused, 422', async () => {
    const r = await d.start(await d.worker(), { mobile: '1234567890' });
    expect([r.status, codeOf(r)]).toEqual([422, 'registration_draft.mobile_invalid']);
  });

  it('with the key service down the list answers 503, not a list without names', async () => {
    const w = await d.worker();
    await d.start(w);
    const down = vi.spyOn(d.h.deps.encryption.kms, 'decryptDek').mockRejectedValue(new Error('kms unavailable'));
    try {
      const r = await list(w);
      expect([r.status, codeOf(r)]).toEqual([503, 'registration_draft.decrypt_unavailable']);
    } finally {
      down.mockRestore();
    }
  });

  it('saves each section by self-signup’s own rules, and answers which are filled, never what they hold', async () => {
    const w = await d.worker();
    await d.h.listDistrict(d.pariwarId, `Listed ${w.id}`);
    const { draftId } = (await d.start(w)).body;
    const secret = { name: personName(), nominee: personName(), post: `Teacher ${personName()}` };
    const saves = [
      await put(w, draftId, 'details', { personName: secret.name, dateOfBirth: '1980-02-29' }),
      await put(w, draftId, 'workplace', { choice: 'retired', district: `Listed ${w.id}`, startedOn: '2020-01-31' }),
      await put(w, draftId, 'designation', { designation: `  ${secret.post} ` }),
      await put(w, draftId, 'nominees', { nominees: [{ name: secret.nominee, relationship: 'son', mobile: '9876543210' }] }),
    ];
    for (const r of saves) expect(r.status, r.raw).toBe(200);
    expect(saves[3]!.body.sections).toEqual({ details: true, workplace: true, designation: true, nominees: true, pan_card: false, aadhaar_masked: false, selfie: false });
    for (const r of [...saves, await list(w)]) for (const s of [secret.nominee, secret.post, '1980-02-29', '9876543210']) expect(r.raw).not.toContain(s);
    // Nothing typed rests anywhere in plain text: not in the saved answers, not in the audit log.
    for (const s of [...Object.values(secret), '1980-02-29']) {
      const { rows } = await d.pool.query(`SELECT 1 FROM idempotency_keys WHERE result::text LIKE $1 UNION ALL SELECT 1 FROM audit_log_entries a WHERE a::text LIKE $1`, [`%${s}%`]);
      expect(rows, s).toEqual([]);
      expect(d.h.logs()).not.toContain(s);
    }
  });

  it.each([
    ['details', { personName: 'Asha', dateOfBirth: '1981-02-29' }, 400, 'request.validation'],
    ['details', { personName: 'Asha', dateOfBirth: '2099-01-01' }, 422, 'registration_draft.date_of_birth_invalid'],
    ['details', { personName: 'आशा देवी', dateOfBirth: '1980-01-01' }, 400, 'request.validation'],
    ['workplace', { choice: 'workplace', workplaceId: randomUUID(), startedOn: '2020-01-01' }, 422, 'workplace.not_found'],
    ['workplace', { choice: 'retired', district: 'Nowhere', startedOn: '2020-01-01' }, 422, 'workplace.district_not_found'],
    ['designation', { designation: '12' }, 422, 'life_events.designation_invalid'],
    ['designation', { designation: 'Call 98765 43210' }, 422, 'life_events.designation_invalid'],
    ['nominees', { nominees: [] }, 400, 'request.validation'],
    ['nominees', { nominees: NOMINEES.nominees, health: 'x' }, 400, 'request.validation'],
  ])('refuses a bad %s: %o', async (section, body, status, code) => {
    const w = await d.worker();
    await d.h.listDistrict(d.pariwarId, `L ${w.id}`);
    const { draftId } = (await d.start(w)).body;
    const r = await put(w, draftId, section, body);
    expect([r.status, codeOf(r)], r.raw).toEqual([status, code]);
    expect(((await list(w)).body.items as { sections: object }[])[0]!.sections).toEqual({ details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false });
  });

  it('another worker’s draft, an expired one and one that never was: the same 404 for a save and a stop (I6, I17)', async () => {
    const [w, other] = [await d.worker(), await d.worker()];
    const theirs = (await d.start(other)).body.draftId as string;
    const old = (await d.start(w)).body.draftId as string;
    await d.expire(old);
    for (const id of [theirs, old, randomUUID()]) {
      for (const r of [await put(w, id, 'nominees', NOMINEES), await d.call('POST', `${START}/${id}/stop`, w.token, {})]) {
        expect([r.status, codeOf(r)]).toEqual([404, 'registration_draft.not_found']);
      }
    }
    expect((await list(w)).body.items).toEqual([]);
  });

  it('stops one: deleted while its text is certainly unsent; a bare row once it went, which a new start re-opens with the new name', async () => {
    const w = await d.worker();
    const unsent = (await d.start(w)).body.draftId as string;
    expect((await d.call('POST', `${START}/${unsent}/stop`, w.token, {})).status).toBe(200);
    expect((await d.pool.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1', [unsent])).rowCount).toBe(0);

    const mobile = mobileNumber();
    const first = await d.start(w, { mobile });
    const id = first.body.draftId as string;
    await d.textWent(id);
    expect((await d.call('POST', `${START}/${id}/stop`, w.token, {})).status).toBe(200);
    expect((await list(w)).body.items).toEqual([expect.objectContaining({ draftId: id, state: 'stopped', personName: null, text: null })]);
    expect(codeOf(await put(w, id, 'nominees', NOMINEES))).toBe('registration_draft.not_found');
    const name = personName();
    const again = await d.start(w, { mobile, name });
    expect(again.status).toBe(201);
    expect(again.body).toEqual(first.body);
    expect((await list(w)).body.items).toEqual([expect.objectContaining({ draftId: id, state: 'undecided', personName: name, text: 'sent' })]);
    expect((await d.auditLines(`field_worker/${w.id}/registration_draft/${id}`)).map((l) => l.action)).toEqual([
      'registration_draft.started',
      'registration_draft.stopped',
      'registration_draft.reopened',
      'registration_draft.list_read', // the page that showed no name named no draft
    ]);
  });

  it('an Idempotency-Key is required on a write, and a replay answers the first answer', async () => {
    const w = await d.worker();
    const r = await d.call('POST', START, w.token, { mobile: mobileNumber(), personName: 'Asha' }, null);
    expect([r.status, codeOf(r)]).toEqual([400, 'field_worker.idempotency_key_required']);
    const key = randomUUID();
    const mobile = mobileNumber();
    const one = await d.start(w, { mobile, name: 'Asha', key });
    const two = await d.start(w, { mobile, name: 'Asha', key });
    expect(two.body).toEqual(one.body);
  });

  it('pages: a limit, a cursor that carries on, and a bad cursor refused before any audit line', async () => {
    const w = await d.worker();
    const ids = [];
    for (let n = 0; n < 3; n += 1) ids.unshift((await d.start(w)).body.draftId);
    const one = await list(w, '?limit=2');
    const two = await list(w, `?limit=2&cursor=${String(one.body.nextCursor)}`);
    expect([...(one.body.items as { draftId: string }[]), ...(two.body.items as { draftId: string }[])].map((i) => i.draftId)).toEqual(ids);
    expect(two.body.nextCursor).toBeNull();
    const lines = (await d.auditLines(`field_worker/${w.id}/%`)).length;
    expect(codeOf(await list(w, '?cursor=nonsense'))).toBe('field_worker.cursor_invalid');
    expect((await list(w, '?limit=26')).status).toBe(400);
    expect((await d.auditLines(`field_worker/${w.id}/%`)).length).toBe(lines);
  });

  it('a stored name that cannot be read fails the page, and says so; it is never shown as missing', async () => {
    const w = await d.worker();
    const { draftId } = (await d.start(w)).body;
    const other = await drafts.sealDraftValue('Someone Else', { pariwarId: d.pariwarId, draftId: randomUUID() }, d.h.deps.encryption);
    await d.pool.query('UPDATE registration_drafts SET person_name_ciphertext = $2 WHERE draft_id = $1', [draftId, other]);
    const r = await list(w);
    expect([r.status, codeOf(r)]).toEqual([500, 'registration_draft.unreadable']);
    expect(r.raw).not.toContain('Someone Else');
  });

  it('the workplace reads answer a worker’s token, and refuse a member’s', async () => {
    const w = await d.worker();
    await d.h.listDistrict(d.pariwarId, `Reads ${w.id}`);
    const districts = await d.call('GET', `${START}/workplaces/districts`, w.token);
    expect(districts.body).toMatchObject({ hasList: true });
    expect(districts.raw).toContain(`Reads ${w.id}`);
    const found = await d.call('GET', `${START}/workplaces?district=${encodeURIComponent(`Reads ${w.id}`)}&kind=school`, w.token);
    expect(found.body).toEqual({ items: [], nextCursor: null, hasMore: false });
    const member = await d.person(mobileNumber());
    expect((await d.call('GET', `${START}/workplaces/districts`, member.token)).status).toBe(401);
  });
});
