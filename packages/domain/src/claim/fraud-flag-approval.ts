// The FRAUD FLAG's standing — ONE definition — and its APPROVAL CONJUNCT: Story 6.22f (DL1, DL4, DL10; N1, N4, N8).
// Transport-free, read-only.
//
// `2026-11-21-477` Q7 A (Trustee-ratified): *"A flagged claim cannot be approved until the District Admin records a finding."*
// AMENDED by `2026-11-21-480` F1 A (or closes the flag as "the death is real"), `2026-12-25-637` Q2 / Q4 B (who may close; a finding
// may follow a close) and `2026-12-25-639` (a closed doubt may be opened again, once, so the claim waits again).
// ⇒ while a claim's flag is OPEN every approval WAITS (a typed 409), ⛔ never a denial; a refusal never waits on it.
//
// ⭐ ONE DEFINITION (N1). A flag is OPEN iff the claim has a `flagged` step, ⛔ found step, and either ⛔ `death_confirmed` step or a
// `reopened` step with ⛔ `death_reconfirmed` step. Two spellings of it live HERE, side by side, and nowhere else:
//   · `fraudInvestigationStatus` — pure, over a claim's step names (the console, the helpline's list, the approvers' line, the writers);
//   · `fraudFlagOpenSql`         — the same rule as SQL (the gate, the cycle commit's re-check, the District Admin's work-list).
// `tests/integration/claim/fraud-flag-close.spec.ts` drives BOTH over every combination of steps the writers can produce.
// ⛔ `step !== 'flagged'` means "found" ⛔ anywhere any more (TR1) — `death_confirmed` is ⛔ a finding (N2).
//
// ⚠⚠ IMPORT DISCIPLINE (N8, TR3): `nominee-name-check.ts` imports THIS module ⇒ it must ⛔ never reach `claim/events.ts`,
// `claim/nominee-name-check.ts`, `claim/nominee-lock.ts` or `claim/fraud-investigation-persist.ts`, TRANSITIVELY — a runtime init
// cycle the typecheck cannot see ([[project_type_only_import_cycle_trap]]). `approval-warnings.test.ts`' scan covers it.

import { type SQL, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, PariwarId } from '../ids/index.js';
import {
  FRAUD_CLOSED_STEPS,
  FRAUD_FOUND_STEPS,
  type FraudInvestigationStep,
} from '../schema/claim_fraud_investigation_steps.js';
import { FraudFlagOpenError } from './errors.js';

/**
 * Where a claim's investigation stands:
 *   · `none`     — never flagged;
 *   · `flagged`  — flagged, ⛔ ended: OPEN, the claim waits;
 *   · `closed`   — closed as "the death is real" (once, or again after a re-open): ⛔ open, ⛔ a finding;
 *   · `reopened` — closed once, then opened again (`-639`): OPEN, the claim waits again;
 *   · `found`    — the member was found innocent or guilty. A finding wins over an earlier close (`-637` Q4 B).
 */
export const FRAUD_INVESTIGATION_STATUSES = ['none', 'flagged', 'reopened', 'closed', 'found'] as const;
export type FraudInvestigationStatus = (typeof FRAUD_INVESTIGATION_STATUSES)[number];

/** Is this step a FINDING? ⛔ Never "anything but a flag" (TR1). */
export function isFoundStep(step: FraudInvestigationStep): boolean {
  return (FRAUD_FOUND_STEPS as readonly string[]).includes(step);
}

/** Is this step a close as "the death is real" (the first or the second)? */
export function isClosedStep(step: FraudInvestigationStep): boolean {
  return (FRAUD_CLOSED_STEPS as readonly string[]).includes(step);
}

/** ⭐ THE definition (N1), over the names of ONE claim's steps, in any order. Pure. */
export function fraudInvestigationStatus(steps: Iterable<FraudInvestigationStep>): FraudInvestigationStatus {
  const has = new Set(steps);
  if (!has.has('flagged')) return 'none';
  if (has.has('found_innocent') || has.has('found_guilty')) return 'found';
  if (has.has('death_reconfirmed')) return 'closed';
  if (has.has('reopened')) return 'reopened';
  return has.has('death_confirmed') ? 'closed' : 'flagged';
}

/** Does the claim WAIT (N1)? Pure. */
export function isFraudFlagOpen(status: FraudInvestigationStatus): boolean {
  return status === 'flagged' || status === 'reopened';
}

/**
 * ⭐ THE definition (N1) as a boolean SQL expression over ONE claim. The arguments are raw SQL (a bound parameter, or an outer
 * column); the alias `ff_s` is unique to this fragment. ⛔ NULL: a claim with ⛔ step is `false`.
 */
export function fraudFlagOpenSql(pariwarId: SQL, claimCaseId: SQL): SQL {
  return sql`COALESCE((
    SELECT bool_or(ff_s.step = 'flagged')
       AND NOT bool_or(ff_s.step IN ('found_innocent', 'found_guilty'))
       AND NOT bool_or(ff_s.step = 'death_reconfirmed')
       AND (NOT bool_or(ff_s.step = 'death_confirmed') OR bool_or(ff_s.step = 'reopened'))
      FROM claim_fraud_investigation_steps ff_s
     WHERE ff_s.pariwar_id = ${pariwarId}
       AND ff_s.claim_case_id = ${claimCaseId}
  ), false)`;
}

/** Is the claim's fraud flag open NOW? One statement, RLS-scoped with the explicit `pariwar_id` predicate. ⛔ Lock. */
export async function readFraudFlagOpen(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<boolean> {
  const result = await db.execute<{ open: boolean }>(
    sql`SELECT ${fraudFlagOpenSql(sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`)} AS open`,
  );
  return result.rows?.[0]?.open === true;
}

/**
 * ⭐ THE CONJUNCT (DL1, N4). TWO call points: `assertClaimApprovable`'s OUTER body (both steps — the six approval writers and the
 * `-251` waived approve inherit it) and `resolveEscalation` on an `approved` outcome (the seventh approval, which runs ⛔ gate).
 * Called inside the caller's transaction AFTER the claim row lock: the flag writer takes the same row lock, so a flag committed
 * first is SEEN here, and an approval committed first means the flag lands on an approved claim (`-637` Q1 A) — ⛔ a lock of its own.
 * It writes NOTHING and refuses nothing: a denial, an escalation, a route to R9 and a return ⛔ never call it.
 *
 * @throws FraudFlagOpenError (→ 409 `<prefix>.fraud_flag_closure_required`). ⛔ NOT a denial — the claim WAITS.
 */
export async function assertNoOpenFraudFlagForApproval(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<void> {
  if (!(await readFraudFlagOpen(db, pariwarId, claimCaseId))) return;
  // On the REFUSAL path only (review round 2, CR2-D1): who can end the wait, and whether the doubt was opened again — what the 409 says.
  // The flag IS open, so the approval waits whatever this second read does: if it fails, the refusal is still the typed one, in its
  // first words (review round 3, CR3-P5) — ⛔ a 500 in place of "the claim waits". The caller rolls its transaction back either way.
  const history = await readFraudFlagHistoryBulk(db, pariwarId, [claimCaseId]).then(
    (all) => all.get(String(claimCaseId).toLowerCase()),
    () => undefined,
  );
  throw new FraudFlagOpenError(
    claimCaseId,
    history?.waitsOn === 'pariwar_admin_or_super_admin'
      ? 'flag_open_no_district_admin'
      : history?.waitsOn === 'super_admin'
        ? 'flag_open_super_admin_only'
        : 'flag_open',
    history?.reopenedAt ?? null,
  );
}

// ── The approvers' line (DL4) ───────────────────────────────────────────────────────────────────────

/**
 * The states a claim is ⛔ awaiting approval in (`-639` rule 3; `-637` Q1 A — a flag on such a claim holds nothing).
 * `state_trustee_approved` still awaits the cycle's commit ⇒ ⛔ here. ONE list: the re-open's refusal
 * (`fraud-investigation-persist.ts`) and the approvers' line (`waitsOn: 'nothing'`) read it from HERE.
 */
export const FRAUD_FLAG_NOT_REOPENABLE_STATES = ['approved', 'settled', 'denied', 'closed'] as const;

/**
 * What an OPEN flag waits on (review round 2, CR2-D1) — `null` when the flag is ⛔ open:
 *   · `district_admin`               — a District Admin records a finding or confirms the death (the ruling's ordinary case);
 *   · `pariwar_admin_or_super_admin` — DL10: the district's only active District Admin flagged the claim or opened the doubt again,
 *                                      so they cannot confirm the death (`pariwarAdminMayCloseSql` — the SAME rule the close applies);
 *   · `super_admin`                  — the claim's district has ⛔ active District Admin at all (`6.22f-D5`): only the Super Admin can
 *                                      act. ⛔ For a member with ⛔ posted district (`6.22f-D4` — there nobody can act; it stays
 *                                      `district_admin`, as before).
 *   · `nothing`                      — the claim is ⛔ awaiting approval: the investigation is open and nothing waits on it.
 */
export const FRAUD_FLAG_WAITS_ON = ['district_admin', 'pariwar_admin_or_super_admin', 'super_admin', 'nothing'] as const;
export type FraudFlagWaitsOn = (typeof FRAUD_FLAG_WAITS_ON)[number];

/** A claim's flag history as every approver sees it — ⛔ a note, ⛔ the flagger's name, ⛔ the outcome of a finding. */
export interface FraudFlagHistory {
  readonly status: FraudInvestigationStatus;
  readonly flaggedAt: Date | null;
  /** When the doubt was opened again (`-639`); stays set after the second close. */
  readonly reopenedAt: Date | null;
  /** The LATEST close — set only while the status is `closed`. */
  readonly closedAt: Date | null;
  readonly closedByDisplay: string | null;
  /** Set only while the flag is OPEN. */
  readonly waitsOn: FraudFlagWaitsOn | null;
}

const NO_FLAG: FraudFlagHistory = { status: 'none', flaggedAt: null, reopenedAt: null, closedAt: null, closedByDisplay: null, waitsOn: null };

/**
 * ⭐ DL4 — the flag history of MANY claims, in ONE statement: a map keyed by the lower-case claim id, with an entry for EVERY id asked
 * for (`none` when there is ⛔ step). The caller runs it under a SAVEPOINT and shows a failed read as "could not be loaded", ⛔ as
 * "not flagged". Raw SQL with its OWN aliases (`ffh_s`, `ffh_c`): the claim's state and DL10's answer ride each step row, so it stays
 * one statement (the verifier console's read ceiling counts it as one).
 */
export async function readFraudFlagHistoryBulk(
  db: Db,
  pariwarId: PariwarId,
  claimCaseIds: readonly ClaimId[],
): Promise<ReadonlyMap<string, FraudFlagHistory>> {
  const out = new Map<string, FraudFlagHistory>(claimCaseIds.map((id) => [String(id).toLowerCase(), NO_FLAG]));
  if (claimCaseIds.length === 0) return out;
  const result = await db.execute<{
    claim_case_id: string;
    step: FraudInvestigationStep;
    acted_at: Date | string;
    actor_display: string;
    claim_state: string;
    pariwar_admin_may_close: boolean | null;
    district_admins: number | null;
  }>(sql`
    SELECT ffh_s.claim_case_id::text AS claim_case_id, ffh_s.step, ffh_s.acted_at, ffh_s.actor_display,
           ffh_c.current_state::text AS claim_state,
           CASE WHEN ffh_s.step = 'flagged'
                THEN ${pariwarAdminMayCloseSql(
                  sql`ffh_s.pariwar_id`,
                  sql`ffh_s.claim_case_id`,
                  latestPostingDistrictSql(sql`ffh_s.pariwar_id`, sql`ffh_s.deceased_member_id`),
                )}
           END AS pariwar_admin_may_close,
           CASE WHEN ffh_s.step = 'flagged'
                THEN ${activeDistrictAdminCountSql(sql`ffh_s.pariwar_id`, latestPostingDistrictSql(sql`ffh_s.pariwar_id`, sql`ffh_s.deceased_member_id`))}
           END AS district_admins
      FROM claim_fraud_investigation_steps ffh_s
      JOIN claims ffh_c ON ffh_c.pariwar_id = ffh_s.pariwar_id AND ffh_c.claim_case_id = ffh_s.claim_case_id
     WHERE ffh_s.pariwar_id = ${pariwarId}
       AND ffh_s.claim_case_id IN (${sql.join(claimCaseIds.map((id) => sql`${id}::uuid`), sql`, `)})
  `);
  const rows = result.rows ?? [];
  const byClaim = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = r.claim_case_id.toLowerCase();
    byClaim.set(key, [...(byClaim.get(key) ?? []), r]);
  }
  const when = (v: Date | string): Date => (v instanceof Date ? v : new Date(v));
  for (const [key, steps] of byClaim) {
    const at = (step: FraudInvestigationStep) => steps.find((s) => s.step === step);
    const status = fraudInvestigationStatus(steps.map((s) => s.step));
    const close = status === 'closed' ? (at('death_reconfirmed') ?? at('death_confirmed')) : undefined;
    const flagged = at('flagged');
    const reopened = at('reopened');
    const waitsOn: FraudFlagWaitsOn | null = !isFraudFlagOpen(status)
      ? null
      : (FRAUD_FLAG_NOT_REOPENABLE_STATES as readonly string[]).includes(steps[0]!.claim_state)
        ? 'nothing'
        : flagged?.pariwar_admin_may_close === true
          ? 'pariwar_admin_or_super_admin'
          : flagged?.district_admins === 0
            ? 'super_admin'
            : 'district_admin';
    out.set(key, {
      status,
      flaggedAt: flagged ? when(flagged.acted_at) : null,
      reopenedAt: reopened ? when(reopened.acted_at) : null,
      closedAt: close ? when(close.acted_at) : null,
      closedByDisplay: close?.actor_display ?? null,
      waitsOn,
    });
  }
  return out;
}

// ── Who may close (DL10) ────────────────────────────────────────────────────────────────────────────

/**
 * The member's latest posting district — the claim's authorization scope — as a scalar SQL expression. The arguments are outer
 * columns. (The tie-break note lives on `listOpenFraudInvestigations`.)
 */
export function latestPostingDistrictSql(pariwarId: SQL, memberId: SQL): SQL {
  return sql`(SELECT ff_p.district
        FROM member_postings ff_p
       WHERE ff_p.member_id = ${memberId} AND ff_p.pariwar_id = ${pariwarId}
       ORDER BY ff_p.created_at DESC, ff_p.posting_id DESC
       LIMIT 1)`;
}

/**
 * ⭐ DL10 (`2026-12-25-637` Q2, `-638` item 1; `-639` rule 6) — may a PARIWAR ADMIN close this claim's flag? TRUE only where the district's
 * ONLY active District Admin is the person who flagged the claim, or who opened the doubt again. ⛔ Wider: `false` where the district has a
 * SECOND active District Admin (even one who is barred too — the ruling's words are *"the only District Admin"*; it then waits for the
 * Super Admin), where the flagger is a helpline operator, and where the district has ⛔ active District Admin at all.
 * "Covers" = a `district_admin` grant scoped to exactly this district in this Pariwar (the role's ceiling is the district), held by an
 * `active` user — the case-sensitive TEXT compare RBAC binds on.
 */
/**
 * How many ACTIVE District Admins cover `district` (the same "covers" as `pariwarAdminMayCloseSql`) — an integer, or NULL when the
 * district itself is NULL (a member with ⛔ posting: ⛔ "this district has none" — there is no district to speak of, `6.22f-D4`).
 */
export function activeDistrictAdminCountSql(pariwarId: SQL, district: SQL): SQL {
  return sql`(SELECT CASE WHEN ffn_d.district IS NULL THEN NULL ELSE (
      SELECT count(DISTINCT ffn_g.user_id)::int
        FROM role_grants ffn_g
        JOIN users ffn_u ON ffn_u.id = ffn_g.user_id AND ffn_u.status = 'active'
       WHERE ffn_g.pariwar_id = ${pariwarId}
         AND ffn_g.role = 'district_admin'
         AND ffn_g.scope_dimension = 'district'
         AND ffn_g.scope_value = ffn_d.district) END
    FROM (SELECT ${district} AS district) ffn_d)`;
}

export function pariwarAdminMayCloseSql(pariwarId: SQL, claimCaseId: SQL, district: SQL): SQL {
  return sql`COALESCE((
    SELECT count(DISTINCT ff_g.user_id) = 1
       AND bool_and(EXISTS (
         SELECT 1 FROM claim_fraud_investigation_steps ff_b
          WHERE ff_b.pariwar_id = ${pariwarId}
            AND ff_b.claim_case_id = ${claimCaseId}
            AND ff_b.step IN ('flagged', 'reopened')
            AND lower(ff_b.actor_id) = ff_g.user_id::text))
      FROM role_grants ff_g
      JOIN users ff_u ON ff_u.id = ff_g.user_id AND ff_u.status = 'active'
     WHERE ff_g.pariwar_id = ${pariwarId}
       AND ff_g.role = 'district_admin'
       AND ff_g.scope_dimension = 'district'
       AND ff_g.scope_value = ${district}
  ), false)`;
}
