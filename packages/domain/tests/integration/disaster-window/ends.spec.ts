// The two-account END — live-DB (Story 14.1a; AC1 (e)–(f), AC4, AC11; N4, DL4 A, DL7 A, DL11 A).
//
// "Ending also takes two" (PQ4 B, Decision `-595` item 5; `-597` Q1 A — two Pariwar Admin accounts, no Panel decision). One carrier
// PROPOSES with a reason, a DIFFERENT carrier CONFIRMS; until then the window KEEPS pacing. DOMAIN legs assert the error class; DB
// legs are raw SQL as the role each trigger binds, every SQLSTATE asserted before the savepoint rollback, with a control.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { commitCycleFreeze } from '../../../src/claim/index.js';
import type { Db } from '../../../src/db.js';
import {
  DisasterWindowEndPendingExistsError,
  DisasterWindowEndProposalNotFoundError,
  DisasterWindowEndProposalNotOpenError,
  DisasterWindowEndProposalStaleError,
  DisasterWindowEndSameSignerError,
  DisasterWindowSignerDisplayMissingError,
  DisasterWindowSignerNotPariwarAdminError,
  assertEndConfirmable,
  assertEndProposable,
  assertEndWithdrawable,
  confirmDisasterWindowEnd,
  getDisasterWindow,
  proposeDisasterWindowEnd,
  readClockNow,
  withdrawDisasterWindowEnd,
} from '../../../src/disaster-window/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { CycleFreezeCommitId, PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope, seedContributionAmount } from '../_helpers.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';
import { ALICE, BOB, CAROL, TRUSTEE_3, declareWindow, displayOf, seedGrant } from './_fixtures.js';

const SUPER = '0e000000-0000-4000-8000-0000000000e1';
const TRUSTEE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const REASON = 'The flood waters have gone down.';

async function tryInSavepoint(client: pg.PoolClient, sqlText: string, params: unknown[] = []): Promise<{ code?: string; constraint?: string; message: string } | null> {
  await client.query('SAVEPOINT leg');
  try {
    await client.query(sqlText, params);
    await client.query('ROLLBACK TO SAVEPOINT leg');
    return null;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT leg');
    const e = err as { code?: string; constraint?: string; message: string };
    return { code: e.code, constraint: e.constraint, message: e.message };
  }
}

const proposeEnd = (tx: Db, pariwarId: PariwarId, windowId: string, actor = ALICE, reason = REASON) =>
  proposeDisasterWindowEnd(tx, { pariwarId, windowId, actorId: actor, actorDisplay: displayOf(actor), reason });
const confirmEnd = (tx: Db, pariwarId: PariwarId, proposalId: string, actor = BOB) =>
  confirmDisasterWindowEnd(tx, { pariwarId, proposalId, actorId: actor, actorDisplay: displayOf(actor) });
const withdrawEnd = (tx: Db, pariwarId: PariwarId, proposalId: string, actor = CAROL) =>
  withdrawDisasterWindowEnd(tx, { pariwarId, proposalId, actorId: actor, actorDisplay: displayOf(actor) });

describe.skipIf(!hasDatabase)('the two-account end — the domain (live DB)', () => {
  setupLiveDb();

  it('N4 — one carrier proposes, a DIFFERENT one confirms ⇒ ended_early; ended_by = the confirmer, end_note = the reason; both named on the proposal and the event', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    expect((await getDisasterWindow(tx, PARIWAR_A, w.windowId))?.window.endedAt).toBeNull(); // still pacing
    await expect(confirmEnd(tx, PARIWAR_A, p.proposalId, ALICE)).rejects.toBeInstanceOf(DisasterWindowEndSameSignerError);
    const { window: ended, proposal } = await confirmEnd(tx, PARIWAR_A, p.proposalId);
    expect(ended).toMatchObject({ endReason: 'ended_early', endedByActorId: BOB, endNote: REASON });
    expect(proposal).toMatchObject({ proposedByActorId: ALICE, proposedByDisplay: 'Alice Admin', confirmedByActorId: BOB, confirmedByDisplay: 'Bob Admin' });
    const read = await getDisasterWindow(tx, PARIWAR_A, w.windowId);
    expect(read?.endProposal?.proposalId).toBe(p.proposalId);
    const { rows } = await client.query(`SELECT payload FROM events_log WHERE stream_id = $1 AND event_type = 'disaster.ended'`, [w.windowId]);
    expect(rows.map((r) => r.payload)).toEqual([expect.objectContaining({ end_reason: 'ended_early', ended_by: BOB, end_proposed_by: ALICE })]);
  });

  it('DL4 A — the same two accounts that declared may end it (any two distinct carriers)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A); // ALICE proposed, BOB confirmed
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId, BOB);
    await expect(confirmEnd(tx, PARIWAR_A, p.proposalId, ALICE)).resolves.toBeDefined();
  });

  it('⭐ a commit while the end is only PROPOSED is still throttled (ending is slower — the Panel\'s accepted cost)', async () => {
    const { tx, client } = getTx();
    const pid = toPariwarId(randomUUID());
    await enterAppScope(client, pid);
    for (let i = 0; i < 3; i++) await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
    const { window: w } = await declareWindow(tx, pid, { cap: 1 });
    await proposeEnd(tx, pid, w.windowId);
    await seedContributionAmount(client, pid);
    const out = await commitCycleFreeze(client, {
      pariwarId: pid,
      commitId: randomUUID() as unknown as CycleFreezeCommitId,
      actorId: TRUSTEE,
      actorDisplay: 'Trustee One',
      actor: 'trustee',
    });
    expect(out.committedClaimIds).toHaveLength(1);
    expect(out.commit.disasterWindowId).toBe(w.windowId);
    expect(out.commit.heldClaimIds).toHaveLength(2);
  });

  it('one OPEN proposal per window — a second propose is refused; withdrawn (by the proposer or another carrier) it can be proposed again and cannot be confirmed', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p1 = await proposeEnd(tx, PARIWAR_A, w.windowId);
    await expect(proposeEnd(tx, PARIWAR_A, w.windowId, CAROL)).rejects.toBeInstanceOf(DisasterWindowEndPendingExistsError);
    await expect(assertEndProposable(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: CAROL, actorDisplay: 'C', reason: REASON }, new Date())).rejects.toBeInstanceOf(
      DisasterWindowEndPendingExistsError,
    );
    const wd = await withdrawEnd(tx, PARIWAR_A, p1.proposalId, CAROL);
    expect(wd).toMatchObject({ withdrawReason: 'withdrawn', withdrawnByActorId: CAROL });
    await expect(confirmEnd(tx, PARIWAR_A, p1.proposalId)).rejects.toBeInstanceOf(DisasterWindowEndProposalNotOpenError);
    const p2 = await proposeEnd(tx, PARIWAR_A, w.windowId, CAROL);
    await expect(withdrawEnd(tx, PARIWAR_A, p2.proposalId, CAROL)).resolves.toBeDefined(); // the proposer withdraws their own
  });

  it('a proposal older than 7 days cannot be confirmed; the next propose closes it `proposal_stale`, naming nobody', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    await client.query('RESET ROLE');
    await client.query(`UPDATE pariwar_disaster_window_end_proposals SET proposed_at = proposed_at - interval '8 days' WHERE proposal_id = $1`, [p.proposalId]);
    await enterAppScope(client, PARIWAR_A);
    await expect(confirmEnd(tx, PARIWAR_A, p.proposalId)).rejects.toBeInstanceOf(DisasterWindowEndProposalStaleError);
    await proposeEnd(tx, PARIWAR_A, w.windowId, CAROL);
    const { rows } = await client.query('SELECT withdraw_reason, withdrawn_by_actor_id FROM pariwar_disaster_window_end_proposals WHERE proposal_id = $1', [p.proposalId]);
    expect(rows[0]).toEqual({ withdraw_reason: 'proposal_stale', withdrawn_by_actor_id: null });
  });

  it('DL11 A — a super_admin (global grant) or a trustee cannot propose, confirm or withdraw an end', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedGrant(tx, PARIWAR_A, SUPER, 'super_admin');
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    for (const actor of [SUPER, TRUSTEE_3]) {
      await expect(proposeEnd(tx, PARIWAR_A, w.windowId, actor)).rejects.toBeInstanceOf(DisasterWindowSignerNotPariwarAdminError);
    }
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    for (const actor of [SUPER, TRUSTEE_3]) {
      await expect(confirmEnd(tx, PARIWAR_A, p.proposalId, actor)).rejects.toBeInstanceOf(DisasterWindowSignerNotPariwarAdminError);
      await expect(withdrawEnd(tx, PARIWAR_A, p.proposalId, actor)).rejects.toBeInstanceOf(DisasterWindowSignerNotPariwarAdminError);
      await expect(assertEndWithdrawable(tx, { pariwarId: PARIWAR_A, proposalId: p.proposalId, actorId: actor, actorDisplay: 'X' })).rejects.toBeInstanceOf(
        DisasterWindowSignerNotPariwarAdminError,
      );
    }
  });

  it('a window superseded while an end is proposed: the confirm closes the open proposal `proposal_stale`; it can no longer be confirmed', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w1 } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w1.windowId);
    await declareWindow(tx, PARIWAR_A, { cap: 3 }); // supersedes w1
    await expect(assertEndConfirmable(tx, { pariwarId: PARIWAR_A, proposalId: p.proposalId, actorId: BOB, actorDisplay: 'B' }, new Date())).rejects.toBeInstanceOf(
      DisasterWindowEndProposalNotOpenError,
    );
    const { rows } = await client.query('SELECT withdraw_reason, withdrawn_by_actor_id FROM pariwar_disaster_window_end_proposals WHERE proposal_id = $1', [p.proposalId]);
    expect(rows[0]).toEqual({ withdraw_reason: 'proposal_stale', withdrawn_by_actor_id: null });
  });

  it('cross-Pariwar — a proposal of Pariwar A is not found from B (404 at the API)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    await enterAppScope(client, PARIWAR_B);
    await expect(confirmEnd(tx, PARIWAR_B, p.proposalId)).rejects.toBeInstanceOf(DisasterWindowEndProposalNotFoundError);
    await expect(withdrawEnd(tx, PARIWAR_B, p.proposalId)).rejects.toBeInstanceOf(DisasterWindowEndProposalNotFoundError);
  });
});

describe.skipIf(!hasDatabase)('the two-account end — the DB backstops (live DB)', () => {
  setupLiveDb();

  const INS_P = `INSERT INTO pariwar_disaster_window_end_proposals (window_id, pariwar_id, proposed_by_actor_id, proposed_by_display, reason)
                 VALUES ($1, $2, $3, $4, $5)`;

  it('every CHECK, the one-open UNIQUE and the composite FK refuse by NAME; each control passes (as the owner)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    await client.query('RESET ROLE');
    for (const [name, params, code, constraint] of [
      ['reason short', [w.windowId, PARIWAR_A, CAROL, 'Carol', 'short'], '23514', 'pariwar_disaster_window_end_proposals_reason_ck'],
      ['reason untrimmed', [w.windowId, PARIWAR_A, CAROL, 'Carol', ` ${REASON}`], '23514', 'pariwar_disaster_window_end_proposals_reason_ck'],
      ['display blank', [w.windowId, PARIWAR_A, CAROL, ' ', REASON], '23514', 'pariwar_disaster_window_end_proposals_proposed_display_ck'],
      ['a second OPEN proposal', [w.windowId, PARIWAR_A, CAROL, 'Carol', REASON], '23505', 'pariwar_disaster_window_end_proposals_one_open_uq'],
    ] as const) {
      const e = await tryInSavepoint(client, INS_P, [...params]);
      expect(e?.code, name).toBe(code);
      expect(e?.constraint, name).toBe(constraint);
    }
    const upd = (set: string) => `UPDATE pariwar_disaster_window_end_proposals SET ${set} WHERE proposal_id = $1`;
    for (const [name, constraint, bad, good] of [
      ['confirmed group', 'pariwar_disaster_window_end_proposals_confirmed_group_ck', `confirmed_at = clock_timestamp()`, `confirmed_at = clock_timestamp(), confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'Bob'`],
      ['N4 — confirmer = proposer', 'pariwar_disaster_window_end_proposals_confirmer_differs_ck', `confirmed_at = clock_timestamp(), confirmed_by_actor_id = '${ALICE}', confirmed_by_display = 'A'`, `confirmed_at = clock_timestamp(), confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'Bob'`],
      ['confirmed after proposed', 'pariwar_disaster_window_end_proposals_confirmed_after_ck', `confirmed_at = proposed_at - interval '1 second', confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'B'`, `confirmed_at = proposed_at, confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'B'`],
      ['withdraw reason', 'pariwar_disaster_window_end_proposals_withdraw_reason_ck', `withdrawn_at = clock_timestamp(), withdraw_reason = 'bogus'`, `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['withdraw pair', 'pariwar_disaster_window_end_proposals_withdraw_pair_ck', `withdrawn_at = clock_timestamp()`, `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['withdraw actor (a person)', 'pariwar_disaster_window_end_proposals_withdraw_actor_ck', `withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn'`, `withdrawn_at = clock_timestamp(), withdraw_reason = 'withdrawn', withdrawn_by_actor_id = 'x', withdrawn_by_display = 'X'`],
      ['withdraw actor (the stale close)', 'pariwar_disaster_window_end_proposals_withdraw_actor_ck', `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale', withdrawn_by_actor_id = 'x', withdrawn_by_display = 'X'`, `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
      ['confirmed or withdrawn', 'pariwar_disaster_window_end_proposals_confirmed_or_withdrawn_ck', `confirmed_at = clock_timestamp(), confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'B', withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`, `withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`],
    ] as const) {
      const e = await tryInSavepoint(client, upd(bad), [p.proposalId]);
      expect(e?.code, name).toBe('23514');
      expect(e?.constraint, name).toBe(constraint);
      expect(await tryInSavepoint(client, upd(good), [p.proposalId]), `${name} (control)`).toBeNull();
    }
    // The composite FK — with the open proposal closed, so the one-open UNIQUE (an index, checked before the AFTER RI trigger) is not
    // what answers.
    await client.query(upd(`withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale'`), [p.proposalId]);
    const fk = await tryInSavepoint(client, INS_P, [w.windowId, PARIWAR_B, CAROL, 'Carol', REASON]);
    expect(fk?.code).toBe('23503');
    expect(fk?.constraint).toBe('pariwar_disaster_window_end_proposals_window_fk');
    expect(await tryInSavepoint(client, INS_P, [w.windowId, PARIWAR_A, CAROL, 'Carol', REASON]), 'control').toBeNull();
  });

  it('the guard (twt_app): born open; the proposer and the confirmer hold pariwar_admin at THIS Pariwar; confirmed / withdrawn set once — the owner is exempt', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedGrant(tx, PARIWAR_A, SUPER, 'super_admin');
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const born = await tryInSavepoint(
      client,
      `INSERT INTO pariwar_disaster_window_end_proposals (window_id, pariwar_id, proposed_by_actor_id, proposed_by_display, reason, confirmed_by_actor_id, confirmed_by_display, confirmed_at)
       VALUES ($1, $2, $3, 'A', $4, $5, 'B', clock_timestamp())`,
      [w.windowId, PARIWAR_A, ALICE, REASON, BOB],
    );
    expect(born?.message).toMatch(/born open/);
    for (const who of [SUPER, TRUSTEE_3]) {
      const e = await tryInSavepoint(client, INS_P, [w.windowId, PARIWAR_A, who, 'X', REASON]);
      expect(e?.code, who).toBe('23000');
      expect(e?.message, who).toMatch(/only a pariwar_admin account/);
    }
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    const confirmAs = (who: string) => `UPDATE pariwar_disaster_window_end_proposals SET confirmed_by_actor_id = '${who}', confirmed_by_display = 'X', confirmed_at = clock_timestamp() WHERE proposal_id = $1`;
    expect((await tryInSavepoint(client, confirmAs(SUPER), [p.proposalId]))?.code).toBe('23000');
    await client.query(confirmAs(BOB), [p.proposalId]);
    for (const set of [`confirmed_at = confirmed_at + interval '1 second'`, 'confirmed_at = NULL, confirmed_by_actor_id = NULL, confirmed_by_display = NULL']) {
      const e = await tryInSavepoint(client, `UPDATE pariwar_disaster_window_end_proposals SET ${set} WHERE proposal_id = $1`, [p.proposalId]);
      expect(e?.code, set).toBe('23000');
      expect(e?.message, set).toMatch(/set once/);
    }
    await client.query('RESET ROLE');
    expect(await tryInSavepoint(client, `UPDATE pariwar_disaster_window_end_proposals SET confirmed_at = confirmed_at + interval '1 second' WHERE proposal_id = $1`, [p.proposalId]), 'owner').toBeNull();
  });

  it('AC1 (f) — an app-role early end needs a CONFIRMED proposal of THAT window (none, or only an OPEN one ⇒ 23000); the owner is exempt', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const end = `UPDATE pariwar_disaster_windows SET ended_at = clock_timestamp(), end_reason = 'ended_early', ended_by_actor_id = '${BOB}', end_note = '${REASON}' WHERE window_id = $1`;
    const none = await tryInSavepoint(client, end, [w.windowId]);
    expect(none?.code).toBe('23000');
    expect(none?.message).toMatch(/pariwar_disaster_windows_end_check/);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    expect((await tryInSavepoint(client, end, [w.windowId]))?.code, 'an OPEN proposal is not enough').toBe('23000');
    await client.query(`UPDATE pariwar_disaster_window_end_proposals SET confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'B', confirmed_at = clock_timestamp() WHERE proposal_id = $1`, [p.proposalId]);
    expect(await tryInSavepoint(client, end, [w.windowId]), 'control — confirmed').toBeNull();
    // A CONFIRMED proposal of ANOTHER window does not count: w2 (which supersedes w) has none of its own.
    const { window: w2 } = await declareWindow(tx, PARIWAR_A, { cap: 4 });
    expect((await tryInSavepoint(client, end, [w2.windowId]))?.code, 'another window\'s confirmed proposal').toBe('23000');
    await client.query('RESET ROLE');
    expect(await tryInSavepoint(client, end, [w2.windowId]), 'the owner is exempt').toBeNull();
  });

  it('AC1 (f) — the early-end backstop fires on ANY move into `ended_early`: an `expired` close re-labelled `ended_early` needs the confirmed proposal too', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    // Step 1 — an app-role close as `expired` (needs no proposal); step 2 — re-label it `ended_early` with the actor and the note.
    const expire = `UPDATE pariwar_disaster_windows SET ended_at = clock_timestamp(), end_reason = 'expired' WHERE window_id = $1`;
    const relabel = `UPDATE pariwar_disaster_windows SET end_reason = 'ended_early', ended_by_actor_id = '${BOB}', end_note = '${REASON}' WHERE window_id = $1`;
    await client.query('SAVEPOINT relabel_a');
    await client.query(expire, [w.windowId]);
    const sneaky = await tryInSavepoint(client, relabel, [w.windowId]);
    expect(sneaky?.code).toBe('23000');
    expect(sneaky?.message).toMatch(/pariwar_disaster_windows_end_check/);
    await client.query('ROLLBACK TO SAVEPOINT relabel_a');
    // Control — the same two steps with a CONFIRMED proposal of that window pass.
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    await client.query(`UPDATE pariwar_disaster_window_end_proposals SET confirmed_by_actor_id = '${BOB}', confirmed_by_display = 'B', confirmed_at = clock_timestamp() WHERE proposal_id = $1`, [p.proposalId]);
    await client.query('SAVEPOINT relabel_b');
    await client.query(expire, [w.windowId]);
    expect(await tryInSavepoint(client, relabel, [w.windowId]), 'control — confirmed').toBeNull();
    await client.query('ROLLBACK TO SAVEPOINT relabel_b');
  });

  it('RLS — the end proposals fail closed with the scope CLEARED, and across tenants (read, INSERT, UPDATE); the control passes under the owning scope', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    const count = async () => Number((await client.query<{ n: string }>('SELECT count(*) AS n FROM pariwar_disaster_window_end_proposals')).rows[0]!.n);
    expect(await count(), 'control — A sees its own').toBeGreaterThanOrEqual(1);
    await enterAppScope(client, PARIWAR_B);
    expect(await count(), 'B sees none of A\'s').toBe(0);
    await client.query('RESET ROLE');
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    await enterAppRoleNoScope(client);
    expect(await count(), 'no scope sees none').toBe(0);
    // An INSERT with no scope is refused — fail-closed (the BEFORE guard answers first: RLS hides every grant, so no proposer holds one).
    const noScope = await tryInSavepoint(client, INS_P, [w.windowId, PARIWAR_A, ALICE, 'A', REASON]);
    expect(noScope?.code).toBe('23000');
    // Cross-tenant: scope B can neither write a proposal naming A nor UPDATE A's (the write policy's USING hides the row — 0 rows).
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_B);
    expect((await tryInSavepoint(client, INS_P, [w.windowId, PARIWAR_A, ALICE, 'A', REASON]))?.code).toBe('23000');
    const upd = await client.query(
      `UPDATE pariwar_disaster_window_end_proposals SET withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale' WHERE proposal_id = $1`,
      [p.proposalId],
    );
    expect(upd.rowCount).toBe(0);
    // Control: under A's own scope the same UPDATE reaches the row (and the withdrawal is rolled back with the savepoint).
    await client.query('RESET ROLE');
    await enterAppScope(client, PARIWAR_A);
    await client.query('SAVEPOINT ctl');
    const ctl = await client.query(
      `UPDATE pariwar_disaster_window_end_proposals SET withdrawn_at = clock_timestamp(), withdraw_reason = 'proposal_stale' WHERE proposal_id = $1`,
      [p.proposalId],
    );
    expect(ctl.rowCount, 'control').toBe(1);
    await client.query('ROLLBACK TO SAVEPOINT ctl');
  });

  it('checklist family 8 — the display-name snapshot FAILS CLOSED on every end act: propose, confirm, withdraw (the domain error, ⛔ a raw 23514)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const missing = DisasterWindowSignerDisplayMissingError;
    for (const blank of [null, '   ']) {
      await expect(proposeDisasterWindowEnd(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: ALICE, actorDisplay: blank, reason: REASON })).rejects.toBeInstanceOf(missing);
    }
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId); // the refusals wrote nothing (control)
    for (const blank of [null, '   ']) {
      await expect(confirmDisasterWindowEnd(tx, { pariwarId: PARIWAR_A, proposalId: p.proposalId, actorId: BOB, actorDisplay: blank })).rejects.toBeInstanceOf(missing);
      await expect(withdrawDisasterWindowEnd(tx, { pariwarId: PARIWAR_A, proposalId: p.proposalId, actorId: CAROL, actorDisplay: blank })).rejects.toBeInstanceOf(missing);
    }
    await expect(confirmEnd(tx, PARIWAR_A, p.proposalId)).resolves.toBeDefined(); // still open after the refusals
  });

  it('the write ORDER is load-bearing: closing the window BEFORE marking the proposal confirmed is refused (23000)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window: w } = await declareWindow(tx, PARIWAR_A);
    const p = await proposeEnd(tx, PARIWAR_A, w.windowId);
    const now = await readClockNow(tx);
    const swapped = await tryInSavepoint(
      client,
      `WITH closed AS (UPDATE pariwar_disaster_windows SET ended_at = $2, end_reason = 'ended_early', ended_by_actor_id = '${BOB}', end_note = '${REASON}' WHERE window_id = $1 RETURNING 1)
       SELECT count(*) FROM closed`,
      [w.windowId, now],
    );
    expect(swapped?.code).toBe('23000');
    expect(swapped?.message).toMatch(/pariwar_disaster_windows_end_check/);
    // Control: the domain's order (the proposal confirmed FIRST) closes it.
    await expect(confirmEnd(tx, PARIWAR_A, p.proposalId)).resolves.toBeDefined();
  });
});
