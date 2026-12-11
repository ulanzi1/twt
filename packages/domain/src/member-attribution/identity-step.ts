// The identity step of a field worker's checklist line — Story 13.3f (DL3; `-579` Q3 A, widened by `-580` option C).
//
// ⭐ FIVE values, ONE place, in THIS order (the first that applies wins):
//   1. ⛔ KYC row                                                         ⇒ `not_yet` (the person has not done it);
//   2. `isKycIdentityVerified`                                            ⇒ `checked` ("Identity checked: yes");
//   3. 3.16a's resend rule (`identityDocumentResendIneligibility`, CALLED) answers `null` ⇒ `new_photos_needed`;
//   4. the same rule answers `awaiting_review` (new photos sent after "could not be read") ⇒ `waiting_for_check`;
//   5. a LIVE `not_confirmed` row — for any reason other than `documents_unreadable`, or `documents_unreadable` where the resend rule
//      answers `route_closed` — AND still on the Trust's list (3.13's `identityValidationIneligibility` is `null`) ⇒ `could_not_confirm`
//      (`-580`; the closed-route case is BigDev's reading, "Same C line, told"). ⛔ the reason, ever: it decides, it never leaves;
//   6. on the Trust's list, or at `pending-fee` and the same rule evaluated as at Submit (`state: 'lock-in'`) admits them ⇒
//      `waiting_for_check` (a TERMINATED person at `pending-fee` is excluded by the rule itself);
//   7. else ⇒ `not_yet`.
//   Identity here means "has the Trust CHECKED it" — ⛔ 3.18's "past the identity step" (3.18 DL2: ⛔ unify them).
//
// ⭐ The SAME facts statement also answers `removed` (DL8, `-581` C): the member's LATEST moderation action is `terminate`
// (`moderationStatusOf`; a restore is a later action, so it ends the line; suspended is ⛔ removed). `readAttributedIdentitySteps`
// returns `{ identity, removed }` per member — ⛔ a second reading of the moderation stream; `read.ts` decides what `removed` changes.
// ⭐ The death report — UNIFORM withholding: the facts are built with `deathReported: false` on this surface, so a reported death never
//   changes the worker's identity word (cost accepted and TOLD, `-580` T3). ⛔ the claim module's death predicates are read here.
// ⭐ `routeClosed` — the photos route's switch lives in `apps/api` (`manual-fallback-seam.ts`); the caller passes a resolver, asked once per
//   distinct member state on the page and ONLY for a person the rule would otherwise admit. No resolver ⇒ CLOSED (fail closed, as
//   `readMemberIdentityCheckNotice` does) — "new photos needed" is never shown to someone the app would refuse.
// ⭐ The facts: ONE statement over the page's member ids (≤ 25), in the staff queue's shape (`listIdentityCheckQueuePage`): the cached
//   `members.state`, the latest moderation action event, the KYC standing (plaintext columns only — ⛔ ciphertext), the LIVE validation
//   row's outcome and reason, and "the current set was sent after it was decided" compared IN SQL. The rules are then pure calls.

import type pg from 'pg';

import type { PariwarId } from '../ids/index.js';
import { isKycIdentityVerified } from '../kyc/identity-verified.js';
import {
  identityDocumentResendIneligibility,
  identityValidationIneligibility,
  type IdentityDocumentResendFacts,
} from '../member/identity-validation.js';
import { MODERATION_ACTION_EVENT_TYPES, MODERATION_EVENT_TYPES, type ModerationStatus } from '../member/moderation/status.js';
import type { MemberLifecycleState } from '../member/state.js';
import type { IdentityValidationNotConfirmedReason, IdentityValidationOutcome } from '../schema/member_identity_validations.js';
import type { MemberKycVerificationStrength } from '../schema/member_kyc_profiles.js';

/** The five identity words of the checklist (`-579` Q3 A's three + "yes" + `-580`'s), in DL3's order of meaning. ⚠ LOCKSTEP with contracts. */
export const ATTRIBUTED_IDENTITY_STEPS = ['checked', 'not_yet', 'waiting_for_check', 'new_photos_needed', 'could_not_confirm'] as const;
export type AttributedIdentityStep = (typeof ATTRIBUTED_IDENTITY_STEPS)[number];

/** DL3's facts — 3.16a's, WITHOUT the death report (this surface never reads it). `routeClosed` `undefined` ⇒ treated as CLOSED. */
export type AttributedIdentityFacts = Omit<IdentityDocumentResendFacts, 'deathReported'>;

/** What the facts statement answers per member: the identity word, and whether the Trust has removed the person (DL8). */
export interface AttributedIdentityResult {
  readonly identity: AttributedIdentityStep;
  /** The member's latest moderation action is `terminate` (`-581` C). ⛔ suspended, withdrawn, deceased. */
  readonly removed: boolean;
}

/** Resolves the photos route's switch for a member state — `true` when CLOSED (the API's seam). */
export type ResolveRouteClosed = (state: MemberLifecycleState) => Promise<boolean>;

/** ⭐ DL3 — the identity word for one line. Pure. */
export function attributedIdentityStep(facts: AttributedIdentityFacts): AttributedIdentityStep {
  // The uniformity and the fail-closed switch, in ONE place.
  const f: IdentityDocumentResendFacts = { ...facts, deathReported: false, routeClosed: facts.routeClosed ?? true };
  if (f.kyc === null) return 'not_yet';
  if (isKycIdentityVerified(f.kyc)) return 'checked';
  const resend = identityDocumentResendIneligibility(f);
  if (resend === null) return 'new_photos_needed';
  if (resend === 'awaiting_review') return 'waiting_for_check';
  const onTheList = identityValidationIneligibility(f) === null;
  if (
    onTheList &&
    f.live !== null &&
    f.live.outcome === 'not_confirmed' &&
    (f.live.notConfirmedReason !== 'documents_unreadable' || resend === 'route_closed')
  ) {
    return 'could_not_confirm';
  }
  if (onTheList) return 'waiting_for_check';
  if (f.state === 'pending-fee' && identityValidationIneligibility({ ...f, state: 'lock-in' }) === null) return 'waiting_for_check';
  return 'not_yet';
}

interface FactsRow {
  member_id: string;
  state: string;
  moderation_event: string;
  has_kyc: boolean;
  verification_strength: string | null;
  trustee_verified: boolean | null;
  digilocker: boolean | null;
  outcome: string | null;
  not_confirmed_reason: string | null;
  sent_after: boolean;
}

function moderationStatusOf(latestActionEvent: string): ModerationStatus {
  if (latestActionEvent === MODERATION_ACTION_EVENT_TYPES.terminate) return 'terminated';
  if (latestActionEvent === MODERATION_ACTION_EVENT_TYPES.suspend) return 'suspended';
  return 'none';
}

/**
 * DL3 over a page's members: ONE facts statement, then the pure rule per member. The resolver is asked at most once per distinct state,
 * and only for a person the rule would otherwise admit to "new photos needed". A member with no `members` row (never in practice — the
 * line's FK) reads `not_yet`. MUST run inside the Pariwar-scoped transaction (RLS); every predicate also names the Pariwar.
 */
export async function readAttributedIdentitySteps(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  memberIds: readonly string[],
  resolveRouteClosed?: ResolveRouteClosed,
): Promise<Map<string, AttributedIdentityResult>> {
  const out = new Map<string, AttributedIdentityResult>();
  if (memberIds.length === 0) return out;
  const { rows } = await client.query<FactsRow>(
    `SELECT m.member_id, m.state::text AS state,
            COALESCE((
              SELECT e.event_type FROM events_log e
               WHERE e.pariwar_id = m.pariwar_id AND e.stream_id = m.member_id AND e.event_type = ANY($3::text[])
               ORDER BY e.event_version DESC
               LIMIT 1), 'none') AS moderation_event,
            (k.member_id IS NOT NULL) AS has_kyc,
            k.verification_strength::text AS verification_strength,
            k.trustee_verified,
            (k.source = 'digilocker') AS digilocker,
            v.outcome,
            v.not_confirmed_reason,
            (v.validation_id IS NOT NULL AND EXISTS (
               SELECT 1 FROM member_identity_document_sets cs
                WHERE cs.pariwar_id = m.pariwar_id AND cs.member_id = m.member_id
                  AND cs.submitted_at IS NOT NULL AND cs.superseded_at IS NULL
                  AND cs.submitted_at > v.decided_at)) AS sent_after
       FROM members m
       LEFT JOIN member_kyc_profiles k ON k.pariwar_id = m.pariwar_id AND k.member_id = m.member_id
       LEFT JOIN member_identity_validations v
         ON v.pariwar_id = m.pariwar_id AND v.member_id = m.member_id AND v.superseded_at IS NULL
      WHERE m.pariwar_id = $1 AND m.member_id = ANY($2::uuid[])`,
    [pariwarId, [...memberIds], [...MODERATION_EVENT_TYPES]],
  );
  const routeCache = new Map<MemberLifecycleState, Promise<boolean>>();
  const routeClosedFor = (state: MemberLifecycleState): Promise<boolean> => {
    if (resolveRouteClosed === undefined) return Promise.resolve(true);
    let p = routeCache.get(state);
    if (p === undefined) {
      p = resolveRouteClosed(state);
      routeCache.set(state, p);
    }
    return p;
  };
  for (const r of rows) {
    const facts: AttributedIdentityFacts = {
      state: r.state as MemberLifecycleState,
      moderationStatus: moderationStatusOf(r.moderation_event),
      kyc: r.has_kyc
        ? { verificationStrength: r.verification_strength as MemberKycVerificationStrength, trusteeVerified: r.trustee_verified === true }
        : null,
      digilockerProfile: r.digilocker === true,
      live:
        r.outcome === null
          ? null
          : {
              outcome: r.outcome as IdentityValidationOutcome,
              notConfirmedReason: (r.not_confirmed_reason as IdentityValidationNotConfirmedReason | null) ?? null,
            },
      currentSetSentAfterLiveDecision: r.sent_after === true,
      routeClosed: undefined,
    };
    // The switch is asked only where it can change the answer: the rule admits the person with the route OPEN.
    const admitted = identityDocumentResendIneligibility({ ...facts, deathReported: false, routeClosed: false }) === null;
    const routeClosed = admitted ? await routeClosedFor(facts.state) : undefined;
    // `removed` (Story 13.3f DL8, `-581` C) rides the SAME statement's moderation read — ⛔ a second reading of the stream: the member's
    // LATEST moderation action is `terminate` (a reinstatement is a later action, so it ends the line; suspended is ⛔ removed).
    out.set(r.member_id, { identity: attributedIdentityStep({ ...facts, routeClosed }), removed: facts.moderationStatus === 'terminated' });
  }
  return out;
}
