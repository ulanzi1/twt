// Story 13.6a (Tasks 2, 6, 7.1–7.2; AC1–AC4, AC6–AC9 (a), AC11; I1, I3, I4, I6) — "Cannot reach this person", live. Per-test ROLLBACK; rows are seeded
// as the owner, then everything runs as `twt_app` under the Pariwar's scope (RLS on — as the owner RLS proves nothing). The API legs (audit lines,
// permissions, the two answers on the wire) are `apps/api/tests/integration/field-worker/reach-checks.spec.ts`; the races are `reach-check-concurrency`.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import {
  FieldWorkerAuthorizationStaleError,
  FieldWorkerCursorInvalidError,
  FieldWorkerReachCheckAlreadyClosedError,
  FieldWorkerReachCheckAlreadyOpenError,
  FieldWorkerReachCheckLimitError,
  FieldWorkerReachCheckNotAllowedError,
  FieldWorkerReachCheckNotFoundError,
  FieldWorkerReachPersonNotFoundError,
  FieldWorkerReachWorkerNotActiveError,
} from '../../../src/field-worker/errors.js';
import {
  askReachCheck,
  checkReachAsk,
  checkReachWithdraw,
  closeReachCheck,
  countOpenReachChecks,
  FIELD_WORKER_REACH_CHECK_OPEN_CAP,
  FieldWorkerReachScopeMismatchError,
  FieldWorkerReachTokenInvalidError,
  getReachCheckStatus,
  listReachChecks,
  lockOpenReachCheck,
  withdrawReachCheck,
  type ReachActScope,
} from '../../../src/field-worker/reach-check.js';
import type { FieldWorkerId, MemberAttributionId } from '../../../src/ids/index.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { pageAttributedForCode } from '../../../src/member-attribution/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { moveWorkerTo, workerWithCode } from '../attribution-code/_signal-fixtures.js';
import { enterAppScope } from '../_helpers.js';
import { digestOf, erasePerson, openCheck, reachPerson, removeByTrust, reportDeath, type ReachPerson, withdrawPerson } from './_reach-fixtures.js';

const CODE = '710001';
const OTHER_CODE = '710002';
const attr = (x: ReachPerson | string): MemberAttributionId => (typeof x === 'string' ? x : x.attributionId) as MemberAttributionId;

interface World {
  readonly client: pg.PoolClient;
  readonly p: string;
  readonly P: ReturnType<typeof toPariwarId>;
  readonly worker: FieldWorkerId;
  readonly scope: ReachActScope;
  /** Run as the owner (seed), then back to `twt_app`. */
  asOwner<T>(fn: () => Promise<T>): Promise<T>;
}

async function world(district = 'Patna'): Promise<World> {
  const { client } = getTx();
  const p = randomUUID();
  const P = toPariwarId(p);
  const worker = await workerWithCode(client, p, CODE, { district });
  await enterAppScope(client, p);
  return {
    client,
    p,
    P,
    worker,
    scope: { pariwarId: P, fieldWorkerId: worker, code: CODE },
    asOwner: async (fn) => {
      await client.query('RESET ROLE');
      const v = await fn();
      await enterAppScope(client, p);
      return v;
    },
  };
}

const ask = async (w: World, who: ReachPerson, scope = w.scope) => {
  const checkId = randomUUID();
  const reach = await askReachCheck(w.client, await checkReachAsk(w.client, scope, attr(who)), { checkId });
  return { checkId, reach };
};
const takeBack = async (w: World, who: ReachPerson) => withdrawReachCheck(w.client, (await checkReachWithdraw(w.client, w.scope, attr(who))).token);
const close = (w: World, checkId: string, outcome: 'reached' | 'not_reached' | 'closed_other' = 'reached') =>
  closeReachCheck(w.client, { pariwarId: w.P, fieldWorkerId: w.worker, checkId, outcome, checkedBy: randomUUID(), checkedByDisplay: 'Meera' });
const rows = async (w: World) => (await w.client.query<{ status: string }>('SELECT status FROM field_worker_reach_checks WHERE pariwar_id = $1 ORDER BY asked_at', [w.p])).rows.map((r) => r.status);
const lineOf = async (w: World, who: ReachPerson) => (await pageAttributedForCode(w.client, { pariwarId: w.P, code: CODE })).lines.find((l) => l.attributionId === who.attributionId);

/** Refused, and nothing written. */
async function refused(w: World, act: () => Promise<unknown>, error: new (...a: never[]) => Error): Promise<void> {
  const before = await rows(w);
  await expect(act()).rejects.toBeInstanceOf(error);
  expect(await rows(w)).toEqual(before);
}

describe.skipIf(!hasDatabase)('Story 13.6a — the worker asks and takes it back (live)', () => {
  setupLiveDb();

  it('AC1, AC3, AC4 — ask, take back, ask again, an officer answers, ask once more: the line says asked / none / asked / looked into, on the DB’s IST day', async () => {
    const w = await world();
    const who = await w.asOwner(() => reachPerson(w.client, w.p, CODE));
    const today = (await w.client.query<{ d: string }>(`SELECT (clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date::text AS d`)).rows[0]!.d;
    expect((await lineOf(w, who))!.reach).toEqual({ state: 'none', askedOn: null, mayAsk: true });
    const first = await ask(w, who);
    expect(first.reach).toEqual({ state: 'asked', askedOn: today, mayAsk: false });
    expect((await lineOf(w, who))!.reach).toEqual(first.reach); // the answer IS what the next read says
    expect(await takeBack(w, who)).toEqual({ state: 'none', askedOn: null, mayAsk: true });
    expect((await lineOf(w, who))!.reach).toEqual({ state: 'none', askedOn: null, mayAsk: true });
    const second = await ask(w, who);
    await close(w, second.checkId, 'not_reached');
    // `-722` Q3 A — "looked into", ⛔ what was found.
    expect((await lineOf(w, who))!.reach).toEqual({ state: 'looked_into', askedOn: today, mayAsk: true });
    expect((await ask(w, who)).reach.state).toBe('asked');
    expect(await rows(w)).toEqual(['withdrawn', 'checked', 'open']);
  });

  it('AC2 — 404 for every way a person is not theirs, one error; the control beside them is accepted', async () => {
    const w = await world();
    const other = randomUUID();
    const seeded = await w.asOwner(async () => {
      const otherWorker = await workerWithCode(w.client, w.p, OTHER_CODE);
      const foreign = await reachPerson(w.client, other, CODE); // the SAME code text in another Pariwar
      const theirs = await reachPerson(w.client, w.p, OTHER_CODE);
      const erasedBefore = await reachPerson(w.client, w.p, CODE, { joinedAgo: null });
      await erasePerson(w.client, erasedBefore.memberId);
      // F13 — disowned the worker, then joined alone later; the control did not disown.
      const disowned = await reachPerson(w.client, w.p, CODE);
      await w.client.query('INSERT INTO member_attribution_disowned (attribution_id, pariwar_id) VALUES ($1, $2)', [disowned.attributionId, w.p]);
      const control = await reachPerson(w.client, w.p, CODE);
      return { otherWorker, foreign, theirs, erasedBefore, disowned, control };
    });
    for (const who of [randomUUID(), seeded.foreign, seeded.theirs, seeded.erasedBefore, seeded.disowned]) {
      await refused(w, () => checkReachAsk(w.client, w.scope, attr(who)), FieldWorkerReachPersonNotFoundError);
      await refused(w, () => checkReachWithdraw(w.client, w.scope, attr(who)), FieldWorkerReachPersonNotFoundError);
    }
    await refused(w, () => checkReachAsk(w.client, { ...w.scope, code: null }, attr(seeded.control)), FieldWorkerReachPersonNotFoundError);
    expect((await ask(w, seeded.control)).reach.state).toBe('asked');
  });

  it('AC2 — 409 not allowed: not joined, no name, erased after joining, removed by the Trust; 409 already open; ⛔ a row for any of them', async () => {
    const w = await world();
    const s = await w.asOwner(async () => {
      const notJoined = await reachPerson(w.client, w.p, CODE, { joinedAgo: null });
      const noName = await reachPerson(w.client, w.p, CODE, { noName: true });
      const erased = await reachPerson(w.client, w.p, CODE);
      await erasePerson(w.client, erased.memberId);
      const removed = await reachPerson(w.client, w.p, CODE);
      await removeByTrust(w.client, w.p, removed.memberId);
      const ok = await reachPerson(w.client, w.p, CODE);
      return { notJoined, noName, erased, removed, ok };
    });
    for (const who of [s.notJoined, s.noName, s.erased, s.removed]) {
      expect((await lineOf(w, who))!.reach).toEqual({ state: 'none', askedOn: null, mayAsk: false }); // the button is not offered either
      await refused(w, () => checkReachAsk(w.client, w.scope, attr(who)), FieldWorkerReachCheckNotAllowedError);
    }
    await ask(w, s.ok);
    await refused(w, () => checkReachAsk(w.client, w.scope, attr(s.ok)), FieldWorkerReachCheckAlreadyOpenError);
  });

  it('AC2 — a worker who is not active NOW is refused first, for the ask and the take-back', async () => {
    for (const state of ['pending_kyc', 'suspended_under_review', 'terminated'] as const) {
      const { client } = getTx();
      await client.query('RESET ROLE');
      const p = randomUUID();
      const worker = await workerWithCode(client, p, CODE, { state });
      const who = await reachPerson(client, p, CODE);
      await openCheck(client, p, worker, who.attributionId);
      await enterAppScope(client, p);
      const scope = { pariwarId: toPariwarId(p), fieldWorkerId: worker, code: CODE };
      await expect(checkReachAsk(client, scope, attr(who)), state).rejects.toBeInstanceOf(FieldWorkerReachWorkerNotActiveError);
      await expect(checkReachWithdraw(client, scope, attr(who)), state).rejects.toBeInstanceOf(FieldWorkerReachWorkerNotActiveError);
    }
  });

  it('AC2 — the limit: 25 open with every name showing ⇒ refused; with one of the 25 on an erased person ⇒ the next ask is accepted', async () => {
    const w = await world();
    const { people, next } = await w.asOwner(async () => {
      const list: ReachPerson[] = [];
      for (let i = 0; i < FIELD_WORKER_REACH_CHECK_OPEN_CAP; i++) {
        const x = await reachPerson(w.client, w.p, CODE);
        await openCheck(w.client, w.p, w.worker, x.attributionId);
        list.push(x);
      }
      return { people: list, next: await reachPerson(w.client, w.p, CODE) };
    });
    expect(FIELD_WORKER_REACH_CHECK_OPEN_CAP).toBe(25);
    await refused(w, () => checkReachAsk(w.client, w.scope, attr(next)), FieldWorkerReachCheckLimitError);
    await w.asOwner(() => erasePerson(w.client, people[0]!.memberId));
    expect((await ask(w, next)).reach.state).toBe('asked');
    // …and the limit bites again at 25 visible ones.
    const another = await w.asOwner(() => reachPerson(w.client, w.p, CODE));
    await refused(w, () => checkReachAsk(w.client, w.scope, attr(another)), FieldWorkerReachCheckLimitError);
  });

  it('AC3 — none open ⇒ already closed (never asked; taken back; answered); a removed person whose name still shows CAN be taken back', async () => {
    const w = await world();
    const [never, twice, answered, removed] = await w.asOwner(async () => [
      await reachPerson(w.client, w.p, CODE),
      await reachPerson(w.client, w.p, CODE),
      await reachPerson(w.client, w.p, CODE),
      await reachPerson(w.client, w.p, CODE),
    ]);
    await refused(w, () => checkReachWithdraw(w.client, w.scope, attr(never!)), FieldWorkerReachCheckAlreadyClosedError);
    await ask(w, twice!);
    await takeBack(w, twice!);
    await refused(w, () => checkReachWithdraw(w.client, w.scope, attr(twice!)), FieldWorkerReachCheckAlreadyClosedError);
    const a = await ask(w, answered!);
    await close(w, a.checkId);
    await refused(w, () => checkReachWithdraw(w.client, w.scope, attr(answered!)), FieldWorkerReachCheckAlreadyClosedError);
    await ask(w, removed!);
    await w.asOwner(() => removeByTrust(w.client, w.p, removed!.memberId));
    expect(await takeBack(w, removed!)).toEqual({ state: 'none', askedOn: null, mayAsk: false }); // and may not be asked about again
  });

  it('I3 / QB4 — the name window at four months ± 1 day: the last day shows the ask; the day after, the line carries NO trace, and can be neither asked nor taken back', async () => {
    const w = await world();
    const edges = await w.client.query<{ shown: string; gone: string }>(
      `WITH t AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today), c AS (SELECT d::date AS d FROM t, generate_series(t.today - 200, t.today, interval '1 day') d)
       SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date - (SELECT min(d) FROM c, t WHERE t.today < c.d + make_interval(months => 4)))::text || ' days' AS shown,
              ((now() AT TIME ZONE 'Asia/Kolkata')::date - (SELECT max(d) FROM c, t WHERE t.today >= c.d + make_interval(months => 4)))::text || ' days' AS gone`,
    );
    const { shown, gone } = edges.rows[0]!;
    const s = await w.asOwner(async () => {
      const last = await reachPerson(w.client, w.p, CODE, { joinedAgo: shown });
      const out = await reachPerson(w.client, w.p, CODE, { joinedAgo: gone });
      const outAnswered = await reachPerson(w.client, w.p, CODE, { joinedAgo: gone });
      for (const x of [last, out, outAnswered]) await openCheck(w.client, w.p, w.worker, x.attributionId, '10 days');
      return { last, out, outAnswered };
    });
    await w.client.query(`UPDATE field_worker_reach_checks SET status = 'checked', checked_at = clock_timestamp(), checked_by = gen_random_uuid(), checked_by_display = 'M', outcome = 'reached' WHERE attribution_id = $1`, [s.outAnswered.attributionId]);
    const last = (await lineOf(w, s.last))!;
    expect(last.nameCiphertext).not.toBeNull();
    expect(last.reach).toMatchObject({ state: 'asked', mayAsk: false });
    for (const who of [s.out, s.outAnswered]) {
      const line = (await lineOf(w, who))!;
      expect(line.nameCiphertext).toBeNull();
      expect(line.reach).toEqual({ state: 'none', askedOn: null, mayAsk: false });
      await refused(w, () => checkReachAsk(w.client, w.scope, attr(who)), FieldWorkerReachCheckNotAllowedError);
      // The same answer whether or not one is open: it must not say.
      await refused(w, () => checkReachWithdraw(w.client, w.scope, attr(who)), FieldWorkerReachCheckNotAllowedError);
    }
    expect(await takeBack(w, s.last)).toMatchObject({ state: 'none' });
  });

  it('I3 — an erased person with an open check: no trace on the line, and it does not come back', async () => {
    const w = await world();
    const who = await w.asOwner(() => reachPerson(w.client, w.p, CODE));
    await ask(w, who);
    expect((await lineOf(w, who))!.reach.state).toBe('asked'); // CONTROL
    await w.asOwner(() => erasePerson(w.client, who.memberId));
    const line = (await lineOf(w, who))!;
    expect(line.nameCiphertext).toBeNull();
    expect(line.reach).toEqual({ state: 'none', askedOn: null, mayAsk: false });
  });

  it('`-580` T3 — a reported death changes NOTHING on the worker’s line (it must not reveal one), and the worker may still ask and take back', async () => {
    const w = await world();
    const [a, b] = await w.asOwner(async () => [await reachPerson(w.client, w.p, CODE), await reachPerson(w.client, w.p, CODE)]);
    await ask(w, a!);
    const before = [await lineOf(w, a!), await lineOf(w, b!)];
    await w.asOwner(async () => {
      await reportDeath(w.client, w.p, a!.memberId);
      await reportDeath(w.client, w.p, b!.memberId);
    });
    expect([await lineOf(w, a!), await lineOf(w, b!)]).toEqual(before);
    expect((await ask(w, b!)).reach.state).toBe('asked');
    expect((await takeBack(w, a!)).state).toBe('none');
  });

  it('the token is used once, for its own act, on its own client; another Pariwar’s scope is refused', async () => {
    const w = await world();
    const who = await w.asOwner(() => reachPerson(w.client, w.p, CODE));
    const token = await checkReachAsk(w.client, w.scope, attr(who));
    await expect(withdrawReachCheck(w.client, token as never)).rejects.toBeInstanceOf(FieldWorkerReachTokenInvalidError);
    await expect(askReachCheck({ query: () => undefined } as never, token, { checkId: randomUUID() })).rejects.toBeInstanceOf(FieldWorkerReachTokenInvalidError);
    await askReachCheck(w.client, token, { checkId: randomUUID() });
    await expect(askReachCheck(w.client, token, { checkId: randomUUID() })).rejects.toBeInstanceOf(FieldWorkerReachTokenInvalidError);
    await expect(askReachCheck(w.client, {} as never, { checkId: randomUUID() })).rejects.toBeInstanceOf(FieldWorkerReachTokenInvalidError);
    await expect(checkReachAsk(w.client, { ...w.scope, pariwarId: toPariwarId(randomUUID()) }, attr(who))).rejects.toBeInstanceOf(FieldWorkerReachScopeMismatchError);
  });
});

describe.skipIf(!hasDatabase)('Story 13.6a — the officers’ list, answer and number (live)', () => {
  setupLiveDb();

  it('AC6 — newest first, by the worker’s CURRENT district, open or answered, the walk meets each once; ⛔ withdrawn; a worker who moves takes their lines', async () => {
    const w = await world('Patna');
    const s = await w.asOwner(async () => {
      const gaya = await workerWithCode(w.client, w.p, OTHER_CODE, { district: 'Gaya' });
      const people: ReachPerson[] = [];
      const checks: string[] = [];
      for (let i = 0; i < 5; i++) {
        const x = await reachPerson(w.client, w.p, CODE, i === 0 ? { district: 'Nalanda', joinedAgo: '40 days' } : {});
        people.push(x);
        checks.push(await openCheck(w.client, w.p, w.worker, x.attributionId, `${String(i + 1)} hours`));
      }
      const g = await reachPerson(w.client, w.p, OTHER_CODE);
      const gCheck = await openCheck(w.client, w.p, gaya, g.attributionId, '30 minutes');
      const joinedDay = (await w.client.query<{ d: string }>(`SELECT ((now() - interval '40 days') AT TIME ZONE 'Asia/Kolkata')::date::text AS d`)).rows[0]!.d;
      return { gaya, people, checks, gCheck, joinedDay };
    });
    const ids = async (o: { status?: 'open' | 'checked'; district?: string; limit?: number } = {}) => {
      const out: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await listReachChecks(w.client, { pariwarId: w.P, status: o.status ?? 'open', ...(o.district ? { district: o.district } : {}), ...(cursor ? { cursor } : {}), limit: o.limit ?? 25 });
        out.push(...page.items.map((i) => i.checkId));
        cursor = page.nextCursor ?? undefined;
      } while (cursor !== undefined);
      return out;
    };
    expect(await ids()).toEqual([s.gCheck, ...s.checks]);
    expect(await ids({ limit: 2 })).toEqual([s.gCheck, ...s.checks]);
    expect(await ids({ district: 'Patna', limit: 2 })).toEqual(s.checks);
    expect(await ids({ district: 'Gaya' })).toEqual([s.gCheck]);
    expect(await ids({ district: 'patna' })).toEqual([]); // byte-equal
    expect(await ids({ district: `Patna${String.fromCharCode(0)}` })).toEqual([]);
    const first = (await listReachChecks(w.client, { pariwarId: w.P, status: 'open', district: 'Patna' })).items[0]!;
    expect(first).toEqual({
      checkId: s.checks[0], fieldWorkerId: w.worker, workerNameCiphertext: 'enc:v1:seed-name', workerState: 'active', personNameCiphertext: `enc:v1:name-${s.people[0]!.memberId}`,
      personDistrict: 'Nalanda', joinedOn: s.joinedDay, askedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), status: 'open', answer: null,
    });
    // A take-back leaves both views; an answer moves the line to the other.
    await takeBack(w, s.people[1]!);
    await close(w, s.checks[2]!, 'closed_other');
    expect(await ids({ district: 'Patna' })).toEqual([s.checks[0], s.checks[3], s.checks[4]]);
    expect(await countOpenReachChecks(w.client, { pariwarId: w.P, district: 'Patna' })).toBe(3);
    const answered = await listReachChecks(w.client, { pariwarId: w.P, status: 'checked' });
    expect(answered.items.map((i) => [i.checkId, i.answer?.outcome, i.answer?.checkedByDisplay])).toEqual([[s.checks[2], 'closed_other', 'Meera']]);
    // The worker moves: their lines are the new district's officers' now.
    await w.asOwner(async () => {
      await w.client.query("SET LOCAL app.field_worker_state_writer = 'on'");
      await w.client.query(`UPDATE field_workers SET district = 'Gaya', state_event_version = state_event_version + 1 WHERE field_worker_id = $1`, [w.worker]);
      await w.client.query("SET LOCAL app.field_worker_state_writer = 'off'");
    });
    expect(await ids({ district: 'Patna' })).toEqual([]);
    expect(await countOpenReachChecks(w.client, { pariwarId: w.P, district: 'Gaya' })).toBe(4);
    await expect(listReachChecks(w.client, { pariwarId: w.P, status: 'open', cursor: 'not-a-cursor' })).rejects.toBeInstanceOf(FieldWorkerCursorInvalidError);
    await expect(listReachChecks(w.client, { pariwarId: w.P, status: 'open', limit: 1.5 })).rejects.toBeInstanceOf(RangeError);
  });

  it('AC7 — erased, removed, withdrawn (`-725`), a death reported: each is off the list, out of the count, ⛔ answerable (as if unknown) and ⛔ callable, beside a control in the same Pariwar', async () => {
    for (const [name, hide] of [
      ['erased', (w: World, x: ReachPerson) => erasePerson(w.client, x.memberId)],
      ['removed', (w: World, x: ReachPerson) => removeByTrust(w.client, w.p, x.memberId)],
      ['withdrawn', (w: World, x: ReachPerson) => withdrawPerson(w.client, x.memberId)],
      ['death reported', (w: World, x: ReachPerson) => reportDeath(w.client, w.p, x.memberId)],
    ] as const) {
      const { client } = getTx();
      await client.query('RESET ROLE');
      const w = await world();
      const [hidden, control] = await w.asOwner(async () => [await reachPerson(w.client, w.p, CODE), await reachPerson(w.client, w.p, CODE)]);
      const h = await ask(w, hidden!);
      const c = await ask(w, control!);
      const key = (checkId: string) => ({ pariwarId: w.P, fieldWorkerId: w.worker, checkId });
      const listed = async () => (await listReachChecks(w.client, { pariwarId: w.P, status: 'open' })).items.map((i) => i.checkId).sort();
      expect(await listed(), name).toEqual([h.checkId, c.checkId].sort()); // CONTROL — before the fact, both
      expect(await lockOpenReachCheck(w.client, { ...key(h.checkId), district: 'Patna' }), name).toBe(hidden!.memberId);
      await w.asOwner(() => hide(w, hidden!) as Promise<unknown>);
      expect(await listed(), name).toEqual([c.checkId]);
      expect(await countOpenReachChecks(w.client, { pariwarId: w.P }), name).toBe(1);
      expect(await getReachCheckStatus(w.client, key(h.checkId)), name).toBeNull();
      await expect(lockOpenReachCheck(w.client, { ...key(h.checkId), district: 'Patna' }), name).rejects.toBeInstanceOf(FieldWorkerReachCheckNotFoundError);
      expect(await getReachCheckStatus(w.client, key(c.checkId)), name).toBe('open');
      expect(await lockOpenReachCheck(w.client, { ...key(c.checkId), district: 'Patna' }), name).toBe(control!.memberId);
    }
  });

  it('AC8 — answered once; a second answer and one after the take-back are "already closed"; unknown or another worker’s is "not found"', async () => {
    const w = await world();
    const [a, b] = await w.asOwner(async () => [await reachPerson(w.client, w.p, CODE), await reachPerson(w.client, w.p, CODE)]);
    const other = await w.asOwner(() => workerWithCode(w.client, w.p, OTHER_CODE));
    const first = await ask(w, a!);
    const second = await ask(w, b!);
    expect((await close(w, first.checkId, 'not_reached')).checkedAt).toBeInstanceOf(Date);
    const kept = await w.client.query('SELECT outcome, checked_by_display FROM field_worker_reach_checks WHERE check_id = $1', [first.checkId]);
    expect(kept.rows).toEqual([{ outcome: 'not_reached', checked_by_display: 'Meera' }]);
    await expect(close(w, first.checkId)).rejects.toBeInstanceOf(FieldWorkerReachCheckAlreadyClosedError);
    expect(await getReachCheckStatus(w.client, { pariwarId: w.P, fieldWorkerId: w.worker, checkId: first.checkId })).toBe('checked');
    await takeBack(w, b!);
    await expect(close(w, second.checkId)).rejects.toBeInstanceOf(FieldWorkerReachCheckAlreadyClosedError);
    expect(await getReachCheckStatus(w.client, { pariwarId: w.P, fieldWorkerId: w.worker, checkId: second.checkId })).toBe('withdrawn');
    await expect(close(w, randomUUID())).rejects.toBeInstanceOf(FieldWorkerReachCheckNotFoundError);
    await expect(close({ ...w, worker: other }, first.checkId)).rejects.toBeInstanceOf(FieldWorkerReachCheckNotFoundError);
  });

  it('AC11 — the number: only while open, only from the worker’s current district, only this worker’s check', async () => {
    const w = await world();
    const who = await w.asOwner(() => reachPerson(w.client, w.p, CODE));
    const other = await w.asOwner(() => workerWithCode(w.client, w.p, OTHER_CODE));
    const { checkId } = await ask(w, who);
    const key = { pariwarId: w.P, fieldWorkerId: w.worker, checkId };
    expect(await lockOpenReachCheck(w.client, { ...key, district: 'Patna' })).toBe(who.memberId);
    await expect(lockOpenReachCheck(w.client, { ...key, district: 'Gaya' })).rejects.toBeInstanceOf(FieldWorkerAuthorizationStaleError);
    await expect(lockOpenReachCheck(w.client, { ...key, fieldWorkerId: other, district: 'Patna' })).rejects.toBeInstanceOf(FieldWorkerReachCheckNotFoundError);
    await expect(lockOpenReachCheck(w.client, { ...key, checkId: randomUUID(), district: 'Patna' })).rejects.toBeInstanceOf(FieldWorkerReachCheckNotFoundError);
    await close(w, checkId);
    await expect(lockOpenReachCheck(w.client, { ...key, district: 'Patna' })).rejects.toBeInstanceOf(FieldWorkerReachCheckAlreadyClosedError);
  });

  it('AC9 (a), I1 — ask, take-back and each of the three answers change nothing else: people, workers, codes and every event are byte-identical', async () => {
    const w = await world();
    const people = await w.asOwner(async () => [await reachPerson(w.client, w.p, CODE), await reachPerson(w.client, w.p, CODE), await reachPerson(w.client, w.p, CODE)]);
    const before = await digestOf(w.client, w.p);
    expect(before['members']).toMatch(/^3:/); // non-vacuity: the digest sees the rows
    expect(before['events_log']).toMatch(/^3:/);
    await ask(w, people[0]!);
    expect(await digestOf(w.client, w.p)).toEqual(before);
    await takeBack(w, people[0]!);
    expect(await digestOf(w.client, w.p)).toEqual(before);
    for (const [i, outcome] of (['reached', 'not_reached', 'closed_other'] as const).entries()) {
      const { checkId } = await ask(w, people[i]!);
      await close(w, checkId, outcome);
      expect(await digestOf(w.client, w.p), outcome).toEqual(before);
    }
    // teeth: the digest does move when one of them is touched
    await w.asOwner(() => moveWorkerTo(w.client, w.worker, 'pending_kyc').then(() => removeByTrust(w.client, w.p, people[0]!.memberId)));
    expect(await digestOf(w.client, w.p)).not.toEqual(before);
  });
});
