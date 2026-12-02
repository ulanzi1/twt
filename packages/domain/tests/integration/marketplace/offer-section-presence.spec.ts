// Story 12.4 (Task 1; AC1, AC3; Decision `2026-12-02-542` QE1 B, QE2, QE7, I2, I6) — is there an offers section for this member? Live DB.
//
// `readOfferSectionPresence` is ONE call into 12.3's shelf (`listShelfModulesForMember`, limit 1): `true` only when the section would show
// something (an offer on the first page, or an interest of the member's own); `false` on ANY standing stop — and, uniformly, when there is
// nothing to show. The claim legs are the point: settlement lifts the freeze but NOT the death report, so the section stays absent after
// `claim.settled` / `claim.denied_no_appeal` / `claim.closed` (`-486` R4 A); it returns only when the freeze has lifted AND the report is
// released (an innocent finding through the staff path, which closes a closable claim in the same transaction — G2).
//
// Per-test ROLLBACK; every test runs in a FRESH random Pariwar. Members are seeded as the superuser; every read runs as `twt_app` under
// the Pariwar's scope on ONE client (the route's shape). Timestamps for the overlay come from the DB clock (TR8).

import { randomUUID } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { flagClaimForFraudInvestigation, recordFraudFinding, type FraudFindingOutcome } from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimNomineeFindingId as toFindingId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { readOfferSectionPresence } from '../../../src/marketplace/index.js';
import { getMemberAccountOverlay } from '../../../src/member/overlay.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { driveClaimTo, enterAppScope, seedEvent } from '../_helpers.js';
import { claimAt, emitClaim } from '../claim/_one-payment-fixtures.js';
import { seedPartner } from './_fixtures.js';
import { seedLeadConsent, seedMemberRow } from './_lead-handoff-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];
type Events = ReadonlyArray<{ type: string; payload?: unknown }>;

const OPERATOR = 'a6a6a6a6-0000-4000-8000-0000000000aa';
const DA = 'd6d6d6d6-0000-4000-8000-0000000000bb';

const JOINED: Events = [
  { type: 'member.signup_initiated' },
  { type: 'member.kyc_completed' },
  { type: 'member.vyawastha_shulk_paid' },
  { type: 'member.lock_in_expired', payload: { kyc_verified: true } },
];

/** A joined (`active`) member of `p` with a district posting and a name on record (12.3's shelf-spec shape), plus `extra` events. */
async function member(client: Client, p: string, extra: Events = []): Promise<string> {
  const m = await seedMemberRow(client, p);
  const events = [...JOINED, ...extra];
  for (const [i, e] of events.entries()) {
    await seedEvent(bindScopedDb(client), p, {
      streamId: m,
      eventType: e.type,
      payload: e.payload ?? {},
      eventVersion: i + 1,
      occurredAt: new Date(Date.now() - (events.length - i) * 60_000 - 3_600_000),
    });
  }
  await client.query('INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)', [m, p, 'Patna']);
  await client.query(
    `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
     VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false)`,
    [m, p],
  );
  return m;
}

/** One `trust_sends` offer for the whole Pariwar — `active` and in its window, unless `ended` (archived: ⛔ offerable). */
async function offer(client: Client, p: string, partnerId: string, o: { ended?: boolean } = {}): Promise<string> {
  const id = randomUUID();
  await client.query("SET LOCAL app.marketplace_module_state_writer = 'on'");
  await client.query(
    `INSERT INTO marketplace_modules (
       module_id, pariwar_id, partner_id, name_en, name_hi, description_en, description_hi, eligibility_filter, scope_filter,
       valid_from, valid_until, slot_capacity, lead_handoff_url, lead_handoff_signing_key_secret_name, branding_bundle,
       manifest_schema_version, lead_route, partner_form_url, current_state, state_event_version, slots_remaining, archive_reason, audit_id)
     VALUES ($1, $2, $3, 'Offer', 'ऑफ़र', 'About', 'विवरण', '{"version":1,"clauses":[]}'::jsonb, '{"version":1,"scope":"members-all"}'::jsonb,
       now() - interval '1 hour', now() + interval '1 hour', 5, 'https://leads.partner.example/x', 'k',
       '{"version":1,"logo_object_key":null,"accent_color_hex":null}', 2, 'trust_sends', NULL, 'draft', 1, 5, NULL, $4)`,
    [id, p, partnerId, randomUUID()],
  );
  await client.query(
    `UPDATE marketplace_modules SET current_state = $2::marketplace_module_state, state_event_version = 2,
            archive_reason = CASE WHEN $2 = 'archived' THEN 'trustee_archived'::marketplace_module_archive_reason ELSE NULL END
      WHERE module_id = $1`,
    [id, o.ended === true ? 'archived' : 'active'],
  );
  await client.query("SET LOCAL app.marketplace_module_state_writer = 'off'");
  return id;
}

/** The member's own interest in `moduleId` (a handoff row behind a consent — 12.3's QE15 seeding). */
async function interest(client: Client, p: string, moduleId: string, m: string): Promise<void> {
  const leadId = randomUUID();
  const consentId = await seedLeadConsent(client, p, { subjectId: m, artifactRef: leadId });
  await client.query(
    `INSERT INTO marketplace_lead_handoffs (lead_id, pariwar_id, module_id, member_id, consent_id, envelope_version, member_fields_ciphertext, audit_id)
     VALUES ($1, $2, $3, $4, $5, 1, 'x', $6)`,
    [leadId, p, moduleId, m, consentId, randomUUID()],
  );
}

async function presence(client: Client, p: PariwarId, m: string): Promise<boolean> {
  return readOfferSectionPresence(bindScopedDb(client), client, { pariwarId: p, memberId: toMemberId(m) });
}

/** The overlay at the DB clock (TR8) — so each claim leg proves what the FREEZE says beside what the gate says. */
async function frozen(client: Client, m: string): Promise<boolean> {
  const at = (await client.query<{ at: Date }>('SELECT clock_timestamp() AS at')).rows[0]!.at;
  return (await getMemberAccountOverlay(bindScopedDb(client), toMemberId(m), at)).accountFrozen;
}

/** The staff path: flag, then the finding (`recordFraudFinding` — on a CLOSABLE claim it writes `claim.closed` in the same transaction). */
async function investigate(client: Client, p: PariwarId, cid: ClaimId, outcome: FraudFindingOutcome): Promise<void> {
  const base = { claimCaseId: cid, pariwarId: p, noteCiphertext: 'enc:v1:note', actor: 'operator' as const };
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

async function openClaim(client: Client, p: PariwarId, m: string): Promise<ClaimId> {
  const cid = randomUUID() as ClaimId;
  await driveClaimTo(client, p, cid, m, 'verifier_review');
  return cid;
}

async function fresh(client: Client): Promise<{ p: PariwarId; partnerId: string }> {
  const p = toPariwarId(randomUUID());
  return { p, partnerId: await seedPartner(client, p) };
}

describe.skipIf(!hasDatabase)('Story 12.4 — readOfferSectionPresence (AC1; QE1 B, QE2, QE7, I6)', { timeout: 60000 }, () => {
  setupLiveDb();

  it('QE1 B: an offer → true; nothing to show → false; no offerable offer but an interest on an ENDED offer → true', async () => {
    const { client } = getTx();
    const withOffer = await fresh(client);
    await offer(client, withOffer.p, withOffer.partnerId);
    const control = await member(client, withOffer.p);
    const empty = await fresh(client);
    const nothing = await member(client, empty.p);
    const ended = await fresh(client);
    const endedOffer = await offer(client, ended.p, ended.partnerId, { ended: true });
    const hasInterest = await member(client, ended.p);
    const noInterest = await member(client, ended.p);
    await interest(client, ended.p, endedOffer, hasInterest);

    await enterAppScope(client, withOffer.p);
    expect(await presence(client, withOffer.p, control)).toBe(true);
    await client.query('RESET ROLE');
    await enterAppScope(client, empty.p);
    expect(await presence(client, empty.p, nothing)).toBe(false);
    await client.query('RESET ROLE');
    await enterAppScope(client, ended.p);
    expect(await presence(client, ended.p, hasInterest)).toBe(true); // the interests half (the page itself is empty)
    expect(await presence(client, ended.p, noInterest)).toBe(false); // control: the ended offer alone shows nothing
  });

  it('frozen (claim opened) → false; after claim.settled / claim.denied_no_appeal / claim.closed the overlay LIFTS and the gate still holds (I6)', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    await offer(client, p, partnerId);
    const control = await member(client, p);
    const open = await member(client, p);
    const settled = await member(client, p);
    const deniedNoAppeal = await member(client, p);
    const closed = await member(client, p);
    await enterAppScope(client, p);

    await openClaim(client, p, open);
    await claimAt(client, p, settled, 'settled', { bare: true });
    const denied = await claimAt(client, p, deniedNoAppeal, 'denied', { bare: true });
    await emitClaim(client, p, denied, deniedNoAppeal, 'denied', 'denied', 'claim.denied_no_appeal', { deceased_member_id: deniedNoAppeal });
    await claimAt(client, p, closed, 'closed', { bare: true });

    expect(await presence(client, p, control)).toBe(true); // the positive control, same transaction
    expect(await frozen(client, open)).toBe(true);
    expect(await presence(client, p, open)).toBe(false);
    for (const m of [settled, deniedNoAppeal, closed]) {
      expect(await frozen(client, m)).toBe(false); // the overlay lifted …
      expect(await presence(client, p, m)).toBe(false); // … and the death report still stands (P5)
    }
  });

  it('the innocent finding: on a CLOSABLE claim → true (closed in the same transaction); on an APPROVED claim → false (still frozen, P4); settled then innocent → true', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    await offer(client, p, partnerId);
    const closable = await member(client, p);
    const approved = await member(client, p);
    const settledThenInnocent = await member(client, p);
    await enterAppScope(client, p);

    await investigate(client, p, await openClaim(client, p, closable), 'innocent');
    await investigate(client, p, await claimAt(client, p, approved, 'approved', { bare: true }), 'innocent');
    await investigate(client, p, await claimAt(client, p, settledThenInnocent, 'settled', { bare: true }), 'innocent');

    expect(await frozen(client, closable)).toBe(false);
    expect(await presence(client, p, closable)).toBe(true);
    expect(await frozen(client, approved)).toBe(true); // released, but the approved stream is unresolved (row 6-22c)
    expect(await presence(client, p, approved)).toBe(false);
    expect(await frozen(client, settledThenInnocent)).toBe(false);
    expect(await presence(client, p, settledThenInnocent)).toBe(true);
  });

  it('a guilty finding → false, also after settlement (sticky)', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    await offer(client, p, partnerId);
    const guiltyOpen = await member(client, p);
    const guiltySettled = await member(client, p);
    await enterAppScope(client, p);

    await investigate(client, p, await openClaim(client, p, guiltyOpen), 'guilty');
    await investigate(client, p, await claimAt(client, p, guiltySettled, 'settled', { bare: true }), 'guilty');
    expect(await presence(client, p, guiltyOpen)).toBe(false);
    expect(await presence(client, p, guiltySettled)).toBe(false);
  });

  it('withdrawn / anonymized / terminated → false; suspended → true (12.3 allows suspended); another Pariwar\'s member → false', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    await offer(client, p, partnerId);
    const withdrawn = await member(client, p, [{ type: 'member.withdrawal_completed' }]);
    const anonymized = await member(client, p, [{ type: 'member.withdrawal_completed' }, { type: 'member.rtbf_anonymized' }]);
    const terminated = await member(client, p, [
      { type: 'member.moderation.suspended', payload: { reason_code: 'fraud' } },
      { type: 'member.moderation.terminated', payload: { reason_code: 'fraud' } },
    ]);
    const suspended = await member(client, p, [{ type: 'member.moderation.suspended', payload: { reason_code: 'fraud' } }]);
    const elsewhere = await fresh(client);
    await offer(client, elsewhere.p, elsewhere.partnerId);
    const otherPariwar = await member(client, elsewhere.p);
    await enterAppScope(client, p);

    expect(await presence(client, p, withdrawn)).toBe(false);
    expect(await presence(client, p, anonymized)).toBe(false);
    expect(await presence(client, p, terminated)).toBe(false);
    expect(await presence(client, p, suspended)).toBe(true);
    expect(await presence(client, p, otherPariwar)).toBe(false);
  });
});

/** Every statement text the spy saw (drizzle and raw SQL both go through `client.query`). */
function sqlTexts(spy: { mock: { calls: unknown[][] } }): string[] {
  return spy.mock.calls.map(([q]) => (typeof q === 'string' ? q : String((q as { text?: string }).text ?? '')));
}

describe.skipIf(!hasDatabase)('Story 12.4 — a stopped member\'s answer reads no offer data (AC3)', { timeout: 60000 }, () => {
  setupLiveDb();

  it('frozen: NO statement names a marketplace_ table; the SAME spy sees marketplace_ reads for the control member', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    await offer(client, p, partnerId);
    const control = await member(client, p);
    const stopped = await member(client, p);
    await enterAppScope(client, p);
    await openClaim(client, p, stopped);

    const spy = vi.spyOn(client, 'query');
    let stoppedTexts: string[];
    let controlTexts: string[];
    try {
      expect(await presence(client, p, stopped)).toBe(false);
      stoppedTexts = sqlTexts(spy);
      spy.mockClear();
      expect(await presence(client, p, control)).toBe(true);
      controlTexts = sqlTexts(spy);
    } finally {
      spy.mockRestore();
    }
    expect(stoppedTexts.length).toBeGreaterThan(0); // the stop itself was read on this client
    expect(stoppedTexts.filter((t) => /marketplace_/.test(t))).toEqual([]);
    expect(controlTexts.filter((t) => /marketplace_/.test(t)).length).toBeGreaterThan(0); // the positive control
  });
});
