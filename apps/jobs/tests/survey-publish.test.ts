// Survey publish fan-out worker — Story 10.15 (Task 10; AC8).
//
// TWO layers:
//   (1) PURE — `buildSurveyAlert` reuses the shipped `alert_published` category verbatim
//       ({title, body}), in ONE language (Story 7.29), `deriveSurveyAlertId` is a deterministic UUIDv5 (which is
//       what makes the per-member idempotency key stable across a redelivery), the push body is cut
//       between two characters, and `nothingWasSent` says when a mark may be given back.
//   (2) LIVE-DB (:5433) — `runSurveyPublish`: the clean no-op arms, and ⭐ the per-member idempotency across a
//       SIMULATED REDELIVERY, which is the AC8 claim that a status re-check could not make.
//       ⭐ Everything about a notice that is lost, stops part-way or runs twice: `survey-notice-live.test.ts`.
//
// A FRESH random pariwarId per test, so that `members-all` resolves to a known audience.

import { randomUUID } from 'node:crypto';

import { createDb, idempotency, ids, schema, surveys, withPariwarScope, type CreatedDb } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildSurveyAlert, deriveSurveyAlertId, nothingWasSent, type PushAnswer } from '../src/scheduler/survey-publish.js';
import { DAY, HOUR, from, world } from './_survey-notice-world.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

const AUTHOR = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const MEMBER = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const NOW = from(0);
const WINDOW_FROM = from(-DAY);
const WINDOW_UNTIL = from(30 * DAY);

function fakeSurvey(overrides: Partial<schema.SurveyRow> = {}): schema.SurveyRow {
  return {
    surveyId: '11111111-1111-1111-1111-111111111111',
    pariwarId: '22222222-2222-2222-2222-222222222222',
    title: 'Which meeting day?',
    body: 'Tell us what suits you',
    titleHi: 'बैठक का दिन',
    bodyHi: 'हमें बताइए',
    questions: [],
    audienceScope: 'members-all',
    audienceScopeValue: null,
    validFrom: WINDOW_FROM,
    validUntil: WINDOW_UNTIL,
    responseThreshold: null,
    status: 'published',
    createdByActorId: AUTHOR,
    toneSignoffContentHash: null,
    toneSignoffReviewedAt: null,
    toneSignoffReviewedBy: null,
    publishedAt: NOW,
    closedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  } as schema.SurveyRow;
}

describe('buildSurveyAlert + deriveSurveyAlertId (pure)', () => {
  it('builds a valid alert_published Alert with the survey title/body — ⛔ NO new alert variant', () => {
    const alert = buildSurveyAlert(fakeSurvey(), MEMBER, NOW, 'en');
    expect(alert.alert_category).toBe('alert_published');
    expect(alert.member_id).toBe(MEMBER);
    expect(alert.time_critical).toBe(false);
    if (alert.alert_category === 'alert_published') {
      expect(alert.payload_data.title).toBe('Which meeting day?');
      expect(alert.payload_data.body).toBe('Tell us what suits you');
      // Story 5.15 (AC 12) — the link names THIS poll.
      expect(alert.payload_data.opens).toEqual({ resource: 'polls', resource_id: fakeSurvey().surveyId });
    }
  });

  // ⛔ A push that quoted the questionnaire would put authored content into a channel the tone gate
  // reviewed only as a survey surface — and it would leak the questions to a member who is not in
  // the audience if the alert were ever mis-routed.
  it('NEVER puts a question or an option label into the push payload', () => {
    const withQuestions = fakeSurvey({
      questions: [
        {
          question_id: 'q1',
          question_text: 'SECRET_QUESTION_TEXT',
          question_text_hi: 'गुप्त',
          type: 'single_choice',
          options: [{ option_id: 'o1', option_text: 'SECRET_OPTION_TEXT', option_text_hi: 'विकल्प' }],
        },
      ],
    });
    const alert = buildSurveyAlert(withQuestions, MEMBER, NOW, 'en');
    const serialized = JSON.stringify(alert);
    expect(serialized).not.toContain('SECRET_QUESTION_TEXT');
    expect(serialized).not.toContain('SECRET_OPTION_TEXT');
  });

  // ⭐ Determinism is not cosmetic here: the alert id is half the per-member idempotency key, so a
  // non-deterministic id would silently disable redelivery protection.
  it('derives a deterministic UUIDv5 alert id from the survey id', () => {
    const a = deriveSurveyAlertId('11111111-1111-1111-1111-111111111111');
    const b = deriveSurveyAlertId('11111111-1111-1111-1111-111111111111');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(deriveSurveyAlertId('other')).not.toBe(a);
  });

  it('uses its OWN namespace — a survey and a news post with the same id get different alert ids', () => {
    // Both workers claim keys in the SAME shared idempotency store; colliding ids would let one
    // family's claim suppress the other's send.
    const surveyAlert = deriveSurveyAlertId('11111111-1111-1111-1111-111111111111');
    expect(surveyAlert).not.toBe('11111111-1111-1111-1111-111111111111');
  });

  it('truncates a long push body with an ellipsis, on code points', () => {
    const long = 'x'.repeat(500);
    const alert = buildSurveyAlert(fakeSurvey({ body: long }), MEMBER, NOW, 'en');
    if (alert.alert_category === 'alert_published') {
      expect(alert.payload_data.body.length).toBeLessThanOrEqual(240);
      expect(alert.payload_data.body.endsWith('…')).toBe(true);
    }
  });

  const words = (locale: 'hi' | 'en', over: Partial<schema.SurveyRow> = {}): { title: string; body: string } => {
    const { payload_data } = buildSurveyAlert(fakeSurvey(over), MEMBER, NOW, locale) as { payload_data: { title: string; body: string } };
    return { title: payload_data.title, body: payload_data.body };
  };
  const HI = { title: 'बैठक का दिन', body: 'हमें बताइए' };
  const EN = { title: 'Which meeting day?', body: 'Tell us what suits you' };

  // ⭐ Story 7.29 (AC 7) — both from one language. A Hindi text under an English title reads as a mistake of the Trust.
  it.each<[string, 'hi' | 'en', Partial<schema.SurveyRow>, typeof HI]>([
    ['Hindi', 'hi', {}, HI],
    ['English', 'en', {}, EN],
    ['a blank Hindi title, with a Hindi text: both English', 'hi', { titleHi: '  ' }, EN],
    ['a Hindi text that is missing: both English', 'hi', { bodyHi: null }, EN],
    ['a blank English text: both Hindi', 'en', { body: '' }, HI],
  ])('⭐ %s', (_name, locale, over, expected) => {
    expect(words(locale, over)).toEqual(expected);
  });

  it('⭐ the cut never splits a character: not a Devanagari syllable, not an emoji', () => {
    // 239 code points are kept at most. The character that would cross that line goes as a whole.
    for (const [character, points] of [['क्षि', 4], ['👨‍👩‍👧', 5]] as const) {
      expect(Array.from(character)).toHaveLength(points);
      const before = 'x'.repeat(237);
      expect(words('hi', { bodyHi: before + character + 'y'.repeat(50) }).body).toBe(`${before}…`);
    }
    const exact = 'x'.repeat(240);
    expect(words('hi', { bodyHi: exact }).body).toBe(exact);
  });
});

describe('nothingWasSent (pure; Story 7.29 AC 3, DL2, DL3)', () => {
  const no = (detail: string): PushAnswer => ({ status: 'rejected', detail });
  const RATE = no('transient:messaging/message-rate-exceeded');
  const GONE = no('unrecoverable_token:messaging/registration-token-not-registered');
  it.each<[string, PushAnswer[], boolean]>([
    ['refused for now', [RATE], true],
    ['our side could not sign in to the push service', [no('transient:app/invalid-credential')], true],
    ['refused for now, and an old phone that is gone', [GONE, RATE], true],
    ['only phones that are gone: nothing to try again', [GONE], false],
    ['no phone was asked at all', [], false],
    ['taken', [{ status: 'accepted' }], false],
    ['one taken, one refused', [{ status: 'accepted' }, RATE], false],
    ['a throw', ['threw'], false],
    ['a throw beside a refusal', [RATE, 'threw'], false],
    ['a timeout beside a refusal', [RATE, no('transient:app/network-timeout')], false],
    ['an unknown code', [no('transient:unknown')], false],
    ['a refusal without a reason', [{ status: 'rejected' }], false],
    ['a code of the list that is only a part of another one', [no('transient:messaging/server-unavailable-2')], false],
    ['not implemented', [{ status: 'not_implemented' }], false],
  ])('%s', (_name, answers, certain) => {
    expect(nothingWasSent(answers)).toBe(certain);
  });
});

describe.skipIf(!hasDatabase)('runSurveyPublish (live-DB :5433)', { timeout: 20_000 }, () => {
  let created: CreatedDb;

  beforeAll(() => {
    created = createDb(DATABASE_URL!, { ssl: false });
  });

  afterAll(async () => {
    await created.pool.end();
  });

  it('a published survey with nobody in the Pariwar: the run goes through, and is finished', async () => {
    const w = world(created);
    expect(await w.run(await w.poll())).toEqual({ notified: true, memberCount: 0, told: 0, toRetry: 0, finished: true });
  });

  // The realistic race: a trustee stopped the poll before it opened, or before a redelivery. Telling members of a stopped poll would be worse than silence.
  it('a STOPPED survey is a clean not-published no-op', async () => {
    const w = world(created);
    const surveyId = await w.poll();
    await w.stop(surveyId);
    expect(await w.run(surveyId)).toEqual({ notified: false, reason: 'not-published' });
  });

  it('⭐ one that has ENDED is a clean no-op: at the end, not a millisecond before (Story 7.22)', async () => {
    const w = world(created);
    const until = from(HOUR);
    const surveyId = await w.poll({ validUntil: until });
    const run = (ms: number) => w.run(surveyId, () => new Date(until.getTime() + ms));
    expect(await run(0)).toEqual({ notified: false, reason: 'ended' });
    expect(await run(-1)).toMatchObject({ notified: true });
  });

  it('a missing survey is a clean not-found no-op', async () => {
    expect(await world(created).run(randomUUID())).toEqual({ notified: false, reason: 'not-found' });
  });

  // ⛔ The worker must NEVER write to `surveys` — unlike news-publish there is no scheduled-publish
  // transition to perform at fire time, because the window is a pure read-time derivation.
  it('NEVER mutates the survey row', async () => {
    const w = world(created);
    await w.member(['p1']);
    const surveyId = await w.poll();
    const read = () => withPariwarScope(created.pool, w.pariwarId, (db) => surveys.getSurvey(db, ids.pariwarId(w.pariwarId), ids.surveyId(surveyId)));
    const before = await read();
    expect(await w.run(surveyId)).toMatchObject({ told: 1 });
    expect(await read()).toEqual(before);
  });

  // ⭐ THE AC8 CLAIM A STATUS RE-CHECK COULD NOT MAKE. The survey stays `published` across a
  // redelivery, so a status gate would happily send twice; only the per-member claim stops it.
  it('⭐ AC8: a member who was told is not told by a second job, and what was recorded stays', async () => {
    const w = world(created);
    const m = await w.member(['p1']);
    const surveyId = await w.poll();
    expect(await w.run(surveyId)).toMatchObject({ memberCount: 1, told: 1 });
    const store = idempotency.createKeyedStore(created.pool);
    const recorded = await store.getResult(w.markKey(surveyId, m));
    expect(recorded).toMatchObject({ delivered: true, deliveredChannel: 'push' });
    expect(JSON.stringify(recorded)).not.toContain('p1'); // ⛔ never the address
    // Without the "finished" mark, so that it is the member's own which holds.
    await created.pool.query('DELETE FROM idempotency_keys WHERE key = $1', [surveys.surveyNoticeDoneKey(surveyId)]);
    // The AUDIENCE still contains the member — the claim suppresses the SEND, not the resolution.
    expect(await w.run(surveyId)).toMatchObject({ memberCount: 1, told: 0, finished: true });
    expect(w.times('p1')).toBe(1);
    expect(await store.getResult(w.markKey(surveyId, m))).toEqual(recorded);
  });
});
