// Story 6.22d — the fraud register page's read (DL14 A, AC11; PQ6 A). In the CALLER's scope transaction (the viewing Pariwar).
//
// RLS decides WHICH bans: those whose ORIGIN is this Pariwar, or one of whose keys names it (0241's read policy). This read decides
// WHAT of each: the chain (step, who, when) everywhere; the step REASONS (ciphertext) ONLY in the origin — in another Pariwar the
// viewer sees the member, that a ban ended the membership, and the dates, ⛔ the reasons (`-623` Q6 A). Plus the guilty findings
// of THIS Pariwar with no ban yet ("awaiting referral" — the Refer button's rows).
//
// ⚠ The appeal mark ("appeal allowed — awaiting the Super Admin", AC7) is computed over the keyed memberships VISIBLE in this
// scope: the ban's own acts carry the reserved `financial-fraud` ground, so an ALLOWED §8.8 appeal against one of them, on a ban
// not yet lifted, marks the ban. In the origin it sees the origin's membership; another Pariwar's appeal shows on THAT Pariwar's page.

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { FraudBanStep } from '../schema/fraud_register_bans.js';

/** Where a ban stands, from its steps. */
export type FraudBanStatus = 'referred' | 'imposed' | 'declined' | 'lifted';

export interface FraudRegisterStepView {
  readonly stepId: string;
  readonly step: FraudBanStep;
  readonly actorId: string;
  readonly actorDisplay: string;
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
}

export interface FraudRegisterAwaitingReferral {
  readonly findingId: string;
  readonly claimCaseId: string;
  readonly subjectMemberId: string;
  readonly foundAt: Date;
  readonly finderDisplay: string;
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
    SELECT b.ban_id, b.pariwar_id, b.subject_member_id, b.subject_mobile_blind_index, b.finding_id, b.claim_case_id, b.created_at
      FROM fraud_register_bans b
     ORDER BY b.created_at DESC, b.ban_id DESC
     LIMIT 500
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
          await db.execute<{ ban_id: string; key_value: string; key_pariwar_id: string; appeal_allowed: boolean }>(sql`
            SELECT k.ban_id, k.key_value, k.key_pariwar_id,
                   EXISTS (
                     SELECT 1
                       FROM member_moderation_appeals ap
                       JOIN member_moderation_actions a ON a.moderation_action_id = ap.moderation_action_id
                      WHERE ap.member_id::text = k.key_value
                        AND ap.outcome = 'allowed'
                        AND a.reason_code::text = 'financial-fraud'
                   ) AS appeal_allowed
              FROM fraud_register_ban_keys k
             WHERE k.key_kind = 'member_id'
               AND k.ban_id = ANY(${uuidArray}::uuid[])
             ORDER BY k.created_at ASC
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
        actorId: s.actor_id,
        actorDisplay: s.actor_display,
        actedAt: asDate(s.acted_at),
        // ⛔ The reasons outside the origin (PQ6 A).
        rationaleCiphertext: isOrigin ? s.rationale_ciphertext : null,
      })),
      keyedMemberships: ownKeys.map((k) => ({ memberId: k.key_value, pariwarId: k.key_pariwar_id })),
      appealAllowedAwaitingLift: status === 'imposed' && ownKeys.some((k) => k.appeal_allowed === true),
    };
  });

  const awaiting = await db.execute<{
    finding_id: string;
    claim_case_id: string;
    deceased_member_id: string;
    recorded_at: Date | string;
    recorded_by_display: string;
  }>(sql`
    SELECT f.finding_id, f.claim_case_id, c.deceased_member_id, f.recorded_at, f.recorded_by_display
      FROM claim_nominee_findings f
      JOIN claims c ON c.claim_case_id = f.claim_case_id
     WHERE f.pariwar_id = ${viewer}::uuid
       AND f.kind = 'member_found_guilty'
       AND NOT EXISTS (SELECT 1 FROM fraud_register_bans b WHERE b.finding_id = f.finding_id)
     ORDER BY f.recorded_at DESC
     LIMIT 500
  `);

  return {
    bans: views,
    awaitingReferral: (awaiting.rows ?? []).map((f) => ({
      findingId: f.finding_id,
      claimCaseId: f.claim_case_id,
      subjectMemberId: f.deceased_member_id,
      foundAt: asDate(f.recorded_at),
      finderDisplay: f.recorded_by_display,
    })),
  };
}
