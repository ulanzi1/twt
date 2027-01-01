// Story 6.22c, Part B — payment on proof of succession over HTTP (AC10–AC13; `2026-12-25-649` Q4, `2026-12-26-651` Q1 (b)). The rules' own legs
// (races, each conjunct, the voided yes) are the domain specs'. Live DB.

import { randomUUID } from 'node:crypto';

import { encryption, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { deleteClaimPapersAfterErasure } from '../../../src/modules/claims/claim-paper-erasure.js';
import { FILE_REFUSED_MESSAGE } from '../../../src/lib/scan-upload.js';
import { expectScannedBeforeStored, saidBy, withScan } from '../_safety-scan.js';
import { hasDatabase } from '../_setup.js';
import { createNomineeFindingHarness, errCode, errOf, type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

const RELATIVE = { name: 'Zzrelative Prasad', mobile: '+919812309999', address: 'ZZ-Ward 4, Patna', relationship: 'brother' };

function multipart(bytes: Buffer, contentType: string): { body: Buffer; ct: string } {
  const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
  const head = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="paper.pdf"\r\nContent-Type: ${contentType}\r\n\r\n`);
  return { body: Buffer.concat([head, bytes, Buffer.from(`\r\n--${boundary}--\r\n`)]), ct: `multipart/form-data; boundary=${boundary}` };
}

describe.skipIf(!hasDatabase)('Story 6.22c — the succession routes (live DB)', { timeout: 60000 }, () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
  });
  afterAll(async () => {
    await h.close();
  });

  const url = (w: World) => `${h.claimUrl(w)}/succession`;
  const record = (a: Staff, w: World, over: Json = {}) => h.post(a, url(w), { succession_claim_id: randomUUID(), ...RELATIVE, not_a_person_found: true, ...over });
  const upload = (a: Staff, w: World, sid: string, bytes = '%PDF-1.4 one', type = 'application/pdf', proofId = randomUUID()) => {
    const { body, ct } = multipart(Buffer.from(bytes), type);
    return a.client.inject({ method: 'POST', url: `${url(w)}/${sid}/papers?proof_id=${proofId}`, payload: body, headers: { 'content-type': ct } });
  };
  const act = (a: Staff, w: World, sid: string, what: string, payload: Json = { note: 'ZZ-DECISION-NOTE' }) => h.post(a, `${url(w)}/${sid}/${what}`, payload);
  const list = async (a: Staff, w: World) => {
    const res = await h.get(a, url(w));
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as { can_record: boolean; can_decide: boolean; viewer_had_a_part: boolean; people: (Json & { papers: Json[] })[] };
  };
  const people = async (w: World) => ({ op: await h.staff(w, ['helpline_operator']), da: await h.staff(w, ['district_admin']), trustee: await h.staff(w, ['trustee_panel']) });

  it('⭐ the dead end has a name; a relative is recorded with two papers, agreed to by ANOTHER trustee, and the claim is approved to them alone', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    expect(errCode(await record(op, w))).toBe('succession.honest_nominee_stands');
    await h.foundAndUpheld(w, { op, da, trustee });
    expect(errOf(await h.approve(da, w))).toMatchObject({
      code: 'verifier_decision.nominee_determination_required',
      message: 'No nominee is left who can be paid. The helpline can record a person who proves succession.',
      details: { reason: 'no_honest_nominee', review: null },
    });
    expect(await h.view(op, w, '/helpline')).toMatchObject({ nobody_left: true, may_tell_the_other: false });

    const sid = randomUUID();
    const recorded = await record(op, w, { succession_claim_id: sid });
    expect(recorded.statusCode, recorded.body).toBe(201);
    expect((await record(op, w, { succession_claim_id: sid })).statusCode).toBe(200);
    expect(errCode(await record(op, w, { not_a_person_found: false }))).toBe('succession.not_confirmed');

    // AC11 — a later paper never replaces an earlier one; AC12 — opening one is an audit line.
    const one = await upload(op, w, sid, '%PDF-1.4 one');
    const two = await upload(op, w, sid, '%PDF-1.4 two');
    expect([one.statusCode, two.statusCode], one.body).toEqual([201, 201]);
    expect((await upload(op, w, sid, 'x', 'text/plain')).statusCode).toBe(415);
    const other = await h.staff(w, ['trustee_panel']);
    const page = await list(other, w);
    expect(page).toMatchObject({ can_decide: true, viewer_had_a_part: false, can_record: false });
    expect(page.people[0]!.papers).toHaveLength(2);
    const urls = [];
    for (const p of page.people[0]!.papers) {
      const res = await h.get(other, `${url(w)}/papers/${String(p.proof_id)}`);
      expect(res.statusCode, res.body).toBe(200);
      urls.push((res.json() as { signed_url: string }).signed_url);
    }
    expect(new Set(urls).size).toBe(2);
    expect(h.audits('admin_claim.succession_paper_read', w)).toHaveLength(2);
    expect((await h.get(op, `${url(w)}/papers/${String(page.people[0]!.papers[0]!.proof_id)}`)).statusCode).toBe(403);
    // ⛔ The key alone: a derived `super_admin` may see that a paper exists, and ⛔ open it (AC9).
    const reader = await h.staff(w, ['super_admin']);
    const refusedPaper = await h.get(reader, `${url(w)}/papers/${String(page.people[0]!.papers[0]!.proof_id)}`);
    expect([refusedPaper.statusCode, errCode(refusedPaper)]).toEqual([403, 'succession.not_trustee']);
    expect(h.audits('admin_claim.succession_paper_read', w)).toHaveLength(2);
    // The refused upload above left its line.
    expect(h.audits('admin_claim.succession_paper_rejected', w).map((e) => (e.context as Json).reason)).toContain('unsupported_media_type');

    // Who may say yes: ⛔ without a step-up, ⛔ the trustee who decided the review, ⛔ a derived super_admin.
    expect((await act(other, w, sid, 'authorise')).statusCode).toBe(403);
    expect(await list(trustee, w)).toMatchObject({ can_decide: false, viewer_had_a_part: true });
    await h.stepUp(trustee, h.CONTEXTS.succession);
    expect(errCode(await act(trustee, w, sid, 'authorise'))).toBe('succession.trustee_had_a_part');
    const sa = await h.staff(w, ['super_admin']);
    await h.stepUp(sa, h.CONTEXTS.succession);
    expect(errCode(await act(sa, w, sid, 'authorise'))).toBe('succession.not_trustee');
    await h.stepUp(other, h.CONTEXTS.succession);
    const yes = await act(other, w, sid, 'authorise');
    expect(yes.statusCode, yes.body).toBe(201);

    // G13 — the claimant is COPIED from the record; then both accounts are checked against that one person.
    expect(((await h.get(op, `${h.claimUrl(w)}/contact`)).json() as Json).claimantMustBeAuthorisedPerson).toBe(true);
    await h.stepUp(op, 'claim_file');
    const typed = await h.post(op, `${h.claimUrl(w)}/contact`, { locale: 'hi', claimant: { name: 'Somebody Else', mobile: '+919800000001', address: 'x' }, agreed: true });
    expect([typed.statusCode, errCode(typed)], typed.body).toEqual([400, 'claim_contact.nominee_set_mismatch']);
    const contact = await h.post(op, `${h.claimUrl(w)}/contact`, { locale: 'hi', claimantIsAuthorisedPerson: true, agreed: true });
    expect(contact.statusCode, contact.body).toBe(201);
    expect(((await h.get(op, `${h.claimUrl(w)}/contact/details`)).json() as Json).claimant).toEqual({ name: RELATIVE.name, mobile: RELATIVE.mobile, address: RELATIVE.address });

    expect(await h.readNameCheck(da, w)).toMatchObject({ only_person_to_pay: { kind: 'successor', name: { state: 'readable', value: RELATIVE.name } }, declaration_status: 'succession' });
    expect((await h.nameCheck(da, w, { no_account_of_found_person: true })).statusCode).toBe(201);
    const approved = await h.approve(da, w);
    expect(approved.statusCode, approved.body).toBe(201);
    const pa = await h.staff(w, ['pariwar_admin']);
    const pending = (await h.get(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/pending`)).json() as { ready_to_freeze: Json[] };
    expect(pending.ready_to_freeze.find((c) => c.claim_case_id === w.claimCaseId)).toMatchObject({ nominee_finding: 'successor_paid' });
    expect((await h.vote(pa, w)).statusCode).toBeLessThan(300);

    // Taken back after the vote ⇒ the claim is stepped back, and says who must approve again.
    const back = await act(other, w, sid, 'withdraw');
    expect(back.json()).toMatchObject({ status: 'withdrawn', claims_to_approve_again: [w.claimCaseId] });
    expect(await h.stateOf(w)).toBe('verifier_approved');
    expect(errCode(await act(other, w, sid, 'authorise'))).toMatch(/^succession\./);

    // AC12 — ⛔ personal detail in an event, an audit or the stored rows.
    const events = (await h.td.pool.query<{ p: string }>('SELECT payload::text AS p FROM events_log WHERE stream_id = $1', [w.claimCaseId])).rows.map((r) => r.p).join('\n');
    const audits = JSON.stringify(h.td.auditSink.events);
    const rows = (
      await h.td.pool.query<{ r: string }>(
        `SELECT row_to_json(s)::text AS r FROM claim_succession_claims s WHERE claim_case_id = $1
         UNION ALL SELECT row_to_json(p)::text FROM claim_succession_proofs p WHERE claim_case_id = $1`,
        [w.claimCaseId],
      )
    ).rows.map((r) => r.r).join('\n');
    for (const secret of [RELATIVE.name, '9812309999', RELATIVE.address, 'ZZ-DECISION-NOTE', '/succession/']) {
      for (const [where, text] of [['events', events], ['audits', audits], ['rows', rows]] as const) expect(text, `${secret} in ${where}`).not.toContain(secret);
    }
  });

  it('two relatives: the yes waits until one gives way; a no needs its sentence, which the helpline reads while the trustee\'s note stays withheld', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    await h.foundAndUpheld(w, { op, da, trustee });
    const other = await h.staff(w, ['trustee_panel']);
    const [a, b] = [randomUUID(), randomUUID()];
    expect((await record(op, w, { succession_claim_id: a })).statusCode).toBe(201);
    expect((await record(op, w, { succession_claim_id: b, name: 'Zzsecond Prasad', relationship: 'sister' })).statusCode).toBe(201);
    for (const sid of [a, b]) expect((await upload(op, w, sid)).statusCode).toBe(201);
    await h.stepUp(other, h.CONTEXTS.succession);
    expect(errCode(await act(other, w, a, 'authorise'))).toBe('succession.relatives_disagree');
    const gave = await act(op, w, b, 'gives-way', { to_succession_claim_id: a, basis: 'agrees', note: 'ZZ-GIVES-WAY' });
    expect(gave.statusCode, gave.body).toBe(201);

    expect((await act(other, w, a, 'decline', { note: 'ZZ-DECISION-NOTE' })).statusCode).toBe(400);
    const no = await act(other, w, a, 'decline', { note: 'ZZ-DECISION-NOTE', told_missing: 'ZZ-WHAT-WAS-MISSING' });
    expect(no.statusCode, no.body).toBe(201);
    const seen = await list(op, w);
    expect(seen.people.find((p) => p.succession_claim_id === a)).toMatchObject({ status: 'declined', decision: { note: { state: 'withheld' }, told_missing: { state: 'readable', value: 'ZZ-WHAT-WAS-MISSING' } } });
    expect(JSON.stringify(seen)).not.toContain('ZZ-DECISION-NOTE');
    expect((await list(other, w)).people.find((p) => p.succession_claim_id === a)).toMatchObject({ decision: { note: { state: 'readable', value: 'ZZ-DECISION-NOTE' } } });
    // AC9 — the helpline's own notes go only to those who decide, too.
    expect(seen.people.find((p) => p.succession_claim_id === b)).toMatchObject({ gives_way: { note: { state: 'withheld' } } });
    expect(JSON.stringify(seen)).not.toContain('ZZ-GIVES-WAY');
    // Declined ⇒ the same person may come again with more papers.
    expect((await record(op, w)).statusCode).toBe(201);
  });

  it('⭐ another Pariwar’s staff reach ⛔ nothing on any succession route', async () => {
    const w = await h.world(1);
    const mine = await people(w);
    await h.foundAndUpheld(w, mine);
    const sid = randomUUID();
    expect((await record(mine.op, w, { succession_claim_id: sid })).statusCode).toBe(201);
    expect((await upload(mine.op, w, sid)).statusCode).toBe(201);
    const proof = (await h.td.pool.query<{ p: string }>('SELECT proof_id::text AS p FROM claim_succession_proofs WHERE claim_case_id = $1', [w.claimCaseId])).rows[0]!.p;

    const elsewhere = await h.world(1);
    const op = await h.staff(elsewhere, ['helpline_operator']);
    const trustee = await h.staff(elsewhere, ['trustee_panel']);
    await h.stepUp(trustee, h.CONTEXTS.succession);
    // Their OWN Pariwar's path naming this claim, and this Pariwar's path itself.
    const theirPath = `/api/v1/p/${elsewhere.pariwarId}/admin/claims/${w.claimCaseId}/succession`;
    const tries = [
      await h.get(op, theirPath),
      await h.get(op, url(w)),
      await h.post(op, theirPath, { succession_claim_id: randomUUID(), ...RELATIVE, not_a_person_found: true }),
      await h.post(op, `${theirPath}/${sid}/gives-way`, { to_succession_claim_id: sid, basis: 'agrees', note: 'n' }),
      await h.get(trustee, `${theirPath}/papers/${proof}`),
      await h.post(trustee, `${theirPath}/${sid}/authorise`, { note: 'n' }),
      await h.post(trustee, `${theirPath}/${sid}/decline`, { note: 'n', told_missing: 'n' }),
      await h.post(trustee, `${theirPath}/${sid}/withdraw`, { note: 'n' }),
    ];
    for (const res of tries) {
      expect(res.statusCode, res.body).toBeGreaterThanOrEqual(403);
      expect(res.statusCode, res.body).toBeLessThanOrEqual(409);
      expect(res.body).not.toContain(RELATIVE.name);
    }
    const rows = (await h.td.pool.query<{ s: string }>('SELECT status AS s FROM claim_succession_claims WHERE claim_case_id = $1', [w.claimCaseId])).rows;
    expect(rows).toEqual([{ s: 'recorded' }]);
  });

  it('⭐ Story 7.23 — the safety scan stands between a succession paper and the store', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    await h.foundAndUpheld(w, { op, da, trustee });
    const sid = randomUUID();
    expect((await record(op, w, { succession_claim_id: sid })).statusCode).toBe(201);
    const proofId = randomUUID();
    await expectScannedBeforeStored({
      deps: h.deps,
      auditSink: h.td.auditSink,
      store: h.td.claimDocumentStorage,
      send: () => saidBy(upload(op, w, sid, '%PDF-1.4 one', 'application/pdf', proofId)),
      traces: async () => (await h.td.pool.query('SELECT 1 FROM claim_succession_proofs WHERE proof_id = $1', [proofId])).rowCount,
      refused: { status: 400, code: 'succession.file_refused', message: FILE_REFUSED_MESSAGE },
      at: `claim:${w.claimCaseId}:upload:succession_paper`,
      clean: 201,
    });
    // Its own line for a refused paper is written too.
    expect(h.audits('admin_claim.succession_paper_rejected', w).map((e) => (e.context as Json).reason)).toEqual([
      ...new Array<string>(3).fill('succession.file_refused'), ...new Array<string>(2).fill('upload.scanner_unavailable'),
    ]);
  });

  it('⭐ Story 7.23 — a paper already on file answers as the replay while the scanner is down; one that cannot be recorded is refused unscanned', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    await h.foundAndUpheld(w, { op, da, trustee });
    const sid = randomUUID();
    expect((await record(op, w, { succession_claim_id: sid })).statusCode).toBe(201);
    const proofId = randomUUID();
    expect((await upload(op, w, sid, '%PDF-1.4 one', 'application/pdf', proofId)).statusCode).toBe(201);
    const scan = vi.fn(() => Promise.reject(new Error('connect ECONNREFUSED')));
    const [again, nobody] = await withScan(h.deps, scan, async () => [
      await upload(op, w, sid, '%PDF-1.4 one', 'application/pdf', proofId),
      await upload(op, w, randomUUID()),
    ] as const);
    expect([again.statusCode, again.json()]).toEqual([200, { proof_id: proofId, replayed: true }]);
    expect(nobody.statusCode, nobody.body).toBe(404);
    expect(scan).not.toHaveBeenCalled();
  });

  it('a person answered while the paper is scanned: the write refuses, and the object it stored is deleted', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    await h.foundAndUpheld(w, { op, da, trustee });
    const other = await h.staff(w, ['trustee_panel']);
    const sid = randomUUID();
    expect((await record(op, w, { succession_claim_id: sid })).statusCode).toBe(201);
    expect((await upload(op, w, sid)).statusCode).toBe(201);
    await h.stepUp(other, h.CONTEXTS.succession);
    const before = h.td.claimDocumentStorage.store.size;
    const put = vi.spyOn(h.td.claimDocumentStorage, 'put');
    // The check before the scan passes; the trustee's no lands while the file is being looked into.
    const scan = async () => {
      const no = await act(other, w, sid, 'decline', { note: 'ZZ-DECISION-NOTE', told_missing: 'ZZ-WHAT-WAS-MISSING' });
      expect(no.statusCode, no.body).toBe(201);
      return { outcome: 'clean' } as const;
    };
    try {
      const res = await withScan(h.deps, scan, () => upload(op, w, sid, '%PDF-1.4 two'));
      expect(errCode(res), res.body).toBe('succession.not_waiting');
      expect(put).toHaveBeenCalledTimes(1);
      expect(h.td.claimDocumentStorage.store.size).toBe(before);
    } finally {
      put.mockRestore();
    }
  });

  it('a District Admin can neither record nor decide; a paper refused leaves ⛔ object behind', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    await h.foundAndUpheld(w, { op, da, trustee });
    expect(errCode(await record(da, w))).toBe('authz.forbidden');
    expect((await h.get(da, url(w))).statusCode).toBe(403);
    const before = h.td.claimDocumentStorage.store.size;
    const res = await upload(op, w, randomUUID());
    expect(res.statusCode, res.body).toBe(404);
    expect(h.td.claimDocumentStorage.store.size).toBe(before);
  });

  it('AC12 — after an erasure the papers\' objects are deleted from the keys `anonymizeMember` returns', async () => {
    const w = await h.world(1);
    const { op, da, trustee } = await people(w);
    await h.foundAndUpheld(w, { op, da, trustee });
    const sid = randomUUID();
    await record(op, w, { succession_claim_id: sid });
    await upload(op, w, sid);
    const keys = (await h.td.pool.query<{ k: string }>('SELECT object_key_ciphertext AS k FROM claim_succession_proofs WHERE claim_case_id = $1', [w.claimCaseId])).rows.map((r) => r.k);
    const mine = () => [...h.td.claimDocumentStorage.store.keys()].filter((k) => k.includes(w.claimCaseId));
    expect([keys.length, mine().length]).toEqual([1, 1]);
    const errors: unknown[] = [];
    const log = { error: (o: unknown) => errors.push(o) } as never;
    await deleteClaimPapersAfterErasure(h.deps, log, w.pariwarId, encryption.CLAIM_SUCCESSION_FIELD_CLASS, [memberDomain.ANONYMIZED_SENTINEL, ...keys]);
    expect(mine()).toEqual([]);
    expect(errors).toHaveLength(1); // the unreadable key is logged, and does ⛔ stop the next
  });
});
