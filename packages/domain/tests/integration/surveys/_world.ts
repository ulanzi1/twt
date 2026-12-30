// A Pariwar with the people a poll needs, and polls in any state — Story 7.22.
//
// ⚠ Every instant is RELATIVE to now: a vote and every act read the DATABASE's clock, so a window written as a calendar date ends one day by itself.
// ⚠ `ownPoll` inserts as the OWNER, whom 0272's triggers do not bind. Use it where the subject is something else than how a poll gets there, for
// polls from before Story 7.22, and to put an end date in the past. ⛔ Never widen the triggers to get a test green.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

import type { Db } from '../../../src/db.js';
import { type MemberId, type PariwarId, type SurveyId, type UserId, memberId as toMemberId, userId as toUserId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import type { SurveyQuestion } from '../../../src/surveys/types.js';
import {
  type CreateSurveyDraftInput,
  approve,
  createDraft,
  sendForApproval,
} from '../../../src/surveys/index.js';
import { enterAppScope, seedMember, seedRoleGrant } from '../_helpers.js';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
/** `ms` from now. */
export const from = (ms: number): Date => new Date(Date.now() + ms);

export const QUESTION = '00000000-0000-4000-8000-000000000001';
export const A = '00000000-0000-4000-8000-00000000000a';
export const B = '00000000-0000-4000-8000-00000000000b';
export const C = '00000000-0000-4000-8000-00000000000c';

const option = (option_id: string, option_text: string, option_text_hi: string) => ({
  option_id,
  option_text,
  option_text_hi,
  meaning: `What ${option_text} would mean.`,
  meaning_hi: `${option_text_hi} का क्या मतलब होगा।`,
});

/** One question, complete: what `sendForApproval` asks for. */
export const question = (type: 'single_choice' | 'multi_choice' = 'single_choice'): SurveyQuestion => ({
  question_id: QUESTION,
  question_text: 'How many drives a month?',
  question_text_hi: 'महीने में कितने ड्राइव?',
  type,
  options: [option(A, 'Two', 'दो'), option(B, 'Three', 'तीन'), option(C, 'Four', 'चार')],
});

export function draftInput(pariwarId: PariwarId, by: string, over: Partial<CreateSurveyDraftInput> = {}): CreateSurveyDraftInput {
  return {
    pariwarId,
    title: 'Drives',
    body: 'Tell us how many.',
    titleHi: 'ड्राइव',
    bodyHi: 'हमें बताइए कितने।',
    questions: [question()],
    audienceScope: 'members-all',
    audienceScopeValue: null,
    validFrom: from(-HOUR),
    validUntil: from(7 * DAY),
    responseThreshold: null,
    createdByActorId: toUserId(by),
    ...over,
  };
}

/** Run `fn` as the login role (the owner), and go back to the app role in this Pariwar. */
export async function asOwner<T>(client: pg.PoolClient, pariwarId: PariwarId, fn: () => Promise<T>): Promise<T> {
  await client.query('RESET ROLE');
  try {
    return await fn();
  } finally {
    await enterAppScope(client, pariwarId);
  }
}

export interface World {
  /** A Pariwar Admin, who writes the polls. */
  readonly writer: UserId;
  readonly admin2: UserId;
  readonly t1: UserId;
  readonly t2: UserId;
}

/** Two Pariwar Admins and two trustees of `pariwarId`; leaves the transaction in the app role, in scope. */
export async function world(tx: Db, client: pg.PoolClient, pariwarId: PariwarId): Promise<World> {
  return asOwner(client, pariwarId, async () => {
    const grant = async (role: 'pariwar_admin' | 'trustee_panel') =>
      toUserId(await seedRoleGrant(tx, pariwarId, { role, scopeDimension: 'pariwar', scopeValue: pariwarId }));
    return { writer: await grant('pariwar_admin'), admin2: await grant('pariwar_admin'), t1: await grant('trustee_panel'), t2: await grant('trustee_panel') };
  });
}

/** A poll through the real path: written, sent, approved by the first trustee. */
export async function approvedPoll(tx: Db, w: World, pariwarId: PariwarId, over: Partial<CreateSurveyDraftInput> = {}): Promise<schema.SurveyRow> {
  const draft = await createDraft(tx, draftInput(pariwarId, w.writer, over));
  const sent = await sendForApproval(tx, pariwarId, draft.surveyId, w.writer);
  return (await approve(tx, { pariwarId, surveyId: draft.surveyId, actorId: w.t1, actorDisplay: 'Trustee One', submission: sent.submission })).row;
}

/** A poll written by the owner, open and approved by a trustee unless `over` says otherwise. */
export async function ownPoll(
  tx: Db,
  client: pg.PoolClient,
  pariwarId: PariwarId,
  over: Partial<typeof schema.surveys.$inferInsert> = {},
): Promise<schema.SurveyRow> {
  return asOwner(client, pariwarId, async () => {
    const writer = toUserId(randomUUID());
    const { createdByActorId: _c, ...rest } = draftInput(pariwarId, writer);
    const [row] = await tx
      .insert(schema.surveys)
      .values({
        ...rest,
        createdByActorId: writer,
        writerActorIds: [writer],
        status: 'published',
        publishedAt: from(-HOUR),
        toneSignoffContentHash: 'f'.repeat(64),
        toneSignoffReviewedAt: from(-HOUR),
        toneSignoffReviewedBy: toUserId(randomUUID()),
        approvedByDisplay: 'Trustee One',
        ...over,
      })
      .returning();
    return row!;
  });
}

/** Move a poll's window, as the owner. */
export async function setWindow(client: pg.PoolClient, pariwarId: PariwarId, surveyId: SurveyId, validFrom: Date, validUntil: Date): Promise<void> {
  await asOwner(client, pariwarId, () =>
    client.query('UPDATE surveys SET valid_from = $2, valid_until = $3 WHERE survey_id = $1', [surveyId, validFrom, validUntil]),
  );
}
/** The poll ended a moment ago. */
export const endNow = (client: pg.PoolClient, pariwarId: PariwarId, surveyId: SurveyId) => setWindow(client, pariwarId, surveyId, from(-DAY), from(-5));

/** Votes written by the owner: one member each, with the ticks given. */
export async function ownVotes(tx: Db, client: pg.PoolClient, pariwarId: PariwarId, surveyId: SurveyId, ballots: readonly (readonly string[])[]): Promise<MemberId[]> {
  return asOwner(client, pariwarId, async () => {
    const ids: MemberId[] = [];
    for (const ticks of ballots) {
      const memberId = toMemberId(await seedMember(tx, pariwarId, { state: 'active' }));
      await tx.insert(schema.surveyResponses).values({
        pariwarId,
        surveyId,
        memberId,
        answers: [{ question_id: QUESTION, selected_option_ids: [...ticks] }],
        optionIds: [...ticks].sort(),
      });
      ids.push(memberId);
    }
    return ids;
  });
}
