// A window rests on a recorded Panel decision, signed by Pariwar Admins who did not record it — live-DB (Story 14.1a; AC1 (b)–(d),
// AC3, AC11; N1, N3, DL5 A, DL10 B, DL11 A).
//
// DOMAIN legs assert the error CLASS (the pre-check the handler runs, re-run under the lock). DB legs are raw SQL as the role each
// trigger binds: the decision precondition (AC1 (c)) and N3 bind EVERY actor, the OWNER included (DL5 = A, the Panel's `-597` Q2 A);
// DL11's grant check binds `twt_app` only. Every SQLSTATE is asserted BEFORE the savepoint rollback, with a control.

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import type { Db } from '../../../src/db.js';
import {
  DisasterWindowCapExceedsDecisionError,
  DisasterWindowDecisionAlreadyUsedError,
  DisasterWindowDecisionNotLiveError,
  DisasterWindowInvalidError,
  DisasterWindowOutlastsDecisionError,
  DisasterWindowRecorderCannotSignError,
  DisasterWindowSignerNotPariwarAdminError,
  assertConfirmable,
  assertProposable,
  listLiveDisasterDecisions,
  readClockNow,
  revokeDisasterDecision,
  withdrawDisasterWindow,
} from '../../../src/disaster-window/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope } from '../_helpers.js';
import {
  ALICE,
  BOB,
  CAROL,
  TRUSTEE_1,
  TRUSTEE_2,
  TRUSTEE_3,
  confirmWindow,
  declareWindow,
  proposeOnDecision,
  recordLiveDecision,
  seedGrant,
  seedPariwarAdmin,
} from './_fixtures.js';

const DAY = 24 * 60 * 60 * 1000;
const SUPER = '0e000000-0000-4000-8000-0000000000e1';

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

const INS_WINDOW = `INSERT INTO pariwar_disaster_windows (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason, decision_id)
                    VALUES ($1, 'Flood, test', now(), 3, now() + interval '90 days', $2, 'Many members died in the flood.', $3)`;
const INS_SIG = `INSERT INTO pariwar_disaster_window_signatures (window_id, pariwar_id, signer_actor_id, signer_display, role) VALUES ($1, $2, $3, 'X', $4)`;

const revoke = (tx: Db, pariwarId: PariwarId, decisionId: string) =>
  revokeDisasterDecision(tx, { pariwarId, decisionId, actorId: TRUSTEE_3, actorDisplay: 'Trustee Three', reason: 'The Panel lifted its decision.' });

describe.skipIf(!hasDatabase)('a window rests on a live recorded decision — the domain (live DB)', () => {
  setupLiveDb();

  it('AC3 — propose refuses a decision that is not live (unconfirmed, revoked, expired, not yet valid, of another Pariwar, unknown, malformed)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const pending = await recordLiveDecision(tx, PARIWAR_A, { confirmer: null });
    const revoked = await recordLiveDecision(tx, PARIWAR_A);
    await revoke(tx, PARIWAR_A, revoked.decisionId);
    const later = await recordLiveDecision(tx, PARIWAR_A, { validFrom: new Date(now.getTime() + 2 * DAY) });
    await enterAppScope(client, PARIWAR_B);
    const other = await recordLiveDecision(tx, PARIWAR_B);
    await enterAppScope(client, PARIWAR_A);
    for (const d of [pending.decisionId, revoked.decisionId, later.decisionId, other.decisionId, '9f9f9f9f-9f9f-4f9f-8f9f-9f9f9f9f9f9f']) {
      await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: d }), d).rejects.toBeInstanceOf(DisasterWindowDecisionNotLiveError);
    }
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: 'not-a-uuid' })).rejects.toBeInstanceOf(DisasterWindowInvalidError);
    // Expired: a decision whose period is over.
    const expired = await recordLiveDecision(tx, PARIWAR_A);
    await client.query('RESET ROLE');
    await client.query(`UPDATE pariwar_disaster_decisions SET valid_from = valid_from - interval '100 days', valid_until = now() - interval '1 minute' WHERE decision_id = $1`, [expired.decisionId]);
    await enterAppScope(client, PARIWAR_A);
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: expired.decisionId })).rejects.toBeInstanceOf(DisasterWindowDecisionNotLiveError);
  });

  it('AC3 — the cap within the decision\'s; the window\'s end within valid_until (DL10); one decision, one window (DL10 B)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const capped = await recordLiveDecision(tx, PARIWAR_A, { cap: 3 });
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: capped.decisionId, cap: 4 })).rejects.toBeInstanceOf(DisasterWindowCapExceedsDecisionError);
    const short = await recordLiveDecision(tx, PARIWAR_A, { validUntil: new Date(now.getTime() + 60 * DAY) });
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: short.decisionId, months: 3 })).rejects.toBeInstanceOf(DisasterWindowOutlastsDecisionError);
    // Controls: at the cap, and a term that fits.
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: capped.decisionId, cap: 3 });
    await confirmWindow(tx, PARIWAR_A, w.windowId);
    // DL10 B — the same decision cannot rest a second window (a superseding one included) …
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: capped.decisionId, cap: 2 })).rejects.toBeInstanceOf(DisasterWindowDecisionAlreadyUsedError);
    // … while a withdrawn proposal frees its decision.
    const d = await recordLiveDecision(tx, PARIWAR_A);
    const p = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    await withdrawDisasterWindow(tx, { pariwarId: PARIWAR_A, windowId: p.windowId, actorId: CAROL });
    await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId })).resolves.toBeDefined();
  });

  it('DL10 B — a STALE pending window (older than 7 days) no longer holds its decision: the pre-check agrees with the propose, and the list offers it again', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A);
    const p = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    const input = (decisionId: string) => ({
      pariwarId: PARIWAR_A,
      actorId: ALICE,
      actorDisplay: 'Alice Admin',
      disasterLabel: 'Flood, test district',
      effectiveFrom: new Date(),
      expectedDurationMonths: 3,
      monthlyClaimCap: 2,
      reason: 'Many members died in the flood this week.',
      decisionId,
    });
    // Fresh: the pending window holds the decision — the list hides it and a pre-check refuses it (control).
    expect((await listLiveDisasterDecisions(tx, PARIWAR_A, await readClockNow(tx))).map((x) => x.decisionId)).not.toContain(d.decisionId);
    await expect(assertProposable(tx, input(d.decisionId), new Date())).rejects.toBeInstanceOf(DisasterWindowDecisionAlreadyUsedError);
    // Aged 8 days (as the owner, then back to the app role): STALE — the pre-check no longer refuses on the decision, the list offers it,
    // and the REAL propose (which stale-closes the old one first) succeeds — the route's pre-check and the act now say the same thing.
    await client.query('RESET ROLE');
    await client.query(`UPDATE pariwar_disaster_windows SET proposed_at = proposed_at - interval '8 days' WHERE window_id = $1`, [p.windowId]);
    await enterAppScope(client, PARIWAR_A);
    await expect(assertProposable(tx, input(d.decisionId), new Date())).resolves.toBeUndefined();
    expect((await listLiveDisasterDecisions(tx, PARIWAR_A, await readClockNow(tx))).map((x) => x.decisionId)).toContain(d.decisionId);
    const again = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    expect(again.windowId).not.toBe(p.windowId);
    const [old] = (await client.query('SELECT withdraw_reason FROM pariwar_disaster_windows WHERE window_id = $1', [p.windowId])).rows;
    expect(old.withdraw_reason).toBe('proposal_stale');
  });

  it('⭐ DL1 — a 12-month window at the full 30-day lead, proposed at the decision\'s valid_from, fits the longest decision period', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const d = await recordLiveDecision(tx, PARIWAR_A, { validFrom: now }); // valid_until = the longest the CHECK allows
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId, months: 12, effectiveFrom: new Date(now.getTime() + 30 * DAY) });
    expect(w.expiresAt.getTime()).toBe(d.validUntil.getTime());
    await expect(confirmWindow(tx, PARIWAR_A, w.windowId)).resolves.toBeDefined();
  });

  it('AC3 — a decision revoked BETWEEN propose and confirm: the confirm is refused and the window stays pending', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A);
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    await revoke(tx, PARIWAR_A, d.decisionId);
    await expect(assertConfirmable(tx, { pariwarId: PARIWAR_A, windowId: w.windowId, actorId: BOB, actorDisplay: 'Bob' }, new Date())).rejects.toBeInstanceOf(
      DisasterWindowDecisionNotLiveError,
    );
    await expect(confirmWindow(tx, PARIWAR_A, w.windowId)).rejects.toBeInstanceOf(DisasterWindowDecisionNotLiveError);
    const { rows } = await client.query('SELECT activated_at FROM pariwar_disaster_windows WHERE window_id = $1', [w.windowId]);
    expect(rows[0].activated_at).toBeNull();
  });

  it('N3 — neither the trustee who RECORDED nor the one who CONFIRMED the decision may propose or confirm a window on it (even holding pariwar_admin)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A); // TRUSTEE_1 records, TRUSTEE_2 confirms
    await seedPariwarAdmin(tx, PARIWAR_A, TRUSTEE_1);
    await seedPariwarAdmin(tx, PARIWAR_A, TRUSTEE_2);
    for (const actor of [TRUSTEE_1, TRUSTEE_2]) {
      await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId, actor })).rejects.toBeInstanceOf(DisasterWindowRecorderCannotSignError);
    }
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    for (const actor of [TRUSTEE_1, TRUSTEE_2]) {
      await expect(confirmWindow(tx, PARIWAR_A, w.windowId, actor)).rejects.toBeInstanceOf(DisasterWindowRecorderCannotSignError);
    }
    await expect(confirmWindow(tx, PARIWAR_A, w.windowId, BOB)).resolves.toBeDefined(); // control
  });

  it('DL11 A — a super_admin (global grant), a trustee and an account with a pariwar_admin grant at ANOTHER Pariwar cannot propose or confirm', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A);
    await seedGrant(tx, PARIWAR_A, SUPER, 'super_admin');
    const elsewhere = '0f000000-0000-4000-8000-0000000000f1';
    await enterAppScope(client, PARIWAR_B);
    await seedPariwarAdmin(tx, PARIWAR_B, elsewhere);
    await enterAppScope(client, PARIWAR_A);
    for (const actor of [SUPER, TRUSTEE_3, elsewhere]) {
      await expect(proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId, actor })).rejects.toBeInstanceOf(DisasterWindowSignerNotPariwarAdminError);
      await expect(
        assertProposable(
          tx,
          { pariwarId: PARIWAR_A, actorId: actor, actorDisplay: 'X', disasterLabel: 'Flood', effectiveFrom: new Date(), expectedDurationMonths: 3, monthlyClaimCap: 2, reason: 'Many members died.', decisionId: d.decisionId },
          new Date(),
        ),
      ).rejects.toBeInstanceOf(DisasterWindowSignerNotPariwarAdminError);
    }
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    for (const actor of [SUPER, TRUSTEE_3, elsewhere]) {
      await expect(confirmWindow(tx, PARIWAR_A, w.windowId, actor)).rejects.toBeInstanceOf(DisasterWindowSignerNotPariwarAdminError);
    }
  });
});

describe.skipIf(!hasDatabase)('a window rests on a live recorded decision — the DB backstops (live DB)', () => {
  setupLiveDb();

  it('⭐ N1 / DL5 A — the precondition binds EVERY actor, the OWNER included: no decision, an unconfirmed, revoked or expired one, a cap above it, a term past it ⇒ 23000; the control passes', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const now = await readClockNow(tx);
    const live = await recordLiveDecision(tx, PARIWAR_A, { cap: 5 });
    const pending = await recordLiveDecision(tx, PARIWAR_A, { confirmer: null });
    const revoked = await recordLiveDecision(tx, PARIWAR_A);
    await revoke(tx, PARIWAR_A, revoked.decisionId);
    const short = await recordLiveDecision(tx, PARIWAR_A, { validUntil: new Date(now.getTime() + 30 * DAY) });
    await client.query('RESET ROLE'); // the OWNER — DL5 A: ⛔ exemption
    const expiredD = await recordLiveDecision(tx, PARIWAR_A);
    await client.query(`UPDATE pariwar_disaster_decisions SET valid_from = valid_from - interval '100 days', valid_until = now() - interval '1 minute' WHERE decision_id = $1`, [expiredD.decisionId]);
    for (const [name, cap, d] of [
      ['no decision', 2, null],
      ['unconfirmed', 2, pending.decisionId],
      ['revoked', 2, revoked.decisionId],
      ['expired', 2, expiredD.decisionId],
      ['cap above the decision', 6, live.decisionId],
      ['term past valid_until', 2, short.decisionId],
    ] as const) {
      const e = await tryInSavepoint(client, INS_WINDOW, [PARIWAR_A, cap, d]);
      expect(e?.code, name).toBe('23000');
      expect(e?.message, name).toMatch(/pariwar_disaster_windows_decision_check/);
    }
    expect(await tryInSavepoint(client, INS_WINDOW, [PARIWAR_A, 5, live.decisionId]), 'control').toBeNull();
    // A decision of ANOTHER Pariwar: the composite FK answers first (RI triggers sort ahead of the lower-case decision check).
    const e = await tryInSavepoint(client, INS_WINDOW, [PARIWAR_B, 2, live.decisionId]);
    expect(e?.code).toBe('23503');
    expect(e?.constraint).toBe('pariwar_disaster_windows_decision_fk');
  });

  it('the activation transition re-checks the decision at clock_timestamp() — a decision revoked after the propose ⇒ 23000 even for the OWNER', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A);
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    await client.query(INS_SIG, [w.windowId, PARIWAR_A, BOB, 'confirmer']);
    const act = 'UPDATE pariwar_disaster_windows SET activated_at = clock_timestamp() WHERE window_id = $1';
    await client.query('SAVEPOINT revoked');
    await revoke(tx, PARIWAR_A, d.decisionId);
    await client.query('RESET ROLE');
    const e = await tryInSavepoint(client, act, [w.windowId]);
    await client.query('ROLLBACK TO SAVEPOINT revoked');
    expect(e?.code).toBe('23000');
    expect(e?.message).toMatch(/pariwar_disaster_windows_decision_check/);
    await enterAppScope(client, PARIWAR_A);
    expect(await tryInSavepoint(client, act, [w.windowId]), 'control — the live decision').toBeNull();
  });

  it('the precondition does NOT fire on an owner time-travel of an already-set activated_at (the aging fixtures), even after a revoke', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window } = await declareWindow(tx, PARIWAR_A);
    await revoke(tx, PARIWAR_A, window.decisionId!);
    await client.query('RESET ROLE');
    expect(
      await tryInSavepoint(client, `UPDATE pariwar_disaster_windows SET activated_at = activated_at - interval '40 days', effective_from = effective_from - interval '40 days', proposed_at = proposed_at - interval '41 days' WHERE window_id = $1`, [window.windowId]),
    ).toBeNull();
  });

  it('N3 at the signature — the recorder or the confirmer cannot sign (23000, EVERY actor, the owner included); DL11 — an account without pariwar_admin cannot sign as twt_app, the owner may', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await seedGrant(tx, PARIWAR_A, SUPER, 'super_admin');
    const d = await recordLiveDecision(tx, PARIWAR_A);
    await seedPariwarAdmin(tx, PARIWAR_A, TRUSTEE_1);
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    for (const who of [TRUSTEE_1, TRUSTEE_2]) {
      const e = await tryInSavepoint(client, INS_SIG, [w.windowId, PARIWAR_A, who, 'confirmer']);
      expect(e?.code, who).toBe('23000');
      expect(e?.message, who).toMatch(/recorded or confirmed the decision/);
    }
    for (const who of [SUPER, TRUSTEE_3]) {
      const e = await tryInSavepoint(client, INS_SIG, [w.windowId, PARIWAR_A, who, 'confirmer']);
      expect(e?.code, who).toBe('23000');
      expect(e?.message, who).toMatch(/only a pariwar_admin account/);
    }
    expect(await tryInSavepoint(client, INS_SIG, [w.windowId, PARIWAR_A, BOB, 'confirmer']), 'control').toBeNull();
    await client.query('RESET ROLE');
    expect((await tryInSavepoint(client, INS_SIG, [w.windowId, PARIWAR_A, TRUSTEE_2, 'confirmer']))?.code, 'N3 binds the owner').toBe('23000');
    expect(await tryInSavepoint(client, INS_SIG, [w.windowId, PARIWAR_A, TRUSTEE_3, 'confirmer']), 'DL11 exempts the owner').toBeNull();
  });

  it('the activation re-checks N3 as a backstop: a recorder\'s signature that slipped in (the signature trigger disabled, in a savepoint) is refused at activation', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await recordLiveDecision(tx, PARIWAR_A);
    const w = await proposeOnDecision(tx, PARIWAR_A, { decisionId: d.decisionId });
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT slipped');
    await client.query('SET LOCAL session_replication_role = replica'); // ⛔ ordinary triggers — the signature check is skipped
    await client.query(INS_SIG, [w.windowId, PARIWAR_A, TRUSTEE_1, 'confirmer']);
    await client.query('SET LOCAL session_replication_role = origin');
    const e = await tryInSavepoint(client, 'UPDATE pariwar_disaster_windows SET activated_at = clock_timestamp() WHERE window_id = $1', [w.windowId]);
    await client.query('ROLLBACK TO SAVEPOINT slipped');
    expect(e?.code).toBe('23000');
    expect(e?.message).toMatch(/pariwar_disaster_windows_decision_check: the account that recorded or confirmed/);
  });

  it('DL10 B — one decision, one window: a second window on it ⇒ 23505 on the partial unique; a withdrawn window frees it; `decision_id` is ⛔ updatable by the app role', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const { window } = await declareWindow(tx, PARIWAR_A);
    const e = await tryInSavepoint(client, INS_WINDOW, [PARIWAR_A, 2, window.decisionId]);
    expect(e?.code).toBe('23505');
    expect(e?.constraint).toBe('pariwar_disaster_windows_one_per_decision_uq');
    const other = await recordLiveDecision(tx, PARIWAR_A);
    expect(await tryInSavepoint(client, INS_WINDOW, [PARIWAR_A, 2, other.decisionId]), 'control').toBeNull();
    expect((await tryInSavepoint(client, 'UPDATE pariwar_disaster_windows SET decision_id = $2 WHERE window_id = $1', [window.windowId, other.decisionId]))?.code).toBe('42501');
  });

  it('AC1 (b) — `activated_at` needs a decision (CHECK NOT VALID, 23514): a pre-0240-shaped row (the decision trigger skipped) cannot be activated', async () => {
    const { client } = getTx();
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT legacy');
    await client.query('SET LOCAL session_replication_role = replica');
    const { rows } = await client.query<{ window_id: string }>(
      `INSERT INTO pariwar_disaster_windows (pariwar_id, disaster_label, effective_from, expected_duration_months, expires_at, monthly_claim_cap, reason)
       VALUES ($1, 'Flood, test', now(), 3, now() + interval '90 days', 2, 'Many members died in the flood.') RETURNING window_id`,
      [PARIWAR_B],
    );
    const id = rows[0]!.window_id;
    await client.query(INS_SIG, [id, PARIWAR_B, ALICE, 'proposer']);
    await client.query(INS_SIG, [id, PARIWAR_B, BOB, 'confirmer']);
    await client.query('SET LOCAL session_replication_role = origin'); // the triggers back on: the 0239 guard passes (both signatures)
    const e = await tryInSavepoint(client, 'UPDATE pariwar_disaster_windows SET activated_at = clock_timestamp() WHERE window_id = $1', [id]);
    await client.query('ROLLBACK TO SAVEPOINT legacy');
    expect(e?.code).toBe('23514');
    expect(e?.constraint).toBe('pariwar_disaster_windows_activated_has_decision_ck');
  });
});
