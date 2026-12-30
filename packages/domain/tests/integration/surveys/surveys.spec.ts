// surveys + survey_responses accessors — live-DB (Story 10.15, Task 4/11; AC1–AC7), as Story 7.22 leaves them.
//
// Drafts and their guards, the DB CHECK teeth, RLS tenant isolation, ⭐ the LBD-6 one-vote-per-member 409 (an INSERT, never an upsert), ⭐ the
// LBD-3 member-id-free results, written answers and several questions on polls from before Story 7.22 (READ only: rows written by the owner), and
// who the notice reaches. What a trustee does is in `poll-trustees.spec.ts`; what a member sees and when they may vote in `poll-members.spec.ts`.
//
// RLS-in-tests (Story 1.6): seed as the Docker superuser (RLS bypassed), then `enterAppScope`
// (SET LOCAL ROLE twt_app + scope) to exercise the accessors under tenant scope. afterEach ROLLBACK.
//
// ⚠ Every window is RELATIVE to now: a vote reads the DATABASE's clock (`_world.ts`).

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { isDeathReportStanding } from '../../../src/claim/index.js';
import { createGeoTreeVersion, loadGeoTree } from '../../../src/geo-tree/index.js';
import {
  type PariwarId,
  type SurveyId,
  claimId as toClaimId,
  memberId as toMemberId,
  surveyId as toSurveyId,
  userId as toUserId,
} from '../../../src/ids/index.js';
import { isMemberRemoved } from '../../../src/member/moderation/removed.js';
import type { GeoTreeNodeJson } from '../../../src/schema/geo_tree_versions.js';
import * as schema from '../../../src/schema/index.js';
import {
  type SurveyQuestion,
  SurveyAlreadyRespondedError,
  SurveyAudienceUnsupportedError,
  SurveyNotFoundError,
  SurveyStateError,
  SurveyWindowInvalidError,
  close,
  createDraft,
  getSurvey,
  getSurveyAggregate,
  listFreeTextAnswers,
  listSurveysForPariwar,
  recordResponse,
  resolveSurveyAudienceMemberIds,
  updateSurvey,
} from '../../../src/surveys/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedClaim, seedMember, seedMemberPosting } from '../_helpers.js';
import { A as OPT_A, B as OPT_B, C as OPT_C, DAY, QUESTION as Q_CHOICE, draftInput as pollDraft, from, ownPoll, question } from './_world.js';

/**
 * Which DB constraint did this write violate? Drizzle WRAPS the pg error ("Failed query: …"), so the
 * constraint name lives on `err.cause`, not on `err.message`. Asserting on the NAME (not merely "it
 * threw") is what makes these the revert-sanity teeth for the CHECKs.
 */
function violatedConstraint(err: unknown): string | undefined {
  return (err as { cause?: { constraint?: string } } | undefined)?.cause?.constraint;
}

// Bihar ⊃ {Patna}; UP ⊃ {Lucknow}. Two states so "reaches the right member" is a real discrimination,
// not merely "reaches everyone in the only state there is" (Story 1.19).
const GEO_TREE: GeoTreeNodeJson[] = [
  { dimension: 'state', value: 'Bihar', parent_dimension: null, parent_value: null },
  { dimension: 'state', value: 'UP', parent_dimension: null, parent_value: null },
  { dimension: 'district', value: 'Patna', parent_dimension: 'state', parent_value: 'Bihar' },
  { dimension: 'district', value: 'Lucknow', parent_dimension: 'state', parent_value: 'UP' },
];

const AUTHOR = toUserId('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

const MID = from(0);
const BEFORE = from(-30 * DAY);
// ⚠ Posting seeds pin `created_at` EXPLICITLY, before the instant the geo audience is asked for.
const POSTED = from(-15 * DAY);

const Q_TEXT = '00000000-0000-4000-8000-000000000002';

/** Two questions, the second a written answer: as polls could be before Story 7.22. ⛔ They can no longer be written (`poll-trustees.spec.ts`). */
const OLD_QUESTIONS: SurveyQuestion[] = [
  question(),
  { question_id: Q_TEXT, question_text: 'Anything else we should know?', question_text_hi: 'और कुछ जो हमें जानना चाहिए?', type: 'free_text' },
];

const draftInput = (pariwarId: PariwarId, over: Parameters<typeof pollDraft>[2] = {}) => pollDraft(pariwarId, AUTHOR, over);

type Live = ReturnType<typeof getTx>;
/** A poll with OLD_QUESTIONS, written by the owner; leaves the transaction in the app role, in scope. */
const oldPoll = ({ tx, client }: Live, responseThreshold: number | null = null) =>
  ownPoll(tx, client, PARIWAR_A, { questions: OLD_QUESTIONS, responseThreshold });
/** One member's answers to it, written by the owner. */
async function oldAnswer({ tx, client }: Live, surveyId: SurveyId, optionId: string, text: string): Promise<string> {
  await client.query('RESET ROLE');
  const memberId = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
  await tx.insert(schema.surveyResponses).values({
    pariwarId: PARIWAR_A,
    surveyId,
    memberId,
    answers: [{ question_id: Q_CHOICE, selected_option_ids: [optionId] }, { question_id: Q_TEXT, answer_text: text }],
  });
  await enterAppScope(client, PARIWAR_A);
  return memberId;
}

describe.skipIf(!hasDatabase)('surveys — drafts + guards', () => {
  setupLiveDb();

  it('createDraft → getSurvey round-trips at status=draft with the questionnaire intact', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const created = await createDraft(tx, draftInput(PARIWAR_A));
    expect(created).toMatchObject({ status: 'draft', publishedAt: null, closedAt: null, submission: 0, writerActorIds: [AUTHOR] });

    const loaded = await getSurvey(tx, PARIWAR_A, created.surveyId);
    expect(loaded?.surveyId).toBe(created.surveyId);
    expect(loaded?.createdByActorId).toBe(AUTHOR);
    // ⭐ The JSONB round-trip: snake_case inner keys survive the DB with no mapping layer.
    expect(loaded?.questions).toEqual([question()]);
  });

  it('⭐ the questionnaire`s ids are stored in lower case: a vote and a decision give them back that way', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const upper = question();
    upper.question_id = upper.question_id.toUpperCase();
    upper.options = upper.options!.map((o) => ({ ...o, option_id: o.option_id.toUpperCase() }));
    const row = await createDraft(tx, draftInput(PARIWAR_A, { questions: [upper] }));
    expect(row.questions).toEqual([question()]);
    expect((await updateSurvey(tx, PARIWAR_A, row.surveyId, { questions: [upper] }, AUTHOR)).questions).toEqual([question()]);
  });

  it('getSurvey returns null for another tenant’s survey; the write path 404s, as for an absent one', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const created = await createDraft(tx, draftInput(PARIWAR_A));

    await enterAppScope(client, PARIWAR_B);
    expect(await getSurvey(tx, PARIWAR_B, created.surveyId)).toBeNull();
    // ⭐ 404, never 403 — a 403 would confirm the row exists (AC6's cross-tenant leg at the accessor).
    await expect(close(tx, PARIWAR_B, created.surveyId)).rejects.toBeInstanceOf(SurveyNotFoundError);
    await expect(close(tx, PARIWAR_B, toSurveyId('99999999-9999-4999-8999-999999999999'))).rejects.toBeInstanceOf(SurveyNotFoundError);
  });

  it('a DRAFT accepts every edit, re-validated; a save that changes nothing makes nobody a writer', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const draft = await createDraft(tx, draftInput(PARIWAR_A));
    const editor = toUserId(randomUUID());
    expect(await updateSurvey(tx, PARIWAR_A, draft.surveyId, {}, editor)).toEqual(draft);
    const edit = (patch: Parameters<typeof updateSurvey>[3]) => updateSurvey(tx, PARIWAR_A, draft.surveyId, patch, editor);
    // The console sends the whole form: saved as it was, nothing changes and nobody becomes a writer.
    const { title, body, titleHi, bodyHi, questions, audienceScope, audienceScopeValue, validFrom, validUntil, responseThreshold } = draft;
    expect(await edit({ title, body, titleHi, bodyHi, questions: structuredClone(questions), audienceScope, audienceScopeValue, validFrom, validUntil, responseThreshold })).toEqual(draft);
    expect(await edit({ title: 'Changed', questions: [question('multi_choice')], responseThreshold: 5 })).toMatchObject({
      title: 'Changed',
      questions: [question('multi_choice')],
      responseThreshold: 5,
      writerActorIds: [AUTHOR, editor],
    });
    await expect(edit({ questions: OLD_QUESTIONS })).rejects.toMatchObject({ violation: 'too_many_questions' });
    await expect(edit({ validUntil: from(-9 * DAY) })).rejects.toBeInstanceOf(SurveyWindowInvalidError);
    await expect(edit({ audienceScope: 'state', audienceScopeValue: 'Bihar' })).rejects.toBeInstanceOf(SurveyAudienceUnsupportedError);
  });

  it('a draft may be closed as a DISCARD: nobody is named, nothing was approved, and it is the end', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const draft = await createDraft(tx, draftInput(PARIWAR_A));
    const closed = await close(tx, PARIWAR_A, draft.surveyId);
    expect(closed).toMatchObject({ status: 'closed', publishedAt: null, closedByActorId: null, closedNote: null, closedAt: expect.any(Date) });
    await expect(close(tx, PARIWAR_A, draft.surveyId)).rejects.toBeInstanceOf(SurveyStateError);
    await expect(updateSurvey(tx, PARIWAR_A, draft.surveyId, { title: 'anything' }, AUTHOR)).rejects.toBeInstanceOf(SurveyStateError);
  });

  it('the DB CHECK teeth: an empty window and a zero threshold are refused at the database', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    // The domain 422 fires first for the window…
    await expect(createDraft(tx, draftInput(PARIWAR_A, { validFrom: from(DAY), validUntil: from(0) }))).rejects.toBeInstanceOf(SurveyWindowInvalidError);
    // …and the threshold CHECK is the DB's own teeth (no domain guard duplicates it).
    await expect(createDraft(tx, draftInput(PARIWAR_A, { responseThreshold: 0 }))).rejects.toSatisfy(
      (err: unknown) => violatedConstraint(err) === 'surveys_response_threshold_positive',
      'expected the write to violate the surveys_response_threshold_positive CHECK',
    );
  });

  it('the write path REJECTS every audience but members-all — ⚠ public too, the OPPOSITE of banners (LBD-7)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    for (const audienceScope of ['public', 'role', 'cohort', 'state'] as const) {
      await expect(createDraft(tx, draftInput(PARIWAR_A, { audienceScope }))).rejects.toBeInstanceOf(SurveyAudienceUnsupportedError);
    }
  });
});

// ⭐ LBD-6 — the composite PK IS the invariant, and the migration additionally withholds UPDATE on
// this table from twt_app, so the forbidden "convenience upsert" is unavailable, not merely
// discouraged.
describe.skipIf(!hasDatabase)('survey_responses — one per member, final (LBD-6)', () => {
  setupLiveDb();

  it('a SECOND vote from the same member is a 409 — an INSERT, never an upsert; another member still votes', async () => {
    const { tx, client } = getTx();
    const row = await ownPoll(tx, client, PARIWAR_A);
    const [m1, m2] = [toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' })), toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }))];
    const vote = (memberId: typeof m1, optionId: string) =>
      recordResponse(tx, { pariwarId: PARIWAR_A, surveyId: row.surveyId, memberId, answers: [{ question_id: Q_CHOICE, selected_option_ids: [optionId] }] });
    await vote(m1, OPT_A);
    await expect(vote(m1, OPT_B)).rejects.toBeInstanceOf(SurveyAlreadyRespondedError);

    // ⭐ AND THE ORIGINAL IS UNCHANGED — an upsert would have silently overwritten it, which is what
    // makes this the load-bearing half of the assertion rather than just "it threw".
    const counts = async () => (await getSurveyAggregate(tx, PARIWAR_A, row.surveyId)).questions[0]?.option_counts;
    expect(await counts()).toEqual([
      { option_id: OPT_A, count: 1 },
      { option_id: OPT_B, count: 0 },
      { option_id: OPT_C, count: 0 },
    ]);
    await vote(m2, OPT_A);
    expect((await counts())?.[0]).toEqual({ option_id: OPT_A, count: 2 });
  });
});

// ⛔ LBD-3 — the shield is the PROJECTION. Asserted on the returned SHAPE, not by inspection.
describe.skipIf(!hasDatabase)('surveys — the aggregate + free-text PII shield (AC7, LBD-3), on a poll from before Story 7.22', () => {
  setupLiveDb();

  it('the aggregate carries NO member identifier at any level', async () => {
    const live = getTx();
    const row = await oldPoll(live, 2);
    const m1 = await oldAnswer(live, row.surveyId, OPT_A, 'one');
    const m2 = await oldAnswer(live, row.surveyId, OPT_B, 'two');
    const agg = await getSurveyAggregate(live.tx, PARIWAR_A, row.surveyId);
    const serialized = JSON.stringify(agg);
    expect(serialized).not.toContain(m1);
    expect(serialized).not.toContain(m2);
    expect(Object.keys(agg).sort()).toEqual(['questions', 'response_count', 'response_threshold', 'threshold_met']);
    // ⚠ INFORMATIONAL only — it gates nothing (LBD-1).
    expect(agg.threshold_met).toBe(true);
  });

  it('threshold_met is NULL when no threshold was authored — it must not read as "not met"', async () => {
    const live = getTx();
    const row = await oldPoll(live);
    const agg = await getSurveyAggregate(live.tx, PARIWAR_A, row.surveyId);
    expect(agg.response_threshold).toBeNull();
    expect(agg.threshold_met).toBeNull();
  });

  it('free text is UNATTRIBUTED — exactly {answer_text, submitted_at}, and it is the real content; a choice answer has none', async () => {
    const live = getTx();
    const row = await oldPoll(live);
    const m1 = await oldAnswer(live, row.surveyId, OPT_A, 'MY_ANSWER');
    const answers = await listFreeTextAnswers(live.tx, PARIWAR_A, row.surveyId, Q_TEXT);
    expect(answers.map((a) => a.answer_text)).toEqual(['MY_ANSWER']);
    // Every absence is deliberate: no member id, no row id, no ordinal, no question echo.
    for (const a of answers) expect(Object.keys(a).sort()).toEqual(['answer_text', 'submitted_at']);
    expect(JSON.stringify(answers)).not.toContain(m1);
    expect(await listFreeTextAnswers(live.tx, PARIWAR_A, row.surveyId, Q_CHOICE)).toEqual([]);
  });
});

describe.skipIf(!hasDatabase)('surveys — the admin list', () => {
  setupLiveDb();

  it('listSurveysForPariwar is tenant-isolated (membership, not counts)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mine = await createDraft(tx, draftInput(PARIWAR_A));
    await enterAppScope(client, PARIWAR_B);
    const theirs = await createDraft(tx, draftInput(PARIWAR_B));

    await enterAppScope(client, PARIWAR_A);
    const rows = await listSurveysForPariwar(tx, PARIWAR_A);
    const ids = rows.map((r) => r.surveyId);
    expect(ids).toContain(mine.surveyId);
    expect(ids).not.toContain(theirs.surveyId);
  });
});

// ⭐ AC8's ONE AUTHORITY: the fan-out audience is resolved by feeding the SAME predicate the read
// uses. This is also the guard against [[project_epic6_drizzle_correlated_subquery_bug]] — a
// correlation collapsed into a tautology would put BOTH members in the audience (or neither), and no
// DB-free unit test could catch it.
describe.skipIf(!hasDatabase)('surveys — the fan-out audience (AC8)', () => {
  setupLiveDb();

  async function seedTree(client: Parameters<typeof enterAppScope>[0], tx: Parameters<typeof createDraft>[0]) {
    await createGeoTreeVersion(tx, { pariwarId: PARIWAR_A, nodes: GEO_TREE, effectiveAt: BEFORE });
    void client;
    return loadGeoTree(tx, PARIWAR_A, MID);
  }

  it('⭐⭐ members-all reaches every member who has JOINED — all five states, and none of the other four (Story 7.22)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const seeded = new Map<string, string>();
    for (const state of schema.MEMBER_LIFECYCLE_STATES) seeded.set(state, await seedMember(tx, PARIWAR_A, { state }));
    const ids = new Set<string>(await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID }));
    const reached = [...seeded].filter(([, id]) => ids.has(id)).map(([state]) => state);
    expect(reached.sort()).toEqual(['active', 'active-in-grace', 'lapsed-unpaid', 'lock-in', 'pending-valid']);
  });

  it('state DISCRIMINATES — the Bihar member is in, the UP member is out', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const bihar = await toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const up = await toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedMemberPosting(tx, PARIWAR_A, bihar, 'Patna', { createdAt: POSTED });
    await seedMemberPosting(tx, PARIWAR_A, up, 'Lucknow', { createdAt: POSTED });
    const tree = await seedTree(client, tx);

    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree, now: MID }, { info: () => {} });
    expect(ids).toContain(bihar);
    expect(ids).not.toContain(up);
  });

  it('a member with NO posting row is in NO state audience — fail-closed, never in all of them', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const nowhere = await toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const tree = await seedTree(client, tx);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree, now: MID }, { info: () => {} });
    expect(ids).not.toContain(nowhere);
  });

  it('a state-scoped survey with NO published tree reaches NOBODY — ⛔ never a members-all fallback', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const m1 = await toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedMemberPosting(tx, PARIWAR_A, m1, 'Patna', { createdAt: POSTED });
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree: null, now: MID }, { info: () => {} });
    expect(ids).toEqual([]);
  });

  it('public / role / cohort resolve to the EMPTY audience through the predicate', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    for (const scope of ['public', 'role', 'cohort'] as const) {
      const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, scope, 'x', { tree: null, now: MID }, { info: () => {} });
      expect(ids).toEqual([]);
    }
  });
});

// ── Story 3.14a AC2 — the fan-out skips a member whose death report STANDS (both paths) ────────────────────────────────
// The claim module's ONE predicate (`claim/death-report.ts`). ⚠ Unlike the AC8 legs above, these seed members AND claims
// BEFORE `enterAppScope` (a Pariwar-B claim cannot be inserted inside A's scope — RLS WITH CHECK). Each leg asserts its
// fixture's pre-check before the resolver runs, and a control member of the same Pariwar is asserted present. The (d)
// legs run as the superuser, never entering scope: the jobs pool is BYPASSRLS, so the predicate's Pariwar binding is the
// ONLY tenant guard on the claim read.

/** A raw `member_found_innocent` finding — the release (copied from `claim/death-report.spec.ts`; ⛔ exported from `src`). */
async function innocentFinding(tx: ReturnType<typeof getTx>['tx'], pariwarId: string, claimCaseId: string) {
  await tx.insert(schema.claimNomineeFindings).values({
    findingId: randomUUID() as never,
    claimCaseId: toClaimId(claimCaseId),
    pariwarId: pariwarId as never,
    kind: 'member_found_innocent',
    rank: null,
    recordedByActorId: 'investigator',
    recordedByDisplay: 'Investigator',
  });
}

describe.skipIf(!hasDatabase)('Story 3.14a — survey fan-out skips a standing death report (AC2)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('AC2 a — members-all: a claim in intake_pending ⇒ absent; the control is present', async () => {
    const { tx, client } = getTx();
    const reported = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: reported, currentState: 'intake_pending' });

    await enterAppScope(client, PARIWAR_A);
    expect(await isDeathReportStanding(tx, PARIWAR_A, reported)).toBe(true);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).not.toContain(reported);
  });

  it('AC2 c — members-all: a claim released by a member_found_innocent finding ⇒ present again', async () => {
    const { tx, client } = getTx();
    const released = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' }));
    const claim = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: released, currentState: 'closed' });
    expect(await isDeathReportStanding(tx, PARIWAR_A, released)).toBe(true);
    await innocentFinding(tx, PARIWAR_A, claim);
    expect(await isDeathReportStanding(tx, PARIWAR_A, released)).toBe(false);

    await enterAppScope(client, PARIWAR_A);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).toContain(released);
  });

  it('AC2 d — members-all: a claim in ANOTHER Pariwar ⇒ no effect (superuser — the BYPASSRLS posture)', async () => {
    const { tx } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedClaim(tx, PARIWAR_B, { deceasedMemberId: subject, currentState: 'intake_pending' });
    // ⛔ `enterAppScope`.
    expect(await isDeathReportStanding(tx, PARIWAR_B, subject)).toBe(true);
    expect(await isDeathReportStanding(tx, PARIWAR_A, subject)).toBe(false);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).toContain(subject);
  });

  it('AC2 state — the geo path: a reported member posted in the target state is absent; the control is present', async () => {
    const { tx, client } = getTx();
    const reported = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedMemberPosting(tx, PARIWAR_A, reported, 'Patna', { createdAt: POSTED });
    await seedMemberPosting(tx, PARIWAR_A, control, 'Patna', { createdAt: POSTED });
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: reported, currentState: 'denied' });

    await enterAppScope(client, PARIWAR_A);
    expect(await isDeathReportStanding(tx, PARIWAR_A, reported)).toBe(true);
    await createGeoTreeVersion(tx, { pariwarId: PARIWAR_A, nodes: GEO_TREE, effectiveAt: BEFORE });
    const tree = await loadGeoTree(tx, PARIWAR_A, MID);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree, now: MID }, { info: () => {} });
    expect(ids).toContain(control);
    expect(ids).not.toContain(reported);
  });

  it('AC2 state-d — the geo path: a claim in ANOTHER Pariwar ⇒ no effect (superuser — the BYPASSRLS posture)', async () => {
    const { tx } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedMemberPosting(tx, PARIWAR_A, subject, 'Patna', { createdAt: POSTED });
    await seedMemberPosting(tx, PARIWAR_A, control, 'Patna', { createdAt: POSTED });
    await seedClaim(tx, PARIWAR_B, { deceasedMemberId: subject, currentState: 'intake_pending' });
    // ⛔ `enterAppScope`.
    expect(await isDeathReportStanding(tx, PARIWAR_B, subject)).toBe(true);
    expect(await isDeathReportStanding(tx, PARIWAR_A, subject)).toBe(false);
    await createGeoTreeVersion(tx, { pariwarId: PARIWAR_A, nodes: GEO_TREE, effectiveAt: BEFORE });
    const tree = await loadGeoTree(tx, PARIWAR_A, MID);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree, now: MID }, { info: () => {} });
    expect(ids).toContain(control);
    expect(ids).toContain(subject);
  });
});

// ── Story 3.14b AC3 — the fan-out skips a REMOVED member (both paths) ────────────────────────────────────────────────────
// The ONE "removed" predicate (`member/moderation/removed.ts`). Seeded BEFORE `enterAppScope` (a Pariwar-B event cannot be
// written inside A's scope), as LEGAL raw events (suspend THEN terminate). Each leg asserts its pre-check before the resolver
// runs and a control member of the same Pariwar present; the binding legs run as the superuser, never entering scope (the
// jobs pool is BYPASSRLS — the predicate's `rm_e.pariwar_id` binding is the ONLY tenant guard on the events read).

/** Moderation events on the member's own stream at the next versions, tagged `pariwarId` (superuser, in the test tx). */
async function moderate(tx: ReturnType<typeof getTx>['tx'], pariwarId: string, memberId: string, eventTypes: readonly string[]) {
  for (const eventType of eventTypes) {
    await tx.execute(sql`
      INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
      SELECT ${memberId}::uuid, ${eventType}, ${JSON.stringify({ reason_code: 'conduct' })}::jsonb,
             COALESCE(max(event_version), 0) + 1, NULL, ${pariwarId}::uuid
        FROM events_log WHERE stream_id = ${memberId}::uuid`);
  }
}
const SUSPEND = 'member.moderation.suspended';
const TERMINATE = 'member.moderation.terminated';
const RESTORE = 'member.moderation.restored';

describe.skipIf(!hasDatabase)('Story 3.14b — survey fan-out skips a REMOVED member (AC3)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('AC3 a — members-all: a terminated member ⇒ absent; the control is present', async () => {
    const { tx, client } = getTx();
    const removed = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_A, removed, [SUSPEND, TERMINATE]);

    await enterAppScope(client, PARIWAR_A);
    expect(await isMemberRemoved(tx, PARIWAR_A, removed)).toBe(true);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).not.toContain(removed);
  });

  it('AC3 b — members-all: a SUSPENDED member ⇒ present', async () => {
    const { tx, client } = getTx();
    const suspended = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_A, suspended, [SUSPEND]);

    await enterAppScope(client, PARIWAR_A);
    expect(await isMemberRemoved(tx, PARIWAR_A, suspended)).toBe(false);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).toContain(suspended);
  });

  it('AC3 c — members-all: terminated, then RESTORED ⇒ present again', async () => {
    const { tx, client } = getTx();
    const restored = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_A, restored, [SUSPEND, TERMINATE]);
    expect(await isMemberRemoved(tx, PARIWAR_A, restored)).toBe(true);
    await moderate(tx, PARIWAR_A, restored, [RESTORE]);
    expect(await isMemberRemoved(tx, PARIWAR_A, restored)).toBe(false);

    await enterAppScope(client, PARIWAR_A);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).toContain(restored);
  });

  it('AC3 d — members-all: a termination tagged ANOTHER Pariwar ⇒ no effect (superuser — the BYPASSRLS posture)', async () => {
    const { tx } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_B, subject, [SUSPEND, TERMINATE]);
    // ⛔ `enterAppScope`.
    expect(await isMemberRemoved(tx, PARIWAR_B, subject)).toBe(true);
    expect(await isMemberRemoved(tx, PARIWAR_A, subject)).toBe(false);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'members-all', null, { tree: null, now: MID });
    expect(ids).toContain(control);
    expect(ids).toContain(subject);
  });

  it('AC3 state — the geo path: a removed member posted in the target state is absent; the control is present', async () => {
    const { tx, client } = getTx();
    const removed = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedMemberPosting(tx, PARIWAR_A, removed, 'Patna', { createdAt: POSTED });
    await seedMemberPosting(tx, PARIWAR_A, control, 'Patna', { createdAt: POSTED });
    await moderate(tx, PARIWAR_A, removed, [SUSPEND, TERMINATE]);

    await enterAppScope(client, PARIWAR_A);
    expect(await isMemberRemoved(tx, PARIWAR_A, removed)).toBe(true);
    await createGeoTreeVersion(tx, { pariwarId: PARIWAR_A, nodes: GEO_TREE, effectiveAt: BEFORE });
    const tree = await loadGeoTree(tx, PARIWAR_A, MID);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree, now: MID }, { info: () => {} });
    expect(ids).toContain(control);
    expect(ids).not.toContain(removed);
  });

  it('AC3 state-d — the geo path: a termination tagged ANOTHER Pariwar ⇒ no effect (superuser — the BYPASSRLS posture)', async () => {
    const { tx } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedMemberPosting(tx, PARIWAR_A, subject, 'Patna', { createdAt: POSTED });
    await seedMemberPosting(tx, PARIWAR_A, control, 'Patna', { createdAt: POSTED });
    await moderate(tx, PARIWAR_B, subject, [SUSPEND, TERMINATE]);
    // ⛔ `enterAppScope`.
    expect(await isMemberRemoved(tx, PARIWAR_B, subject)).toBe(true);
    expect(await isMemberRemoved(tx, PARIWAR_A, subject)).toBe(false);
    await createGeoTreeVersion(tx, { pariwarId: PARIWAR_A, nodes: GEO_TREE, effectiveAt: BEFORE });
    const tree = await loadGeoTree(tx, PARIWAR_A, MID);
    const ids = await resolveSurveyAudienceMemberIds(tx, PARIWAR_A, 'state', 'Bihar', { tree, now: MID }, { info: () => {} });
    expect(ids).toContain(control);
    expect(ids).toContain(subject);
  });
});
