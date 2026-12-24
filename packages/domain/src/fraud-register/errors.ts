// Story 6.22d — the fraud register's member ban: typed refusals (AC3–AC6). The API maps `reason` to its status and the code
// `fraud_ban.<reason>` (`FRAUD_BAN_ERROR_CODES` in contracts is pinned against this list — the 6.22 RB6 shape).

/** Why a ban step was refused. Each is its own API code `fraud_ban.<reason>`. */
export const FRAUD_BAN_REFUSAL_REASONS = [
  /** ⛔ `member_found_guilty` finding of that id in this Pariwar (an innocent finding, another Pariwar's, or none). → 404. */
  'finding_not_found',
  /** ⛔ such ban in this Pariwar (the ORIGIN — a ban is acted on only where it was referred). → 404. */
  'ban_not_found',
  /** The finding already has a ban (referred, imposed, declined or lifted) — one ban per finding, ever (N1). → 409. */
  'already_referred',
  /** The person already has a REFERRED or STANDING ban (a second guilty finding, in any Pariwar — N1). → 409. */
  'subject_has_open_ban',
  /** The ban was already imposed or declined (a declined ban is final for its finding — `-623` Q1 B). → 409. */
  'already_decided',
  /** A lift needs an IMPOSED ban (a declined or a merely referred ban has nothing to lift). → 409. */
  'not_imposed',
  /** The ban was already lifted. → 409. */
  'already_lifted',
  /** The actor took an earlier part in the case, or does not hold the office the step needs (DL4) — `roleInCase` says which. → 409. */
  'actor_excluded',
  /** A membership read before the transaction is missing or changed state by the time its Pariwar is reached (AC4) — retry. → 409. */
  'memberships_changed',
  /** The step id is already used for a different step, ban or actor (a replay must repeat the request). → 409. */
  'step_conflict',
  /** The reasons are blank (raised by the HANDLER on the plaintext; the writer's backstop on the ciphertext). → 422. */
  'missing_reasons',
  /** A step is attributed to a named human ([[project_admin_display_name_attribution]]). → 409. */
  'missing_display',
] as const;
export type FraudBanRefusalReason = (typeof FRAUD_BAN_REFUSAL_REASONS)[number];

/**
 * Which part the refused actor took, or which office they lack (DL4 A). `flagger` / `finder` — the investigation's two people;
 * `referrer` — the Pariwar Admin who referred; `imposer` — the trustee who imposed (the lift, PQ7 A); `not_pariwar_admin` /
 * `not_trustee` — ⛔ that role AT the finding's Pariwar (a derived / global `super_admin` holds the keys and is refused).
 */
export const FRAUD_BAN_ROLES_IN_CASE = ['flagger', 'finder', 'referrer', 'imposer', 'not_pariwar_admin', 'not_trustee'] as const;
export type FraudBanRoleInCase = (typeof FRAUD_BAN_ROLES_IN_CASE)[number];

/** Story 6.22d — a ban step cannot be recorded. The API maps `reason` to its status and code. */
export class FraudBanRefusedError extends Error {
  public readonly name = 'FraudBanRefusedError';
  public constructor(
    /** The ban id, or the finding id for a refusal at referral. */
    public readonly subjectId: string,
    public readonly reason: FraudBanRefusalReason,
    detail: string,
    /** Set iff `reason === 'actor_excluded'`. */
    public readonly roleInCase: FraudBanRoleInCase | null = null,
  ) {
    super(`[fraud-register] ${subjectId}: ${reason}${roleInCase ? ` (${roleInCase})` : ''} — ${detail}`);
  }
}
