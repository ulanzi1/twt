// Story 6.22c — a nominee who may have taken part in a fraud, over HTTP (AC3–AC7, AC9, AC12; `2026-12-25-649` Q1–Q3): who may do and read what, the
// approval's four waits in words, and the way through them. The rules' own legs are the domain specs'. Live DB.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase } from '../_setup.js';
import { MOBILES, NAMES, createNomineeFindingHarness, errCode, errOf, type Harness, type Json } from './_nominee-finding-world.js';

describe.skipIf(!hasDatabase)('Story 6.22c — the nominee investigation routes (live DB)', { timeout: 60000 }, () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
  });
  afterAll(async () => {
    await h.close();
  });

  it('⭐ the whole way: raise → found → both accounts checked again → each approval wait in its own words → review upheld → approved', async () => {
    const w = await h.world();
    const op = await h.staff(w, ['helpline_operator']);
    const da = await h.staff(w, ['district_admin']);
    const trustee = await h.staff(w, ['trustee_panel']);

    const raised = await h.raise(op, w, 2);
    expect(raised.statusCode, raised.body).toBe(201);
    const investigationId = (raised.json() as Json).investigation_id as string;
    const open = errOf(await h.approve(da, w));
    expect(open).toMatchObject({ code: 'verifier_decision.nominee_investigation_open', details: { waits_on: 'district_admin', ends_on: null } });
    expect(open.message).toContain('staff are looking into whether a nominee took part');

    // Behind a step-up, and once.
    expect((await h.find(da, w, investigationId)).statusCode).toBe(403);
    await h.stepUp(da, h.CONTEXTS.finding);
    const stepId = randomUUID();
    const findingId = randomUUID();
    const found = await h.find(da, w, investigationId, { step_id: stepId, finding_id: findingId });
    expect(found.statusCode, found.body).toBe(201);
    const again = await h.find(da, w, investigationId, { step_id: stepId, finding_id: findingId });
    expect(again.statusCode, again.body).toBe(200);
    expect(again.json()).toMatchObject({ replayed: true });
    expect(h.audits('admin_claim.nominee_step_recorded', w).map((e) => (e.context as Json).act)).toEqual(['raise', 'finding']);

    // AC7 — the check is stale, names the ONE person to pay, and must say neither account is the person found's.
    const read = await h.readNameCheck(da, w);
    expect(read).toMatchObject({ must_say_no_account_of_found_person: true, only_person_to_pay: { kind: 'nominee', name: { state: 'readable', value: NAMES[0] } }, current_check: null });
    // DL14 — every EARLIER refusal keeps its place: the approver meets the stale check first, then the wait.
    expect(errOf(await h.approve(da, w))).toMatchObject({ code: 'verifier_decision.nominee_name_check_required', details: { reason: 'stale' } });
    const queue = await h.get(da, `/api/v1/p/${w.pariwarId}/admin/claims/under-correction`);
    expect((queue.json() as { items: Json[] }).items.find((i) => i.claim_case_id === w.claimCaseId)).toMatchObject({ recheck_after_finding: true });

    const silent = await h.nameCheck(da, w);
    expect(silent.statusCode).toBe(400);
    const said = await h.nameCheck(da, w, { no_account_of_found_person: true });
    expect(said.statusCode, said.body).toBe(201);
    const untold = errOf(await h.approve(da, w));
    expect(untold).toMatchObject({ code: 'verifier_decision.nominee_review_period', message: 'Waiting — the nominee has not been told yet.', details: { ends_on: null } });

    const person = { investigation_id: investigationId, person_id: w.versions[1] };
    expect((await h.inv(op, w, 'told', person)).statusCode).toBe(201);
    const period = errOf(await h.approve(da, w));
    expect(period.code).toBe('verifier_decision.nominee_review_period');
    expect(period.message).toMatch(/^Waiting — the nominee may ask for a review until \d{1,2} \w{3,4} \d{4}\.$/);

    expect((await h.inv(op, w, 'review-asked', person)).statusCode).toBe(201);
    expect(errCode(await h.approve(da, w))).toBe('verifier_decision.nominee_review_undecided');
    const body = { ...person, decision: 'upheld', note: 'ZZ-REVIEW-NOTE' };
    expect((await h.inv(trustee, w, 'review', body)).statusCode).toBe(403); // ⛔ step-up yet
    await h.stepUp(trustee, h.CONTEXTS.review);
    expect((await h.inv(trustee, w, 'review', body)).statusCode).toBe(201);

    const approved = await h.approve(da, w);
    expect(approved.statusCode, approved.body).toBe(201);

    // AC9 — the final-vote line.
    const pa = await h.staff(w, ['pariwar_admin']);
    const pending = (await h.get(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/pending`)).json() as { ready_to_freeze: Json[] };
    expect(pending.ready_to_freeze.find((c) => c.claim_case_id === w.claimCaseId)).toMatchObject({ nominee_finding: 'other_nominee_paid' });
    const voted = await h.vote(pa, w);
    expect(voted.statusCode, voted.body).toBeLessThan(300);
    expect(await h.stateOf(w)).toBe('state_trustee_approved');
  });

  it('⭐ a finding after the final vote brings the claim back, and says so', async () => {
    const w = await h.world();
    const op = await h.staff(w, ['helpline_operator']);
    const da = await h.staff(w, ['district_admin']);
    const pa = await h.staff(w, ['pariwar_admin']);
    expect((await h.approve(da, w)).statusCode).toBe(201);
    expect((await h.vote(pa, w)).statusCode).toBeLessThan(300);
    const investigationId = ((await h.raise(op, w)).json() as Json).investigation_id as string;
    expect(await h.stateOf(w)).toBe('state_trustee_approved');
    await h.stepUp(da, h.CONTEXTS.finding);
    const found = await h.find(da, w, investigationId);
    expect(found.json()).toMatchObject({ claims_to_approve_again: [w.claimCaseId] });
    expect(await h.stateOf(w)).toBe('verifier_approved');
    expect(errCode(await h.vote(pa, w))).toBe('cycle_freeze.nominee_name_check_required');
    expect((await h.nameCheck(da, w, { no_account_of_found_person: true })).statusCode).toBe(201);
    expect(errCode(await h.vote(pa, w))).toBe('cycle_freeze.nominee_review_period');
  });

  it('AC3 — who may act: the raiser cannot find; a verifier and a Pariwar Admin cannot raise; another district is refused; the calls are the helpline\'s', async () => {
    const w = await h.world();
    const da = await h.staff(w, ['district_admin']);
    for (const roles of [['verifier'], ['pariwar_admin'], ['trustee_panel']] as const) {
      const res = await h.raise(await h.staff(w, roles), w);
      expect(res.statusCode, roles[0]).toBe(403);
      expect(errCode(res), roles[0]).toBe('authz.forbidden');
    }
    const elsewhere = await h.staff(w, ['district_admin'], 'D-another');
    expect(errCode(await h.raise(elsewhere, w))).toBe('authz.forbidden');

    const raised = await h.raise(da, w);
    expect(raised.statusCode, raised.body).toBe(201);
    const investigationId = (raised.json() as Json).investigation_id as string;
    await h.stepUp(da, h.CONTEXTS.finding);
    expect(errCode(await h.find(da, w, investigationId))).toBe('nominee_investigation.finder_is_raiser');
    expect(h.audits('admin_claim.nominee_step_rejected', w).map((e) => (e.context as Json).reason)).toEqual(['finder_is_raiser']);
    // The district's only District Admin raised it ⇒ the wait names the Super Admin.
    expect(errOf(await h.approve(da, w))).toMatchObject({ details: { waits_on: 'super_admin' } });
    const sa = await h.staff(w, ['super_admin']);
    await h.stepUp(sa, h.CONTEXTS.finding);
    expect((await h.find(sa, w, investigationId)).statusCode).toBe(201);

    const person = { investigation_id: investigationId, person_id: w.versions[0] };
    for (const act of ['told', 'review-asked']) expect(errCode(await h.inv(da, w, act, person)), act).toBe('authz.forbidden');
    expect((await h.get(da, `${h.claimUrl(w)}/nominee-investigation/helpline`)).statusCode).toBe(403);
    // A trustee's act: a derived super_admin holds the key and is refused by the domain.
    const op = await h.staff(w, ['helpline_operator']);
    expect((await h.inv(op, w, 'told', person)).statusCode).toBe(201);
    expect((await h.inv(op, w, 'review-asked', person)).statusCode).toBe(201);
    await h.stepUp(sa, h.CONTEXTS.review);
    expect(errCode(await h.inv(sa, w, 'review', { ...person, decision: 'upheld', note: 'n' }))).toBe('nominee_investigation.not_trustee');
  });

  it('a note of invisible characters is a missing note (400); another Pariwar\'s claim is not found', async () => {
    const w = await h.world();
    const op = await h.staff(w, ['helpline_operator']);
    const blank = await h.raise(op, w, 1, { note: String.fromCharCode(0x200b, 0x2060) });
    expect(blank.statusCode).toBe(400);
    expect(errCode(blank)).toBe('nominee_investigation.missing_note');
    const other = await h.world();
    const res = await h.post(op, `/api/v1/p/${w.pariwarId}/admin/claims/${other.claimCaseId}/nominee-investigation/raise`, { step_id: randomUUID(), nominee_version_id: other.versions[0]!, note: 'n' });
    expect(res.statusCode).toBeGreaterThanOrEqual(403);
    expect(res.statusCode).toBeLessThan(405);
    expect((await h.td.pool.query('SELECT 1 FROM claim_nominee_investigation_steps WHERE claim_case_id = $1', [other.claimCaseId])).rowCount).toBe(0);
  });

  it('⭐ AC9 / AC12 — each reader gets what they need, and ⛔ name, number, note or spoken line is in an event, an audit or a write\'s answer', async () => {
    const w = await h.world();
    const op = await h.staff(w, ['helpline_operator']);
    const da = await h.staff(w, ['district_admin']);
    const trustee = await h.staff(w, ['trustee_panel']);
    const verifier = await h.staff(w, ['verifier']);
    await h.foundAndUpheld(w, { op, da, trustee });

    const console_ = await h.view(da, w);
    expect(console_.investigations[0]!.steps.map((s) => s.note)).toEqual([
      { state: 'readable', value: 'ZZ-RAISE-NOTE' }, { state: 'readable', value: 'ZZ-FINDING-NOTE' }, null, null, { state: 'readable', value: 'ZZ-REVIEW-NOTE' },
    ]);
    expect(console_.investigations[0]!.people[0]).toMatchObject({ review: 'upheld', mobile: null, name: { value: NAMES[0] } });

    for (const [who, res] of [['verifier', await h.view(verifier, w)], ['helpline', await h.view(op, w, '/helpline')]] as const) {
      expect(res.investigations[0]!.steps.filter((s) => s.note !== null).map((s) => s.note!.state), who).toEqual(['withheld', 'withheld', 'withheld']);
      expect(JSON.stringify(res), who).not.toMatch(/ZZ-(RAISE|FINDING|REVIEW)-NOTE/);
    }
    const verifierView = await h.view(verifier, w);
    expect(verifierView.investigations[0]!.told_reason).toEqual({ state: 'withheld' });
    const helpline = await h.view(op, w, '/helpline');
    expect(helpline.investigations[0]).toMatchObject({ told_reason: { state: 'readable', value: 'ZZ-TOLD-REASON' }, people: [{ mobile: { state: 'readable', value: MOBILES[0] } }] });
    expect(helpline).toMatchObject({ may_tell_the_other: true, nobody_left: false, wait: null });
    // ⭐ H2 — the number of the nominee who is now to be told, and nobody else's in the standing list.
    expect(helpline.standing.map((x) => [x.found, x.mobile])).toEqual([[true, null], [false, { state: 'readable', value: MOBILES[1] }]]);
    const page = await h.view(trustee, w, '/trustee');
    expect(page.investigations[0]!.steps[1]!.note).toEqual({ state: 'readable', value: 'ZZ-FINDING-NOTE' });
    expect(page.investigations[0]!.people[0]!.mobile).toBeNull();
    // AC9 — the trustee's page under the key alone (a derived `super_admin`) shows ⛔ a note.
    const sa = await h.staff(w, ['super_admin']);
    const saPage = await h.view(sa, w, '/trustee');
    expect(saPage.investigations[0]!.steps.filter((s) => s.note !== null).map((s) => s.note!.state)).toEqual(['withheld', 'withheld', 'withheld']);
    expect(JSON.stringify(saPage)).not.toMatch(/ZZ-(RAISE|FINDING|REVIEW)-NOTE/);

    const events = (await h.td.pool.query<{ p: string }>('SELECT payload::text AS p FROM events_log WHERE stream_id = $1', [w.claimCaseId])).rows.map((r) => r.p).join('\n');
    const audits = JSON.stringify(h.td.auditSink.events);
    for (const secret of ['ZZ-RAISE-NOTE', 'ZZ-FINDING-NOTE', 'ZZ-REVIEW-NOTE', 'ZZ-TOLD-REASON', NAMES[0], MOBILES[0].slice(3), MOBILES[1].slice(3)]) {
      expect(events, secret).not.toContain(secret);
      expect(audits, secret).not.toContain(secret);
    }
    const raw = (await h.td.pool.query<{ r: string }>('SELECT row_to_json(s)::text AS r FROM claim_nominee_investigation_steps s WHERE claim_case_id = $1', [w.claimCaseId])).rows.map((r) => r.r).join('\n');
    expect(raw).not.toContain('ZZ-');
  });

  it('AC9 — each work-list shows an office its own work, and a District Admin only their district', async () => {
    const w = await h.world();
    const op = await h.staff(w, ['helpline_operator']);
    const da = await h.staff(w, ['district_admin']);
    const elsewhere = await h.staff(w, ['district_admin'], 'D-another');
    const trustee = await h.staff(w, ['trustee_panel']);
    const kinds = async (a: Parameters<typeof h.get>[0]) => {
      const res = await h.get(a, `/api/v1/p/${w.pariwarId}/admin/nominee-work`);
      expect(res.statusCode, res.body).toBe(200);
      return (res.json() as { items: { kind: string }[] }).items.map((i) => i.kind);
    };
    const investigationId = ((await h.raise(op, w)).json() as Json).investigation_id as string;
    // A page has a limit: a smaller one says that something was left out, and a bad one is refused.
    const workUrl = `/api/v1/p/${w.pariwarId}/admin/nominee-work`;
    expect((await h.raise(op, w, 2)).statusCode).toBe(201);
    // ⭐ Two doubts on ONE claim are one row: its panel holds both.
    expect((await h.get(da, workUrl)).json()).toMatchObject({ items: [{ kind: 'decide' }], truncated: false });
    expect(await kinds(da)).toEqual(['decide']);
    expect((await h.get(da, `${workUrl}?limit=0`)).statusCode).toBe(400);
    const second = (await h.view(da, w)).investigations.find((i) => i.raised_person_id === w.versions[1])!;
    await h.stepUp(da, h.CONTEXTS.finding);
    expect((await h.find(da, w, second.investigation_id, { outcome: 'not_took_part', finding_id: undefined, told_reason: undefined })).statusCode).toBe(201);
    expect([await kinds(da), await kinds(elsewhere), await kinds(op), await kinds(trustee)]).toEqual([['decide'], [], [], []]);
    await h.stepUp(da, h.CONTEXTS.finding);
    await h.find(da, w, investigationId);
    expect([await kinds(da), await kinds(op)]).toEqual([[], ['tell']]);
    // A page has a limit: a smaller one says that something was left out. Somebody with two offices has two rows once a second doubt opens.
    const both = await h.staff(w, ['helpline_operator', 'district_admin']);
    expect((await h.raise(op, w, 2)).statusCode).toBe(201);
    expect((await h.get(both, `${workUrl}?limit=1`)).json()).toMatchObject({ items: [{}], truncated: true });
    const third = (await h.view(da, w)).investigations.find((i) => i.outcome === 'open')!;
    await h.stepUp(da, h.CONTEXTS.finding);
    expect((await h.find(da, w, third.investigation_id, { outcome: 'not_took_part', finding_id: undefined, told_reason: undefined })).statusCode).toBe(201);
    const person = { investigation_id: investigationId, person_id: w.versions[0] };
    await h.inv(op, w, 'told', person);
    await h.inv(op, w, 'review-asked', person);
    expect([await kinds(op), await kinds(trustee)]).toEqual([[], ['review']]);
    const verifier = await h.staff(w, ['verifier']);
    expect((await h.get(verifier, `/api/v1/p/${w.pariwarId}/admin/nominee-work`)).statusCode).toBe(403);
  });

  it('⭐ Story 6.45 (`2026-12-29-717` B) — on a REFUSED request: the District Admin of its district finds it on the list and answers; the raiser is refused; another district sees ⛔', async () => {
    const w = await h.world();
    const raiser = await h.staff(w, ['district_admin']);
    const da = await h.staff(w, ['district_admin']);
    const elsewhere = await h.staff(w, ['district_admin'], 'D-another');
    const investigationId = ((await h.raise(raiser, w)).json() as Json).investigation_id as string;
    await h.stepUp(da, h.CONTEXTS.finding);
    expect((await h.find(da, w, investigationId)).statusCode).toBe(201);
    const refuse = async (on: typeof w) => {
      const res = await h.post(da, `${h.claimUrl(on)}/verifier-decision`, { outcome: 'denied', reason_code: 'concealment_flag_uphold', rationale: 'Not shown to anybody.' });
      expect(res.statusCode, res.body).toBeLessThan(300);
    };
    await refuse(w);
    // Declared again (a later entry), and a second request filed by that nominee: nobody has said whether they are the person found.
    const later = await h.declareAgain(w);
    const second = { ...w, claimCaseId: await h.anotherClaim(w, { accountsOnly: true }) };
    await refuse(second);
    expect(await h.stateOf(second)).toBe('denied');

    const listed = async (a: typeof da) => {
      const res = await h.get(a, `/api/v1/p/${w.pariwarId}/admin/nominee-work`);
      expect(res.statusCode, res.body).toBe(200);
      return (res.json() as { items: Json[] }).items.map((i) => [i.kind, i.claim_case_id, i.claim_state, i.not_yours]);
    };
    expect(await listed(da)).toEqual([['identify', second.claimCaseId, 'denied', false]]);
    expect(await listed(raiser)).toEqual([['identify', second.claimCaseId, 'denied', true]]);
    expect(await listed(elsewhere)).toEqual([]);

    const body = { investigation_id: investigationId, nominee_version_id: later, answer: 'different_person', note: 'ZZ-ANSWER-NOTE' };
    await h.stepUp(raiser, h.CONTEXTS.finding);
    expect(errCode(await h.inv(raiser, second, 'answer', body))).toBe('nominee_investigation.answerer_is_raiser');
    await h.stepUp(da, h.CONTEXTS.finding);
    // Every other act on it stays shut.
    expect(errCode(await h.raise(da, second, 1, { nominee_version_id: later }))).toBe('nominee_investigation.claim_not_in_window');
    const answered = await h.inv(da, second, 'answer', body);
    expect(answered.statusCode, answered.body).toBe(201);
    expect(answered.json()).toMatchObject({ step: 'version_different_person', claims_to_approve_again: [], replayed: false });
    expect(await h.stateOf(second)).toBe('denied');
    expect([await listed(da), await listed(raiser)]).toEqual([[], []]);
  });
});
