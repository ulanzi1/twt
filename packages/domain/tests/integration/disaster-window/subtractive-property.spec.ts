// ⭐ The SUBTRACTIVE property, live — Story 14.1 (Task 6 + Task 4.4's AC5 regression; AC5, AC7, N1, N2, N3, N7, N9).
//
// One fixture per Pariwar: FOUR committable claims (distinct deaths, distinct filing instants) and SEVEN candidates that each
// fail exactly ONE of the commit's re-checks — the state (a claim not yet at the final vote), R9 routing, a correction
// return, a suspicion-appeal wait, an incomplete ground inspection, a failed membership check, an already-paid death. Each
// failing fixture is SELF-VALIDATED: `recheckCommitCandidate` must name exactly the reason it was built for, so a fixture
// that drifts can never pass as "skipped".
//
// For every cap 1..5 and for NO window, inside its own SAVEPOINT (rolled back after), it asserts:
//   · committed ⊆ the COMMITTABLE set (N1's form — ⛔ "⊆ committed(no window)", which a legacy pair breaks);
//   · |committed| = min(cap, 4) under a window; = 4 with none; committed ∪ held = the committable set;
//   · every failing candidate is skipped under every cap: state unchanged, ⛔ `claim.approved`, ⛔ `phase='commit'` row;
//   · each committed claim has exactly ONE `claim.approved` and ONE `phase='commit'` row;
//   · ⛔ held claim changed state, emitted, or got a decision row (N3);
//   · ⛔ row of any money table changed (N7) and ⛔ pre-existing `events_log` row was UPDATEd or DELETEd (must-not-suspend (b)).
// ⭐ FILING order is the REVERSE of UUID order in the fixture, so "UUID order (no window)" and "earliest filed (a window)" can never
// pass for each other; one spawned `pools` row is seeded so the money fingerprint sees an UPDATE of an existing row.
// AC5 (N9): with no window the committed list is the committable set in UUID order (the pinned algorithm's order — the
// commit pushes in emission order) and the three new columns are NULL. The property is stated over ≤ 500 candidates (TR5).

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { commitCycleFreeze, flagClaimForFraudInvestigation, recheckCommitCandidate } from '../../../src/claim/index.js';
import type { Db } from '../../../src/db.js';
import { claimFraudInvestigationStepId as toStepId, claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { ClaimId, CycleFreezeCommitId, PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedContributionAmount, seedDeathCertificate, seedPool } from '../_helpers.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';
import { refusedClaim } from '../claim/_suspicion-refusal-fixtures.js';
import { declareWindow } from './_fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const TRUSTEE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const MONEY_TABLES = [
  'pools',
  'pool_fixed_amount_schedule',
  'pool_fixed_amount_emergency_attestations',
  'member_contribution_ledger',
  'member_pool_assignments',
  'bank_statement_entries',
  'pool_snapshots',
] as const;

interface Fixture {
  readonly pid: PariwarId;
  readonly committable: ClaimId[];
  readonly failing: Record<string, ClaimId>;
}

async function asSuper<T>(client: Client, pid: string, fn: () => Promise<T>): Promise<T> {
  await client.query('RESET ROLE');
  let out: T;
  try {
    out = await fn();
  } catch (err) {
    // Surface the real error — the re-scope below would otherwise mask it with "transaction is aborted".
    throw new Error(`[asSuper] ${(err as Error).message}`);
  }
  await enterAppScope(client, pid);
  return out;
}

async function liveDecision(client: Client, pid: string, cid: string, phase: string, outcome: string): Promise<void> {
  await asSuper(client, pid, () =>
    client.query(
      `INSERT INTO claim_state_trustee_decisions (claim_case_id, pariwar_id, phase, outcome, actor_id, actor_display)
       VALUES ($1, $2, $3, $4, $5, 'Fixture')`,
      [cid, pid, phase, outcome, TRUSTEE],
    ),
  );
}

async function buildFixture(client: Client, tx: Db): Promise<Fixture> {
  const pid = toPariwarId(randomUUID());
  await enterAppScope(client, pid);
  await seedContributionAmount(client, pid); // Story 7.20 — in the fixture, ⛔ beside the commit: the money fingerprint is taken in between
  const t0 = Date.parse('2026-01-01T00:00:00Z');
  const ids: ClaimId[] = [];
  for (let i = 0; i < 4; i++) ids.push(await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved'));
  // ⭐ FILING order is the REVERSE of UUID order (the smallest id is filed LAST) — so the two orders can never coincide by luck
  // (1 in 24 with random ids): an assertion of "UUID order" (no window) or "earliest filed" (a window) is RED if the commit uses
  // the other one — proven by a mutant (review 2026-12-16, 14.1 chunk 1).
  const committable: ClaimId[] = [...ids].sort().reverse();
  for (const [i, cid] of committable.entries()) {
    await asSuper(client, pid, () => client.query('UPDATE claims SET created_at = $2 WHERE claim_case_id = $1', [cid, new Date(t0 + i * 3_600_000)]));
  }
  // ONE existing money row (a spawned pool, for a claim of this Pariwar's own) — so the fingerprint can see an UPDATE of an
  // EXISTING row (`pools.fixed_amount`, AC7), ⛔ only a row the commit INSERTs (the fixture used to seed none).
  await asSuper(client, pid, () => seedPool(tx, pid, { claimCaseId: committable[0]!, fixedAmount: 500 }));
  const failing: Record<string, ClaimId> = {};
  // state — not yet at the final vote (never a candidate).
  failing['state_changed'] = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_freeze');
  // R9 routing and a correction return — live decision rows (the SELECT excludes them; the re-check names them).
  failing['routed_to_r9'] = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
  await liveDecision(client, pid, failing['routed_to_r9'], 'routing', 'routed_to_r9');
  failing['under_correction'] = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
  await liveDecision(client, pid, failing['under_correction'], 'correction_return', 'returned_for_correction');
  // a suspicion-appeal wait — another claim of the death refused on suspicion of a post-death nominee change, just now.
  const suspMid = randomUUID();
  failing['suspicion_appeal_wait'] = await claimAt(client, pid, toMemberId(suspMid), 'state_trustee_approved');
  await refusedClaim(client, pid, suspMid);
  // an incomplete ground inspection — a REPLACEMENT certificate uploaded after the visit: the visit never saw the current one.
  failing['ground_inspection_incomplete'] = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
  await seedDeathCertificate(client, { pariwarId: pid, claimCaseId: failing['ground_inspection_incomplete'] });
  // a failed membership check — the live check superseded (a RAW write; the 6.39 spec's `voidMembershipCheck`).
  failing['membership_check_failed'] = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
  await asSuper(client, pid, () =>
    client.query(
      `UPDATE claim_membership_checks SET superseded_at = now(), superseded_reason = 're_checked' WHERE claim_case_id = $1 AND superseded_at IS NULL`,
      [failing['membership_check_failed']],
    ),
  );
  // an OPEN fraud flag — raised after the final vote (Story 6.22f DL1).
  failing['fraud_flag_open'] = await claimAt(client, pid, toMemberId(randomUUID()), 'state_trustee_approved');
  await flagClaimForFraudInvestigation(client, {
    claimCaseId: failing['fraud_flag_open'], pariwarId: pid, stepId: toStepId(randomUUID()), noteCiphertext: 'enc:v1:n', actorId: randomUUID(), actorDisplay: 'Fixture', actor: 'operator',
  });
  // an already-paid death — another claim of the same death is `approved`.
  const paidMid = toMemberId(randomUUID());
  failing['death_already_paid'] = await claimAt(client, pid, paidMid, 'state_trustee_approved');
  await claimAt(client, pid, paidMid, 'approved');
  return { pid, committable, failing };
}

async function stateOf(client: Client, cid: string): Promise<string> {
  return (await client.query<{ s: string }>('SELECT current_state::text AS s FROM claims WHERE claim_case_id = $1', [cid])).rows[0]!.s;
}
async function countOf(client: Client, sqlText: string, cid: string): Promise<number> {
  return (await client.query<{ n: number }>(sqlText, [cid])).rows[0]!.n;
}
const approvedEvents = (c: Client, cid: string) =>
  countOf(c, `SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1 AND event_type = 'claim.approved'`, cid);
const commitDecisions = (c: Client, cid: string) =>
  countOf(c, `SELECT count(*)::int AS n FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND phase = 'commit'`, cid);

/**
 * md5 of THIS fixture Pariwar's rows in every money table, and a digest of THIS Pariwar's pre-existing `events_log` rows (a later
 * UPDATE or DELETE changes it). ⚠ Scoped to the fixture's Pariwar ON PURPOSE: the domain suite runs files in parallel and
 * own-committing specs delete their OWN committed rows in `afterAll` — a whole-table digest turned red on ANOTHER spec's
 * cleanup (ci:local 2026-12-15, `cap 2` leg). The commit under test can only touch its own Pariwar (every write binds it).
 */
async function fingerprint(client: Client, pid: string): Promise<Record<string, string>> {
  return asSuper(client, pid, async () => {
    const out: Record<string, string> = {};
    for (const t of MONEY_TABLES) {
      out[t] = (
        await client.query<{ h: string }>(
          `SELECT coalesce(md5(string_agg(t::text, '|' ORDER BY t::text)), '') AS h FROM ${t} t WHERE t.pariwar_id = $1`,
          [pid],
        )
      ).rows[0]!.h;
    }
    return out;
  });
}
async function eventsDigest(client: Client, pid: string, ids: readonly string[]): Promise<string> {
  return asSuper(client, pid, async () =>
    (await client.query<{ h: string }>(
      `SELECT coalesce(md5(string_agg(e::text, '|' ORDER BY e.event_id)), '') AS h FROM events_log e
        WHERE e.pariwar_id = $2 AND e.event_id = ANY($1::uuid[])`,
      [ids, pid],
    )).rows[0]!.h,
  );
}

/**
 * Story 14.1a (N5 — only the FIXTURE changed): a fresh live Panel decision is recorded and confirmed by two seeded trustees, then the
 * window is proposed (Alice) and confirmed (Bob), both seeded `pariwar_admin` accounts. A decision writes ⛔ `events_log` row (DL9 A).
 */
async function declare(tx: Db, pid: PariwarId, cap: number): Promise<void> {
  await declareWindow(tx, pid, { cap, months: 3, label: 'Flood property test' });
}

describe.skipIf(!hasDatabase)('⭐ a disaster window only SUBTRACTS — the property over caps 1..5 and no window (live DB)', { timeout: 120000 }, () => {
  setupLiveDb();

  it('every failing candidate is named by the shared re-check for exactly the reason it was built for (fixture self-check)', async () => {
    const { client, tx } = getTx();
    const f = await buildFixture(client, tx);
    for (const [reason, cid] of Object.entries(f.failing)) {
      const row = (await client.query<{ current_state: string; deceased_member_id: string }>(
        'SELECT current_state::text AS current_state, deceased_member_id FROM claims WHERE claim_case_id = $1',
        [cid],
      )).rows[0]!;
      const got = await recheckCommitCandidate(tx, f.pid, toClaimId(cid), {
        currentState: row.current_state,
        deceasedMemberId: toMemberId(row.deceased_member_id),
      });
      expect(got, `fixture ${reason}`).toBe(reason);
    }
    for (const cid of f.committable) {
      const row = (await client.query<{ deceased_member_id: string }>('SELECT deceased_member_id FROM claims WHERE claim_case_id = $1', [cid])).rows[0]!;
      expect(await recheckCommitCandidate(tx, f.pid, cid, { currentState: 'state_trustee_approved', deceasedMemberId: toMemberId(row.deceased_member_id) })).toBeNull();
    }
  });

  it('for caps 1..5 and with no window: committed ⊆ committable; every failing claim skipped; held untouched; ⛔ money or event row changed', async () => {
    const { client, tx } = getTx();
    const f = await buildFixture(client, tx);
    const committableSet = new Set<string>(f.committable);
    const before = await fingerprint(client, f.pid);
    const existingEventIds = (
      await asSuper(client, f.pid, () => client.query<{ id: string }>('SELECT event_id AS id FROM events_log WHERE pariwar_id = $1', [f.pid]))
    ).rows.map((r) => r.id);
    expect(existingEventIds.length).toBeGreaterThan(0); // the fixture's own claim events — the digest is ⛔ vacuous
    const beforeEvents = await eventsDigest(client, f.pid, existingEventIds);

    for (const cap of [1, 2, 3, 4, 5, null] as const) {
      const label = cap === null ? 'no window' : `cap ${cap}`;
      await client.query('SAVEPOINT prop');
      try {
        if (cap !== null) await declare(tx, f.pid, cap);
        const out = await commitCycleFreeze(client, {
          pariwarId: f.pid,
          commitId: randomUUID() as unknown as CycleFreezeCommitId,
          actorId: TRUSTEE,
          actorDisplay: 'Trustee One',
          actor: 'trustee',
        });
        const committed = out.committedClaimIds;
        const held = out.commit.heldClaimIds ?? [];
        // N1 — only ever a subset of the committable set; nothing added.
        for (const cid of committed) expect(committableSet.has(cid), `${label}: ${cid} committed but not committable`).toBe(true);
        expect(committed.length, label).toBe(cap === null ? 4 : Math.min(cap, 4));
        expect(new Set([...committed, ...held]), label).toEqual(committableSet);
        for (const cid of committed) {
          expect(await stateOf(client, cid), label).toBe('approved');
          expect(await approvedEvents(client, cid), label).toBe(1);
          expect(await commitDecisions(client, cid), label).toBe(1);
        }
        // N3 — held claims are untouched.
        for (const cid of held) {
          expect(await stateOf(client, cid), label).toBe('state_trustee_approved');
          expect(await approvedEvents(client, cid), label).toBe(0);
          expect(await commitDecisions(client, cid), label).toBe(0);
        }
        // Every failing candidate is skipped under every cap.
        for (const [reason, cid] of Object.entries(f.failing)) {
          expect(committed, `${label}: ${reason}`).not.toContain(cid);
          expect(held, `${label}: ${reason} recorded as held`).not.toContain(cid);
          expect(await approvedEvents(client, cid), `${label}: ${reason}`).toBe(0);
          expect(await commitDecisions(client, cid), `${label}: ${reason}`).toBe(0);
        }
        if (cap === null) {
          // AC5 / N9 — the pinned algorithm: UUID order (the commit pushes in emission order), the new columns NULL.
          expect(committed).toEqual([...f.committable].sort());
          expect(out.commit.disasterWindowId).toBeNull();
          expect(out.commit.disasterBudgetBefore).toBeNull();
          expect(out.commit.heldClaimIds).toBeNull();
        } else {
          // Under a window the committed are the EARLIEST filed (option B, interim).
          expect(committed).toEqual(f.committable.slice(0, Math.min(cap, 4)));
        }
        // N7 — ⛔ money row changed; ⛔ pre-existing events_log row UPDATEd or DELETEd.
        const after = await fingerprint(client, f.pid);
        for (const t of MONEY_TABLES) expect(after[t], `${label}: ${t}`).toBe(before[t]);
        expect(await eventsDigest(client, f.pid, existingEventIds), label).toBe(beforeEvents);
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT prop');
      }
    }

    // CONTROL (AC7) — the money fingerprint can see an UPDATE of an EXISTING row: the seeded pool's `fixed_amount` moves.
    await asSuper(client, f.pid, async () => {
      await client.query('SAVEPOINT money_control');
      await client.query('UPDATE pools SET fixed_amount = fixed_amount + 1 WHERE pariwar_id = $1', [f.pid]);
    });
    expect((await fingerprint(client, f.pid)).pools).not.toBe(before.pools);
    expect((await fingerprint(client, f.pid)).member_contribution_ledger).toBe(before.member_contribution_ledger); // …and only that table
    await client.query('ROLLBACK TO SAVEPOINT money_control');
    expect(before.pools, 'the fixture seeds a pool row — ⛔ the fingerprint is vacuous').not.toBe('');

    // CONTROL — the digest can fail: an UPDATE of one of the fixture's own events (under the replica role, which sheds the
    // append-only trigger) changes it. The money fingerprints are over THIS Pariwar's rows, which the bare commit leaves EMPTY
    // (pools spawn after the commit, in the API) — so they catch any row a commit WRITES there, ⛔ a change to an existing one.
    await asSuper(client, f.pid, async () => {
      await client.query('SAVEPOINT control');
      await client.query("SET LOCAL session_replication_role = 'replica'");
      await client.query(`UPDATE events_log SET payload = payload || '{"control": 1}'::jsonb WHERE event_id = $1`, [existingEventIds[0]]);
      await client.query("SET LOCAL session_replication_role = 'origin'");
    });
    expect(await eventsDigest(client, f.pid, existingEventIds)).not.toBe(beforeEvents);
    await client.query('ROLLBACK TO SAVEPOINT control');
  });

});

// ⭐ A pure SOURCE scan of the migration — NOT inside `describe.skipIf(!hasDatabase)` (it needs no DB, and a spec that is skipped
// without one proves nothing on a machine that has none). Comments are stripped — `--` line comments AND `/* … */` blocks.
describe('migration 0239 touches no events_log and no money table (AC7, N7) — its SQL, comments excluded', () => {
  const path = fileURLToPath(new URL('../../../migrations/0239_pariwar-disaster-windows.sql', import.meta.url));
  const code = readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((l) => !l.trimStart().startsWith('--'))
    .join('\n');

  it('⛔ events_log or its triggers', () => {
    expect(code).not.toMatch(/events_log/i);
    expect(code).toMatch(/CREATE TABLE "pariwar_disaster_windows"/); // the scan reads the real migration, not an empty string
  });

  it('⛔ a money table — not one of the tables the property spec fingerprints', () => {
    for (const t of MONEY_TABLES) expect(code, t).not.toMatch(new RegExp(`\\b${t}\\b`, 'i'));
  });

  it('the scan itself can fail: a planted statement is found, a comment is not', () => {
    const scan = (sqlText: string): boolean => /events_log/i.test(sqlText.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n'));
    expect(scan('CREATE TRIGGER t BEFORE UPDATE ON events_log FOR EACH ROW EXECUTE FUNCTION f();')).toBe(true);
    expect(scan('-- events_log is not touched\n/* nor events_log here */\nSELECT 1;')).toBe(false);
  });
});
