// Story 6.16a — the appeal page's server half, over HTTP through the REAL writers (AC2, AC4–AC7, AC9, AC10, AC12–AC15, AC19; `2026-12-27-680`). The rules' own legs
// (paging, which refusal stands, took part, late to the second) are the domain spec's, `appeal-list.spec.ts` and `last-refusal.spec.ts`. Live DB; ⛔ `forceClaimState`.

import { randomUUID } from 'node:crypto';

import {
  APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT,
  APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT,
  AdminAppealCaseResponse,
  type AppealCasesResponse,
  type AppealDecisionsByReviewerResponse,
  type AppealEligiblePanelResponse,
  type AppealReviewersResponse,
} from '@twt/contracts';
import { claim, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// The hide read behind every withheld note, failing ON DEMAND with a real SQL error (`appeal.spec.ts`' device), so the fail-closed branch runs.
const fault = vi.hoisted(() => ({ ownVisit: false }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  const { sql } = await import('drizzle-orm');
  const readOwnVisitPendingClaimIds: typeof actual.claim.readOwnVisitPendingClaimIds = async (db, ...rest) => {
    if (fault.ownVisit) await (db as unknown as { execute: (q: unknown) => Promise<unknown> }).execute(sql`SELECT 1/0`);
    return actual.claim.readOwnVisitPendingClaimIds(db, ...rest);
  };
  return { ...actual, claim: { ...actual.claim, readOwnVisitPendingClaimIds } };
});

import { encryptKycField } from '../../../src/modules/kyc/kyc-crypto.js';
import { encryptAppealDecisionRationale } from '../../../src/modules/claims/appeal-crypto.js';
import { encryptTrusteeRationale } from '../../../src/modules/claims/state-trustee-decision-crypto.js';
import { fileClaim, inScope, seedLifecycleMember } from '../_death-report-fixture.js';
import { seedMembershipCheck } from '../_nominee-name-check-fixture.js';
import { hasDatabase } from '../_setup.js';
import { createNomineeFindingHarness, errCode, errOf, type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

const DAY = 86_400_000;
const DEAD = 'ZZ-DEAD Ramesh Prasad';
const R9_CLAUSE = 'niy.special-death.r9';

describe.skipIf(!hasDatabase)('Story 6.16a — the appeal page over HTTP (live DB)', { timeout: 90000 }, () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
  });
  afterAll(async () => {
    await h.close();
  });

  /** An approvable claim whose dead member has a readable name, in a Pariwar where appeals are switched ON. */
  async function world(opts: { cleared?: boolean } = {}): Promise<World> {
    const w = await h.world(1);
    await h.td.pool.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source)
       VALUES ($1, $2, $3, 'enc:v1:dob', 'aadhaar_kyc', 'digilocker') ON CONFLICT (member_id) DO UPDATE SET name_ciphertext = EXCLUDED.name_ciphertext`,
      [w.memberId, w.pariwarId, await encryptKycField(DEAD, w.pariwarId, h.deps.encryption)],
    );
    if (opts.cleared !== false) await clear(w);
    return w;
  }
  const clear = (w: World) =>
    h.td.pool.query(`INSERT INTO pariwar_appeal_config (pariwar_id, legal_review_status) VALUES ($1, 'cleared') ON CONFLICT (pariwar_id) DO UPDATE SET legal_review_status = 'cleared'`, [w.pariwarId]);

  const p = (w: World) => `/api/v1/p/${w.pariwarId}/admin`;
  const caseUrl = (w: World) => `${h.claimUrl(w)}/appeal`;
  const casesUrl = (w: World, part: 'for_you' | 'others', extra = '') => `${p(w)}/claims/appeal/cases?part=${part}${extra}`;
  const daDecides = (da: Staff, w: World, payload: Json) => h.post(da, `${h.claimUrl(w)}/verifier-decision`, payload);
  const deny = async (da: Staff, w: World, rationale = 'ZZ-DA-NOTE') => {
    const res = await daDecides(da, w, { outcome: 'denied', reason_code: 'concealment_flag_uphold', rationale });
    expect(res.statusCode, res.body).toBe(201);
  };
  const freeze = (pa: Staff, w: World, payload: Json) => h.post(pa, `${p(w)}/cycle-freeze/decision`, { claim_case_id: w.claimCaseId, ...payload });
  const file = async (op: Staff, w: World) => {
    const res = await h.post(op, caseUrl(w), {});
    expect(res.statusCode, res.body).toBe(201);
  };
  const stage1 = async (da: Staff, w: World, decision: 'reversed' | 'advance') => {
    const res = await h.post(da, `${caseUrl(w)}/stage1`, { decision, rationale: 'ZZ-S1-NOTE', ...(decision === 'reversed' ? { disposition_category: 'procedural_correction' } : {}) });
    expect(res.statusCode, res.body).toBe(201);
  };
  const openPanel = (pa: Staff, w: World, members: Staff[]) => h.post(pa, `${caseUrl(w)}/stage2/open`, { panel_actor_ids: members.map((m) => m.userId) });
  const cast = async (m: Staff, w: World, vote: 'reverse' | 'deny', rationale: string) => {
    const res = await h.post(m, `${caseUrl(w)}/stage2/vote`, { vote, rationale });
    expect(res.statusCode, res.body).toBe(201);
  };
  /** The case, parsed by the STRICT contract: a field the server forgot or added fails here. */
  const openCase = async (a: Staff, w: World) => {
    const res = await h.get(a, caseUrl(w));
    expect(res.statusCode, res.body).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    return AdminAppealCaseResponse.parse(res.json());
  };
  const cases = async (a: Staff, w: World, part: 'for_you' | 'others', extra = '') => {
    const res = await h.get(a, casesUrl(w, part, extra));
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as AppealCasesResponse;
  };
  const idsOf = async (a: Staff, w: World) => ({
    mine: (await cases(a, w, 'for_you')).items.map((i) => i.claim_case_id),
    others: (await cases(a, w, 'others')).items.map((i) => i.claim_case_id),
  });
  const denials = (a: Staff) => h.td.auditSink.ofType('authz.denied').filter((e) => e.actorId === a.userId).length;

  /** R9 decides over HTTP; `votes` are the panel's, in order. */
  async function r9(pa: Staff, w: World, panel: Staff[], votes: ('approve' | 'deny')[]) {
    await h.td.pool.query(
      `INSERT INTO clause_versions (clause_version_id, clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
       SELECT gen_random_uuid(), $1, $2, 1, now(), $3, 'pool' WHERE NOT EXISTS (SELECT 1 FROM clause_versions WHERE clause_id = $1 AND pariwar_id = $2)`,
      [R9_CLAUSE, w.pariwarId, JSON.stringify({ rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' })],
    );
    const at = `${p(w)}/r9-voting/${w.claimCaseId}`;
    const sent = await freeze(pa, w, { action: 'route_to_r9', reason_code: 'r9_special_case' });
    expect(sent.statusCode, sent.body).toBe(201);
    const opened = await h.post(pa, `${at}/open`, { clause_id: R9_CLAUSE, panel_actor_ids: panel.map((m) => m.userId) });
    expect(opened.statusCode, opened.body).toBe(201);
    for (const [i, m] of panel.entries()) {
      const v = await h.post(m, `${at}/vote`, { vote: votes[i], rationale: `ZZ-R9-NOTE ${i}` });
      expect(v.statusCode, v.body).toBe(201);
    }
    await h.stepUp(panel[0]!, 'r9_finalize');
    const done = await h.post(panel[0]!, `${at}/finalize`, {});
    expect(done.statusCode, done.body).toBe(200);
  }

  // ── AC2, AC13 — who may open what, and no false denial lines ────────────────────────────────────────────────────────────────────────
  it('AC2, AC13 — each role against each read; one of the three keys is enough and writes no denial line; with none, exactly one', async () => {
    const w = await world();
    const [da, elsewhere, pa, op, trustee] = [
      await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin'], `D-${randomUUID().slice(0, 8)}`), await h.staff(w, ['pariwar_admin']),
      await h.staff(w, ['helpline_operator']), await h.staff(w, ['trustee_panel']),
    ];
    await deny(await h.staff(w, ['district_admin']), w);
    await file(op, w);
    const people = { da, elsewhere, pa, op, trustee };
    const urls = {
      case: caseUrl(w), list: casesUrl(w, 'for_you'), eligible: `${caseUrl(w)}/stage2/eligible`, reviewers: `${p(w)}/claims/appeal/reviewers`,
      decisions: `${p(w)}/claims/appeal/decisions-by-reviewer?reviewerActorId=${da.userId}`,
    };
    // `eligible` is 409 for the Pariwar Admin here: the claim is at step 1, so there is no panel to choose.
    const expected: Record<keyof typeof people, Record<keyof typeof urls, 200 | 403 | 409>> = {
      da: { case: 200, list: 200, eligible: 403, reviewers: 403, decisions: 403 },
      elsewhere: { case: 403, list: 200, eligible: 403, reviewers: 403, decisions: 403 },
      pa: { case: 200, list: 200, eligible: 409, reviewers: 200, decisions: 200 },
      op: { case: 403, list: 403, eligible: 403, reviewers: 403, decisions: 403 },
      trustee: { case: 403, list: 403, eligible: 403, reviewers: 403, decisions: 403 },
    };
    for (const [who, a] of Object.entries(people) as [keyof typeof people, Staff][]) {
      for (const [what, url] of Object.entries(urls) as [keyof typeof urls, string][]) {
        const before = denials(a);
        const res = await h.get(a, url);
        expect(res.statusCode, `${who} ${what}: ${res.body}`).toBe(expected[who][what]);
        expect(denials(a) - before, `${who} ${what}`).toBe(expected[who][what] === 403 ? 1 : 0);
      }
    }
    // A refused caller is logged under the REVIEW key with the district it was asked for, ⛔ under a Pariwar key they were never going to need.
    for (const a of [elsewhere, op]) {
      await h.get(a, urls.case);
      const line = h.td.auditSink.ofType('authz.denied').filter((e) => e.actorId === a.userId).at(-1)!.context as Json;
      expect(line.permissionKey).toBe('claim.appeal_review');
      expect(JSON.stringify(line)).toContain(w.district);
    }
    expect((await h.get(pa, urls.reviewers)).headers['cache-control']).toBe('no-store');
    // The other district's District Admin has a list, and this appeal is not in it.
    expect(await idsOf(elsewhere, w)).toEqual({ mine: [], others: [] });
    expect(await idsOf(da, w)).toEqual({ mine: [w.claimCaseId], others: [] });
    expect(await idsOf(pa, w)).toEqual({ mine: [], others: [w.claimCaseId] });
    // Another Pariwar's Pariwar Admin: the tenant gate answers first, and says nothing exists.
    const stranger = await h.staff({ pariwarId: (await h.world(1)).pariwarId, district: 'X' }, ['pariwar_admin']);
    expect((await h.get(stranger, urls.case)).statusCode).toBe(404);
    expect((await h.get(stranger, urls.list)).statusCode).toBe(404);
  });

  it('AC4, F13 — a bad position is a 400; the list writes no audit line; a member with no posting is on a Pariwar Admin’s list and opens for them', async () => {
    const w = await world();
    const [pa, da, op] = [await h.staff(w, ['pariwar_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['helpline_operator'])];
    await deny(da, w);
    await file(op, w);
    await h.td.pool.query('DELETE FROM member_postings WHERE member_id = $1', [w.memberId]);
    // The tenant middleware's own `scope.change` line is any scoped request's, ⛔ the list's.
    const before = h.td.auditSink.events.length;
    const page = await cases(pa, w, 'others');
    expect(h.td.auditSink.events.slice(before).filter((e) => e.actorId === pa.userId && e.type !== 'scope.change')).toEqual([]);
    expect(page).toMatchObject({ part: 'others', appeal_flow_live: true, may_read_decisions: true, next_cursor: null });
    expect((await cases(da, w, 'others')).may_read_decisions).toBe(false);
    expect(page.items).toEqual([{ claim_case_id: w.claimCaseId, stage: '1', next_step: 'review', panel: null, stage_entered_at: expect.any(String), sla_days: 14, late: false, family_sent_at: null }]);
    for (const bad of ['zzz', Buffer.from('2026-02-30 00:00:00+00|' + randomUUID()).toString('base64url')]) {
      expect(errCode(await h.get(pa, casesUrl(w, 'others', `&cursor=${bad}`)))).toBe('appeal.invalid_cursor');
    }
    expect((await h.get(pa, casesUrl(w, 'others', '&limit=101'))).statusCode).toBe(400);
    expect((await h.get(da, caseUrl(w))).statusCode).toBe(403);
    expect(await openCase(pa, w)).toMatchObject({ next_step: 'review', district_on_record: false });
  });

  // ── AC5 — the case says why ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  describe('AC5 — why the claim was refused, in each table’s own words', () => {
    it('the District Admin, an escalation, the final vote, R9 and the Super Admin: name, person, reason and a note that DECRYPTS', async () => {
      const seen: Json[] = [];
      const one = async (refuse: (w: World, da: Staff, pa: Staff) => Promise<unknown>) => {
        const w = await world();
        const [da, pa, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
        await refuse(w, da, pa);
        // Before an appeal: no facts, no name, and nothing to do.
        expect(await openCase(pa, w)).toMatchObject({ journey: null, facts: null, next_step: null, trustee_decided: false });
        await file(op, w);
        const res = await openCase(pa, w);
        expect(res.facts!.deceased_name).toEqual({ state: 'readable', value: DEAD });
        expect(res.facts!.decisions).toEqual([]);
        seen.push(res.facts!.refusal as Json);
      };
      await one((w, da) => deny(da, w));
      await one(async (w, da, pa) => {
        expect((await daDecides(da, w, { outcome: 'escalated', reason_code: 'r9_routed_to_voting', rationale: 'ZZ-UP' })).statusCode).toBe(201);
        expect((await freeze(pa, w, { action: 'resolve_escalation', escalation_outcome: 'denied', reason_code: 'documents_insufficient', rationale: 'ZZ-ESC-NOTE' })).statusCode).toBe(201);
      });
      await one(async (w, da, pa) => {
        expect((await h.approve(da, w)).statusCode).toBe(201);
        expect((await freeze(pa, w, { action: 'deny', reason_code: 'documents_insufficient', rationale: 'ZZ-PA-NOTE' })).statusCode).toBe(201);
      });
      await one(async (w, da, pa) => {
        expect((await h.approve(da, w)).statusCode).toBe(201);
        await r9(pa, w, [pa, await h.staff(w, ['pariwar_admin'])], ['approve', 'deny']);
      });
      await one(async (w, da) => {
        // The Super Admin's correction refusal is ninety days of real acts (`appeal-list.spec.ts` runs them); here its two rows, with a real envelope.
        expect((await h.approve(da, w)).statusCode).toBe(201);
        const note = await encryptTrusteeRationale('ZZ-SA-NOTE', w.pariwarId, h.deps.encryption);
        await inScope(h.td, w.pariwarId, async (s) => {
          const base = { claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), deceasedMemberId: ids.memberId(w.memberId), intakeChannels: ['helpline' as const], claimantActorId: null, actorId: null };
          await claim.projectClaimState(s.client, { ...base, eventType: 'claim.state_trustee_frozen', payload: { from_state: 'verifier_approved', to_state: 'state_trustee_freeze', trigger: 'cycle_freeze_open', actor: 'trustee' } });
          await claim.projectClaimState(s.client, { ...base, eventType: 'claim.state_trustee_denied', payload: { from_state: 'state_trustee_freeze', to_state: 'denied', trigger: 'correction_super_admin_refusal', actor: 'trustee' } });
          await s.client.query(
            `INSERT INTO claim_state_trustee_decisions (claim_case_id, pariwar_id, phase, outcome, reason_code, rationale_ciphertext, actor_id, actor_display)
             VALUES ($1, $2, 'frozen_vote', 'denied', 'documents_insufficient', $3, $4, 'Super Admin One')`,
            [w.claimCaseId, w.pariwarId, note, randomUUID()],
          );
        });
      });
      expect(seen.map((r) => [r.kind, r.office ?? null, r.reason_code ?? null, r.note ?? null])).toEqual([
        ['one_person', 'district_admin', 'concealment_flag_uphold', 'ZZ-DA-NOTE'],
        ['one_person', 'escalation', 'documents_insufficient', 'ZZ-ESC-NOTE'],
        ['one_person', 'final_vote', 'documents_insufficient', 'ZZ-PA-NOTE'],
        ['r9_panel', null, null, null],
        ['one_person', 'super_admin', 'documents_insufficient', 'ZZ-SA-NOTE'],
      ]);
      expect(seen[3]).toMatchObject({ approve_count: 1, deny_count: 1, denials: [{ note: 'ZZ-R9-NOTE 1', note_withheld: null }] });
    });

    it('one `admin_appeal.case_read` line each time, ids and codes only; ⛔ a line for a read that failed', async () => {
      const w = await world();
      const [da, pa, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
      await deny(da, w);
      await file(op, w);
      await openCase(pa, w);
      const lines = h.td.auditSink.ofType('admin_appeal.case_read').filter((e) => e.actorId === pa.userId);
      expect(lines.map((l) => l.context)).toEqual([{ claim_case_id: w.claimCaseId, next_step: 'review', part: 'others' }]);
      expect((await h.get(pa, `${p(w)}/claims/${randomUUID()}/appeal`)).statusCode).toBe(404);
      expect(h.td.auditSink.ofType('admin_appeal.case_read').filter((e) => e.actorId === pa.userId)).toHaveLength(1);
      expect(JSON.stringify(h.td.auditSink.events.filter((e) => String(e.type).startsWith('admin_appeal')))).not.toContain('ZZ-');
    });

    it('DL15 — an appeal a trustee decided (allowed, refused, sent back) shows only that; ⛔ in DL7’s two reads; a trustee’s decision AFTER an ordinary appeal hides nothing', async () => {
      for (const decision of ['allowed', 'refused', 'check_again'] as const) {
        const w = await world();
        const [da, pa, op, trustee] = [await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator']), await h.staff(w, ['trustee_panel'])];
        const checkId = await inScope(h.td, w.pariwarId, async (s) => {
          const reviewId = (await s.client.query<{ id: string }>('SELECT death_certificate_review_id AS id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL', [w.claimCaseId])).rows[0]!.id;
          return seedMembershipCheck(s, { pariwarId: w.pariwarId, claimCaseId: w.claimCaseId, deceasedMemberId: w.memberId, reviewId, lapseOutcome: 'lapsed_within_90_days' });
        });
        expect((await daDecides(da, w, { outcome: 'denied', reason_code: 'lapsed_before_death', rationale: 'ZZ-DA-NOTE' })).statusCode).toBe(201);
        await file(op, w);
        // While it waits: theirs, in nobody's list, no facts.
        expect(await openCase(pa, w)).toMatchObject({ trustee_decides: true, trustee_decided: false, next_step: 'trustee', facts: null, viewer: { for_you: false, may_review: false } });
        expect(await idsOf(pa, w)).toEqual({ mine: [], others: [] });
        await inScope(h.td, w.pariwarId, async (s) =>
          claim.decideLapseException(s.client, {
            exceptionId: ids.claimLapseExceptionId(randomUUID()), claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), membershipCheckId: checkId, decision,
            reasonCode: decision === 'allowed' ? 'hospital_stay' : null, reasonsCiphertext: 'enc:v1:r', proofCiphertext: decision === 'allowed' ? 'enc:v1:p' : null,
            familyContact: decision === 'check_again' ? null : 'asked', contactNumberAvailable: true, notInvolvedConfirmed: true,
            appealRationaleCiphertext: await encryptAppealDecisionRationale('ZZ-TRUSTEE', w.pariwarId, h.deps.encryption), actorId: trustee.userId, actorDisplay: 'ZZ-TRUSTEE-NAME', actor: 'trustee',
          }),
        );
        const after = await openCase(await h.staff(w, ['district_admin']), w);
        expect(after, decision).toMatchObject({ trustee_decides: false, trustee_decided: true, facts: null, trustee_answer: null, inspector_visit: null, next_step: null });
        expect(JSON.stringify(after)).not.toMatch(/ZZ-/);
        // ⭐ Amended by Story 6.43 (DL22; `2026-12-30-735`) for ONE reader: somebody who may VOTE on the claim now is shown the whole answer. Refused for good: nobody votes.
        const voter = await openCase(pa, w);
        expect(voter, decision).toMatchObject({ trustee_decided: true, facts: null, next_step: null });
        expect(voter.trustee_answer?.answer.decision ?? null, decision).toBe(decision === 'refused' ? null : decision);
        const names = (await h.get(pa, `${p(w)}/claims/appeal/reviewers`)).json() as AppealReviewersResponse;
        expect(names.reviewers).toEqual([]);
        const decided = (await h.get(pa, `${p(w)}/claims/appeal/decisions-by-reviewer?reviewerActorId=${trustee.userId}`)).json() as AppealDecisionsByReviewerResponse;
        expect(decided.decisions).toEqual([]);
      }

      const w = await world();
      const [da, da2, pa, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
      await deny(da, w);
      await file(op, w);
      await stage1(da2, w, 'reversed');
      await h.td.pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
         SELECT $1::uuid, 'claim.lapse_exception_decided', '{"from_state":"reversed","to_state":"reversed"}', max(event_version) + 1, $2::uuid FROM events_log WHERE stream_id = $1::uuid`,
        [w.claimCaseId, w.pariwarId],
      );
      // ⭐ Amended by Story 6.43 (DL22, AC16): after a won review the page shows the refusal the review was ABOUT; it used to show none.
      const won = await openCase(pa, w);
      expect(won).toMatchObject({ trustee_decided: false, facts: { refusal: { office: 'district_admin', note: 'ZZ-DA-NOTE' }, decisions: [{ stage: '1', decision: 'reversed', disposition_category: 'procedural_correction', note: 'ZZ-S1-NOTE' }] } });
      expect(((await h.get(pa, `${p(w)}/claims/appeal/reviewers`)).json() as AppealReviewersResponse).reviewers.map((r) => r.actor_id)).toEqual([da2.userId]);
    });
  });

  // ── AC6, AC7, AC9, AC10 — one appeal through its three steps ─────────────────────────────────────────────────────────────────────────
  it('AC6, AC7, AC9, AC10 — the panel by name, the notes, the two codes, and what each reader is offered at each step', async () => {
    const w = await world();
    const refuser = await h.staff(w, ['district_admin']);
    const da = await h.staff(w, ['district_admin']);
    const [a, b, c, op] = [await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
    await deny(refuser, w);
    await file(op, w);

    // Step 1 — the refuser is told before typing anything; the other District Admin may review; a Pariwar Admin is offered nothing.
    expect((await openCase(refuser, w)).viewer).toMatchObject({ took_part: true, barred_from_review: true, may_review: false, for_you: false });
    expect((await openCase(da, w)).viewer).toMatchObject({ took_part: false, barred_from_review: false, may_review: true, for_you: true });
    expect((await openCase(a, w)).viewer).toMatchObject({ barred_from_review: false, may_review: false, for_you: false });
    await stage1(da, w, 'advance');

    // Step 2 — by name.
    const eligible = (await h.get(a, `${caseUrl(w)}/stage2/eligible`)).json() as AppealEligiblePanelResponse;
    expect(eligible.people.map((x) => x.actor_id).sort()).toEqual([a.userId, b.userId, c.userId].sort());
    expect(eligible.people.filter((x) => x.is_you).map((x) => x.actor_id)).toEqual([a.userId]);
    expect(eligible.people.every((x) => !x.took_part && x.display.startsWith('pariwar_admin'))).toBe(true);
    expect((await openCase(a, w)).viewer).toMatchObject({ may_open_panel: true, for_you: true });
    expect((await openPanel(a, w, [a, b])).statusCode).toBe(201);

    // DL8 — one of three reasons; a written one is refused, ⛔ thrown away in silence.
    const cancel = `${caseUrl(w)}/stage2/cancel`;
    expect((await h.post(a, cancel, { reason_code: 'wrong_members', rationale: 'typed' })).statusCode).toBe(400);
    expect((await h.post(a, cancel, { reason_code: 'anything else' })).statusCode).toBe(400);
    expect((await h.post(a, cancel, { reason_code: 'wrong_members' })).statusCode).toBe(200);
    expect(h.audits('admin_appeal.stage2_cancel', w).map((l) => l.context)).toEqual([{ claim_case_id: w.claimCaseId, reason_code: 'wrong_members' }]);
    expect((await openPanel(a, w, [a, b])).statusCode).toBe(201);

    // The notes while the panel votes: hidden until the reader has voted.
    await cast(a, w, 'deny', 'ZZ-VOTE-A');
    const notes = async (who: Staff) => (await openCase(who, w)).votes.map((v) => [v.rationale, v.rationale_withheld]).sort();
    expect(await notes(a)).toEqual([['ZZ-VOTE-A', null]]);
    expect(await notes(b)).toEqual([[null, null]]);
    expect(await notes(c)).toEqual([[null, null]]);
    expect((await openCase(b, w)).viewer).toMatchObject({ on_panel: true, has_voted: false, own_vote: null, may_vote: true, may_close_vote: false, for_you: true });
    expect((await openCase(a, w)).viewer).toMatchObject({ has_voted: true, own_vote: 'deny', may_vote: true, for_you: false });
    expect((await openCase(c, w)).viewer).toMatchObject({ on_panel: false, may_vote: false, may_close_vote: false, may_cancel_panel: false, for_you: false });
    await cast(b, w, 'deny', 'ZZ-VOTE-B');
    expect(await notes(c)).toEqual([[null, null], [null, null]]);

    // AC9 — closing needs ITS code; a code for the other act does not open it.
    const finalize = () => h.post(a, `${caseUrl(w)}/stage2/finalize`, { rationale: 'ZZ-S2-NOTE' });
    expect(errCode(await finalize())).toBe('auth.step_up_required');
    await h.stepUp(a, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT);
    expect(errCode(await finalize())).toBe('auth.step_up_required');
    await h.stepUp(a, APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT);
    expect((await finalize()).json()).toMatchObject({ outcome: 'advance', claim_state: 'appeal_stage_3' });

    // DL16 — closed: everybody who may open the case reads the notes, the person who will decide and the District Admin included.
    for (const who of [c, da]) expect(await notes(who)).toEqual([['ZZ-VOTE-A', null], ['ZZ-VOTE-B', null]]);
    const forC = await openCase(c, w);
    expect(forC.viewer).toMatchObject({ may_decide_final: true, for_you: true, took_part: false });
    expect(forC.facts!.decisions.map((d) => [d.stage, d.decision, d.note])).toEqual([['1', 'advance', 'ZZ-S1-NOTE'], ['2', 'advance', 'ZZ-S2-NOTE']]);

    // AC6 — a reader whose own visit is pending, and a hide read that FAILED: every note withheld, and ⛔ one decrypted (the name, no note, is the one decrypt).
    await h.td.pool.query(
      `INSERT INTO claim_ground_inspections (ground_inspection_id, claim_case_id, pariwar_id, district, inspection_stage, inspection_site_type, inspector_actor_id, scheduled_at, status)
       VALUES ($1, $2, $3, $4, 'initial', 'family_residence', $5, now(), 'scheduled')`,
      [randomUUID(), w.claimCaseId, w.pariwarId, w.district, b.userId],
    );
    const withheldFor = async (who: Staff, reason: 'own_visit' | 'check_failed') => {
      const decrypts = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        const seen = await openCase(who, w);
        expect(seen.votes.map((v) => [v.rationale, v.rationale_withheld])).toEqual([[null, reason], [null, reason]]);
        expect(seen.facts!.refusal).toMatchObject({ note: null, note_withheld: reason, by_display: expect.stringContaining('district_admin') });
        expect(seen.facts!.decisions.map((d) => [d.note, d.note_withheld])).toEqual([[null, reason], [null, reason]]);
        expect(JSON.stringify(seen)).not.toMatch(/ZZ-(DA|S1|S2|VOTE)/);
        expect(decrypts).toHaveBeenCalledTimes(1);
      } finally {
        decrypts.mockRestore();
      }
    };
    await withheldFor(b, 'own_visit');
    fault.ownVisit = true;
    try {
      await withheldFor(c, 'check_failed');
    } finally {
      fault.ownVisit = false;
    }
    expect((await openCase(c, w)).facts!.refusal).toMatchObject({ note: 'ZZ-DA-NOTE' });

    // Step 3, once, with its own code.
    const decide = () => h.post(c, `${caseUrl(w)}/stage3`, { decision: 'upheld', rationale: 'ZZ-S3-NOTE' });
    expect(errCode(await decide())).toBe('auth.step_up_required');
    await h.stepUp(c, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT);
    expect((await decide()).json()).toMatchObject({ claim_state: 'denied', reversed: false });
    expect(await openCase(c, w)).toMatchObject({ next_step: null, viewer: { for_you: false, may_decide_final: false }, facts: { refusal: { note: 'ZZ-DA-NOTE' } } });
  });

  it('AC12 — switched off: the list and the case open and say so; nothing is offered; whose turn it is stays true; every decision answers 503', async () => {
    const w = await world({ cleared: false });
    const [refuser, da, pa, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
    await deny(refuser, w);
    await file(op, w);
    expect((await cases(da, w, 'for_you')).appeal_flow_live).toBe(false);
    expect(await idsOf(da, w)).toEqual({ mine: [w.claimCaseId], others: [] });
    const seen = await openCase(da, w);
    expect(seen).toMatchObject({ appeal_flow_live: false, next_step: 'review', facts: { refusal: { note: 'ZZ-DA-NOTE' } } });
    // ⭐ Story 6.43 — ⛔ a decision: a family may bring a paper while appeals are switched off, as it may ask.
    expect(Object.entries(seen.viewer).filter(([k, v]) => k.startsWith('may_') && v === true)).toEqual([['may_see_paper_form', true]]);
    expect(seen.viewer.for_you).toBe(true);
    for (const [who, path, body] of [
      [da, 'stage1', { decision: 'advance', rationale: 'x' }],
      [pa, 'stage2/open', { panel_actor_ids: [pa.userId, da.userId] }],
      [pa, 'stage2/vote', { vote: 'deny', rationale: 'x' }],
      [pa, 'stage2/cancel', { reason_code: 'other' }],
    ] as const) {
      expect(errCode(await h.post(who, `${caseUrl(w)}/${path}`, body)), path).toBe('appeal.pending_legal_review');
    }
  });

  it('AC12, AC7, AC8 — at steps 2 and 3: what each reader is offered with appeals on, and ⛔ any of it, nor any deciding write, with them off', async () => {
    const w = await world();
    const refuser = await h.staff(w, ['district_admin']);
    const da = await h.staff(w, ['district_admin']);
    const [a, b, c, op] = [await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
    await deny(refuser, w);
    await file(op, w);
    await stage1(da, w, 'advance');
    const off = () => h.td.pool.query(`UPDATE pariwar_appeal_config SET legal_review_status = 'pending_legal_review' WHERE pariwar_id = $1`, [w.pariwarId]);
    /** The `may_*` the case offers, switched on and then switched off. */
    const offered = async (who: Staff, whileOn: string[]) => {
      const may = async () => Object.entries((await openCase(who, w)).viewer).filter(([k, v]) => k.startsWith('may_') && v === true).map(([k]) => k).sort();
      expect(await may()).toEqual([...whileOn].sort());
      await off();
      expect(await may()).toEqual([]);
      await clear(w);
    };
    const refusedOff = async (who: Staff, path: string, body: Json) => {
      await off();
      expect(errCode(await h.post(who, `${caseUrl(w)}/${path}`, body)), path).toBe('appeal.pending_legal_review');
      await clear(w);
    };

    await offered(a, ['may_open_panel']);
    expect((await openPanel(a, w, [a, b])).statusCode).toBe(201);
    await offered(a, ['may_vote', 'may_cancel_panel']);
    expect((await openCase(a, w)).viewer.own_vote_id).toBeNull();
    await cast(a, w, 'deny', 'ZZ-VOTE-A');
    await cast(b, w, 'deny', 'ZZ-VOTE-B');
    const seen = await openCase(a, w);
    expect(seen.viewer.own_vote_id).toBe(seen.votes.find((v) => v.voter_actor_id === a.userId)!.vote_id);
    // Enough have voted: a member who also holds the final key may close it, and may still cancel it.
    await offered(a, ['may_vote', 'may_close_vote', 'may_cancel_panel']);
    await h.stepUp(a, APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT);
    await refusedOff(a, 'stage2/finalize', { rationale: 'x' });
    expect((await h.post(a, `${caseUrl(w)}/stage2/finalize`, { rationale: 'ZZ-S2-NOTE' })).statusCode).toBeLessThan(300);

    await offered(c, ['may_decide_final']);
    await h.stepUp(c, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT);
    await refusedOff(c, 'stage3', { decision: 'upheld', rationale: 'x' });
    // Step 3 is past the picker's step: it names nobody.
    expect(errCode(await h.get(c, `${caseUrl(w)}/stage2/eligible`))).toBe('appeal.not_stage2');
  });

  // ── AC14, AC19 — Task 1 at the HTTP edge ───────────────────────────────────────────────────────────────────────────────────────────
  it('AC14 — the audit lines of a final vote and of R9 say whether the account was let go', async () => {
    const w = await world();
    const [da, da2, pa, pa2, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
    expect((await h.approve(da, w)).statusCode).toBe(201);
    await r9(pa, w, [pa, pa2], ['deny', 'deny']);
    expect(h.audits('admin_r9_voting.finalize', w).map((l) => (l.context as Json).denied_no_appeal)).toEqual([false]);
    await file(op, w);
    await stage1(da2, w, 'reversed');
    expect((await freeze(pa, w, { action: 'deny', reason_code: 'documents_insufficient', rationale: 'again' })).statusCode).toBe(201);
    const votes = h.td.auditSink.events.filter((e) => (e.context as Json | undefined)?.claim_case_id === w.claimCaseId && (e.context as Json).phase === 'frozen_vote');
    expect(votes.map((l) => (l.context as Json).denied_no_appeal)).toEqual([true]);
    expect((await h.td.pool.query(`SELECT 1 FROM events_log WHERE stream_id = $1 AND event_type = 'claim.denied_no_appeal'`, [w.claimCaseId])).rowCount).toBe(1);
  });

  it('AC19 — a claim R9 approved: the pending case says so, and sending it again is 409 in the approved words', async () => {
    const w = await world();
    const [da, pa, pa2] = [await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin'])];
    expect((await h.approve(da, w)).statusCode).toBe(201);
    const pending = async () => {
      const body = (await h.get(pa, `${p(w)}/cycle-freeze/pending`)).json() as Record<string, (Json & { claim_case_id: string })[]>;
      return [...body.ready_to_freeze!, ...body.voted_pending_commit!].find((x) => x.claim_case_id === w.claimCaseId)!;
    };
    expect((await pending()).r9_approved).toBe(false);
    await r9(pa, w, [pa, pa2], ['approve', 'approve']);
    expect((await pending()).r9_approved).toBe(true);
    const again = await freeze(pa, w, { action: 'route_to_r9', reason_code: 'r9_special_case' });
    expect(again.statusCode).toBe(409);
    expect(errOf(again)).toMatchObject({ code: 'cycle_freeze.r9_already_approved', message: 'The R9 panel has already approved this claim, so it cannot be sent to R9 again.' });
  });

  // ── AC15 — one "late" on three pages ───────────────────────────────────────────────────────────────────────────────────────────────
  it('AC15 — the list, the case and the Trustee worklist call a step late at the same moment, by the Pariwar’s own days, and the worklist opens this page', async () => {
    for (const [minutes, late] of [[2, false], [-2, true]] as const) {
      const w = await world();
      const pa = await h.staff(w, ['pariwar_admin']);
      await h.td.pool.query('UPDATE pariwar_appeal_config SET sla_stage1_days = 5 WHERE pariwar_id = $1', [w.pariwarId]);
      await deny(await h.staff(w, ['district_admin']), w);
      // The step began five days ago, two minutes either way: ⛔ writer takes an instant, so its two rows are planted together.
      const began = new Date(Date.now() - 5 * DAY + minutes * 60_000);
      const c = await h.td.pool.connect();
      try {
        await c.query('BEGIN');
        await c.query(`SET LOCAL app.claim_state_writer = 'on'`);
        await c.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, occurred_at, pariwar_id)
           SELECT $1::uuid, 'claim.appeal_stage1_initiated', '{"from_state":"denied","to_state":"appeal_stage_1","trigger":"seed","actor":"member"}', max(event_version) + 1, $2, $3::uuid
             FROM events_log WHERE stream_id = $1::uuid`,
          [w.claimCaseId, began, w.pariwarId],
        );
        await c.query(`UPDATE claims SET current_state = 'appeal_stage_1', state_event_version = state_event_version + 1 WHERE claim_case_id = $1`, [w.claimCaseId]);
        await c.query(`INSERT INTO claim_appeals (claim_case_id, pariwar_id, current_stage, initiated_by_actor, created_at, updated_at) VALUES ($1, $2, '1', 'seed', $3, $3)`, [w.claimCaseId, w.pariwarId, began]);
        await c.query('COMMIT');
      } finally {
        c.release();
      }
      const item = (await cases(pa, w, 'others')).items[0]!;
      expect(item).toMatchObject({ late, sla_days: 5, stage_entered_at: began.toISOString() });
      expect((await openCase(pa, w)).sla).toMatchObject({ breached: late, sla_days: 5, stage_entered_at: began.toISOString() });
      const lite = (await h.get(pa, `/api/v1/p/${w.pariwarId}/admin/trustee-lite`)).json() as { appeal?: Json[] };
      const row = lite.appeal!.find((r) => r.claim_case_id === w.claimCaseId)!;
      expect(row).toMatchObject({ cross_link_kind: 'claim_appeal', deadline_at: new Date(began.getTime() + 5 * DAY).toISOString() });
      expect(row.severity === 'breached').toBe(late);
    }
  });

  it('a second claim of the same Pariwar in another district: a Pariwar Admin sees both, a District Admin their own', async () => {
    const w = await world();
    const [pa, da, op] = [await h.staff(w, ['pariwar_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['helpline_operator'])];
    await deny(await h.staff(w, ['district_admin']), w);
    await file(op, w);
    const { memberId } = await seedLifecycleMember(h.td, { pariwarId: w.pariwarId });
    await h.td.pool.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, 'Elsewhere')`, [memberId, w.pariwarId]);
    const second = await fileClaim(h.td, w.pariwarId, memberId);
    await inScope(h.td, w.pariwarId, async (s) => {
      for (const [from, to, eventType] of [['intake_pending', 'intake_converged', 'claim.intake_converged'], ['intake_converged', 'documents_pending', 'claim.documents_received'], ['documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged']] as const) {
        await claim.projectClaimState(s.client, {
          claimCaseId: ids.claimId(second), pariwarId: ids.pariwarId(w.pariwarId), deceasedMemberId: ids.memberId(memberId), intakeChannels: ['helpline'], claimantActorId: null, eventType, actorId: null,
          payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...(eventType === 'claim.peer_mesh_pinged' ? { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 } : {}) },
        });
      }
    });
    const other = { ...w, claimCaseId: second, memberId };
    await deny(await h.staff(w, ['district_admin'], 'Elsewhere'), other);
    await file(op, other);
    expect(await idsOf(pa, w)).toEqual({ mine: [], others: [w.claimCaseId, second] });
    expect(await idsOf(da, w)).toEqual({ mine: [w.claimCaseId], others: [] });
    const first = await cases(pa, w, 'others', '&limit=1');
    expect(first.items.map((i) => i.claim_case_id)).toEqual([w.claimCaseId]);
    const next = await cases(pa, w, 'others', `&limit=1&cursor=${first.next_cursor}`);
    expect([next.items.map((i) => i.claim_case_id), next.next_cursor]).toEqual([[second], null]);
  });
});
