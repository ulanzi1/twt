// Story 13.9 — the draft's commands and reads, live, as `twt_app` under the Pariwar's scope. Per-test ROLLBACK.
// The races are in `concurrency.spec.ts`; the jobs' statements, under the jobs login's exact privileges, in `jobs.spec.ts`.

import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { summariseBroughtIn } from '../../../src/attribution-code/brought-in.js';
import { fieldWorkerNoticeId as toNoticeId, type FieldWorkerId, type MemberId, type RegistrationDraftId } from '../../../src/ids/index.js';
import { countAttributedForCode, pageAttributedForCode } from '../../../src/member-attribution/index.js';
import * as drafts from '../../../src/registration-draft/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedCode } from '../attribution-code/_fixtures.js';
import { caught } from '../field-worker/_fixtures.js';
import { enterAppScope, PARIWAR_A as P, PARIWAR_B, seedMemberPosting, seedRoleGrant } from '../_helpers.js';
import { activeWorker, ageDraft, asOwner, crypto, draftRow, newNumber, recordCode, save, signedInPerson, start, stop, textIs } from './_fixtures.js';

const nobody = () => Promise.resolve(null);

describe.skipIf(!hasDatabase)('registration drafts (per-test ROLLBACK)', { timeout: 30_000 }, () => {
  setupLiveDb();
  let worker: FieldWorkerId;
  // Districts nobody else's parallel test grants an officer in.
  let district: string;

  beforeEach(async () => {
    const { client } = getTx();
    district = `District ${randomUUID()}`;
    worker = await activeWorker(client, P, { district });
    await enterAppScope(client, P);
  });

  const c = () => getTx().client;
  const own = (draftId: RegistrationDraftId, fieldWorkerId = worker) => ({ pariwarId: P, fieldWorkerId, draftId });
  const person = (memberId: MemberId) => ({ pariwarId: P, memberId });
  const officer = (role: 'district_admin' | 'pariwar_admin', where = district) =>
    asOwner(c(), () =>
      seedRoleGrant(getTx().tx, P, role === 'district_admin' ? { role, scopeDimension: 'district', scopeValue: where } : { role, scopeDimension: 'pariwar', scopeValue: P }),
    );
  /** The Pariwar is shared with other spec files: take away its Pariwar Admins inside this transaction. */
  const noPariwarAdmins = () => asOwner(c(), () => c().query(`DELETE FROM role_grants WHERE pariwar_id = $1 AND role = 'pariwar_admin'`, [P]));

  describe('starting (AC1, AC2)', () => {
    it('makes one draft that ends exactly 30 days later, and one text that is due', async () => {
      const { plan, draft } = await start(c(), P, worker);
      expect(plan).toBe('create');
      expect(draft.expiresAt.getTime() - draft.startedAt.getTime()).toBe(30 * 86_400_000);
      expect(draft.sections).toEqual({ details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false });
      const sends = await c().query('SELECT outcome, field_worker_id FROM registration_draft_sms_sends WHERE draft_id = $1', [draft.draftId]);
      expect(sends.rows).toEqual([{ outcome: 'due', field_worker_id: worker }]);
    });

    it('answers a repeat with the same draft: no second text, no date moved, also after the person signed in and also at a cap', async () => {
      const first = await start(c(), P, worker);
      await signedInPerson(c(), P, first.number);
      for (let n = 1; n < drafts.REGISTRATION_DRAFTS_PER_DAY; n += 1) await start(c(), P, worker);
      const again = await start(c(), P, worker, { number: first.number, name: 'Another Name', heldByMember: true });
      expect(again.plan).toBe('existing');
      expect(again.draft).toEqual(first.draft);
      const sends = await c().query('SELECT 1 FROM registration_draft_sms_sends WHERE draft_id = $1', [first.draft.draftId]);
      expect(sends.rowCount).toBe(1);
    });

    it('gives ONE refusal for a member’s number, a worker’s, another worker’s draft (stopped or not) and an accepted draft', async () => {
      const other = await activeWorker(c(), P);
      const live = await start(c(), P, other);
      const stopped = await start(c(), P, other);
      await textIs(c(), stopped.draft.draftId, 'accepted');
      expect(await stop(c(), own(stopped.draft.draftId, other))).toBe('keep_bare');
      const accepted = await start(c(), P, worker);
      await drafts.acceptRegistrationDraft(c(), person(await signedInPerson(c(), P, accepted.number)));

      const refusals = [
        await caught(() => start(c(), P, worker, { heldByMember: true })),
        await caught(() => start(c(), P, worker, { heldByWorker: true })),
        await caught(() => start(c(), P, worker, { number: live.number })),
        await caught(() => start(c(), P, worker, { number: stopped.number })),
        await caught(() => start(c(), P, worker, { number: accepted.number, heldByMember: true })),
      ];
      for (const r of refusals) {
        expect(r).toBeInstanceOf(drafts.RegistrationDraftNumberUnavailableError);
        expect((r as Error).message).toBe('');
      }
    });

    it('refuses a worker at the daily cap BEFORE looking at the number: a held and a free number answer the same', async () => {
      for (let n = 0; n < drafts.REGISTRATION_DRAFTS_PER_DAY; n += 1) await start(c(), P, worker);
      expect(await caught(() => start(c(), P, worker))).toBeInstanceOf(drafts.RegistrationDraftLimitReachedError);
      expect(await caught(() => start(c(), P, worker, { heldByMember: true }))).toBeInstanceOf(drafts.RegistrationDraftLimitReachedError);
    });

    it('counts the daily cap from the texts, so ending a draft does not give the start back', async () => {
      for (let n = 0; n < drafts.REGISTRATION_DRAFTS_PER_DAY; n += 1) {
        const { draft } = await start(c(), P, worker);
        expect(await stop(c(), own(draft.draftId))).toBe('delete');
      }
      expect(await caught(() => start(c(), P, worker))).toBeInstanceOf(drafts.RegistrationDraftLimitReachedError);
    });

    it('caps the drafts open at once; a stopped one is not counted', async () => {
      const ids: RegistrationDraftId[] = [];
      for (let n = 0; n < drafts.REGISTRATION_DRAFTS_OPEN_AT_ONCE; n += 1) {
        // Yesterday's texts, so the daily cap is not what answers.
        await asOwner(c(), async () => {
          await c().query("SET LOCAL session_replication_role = 'replica'");
          await c().query(`UPDATE registration_draft_sms_sends SET created_at = created_at - interval '25 hours' WHERE field_worker_id = $1`, [worker]);
          await c().query("SET LOCAL session_replication_role = 'origin'");
        });
        ids.push((await start(c(), P, worker)).draft.draftId);
      }
      await asOwner(c(), async () => {
        await c().query("SET LOCAL session_replication_role = 'replica'");
        await c().query(`UPDATE registration_draft_sms_sends SET created_at = created_at - interval '25 hours' WHERE field_worker_id = $1`, [worker]);
        await c().query("SET LOCAL session_replication_role = 'origin'");
      });
      expect(await caught(() => start(c(), P, worker))).toBeInstanceOf(drafts.RegistrationDraftLimitReachedError);
      await textIs(c(), ids[0]!, 'accepted');
      expect(await stop(c(), own(ids[0]!))).toBe('keep_bare');
      expect((await start(c(), P, worker)).plan).toBe('create');
    });

    it.each(['pending_kyc', 'suspended', 'terminated'] as const)('refuses a worker who is %s', async (state) => {
      const w = await activeWorker(c(), P, { state });
      expect(await caught(() => start(c(), P, w))).toBeInstanceOf(drafts.RegistrationDraftWorkerNotActiveError);
    });

    it('replaces an expired draft on the number, anyone’s', async () => {
      const other = await activeWorker(c(), P);
      const old = await start(c(), P, other);
      await ageDraft(c(), old.draft.draftId, 721);
      const next = await start(c(), P, worker, { number: old.number });
      expect(next.plan).toBe('create');
      expect(await draftRow(c(), old.draft.draftId)).toBeNull();
      expect(await draftRow(c(), next.draft.draftId)).not.toBeNull();
    });
  });

  describe('filling it in (AC3)', () => {
    it('replaces a section, says which are filled, and never moves the dates', async () => {
      const { draft } = await start(c(), P, worker);
      const after = await save(c(), own(draft.draftId), 'details', '1980-02-03', 'Asha Kumari');
      expect(after).toEqual({ ...draft, sections: { ...draft.sections, details: true } });
      await save(c(), own(draft.draftId), 'details', '1981-02-03', 'Asha Rani');
      const row = (await draftRow(c(), draft.draftId))!;
      const open = (v: unknown) => drafts.openDraftValue(v as string, { pariwarId: P, draftId: draft.draftId }, crypto);
      expect(await open(row['details_ciphertext'])).toBe('1981-02-03');
      expect(await open(row['person_name_ciphertext'])).toBe('Asha Rani');
      expect(row['expires_at']).toEqual(draft.expiresAt);
    });

    it('answers another worker’s draft, an expired one, a stopped one and one that never was with the same 404', async () => {
      const other = await activeWorker(c(), P);
      const theirs = await start(c(), P, other);
      const expired = await start(c(), P, worker);
      await ageDraft(c(), expired.draft.draftId, 721);
      const stopped = await start(c(), P, worker);
      await textIs(c(), stopped.draft.draftId, 'accepted');
      await stop(c(), own(stopped.draft.draftId));
      for (const id of [theirs.draft.draftId, expired.draft.draftId, stopped.draft.draftId, randomUUID() as RegistrationDraftId]) {
        expect(await caught(() => drafts.checkDraftSave(c(), own(id)))).toBeInstanceOf(drafts.RegistrationDraftNotFoundError);
      }
    });

    it('refuses once the person has continued, and once they have joined although their draft was never decided', async () => {
      const a = await start(c(), P, worker);
      await drafts.acceptRegistrationDraft(c(), person(await signedInPerson(c(), P, a.number)));
      const b = await start(c(), P, worker);
      await signedInPerson(c(), P, b.number, { past: true });
      for (const { draft } of [a, b]) {
        expect(await caught(() => drafts.checkDraftSave(c(), own(draft.draftId)))).toBeInstanceOf(drafts.RegistrationDraftAlreadyAcceptedError);
        expect(await caught(() => drafts.checkDraftStop(c(), own(draft.draftId)))).toBeInstanceOf(drafts.RegistrationDraftAlreadyAcceptedError);
      }
    });

    it('the database itself refuses to change an accepted draft, or any date, worker or number', async () => {
      const { draft, number } = await start(c(), P, worker);
      const change = async (set: string) => {
        await c().query('SAVEPOINT probe');
        const e = await caught(() => asOwner(c(), () => c().query(`UPDATE registration_drafts SET ${set} WHERE draft_id = $1`, [draft.draftId]))).catch(() => null);
        await c().query('ROLLBACK TO SAVEPOINT probe');
        return (e as { code?: string } | null)?.code ?? null;
      };
      for (const set of ["expires_at = expires_at + interval '1 hour', started_at = started_at + interval '1 hour'", "mobile_blind_index = 'other'", `field_worker_id = gen_random_uuid()`]) {
        expect(await change(set), set).toBe('23000');
      }
      expect(await change("designation_ciphertext = 'x'")).toBeNull();
      await drafts.acceptRegistrationDraft(c(), person(await signedInPerson(c(), P, number)));
      expect(await change("designation_ciphertext = 'x'")).toBe('23000');
    });
  });

  describe('stopping and starting again (QE6)', () => {
    it.each([
      ['due', undefined, 'delete'],
      ['rejected_unreachable', undefined, 'delete'],
      ['error', 'exhausted:expired', 'delete'],
      ['skipped_draft_gone', undefined, 'delete'],
      ['attempting', undefined, 'keep_bare'],
      ['accepted', undefined, 'keep_bare'],
      ['error', 'exhausted:outcome_unknown', 'keep_bare'],
    ])('with the text %s %s it is: %s', async (outcome, detail, act) => {
      const { draft } = await start(c(), P, worker);
      await save(c(), own(draft.draftId), 'nominees', '[]');
      if (outcome !== 'due') await textIs(c(), draft.draftId, outcome, detail === undefined ? {} : { detail });
      expect(await stop(c(), own(draft.draftId))).toBe(act);
      const row = await draftRow(c(), draft.draftId);
      if (act === 'delete') expect(row).toBeNull();
      else expect(row).toMatchObject({ person_name_ciphertext: null, nominees_ciphertext: null, field_worker_id: worker });
    });

    it('re-opens the bare row: the name just typed, the same day 30, no second text', async () => {
      const first = await start(c(), P, worker);
      await textIs(c(), first.draft.draftId, 'accepted');
      await stop(c(), own(first.draft.draftId));
      expect(await stop(c(), own(first.draft.draftId))).toBe('none');
      const again = await start(c(), P, worker, { number: first.number, name: 'Typed Again' });
      expect(again.plan).toBe('reopen');
      expect(again.draft).toEqual(first.draft);
      const name = (await draftRow(c(), first.draft.draftId))!['person_name_ciphertext'] as string;
      expect(await drafts.openDraftValue(name, { pariwarId: P, draftId: first.draft.draftId }, crypto)).toBe('Typed Again');
      expect((await c().query('SELECT 1 FROM registration_draft_sms_sends WHERE field_worker_id = $1', [worker])).rowCount).toBe(1);
    });

    it('stopped while the text was being sent, and it never went: starting again makes a new draft with its own text', async () => {
      const first = await start(c(), P, worker);
      await textIs(c(), first.draft.draftId, 'attempting');
      expect(await stop(c(), own(first.draft.draftId))).toBe('keep_bare');
      await textIs(c(), first.draft.draftId, 'skipped_draft_gone');
      const again = await start(c(), P, worker, { number: first.number });
      expect(again.plan).toBe('create');
      expect(again.draft.draftId).not.toBe(first.draft.draftId);
      expect(await draftRow(c(), first.draft.draftId)).toBeNull();
    });

    // `-661`, fourth dated line: the replacement is a NEW start in every respect.
    /** Stopped while the text was being sent, and it never went. */
    async function stoppedUnsent() {
      const first = await start(c(), P, worker);
      await textIs(c(), first.draft.draftId, 'attempting');
      await stop(c(), own(first.draft.draftId));
      await textIs(c(), first.draft.draftId, 'skipped_draft_gone');
      return first;
    }
    const texts = async () => (await c().query('SELECT 1 FROM registration_draft_sms_sends WHERE field_worker_id = $1', [worker])).rowCount;

    it.each([
      ['the person has signed in', { heldByMember: true }],
      ['a field worker has the number', { heldByWorker: true }],
    ])('…but if %s meanwhile, it answers as any held number: no new draft, no new text, the bare row stays', async (_t, held) => {
      const first = await stoppedUnsent();
      expect(await caught(() => start(c(), P, worker, { number: first.number, ...held }))).toBeInstanceOf(drafts.RegistrationDraftNumberUnavailableError);
      expect(await draftRow(c(), first.draft.draftId)).toMatchObject({ person_name_ciphertext: null, field_worker_id: worker });
      expect(await texts()).toBe(1);
    });

    it('…and at the daily cap the limit answers, the same for a held number and a free one', async () => {
      const first = await stoppedUnsent();
      for (let n = 1; n < drafts.REGISTRATION_DRAFTS_PER_DAY; n += 1) await start(c(), P, worker);
      for (const heldByMember of [false, true]) {
        expect(await caught(() => start(c(), P, worker, { number: first.number, heldByMember }))).toBeInstanceOf(drafts.RegistrationDraftLimitReachedError);
      }
      expect(await draftRow(c(), first.draft.draftId)).not.toBeNull();
    });
  });

  describe('the worker’s list (AC4, AC5)', () => {
    it('shows only their own, newest first, a page at a time, with each text’s state while undecided', async () => {
      const other = await activeWorker(c(), P);
      await start(c(), P, other);
      const waiting = await start(c(), P, worker);
      const failed = await start(c(), P, worker);
      await textIs(c(), failed.draft.draftId, 'rejected_invalid_number');
      const unsure = await start(c(), P, worker);
      await textIs(c(), unsure.draft.draftId, 'error', { detail: 'exhausted:outcome_unknown' });
      const accepted = await start(c(), P, worker);
      await drafts.acceptRegistrationDraft(c(), person(await signedInPerson(c(), P, accepted.number)));
      const stopped = await start(c(), P, worker);
      await textIs(c(), stopped.draft.draftId, 'accepted');
      await stop(c(), own(stopped.draft.draftId));
      const expired = await start(c(), P, worker);
      await ageDraft(c(), expired.draft.draftId, 721);

      const seen: unknown[] = [];
      let cursor: string | undefined;
      let pages = 0;
      do {
        const page = await drafts.pageOwnDrafts(c(), { pariwarId: P, fieldWorkerId: worker, limit: 2, ...(cursor === undefined ? {} : { cursor }) });
        seen.push(...page.lines.map((l) => [l.draftId, l.state, l.text, l.personNameCiphertext === null]));
        cursor = page.nextCursor ?? undefined;
        pages += 1;
      } while (cursor !== undefined);
      expect(pages).toBe(3);
      expect(seen).toEqual([
        [stopped.draft.draftId, 'stopped', null, true],
        [accepted.draft.draftId, 'accepted', null, false],
        [unsure.draft.draftId, 'undecided', 'unsure', false],
        [failed.draft.draftId, 'undecided', 'not_sent', false],
        [waiting.draft.draftId, 'undecided', 'waiting', false],
      ]);
    });

    it('a text the network reported undelivered is unsure; a delivered one is sent', async () => {
      const { draft } = await start(c(), P, worker);
      await textIs(c(), draft.draftId, 'accepted');
      const report = (state: string) =>
        asOwner(c(), () =>
          c().query(
            `INSERT INTO sms_send_deliveries (send_kind, send_row_id, pariwar_id, request_id, delivery_state, status_code, first_reported_at, reported_at, report_count)
             SELECT 'rd', send_id, pariwar_id, 'msg1', $2, '1', now(), now(), 1 FROM registration_draft_sms_sends WHERE draft_id = $1
             ON CONFLICT (send_kind, send_row_id) DO UPDATE SET delivery_state = excluded.delivery_state`,
            [draft.draftId, state],
          ),
        );
      const text = async () => (await drafts.pageOwnDrafts(c(), { pariwarId: P, fieldWorkerId: worker })).lines[0]!.text;
      expect(await text()).toBe('sent');
      await report('undelivered');
      expect(await text()).toBe('unsure');
      await report('delivered');
      expect(await text()).toBe('sent');
    });
  });

  describe('the person (AC6, AC7, AC9)', () => {
    it('undecided: the names and which sections are filled, no contents; then accepted: the contents', async () => {
      const { draft, number } = await start(c(), P, worker);
      await save(c(), own(draft.draftId), 'workplace', '{"choice":"x"}');
      const me = await signedInPerson(c(), P, number);
      const before = await drafts.readPersonsDraft(c(), person(me));
      expect(before).toMatchObject({ kind: 'undecided', draftId: draft.draftId, fieldWorkerId: worker, sections: { workplace: true, details: false } });
      expect(Object.keys(before)).not.toContain('workplaceCiphertext');

      expect(await drafts.acceptRegistrationDraft(c(), person(me))).toEqual({ kind: 'accepted', already: false, draftId: draft.draftId, fieldWorkerId: worker });
      expect(await drafts.acceptRegistrationDraft(c(), person(me))).toMatchObject({ kind: 'accepted', already: true });
      const after = await drafts.readPersonsDraft(c(), person(me));
      expect(after).toMatchObject({ kind: 'accepted', detailsCiphertext: null, nomineesCiphertext: null });
      const ciphertext = (after as { workplaceCiphertext: string }).workplaceCiphertext;
      expect(await drafts.openDraftValue(ciphertext, { pariwarId: P, draftId: draft.draftId }, crypto)).toBe('{"choice":"x"}');
    });

    it('never offers a section the person has already sent themselves', async () => {
      const { draft, number } = await start(c(), P, worker);
      for (const s of ['workplace', 'designation', 'nominees'] as const) await save(c(), own(draft.draftId), s, s);
      await save(c(), own(draft.draftId), 'details', '1980-01-01');
      const me = await signedInPerson(c(), P, number, { identitySent: true });
      await drafts.acceptRegistrationDraft(c(), person(me));
      await asOwner(c(), () => seedMemberPosting(getTx().tx, P, me, 'Patna'));
      expect(await drafts.readPersonsDraft(c(), person(me))).toMatchObject({
        kind: 'accepted',
        personNameCiphertext: null,
        detailsCiphertext: null,
        workplaceCiphertext: null,
        designationCiphertext: expect.any(String) as string,
        nomineesCiphertext: expect.any(String) as string,
      });
    });

    it('sees nothing of another number’s draft, of an expired one, or once they have joined', async () => {
      const { number } = await start(c(), P, worker);
      expect(await drafts.readPersonsDraft(c(), person(await signedInPerson(c(), P, newNumber())))).toEqual({ kind: 'none' });
      expect(await drafts.readPersonsDraft(c(), person(await signedInPerson(c(), P, number, { past: true })))).toEqual({ kind: 'none' });
      const old = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, old.number);
      await ageDraft(c(), old.draft.draftId, 721);
      expect(await drafts.readPersonsDraft(c(), person(me))).toEqual({ kind: 'none' });
      expect(await drafts.acceptRegistrationDraft(c(), person(me))).toEqual({ kind: 'none' });
      expect(await drafts.refuseRegistrationDraft(c(), person(me), nobody)).toEqual({ kind: 'nothing_to_delete' });
    });
  });

  describe('"This wasn’t me" (AC8, AC13, I19, I20)', () => {
    it('deletes the draft, keeps the typed name and the number until day 30, and tells the District Admins of the worker’s district', async () => {
      const da = await officer('district_admin');
      await officer('pariwar_admin');
      const { draft, number } = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, number);
      expect(await drafts.readPersonsDraft(c(), person(me))).toMatchObject({ told: 'district_admin' });
      expect(await drafts.refuseRegistrationDraft(c(), person(me), nobody)).toEqual({
        kind: 'deleted',
        draftId: draft.draftId,
        fieldWorkerId: worker,
        told: 'district_admin',
        disowned: false,
      });
      expect(await draftRow(c(), draft.draftId)).toBeNull();
      const notices = await c().query('SELECT * FROM field_worker_notices WHERE draft_id = $1', [draft.draftId]);
      expect(notices.rows).toHaveLength(1);
      expect(notices.rows[0]).toMatchObject({ recipient_user_id: da, kind: 'registration_not_recognised', from_district: district, to_district: district, move_request_id: null });

      const noticeId = toNoticeId(notices.rows[0].notice_id as string);
      const kept = await drafts.readRefusalForOfficer(c(), { pariwarId: P, noticeId, officerUserId: da });
      expect(kept.kind).toBe('kept');
      if (kept.kind !== 'kept') return;
      const open = (v: string) => drafts.openDraftValue(v, { pariwarId: P, draftId: draft.draftId }, crypto);
      expect(await open(kept.personNameCiphertext!)).toBe('Asha Devi');
      expect(await open(kept.mobileCiphertext)).toBe('+919812345678');

      expect(await drafts.refuseRegistrationDraft(c(), person(me), nobody)).toEqual({ kind: 'nothing_to_delete' });
      // Another officer; then the account suspended; then the date passed, the hourly job not yet run; then the role taken away.
      expect(await drafts.readRefusalForOfficer(c(), { pariwarId: P, noticeId, officerUserId: randomUUID() })).toEqual({ kind: 'not_found' });
      await asOwner(c(), () => c().query(`UPDATE users SET status = 'suspended' WHERE id = $1`, [da]));
      expect(await drafts.readRefusalForOfficer(c(), { pariwarId: P, noticeId, officerUserId: da })).toEqual({ kind: 'not_allowed' });
      await asOwner(c(), () => c().query(`UPDATE users SET status = 'active' WHERE id = $1`, [da]));
      await asOwner(c(), () => c().query('UPDATE registration_draft_refusals SET delete_after = now() WHERE draft_id = $1', [draft.draftId]));
      expect(await drafts.readRefusalForOfficer(c(), { pariwarId: P, noticeId, officerUserId: da })).toEqual({ kind: 'no_longer_kept' });
      await asOwner(c(), () => c().query('UPDATE role_grants SET scope_value = $2 WHERE user_id = $1', [da, 'Another District']));
      expect(await drafts.readRefusalForOfficer(c(), { pariwarId: P, noticeId, officerUserId: da })).toEqual({ kind: 'not_allowed' });
    });

    it('with no District Admin the Pariwar Admins are told; with neither, nobody is, and nothing is kept', async () => {
      await noPariwarAdmins();
      const a = await start(c(), P, worker);
      expect(await drafts.refuseRegistrationDraft(c(), person(await signedInPerson(c(), P, a.number)), nobody)).toMatchObject({ told: 'none' });
      expect((await c().query('SELECT 1 FROM registration_draft_refusals WHERE draft_id = $1', [a.draft.draftId])).rowCount).toBe(0);

      const pa = await officer('pariwar_admin');
      const b = await start(c(), P, worker);
      expect(await drafts.refuseRegistrationDraft(c(), person(await signedInPerson(c(), P, b.number)), nobody)).toMatchObject({ told: 'pariwar_admin' });
      const told = await c().query<{ r: string }>('SELECT recipient_user_id AS r FROM field_worker_notices WHERE draft_id = $1', [b.draft.draftId]);
      expect(told.rows).toEqual([{ r: pa }]);
    });

    it('for a stopped draft the officer gets the number, and no name', async () => {
      const da = await officer('district_admin');
      const { draft, number } = await start(c(), P, worker);
      await textIs(c(), draft.draftId, 'accepted');
      await stop(c(), own(draft.draftId));
      const me = await signedInPerson(c(), P, number);
      expect(await drafts.readPersonsDraft(c(), person(me))).toMatchObject({ kind: 'stopped' });
      expect(await drafts.acceptRegistrationDraft(c(), person(me))).toEqual({ kind: 'stopped' });
      await drafts.refuseRegistrationDraft(c(), person(me), nobody);
      const n = await c().query<{ id: string }>('SELECT notice_id AS id FROM field_worker_notices WHERE draft_id = $1', [draft.draftId]);
      expect(await drafts.readRefusalForOfficer(c(), { pariwarId: P, noticeId: toNoticeId(n.rows[0]!.id), officerUserId: da })).toMatchObject({
        kind: 'kept',
        personNameCiphertext: null,
        role: 'district_admin',
      });
    });

    it('after Continue the recorded code is marked: the person leaves the worker’s list and every count, the officers’ page too', async () => {
      const code = String(100000 + Math.floor(Math.random() * 899999));
      await asOwner(c(), () => seedCode(c(), P, code, { fieldWorkerId: worker }));
      const { number } = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, number);
      await drafts.acceptRegistrationDraft(c(), person(me));
      const attributionId = await recordCode(c(), P, me, code);
      const lines = async () => (await pageAttributedForCode(c(), { pariwarId: P, code })).lines.map((l) => l.attributionId);
      const officers = async () =>
        (await summariseBroughtIn(c(), { pariwarId: P, district })).workers.map((w) => w.counts.usedCode);
      expect(await lines()).toEqual([attributionId]);
      expect(await officers()).toEqual([1]);

      expect(await drafts.refuseRegistrationDraft(c(), person(me), () => Promise.resolve(code))).toMatchObject({ kind: 'deleted', disowned: true });
      expect(await lines()).toEqual([]);
      expect(await countAttributedForCode(c(), { pariwarId: P, code })).toEqual({ usedCode: 0, identityChecked: 0, feePaid: 0 });
      expect(await officers()).toEqual([0]);
      // The code itself stays recorded (F8).
      expect((await c().query('SELECT 1 FROM member_attribution WHERE attribution_id = $1', [attributionId])).rowCount).toBe(1);
    });

    it.each([
      ['before Continue, although the person had typed this worker’s code', false, true],
      ['when the recorded code is another worker’s', true, false],
    ])('writes no mark %s', async (_title, accept, sameCode) => {
      const { number } = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, number);
      if (accept) await drafts.acceptRegistrationDraft(c(), person(me));
      await recordCode(c(), P, me, '111222');
      expect(await drafts.refuseRegistrationDraft(c(), person(me), () => Promise.resolve(sameCode ? '111222' : '333444'))).toMatchObject({ kind: 'deleted', disowned: false });
      expect((await c().query('SELECT 1 FROM member_attribution_disowned d JOIN member_attribution a USING (attribution_id) WHERE a.member_id = $1', [me])).rowCount).toBe(0);
    });

    it('"Join by myself" deletes a stopped draft and tells nobody; a live one is refused', async () => {
      await officer('district_admin');
      const { draft, number } = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, number);
      expect(await caught(() => drafts.dismissStoppedDraft(c(), person(me)))).toBeInstanceOf(drafts.RegistrationDraftNotStoppedError);
      await textIs(c(), draft.draftId, 'accepted');
      await stop(c(), own(draft.draftId));
      expect(await drafts.dismissStoppedDraft(c(), person(me))).toEqual({ kind: 'deleted', draftId: draft.draftId, fieldWorkerId: worker });
      expect(await drafts.dismissStoppedDraft(c(), person(me))).toEqual({ kind: 'nothing_to_delete' });
      expect((await c().query('SELECT 1 FROM field_worker_notices WHERE draft_id = $1', [draft.draftId])).rowCount).toBe(0);
    });
  });

  describe('gone when the person joins or is erased (AC11, AC14)', () => {
    it('Submit deletes the draft on the member’s own number, decided or not, and no other', async () => {
      const undecided = await start(c(), P, worker);
      const other = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, undecided.number);
      expect(await drafts.removeDraftsOfMember(bindScopedDb(c()), person(me))).toEqual([undecided.draft.draftId]);
      expect(await draftRow(c(), other.draft.draftId)).not.toBeNull();
    });

    it('erasure deletes the draft and the refusal’s record; the disowned mark stays', async () => {
      await officer('district_admin');
      const { draft, number } = await start(c(), P, worker);
      const me = await signedInPerson(c(), P, number);
      await drafts.acceptRegistrationDraft(c(), person(me));
      await recordCode(c(), P, me, '555666');
      await drafts.refuseRegistrationDraft(c(), person(me), () => Promise.resolve('555666'));
      const second = await start(c(), P, worker, { number });
      await drafts.eraseRegistrationDraftsOfMember(bindScopedDb(c()), person(me));
      expect(await draftRow(c(), second.draft.draftId)).toBeNull();
      expect((await c().query('SELECT 1 FROM registration_draft_refusals WHERE draft_id = $1', [draft.draftId])).rowCount).toBe(0);
      expect((await c().query('SELECT 1 FROM member_attribution_disowned d JOIN member_attribution a USING (attribution_id) WHERE a.member_id = $1', [me])).rowCount).toBe(1);
    });
  });

  it('refuses to run on a transaction scoped to another Pariwar', async () => {
    await expect(start(c(), PARIWAR_B, worker)).rejects.toThrow(/scoped to/);
  });
});
