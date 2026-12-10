// Story 13.3e — an appeal allowed while the worker's number belongs to a member is RECORDED as allowed (the worker stays ended), and a Pariwar
// Admin (or a super admin — `2026-12-09-573` Q3 B) brings the worker back on the SAME record with a NEW number (the Panel's `2026-12-09-571`
// item 2; the author's `-572` QE1–QE5). The DOMAIN half against the live DB: the two commands, the projector's new-number pair, the derived
// `awaitsNewNumber` (I5), one appeal per ending counting `allowed` (I7) and the sign-in index replace (I3). Per-test ROLLBACK, as twt_app
// under a FRESH Pariwar's scope (RLS is live). Every refusal has its CONTROL in the same test (TR11). The member check, the lock, the KMS
// counts, the HTTP shape, the audit lines and the races are the API's specs (`apps/api/tests/integration/field-worker/`).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  activateFieldWorker,
  allowFieldWorkerEndingAppeal,
  allowFieldWorkerEndingAppealAwaitingNumber,
  lockFieldWorkerRow,
  recordFieldWorkerKycCompleted,
  restoreFieldWorkerOnNewNumber,
  suspendFieldWorker,
} from '../../../src/field-worker/commands.js';
import { appealAwaitingNewNumberLocked } from '../../../src/field-worker/ending-appeal-awaits.js';
import { lodgeFieldWorkerEndingAppeal, refuseFieldWorkerEndingAppeal } from '../../../src/field-worker/ending-appeal-commands.js';
import {
  getAppealAwaitingNewNumber,
  getFieldWorkerEndingAppeal,
  listFieldWorkerEndingAppealsOf,
  pageFieldWorkerEndingAppeals,
} from '../../../src/field-worker/ending-appeal-read.js';
import {
  FieldWorkerAppealAlreadyDecidedError,
  FieldWorkerAppealNotOpenError,
  FieldWorkerAuthorizationStaleError,
  FieldWorkerEndingChangedError,
  FieldWorkerIllegalTransitionError,
  FieldWorkerMobileAlreadyRegisteredError,
  FieldWorkerNewNumberNotAwaitedError,
  FieldWorkerProjectorInputError,
} from '../../../src/field-worker/errors.js';
import { replaceLoginIndex } from '../../../src/field-worker/login-index.js';
import { projectFieldWorkerTransition } from '../../../src/field-worker/project.js';
import { pageAppealEligibleFieldWorkers } from '../../../src/field-worker/read.js';
import { bindScopedDb } from '../../../src/db.js';
import { fieldWorkerEndingAppealId as toAppealId, pariwarId as toPariwarId, type FieldWorkerEndingAppealId, type FieldWorkerId, type PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedRoleGrant, seedUser } from '../_helpers.js';
import { actAuthorization, approval, caught, expectRowMatchesStream, grantAuthorization, registerReal, streamTypes, terminateAtCurrentVersion } from './_fixtures.js';

interface Cast {
  P: PariwarId;
  pa: string;
  pa2: string;
  tp: string;
  tp2: string;
  sa: string;
  daPatna: string;
}

async function seedCast(): Promise<Cast> {
  const { tx } = getTx();
  const P = toPariwarId(randomUUID());
  const daPatna = await seedRoleGrant(tx, P, { role: 'district_admin', scopeDimension: 'district', scopeValue: 'Patna' });
  const pa = await seedRoleGrant(tx, P, { role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P });
  const pa2 = await seedRoleGrant(tx, P, { role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: P });
  const tp = await seedRoleGrant(tx, P, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: P });
  const tp2 = await seedRoleGrant(tx, P, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: P });
  const sa = await seedUser(tx);
  return { P, pa, pa2, tp, tp2, sa, daPatna };
}

type Grant = Parameters<typeof grantAuthorization>[1];
const PA: Grant = { role: 'pariwar_admin' };
const TP: Grant = { role: 'trustee_panel' };
const SA: Grant = { role: 'super_admin' };
const auth = (key: string, grant: Grant, P: string, actorId: string, district = 'Patna') => {
  const a = grantAuthorization(key, grant, P, district, actorId);
  if (a === null) throw new Error(`the real check refused ${key} for ${grant.role}`);
  return a;
};
const base = (P: PariwarId, actorId: string, actor: 'operator' | 'trustee' = 'operator') => ({ pariwarId: P, auditId: randomUUID(), actor, actorId });

async function istToday(c: pg.PoolClient): Promise<string> {
  return (await c.query<{ d: string }>("SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date)::text AS d")).rows[0]!.d;
}
async function row(c: pg.PoolClient, id: string): Promise<Record<string, unknown>> {
  return (
    await c.query(
      'SELECT current_state, state_reason_code, kyc_status, district, ended_on::text AS ended_on, state_event_version, mobile_ciphertext, mobile_blind_index, name_ciphertext FROM field_workers WHERE field_worker_id = $1',
      [id],
    )
  ).rows[0] as Record<string, unknown>;
}
async function lastPayload(c: pg.PoolClient, id: string): Promise<Record<string, unknown>> {
  return (await c.query<{ payload: Record<string, unknown> }>('SELECT payload FROM events_log WHERE stream_id = $1 ORDER BY event_version DESC LIMIT 1', [id])).rows[0]!
    .payload;
}
async function indexRows(c: pg.PoolClient, id: string): Promise<string[]> {
  return (await c.query<{ blind_index: string }>('SELECT blind_index FROM field_worker_login_index WHERE field_worker_id = $1', [id])).rows.map((r) => r.blind_index);
}

describe.skipIf(!hasDatabase)('Story 13.3e — allowed on a member’s number; restored on a new number (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();
  let cast: Cast;
  let c: pg.PoolClient;
  let worker: FieldWorkerId;

  beforeEach(async () => {
    cast = await seedCast();
    c = getTx().client;
    await enterAppScope(c, cast.P);
    worker = await registerReal(c, cast.P, { district: 'Patna', mobileBlindIndex: `old-${randomUUID()}` });
  });

  async function activate(): Promise<void> {
    await recordFieldWorkerKycCompleted(c, { ...base(cast.P, cast.pa), fieldWorkerId: worker, ...approval(cast.P, 'Patna', cast.pa) });
    await activateFieldWorker(c, { ...base(cast.P, cast.pa), fieldWorkerId: worker, ...approval(cast.P, 'Patna', cast.pa) });
  }
  async function end(): Promise<number> {
    await terminateAtCurrentVersion(c, {
      ...base(cast.P, cast.pa),
      fieldWorkerId: worker,
      reasonCode: 'registered_in_error',
      endedOn: await istToday(c),
      authorization: actAuthorization('field_worker.terminate', cast.P, 'Patna', cast.pa),
      appealHeardBy: 'trustee_panel',
    });
    return Number((await row(c, worker)).state_event_version);
  }
  async function lodge(endingVersion: number): Promise<FieldWorkerEndingAppealId> {
    const appealId = toAppealId(randomUUID());
    await lodgeFieldWorkerEndingAppeal(c, {
      ...base(cast.P, cast.tp, 'trustee'),
      fieldWorkerId: worker,
      appealId,
      expectedEndingVersion: endingVersion,
      receivedOn: await istToday(c),
      receivedVia: 'phone',
      authorization: auth('field_worker.hear_ending_appeal_as_panel', TP, cast.P, cast.tp),
    });
    return appealId;
  }
  const decision = async (appealId: FieldWorkerEndingAppealId) => ({
    ...base(cast.P, cast.tp2, 'trustee'),
    appealId,
    decidedOn: await istToday(c),
    authorization: auth('field_worker.hear_ending_appeal_as_panel', TP, cast.P, cast.tp2),
  });
  /** end → lodge → allow on a member's number. Returns the ending's version and the appeal. */
  async function allowAwaiting(): Promise<{ v: number; appealId: FieldWorkerEndingAppealId }> {
    const v = await end();
    const appealId = await lodge(v);
    await allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId));
    return { v, appealId };
  }
  const NEW = { ciphertext: 'enc:v1:new-number', blindIndex: `new-${randomUUID()}` };
  const restore = (v: number, o: { by?: string; grant?: Grant; newMobile?: { ciphertext: string; blindIndex: string }; district?: string } = {}) =>
    restoreFieldWorkerOnNewNumber(c, {
      ...base(cast.P, o.by ?? cast.pa),
      fieldWorkerId: worker,
      expectedEndingVersion: v,
      authorization: auth('field_worker.give_new_number', o.grant ?? PA, cast.P, o.by ?? cast.pa, o.district ?? 'Patna'),
      newMobile: o.newMobile ?? NEW,
    });
  const db = () => bindScopedDb(c);

  describe('AC1 / I1 — the allowed decision on a member’s number changes ONLY the appeal', () => {
    it('the appeal is `allowed` with undone_event_id null and restore awaits_new_number; the worker row, its stream and its index row are byte-identical', async () => {
      const v = await end();
      const appealId = await lodge(v);
      const before = await row(c, worker);
      const streamBefore = await streamTypes(c, worker);
      const indexBefore = await indexRows(c, worker);
      await allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId));
      expect(await row(c, worker)).toEqual(before);
      expect(await streamTypes(c, worker)).toEqual(streamBefore);
      expect(await indexRows(c, worker)).toEqual(indexBefore);
      expect(await streamTypes(c, appealId)).toEqual(['field_worker_ending_appeal.lodged', 'field_worker_ending_appeal.allowed']);
      expect(await lastPayload(c, appealId)).toMatchObject({ to_state: 'allowed', undone_event_id: null, restore: 'awaits_new_number', actor: 'trustee' });
      const view = await getFieldWorkerEndingAppeal(db(), cast.P, appealId);
      expect(view).toMatchObject({ state: 'allowed', awaitsNewNumber: true });
    });

    it('CONTROL: the ordinary allowed decision (no member) restores the worker and its appeal does NOT await a number', async () => {
      const v = await end();
      const appealId = await lodge(v);
      await allowFieldWorkerEndingAppeal(c, await decision(appealId));
      expect((await row(c, worker)).current_state).toBe('pending_kyc');
      expect(await getFieldWorkerEndingAppeal(db(), cast.P, appealId)).toMatchObject({ state: 'allowed', awaitsNewNumber: false });
      expect(await lastPayload(c, appealId)).not.toHaveProperty('restore');
    });

    it('the hearer guards still apply (lockAppealForDecision): a decided appeal cannot be allowed again', async () => {
      const { appealId } = await allowAwaiting();
      expect(await caught(async () => allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId)))).toBeInstanceOf(FieldWorkerAppealNotOpenError);
    });
  });

  describe('AC3 / I5 — awaitsNewNumber is derived by ONE predicate on every read', () => {
    it('true on all four reads and the pre-read while waiting; false for open / refused; false once restored', async () => {
      const v = await end();
      const appealId = await lodge(v);
      expect(await getFieldWorkerEndingAppeal(db(), cast.P, appealId)).toMatchObject({ state: 'open', awaitsNewNumber: false });
      await allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId));
      expect((await listFieldWorkerEndingAppealsOf(db(), cast.P, worker))[0]).toMatchObject({ appealId, awaitsNewNumber: true });
      const page = await pageFieldWorkerEndingAppeals(db(), cast.P, {});
      expect(page.items.find((i) => i.appealId === appealId)).toMatchObject({ awaitsNewNumber: true });
      expect(await getAppealAwaitingNewNumber(db(), cast.P, worker)).toBe(appealId);
      expect(await appealAwaitingNewNumberLocked(c, cast.P, worker)).toBe(appealId);
      await restore(v);
      expect(await getFieldWorkerEndingAppeal(db(), cast.P, appealId)).toMatchObject({ state: 'allowed', awaitsNewNumber: false });
      expect(await getAppealAwaitingNewNumber(db(), cast.P, worker)).toBeNull();
      expect(await appealAwaitingNewNumberLocked(c, cast.P, worker)).toBeNull();
    });

    it('a refused appeal never awaits; a restored worker ended AGAIN does not make the old allowed appeal await (TR17)', async () => {
      const v = await end();
      const refused = await lodge(v);
      await refuseFieldWorkerEndingAppeal(c, await decision(refused));
      expect(await getFieldWorkerEndingAppeal(db(), cast.P, refused)).toMatchObject({ state: 'refused', awaitsNewNumber: false });
      expect(await getAppealAwaitingNewNumber(db(), cast.P, worker)).toBeNull();
    });

    // AC3's pin — ONE predicate: a mutant of `awaitsNewNumberPredicate` must turn BOTH of the next two legs RED (the read, the command).
    it('the READ leg: restored then ended again, the old allowed appeal is NOT waiting (the ending it was about is no longer current)', async () => {
      const { v, appealId } = await allowAwaiting();
      await restore(v);
      await end();
      expect(await getFieldWorkerEndingAppeal(db(), cast.P, appealId)).toMatchObject({ awaitsNewNumber: false });
      expect(await getAppealAwaitingNewNumber(db(), cast.P, worker)).toBeNull();
    });

    it('the COMMAND leg: restored then ended again, no new number can be given on the new ending (FieldWorkerNewNumberNotAwaitedError)', async () => {
      const { v } = await allowAwaiting();
      await restore(v);
      const v2 = await end();
      expect(await caught(() => restore(v2, { newMobile: { ciphertext: 'enc:v1:third', blindIndex: `third-${randomUUID()}` } }))).toBeInstanceOf(
        FieldWorkerNewNumberNotAwaitedError,
      );
    });
  });

  describe('AC5 / I2 — the restore on a new number: ONE event, ONE update, the same record', () => {
    it('from ACTIVE: restored active, the new number on the row, the name untouched, ONE ending_undone (appeal_allowed_new_number, give_new_number, the appeal named); the appeal stays allowed; row = fold', async () => {
      await activate();
      const { v, appealId } = await allowAwaiting();
      const before = await row(c, worker);
      const r = await restore(v);
      expect(r).toMatchObject({ state: 'active', reasonCode: null, endedOn: null, appealId, eventVersion: v + 1 });
      const after = await row(c, worker);
      expect(after).toMatchObject({ current_state: 'active', ended_on: null, mobile_ciphertext: NEW.ciphertext, mobile_blind_index: NEW.blindIndex });
      expect(after.name_ciphertext).toBe(before.name_ciphertext);
      expect(await lastPayload(c, worker)).toMatchObject({
        from_state: 'terminated',
        to_state: 'active',
        cause: 'appeal_allowed_new_number',
        trigger: 'field_worker.undo_ending:appeal_allowed_new_number',
        appeal_id: appealId,
        actor: 'operator',
        authorization: { permission_key: 'field_worker.give_new_number' },
      });
      expect(JSON.stringify(await lastPayload(c, worker))).not.toMatch(/new-number|new-/); // ⛔ the number or its hash in the payload
      expect((await streamTypes(c, worker)).filter((t) => t === 'field_worker.ending_undone')).toHaveLength(1);
      expect((await c.query('SELECT state FROM field_worker_ending_appeals WHERE appeal_id = $1', [appealId])).rows[0]).toEqual({ state: 'allowed' });
      await expectRowMatchesStream(c, worker);
    });

    it('from SUSPENDED: restored suspended with the suspension reason kept', async () => {
      await activate();
      await suspendFieldWorker(c, { ...base(cast.P, cast.pa), fieldWorkerId: worker, reasonCode: 'under_review', authorization: actAuthorization('field_worker.suspend', cast.P, 'Patna', cast.pa) });
      const { v } = await allowAwaiting();
      const r = await restore(v);
      expect(r).toMatchObject({ state: 'suspended', reasonCode: 'under_review' });
      expect(await row(c, worker)).toMatchObject({ current_state: 'suspended', state_reason_code: 'under_review', mobile_blind_index: NEW.blindIndex });
      await expectRowMatchesStream(c, worker);
    });

    it('from PENDING_KYC (never approved): restored pending_kyc', async () => {
      const { v } = await allowAwaiting();
      expect(await restore(v)).toMatchObject({ state: 'pending_kyc' });
      expect(await row(c, worker)).toMatchObject({ current_state: 'pending_kyc', mobile_blind_index: NEW.blindIndex });
      await expectRowMatchesStream(c, worker);
    });

    it('AC9: a super admin (a GLOBAL grant) may give the new number (`-573` Q3 B) — actor operator', async () => {
      const { v } = await allowAwaiting();
      expect(await restore(v, { by: cast.sa, grant: SA })).toMatchObject({ state: 'pending_kyc' });
      expect((await lastPayload(c, worker))['authorization']).toMatchObject({ permission_key: 'field_worker.give_new_number', grant: { dimension: 'global' } });
    });
  });

  describe('the refusals, in the order AC4 step 6 pins (each with its control)', () => {
    it('a second save after the first ⇒ FieldWorkerIllegalTransitionError (not terminated) — before the version or the appeal is judged', async () => {
      const { v } = await allowAwaiting();
      await restore(v);
      // The second save carries the SAME (now stale) version and the appeal no longer waits: the FIRST check answers.
      expect(await caught(() => restore(v, { newMobile: { ciphertext: 'enc:v1:other', blindIndex: `other-${randomUUID()}` } }))).toBeInstanceOf(
        FieldWorkerIllegalTransitionError,
      );
    });

    it('a stale version ⇒ FieldWorkerEndingChangedError (before the appeal check); CONTROL: the right version restores', async () => {
      const { v } = await allowAwaiting();
      expect(await caught(() => restore(v + 1))).toBeInstanceOf(FieldWorkerEndingChangedError);
      expect((await row(c, worker)).current_state).toBe('terminated');
      expect(await restore(v)).toMatchObject({ state: 'pending_kyc' });
    });

    it('no allowed appeal waits (none at all; an OPEN one) ⇒ FieldWorkerNewNumberNotAwaitedError, nothing written', async () => {
      const v = await end();
      expect(await caught(() => restore(v))).toBeInstanceOf(FieldWorkerNewNumberNotAwaitedError);
      const appealId = await lodge(v);
      expect(await caught(() => restore(v))).toBeInstanceOf(FieldWorkerNewNumberNotAwaitedError);
      expect((await row(c, worker)).current_state).toBe('terminated');
      // CONTROL — the same worker, once the appeal is allowed on a member's number, is restored.
      await allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId));
      expect(await restore(v)).toMatchObject({ state: 'pending_kyc' });
    });

    it('a key other than give_new_number, a district other than the worker’s, a missing sealed number, a trustee actor ⇒ refused', async () => {
      const { v } = await allowAwaiting();
      const wrongKey = restoreFieldWorkerOnNewNumber(c, {
        ...base(cast.P, cast.pa),
        fieldWorkerId: worker,
        expectedEndingVersion: v,
        authorization: auth('field_worker.undo_ending', PA, cast.P, cast.pa),
        newMobile: NEW,
      });
      expect(await caught(() => wrongKey)).toBeInstanceOf(FieldWorkerProjectorInputError);
      expect(await caught(() => restore(v, { district: 'Gaya' }))).toBeInstanceOf(FieldWorkerAuthorizationStaleError);
      expect(await caught(() => restore(v, { newMobile: { ciphertext: '', blindIndex: 'x' } }))).toBeInstanceOf(FieldWorkerProjectorInputError);
      const trustee = restoreFieldWorkerOnNewNumber(c, {
        ...base(cast.P, cast.pa, 'trustee'),
        fieldWorkerId: worker,
        expectedEndingVersion: v,
        authorization: auth('field_worker.give_new_number', PA, cast.P, cast.pa),
        newMobile: NEW,
      });
      expect(await caught(() => trustee)).toBeInstanceOf(FieldWorkerProjectorInputError);
      expect((await row(c, worker)).current_state).toBe('terminated');
      expect(await restore(v)).toMatchObject({ state: 'pending_kyc' }); // CONTROL — the transaction is usable and the act lands
    });

    it('TR6: another LIVE worker of this Pariwar holds the NEW number ⇒ FieldWorkerMobileAlreadyRegisteredError (the 23505 by name, this cause); nothing written', async () => {
      const { v } = await allowAwaiting();
      const taken = `taken-${randomUUID()}`;
      await registerReal(c, cast.P, { district: 'Patna', mobileBlindIndex: taken });
      expect(await caught(() => restore(v, { newMobile: { ciphertext: 'enc:v1:taken', blindIndex: taken } }))).toBeInstanceOf(FieldWorkerMobileAlreadyRegisteredError);
      expect(await row(c, worker)).toMatchObject({ current_state: 'terminated' });
      expect((await streamTypes(c, worker)).at(-1)).toBe('field_worker.terminated');
      expect(await restore(v)).toMatchObject({ state: 'pending_kyc' }); // CONTROL
    });
  });

  describe('the projector: the sealed pair is REQUIRED for appeal_allowed_new_number and REFUSED everywhere else (the approvedByDisplay pattern)', () => {
    it('a suspend carrying newMobile is refused; an appeal_allowed_new_number undo without it is refused; nothing appended', async () => {
      await activate();
      const locked = (await lockFieldWorkerRow(c, cast.P, worker))!;
      const suspendIn = {
        pariwarId: cast.P,
        fieldWorkerId: worker,
        eventType: 'field_worker.suspended' as const,
        payload: {
          from_state: 'active',
          to_state: 'suspended',
          trigger: 'field_worker.suspend',
          actor: 'operator',
          reason_code: 'under_review',
          authorization: { permission_key: 'field_worker.suspend', role: 'pariwar_admin', grant: { dimension: 'pariwar', value: cast.P }, target: { dimension: 'district', value: 'Patna' }, catalog_version: 69 },
        },
        auditId: randomUUID(),
        actor: 'operator' as const,
        actorId: cast.pa,
        lockedRow: locked,
      };
      const types = await streamTypes(c, worker);
      expect(await caught(() => projectFieldWorkerTransition(c, { ...suspendIn, newMobile: NEW }))).toBeInstanceOf(FieldWorkerProjectorInputError);
      expect(await streamTypes(c, worker)).toEqual(types);

      const v = await end();
      const appealId = await lodge(v);
      await allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId));
      const ended = (await lockFieldWorkerRow(c, cast.P, worker))!;
      const undoIn = {
        pariwarId: cast.P,
        fieldWorkerId: worker,
        eventType: 'field_worker.ending_undone' as const,
        payload: {
          from_state: 'terminated',
          to_state: 'active',
          trigger: 'field_worker.undo_ending:appeal_allowed_new_number',
          actor: 'operator',
          authorization: { permission_key: 'field_worker.give_new_number', role: 'pariwar_admin', grant: { dimension: 'pariwar', value: cast.P }, target: { dimension: 'district', value: 'Patna' }, catalog_version: 69 },
          cause: 'appeal_allowed_new_number',
          appeal_id: appealId,
          undone_ending_version: v,
          reason_code: null,
        },
        auditId: randomUUID(),
        actor: 'operator' as const,
        actorId: cast.pa,
        lockedRow: ended,
      };
      const before = await streamTypes(c, worker);
      expect(await caught(() => projectFieldWorkerTransition(c, undoIn))).toBeInstanceOf(FieldWorkerProjectorInputError);
      expect(await streamTypes(c, worker)).toEqual(before);
      // An `appeal_allowed` undo (the hear key) carrying the pair is refused too.
      const hearUndo = {
        ...undoIn,
        payload: {
          ...undoIn.payload,
          trigger: 'field_worker.undo_ending:appeal_allowed',
          cause: 'appeal_allowed',
          authorization: { ...undoIn.payload.authorization, permission_key: 'field_worker.hear_ending_appeal_as_panel', role: 'trustee_panel' },
        },
      };
      expect(await caught(() => projectFieldWorkerTransition(c, { ...hearUndo, newMobile: NEW }))).toBeInstanceOf(FieldWorkerProjectorInputError);
      expect(await streamTypes(c, worker)).toEqual(before);
    });
  });

  describe('AC8 / I7 — one appeal per ending counts an allowed appeal', () => {
    it('after an awaiting allowed, lodging again on the SAME ending ⇒ FieldWorkerAppealAlreadyDecidedError and the worker leaves the eligible list; restored then ended AGAIN, they may appeal the NEW ending (control)', async () => {
      const v0 = await end();
      // CONTROL first — the ended worker IS eligible before any appeal.
      expect((await pageAppealEligibleFieldWorkers(db(), cast.P, { hearers: ['trustee_panel'] })).items.map((i) => i.fieldWorkerId)).toContain(worker);
      const appealId = await lodge(v0);
      await allowFieldWorkerEndingAppealAwaitingNumber(c, await decision(appealId));
      expect(await caught(() => lodge(v0))).toBeInstanceOf(FieldWorkerAppealAlreadyDecidedError);
      expect((await pageAppealEligibleFieldWorkers(db(), cast.P, { hearers: ['trustee_panel'] })).items.map((i) => i.fieldWorkerId)).not.toContain(worker);
      await restore(v0);
      const v1 = await end();
      expect((await pageAppealEligibleFieldWorkers(db(), cast.P, { hearers: ['trustee_panel'] })).items.map((i) => i.fieldWorkerId)).toContain(worker);
      await expect(lodge(v1)).resolves.toBeDefined();
    });
  });

  describe('I3 — replaceLoginIndex: one row per worker, the CURRENT number', () => {
    it('replaces the one row’s hash; inserts when the worker has none (a pre-13.3a worker, KD5); never two rows', async () => {
      await c.query('INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index) VALUES ($1, $2, $3)', [worker, cast.P, 'login-old']);
      await replaceLoginIndex(c, { fieldWorkerId: worker, pariwarId: cast.P, blindIndex: 'login-new' });
      expect(await indexRows(c, worker)).toEqual(['login-new']);
      const other = await registerReal(c, cast.P, { district: 'Patna' });
      expect(await indexRows(c, other)).toEqual([]);
      await replaceLoginIndex(c, { fieldWorkerId: other, pariwarId: cast.P, blindIndex: 'login-other' });
      expect(await indexRows(c, other)).toEqual(['login-other']);
      await replaceLoginIndex(c, { fieldWorkerId: other, pariwarId: cast.P, blindIndex: 'login-other-2' });
      expect(await indexRows(c, other)).toEqual(['login-other-2']);
    });
  });
});
