// The person's own side of a registration a field worker started for them — Story 13.9 (Task 5; AC6–AC9; I2–I4, I12, I16, I17).
//
//   `GET  /api/v1/member/registration-draft`          is there one, and what does it hold
//   `POST /api/v1/member/registration-draft/accept`   Continue
//   `POST /api/v1/member/registration-draft/not-me`   "This wasn't me", until Submit
//   `POST /api/v1/member/registration-draft/dismiss`  "Join by myself", for one the worker stopped
//
// The draft is found by the session member's OWN stored number, never by an id from the phone. The three acts are safe to repeat by themselves, so
// they take no `Idempotency-Key` (and nothing of them rests in its store — I15). ⚠ They work whatever the switch says (TR9).
//
// ⭐ Continue records the worker's code through the one writer, in the same transaction (I4), and succeeds whatever becomes of the code: another
// worker's stays, one nobody holds any more records nothing (AC7). No consent is recorded here (I3, I14).
// ⭐ The read decrypts, so its ONE audit line comes first and no transaction is open during it. `none` decrypts nothing and writes no line.

import type { MemberRegistrationDraft, RegistrationDraftAcceptResponse, RegistrationDraftContents, RegistrationDraftDeleteResponse } from '@twt/contracts';
import { NomineeDeclareEntry, WorkplacePostingRequest } from '@twt/contracts';
import { audit, fieldWorker, ids, kyc, member as memberDomain, payment, registrationDraft as drafts } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { readAttributionCodeForRequest } from '../field-worker/attribution-code-access.js';
import { payloadHash } from '../field-worker/write-support.js';
import { recordMemberCode } from '../member-attribution/handlers.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { mapDraftError } from './errors.js';
import { deleteDoomedDraftPhotos } from './photo-objects.js';

type Act = 'accepted' | 'refused' | 'dismissed';

function personOf(request: FastifyRequest): { readonly memberId: ids.MemberId; readonly pariwarId: ids.PariwarId } {
  const { actorId, pariwarId } = request.requestContext;
  if (!actorId || !pariwarId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { memberId: ids.memberId(actorId), pariwarId: ids.pariwarId(pariwarId) };
}

const displayName = (stored: string): string => stored.trim().replace(/\s+/g, ' ');

export function createRegistrationDraftHandlers(deps: AppDeps) {
  async function inScope<T>(pariwarId: string, run: (scopeTx: ScopeTx) => Promise<T>): Promise<T> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    let ok = false;
    try {
      const out = await run(scopeTx);
      ok = true;
      return out;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }

  const codeOf = (request: FastifyRequest, scopeTx: ScopeTx) => async (fieldWorkerId: ids.FieldWorkerId): Promise<string | null> =>
    (await readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId }))?.code ?? null;

  async function read(request: FastifyRequest): Promise<MemberRegistrationDraft> {
    const p = personOf(request);
    try {
      const seen = await inScope(p.pariwarId, async (scopeTx) => {
        const draft = await drafts.readPersonsDraft(scopeTx.client, p);
        if (draft.kind === 'none') return null;
        const recorded = (await payment.readMemberAttributionForMember(scopeTx.tx, p.memberId))?.attributionSource ?? null;
        const ofThisWorker = recorded !== null && recorded === (await codeOf(request, scopeTx)(draft.fieldWorkerId));
        // What the person holds themselves is taken out of the worker's photos here: the domain's draft module may not import the identity photos' (a cycle).
        const own = draft.kind === 'accepted' && draft.photos.length > 0 ? await kyc.readHeldKindsInOpenSet(scopeTx.tx, p.pariwarId, p.memberId) : [];
        return { draft, recorded, ofThisWorker, own };
      });
      if (seen === null) return { status: 'none' };
      const { draft, recorded, ofThisWorker, own } = seen;
      return await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId: p.pariwarId,
          actorId: p.memberId,
          actorRole: 'member',
          action: 'registration_draft.read',
          resourceLocator: `field_worker/${draft.fieldWorkerId}/registration_draft/${draft.draftId}`,
          requestPayloadHash: payloadHash({ draft_id: draft.draftId, act: 'read', state: draft.kind }),
          traceId: request.requestContext.traceId ?? null,
        },
        mutate: async (): Promise<MemberRegistrationDraft> => {
          const open = (v: string): Promise<string> => drafts.openDraftValue(v, { pariwarId: p.pariwarId, draftId: draft.draftId }, deps.encryption);
          const openOrNull = async (v: string | null): Promise<string | null> => (v === null ? null : open(v));
          const workerName = displayName(await fieldWorker.decryptFieldWorkerField(draft.workerNameCiphertext, p.pariwarId, deps.encryption));
          const dates = { startedAt: draft.startedAt.toISOString(), expiresAt: draft.expiresAt.toISOString() };
          if (draft.kind === 'stopped') return { status: 'stopped', workerName, ...dates, told: draft.told };
          if (draft.kind === 'undecided') {
            return {
              status: 'undecided',
              workerName,
              personName: await open(draft.personNameCiphertext),
              ...dates,
              sections: draft.sections,
              otherCodeRecorded: recorded !== null && !ofThisWorker,
              told: draft.told,
            };
          }
          const [personName, dateOfBirth, workplace, designation, nominees] = await Promise.all(
            [draft.personNameCiphertext, draft.detailsCiphertext, draft.workplaceCiphertext, draft.designationCiphertext, draft.nomineesCiphertext].map(openOrNull),
          );
          const contents: RegistrationDraftContents = {
            personName: personName ?? null,
            dateOfBirth: dateOfBirth ?? null,
            workplace: workplace == null ? null : await workplaceNow(p.pariwarId, WorkplacePostingRequest.parse(JSON.parse(workplace))),
            designation: designation ?? null,
            nominees: nominees == null ? null : NomineeDeclareEntry.omit({ memberLink: true }).array().parse(JSON.parse(nominees)),
            photos: draft.photos.filter((k) => !own.includes(k)),
          };
          return { status: 'accepted', workerName, expiresAt: dates.expiresAt, contents, workerCodeRecorded: ofThisWorker, told: draft.told };
        },
      });
    } catch (err) {
      return mapDraftError(err);
    }
  }

  /** The picker cannot draw a listed workplace from an id: its summary as it is NOW, null when it is no longer listed. */
  const workplaceNow = async (pariwarId: ids.PariwarId, chosen: WorkplacePostingRequest): Promise<NonNullable<RegistrationDraftContents['workplace']>> => ({
    request: chosen,
    summary: chosen.choice !== 'workplace' ? null : await inScope(pariwarId, (scopeTx) => memberDomain.getListedWorkplace(scopeTx.tx, pariwarId, chosen.workplaceId)),
  });

  /**
   * One act on its own transaction. The act decides under its locks what there is to do; the audit line follows the COMMIT, because only then is it known
   * whether anything happened (a repeat, an expired draft, one deleted by Submit: nothing, and no line).
   */
  async function act<R extends { readonly kind: string }>(request: FastifyRequest, run: (scopeTx: ScopeTx, p: ReturnType<typeof personOf>) => Promise<R>): Promise<R> {
    const p = personOf(request);
    try {
      return await inScope(p.pariwarId, (scopeTx) => run(scopeTx, p));
    } catch (err) {
      return mapDraftError(err);
    }
  }

  function record(request: FastifyRequest, what: Act, of: { readonly draftId: string; readonly fieldWorkerId: string }): void {
    emitAuthAudit(deps, request, `registration_draft.${what}`, { resourceLocator: `registration_draft:${of.draftId}:field_worker:${of.fieldWorkerId}` });
  }

  async function accept(request: FastifyRequest): Promise<RegistrationDraftAcceptResponse> {
    const out = await act(request, async (scopeTx, p) => {
      const accepted = await drafts.acceptRegistrationDraft(scopeTx.client, p);
      if (accepted.kind !== 'accepted' || accepted.already) return { ...accepted, code: null };
      const code = await codeOf(request, scopeTx)(accepted.fieldWorkerId);
      return { ...accepted, code: code === null ? null : await recordMemberCode(request, scopeTx, { ...p, code }) };
    });
    if (out.kind === 'none') return { result: 'nothing_to_accept' };
    if (out.kind === 'stopped') return { result: 'stopped' };
    if (!out.already) record(request, 'accepted', out);
    if (out.code === 'created') emitAuthAudit(deps, request, 'member_attribution.captured');
    return { result: 'accepted' };
  }

  async function notMe(request: FastifyRequest): Promise<RegistrationDraftDeleteResponse> {
    const out = await act(request, (scopeTx, p) => drafts.refuseRegistrationDraft(scopeTx.client, p, codeOf(request, scopeTx)));
    if (out.kind === 'deleted') {
      record(request, 'refused', out);
      // "Deletes it at once" (`2026-11-27-522` D2 A): the photos' objects too, now that the COMMIT stands.
      await deleteDoomedDraftPhotos(deps, request.log, { pariwarId: personOf(request).pariwarId, draftId: out.draftId });
    }
    return { result: out.kind };
  }

  async function dismiss(request: FastifyRequest): Promise<RegistrationDraftDeleteResponse> {
    const out = await act(request, (scopeTx, p) => drafts.dismissStoppedDraft(scopeTx.client, p));
    if (out.kind === 'deleted') record(request, 'dismissed', out);
    return { result: out.kind };
  }

  return { read, accept, notMe, dismiss };
}
