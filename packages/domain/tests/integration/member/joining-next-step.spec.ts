// Story 3.18 — `getJoiningNextStep`, the step a person who has not joined stopped at (Task 1; AC1; DL2).
// Live DB, each test in its own rolled-back transaction; every read runs as `twt_app` inside the member's Pariwar scope
// ([[feedback_story_validate_footguns]] #56 (a) — CI's superuser bypasses RLS).
//
// ⭐ The walk (AC1): each fixture differs from the one before by ONE fact, in the wizard's order. Then two lockstep sweeps over
//   EVERY fixture: with the lock-in gate (`evaluateLockInGate`, called independently here) and with "joined" (13.3b's
//   definition — a first joining event, `JOINING_EVENT_TYPES` with `payload->>'from_state' = 'pending-fee'` — or terminal).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { JOINING_EVENT_TYPES } from '../../../src/claim/membership-check-read.js';
import { clauseVersionId as toClauseVersionId, memberId as toMemberId, type MemberId, type PariwarId } from '../../../src/ids/index.js';
import {
  evaluateLockInGate,
  getJoiningNextStep,
  getMemberStateAt,
  type JoiningNextStep,
} from '../../../src/member/index.js';
import { pageAttributedForCode, type AttributedLine } from '../../../src/member-attribution/index.js';
import { getMemberDesignationLatest, recordMemberDesignation } from '../../../src/member/designation.js';
import { getMemberPostingLatest } from '../../../src/member/posting.js';
import { insertMemberAttribution, insertVyawasthaShulkReceipt } from '../../../src/payment/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  PARIWAR_B,
  enterAppScope,
  seedConsentRecord,
  seedEvent,
  seedMemberPosting,
  seedNomineeDeclaration,
} from '../_helpers.js';

type Tx = ReturnType<typeof getTx>['tx'];

/** A clock comfortably after every seeded row (events and consents default to the transaction's `now()`). */
const LATER = () => new Date(Date.now() + 60_000);

/** The reducer's arms, by the state each stream replays to. Joining events carry 13.3b's `from_state`. */
const STREAMS = {
  'pending-kyc': ['member.signup_initiated'],
  'pending-fee': ['member.signup_initiated', 'member.kyc_completed'],
  'pending-fee-manual': ['member.signup_initiated', 'member.kyc_manual_fallback'],
  'lock-in-submitted': ['member.signup_initiated', 'member.kyc_completed', 'member.joining_submitted'],
  'lock-in-paid': ['member.signup_initiated', 'member.kyc_completed', 'member.vyawastha_shulk_paid'],
  'pending-valid': ['member.signup_initiated', 'member.kyc_manual_fallback', 'member.vyawastha_shulk_paid', 'member.lock_in_expired:false'],
  withdrawn: [
    'member.signup_initiated',
    'member.kyc_completed',
    'member.vyawastha_shulk_paid',
    'member.lock_in_expired:true',
    'member.withdrawal_completed',
  ],
  'anonymized-before-submit': ['member.signup_initiated', 'member.rtbf_anonymized'],
} as const;
type Stream = keyof typeof STREAMS;

interface Fixture {
  stream: Stream;
  tc?: boolean;
  /** A `tc_acceptance` consent that is REVOKED (the gate reads it as no consent). */
  tcRevoked?: boolean;
  code?: boolean;
  posting?: boolean;
  /** Story 3.20 — a designation, written as production writes it (`recordMemberDesignation`). */
  designation?: boolean;
  nominees?: boolean;
  medical?: boolean;
  receipt?: boolean;
  pariwarId?: PariwarId;
}

/** Every step's fact present — the walk removes them one at a time. */
const ALL = { tc: true, posting: true, designation: true, nominees: true, medical: true } as const;

async function seedStream(tx: Tx, pariwarId: PariwarId, memberId: string, stream: Stream): Promise<number> {
  let v = 0;
  let state = 'pending-kyc';
  for (const spec of STREAMS[stream]) {
    const [eventType, flag] = spec.split(':') as [string, string | undefined];
    const payload: Record<string, unknown> =
      flag !== undefined
        ? { kyc_verified: flag === 'true' }
        : eventType === 'member.vyawastha_shulk_paid' || eventType === 'member.joining_submitted'
          ? { from_state: state, to_state: 'lock-in' }
          : {};
    if (payload.from_state !== undefined) state = 'lock-in';
    if (eventType === 'member.kyc_completed' || eventType === 'member.kyc_manual_fallback') state = 'pending-fee';
    v += 1;
    await seedEvent(tx, pariwarId, { streamId: memberId, eventType, payload, eventVersion: v });
  }
  return v;
}

/** Seed (as the superuser) one member with exactly the facts named. */
async function seedFixture(tx: Tx, f: Fixture): Promise<MemberId> {
  const pariwarId = f.pariwarId ?? PARIWAR_A;
  const id = randomUUID();
  const memberId = toMemberId(id);
  const last = await seedStream(tx, pariwarId, id, f.stream);
  await tx.insert(schema.members).values({ memberId, pariwarId, state: 'pending-kyc', stateEventVersion: last });
  if (f.tc || f.tcRevoked) {
    await seedConsentRecord(tx, pariwarId, {
      subjectId: id,
      consentType: 'tc_acceptance',
      ...(f.tcRevoked ? { grantedAt: new Date('2026-01-01T00:00:00Z'), revokedAt: new Date('2026-01-02T00:00:00Z') } : {}),
    });
  }
  if (f.code) await insertMemberAttribution(tx, { memberId, pariwarId, attributionSource: '123456' });
  if (f.posting) await seedMemberPosting(tx, pariwarId, id, 'Jaipur');
  if (f.designation) {
    const r = await recordMemberDesignation(tx, { pariwarId, memberId, designation: 'सहायक अध्यापक' });
    if (r.kind !== 'recorded') throw new Error('seedFixture: the designation was refused');
  }
  if (f.nominees) await seedNomineeDeclaration(tx, pariwarId, id, { ensureMember: false });
  if (f.medical) {
    const consentId = await seedConsentRecord(tx, pariwarId, { subjectId: id, consentType: 'marketing' });
    await tx.insert(schema.memberMedicalDisclosures).values({
      memberId,
      pariwarId,
      imaListVersion: 'ima-v1',
      disclosedConditionsCiphertext: 'enc:v1:conditions',
      additionalContextCiphertext: null,
      conditionCount: 0,
      acknowledgmentTextLocale: 'en',
      clauseVersionId: toClauseVersionId(randomUUID()),
      consentId: consentId as never,
    });
  }
  if (f.receipt) {
    await insertVyawasthaShulkReceipt(tx, {
      memberId,
      pariwarId,
      tr: `TR${randomUUID().replaceAll('-', '').slice(0, 20)}`,
      utr: String(Math.floor(1e11 + Math.random() * 9e11)),
      amountInr: 110,
      paymentMethod: 'upi_intent',
      validThrough: new Date('2027-12-01T00:00:00Z'),
    });
  }
  return memberId;
}

/** 13.3b's "joined": a FIRST joining event (from `pending-fee`). Read as the superuser — the definition, not the rule. */
async function hasFirstJoiningEvent(client: pg.PoolClient, memberId: string): Promise<boolean> {
  const r = await client.query<{ n: string }>(
    `SELECT count(*) AS n FROM events_log
      WHERE stream_id = $1 AND event_type = ANY($2::text[]) AND payload->>'from_state' = 'pending-fee'`,
    [memberId, [...JOINING_EVENT_TYPES]],
  );
  return Number(r.rows[0]!.n) > 0;
}

/** The walk (AC1) — `[name, fixture, expected]`, in the wizard's order, each one fact from its neighbour. */
const WALK: readonly (readonly [string, Fixture, JoiningNextStep | null])[] = [
  ['no consent (pending-kyc, nothing else)', { stream: 'pending-kyc' }, 'tc'],
  ['consent, pending-kyc, no code', { stream: 'pending-kyc', tc: true }, 'assisted'],
  ['consent, pending-kyc, a code recorded', { stream: 'pending-kyc', tc: true, code: true }, 'kyc'],
  ['pending-fee, no posting (nominees + medical missing too)', { stream: 'pending-fee', tc: true, code: true }, 'workplace'],
  // Story 3.20 (`-633` Q2 A) — `designation` sits between the posting and the nominees.
  ['pending-fee, a posting, no designation', { stream: 'pending-fee', tc: true, code: true, posting: true }, 'designation'],
  ['pending-fee, a posting + designation', { stream: 'pending-fee', tc: true, code: true, posting: true, designation: true }, 'nominees'],
  ['pending-fee, a posting + designation + nominees', { stream: 'pending-fee', tc: true, code: true, posting: true, designation: true, nominees: true }, 'medical'],
  ['pending-fee, every step done', { stream: 'pending-fee', ...ALL, code: true }, 'payment'],
  ['after Submit (`joining_submitted`)', { stream: 'lock-in-submitted', ...ALL }, null],
  ['after a Confirm that joins (`vyawastha_shulk_paid`)', { stream: 'lock-in-paid', ...ALL, receipt: true }, null],
  ['⭐ a receipt with the gate unmet (medical missing) ⇒ medical, ⛔ null', { stream: 'pending-fee', ...ALL, medical: false, receipt: true }, 'medical'],
  ['withdrawn', { stream: 'withdrawn', ...ALL }, null],
  ['anonymized (erased before Submit)', { stream: 'anonymized-before-submit' }, null],
];

/** Further single-fact fixtures — the edges the walk does not reach. */
const EDGES: readonly (readonly [string, Fixture, JoiningNextStep | null])[] = [
  // Story 3.20 — a posting but no designation now answers `designation` (still never `assisted`).
  ['no code, but past identity (pending-fee) ⇒ never `assisted`', { stream: 'pending-fee', tc: true, posting: true, nominees: true }, 'designation'],
  ['a typed-in identity (`kyc_manual_fallback`) counts as past identity', { stream: 'pending-fee-manual', tc: true }, 'workplace'],
  ['only the posting missing (every gate step done) ⇒ workplace', { stream: 'pending-fee', tc: true, designation: true, nominees: true, medical: true }, 'workplace'],
  ['Story 3.20 — only the designation missing (every gate step done) ⇒ designation', { stream: 'pending-fee', ...ALL, designation: false, code: true }, 'designation'],
  ['Story 3.20 — neither the posting nor the designation ⇒ workplace first', { stream: 'pending-fee', tc: true, nominees: true, medical: true }, 'workplace'],
  ['pending-fee with NO terms consent ⇒ tc (Dev Notes — no member path revokes it)', { stream: 'pending-fee', posting: true, nominees: true, medical: true }, 'tc'],
  ['a REVOKED terms consent reads as none ⇒ tc', { stream: 'pending-kyc', tcRevoked: true, code: true }, 'tc'],
  ['pending-kyc with nominees + medical already recorded ⇒ still kyc (identity first)', { stream: 'pending-kyc', tc: true, code: true, nominees: true, medical: true, posting: true }, 'kyc'],
  ['pending-valid (joined, typed-in identity) ⇒ null', { stream: 'pending-valid', ...ALL }, null],
  ['a receipt with every step done but no joining event (gate re-run pending) ⇒ payment', { stream: 'pending-fee', ...ALL, receipt: true }, 'payment'],
];

const FIXTURES = [...WALK, ...EDGES];

describe.skipIf(!hasDatabase)('Story 3.18 — getJoiningNextStep (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it.each(WALK)('the walk — %s', async (_name, fixture, expected) => {
    const { tx, client } = getTx();
    const memberId = await seedFixture(tx, fixture);
    await enterAppScope(client, PARIWAR_A);
    expect(await getJoiningNextStep(tx, PARIWAR_A, memberId, LATER())).toBe(expected);
  });

  it.each(EDGES)('edge — %s', async (_name, fixture, expected) => {
    const { tx, client } = getTx();
    const memberId = await seedFixture(tx, fixture);
    await enterAppScope(client, PARIWAR_A);
    expect(await getJoiningNextStep(tx, PARIWAR_A, memberId, LATER())).toBe(expected);
  });

  it('⭐ lockstep with the gate — over every not-joined fixture: `payment` ⇒ outstanding empty; outstanding empty ⇒ `workplace` | `designation` | `payment`; a gate step returned ⇒ the gate has it outstanding', async () => {
    const { tx, client } = getTx();
    const ids = [];
    for (const [, fixture] of FIXTURES) ids.push(await seedFixture(tx, fixture));
    await enterAppScope(client, PARIWAR_A);
    const now = LATER();
    let notJoined = 0;
    let emptyOutstanding = 0;
    for (const id of ids) {
      const state = await getMemberStateAt(tx, id, now);
      if (state !== 'pending-kyc' && state !== 'pending-fee') continue;
      notJoined += 1;
      const next = await getJoiningNextStep(tx, PARIWAR_A, id, now);
      const { outstanding } = await evaluateLockInGate(tx, PARIWAR_A, id, now);
      if (outstanding.length === 0) {
        emptyOutstanding += 1;
        // Story 3.20 — `designation`, like `workplace`, is a resume step ⛔ in the gate.
        expect(['workplace', 'designation', 'payment']).toContain(next);
      }
      if (next === 'payment') expect(outstanding).toEqual([]);
      if (next === 'tc' || next === 'nominees' || next === 'medical') expect(outstanding).toContain(next);
      if (next === 'assisted' || next === 'kyc') expect(outstanding).toContain('kyc');
      // ⚠ AC1 reads "outstanding empty ⇔ nextStep ∈ {workplace, payment}"; `workplace` precedes `nominees` in the wizard, so a
      // person with no posting AND a later gate step missing gets `workplace` with the gate unmet (the walk's 4th fixture).
      // The ⇐ direction therefore holds for `payment` only — asserted above.
    }
    // The sweep is not vacuous: it saw both sides.
    expect(notJoined).toBeGreaterThanOrEqual(14);
    expect(emptyOutstanding).toBeGreaterThanOrEqual(2);
  });

  it('⭐ lockstep with "joined" — over every fixture: `null` ⇔ a first joining event (13.3b) OR terminal', async () => {
    const { tx, client } = getTx();
    const ids = [];
    for (const [, fixture] of FIXTURES) ids.push(await seedFixture(tx, fixture));
    const joined = new Map<string, boolean>();
    for (const id of ids) joined.set(id, await hasFirstJoiningEvent(client, id));
    await enterAppScope(client, PARIWAR_A);
    const now = LATER();
    let nulls = 0;
    for (const id of ids) {
      const state = await getMemberStateAt(tx, id, now);
      const terminal = state === 'withdrawn' || state === 'anonymized';
      const next = await getJoiningNextStep(tx, PARIWAR_A, id, now);
      if (next === null) nulls += 1;
      expect({ id, isNull: next === null }).toEqual({ id, isNull: joined.get(id)! || terminal });
    }
    expect(nulls).toBeGreaterThanOrEqual(5);
  });

  // Story 13.3f (Task 0.4 (b); DL1) — the worker's checklist reads the SAME records as this rule and the gate. Each fixture gets a code
  // row (3.18's `seedFixture` writes one only when `code: true`) and a cached `members.state` matching its stream (it writes `pending-kyc`
  // for every stream), so 13.3b's line filter sees what production would. ⛔ identity (DL1 — "past the step" ≠ "the Trust checked it").
  it('⭐ 13.3f lockstep — the checklist steps ⇔ the gate / the posting / the designation over every not-joined fixture; `payment` ⇒ all five; `null` ⇔ joined ∨ terminal over every line', async () => {
    const { tx, client } = getTx();
    const now = LATER();
    const ids: MemberId[] = [];
    for (const [, fixture] of FIXTURES) ids.push(await seedFixture(tx, fixture));
    const attributionOf = new Map<string, string>();
    for (const id of ids) {
      const state = await getMemberStateAt(tx, id, now);
      await client.query(`SET LOCAL app.member_state_writer = 'on'`);
      await client.query(`UPDATE members SET state = $2 WHERE member_id = $1`, [id, state]);
      await client.query(`SET LOCAL app.member_state_writer = 'off'`);
      const existing = await client.query<{ a: string }>(`SELECT attribution_id AS a FROM member_attribution WHERE member_id = $1`, [id]);
      if (existing.rows[0] === undefined) await insertMemberAttribution(tx, { memberId: id, pariwarId: PARIWAR_A, attributionSource: '123456' });
      const row = await client.query<{ a: string }>(`SELECT attribution_id AS a FROM member_attribution WHERE member_id = $1`, [id]);
      attributionOf.set(id, row.rows[0]!.a);
    }
    await enterAppScope(client, PARIWAR_A);
    const lines = new Map<string, AttributedLine>();
    let cursor: string | undefined;
    for (;;) {
      const page = await pageAttributedForCode(client, { pariwarId: PARIWAR_A, code: '123456', ...(cursor === undefined ? {} : { cursor }) });
      for (const l of page.lines) lines.set(l.attributionId, l);
      if (page.nextCursor === null) break;
      cursor = page.nextCursor;
    }
    let notJoined = 0;
    let withLine = 0;
    for (const [i, id] of ids.entries()) {
      const name = FIXTURES[i]![0];
      const state = await getMemberStateAt(tx, id, now);
      const line = lines.get(attributionOf.get(id)!);
      if (FIXTURES[i]![1].stream === 'anonymized-before-submit') {
        expect({ name, line }).toEqual({ name, line: undefined }); // I1 — erased before Submit has no line
        continue;
      }
      expect({ name, hasLine: line !== undefined }).toEqual({ name, hasLine: true });
      withLine += 1;
      const next = await getJoiningNextStep(tx, PARIWAR_A, id, now);
      const terminal = state === 'withdrawn' || state === 'anonymized';
      expect({ name, isNull: next === null }).toEqual({ name, isNull: line!.joinedOn !== null || terminal });
      if (state !== 'pending-kyc' && state !== 'pending-fee') continue;
      notJoined += 1;
      const { outstanding } = await evaluateLockInGate(tx, PARIWAR_A, id, now);
      const posting = (await getMemberPostingLatest(tx, PARIWAR_A, id)) !== null;
      const designation = (await getMemberDesignationLatest(tx, PARIWAR_A, id)) !== null;
      expect({ name, terms: line!.termsAccepted, nominees: line!.nomineesGiven, health: line!.healthFormFilled, workplace: line!.workplaceGiven, designation: line!.designationGiven }).toEqual({
        name,
        terms: !outstanding.includes('tc'),
        nominees: !outstanding.includes('nominees'),
        health: !outstanding.includes('medical'),
        workplace: posting,
        designation, // Story 3.20 (`-633` Q5 A)
      });
      // 3.18 AC1's NARROWED form (⇐ holds for `payment` only — `workplace` precedes `nominees`).
      if (next === 'payment') {
        expect({ name, all: [line!.termsAccepted, line!.workplaceGiven, line!.designationGiven, line!.nomineesGiven, line!.healthFormFilled] }).toEqual({ name, all: [true, true, true, true, true] });
      }
    }
    // CONTROL — not vacuous.
    expect(notJoined).toBeGreaterThanOrEqual(14);
    expect(withLine).toBe(FIXTURES.length - 1);
  });

  it('tenant-scoped — Pariwar B reading a Pariwar A member sees no consent / code / rows (and Pariwar B`s own member answers normally)', async () => {
    const { tx, client } = getTx();
    const aMember = await seedFixture(tx, { stream: 'pending-fee', ...ALL });
    const bMember = await seedFixture(tx, { stream: 'pending-fee', ...ALL, pariwarId: PARIWAR_B });
    await enterAppScope(client, PARIWAR_B);
    // The events stream is keyed by the globally unique member id; the gate's reads are Pariwar-filtered ⇒ terms read absent.
    expect(await getJoiningNextStep(tx, PARIWAR_B, aMember, LATER())).toBe('tc');
    expect(await getJoiningNextStep(tx, PARIWAR_B, bMember, LATER())).toBe('payment');
  });

  it('read-only — no events, audit lines or consents are written', async () => {
    const { tx, client } = getTx();
    const ids = [];
    for (const [, fixture] of FIXTURES) ids.push(await seedFixture(tx, fixture));
    const counts = async (): Promise<string> => {
      const r = await client.query<{ e: string; a: string; c: string }>(
        `SELECT (SELECT count(*) FROM events_log) AS e, (SELECT count(*) FROM audit_log_entries) AS a, (SELECT count(*) FROM consent_records) AS c`,
      );
      return JSON.stringify(r.rows[0]);
    };
    const before = await counts();
    await enterAppScope(client, PARIWAR_A);
    for (const id of ids) await getJoiningNextStep(tx, PARIWAR_A, id, LATER());
    await client.query('RESET ROLE');
    expect(await counts()).toBe(before);
  });
});
