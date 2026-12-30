// Story 6.39c, Task 4.7 — ONE trustee decides about a claim whose membership had lapsed before the death (`2026-12-25-644` F3 A, `2026-12-26-656`).
// The rules live in `@twt/domain` `claim/lapse-exception-persist.ts` (the writer) and `claim/lapse-exception-read.ts` (which cases, which decision counts).
//
//   · getList   — waiting OR decided, a page at a time: ids, states and who decided. ⛔ A name, a reason, a date of death (AC10), so ⛔ an audit line.
//   · getCase   — one case: the names, both dates, every decision with its reasons. `no-store`; ONE audit line.
//   · readNumber — the claimant's number, behind its own fresh step-up; `precheckNumber` answers a refusal BEFORE a code is sent. `no-store`; ONE audit line.
//   · postDecision — the decision, behind a fresh step-up and the appeal flow's go-live gate (F13). Every refusal the handler or the domain raises is audited.
//
// ⭐ The key only ADMITS (DL10): every route here asks for the OFFICE — a `trustee_panel` grant at this Pariwar. A Super Admin holds the key and is refused.
// ⛔ In an audit line, a log or an error: the reason CODE (it can say a named person was in hospital, and those records are never erased), the texts, a name, a
// number, a date.

import {
  isMemorialTextBlank,
  type LapseClaimantNumberResponse,
  type LapseExceptionCaseResponse,
  type LapseExceptionListQuery,
  type LapseExceptionListResponse,
  type LapseExceptionRequest,
  type LapseExceptionResponse,
  type ReadableErasable,
} from '@twt/contracts';
import { claim, cycleCalendar, ids, kyc, member as memberDomain } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, BadRequestError, ConflictError, ForbiddenError, NotFoundError, ServiceUnavailableError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { decryptNomineeField } from '../nominee/nominee-crypto.js';
import { encryptAppealDecisionRationale } from './appeal-crypto.js';
import { assertAppealFlowLive, isAppealFlowLive } from './appeal-flow-live.js';
import { decryptClaimContactField } from './claim-contact-crypto.js';
import { readDeathDate } from './claim-death-date.js';
import { consideredBankDateView } from './considered-bank-date-view.js';
import { familySeenOf, translateAppealFamilyRefusal } from './claims.appeal-family.handlers.js';
import { heldClaimsAuditContext } from './claims.appeal.handlers.js';
import { actorDisplayOf, adminScope } from './claims.nominee-investigation.handlers.js';
import { readFamilyMarksView, readRefusalView, readVisitView } from './appeal-refusal-view.js';
import { readClaimsHiddenFromReader, withheldReasonOn } from './hidden-reader-notes.js';
import { decryptLapseExceptionText, encryptLapseExceptionText } from './lapse-exception-crypto.js';
import { decodeListCursor, encodeListCursor } from './list-cursor.js';
import { toReadable } from './nominee-finding-crypto.js';

export const LAPSE_EXCEPTION_KEY = 'claim.decide_lapse_exception';
/** DL11a — the appeal decision row needs a rationale; the trustee's own words stay in the new table, which erasure reaches. */
export const LAPSE_APPEAL_RATIONALE = "See the trustee's decision on the lapse.";

/** `lapse_exception.<reason>`. ⛔ Never the domain's detail text. Exhaustive: a new refusal must be given its status here. */
export function translateLapseExceptionError(err: unknown): never {
  // ⭐ Story 6.43 (DL12) — a final no waits until what the family sent has been opened.
  translateAppealFamilyRefusal(err);
  if (err instanceof claim.LapseExceptionRefusedError) {
    const code = `lapse_exception.${err.reason}`;
    switch (err.reason) {
      case 'not_found':
        throw new NotFoundError('Claim not found', code);
      case 'invalid_decision':
        throw new BadRequestError('The decision is incomplete', code);
      case 'not_trustee':
      case 'had_a_part':
        throw new ForbiddenError('You cannot decide this case', code);
      case 'not_waiting':
      case 'check_changed':
      case 'over_90_days':
      case 'refused_before':
      case 'allowed_before':
      case 'family_not_asked':
      case 'id_conflict':
      case 'missing_display':
        throw new ConflictError('The decision was refused', code);
      default: {
        const unreachable: never = err.reason;
        throw new ConflictError('The decision was refused', `lapse_exception.${String(unreachable)}`);
      }
    }
  }
  if (err instanceof claim.ClaimStreamConcurrencyError) {
    throw new ConflictError('The claim changed while this was being recorded — please try again', 'lapse_exception.concurrent');
  }
  throw err;
}

const auditReason = (err: unknown): string => {
  if (err instanceof claim.LapseExceptionRefusedError) return err.reason;
  if (err instanceof claim.AppealFamilyRefusedError) return `family_${err.reason}`;
  if (err instanceof AdminDisplayNameMissingError) return 'missing_display';
  if (err instanceof ServiceUnavailableError) return err.code === 'lapse_exception.number_unavailable' ? 'number_unavailable' : 'appeal_flow_not_live';
  return err instanceof Error ? err.name : 'unknown';
};

export function createLapseExceptionHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const claimIdOf = (request: FastifyRequest) => ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
  const nomineeCallsCleared = (): boolean => deps.config.claimNomineeCallsCleared;
  const onClaim = (claimCaseId: string, context: Record<string, unknown>) => ({
    resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
    context: { claim_case_id: claimCaseId.toLowerCase(), ...context },
  });

  /** The office, ⛔ only the key: these pages say why a named person's family was refused. */
  async function trusteeScope(request: FastifyRequest) {
    const scope = adminScope(request);
    if (!(await claim.isTrusteePanelMember(scope.scopeTx.tx, scope.actorId, scope.pariwarId))) {
      throw new ForbiddenError('A Trustee Panel member of this Pariwar sees these cases', 'lapse_exception.not_trustee');
    }
    return scope;
  }

  /** The claimant's number, or why there is none — a stored value that is no usable number counts as none. */
  async function readClaimantNumber(request: FastifyRequest, claimCaseId: ids.ClaimId): Promise<string | null> {
    const { scopeTx, pariwarId } = adminScope(request);
    const claimant = await claim.readLapseClaimant(scopeTx.tx, pariwarId, claimCaseId, { nomineeCallsCleared: nomineeCallsCleared() });
    if (claimant.mobile === null) return null;
    return claim.resolveCorrectionMobile(claimant.mobile.ciphertext, claimant.mobile.source, pariwarId, enc);
  }

  return {
    /** GET …/lapse-exceptions?list=waiting|decided — AC10. */
    async getList(request: FastifyRequest, reply: FastifyReply): Promise<LapseExceptionListResponse> {
      const { scopeTx, actorId, pariwarId } = await trusteeScope(request);
      const q = request.query as LapseExceptionListQuery;
      const page = { after: decodeListCursor(q.cursor, 'lapse_exception.invalid_cursor'), ...(q.limit !== undefined ? { limit: q.limit } : {}) };
      void reply.header('cache-control', 'no-store');
      if (q.list === 'waiting') {
        const { items, next } = await claim.listWaitingLapseCases(scopeTx.tx, pariwarId, page);
        const markOf = await readFamilyMarksView(request, scopeTx, pariwarId, items.map((c) => c.claimCaseId), actorId);
        return {
          waiting: items.map((c) => {
            // The list holds only checks that say lapsed; the domain's type carries the third value too.
            return { claim_case_id: c.claimCaseId, way: c.way, lapse_outcome: c.lapseOutcome, waiting_since: c.waitingSince.toISOString(), family_sent_at: markOf(c.claimCaseId).family_sent_at };
          }),
          decided: null,
          next_cursor: encodeListCursor(next),
        };
      }
      const { items, next } = await claim.listDecidedLapseCases(scopeTx.tx, pariwarId, page);
      return {
        waiting: null,
        decided: items.map((d) => ({
          exception_id: d.exceptionId,
          claim_case_id: d.claimCaseId,
          decision: d.decision,
          decided_by_display: d.decidedByDisplay,
          decided_at: d.decidedAt.toISOString(),
        })),
        next_cursor: encodeListCursor(next),
      };
    },

    /** GET …/claims/:claimCaseId/lapse-exception — one case (AC10; DL10a). */
    async getCase(request: FastifyRequest, reply: FastifyReply): Promise<LapseExceptionCaseResponse> {
      const { scopeTx, actorId, pariwarId } = await trusteeScope(request);
      const claimCaseId = claimIdOf(request);
      const db = scopeTx.tx;
      const lapseCase = await claim.readLapseCaseOfClaim(db, pariwarId, claimCaseId);
      const decisions = lapseCase === null ? [] : await claim.listLapseDecisionsOfClaim(db, pariwarId, claimCaseId);
      // A claim that never waited for a trustee has no page here: ⛔ a way to read any member's dates by claim id.
      if (lapseCase === null || (lapseCase.way === null && decisions.length === 0)) throw new NotFoundError('No case for a trustee on this claim', 'lapse_exception.not_found');
      const standing = await claim.lapseCaseViewerStanding(db, pariwarId, lapseCase, actorId);
      const hadAPart = standing === 'had_a_part';
      // ⭐ Story 6.43 (DL22) — whoever may decide this case NOW sees the refusal under review; its note is a staff note, withheld like every other from a reader whose
      // own ground visit here is pending.
      const refusal =
        lapseCase.way !== null && standing === 'may_decide'
          ? await readRefusalView(
              deps,
              request,
              scopeTx,
              pariwarId,
              claimCaseId,
              withheldReasonOn(
                await readClaimsHiddenFromReader(scopeTx.client, db, pariwarId, [claimCaseId], actorId, { label: 'lapse_case_own_visit_pending', log: request.log }),
                claimCaseId,
              ),
            )
          : null;
      const live = await isAppealFlowLive(scopeTx, pariwarId);
      const check = lapseCase.liveCheck;

      const deathDate = await readDeathDate(db, pariwarId, claimCaseId, enc, request.log);
      // ⭐ Story 6.39d — the yearly fee's bank date the live check CONSIDERED, and no other, superseded or not: one recorded since then belongs to the next check,
      // and the page would show another day than the check the trustee reads.
      const considered = check?.feeBankDateId == null ? null : await claim.getFeeBankDateRecord(db, pariwarId, claimCaseId, check.feeBankDateId);
      const renewal = considered?.paymentKind === 'renewal' ? considered : null;
      const lapse =
        deathDate.state === 'readable'
          ? await memberDomain.readLapseAtDeath(
              scopeTx.client,
              pariwarId,
              lapseCase.deceasedMemberId,
              deathDate.date,
              renewal === null ? null : { receiptId: renewal.feeReceiptId, bankCreditDate: renewal.bankCreditDate },
            )
          : null;
      const holding = await claim.readCheckHoldingAClaim(db, pariwarId, claimCaseId);
      const [enteredAfterLapse] =
        check?.graceExpiredEventId == null ? [] : await claim.readPaymentsEnteredAfterLapse(db, pariwarId, lapseCase.deceasedMemberId, check.graceExpiredEventId);
      // `2026-12-29-720` — judged by the LIVE record: a correction recorded since the check has looked too.
      const awaitingBankDate =
        check?.graceExpiredEventId == null
          ? null
          : claim.renewalEntryAwaitingBankDate(enteredAfterLapse, await claim.getLiveFeeBankDate(db, pariwarId, claimCaseId), check.graceExpiredEventId);
      // The dates are shown only while they are the live check's own lapse; after a changed record they would describe another one.
      const lapsed = lapse?.kind === 'lapsed' && lapse.graceExpiredEventId === check?.graceExpiredEventId ? lapse : null;

      const memberName = await kyc.getMemberNameCiphertext(db, pariwarId, lapseCase.deceasedMemberId);
      const claimant = await claim.readLapseClaimant(db, pariwarId, claimCaseId, { nomineeCallsCleared: nomineeCallsCleared() });
      const text = (what: string, c: string): Promise<ReadableErasable> => toReadable(request, what, () => decryptLapseExceptionText(c, pariwarId, enc));

      const views: LapseExceptionCaseResponse['decisions'] = [];
      for (const d of decisions) {
        views.push({
          exception_id: d.exceptionId,
          decision: d.decision,
          reason_code: d.reasonCode,
          reasons: await text('lapse_exception.reasons', d.exceptionReasonsCiphertext),
          proof: d.exceptionProofCiphertext === null ? null : await text('lapse_exception.proof', d.exceptionProofCiphertext),
          family_contact: d.familyContact,
          decided_by_display: d.decidedByDisplay,
          decided_at: d.decidedAt.toISOString(),
        });
      }
      const claimantName = claimant.name;
      const response: LapseExceptionCaseResponse = {
        claim_case_id: claimCaseId,
        way: lapseCase.way,
        viewer_had_a_part: hadAPart,
        appeal_flow_live: live,
        outcomes: hadAPart || !live ? [] : [...claim.lapseCaseOutcomes(lapseCase)],
        membership_check_id: check?.checkId ?? null,
        lapse_outcome: check?.lapseOutcome ?? null,
        deceased_name: memberName === null ? null : await toReadable(request, 'lapse_exception.member_name', () => decryptKycField(memberName, pariwarId, enc)),
        date_of_death: deathDate.state === 'readable' ? deathDate.date : null,
        lapsed_on: lapsed?.lapsedOn ?? null,
        days_from_lapse_to_death: lapsed?.daysFromLapseToDeath ?? null,
        renewal_bank_date: consideredBankDateView(renewal),
        renewal_entered_on: awaitingBankDate === null ? null : cycleCalendar.istDateOf(awaitingBankDate.paidAt),
        // The writer's own conditions (`renewal-reference-persist.ts`), and only on a case this trustee may decide (DL9).
        can_enter_renewal_reference: lapseCase.way !== null && !hadAPart && live && holding !== null && !holding.feeBlocks && holding.lapseHolds,
        claimant_name:
          claimantName === null
            ? null
            : await toReadable(request, 'lapse_exception.claimant_name', () =>
                claimantName.source === 'member_nominee'
                  ? decryptNomineeField(claimantName.ciphertext, pariwarId, enc)
                  : decryptClaimContactField(claimantName.ciphertext, pariwarId, enc),
              ),
        claimant_number: claimant.number,
        counted_decision:
          lapseCase.counted === null
            ? null
            : {
                claim_case_id: lapseCase.counted.claimCaseId,
                decision: lapseCase.counted.decision,
                decided_by_display: lapseCase.counted.decidedByDisplay,
                decided_at: lapseCase.counted.decidedAt.toISOString(),
              },
        decisions: views,
        refusal,
        inspector_visit: await readVisitView(request, scopeTx, pariwarId, claimCaseId),
      };
      void reply.header('cache-control', 'no-store');
      emitAuthAudit(deps, request, 'admin_claim.lapse_exception_read', {
        actorId,
        pariwarId,
        ...onClaim(claimCaseId, { way: lapseCase.way, decisions: decisions.map((d) => ({ exception_id: d.exceptionId, decision: d.decision })) }),
      });
      return response;
    },

    /** Before the step-up: a trustee is ⛔ sent a code for a number there is not, or for a case that does not wait. */
    async precheckNumber(request: FastifyRequest): Promise<void> {
      const { scopeTx, actorId, pariwarId } = await trusteeScope(request);
      const claimCaseId = claimIdOf(request);
      const lapseCase = await claim.readLapseCaseOfClaim(scopeTx.tx, pariwarId, claimCaseId);
      if (lapseCase === null || lapseCase.way === null) throw new NotFoundError('No case waits for a trustee on this claim', 'lapse_exception.not_found');
      if ((await claim.lapseCaseViewerStanding(scopeTx.tx, pariwarId, lapseCase, actorId)) !== 'may_decide') {
        throw new ForbiddenError('You cannot decide this case', 'lapse_exception.had_a_part');
      }
      const { number } = await claim.readLapseClaimant(scopeTx.tx, pariwarId, claimCaseId, { nomineeCallsCleared: nomineeCallsCleared() });
      if (number !== 'available') throw new ConflictError('There is no number to show for the claimant', 'lapse_exception.no_number', { reason: number });
    },

    /** GET …/lapse-exception/number — the claimant's number, once per step-up. */
    async readNumber(request: FastifyRequest, reply: FastifyReply): Promise<LapseClaimantNumberResponse> {
      const { actorId, pariwarId } = adminScope(request);
      const claimCaseId = claimIdOf(request);
      void reply.header('cache-control', 'no-store');
      let number: string | null;
      try {
        number = await readClaimantNumber(request, claimCaseId);
      } catch (err) {
        // The error's class only: an envelope parser's message can repeat the stored value.
        request.log.warn({ claimCaseId, err: err instanceof Error ? err.name : 'unknown' }, 'lapse-exception: the claimant’s number could not be read');
        throw new ServiceUnavailableError('The number could not be read just now — try again in a minute', 'lapse_exception.number_unavailable');
      }
      if (number === null) throw new ConflictError('There is no number to show for the claimant', 'lapse_exception.no_number', { reason: 'no_record' });
      emitAuthAudit(deps, request, 'admin_claim.lapse_exception_contact_read', { actorId, pariwarId, ...onClaim(claimCaseId, {}) });
      return { number };
    },

    /** POST …/lapse-exception — AC6. */
    async postDecision(request: FastifyRequest, reply: FastifyReply): Promise<LapseExceptionResponse> {
      const { scopeTx: readTx, actorId, pariwarId } = adminScope(request);
      const claimCaseId = claimIdOf(request);
      const b = request.body as LapseExceptionRequest;
      const reasons = isMemorialTextBlank(b.reasons) ? '' : b.reasons;
      const proof = b.proof === undefined || isMemorialTextBlank(b.proof) ? null : b.proof;
      const audited = (context: Record<string, unknown>) => ({ actorId, pariwarId, ...onClaim(claimCaseId, { decision: b.decision, ...context }) });
      try {
        const actorDisplay = await actorDisplayOf(deps, actorId);
        claim.assertLapseExceptionShape({
          claimCaseId,
          decision: b.decision,
          reasonCode: b.reason_code ?? null,
          hasReasons: reasons !== '',
          hasProof: proof !== null,
          familyContact: b.family_contact ?? null,
          notInvolvedConfirmed: b.not_involved_confirmed,
          actorDisplay,
        });
        await assertAppealFlowLive(readTx, pariwarId);
        // "I could not reach them" is believed only when there was a number to try. A number that cannot be READ is ⛔ "none": nothing is recorded, and the
        // trustee is told to try again, ⛔ that they did not ask.
        let contactNumberAvailable = false;
        if (b.family_contact === 'could_not_reach') {
          try {
            contactNumberAvailable = (await readClaimantNumber(request, claimCaseId)) !== null;
          } catch (err) {
            request.log.warn({ claimCaseId, err: err instanceof Error ? err.name : 'unknown' }, 'lapse-exception: the claimant’s number could not be read');
            throw new ServiceUnavailableError('The number could not be read just now — try again in a minute', 'lapse_exception.number_unavailable');
          }
        }
        // The KMS work, ⛔ under a lock.
        const [reasonsCiphertext, proofCiphertext, appealRationaleCiphertext] = [
          await encryptLapseExceptionText(reasons, pariwarId, enc),
          proof === null ? null : await encryptLapseExceptionText(proof, pariwarId, enc),
          await encryptAppealDecisionRationale(LAPSE_APPEAL_RATIONALE, pariwarId, enc),
        ];

        const scopeTx = await openScopeTx(deps, pariwarId);
        let ok = false;
        let result: claim.DecideLapseExceptionResult;
        try {
          await assertAppealFlowLive(scopeTx, pariwarId);
          result = await claim.decideLapseException(scopeTx.client, {
            exceptionId: ids.claimLapseExceptionId(b.exception_id),
            claimCaseId,
            pariwarId,
            membershipCheckId: b.membership_check_id,
            decision: b.decision,
            reasonCode: b.reason_code ?? null,
            reasonsCiphertext,
            proofCiphertext,
            familyContact: b.family_contact ?? null,
            contactNumberAvailable,
            notInvolvedConfirmed: b.not_involved_confirmed,
            appealRationaleCiphertext,
            actorId,
            actorDisplay,
            actor: 'trustee',
            familySeen: familySeenOf(b.family_seen),
          });
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
        if (!result.replayed) {
          emitAuthAudit(deps, request, 'admin_claim.lapse_exception_decided', audited({
            exception_id: result.exceptionId,
            way: result.way,
            ...heldClaimsAuditContext(request, claimCaseId, result.appeal?.heldClaims),
          }));
        }
        void reply.status(result.replayed ? 200 : 201);
        return {
          exception_id: result.exceptionId,
          claim_case_id: claimCaseId,
          decision: result.decision,
          decided_at: result.decidedAt.toISOString(),
          claim_state: result.claimState,
          replayed: result.replayed,
        };
      } catch (err) {
        emitAuthAudit(deps, request, 'admin_claim.lapse_exception_rejected', audited({ reason: auditReason(err) }));
        return translateLapseExceptionError(err);
      }
    },
  };
}
