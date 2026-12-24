// Story 6.22d — the fraud register's MEMBER BAN: HTTP handlers (Task 6; AC3–AC7, AC9, AC10; DL4, DL5 A, DL6 A, DL15 A; the
// sanction `-238` cl. 2–5, `-240` cl. 5, `-477` Q5 / Q6, the Panel's `-623`). The domain writers decide; these handlers encrypt,
// resolve the actor's display name, orchestrate the ONE imposing / lifting transaction across Pariwars, map refusals and audit.
//
//   (a) POST …/admin/fraud-register/findings/:findingId/refer — the Pariwar Admin (`member.refer_fraud_ban`, pariwar).
//   (b) POST …/admin/fraud-register/bans/:banId/impose        — a Trustee Panel member (`member.impose_fraud_ban`, step-up).
//   (c) POST …/admin/fraud-register/bans/:banId/decline       — the same key, step-up and separation (PQ1 B).
//   (d) POST …/admin/fraud-register/bans/:banId/lift          — the Super Admin (`member.lift_fraud_ban`, step-up).
//   (e) GET  …/admin/fraud-register                           — the register page (`member.view_fraud_bans`; audited when it
//                                                                decrypts; `Cache-Control: no-store`).
//
// ⭐ THE IMPOSING ACT (DL15 A, DL5 A — the Task 1.2 spike proved one transaction can re-scope): BEFORE the transaction — the plaintext
// guards (G2), the membership set by the person key on `servicePool` (DL2 A), and every encryption under ITS Pariwar (⛔ KMS inside a
// tenant tx — TR12). INSIDE one transaction, opened in the ORIGIN: the register write (every actor check runs here, BEFORE the first
// hop), then per membership: hop (`SET LOCAL app.pariwar_id`) → re-confirm it (a change ⇒ 409 `memberships_changed`) → suspend at
// `now`, terminate at `now + 1 ms` (TR2) through `moderateMember` on the reserved `financial-fraud` ground (`-623` Q4 A), the imposer
// the actor on BOTH (so §8.8 excludes them from the appeal — AC7) → `member.fraud_ban.imposed` → sessions revoked → in a Pariwar other
// than the origin, the Pariwar Admins' email rows (AC10). AFTER the commit (best-effort, as `performAction`): the ban's audit line,
// each membership's moderation audit lines (its own Pariwar), and ONE termination notice per ended membership (⛔ the suspension's).
//
// ⛔ PQ6 A: in a Pariwar other than the origin, the moderation acts carry FIXED lines — ⛔ the impose form's text — so that Pariwar's
// ordinary moderation history never shows the origin's reasons.
//
// ── DELIBERATE: the TENANT BYPASSES of the imposing and lifting acts (family 9) ──
// (1) the servicePool pre-reads (`readFraudBanSubjectMemberships`, `readFraudBanImposeContext`, `readOpenFraudBansForSubject` —
//     each documents its own bounds); (2) ONE transaction that RE-SCOPES across Pariwars (`setPariwarScope` per membership —
//     `SET LOCAL app.pariwar_id` as `twt_app`, so RLS stays ON in every hop: each write lands only where the hop allows, the Task 1.2
//     spike proved a skipped hop refuses).
// AUTHORITY: `-477` Q6 A, `-623` Q2 A (one act ends every membership), `-623` Q6 A (the other Pariwar's Pariwar Admins are told),
// built by `-622` DL5 A / DL15 A. BOUNDS: the hop list is exactly the pre-read membership set (DL2 A) — ⛔ a Pariwar from the
// request; every actor check runs in the ORIGIN before the first hop; in another Pariwar the act writes ONLY that membership's
// moderation acts (FIXED texts — ⛔ the origin's reasons), its ban marker, its session revocation and its Pariwar Admins' email
// rows; the scope returns to the origin before COMMIT. RE-EXAMINE when: a hop writes anything else, a hop target comes from
// anywhere but the pre-read, the origin's text crosses a hop, a second writer re-scopes a transaction, or the role / pool changes.

// ⛔ No Tier-1 in an audit context, a log line or an event: ids, steps, counts, reason codes.

import { createHash } from 'node:crypto';

import { isMemorialTextBlank } from '@twt/contracts';
import type {
  FraudBanImposeRequest,
  FraudBanReferRequest,
  FraudBanStepRequest,
  FraudBanStepResponse,
  FraudRegisterResponse,
} from '@twt/contracts';
import { audit, canonicalJsonStringify, encryption, fraudRegister, ids, member as memberDomain, rbac, setPariwarScope } from '@twt/domain';
import { produceContributionFacts } from '@twt/validity-service';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ApiError, ConflictError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { revokeAllMemberSessions } from '../auth/member/member-auth.repo.js';
import { addTwelveMonths } from '../member-moderation/handlers.js';
import { encryptModerationRationale } from '../member-moderation/moderation-crypto.js';
import {
  emitModerationAudit,
  enqueueModerationNotice,
  resolveModerationActorDisplay,
  type ModerationActorContext,
} from '../member-moderation/side-effects.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { loadActorGrants } from '../rbac/index.js';

export const FRAUD_BAN_REFER_KEY = 'member.refer_fraud_ban';
export const FRAUD_BAN_IMPOSE_KEY = 'member.impose_fraud_ban';
export const FRAUD_BAN_LIFT_KEY = 'member.lift_fraud_ban';
export const FRAUD_BAN_VIEW_KEY = 'member.view_fraud_bans';

/**
 * The FIXED texts a ban's moderation acts carry in a Pariwar OTHER than the origin (AC4, PQ6 A): ⛔ the origin's reasons ever reach
 * that Pariwar's moderation history. The two escalation parts pass `assertEscalationJustification` (≥ 40 characters, ⛔ a
 * restatement of each other) — a unit leg proves it. English, staff-facing (the admin console is English-only).
 */
export const OTHER_PARIWAR_BAN_TEXTS = {
  rationale: 'Ended by a Trust ban recorded in the fraud register of another Pariwar.',
  escalationInadequacy:
    'A Trust ban recorded in the fraud register of another Pariwar ends every membership the person holds; a suspension would not carry it out.',
  escalationProportionality:
    'The Trustees ruled that the ban ends every membership at once (Decisions 2026-11-21-477 Q6 A and 2026-12-24-623 Q2 A).',
  immediateReason: 'The ban was imposed in another Pariwar and ends this membership in the same act, as the Trustees ruled.',
} as const;

/** The reserved ground the ban's acts carry (`-623` Q4 A). */
const BAN_REASON_CODE = memberDomain.moderation.FRAUD_BAN_REASON_CODE;

function scopeOf(request: FastifyRequest) {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId) };
}

/** Does the text carry a visible character? 6.22's ONE blank rule (`isMemorialTextBlank`), reused (RB11). */
const hasVisibleText = (text: string): boolean => !isMemorialTextBlank(text);

/**
 * A refusal the WRITER or the HANDLER owns, onto HTTP: 404 / 422 / 409 `fraud_ban.<reason>` — ⛔ never a 500. EXPORTED so a unit test
 * turns every domain reason into its wire code and pins `FRAUD_BAN_ERROR_CODES` to it (AC9, the 6.22 RB6 shape).
 */
export function translateFraudBanRefusal(err: unknown): never {
  if (err instanceof fraudRegister.FraudBanRefusedError) {
    const code = `fraud_ban.${err.reason}`;
    if (err.reason === 'finding_not_found') throw new NotFoundError('Guilty finding not found', code);
    if (err.reason === 'ban_not_found') throw new NotFoundError('Ban not found', code);
    if (err.reason === 'missing_reasons') throw new ApiError(422, code, 'Every step of a ban carries its reasons');
    if (err.reason === 'actor_excluded') {
      throw new ConflictError('You took part in this case, so another person must take this step', code, { role_in_case: err.roleInCase });
    }
    throw new ConflictError('The ban step was refused', code);
  }
  if (err instanceof memberDomain.MemberStreamConcurrencyError) {
    throw new ConflictError('A membership changed while the ban was being recorded — please try again', 'fraud_ban.concurrent');
  }
  throw err;
}

/** The bounded reason a refusal is audited with — ⛔ a message with data. */
function auditReason(err: unknown): string {
  if (err instanceof fraudRegister.FraudBanRefusedError) return err.roleInCase ? `${err.reason}:${err.roleInCase}` : err.reason;
  if (err instanceof memberDomain.MemberStreamConcurrencyError) return 'concurrent';
  if (err instanceof AdminDisplayNameMissingError) return 'missing_display';
  return err instanceof Error ? err.name : 'unknown';
}

/** Best-effort audit: a failed audit write ⛔ turns a committed step into a 500, nor masks a refusal. */
function emitAuditBestEffort(deps: AppDeps, request: FastifyRequest, type: Parameters<typeof emitAuthAudit>[2], fields?: Parameters<typeof emitAuthAudit>[3]): void {
  try {
    emitAuthAudit(deps, request, type, fields);
  } catch (err) {
    request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'fraud-register: audit emit failed');
  }
}

const locator = (banOrFindingId: string) => `fraud_ban:${banOrFindingId.toLowerCase()}`;

/** SHA-256 of the canonical JSON of a NON-secret shape (ids only) — the audit chain's `requestPayloadHash`. */
const payloadHash = (shape: Record<string, unknown>): string => createHash('sha256').update(canonicalJsonStringify(shape), 'utf8').digest('hex');

async function encryptBanReasons(deps: AppDeps, value: string, pariwarId: string): Promise<string> {
  const ct = await encryption.encryptTier1(
    Buffer.from(value, 'utf-8'),
    { pariwarId, fieldClass: encryption.FRAUD_REGISTER_BAN_FIELD_CLASS },
    deps.encryption.kms,
    deps.encryption.kekRef,
  );
  return encryption.serializeEnvelope(ct);
}

async function decryptBanReasons(deps: AppDeps, serialized: string, pariwarId: string): Promise<string> {
  const bytes = await encryption.decryptTier1(
    encryption.parseEnvelope(serialized),
    { pariwarId, fieldClass: encryption.FRAUD_REGISTER_BAN_FIELD_CLASS },
    deps.encryption.kms,
    deps.encryption.kekRef,
  );
  return Buffer.from(bytes).toString('utf-8');
}

/** One membership's ciphertexts, encrypted under ITS Pariwar before the transaction (G2, TR12). */
interface MembershipCiphertexts {
  suspendNote: string | null;
  terminateNote: string;
  inadequacy: string;
  proportionality: string;
  immediate: string;
}

type Plan = fraudRegister.FraudBanMembershipPlan;

export function createFraudRegisterHandlers(deps: AppDeps) {
  /** The Pariwar-dimension check against the caller's grants at the request's Pariwar (the register page's per-row actions). */
  async function holds(request: FastifyRequest, key: string): Promise<boolean> {
    const { scopeTx, actorId } = scopeOf(request);
    const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
    request.scopeGrants = grants;
    return rbac.hasPermission(grants, key, { dimension: 'pariwar', value: scopeTx.pariwarId, pariwarId: scopeTx.pariwarId });
  }

  /** The guard shared by refer / decline / lift: the display (fail-closed) and visible reasons, BEFORE any encryption. */
  async function displayAndReasons(actorId: string, subjectId: string, reasons: string): Promise<string> {
    const actorDisplay = await resolveModerationActorDisplay(deps, actorId);
    if (!hasVisibleText(reasons)) throw new fraudRegister.FraudBanRefusedError(subjectId, 'missing_reasons', 'every ban step carries its reasons');
    return actorDisplay;
  }

  /**
   * ⭐ AC5 / AC6 (6.22d-CR2-P5) — a DECLINE or a LIFT and its audit line are ONE outcome, exactly as the referral's (CR1-P6): the line is
   * written on the audit chain FIRST (`audit.withCompensatingAudit`, ADR-0030), then the step, then its COMMIT inside the audited mutation —
   * a failed audit write records nothing; a refusal or a failed COMMIT settles the line as `…_rolled_back`. ⛔ A post-commit best-effort emit:
   * a lost line could never be re-emitted (a replay writes nothing). A REPLAY (this step id already recorded) is pre-checked OUTSIDE the helper
   * and writes no line; one found only INSIDE it (a concurrent twin) settles its own line as rolled back. ⛔ Imposition is NOT here: AC4
   * carves its post-commit audit out by name.
   */
  async function runAuditedStep<T extends { replayed: boolean }>(a: {
    outer: ReturnType<typeof scopeOf>['scopeTx'];
    request: FastifyRequest;
    pariwarId: ids.PariwarId;
    actorId: string;
    banId: string;
    stepId: string;
    action: 'admin_fraud_ban.imposition_declined' | 'admin_fraud_ban.lifted';
    run: (client: pg.PoolClient) => Promise<T>;
  }): Promise<T> {
    // No intent line for a request that cannot write: this step id is already recorded (a replay), or there is NO such ban in this Pariwar
    // (an unknown id, another Pariwar's) — the writer answers `ban_not_found`, and probing with random ids must not grow the chain (CR3-P6).
    const alreadyHere =
      (await fraudRegister.fraudBanStepRecorded(a.outer.tx, a.pariwarId, a.banId, a.stepId)) ||
      (await fraudRegister.readFraudBanSubject(a.outer.tx, a.pariwarId, a.banId)) === null;
    const scopeTx = await openScopeTx(deps, a.pariwarId);
    let result: T | undefined;
    let closed = false;
    try {
      if (alreadyHere) {
        result = await a.run(scopeTx.client);
      } else {
        const auditIntent: audit.AuditIntentArgs = {
          pariwarId: a.pariwarId,
          actorId: a.actorId,
          actorRole: null,
          action: a.action,
          resourceLocator: locator(a.banId),
          requestPayloadHash: payloadHash({ ban_id: a.banId.toLowerCase(), step_id: a.stepId.toLowerCase() }),
          traceId: a.request.requestContext.traceId ?? null,
        };
        result = await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent,
          mutate: async () => {
            const out = await a.run(scopeTx.client);
            if (out.replayed) await audit.writeRolledBackAudit(deps.servicePool, auditIntent);
            closed = true;
            await closeScopeTx(scopeTx, true); // the COMMIT inside the audited mutation — a failed COMMIT settles the line
            return out;
          },
        });
      }
    } finally {
      if (!closed) await closeScopeTx(scopeTx, result !== undefined);
    }
    return result;
  }

  return {
    /**
     * (a) POST — the Pariwar Admin REFERS a guilty finding. 201 new / 200 replay.
     *
     * ⭐ AC3 — the referral and its audit line are ONE outcome (6.22d-CR1-P6): `admin_fraud_ban.referred` is written on the audit
     * chain FIRST (`audit.withCompensatingAudit`, ADR-0030 — the chain lives on `servicePool` under its global lock, so it cannot share
     * the tenant transaction), then the referral, then its COMMIT inside the audited mutation — a failed audit write refers nothing;
     * a refusal or a failed COMMIT settles the line with `admin_fraud_ban.referred_rolled_back`. ⛔ A post-commit best-effort emit
     * (a lost line could never be re-emitted: a replay writes nothing). A REPLAY (the ban id already here) is pre-checked OUTSIDE the
     * helper and writes no line — the first attempt's line is already durable; a replay found only INSIDE it (a concurrent twin)
     * settles its own line as rolled back (the `telegram-opt-in` recovery shape).
     */
    async postRefer(request: FastifyRequest, reply: FastifyReply): Promise<FraudBanStepResponse> {
      const { scopeTx: outer, actorId, pariwarId: p } = scopeOf(request);
      const { findingId } = request.params as { findingId: string };
      const body = request.body as FraudBanReferRequest;
      let result: Awaited<ReturnType<typeof fraudRegister.referFraudBan>> | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await displayAndReasons(actorId, findingId, body.reasons);
        const rationaleCiphertext = await encryptBanReasons(deps, body.reasons, p);
        const referInput = {
          pariwarId: p,
          findingId: ids.claimNomineeFindingId(findingId),
          banId: ids.fraudRegisterBanId(body.ban_id),
          stepId: ids.fraudRegisterBanStepId(body.step_id),
          rationaleCiphertext,
          actorId,
          actorDisplay,
          // N1 — the person's open bans in ANY Pariwar, read on servicePool after the subject lock.
          openBansForSubject: (blind: string) => fraudRegister.readOpenFraudBansForSubject(deps.serviceDb, blind),
        };
        // The idempotent no-op pre-check (ADR-0030 §1: BEFORE the helper): a ban with this id already in this Pariwar ⇒ the writer
        // replays or refuses, and writes nothing either way ⇒ no audit intent.
        const alreadyHere = (await fraudRegister.readFraudBanSubject(outer.tx, p, body.ban_id)) !== null;
        const scopeTx = await openScopeTx(deps, p);
        let closed = false;
        try {
          if (alreadyHere) {
            result = await fraudRegister.referFraudBan(scopeTx.client, referInput);
          } else {
            const auditIntent: audit.AuditIntentArgs = {
              pariwarId: p,
              actorId,
              actorRole: null,
              action: 'admin_fraud_ban.referred',
              resourceLocator: locator(body.ban_id),
              requestPayloadHash: payloadHash({ ban_id: body.ban_id.toLowerCase(), finding_id: findingId.toLowerCase(), step_id: body.step_id.toLowerCase() }),
              traceId: request.requestContext.traceId ?? null,
            };
            result = await audit.withCompensatingAudit(deps.servicePool, {
              auditIntent,
              mutate: async () => {
                const out = await fraudRegister.referFraudBan(scopeTx.client, referInput);
                // A concurrent twin committed first: nothing changed in THIS attempt — settle the line, ⛔ rethrow (that would
                // compensate twice and turn a replay into a 500).
                if (out.replayed) await audit.writeRolledBackAudit(deps.servicePool, auditIntent);
                closed = true;
                await closeScopeTx(scopeTx, true); // the COMMIT inside the audited mutation — a failed COMMIT settles the line
                return out;
              },
            });
          }
        } finally {
          if (!closed) await closeScopeTx(scopeTx, result !== undefined);
        }
      } catch (err) {
        failure = err;
      }
      if (failure !== undefined || result === undefined) {
        emitAuditBestEffort(deps, request, 'admin_fraud_ban.refer_rejected', {
          actorId, pariwarId: p, resourceLocator: locator(findingId),
          context: { finding_id: findingId.toLowerCase(), reason: auditReason(failure) },
        });
        if (failure instanceof AdminDisplayNameMissingError) throw failure;
        return translateFraudBanRefusal(failure);
      }
      void reply.status(result.replayed ? 200 : 201);
      return { ban_id: result.banId, step_id: result.stepId, step: 'referred', status: 'referred', memberships: [], replayed: result.replayed };
    },

    /** (b) POST — a Trustee Panel member IMPOSES the ban: every membership ends in ONE transaction (DL15 A). 201 / 200 replay. */
    async postImpose(request: FastifyRequest, reply: FastifyReply): Promise<FraudBanStepResponse> {
      const { scopeTx: outer, actorId, pariwarId: p } = scopeOf(request);
      const { banId } = request.params as { banId: string };
      const body = request.body as FraudBanImposeRequest;
      const traceId = request.requestContext.traceId;
      type Ended = { memberId: ids.MemberId; pariwarId: ids.PariwarId; plan: Plan; suspendActionId: string | null; terminateActionId: string | null };
      let outcome: { result: fraudRegister.FraudBanDecisionResult; ended: Ended[]; actorDisplay: string } | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await resolveModerationActorDisplay(deps, actorId);
        // (1) The plaintext guards BEFORE any encryption (G2): the ban's reasons, the moderation rationale, both escalation parts and
        //     the immediate-termination reason — the moderation route's own guards, so the texts meet the same floor.
        if (!hasVisibleText(body.reasons)) throw new fraudRegister.FraudBanRefusedError(banId, 'missing_reasons', 'every ban step carries its reasons');
        const rationale = memberDomain.moderation.assertRationalePresent(body.reasons, 'terminate');
        const escalation = memberDomain.moderation.assertEscalationJustification('terminate', {
          inadequacy: body.escalation_inadequacy,
          proportionality: body.escalation_proportionality,
        });
        const immediate = memberDomain.moderation.assertImmediateTerminationReason('terminate', body.immediate_termination_reason);
        if (escalation === null || immediate === null) throw new Error('[fraud-register] the termination guards returned no texts');

        // (2) The ban and its person key (unlocked), then EVERY membership by that key on servicePool (DL2 A).
        const subject = await fraudRegister.readFraudBanSubject(outer.tx, p, banId);
        if (subject === null) throw new fraudRegister.FraudBanRefusedError(banId, 'ban_not_found', 'no such ban in this Pariwar');
        const memberships = await fraudRegister.readFraudBanSubjectMemberships(deps.serviceDb, subject.subjectMobileBlindIndex);
        const plans = memberships.map((m) => ({ m, plan: fraudRegister.planFraudBanMembership(m) }));

        // (3) Every encryption OUTSIDE the transaction, each under ITS Pariwar (G2, TR12): the form's texts in the origin, the FIXED
        //     lines elsewhere (PQ6 A); a suspend carries the note only.
        const banCiphertext = await encryptBanReasons(deps, body.reasons, p);
        const cipher = new Map<string, MembershipCiphertexts>();
        for (const { m, plan } of plans) {
          if (plan === 'key_only') continue;
          const origin = m.pariwarId === p.toLowerCase();
          const texts = origin
            ? { note: rationale, inadequacy: escalation.inadequacy, proportionality: escalation.proportionality, immediate }
            : {
                note: OTHER_PARIWAR_BAN_TEXTS.rationale,
                inadequacy: OTHER_PARIWAR_BAN_TEXTS.escalationInadequacy,
                proportionality: OTHER_PARIWAR_BAN_TEXTS.escalationProportionality,
                immediate: OTHER_PARIWAR_BAN_TEXTS.immediateReason,
              };
          const [suspendNote, terminateNote, inadequacy, proportionality, immediateCt] = await Promise.all([
            plan === 'suspend_then_terminate' ? encryptModerationRationale(texts.note, m.pariwarId, deps.encryption) : Promise.resolve(null),
            encryptModerationRationale(texts.note, m.pariwarId, deps.encryption),
            encryptModerationRationale(texts.inadequacy, m.pariwarId, deps.encryption),
            encryptModerationRationale(texts.proportionality, m.pariwarId, deps.encryption),
            encryptModerationRationale(texts.immediate, m.pariwarId, deps.encryption),
          ]);
          cipher.set(m.memberId, { suspendNote, terminateNote, inadequacy, proportionality, immediate: immediateCt });
        }

        // (4) ONE transaction, opened in the ORIGIN (DL5 A).
        const now = deps.clock();
        const later = new Date(now.getTime() + 1); // TR2 — strictly later than the suspension, for every "latest act" reader (G4)
        const scopeTx = await openScopeTx(deps, p);
        let ok = false;
        const ended: Ended[] = [];
        try {
          // (4a) The register write — every DL4 check runs here, in the origin, BEFORE the first hop.
          const result = await fraudRegister.recordFraudBanImposed(scopeTx.client, {
            pariwarId: p,
            banId: ids.fraudRegisterBanId(banId),
            stepId: ids.fraudRegisterBanStepId(body.step_id),
            rationaleCiphertext: banCiphertext,
            actorId,
            actorDisplay,
            memberships: memberships.map((m) => ({ memberId: m.memberId, pariwarId: m.pariwarId })),
          });
          if (!result.replayed) {
            // (4b) Per membership: hop → re-confirm → end it → its marker → its sessions → (another Pariwar) the email rows.
            for (const { m, plan } of plans) {
              await setPariwarScope(scopeTx.client, m.pariwarId);
              if (!(await fraudRegister.reconfirmFraudBanMembership(scopeTx.tx, m, subject.subjectMobileBlindIndex))) {
                throw new fraudRegister.FraudBanRefusedError(banId, 'memberships_changed', 'a membership changed before it was reached — retry');
              }
              let suspendActionId: string | null = null;
              let terminateActionId: string | null = null;
              const c = cipher.get(m.memberId);
              if (plan !== 'key_only' && c !== undefined) {
                const base = {
                  memberId: m.memberId,
                  pariwarId: m.pariwarId,
                  reasonCode: BAN_REASON_CODE,
                  actorId, // the imposer on BOTH acts (AC7: §8.8's adjudicator exclusion reads the act's actor)
                  actorDisplay,
                };
                if (plan === 'suspend_then_terminate' && c.suspendNote !== null) {
                  const s = await memberDomain.moderation.moderateMember(scopeTx.client, { ...base, action: 'suspend', decisionNoteCiphertext: c.suspendNote, now });
                  suspendActionId = s.moderationActionId;
                }
                // ⛔ `null` is UNKNOWN, never 0 (D1-B) — the derived fact under THIS Pariwar's scope.
                const facts = await produceContributionFacts(scopeTx.tx, { pariwarId: m.pariwarId, memberId: m.memberId }, later);
                const t = await memberDomain.moderation.moderateMember(scopeTx.client, {
                  ...base,
                  action: 'terminate',
                  decisionNoteCiphertext: c.terminateNote,
                  escalationInadequacyCiphertext: c.inadequacy,
                  escalationProportionalityCiphertext: c.proportionality,
                  immediateTerminationReasonCiphertext: c.immediate,
                  r7aRestorationsUsedSnapshot: facts?.r7aRestorationsUsed ?? null,
                  // The CHECK requires it; a ban-terminated member never sees it (TR3).
                  rejoinPermittedAt: addTwelveMonths(now),
                  now: later,
                });
                terminateActionId = t.moderationActionId;
              }
              await fraudRegister.recordFraudBanMemberEvent(scopeTx.client, {
                memberId: m.memberId, pariwarId: m.pariwarId, kind: 'imposed', banId: result.banId, actorId, now: later,
              });
              await revokeAllMemberSessions(scopeTx.client, m.memberId);
              if (m.pariwarId !== p.toLowerCase()) {
                // AC10 — every active Pariwar Admin of THAT Pariwar is told (PQ6 A), the rows written during ITS hop.
                await fraudRegister.recordFraudBanPariwarAdminEmails(scopeTx.client, { banId: result.banId, pariwarId: m.pariwarId });
              }
              ended.push({ memberId: m.memberId, pariwarId: m.pariwarId, plan, suspendActionId, terminateActionId });
            }
            await setPariwarScope(scopeTx.client, p);
          }
          outcome = { result, ended, actorDisplay };
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        failure = err;
      }

      if (failure !== undefined || outcome === undefined) {
        emitAuditBestEffort(deps, request, 'admin_fraud_ban.impose_rejected', {
          actorId, pariwarId: p, resourceLocator: locator(banId),
          context: { ban_id: banId.toLowerCase(), reason: auditReason(failure) },
        });
        if (failure instanceof AdminDisplayNameMissingError) throw failure;
        return translateFraudBanRefusal(failure);
      }
      const { result, ended, actorDisplay } = outcome;
      if (!result.replayed) {
        emitAuditBestEffort(deps, request, 'admin_fraud_ban.imposed', {
          actorId, pariwarId: p, resourceLocator: locator(result.banId),
          context: { ban_id: result.banId, step_id: result.stepId, memberships: ended.length, ended: ended.filter((e) => e.terminateActionId !== null).length },
        });
        for (const e of ended) {
          const ctx: ModerationActorContext = { actorId, pariwarId: e.pariwarId, memberId: e.memberId, actorDisplay, traceId };
          if (e.suspendActionId !== null) emitModerationAudit(deps, ctx, 'suspend', 200);
          if (e.terminateActionId !== null) {
            emitModerationAudit(deps, ctx, 'terminate', 200);
            // ONE notice per membership — the termination's (the ban variant, AC12); ⛔ the suspension's "placed under review".
            enqueueModerationNotice(deps, request, ctx, { moderationActionId: e.terminateActionId, action: 'terminate', reasonCode: BAN_REASON_CODE });
          }
        }
      }
      void reply.status(result.replayed ? 200 : 201);
      return {
        ban_id: result.banId,
        step_id: result.stepId,
        step: 'imposed',
        status: 'imposed',
        memberships: ended.map((e) => ({ member_id: e.memberId, pariwar_id: e.pariwarId, ended: e.terminateActionId !== null })),
        replayed: result.replayed,
      };
    },

    /** (c) POST — a Trustee Panel member DECLINES the ban, with reasons (PQ1 B). 201 / 200 replay. The audit line is atomic with the step (CR2-P5). */
    async postDecline(request: FastifyRequest, reply: FastifyReply): Promise<FraudBanStepResponse> {
      const { scopeTx: outer, actorId, pariwarId: p } = scopeOf(request);
      const { banId } = request.params as { banId: string };
      const body = request.body as FraudBanStepRequest;
      let result: fraudRegister.FraudBanDecisionResult | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await displayAndReasons(actorId, banId, body.reasons);
        const rationaleCiphertext = await encryptBanReasons(deps, body.reasons, p);
        result = await runAuditedStep({
          outer, request, pariwarId: p, actorId, banId, stepId: body.step_id, action: 'admin_fraud_ban.imposition_declined',
          run: (client) =>
            fraudRegister.declineFraudBan(client, {
              pariwarId: p, banId: ids.fraudRegisterBanId(banId), stepId: ids.fraudRegisterBanStepId(body.step_id), rationaleCiphertext, actorId, actorDisplay,
            }),
        });
      } catch (err) {
        failure = err;
      }
      if (failure !== undefined || result === undefined) {
        emitAuditBestEffort(deps, request, 'admin_fraud_ban.decline_rejected', {
          actorId, pariwarId: p, resourceLocator: locator(banId), context: { ban_id: banId.toLowerCase(), reason: auditReason(failure) },
        });
        if (failure instanceof AdminDisplayNameMissingError) throw failure;
        return translateFraudBanRefusal(failure);
      }
      void reply.status(result.replayed ? 200 : 201);
      return { ban_id: result.banId, step_id: result.stepId, step: 'imposition_declined', status: 'declined', memberships: [], replayed: result.replayed };
    },

    /** (d) POST — the Super Admin LIFTS the ban: `lifted` + `member.fraud_ban.lifted` on every keyed stream (hopping). 201 / 200. The audit line is atomic with the step (CR2-P5). */
    async postLift(request: FastifyRequest, reply: FastifyReply): Promise<FraudBanStepResponse> {
      const { scopeTx: outer, actorId, pariwarId: p } = scopeOf(request);
      const { banId } = request.params as { banId: string };
      const body = request.body as FraudBanStepRequest;
      let result: fraudRegister.LiftFraudBanResult | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await displayAndReasons(actorId, banId, body.reasons);
        const rationaleCiphertext = await encryptBanReasons(deps, body.reasons, p);
        const now = deps.clock();
        result = await runAuditedStep({
          outer, request, pariwarId: p, actorId, banId, stepId: body.step_id, action: 'admin_fraud_ban.lifted',
          run: async (client) => {
            const lifted = await fraudRegister.liftFraudBan(client, {
              pariwarId: p, banId: ids.fraudRegisterBanId(banId), stepId: ids.fraudRegisterBanStepId(body.step_id), rationaleCiphertext, actorId, actorDisplay,
            });
            if (!lifted.replayed) {
              for (const m of lifted.memberships) {
                await setPariwarScope(client, m.pariwarId);
                await fraudRegister.recordFraudBanMemberEvent(client, {
                  memberId: m.memberId, pariwarId: m.pariwarId, kind: 'lifted', banId: lifted.banId, actorId, now,
                });
              }
              await setPariwarScope(client, p);
            }
            return lifted;
          },
        });
      } catch (err) {
        failure = err;
      }
      if (failure !== undefined || result === undefined) {
        emitAuditBestEffort(deps, request, 'admin_fraud_ban.lift_rejected', {
          actorId, pariwarId: p, resourceLocator: locator(banId), context: { ban_id: banId.toLowerCase(), reason: auditReason(failure) },
        });
        if (failure instanceof AdminDisplayNameMissingError) throw failure;
        return translateFraudBanRefusal(failure);
      }
      void reply.status(result.replayed ? 200 : 201);
      return {
        ban_id: result.banId, step_id: result.stepId, step: 'lifted', status: 'lifted',
        memberships: result.memberships.map((m) => ({ member_id: m.memberId, pariwar_id: m.pariwarId, ended: false })),
        replayed: result.replayed,
      };
    },

    /** (e) GET — the register page (DL14 A). Reasons decrypted ONLY in the origin, on an audited `no-store` read (6.22 RB7). */
    async getRegister(request: FastifyRequest, reply: FastifyReply): Promise<FraudRegisterResponse> {
      const { scopeTx, actorId, pariwarId: p } = scopeOf(request);
      void reply.header('Cache-Control', 'no-store');
      const view = await fraudRegister.listFraudRegister(scopeTx.tx, p);
      const [canReferKey, canImposeKey, canLift] = await Promise.all([holds(request, FRAUD_BAN_REFER_KEY), holds(request, FRAUD_BAN_IMPOSE_KEY), holds(request, FRAUD_BAN_LIFT_KEY)]);
      // CR3-P2 — the KEY admits the route, the OFFICE lets the account act (`holdsPariwarRole`: a derived `super_admin` holds the keys but is ⛔ a
      // Pariwar Admin or a trustee here): offer only what the writer will accept, ⛔ a step-up for an act that was never the viewer's.
      const offices = await fraudRegister.readViewerFraudBanOffices(scopeTx.tx, p, actorId);
      const canRefer = canReferKey && offices.pariwarAdmin;
      const canImpose = canImposeKey && offices.trustee;
      let decrypted = 0;
      const bans = [];
      for (const b of view.bans) {
        const steps = [];
        for (const s of b.steps) {
          let reasons: FraudRegisterResponse['bans'][number]['steps'][number]['reasons'];
          if (b.isOrigin && s.rationaleCiphertext !== null) {
            try {
              const value = await decryptBanReasons(deps, s.rationaleCiphertext, b.originPariwarId);
              decrypted += 1;
              reasons = value === memberDomain.ANONYMIZED_SENTINEL ? { state: 'anonymized' } : value === '' ? { state: 'unreadable' } : { state: 'readable', value };
            } catch (err) {
              request.log.warn({ err: err instanceof Error ? err.name : 'unknown', ban_id: b.banId }, 'fraud-register: decrypt failed; unreadable');
              reasons = { state: 'unreadable' };
            }
          }
          steps.push({
            step_id: s.stepId,
            step: s.step,
            // ⛔ Outside the origin (CR2-P19, `-623` Q6 A): the read returns `null`, so the key is absent.
            ...(s.actorDisplay !== null ? { actor_display: s.actorDisplay } : {}),
            acted_at: s.actedAt.toISOString(),
            ...(reasons !== undefined ? { reasons } : {}),
          });
        }
        // CR2-P8 — never OFFER an act the server will refuse (DL4 / N2 / PQ7): the referrer, the flagger and the finder do not decide a
        // ban; the imposer does not lift it. The writer still refuses (409 `actor_excluded`) — this only spares a step-up for nothing.
        const me = actorId.toLowerCase();
        const mayDecide = b.involved !== null && ![b.involved.referrerId, b.involved.flaggerId, b.involved.finderId].includes(me);
        const mayLift = b.involved !== null && b.involved.imposerId !== me;
        const allowed: 'impose_or_decline' | 'lift' | null =
          b.isOrigin && b.status === 'referred' && canImpose && mayDecide
            ? 'impose_or_decline'
            : b.isOrigin && b.status === 'imposed' && canLift && mayLift
              ? 'lift'
              : null;
        // AC4 — the impose form's re-confirmation facts, only where this viewer may impose (servicePool: the memberships span Pariwars).
        const imposeContext =
          allowed === 'impose_or_decline' && b.subjectMobileBlindIndex !== null
            ? await fraudRegister.readFraudBanImposeContext(deps.serviceDb, p, b.subjectMobileBlindIndex, deps.clock())
            : null;
        bans.push({
          ...(imposeContext !== null
            ? {
                impose_context: {
                  waiting_periods: imposeContext.waitingPeriods.map((w) => ({ pariwar_id: w.pariwarId, is_origin: w.isOrigin, dwell_days: w.dwellDays })),
                  memberships_past_dwell: imposeContext.pastDwell.map((m) => ({ member_id: m.memberId, pariwar_id: m.pariwarId })),
                },
              }
            : {}),
          ban_id: b.banId,
          origin_pariwar_id: b.originPariwarId,
          is_origin: b.isOrigin,
          subject_member_id: b.subjectMemberId,
          finding_id: b.findingId,
          claim_case_id: b.claimCaseId,
          status: b.status,
          steps,
          memberships: b.keyedMemberships.map((k) => ({ member_id: k.memberId, pariwar_id: k.pariwarId })),
          appeal_allowed_awaiting_lift: b.appealAllowedAwaitingLift,
          allowed_action: allowed,
        });
      }
      if (decrypted > 0) {
        emitAuditBestEffort(deps, request, 'admin_fraud_ban.register_read', {
          actorId, pariwarId: p, resourceLocator: `fraud_register:${p.toLowerCase()}`,
          context: { bans: view.bans.length, reasons_decrypted: decrypted },
        });
      }
      return {
        bans,
        awaiting_referral: view.awaitingReferral.map((f) => ({
          finding_id: f.findingId,
          claim_case_id: f.claimCaseId,
          subject_member_id: f.subjectMemberId,
          found_at: f.foundAt.toISOString(),
          finder_display: f.finderDisplay,
          // DL4 — the flagger and the finder of the claim may not refer its ban (the writer's 409 `actor_excluded`).
          can_refer: canRefer && ![f.flaggerId, f.finderId].includes(actorId.toLowerCase()),
        })),
      };
    },
  };
}
