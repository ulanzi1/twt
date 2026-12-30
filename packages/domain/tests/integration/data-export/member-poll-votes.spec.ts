// Story 7.22 (Task 9; AC 14; `2026-12-30-730` DL10 A) — the data download's `pollVotes`, live. Per-test ROLLBACK.
//   · every vote of the member, OLDEST first, in India's days: the question and what they chose; of a stopped poll the day and nothing else;
//   · ⛔ another member's vote, ⛔ another Pariwar's; ⛔ the result, the decision or anybody's name;
//   · the JOBS LOGIN: this read as `twt_service` ALONE (0272's grants; a development login is a superuser and hides a missing one).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { assembleMemberExport, readMemberPollVotes } from '../../../src/data-export/assemble.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { type MemberId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedMember } from '../_helpers.js';
import { A, B, C, ownPoll, question, QUESTION } from '../surveys/_world.js';

type Live = ReturnType<typeof getTx>;
const sqlState = (e: unknown): string | undefined => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code ?? err.cause?.code;
};

async function world({ tx, client }: Live) {
  const [p, other] = [toPariwarId(randomUUID()), toPariwarId(randomUUID())];
  const poll = async (pariwarId: typeof p, over: Parameters<typeof ownPoll>[3] = {}) => {
    const row = await ownPoll(tx, client, pariwarId, over);
    await client.query('RESET ROLE');
    return row.surveyId;
  };
  const vote = (pariwarId: typeof p, surveyId: Awaited<ReturnType<typeof poll>>, memberId: MemberId, at: string, ...ticks: string[]) =>
    tx.insert(schema.surveyResponses).values({
      pariwarId, surveyId, memberId, submittedAt: new Date(at), answers: [{ question_id: QUESTION, selected_option_ids: ticks }], optionIds: [...ticks].sort(),
    });
  await client.query('RESET ROLE');
  const me = toMemberId(await seedMember(tx, p, { state: 'active' }));
  const neighbour = toMemberId(await seedMember(tx, p, { state: 'active' }));
  const single = await poll(p);
  const multi = await poll(p, { questions: [question('multi_choice')] });
  const stopped = await poll(p, {
    title: 'NAMES A FAMILY', status: 'closed', closedAt: new Date(), closedByActorId: randomUUID() as never, closedByDisplay: 'Planted Trustee', closedNote: 'PLANTED NOTE',
  });
  // 19:00Z is already the NEXT day in India. Ticked out of the poll's order.
  await vote(p, multi, me, '2026-09-01T19:00:00Z', C, A);
  await vote(p, single, me, '2026-08-01T05:00:00Z', B);
  await vote(p, stopped, me, '2026-10-01T05:00:00Z', A);
  await vote(p, single, neighbour, '2026-08-02T05:00:00Z', A);
  // The same member id in another Pariwar: only the filter keeps it out, on a login that row security does not separate.
  await vote(other, await poll(other), me, '2026-08-03T05:00:00Z', A);
  return { p, me, neighbour };
}

const ASKED = { en: 'How many drives a month?', hi: 'महीने में कितने ड्राइव?' };
const EXPECTED = [
  { votedOn: '2026-08-01', stopped: false, question: ASKED, choices: [{ en: 'Three', hi: 'तीन' }] },
  { votedOn: '2026-09-02', stopped: false, question: ASKED, choices: [{ en: 'Two', hi: 'दो' }, { en: 'Four', hi: 'चार' }] },
  { votedOn: '2026-10-01', stopped: true, question: null, choices: [] },
];

describe.skipIf(!hasDatabase)('Story 7.22 — the download’s poll votes (AC 14)', () => {
  setupLiveDb();

  it('⭐⭐ the member’s own votes, OLDEST first, in India’s days; ⛔ a neighbour’s, ⛔ another Pariwar’s; of a stopped poll only the day', async () => {
    const live = getTx();
    const w = await world(live);
    const mine = await readMemberPollVotes(live.tx, { pariwarId: w.p, memberId: w.me });
    expect(mine).toEqual(EXPECTED);
    expect(await readMemberPollVotes(live.tx, { pariwarId: w.p, memberId: w.neighbour })).toEqual([{ ...EXPECTED[0], votedOn: '2026-08-02', choices: [{ en: 'Two', hi: 'दो' }] }]);
    expect(await readMemberPollVotes(live.tx, { pariwarId: w.p, memberId: toMemberId(randomUUID()) })).toEqual([]);
  });

  it('⭐ the WHOLE download carries them in `profile.json`, and nothing else of the polls', async () => {
    const live = getTx();
    const w = await world(live);
    const enc = { kms: createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) }), kekRef: { resourceName: 'fake:polls-7-22-kek' } };
    const file = await assembleMemberExport(live.tx, enc, { exportId: randomUUID(), memberId: w.me, pariwarId: w.p, now: new Date() } as never);
    const { pollVotes } = file['profile.json'] as { pollVotes: unknown };
    expect(pollVotes).toEqual(EXPECTED);
    const text = JSON.stringify(file);
    for (const planted of ['NAMES A FAMILY', 'Planted Trustee', 'PLANTED NOTE', 'Trustee One', w.neighbour]) expect(text, planted).not.toContain(planted);
  });

  it('⭐⭐ the JOBS LOGIN: `twt_service` ALONE is enough; without its grant on either table it is not', async () => {
    const live = getTx();
    const w = await world(live);
    const role = `svc_${randomUUID().replaceAll('-', '')}`;
    await live.client.query(`CREATE ROLE ${role} NOLOGIN BYPASSRLS IN ROLE twt_service`);
    const as = async (revoked: string | null): Promise<unknown> => {
      await live.client.query('SAVEPOINT s');
      if (revoked !== null) await live.client.query(`REVOKE SELECT ON ${revoked} FROM twt_service`);
      await live.client.query(`SET LOCAL ROLE ${role}`);
      const out = await readMemberPollVotes(live.tx, { pariwarId: w.p, memberId: w.me }).catch((e: unknown) => sqlState(e));
      await live.client.query('ROLLBACK TO SAVEPOINT s');
      await live.client.query('RESET ROLE');
      return out;
    };
    expect(await as(null)).toEqual(EXPECTED);
    expect(await as('survey_responses')).toBe('42501');
    expect(await as('surveys')).toBe('42501');
  });
});
