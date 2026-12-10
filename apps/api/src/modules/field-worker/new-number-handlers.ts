// A NEW mobile number for a field worker whose appeal was ALLOWED while their number belonged to a member — Story 13.3e (Task 3.3; the
// Panel's `2026-12-09-571` item 2, Trustee-ratified: "The appeal is recorded as allowed, worker need a new number to be brought back. Pariwar
// Admin will be able to edit the number in case of appeal and number is being allocated to member." — widened by `2026-12-09-573` Q3 B: "A
// super admin too"; the author's `2026-12-09-572` QE2–QE6; AC4–AC6).
//
//   · POST …/field-workers/:fieldWorkerId/new-number   → `field_worker.ending_undone` (cause `appeal_allowed_new_number`,
//                                                       `field_worker.give_new_number`; pariwar_admin + derived super_admin)
//
// Saving the new number brings the worker back on the SAME record (same id, same code, same history — the undo core) and in the SAME
// transaction moves their sign-in to the new number and deletes every saved sign-in of theirs (QE3, QE4; told T1). 13.1f's `act` shape:
// `tenantWrite` with the worker id in the key's namespace (the store keeps no body fingerprint — F24). In order (AC4):
//   1. `prepare` (no transaction): `normalizeMobile` ⇒ 422 `field_worker.mobile_invalid`.
//   2. `run` PRE-READS (reads only — no row lock, no audit line, no KMS call; ⛔ a global-grant refusal — `-573` Q3 B): the worker exists; it
//      is `terminated` (409 illegal_transition); the gate's district is not stale (409); the version the screen showed (409 ending_changed);
//      an allowed appeal on the CURRENT ending waits for a number (I5; 409 `new_number_not_awaited`).
//   3. The member check of the NEW number (`memberHoldsNumber`: the member hash → the NUMBER-ROLE LOCK → the membership read — the FIFTH path
//      under `-570` item 1, I8; ONE lock). Held ⇒ ONE `field_worker.member_number_refused` audit line (13.3d QD4's shape — the wrapper's
//      `mutate` RETURNS the error, thrown after; no `_rolled_back` twin) ⇒ 409 `field_worker.number_belongs_to_member` (the ratified line).
//   4. The seal: ONE encrypt (the number) + TWO HMACs (the per-Pariwar index, the login index) — with step 3's member hash, 3 HMACs, 1 encrypt,
//      0 decrypts per success (⛔ the old number is read — QE5).
//   5. Another LIVE worker of this Pariwar holds the new number ⇒ 409 `field_worker.mobile_already_registered` (the live index backstops a
//      race by name — TR6).
//   6. ONE `withCompensatingAudit` (action `field_worker.give_new_number`; ⛔ the number or any hash of it in the payload hash — I9) whose
//      `mutate` runs `restoreFieldWorkerOnNewNumber` (the worker row lock; re-judges terminated → version → the waiting appeal, IN THAT ORDER;
//      ONE event, ONE update writing the restored state AND the new number), `replaceLoginIndex` (the one sign-in row gets the new login hash —
//      I3), `deleteAllWorkerRefreshTokens` (QE4) and COMMITS.
// The 200 is `FieldWorkerLifecycleResult` (⛔ a name, a number or a code — TR16). Nothing is sent to the worker (`-573` Q2 A: the officer tells
// them). ⚠ F23 / Row 26: the member read runs on the service pool across Pariwars — in production it fails CLOSED (500) until Row 26 closes.

import type { FieldWorkerLifecycleResult, GiveFieldWorkerNewNumberRequest } from '@twt/contracts';
import { audit, encryption, fieldWorker, ids, type rbac } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ApiError } from '../../http-errors.js';
import { deleteAllWorkerRefreshTokens } from '../auth/field-worker/field-worker-auth.repo.js';
import { closeScopeTx } from '../multi-tenant/scope-tx.js';
import { encryptFieldWorkerField, fieldWorkerLoginIndexFor, fieldWorkerMobileIndex } from './field-worker-crypto.js';
import { FIELD_WORKER_MEMBER_NUMBER_REFUSED_ACTION } from './handlers.js';
import { memberHoldsNumber } from './member-number-check.js';
import { lifecycleResultOfUndo } from './undo-handlers.js';
import { createFieldWorkerWriteSupport, payloadHash } from './write-support.js';

/** The key the route gates on (catalog v69) — `pariwar_admin` (+ derived super_admin: `-573` Q3 B). Also the audit action of the act. */
export const FIELD_WORKER_GIVE_NEW_NUMBER_KEY = 'field_worker.give_new_number';

export function createFieldWorkerNewNumberHandlers(deps: AppDeps) {
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);

  /** `POST …/:fieldWorkerId/new-number` — AC4. */
  async function giveNewNumber(request: FastifyRequest, reply: FastifyReply) {
    const authorization: rbac.VerifiedAuthorization | undefined = request.authorizations?.[FIELD_WORKER_GIVE_NEW_NUMBER_KEY];
    if (authorization === undefined) throw new Error('[field-worker] the new-number route ran without the field_worker.give_new_number gate');
    const fieldWorkerId = ids.fieldWorkerId((request.params as { fieldWorkerId: string }).fieldWorkerId);
    const body = request.body as GiveFieldWorkerNewNumberRequest;

    const out = await tenantWrite(
      request,
      (p, a) => `field_worker.give_new_number:${p}:${a}:${fieldWorkerId}`,
      // 1. PREPARE — the content rule, before any transaction and any KMS call.
      async () => {
        const e164 = encryption.normalizeMobile(body.mobile);
        if (e164 === null) throw new ApiError(422, 'field_worker.mobile_invalid', 'The mobile number is not a valid Indian mobile number');
        return { e164 };
      },
      async (ctx, pre): Promise<FieldWorkerLifecycleResult> => {
        const pariwarId = ids.pariwarId(ctx.pariwarId);
        const db = ctx.scopeTx.tx;
        // 2. PRE-READS — each refusal writes NO audit line and costs NO KMS call.
        const worker = await fieldWorker.getFieldWorker(db, pariwarId, fieldWorkerId);
        if (worker === null) throw new fieldWorker.FieldWorkerGenesisMissingError(fieldWorkerId);
        if (worker.currentState !== 'terminated') {
          throw new fieldWorker.FieldWorkerIllegalTransitionError(fieldWorkerId, worker.currentState, 'field_worker.ending_undone');
        }
        if (worker.district !== authorization.target.value) throw new fieldWorker.FieldWorkerAuthorizationStaleError(fieldWorkerId, authorization.target.value);
        if (worker.stateEventVersion !== body.expected_ending_version) {
          throw new fieldWorker.FieldWorkerEndingChangedError(fieldWorkerId, body.expected_ending_version);
        }
        const appealId = await fieldWorker.getAppealAwaitingNewNumber(db, pariwarId, fieldWorkerId);
        if (appealId === null) throw new fieldWorker.FieldWorkerNewNumberNotAwaitedError(fieldWorkerId);

        // 3. The NEW number is not a member's — the number-role lock is taken inside, on THIS transaction, before every row lock and write.
        if (await memberHoldsNumber(deps, ctx.scopeTx.client, pre.e164)) {
          const refused = await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId: ctx.pariwarId,
              actorId: ctx.actorId,
              actorRole: authorization.role,
              action: FIELD_WORKER_MEMBER_NUMBER_REFUSED_ACTION,
              resourceLocator: `field_worker/${fieldWorkerId}`,
              requestPayloadHash: payloadHash({ pariwar_id: ctx.pariwarId, field_worker_id: fieldWorkerId, refused: 'member_number' }),
              traceId: ctx.traceId,
            },
            mutate: async () => new fieldWorker.FieldWorkerNumberBelongsToMemberError(),
          });
          throw refused;
        }

        // 4. The seal — the new number's ciphertext, its per-Pariwar index and its login index (from the SAME normalised number).
        const mobileCiphertext = await encryptFieldWorkerField(pre.e164, ctx.pariwarId, deps.encryption);
        const mobileBlindIndex = await fieldWorkerMobileIndex(pre.e164, ctx.pariwarId, deps.encryption);
        const loginBlindIndex = await fieldWorkerLoginIndexFor(pre.e164, deps.encryption);

        // 5. Another LIVE worker of this Pariwar on the new number (this worker is ended, so never itself — excluded all the same).
        const live = await fieldWorker.findLiveFieldWorkerByMobileIndex(db, pariwarId, mobileBlindIndex);
        if (live !== null && live !== fieldWorkerId) throw new fieldWorker.FieldWorkerMobileAlreadyRegisteredError(ctx.pariwarId);

        // 6. The act — ONE audit line; the restore, the sign-in row and the saved sign-ins in ONE transaction.
        return audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: {
            pariwarId: ctx.pariwarId,
            actorId: ctx.actorId,
            actorRole: authorization.role,
            action: FIELD_WORKER_GIVE_NEW_NUMBER_KEY,
            resourceLocator: `field_worker/${fieldWorkerId}/field_worker_ending_appeal/${appealId}`,
            requestPayloadHash: payloadHash({ field_worker_id: fieldWorkerId, appeal_id: appealId, expected_ending_version: body.expected_ending_version }),
            traceId: ctx.traceId,
          },
          mutate: async ({ auditId }) => {
            const r = await fieldWorker.restoreFieldWorkerOnNewNumber(ctx.scopeTx.client, {
              pariwarId,
              fieldWorkerId,
              auditId,
              actor: 'operator',
              actorId: ctx.actorId,
              authorization,
              expectedEndingVersion: body.expected_ending_version,
              newMobile: { ciphertext: mobileCiphertext, blindIndex: mobileBlindIndex },
            });
            await fieldWorker.replaceLoginIndex(ctx.scopeTx.client, { fieldWorkerId, pariwarId, blindIndex: loginBlindIndex });
            await deleteAllWorkerRefreshTokens(ctx.scopeTx.client, ctx.pariwarId, fieldWorkerId);
            await closeScopeTx(ctx.scopeTx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
            return lifecycleResultOfUndo(fieldWorkerId, r);
          },
        });
      },
    );
    return reply.code(200).send(out);
  }

  return { giveNewNumber };
}
