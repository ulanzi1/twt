// The public Member Directory roster read — live-DB integration (Story 11a.3, Task 2; AC2).
//
// Drives `listPublicDirectoryMembers` / `countPublicDirectoryMembers` against real Postgres inside
// the per-test BEGIN/ROLLBACK envelope. Five families:
//   · the RULED roster predicate (`2026-08-20-143` cl.3) — every excluded lifecycle state, and a
//     suspended / terminated / restored member.
//   · the SET-BASED district read — the D3 comparator `created_at DESC, posting_id DESC`, INCLUDING
//     the `posting_id` tie-break on a `created_at` tie, and the correlated-subquery correctness that
//     [[project_epic6_drizzle_correlated_subquery_bug]] is about (member A must not inherit B's district).
//   · deterministic paging across two pages — the property offset paging silently violates when the
//     ORDER BY is not total.
//   · the KYC inner join — a member with no profile row is OMITTED, never a blank name row.
//   · cross-tenant RLS.
//
// ⚠ Assert MEMBERSHIP, not global counts, per [[project_live_db_test_gotchas]] — EXCEPT where the
// assertion is explicitly scoped to ids this test seeded.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  flagClaimForFraudInvestigation,
  recordFraudFinding,
  type FraudFindingOutcome,
} from '../../../src/claim/index.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimNomineeFindingId as toFindingId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
} from '../../../src/ids/index.js';
import {
  countPublicDirectoryMembers,
  listPublicDirectoryMembers,
} from '../../../src/member/index.js';
import { getMemberAccountOverlay } from '../../../src/member/overlay.js';
import { memberModerationActions } from '../../../src/schema/member_moderation_actions.js';
import * as schema from '../../../src/schema/index.js';
import type { MemberLifecycleState } from '../../../src/member/state.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  PARIWAR_B,
  driveClaimTo,
  enterAppScope,
  seedClaim,
  seedEvent,
  seedMember,
  seedMemberPosting,
} from '../_helpers.js';
import { claimAt, emitClaim } from '../claim/_one-payment-fixtures.js';
import type { Db } from '../../../src/db.js';

const TRUSTEE = 'aaaaaaaa-0000-4000-8000-0000000000a1';

/** Seed a member + its KYC profile (the inner join the accessor requires). Returns the member id. */
async function seedDirectoryMember(
  tx: Db,
  pariwar: string,
  opts: { state?: MemberLifecycleState; memberId?: string; withKyc?: boolean } = {},
): Promise<string> {
  const mid = await seedMember(tx, pariwar, {
    state: opts.state ?? 'active',
    ...(opts.memberId !== undefined ? { memberId: opts.memberId } : {}),
  });
  if (opts.withKyc !== false) {
    await tx.insert(schema.memberKycProfiles).values({
      memberId: toMemberId(mid),
      pariwarId: toPariwarId(pariwar),
      nameCiphertext: `enc:v1:kyc-name-${mid}`,
      dobCiphertext: 'enc:v1:dob',
      photoCiphertext: 'enc:v1:photo',
      aadhaarMaskedId: 'XXXX1234',
      verificationStrength: 'aadhaar_kyc',
      source: 'digilocker',
    });
  }
  return mid;
}

/** Record a moderation action against a member. */
async function seedModeration(
  tx: Db,
  memberId: string,
  action: 'suspend' | 'terminate' | 'restore',
  actedAt: Date,
): Promise<void> {
  await tx.insert(memberModerationActions).values({
    memberId: toMemberId(memberId),
    pariwarId: toPariwarId(PARIWAR_A),
    action,
    reasonCode: 'r7-contribution-discipline',
    decisionNoteCiphertext: 'enc:v1:seed-decision-note',
    // ⚠ `member_moderation_actions_escalation_iff_terminate` makes these two NOT NULL iff the action
    // is `terminate` — and NULL otherwise. Supplying them unconditionally fails the other direction.
    ...(action === 'terminate'
      ? {
          escalationInadequacyCiphertext: 'enc:v1:why-suspension-was-inadequate',
          escalationProportionalityCiphertext: 'enc:v1:why-termination-is-proportionate',
          // `member_moderation_actions_rejoin_iff_terminate` — same iff shape, third column.
          rejoinPermittedAt: new Date('2027-06-02T00:00:00Z'),
        }
      : {}),
    actorId: TRUSTEE,
    actorDisplay: 'Seed Trustee',
    actedAt,
  });
}

describe.skipIf(!hasDatabase)('public Member Directory roster read (:5433)', { timeout: 20000 }, () => {
  setupLiveDb();

  // ── The RULED roster predicate — `2026-08-20-143` cl.3 (D3(a)) ──────────────────────────────

  it('admits exactly the three ruled lifecycle states and omits every other one', async () => {
    const { tx, client } = getTx();
    const admitted: Record<string, string> = {};
    for (const state of ['active', 'active-in-grace', 'lock-in'] as const) {
      admitted[state] = await seedDirectoryMember(tx, PARIWAR_A, { state });
    }
    const omitted: Record<string, string> = {};
    for (const state of [
      'pending-kyc',
      'pending-fee',
      'pending-valid',
      'lapsed-unpaid',
      'withdrawn',
      'anonymized',
    ] as const) {
      omitted[state] = await seedDirectoryMember(tx, PARIWAR_A, { state });
    }

    await enterAppScope(client, PARIWAR_A);
    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 })).map(
      (r) => r.memberId as string,
    );

    for (const [state, id] of Object.entries(admitted)) {
      expect(ids, `${state} must appear`).toContain(id);
    }
    for (const [state, id] of Object.entries(omitted)) {
      expect(ids, `${state} must NOT appear`).not.toContain(id);
    }
  });

  it('omits a SUSPENDED member and a TERMINATED member, and re-admits a RESTORED one', async () => {
    const { tx, client } = getTx();
    const plain = await seedDirectoryMember(tx, PARIWAR_A);
    const suspended = await seedDirectoryMember(tx, PARIWAR_A);
    const terminated = await seedDirectoryMember(tx, PARIWAR_A);
    const restored = await seedDirectoryMember(tx, PARIWAR_A);

    await seedModeration(tx, suspended, 'suspend', new Date('2026-06-01T00:00:00Z'));
    await seedModeration(tx, terminated, 'suspend', new Date('2026-06-01T00:00:00Z'));
    await seedModeration(tx, terminated, 'terminate', new Date('2026-06-02T00:00:00Z'));
    // The restored member's history is suspend → restore: the LATEST action decides, so they return.
    await seedModeration(tx, restored, 'suspend', new Date('2026-06-01T00:00:00Z'));
    await seedModeration(tx, restored, 'restore', new Date('2026-06-03T00:00:00Z'));

    await enterAppScope(client, PARIWAR_A);
    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 })).map(
      (r) => r.memberId as string,
    );

    expect(ids).toContain(plain);
    expect(ids).not.toContain(suspended);
    expect(ids).not.toContain(terminated);
    // ⭐ Suspension is NOT a permanent directory ban — the moderation model's own "suspension keeps
    // the roster" posture survives here as "a restore puts you back on the page".
    expect(ids).toContain(restored);
  });

  // ── The set-based district read + the D3 comparator ─────────────────────────────────────────

  it('resolves each member to their OWN latest district — the correlated subquery is not a tautology', async () => {
    const { tx, client } = getTx();
    // Deliberately seeded so that a collapsed correlation (the Epic-6 bug) would hand BOTH members
    // the globally-latest posting. If this test ever reads 'Kanpur' for `a`, the correlation broke.
    const a = await seedDirectoryMember(tx, PARIWAR_A);
    const b = await seedDirectoryMember(tx, PARIWAR_A);
    await seedMemberPosting(tx, PARIWAR_A, a, 'Lucknow', {
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    await seedMemberPosting(tx, PARIWAR_A, b, 'Kanpur', {
      createdAt: new Date('2026-05-01T00:00:00Z'),
    });

    await enterAppScope(client, PARIWAR_A);
    const rows = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 });
    const byId = new Map(rows.map((r) => [r.memberId as string, r.district]));

    expect(byId.get(a)).toBe('Lucknow');
    expect(byId.get(b)).toBe('Kanpur');
  });

  it('breaks a created_at TIE on posting_id DESC — the D3 comparator, not created_at alone', async () => {
    const { tx, client } = getTx();
    const mid = await seedDirectoryMember(tx, PARIWAR_A);
    const tie = new Date('2026-03-01T00:00:00Z');
    // Same instant, two postings. ⛔ `ORDER BY created_at DESC` ALONE resolves this
    // non-deterministically; the D3 rule's `posting_id DESC` makes the HIGHER uuid win.
    const lowId = '00000000-0000-4000-8000-000000000001';
    const highId = 'ffffffff-0000-4000-8000-00000000000f';
    await seedMemberPosting(tx, PARIWAR_A, mid, 'LowIdDistrict', {
      postingId: lowId,
      createdAt: tie,
    });
    await seedMemberPosting(tx, PARIWAR_A, mid, 'HighIdDistrict', {
      postingId: highId,
      createdAt: tie,
    });

    await enterAppScope(client, PARIWAR_A);
    const rows = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 });
    expect(rows.find((r) => (r.memberId as string) === mid)?.district).toBe('HighIdDistrict');
  });

  it('honours the as-of bound: a posting created after `now` does not win', async () => {
    const { tx, client } = getTx();
    const mid = await seedDirectoryMember(tx, PARIWAR_A);
    await seedMemberPosting(tx, PARIWAR_A, mid, 'Older', {
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    await seedMemberPosting(tx, PARIWAR_A, mid, 'Future', {
      createdAt: new Date('2026-12-01T00:00:00Z'),
    });

    await enterAppScope(client, PARIWAR_A);
    const rows = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), {
      limit: 50,
      now: new Date('2026-06-01T00:00:00Z'),
    });
    expect(rows.find((r) => (r.memberId as string) === mid)?.district).toBe('Older');
  });

  it('a member with NO posting row yields a null district, and is still LISTED', async () => {
    const { tx, client } = getTx();
    const mid = await seedDirectoryMember(tx, PARIWAR_A);

    await enterAppScope(client, PARIWAR_A);
    const rows = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 });
    const row = rows.find((r) => (r.memberId as string) === mid);
    // ⭐ A missing district is a missing FIELD, not a missing member — the member still belongs on
    // the directory. ⛔ Do not "fix" this into an inner join on member_postings.
    expect(row).toBeDefined();
    expect(row?.district).toBeNull();
  });

  // ── The KYC inner join ──────────────────────────────────────────────────────────────────────

  it('OMITS a member with no KYC profile row — never a blank name row', async () => {
    const { tx, client } = getTx();
    const withKyc = await seedDirectoryMember(tx, PARIWAR_A);
    const withoutKyc = await seedDirectoryMember(tx, PARIWAR_A, { withKyc: false });

    await enterAppScope(client, PARIWAR_A);
    const rows = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 });
    const ids = rows.map((r) => r.memberId as string);
    expect(ids).toContain(withKyc);
    expect(ids).not.toContain(withoutKyc);
    // The ciphertext travels AS STORED — the accessor never decrypts.
    expect(rows.find((r) => (r.memberId as string) === withKyc)?.nameCiphertext).toBe(
      `enc:v1:kyc-name-${withKyc}`,
    );
  });

  // ── Deterministic paging ────────────────────────────────────────────────────────────────────

  it('pages deterministically: page 1 ∪ page 2 are disjoint and cover the seeded set, on every request', async () => {
    const { tx, client } = getTx();
    const seeded: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      seeded.push(await seedDirectoryMember(tx, PARIWAR_A));
    }

    await enterAppScope(client, PARIWAR_A);
    const p = async (offset: number): Promise<string[]> =>
      (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 3, offset })).map(
        (r) => r.memberId as string,
      );

    const page1 = await p(0);
    const page2 = await p(3);
    expect(page1).toHaveLength(3);
    expect(page1.filter((id) => page2.includes(id))).toEqual([]);

    // ⭐ THE PROPERTY, RUN TWICE: page N is the same page N on a second request. A non-total ORDER BY
    // passes this maybe half the time, which is exactly why it is asserted rather than assumed.
    expect(await p(0)).toEqual(page1);
    expect(await p(3)).toEqual(page2);

    // Ascending member_id, the house convention.
    expect([...page1].sort()).toEqual(page1);

    // Every seeded member is reachable by walking the pages (membership, not a global count).
    const walked = new Set([...page1, ...page2, ...(await p(6))]);
    for (const id of seeded) expect(walked.has(id)).toBe(true);
  });

  it('clamps the limit: an over-cap request cannot pull more than the FR-91 ceiling', async () => {
    const { tx, client } = getTx();
    for (let i = 0; i < 3; i += 1) await seedDirectoryMember(tx, PARIWAR_A);

    await enterAppScope(client, PARIWAR_A);
    // `clampLimit` maps 10_000 → the cap (50) and −1 → 1. ⛔ A LIMIT -1 would return ALL rows.
    const huge = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 10_000 });
    expect(huge.length).toBeLessThanOrEqual(50);
    const negative = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: -1 });
    expect(negative).toHaveLength(1);
  });

  // ── The count ───────────────────────────────────────────────────────────────────────────────

  it('counts under the SAME predicate as the page read', async () => {
    const { tx, client } = getTx();
    await seedDirectoryMember(tx, PARIWAR_A);
    await seedDirectoryMember(tx, PARIWAR_A);
    const suspended = await seedDirectoryMember(tx, PARIWAR_A);
    await seedModeration(tx, suspended, 'suspend', new Date('2026-06-01T00:00:00Z'));
    await seedDirectoryMember(tx, PARIWAR_A, { state: 'withdrawn' });
    await seedDirectoryMember(tx, PARIWAR_A, { withKyc: false });

    await enterAppScope(client, PARIWAR_A);
    const total = await countPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A));
    const listed = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 });
    // The two agree BY CONSTRUCTION (one shared predicate) — asserting it is what keeps them so.
    expect(total).toBe(listed.length);
    expect(typeof total).toBe('number');
  });

  // ── Cross-tenant RLS ────────────────────────────────────────────────────────────────────────

  it('cross-tenant RLS: a PARIWAR_B member is invisible under PARIWAR_A scope', async () => {
    const { tx, client } = getTx();
    const a = await seedDirectoryMember(tx, PARIWAR_A);
    const b = await seedDirectoryMember(tx, PARIWAR_B);

    await enterAppScope(client, PARIWAR_A);
    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 })).map(
      (r) => r.memberId as string,
    );
    expect(ids).toContain(a);
    expect(ids).not.toContain(b);
    // And the explicit predicate holds even when asked for the OTHER tenant under this scope.
    expect(await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_B), { limit: 50 })).toEqual([]);
  });
});

describe.skipIf(!hasDatabase)('directory read is transport-free (:5433)', () => {
  setupLiveDb();

  it('returns the name as CIPHERTEXT — the accessor never decrypts', async () => {
    const { tx, client } = getTx();
    const mid = await seedDirectoryMember(tx, PARIWAR_A);
    await enterAppScope(client, PARIWAR_A);
    const rows = await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 });
    const row = rows.find((r) => (r.memberId as string) === mid);
    expect(row?.nameCiphertext.startsWith('enc:')).toBe(true);
    // ⛔ No decrypted `name` key exists on the returned shape at all — the boundary owns that.
    expect(Object.keys(row ?? {}).sort()).toEqual(
      ['district', 'memberId', 'nameCiphertext', 'state'].sort(),
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════════════════════
// ⭐ HALF THREE OF THE RULED PREDICATE — `account-frozen` (`2026-08-21-145` cl.1).
// ═════════════════════════════════════════════════════════════════════════════════════════════
// ⛔ THE DEFECT THIS FAMILY EXISTS FOR: `MEMBER_LIFECYCLE_STATES` has NO `deceased` label, so a
// member whose death has been reported stays `active`/`lock-in` in `members.state`. The predicate
// read only state + moderation ⇒ that member was PUBLISHED on the unauthenticated public directory,
// full legal name decrypted from Tier-1, status pill reading "Active", for as long as the claim
// stayed open. ⛔ No test could have caught it, because none existed.
//
// ⚠ These drive the SET-BASED `NOT_ACCOUNT_FROZEN` half, which must stay observationally equivalent to
// `evaluateAccountOverlay` — including the Story 6.4 AGGREGATE rule (frozen iff ANY claim stream is
// currently frozen). ⭐ "Change one, check the other."
// ⚠ Story 12.4b: they seed `events_log` ONLY (no `claims` row), so the death-report half — which reads
// `claims` — never sees them. They pin the OVERLAY half; the death-report half is pinned by the next
// describe, with REAL claims. The old "a SETTLED claim releases the freeze — the member reappears" leg
// is gone: under `2026-12-02-544` Q1 B a settled claim keeps the member OFF (the next describe, (a)).
describe.skipIf(!hasDatabase)('public directory roster — the account-frozen half', () => {
  setupLiveDb();

  /** Open a claim naming `memberId` as the deceased. Returns its stream (claim_case_id). */
  async function openClaim(tx: Db, pariwar: string, memberId: string, at: Date): Promise<string> {
    return seedEvent(tx, pariwar, {
      eventType: 'claim.intake_initiated',
      payload: { deceased_member_id: memberId },
      occurredAt: at,
    });
  }

  it('⭐ a member with an OPEN claim naming them as deceased is OMITTED', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const alive = await seedDirectoryMember(tx, PARIWAR_A);
    const deceased = await seedDirectoryMember(tx, PARIWAR_A);
    await openClaim(tx, PARIWAR_A, deceased, new Date('2026-06-01T00:00:00Z'));

    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 })).map(
      (r) => r.memberId as string,
    );
    expect(ids).toContain(alive);
    expect(ids).not.toContain(deceased);
  });

  it('⭐ the COUNT excludes them too — ⛔ the two halves must not disagree', async () => {
    // ⚠ A count that still included the deceased would make `hasNext` advertise a page that cannot
    // be filled, and would report a roster size that no page can reproduce.
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const deceased = await seedDirectoryMember(tx, PARIWAR_A);
    const before = await countPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A));
    await openClaim(tx, PARIWAR_A, deceased, new Date('2026-06-01T00:00:00Z'));
    const after = await countPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A));
    expect(after).toBe(before - 1);
  });

  it('⭐ AGGREGATE over claims (Story 6.4) — one claim settling does NOT unfreeze while another is open', async () => {
    // ⛔ THE HARDEST HALF, and the one a naive "latest event wins" implementation gets wrong. Two
    // claim STREAMS name the same deceased member; the first settles, the second is still open.
    // A last-wins-across-all-events fold would see `claim.settled` last and republish a member
    // whose second claim is unresolved.
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const member = await seedDirectoryMember(tx, PARIWAR_A);

    const first = await openClaim(tx, PARIWAR_A, member, new Date('2026-06-01T00:00:00Z'));
    await openClaim(tx, PARIWAR_A, member, new Date('2026-06-02T00:00:00Z'));
    await seedEvent(tx, PARIWAR_A, {
      streamId: first,
      eventVersion: 2,
      eventType: 'claim.settled',
      payload: { deceased_member_id: member },
      occurredAt: new Date('2026-06-20T00:00:00Z'), // the LATEST event overall
    });

    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 })).map(
      (r) => r.memberId as string,
    );
    expect(ids).not.toContain(member);
  });

  it('⚠ the freeze is AS-OF `now` — a claim opened AFTER the read instant does not hide the member', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const member = await seedDirectoryMember(tx, PARIWAR_A);
    await openClaim(tx, PARIWAR_A, member, new Date('2026-07-01T00:00:00Z'));

    const asOfBefore = (
      await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), {
        limit: 50,
        now: new Date('2026-06-01T00:00:00Z'),
      })
    ).map((r) => r.memberId as string);
    expect(asOfBefore).toContain(member);

    const asOfAfter = (
      await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), {
        limit: 50,
        now: new Date('2026-08-01T00:00:00Z'),
      })
    ).map((r) => r.memberId as string);
    expect(asOfAfter).not.toContain(member);
  });

  it("⛔ a claim naming ANOTHER member as deceased does not hide this one", async () => {
    // ⚠ The correlated-subquery correctness check, in the shape
    // [[project_epic6_drizzle_correlated_subquery_bug]] is about: if the outer column reference
    // collapsed into a tautology, EVERY member would vanish the moment ANY claim existed.
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const deceased = await seedDirectoryMember(tx, PARIWAR_A);
    const bystander = await seedDirectoryMember(tx, PARIWAR_A);
    await openClaim(tx, PARIWAR_A, deceased, new Date('2026-06-01T00:00:00Z'));

    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50 })).map(
      (r) => r.memberId as string,
    );
    expect(ids).toContain(bystander);
    expect(ids).not.toContain(deceased);
  });
});

// ═════════════════════════════════════════════════════════════════════════════════════════════
// ⭐ THE DEATH-REPORT CONJUNCT — Story 12.4b (`2026-12-02-544` Q1 B, Trustee-ratified):
// *"Stay off while the death report stands: listed again only if the report is found to be mistaken."*
// ═════════════════════════════════════════════════════════════════════════════════════════════
// `NOT_DECEASED` = `NOT_ACCOUNT_FROZEN` (the overlay, pinned above) AND `death-report.ts`'s set form.
// ⚠ REAL claims only (TR1): the death-report half reads `claims`, so every leg goes through the
// projector (`claimAt` / `emitClaim` / `driveClaimTo`) or `seedClaim`. Every leg also asserts the
// overlay verdict, which proves WHICH half holds the member (AC2's table):
//
//   leg | seed                                   | listed | accountFrozen | held by          | conjunct removed
//   (a) | claim settled                          | OFF    | false         | death report     | RED
//   (b) | claim denied_no_appeal                 | OFF    | false         | death report     | RED
//   (c) | claim closed, no finding               | OFF    | false         | death report     | RED
//   (d) | innocent finding on a CLOSABLE claim   | ON     | false         | neither (control)| green
//   (e) | innocent finding on an APPROVED claim  | OFF    | true          | overlay (6-22c)  | green
//   (f) | settled, then a GUILTY finding         | OFF    | true          | both (sticky)    | green
//   (g) | a real claim, read as of BEFORE it     | OFF    | false         | death report     | RED
//   (h) | claims naming another member / Pariwar | ON     | false         | neither          | green — but the leg's own
//       |   control (the claim naming `other` DOES hide `other`) is death-report only, so the LEG goes RED (mutant run, 2026-12-03)
//
// The count moves with the page in every leg (the page and the count share the predicate).
describe.skipIf(!hasDatabase)('public directory roster — the death-report half (Story 12.4b, -544 Q1 B)', { timeout: 60000 }, () => {
  setupLiveDb();

  const OPERATOR = 'a6a6a6a6-0000-4000-8000-0000000000aa';
  const DA = 'd6d6d6d6-0000-4000-8000-0000000000bb';
  type Client = ReturnType<typeof getTx>['client'];

  /** Flag the claim, then record the finding (`recordFraudFinding` closes a CLOSABLE claim in the same transaction). */
  async function investigate(client: Client, cid: ClaimId, outcome: FraudFindingOutcome): Promise<void> {
    const base = { claimCaseId: cid, pariwarId: toPariwarId(PARIWAR_A), noteCiphertext: 'enc:v1:note', actor: 'operator' as const };
    await flagClaimForFraudInvestigation(client, { ...base, stepId: toStepId(randomUUID()), actorId: OPERATOR, actorDisplay: 'Helpline Operator' });
    await recordFraudFinding(client, {
      ...base,
      outcome,
      aliveConfirmation: 'in_person',
      stepId: toStepId(randomUUID()),
      findingId: toFindingId(randomUUID()),
      actorId: DA,
      actorDisplay: 'District Admin',
    });
  }

  /** The member's place on the roster at `now`, the roster count at `now`, and the overlay verdict at `now`. */
  async function read(tx: Db, member: string, now: Date) {
    const ids = (await listPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { limit: 50, now })).map((r) => String(r.memberId).toLowerCase());
    return {
      listed: ids.includes(member.toLowerCase()),
      count: await countPublicDirectoryMembers(tx, toPariwarId(PARIWAR_A), { now }),
      accountFrozen: (await getMemberAccountOverlay(tx, toMemberId(member), now)).accountFrozen,
    };
  }

  /** Seed a listed member, assert it is listed (the per-leg POSITIVE CONTROL), and return it with the count before. */
  async function listedMember(tx: Db, client: Client): Promise<{ member: string; countBefore: number }> {
    await enterAppScope(client, PARIWAR_A);
    const member = await seedDirectoryMember(tx, PARIWAR_A);
    const before = await read(tx, member, new Date());
    expect(before.listed).toBe(true);
    return { member, countBefore: before.count };
  }

  it('⭐ (a) a SETTLED claim keeps the member OFF while the death report stands — the overlay has lifted', async () => {
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    await claimAt(client, PARIWAR_A, member, 'settled', { bare: true });
    const after = await read(tx, member, new Date());
    expect(after.accountFrozen).toBe(false); // the overlay half has lifted …
    expect(after.listed).toBe(false); // … and the death-report half holds the member off
    expect(after.count).toBe(countBefore - 1);
  });

  it('⭐ (b) a claim DENIED with no appeal keeps the member OFF', async () => {
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    const cid = await claimAt(client, PARIWAR_A, member, 'denied', { bare: true });
    // TR12: `claimAt('denied')` stops at `claim.verifier_denied`; the lifting event is emitted by hand, WITH the member id.
    await emitClaim(client, PARIWAR_A, cid, member, 'denied', 'denied', 'claim.denied_no_appeal', { deceased_member_id: member });
    const after = await read(tx, member, new Date());
    expect(after.accountFrozen).toBe(false);
    expect(after.listed).toBe(false);
    expect(after.count).toBe(countBefore - 1);
  });

  it('⭐ (c) a CLOSED claim with no finding keeps the member OFF', async () => {
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    await claimAt(client, PARIWAR_A, member, 'closed', { bare: true });
    const after = await read(tx, member, new Date());
    expect(after.accountFrozen).toBe(false);
    expect(after.listed).toBe(false);
    expect(after.count).toBe(countBefore - 1);
  });

  it('⭐ (d) POSITIVE CONTROL — an innocent finding on a closable claim puts the member back ON', async () => {
    // Without this leg every OFF leg above would pass for a predicate that hides anyone ever named in a claim.
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    const cid = randomUUID() as ClaimId;
    await driveClaimTo(client, PARIWAR_A, cid, member, 'verifier_review');
    expect((await read(tx, member, new Date())).listed).toBe(false); // hidden while the claim is open
    await investigate(client, cid, 'innocent');
    const after = await read(tx, member, new Date());
    expect(after.accountFrozen).toBe(false);
    expect(after.listed).toBe(true);
    expect(after.count).toBe(countBefore);
  });

  it('(e) an innocent finding on an APPROVED claim — the report is released but the overlay holds the member OFF (row 6-22c)', async () => {
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    await investigate(client, await claimAt(client, PARIWAR_A, member, 'approved', { bare: true }), 'innocent');
    const after = await read(tx, member, new Date());
    expect(after.accountFrozen).toBe(true);
    expect(after.listed).toBe(false);
    expect(after.count).toBe(countBefore - 1);
  });

  it('(f) a settled claim, then a GUILTY finding — OFF (held by both halves: the guilty finding is the sticky freeze)', async () => {
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    await investigate(client, await claimAt(client, PARIWAR_A, member, 'settled', { bare: true }), 'guilty');
    const after = await read(tx, member, new Date());
    expect(after.accountFrozen).toBe(true);
    expect(after.listed).toBe(false);
    expect(after.count).toBe(countBefore - 1);
  });

  it('⭐ (g) the death-report half is NOT as-of now — a real claim hides the member even read as of before it (QE2)', async () => {
    const { tx, client } = getTx();
    const { member } = await listedMember(tx, client);
    const past = new Date('2000-01-01T00:00:00Z');
    const countBefore = (await read(tx, member, past)).count;
    await driveClaimTo(client, PARIWAR_A, randomUUID(), member, 'verifier_review');
    const asOfPast = await read(tx, member, past);
    expect(asOfPast.accountFrozen).toBe(false); // the overlay half is as-of: the claim's events are after `past`
    expect(asOfPast.listed).toBe(false); // the death-report half is not
    expect(asOfPast.count).toBe(countBefore - 1);
  });

  it("(h) a claim naming ANOTHER member, and one in ANOTHER Pariwar naming this member's id, do not hide this member", async () => {
    const { tx, client } = getTx();
    const { member, countBefore } = await listedMember(tx, client);
    const other = await seedDirectoryMember(tx, PARIWAR_A);
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: other });
    // The other Pariwar's row is written as the superuser (RLS would refuse it in Pariwar A's scope), then the scope returns.
    await client.query('RESET ROLE');
    await seedClaim(tx, PARIWAR_B, { deceasedMemberId: member });
    await enterAppScope(client, PARIWAR_A);
    const after = await read(tx, member, new Date());
    expect(after.listed).toBe(true);
    expect((await read(tx, other, new Date())).listed).toBe(false); // the claim that names `other` does hide `other`
    expect(after.count).toBe(countBefore); // `other` was added and hidden: the count is unchanged
  });
});
