// Member-app claim-filing service — Story 6.2 (Tasks 2 + 3; AC2/AC3).
//
// Two responsibilities, both orchestrated by claims.handlers.ts:
//   · the handover-trust OTP (AC2) — sent to the NOMINEE's declared mobile (the LATEST nominee; or, while a `-239`
//     suspicion refusal stands for the death, the nominee the District Admin found in place AT THE DEATH — Story
//     6.24b RF9), verified from Ravi's own phone, establishing the step-up elevation the intake route requires;
//   · the intake emission (AC3) — mint claim_case_id + project claim.intake_initiated,
//     idempotently (single-channel trivial-duplicate guard).
//
// ── Handover-trust OTP reuses the Story 3.2 member-OTP machinery (no new table) ────────
// The handover OTP is a fresh, transactional, single-target SMS-DLT OTP — architecturally
// the §2.2 step-up leg for claim filing (Dev Notes "Step-up OTP requirement"). It reuses:
//   · the `member_auth_otps` `step_up` pool (mint / invalidate-on-next / attempt-capped
//     verify / atomic burn), keyed on a SYNTHETIC `handover:<deceasedMemberId>` pool key
//     (namespaced so it can NEVER collide with a real mobile blind index — those are hex
//     HMAC outputs — eliminating any cross-talk with a member's real login/step-up OTPs);
//   · the `member_step_up_elevations` record as the handover-trust marker (action context
//     `claim_handover`) — the intake route gates on `requireMemberStepUp(deps,
//     'claim_handover')`, exactly the Story 3.9 nominee-change precedent;
//   · the `stepUpDelivery` port with the `login` intent variant — the variant that carries
//     an already-resolved E.164 (we decrypt the chosen nominee's Tier-1 mobile ourselves —
//     the latest nominee's, or the at-death version's (RF9); the `step_up` variant would
//     instead decrypt the SESSION member's mobile — the wrong target for Ravi-mode).
// This is why NO enum value / migration is added (Dev Notes "Decisions"). The nominee's
// mobile is decrypted ONLY to deliver + mask — never persisted, never the pool key.
//
// ── Intake idempotency (AC3, a hard requirement) ──────────────────────────────────────
// Filing a claim FREEZES an account, so a duplicate is not cosmetic. Two layers:
//   1. a transaction-scoped Postgres advisory lock on (pariwarId, deceasedMemberId)
//      serializes concurrent intakes for one death, so the route-level dedup read is
//      reliable even under a simultaneous double-submit;
//   2. the dedup read itself (`getClaimByDeceasedMember`) — if a claim already exists,
//      return it (no second `claim.intake_initiated`, no second freeze).
// The projector's `(stream_id, event_version)` unique index is a further backstop
// (ClaimStreamConcurrencyError → return the existing claim), though the advisory lock
// means it should never be reached in practice.

import { CLAIM_INTAKE_REFUSED_CODE, REFILE_HOLD_REASON_MEMBER, REFILE_HOLD_REASON_STAFF, REFILE_REQUIRES_CONFIRMATION_CODE } from '@twt/contracts';
import { claim, ids, nominee as nomineeDomain, schema } from '@twt/domain';
import type pg from 'pg';

import type { AppDeps } from '../../context.js';
import { ConflictError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { maskMobile, normalizeMobile } from '../auth/shared/mobile-index.js';
import { requestOtp, verifyOtp } from '../auth/member/member-otp.service.js';
import { hasFreshElevation, insertElevation } from '../auth/member/member-auth.repo.js';
import { decryptNomineeField } from '../nominee/nominee-crypto.js';

/** The step-up action context the handover-trust elevation is recorded under (the intake
 * route gates on it). */
export const CLAIM_HANDOVER_ACTION_CONTEXT = 'claim_handover';

/** Reuse the `step_up` OTP pool for the handover OTP (distinct TTL/attempt-cap machinery;
 * the synthetic pool key + expectedMemberId binding keep it fully isolated). */
const HANDOVER_OTP_INTENT = 'step_up' as const;

/** The freeform `trigger` audit note on the `claim.intake_initiated` payload (Story 6.1:
 * the trigger field is deliberately unconstrained — a descriptive string). Member-app
 * (Ravi-mode) default; the helpline path passes HELPLINE_INTAKE_TRIGGER. */
const INTAKE_TRIGGER = 'member_app_ravi_intake';

/** The helpline-origin `trigger` audit note (Story 6.3) — distinguishes the operator-console
 * intake from the member-app one in the event payload's freeform trigger field. */
export const HELPLINE_INTAKE_TRIGGER = 'helpline_operator_intake';

/** The synthetic, collision-proof OTP-pool key for a death's handover OTP. Namespaced so it
 * can never equal a real mobile blind index (hex HMAC) — no cross-talk with login/step-up. */
function handoverPoolKey(deceasedMemberId: string): string {
  return `handover:${deceasedMemberId}`;
}

/** Which nominee the code was resolved for (Story 6.24b RF9; `survivor` — Story 6.22c DL9) — the send audit's non-PII `recipient`. */
export type HandoverOtpRecipient = 'latest' | 'at_death' | 'survivor';

export interface HandoverOtpSendOutcome {
  /** Always true (existence defense — a member with no resolvable nominee gets the same
   * shape; the flow then routes to the helpline per AC5). */
  sent: true;
  /** Masked nominee mobile hint (`+91·····NNNN`), or '' when no nominee is resolvable. */
  nomineeMobileMasked: string;
  /** The SHA-256 hash of the delivered code, for the HMAC-keyed send audit (never the code);
   * `null` when nothing was sent. */
  otpHash: string | null;
  /** INTERNAL (⛔ on the wire) — `latest` when ⛔ no suspicion refusal stands (today's path, its no-ops included);
   * `at_death` while one stands (sent, unsendable, sentinel or ⛔ effective determination); `survivor` while a finding against a nominee
   * stands (Story 6.22c — the honest one, or nobody). */
  recipient: HandoverOtpRecipient;
}

/** P6-style timing-equalization delay (mirrors member-auth.handlers.ts's withdrawn-member
 * guard) — the no-nominee and undeliverable-mobile early-returns below are otherwise
 * measurably faster than the real-SMS-send path, letting a caller distinguish "no nominee"
 * from "nominee, OTP sent" via response time despite the existence-defended return shape. */
async function timingEqualizeDelay(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 150 + Math.random() * 150));
}

/** ⭐ RB9 — EVERY existence-defended no-op goes through here, so its shape and its pad cannot drift between paths. */
async function noOp(recipient: HandoverOtpRecipient): Promise<HandoverOtpSendOutcome> {
  await timingEqualizeDelay();
  return { sent: true, nomineeMobileMasked: '', otpHash: null, recipient };
}

/**
 * Send the handover-trust OTP (AC2) to:
 *   · ⭐ while a `-239` suspicion refusal STANDS for the death (Story 6.24b RF9; `-262` FQ6 B) — the rank-1 nominee of
 *     the refused claim's EFFECTIVE determination (the nominee the District Admin found in place at the death), read by
 *     VERSION ID; a non-effective determination, the erasure sentinel or an unsendable number ⇒ the no-op. ⛔ Never
 *     the latest nominee once a refusal stands (invariant 5);
 *   · ⭐ otherwise, while a finding that a nominee took part in a fraud stands on an open claim of the death (Story 6.22c DL9; `2026-12-25-649`
 *     Q3 (c) A) — the nominee who is to be paid, read by VERSION ID, or nobody (the no-op; the screen routes to the helpline);
 *   · otherwise — the deceased's PRIMARY nominee's declared mobile (the LATEST nominee — today's path, unchanged).
 * Reads inside the tenant scope tx, Tier-1-decrypts the mobile, delivers the code via the SMS-DLT seam, and persists
 * only the hash. Returns an existence-defended outcome (never reveals whether a nominee exists) + the hash and the
 * non-PII `recipient` for the caller's audit line. A malformed envelope THROWS on both paths (a data fault — RB9).
 */
export async function sendHandoverOtp(
  deps: AppDeps,
  scopeTx: ScopeTx,
  ctx: { deceasedMemberId: ids.MemberId; pariwarId: ids.PariwarId },
): Promise<HandoverOtpSendOutcome> {
  const recipient = await claim.resolveClaimNomineeRecipient(scopeTx.tx, ctx.pariwarId, ctx.deceasedMemberId);
  if (recipient.kind !== 'latest') return sendToResolvedNominee(deps, scopeTx, ctx, recipient);

  const nominees = await nomineeDomain.getMemberNominees(scopeTx.tx, ctx.pariwarId, ctx.deceasedMemberId);
  const primary = nominees[0]; // rank-ordered (primary first) by the accessor.
  if (!primary) {
    // No nominee to reach — existence-defended no-op; the UI routes to the helpline (AC5).
    return noOp('latest');
  }

  const plaintextMobile = await decryptNomineeField(
    primary.mobileCiphertext,
    ctx.pariwarId,
    deps.encryption,
  );
  const canonical = normalizeMobile(plaintextMobile);
  if (canonical === null) {
    // Stored nominee mobile is not a deliverable Indian mobile — existence-defended no-op.
    return noOp('latest');
  }
  return deliverHandoverOtp(deps, scopeTx, ctx, canonical, 'latest', recipient);
}

/** RF9 / Story 6.22c DL9 — a recipient named by VERSION ID. ⛔ Never `getMemberNominees` here. */
async function sendToResolvedNominee(
  deps: AppDeps,
  scopeTx: ScopeTx,
  ctx: { deceasedMemberId: ids.MemberId; pariwarId: ids.PariwarId },
  recipient: Exclude<claim.ClaimNomineeRecipient, { kind: 'latest' }>,
): Promise<HandoverOtpSendOutcome> {
  if (recipient.kind === 'none') return noOp(recipient.because);
  const [version] = await nomineeDomain.getNomineeVersionsByIds(scopeTx.tx, ctx.pariwarId, [recipient.versionId]);
  // A determination's rank-1 version always exists (`twt_app` has ⛔ no DELETE on the table) — a data fault (RB9).
  if (!version) throw new Error(`[claims] the nominee version ${recipient.versionId} is missing`);
  // Handles null, the erasure sentinel and normalisation; THROWS on a malformed envelope (RB9).
  const canonical = await claim.resolveCorrectionMobile(version.mobileCiphertext, 'member_nominee', ctx.pariwarId, deps.encryption);
  if (canonical === null) return noOp(recipient.kind);
  return deliverHandoverOtp(deps, scopeTx, ctx, canonical, recipient.kind, recipient);
}

/** The same person? (`latest` is a rule, ⛔ a person: it stays `latest` until a refusal or a finding stands.) */
function sameRecipient(a: claim.ClaimNomineeRecipient, b: claim.ClaimNomineeRecipient): boolean {
  return a.kind === b.kind && ('versionId' in a ? a.versionId : null) === ('versionId' in b ? b.versionId : null);
}

async function deliverHandoverOtp(
  deps: AppDeps,
  scopeTx: ScopeTx,
  ctx: { deceasedMemberId: ids.MemberId; pariwarId: ids.PariwarId },
  canonical: string,
  recipient: HandoverOtpRecipient,
  resolved: claim.ClaimNomineeRecipient,
): Promise<HandoverOtpSendOutcome> {
  const masked = maskMobile(canonical);

  const poolKey = handoverPoolKey(ctx.deceasedMemberId);
  // ⭐ Story 6.22c (AC8) — a finding recorded since the recipient was resolved (the decrypt above took time) is SEEN here, and one that comes
  // later finds this code and deletes it. Either way ⛔ code reaches a person after they were found.
  const otp = await claim.withHandoverHold(
    scopeTx.client,
    ctx.pariwarId,
    ctx.deceasedMemberId,
    async () => {
      const now = await claim.resolveClaimNomineeRecipient(scopeTx.tx, ctx.pariwarId, ctx.deceasedMemberId);
      if (!sameRecipient(resolved, now)) return null;
      return requestOtp(deps, HANDOVER_OTP_INTENT, poolKey, {
        memberId: ctx.deceasedMemberId,
        actionContext: CLAIM_HANDOVER_ACTION_CONTEXT,
      });
    },
    // The request's scope transaction: a failed read must ⛔ leave the lock behind on the pooled connection.
    { inTransaction: true },
  );
  if (otp === null) return noOp(recipient);

  // Deliver via the `login` intent variant — it carries an already-resolved E.164 (we hold
  // the chosen nominee's decrypted mobile). The `step_up` variant would decrypt the SESSION
  // member's mobile — the wrong target for Ravi-mode. The plaintext mobile + code appear
  // ONLY in the outbound SMS; never logged/audited/persisted (only the hash is).
  // Story 6.34 TV9 (`-322` C4): the code is minted in the 3-minute `step_up` pool, so the text is the step-up one
  // ("Valid 3 min") — `template` selects the TEXT only; the recipient is still the resolved mobile above.
  await deps.stepUpDelivery.deliver({
    intent: 'login',
    template: 'step_up',
    code: otp.code,
    actorId: poolKey,
    actionContext: CLAIM_HANDOVER_ACTION_CONTEXT,
    resolvedMobile: canonical,
    destinationHint: masked,
  });

  return { sent: true, nomineeMobileMasked: masked, otpHash: otp.otpHash, recipient };
}

export interface HandoverOtpVerifyOutcome {
  verified: boolean;
  /** The consumed OTP's hash on success (for the HMAC-keyed consume audit); else null. */
  otpHash: string | null;
}

/**
 * Verify a submitted handover-trust OTP (AC2). Attempt-capped + single-use-burn via the
 * shared member-OTP verify; on success records the `claim_handover` step-up elevation the
 * intake route requires. A wrong/expired/absent code returns `{ verified: false }` (the
 * caller renders the dignified generic Pattern-4 message).
 */
export async function verifyHandoverOtp(
  deps: AppDeps,
  ctx: { deceasedMemberId: ids.MemberId; pariwarId: ids.PariwarId },
  code: string,
): Promise<HandoverOtpVerifyOutcome> {
  // ⭐ Story 6.22c (AC8) — spending the code and recording the step-up are ONE step to a finding: it comes before both (and has deleted the
  // code) or after both (and deletes the step-up).
  // ⭐ EVERYTHING runs on the ONE connection that holds the lock: taking others while holding one, many verifications at once could each wait
  // for a connection the rest are holding. (The OTP and elevation repos only ever `query`.)
  const client = await deps.pool.connect();
  try {
    const held: AppDeps = { ...deps, pool: client as unknown as pg.Pool };
    return await claim.withHandoverHold(client, ctx.pariwarId, ctx.deceasedMemberId, () => verifyHeldHandoverOtp(held, ctx, code));
  } finally {
    client.release();
  }
}

async function verifyHeldHandoverOtp(
  deps: AppDeps,
  ctx: { deceasedMemberId: ids.MemberId },
  code: string,
): Promise<HandoverOtpVerifyOutcome> {
  const poolKey = handoverPoolKey(ctx.deceasedMemberId);
  const result = await verifyOtp(deps, HANDOVER_OTP_INTENT, poolKey, code, {
    expectedMemberId: ctx.deceasedMemberId,
  });
  if (!result.ok || result.actionContext !== CLAIM_HANDOVER_ACTION_CONTEXT) {
    // A wrong-code failure still carries the attempted-against OTP's hash (when a live OTP
    // was found to check against) so the handover_otp_failure audit line can be correlated
    // to the OTP being brute-forced, rather than always logging a bare failure.
    return { verified: false, otpHash: result.otpHash ?? null };
  }

  const now = deps.clock();
  await insertElevation(deps.pool, {
    memberId: ctx.deceasedMemberId,
    actionContext: CLAIM_HANDOVER_ACTION_CONTEXT,
    elevatedUntil: new Date(now.getTime() + deps.config.stepUpElevatedMs),
  });
  return { verified: true, otpHash: result.otpHash };
}

/** True iff a fresh handover-trust elevation exists for the member (belt-and-braces beyond
 * the route preHandler — used by the intake handler's defensive re-check). */
export async function hasHandoverTrust(deps: AppDeps, deceasedMemberId: string): Promise<boolean> {
  return hasFreshElevation(deps.pool, deceasedMemberId, CLAIM_HANDOVER_ACTION_CONTEXT, deps.clock());
}

export interface IntakeOutcome {
  claimCaseId: string;
  state: string;
  /** True when this call minted a NEW claim (freeze fired); false on an idempotent hit OR a
   * cross-channel pending attempt. Maps from the ICP's `minted`. */
  created: boolean;
  /** True when this was a genuine cross-channel SECOND intake recorded `pending` awaiting an
   * operator/trustee merge/override on the <ConvergenceDecisionStrip> (Story 6.4). The
   * existing canonical claim is returned unchanged (single freeze intact); no second freeze. */
  convergencePending: boolean;
  /** The recorded ICP intake attempt (the minted `converged` attempt, or the cross-channel
   * `pending` attempt); null for a same-channel double-tap (no new attempt recorded). */
  intakeAttemptId: string | null;
}

/** The claim-INTAKE channel + acting-actor attribution — the ONLY things that differ between
 * the member-app (Ravi-mode, Story 6.2) and helpline (operator, Story 6.3) intake paths. All
 * fields default to the member-app values so the shipped 6.2 handler is behaviourally
 * unchanged when it omits them; the helpline handler overrides all four. */
export interface IntakeAttribution {
  /** The originating intake channel (payload `intake_channel` + the claim-row set). */
  readonly intakeChannel: schema.ClaimIntakeChannel;
  /** The event actor (payload `actor`): 'member' for Ravi-mode, 'operator' for helpline. */
  readonly actor: claim.ClaimEventActor;
  /** The `events_log.actor_id` — the deceased member (Ravi-mode acting session) for the
   *  member app, or the OPERATOR's admin actor id for helpline (Decision #3 attribution). */
  readonly actorId: string;
  /** The `claims.claimant_actor_id` — null under the v1 null-claimant policy on BOTH paths. */
  readonly claimantActorId: string | null;
  /** The freeform payload `trigger` audit note (member_app_ravi_intake / helpline_operator_intake). */
  readonly trigger: string;
}

/**
 * Route a claim intake through the Intake Convergence Point (Story 6.4). MUST run inside the
 * caller's scope tx (pariwar scope already set) — it passes the raw `scopeTx.client` to the ICP,
 * which acquires the tx-scoped advisory lock, dedups against the windowed candidate, and resolves
 * per the single convergence model:
 *   · no candidate      → mint the canonical claim + freeze + auto-converge (state
 *                         `intake_converged`); `created: true`.
 *   · same-channel retry → idempotent no-op, returns the existing claim; `created: false`.
 *   · cross-channel      → records a `pending` attempt, returns the EXISTING canonical claim
 *                         (single freeze intact, no second freeze); `convergencePending: true`.
 *
 * THE LOAD-BEARING CONVERGENCE POINT (Story 6.3 → 6.4): both the member-app and helpline handlers
 * call THIS function, so both channels route through ONE ICP — a member-app filing and a helpline
 * filing for the same death can never both mint. `attribution` is optional; when omitted it
 * defaults to the member-app (Ravi-mode) values so the shipped 6.2 caller is unchanged.
 *
 * NOTE (Story 6.4 variance): a freshly-minted LONE intake now returns/persists state
 * `intake_converged` (was `intake_pending`) — this is intended (it unblocks the 6.5 documents
 * chain). The account freeze still fires on `claim.intake_initiated` (unchanged; the overlay is
 * state-agnostic — it matches the event by `deceased_member_id`).
 */
/**
 * Story 6.19c (AC15) — `claim.RefileRequiresConfirmationError` → 409 `claim.refile_requires_confirmation`, carrying the
 * CLOSED claim's id (the family's own claim — the helpline's confirmation card records against it). ⛔ Never a reason
 * or a note. Mapped at the three mint handlers: the member app, the helpline (both through `initiateIntake`) and the
 * convergence override. A no-op for any other error.
 *
 * ⭐ Story 6.22f (H8, N9) — the FOUND-ALIVE hold answers the SAME code against the found claim, with a `reason` and words of its own.
 * `revealReason` is TRUE on the STAFF routes only (`member_found_alive`); the member route says `district_admin_check` — the filer's phone is
 * ⛔ never told, in the details or the message, that the member was found alive.
 */
export function translateRefileRequiresConfirmation(err: unknown, opts: { readonly revealReason: boolean }): void {
  if (err instanceof claim.RefileRequiresConfirmationError) {
    if (err.reason === 'member_found_alive') {
      throw new ConflictError(
        opts.revealReason
          ? 'The member was found alive after an earlier claim — a District Admin must let a new claim through before it can be filed'
          : 'A District Admin must check this claim before it can be filed',
        REFILE_REQUIRES_CONFIRMATION_CODE,
        {
          closed_claim_case_id: err.closedClaimCaseId.toLowerCase(),
          reason: opts.revealReason ? REFILE_HOLD_REASON_STAFF : REFILE_HOLD_REASON_MEMBER,
        },
      );
    }
    throw new ConflictError(
      'This claim was closed because the family did not respond — a new claim needs a re-file confirmation recorded by the District Admin or the helpline',
      // Code review patch (2026-10-02): the contracts package's canonical constant, ⛔ a literal — the mobile
      // wizard's catch (`apps/mobile/lib/refile-helpline-copy.ts`) now cross-checks against the SAME export, so
      // a rename here is caught at the mobile test, not silently degrading the flow in production.
      REFILE_REQUIRES_CONFIRMATION_CODE,
      { closed_claim_case_id: err.closedClaimCaseId.toLowerCase() },
    );
  }
}

/**
 * Story 6.38 (DL8; `2026-10-30-423` Q3 B, `2026-10-31-424` Q3 B) — `claim.ClaimIntakeRefusedError` → 409
 * `claim.intake_refused`: at the first report the person was ⛔ a member. ⭐ `withReason` is TRUE on the HELPLINE route
 * only — its `details.reason` lets the operator re-check a mistyped search with the caller (`-423` reading 3); the
 * MEMBER route's 409 carries ⛔ `details` at all, because the app shows one general reason and a reason the screen hides
 * but the wire carries is a disclosure (N7). ⛔ Name, ⛔ member id in the message or details. A no-op for any other error.
 */
export function translateClaimIntakeRefused(err: unknown, opts: { readonly withReason: boolean }): void {
  if (err instanceof claim.ClaimIntakeRefusedError) {
    throw new ConflictError(
      'A claim cannot be filed for this member',
      CLAIM_INTAKE_REFUSED_CODE,
      opts.withReason ? { reason: err.reason } : undefined,
    );
  }
}

export async function initiateIntake(
  deps: AppDeps,
  scopeTx: ScopeTx,
  input: {
    deceasedMemberId: ids.MemberId;
    pariwarId: ids.PariwarId;
    auditId: string;
    /** Channel + attribution overrides (Story 6.3). Defaults to member-app (Story 6.2). */
    attribution?: Partial<IntakeAttribution>;
    /** Story 6.38 (DL8) — put the claim door's refusal REASON (and, 6.22f H8, the hold's) on the 409's wire. ⭐ The helpline route ONLY. */
    revealRefusalReason?: boolean;
  },
): Promise<IntakeOutcome> {
  const client: pg.PoolClient = scopeTx.client;
  const deceasedMemberIdStr = String(input.deceasedMemberId);

  // Resolve the attribution, defaulting every field to the member-app (Ravi-mode) values so
  // the shipped 6.2 caller (which passes no attribution) is behaviourally identical.
  const attribution: IntakeAttribution = {
    intakeChannel: input.attribution?.intakeChannel ?? 'member_app',
    actor: input.attribution?.actor ?? 'member',
    actorId: input.attribution?.actorId ?? deceasedMemberIdStr,
    claimantActorId: input.attribution?.claimantActorId ?? null,
    trigger: input.attribution?.trigger ?? INTAKE_TRIGGER,
  };

  try {
    const result = await claim.tryConverge(client, {
      pariwarId: input.pariwarId,
      deceasedMemberId: input.deceasedMemberId,
      intakeChannel: attribution.intakeChannel,
      actor: attribution.actor,
      claimantActorId: attribution.claimantActorId,
      trigger: attribution.trigger,
      actorId: attribution.actorId,
      auditId: input.auditId,
    });
    return {
      claimCaseId: result.claimCaseId,
      state: result.state,
      created: result.minted,
      convergencePending: result.convergencePending,
      intakeAttemptId: result.intakeAttemptId !== null ? String(result.intakeAttemptId) : null,
    };
  } catch (err) {
    // ⭐ Story 6.19c (AC15, D19) — the death's most recent terminal claim was CLOSED for no response and ⛔ no re-file
    // confirmation waits: a 409, ⛔ never a 500 — at BOTH callers (the member app and the helpline) through this one
    // core. The member app routes it to the calm "please call the helpline" state; the helpline's card records one.
    // ⭐ Story 6.22f — or the member was found alive on an earlier claim; the reason on the helpline's wire only.
    translateRefileRequiresConfirmation(err, { revealReason: input.revealRefusalReason === true });
    // ⭐ Story 6.38 (DL8) — the claim door refused (⛔ a member at the first report): a 409 at BOTH callers, the reason on
    // the helpline's wire only.
    translateClaimIntakeRefused(err, { withReason: input.revealRefusalReason === true });
    // Backstop (should be unreachable under the ICP's advisory lock): a concurrent submit that
    // slipped past the lock collided at the (stream_id, event_version) unique index. Re-read and
    // return the existing canonical claim rather than surfacing a 500.
    if (err instanceof claim.ClaimStreamConcurrencyError) {
      const raced = await claim.getClaimByDeceasedMember(scopeTx.tx, input.pariwarId, input.deceasedMemberId);
      if (raced) {
        return {
          claimCaseId: raced.claimCaseId,
          state: raced.currentState,
          created: false,
          convergencePending: false,
          intakeAttemptId: null,
        };
      }
    }
    throw err;
  }
}
