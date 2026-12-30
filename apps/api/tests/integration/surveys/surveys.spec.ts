// Polls over HTTP — Story 10.15 (the writer, the member, the results) and Story 7.22 (a trustee approves every poll, members see the result after
// voting, two trustees decide). (:live)
//
// What each act does is proven in the domain (`packages/domain/tests/integration/surveys/`); here: who the ROUTES let in, the codes and words of every
// refusal, what is in the raw JSON, the audit lines, that the notice is queued after the COMMIT, and a vote whose COMMIT fails.
//
// ⚠ The people are signed in ONCE and get their role in a fresh Pariwar per test. Own-committing; cleaned in `afterAll`. A test that expects a refusal says
// WHICH one.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps, SurveyPublishEnqueuer } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;
type Json = Record<string, unknown>;
interface Person {
  readonly client: Client;
  readonly userId: string;
}
interface Res {
  readonly status: number;
  readonly body: Json;
  readonly raw: string;
}
type Job = Parameters<SurveyPublishEnqueuer['enqueuePublish']>[0];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const at = (ms: number): string => new Date(Date.now() + ms).toISOString();

const Q = '00000000-0000-4000-8000-0000000000c1';
const Q_TEXT = '00000000-0000-4000-8000-0000000000f1';
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const option = (option_id: string, option_text: string, option_text_hi: string) => ({
  option_id, option_text, option_text_hi, meaning: `What ${option_text} means.`, meaning_hi: `${option_text_hi} का मतलब।`,
});
const question = (type = 'single_choice') => ({
  question_id: Q, question_text: 'How many drives?', question_text_hi: 'कितने ड्राइव?', type, options: [option(A, 'Two', 'दो'), option(B, 'Three', 'तीन')],
});
const NAMES = { writer: 'Pariwar Admin One', admin2: 'Pariwar Admin Two', t1: 'Trustee One', t2: 'Trustee Two', superAdmin: 'Super Admin', nobody: 'Auditor' } as const;
type Who = keyof typeof NAMES;

const codeOf = (r: Res): string => (r.body['error'] as { code: string } | undefined)?.code ?? `(${r.status})`;

describe.skipIf(!hasDatabase)('polls over HTTP', { timeout: 30_000 }, () => {
  const webauthn = new FakeWebAuthnProvider();
  let td: TestDeps;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let people: Record<Who, Person>;
  const users: string[] = [];
  const pariwars: string[] = [];
  const jobs: Job[] = [];
  /** Asked at the moment a job is queued: is the poll already approved for everybody else? */
  let visibleAtEnqueue: string[] = [];

  beforeAll(async () => {
    td = buildTestDeps({ webauthn });
    const surveyPublishQueue: SurveyPublishEnqueuer = {
      async enqueuePublish(job) {
        jobs.push(job);
        const { rows } = await td.pool.query<{ status: string }>('SELECT status FROM surveys WHERE survey_id = $1', [job.surveyId]);
        visibleAtEnqueue.push(rows[0]?.status ?? 'none');
      },
    };
    const deps: AppDeps = { ...td.deps, surveyPublishQueue };
    app = await buildServer(deps);
    const signIn = async (displayName: string | null): Promise<Person> => {
      const email = `poll-${randomUUID()}@example.test`;
      const password = 'CorrectHorseBatteryStaple9';
      const userId = await service.createAdminAccount(deps, { email, password, ...(displayName === null ? {} : { displayName }) });
      users.push(userId);
      const id = `cred-${userId}`;
      webauthn.nextRegistration = { verified: true, credential: { id, publicKey: 'pk', counter: 0 } };
      webauthn.nextAuthentication = { verified: true, newCounter: 1 };
      const client = makeClient(app);
      const enrollmentToken = service.mintEnrollmentToken(deps, userId);
      const post = (url: string, payload: Json) => client.inject({ method: 'POST', url: `/api/v1/auth/${url}`, payload });
      await post('passkey/register/options', { enrollmentToken });
      await post('passkey/register/verify', { response: { id: 'b' }, enrollmentToken });
      await post('login', { email, password });
      await post('passkey/authenticate/options', {});
      expect((await post('passkey/authenticate/verify', { response: { id } })).statusCode).toBe(200);
      return { client, userId };
    };
    const out: Partial<Record<Who, Person>> = {};
    for (const who of Object.keys(NAMES) as Who[]) out[who] = await signIn(NAMES[who]);
    people = out as Record<Who, Person>;
  }, 60_000);

  afterAll(async () => {
    await app.close();
    for (const table of ['survey_decisions', 'survey_responses', 'surveys', 'claims', 'members', 'pariwar_passport']) {
      await td.pool.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1::uuid[])`, [pariwars]);
    }
    await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [users]);
    await td.pool.query('DELETE FROM role_grants WHERE user_id = ANY($1)', [users]);
    await td.pool.query('DELETE FROM users WHERE id = ANY($1)', [users]);
    await td.pool.end();
  });

  const grant = (who: Who, p: string, role: string) => {
    const global = role === 'super_admin';
    return td.pool.query('INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)', [
      people[who].userId, p, role, global ? 'global' : 'pariwar', global ? null : p,
    ]);
  };

  /** A fresh Pariwar with the usual people in it. */
  async function pariwar(name = 'Asha'): Promise<string> {
    const p = randomUUID();
    pariwars.push(p);
    await td.pool.query(
      `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
       VALUES ($1, $2, 'आशा', 'Asha Trust', '{"logo_url":"https://x.test/l.png","primary_color":"#000000","secondary_color":"#FFFFFF"}'::jsonb, 'en')`,
      [p, name],
    );
    await grant('writer', p, 'pariwar_admin');
    await grant('admin2', p, 'pariwar_admin');
    await grant('t1', p, 'trustee_panel');
    await grant('t2', p, 'trustee_panel');
    await grant('superAdmin', p, 'super_admin');
    await grant('nobody', p, 'auditor');
    return p;
  }

  async function call(who: Who, method: 'GET' | 'POST' | 'PATCH', url: string, payload?: Json): Promise<Res> {
    const r = await people[who].client.inject({ method, url, ...(payload === undefined ? {} : { payload }) });
    return { status: r.statusCode, body: safeJson(r), raw: r.body };
  }
  function safeJson(r: { json: () => unknown }): Json {
    try {
      return r.json() as Json;
    } catch {
      return {};
    }
  }
  const base = (p: string, tail = '') => `/api/v1/p/${p}/surveys${tail}`;
  const act = (who: Who, p: string, id: string, tail: string, payload: Json = {}) => call(who, 'POST', base(p, `/${id}/${tail}`), payload);
  const pollBody = (over: Json = {}): Json => ({
    title: 'Drives', body: 'Tell us.', title_hi: 'ड्राइव', body_hi: 'बताइए।', questions: [question()], audience_scope: 'members-all',
    valid_from: at(-HOUR), valid_until: at(7 * DAY), ...over,
  });
  async function draft(p: string, over: Json = {}): Promise<string> {
    const r = await call('writer', 'POST', base(p), pollBody(over));
    expect(r.status, r.raw).toBe(201);
    return r.body['survey_id'] as string;
  }
  const ok = async (r: Promise<Res>): Promise<Json> => {
    const res = await r;
    expect(res.status, res.raw).toBe(200);
    return res.body;
  };
  async function waiting(p: string, over: Json = {}): Promise<string> {
    const id = await draft(p, over);
    await ok(act('writer', p, id, 'send'));
    return id;
  }
  async function open(p: string, over: Json = {}): Promise<string> {
    const id = await waiting(p, over);
    await ok(act('t1', p, id, 'approve', { submission: 1 }));
    return id;
  }
  /** As the owner: a vote and an act read the database's clock, so the end is put into the past. */
  const end = (id: string) => td.pool.query(`UPDATE surveys SET valid_from = now() - interval '2 days', valid_until = now() - interval '1 second' WHERE survey_id = $1`, [id]);

  async function member(p: string, state = 'active'): Promise<string> {
    const id = randomUUID();
    await td.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)`, [id, p, state]);
    return id;
  }
  const memberHeaders = (m: string, p: string) => ({
    authorization: `Bearer ${signAccessToken(app, { memberId: m, pariwarId: p, deviceId: 'test-device' }, 15 * 60 * 1000)}`,
    origin: 'http://localhost:3001',
  });
  async function asMember(m: string, p: string, tail = '', path = p): Promise<Res> {
    const r = await app.inject({ method: 'GET', url: `/api/v1/p/${path}/member/surveys${tail}`, headers: memberHeaders(m, p) });
    return { status: r.statusCode, body: safeJson(r), raw: r.body };
  }
  async function vote(m: string, p: string, id: string, ticks: string[], key: string = randomUUID(), drop: string[] = []): Promise<Res> {
    const headers: Record<string, string> = { ...memberHeaders(m, p), 'x-turnstile-token': 'test-token', 'idempotency-key': key };
    for (const h of drop) delete headers[h];
    const r = await app.inject({
      method: 'POST', url: `/api/v1/p/${p}/member/surveys/${id}/responses`, payload: { answers: [{ question_id: Q, selected_option_ids: ticks }] }, headers,
    });
    return { status: r.statusCode, body: safeJson(r), raw: r.body };
  }
  const viewIn = (r: Res, id: string) => (r.body['items'] as { survey_id: string; view: string }[]).find((s) => s.survey_id === id)?.view ?? null;

  // ── who the routes let in (AC 2, 9, 18) ───────────────────────────────────────
  describe('who may do what', () => {
    it('⭐⭐ the page: the writer writes and cannot act; a trustee acts and cannot write; a Super Admin may write and NOT act; an auditor sees nothing', async () => {
      const p = await pariwar();
      const id = await open(p);
      const standing = async (who: Who) => {
        const [list, one, agg] = [await call(who, 'GET', base(p)), await call(who, 'GET', base(p, `/${id}`)), await call(who, 'GET', base(p, `/${id}/aggregate`))];
        return [list.status, one.status, agg.status, list.body['can_write'], list.body['can_act'], one.body['can_write'], one.body['can_act']];
      };
      expect(await standing('writer')).toEqual([200, 200, 200, true, false, true, false]);
      expect(await standing('t1')).toEqual([200, 200, 200, false, true, false, true]);
      // ⚠ The key is not the grant.
      expect(await standing('superAdmin')).toEqual([200, 200, 200, true, false, true, false]);
      expect((await standing('nobody')).slice(0, 3)).toEqual([403, 403, 403]);
      // A trustee opening the page leaves no denial line. ⚠ Asked of the test's sink, where denials go: the table holds none here, so asking it passed
      // whatever happened.
      const denied = td.auditSink.ofType('authz.denied').map((e) => e.actorId);
      expect(denied).toContain(people.nobody.userId);
      expect(denied).not.toContain(people.t1.userId);
    });

    it('⭐⭐ a trustee cannot create, change, send, take back or discard: the key', async () => {
      const p = await pariwar();
      const id = await draft(p);
      expect(codeOf(await call('t1', 'POST', base(p), pollBody()))).toBe('authz.forbidden');
      expect(codeOf(await call('t1', 'PATCH', base(p, `/${id}`), { title: 'x' }))).toBe('authz.forbidden');
      for (const tail of ['send', 'take-back', 'close']) expect(codeOf(await act('t1', p, id, tail)), tail).toBe('authz.forbidden');
    });

    it('⭐⭐ the Pariwar Admins and a trustee of another Pariwar have no key for a trustee`s acts; a Super Admin has it and is refused by the grant', async () => {
      const p = await pariwar();
      const elsewhere = await pariwar();
      await td.pool.query('DELETE FROM role_grants WHERE user_id = $1 AND pariwar_id = $2', [people.t2.userId, p]); // t2 is a trustee only elsewhere
      const wait = await waiting(p);
      const live = await open(p);
      const over = await open(p);
      await end(over);
      const acts: [string, string, Json][] = [
        [wait, 'approve', { submission: 1 }],
        [wait, 'send-back', { submission: 1, note: 'x' }],
        [live, 'stop', { note: 'x' }],
        [over, 'decisions', { option_ids: [A], other: null, reason: null }],
      ];
      const entered = await ok(act('t1', p, over, 'decisions', { option_ids: [A], other: null, reason: null }));
      const decision = (entered['decision'] as { decision_id: string }).decision_id;
      acts.push([over, `decisions/${decision}/approve`, {}], [over, `decisions/${decision}/withdraw`, {}]);
      for (const [id, tail, body] of acts) {
        for (const who of ['writer', 'admin2', 'nobody'] as const) expect(codeOf(await act(who, p, id, tail, body)), `${who} ${tail}`).toBe('authz.forbidden');
        // No grant in this Pariwar at all: it is not there for them.
        expect((await act('t2', p, id, tail, body)).status, `elsewhere ${tail}`).toBe(404);
        const refused = await act('superAdmin', p, id, tail, body);
        expect([refused.status, codeOf(refused)], `superAdmin ${tail}`).toEqual([403, 'survey.not_trustee']);
      }
      // Control: a trustee there passes; and another Pariwar's poll is a 404 for them, as one that does not exist.
      await ok(act('t1', p, wait, 'approve', { submission: 1 }));
      const theirs = await waiting(elsewhere);
      expect(codeOf(await act('t1', p, theirs, 'approve', { submission: 1 }))).toBe('survey.not_found');
      expect(codeOf(await act('t1', p, randomUUID(), 'approve', { submission: 1 }))).toBe('survey.not_found');
    });

    it('⭐⭐ a trustee who edited somebody else`s draft, and one who created it, cannot approve it', async () => {
      const p = await pariwar();
      await grant('t1', p, 'pariwar_admin'); // a trustee who is also a Pariwar Admin
      const edited = await draft(p);
      await ok(call('t1', 'PATCH', base(p, `/${edited}`), { title: 'Changed' }));
      const sent = await ok(act('writer', p, edited, 'send'));
      expect(sent['written_by_you']).toBe(true);
      expect(codeOf(await act('t1', p, edited, 'approve', { submission: 1 }))).toBe('survey.own_poll');
      expect(codeOf(await act('t1', p, edited, 'send-back', { submission: 1, note: 'x' }))).toBe('survey.own_poll');
      expect((await ok(call('t1', 'GET', base(p, `/${edited}`))))['written_by_you']).toBe(true);
      const own = (await call('t1', 'POST', base(p), pollBody())).body['survey_id'] as string;
      await ok(act('writer', p, own, 'send'));
      expect(codeOf(await act('t1', p, own, 'approve', { submission: 1 }))).toBe('tone_review.required');
      expect((await ok(act('t2', p, own, 'approve', { submission: 1 })))['written_by_you']).toBe(false);
    });

    it('⭐ `…/publish` is gone, and nobody without a session reads the waiting lines', async () => {
      const p = await pariwar();
      expect((await act('admin2', p, await draft(p), 'publish')).status).toBe(404);
      expect((await app.inject({ method: 'GET', url: '/api/v1/admin/surveys/waiting', headers: { origin: 'http://localhost:3001' } })).statusCode).toBe(401);
    });
  });

  // ── the writer (AC 1 to 3, 8) ────────────────────────────────────────────────
  describe('writing a poll, and the trustee`s answer', () => {
    it('⭐ a half-written draft can be saved; a written answer, a second question and a state audience cannot', async () => {
      const p = await pariwar();
      await draft(p, { title: null, body: null, title_hi: null, body_hi: null, questions: [] });
      const bad = async (over: Json) => {
        const r = await call('writer', 'POST', base(p), pollBody(over));
        return [r.status, codeOf(r), ((r.body['error'] as Json)['details'] as Json | undefined)?.['violation']];
      };
      expect(await bad({ questions: [{ question_id: Q_TEXT, question_text: 'x', question_text_hi: 'x', type: 'free_text' }] })).toEqual([422, 'survey.questionnaire_invalid', 'written_answers_not_offered']);
      expect(await bad({ questions: [question(), { ...question(), question_id: Q_TEXT }] })).toEqual([422, 'survey.questionnaire_invalid', 'too_many_questions']);
      expect((await bad({ audience_scope: 'state', audience_scope_value: 'Bihar' })).slice(0, 2)).toEqual([422, 'survey.audience_unsupported']);
      expect((await bad({ audience_scope: 'public' })).slice(0, 2)).toEqual([422, 'survey.audience_unsupported']);
    });

    it('⭐⭐ sent, read by the trustee, taken back, changed, sent again: the old approval is refused and the poll still waits (AC 3)', async () => {
      const p = await pariwar();
      expect(codeOf(await act('writer', p, await draft(p, { title_hi: null }), 'send'))).toBe('survey.bilingual_required');
      expect(codeOf(await act('writer', p, await draft(p, { valid_from: at(-2 * DAY), valid_until: at(-DAY) }), 'send'))).toBe('survey.end_passed');
      const id = await waiting(p);
      const read = await ok(call('t1', 'GET', base(p, `/${id}`)));
      expect([read['display_state'], read['submission'], read['title']]).toEqual(['waiting', 1, 'Drives']);
      expect(codeOf(await call('writer', 'PATCH', base(p, `/${id}`), { title: 'x' }))).toBe('survey.invalid_state');
      expect(codeOf(await act('writer', p, id, 'close'))).toBe('survey.invalid_state');
      expect((await ok(act('writer', p, id, 'take-back')))['display_state']).toBe('draft');
      await ok(call('admin2', 'PATCH', base(p, `/${id}`), { title: 'Not what they read' }));
      await ok(act('writer', p, id, 'send'));
      const stale = await act('t1', p, id, 'approve', { submission: 1 });
      expect([stale.status, codeOf(stale)]).toEqual([409, 'survey.invalid_state']);
      const now = await ok(call('t1', 'GET', base(p, `/${id}`)));
      expect([now['display_state'], now['submission'], now['title']]).toEqual(['waiting', 2, 'Not what they read']);
    });

    it('⭐ sent back: the writer reads who and why, until it is sent again', async () => {
      const p = await pariwar();
      const id = await waiting(p);
      expect((await act('t1', p, id, 'send-back', { submission: 1, note: '' })).status).toBe(400);
      expect(codeOf(await act('t1', p, id, 'send-back', { submission: 1, note: '   ' }))).toBe('survey.note_required');
      const back = await ok(act('t1', p, id, 'send-back', { submission: 1, note: 'Say what three costs.' }));
      expect(back).toMatchObject({ display_state: 'draft', returned: { by_display: NAMES.t1, note: 'Say what three costs.' } });
      expect(await ok(act('writer', p, id, 'send'))).toMatchObject({ display_state: 'waiting', returned: null, submission: 2 });
    });

    it('⭐⭐ after the approval nothing changes: not the words, not the dates; only a trustee stops it', async () => {
      const p = await pariwar();
      const id = await open(p);
      for (const patch of [{ title: 'x' }, { questions: [] }, { valid_until: at(30 * DAY) }, { valid_until: at(HOUR) }]) {
        const r = await call('writer', 'PATCH', base(p, `/${id}`), patch);
        expect([r.status, codeOf(r), ((r.body['error'] as Json)['details'] as Json)['frozen_fields']]).toEqual([409, 'survey.frozen_field', Object.keys(patch)]);
      }
      expect(codeOf(await act('writer', p, id, 'close'))).toBe('survey.invalid_state');
      expect(codeOf(await act('t2', p, id, 'stop', { note: ' ' }))).toBe('survey.note_required');
      expect(await ok(act('t2', p, id, 'stop', { note: 'A family can be recognised.' }))).toMatchObject({
        status: 'closed', display_state: 'closed', approved_by_display: NAMES.t1, stopped: { by_display: NAMES.t2, note: 'A family can be recognised.' },
      });
      expect(codeOf(await act('t1', p, id, 'stop', { note: 'x' }))).toBe('survey.invalid_state');
    });

    it('⭐ the filter knows `waiting`, and a poll behind a page of others is still reachable', async () => {
      const p = await pariwar();
      const wait = await waiting(p, { valid_from: at(-3 * HOUR) });
      const plain = [await draft(p), await draft(p)];
      const filtered = async (query: string) => ok(call('t1', 'GET', base(p, `?${query}`)));
      const idsOf = (b: Json) => (b['items'] as { survey_id: string }[]).map((s) => s.survey_id);
      expect(idsOf(await filtered('display_state=waiting'))).toEqual([wait]);
      expect(idsOf(await filtered('display_state=draft')).sort()).toEqual([...plain].sort());
      // Chosen BEFORE the page is cut: it is on the first page, though its start date puts it last among all drafts.
      const first = await filtered('display_state=waiting&limit=2');
      expect([idsOf(first), first['next_offset']]).toEqual([[wait], null]);
    });

    it('a person without a display name cannot act as a trustee', async () => {
      const p = await pariwar();
      const id = await waiting(p);
      await td.pool.query('UPDATE users SET display_name = NULL WHERE id = $1', [people.t2.userId]);
      try {
        const refused = await act('t2', p, id, 'approve', { submission: 1 });
        expect([refused.status, codeOf(refused)]).toEqual([409, 'admin.display_name_missing']);
        expect((await ok(call('t1', 'GET', base(p, `/${id}`))))['display_state']).toBe('waiting');
      } finally {
        await td.pool.query('UPDATE users SET display_name = $2 WHERE id = $1', [people.t2.userId, NAMES.t2]);
      }
    });
  });

  // ── the notice (AC 4) ────────────────────────────────────────────────────────
  it('⭐⭐ the notice is queued AFTER the COMMIT, for the instant the poll opens, and only by an approval', async () => {
    const p = await pariwar();
    jobs.length = 0;
    visibleAtEnqueue = [];
    const now = await waiting(p);
    const later = await waiting(p, { valid_from: at(3 * DAY) });
    await act('superAdmin', p, now, 'approve', { submission: 1 });
    expect(jobs).toEqual([]);
    const a = await ok(act('t1', p, now, 'approve', { submission: 1 }));
    const b = await ok(act('t1', p, later, 'approve', { submission: 1 }));
    // Another connection already reads it as approved: the fastest worker cannot find "not published".
    expect(visibleAtEnqueue).toEqual(['published', 'published']);
    expect(jobs.map((j) => [j.surveyId, j.startAfter.toISOString()])).toEqual([[now, a['valid_from']], [later, b['valid_from']]]);
    expect([a['display_state'], b['display_state']]).toEqual(['open', 'scheduled']);
    expect(Date.parse(a['valid_from'] as string)).toBe(Date.parse(a['published_at'] as string));
    expect(Date.parse(b['valid_from'] as string)).toBeGreaterThan(Date.now() + 2 * DAY);
  });

  // ── the member (AC 5 to 8, 11, 15) ───────────────────────────────────────────
  describe('the member', () => {
    it('⭐⭐ no number before voting, at any depth of the raw answer; afterwards the result, their own vote counted; ⛔ never what they chose', async () => {
      const p = await pariwar();
      const id = await open(p, { questions: [question('multi_choice')], response_threshold: 25 });
      const [m1, m2] = [await member(p, 'lock-in'), await member(p, 'lapsed-unpaid')];
      expect((await vote(m1, p, id, [A, B])).status).toBe(201);
      const list = await asMember(m2, p);
      const before = await asMember(m2, p, `/${id}`);
      expect([viewIn(list, id), before.body['view'], before.body['result'], before.body['decision']]).toEqual(['to_vote', 'to_vote', null, null]);
      for (const raw of [list.raw, before.raw]) {
        for (const word of ['votes', 'share_pct', 'count', 'threshold', 'status', 'actor', 'Trustee', 'approved']) expect(raw, word).not.toContain(word);
      }
      const voted = await vote(m2, p, id, [A]);
      expect(Object.keys(voted.body).sort()).toEqual(['submitted_at', 'survey_id']);
      const after = await asMember(m2, p, `/${id}`);
      expect(after.body).toMatchObject({ view: 'voted', result: { votes: 2, choices: [{ option_id: A, share_pct: 100 }, { option_id: B, share_pct: 50 }] } });
      // The two voters chose differently and read the same.
      expect((await asMember(m1, p, `/${id}`)).raw).toBe(after.raw);
      expect(viewIn(await asMember(m2, p), id)).toBe('voted');
    });

    it('⭐⭐ a poll nobody approved, one that opens later, a person who has not joined, another Pariwar: a 404 with one status and one code', async () => {
      const p = await pariwar();
      const m = await member(p);
      const shape = (r: Res) => [r.status, codeOf(r)];
      const hidden = [await draft(p), await waiting(p), await open(p, { valid_from: at(DAY) })];
      const discarded = await draft(p);
      await ok(act('writer', p, discarded, 'close'));
      for (const id of [...hidden, discarded, randomUUID()]) {
        expect(shape(await asMember(m, p, `/${id}`)), id).toEqual([404, 'survey.not_found']);
        expect(shape(await vote(m, p, id, [A])), id).toEqual([404, 'survey.not_found']);
      }
      expect((await asMember(m, p)).body).toEqual({ items: [], next_offset: null, may_ask: true });
      const live = await open(p);
      const early = await member(p, 'pending-fee');
      expect((await asMember(early, p)).body).toEqual({ items: [], next_offset: null, may_ask: false });
      expect(shape(await vote(early, p, live, [A]))).toEqual([404, 'survey.not_found']);
      // A 403 would confirm that the other Pariwar exists.
      const other = await pariwar();
      expect((await asMember(m, p, '', other)).status).toBe(404);
      expect((await asMember(m, p, `/${live}`, other)).status).toBe(404);
    });

    // Story 7.29 (AC 10, DL7) — who is not ASKED still finds every poll. The rule itself, state by state: the domain's `poll-notice.spec.ts`.
    it('⭐⭐ may the app ask them to vote? Not one whose death is reported, nor a removed one; the list is the same for all, and nothing says why', async () => {
      const p = await pariwar();
      const id = await open(p);
      const [usual, reported, removed] = [await member(p), await member(p), await member(p)];
      const client = await td.pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(`SET LOCAL app.claim_state_writer = 'on'`);
        await client.query(
          `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
           VALUES ($1, $2, $3, '{helpline}', 'intake_pending', 1)`,
          [randomUUID(), p, reported],
        );
        await client.query('COMMIT');
      } finally {
        client.release();
      }
      await td.pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.moderation.terminated', '{}'::jsonb, 900, $2)`,
        [removed, p],
      );
      const [a, b, c] = [await asMember(usual, p), await asMember(reported, p), await asMember(removed, p)];
      expect([a, b, c].map((r) => r.body['may_ask'])).toEqual([true, false, false]);
      for (const r of [b, c]) {
        expect({ ...r.body, may_ask: true }).toEqual(a.body);
        expect(viewIn(r, id)).toBe('to_vote');
        for (const word of ['death', 'deceased', 'claim', 'removed', 'terminated', 'reason']) expect(r.raw, word).not.toContain(word);
      }
      expect((await vote(removed, p, id, [A])).status).toBe(201);
    });

    it('⭐ one vote: the same key replays its 201, a new one is a 409; an unknown choice is a 422; both headers are needed', async () => {
      const p = await pariwar();
      const id = await open(p);
      const m = await member(p);
      expect((await vote(m, p, id, [A], randomUUID(), ['idempotency-key'])).status).toBe(400);
      expect((await vote(m, p, id, [A], randomUUID(), ['x-turnstile-token'])).status).toBe(400);
      expect(codeOf(await vote(m, p, id, [randomUUID()]))).toBe('survey.answer_invalid');
      const key = randomUUID();
      const first = await vote(m, p, id, [A], key);
      expect(first.status).toBe(201);
      expect(await vote(m, p, id, [A], key)).toEqual(first);
      const second = await vote(m, p, id, [A]);
      expect([second.status, codeOf(second)]).toEqual([409, 'survey.already_responded']);
    });

    it('⭐⭐ a changed choice after a lost answer is not answered "recorded": the first vote stands and it is said, however late the press (M18)', async () => {
      const p = await pariwar();
      const id = await open(p);
      const m = await member(p);
      const key = randomUUID();
      expect((await vote(m, p, id, [A], key)).status).toBe(201);
      const said = async () => {
        const again = await vote(m, p, id, [B], key);
        for (const tick of [A, B]) expect(again.raw).not.toContain(tick);
        return [again.status, codeOf(again)];
      };
      const OTHER = [409, 'survey.other_vote_recorded'];
      expect(await said()).toEqual(OTHER); // the replay is there
      await td.pool.query(`UPDATE idempotency_keys SET expires_at = now() - interval '1 second' WHERE key LIKE $1`, [`%:${key}`]);
      expect(await said()).toEqual(OTHER); // its time is up, not yet cleared away: the stored reply cannot be read
      await td.pool.query('DELETE FROM idempotency_keys WHERE key LIKE $1', [`%:${key}`]);
      expect(await said()).toEqual(OTHER); // cleared away: the press reaches the vote again
      // ⛔ A new key learns nothing about the ticks, so nobody can guess how the member voted.
      for (const tick of [A, B]) expect(codeOf(await vote(m, p, id, [tick]))).toBe('survey.already_responded');
      const { rows } = await td.pool.query('SELECT option_ids::text AS ticks FROM survey_responses WHERE survey_id = $1', [id]);
      expect(rows).toEqual([{ ticks: `{${A}}` }]);
    });

    it('⭐ one key sent to two polls is two votes: the key belongs to the poll', async () => {
      const p = await pariwar();
      const [one, two] = [await open(p), await open(p)];
      const m = await member(p);
      const key = randomUUID();
      const sent = [await vote(m, p, one, [A], key), await vote(m, p, two, [A], key)];
      expect(sent.map((r) => [r.status, r.body['survey_id']])).toEqual([[201, one], [201, two]]);
    });

    it('⭐ no option id in the log lines of a vote, a replay or a refusal (AC 7)', async () => {
      const p = await pariwar();
      const id = await open(p);
      const m = await member(p);
      const lines: string[] = [];
      const logged = await buildServer(td.deps, { logStream: new Writable({ write: (chunk, _enc, done) => (lines.push(String(chunk)), done()) }) });
      try {
        const key = randomUUID();
        const send = (tick: string) =>
          logged.inject({
            method: 'POST', url: `/api/v1/p/${p}/member/surveys/${id}/responses`, payload: { answers: [{ question_id: Q, selected_option_ids: [tick] }] },
            headers: { authorization: `Bearer ${signAccessToken(logged, { memberId: m, pariwarId: p, deviceId: 'test-device' }, 15 * 60 * 1000)}`, origin: 'http://localhost:3001', 'x-turnstile-token': 'test-token', 'idempotency-key': key },
          });
        expect([(await send(A)).statusCode, (await send(A)).statusCode, (await send(B)).statusCode]).toEqual([201, 201, 409]);
      } finally {
        await logged.close();
      }
      const all = lines.join('');
      expect(all).toContain(id); // the requests were logged
      for (const tick of [A, B]) expect(all).not.toContain(tick);
    });

    it('⭐ a written text beside the ticks is refused (no written answers)', async () => {
      const p = await pariwar();
      const id = await open(p);
      const m = await member(p);
      const r = await app.inject({
        method: 'POST', url: `/api/v1/p/${p}/member/surveys/${id}/responses`, payload: { answers: [{ question_id: Q, selected_option_ids: [A], answer_text: 'my own words' }] },
        headers: { ...memberHeaders(m, p), 'x-turnstile-token': 'test-token', 'idempotency-key': randomUUID() },
      });
      expect([r.statusCode, codeOf({ status: r.statusCode, body: r.json() as Json, raw: r.body })]).toEqual([422, 'survey.answer_invalid']);
    });

    it('⭐⭐ stopped: gone for one who did not vote; one who did reads that it was stopped, ⛔ without its words', async () => {
      const p = await pariwar();
      const id = await open(p, { title: 'NAMES A FAMILY', title_hi: 'परिवार का नाम' });
      const [voter, other] = [await member(p), await member(p)];
      await vote(voter, p, id, [A]);
      await ok(act('t1', p, id, 'stop', { note: 'SECRET NOTE' }));
      expect(viewIn(await asMember(other, p), id)).toBeNull();
      expect((await asMember(other, p, `/${id}`)).status).toBe(404);
      const seen = [await asMember(voter, p), await asMember(voter, p, `/${id}`)];
      expect(viewIn(seen[0]!, id)).toBe('stopped');
      expect(seen[1]!.body).toEqual({
        survey_id: id, view: 'stopped', title: null, body: null, title_hi: null, body_hi: null, valid_until: null, questions: [], result: null, decision: null,
      });
      for (const r of seen) for (const word of ['FAMILY', 'परिवार', 'SECRET', 'Trustee', 'drives']) expect(r.raw, word).not.toContain(word);
      const late = await vote(other, p, id, [A]);
      expect([late.status, codeOf(late)]).toEqual([409, 'survey.invalid_state']);
    });

    /** Every statement of every connection the API takes from its pool goes through `answer`, until the returned function is called. */
    function intercept(answer: (text: string, seen: { voted: boolean }, send: (sql?: string) => Promise<unknown>) => Promise<unknown>): () => void {
      const pool = td.pool as pg.Pool;
      const connect = pool.connect.bind(pool);
      pool.connect = (async (...args: unknown[]) => {
        if (args.length > 0) return (connect as (...a: unknown[]) => unknown)(...args); // `pool.query`'s own use
        const client = await connect();
        const query = client.query.bind(client) as (...a: unknown[]) => Promise<unknown>;
        const seen = { voted: false };
        client.query = ((...q: unknown[]) => {
          const text = typeof q[0] === 'string' ? q[0] : ((q[0] as { text?: string }).text ?? '');
          if (/insert into "survey_responses"/i.test(text)) seen.voted = true;
          return answer(text, seen, (sql) => (sql === undefined ? query(...q) : query(sql)));
        }) as typeof client.query;
        const release = client.release.bind(client);
        client.release = ((e?: Error | boolean) => {
          client.query = query as typeof client.query;
          client.release = release;
          release(e);
        }) as typeof client.release;
        return client;
      }) as typeof pool.connect;
      return () => {
        pool.connect = connect;
      };
    }

    it('⭐⭐ the COMMIT of a vote fails: the same key does ⛔ not answer 201 for a vote that is not there, and pressing again counts it (Task 4.4)', async () => {
      const p = await pariwar();
      const id = await open(p);
      const m = await member(p);
      const key = randomUUID();
      const restore = intercept((text, { voted }, send) =>
        voted && text === 'COMMIT' ? send('ROLLBACK').then(() => Promise.reject(new Error('the COMMIT failed'))) : send(),
      );
      try {
        expect((await vote(m, p, id, [A], key)).status).toBe(500);
        // ⛔ Not a stored 201: it is tried again, and fails again.
        expect((await vote(m, p, id, [A], key)).status).toBe(500);
      } finally {
        restore();
      }
      expect((await asMember(m, p, `/${id}`)).body['view']).toBe('to_vote');
      expect((await vote(m, p, id, [A], key)).status).toBe(201);
      expect((await asMember(m, p, `/${id}`)).body).toMatchObject({ view: 'voted', result: { votes: 1 } });
    });

    it('⭐ the vote is in but its replay could not be recorded: 201, the key stays held, and the poll says they voted (AC 15)', async () => {
      const p = await pariwar();
      const id = await open(p);
      const m = await member(p);
      const key = randomUUID();
      const restore = intercept((text, _seen, send) =>
        /UPDATE idempotency_keys\s+SET status = 'completed'/.test(text) ? Promise.reject(new Error('the store is gone')) : send(),
      );
      try {
        expect((await vote(m, p, id, [A], key)).status).toBe(201);
      } finally {
        restore();
      }
      expect(codeOf(await vote(m, p, id, [A], key))).toBe('survey.idempotency_in_progress');
      expect((await asMember(m, p, `/${id}`)).body['view']).toBe('voted');
    });
  });

  // ── the decision (AC 8 to 11, 13) ────────────────────────────────────────────
  describe('two trustees decide', () => {
    it('⭐⭐ the whole way: not before the end; a reason exactly when it is owed; a different trustee; then every member who has joined reads it', async () => {
      const p = await pariwar('Vishwas');
      const id = await open(p);
      const [voter, other] = [await member(p), await member(p)];
      await vote(voter, p, id, [A]);
      const enter = (who: Who, body: Json) => act(who, p, id, 'decisions', { option_ids: null, other: null, reason: null, ...body });
      expect(codeOf(await enter('t1', { option_ids: [A] }))).toBe('survey.not_ended');
      await end(id);
      expect((await asMember(voter, p, `/${id}`)).body).toMatchObject({ view: 'ended', result: { votes: 1 }, decision: null });
      expect((await asMember(other, p, `/${id}`)).status).toBe(404);
      expect((await ok(call('t1', 'GET', base(p, `/${id}/aggregate`))))['leading_option_ids']).toEqual([A]);

      const reason = { text: 'Two is too few.', text_hi: 'दो बहुत कम है।' };
      const owed = await enter('t1', { option_ids: [B] });
      expect([owed.status, codeOf(owed)]).toEqual([409, 'survey.reason_required']);
      expect(codeOf(await enter('t1', { option_ids: [B], reason: { ...reason, text_hi: ' ' } }))).toBe('survey.reason_required');
      expect(codeOf(await enter('t1', { option_ids: [A], reason }))).toBe('survey.reason_not_owed');
      const bad = await enter('t1', { option_ids: [A, B], reason });
      expect([bad.status, codeOf(bad)]).toEqual([422, 'survey.decision_invalid']);
      const entered = (await ok(enter('t1', { option_ids: [B], reason })))['decision'] as Json;
      expect(entered).toMatchObject({ option_ids: [B], reason, entered_by_display: NAMES.t1, entered_by_you: true, approved_at: null });
      // Members read nothing of it yet.
      expect((await asMember(voter, p, `/${id}`)).body['decision']).toBeNull();
      expect(codeOf(await enter('t2', { option_ids: [A] }))).toBe('survey.decision_exists');
      expect(codeOf(await act('t2', p, id, 'stop', { note: 'x' }))).toBe('survey.decision_waiting');

      const approve = `decisions/${entered['decision_id'] as string}/approve`;
      expect(codeOf(await act('t1', p, id, approve))).toBe('survey.decision_same_person');
      const done = await ok(act('t2', p, id, approve));
      expect(done['decision']).toMatchObject({ entered_by_you: false, approved_by_display: NAMES.t2 });
      expect(codeOf(await act('t2', p, id, approve))).toBe('survey.invalid_state');
      expect(codeOf(await act('t2', p, id, `decisions/${entered['decision_id'] as string}/withdraw`))).toBe('survey.invalid_state');
      expect(codeOf(await act('t2', p, id, 'stop', { note: 'x' }))).toBe('survey.decided');
      // The list carries it too: "Decided" comes from there.
      const row = ((await ok(call('writer', 'GET', base(p))))['items'] as Json[]).find((s) => s['survey_id'] === id);
      expect(row?.['decision']).toMatchObject({ approved_by_display: NAMES.t2 });

      const decision = { heading: 'plain', option_ids: [B], other: null, reason };
      const [seen, unseen] = [await asMember(voter, p, `/${id}`), await asMember(other, p, `/${id}`)];
      expect(seen.body).toMatchObject({ view: 'decided_voted', result: { votes: 1 }, decision });
      expect(unseen.body).toMatchObject({ view: 'decided', result: null, decision });
      for (const r of [seen, unseen]) for (const word of [NAMES.t1, NAMES.t2, 'entered', 'approved']) expect(r.raw, word).not.toContain(word);
    });

    it('⭐ the first trustee`s grant is gone: refused, and it can be withdrawn; "something else" is a decision too', async () => {
      const p = await pariwar();
      const id = await open(p);
      await end(id);
      const other = { text: 'We wait until March.', text_hi: 'हम मार्च तक रुकेंगे।' };
      const entered = await ok(act('t1', p, id, 'decisions', { option_ids: null, other, reason: null }));
      expect(entered['decision']).toMatchObject({ option_ids: null, other });
      const d = (entered['decision'] as { decision_id: string }).decision_id;
      await td.pool.query('DELETE FROM role_grants WHERE user_id = $1 AND pariwar_id = $2', [people.t1.userId, p]);
      expect(codeOf(await act('t2', p, id, `decisions/${d}/approve`))).toBe('survey.first_trustee_left');
      expect((await ok(act('t2', p, id, `decisions/${d}/withdraw`)))['decision']).toBeNull();
    });

    it('⭐⭐ the lines on every page: each trustee their own, and nobody else any (AC 13)', async () => {
      const p = await pariwar('Lines');
      const lines = async (who: Who) =>
        ((await ok(call(who, 'GET', '/api/v1/admin/surveys/waiting?limit=500')))['items'] as { pariwar_id: string; display_name: string; kind: string }[])
          .filter((l) => l.pariwar_id === p)
          .map((l) => [l.display_name, l.kind]);
      const id = await waiting(p);
      expect(await lines('t1')).toEqual([['Lines', 'approve']]);
      for (const who of ['superAdmin', 'writer', 'nobody'] as const) expect(await lines(who), who).toEqual([]);
      await ok(act('t1', p, id, 'approve', { submission: 1 }));
      await end(id);
      expect(await lines('t2')).toEqual([['Lines', 'decide']]);
      await ok(act('t1', p, id, 'decisions', { option_ids: [A], other: null, reason: null }));
      expect([await lines('t1'), await lines('t2')]).toEqual([[], [['Lines', 'approve_decision']]]);
      expect(await lines('superAdmin')).toEqual([]);
    });
  });

  // ── the audit lines (AC 7, 17) ───────────────────────────────────────────────
  it('⭐⭐ each act has its own line, a refused one none, and no line holds words, a note, a reason, a choice or a member', async () => {
    const p = await pariwar();
    const m = await member(p);
    const id = await draft(p);
    await ok(act('writer', p, id, 'send'));
    await ok(act('writer', p, id, 'take-back'));
    await ok(act('writer', p, id, 'send'));
    await ok(act('t1', p, id, 'send-back', { submission: 2, note: 'PLANTED NOTE' }));
    await ok(act('writer', p, id, 'send'));
    await act('superAdmin', p, id, 'approve', { submission: 3 });
    await ok(act('t1', p, id, 'approve', { submission: 3 }));
    await vote(m, p, id, [A]);
    await end(id);
    const reason = { text: 'PLANTED REASON', text_hi: 'कारण' };
    const enter = async () => ((await ok(act('t1', p, id, 'decisions', { option_ids: [B], other: null, reason })))['decision'] as { decision_id: string }).decision_id;
    await ok(act('t2', p, id, `decisions/${await enter()}/withdraw`));
    await ok(act('t2', p, id, `decisions/${await enter()}/approve`));
    const stopped = await open(p);
    await ok(act('t2', p, stopped, 'stop', { note: 'PLANTED NOTE' }));

    const of = async (survey: string) =>
      (await td.pool.query<{ action: string; row: string }>(`SELECT action, to_jsonb(a)::text AS row FROM audit_log_entries a WHERE resource_locator = $1 ORDER BY seq`, [`survey:${survey}`])).rows;
    const EXPECTED = [
      'survey.created', 'survey.sent_for_approval', 'survey.taken_back', 'survey.sent_for_approval', 'survey.sent_back', 'survey.sent_for_approval', 'survey.approved',
      'survey.decision_entered', 'survey.decision_withdrawn', 'survey.decision_entered', 'survey.decision_approved',
    ];
    // The lines are written behind the answer.
    const own = async () => (await of(id)).filter((r) => r.action.startsWith('survey.'));
    await expect.poll(async () => (await own()).length, { timeout: 5_000 }).toBe(EXPECTED.length);
    expect((await own()).map((r) => r.action).sort()).toEqual([...EXPECTED].sort());
    await expect.poll(async () => (await of(stopped)).map((r) => r.action), { timeout: 5_000 }).toContain('survey.stopped');
    for (const { action, row } of [...(await of(id)), ...(await of(stopped))]) {
      for (const planted of ['PLANTED', 'Drives', A, B, m]) expect(row, `${action} ${planted}`).not.toContain(planted);
    }
  });

  // ── the results (10.15 AC7) ──────────────────────────────────────────────────
  it('the aggregate and an old poll`s written answers carry no member identity; the written answers are the WRITER`s to read', async () => {
    const p = await pariwar();
    const id = await open(p, { response_threshold: 1 });
    const m = await member(p);
    await vote(m, p, id, [A]);
    const agg = await call('writer', 'GET', base(p, `/${id}/aggregate`));
    expect(agg.raw).not.toContain(m);
    // ⚠ INFORMATIONAL only — it gates nothing (LBD-1). Every declared option present, including at zero.
    expect(agg.body).toMatchObject({ response_count: 1, threshold_met: true, questions: [{ option_counts: [{ option_id: A, count: 1 }, { option_id: B, count: 0 }] }] });

    // A poll from before Story 7.22, written by the owner.
    const old = randomUUID();
    await td.pool.query(
      `INSERT INTO surveys (survey_id, pariwar_id, questions, audience_scope, valid_from, valid_until, status, published_at, created_by_actor_id, writer_actor_ids)
       VALUES ($1, $2, $3, 'members-all', now() - interval '2 days', now() + interval '1 day', 'published', now(), $4, ARRAY[$4]::uuid[])`,
      [old, p, JSON.stringify([{ question_id: Q_TEXT, question_text: 'x', question_text_hi: 'x', type: 'free_text' }]), people.writer.userId],
    );
    await td.pool.query(`INSERT INTO survey_responses (pariwar_id, survey_id, member_id, answers) VALUES ($1, $2, $3, $4)`, [
      p, old, m, JSON.stringify([{ question_id: Q_TEXT, answer_text: 'please give more notice' }]),
    ]);
    const url = base(p, `/${old}/questions/${Q_TEXT}/free-text`);
    const text = await call('writer', 'GET', url);
    expect(text.raw).not.toContain(m);
    expect((text.body['items'] as Json[]).map((a) => Object.keys(a).sort())).toEqual([['answer_text', 'submitted_at']]);
    expect(codeOf(await call('t1', 'GET', url))).toBe('authz.forbidden');
    // Staff can open it; members do not see it: no trustee stands behind it (Task 2.11).
    expect((await ok(call('t1', 'GET', base(p, `/${old}`))))['approved_by_display']).toBeNull();
    expect((await asMember(await member(p), p, `/${old}`)).status).toBe(404);
  });
});
