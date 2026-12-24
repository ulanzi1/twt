// Story 6.22d — the fraud register's MEMBER BAN: refer (Pariwar Admin) → impose / decline (Trustee Panel member) → lift (Super Admin),
// and the register page's read (DL14 A, AC3–AC6, AC9, AC11). `.strict()` throughout.
//
// ⛔ No member PII on these wires: ids, steps, dates, staff display names, and the step REASONS only on the ORIGIN Pariwar's register
// read (PQ6 A — `-623`: another Pariwar sees the member, that a ban ended the membership, and the dates, ⛔ the reasons).

import { z } from 'zod';

/**
 * The admin step-up contexts of IMPOSE / DECLINE and of LIFT. ⚠ Step-up contexts have ⛔ registry (`requireStepUp(deps, actionContext)`
 * takes a free string) — the routes AND the admin OTP caller import THESE constants, ⛔ a retyped literal (the 10.21 footgun).
 * Decline shares impose's context (DL4: same key, step-up and separation).
 */
export const FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT = 'fraud_ban_impose';
export const FRAUD_BAN_LIFT_STEP_UP_CONTEXT = 'fraud_ban_lift';

/**
 * Reasons on the wire IN: Tier-1 at rest. ⛔ `.min(1)` — a blank or visually-blank text is refused by the HANDLER (before it is
 * encrypted) as the audited 422 `fraud_ban.missing_reasons`, ⛔ a bare Zod 400 (AC3).
 */
/** The longest reasons / immediate-reason text a ban step takes (the page limits its fields to this and names it — CR2-P11). */
export const FRAUD_BAN_REASONS_MAX_CHARS = 4000;
const ReasonsIn = z.string().trim().max(FRAUD_BAN_REASONS_MAX_CHARS);

/** `POST …/admin/fraud-register/findings/:findingId/refer`. */
export const FraudBanReferRequest = z
  .object({
    /** Client-minted — a retry with the same ban id + step id by the same person REPLAYS. */
    ban_id: z.string().uuid(),
    step_id: z.string().uuid(),
    reasons: ReasonsIn,
  })
  .strict();
export type FraudBanReferRequest = z.output<typeof FraudBanReferRequest>;

/** `POST …/admin/fraud-register/bans/:banId/decline` and `…/lift`. */
export const FraudBanStepRequest = z
  .object({
    step_id: z.string().uuid(),
    reasons: ReasonsIn,
  })
  .strict();
export type FraudBanStepRequest = z.output<typeof FraudBanStepRequest>;

/**
 * `POST …/admin/fraud-register/bans/:banId/impose` — the reasons, both escalation parts, the immediate-termination reason and the
 * `-099` Q4.2 re-confirmation (AC4). Each membership is suspended and ended in the same act on the immediate route (`-623` Q2 A).
 */
export const FraudBanImposeRequest = z
  .object({
    step_id: z.string().uuid(),
    reasons: ReasonsIn,
    escalation_inadequacy: ReasonsIn,
    escalation_proportionality: ReasonsIn,
    immediate_termination_reason: ReasonsIn,
    /** The `-099` Q4.2 re-confirmation: the dwell is still open and the immediate-termination route is being invoked. */
    confirm_immediate_termination: z.literal(true),
  })
  .strict();
export type FraudBanImposeRequest = z.output<typeof FraudBanImposeRequest>;

export const FraudBanStepKind = z.enum(['referred', 'imposed', 'imposition_declined', 'lifted']);
export type FraudBanStepKind = z.output<typeof FraudBanStepKind>;

export const FraudBanStatus = z.enum(['referred', 'imposed', 'declined', 'lifted']);
export type FraudBanStatus = z.output<typeof FraudBanStatus>;

/** A step's reasons on the ORIGIN read: readable, erased (the RTBF sentinel) or unreadable. Absent everywhere else. */
export const FraudBanReasons = z.discriminatedUnion('state', [
  z.object({ state: z.literal('readable'), value: z.string() }).strict(),
  z.object({ state: z.literal('anonymized') }).strict(),
  z.object({ state: z.literal('unreadable') }).strict(),
]);
export type FraudBanReasons = z.output<typeof FraudBanReasons>;

/** The response of every step write. */
export const FraudBanStepResponse = z
  .object({
    ban_id: z.string().uuid(),
    step_id: z.string().uuid(),
    step: FraudBanStepKind,
    status: FraudBanStatus,
    /** IMPOSE only: the memberships the act ended or listed (ids + their Pariwars). Empty on the other steps. */
    memberships: z.array(z.object({ member_id: z.string().uuid(), pariwar_id: z.string().uuid(), ended: z.boolean() }).strict()),
    replayed: z.boolean(),
  })
  .strict();
export type FraudBanStepResponse = z.output<typeof FraudBanStepResponse>;

export const FraudRegisterStep = z
  .object({
    step_id: z.string().uuid(),
    step: FraudBanStepKind,
    /** ORIGIN Pariwar only (CR2-P19, `-623` Q6 A: another Pariwar's admins see the member, the fact and the dates — ⛔ who acted). Absent elsewhere. */
    actor_display: z.string().optional(),
    acted_at: z.string(),
    /** ORIGIN Pariwar only (PQ6 A). */
    reasons: FraudBanReasons.optional(),
  })
  .strict();
export type FraudRegisterStep = z.output<typeof FraudRegisterStep>;

export const FraudRegisterBan = z
  .object({
    ban_id: z.string().uuid(),
    origin_pariwar_id: z.string().uuid(),
    is_origin: z.boolean(),
    /** ORIGIN only: the membership found guilty, the finding and its claim. */
    subject_member_id: z.string().uuid().nullable(),
    finding_id: z.string().uuid().nullable(),
    claim_case_id: z.string().uuid().nullable(),
    status: FraudBanStatus,
    steps: z.array(FraudRegisterStep),
    /** The memberships the ban ended that this Pariwar can see. */
    memberships: z.array(z.object({ member_id: z.string().uuid(), pariwar_id: z.string().uuid() }).strict()),
    /** An allowed appeal against one of the ban's acts, the ban not yet lifted — "appeal allowed — awaiting the Super Admin". */
    appeal_allowed_awaiting_lift: z.boolean(),
    /** The step the VIEWER may take here (the server decides; the page shows only this). */
    allowed_action: z.enum(['impose_or_decline', 'lift']).nullable(),
    /**
     * Present iff `allowed_action === 'impose_or_decline'` — what the impose form's `-099` Q4.2 re-confirmation says (AC4): for EACH
     * Pariwar the act ends a membership in while its waiting period is still open, THAT Pariwar's dwell days (`null` when its policy
     * is unprovisioned — the form then names no number; ⛔ a hard-coded 7, Q4.4; ⛔ the origin's number for another Pariwar —
     * 6.22d-CR1-P5), the origin first; and the memberships ALREADY suspended past their own Pariwar's waiting period, named
     * separately.
     */
    impose_context: z
      .object({
        waiting_periods: z.array(
          z.object({ pariwar_id: z.string().uuid(), is_origin: z.boolean(), dwell_days: z.number().int().nonnegative().nullable() }).strict(),
        ),
        memberships_past_dwell: z.array(z.object({ member_id: z.string().uuid(), pariwar_id: z.string().uuid() }).strict()),
      })
      .strict()
      .optional(),
  })
  .strict();
export type FraudRegisterBan = z.output<typeof FraudRegisterBan>;

export const FraudRegisterAwaitingReferral = z
  .object({
    finding_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    subject_member_id: z.string().uuid(),
    found_at: z.string(),
    finder_display: z.string(),
    /** The viewer may refer it (holds `member.refer_fraud_ban`). */
    can_refer: z.boolean(),
  })
  .strict();
export type FraudRegisterAwaitingReferral = z.output<typeof FraudRegisterAwaitingReferral>;

/** `GET …/admin/fraud-register` — the register page (audited, `Cache-Control: no-store`). */
export const FraudRegisterResponse = z
  .object({
    bans: z.array(FraudRegisterBan),
    awaiting_referral: z.array(FraudRegisterAwaitingReferral),
  })
  .strict();
export type FraudRegisterResponse = z.output<typeof FraudRegisterResponse>;

/**
 * Every wire code a fraud-ban route answers with for a refusal the WRITER or the HANDLER owns (AC9, the 6.22 RB6 shape) — ⚠ pinned
 * EXACTLY against the API's `translateFraudBanRefusal` by a unit test, so a domain reason without a wire code (a 500) is caught.
 */
export const FRAUD_BAN_ERROR_CODES = [
  'fraud_ban.finding_not_found',
  'fraud_ban.ban_not_found',
  'fraud_ban.already_referred',
  'fraud_ban.subject_has_open_ban',
  'fraud_ban.already_decided',
  'fraud_ban.not_imposed',
  'fraud_ban.already_lifted',
  'fraud_ban.actor_excluded',
  'fraud_ban.memberships_changed',
  'fraud_ban.step_conflict',
  'fraud_ban.missing_reasons',
  'fraud_ban.missing_display',
  'fraud_ban.concurrent',
] as const;
export type FraudBanErrorCode = (typeof FRAUD_BAN_ERROR_CODES)[number];
