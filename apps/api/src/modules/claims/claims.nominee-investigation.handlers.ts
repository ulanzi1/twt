// Story 6.22c, Task 2 — a nominee who may have taken part in a fraud: the seven acts, the one read for three readers, and the work-list
// (AC3, AC5, AC9; `2026-12-25-649` Q1–Q3; `2026-12-26-651` Q1 (a)). The rules live in `@twt/domain` `claim/nominee-investigation-persist.ts`.
//
// WHO READS WHAT (AC9): notes go ONLY to those who decide — a holder of `claim.record_nominee_finding` at the claim's district, and the trustee's
// page. The helpline reads the names, the number to call and the line to READ OUT, ⛔ ever a note. The console's other readers see that a note exists.

import { isMemorialTextBlank } from '@twt/contracts';
import type {
  DeciderNote,
  InvestigatedPerson,
  NomineeCallRequest,
  NomineeDoubtRequest,
  NomineeFindingRequest,
  NomineeInvestigationResponse,
  NomineeNotReachedRequest,
  NomineePersonAnswerRequest,
  NomineeReviewRequest,
  NomineeStepResponse,
  NomineeWorkQuery,
  NomineeWorkResponse,
  ReadableErasable,
} from '@twt/contracts';
import { claim, encryption, ids, kyc, nominee, rbac } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { decryptNomineeField } from '../nominee/nominee-crypto.js';
import { geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { decryptFindingField, encryptFindingField, toReadable } from './nominee-finding-crypto.js';
import { nomineeFindingWaitDetails } from './nominee-finding-wait-message.js';

export const NOMINEE_DOUBT_KEY = 'claim.raise_nominee_doubt';
export const NOMINEE_FINDING_KEY = 'claim.record_nominee_finding';
export const NOMINEE_REVIEW_KEY = 'claim.decide_nominee_review';
export const SUCCESSION_DECIDE_KEY = 'claim.authorise_succession_payment';
export const SUCCESSION_RECORD_KEY = 'claim.record_succession_claim';
/** The console's own read key: every viewer of the claim sees THAT a nominee is looked into, by whom and when. */
export const NOMINEE_CONSOLE_READ_KEY = 'claim.verify';

const CLASS = encryption.CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS;

export function adminScope(request: FastifyRequest) {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId) };
}

export async function actorDisplayOf(deps: AppDeps, actorId: string): Promise<string> {
  const display = await getDisplayName(deps.pool, actorId);
  if (display == null || display.trim() === '') throw new AdminDisplayNameMissingError(actorId);
  return display;
}

/** `nominee_investigation.<reason>`. ⛔ Never the domain's detail text: it says what the domain knew. */
export function translateInvestigationRefusal(err: unknown): never {
  if (err instanceof claim.NomineeInvestigationRefusedError) {
    const code = `nominee_investigation.${err.reason}`;
    switch (err.reason) {
      case 'claim_not_found':
      case 'investigation_not_found':
        throw new NotFoundError('Not found', code);
      case 'missing_note':
      case 'missing_told_reason':
      case 'failed_calls_invalid':
        throw new BadRequestError('The step is incomplete', code);
      default:
        throw new ConflictError('The step was refused', code);
    }
  }
  if (err instanceof claim.ClaimStreamConcurrencyError) {
    throw new ConflictError('The claim changed while the step was being recorded — please try again', 'nominee_investigation.concurrent');
  }
  throw err;
}

const auditReason = (err: unknown): string =>
  err instanceof claim.NomineeInvestigationRefusedError
    ? err.reason
    : err instanceof claim.ClaimStreamConcurrencyError
      ? 'concurrent'
      : err instanceof AdminDisplayNameMissingError
        ? 'missing_display'
        : err instanceof Error
          ? err.name
          : 'unknown';

export function createNomineeInvestigationHandlers(deps: AppDeps) {
  const enc = deps.encryption;

  /**
   * One act: encrypt first (⛔ KMS under a lock), then the write in its OWN transaction, then its audit line — the refusal's too. A replay
   * writes ⛔ line. ⛔ The request's scope transaction: it is read-only context, and the act must commit by itself.
   */
  async function act(
    request: FastifyRequest,
    reply: FastifyReply,
    name: string,
    texts: { readonly note?: string | undefined; readonly toldReason?: string },
    write: (
      client: Parameters<typeof claim.raiseNomineeDoubt>[0],
      base: Omit<claim.RaiseNomineeDoubtInput, 'nomineeVersionId' | 'stepId' | 'noteCiphertext'>,
      sealed: { readonly note: string | null; readonly toldReason: string | null },
    ) => Promise<claim.NomineeStepResult>,
  ): Promise<NomineeStepResponse> {
    const { actorId, pariwarId } = adminScope(request);
    const { claimCaseId } = request.params as { claimCaseId: string };
    const audited = (fields: Record<string, unknown>) => ({
      actorId,
      pariwarId,
      resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
      context: { claim_case_id: claimCaseId.toLowerCase(), act: name, ...fields },
    });
    try {
      const actorDisplay = await actorDisplayOf(deps, actorId);
      // ⛔ An "empty" note made of invisible characters (the 6.22 rule): the domain sees a blank and refuses it by name.
      const seal = async (v: string | undefined) => (v === undefined ? null : isMemorialTextBlank(v) ? '' : encryptFindingField(v, CLASS, pariwarId, enc));
      const sealed = { note: await seal(texts.note), toldReason: await seal(texts.toldReason) };
      const scopeTx = await openScopeTx(deps, pariwarId);
      let ok = false;
      let result: claim.NomineeStepResult;
      try {
        result = await write(scopeTx.client, { claimCaseId: ids.claimId(claimCaseId), pariwarId, actorId, actorDisplay, actor: 'operator' }, sealed);
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      if (!result.replayed) {
        emitAuthAudit(
          deps,
          request,
          'admin_claim.nominee_step_recorded',
          audited({
            step: result.step,
            step_id: result.stepId,
            investigation_id: result.investigationId,
            finding_id: result.findingId,
            recorded_on_claim_case_id: result.recordedOnClaimCaseId,
            claims_to_approve_again: result.movedBackClaimIds,
          }),
        );
      }
      void reply.status(result.replayed ? 200 : 201);
      return {
        claim_case_id: claimCaseId.toLowerCase(),
        investigation_id: result.investigationId.toLowerCase(),
        step_id: result.stepId,
        step: result.step,
        claims_to_approve_again: [...result.movedBackClaimIds],
        replayed: result.replayed,
      };
    } catch (err) {
      emitAuthAudit(deps, request, 'admin_claim.nominee_step_rejected', audited({ reason: auditReason(err) }));
      return translateInvestigationRefusal(err);
    }
  }

  const stepId = (id: string) => ids.claimNomineeInvestigationStepId(id);

  /** The one read. `audience` decides what is decrypted — ⛔ what is merely hidden on a screen. */
  async function read(request: FastifyRequest, reply: FastifyReply, audience: 'console' | 'helpline' | 'trustee'): Promise<NomineeInvestigationResponse> {
    const { scopeTx, actorId, pariwarId } = adminScope(request);
    const { claimCaseId } = request.params as { claimCaseId: string };
    const row = await claim.getClaimCase(scopeTx.tx, pariwarId, ids.claimId(claimCaseId));
    if (!row) throw new NotFoundError('Not found', 'nominee_investigation.claim_not_found');
    const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
    request.scopeGrants = grants;
    const district = request.nomineeNameCheckDistrict ?? null;
    const holdsAtDistrict = (key: string) =>
      rbac.hasPermission(grants, key, { dimension: 'district', value: district, pariwarId }, { resolver: geoTreeResolverForRequest(request) });
    const decides = audience === 'console' && holdsAtDistrict(NOMINEE_FINDING_KEY);
    const mayRaise = audience !== 'trustee' && holdsAtDistrict(NOMINEE_DOUBT_KEY);
    const isTrustee = audience === 'trustee' && (await claim.isTrusteePanelMember(scopeTx.tx, actorId, pariwarId));
    // ⭐ AC9 — *"Notes go only to those who decide."* The trustee's page is read by a key a derived `super_admin` also holds: ⛔ the key, the office.
    const readsNotes = decides || isTrustee;

    const { records, clock } = await claim.readNomineeStepRecords(scopeTx.tx, pariwarId, row.deceasedMemberId);
    const investigations = claim.foldNomineeInvestigations(records, clock);
    const declaration = await claim.getEffectiveNomineeDeclaration(scopeTx.tx, pariwarId, row.claimCaseId);
    const wait = await claim.readNomineeFindingWait(scopeTx.tx, pariwarId, row.claimCaseId, row.deceasedMemberId);

    // Names, one decrypt per version. A person is shown by their NEWEST version named here: a correction fixes the name everywhere.
    const versionOf = new Map<string, string>();
    for (const r of records) versionOf.set(r.rootVersionId, r.nomineeVersionId);
    for (const p of declaration.standing) versionOf.set(p.rootVersionId, p.versionId);
    const versions = new Map(
      (await nominee.getNomineeVersionsByIds(scopeTx.tx, pariwarId, [...new Set(versionOf.values())])).map((v) => [v.versionId as string, v]),
    );
    let decrypted = 0;
    const readable = async (what: string, get: () => Promise<string>): Promise<ReadableErasable> => {
      decrypted += 1;
      return toReadable(request, what, get);
    };
    // ⭐ H2 — the ONE nominee who is now to receive the whole amount. ⛔ When two stand, ⛔ before the wait is over.
    const settled = wait === null || wait.reason === 'relatives_disagree';
    const mayTellTheOther = settled && declaration.status === 'effective' && declaration.entries.length === 1 && declaration.liveFindingIds.length > 0;
    const toCall = new Set<string>([
      ...investigations.flatMap((i) => i.people.map((p) => p.rootVersionId)),
      ...(mayTellTheOther ? declaration.standing.filter((p) => p.disqualifiedByFindingId === null).map((p) => p.rootVersionId as string) : []),
    ]);
    const nominees = new Map<string, ReadableErasable>();
    const mobiles = new Map<string, ReadableErasable>();
    for (const [root, versionId] of versionOf) {
      const v = versions.get(versionId);
      const name = v?.nameCiphertext ?? null;
      nominees.set(root, name === null ? { state: 'unreadable' } : await readable('nominee_name', () => decryptNomineeField(name, pariwarId, enc)));
      const mobile = v?.mobileCiphertext ?? null;
      if (audience === 'helpline' && toCall.has(root)) {
        mobiles.set(root, mobile === null ? { state: 'unreadable' } : await readable('nominee_mobile', () => decryptNomineeField(mobile, pariwarId, enc)));
      }
    }
    const nameOf = (root: string): ReadableErasable => nominees.get(root) ?? { state: 'unreadable' };
    const noteOf = async (ciphertext: string | null): Promise<DeciderNote | null> =>
      ciphertext === null ? null : readsNotes ? readable('note', () => decryptFindingField(ciphertext, CLASS, pariwarId, enc)) : { state: 'withheld' };

    let memberName: ReadableErasable | null = null;
    if (audience !== 'console') {
      const ciphertext = (await kyc.getMemberKycProfile(scopeTx.tx, pariwarId, row.deceasedMemberId))?.nameCiphertext ?? null;
      memberName = ciphertext === null ? { state: 'unreadable' } : await readable('member_name', () => decryptKycField(ciphertext, pariwarId, enc));
    }

    const views: NomineeInvestigationResponse['investigations'] = [];
    for (const inv of investigations) {
      const mine = records.filter((r) => r.investigationId === inv.investigationId);
      const raisedIt = claim.isSameActorId(inv.raisedByActorId, actorId);
      const told = mine.find((r) => r.step === 'found_took_part')?.toldReasonCiphertext ?? null;
      const people: InvestigatedPerson[] = inv.people.map((p) => ({
        person_id: p.rootVersionId,
        via: p.via,
        name: nameOf(p.rootVersionId),
        review: p.review,
        ends_on: p.endsOn,
        mobile: audience === 'helpline' ? (mobiles.get(p.rootVersionId) ?? { state: 'unreadable' }) : null,
        can_review: isTrustee && inv.live && p.review === 'asked' && !claim.hadAPartInFinding(inv, p.rootVersionId, actorId),
      }));
      const steps = [];
      for (const s of mine) {
        steps.push({
          step: s.step,
          person_id: s.rootVersionId,
          actor_display: s.actorDisplay,
          acted_at: s.actedAt.toISOString(),
          failed_call_dates: s.failedCallDates === null ? null : [...s.failedCallDates],
          note: await noteOf(s.noteCiphertext),
        });
      }
      views.push({
        investigation_id: inv.investigationId,
        raised_on_this_claim: inv.claimCaseId === row.claimCaseId,
        outcome: inv.outcome,
        raised_person_id: inv.raisedRootVersionId,
        raised_person_name: nameOf(inv.raisedRootVersionId),
        stands: inv.live,
        waits_on: inv.outcome === 'open' ? await claim.readNomineeDecisionWaitsOn(scopeTx.tx, pariwarId, row.deceasedMemberId, inv.raisedByActorId) : null,
        // The helpline READS it out; those who decide see what will be read. ⛔ Anybody else.
        told_reason:
          told === null
            ? null
            : readsNotes || audience === 'helpline'
              ? await readable('told_reason', () => decryptFindingField(told, CLASS, pariwarId, enc))
              : { state: 'withheld' },
        people,
        steps,
        can_decide: decides && inv.outcome === 'open' && !raisedIt,
        can_answer: decides && inv.live && !raisedIt,
        viewer_raised_it: raisedIt,
      });
    }

    const raisable = (claim.NOMINEE_DOUBT_RAISABLE_STATES as readonly string[]).includes(row.currentState);
    const standing = declaration.standing.map((p) => {
      const roots = claim.samePersonRoots(investigations, p.rootVersionId);
      const theirs = investigations.filter((i) => [i.raisedRootVersionId, ...i.people.map((x) => x.rootVersionId)].some((r) => roots.has(r)));
      return {
        person_id: p.rootVersionId,
        nominee_version_id: p.versionId,
        declared_rank: p.declaredRank,
        name: nameOf(p.rootVersionId),
        mobile:
          audience === 'helpline' && mayTellTheOther && p.disqualifiedByFindingId === null
            ? (mobiles.get(p.rootVersionId) ?? { state: 'unreadable' as const })
            : null,
        found: p.disqualifiedByFindingId !== null,
        to_tell_apart: p.unansweredFindingIds
          .map((f) => investigations.find((i) => i.findingId === f)?.investigationId)
          .filter((x): x is string => x !== undefined),
        can_raise:
          mayRaise &&
          raisable &&
          p.disqualifiedByFindingId === null &&
          p.unansweredFindingIds.length === 0 &&
          !theirs.some((i) => i.outcome === 'open') &&
          theirs.length < claim.NOMINEE_INVESTIGATIONS_PER_PERSON,
      };
    });

    void reply.header('cache-control', 'no-store');
    emitAuthAudit(deps, request, 'admin_claim.nominee_investigation_read', {
      actorId,
      pariwarId,
      resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
      context: { claim_case_id: claimCaseId.toLowerCase(), audience, investigations: investigations.length, fields_decrypted: decrypted, notes_shown: readsNotes },
    });
    return {
      claim_case_id: row.claimCaseId,
      claim_state: row.currentState,
      member_name: memberName,
      declaration_status: declaration.status,
      nobody_left: declaration.emptiedBy === 'disqualification',
      standing,
      investigations: views,
      wait: wait === null ? null : nomineeFindingWaitDetails(wait),
      review_ends_on_if_told_today: claim.nomineeReviewEndsOn(clock),
      may_tell_the_other: mayTellTheOther,
    };
  }

  return {
    postRaise: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineeDoubtRequest;
      return act(request, reply, 'raise', { note: b.note }, (client, base, s) =>
        claim.raiseNomineeDoubt(client, { ...base, stepId: stepId(b.step_id), nomineeVersionId: b.nominee_version_id, noteCiphertext: s.note! }),
      );
    },
    postFinding: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineeFindingRequest;
      const texts = b.outcome === 'took_part' ? { note: b.note, toldReason: b.told_reason } : { note: b.note };
      return act(request, reply, 'finding', texts, (client, base, s) => {
        const common = { ...base, stepId: stepId(b.step_id), investigationId: b.investigation_id, noteCiphertext: s.note! };
        return claim.recordNomineeFinding(
          client,
          b.outcome === 'took_part'
            ? { ...common, outcome: 'took_part', findingId: ids.claimNomineeFindingId(b.finding_id), toldReasonCiphertext: s.toldReason! }
            : { ...common, outcome: 'not_took_part' },
        );
      });
    },
    postAnswer: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineePersonAnswerRequest;
      return act(request, reply, 'answer', { note: b.note }, (client, base, s) =>
        claim.answerNomineePerson(client, {
          ...base, stepId: stepId(b.step_id), investigationId: b.investigation_id, nomineeVersionId: b.nominee_version_id, answer: b.answer, noteCiphertext: s.note!,
        }),
      );
    },
    postTold: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineeCallRequest;
      return act(request, reply, 'told', { note: b.note }, (client, base, s) =>
        claim.recordNomineeTold(client, { ...base, stepId: stepId(b.step_id), investigationId: b.investigation_id, rootVersionId: b.person_id.toLowerCase(), noteCiphertext: s.note || null }),
      );
    },
    postNotReached: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineeNotReachedRequest;
      return act(request, reply, 'not_reached', { note: b.note }, (client, base, s) =>
        claim.recordNomineeNotReached(client, {
          ...base, stepId: stepId(b.step_id), investigationId: b.investigation_id, rootVersionId: b.person_id.toLowerCase(), noteCiphertext: s.note || null, failedCallDates: b.failed_call_dates,
        }),
      );
    },
    postReviewAsked: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineeCallRequest;
      return act(request, reply, 'review_asked', { note: b.note }, (client, base, s) =>
        claim.recordNomineeReviewAsked(client, { ...base, stepId: stepId(b.step_id), investigationId: b.investigation_id, rootVersionId: b.person_id.toLowerCase(), noteCiphertext: s.note || null }),
      );
    },
    postReview: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as NomineeReviewRequest;
      return act(request, reply, 'review', { note: b.note }, (client, base, s) =>
        claim.decideNomineeReview(client, {
          ...base, actor: 'trustee', stepId: stepId(b.step_id), investigationId: b.investigation_id, rootVersionId: b.person_id.toLowerCase(), decision: b.decision, noteCiphertext: s.note!,
        }),
      );
    },
    getConsole: (request: FastifyRequest, reply: FastifyReply) => read(request, reply, 'console'),
    getHelpline: (request: FastifyRequest, reply: FastifyReply) => read(request, reply, 'helpline'),
    getTrustee: (request: FastifyRequest, reply: FastifyReply) => read(request, reply, 'trustee'),

    /** ⭐ N8 — what waits for THIS viewer's offices, each kind under its own key at its own scope. ⛔ A name. */
    async getWork(request: FastifyRequest): Promise<NomineeWorkResponse> {
      const { scopeTx, actorId, pariwarId } = adminScope(request);
      const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
      const resolver = geoTreeResolverForRequest(request);
      const here = (key: string) => rbac.hasPermission(grants, key, { dimension: 'pariwar', value: pariwarId, pariwarId }, { resolver });
      const trustee = await claim.isTrusteePanelMember(scopeTx.tx, actorId, pariwarId);
      const { items, truncated } = await claim.listNomineeWork(scopeTx.tx, pariwarId);
      // ⭐ ONE row per kind per claim: its panel holds everybody, and two rows alike cannot be told apart on a screen. The oldest wait is kept
      // (the list comes oldest first), and it is the viewer's if ANY of what it stands for is.
      const rows = new Map<string, NomineeWorkResponse['items'][number]>();
      for (const i of items) {
        let shown: boolean;
        let notYours = false;
        const notPanel = !trustee && (i.kind === 'review' || i.kind === 'authorise' || i.kind === 'authorised');
        switch (i.kind) {
          case 'decide':
          case 'identify':
            shown = rbac.hasPermission(grants, NOMINEE_FINDING_KEY, { dimension: 'district', value: i.district, pariwarId }, { resolver });
            notYours = i.investigation !== null && claim.isSameActorId(i.investigation.raisedByActorId, actorId);
            break;
          case 'tell':
            shown = here(NOMINEE_DOUBT_KEY);
            break;
          case 'find_successor':
            shown = here(SUCCESSION_RECORD_KEY);
            break;
          case 'review':
            shown = here(NOMINEE_REVIEW_KEY);
            notYours = !trustee || (i.investigation !== null && i.rootVersionId !== null && claim.hadAPartInFinding(i.investigation, i.rootVersionId, actorId));
            break;
          case 'authorise':
          case 'authorised': {
            shown = here(SUCCESSION_DECIDE_KEY);
            if (shown) {
              const { investigations } = await claim.readNomineeInvestigationsOfDeath(scopeTx.tx, pariwarId, i.deceasedMemberId);
              notYours = !trustee || claim.hadAPartInDeath(investigations, actorId);
            }
            break;
          }
        }
        if (!shown) continue;
        const key = `${i.kind}:${i.claimCaseId}`;
        const listed = rows.get(key);
        if (listed !== undefined) {
          listed.not_yours = listed.not_yours && notYours;
          continue;
        }
        rows.set(key, { kind: i.kind, claim_case_id: i.claimCaseId, claim_state: i.claimState, district: i.district, since: i.since.toISOString(), not_yours: notYours, not_panel: notPanel });
      }
      const out: NomineeWorkResponse['items'] = [...rows.values()];
      // The page is cut AFTER the viewer's own filter: their rows are never crowded out by rows they cannot see.
      const { limit } = request.query as NomineeWorkQuery;
      return { items: out.slice(0, limit), truncated: truncated || out.length > limit };
    },
  };
}
