// The helpline's code — one `send` and one `verify` for every purpose (Story 6.41, Task 3.4; `2026-12-28-698` items 1 and 3; `2026-12-30-726` items 2 to 5, 12 to 15).
//
// ⭐ ITS OWN CODE, useless anywhere else (DL3): the `step_up` pool under a made-up key — `helpline-reason:<claim>`, `helpline-prefile:<member>`,
// `helpline-words:<claim>` (Story 6.43) or `helpline-answer:<claim>` (Story 6.46) — so it can
// never equal the app's `handover:<member>` or a real mobile's index; its `action_context` names WHO it was minted for. Verifying works out `who` AGAIN and accepts
// only a match, so a finding, a correction or a new claimant kills a code already sent. ⛔ Never `claim_handover`, ⛔ no step-up is recorded: a code told
// to an operator must ⛔ open bank details in the app.
//
// ⭐ The order of a send: read who → decrypt → under the death's shared hold read who AGAIN and mint → deliver OUTSIDE the hold. ⛔ KMS or the gateway inside it:
// every filing and finding for that death waits on it. The hold is on the request's scope client (`inTransaction: true`).
// ⭐ The OTP rows are written on `deps.pool`, ⛔ the scope transaction: a wrong try is counted whatever the response does.
// ⛔ In a log, an audit line or an error: the code, the number, the date of death, the reason.

import { HELPLINE_CODE_NOT_AVAILABLE, HELPLINE_CODE_SEND_FAILED, type HelplineCodeLocale } from '@twt/contracts';
import { claim, type ids } from '@twt/domain';

import type { AppDeps } from '../../context.js';
import { ServiceUnavailableError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { requestOtp, verifyOtp } from '../auth/member/member-otp.service.js';
import { maskMobile } from '../auth/shared/mobile-index.js';
import { StepUpDeliveryError, type StepUpOtpDelivery } from '../auth/shared/step-up-delivery.js';

/** DL4 — 5 minutes, ⛔ the pool's 3: a grieving person must find the text during a call, on the same phone. ⚠ The registered texts say 5. */
export const HELPLINE_CODE_TTL_MS = 5 * 60 * 1000;
const HELPLINE_CODE_POOL = 'step_up' as const;

/** Who a code goes to: ⛔ decrypted. `who` is the stable key of the person (`claimant-recipient.ts`). */
interface CodeTarget {
  readonly who: string;
  readonly mobileCiphertext: string | null;
  readonly source: 'claim_contact' | 'member_nominee';
}

export interface HelplineCodePurpose {
  readonly pariwarId: ids.PariwarId;
  readonly deceasedMemberId: ids.MemberId;
  readonly poolKey: string;
  readonly context: 'helpline_reason' | 'helpline_prefile' | 'helpline_words' | 'helpline_answer';
  /** `null` — nobody can be sent a code. Asked twice on a send and once on a verify. */
  readonly resolve: (scopeTx: ScopeTx) => Promise<CodeTarget | null>;
}

/** After a refusal: the claimant now on file. A claimant found to have taken part, or ⛔ yet cleared, is nobody (`2026-12-30-728` Q1 A). */
export function refusalReasonPurpose(pariwarId: ids.PariwarId, claimCaseId: ids.ClaimId, deceasedMemberId: ids.MemberId): HelplineCodePurpose {
  return {
    pariwarId,
    deceasedMemberId,
    poolKey: `helpline-reason:${claimCaseId.toLowerCase()}`,
    context: 'helpline_reason',
    async resolve(scopeTx) {
      const claimant = await claim.readClaimantOnFile(scopeTx.tx, pariwarId, claimCaseId, deceasedMemberId);
      if (claimant.kind !== 'claimant') return null;
      const { mobileCiphertext, source } = claimant.recipient;
      return { who: claimant.who, mobileCiphertext, source };
    },
  };
}

/**
 * ⭐ Story 6.43 (DL6; Trustee-ratified `2026-12-30-737` Q4 A) — before the operator's words are saved with a review: the SAME person as after a refusal, by its own key
 * and context, so a code for a reason saves ⛔ words and the reverse. Its text names ⛔ purpose, so it serves here unchanged (F18).
 */
export function appealWordsPurpose(pariwarId: ids.PariwarId, claimCaseId: ids.ClaimId, deceasedMemberId: ids.MemberId): HelplineCodePurpose {
  return { ...refusalReasonPurpose(pariwarId, claimCaseId, deceasedMemberId), poolKey: `helpline-words:${claimCaseId.toLowerCase()}`, context: 'helpline_words' };
}

/**
 * ⭐ Story 6.46 (DL4; Trustee-ratified `2026-12-30-728` item 2, `2026-12-31-767` item 1) — an answer that is ⛔ a refusal: the SAME person, or nobody, as after a
 * refusal, by its own key and context, so a code for one of them opens ⛔ the others.
 */
export function answerPurpose(pariwarId: ids.PariwarId, claimCaseId: ids.ClaimId, deceasedMemberId: ids.MemberId): HelplineCodePurpose {
  return { ...refusalReasonPurpose(pariwarId, claimCaseId, deceasedMemberId), poolKey: `helpline-answer:${claimCaseId.toLowerCase()}`, context: 'helpline_answer' };
}

/** Before filing: the nominee the app's own code would go to. */
export function prefilePurpose(pariwarId: ids.PariwarId, memberId: ids.MemberId): HelplineCodePurpose {
  return {
    pariwarId,
    deceasedMemberId: memberId,
    poolKey: `helpline-prefile:${memberId.toLowerCase()}`,
    context: 'helpline_prefile',
    async resolve(scopeTx) {
      const nominee = await claim.readPrefileNominee(scopeTx.tx, pariwarId, memberId);
      return nominee === null ? null : { ...nominee, source: 'member_nominee' };
    },
  };
}

const contextFor = (purpose: HelplineCodePurpose, target: CodeTarget): string => `${purpose.context}:${target.who}`;

export type HelplineCodeSendOutcome =
  | { readonly kind: 'sent'; readonly mobileMasked: string; readonly otpHash: string }
  | { readonly kind: 'nobody' }
  /** The text did ⛔ go: `error` is the 503 to answer with, once the audit line is written. */
  | { readonly kind: 'failed'; readonly error: ServiceUnavailableError; readonly otpHash: string };

export async function sendHelplineCode(
  deps: AppDeps,
  scopeTx: ScopeTx,
  purpose: HelplineCodePurpose,
  locale: HelplineCodeLocale,
): Promise<HelplineCodeSendOutcome> {
  const target = await purpose.resolve(scopeTx);
  if (target === null) return { kind: 'nobody' };
  // Handles null, the erasure sentinel and normalisation; THROWS on a malformed envelope (a data fault).
  const mobile = await claim.resolveCorrectionMobile(target.mobileCiphertext, target.source, purpose.pariwarId, deps.encryption);
  if (mobile === null) return { kind: 'nobody' };

  const actionContext = contextFor(purpose, target);
  const otp = await claim.withHandoverHold(
    scopeTx.client,
    purpose.pariwarId,
    purpose.deceasedMemberId,
    async () => {
      // The decrypt above took time: a finding recorded meanwhile is SEEN here, and one that comes later changes `who` for the verify.
      const now = await purpose.resolve(scopeTx);
      if (now === null || contextFor(purpose, now) !== actionContext) return null;
      return requestOtp(deps, HELPLINE_CODE_POOL, purpose.poolKey, { memberId: purpose.deceasedMemberId, actionContext, ttlMs: HELPLINE_CODE_TTL_MS });
    },
    { inTransaction: true },
  );
  if (otp === null) return { kind: 'nobody' };

  const mobileMasked = maskMobile(mobile);
  // The `login` arm carries a number we already hold; `template` selects the TEXT only.
  const delivery: StepUpOtpDelivery = {
    intent: 'login',
    template: `helpline_${locale}`,
    code: otp.code,
    actorId: purpose.poolKey,
    actionContext: purpose.context,
    resolvedMobile: mobile,
    destinationHint: mobileMasked,
  };
  try {
    await deps.stepUpDelivery.deliver(delivery);
  } catch (err) {
    deps.stepUpDelivery.onPrimaryDeliveryFailure?.(delivery, err);
    // The number is always given here, so `no_delivery_target` can only mean the template's id is ⛔ set. ⛔ Anything else is a 500: it is worth another try.
    const error =
      err instanceof StepUpDeliveryError && err.errorClass === 'no_delivery_target'
        ? new ServiceUnavailableError('Codes cannot be sent just now', HELPLINE_CODE_NOT_AVAILABLE)
        : new ServiceUnavailableError('The code could not be sent', HELPLINE_CODE_SEND_FAILED);
    return { kind: 'failed', error, otpHash: otp.otpHash };
  }
  return { kind: 'sent', mobileMasked, otpHash: otp.otpHash };
}

export interface HelplineCodeVerifyOutcome {
  readonly verified: boolean;
  /** The hash of the code the try was checked against (for the audit's keyed tag); `null` when there was none. */
  readonly otpHash: string | null;
}

/**
 * Check a code read back on the call. ⚠ `verifyOtp` spends a code whose `action_context` does not match: right here, it was minted for somebody else.
 * Under the hold, so a finding comes wholly before (and `who` has changed) or wholly after.
 */
export async function verifyHelplineCode(deps: AppDeps, scopeTx: ScopeTx, purpose: HelplineCodePurpose, code: string): Promise<HelplineCodeVerifyOutcome> {
  return claim.withHandoverHold(
    scopeTx.client,
    purpose.pariwarId,
    purpose.deceasedMemberId,
    async () => {
      const target = await purpose.resolve(scopeTx);
      const result = await verifyOtp(deps, HELPLINE_CODE_POOL, purpose.poolKey, code, { expectedMemberId: purpose.deceasedMemberId });
      const verified = result.ok && target !== null && result.actionContext === contextFor(purpose, target);
      return { verified, otpHash: result.otpHash ?? null };
    },
    { inTransaction: true },
  );
}
