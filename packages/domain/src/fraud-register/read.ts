// Story 6.22d — the fraud register page's read (DL14 A, AC11; PQ6 A). In the CALLER's scope transaction (the viewing Pariwar).
//
// RLS decides WHICH bans: those whose ORIGIN is this Pariwar, or one of whose keys names it (0241's read policy). This read decides
// WHAT of each: the chain (step, who, when) everywhere; the step REASONS (ciphertext) ONLY in the origin — in another Pariwar the
// viewer sees the member, that a ban ended the membership, and the dates, ⛔ the reasons (`-623` Q6 A). Plus the guilty findings
// of THIS Pariwar with no ban yet ("awaiting referral" — the Refer button's rows).
//
// ⚠ The appeal mark ("appeal allowed — awaiting the Super Admin", AC7) is computed over the keyed memberships VISIBLE in this
// scope: an ALLOWED §8.8 appeal against one of THIS ban's acts (written in its imposing transaction — 6.22d-CR1-P3), on a ban not
// yet lifted, marks the ban. In the origin it sees the origin's membership; another Pariwar's appeal shows on THAT Pariwar's page.
//
// ⚠ Every OPEN record (a referred or standing ban; a guilty finding awaiting referral) is listed whatever its age; only CLOSED bans
// (history) are capped (6.22d-CR1-P4).

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { FraudBanStep } from '../schema/fraud_register_bans.js';

/** Where a ban stands, from its steps. */
export type FraudBanStatus = 'referred' | 'imposed' | 'declined' | 'lifted';

export interface FraudRegisterStepView {
  readonly stepId: string;
  readonly step: FraudBanStep;
  /** ORIGIN viewer only (CR2-P19, `-623` Q6 A): another Pariwar's admins see the member, that a ban ended the membership and the dates — ⛔ who acted. */
  readonly actorId: string | null;
  /** ORIGIN viewer only — `null` everywhere else (see `actorId`). */
  readonly actorDisplay: string | null;
  readonly actedAt: Date;
  /** Tier-1 — present ONLY when the viewer's Pariwar is the ban's origin (PQ6 A). The API decrypts it on an audited read. */
  readonly rationaleCiphertext: string | null;
}

export interface FraudRegisterBanView {
  readonly banId: string;
  /** The ban's ORIGIN Pariwar (the finding's). */
  readonly originPariwarId: string;
  /** `true` ⇔ the viewer's Pariwar is the origin (reasons visible; refer / impose / decline / lift act here). */
  readonly isOrigin: boolean;
  readonly subjectMemberId: string | null;
  /** ORIGIN only: the person key (the impose form's pre-read). ⛔ On the wire. */
  readonly subjectMobileBlindIndex: string | null;
  readonly findingId: string | null;
  readonly claimCaseId: string | null;
  readonly status: FraudBanStatus;
  readonly steps: readonly FraudRegisterStepView[];
  /** The memberships the ban ended that this scope can see (`member_id` keys). */
  readonly keyedMemberships: readonly { readonly memberId: string; readonly pariwarId: string }[];
  /** An allowed §8.8 appeal against one of the ban's acts, on a ban not lifted (PQ3 A — the Super Admin's to lift). */
  readonly appealAllowedAwaitingLift: boolean;
  /**
   * ORIGIN viewer only (`null` elsewhere): the people DL4 / N2 / PQ7 keep from taking the next step — so the register can decline to OFFER an act
   * the server would refuse after a step-up (CR2-P8). Lower-cased ids; `null` ⇔ that step / person does not exist yet.
   */
  readonly involved: {
    readonly referrerId: string | null;
    readonly imposerId: string | null;
    readonly flaggerId: string | null;
    readonly finderId: string | null;
  } | null;
}

export interface FraudRegisterAwaitingReferral {
  readonly findingId: string;
  readonly claimCaseId: string;
  readonly subjectMemberId: string;
  readonly foundAt: Date;
  readonly finderDisplay: string;
  /** Lower-cased ids of the claim's flagger and finder — DL4 keeps both from REFERRING the ban (CR3-P2); `null` ⇔ no such step. */
  readonly flaggerId: string | null;
  readonly finderId: string | null;
}

export interface FraudRegisterView {
  readonly bans: readonly FraudRegisterBanView[];
  readonly awaitingReferral: readonly FraudRegisterAwaitingReferral[];
}

function statusOf(steps: readonly { step: FraudBanStep }[]): FraudBanStatus {
  if (steps.some((s) => s.step === 'lifted')) return 'lifted';
  if (steps.some((s) => s.step === 'imposed')) return 'imposed';
  if (steps.some((s) => s.step === 'imposition_declined')) return 'declined';
  return 'referred';
}

const asDate = (v: Date | string): Date => (v instanceof Date ? v : new Date(v));

/**
 * How many CLOSED bans (declined or lifted — history, no step left to take) the page lists, newest first. ⚠ An OPEN ban (referred
 * or standing — the Impose / Decline / Lift rows) is listed WHATEVER its age (6.22d-CR1-P4): a cap over every ban would drop an old
 * standing ban, and with it its only Lift control, behind newer history.
 */
export const FRAUD_REGISTER_CLOSED_BAN_LIMIT = 500;

/** The register as the viewing Pariwar (`pariwarId`, = the scope) may see it, newest ban first. */
export async function listFraudRegister(db: Db, pariwarId: string): Promise<FraudRegisterView> {
  const viewer = pariwarId.toLowerCase();
  const bans = await db.execute<{
    ban_id: string;
    pariwar_id: string;
    subject_member_id: string | null;
    subject_mobile_blind_index: string;
    finding_id: string | null;
    claim_case_id: string | null;
    created_at: Date | string;
  }>(sql`
    WITH visible AS (
      SELECT b.ban_id, b.pariwar_id, b.subject_member_id, b.subject_mobile_blind_index, b.finding_id, b.claim_case_id, b.created_at,
             EXISTS (SELECT 1 FROM fraud_register_ban_steps s
                      WHERE s.ban_id = b.ban_id AND s.step IN ('imposition_declined', 'lifted')) AS closed
        FROM fraud_register_bans b
    )
    SELECT ban_id, pariwar_id, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id, created_at
      FROM (
             SELECT * FROM visible WHERE NOT closed
             UNION ALL
             (SELECT * FROM visible WHERE closed ORDER BY created_at DESC, ban_id DESC LIMIT ${FRAUD_REGISTER_CLOSED_BAN_LIMIT})
           ) listed
     ORDER BY created_at DESC, ban_id DESC
  `);
  const banIds = (bans.rows ?? []).map((b) => b.ban_id);
  // ONE text parameter holding a Postgres array literal of uuids (each from the DB, re-validated by the cast).
  const uuidArray = `{${banIds.join(',')}}`;
  const steps =
    banIds.length === 0
      ? []
      : (
          await db.execute<{
            step_id: string;
            ban_id: string;
            step: FraudBanStep;
            actor_id: string;
            actor_display: string;
            acted_at: Date | string;
            rationale_ciphertext: string;
          }>(sql`
            SELECT s.step_id, s.ban_id, s.step, s.actor_id, s.actor_display, s.acted_at, s.rationale_ciphertext
              FROM fraud_register_ban_steps s
             WHERE s.ban_id = ANY(${uuidArray}::uuid[])
             ORDER BY s.created_at ASC
          `)
        ).rows ?? [];
  const keys =
    banIds.length === 0
      ? []
      : (
          // ⭐ 6.22d-CR1-P3 — the appeal must be against THIS ban's acts, ⛔ any `financial-fraud` act of the member (a lifted ban A,
          // a restore, then a new ban B would otherwise show A's allowed appeal on B). The ban's acts are written in the SAME
          // transaction as its `imposed` step (DL5 A / DL15 A), and both columns default to `now()` — the transaction's start
          // instant: `member_moderation_actions.created_at` and `fraud_register_ban_steps.acted_at` — so an act of this ban has
          // `created_at` EQUAL to the imposed step's `acted_at`, by the same actor (the imposer — AC4), on the reserved ground.
          await db.execute<{ ban_id: string; key_value: string; key_pariwar_id: string; appeal_allowed: boolean }>(sql`
            SELECT k.ban_id, k.key_value, k.key_pariwar_id,
                   EXISTS (
                     SELECT 1
                       FROM fraud_register_ban_steps imp
                       JOIN member_moderation_actions a
                         ON a.member_id::text = k.key_value
                        AND a.created_at = imp.acted_at
                        AND a.actor_id::text = lower(imp.actor_id)
                        AND a.reason_code::text = 'financial-fraud'
                       JOIN member_moderation_appeals ap ON ap.moderation_action_id = a.moderation_action_id
                      WHERE imp.ban_id = k.ban_id
                        AND imp.step = 'imposed'
                        AND ap.outcome = 'allowed'
                   ) AS appeal_allowed
              FROM fraud_register_ban_keys k
             WHERE k.key_kind = 'member_id'
               AND k.ban_id = ANY(${uuidArray}::uuid[])
             ORDER BY k.created_at ASC
          `)
        ).rows ?? [];

  // CR2-P8 — the flagger and the finder of each ORIGIN ban's claim (the same two people `assertTrusteeMayDecide` reads).
  const originClaimIds = [...new Set((bans.rows ?? []).filter((b) => b.pariwar_id.toLowerCase() === viewer && b.claim_case_id !== null).map((b) => b.claim_case_id as string))];
  const investigators =
    originClaimIds.length === 0
      ? []
      : (
          await db.execute<{ claim_case_id: string; step: string; actor_id: string }>(sql`
            SELECT i.claim_case_id, i.step, i.actor_id
              FROM claim_fraud_investigation_steps i
             WHERE i.pariwar_id = ${viewer}::uuid
               AND i.step IN ('flagged', 'found_guilty')
               AND i.claim_case_id = ANY(${`{${originClaimIds.join(',')}}`}::uuid[])
          `)
        ).rows ?? [];

  const views: FraudRegisterBanView[] = (bans.rows ?? []).map((b) => {
    const isOrigin = b.pariwar_id.toLowerCase() === viewer;
    const own = steps.filter((s) => s.ban_id === b.ban_id);
    const ownKeys = keys.filter((k) => k.ban_id === b.ban_id);
    const status = statusOf(own);
    return {
      banId: b.ban_id,
      originPariwarId: b.pariwar_id,
      isOrigin,
      subjectMemberId: isOrigin ? b.subject_member_id : null,
      subjectMobileBlindIndex: isOrigin ? b.subject_mobile_blind_index : null,
      findingId: isOrigin ? b.finding_id : null,
      claimCaseId: isOrigin ? b.claim_case_id : null,
      status,
      steps: own.map((s) => ({
        stepId: s.step_id,
        step: s.step,
        // ⛔ Who acted, outside the origin (CR2-P19, `-623` Q6 A: the member, that a ban ended the membership, the dates — not the reasons, not the staff).
        actorId: isOrigin ? s.actor_id : null,
        actorDisplay: isOrigin ? s.actor_display : null,
        actedAt: asDate(s.acted_at),
        // ⛔ The reasons outside the origin (PQ6 A).
        rationaleCiphertext: isOrigin ? s.rationale_ciphertext : null,
      })),
      keyedMemberships: ownKeys.map((k) => ({ memberId: k.key_value, pariwarId: k.key_pariwar_id })),
      appealAllowedAwaitingLift: status === 'imposed' && ownKeys.some((k) => k.appeal_allowed === true),
      involved: isOrigin
        ? {
            referrerId: own.find((s) => s.step === 'referred')?.actor_id.toLowerCase() ?? null,
            imposerId: own.find((s) => s.step === 'imposed')?.actor_id.toLowerCase() ?? null,
            flaggerId: investigators.find((i) => i.claim_case_id === b.claim_case_id && i.step === 'flagged')?.actor_id.toLowerCase() ?? null,
            finderId: investigators.find((i) => i.claim_case_id === b.claim_case_id && i.step === 'found_guilty')?.actor_id.toLowerCase() ?? null,
          }
        : null,
    };
  });

  const awaiting = await db.execute<{
    finding_id: string;
    claim_case_id: string;
    deceased_member_id: string;
    recorded_at: Date | string;
    recorded_by_display: string;
    flagger_id: string | null;
    finder_id: string | null;
  }>(sql`
    SELECT f.finding_id, f.claim_case_id, c.deceased_member_id, f.recorded_at, f.recorded_by_display,
           (SELECT lower(i.actor_id) FROM claim_fraud_investigation_steps i WHERE i.claim_case_id = f.claim_case_id AND i.step = 'flagged') AS flagger_id,
           (SELECT lower(i.actor_id) FROM claim_fraud_investigation_steps i WHERE i.claim_case_id = f.claim_case_id AND i.step = 'found_guilty') AS finder_id
      FROM claim_nominee_findings f
      JOIN claims c ON c.claim_case_id = f.claim_case_id
     WHERE f.pariwar_id = ${viewer}::uuid
       AND f.kind = 'member_found_guilty'
       AND NOT EXISTS (SELECT 1 FROM fraud_register_bans b WHERE b.finding_id = f.finding_id)
     ORDER BY f.recorded_at DESC
  `); // ⛔ a cap: every row here is OPEN — its Refer button is the only way to act on it (6.22d-CR1-P4).

  return {
    bans: views,
    awaitingReferral: (awaiting.rows ?? []).map((f) => ({
      findingId: f.finding_id,
      claimCaseId: f.claim_case_id,
      subjectMemberId: f.deceased_member_id,
      foundAt: asDate(f.recorded_at),
      finderDisplay: f.recorded_by_display,
      flaggerId: f.flagger_id,
      finderId: f.finder_id,
    })),
  };
}
