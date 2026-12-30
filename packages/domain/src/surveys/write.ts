// Survey write-path accessors — Story 10.15 (Task 4; AC1, AC2, AC4, AC5, AC6).
//
// The mutable-content workflow (LBD-2): a PLAIN `status` column transitioned in the caller's scoped
// tx, NOT event-derived-state. Every function here runs DIRECTLY on the passed `db` (the caller's
// scope tx) — never opening its own transaction (the banners/news-blog contract). RLS scope is
// transaction-scoped; the explicit `pariwarId` predicate (alongside RLS) is defense-in-depth and
// matches the `(pariwar_id, status, valid_from)` index.
//
// ── The guards every write runs through ──────────────────────────────────────────────────────
//   1. `isLegalSurveyAct` (status.ts) — an act this poll does not allow now → SurveyStateError 409,
//      raised BEFORE any write.
//   2. `valid_until > valid_from` (AC2) — SurveyWindowInvalidError 422. Mirrored by the
//      `surveys_window_non_empty` DB CHECK, so it holds even on a raw SQL write.
//   3. audience authorability — only `members-all` (Story 7.22; `2026-12-27-674` S4, `-675`). The read-time predicate fails closed for the others,
//      but then a poll is approved, tells nobody and collects nothing, with no error anywhere: the refusal here makes the mistake visible.
//   4. questionnaire validity — `validateQuestionnaire` on every create/update, and again, stricter, when it is sent for approval.
//   5. WHO — a trustee's act asks for a `trustee_panel` grant AT that Pariwar, ⛔ never a permission key: a Super Admin holds every key. 0272's
//      triggers ask the same for the app role, so a grant removed in between is refused there.
//   6. tone-review — the trustee's approval IS the non-author sign-off, through the shipped pure `evaluateToneReviewGate`. ⚠ That gate knows the
//      CREATOR only; anyone who changed the draft is refused as well (`writer_actor_ids`).
//
// ── Story 7.22: one lock, one clock ──────────────────────────────────────────────────────────
// Every act reads the poll `FOR UPDATE`, a vote reads it `FOR SHARE`, and only THEN the DATABASE's clock (`readClockAfterLock`). Both first take
// their place in the poll's queue (`queueAtPoll`): the row lock alone lets a later vote in ahead of a trustee who is already waiting.
// ⛔ Not `now()`, the start of the transaction: a vote that had waited was stored after the decision (tried). ⛔ Not `clock_timestamp()` inside the
// locking statement: it is read before the lock is granted (tried). ⛔ Never the API's clock.
//
// ⛔ Nothing changes in an approved poll (DL2 A), so the sign-off is a ONE-SHOT binding and there is no re-sign path. A vote is an answer TO A
// QUESTION: change the question and every stored vote becomes an answer to something nobody asked ([[feedback_supersede_never_reinterpret]]).
//
// The AUDIT of each transition (Story 1.10) is the CONSUMER's job (the apps/api handler), as is the
// `tone_review.signoff` audit-sink emission — this module owns only the durable row state (the
// banners / news-blog / niyamavali domain/api split).

import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import { and, eq, isNull, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { MemberId, PariwarId, SurveyId, UserId } from '../ids/index.js';
import { readClockAfterLock } from '../pool/fixed-amount.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { members } from '../schema/members.js';
import { surveyDecisions } from '../schema/survey_decisions.js';
import { type SurveyAudienceScope, type SurveyResponseRow, type SurveyRow, surveyResponses, surveys } from '../schema/surveys.js';
import { ToneReviewRequiredError } from '../tone-review/errors.js';
import { type ToneReviewSignoff, evaluateToneReviewGate } from '../tone-review/gate.js';
import { SURVEY_VOTER_STATES } from './audience.js';
import { type SurveyCopy, missingSurveyCopyFields, surveyContentHash, surveyResourceLocator } from './content-hash.js';
import {
  SurveyActRefusedError,
  SurveyAlreadyRespondedError,
  SurveyAudienceUnsupportedError,
  SurveyBilingualRequiredError,
  SurveyFrozenFieldError,
  SurveyNotFoundError,
  SurveyStateError,
  SurveyWindowInvalidError,
} from './errors.js';
import { MAX_SURVEY_NOTE } from './limits.js';
import { type SurveyAct, isLegalSurveyAct, isSurveyOpen, surveyPhase } from './status.js';
import type { SurveyAnswer, SurveyQuestion } from './types.js';
import { validateAnswers, validateQuestionnaire } from './validate.js';

// ── pure guards (exported for unit tests + the apps/api audit line) ────────────

/** AC2: the response window must be non-empty (`valid_until > valid_from`). PURE. */
export function assertWindowValid(surveyId: string | null, validFrom: Date, validUntil: Date): void {
  if (validUntil.getTime() <= validFrom.getTime()) {
    throw new SurveyWindowInvalidError(surveyId, validFrom.toISOString(), validUntil.toISOString());
  }
}

/**
 * AC4: all four copy fields must be non-empty when a poll is sent for approval (FR-68 Hindi + English variants). A draft
 * may be incomplete. PURE + exported for unit tests.
 */
export function assertSurveyCopyComplete(surveyId: string, copy: SurveyCopy): void {
  const missing = missingSurveyCopyFields(copy);
  if (missing.length > 0) throw new SurveyBilingualRequiredError(surveyId, missing);
}

/**
 * A poll asks EVERY member who has joined, so its audience is `members-all` and takes no value (Story 7.22; `2026-12-27-674` S4 as amended by
 * `-675`). PURE. `public` has no signed-in member who could vote, `role` and `cohort` exist on no member (Decision `2026-08-13-103` D8), and a poll
 * for the members of one `state` went with S4: bringing it back needs the Panel.
 */
export function assertAudienceAuthorable(audienceScope: SurveyAudienceScope, scopeValue: string | null): void {
  if (audienceScope !== 'members-all') {
    throw new SurveyAudienceUnsupportedError(audienceScope, 'a poll asks every member who has joined; use members-all');
  }
  if (scopeValue !== null) {
    throw new SurveyAudienceUnsupportedError(audienceScope, 'members-all takes no audience_scope_value; clear it');
  }
}

/**
 * The ids inside the questionnaire, in lower case. ⚠ They are text in the JSONB, but a vote and a decision store them as `uuid`, which Postgres
 * gives back in lower case: an upper-case id would then match nothing.
 */
function lowerIds(questions: readonly SurveyQuestion[]): SurveyQuestion[] {
  return questions.map((q) => ({
    ...q,
    question_id: q.question_id.toLowerCase(),
    ...(q.options === undefined ? {} : { options: q.options.map((o) => ({ ...o, option_id: o.option_id.toLowerCase() })) }),
  }));
}

// ── create / edit ──────────────────────────────────────────────────────────────

export interface CreateSurveyDraftInput {
  pariwarId: PariwarId;
  title?: string | null;
  body?: string | null;
  titleHi?: string | null;
  bodyHi?: string | null;
  questions?: SurveyQuestion[];
  audienceScope: SurveyAudienceScope;
  audienceScopeValue?: string | null;
  validFrom: Date;
  validUntil: Date;
  /** FR-58's "optional quorum threshold", RENAMED. ⚠ INFORMATIONAL ONLY — it gates nothing (LBD-1). */
  responseThreshold?: number | null;
  /** The authoring actor (NOT NULL — a survey is always human-authored; the gate's `authoredBy`). */
  createdByActorId: UserId;
}

/**
 * Create a survey at `status='draft'`. Copy may be incomplete on a draft and the questionnaire may be
 * EMPTY (what may be missing is asked for when it is SENT, `sendForApproval`); the window,
 * audience and per-question validity invariants bite here.
 */
export async function createDraft(db: Db, input: CreateSurveyDraftInput): Promise<SurveyRow> {
  assertWindowValid(null, input.validFrom, input.validUntil);
  assertAudienceAuthorable(input.audienceScope, input.audienceScopeValue ?? null);
  const questions = lowerIds(input.questions ?? []);
  validateQuestionnaire(questions);

  const inserted = await db
    .insert(surveys)
    .values({
      pariwarId: input.pariwarId,
      title: input.title ?? null,
      body: input.body ?? null,
      titleHi: input.titleHi ?? null,
      bodyHi: input.bodyHi ?? null,
      questions,
      audienceScope: input.audienceScope,
      audienceScopeValue: input.audienceScopeValue ?? null,
      validFrom: input.validFrom,
      validUntil: input.validUntil,
      responseThreshold: input.responseThreshold ?? null,
      status: 'draft',
      createdByActorId: input.createdByActorId,
      writerActorIds: [input.createdByActorId],
    })
    .returning();
  const row = inserted[0];
  if (!row) throw new Error('survey insert returned no row');
  return row;
}

/**
 * The fields an update may request. Every one is freely editable on a DRAFT; ⛔ none on a poll that waits, is approved or is closed.
 */
export interface UpdateSurveyPatch {
  title?: string | null;
  body?: string | null;
  titleHi?: string | null;
  bodyHi?: string | null;
  questions?: SurveyQuestion[];
  audienceScope?: SurveyAudienceScope;
  audienceScopeValue?: string | null;
  validFrom?: Date;
  validUntil?: Date;
  responseThreshold?: number | null;
}

/** The wire names of what a patch asks to change, for `SurveyFrozenFieldError`. ⛔ Every field: an approved poll keeps its dates too (DL2 A). */
const PATCH_FIELDS: Readonly<Record<keyof UpdateSurveyPatch, string>> = {
  questions: 'questions',
  responseThreshold: 'response_threshold',
  audienceScope: 'audience_scope',
  audienceScopeValue: 'audience_scope_value',
  title: 'title',
  body: 'body',
  titleHi: 'title_hi',
  bodyHi: 'body_hi',
  validFrom: 'valid_from',
  validUntil: 'valid_until',
};

/**
 * A place in the queue for this poll, held to the end of the transaction: an act takes it alone, votes share it. ⚠ A row lock does not queue: a
 * `FOR SHARE` arriving while a `FOR UPDATE` waits is granted ahead of it (tried), so steady voting could keep a trustee's stop waiting. An
 * advisory lock does queue. ⛔ Always BEFORE the row lock, in both, or two transactions can wait for each other.
 * ⚠ The key names the Pariwar: a request scoped to another one, which can lock no row here, must not queue in front of this poll either.
 */
async function queueAtPoll(db: Db, pariwarId: PariwarId, surveyId: SurveyId, as: 'act' | 'vote'): Promise<void> {
  const key = sql`hashtextextended(${`survey:${pariwarId}:${surveyId}`}, 0)`;
  await db.execute(as === 'vote' ? sql`SELECT pg_advisory_xact_lock_shared(${key})` : sql`SELECT pg_advisory_xact_lock(${key})`);
}

/** The poll, locked against every other act and against every vote; or the 404. */
export async function lockSurvey(db: Db, pariwarId: PariwarId, surveyId: SurveyId): Promise<SurveyRow> {
  await queueAtPoll(db, pariwarId, surveyId, 'act');
  const [row] = await db
    .select()
    .from(surveys)
    .where(and(eq(surveys.pariwarId, pariwarId), eq(surveys.surveyId, surveyId)))
    .limit(1)
    .for('update');
  if (!row) throw new SurveyNotFoundError(pariwarId, surveyId);
  return row;
}

/** ⭐ WHO MAY ACT as a trustee: a `trustee_panel` grant AT this Pariwar, ⛔ never the key. */
export const isSurveyTrustee = (db: Db, pariwarId: PariwarId, actorId: string): Promise<boolean> => holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel');

export async function requireSurveyTrustee(db: Db, pariwarId: PariwarId, surveyId: SurveyId, actorId: string): Promise<void> {
  if (!(await isSurveyTrustee(db, pariwarId, actorId))) throw new SurveyActRefusedError('survey.not_trustee', surveyId);
}

const ACT_REFUSED: Readonly<Record<SurveyAct, string>> = {
  edit: 'only a draft can be changed; take back a poll that waits first',
  discard: 'only a draft can be discarded; take back a poll that waits first',
  send: 'only a draft can be sent for approval',
  take_back: 'only a poll that waits for a trustee can be taken back',
  approve: 'only a poll that waits for a trustee can be approved',
  send_back: 'only a poll that waits for a trustee can be sent back',
  stop: 'only an approved poll can be stopped',
};

function requireLegal(survey: SurveyRow, act: SurveyAct): void {
  const phase = surveyPhase(survey);
  if (!isLegalSurveyAct(phase, act)) throw new SurveyStateError(survey.surveyId, phase, ACT_REFUSED[act]);
}

/** Write one act on a poll that is locked. */
async function writeSurvey(db: Db, survey: SurveyRow, at: Date, set: Partial<typeof surveys.$inferInsert>): Promise<SurveyRow> {
  const [row] = await db
    .update(surveys)
    .set({ ...set, updatedAt: at })
    .where(and(eq(surveys.pariwarId, survey.pariwarId), eq(surveys.surveyId, survey.surveyId)))
    .returning();
  if (!row) throw new Error('survey update returned no row');
  return row;
}

function requireNote(surveyId: SurveyId, note: string): string {
  const trimmed = note.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_SURVEY_NOTE) throw new SurveyActRefusedError('survey.note_required', surveyId);
  return trimmed;
}

/**
 * Edit a DRAFT; everything in the patch applies, re-validated. A poll that waits is refused (taken back first), an approved one too, naming the
 * fields (DL2 A), and a closed one.
 *
 * ⭐ Whoever changes it becomes one of its WRITERS and can never approve it (AC 2): any Pariwar Admin can edit another's draft, and a trustee can
 * be a Pariwar Admin as well.
 */
export async function updateSurvey(db: Db, pariwarId: PariwarId, surveyId: SurveyId, patch: UpdateSurveyPatch, actorId: UserId): Promise<SurveyRow> {
  const survey = await lockSurvey(db, pariwarId, surveyId);
  const asked = (Object.keys(PATCH_FIELDS) as (keyof UpdateSurveyPatch)[]).filter((k) => patch[k] !== undefined);
  if (survey.status === 'published') throw new SurveyFrozenFieldError(surveyId, asked.map((k) => PATCH_FIELDS[k]));
  requireLegal(survey, 'edit');
  if (asked.length === 0) return survey; // an empty patch changes nothing, so it makes nobody a writer

  const merged = {
    title: patch.title !== undefined ? patch.title : survey.title,
    body: patch.body !== undefined ? patch.body : survey.body,
    titleHi: patch.titleHi !== undefined ? patch.titleHi : survey.titleHi,
    bodyHi: patch.bodyHi !== undefined ? patch.bodyHi : survey.bodyHi,
    questions: patch.questions !== undefined ? lowerIds(patch.questions) : survey.questions,
    audienceScope: patch.audienceScope !== undefined ? patch.audienceScope : survey.audienceScope,
    audienceScopeValue: patch.audienceScopeValue !== undefined ? patch.audienceScopeValue : survey.audienceScopeValue,
    validFrom: patch.validFrom !== undefined ? patch.validFrom : survey.validFrom,
    validUntil: patch.validUntil !== undefined ? patch.validUntil : survey.validUntil,
    responseThreshold: patch.responseThreshold !== undefined ? patch.responseThreshold : survey.responseThreshold,
  };
  assertWindowValid(surveyId, merged.validFrom, merged.validUntil);
  assertAudienceAuthorable(merged.audienceScope, merged.audienceScopeValue);
  validateQuestionnaire(merged.questions);
  // ⚠ The console sends the whole form. Saving it as it was changes nothing, so it makes nobody a writer (AC 2: "created it or CHANGED").
  if ((Object.keys(merged) as (keyof typeof merged)[]).every((k) => isDeepStrictEqual(merged[k], survey[k]))) return survey;

  const writerActorIds = survey.writerActorIds.includes(actorId) ? survey.writerActorIds : [...survey.writerActorIds, actorId];
  return writeSurvey(db, survey, await readClockAfterLock(db), { ...merged, writerActorIds });
}

/** Discard a DRAFT (the writer's). ⛔ Terminal, and nobody is named: it was never shown to anyone. */
export async function close(db: Db, pariwarId: PariwarId, surveyId: SurveyId): Promise<SurveyRow> {
  const survey = await lockSurvey(db, pariwarId, surveyId);
  requireLegal(survey, 'discard');
  const at = await readClockAfterLock(db);
  return writeSurvey(db, survey, at, { status: 'closed', closedAt: at });
}

// ── from the writer to the trustee, and back (Story 7.22, AC 1 to 3) ───────────

/** Send a finished draft for approval. From here nobody can change it. Refused until it is complete and its end date is ahead (AC 1). */
export async function sendForApproval(db: Db, pariwarId: PariwarId, surveyId: SurveyId, actorId: UserId): Promise<SurveyRow> {
  const survey = await lockSurvey(db, pariwarId, surveyId);
  requireLegal(survey, 'send');
  assertSurveyCopyComplete(surveyId, survey);
  validateQuestionnaire(survey.questions, true);
  assertAudienceAuthorable(survey.audienceScope, survey.audienceScopeValue);
  const at = await readClockAfterLock(db);
  if (survey.validUntil <= at) throw new SurveyActRefusedError('survey.end_passed', surveyId);
  return writeSurvey(db, survey, at, {
    submission: survey.submission + 1,
    submittedAt: at,
    submittedByActorId: actorId,
    returnedAt: null,
    returnedByActorId: null,
    returnedByDisplay: null,
    returnedNote: null,
  });
}

/** Take back a poll that waits, to change it. The writer's; ⛔ it makes nobody a writer. */
export async function takeBack(db: Db, pariwarId: PariwarId, surveyId: SurveyId): Promise<SurveyRow> {
  const survey = await lockSurvey(db, pariwarId, surveyId);
  requireLegal(survey, 'take_back');
  return writeSurvey(db, survey, await readClockAfterLock(db), { submittedAt: null, submittedByActorId: null });
}

export interface SurveyTrusteeActInput {
  readonly pariwarId: PariwarId;
  readonly surveyId: SurveyId;
  readonly actorId: UserId;
  /** The R5 snapshot of `users.display_name`. */
  readonly actorDisplay: string;
}
export interface AnswerSurveyInput extends SurveyTrusteeActInput {
  /** The `submission` the page showed (AC 3): what is approved is what the trustee read. */
  readonly submission: number;
}

/**
 * The poll a trustee answers, locked, refused in this order: not found · not a trustee · not waiting, or sent again since they read it · they
 * wrote it.
 */
async function loadForAnswer(db: Db, input: AnswerSurveyInput, act: 'approve' | 'send_back'): Promise<SurveyRow> {
  const survey = await lockSurvey(db, input.pariwarId, input.surveyId);
  await requireSurveyTrustee(db, input.pariwarId, input.surveyId, input.actorId);
  requireLegal(survey, act);
  if (survey.submission !== input.submission) {
    throw new SurveyStateError(input.surveyId, 'waiting', 'this poll was taken back and sent again since this page was loaded');
  }
  return survey;
}

export interface ApproveSurveyResult {
  row: SurveyRow;
  /** The sign-off the gate accepted — the apps/api handler emits it to the `ToneReviewAuditSink`. */
  signoff: ToneReviewSignoff;
}

/**
 * A trustee who did not write it approves the poll that waits (AC 2 to 4). It opens now, or at its start date if that is later; nothing in it
 * changes from here on.
 *
 * ⭐ The approval IS the non-author tone-review sign-off; ⛔ there is no second reviewer.
 * ⛔ The notice is not sent here: the API enqueues it AFTER the COMMIT, for the instant the poll opens.
 */
export async function approve(db: Db, input: AnswerSurveyInput): Promise<ApproveSurveyResult> {
  const survey = await loadForAnswer(db, input, 'approve');
  const at = await readClockAfterLock(db);

  const resourceLocator = surveyResourceLocator(input.surveyId);
  const contentHash = surveyContentHash(survey, survey.questions);
  const signoff: ToneReviewSignoff = { reviewedBy: input.actorId, resourceLocator, contentHash, reviewedAt: at };
  const gate = evaluateToneReviewGate({ signoff, authoredBy: survey.createdByActorId, resourceLocator });
  if (!gate.allowed) throw new ToneReviewRequiredError(gate.denial);
  // ⚠ The gate knows the creator only.
  if (survey.writerActorIds.includes(input.actorId)) throw new SurveyActRefusedError('survey.own_poll', input.surveyId);
  if (survey.validUntil <= at) throw new SurveyActRefusedError('survey.end_passed', input.surveyId);

  const row = await writeSurvey(db, survey, at, {
    status: 'published',
    publishedAt: at,
    toneSignoffContentHash: contentHash,
    toneSignoffReviewedAt: at,
    toneSignoffReviewedBy: input.actorId,
    approvedByDisplay: input.actorDisplay,
    submittedAt: null,
    submittedByActorId: null,
    ...(survey.validFrom < at ? { validFrom: at } : {}),
  });
  return { row, signoff };
}

/** A trustee who did not write it sends the poll back with a note the writer reads (AC 2). */
export async function sendBack(db: Db, input: AnswerSurveyInput & { readonly note: string }): Promise<SurveyRow> {
  const note = requireNote(input.surveyId, input.note);
  const survey = await loadForAnswer(db, input, 'send_back');
  if (survey.writerActorIds.includes(input.actorId)) throw new SurveyActRefusedError('survey.own_poll', input.surveyId);
  const at = await readClockAfterLock(db);
  return writeSurvey(db, survey, at, {
    submittedAt: null,
    submittedByActorId: null,
    returnedAt: at,
    returnedByActorId: input.actorId,
    returnedByDisplay: input.actorDisplay,
    returnedNote: note,
  });
}

/**
 * A trustee stops an approved poll because of a mistake (DL2 A): also before it opens and after it has ended, until its decision is approved. It
 * leaves the app, its votes do not count, and no decision can follow. While a decision waits, that is withdrawn first (AC 8).
 * ⚠ Votes are never deleted.
 */
export async function stop(db: Db, input: SurveyTrusteeActInput & { readonly note: string }): Promise<SurveyRow> {
  const note = requireNote(input.surveyId, input.note);
  const survey = await lockSurvey(db, input.pariwarId, input.surveyId);
  await requireSurveyTrustee(db, input.pariwarId, input.surveyId, input.actorId);
  requireLegal(survey, 'stop');
  const [standing] = await db
    .select({ approvedAt: surveyDecisions.approvedAt })
    .from(surveyDecisions)
    .where(and(eq(surveyDecisions.pariwarId, input.pariwarId), eq(surveyDecisions.surveyId, input.surveyId), isNull(surveyDecisions.withdrawnAt)))
    .limit(1);
  if (standing) throw new SurveyActRefusedError(standing.approvedAt === null ? 'survey.decision_waiting' : 'survey.decided', input.surveyId);
  const at = await readClockAfterLock(db);
  return writeSurvey(db, survey, at, {
    status: 'closed',
    closedAt: at,
    closedByActorId: input.actorId,
    closedByDisplay: input.actorDisplay,
    closedNote: note,
  });
}

// ── the member write (AC6, LBD-6) ──────────────────────────────────────────────

export interface RecordResponseInput {
  pariwarId: PariwarId;
  surveyId: SurveyId;
  memberId: MemberId;
  answers: SurveyAnswer[];
  /** The key of this press (the API's `Idempotency-Key`). ⚠ Without it a second vote is never told that its ticks differ (`hasOtherVote`). */
  attempt?: string;
}

/**
 * Record one member's response.
 *
 * ── ⛔ AN IDEMPOTENT INSERT THAT 409s ON CONFLICT — NOT AN UPSERT (LBD-6) ─────────────────────
 * `PRIMARY KEY (pariwar_id, survey_id, member_id)` is the invariant; this is its 409. Editing an
 * answer is deferred WITH ITS REASON STATED: an editable answer makes the aggregate a moving target,
 * and no requirement in FR-58 or the epic AC asks for one. A member who submitted by mistake raises a
 * helpdesk ticket (Story 10.2) — a human path that already exists and leaves a record.
 * ⚠ Do NOT quietly make this an upsert "for convenience"; it changes what the aggregate MEANS. The
 * migration additionally withholds UPDATE on this table from `twt_app`, so the convenience upsert is
 * not merely discouraged — it is unavailable.
 *
 * ⭐ The duplicate is detected by the INSERT's unique violation, not by a pre-read: a check-then-insert
 * races two concurrent submissions past each other, and the composite PK is the real authority.
 * `onConflictDoNothing().returning()` yields zero rows on a duplicate, which is the 409.
 *
 * ── Who, and until when (Story 7.22, AC 5) ───────────────────────────────────────────────────
 * Every member who has joined (`SURVEY_VOTER_STATES`); for anyone else, and for a poll members were never shown (a draft, a discarded one, one
 * that waits or opens later, one from before Story 7.22), the answer is the 404 of a poll that does not exist. An ended or stopped poll is a 409.
 *
 * ⚠ THE ORDER IS THE GUARD: the queue, the poll `FOR SHARE`, the member, THEN the clock, then the insert. Entering a decision takes the poll
 * `FOR UPDATE`, so a vote either lands before the decision is worked out, or waits, and then finds that the poll has ended.
 */
export async function recordResponse(db: Db, input: RecordResponseInput): Promise<SurveyResponseRow> {
  await queueAtPoll(db, input.pariwarId, input.surveyId, 'vote');
  const [survey] = await db
    .select()
    .from(surveys)
    .where(and(eq(surveys.pariwarId, input.pariwarId), eq(surveys.surveyId, input.surveyId)))
    .limit(1)
    .for('share');
  // ⭐ One shape for "not there" and "not for you": the status code must not say that a poll exists.
  if (!survey || survey.approvedByDisplay === null) throw new SurveyNotFoundError(input.pariwarId, input.surveyId);
  if (!(await hasJoined(db, input.pariwarId, input.memberId))) throw new SurveyNotFoundError(input.pariwarId, input.surveyId);

  const at = await readClockAfterLock(db);
  // Approved, but it has never been open: members have not seen it. ⚠ Also one that was stopped before its start.
  if (survey.validFrom > (survey.closedAt ?? at)) throw new SurveyNotFoundError(input.pariwarId, input.surveyId);
  if (!isSurveyOpen(survey, at)) {
    // Their vote is in and they now tick something else (an answer was lost): say that, rather than "not open".
    if (await hasOtherVote(db, input)) throw new SurveyAlreadyRespondedError(input.surveyId, true);
    throw new SurveyStateError(input.surveyId, survey.status, 'this survey is not open for responses at this time');
  }

  validateAnswers(survey.questions, input.answers);

  const inserted = await db
    .insert(surveyResponses)
    .values({
      pariwarId: input.pariwarId,
      surveyId: input.surveyId,
      memberId: input.memberId,
      answers: input.answers,
      // SORTED, so that the same ticks make the same group in `countVotes`.
      optionIds: tickedBy(input.answers),
      attemptHash: input.attempt === undefined ? null : hashOfAttempt(input.attempt),
      submittedAt: at,
    })
    .onConflictDoNothing()
    .returning();
  const row = inserted[0];
  // ⚠ A vote that raced this one has committed by now: the insert waited for it.
  if (!row) throw new SurveyAlreadyRespondedError(input.surveyId, await hasOtherVote(db, input));
  return row;
}

/** The ticks of a vote as they are stored: lower case, sorted. */
const tickedBy = (answers: readonly SurveyAnswer[]): string[] => answers.flatMap((a) => a.selected_option_ids ?? []).map((id) => id.toLowerCase()).sort();

const hashOfAttempt = (attempt: string): string => createHash('sha256').update(attempt).digest('hex');

/**
 * Was this member's vote cast by THIS press (the same key), and did it tick something ELSE than this? A member whose first answer was lost and who
 * then changed their choice is told that the first vote stands (Story 7.22, M18).
 *
 * ⛔ THE KEY IS THE GUARD. Yes-or-no about any press would let whoever holds the member's session guess how they voted, and no screen shows that:
 * phones are shared. Only the screen that cast the vote has its key. ⚠ Not of a stopped poll, whose votes do not count.
 */
export async function hasOtherVote(db: Db, input: RecordResponseInput): Promise<boolean> {
  if (input.attempt === undefined) return false;
  const [row] = await db
    .select({ optionIds: surveyResponses.optionIds, attemptHash: surveyResponses.attemptHash, status: surveys.status })
    .from(surveyResponses)
    .innerJoin(surveys, and(eq(surveys.pariwarId, surveyResponses.pariwarId), eq(surveys.surveyId, surveyResponses.surveyId)))
    .where(and(eq(surveyResponses.pariwarId, input.pariwarId), eq(surveyResponses.surveyId, input.surveyId), eq(surveyResponses.memberId, input.memberId)))
    .limit(1);
  if (row === undefined || row.status === 'closed' || row.attemptHash !== hashOfAttempt(input.attempt)) return false;
  return !isDeepStrictEqual(row.optionIds ?? [], tickedBy(input.answers));
}

/** Has this member joined, and not left (`SURVEY_VOTER_STATES`)? The one check behind the list, one poll and the vote. */
export async function hasJoined(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  const [m] = await db
    .select({ state: members.state })
    .from(members)
    .where(and(eq(members.pariwarId, pariwarId), eq(members.memberId, memberId)))
    .limit(1);
  return m !== undefined && (SURVEY_VOTER_STATES as readonly string[]).includes(m.state);
}
