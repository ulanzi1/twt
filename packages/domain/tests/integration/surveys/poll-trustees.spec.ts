// A trustee approves every poll, and two trustees decide after it — Story 7.22 (AC 1 to 3, 8 to 11, 13; `2026-12-27-674`; migration 0272).
//
// Who may do what, asked twice: of the domain, and of the DATABASE by direct SQL as `twt_app`. ⚠ A test that expects a refusal says WHICH one. Two
// people at the same moment are in `poll-concurrency.spec.ts`; the table's own rules in `../rls/survey-decisions-policy-regression.spec.ts`.
// Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { type SurveyId, type UserId, surveyDecisionId, userId as toUserId } from '../../../src/ids/index.js';
import { ToneReviewRequiredError } from '../../../src/tone-review/errors.js';
import {
  type EnterSurveyDecisionInput,
  SurveyActRefusedError,
  SurveyBilingualRequiredError,
  SurveyFrozenFieldError,
  SurveyNotFoundError,
  SurveyQuestionnaireInvalidError,
  SurveyStateError,
  approve,
  approveDecision,
  close,
  createDraft,
  enterDecision,
  getSurveyOrThrow,
  listStandingDecisions,
  listSurveysWaitingFor,
  sendBack,
  sendForApproval,
  stop,
  takeBack,
  updateSurvey,
  withdrawDecision,
} from '../../../src/surveys/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedRoleGrant } from '../_helpers.js';
import { expectPgError } from '../rls/_field-worker-login-shared.js';
import { A, B, C, DAY, HOUR, approvedPoll, asOwner, draftInput, endNow, from, ownPoll, ownVotes, question, world } from './_world.js';

const P = PARIWAR_A;
const refused = (code: string) => expect.objectContaining({ name: 'SurveyActRefusedError', code });
const guard = (words: RegExp) => ({ code: '23000', message: expect.stringMatching(words) });
const ONLY_TRUSTEES = guard(/surveys_guard: only a trustee_panel account at this Pariwar/);

const start = async () => {
  const { tx, client } = getTx();
  return { tx, client, w: await world(tx, client, P) };
};
type Ctx = Awaited<ReturnType<typeof start>>;

const act = (actorId: UserId, surveyId: SurveyId) => ({ pariwarId: P, surveyId, actorId, actorDisplay: `Name of ${actorId.slice(0, 4)}` });
const waiting = async ({ tx, w }: Ctx, over = {}) => {
  const d = await createDraft(tx, draftInput(P, w.writer, over));
  return sendForApproval(tx, P, d.surveyId, w.writer);
};

/** Everybody who must be refused, and why it is them. */
async function outsiders({ tx, client, w }: Ctx): Promise<[string, UserId][]> {
  return asOwner(client, P, async () => {
    const superAdmin = await seedRoleGrant(tx, P, { role: 'super_admin', scopeDimension: 'global', scopeValue: null as never });
    const elsewhere = await seedRoleGrant(tx, PARIWAR_B, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: PARIWAR_B });
    return [
      ['the Pariwar Admin who wrote it', w.writer],
      ['another Pariwar Admin', w.admin2],
      ['a Super Admin', toUserId(superAdmin)],
      ['a trustee of another Pariwar', toUserId(elsewhere)],
      ['nobody', toUserId(randomUUID())],
    ];
  });
}

describe.skipIf(!hasDatabase)('from the writer to a trustee (AC 1 to 4)', { timeout: 20_000 }, () => {
  setupLiveDb();

  it('⭐ a draft can be saved unfinished, and is sent only when it is complete and its end date is ahead', async () => {
    const { tx, w } = await start();
    const send = async (over: object) => {
      const d = await createDraft(tx, draftInput(P, w.writer, over));
      return sendForApproval(tx, P, d.surveyId, w.writer);
    };
    await expect(send({ titleHi: null })).rejects.toBeInstanceOf(SurveyBilingualRequiredError);
    await expect(send({ questions: [] })).rejects.toMatchObject({ violation: 'no_questions_to_publish' });
    const bare = question();
    bare.options = bare.options!.map((o) => ({ option_id: o.option_id, option_text: o.option_text, option_text_hi: o.option_text_hi, meaning_hi: o.meaning_hi }));
    await expect(send({ questions: [bare] })).rejects.toMatchObject({ violation: 'option_meaning_missing' });
    await expect(send({ validFrom: from(-2 * DAY), validUntil: from(-DAY) })).rejects.toEqual(refused('survey.end_passed'));
    const sent = await send({});
    expect(sent).toMatchObject({ status: 'draft', submission: 1, submittedByActorId: w.writer, returnedAt: null });
    expect(sent.submittedAt).not.toBeNull();
  });

  it('⭐ a written answer, two questions, and a poll for one state cannot be created', async () => {
    const { tx, w } = await start();
    const create = (over: object) => createDraft(tx, draftInput(P, w.writer, over));
    await expect(create({ questions: [{ ...question(), type: 'free_text', options: undefined }] })).rejects.toMatchObject({ violation: 'written_answers_not_offered' });
    await expect(create({ questions: [question(), { ...question(), question_id: randomUUID() }] })).rejects.toBeInstanceOf(SurveyQuestionnaireInvalidError);
    await expect(create({ audienceScope: 'state', audienceScopeValue: 'Bihar' })).rejects.toMatchObject({ code: 'survey.audience_unsupported' });
  });

  it('⭐⭐ while it waits nobody can change or discard it, only take it back; that makes nobody a writer', async () => {
    const ctx = await start();
    const { tx, w } = ctx;
    const s = await waiting(ctx);
    await expect(updateSurvey(tx, P, s.surveyId, { title: 'Other' }, w.writer)).rejects.toBeInstanceOf(SurveyStateError);
    await expect(close(tx, P, s.surveyId)).rejects.toBeInstanceOf(SurveyStateError);
    await expect(sendForApproval(tx, P, s.surveyId, w.writer)).rejects.toBeInstanceOf(SurveyStateError);
    const back = await takeBack(tx, P, s.surveyId);
    expect(back).toMatchObject({ submittedAt: null, submittedByActorId: null, submission: 1, writerActorIds: [w.writer] });
    expect((await updateSurvey(tx, P, s.surveyId, { title: 'Other' }, w.admin2)).writerActorIds).toEqual([w.writer, w.admin2]);
    // Sent by somebody who changed nothing: not a writer for that.
    expect((await sendForApproval(tx, P, s.surveyId, w.t2)).writerActorIds).toEqual([w.writer, w.admin2]);
  });

  it('⭐⭐ what was approved is what the trustee read: sent again since, the old approval and the old answer are refused, and it still waits (AC 3)', async () => {
    const ctx = await start();
    const { tx, w } = ctx;
    const first = await waiting(ctx);
    await takeBack(tx, P, first.surveyId);
    await updateSurvey(tx, P, first.surveyId, { title: 'Not what they read' }, w.writer);
    const again = await sendForApproval(tx, P, first.surveyId, w.writer);
    expect(again.submission).toBe(2);
    const old = { ...act(w.t1, first.surveyId), submission: 1 };
    await expect(approve(tx, old)).rejects.toBeInstanceOf(SurveyStateError);
    await expect(sendBack(tx, { ...old, note: 'x' })).rejects.toBeInstanceOf(SurveyStateError);
    expect(await getSurveyOrThrow(tx, P, first.surveyId)).toMatchObject({ status: 'draft', submission: 2, submittedByActorId: w.writer });
    expect((await approve(tx, { ...old, submission: 2 })).row.title).toBe('Not what they read');
  });

  it('⭐ sent back with a note: the draft carries who and why, until it is sent again', async () => {
    const ctx = await start();
    const { tx, w } = ctx;
    const s = await waiting(ctx);
    const answer = { ...act(w.t1, s.surveyId), submission: 1 };
    for (const note of ['', '   ', 'x'.repeat(501)]) await expect(sendBack(tx, { ...answer, note })).rejects.toEqual(refused('survey.note_required'));
    const back = await sendBack(tx, { ...answer, note: '  Say what four would cost.  ' });
    expect(back).toMatchObject({ status: 'draft', submittedAt: null, returnedByActorId: w.t1, returnedByDisplay: answer.actorDisplay, returnedNote: 'Say what four would cost.' });
    await updateSurvey(tx, P, s.surveyId, { title: 'Better' }, w.writer);
    expect((await getSurveyOrThrow(tx, P, s.surveyId)).returnedNote).toBe('Say what four would cost.');
    expect(await sendForApproval(tx, P, s.surveyId, w.writer)).toMatchObject({ submission: 2, returnedAt: null, returnedByDisplay: null, returnedNote: null });
  });

  it('⭐⭐ it opens at the approval when the start date has passed, else at the start date (AC 4)', async () => {
    const ctx = await start();
    const { tx, w } = ctx;
    const past = (await approve(tx, { ...act(w.t1, (await waiting(ctx)).surveyId), submission: 1 })).row;
    expect(past.validFrom).toEqual(past.publishedAt);
    const later = from(3 * DAY);
    const planned = (await approve(tx, { ...act(w.t1, (await waiting(ctx, { validFrom: later })).surveyId), submission: 1 })).row;
    expect(planned.validFrom).toEqual(later);
    expect(planned.publishedAt!.getTime()).toBeLessThan(later.getTime());
  });

  it('the end date passed while it waited: it can be sent back, not approved', async () => {
    const ctx = await start();
    const { tx, client, w } = ctx;
    const s = await waiting(ctx);
    await endNow(client, P, s.surveyId);
    const answer = { ...act(w.t1, s.surveyId), submission: 1 };
    await expect(approve(tx, answer)).rejects.toEqual(refused('survey.end_passed'));
    expect((await sendBack(tx, { ...answer, note: 'A new end date, please.' })).submittedAt).toBeNull();
  });

  // ── who (AC 2) ──
  it('⭐⭐ the Pariwar Admins, a Super Admin and a trustee of another Pariwar cannot approve, send back or stop — the domain', async () => {
    const ctx = await start();
    const { tx } = ctx;
    const s = await waiting(ctx);
    const open = await approvedPoll(tx, ctx.w, P);
    for (const [who, id] of await outsiders(ctx)) {
      const answer = { ...act(id, s.surveyId), submission: 1 };
      await expect(approve(tx, answer), who).rejects.toEqual(refused('survey.not_trustee'));
      await expect(sendBack(tx, { ...answer, note: 'x' }), who).rejects.toEqual(refused('survey.not_trustee'));
      await expect(stop(tx, { ...act(id, open.surveyId), note: 'x' }), who).rejects.toEqual(refused('survey.not_trustee'));
    }
    expect((await approve(tx, { ...act(ctx.w.t1, s.surveyId), submission: 1 })).row.status).toBe('published');
  });

  it('⭐⭐ the same people — the DATABASE, by direct SQL as the app role', async () => {
    const ctx = await start();
    const { client, w } = ctx;
    const s = await waiting(ctx);
    const open = await approvedPoll(ctx.tx, w, P);
    const approveSql = (id: string) =>
      client.query(
        `UPDATE surveys SET status = 'published', published_at = date_trunc('milliseconds', now()), tone_signoff_reviewed_at = date_trunc('milliseconds', now()),
                tone_signoff_content_hash = 'h', tone_signoff_reviewed_by = $2, approved_by_display = 'N', submitted_at = NULL, submitted_by_actor_id = NULL,
                valid_from = date_trunc('milliseconds', now()) WHERE survey_id = $1`,
        [s.surveyId, id],
      );
    const sendBackSql = (id: string) =>
      client.query(
        `UPDATE surveys SET submitted_at = NULL, submitted_by_actor_id = NULL, returned_at = now(), returned_by_actor_id = $2, returned_by_display = 'N', returned_note = 'n' WHERE survey_id = $1`,
        [s.surveyId, id],
      );
    const stopSql = (id: string) =>
      client.query(`UPDATE surveys SET status = 'closed', closed_at = now(), closed_by_actor_id = $2, closed_by_display = 'N', closed_note = 'n' WHERE survey_id = $1`, [open.surveyId, id]);
    for (const [, id] of await outsiders(ctx)) {
      await expectPgError(client, () => approveSql(id), ONLY_TRUSTEES);
      await expectPgError(client, () => sendBackSql(id), ONLY_TRUSTEES);
      await expectPgError(client, () => stopSql(id), ONLY_TRUSTEES);
    }
    // The same statements by a trustee pass, so nothing else was refusing them.
    await client.query('SAVEPOINT ok');
    expect((await approveSql(w.t2)).rowCount).toBe(1);
    await client.query('ROLLBACK TO SAVEPOINT ok');
    expect((await sendBackSql(w.t2)).rowCount).toBe(1);
    await client.query('ROLLBACK TO SAVEPOINT ok');
    expect((await stopSql(w.t2)).rowCount).toBe(1);
  });

  it('⭐⭐ a trustee who wrote it, or once changed somebody else`s draft, cannot approve it or send it back — domain and DATABASE', async () => {
    const ctx = await start();
    const { tx, client, w } = ctx;
    // t1 created this one; t2 only edited the Pariwar Admin's.
    const own = await createDraft(tx, draftInput(P, w.t1));
    await sendForApproval(tx, P, own.surveyId, w.writer);
    const edited = await createDraft(tx, draftInput(P, w.writer));
    await updateSurvey(tx, P, edited.surveyId, { title: 'Changed by a trustee' }, w.t2);
    await sendForApproval(tx, P, edited.surveyId, w.writer);

    await expect(approve(tx, { ...act(w.t1, own.surveyId), submission: 1 })).rejects.toBeInstanceOf(ToneReviewRequiredError);
    await expect(approve(tx, { ...act(w.t2, edited.surveyId), submission: 1 })).rejects.toEqual(refused('survey.own_poll'));
    for (const [id, surveyId] of [[w.t1, own.surveyId], [w.t2, edited.surveyId]] as const) {
      await expect(sendBack(tx, { ...act(id, surveyId), submission: 1, note: 'x' })).rejects.toEqual(refused('survey.own_poll'));
      await expectPgError(
        client,
        () =>
          client.query(
            `UPDATE surveys SET status = 'published', published_at = now(), tone_signoff_reviewed_at = now(), tone_signoff_content_hash = 'h', tone_signoff_reviewed_by = $2,
                    approved_by_display = 'N', submitted_at = NULL, submitted_by_actor_id = NULL WHERE survey_id = $1`,
            [surveyId, id],
          ),
        guard(/surveys_guard: a trustee who wrote this poll/),
      );
      await expectPgError(
        client,
        () =>
          client.query(
            `UPDATE surveys SET submitted_at = NULL, submitted_by_actor_id = NULL, returned_at = now(), returned_by_actor_id = $2, returned_by_display = 'N', returned_note = 'n' WHERE survey_id = $1`,
            [surveyId, id],
          ),
        guard(/surveys_guard: a trustee who wrote this poll/),
      );
    }
    // The other trustee of each passes.
    await approve(tx, { ...act(w.t2, own.surveyId), submission: 1 });
    await approve(tx, { ...act(w.t1, edited.surveyId), submission: 1 });
  });

  it('a foreign and an absent poll are the same 404 for every act', async () => {
    const { tx, client, w } = await start();
    const theirs = await ownPoll(tx, client, PARIWAR_B);
    await enterAppScope(client, P);
    for (const surveyId of [theirs.surveyId, randomUUID() as SurveyId]) {
      for (const run of [
        () => approve(tx, { ...act(w.t1, surveyId), submission: 1 }),
        () => sendBack(tx, { ...act(w.t1, surveyId), submission: 1, note: 'x' }),
        () => stop(tx, { ...act(w.t1, surveyId), note: 'x' }),
        () => takeBack(tx, P, surveyId),
        () => close(tx, P, surveyId),
        () => enterDecision(tx, { ...act(w.t1, surveyId), optionIds: [A], other: null, reason: null }),
      ]) {
        await expect(run()).rejects.toBeInstanceOf(SurveyNotFoundError);
      }
    }
  });
});

describe.skipIf(!hasDatabase)('an approved poll does not change, and a trustee can stop it (AC 8)', { timeout: 20_000 }, () => {
  setupLiveDb();

  it('⭐⭐ not the words, the choices or the dates: the domain names the fields', async () => {
    const { tx, w } = await start();
    const s = await approvedPoll(tx, w, P);
    for (const [patch, field] of [
      [{ title: 'x' }, 'title'],
      [{ questions: [question('multi_choice')] }, 'questions'],
      [{ validUntil: from(30 * DAY) }, 'valid_until'],
      [{ validUntil: from(HOUR) }, 'valid_until'],
      [{ validFrom: from(-DAY) }, 'valid_from'],
      [{ responseThreshold: 5 }, 'response_threshold'],
    ] as const) {
      const err = await updateSurvey(tx, P, s.surveyId, patch as never, w.writer).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SurveyFrozenFieldError);
      expect((err as SurveyFrozenFieldError).frozenFields).toEqual([field]);
    }
    await expect(close(tx, P, s.surveyId)).rejects.toBeInstanceOf(SurveyStateError);
  });

  it('⭐⭐ the DATABASE refuses the same, and every step out of order, by direct SQL as the app role', async () => {
    const ctx = await start();
    const { tx, client, w } = ctx;
    const draft = await createDraft(tx, draftInput(P, w.writer));
    const wait = await waiting(ctx);
    const open = await approvedPoll(tx, w, P);
    const gone = await close(tx, P, (await createDraft(tx, draftInput(P, w.writer))).surveyId);
    const set = (id: string, sql: string) => () => client.query(`UPDATE surveys SET ${sql} WHERE survey_id = $1`, [id]);
    const APPROVED = guard(/surveys_guard: an approved poll cannot be changed, only stopped/);
    const PART = guard(/surveys_guard: this act cannot change that part of a poll/);
    const CLOCK = guard(/surveys_guard: the instant of an act is the database clock/);
    const SIGNED = `status = 'published', published_at = now(), tone_signoff_reviewed_at = now(), tone_signoff_content_hash = 'h', tone_signoff_reviewed_by = '${w.t1}', approved_by_display = 'N', submitted_at = NULL, submitted_by_actor_id = NULL`;
    const STOPPED = `status = 'closed', closed_at = now(), closed_by_actor_id = '${w.t1}', closed_by_display = 'N', closed_note = 'n'`;
    const cases: [() => Promise<unknown>, ReturnType<typeof guard>][] = [
      // an approved poll
      [set(open.surveyId, `title = 'x'`), APPROVED],
      [set(open.surveyId, `valid_until = valid_until + interval '1 day'`), APPROVED],
      [set(open.surveyId, `status = 'draft'`), APPROVED],
      [set(open.surveyId, `status = 'closed', closed_at = now()`), ONLY_TRUSTEES],
      [set(open.surveyId, `${STOPPED}, valid_until = now() + interval '1 day'`), PART],
      [set(open.surveyId, STOPPED.replace('now()', `now() - interval '1 day'`)), guard(/surveys_guard: the instant of an act is the database clock/)],
      // one that waits
      [set(wait.surveyId, `title = 'x'`), guard(/surveys_guard: a poll that waits for a trustee cannot be changed/)],
      [set(wait.surveyId, `status = 'closed', closed_at = now(), submitted_at = NULL, submitted_by_actor_id = NULL`), guard(/surveys_guard: a poll that waits for a trustee cannot be changed/)],
      [set(wait.surveyId, `submitted_at = NULL, submitted_by_actor_id = NULL, title = 'x'`), PART],
      [set(wait.surveyId, `${SIGNED}, valid_from = now(), title = 'x'`), PART],
      [set(wait.surveyId, `${SIGNED}, valid_from = now(), valid_until = valid_until + interval '1 day'`), PART],
      // it does not open before its approval, nor at another date
      [set(wait.surveyId, SIGNED), guard(/surveys_guard: a poll opens at its approval/)],
      [set(wait.surveyId, `${SIGNED}, valid_from = now() + interval '1 hour'`), guard(/surveys_guard: a poll opens at its approval/)],
      // a draft
      [set(draft.surveyId, SIGNED), guard(/surveys_guard: only a poll that waits for a trustee can be approved/)],
      [set(draft.surveyId, `submission = 1, submitted_at = now(), submitted_by_actor_id = '${w.writer}', title = 'x'`), PART],
      [set(draft.surveyId, `submission = 5, submitted_at = now(), submitted_by_actor_id = '${w.writer}'`), guard(/surveys_guard: each sending of a poll has the next number/)],
      [set(draft.surveyId, `title = 'x', submission = 3`), PART],
      [set(draft.surveyId, `created_by_actor_id = '${w.admin2}', writer_actor_ids = writer_actor_ids || '${w.admin2}'::uuid`), PART],
      [set(draft.surveyId, `status = 'closed', closed_at = now(), title = 'x'`), PART],
      [set(draft.surveyId, `writer_actor_ids = ARRAY['${w.admin2}']::uuid[], created_by_actor_id = '${w.admin2}'`), guard(/surveys_guard: the list of writers of a poll only grows/)],
      // sending and discarding are dated by the database too
      [set(draft.surveyId, `status = 'closed', closed_at = now() - interval '1 day'`), CLOCK],
      [set(draft.surveyId, `status = 'closed'`), CLOCK],
      [set(draft.surveyId, `submission = 1, submitted_at = now() - interval '1 day', submitted_by_actor_id = '${w.writer}'`), CLOCK],
      [set(draft.surveyId, `submission = 1, submitted_at = now() + interval '1 day', submitted_by_actor_id = '${w.writer}'`), CLOCK],
      // the end
      [set(gone.surveyId, `status = 'draft', closed_at = NULL`), guard(/surveys_guard: a stopped or discarded poll never changes again/)],
      [set(gone.surveyId, `title = 'x'`), guard(/surveys_guard: a stopped or discarded poll never changes again/)],
    ];
    for (const [run, expected] of cases) await expectPgError(client, run, expected);

    // A poll is born a plain draft.
    const born = (cols: string, vals: string) => () =>
      client.query(
        `INSERT INTO surveys (pariwar_id, audience_scope, valid_from, valid_until, created_by_actor_id, writer_actor_ids${cols}) VALUES ('${P}', 'members-all', now(), now() + interval '1 day', '${w.writer}', ARRAY['${w.writer}']::uuid[]${vals})`,
      );
    const PLAIN = guard(/surveys_guard: a poll is born a plain draft/);
    await expectPgError(client, born(', status, published_at', `, 'published', now()`), PLAIN);
    await expectPgError(client, born(', status, submission, submitted_at, submitted_by_actor_id', `, 'draft', 1, now(), '${w.writer}'`), PLAIN);
    expect((await born(', status', `, 'draft'`)() as { rowCount: number }).rowCount).toBe(1);
  });

  it('⭐⭐ a trustee stops it, before it opens, while it is open and after the end; it stays stopped', async () => {
    const { tx, client, w } = await start();
    const planned = await approvedPoll(tx, w, P, { validFrom: from(DAY) });
    const open = await approvedPoll(tx, w, P);
    const ended = await approvedPoll(tx, w, P);
    await endNow(client, P, ended.surveyId);
    for (const s of [planned, open, ended]) {
      await expect(stop(tx, { ...act(w.t2, s.surveyId), note: '  ' })).rejects.toEqual(refused('survey.note_required'));
      expect(await stop(tx, { ...act(w.t2, s.surveyId), note: 'A family can be recognised.' })).toMatchObject({
        status: 'closed',
        closedByActorId: w.t2,
        closedNote: 'A family can be recognised.',
        validUntil: expect.any(Date),
      });
      await expect(stop(tx, { ...act(w.t1, s.surveyId), note: 'x' })).rejects.toBeInstanceOf(SurveyStateError);
      await expect(enterDecision(tx, { ...act(w.t1, s.surveyId), optionIds: [A], other: null, reason: null })).rejects.toBeInstanceOf(SurveyStateError);
    }
  });

  it('⭐⭐ not while a decision waits, and not once one is approved — domain and DATABASE; a withdrawn one does not count', async () => {
    const { tx, client, w } = await start();
    const s = await ownPoll(tx, client, P, { validFrom: from(-DAY), validUntil: from(-HOUR) });
    const enter = () => enterDecision(tx, { ...act(w.t1, s.surveyId), optionIds: [A], other: null, reason: null });
    const stopIt = () => stop(tx, { ...act(w.t2, s.surveyId), note: 'x' });
    const stopSql = () => client.query(`UPDATE surveys SET status = 'closed', closed_at = now(), closed_by_actor_id = $2, closed_by_display = 'N', closed_note = 'n' WHERE survey_id = $1`, [s.surveyId, w.t2]);
    const HAS = guard(/surveys_guard: a poll with a decision cannot be stopped/);

    const first = await enter();
    await expect(stopIt()).rejects.toEqual(refused('survey.decision_waiting'));
    await expectPgError(client, stopSql, HAS);
    await withdrawDecision(tx, { ...act(w.t2, s.surveyId), decisionId: first.decisionId });
    await client.query('SAVEPOINT withdrawn');
    expect((await stopIt()).status).toBe('closed');
    await client.query('ROLLBACK TO SAVEPOINT withdrawn');
    const second = await enter();
    await approveDecision(tx, { ...act(w.t2, s.surveyId), decisionId: second.decisionId });
    await expect(stopIt()).rejects.toEqual(refused('survey.decided'));
    await expectPgError(client, stopSql, HAS);
  });
});

describe.skipIf(!hasDatabase)('two trustees decide after it ends (AC 9, 10)', { timeout: 20_000 }, () => {
  setupLiveDb();

  const ENDED = { validFrom: from(-DAY), validUntil: from(-HOUR) };
  const REASON = { en: 'Three is too much this year.', hi: 'इस वर्ष तीन बहुत अधिक है।' };
  const OTHER = { en: 'We wait until March.', hi: 'हम मार्च तक रुकेंगे।' };
  const enterAs = (tx: Ctx['tx'], id: UserId, surveyId: SurveyId, over: Partial<EnterSurveyDecisionInput> = {}) =>
    enterDecision(tx, { ...act(id, surveyId), optionIds: [A], other: null, reason: null, ...over });

  it('⭐⭐ one enters, a different one approves; it stands for good, with both names', async () => {
    const { tx, client, w } = await start();
    const s = await ownPoll(tx, client, P, ENDED);
    const d = await enterAs(tx, w.t1, s.surveyId);
    expect(d).toMatchObject({ optionIds: [A], otherText: null, reason: null, enteredByActorId: w.t1, approvedAt: null });
    await expect(enterAs(tx, w.t2, s.surveyId, { optionIds: [B] })).rejects.toEqual(refused('survey.decision_exists'));
    await expect(approveDecision(tx, { ...act(w.t1, s.surveyId), decisionId: d.decisionId })).rejects.toEqual(refused('survey.decision_same_person'));
    const done = await approveDecision(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId });
    expect(done).toMatchObject({ approvedByActorId: w.t2, enteredByDisplay: act(w.t1, s.surveyId).actorDisplay, approvedByDisplay: act(w.t2, s.surveyId).actorDisplay });
    for (const again of [approveDecision, withdrawDecision]) {
      await expect(again(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId })).rejects.toBeInstanceOf(SurveyStateError);
    }
    await expect(enterAs(tx, w.t2, s.surveyId)).rejects.toEqual(refused('survey.decision_exists'));
    expect((await listStandingDecisions(tx, P, [s.surveyId])).get(s.surveyId)?.decisionId).toBe(d.decisionId);
  });

  it('⭐ any trustee withdraws one that waits, which frees the place; an unknown one is out of date', async () => {
    const { tx, client, w } = await start();
    const s = await ownPoll(tx, client, P, ENDED);
    const d = await enterAs(tx, w.t1, s.surveyId);
    expect(await withdrawDecision(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId })).toMatchObject({ withdrawnByActorId: w.t2, approvedAt: null });
    expect((await listStandingDecisions(tx, P, [s.surveyId])).size).toBe(0);
    const next = await enterAs(tx, w.t2, s.surveyId, { optionIds: [B] });
    await expect(approveDecision(tx, { ...act(w.t1, s.surveyId), decisionId: d.decisionId })).rejects.toBeInstanceOf(SurveyStateError);
    await expect(approveDecision(tx, { ...act(w.t1, s.surveyId), decisionId: surveyDecisionId(randomUUID()) })).rejects.toBeInstanceOf(SurveyStateError);
    expect((await approveDecision(tx, { ...act(w.t1, s.surveyId), decisionId: next.decisionId })).optionIds).toEqual([B]);
  });

  it('⭐⭐ nobody else enters, approves or withdraws — the domain, and the DATABASE by direct SQL', async () => {
    const ctx = await start();
    const { tx, client, w } = ctx;
    const s = await ownPoll(tx, client, P, ENDED);
    const people = await outsiders(ctx);
    const ONLY = guard(/survey_decisions_guard: only a trustee_panel account at this Pariwar/);
    const insertSql = (id: string, at = 'now()') =>
      client.query(`INSERT INTO survey_decisions (pariwar_id, survey_id, option_ids, entered_by_actor_id, entered_by_display, entered_at) VALUES ($1, $2, ARRAY[$3]::uuid[], $4, 'N', ${at})`, [P, s.surveyId, A, id]);
    for (const [who, id] of people) {
      await expect(enterAs(tx, id, s.surveyId), who).rejects.toEqual(refused('survey.not_trustee'));
      await expectPgError(client, () => insertSql(id), ONLY);
    }
    await expectPgError(client, () => insertSql(w.t1, `now() - interval '1 day'`), guard(/survey_decisions_guard: the instant of an act is the database clock/));
    // A decision is born waiting: without this, one trustee could insert it already approved in another's name.
    for (const [cols, vals] of [
      ['approved_by_actor_id, approved_by_display, approved_at', `'${w.t2}', 'N', now()`],
      ['withdrawn_by_actor_id, withdrawn_by_display, withdrawn_at', `'${w.t2}', 'N', now()`],
    ] as const) {
      await expectPgError(
        client,
        () =>
          client.query(`INSERT INTO survey_decisions (pariwar_id, survey_id, option_ids, entered_by_actor_id, entered_by_display, entered_at, ${cols}) VALUES ($1, $2, ARRAY[$3]::uuid[], $4, 'N', now(), ${vals})`, [P, s.surveyId, A, w.t1]),
        guard(/survey_decisions_guard: a decision is born waiting/),
      );
    }
    const d = await enterAs(tx, w.t1, s.surveyId);
    const set = (sql: string) => () => client.query(`UPDATE survey_decisions SET ${sql} WHERE decision_id = $1`, [d.decisionId]);
    for (const [who, id] of people) {
      const by = { ...act(id, s.surveyId), decisionId: d.decisionId };
      await expect(approveDecision(tx, by), who).rejects.toEqual(refused('survey.not_trustee'));
      await expect(withdrawDecision(tx, by), who).rejects.toEqual(refused('survey.not_trustee'));
      await expectPgError(client, set(`approved_by_actor_id = '${id}', approved_by_display = 'N', approved_at = now()`), ONLY);
      await expectPgError(client, set(`withdrawn_by_actor_id = '${id}', withdrawn_by_display = 'N', withdrawn_at = now()`), ONLY);
    }
    // The same person twice: the CHECK, whoever writes.
    await expectPgError(client, set(`approved_by_actor_id = '${w.t1}', approved_by_display = 'N', approved_at = clock_timestamp()`), {
      code: '23514',
      constraint: 'survey_decisions_approver_differs_ck',
    });
    await approveDecision(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId });
    await expectPgError(client, set(`withdrawn_by_actor_id = '${w.t2}', withdrawn_by_display = 'N', withdrawn_at = now()`), guard(/survey_decisions_guard: an approved or withdrawn decision never changes/));
  });

  it('⭐⭐ the first trustee`s grant is gone: it cannot be approved — domain and DATABASE — but it can be withdrawn', async () => {
    const { tx, client, w } = await start();
    const s = await ownPoll(tx, client, P, ENDED);
    const d = await enterAs(tx, w.t1, s.surveyId);
    await asOwner(client, P, () => client.query(`DELETE FROM role_grants WHERE user_id = $1`, [w.t1]));
    await expect(approveDecision(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId })).rejects.toEqual(refused('survey.first_trustee_left'));
    await expectPgError(
      client,
      () => client.query(`UPDATE survey_decisions SET approved_by_actor_id = $2, approved_by_display = 'N', approved_at = clock_timestamp() WHERE decision_id = $1`, [d.decisionId, w.t2]),
      guard(/survey_decisions_guard: the person who entered this decision is no longer a trustee/),
    );
    expect((await withdrawDecision(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId })).withdrawnAt).not.toBeNull();
  });

  it('⭐⭐ nothing before the end, on a poll nobody approved, or on one from before this story', async () => {
    const ctx = await start();
    const { tx, client, w } = ctx;
    const open = await approvedPoll(tx, w, P);
    await expect(enterAs(tx, w.t1, open.surveyId)).rejects.toEqual(refused('survey.not_ended'));
    const insertSql = (surveyId: string) => () =>
      client.query(`INSERT INTO survey_decisions (pariwar_id, survey_id, option_ids, entered_by_actor_id, entered_by_display, entered_at) VALUES ($1, $2, ARRAY[$3]::uuid[], $4, 'N', now())`, [P, surveyId, A, w.t1]);
    await expectPgError(client, insertSql(open.surveyId), guard(/survey_decisions_guard: a poll is decided only after it has ended/));
    const wait = await waiting(ctx);
    await expect(enterAs(tx, w.t1, wait.surveyId)).rejects.toBeInstanceOf(SurveyStateError);
    await expectPgError(client, insertSql(wait.surveyId), guard(/survey_decisions_guard: only an approved poll has a decision/));
    const old = await ownPoll(tx, client, P, { ...ENDED, approvedByDisplay: null });
    await expect(enterAs(tx, w.t1, old.surveyId)).rejects.toBeInstanceOf(SurveyStateError);
  });

  // ── the reason (AC 10): each pair is one decision, with a reason and without ──
  const BALLOTS = { 'one leader (A)': [[A], [A], [B]], 'a tie of A and B': [[A], [B]], 'no votes': [] } as const;
  it.each<[keyof typeof BALLOTS, 'single_choice' | 'multi_choice', string, string[] | null, boolean]>([
    ['one leader (A)', 'single_choice', 'A', [A], false],
    ['one leader (A)', 'single_choice', 'B', [B], true],
    ['one leader (A)', 'single_choice', 'something else', null, true],
    ['a tie of A and B', 'single_choice', 'B', [B], false],
    ['a tie of A and B', 'single_choice', 'C', [C], true],
    ['a tie of A and B', 'single_choice', 'something else', null, true],
    ['no votes', 'single_choice', 'C', [C], false],
    ['no votes', 'single_choice', 'something else', null, false],
    ['one leader (A)', 'multi_choice', 'A and C', [A, C], false],
    ['one leader (A)', 'multi_choice', 'B and C', [B, C], true],
  ])('⭐⭐ %s, %s, decided %s: a reason is owed or refused exactly as it should be', async (votes, type, _name, optionIds, owed) => {
    const { tx, client, w } = await start();
    const s = await ownPoll(tx, client, P, { ...ENDED, questions: [question(type)] });
    await ownVotes(tx, client, P, s.surveyId, BALLOTS[votes]);
    const what = { optionIds, other: optionIds === null ? OTHER : null };
    const without = enterAs(tx, w.t1, s.surveyId, { ...what, reason: null });
    if (owed) await expect(without).rejects.toEqual(refused('survey.reason_required'));
    else {
      await withdrawDecision(tx, { ...act(w.t1, s.surveyId), decisionId: (await without).decisionId });
      await expect(enterAs(tx, w.t1, s.surveyId, { ...what, reason: REASON })).rejects.toEqual(refused('survey.reason_not_owed'));
      return;
    }
    // In BOTH languages, one sentence each.
    for (const reason of [{ ...REASON, hi: ' ' }, { ...REASON, en: '' }, { ...REASON, en: 'x'.repeat(301) }]) {
      await expect(enterAs(tx, w.t1, s.surveyId, { ...what, reason })).rejects.toEqual(refused('survey.reason_required'));
    }
    expect(await enterAs(tx, w.t1, s.surveyId, { ...what, reason: REASON })).toMatchObject({
      optionIds,
      otherText: what.other?.en ?? null,
      otherTextHi: what.other?.hi ?? null,
      reason: REASON.en,
      reasonHi: REASON.hi,
    });
  });

  it('⭐ only what can be decided about THIS poll', async () => {
    const { tx, client, w } = await start();
    const single = await ownPoll(tx, client, P, ENDED);
    const multi = await ownPoll(tx, client, P, { ...ENDED, questions: [question('multi_choice')] });
    const bad: [SurveyId, Partial<EnterSurveyDecisionInput>][] = [
      [single.surveyId, { optionIds: [A, B] }], // two on a single-choice poll
      [single.surveyId, { optionIds: [randomUUID()] }],
      [single.surveyId, { optionIds: [] }],
      [single.surveyId, { optionIds: [A], other: OTHER }],
      [single.surveyId, { optionIds: null, other: null }],
      [single.surveyId, { optionIds: null, other: { ...OTHER, hi: '  ' } }],
      [single.surveyId, { optionIds: null, other: { ...OTHER, en: 'x'.repeat(301) } }],
      [multi.surveyId, { optionIds: [A, A] }],
      [multi.surveyId, { optionIds: [A, randomUUID()] }],
    ];
    for (const [id, over] of bad) await expect(enterAs(tx, w.t1, id, over), JSON.stringify(over)).rejects.toEqual(refused('survey.decision_invalid'));
    expect((await enterAs(tx, w.t1, multi.surveyId, { optionIds: [C, A] })).optionIds).toEqual([C, A]);
  });
});

describe.skipIf(!hasDatabase)('the lines on every console page (AC 13)', { timeout: 20_000 }, () => {
  setupLiveDb();

  it('⭐⭐ each trustee sees what waits for THEM, and nothing else', async () => {
    const ctx = await start();
    const { tx, client, w } = ctx;
    // A Pariwar of this test's own, with a name: the read joins the passport.
    const lines = (actorId: string, ids: readonly string[] = [P]) =>
      asOwner(client, P, async () => (await listSurveysWaitingFor(tx, ids, actorId, new Date())).map((r) => [r.displayNameEn, r.kind]));
    await asOwner(client, P, async () => {
      const cols = `pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default`;
      const have = await client.query(`SELECT 1 FROM pariwar_passport WHERE pariwar_id = $1`, [P]);
      if (have.rowCount === 0) await client.query(`INSERT INTO pariwar_passport (${cols}) VALUES ($1, 'A Pariwar', 'क', 'Legal', '{}'::jsonb, 'hi')`, [P]);
      else await client.query(`UPDATE pariwar_passport SET display_name_en = 'A Pariwar' WHERE pariwar_id = $1`, [P]);
    });
    expect(await lines(w.t1)).toEqual([]);

    // One that waits: both trustees, however many wait. The writer of it does not see it, also when they are a trustee.
    const s = await waiting(ctx);
    await waiting(ctx);
    expect(await lines(w.t1)).toEqual([['A Pariwar', 'approve']]);
    await takeBack(tx, P, s.surveyId);
    await updateSurvey(tx, P, s.surveyId, { title: 'by t1' }, w.t1);
    await sendForApproval(tx, P, s.surveyId, w.writer);
    await asOwner(client, P, () => client.query(`DELETE FROM surveys WHERE survey_id <> $1 AND pariwar_id = $2`, [s.surveyId, P]));
    expect(await lines(w.t1)).toEqual([]);
    expect(await lines(w.t2)).toEqual([['A Pariwar', 'approve']]);

    // Approved and open: nothing. Ended: both, until a decision is entered. Then only the one who did not enter it.
    await approve(tx, { ...act(w.t2, s.surveyId), submission: 2 });
    expect([...(await lines(w.t1)), ...(await lines(w.t2))]).toEqual([]);
    await endNow(client, P, s.surveyId);
    expect(await lines(w.t1)).toEqual([['A Pariwar', 'decide']]);
    expect(await lines(w.t2)).toEqual([['A Pariwar', 'decide']]);
    const enter = () => enterDecision(tx, { ...act(w.t1, s.surveyId), optionIds: [A], other: null, reason: null });
    const d = await enter();
    expect(await lines(w.t1)).toEqual([]);
    expect(await lines(w.t2)).toEqual([['A Pariwar', 'approve_decision']]);
    await withdrawDecision(tx, { ...act(w.t2, s.surveyId), decisionId: d.decisionId });
    expect(await lines(w.t2)).toEqual([['A Pariwar', 'decide']]);
    await approveDecision(tx, { ...act(w.t2, s.surveyId), decisionId: (await enter()).decisionId });
    expect([...(await lines(w.t1)), ...(await lines(w.t2))]).toEqual([]);

    // One from before this story has no trustee behind it, and one that was stopped is over.
    await ownPoll(tx, client, P, { validFrom: from(-DAY), validUntil: from(-HOUR), approvedByDisplay: null });
    const mistake = await ownPoll(tx, client, P, { validFrom: from(-DAY), validUntil: from(-HOUR) });
    expect(await lines(w.t1)).toEqual([['A Pariwar', 'decide']]);
    await stop(tx, { ...act(w.t1, mistake.surveyId), note: 'x' });
    expect(await lines(w.t1)).toEqual([]);
    expect(await lines(w.t1, [])).toEqual([]);
  });

  it('⚠ SurveyActRefusedError keeps its words and its code on the wire', () => {
    const e = new SurveyActRefusedError('survey.not_ended', 'id');
    expect(e.toErrorResponse('r').error).toEqual({ code: 'survey.not_ended', message: 'this poll has not ended yet', details: { survey_id: 'id' }, request_id: 'r' });
  });
});

