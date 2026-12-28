// The two reads behind Story 14.2's member-words framing — live-DB (Story 14.2, Task 6.2; AC4, DL1 A, G21, G22, TR10, TR11).
//
// (a) `getActiveDisasterWindow` — the REMINDER read — run AS THE PRODUCTION JOBS LOGIN'S SHAPE: a role created inside this test's
//     transaction, `NOLOGIN BYPASSRLS IN ROLE twt_service`, and `SET LOCAL ROLE` to it (the degraded-bridge AC12 pattern). ⛔ `SET
//     ROLE twt_service`: the bare group is NOBYPASSRLS and the window table is FORCE RLS with policies only `TO twt_app`, so it sees
//     ⛔ row and every "⇒ not found" leg would pass vacuously — that is the CONTROL leg here (it must see nothing).
// (b) `getCycleFreezeDisasterHold` — the CYCLE-OPEN read — as the harness's SUPERUSER: `twt_service` holds ⛔ grant on
//     `cycle_freeze_commits` (G22 — a pre-existing gap the jobs already depend on; `deferred-work.md`), so ⛔ login-shape leg for it.
//     ⚠ RESET ROLE first: under `twt_app` RLS would hide the other Pariwar's row and the cross-Pariwar leg would pass even with the
//     accessor's `pariwar_id` binding removed.
// ⛔ The jobs `resolve*` functions are called here: they open their own connection through `withPariwarScope`, whose
// BEGIN … COMMIT would COMMIT this test's transaction (TR3). They are unit-tested in `apps/jobs/tests/disaster-framing.test.ts`.
// ROLE STATE: `enterAppScope` leaves the client on `SET LOCAL ROLE twt_app`; every fixture is seeded and every commit made FIRST.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { commitCycleFreeze, getCycleFreezeDisasterHold } from '../../../src/claim/index.js';
import {
  confirmDisasterWindowEnd,
  getActiveDisasterWindow,
  proposeDisasterWindowEnd,
  readClockNow,
  withdrawDisasterWindow,
} from '../../../src/disaster-window/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { CycleFreezeCommitId, PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedContributionAmount } from '../_helpers.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';
import { ALICE, BOB, CAROL, declareWindow, proposeOnDecision } from './_fixtures.js';

const TRUSTEE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const DAY = 24 * 60 * 60 * 1000;

type Client = ReturnType<typeof getTx>['client'];

async function freshScope(client: Client): Promise<PariwarId> {
  const pid = toPariwarId(randomUUID());
  await enterAppScope(client, pid);
  return pid;
}

async function seedCommittable(client: Client, pid: PariwarId, n: number): Promise<void> {
  for (let i = 0; i < n; i++) await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
}

const commit = async (client: Client, pid: PariwarId) => {
  await seedContributionAmount(client, pid);
  return commitCycleFreeze(client, {
    pariwarId: pid,
    commitId: randomUUID() as unknown as CycleFreezeCommitId,
    actorId: TRUSTEE,
    actorDisplay: 'Trustee One',
    actor: 'trustee',
  });
};

describe.skipIf(!hasDatabase)('Story 14.2 — the framing reads (live DB)', { timeout: 60000 }, () => {
  setupLiveDb();

  it('⭐ (a) the reminder read AS THE JOBS LOGIN: active ⇒ found; pending / withdrawn (⚠ NOT isolated: `activated_at IS NOT NULL` already excludes it — `14.2-D-7`) / scheduled / ended / expired / other Pariwar ⇒ ⛔; the bare twt_service group sees ⛔ row (the CONTROL)', async () => {
    const { client, tx } = getTx();

    // ── Seed every world FIRST (each on its own Pariwar), under twt_app — the fixtures lift to the owner for the actor rows.
    const pActive = await freshScope(client);
    const active = (await declareWindow(tx, pActive, { months: 3 })).window;

    const pPending = await freshScope(client);
    await proposeOnDecision(tx, pPending);

    const pWithdrawn = await freshScope(client);
    const w = await proposeOnDecision(tx, pWithdrawn);
    await withdrawDisasterWindow(tx, { pariwarId: pWithdrawn, windowId: w.windowId, actorId: CAROL });

    const pScheduled = await freshScope(client);
    const seedNow = await readClockNow(tx);
    await declareWindow(tx, pScheduled, { effectiveFrom: new Date(seedNow.getTime() + 10 * DAY) });

    const pEnded = await freshScope(client);
    const ended = (await declareWindow(tx, pEnded)).window;
    const proposal = await proposeDisasterWindowEnd(tx, { pariwarId: pEnded, windowId: ended.windowId, actorId: ALICE, actorDisplay: 'Alice', reason: 'The flood relief is over now.' });
    await confirmDisasterWindowEnd(tx, { pariwarId: pEnded, proposalId: proposal.proposalId, actorId: BOB, actorDisplay: 'Bob' });

    const pOther = toPariwarId(randomUUID()); // ⛔ window of its own; the active one is at pActive

    await client.query('RESET ROLE');
    const at = await readClockNow(tx);
    const login = `twt_service_login_spec_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_service`);
    await client.query('SAVEPOINT svc');
    await client.query(`SET LOCAL ROLE ${login}`);
    expect((await client.query<{ r: string }>('SELECT current_user AS r')).rows[0]!.r).toBe(login);

    expect((await getActiveDisasterWindow(tx, pActive, at))?.windowId).toBe(active.windowId);
    expect(await getActiveDisasterWindow(tx, pPending, at)).toBeNull();
    expect(await getActiveDisasterWindow(tx, pWithdrawn, at)).toBeNull();
    expect(await getActiveDisasterWindow(tx, pScheduled, at)).toBeNull();
    expect(await getActiveDisasterWindow(tx, pEnded, at)).toBeNull();
    expect(await getActiveDisasterWindow(tx, pOther, at)).toBeNull();
    // "Expired" = `at ≥ expires_at` (⛔ clock travel): the last instant before it is still active, the bound itself is not.
    expect((await getActiveDisasterWindow(tx, pActive, new Date(active.expiresAt.getTime() - 1)))?.windowId).toBe(active.windowId);
    expect(await getActiveDisasterWindow(tx, pActive, active.expiresAt)).toBeNull();
    await client.query('ROLLBACK TO SAVEPOINT svc');

    // CONTROL — the NOLOGIN NOBYPASSRLS group alone: FORCE RLS (⛔ policy for it) hides even the ACTIVE window.
    await client.query('SET LOCAL ROLE twt_service');
    expect(await getActiveDisasterWindow(tx, pActive, at)).toBeNull();
    await client.query('ROLLBACK TO SAVEPOINT svc');
  });

  it('⭐ (b) the cycle-open read of the commit row: a throttled commit that HELD a claim; one that held none; a no-window commit; a missing id; another Pariwar\'s commit', async () => {
    const { client, tx } = getTx();

    // Held: cap 2 with 3 committable ⇒ 2 committed, 1 held.
    const pHeld = await freshScope(client);
    await seedCommittable(client, pHeld, 3);
    const wHeld = (await declareWindow(tx, pHeld, { cap: 2, months: 6 })).window;
    const held = await commit(client, pHeld);
    expect(held.commit.heldClaimIds).toHaveLength(1);

    // A window applied but held nobody: cap 5 with 1 committable.
    const pNone = await freshScope(client);
    await seedCommittable(client, pNone, 1);
    const wNone = (await declareWindow(tx, pNone, { cap: 5, months: 6 })).window;
    const none = await commit(client, pNone);
    expect(none.commit.heldClaimIds).toEqual([]);

    // No window at all.
    const pPlain = await freshScope(client);
    await seedCommittable(client, pPlain, 1);
    const plain = await commit(client, pPlain);
    expect(plain.commit.disasterWindowId).toBeNull();

    await client.query('RESET ROLE');
    expect((await client.query<{ r: string }>('SELECT current_user AS r')).rows[0]!.r).not.toBe('twt_app');

    expect(await getCycleFreezeDisasterHold(tx, pHeld, held.commit.commitId)).toEqual({ kind: 'window', windowId: wHeld.windowId, heldCount: 1 });
    expect(await getCycleFreezeDisasterHold(tx, pNone, none.commit.commitId)).toEqual({ kind: 'window', windowId: wNone.windowId, heldCount: 0 });
    expect(await getCycleFreezeDisasterHold(tx, pPlain, plain.commit.commitId)).toEqual({ kind: 'no_window' });
    expect(await getCycleFreezeDisasterHold(tx, pPlain, randomUUID() as unknown as CycleFreezeCommitId)).toEqual({ kind: 'missing' });
    // The Pariwar is bound EXPLICITLY: the held commit read under ANOTHER Pariwar's id is `missing` (as the superuser — ⛔ RLS help).
    expect(await getCycleFreezeDisasterHold(tx, pPlain, held.commit.commitId)).toEqual({ kind: 'missing' });
  });
});
