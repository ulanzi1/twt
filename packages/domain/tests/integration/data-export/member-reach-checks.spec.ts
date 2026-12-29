// Story 13.6a (Task 6a; AC12; `2026-12-29-722` Q4 A) — the data download's `reachChecks`, live. Per-test ROLLBACK, a fresh random Pariwar per test.
//   · every check about the member, OLDEST first, all five answers; another member's and another Pariwar's are never read;
//   · ⛔ who: a planted worker's and officer's name, id and code are nowhere in what the read returns;
//   · the JOBS-LOGIN leg (`member-designations.spec.ts`' shape), and this read as `twt_service` ALONE — it needs no other table (⛔ `member_attribution`).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { assembleMemberExport, readMemberReachChecks } from '../../../src/data-export/assemble.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { type MemberAttributionId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { workerWithCode } from '../attribution-code/_signal-fixtures.js';
import { openCheck, reachPerson } from '../field-worker/_reach-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];
const CODE = '730001';
const OFFICER = 'Planted Officer Name';

const sqlState = (e: unknown): string | undefined => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code ?? err.cause?.code;
};

/** Five checks about one person (written in the past, triggers off — the guard stamps by its own clock), and a neighbour's and a foreigner's. */
async function world(client: Client) {
  const p = randomUUID();
  const other = randomUUID();
  const worker = await workerWithCode(client, p, CODE);
  const foreignWorker = await workerWithCode(client, other, CODE);
  const me = await reachPerson(client, p, CODE);
  const neighbour = await reachPerson(client, p, CODE);
  const foreign = await reachPerson(client, other, CODE);
  const officer = randomUUID();
  await client.query("SET LOCAL session_replication_role = 'replica'");
  const put = (pw: string, w: string, a: string, status: string, asked: string, answered: string | null, outcome: string | null) =>
    client.query(
      `INSERT INTO field_worker_reach_checks (pariwar_id, field_worker_id, attribution_id, status, asked_at, withdrawn_at, checked_at, checked_by, checked_by_display, outcome)
         VALUES ($1, $2, $3, $4, $5::timestamptz, CASE WHEN $4 = 'withdrawn' THEN $6::timestamptz END, CASE WHEN $4 = 'checked' THEN $6::timestamptz END,
                 CASE WHEN $4 = 'checked' THEN $7::uuid END, CASE WHEN $4 = 'checked' THEN $8 END, $9)`,
      [pw, w, a, status, asked, answered, officer, OFFICER, outcome],
    );
  // 19:00Z is already the NEXT day in India: the download says IST days.
  await put(p, worker, me.attributionId, 'checked', '2026-09-01T19:00:00Z', '2026-09-02T19:00:00Z', 'not_reached');
  await put(p, worker, me.attributionId, 'withdrawn', '2026-08-01T05:00:00Z', '2026-08-02T05:00:00Z', null);
  await put(p, worker, me.attributionId, 'checked', '2026-10-01T05:00:00Z', '2026-10-04T05:00:00Z', 'reached');
  await put(p, worker, me.attributionId, 'checked', '2026-11-01T05:00:00Z', '2026-11-02T05:00:00Z', 'closed_other');
  await put(p, worker, me.attributionId, 'open', '2026-12-01T05:00:00Z', null, null);
  await put(p, worker, neighbour.attributionId, 'open', '2026-12-02T05:00:00Z', null, null);
  await put(other, foreignWorker, foreign.attributionId, 'open', '2026-12-03T05:00:00Z', null, null);
  await client.query("SET LOCAL session_replication_role = 'origin'");
  const of = (x: { attributionId: string }) => [x.attributionId as MemberAttributionId];
  return { p: toPariwarId(p), worker, officer, me: of(me), neighbour: of(neighbour), foreign: of(foreign) };
}

const EXPECTED = [
  { askedOn: '2026-08-01', answer: 'taken_back', answeredOn: null },
  { askedOn: '2026-09-02', answer: 'not_reached', answeredOn: '2026-09-03' },
  { askedOn: '2026-10-01', answer: 'reached', answeredOn: '2026-10-04' },
  { askedOn: '2026-11-01', answer: 'closed_other', answeredOn: '2026-11-02' },
  { askedOn: '2026-12-01', answer: 'not_yet', answeredOn: null },
];

describe.skipIf(!hasDatabase)('Story 13.6a — the download’s reach checks (AC12)', () => {
  setupLiveDb();

  it('all five answers, OLDEST first, in IST days; ⛔ a neighbour’s, ⛔ another Pariwar’s; none ⇒ an empty list; ⛔ who', async () => {
    const { client, tx } = getTx();
    const w = await world(client);
    const mine = await readMemberReachChecks(tx, { pariwarId: w.p, attributionIds: w.me });
    expect(mine).toEqual(EXPECTED);
    const text = JSON.stringify(mine);
    for (const planted of [OFFICER, w.officer, w.worker, CODE, 'seed-name', w.me[0]!]) expect(text, planted).not.toContain(planted);
    expect(await readMemberReachChecks(tx, { pariwarId: w.p, attributionIds: w.neighbour })).toHaveLength(1);
    // The foreign person's line under THIS Pariwar reads nothing (the explicit predicate — the superuser bypasses RLS, as the jobs login does).
    expect(await readMemberReachChecks(tx, { pariwarId: w.p, attributionIds: w.foreign })).toEqual([]);
    expect(await readMemberReachChecks(tx, { pariwarId: w.p, attributionIds: [] })).toEqual([]);
  });

  it('the WHOLE download carries this member’s own checks in `profile.json`, and an empty list for a neighbour with none', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    const worker = await workerWithCode(client, p, CODE);
    // No KYC row: the assembler has no name to decrypt.
    const [me, none] = [await reachPerson(client, p, CODE, { noName: true }), await reachPerson(client, p, CODE, { noName: true })];
    // One an officer has answered (written in the past, triggers off), then an open one: the officer is in the row, so the file could carry them.
    const officer = randomUUID();
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await client.query(
      `INSERT INTO field_worker_reach_checks (pariwar_id, field_worker_id, attribution_id, status, asked_at, checked_at, checked_by, checked_by_display, outcome)
         VALUES ($1, $2, $3, 'checked', '2026-09-01T05:00:00Z', '2026-09-02T05:00:00Z', $4, $5, 'reached')`,
      [p, worker, me.attributionId, officer, OFFICER],
    );
    await client.query("SET LOCAL session_replication_role = 'origin'");
    await openCheck(client, p, worker, me.attributionId);
    const enc = { kms: createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) }), kekRef: { resourceName: 'fake:reach-13-6a-kek' } };
    const download = (m: string) => assembleMemberExport(tx, enc, { exportId: randomUUID(), memberId: toMemberId(m), pariwarId: toPariwarId(p), now: new Date() } as never);
    const list = async (m: string) => ((await download(m))['profile.json'] as { reachChecks: unknown }).reachChecks;
    expect(await list(me.memberId)).toEqual([
      { askedOn: '2026-09-01', answer: 'reached', answeredOn: '2026-09-02' },
      { askedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), answer: 'not_yet', answeredOn: null },
    ]);
    expect(await list(none.memberId)).toEqual([]);
    // Task 6a — the officer and the worker are nowhere in the WHOLE file, not only in the list.
    const file = JSON.stringify(await download(me.memberId));
    for (const planted of [OFFICER, officer, worker]) expect(file, planted).not.toContain(planted);
  });

  it('the JOBS LOGIN: reads as twt_app + twt_service; SELECT revoked from both ⇒ 42501; from twt_app only ⇒ still reads; and twt_service ALONE is enough', async () => {
    const { client, tx } = getTx();
    const w = await world(client);
    const id = randomUUID().replaceAll('-', '');
    await client.query(`CREATE ROLE both_${id} NOLOGIN BYPASSRLS IN ROLE twt_app, twt_service`);
    await client.query(`CREATE ROLE svc_${id} NOLOGIN BYPASSRLS IN ROLE twt_service`);
    const input = { pariwarId: w.p, attributionIds: w.me };
    const as = async (role: string, revokeFrom: string | null): Promise<unknown> => {
      await client.query('SAVEPOINT s');
      if (revokeFrom !== null) await client.query(`REVOKE SELECT ON field_worker_reach_checks FROM ${revokeFrom}`);
      await client.query(`SET LOCAL ROLE ${role}`);
      const out = await readMemberReachChecks(tx, input).catch((e: unknown) => sqlState(e));
      await client.query('ROLLBACK TO SAVEPOINT s');
      await client.query('RESET ROLE');
      return out;
    };
    expect(await as(`both_${id}`, null)).toEqual(EXPECTED);
    expect(await as(`both_${id}`, 'twt_service, twt_app')).toBe('42501');
    expect(await as(`both_${id}`, 'twt_app')).toEqual(EXPECTED); // 0271's twt_service GRANT is load-bearing
    expect(await as(`svc_${id}`, null)).toEqual(EXPECTED);
  });
});
